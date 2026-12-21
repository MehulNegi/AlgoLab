import type { CSSProperties } from 'react';
import type { ArrayCell, RecursiveState } from '@/execution/recursive-trace';

function ArrayRow({
  label,
  array,
  values,
  pointer,
  state,
  written,
}: {
  label: string;
  array: string;
  values: readonly number[];
  pointer?: { name: string; index: number };
  state: RecursiveState;
  written?: readonly number[];
}) {
  const isCell = (cell: ArrayCell | undefined, index: number) =>
    cell?.array === array && cell.index === index;
  return (
    <div className="recursive-row">
      <p>
        {label}{' '}
        {pointer && (
          <code>
            {pointer.name} = {pointer.index}
          </code>
        )}
      </p>
      {values.length ? (
        <ol aria-label={label} className="recursive-cells">
          {values.map((value, index) => {
            const selected = isCell(state.selected, index);
            const compared = state.compared?.some((cell) => isCell(cell, index));
            const cursor = pointer?.index === index;
            const saved = written?.includes(index);
            const consumed = !written && pointer !== undefined && index < pointer.index;
            const status = [
              cursor && 'pointer',
              selected && 'selected',
              compared && 'compared',
              written && (saved ? 'written' : 'untouched'),
              consumed && 'consumed',
              !written && !consumed && pointer && 'remaining',
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <li
                key={index}
                data-cursor={cursor}
                data-selected={selected}
                data-compared={compared}
                data-consumed={consumed}
                data-written={saved}
                data-untouched={written && !saved}
              >
                <span aria-hidden="true">{value}</span>
                <span className="sr-only">
                  Index {index}, value {value}
                  {status ? `, ${status}` : ''}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <span className="studio-muted">Empty</span>
      )}
    </div>
  );
}

export function RecursionTree({ state }: { state: RecursiveState }) {
  const sortCalls = Object.values(state.calls).filter((call) => call.function === 'sort');
  const root = sortCalls.find((call) => call.parent === null);
  const activeId = state.stack.at(-1);
  const active = activeId ? state.calls[activeId] : undefined;
  const current = active?.function === 'merge' ? active.parent : activeId;

  function renderNode(array: string, callId?: string, label = 'Root') {
    const call = callId === undefined ? undefined : state.calls[callId];
    const status = !call
      ? 'Pending'
      : call.status === 'returned'
        ? 'Completed'
        : call.id === current
          ? 'Active'
          : 'On stack';
    const values = call?.result ?? state.arrays[array];
    const children = callId ? sortCalls.filter((child) => child.parent === callId) : [];
    const pendingArrays = callId ? (state.splits[callId] ?? []) : [];
    const parts = [
      ...pendingArrays.map((part) => ({
        array: part,
        call: children.find((child) => child.array === part)?.id,
      })),
      ...children
        .filter((child) => !pendingArrays.includes(child.array))
        .map((child) => ({ array: child.array, call: child.id })),
    ];
    return (
      <li key={callId ?? array}>
        <div
          className="recursive-node"
          data-status={status}
          role="group"
          aria-label={`${label} · ${status}${call?.base ? ' · Base case' : ''}`}
          aria-current={status === 'Active' ? 'step' : undefined}
          data-call={callId}
        >
          <small>{label}</small>
          <small>
            {status === 'Completed' ? 'Done' : status}
            {call?.base && <span>Base</span>}
          </small>
          <code>[{values.join(', ')}]</code>
        </div>
        {parts.length > 0 && (
          <ul className="recursive-branches">
            {parts.map((part, index) =>
              renderNode(
                part.array,
                part.call,
                index === 0 ? 'Left' : index === 1 ? 'Right' : `Child ${index + 1}`,
              ),
            )}
          </ul>
        )}
      </li>
    );
  }

  return (
    <div className="recursive-tree" aria-label="Recursion tree" role="region" tabIndex={0}>
      <ul
        aria-label="Sorting calls"
        style={
          {
            '--tree-width': `${Math.max(15, sortCalls.filter((call) => call.base).length * 3.2)}rem`,
          } as CSSProperties
        }
      >
        {renderNode(state.rootArray, root?.id)}
      </ul>
    </div>
  );
}

export function RecursiveVisualization({ state }: { state: RecursiveState }) {
  const merge = state.merge;
  const locals = merge ? state.calls[merge.call].variables : undefined;
  const pointer = (name: string) => {
    const index = locals?.[name];
    return typeof index === 'number' ? { name, index } : undefined;
  };
  return (
    <div className="recursive-visualization">
      <RecursionTree state={state} />
      {merge && (
        <section className="recursive-merge" aria-label="Merge workspace">
          <h3>{merge.completed ? 'Completed merge' : 'Active merge'}</h3>
          <ArrayRow
            label="Left"
            array={merge.left}
            values={state.arrays[merge.left]}
            pointer={pointer('i')}
            state={state}
          />
          <ArrayRow
            label="Right"
            array={merge.right}
            values={state.arrays[merge.right]}
            pointer={pointer('j')}
            state={state}
          />
          <ArrayRow
            label="Destination"
            array={merge.destination}
            values={state.arrays[merge.destination]}
            pointer={pointer('k')}
            state={state}
            written={merge.written}
          />
          <p className="studio-muted recursive-key">
            Underline marks a pointer. Dashed cells still hold their previous values.
          </p>
        </section>
      )}
    </div>
  );
}

export function CallStack({ state }: { state: RecursiveState }) {
  return state.stack.length ? (
    <ol className="recursive-stack" aria-label="Call stack">
      {[...state.stack].reverse().map((id, index) => {
        const call = state.calls[id];
        return (
          <li key={id} aria-current={index === 0 ? 'step' : undefined}>
            <strong>
              {call.function === 'sort' ? 'Merge sort' : 'Merge helper'} <code>{call.array}</code>
            </strong>
            <p>
              Depth {call.depth} · {index === 0 ? 'Executing' : 'Waiting for return'}
              {call.base ? ' · Base case' : ''}
            </p>
            {Object.keys(call.variables).length > 0 && (
              <dl className="studio-data">
                {Object.entries(call.variables).map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{String(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        );
      })}
    </ol>
  ) : (
    <p className="studio-muted">No active calls.</p>
  );
}
