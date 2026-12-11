import { spawnSync } from 'node:child_process';
import { delimiter } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { algorithmRegistry, getImplementation } from '@/algorithms/registry';
import { createPythonAdapter } from '@/algorithms/runtimes/python/adapter';
import type { WorkerRequest, WorkerReply } from '@/algorithms/runtimes/worker-protocol';
import { recordArrayTrace } from '@/algorithms/recording';
import type { ArrayTrace } from '@/execution/trace';
import {
  createExecutionRequest,
  prepareVisualizerTrace,
  runRegisteredAlgorithm,
} from '@/features/visualizer/session';
import { resolveDisplayedLine } from '@/features/visualizer/source';

class TestWorker extends EventTarget {
  postMessage = vi.fn<(request: WorkerRequest) => void>();
  terminate = vi.fn();
  reply(message: WorkerReply) {
    this.dispatchEvent(new MessageEvent('message', { data: message }));
  }
  get lastRequest() {
    return this.postMessage.mock.lastCall![0];
  }
}

const bubble = algorithmRegistry.get('bubble-sort')!;
function fixture() {
  const workers: TestWorker[] = [];
  const adapter = createPythonAdapter('bubble-sort', () => {
    const worker = new TestWorker();
    workers.push(worker);
    return worker as unknown as Worker;
  });
  return { adapter, workers };
}

const syntheticTrace = recordArrayTrace('bubble-sort', [1], () => {});

describe('Pyodide worker adapter', () => {
  it('starts lazily, ignores stale replies, and keeps a successful worker warm', async () => {
    const { adapter, workers } = fixture();
    const signal = new AbortController().signal;
    expect(workers).toHaveLength(0);
    const loading = adapter.initialize(signal);
    const [worker] = workers;
    worker.reply({ id: worker.lastRequest.id + 1, type: 'error', message: 'stale' });
    worker.reply({ id: worker.lastRequest.id, type: 'ready' });
    const session = await loading;
    const execution = session.execute([1], signal);
    expect(worker.lastRequest).toMatchObject({
      type: 'execute',
      algorithm: 'bubble-sort',
      input: [1],
    });
    worker.reply({ id: worker.lastRequest.id, type: 'trace', trace: syntheticTrace });
    await expect(execution).resolves.toBe(syntheticTrace);
    session.dispose();
    expect(adapter.isReady?.()).toBe(true);
    const warm = await adapter.initialize(signal);
    const next = warm.execute([1], signal);
    worker.reply({ id: worker.lastRequest.id, type: 'trace', trace: syntheticTrace });
    await next;
    warm.dispose();
    expect(workers).toHaveLength(1);
    adapter.releaseIdle?.();
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(adapter.isReady?.()).toBe(false);
  });

  it('reports failure, starts fresh on retry, and terminates an active execution', async () => {
    const { adapter, workers } = fixture();
    const controller = new AbortController();
    const loading = adapter.initialize(controller.signal);
    const [failed] = workers;
    failed.reply({ id: failed.lastRequest.id, type: 'error', message: 'network' });
    await expect(loading).rejects.toThrow(/initialize Python.*network/);
    expect(failed.terminate).toHaveBeenCalledOnce();

    const retry = adapter.initialize(controller.signal);
    const worker = workers[1];
    worker.reply({ id: worker.lastRequest.id, type: 'ready' });
    const session = await retry;
    const running = session.execute([1], controller.signal);
    controller.abort();
    await expect(running).rejects.toMatchObject({ name: 'AbortError' });
    worker.reply({ id: worker.lastRequest.id, type: 'trace', trace: syntheticTrace });
    session.dispose();
    expect(worker.terminate).toHaveBeenCalledOnce();

    const recovered = adapter.initialize(new AbortController().signal);
    const fresh = workers[2];
    fresh.reply({ id: fresh.lastRequest.id, type: 'ready' });
    (await recovered).dispose();
    expect(fresh.terminate).toHaveBeenCalledOnce();
  });

  it('rejects malformed responses and releases their worker', async () => {
    const { adapter, workers } = fixture();
    const signal = new AbortController().signal;
    const loading = adapter.initialize(signal);
    const [worker] = workers;
    worker.reply({ id: worker.lastRequest.id, type: 'ready' });
    const session = await loading;
    const execution = session.execute([1], signal);
    worker.reply({ id: worker.lastRequest.id, type: 'trace', trace: {} as ArrayTrace });
    await expect(execution).rejects.toThrow(/invalid response/);
    session.dispose();
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('recovers from a Python execution error on the next run', async () => {
    const { adapter, workers } = fixture();
    const signal = new AbortController().signal;
    const loading = adapter.initialize(signal);
    const [worker] = workers;
    worker.reply({ id: worker.lastRequest.id, type: 'ready' });
    const session = await loading;
    const execution = session.execute([1], signal);
    worker.reply({ id: worker.lastRequest.id, type: 'error', message: 'trace limit' });
    await expect(execution).rejects.toThrow('trace limit');
    session.dispose();
    expect(worker.terminate).toHaveBeenCalledOnce();
    const retry = adapter.initialize(signal);
    const fresh = workers[1];
    fresh.reply({ id: fresh.lastRequest.id, type: 'ready' });
    const recovered = await retry;
    const result = recovered.execute([1], signal);
    fresh.reply({ id: fresh.lastRequest.id, type: 'trace', trace: syntheticTrace });
    await expect(result).resolves.toBe(syntheticTrace);
    recovered.dispose();
    adapter.releaseIdle?.();
  });

  it('cancels loading on language change and discards the retired worker response', async () => {
    const { adapter, workers } = fixture();
    const entry = {
      ...bubble,
      implementations: bubble.implementations.map((implementation) =>
        implementation.language === 'python'
          ? ({
              language: 'python',
              status: 'implemented',
              runtime: { status: 'available', adapter },
            } as const)
          : implementation,
      ),
    };
    const request = createExecutionRequest();
    const publish = vi.fn();
    const loading = request.start(entry, [1], 'python', publish);
    const [worker] = workers;
    const replacement = request.start(entry, [2, 1], 'typescript', publish);
    worker.reply({ id: worker.lastRequest.id, type: 'ready' });
    await Promise.all([loading, replacement]);
    expect(worker.terminate).toHaveBeenCalledOnce();
    const results = publish.mock.calls
      .flat()
      .filter(({ status }) => ['success', 'error'].includes(status));
    expect(results).toEqual([
      { status: 'success', trace: expect.objectContaining({ initialInput: [2, 1] }) },
    ]);
  });
});

// Optional on machines running only Node. The native test command independently exercises CPython.
const hasPython = spawnSync('python3', ['--version']).status === 0;
it.skipIf(!hasPython)(
  'replays native Python events and matches TypeScript on reference and edge inputs',
  async () => {
    const inputs = [
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [2, 1, 3, 4, 5],
      [4, 0, -2, 0, 4],
      [7, 7, 7, 7],
      [],
      [7],
    ];
    const references = [
      { comparisons: 4, swaps: 0, reads: 8, writes: 0 },
      { comparisons: 10, swaps: 10, reads: 40, writes: 20 },
      { comparisons: 7, swaps: 1, reads: 16, writes: 2 },
    ];
    const native = spawnSync(
      'python3',
      [
        '-c',
        [
          'import json, sys',
          'from bubble_sort import bubble_sort',
          'from recording import record_array_trace',
          'print(json.dumps([record_array_trace("bubble-sort", "bubble_sort.py", values, bubble_sort, 4000) for values in json.load(sys.stdin)]))',
        ].join('\n'),
      ],
      {
        env: {
          ...process.env,
          PYTHONPATH: ['src/algorithms/sorting/bubble-sort', 'src/algorithms/runtimes/python'].join(
            delimiter,
          ),
        },
        input: JSON.stringify(inputs),
        encoding: 'utf8',
      },
    );
    expect(native.status, native.stderr).toBe(0);
    const traces = JSON.parse(native.stdout) as ArrayTrace[];
    expect(traces).toHaveLength(inputs.length);
    const source = getImplementation(bubble, 'python').source!;
    expect(source.algorithmView?.text).not.toContain('observe');
    for (const [index, raw] of traces.entries()) {
      const input = inputs[index];
      const python = prepareVisualizerTrace(raw, input);
      const typescript = await runRegisteredAlgorithm(bubble, input);
      const pyFinal = python.frameAt(python.finalStep);
      const tsFinal = typescript.frameAt(typescript.finalStep);
      expect(pyFinal.values).toEqual(tsFinal.values);
      expect(pyFinal.metrics).toEqual(tsFinal.metrics);
      if (references[index]) expect(pyFinal.metrics).toEqual(references[index]);
      expect(raw.events.some(({ type }) => type === 'describe')).toBe([0, 2, 3, 4].includes(index));
      for (const event of raw.events) {
        expect(resolveDisplayedLine(source, event.source, 'instrumented')).toBe(event.source!.line);
        const clean = resolveDisplayedLine(source, event.source, 'algorithm');
        if (event.type === 'complete') expect(clean).toBeUndefined();
        else expect(clean).toBeDefined();
      }
    }
  },
);
