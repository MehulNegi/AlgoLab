import moduleUrl from '../../../../.build/teavm/javascript/algolab-java.mjs?url&no-inline';
import { runJavaProgram, type JavaPrograms } from './trace';
import type { WorkerReply, WorkerRequest } from '../worker-protocol';

let programs: JavaPrograms | undefined;

function send(reply: WorkerReply) {
  self.postMessage(reply);
}

self.addEventListener('message', async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    if (data.type === 'initialize') {
      const loaded: Partial<JavaPrograms> = await import(/* @vite-ignore */ moduleUrl);
      if (typeof loaded.traceBubbleSort !== 'function') {
        throw new Error('The Java module is missing its bundled entry point.');
      }
      programs = { traceBubbleSort: loaded.traceBubbleSort };
      send({ id: data.id, type: 'ready' });
    } else if (data.type === 'execute') {
      if (!programs) throw new Error('Java runtime is not initialized.');
      send({
        id: data.id,
        type: 'trace',
        trace: runJavaProgram(programs, data.algorithm, data.input),
      });
    }
  } catch (error) {
    send({
      id: data.id,
      type: 'error',
      message: (error instanceof Error ? error.message : String(error)).trim().slice(0, 1200),
    });
  }
});
