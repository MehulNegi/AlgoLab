import { describe, expect, it, vi } from 'vitest';
import {
  algorithmRegistry,
  createAlgorithmRegistry,
  getImplementation,
  isImplemented,
  type AlgorithmRegistration,
} from '@/algorithms/registry';
import { recordArrayTrace } from '@/algorithms/recording';
import type { RuntimeSession } from '@/algorithms/runtimes/runtime';
import {
  detailSearch,
  readPreferredLanguage,
  resolveDetailLanguage,
  writePreferredLanguage,
} from '@/features/dsa/languagePreference';
import {
  createExecutionRequest,
  runRegisteredAlgorithm,
  type ExecutionUpdate,
} from '@/features/visualizer/session';

const bubble = algorithmRegistry.get('bubble-sort')!;
const typescript = getImplementation(bubble, 'typescript');
if (typescript.status !== 'implemented' || typescript.runtime.status !== 'available') {
  throw new Error('Expected a runnable TypeScript registration.');
}
const adapter = typescript.runtime.adapter;

function withRuntime(initialize: typeof adapter.initialize): AlgorithmRegistration {
  return {
    ...bubble,
    implementations: [
      {
        ...typescript,
        status: 'implemented',
        runtime: { status: 'available', adapter: { ...adapter, initialize } },
      },
    ],
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('language implementations', () => {
  it('keeps source and runtime availability specific to each language', async () => {
    expect(typescript.source?.algorithmView?.lines).toBeDefined();
    expect(getImplementation(bubble, 'python')).toMatchObject({
      status: 'implemented',
      runtime: { status: 'available' },
      source: { file: 'bubble_sort.py', language: 'Python' },
    });
    expect(getImplementation(bubble, 'java')).toMatchObject({
      status: 'implemented',
      runtime: { status: 'available' },
      source: { file: 'BubbleSort.java', language: 'Java' },
    });
    expect(getImplementation(undefined, 'python').status).toBe('planned');
    const python = {
      language: 'python',
      status: 'implemented',
      runtime: { status: 'unavailable', reason: 'Worker unavailable.' },
    } as const;
    const multi = {
      ...bubble,
      implementations: [typescript, getImplementation(bubble, 'java'), python],
    };
    expect(createAlgorithmRegistry([multi]).entries.filter(isImplemented)).toHaveLength(1);
    await expect(runRegisteredAlgorithm(multi, [2, 1], { language: 'python' })).rejects.toThrow(
      'Worker unavailable.',
    );
  });

  it('rejects duplicate language registrations and mismatched source or runtime', () => {
    expect(() =>
      createAlgorithmRegistry([{ ...bubble, implementations: [typescript, typescript] }]),
    ).toThrow(/Duplicate typescript/);
    expect(() =>
      createAlgorithmRegistry([
        { ...bubble, implementations: [{ ...typescript, language: 'python' }] },
      ]),
    ).toThrow(/Runtime language mismatch/);
    expect(() =>
      createAlgorithmRegistry([
        {
          ...bubble,
          implementations: [
            { ...typescript, source: { file: 'x.java', language: 'Java', text: '' } },
          ],
        },
      ]),
    ).toThrow(/Source language mismatch/);
  });

  it('executes the TypeScript trace with the existing frames and metrics', async () => {
    const phase = vi.fn();
    const input = Object.freeze([0, -1, -2]);
    const trace = await runRegisteredAlgorithm(bubble, input, { onPhase: phase });
    expect(phase.mock.calls).toEqual([['loading'], ['running']]);
    expect(trace.initialInput).toEqual(input);
    expect(trace.frameAt(trace.finalStep)).toMatchObject({
      values: [-2, -1, 0],
      metrics: { comparisons: 3, swaps: 3 },
    });
  });
});

describe('asynchronous execution lifecycle', () => {
  it('reports initialization and execution failures and disposes acquired resources', async () => {
    const request = createExecutionRequest();
    const publish = vi.fn();
    await request.start(
      withRuntime(async () => {
        throw new Error('Load failed');
      }),
      [],
      'typescript',
      publish,
    );
    const dispose = vi.fn();
    await request.start(
      withRuntime(async () => ({
        execute: async () => {
          throw new Error('Execution failed');
        },
        dispose,
      })),
      [],
      'typescript',
      publish,
    );
    expect(publish.mock.calls.flat()).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Load failed' },
      { status: 'loading' },
      { status: 'running' },
      { status: 'error', message: 'Execution failed' },
    ]);
    expect(dispose).toHaveBeenCalledOnce();
  });

  it('discards an old result that finishes after a replacement trace', async () => {
    const stale = deferred<ReturnType<typeof recordArrayTrace>>();
    const started = deferred<AbortSignal>();
    const dispose = vi.fn();
    const entry = withRuntime(async () => ({
      execute: async (_input, signal) => {
        started.resolve(signal);
        return stale.promise;
      },
      dispose,
    }));
    const request = createExecutionRequest();
    const publish = vi.fn<(state: ExecutionUpdate) => void>();
    const previous = request.start(entry, [8], 'typescript', publish);
    const signal = await started.promise;
    await request.start(bubble, [2, 1], 'typescript', publish);
    stale.resolve(recordArrayTrace('stale', [8], () => {}));
    await previous;
    expect(signal.aborted).toBe(true);
    expect(dispose).toHaveBeenCalledOnce();
    const inputs = publish.mock.calls.flatMap(([state]) =>
      state.status === 'success' ? [state.trace.initialInput] : [],
    );
    expect(inputs).toEqual([[2, 1]]);
  });

  it('disposes late initialization without starting execution after cancellation', async () => {
    const ready = deferred<RuntimeSession>();
    const dispose = vi.fn();
    const execute = vi.fn();
    const request = createExecutionRequest();
    const publish = vi.fn();
    const finished = request.start(
      withRuntime(() => ready.promise),
      [],
      'typescript',
      publish,
    );
    request.cancel();
    ready.resolve({ execute, dispose });
    await finished;
    expect(dispose).toHaveBeenCalledOnce();
    expect(execute).not.toHaveBeenCalled();
    expect(publish.mock.calls.flat()).toEqual([{ status: 'loading' }]);
  });
});

it('persists explicit language preferences and gives a valid shared URL precedence across tabs', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  expect(readPreferredLanguage(storage)).toBe('typescript');
  writePreferredLanguage(storage, 'java');
  expect(readPreferredLanguage(storage)).toBe('java');
  expect(resolveDetailLanguage('?lang=python', readPreferredLanguage(storage))).toBe('python');
  expect(resolveDetailLanguage(detailSearch('visualize', 'python'), 'java')).toBe('python');
  expect(resolveDetailLanguage(detailSearch('code', 'python'), 'java')).toBe('python');
  expect(resolveDetailLanguage('?lang=invalid', 'java')).toBe('java');
  expect(readPreferredLanguage(storage)).toBe('java');
});
