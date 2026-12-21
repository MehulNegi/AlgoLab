import { indexAt, list, nonempty, object, prepareFrames, sourceAt } from './interpreter';
import {
  zeroRecursiveMetrics,
  type ArrayCell,
  type PreparedRecursiveTrace,
  type RecursiveCall,
  type RecursiveState,
} from './recursive-trace';
import { TraceValidationError, type ArrayFrame } from './trace';

type Frame = ReturnType<PreparedRecursiveTrace['frameAt']>;
const empty = Object.freeze([]);
const variables = Object.freeze({});

function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

function set<T>(record: Readonly<Record<string, T>>, key: string, value: T) {
  return Object.freeze({ ...record, [key]: value });
}

function integer(value: unknown, location: string) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || Math.abs(value) > 1_000_000) {
    throw new TraceValidationError(location, 'expected a safe integer within the workspace limit');
  }
  return value;
}

export function prepareRecursiveTrace(input: unknown): PreparedRecursiveTrace {
  const trace = object(input, 'trace');
  if (trace.kind !== 'recursive')
    throw new TraceValidationError('trace.kind', 'expected recursive');
  const id = nonempty(trace.id, 'trace.id');
  const initial = object(trace.initial, 'initial');
  const rootArray = nonempty(trace.rootArray, 'trace.rootArray');
  const initialInput = Object.freeze(
    Array.from(list(initial.input, 'initial.input'), (value) => integer(value, 'initial.input')),
  );
  const first: Frame = Object.freeze({
    id: nonempty(initial.id, 'initial.id'),
    description: nonempty(initial.description, 'initial.description'),
    source: sourceAt(initial.source, 'initial.source'),
    operation: 'initial',
    variables,
    values: initialInput,
    highlights: empty,
    metrics: zeroRecursiveMetrics,
    recursive: Object.freeze({
      rootArray,
      arrays: set({}, rootArray, initialInput),
      calls: Object.freeze({}),
      splits: Object.freeze({}),
      stack: empty,
    }),
  });
  const frames = [first];
  const ids = new Set([first.id]);
  const events = list(trace.events, 'trace.events');
  for (const [index, raw] of events.entries()) {
    const location = `events[${index}]`;
    const frame = interpret(frames[index], object(raw, location), location);
    if (ids.has(frame.id)) throw new TraceValidationError(location, 'duplicate step ID');
    ids.add(frame.id);
    if (frame.operation === 'complete' && index !== events.length - 1) {
      throw new TraceValidationError(location, 'completion must be the final event');
    }
    frames.push(frame);
  }
  if (frames.at(-1)?.operation !== 'complete') {
    throw new TraceValidationError('trace.events', 'expected completion after the root returns');
  }
  return prepareFrames({ kind: 'recursive', id, initialInput }, frames);
}

function interpret(previous: Frame, event: Record<string, unknown>, at: string): Frame {
  let state: RecursiveState = previous.recursive;
  let metrics = previous.metrics;
  const operation = nonempty(event.type, at);
  const activeId = state.stack.at(-1);
  const active = activeId === undefined ? undefined : own(state.calls, activeId);
  const token = (value: unknown) => {
    const id = nonempty(value, at);
    if (id.length > 512) throw new TraceValidationError(at, 'identifier is too long');
    return id;
  };
  const fail = (message: string): never => {
    throw new TraceValidationError(at, message);
  };
  const patch = (changes: Partial<RecursiveState>) => {
    state = Object.freeze({ ...state, ...changes });
  };
  const increment = (increments: Partial<Record<keyof typeof zeroRecursiveMetrics, number>>) => {
    const next = { ...metrics };
    for (const key of Object.keys(increments) as (keyof typeof zeroRecursiveMetrics)[]) {
      next[key] = (metrics[key] ?? 0) + (increments[key] ?? 0);
    }
    metrics = Object.freeze(next);
  };
  function array(id: string) {
    return own(state.arrays, id) ?? fail('unknown array');
  }
  function visible(id: string) {
    if (active?.array === id || (active && own(state.splits, active.id)?.includes(id))) return;
    if (state.merge?.call === activeId && (id === state.merge?.left || id === state.merge?.right))
      return;
    fail('array is outside the active call');
  }
  function cell(raw: unknown): ArrayCell {
    const operand = object(raw, at);
    const id = token(operand.array);
    visible(id);
    return Object.freeze({ array: id, index: indexAt(operand.index, array(id).length, at) });
  }
  function write(target: ArrayCell, value: number) {
    if (
      state.merge?.call === activeId &&
      (target.array !== state.merge?.destination || state.merge.completed)
    ) {
      fail('merge writes must target its active destination');
    }
    const next = [...array(target.array)];
    next[target.index] = value;
    const merge = state.merge;
    patch({
      arrays: set(state.arrays, target.array, Object.freeze(next)),
      merge:
        merge && merge.call === activeId && !merge.written.includes(target.index)
          ? Object.freeze({ ...merge, written: Object.freeze([...merge.written, target.index]) })
          : merge,
      written: target,
    });
    increment(merge?.call === activeId ? { writes: 1, mergeWrites: 1 } : { writes: 1 });
  }
  if (operation !== 'enter' && operation !== 'complete' && (!active || event.call !== active.id)) {
    fail('event does not belong to the top call');
  }
  if (active?.base && operation !== 'return') fail('base case must return');
  if (active?.function === 'merge' && state.merge?.completed && operation !== 'return') {
    fail('completed merge must return');
  }
  switch (operation) {
    case 'enter': {
      const id = token(event.call);
      const target = token(event.array);
      const role = event.function;
      if (own(state.calls, id)) fail('duplicate call ID');
      array(target);
      let call: RecursiveCall;
      if (role === 'sort') {
        if (!active) {
          if (
            event.parent !== null ||
            target !== state.rootArray ||
            Object.keys(state.calls).length
          ) {
            fail('invalid root call');
          }
        } else {
          if (active.function !== 'sort' || active.base || event.parent !== active.id)
            fail('invalid sort parent');
          visible(target);
        }
        const depth = active ? active.depth + 1 : 0;
        call = {
          id,
          parent: active?.id ?? null,
          array: target,
          depth,
          function: role,
          variables,
          base: false,
          status: 'active',
        };
        increment({ sortingCalls: 1, maxDepth: Math.max(0, depth - (metrics.maxDepth ?? 0)) });
        patch({ merge: undefined, selected: undefined, compared: undefined, written: undefined });
      } else if (
        role === 'merge' &&
        active?.function === 'sort' &&
        !active.base &&
        event.parent === active.id &&
        target === active.array
      ) {
        const left = token(event.left);
        const right = token(event.right);
        const children = Object.values(state.calls).filter(
          (child) =>
            child.parent === active.id && child.function === 'sort' && child.status === 'returned',
        );
        if (
          left === right ||
          [left, right].includes(target) ||
          ![left, right].every((part) => children.some((child) => child.array === part))
        )
          fail('merge requires returned child arrays');
        call = {
          id,
          parent: active.id,
          array: target,
          depth: active.depth,
          function: role,
          variables,
          base: false,
          status: 'active',
        };
        patch({
          merge: Object.freeze({
            call: id,
            left,
            right,
            destination: target,
            written: empty,
            completed: false,
          }),
          selected: undefined,
          compared: undefined,
          written: undefined,
        });
      } else {
        return fail('invalid call role or parent');
      }
      patch({
        stack: Object.freeze([...state.stack, id]),
        calls: set(state.calls, id, Object.freeze(call)),
      });
      break;
    }
    case 'return': {
      const call = active!;
      if (call.function === 'merge' && !state.merge?.completed)
        fail('merge returned before completion');
      patch({
        stack: Object.freeze(state.stack.slice(0, -1)),
        calls: set(
          state.calls,
          call.id,
          Object.freeze({ ...call, status: 'returned', result: array(call.array) }),
        ),
      });
      break;
    }
    case 'base': {
      const call = active!;
      if (call.function !== 'sort' || call.base || own(state.splits, call.id)?.length)
        fail('invalid base case');
      patch({ calls: set(state.calls, call.id, Object.freeze({ ...call, base: true })) });
      break;
    }
    case 'subarray': {
      const call = active!;
      const id = token(event.array);
      const from = token(event.from);
      if (call.function !== 'sort' || call.base || from !== call.array || own(state.arrays, id))
        fail('invalid subarray creation');
      const source = array(from);
      const start = integer(event.start, at);
      const end = integer(event.end, at);
      if (start < 0 || end <= start || end > source.length) fail('invalid subarray range');
      const values = Object.freeze(source.slice(start, end));
      patch({
        arrays: set(state.arrays, id, values),
        splits: set(
          state.splits,
          call.id,
          Object.freeze([...(own(state.splits, call.id) ?? empty), id]),
        ),
      });
      increment({
        reads: values.length,
        writes: values.length,
        subarrayWrites: values.length,
        auxiliaryElements: values.length,
      });
      break;
    }
    case 'variable': {
      const call = active!;
      const name = token(event.name);
      if (own(call.variables, name) === undefined && Object.keys(call.variables).length >= 64)
        fail('too many local variables');
      patch({
        calls: set(
          state.calls,
          call.id,
          Object.freeze({
            ...call,
            variables: set(call.variables, name, integer(event.value, at)),
          }),
        ),
      });
      break;
    }
    case 'pointers': {
      const call = active!;
      const merge = state.merge;
      if (!merge || merge.call !== call.id || merge.completed)
        return fail('pointers require an active merge');
      const i = indexAt(event.i, array(merge.left).length + 1, at);
      const j = indexAt(event.j, array(merge.right).length + 1, at);
      const k = indexAt(event.k, array(merge.destination).length + 1, at);
      patch({
        calls: set(
          state.calls,
          call.id,
          Object.freeze({ ...call, variables: Object.freeze({ ...call.variables, i, j, k }) }),
        ),
      });
      break;
    }
    case 'read':
      cell(event.cell);
      increment({ reads: 1 });
      break;
    case 'compare': {
      const left = cell(event.left);
      const right = cell(event.right);
      if (
        active?.function === 'merge' &&
        (left.array !== state.merge?.left || right.array !== state.merge?.right)
      ) {
        fail('merge comparison must read one operand from each half');
      }
      patch({
        compared: Object.freeze([left, right]),
        selected: undefined,
        written: undefined,
      });
      increment({ comparisons: 1, reads: 2 });
      break;
    }
    case 'write':
      write(cell(event.cell), integer(event.value, at));
      break;
    case 'copy': {
      const from = cell(event.from);
      const to = cell(event.to);
      const value = integer(event.value, at);
      if (
        active?.function === 'merge' &&
        from.array !== state.merge?.left &&
        from.array !== state.merge?.right
      ) {
        fail('merge copy must read from an input half');
      }
      if (array(from.array)[from.index] !== value) fail('copy value does not match its source');
      if (event.phase !== undefined && event.phase !== 'selection' && event.phase !== 'remainder') {
        fail('unknown copy phase');
      }
      patch({ selected: from, compared: event.phase === 'remainder' ? undefined : state.compared });
      increment({ reads: 1 });
      write(to, value);
      break;
    }
    case 'merged': {
      const merge = state.merge;
      if (
        merge === undefined ||
        merge.call !== activeId ||
        merge.completed ||
        merge.written.length !== array(merge.destination).length
      )
        return fail('invalid merge completion');
      patch({ merge: Object.freeze({ ...merge, completed: true }) });
      increment({ merges: 1 });
      break;
    }
    case 'complete':
      if (state.stack.length || !Object.keys(state.calls).length)
        fail('completion requires a returned root');
      break;
    default:
      return fail('unknown recursive event');
  }
  const current = state.stack.at(-1);
  const currentCall = current === undefined ? undefined : own(state.calls, current);
  return Object.freeze({
    id: token(event.id),
    description: token(event.description),
    source: sourceAt(event.source, at),
    operation: operation as ArrayFrame['operation'],
    values: array(state.rootArray),
    variables: currentCall?.variables ?? variables,
    highlights: empty,
    metrics,
    recursive: state,
  });
}
