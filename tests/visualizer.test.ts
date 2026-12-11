import { describe, expect, it, vi } from 'vitest';
import {
  algorithmRegistry,
  createAlgorithmRegistry,
  getImplementation,
  MAX_INPUT_SIZE,
  type AlgorithmRegistration,
} from '@/algorithms/registry';
import { createTypeScriptAdapter } from '@/algorithms/runtimes/typescript';
import { MAX_TRACE_EVENTS, recordArrayTrace } from '@/algorithms/recording';
import { createPlaybackController } from '@/execution/playback';
import type { ArrayEvent, ArrayTrace } from '@/execution/trace';
import { barScale } from '@/features/visualizer/geometry';
import { generateInput, parseArrayInput, presets } from '@/features/visualizer/input';
import {
  prepareVisualizerTrace,
  runRegisteredAlgorithm,
  sameInput,
} from '@/features/visualizer/session';
import { playbackShortcut } from '@/features/visualizer/shortcuts';
import { resolveSourceLine, sourceLines } from '@/features/visualizer/source';

const bubbleSort = algorithmRegistry.get('bubble-sort')!;
const limits = { minSize: 0, maxSize: 8, minValue: -10, maxValue: 10 };
const explicitWrite: ArrayEvent = {
  id: 'write',
  type: 'write',
  index: 0,
  value: 0,
  description: 'Synthetic write.',
};
const note: ArrayEvent = { id: 'note', type: 'describe', description: 'Synthetic note.' };

function syntheticRegistration(): AlgorithmRegistration {
  return {
    ...bubbleSort,
    id: 'test-synthetic-registration',
    name: 'Synthetic registration for integration tests',
    implementations: [
      {
        language: 'typescript',
        status: 'implemented',
        runtime: {
          status: 'available',
          adapter: createTypeScriptAdapter((input) =>
            recordArrayTrace('test-trace', input, (values, emit) => {
              // This is a single hand-authored operation, independent of the input values.
              values[0] = 0;
              emit(explicitWrite);
            }),
          ),
        },
      },
    ],
  };
}

describe('algorithm registration and execution', () => {
  it('indexes definitions and refuses unavailable implementations', async () => {
    const unavailable: AlgorithmRegistration = {
      ...bubbleSort,
      id: 'unavailable-fixture',
      name: 'Unavailable test entry',
      implementations: [],
    };
    const registry = createAlgorithmRegistry([bubbleSort, unavailable]);
    expect(registry.entries).toContain(bubbleSort);
    expect(registry.get('missing')).toBeUndefined();
    expect(registry.get(unavailable.id)).toBe(unavailable);
    expect(getImplementation(unavailable, 'typescript').status).toBe('planned');
    await expect(runRegisteredAlgorithm(unavailable, [1])).rejects.toThrow(
      /TypeScript implementation/,
    );
  });

  it('rejects duplicate IDs, inconsistent defaults, and oversized declarations', () => {
    expect(() => createAlgorithmRegistry([bubbleSort, bubbleSort])).toThrow(
      /duplicate algorithm ID/,
    );
    expect(() => createAlgorithmRegistry([{ ...bubbleSort, defaultInput: [10_000] }])).toThrow(
      /Values must be/,
    );
    expect(() =>
      createAlgorithmRegistry([
        {
          ...bubbleSort,
          constraints: { ...limits, maxSize: MAX_INPUT_SIZE + 1 },
        },
      ]),
    ).toThrow(/Invalid input constraints/);
  });

  it('captures an independent initial input and counts only emitted events', async () => {
    const entry = syntheticRegistration();
    const input = Object.freeze([-2, 0, -2]);
    const trace = await runRegisteredAlgorithm(entry, input);
    expect(trace.initialInput).toEqual(input);
    expect(trace.frameAt(1)).toMatchObject({
      values: [0, 0, -2],
      metrics: { writes: 1, reads: 0, swaps: 0, comparisons: 0 },
    });
    expect(input).toEqual([-2, 0, -2]);
    expect(sameInput(input, trace.initialInput)).toBe(true);
    expect(sameInput(input, trace.frameAt(1).values)).toBe(false);
    expect(sameInput(input, [0])).toBe(false);
  });

  it('checks input before executing and rejects traces returned for a different input', async () => {
    const execute = vi.fn(() => recordArrayTrace('wrong-input', [4], () => {}));
    const entry: AlgorithmRegistration = {
      ...bubbleSort,
      implementations: [
        {
          language: 'typescript',
          status: 'implemented',
          runtime: { status: 'available', adapter: createTypeScriptAdapter(execute) },
        },
      ],
    };
    await expect(runRegisteredAlgorithm(entry, [1.5])).rejects.toThrow(/integers/);
    expect(execute).not.toHaveBeenCalled();
    await expect(runRegisteredAlgorithm(entry, [3])).rejects.toThrow(/must match/);
  });

  it('replaces a playing trace through the existing controller without carrying over frames', async () => {
    vi.useFakeTimers();
    try {
      const entry = syntheticRegistration();
      const playback = createPlaybackController(await runRegisteredAlgorithm(entry, [-3]));
      playback.play();
      playback.loadTrace(await runRegisteredAlgorithm(entry, [7, 7]));
      vi.runAllTimers();
      expect(playback.getSnapshot()).toMatchObject({
        step: 0,
        status: 'paused',
        frame: { values: [7, 7] },
      });
      playback.seek(1);
      expect(playback.getSnapshot()).toMatchObject({
        step: 1,
        status: 'ended',
        frame: { values: [0, 7] },
      });
      playback.previous();
      expect(playback.getSnapshot().frame.values).toEqual([7, 7]);
      playback.dispose();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('workspace resource limits', () => {
  const initial: ArrayTrace = recordArrayTrace('synthetic-limits', [1], () => {});

  it('accepts the event limit and rejects traces beyond it before preparation', () => {
    const events = Array.from({ length: MAX_TRACE_EVENTS }, (_, index) => ({
      ...note,
      id: `note-${index}`,
    }));
    expect(prepareVisualizerTrace({ ...initial, events }, [1]).finalStep).toBe(MAX_TRACE_EVENTS);
    expect(() => prepareVisualizerTrace({ ...initial, events: [...events, note] }, [1])).toThrow(
      /4000 events/,
    );
    expect(() =>
      recordArrayTrace('too-many', [1], (_, emit) => {
        for (const event of [...events, note]) emit(event);
      }),
    ).toThrow(/4000 events/);
  });

  it('rejects oversized arrays, trace text, and excessive variable names', () => {
    const oversized = Array<number>(MAX_INPUT_SIZE + 1).fill(0);
    expect(() =>
      prepareVisualizerTrace(
        recordArrayTrace('large-array', oversized, () => {}),
        oversized,
      ),
    ).toThrow(/64 cells/);
    expect(() =>
      prepareVisualizerTrace(
        { ...initial, events: [{ ...note, description: 'x'.repeat(513) }] },
        [1],
      ),
    ).toThrow(/512 characters/);
    const variables = Object.fromEntries(Array.from({ length: 65 }, (_, i) => [`var-${i}`, i]));
    expect(() =>
      prepareVisualizerTrace({ ...initial, initial: { ...initial.initial, variables } }, [1]),
    ).toThrow(/64 named variables/);
    expect(() =>
      prepareVisualizerTrace({ ...initial, events: [{ ...explicitWrite, value: 'text' }] }, [1]),
    ).toThrow(/Visualizer writes/);
  });
});

describe('integer array input and presets', () => {
  it('parses mixed separators, duplicates, negatives, zero, and empty arrays', () => {
    expect(parseArrayInput(' -7, 0\t0  +4 , -7 ', limits)).toEqual([-7, 0, 0, 4, -7]);
    expect(parseArrayInput('  ', limits)).toEqual([]);
    expect(() => parseArrayInput('', { ...limits, minSize: 1 })).toThrow(/between 1 and 8/);
  });

  it.each(['1,,2', ',1', '1,', '1.2', '1e2', '0x10', '1 + 2', 'NaN'])(
    'rejects malformed input %s',
    (value) => {
      expect(() => parseArrayInput(value, limits)).toThrow(/whole numbers/);
    },
  );

  it('enforces length, bounds, safe integers, and the input text limit', () => {
    expect(() => parseArrayInput('1 '.repeat(9), limits)).toThrow(/between 0 and 8/);
    expect(() => parseArrayInput('-11', limits)).toThrow(/from -10 to 10/);
    expect(() => parseArrayInput('9007199254740992', limits)).toThrow(/from -10 to 10/);
    expect(() => parseArrayInput(' '.repeat(4097), limits)).toThrow(/4096 characters/);
  });

  it('generates deterministic presets and honors small or degenerate ranges', () => {
    expect(generateInput('random', 3, limits, () => 0.5)).toEqual([0, 0, 0]);
    expect(generateInput('sorted', 5, limits)).toEqual([-10, -5, 0, 5, 10]);
    expect(generateInput('reverse', 5, limits)).toEqual([10, 5, 0, -5, -10]);
    expect(generateInput('nearly', 5, limits)).toEqual([-10, -5, 5, 0, 10]);
    expect(generateInput('equal', 3, limits, () => 0)).toEqual([-10, -10, -10]);
    expect(generateInput('duplicates', 5, limits)).toEqual([-10, 10, -10, -10, 10]);
    for (const [preset] of presets) {
      expect(generateInput(preset, 0, limits)).toEqual([]);
      expect(generateInput(preset, 2, { ...limits, minValue: 100, maxValue: 100 })).toEqual([
        100, 100,
      ]);
    }
    expect(() => generateInput('random', 9, limits)).toThrow(/Generator size/);
  });

  it('places negative values below the baseline, positive above, and zero on it', () => {
    const { baseline, position } = barScale([-10, 10, 0, 10]);
    expect([position(10), baseline, position(-10)]).toEqual([0, 50, 100]);
    expect(position(0)).toBe(baseline);
    expect(barScale([1, 3]).baseline).toBe(100);
    expect(barScale([-1, -3]).baseline).toBe(0);
    expect(barScale([0, 0]).position(0)).toBe(50);
  });
});

describe('source mapping and keyboard behavior', () => {
  const source = {
    file: 'fixture.ts',
    language: 'TypeScript',
    text: '// Synthetic\r\nconst value = 0;\r\n',
  } as const;

  it('maps only in-bounds lines belonging to the registered source', () => {
    expect(resolveSourceLine(source, { line: 2 })).toBe(2);
    expect(resolveSourceLine(source, { line: 2, file: 'fixture.ts' })).toBe(2);
    expect(resolveSourceLine(source, { line: 2, file: 'other.ts' })).toBeUndefined();
    expect(resolveSourceLine(source, { line: 4 })).toBeUndefined();
    expect(resolveSourceLine(undefined, { line: 1 })).toBeUndefined();
  });

  it('keeps exact line content while tokenizing source for display', () => {
    const lines = sourceLines(source);
    expect(lines.map((line) => line.map(({ text }) => text).join(''))).toEqual([
      '// Synthetic',
      'const value = 0;',
      '',
    ]);
    expect(lines[0][0].kind).toBe('comment');
    expect(lines[1].some(({ text, kind }) => text === 'const' && kind === 'keyword')).toBe(true);
    expect(lines[1].some(({ text, kind }) => text === '0' && kind === 'number')).toBe(true);
  });

  it('maps scoped keys and leaves editing, modified keys, and repeated events alone', () => {
    const event = {
      key: ' ',
      target: null,
      defaultPrevented: false,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      isComposing: false,
      repeat: false,
    };
    expect(playbackShortcut(event)).toBe('toggle');
    expect(playbackShortcut({ ...event, key: 'ArrowLeft' })).toBe('previous');
    expect(playbackShortcut({ ...event, key: 'ArrowRight' })).toBe('next');
    expect(playbackShortcut({ ...event, key: 'Home' })).toBe('restart');
    expect(playbackShortcut({ ...event, key: 'End' })).toBe('end');
    expect(playbackShortcut({ ...event, key: 'k' })).toBeUndefined();
    expect(playbackShortcut({ ...event, metaKey: true })).toBeUndefined();
    expect(playbackShortcut({ ...event, repeat: true })).toBeUndefined();
    const input = {
      closest: (selector: string) => (selector.includes('input') ? {} : null),
    } as unknown as Element;
    expect(playbackShortcut({ ...event, target: input })).toBeUndefined();
  });
});
