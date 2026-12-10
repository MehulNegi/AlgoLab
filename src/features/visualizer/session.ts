import {
  MAX_ABSOLUTE_VALUE,
  MAX_INPUT_SIZE,
  validateInput,
  type AlgorithmRegistration,
} from '@/algorithms/registry';
import { MAX_TRACE_EVENTS } from '@/algorithms/recording';
import { prepareArrayTrace } from '@/execution/interpreter';
import type { ArrayTrace, PreparedArrayTrace } from '@/execution/trace';

export function sameInput(left: readonly unknown[], right: readonly unknown[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/** Apply workspace budgets before the interpreter eagerly allocates frames. */
export function prepareVisualizerTrace(
  raw: ArrayTrace,
  input: readonly number[],
): PreparedArrayTrace {
  if (raw.events.length > MAX_TRACE_EVENTS || raw.initial.input.length > MAX_INPUT_SIZE) {
    throw new RangeError(
      `Traces support up to ${MAX_TRACE_EVENTS} events and ${MAX_INPUT_SIZE} cells.`,
    );
  }
  if (!sameInput(input, raw.initial.input)) {
    throw new Error('The trace initial input must match the submitted array.');
  }
  const variables = new Set(Object.keys(raw.initial.variables ?? {}));
  const checkText = (value: unknown) => {
    if (typeof value === 'string' && value.length > 512) {
      throw new RangeError('Trace text fields are limited to 512 characters.');
    }
  };
  checkText(raw.id);
  for (const [key, value] of Object.entries(raw.initial.variables ?? {})) {
    checkText(key);
    checkText(value);
  }
  for (const step of [raw.initial, ...raw.events]) {
    checkText(step.id);
    checkText(step.description);
    checkText(step.source?.file);
  }
  for (const event of raw.events) {
    if (event.type === 'variable') {
      variables.add(event.name);
      checkText(event.name);
      checkText(event.value);
    }
    if (event.type === 'highlight' && event.indices.length > MAX_INPUT_SIZE) {
      throw new RangeError('A highlight can contain at most 64 indices.');
    }
    if (
      event.type === 'write' &&
      (typeof event.value !== 'number' ||
        !Number.isSafeInteger(event.value) ||
        Math.abs(event.value) > MAX_ABSOLUTE_VALUE)
    ) {
      throw new RangeError('Visualizer writes must use integers within the workspace value limit.');
    }
  }
  if (variables.size > 64) throw new RangeError('A trace can contain at most 64 named variables.');

  return prepareArrayTrace(raw);
}

export function runRegisteredAlgorithm(entry: AlgorithmRegistration, input: readonly number[]) {
  if (entry.availability === 'unimplemented') {
    throw new Error(`${entry.name} has no registered implementation.`);
  }
  validateInput(input, entry.constraints);
  return prepareVisualizerTrace(entry.execute([...input]), input);
}
