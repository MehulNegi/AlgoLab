import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { algorithmRegistry, getImplementation } from '@/algorithms/registry';
import { createJavaAdapter } from '@/algorithms/runtimes/java/adapter';
import { isJavaInt, runJavaProgram, type JavaPrograms } from '@/algorithms/runtimes/java/trace';
import type { WorkerReply, WorkerRequest } from '@/algorithms/runtimes/worker-protocol';
import { prepareVisualizerTrace, runRegisteredAlgorithm } from '@/features/visualizer/session';
import { resolveDisplayedLine } from '@/features/visualizer/source';

const bubbleSort = algorithmRegistry.get('bubble-sort')!;
const generated = fileURLToPath(
  new URL('../.build/teavm/javascript/algolab-java.mjs', import.meta.url),
);

describe('TeaVM-generated Java program', () => {
  it('rejects fractions, overflow and unsupported workspace inputs before conversion', () => {
    expect(
      [-2147483648, 2147483647, -2147483649, 2147483648, Infinity, 1.5, '2'].map(isJavaInt),
    ).toEqual([true, true, false, false, false, false, false]);
    const traceBubbleSort = vi.fn();
    for (const input of [[2147483648], [-2147483649], [1.5], [1000], Array(25).fill(0)]) {
      expect(() => runJavaProgram({ traceBubbleSort }, 'bubble-sort', input)).toThrow(RangeError);
    }
    expect(() => runJavaProgram({ traceBubbleSort }, 'unknown', [])).toThrow(/Unknown bundled/);
    expect(traceBubbleSort).not.toHaveBeenCalled();
  });

  it('replays actual emitted events and maps them to the two Java sources', async () => {
    const programs = (await import(/* @vite-ignore */ generated)) as JavaPrograms;
    const implementation = getImplementation(bubbleSort, 'java');
    expect(implementation).toMatchObject({
      status: 'implemented',
      runtime: { status: 'available' },
    });
    const source = implementation.source!;
    expect(source.algorithmView?.text).toContain('int temp = values[j];');
    expect(source.algorithmView?.text).not.toContain('observe');
    for (const input of [
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [2, 1, 3, 4, 5],
      [4, 0, -2, 0, 4],
      [7, 7, 7, 7],
      [],
      [7],
      [1, 3, 2],
      Array.from({ length: 24 }, (_, i) => 24 - i),
    ]) {
      const raw = runJavaProgram(programs, 'bubble-sort', Object.freeze(input));
      const java = prepareVisualizerTrace(raw, input);
      const typescript = await runRegisteredAlgorithm(bubbleSort, input);
      expect(java.frameAt(java.finalStep)).toMatchObject({
        values: typescript.frameAt(typescript.finalStep).values,
        metrics: typescript.frameAt(typescript.finalStep).metrics,
        operation: 'complete',
      });
      expect(
        raw.events.filter(({ type }) => type === 'describe').map(({ description }) => description),
      ).toEqual(
        Array.from({ length: typescript.finalStep }, (_, i) => typescript.frameAt(i + 1))
          .filter(({ operation }) => operation === 'describe')
          .map(({ description }) => description),
      );
      for (const event of raw.events) {
        expect(resolveDisplayedLine(source, event.source, 'instrumented')).toBe(event.source!.line);
        const cleanLine = resolveDisplayedLine(source, event.source, 'algorithm');
        if (event.type === 'complete') expect(cleanLine).toBeUndefined();
        else expect(cleanLine).toBeDefined();
        if (event.type === 'compare') {
          expect(source.algorithmView?.text.split('\n')[cleanLine! - 1].trim()).toBe(
            'if (values[j] > values[j + 1]) {',
          );
        }
      }
    }
  });

  it('caps Java emission before sending another event', async () => {
    const programs = (await import(/* @vite-ignore */ generated)) as JavaPrograms;
    const emitted = vi.fn();
    expect(() => programs.traceBubbleSort(Int32Array.of(2, 1), emitted, 1)).toThrow();
    expect(emitted).toHaveBeenCalledOnce();
  });
});

class TestWorker extends EventTarget {
  postMessage = vi.fn<(message: WorkerRequest) => void>();
  terminate = vi.fn();
  reply(message: Omit<Extract<WorkerReply, { type: 'error' }>, 'id'> | { type: 'ready' }) {
    const id = this.postMessage.mock.lastCall![0].id;
    this.dispatchEvent(new MessageEvent('message', { data: { ...message, id } }));
  }
}

it('labels Java errors, discards abandoned workers, and retries with a fresh worker', async () => {
  const workers: TestWorker[] = [];
  const adapter = createJavaAdapter('bubble-sort', () => {
    const worker = new TestWorker();
    workers.push(worker);
    return worker as unknown as Worker;
  });
  const signal = new AbortController();
  const failed = adapter.initialize(signal.signal);
  workers[0].reply({ type: 'error', message: 'module missing' });
  await expect(failed).rejects.toThrow(/initialize Java.*module missing/);
  expect(workers[0].terminate).toHaveBeenCalledOnce();

  const load = adapter.initialize(signal.signal);
  workers[1].reply({ type: 'ready' });
  const session = await load;
  const running = session.execute([2, 1], signal.signal);
  signal.abort();
  await expect(running).rejects.toMatchObject({ name: 'AbortError' });
  session.dispose();
  expect(workers[1].terminate).toHaveBeenCalledOnce();

  const recover = adapter.initialize(new AbortController().signal);
  workers[2].reply({ type: 'ready' });
  (await recover).dispose();
  expect(workers).toHaveLength(3);
});
