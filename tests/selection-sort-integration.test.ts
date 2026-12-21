import { spawnSync } from 'node:child_process';
import { delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import {
  algorithmRegistry,
  getImplementation,
  type AlgorithmRegistration,
} from '@/algorithms/registry';
import { runJavaProgram, type JavaPrograms } from '@/algorithms/runtimes/java/trace';
import { MAX_TRACE_EVENTS, recordArrayTrace } from '@/algorithms/recording';
import { selectionSort } from '@/algorithms/sorting/selection-sort/selection-sort';
import { resolveDisplayedLine } from '@/features/visualizer/source';
import {
  createExecutionRequest,
  prepareVisualizerTrace,
  type ExecutionUpdate,
} from '@/features/visualizer/session';
import type { ArrayTrace } from '@/execution/trace';
import type { LanguageId } from '@/algorithms/languages';

const entry = algorithmRegistry.get('selection-sort')!;
const descending = Array.from(
  { length: entry.constraints.maxSize },
  (_, i) => entry.constraints.maxSize - i,
);
const cases = [
  { input: [1, 2, 3, 4, 5], comparisons: 10, swaps: 0, reads: 20, writes: 0 },
  { input: [5, 4, 3, 2, 1], comparisons: 10, swaps: 2, reads: 24, writes: 4 },
  { input: [2, 1, 3, 4, 5], comparisons: 10, swaps: 1, reads: 22, writes: 2 },
  { input: [4, 4, 4, 4, 4], comparisons: 10, swaps: 0, reads: 20, writes: 0 },
  { input: [64, 25, 12, 22, 11], comparisons: 10, swaps: 3, reads: 26, writes: 6 },
  { input: [3, 0, -2, 3, -5, 0], comparisons: 15, swaps: 3, reads: 36, writes: 6 },
  { input: [], comparisons: 0, swaps: 0, reads: 0, writes: 0 },
  { input: [7], comparisons: 0, swaps: 0, reads: 0, writes: 0 },
  { input: descending, comparisons: 276, swaps: 12, reads: 576, writes: 24 },
];

function verify(raw: ArrayTrace, language: LanguageId, input: number[], expected: object) {
  expect(raw.id).toBe(entry.id);
  expect(raw.events.length).toBeLessThan(MAX_TRACE_EVENTS);
  const prepared = prepareVisualizerTrace(raw, input);
  const last = prepared.frameAt(prepared.finalStep);
  expect(last.metrics).toEqual(expected);
  expect(last.values).toEqual([...input].sort((a, b) => a - b));
  expect(last.operation).toBe('complete');
  const passes = Math.max(0, input.length - 1);
  expect(raw.events.filter(({ type }) => type === 'describe')).toHaveLength(passes);
  expect(
    raw.events.filter((event) => event.type === 'variable' && event.name === 'i'),
  ).toHaveLength(passes);
  const source = getImplementation(entry, language).source!;
  expect(source.algorithmView?.text).toContain('i + 1');
  expect(source.algorithmView?.text).not.toMatch(/observe|written/);
  for (const event of raw.events) {
    expect(event.source?.file).toBe(source.file);
    expect(resolveDisplayedLine(source, event.source, 'instrumented')).toBe(event.source?.line);
    if (event.type === 'compare' || event.type === 'swap' || event.type === 'highlight') {
      expect(resolveDisplayedLine(source, event.source, 'algorithm')).toBeGreaterThan(0);
    }
    if (event.type === 'complete') {
      expect(resolveDisplayedLine(source, event.source, 'algorithm')).toBeUndefined();
    }
  }
}

it('captures actual TypeScript operations, pass boundaries and minimum updates', () => {
  for (const { input, ...expected } of cases) {
    verify(recordArrayTrace(entry.id, input, selectionSort), 'typescript', input, expected);
  }
  const trace = recordArrayTrace(entry.id, [1, 4, 3, 2], selectionSort);
  const minima = trace.events.filter(
    (event) => event.type === 'variable' && event.name === 'minIndex',
  );
  expect(minima.map((event) => event.type === 'variable' && event.value)).toEqual([0, 1, 2, 3, 2]);
  expect(trace.events.filter((event) => event.type === 'swap')).toEqual([
    expect.objectContaining({ indices: [1, 3] }),
  ]);
});

it('dispatches to the generated Java Selection Sort independently of Bubble Sort', async () => {
  const filename = fileURLToPath(
    new URL('../.build/teavm/javascript/algolab-java.mjs', import.meta.url),
  );
  const programs = (await import(/* @vite-ignore */ filename)) as JavaPrograms;
  for (const { input, ...expected } of cases) {
    verify(runJavaProgram(programs, 'selection-sort', input), 'java', input, expected);
  }
  expect(runJavaProgram(programs, 'bubble-sort', [2, 1]).events[0].source?.file).toBe(
    'BubbleSort.java',
  );
});

const hasPython = spawnSync('python3', ['--version']).status === 0;
it.skipIf(!hasPython)('matches the same operation totals in the native Python recorder', () => {
  const result = spawnSync(
    'python3',
    [
      '-c',
      [
        'import json, sys',
        'from recording import record_array_trace',
        'from selection_sort import selection_sort',
        'print(json.dumps([record_array_trace("selection-sort", "selection_sort.py", values, selection_sort, 4000) for values in json.load(sys.stdin)]))',
      ].join('\n'),
    ],
    {
      env: {
        ...process.env,
        PYTHONPATH: [
          'src/algorithms/sorting/selection-sort',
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

it('registers one Selection Sort entry with three executable language slots', () => {
  expect(algorithmRegistry.entries.filter(({ id }) => id === 'selection-sort')).toEqual([entry]);
  expect(
    entry.implementations.map(({ language, status, runtime }) => [
      language,
      status,
      runtime.status,
    ]),
  ).toEqual([
    ['typescript', 'implemented', 'available'],
    ['python', 'implemented', 'available'],
    ['java', 'implemented', 'available'],
  ]);
});

it('discards a late Selection Sort result when switching algorithm and language', async () => {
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
  if (java.status !== 'implemented' || java.runtime.status !== 'available') {
    throw new Error('Expected registered Java Selection Sort.');
  }
  const selection: AlgorithmRegistration = {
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
  const previous = request.start(selection, [2, 1], 'java', publish);
  await running;
  await request.start(algorithmRegistry.get('bubble-sort')!, [3, 1], 'typescript', publish);
  finish(recordArrayTrace(entry.id, [2, 1], selectionSort));
  await previous;

  expect(dispose).toHaveBeenCalledOnce();
  expect(
    updates.flatMap((update) => (update.status === 'success' ? [update.trace.id] : [])),
  ).toEqual(['bubble-sort']);
});
