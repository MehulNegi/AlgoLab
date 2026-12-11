import { describe, expect, it } from 'vitest';
import { bubbleSort } from '@/algorithms/sorting/bubble-sort/bubble-sort';
import { MAX_TRACE_EVENTS, recordArrayTrace } from '@/algorithms/recording';
import { algorithmRegistry, getImplementation } from '@/algorithms/registry';
import { prepareArrayTrace } from '@/execution/interpreter';
import type { ArrayEvent } from '@/execution/trace';
import { runRegisteredAlgorithm } from '@/features/visualizer/session';
import { resolveSourceLine } from '@/features/visualizer/source';

const registration = algorithmRegistry.get('bubble-sort')!;
const isEarlyExit = (event: ArrayEvent) =>
  event.type === 'describe' && event.description.includes('Exit early');

describe('Bubble Sort execution integration', () => {
  it.each([
    { input: [1, 3, 2], expected: [1, 2, 3] },
    { input: [3, 1, 3, 1], expected: [1, 1, 3, 3] },
    { input: [0, -2, 2, -1], expected: [-2, -1, 0, 2] },
    { input: [], expected: [] },
    { input: [7], expected: [7] },
  ])('matches independent sorting and reconstructs $input', ({ input, expected }) => {
    const plain = [...input];
    const observed = [...input];
    const events: ArrayEvent[] = [];
    bubbleSort(plain);
    bubbleSort(observed, (event) => events.push(event));
    expect(observed).toEqual(plain);
    expect(observed).toEqual(expected);

    const trace = prepareArrayTrace({
      kind: 'array',
      id: 'observed',
      initial: { id: 'initial', input, description: 'Input before execution.' },
      events,
    });
    expect(trace.frameAt(0).values).toEqual(input);
    expect(trace.frameAt(trace.finalStep)).toMatchObject({
      operation: 'complete',
      values: expected,
    });
    if (input.length < 2) {
      expect(trace.frameAt(trace.finalStep).metrics).toEqual({
        comparisons: 0,
        swaps: 0,
        reads: 0,
        writes: 0,
      });
      expect(events.some(isEarlyExit)).toBe(false);
    }
  });

  it('records actual array index accesses without adding observer-only reads or writes', () => {
    const accesses: string[] = [];
    const values = new Proxy([2, 1], {
      get(target, key, receiver) {
        if (key === '0' || key === '1') accesses.push(`read ${key}`);
        return Reflect.get(target, key, receiver);
      },
      set(target, key, value, receiver) {
        accesses.push(`write ${String(key)}`);
        return Reflect.set(target, key, value, receiver);
      },
    });
    const events: ArrayEvent[] = [];
    bubbleSort(values, (event) => events.push(event));
    expect(
      events.flatMap((event) =>
        event.type === 'read' || event.type === 'write' ? [`${event.type} ${event.index}`] : [],
      ),
    ).toEqual(accesses);
    expect(accesses).toEqual(['read 0', 'read 1', 'read 1', 'read 0', 'write 0', 'write 1']);
  });

  it('exits after the first pass on five sorted values', () => {
    const raw = recordArrayTrace('sorted', [1, 2, 3, 4, 5], bubbleSort);
    const trace = prepareArrayTrace(raw);
    expect(trace.frameAt(trace.finalStep)).toMatchObject({
      metrics: { comparisons: 4, swaps: 0, reads: 8, writes: 0 },
      variables: { n: 5, i: 0, j: 3, swapped: false },
    });
    expect(raw.events.filter(isEarlyExit)).toHaveLength(1);
    expect(raw.events.at(-2)).toMatchObject({ description: 'Pass 1 made no swaps. Exit early.' });
  });

  it('exits after an unsorted input becomes sorted and a later pass has no swaps', () => {
    const raw = recordArrayTrace('nearly-sorted', [2, 1, 3, 4, 5], bubbleSort);
    const trace = prepareArrayTrace(raw);
    expect(raw.events.at(-2)).toMatchObject({ description: 'Pass 2 made no swaps. Exit early.' });
    expect(trace.frameAt(trace.finalStep)).toMatchObject({
      values: [1, 2, 3, 4, 5],
      metrics: { comparisons: 7, swaps: 1, reads: 16, writes: 2 },
      variables: { i: 1, j: 2, swapped: false },
    });
  });

  it('runs the registered implementation on reverse-sorted input without mutating submitted data', async () => {
    const input = Object.freeze([5, 4, 3, 2, 1]);
    expect(getImplementation(registration, 'typescript').status).toBe('implemented');
    const trace = await runRegisteredAlgorithm(registration, input);
    expect(input).toEqual([5, 4, 3, 2, 1]);
    expect(trace.initialInput).toEqual(input);
    expect(trace.frameAt(trace.finalStep)).toMatchObject({
      values: [1, 2, 3, 4, 5],
      metrics: { comparisons: 10, swaps: 10, reads: 40, writes: 20 },
      operation: 'complete',
    });
    const raw = recordArrayTrace('reverse', input, bubbleSort);
    expect(raw.events.some(isEarlyExit)).toBe(false);
    const swap = raw.events.findIndex(({ type }) => type === 'swap') + 1;
    expect(trace.frameAt(swap - 1).values).toEqual(input);
    expect(trace.frameAt(swap)).toMatchObject({ values: [4, 5, 3, 2, 1], highlights: [0, 1] });
    expect(trace.frameAt(swap + 2).values).toEqual(trace.frameAt(swap).values);
  });

  it('keeps reverse-sorted maximum input within the recorder limit', async () => {
    const size = registration.constraints.maxSize;
    const input = Array.from({ length: size }, (_, index) => size - index);
    const trace = await runRegisteredAlgorithm(registration, input);
    const pairs = (size * (size - 1)) / 2;
    expect(trace.finalStep).toBeLessThan(MAX_TRACE_EVENTS);
    expect(trace.frameAt(trace.finalStep).metrics).toMatchObject({
      comparisons: pairs,
      swaps: pairs,
    });
    await expect(runRegisteredAlgorithm(registration, [size + 1, ...input])).rejects.toThrow(
      RangeError,
    );
  });

  it('maps observed events to their actual statements in the registered raw source', () => {
    const source = getImplementation(registration, 'typescript').source!;
    expect(source.file).toBe('bubble-sort.ts');
    const lines = source.text.split(/\r?\n/);
    const raw = recordArrayTrace('source-lines', [2, 1, 3], bubbleSort);
    const observations = raw.events.map((event) => {
      const line = resolveSourceLine(source, event.source);
      expect(line).toBeDefined();
      return lines[line! - 1].trim();
    });
    raw.events.forEach((event, index) => {
      const text = observations[index];
      switch (event.type) {
        case 'variable':
          expect(text).toMatch(
            {
              n: /const n = values\.length/,
              i: /for \(let i =/,
              j: /for \(let j =/,
              swapped: /swapped = (true|false);/,
            }[event.name as 'n' | 'i' | 'j' | 'swapped'],
          );
          break;
        case 'compare':
          expect(text).toBe('if (values[j] > values[j + 1]) {');
          break;
        case 'read':
          expect(text).toMatch(/if \(values\[j\] >|const written =/);
          break;
        case 'swap':
        case 'write':
          expect(text).toMatch(/const written =/);
          break;
        case 'describe':
          expect(text).toBe('break;');
          break;
        case 'complete':
          expect(text).toContain("type: 'complete'");
          break;
      }
    });
  });
});
