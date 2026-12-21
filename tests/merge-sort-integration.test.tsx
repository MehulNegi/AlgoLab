import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { algorithmRegistry, getImplementation } from '@/algorithms/registry';
import { runJavaProgram, type JavaPrograms } from '@/algorithms/runtimes/java/trace';
import {
  recordRecursiveTrace,
  sourceSites,
  type RecursiveObserver,
} from '@/algorithms/recursive-recording';
import { mergeSort } from '@/algorithms/sorting/merge-sort/merge-sort';
import pythonSource from '@/algorithms/sorting/merge-sort/merge_sort.py?raw';
import tsSource from '@/algorithms/sorting/merge-sort/merge-sort.ts?raw';
import { MAX_TRACE_EVENTS } from '@/algorithms/recording';
import { prepareRecursiveTrace } from '@/execution/recursive-interpreter';
import { createPlaybackController } from '@/execution/playback';
import type { RecursiveTrace } from '@/execution/recursive-trace';
import { CallStack, RecursionTree } from '@/features/visualizer/RecursiveView';
import { createExecutionRequest, runRegisteredAlgorithm } from '@/features/visualizer/session';
import { resolveDisplayedLine } from '@/features/visualizer/source';

const entry = algorithmRegistry.get('merge-sort')!;
const tsSites = sourceSites(tsSource);
const record = (input: readonly number[]) =>
  recordRecursiveTrace(entry.id, input, 'merge-sort.ts', tsSites, mergeSort);
const cases = [
  [],
  [7],
  [1, 2, 3, 4],
  [5, 4, 3, 2, 1],
  [1, 2, 4, 3, 5],
  [3, 1, 3, 2, 1],
  [0, -2, 4, -5],
  [6, 1, 4, 2, 8, 0, 5],
  [8, 1, 6, 3, 7, 2, 5, 4],
  [12, 3, 22, 1, 17, 9, 11, 21, 4, 18, 2, 24, 8, 15, 5, 23, 16, 6, 20, 14, 10, 19, 7, 13],
];

describe('recursive array trace', () => {
  it('keeps array identity, local scopes and immutable shared snapshots across seeks', () => {
    const prepared = prepareRecursiveTrace(record([2, 2]));
    const frames = Array.from({ length: prepared.finalStep + 1 }, (_, index) =>
      prepared.frameAt(index),
    );
    const split = frames.find((frame) => frame.recursive.splits.root?.length === 2)!;
    expect(split.recursive.arrays.rootL).toEqual(split.recursive.arrays.rootR);
    expect(split.recursive.arrays.rootL).not.toBe(split.recursive.arrays.rootR);
    expect(renderToStaticMarkup(<RecursionTree state={split.recursive} />)).toMatch(
      /Left · Pending.*Right · Pending/,
    );
    const firstLeaf = frames.find((frame) => frame.operation === 'base')!;
    expect(firstLeaf.recursive.stack).toEqual(['root', 'rootL']);
    expect(firstLeaf.variables).toEqual({});
    expect(firstLeaf.recursive.calls.root.variables).toEqual({ mid: 1 });
    expect(firstLeaf.recursive.arrays).toBe(split.recursive.arrays);
    const compare = frames.find((frame) => frame.operation === 'compare')!;
    expect(compare.recursive.stack).toEqual(['root', 'rootM']);
    expect(renderToStaticMarkup(<CallStack state={compare.recursive} />)).toMatch(
      /Merge helper.*Executing.*Waiting for return/,
    );
    const copy = frames.find((frame) => frame.operation === 'copy')!;
    expect(copy.recursive.selected).toEqual({ array: 'rootL', index: 0 });
    expect(copy.recursive.merge?.written).toEqual([0]);
    const remainder = frames.filter((frame) => frame.operation === 'copy').at(-1)!;
    expect(remainder.recursive.compared).toBeUndefined();
    expect(compare.recursive.merge?.written).toEqual([]);
    expect(Object.isFrozen(copy.recursive.arrays.root)).toBe(true);
    expect(Object.isFrozen(copy.recursive.selected)).toBe(true);
    const playback = createPlaybackController(prepared);
    playback.jumpToEnd();
    expect(playback.getSnapshot().frame.recursive?.stack).toEqual([]);
    const target = frames.indexOf(compare);
    playback.seek(target);
    playback.previous();
    playback.next();
    expect(playback.getSnapshot().frame).toBe(compare);
    playback.dispose();
  });

  it('matches hand-traced logical access and recursion counts for two and three elements', () => {
    const two = prepareRecursiveTrace(record([2, 1]));
    expect(two.frameAt(two.finalStep).metrics).toEqual({
      comparisons: 1,
      reads: 6,
      writes: 4,
      swaps: 0,
      subarrayWrites: 2,
      mergeWrites: 2,
      auxiliaryElements: 2,
      sortingCalls: 3,
      maxDepth: 1,
      merges: 1,
    });
    // [3,1,2] has splits of lengths 3 and 2, five copies back, and three comparisons.
    const three = prepareRecursiveTrace(record([3, 1, 2]));
    expect(three.frameAt(three.finalStep).metrics).toEqual({
      comparisons: 3,
      reads: 16,
      writes: 10,
      swaps: 0,
      subarrayWrites: 5,
      mergeWrites: 5,
      auxiliaryElements: 5,
      sortingCalls: 5,
      maxDepth: 2,
      merges: 2,
    });
  });

  it('stays within the existing event budget even at the worst comparison count for 24 elements', () => {
    const input = [
      16, 24, 8, 12, 20, 4, 14, 22, 6, 10, 18, 2, 15, 23, 7, 11, 19, 3, 13, 21, 5, 9, 17, 1,
    ];
    const raw = record(input);
    const prepared = prepareRecursiveTrace(raw);
    expect(prepared.frameAt(prepared.finalStep).metrics).toMatchObject({
      comparisons: 89,
      sortingCalls: 47,
      maxDepth: 5,
      merges: 23,
      auxiliaryElements: 112,
    });
    expect(raw.events).toHaveLength(639);
    expect(raw.events.length).toBeLessThan(MAX_TRACE_EVENTS);
  });

  it.each([
    ['bad parent', 'enter', { parent: 'unrelated' }],
    ['duplicate array identity', 'subarray', { array: 'root' }],
    ['invalid source reference', 'subarray', { from: 'unknown' }],
    ['invalid subarray boundary', 'subarray', { end: 3 }],
    ['invalid comparison index', 'compare', { left: { array: 'rootL', index: 1 } }],
    ['invalid comparison reference', 'compare', { right: { array: 'unknown', index: 0 } }],
    ['mismatched return', 'return', { call: 'root' }],
    ['impossible copy value', 'copy', { value: 999 }],
    ['write outside the merge destination', 'copy', { to: { array: 'rootL', index: 0 } }],
    ['premature completion', 'compare', { type: 'complete' }],
    ['unknown operation', 'compare', { type: 'unknown' }],
  ])('rejects %s', (_name, type, changes) => {
    const trace = record([2, 1]);
    const index = trace.events.findIndex((event) => event.type === type);
    const events = trace.events.map((event, i) => (i === index ? { ...event, ...changes } : event));
    expect(() => prepareRecursiveTrace({ ...trace, events })).toThrow(/events\[/);
  });

  it('rejects a merge return before completion and a trace with no terminal event', () => {
    const trace = record([2, 1]);
    expect(() =>
      prepareRecursiveTrace({
        ...trace,
        events: trace.events.filter((event) => event.type !== 'merged'),
      }),
    ).toThrow(/before completion/);
    expect(() => prepareRecursiveTrace({ ...trace, events: trace.events.slice(0, -1) })).toThrow(
      /expected completion/,
    );
  });
});

function verifyRuntimeTrace(
  language: 'typescript' | 'python' | 'java',
  raw: RecursiveTrace,
  input: number[],
) {
  const reference = prepareRecursiveTrace(record(input));
  const observed = [...input];
  mergeSort(observed, () => {});
  expect(observed).toEqual([...input].sort((a, b) => a - b));
  const prepared = prepareRecursiveTrace(raw);
  expect(prepared.finalStep).toBe(reference.finalStep);
  expect(raw.events.length).toBeLessThan(MAX_TRACE_EVENTS);
  expect(prepared.frameAt(prepared.finalStep).values).toEqual(observed);
  const source = getImplementation(entry, language).source!;
  for (const [index, event] of raw.events.entries()) {
    const frame = prepared.frameAt(index + 1);
    const expected = reference.frameAt(index + 1);
    expect(frame.metrics).toEqual(expected.metrics);
    expect(frame.recursive).toEqual(expected.recursive);
    if (event.type === 'complete') continue;
    expect(resolveDisplayedLine(source, event.source, 'instrumented')).toBe(event.source?.line);
    const line = resolveDisplayedLine(source, event.source, 'algorithm');
    if (language === 'python' && (event.type === 'return' || event.type === 'merged') && !line)
      continue;
    expect(line).toBeDefined();
    if (event.type === 'compare')
      expect(source.algorithmView?.text.split('\n')[line! - 1]).toContain('<=');
  }
}

it('replays and maps actual TypeScript and TeaVM observations with matching results', async () => {
  const filename = fileURLToPath(
    new URL('../.build/teavm/javascript/algolab-java.mjs', import.meta.url),
  );
  const programs = (await import(/* @vite-ignore */ filename)) as JavaPrograms;
  for (const input of cases) {
    verifyRuntimeTrace('typescript', record(input), input);
    const java = runJavaProgram(programs, 'merge-sort', input);
    if (java.kind !== 'recursive') throw new Error('Expected a recursive Java trace.');
    verifyRuntimeTrace('java', java, input);
  }
});

const hasPython = spawnSync('python3', ['--version']).status === 0;
it.skipIf(!hasPython)('matches TypeScript with the actual native Python observer', () => {
  const native = spawnSync(
    'python3',
    [
      '-c',
      [
        'import json, sys',
        'from recording import record_recursive_operations',
        'from merge_sort import merge_sort',
        'print(json.dumps([record_recursive_operations(merge_sort, values, 4000) for values in json.load(sys.stdin)]))',
      ].join('\n'),
    ],
    {
      input: JSON.stringify(cases),
      encoding: 'utf8',
      env: {
        ...process.env,
        PYTHONDONTWRITEBYTECODE: '1',
        PYTHONPATH: 'src/algorithms/sorting/merge-sort:src/algorithms/runtimes/python',
      },
    },
  );
  expect(native.status, native.stderr).toBe(0);
  const operations = JSON.parse(native.stdout) as Parameters<RecursiveObserver>[][];
  const markers = sourceSites(pythonSource);
  for (const [index, input] of cases.entries()) {
    const trace = recordRecursiveTrace(
      entry.id,
      input,
      'merge_sort.py',
      markers,
      (_values, observe) => {
        for (const operation of operations[index]) observe(...operation);
      },
    );
    verifyRuntimeTrace('python', trace, input);
  }
});

it('discards a stale recursive result when a newer run supersedes it', async () => {
  const request = createExecutionRequest();
  const first: string[] = [];
  const second: string[] = [];
  const stale = request.start(entry, [3, 1, 2], 'typescript', (update) =>
    first.push(update.status),
  );
  const current = request.start(entry, [2, 1], 'typescript', (update) =>
    second.push(update.status),
  );
  await Promise.all([stale, current]);
  expect(first).not.toContain('success');
  expect(second.at(-1)).toBe('success');
  const trace = await runRegisteredAlgorithm(entry, [2, 1]);
  expect(trace.kind).toBe('recursive');
});
