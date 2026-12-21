import {
  MAX_ABSOLUTE_VALUE,
  MAX_INPUT_SIZE,
  validateInput,
  getImplementation,
  implementationMessage,
  type AlgorithmRegistration,
} from '@/algorithms/registry';
import type { LanguageId } from '@/algorithms/languages';
import { MAX_TRACE_EVENTS } from '@/algorithms/recording';
import { prepareArrayTrace } from '@/execution/interpreter';
import type { PreparedExecutionTrace } from '@/execution/trace';
import type { ExecutionTrace } from '@/execution/recursive-trace';
import { prepareRecursiveTrace } from '@/execution/recursive-interpreter';

export function sameInput(left: readonly unknown[], right: readonly unknown[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/** Apply workspace budgets before the interpreter eagerly allocates frames. */
export function prepareVisualizerTrace(
  raw: ExecutionTrace,
  input: readonly number[],
): PreparedExecutionTrace {
  if (raw.events.length > MAX_TRACE_EVENTS || raw.initial.input.length > MAX_INPUT_SIZE) {
    throw new RangeError(
      `Traces support up to ${MAX_TRACE_EVENTS} events and ${MAX_INPUT_SIZE} cells.`,
    );
  }
  if (!sameInput(input, raw.initial.input)) {
    throw new Error('The trace initial input must match the submitted array.');
  }
  const variables = new Set(Object.keys(raw.kind === 'array' ? (raw.initial.variables ?? {}) : {}));
  const checkText = (value: unknown) => {
    if (typeof value === 'string' && value.length > 512) {
      throw new RangeError('Trace text fields are limited to 512 characters.');
    }
  };
  checkText(raw.id);
  for (const [key, value] of Object.entries(
    raw.kind === 'array' ? (raw.initial.variables ?? {}) : {},
  )) {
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
      if (raw.kind === 'array') variables.add(event.name);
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

  return raw.kind === 'recursive' ? prepareRecursiveTrace(raw) : prepareArrayTrace(raw);
}

export async function runRegisteredAlgorithm(
  entry: AlgorithmRegistration,
  input: readonly number[],
  {
    language = 'typescript',
    signal = new AbortController().signal,
    onPhase,
  }: {
    language?: LanguageId;
    signal?: AbortSignal;
    onPhase?: (phase: 'loading' | 'running') => void;
  } = {},
): Promise<PreparedExecutionTrace> {
  const implementation = getImplementation(entry, language);
  if (implementation.status !== 'implemented' || implementation.runtime.status !== 'available') {
    throw new Error(implementationMessage(implementation));
  }
  signal.throwIfAborted();
  const submitted = Object.freeze([...input]);
  validateInput(submitted, implementation.constraints ?? entry.constraints);

  const { adapter } = implementation.runtime;
  if (!adapter.isReady?.()) onPhase?.('loading');
  signal.throwIfAborted();
  const session = await adapter.initialize(signal);
  let disposal: Promise<void> | undefined;
  const dispose = () => {
    disposal ??= Promise.resolve().then(() => session.dispose());
    return disposal;
  };
  const disposeAborted = () => {
    void dispose().catch(() => {});
  };
  signal.addEventListener('abort', disposeAborted, { once: true });
  try {
    signal.throwIfAborted();
    onPhase?.('running');
    signal.throwIfAborted();
    const raw = await session.execute(submitted, signal);
    signal.throwIfAborted();
    if (raw.kind !== (entry.traceKind ?? 'array'))
      throw new Error('Unexpected execution trace type.');
    const trace = prepareVisualizerTrace(raw, submitted);
    await dispose();
    signal.throwIfAborted();
    return trace;
  } catch (error) {
    await dispose().catch(() => {});
    throw error;
  } finally {
    signal.removeEventListener('abort', disposeAborted);
  }
}

export type ExecutionUpdate =
  | { status: 'idle' | 'loading' | 'running' }
  | { status: 'success'; trace: PreparedExecutionTrace }
  | { status: 'error'; message: string };

/** Retire obsolete work even if a runtime cannot interrupt it. */
export function createExecutionRequest() {
  let current: AbortController | undefined;
  function cancel() {
    const pending = current;
    current = undefined;
    pending?.abort();
  }
  return {
    cancel,
    async start(
      entry: AlgorithmRegistration,
      input: readonly number[],
      language: LanguageId,
      update: (state: ExecutionUpdate) => void,
    ) {
      cancel();
      const request = new AbortController();
      current = request;
      const publish = (state: ExecutionUpdate) => {
        if (current === request) update(state);
      };
      try {
        const trace = await runRegisteredAlgorithm(entry, input, {
          language,
          signal: request.signal,
          onPhase: (status) => publish({ status }),
        });
        publish({ status: 'success', trace });
      } catch (error) {
        publish({
          status: 'error',
          message: error instanceof Error ? error.message : 'Execution failed.',
        });
      } finally {
        if (current === request) current = undefined;
      }
    },
  };
}
