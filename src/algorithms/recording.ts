import type { ArrayEvent, ArrayTrace } from '@/execution/trace';

export type ArrayObserver = (event: ArrayEvent) => void;
export const MAX_TRACE_EVENTS = 4_000;

/** Capture the initial input and record only events explicitly emitted by the caller. */
export function recordArrayTrace(
  id: string,
  input: readonly number[],
  run: (values: number[], emit: ArrayObserver) => void,
): ArrayTrace {
  const initial = [...input];
  const events: ArrayEvent[] = [];
  run([...initial], (event) => {
    if (events.length >= MAX_TRACE_EVENTS) {
      throw new RangeError(`A visualizer trace can contain at most ${MAX_TRACE_EVENTS} events.`);
    }
    events.push(structuredClone(event));
  });
  return {
    kind: 'array',
    id,
    initial: { id: 'initial', description: 'Load the input array.', input: initial },
    events: events.slice(),
  };
}
