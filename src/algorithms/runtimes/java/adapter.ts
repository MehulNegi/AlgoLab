import { createWorkerAdapter } from '../worker-adapter';

function createWorker() {
  return new Worker(new URL('./java.worker.ts', import.meta.url), { type: 'module' });
}

export function createJavaAdapter(algorithm: string, spawn = createWorker) {
  return createWorkerAdapter('java', 'Java', algorithm, spawn);
}
