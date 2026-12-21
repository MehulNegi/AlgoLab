import {
  TraceValidationError,
  type ArrayFrame,
  type PreparedArrayTrace,
  type SourceLocation,
  type TraceValue,
  type Variables,
} from './trace';

export function object(value: unknown, location: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TraceValidationError(location, 'expected an object');
  }
  return value as Record<string, unknown>;
}

export function nonempty(value: unknown, location: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TraceValidationError(location, 'expected a nonempty string');
  }
  return value;
}

export function list(value: unknown, location: string): unknown[] {
  if (!Array.isArray(value)) throw new TraceValidationError(location, 'expected an array');
  return value;
}

function scalar(value: unknown, location: string): TraceValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  throw new TraceValidationError(location, 'expected a string, finite number, boolean, or null');
}

export function sourceAt(value: unknown, location: string): SourceLocation | undefined {
  if (value === undefined) return undefined;
  const { line, file } = object(value, location);
  if (typeof line !== 'number' || !Number.isSafeInteger(line) || line < 1) {
    throw new TraceValidationError(location, 'expected a positive integer line number');
  }
  return Object.freeze(file === undefined ? { line } : { line, file: nonempty(file, location) });
}

export function indexAt(value: unknown, length: number, location: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value >= length) {
    throw new TraceValidationError(location, `expected an integer index in [0, ${length})`);
  }
  return value;
}

const noHighlights: readonly number[] = Object.freeze([]);
const emptyVariables: Variables = Object.freeze({});
const zeroMetrics = Object.freeze({ comparisons: 0, swaps: 0, reads: 0, writes: 0 });

/** Validate and take immutable snapshots of an untrusted trace. */
export function prepareArrayTrace(input: unknown): PreparedArrayTrace {
  const trace = object(input, 'trace');
  if (trace.kind !== 'array') throw new TraceValidationError('trace.kind', 'expected array');
  const id = nonempty(trace.id, 'trace.id');
  const initial = object(trace.initial, 'initial');
  const initialInput = Object.freeze(
    Array.from(list(initial.input, 'initial.input'), (value, index) =>
      scalar(value, `initial.input[${index}]`),
    ),
  );
  const variables =
    initial.variables === undefined
      ? emptyVariables
      : Object.freeze(
          Object.fromEntries(
            Object.entries(object(initial.variables, 'initial.variables')).map(([name, value]) => [
              nonempty(name, 'initial.variables'),
              scalar(value, `initial.variables.${name}`),
            ]),
          ),
        );
  const first: ArrayFrame = Object.freeze({
    id: nonempty(initial.id, 'initial.id'),
    description: nonempty(initial.description, 'initial.description'),
    source: sourceAt(initial.source, 'initial.source'),
    operation: 'initial',
    values: initialInput,
    variables,
    highlights: noHighlights,
    metrics: zeroMetrics,
  });
  const frames = [first];
  const ids = new Set([first.id]);
  for (const [index, entry] of list(trace.events, 'trace.events').entries()) {
    const location = `events[${index}]`;
    const previous = frames[frames.length - 1];
    if (previous.operation === 'complete') {
      throw new TraceValidationError(location, 'completion must be the final event');
    }
    const event = object(entry, location);
    const frame = interpretEvent(previous, event, location);
    if (ids.has(frame.id)) throw new TraceValidationError(location, 'duplicate step ID');
    ids.add(frame.id);
    frames.push(frame);
  }

  return prepareFrames({ id, kind: 'array', initialInput }, frames);
}

export function prepareFrames<Metadata extends object, Frame>(
  metadata: Metadata,
  frames: readonly Frame[],
) {
  const finalStep = frames.length - 1;
  return Object.freeze({
    ...metadata,
    finalStep,
    frameAt(step: number) {
      if (!Number.isSafeInteger(step) || step < 0 || step > finalStep) {
        throw new RangeError(`Expected an integer step in [0, ${finalStep}]`);
      }
      return frames[step];
    },
  });
}

function interpretEvent(
  previous: ArrayFrame,
  event: Record<string, unknown>,
  location: string,
): ArrayFrame {
  const id = nonempty(event.id, `${location}.id`);
  const description = nonempty(event.description, `${location}.description`);
  const source = sourceAt(event.source, `${location}.source`);
  const operation = event.type;
  let { values, variables, metrics } = previous;
  let highlights = noHighlights;
  const index = (value: unknown) => indexAt(value, previous.values.length, location);
  const count = (metric: keyof typeof metrics) => {
    metrics = Object.freeze({ ...metrics, [metric]: (metrics[metric] ?? 0) + 1 });
  };

  switch (operation) {
    case 'compare':
    case 'swap': {
      const indices = list(event.indices, location);
      if (operation === 'compare' && indices.length === 1) {
        highlights = Object.freeze([index(indices[0])]);
        count('comparisons');
        break;
      }
      if (indices.length !== 2) throw new TraceValidationError(location, 'expected two indices');
      const left = index(indices[0]);
      const right = index(indices[1]);
      highlights = Object.freeze(left === right ? [left] : [left, right]);
      if (operation === 'swap') {
        const next = [...values];
        [next[left], next[right]] = [next[right], next[left]];
        values = Object.freeze(next);
        count('swaps');
      } else {
        count('comparisons');
      }
      break;
    }
    case 'read':
      highlights = Object.freeze([index(event.index)]);
      count('reads');
      break;
    case 'write': {
      const target = index(event.index);
      const next = [...values];
      next[target] = scalar(event.value, location);
      values = Object.freeze(next);
      highlights = Object.freeze([target]);
      count('writes');
      break;
    }
    case 'shift': {
      const from = index(event.from);
      const to = index(event.to);
      if (to !== from + 1) {
        throw new TraceValidationError(location, 'expected a shift one position to the right');
      }
      const next = [...values];
      next[to] = values[from];
      values = Object.freeze(next);
      highlights = Object.freeze([from, to]);
      count('writes');
      count('shifts');
      break;
    }
    case 'highlight':
      highlights = Object.freeze([...new Set(Array.from(list(event.indices, location), index))]);
      break;
    case 'variable':
      variables = Object.freeze({
        ...variables,
        [nonempty(event.name, location)]: scalar(event.value, location),
      });
      break;
    case 'source':
      if (!source) throw new TraceValidationError(location, 'source location is required');
      break;
    case 'describe':
    case 'complete':
      break;
    default:
      throw new TraceValidationError(location, 'unknown event type');
  }

  return Object.freeze({
    id,
    description,
    source,
    operation,
    values,
    variables,
    metrics,
    highlights,
  });
}
