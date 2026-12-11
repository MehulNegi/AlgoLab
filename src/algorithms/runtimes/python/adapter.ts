import { createWorkerAdapter } from '../worker-adapter';

function createWorker() {
  return new Worker(new URL('./pyodide.worker.ts', import.meta.url), { type: 'module' });
}

export function createPythonAdapter(algorithm: string, spawn = createWorker) {
  return createWorkerAdapter('python', 'Python', algorithm, spawn);
}
