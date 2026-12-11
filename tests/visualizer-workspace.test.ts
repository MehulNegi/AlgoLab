import { describe, expect, it } from 'vitest';
import { algorithmRegistry, getImplementation } from '@/algorithms/registry';
import { bubbleSortDisplay } from '@/algorithms/sorting/bubble-sort/bubble-sort-display';
import { runRegisteredAlgorithm } from '@/features/visualizer/session';
import { resolveDisplayedLine } from '@/features/visualizer/source';
import {
  clampPaneRatio,
  readWorkspacePreferences,
  saveWorkspacePreferences,
  splitBounds,
} from '@/features/visualizer/workspacePreferences';

describe('workspace preferences', () => {
  it('round-trips the chosen layout and pane proportions', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
    saveWorkspacePreferences(storage, { layout: 'visual', ratio: 0.62 });
    expect(readWorkspacePreferences(storage)).toEqual({ layout: 'visual', ratio: 0.62 });
    saveWorkspacePreferences(storage, { layout: 'split', ratio: 0.59 });
    expect(readWorkspacePreferences(storage)).toEqual({ layout: 'split', ratio: 0.59 });
  });

  it('rejects stale layouts and out-of-range proportions and tolerates blocked storage', () => {
    expect(readWorkspacePreferences({ getItem: () => '{"layout":"legacy","ratio":4}' })).toEqual({
      layout: 'split',
      ratio: 0.75,
    });
    expect(readWorkspacePreferences({ getItem: () => 'broken' })).toEqual({
      layout: 'split',
      ratio: 0.54,
    });
    const blocked = () => {
      throw new Error('Blocked');
    };
    expect(readWorkspacePreferences({ getItem: blocked })).toEqual({
      layout: 'split',
      ratio: 0.54,
    });
    expect(() =>
      saveWorkspacePreferences({ setItem: blocked }, { layout: 'visual', ratio: 0.6 }),
    ).not.toThrow();
  });

  it.each([870, 1150, 1630])('keeps both split panes at least 312px wide at %ipx', (width) => {
    const { available } = splitBounds(width);
    expect(clampPaneRatio(0, width) * available).toBeGreaterThanOrEqual(312 - 0.001);
    expect((1 - clampPaneRatio(1, width)) * available).toBeGreaterThanOrEqual(312 - 0.001);
    expect(clampPaneRatio(0.5, width)).toBe(0.5);
  });
});

describe('Bubble Sort algorithm source presentation', () => {
  const entry = algorithmRegistry.get('bubble-sort')!;
  const source = getImplementation(entry, 'typescript').source!;

  it('projects the existing comparison, exchange and pass-level early exit', () => {
    const display = bubbleSortDisplay(source.text)!;
    expect(display.text).toContain('for (let i = 0; i < n - 1; i++)');
    expect(display.text).toContain('let swapped = false;');
    expect(display.text).toContain('if (values[j] > values[j + 1])');
    expect(display.text).toContain('[values[j], values[j + 1]] = [values[j + 1], values[j]];');
    expect(display.text).toContain('    }\n\n    if (!swapped) {\n      break;');
    expect(display.text).not.toMatch(/observe|emit|firstSwap|written/);
    expect(bubbleSortDisplay(source.text.replace('if (!swapped)', 'if (swapped)'))).toBeUndefined();
  });

  it('maps real comparison, swap and early-exit frames to the corresponding displayed lines', async () => {
    const trace = await runRegisteredAlgorithm(entry, [2, 1, 3]);
    const frames = Array.from({ length: trace.finalStep + 1 }, (_, index) => trace.frameAt(index));
    const displayLines = source.algorithmView!.text.split('\n');
    for (const [operation, statement] of [
      ['compare', 'if (values[j] > values[j + 1]) {'],
      ['swap', '[values[j], values[j + 1]] = [values[j + 1], values[j]];'],
      ['describe', 'break;'],
    ]) {
      const frame = frames.find((frame) => frame.operation === operation)!;
      const clean = resolveDisplayedLine(source, frame.source, 'algorithm');
      expect(displayLines[clean! - 1].trim()).toBe(statement);
      expect(resolveDisplayedLine(source, frame.source, 'instrumented')).toBe(frame.source!.line);
    }
    const complete = frames.at(-1)!;
    expect(resolveDisplayedLine(source, complete.source, 'algorithm')).toBeUndefined();
    expect(resolveDisplayedLine(source, complete.source, 'instrumented')).toBe(
      complete.source!.line,
    );
    expect(
      resolveDisplayedLine(source, { line: 76, file: 'another-file.ts' }, 'algorithm'),
    ).toBeUndefined();
  });
});
