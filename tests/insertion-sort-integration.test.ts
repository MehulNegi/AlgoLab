import { spawnSync } from 'node:child_process';
import { delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import {
  algorithmRegistry,
  getImplementation,
  type AlgorithmRegistration,
} from '@/algorithms/registry';
import { MAX_TRACE_EVENTS, recordArrayTrace } from '@/algorithms/recording';
import { runJavaProgram, type JavaPrograms } from '@/algorithms/runtimes/java/trace';
import { insertionSort } from '@/algorithms/sorting/insertion-sort/insertion-sort';
import type { ArrayTrace } from '@/execution/trace';
import type { LanguageId } from '@/algorithms/languages';
import {
  createExecutionRequest,
  prepareVisualizerTrace,
  type ExecutionUpdate,
} from '@/features/visualizer/session';
import { resolveDisplayedLine } from '@/features/visualizer/source';

const entry = algorithmRegistry.get('insertion-sort')!;
const cases = [
  { input: [1, 2, 3, 4, 5], comparisons: 4, shifts: 0, reads: 8, writes: 0 },
  { input: [5, 4, 3, 2, 1], comparisons: 10, shifts: 10, reads: 24, writes: 14 },
  { input: [2, 1, 3, 4, 5], comparisons: 4, shifts: 1, reads: 9, writes: 2 },
  { input: [4, 4, 4, 4, 4], comparisons: 4, shifts: 0, reads: 8, writes: 0 },
  { input: [5, 3, 4, 1, 2], comparisons: 10, shifts: 8, reads: 22, writes: 12 },
  { input: [], comparisons: 0, shifts: 0, reads: 0, writes: 0 },
  { input: [7], comparisons: 0, shifts: 0, reads: 0, writes: 0 },
  { input: [0, -2, 0], comparisons: 2, shifts: 1, reads: 5, writes: 2 },
  {
    input: Array.from(
      { length: entry.constraints.maxSize },
      (_, i) => entry.constraints.maxSize - i,
    ),
    comparisons: 276,
    shifts: 276,
    reads: 575,
    writes: 299,
  },
];

function verify(
  raw: ArrayTrace,
  language: LanguageId,
  input: number[],
  expected: { shifts: number; writes: number; reads: number; comparisons: number },
) {
  expect(raw.id).toBe(entry.id);
  expect(raw.events.length).toBeLessThan(MAX_TRACE_EVENTS);
  const trace = prepareVisualizerTrace(raw, input);
  const last = trace.frameAt(trace.finalStep);
  expect(last.operation).toBe('complete');
  expect(last.values).toEqual([...input].sort((a, b) => a - b));
  expect({ shifts: 0, ...last.metrics }).toEqual({ ...expected, swaps: 0 });
  expect(raw.events.filter(({ type }) => type === 'write')).toHaveLength(
    expected.writes - expected.shifts,
  );
  const source = getImplementation(entry, language).source!;
  expect(source.algorithmView?.text).toContain('values[j] > key');
  expect(source.algorithmView?.text).not.toMatch(/observe|comparisonIndex|comparison_index/);
  for (const [step, event] of raw.events.entries()) {
    expect(event.source?.file).toBe(source.file);
    expect(resolveDisplayedLine(source, event.source, 'instrumented')).toBe(event.source?.line);
    if (event.type === 'compare' || event.type === 'shift' || event.type === 'write') {
      expect(resolveDisplayedLine(source, event.source, 'algorithm')).toBeGreaterThan(0);
    }
    if (event.type === 'shift') {
      const before = trace.frameAt(step);
      const after = trace.frameAt(step + 1);
      expect(after.highlights).toEqual([event.from, event.to]);
      expect(after.values[event.from]).toBe(before.values[event.from]);
      expect(after.values[event.to]).toBe(before.values[event.from]);
      expect(after.variables.key).toBe(before.variables.key);
      expect(after.metrics.writes).toBe(before.metrics.writes + 1);
      expect(after.metrics.shifts).toBe((before.metrics.shifts ?? 0) + 1);
      expect(after.metrics.reads).toBe(before.metrics.reads);
    }
  }
  if (input === cases[2].input) {
    const shift = trace.frameAt(raw.events.findIndex((event) => event.type === 'shift') + 1);
    expect(shift.values).toEqual([2, 2, 3, 4, 5]);
    expect(shift.variables.key).toBe(1);
  }
}

it('records native TypeScript reads, comparisons, shifts and conditional key writes', () => {
  for (const { input, ...expected } of cases) {
    verify(recordArrayTrace(entry.id, input, insertionSort), 'typescript', input, expected);
  }
  const mixed = recordArrayTrace(entry.id, [5, 3, 4, 1, 2], insertionSort);
  const comparisonsByPass: number[] = [];
  for (const event of mixed.events) {
    if (event.type === 'variable' && event.name === 'i') comparisonsByPass.push(0);
    if (event.type === 'compare') comparisonsByPass[comparisonsByPass.length - 1]++;
  }
  expect(comparisonsByPass).toEqual([1, 2, 3, 4]);
  const trace = recordArrayTrace(entry.id, [1, 2, 3], insertionSort);
  expect(
    trace.events.filter((event) => event.description.includes('Skip the write.')),
  ).toHaveLength(2);
  expect(
    trace.events.filter((event) => event.description.startsWith('Pass complete.')),
  ).toHaveLength(2);
});

it('does not add array accesses when observing the developer implementation', () => {
  const events: ArrayTrace['events'][number][] = [];
  function run(observed: boolean) {
    const operations: [string, number][] = [];
    const values = new Proxy([5, 3, 4, 1, 2], {
      get(array, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) operations.push(['read', Number(key)]);
        return Reflect.get(array, key, receiver);
      },
      set(array, key, value, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) operations.push(['write', Number(key)]);
        return Reflect.set(array, key, value, receiver);
      },
    });
    insertionSort(values, observed ? (event) => events.push(event) : undefined);
    return operations;
  }
  const plain = run(false);
  expect(run(true)).toEqual(plain);
  const recorded = events.flatMap((event): [string, number][] => {
    if (event.type === 'read' || event.type === 'write') return [[event.type, event.index]];
    if (event.type === 'shift') return [['write', event.to]];
    return [];
  });
  expect(recorded).toEqual(plain);
});

it('dispatches actual TeaVM Insertion Sort and preserves Selection and Bubble dispatch', async () => {
  const filename = fileURLToPath(
    new URL('../.build/teavm/javascript/algolab-java.mjs', import.meta.url),
  );
  const programs = (await import(/* @vite-ignore */ filename)) as JavaPrograms;
  for (const { input, ...expected } of cases) {
    verify(runJavaProgram(programs, 'insertion-sort', input), 'java', input, expected);
  }
  expect(runJavaProgram(programs, 'bubble-sort', [2, 1]).events[0].source?.file).toBe(
    'BubbleSort.java',
  );
  expect(runJavaProgram(programs, 'selection-sort', [2, 1]).events[0].source?.file).toBe(
    'SelectionSort.java',
  );
});

const hasPython = spawnSync('python3', ['--version']).status === 0;
it.skipIf(!hasPython)('records the same operations in the native Python observer', () => {
  const result = spawnSync(
    'python3',
    [
      '-c',
      [
        'import json, sys',
        'from recording import record_array_trace',
        'from insertion_sort import insertion_sort',
        'print(json.dumps([record_array_trace("insertion-sort", "insertion_sort.py", values, insertion_sort, 4000) for values in json.load(sys.stdin)]))',
      ].join('\n'),
    ],
    {
      env: {
        ...process.env,
        PYTHONPATH: [
          'src/algorithms/sorting/insertion-sort',
          'src/algorithms/runtimes/python',
        ].join(delimiter),
      },
      input: JSON.stringify(cases.map(({ input }) => input)),
      encoding: 'utf8',
    },
  );
  expect(result.status, result.stderr).toBe(0);
  const traces = JSON.parse(result.stdout) as ArrayTrace[];
  expect(traces).toHaveLength(cases.length);
  for (const [index, { input, ...expected }] of cases.entries()) {
    verify(traces[index], 'python', input, expected);
  }
});

it('rejects shifts that skip a cell or are outside the array', () => {
  for (const [from, to] of [
    [0, 2],
    [2, 3],
    [1, 0],
  ]) {
    const input = [1, 2, 3];
    const raw = recordArrayTrace(entry.id, input, (_, emit) =>
      emit({ id: 'move', type: 'shift', description: 'Invalid shift', from, to }),
    );
    expect(() => prepareVisualizerTrace(raw, input)).toThrow(/expected .*index|one position/);
  }
});

it('discards a delayed Insertion Sort result after changing algorithm and language', async () => {
  let finish!: (trace: ArrayTrace) => void;
  let started!: () => void;
  const running = new Promise<void>((resolve) => {
    started = resolve;
  });
  const delayed = new Promise<ArrayTrace>((resolve) => {
    finish = resolve;
  });
  const dispose = vi.fn();
  const java = getImplementation(entry, 'java');
  if (java.status !== 'implemented' || java.runtime.status !== 'available')
    throw new Error('Expected Java registration.');
  const insertion: AlgorithmRegistration = {
    ...entry,
    implementations: [
      {
        ...java,
        runtime: {
          status: 'available',
          adapter: {
            ...java.runtime.adapter,
            async initialize() {
              return {
                execute: () => {
                  started();
                  return delayed;
                },
                dispose,
              };
            },
          },
        },
      },
    ],
  };
  const updates: ExecutionUpdate[] = [];
  const publish = (state: ExecutionUpdate) => updates.push(state);
  const request = createExecutionRequest();
  const previous = request.start(insertion, [2, 1], 'java', publish);
  await running;
  await request.start(algorithmRegistry.get('selection-sort')!, [3, 1], 'typescript', publish);
  finish(recordArrayTrace(entry.id, [2, 1], insertionSort));
  await previous;
  expect(dispose).toHaveBeenCalledOnce();
  expect(
    updates.flatMap((update) => (update.status === 'success' ? [update.trace.id] : [])),
  ).toEqual(['selection-sort']);
});
