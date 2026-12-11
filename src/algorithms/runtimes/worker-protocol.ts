import type { ArrayTrace } from '@/execution/trace';

export type WorkerRequest =
  | { id: number; type: 'initialize' }
  | { id: number; type: 'execute'; algorithm: string; input: readonly number[] };

export type WorkerReply =
  | { id: number; type: 'ready' }
  | { id: number; type: 'trace'; trace: ArrayTrace }
  | { id: number; type: 'error'; message: string };

export function isArrayTraceEnvelope(value: unknown): value is ArrayTrace {
  if (!value || typeof value !== 'object') return false;
  const trace = value as Partial<ArrayTrace>;
  return (
    trace.kind === 'array' &&
    typeof trace.id === 'string' &&
    Array.isArray(trace.initial?.input) &&
    Array.isArray(trace.events)
  );
}
