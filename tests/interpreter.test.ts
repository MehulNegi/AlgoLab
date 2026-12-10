import { describe, expect, it } from 'vitest';
import { prepareArrayTrace } from '@/execution/interpreter';
import { TraceValidationError } from '@/execution/trace';
import { syntheticTrace } from '@/features/visualizer/fixtures';
import { boundaryTrace, emptyTrace, malformedTrace } from './synthetic-fixtures';

describe('array trace interpretation', () => {
  it('reconstructs every event and counts each operation independently', () => {
    const trace = prepareArrayTrace(syntheticTrace);
    expect(trace.finalStep).toBe(9);
    const frames = Array.from({ length: trace.finalStep + 1 }, (_, index) => trace.frameAt(index));

    expect(frames.map((frame) => frame.operation)).toEqual([
      'initial',
      'compare',
      'swap',
      'read',
      'variable',
      'write',
      'highlight',
      'source',
      'describe',
      'complete',
    ]);
    expect(frames.map((frame) => frame.highlights)).toEqual([
      [],
      [1, 2],
      [1, 2],
      [2],
      [],
      [4],
      [0, 4],
      [],
      [],
      [],
    ]);
    expect(frames.map((frame) => frame.source?.line)).toEqual([
      undefined,
      1,
      2,
      3,
      3,
      4,
      undefined,
      5,
      undefined,
      undefined,
    ]);
    expect(frames.map((frame) => Object.values(frame.metrics))).toEqual([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [1, 1, 0, 0],
      [1, 1, 1, 0],
      [1, 1, 1, 0],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ]);
    expect(frames[1].values).toEqual([12, 7, 24, 16, 31, 9]);
    expect(frames[2].values).toEqual([12, 24, 7, 16, 31, 9]);
    expect(frames[9].values).toEqual([12, 24, 7, 16, 18, 9]);
    expect(frames[0].variables).toEqual({ inspected: null });
    expect(frames[9].variables).toEqual({ inspected: 7 });
    expect(frames[9].description).toBe(syntheticTrace.events[8].description);
  });

  it('produces identical results on independent preparations and out-of-order seeks', () => {
    const first = prepareArrayTrace(syntheticTrace);
    const second = prepareArrayTrace(syntheticTrace);
    for (const step of [9, 2, 7, 0, 5, 2])
      expect(first.frameAt(step)).toEqual(second.frameAt(step));
  });

  it('isolates frames from input mutations and protects nested snapshot state', () => {
    const original = structuredClone(syntheticTrace);
    const before = structuredClone(original);
    const trace = prepareArrayTrace(original);
    expect(original).toEqual(before);
    Reflect.set(original.initial.input, 1, -1);
    Reflect.set(original.initial.variables, 'inspected', 'changed');
    Reflect.set(original.events[0].source, 'line', 99);
    Reflect.set(original.events[0].indices, 0, 3);

    const first = trace.frameAt(0);
    const comparison = trace.frameAt(1);
    expect(first.values).toEqual(before.initial.input);
    expect(first.variables).toEqual(before.initial.variables);
    expect(comparison.highlights).toEqual([1, 2]);
    expect(comparison.source).toEqual({ line: 1 });
    for (const snapshot of [
      trace,
      first,
      first.values,
      first.variables,
      first.metrics,
      comparison.highlights,
      comparison.source,
    ]) {
      expect(Object.isFrozen(snapshot)).toBe(true);
    }
  });

  it('handles an empty trace and valid index boundaries', () => {
    const empty = prepareArrayTrace(emptyTrace);
    expect(empty.finalStep).toBe(0);
    expect(empty.frameAt(0).values).toEqual([]);
    const boundary = prepareArrayTrace(boundaryTrace);
    expect(boundary.frameAt(1)).toMatchObject({ values: [false], highlights: [0] });
    expect(boundary.frameAt(2).highlights).toEqual([0]);
    expect(boundary.frameAt(3).highlights).toEqual([]);
    expect(boundary.frameAt(5).metrics).toEqual({ comparisons: 0, swaps: 1, reads: 0, writes: 1 });
    expect(Object.hasOwn(boundary.frameAt(5).variables, '__proto__')).toBe(true);
    expect(boundary.frameAt(5).variables['__proto__']).toBe(true);
  });

  it.each([-1, 10, 0.25, NaN, Infinity])('rejects invalid frame position %s', (step) => {
    expect(() => prepareArrayTrace(syntheticTrace).frameAt(step)).toThrow(RangeError);
  });
});

describe('trace validation', () => {
  const metadata = { id: 'test-event', description: 'An invalid synthetic event.' };
  const eventInput = { ...emptyTrace, initial: { ...emptyTrace.initial, input: [1] } };

  it.each([
    null,
    { ...metadata, type: 'unknown' },
    { ...metadata, type: 'read', index: -1 },
    { ...metadata, type: 'read', index: 1 },
    { ...metadata, type: 'read', index: 0.5 },
    { ...metadata, type: 'swap', indices: [0] },
    { ...metadata, type: 'compare', indices: [0, ...Array(1)] },
    { ...metadata, type: 'highlight', indices: '0' },
    { ...metadata, type: 'write', index: 0, value: Infinity },
    { ...metadata, type: 'variable', name: ' ', value: null },
    { ...metadata, type: 'variable', name: 'x', value: {} },
    { ...metadata, type: 'source' },
    { ...metadata, type: 'source', source: { line: 0 } },
    { ...metadata, type: 'describe', source: { line: 1, file: '' } },
    { ...metadata, type: 'describe', id: emptyTrace.initial.id },
    { ...metadata, type: 'describe', description: '' },
  ])('rejects malformed event %o', (event) => {
    expect(() => prepareArrayTrace({ ...eventInput, events: [event] })).toThrow(
      TraceValidationError,
    );
  });

  it('rejects invalid inputs, duplicate step IDs, and events after completion', () => {
    expect(() => prepareArrayTrace(malformedTrace)).toThrow(/events\[0\].*index/);
    expect(() => prepareArrayTrace(null)).toThrow(TraceValidationError);
    expect(() => prepareArrayTrace({ ...eventInput, kind: 'tree' })).toThrow(TraceValidationError);
    expect(() =>
      prepareArrayTrace({ ...eventInput, initial: { ...eventInput.initial, input: Array(1) } }),
    ).toThrow(TraceValidationError);
    const note = { ...metadata, type: 'describe' };
    expect(() => prepareArrayTrace({ ...eventInput, events: [note, note] })).toThrow(
      /duplicate step ID/,
    );
    expect(() =>
      prepareArrayTrace({ ...eventInput, events: [{ ...note, type: 'complete' }, note] }),
    ).toThrow(/completion must be the final event/);
  });
});
