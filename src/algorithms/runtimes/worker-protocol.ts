import type { ExecutionTrace } from '@/execution/recursive-trace';

export type WorkerRequest =
  | { id: number; type: 'initialize' }
  | { id: number; type: 'execute'; algorithm: string; input: readonly number[] };

export type WorkerReply =
  | { id: number; type: 'ready' }
  | { id: number; type: 'trace'; trace: ExecutionTrace }
  | { id: number; type: 'error'; message: string };

export function isExecutionTraceEnvelope(value: unknown): value is ExecutionTrace {
  if (!value || typeof value !== 'object') return false;
  const trace = value as Partial<ExecutionTrace>;
  return (
    (trace.kind === 'array' ||
      (trace.kind === 'recursive' && typeof trace.rootArray === 'string')) &&
    typeof trace.id === 'string' &&
    Array.isArray(trace.initial?.input) &&
    Array.isArray(trace.events)
  );
}
