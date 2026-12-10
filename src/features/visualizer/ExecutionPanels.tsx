import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Braces, Code2, Copy, History, Info } from 'lucide-react';
import type { AlgorithmDefinition, AlgorithmSource } from '@/algorithms/registry';
import type { ArrayFrame, PreparedArrayTrace } from '@/execution/trace';
import { resolveSourceLine, sourceLines } from './source';

export function SourcePanel({ source, frame }: { source?: AlgorithmSource; frame?: ArrayFrame }) {
  const [copyStatus, setCopyStatus] = useState('');
  const lines = useMemo(() => source && sourceLines(source), [source]);
  const activeLine = resolveSourceLine(source, frame?.source);
  const viewer = useRef<HTMLOListElement>(null);
  const activeRow = useRef<HTMLLIElement>(null);
  function revealActiveLine() {
    const list = viewer.current;
    const row = activeRow.current;
    if (!list || !row || !list.clientHeight) return;
    const bounds = list.getBoundingClientRect();
    const selected = row.getBoundingClientRect();
    if (selected.top < bounds.top || selected.bottom > bounds.bottom) {
      list.scrollTop += selected.top - bounds.top - (list.clientHeight - row.clientHeight) / 2;
    }
  }

  useLayoutEffect(revealActiveLine, [activeLine, lines]);

  async function copy() {
    if (!source) return;
    try {
      await navigator.clipboard.writeText(source.text);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Could not copy');
    }
  }

  return (
    <details className="panel studio-support" open onToggle={revealActiveLine}>
      <summary>
        <Code2 size={16} aria-hidden="true" /> Source code
      </summary>
      {source && lines ? (
        <>
          <div className="studio-source-toolbar">
            <span>
              {source.language} · {source.file}
            </span>
            <button type="button" className="secondary-button" onClick={copy}>
              <Copy size={14} /> Copy code
            </button>
            <span role="status">{copyStatus}</span>
          </div>
          <ol className="studio-code" aria-label="Source code lines" ref={viewer}>
            {lines.map((tokens, index) => (
              <li
                key={index}
                ref={activeLine === index + 1 ? activeRow : undefined}
                aria-current={activeLine === index + 1 ? 'step' : undefined}
              >
                <span>{index + 1}</span>
                <code>
                  {tokens.map(({ text, kind }, tokenIndex) => (
                    <span key={tokenIndex} data-token={kind}>
                      {text}
                    </span>
                  ))}
                </code>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="studio-panel-empty">Source code is unavailable for this selection.</p>
      )}
    </details>
  );
}

export function Inspector({
  trace,
  frame,
  step,
  seek,
}: {
  trace?: PreparedArrayTrace;
  frame?: ArrayFrame;
  step?: number;
  seek?: (step: number) => void;
}) {
  return (
    <div className="studio-inspector">
      <details className="panel studio-support" open>
        <summary>
          <Braces size={16} aria-hidden="true" /> Execution inspector
        </summary>
        <div className="studio-inspector-body">
          <h3>Current frame</h3>
          <p className="studio-event-type">{frame?.operation ?? 'No trace loaded'}</p>
          {frame && <p>{frame.description}</p>}
          <h3>Variables at this step</h3>
          {frame && Object.keys(frame.variables).length ? (
            <dl className="studio-data">
              {Object.entries(frame.variables).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{JSON.stringify(value)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="studio-muted">No variables to display.</p>
          )}
          <h3>Cumulative metrics</h3>
          <dl className="studio-metrics">
            {(['comparisons', 'swaps', 'reads', 'writes'] as const).map((metric) => (
              <div key={metric}>
                <dt>{metric}</dt>
                <dd>{frame?.metrics[metric] ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
      <details className="panel studio-support" open>
        <summary>
          <History size={16} aria-hidden="true" /> Execution history
        </summary>
        {trace ? (
          <HistoryList key={trace.id} trace={trace} step={step ?? 0} seek={seek} />
        ) : (
          <p className="studio-panel-empty">Steps appear here when a trace is loaded.</p>
        )}
      </details>
    </div>
  );
}

const historyPageSize = 80;

function HistoryList({
  trace,
  step,
  seek,
}: {
  trace: PreparedArrayTrace;
  step: number;
  seek?: (step: number) => void;
}) {
  const [selectedPage, setSelectedPage] = useState<number>();
  const lastPage = Math.floor(trace.finalStep / historyPageSize);
  const page = Math.min(selectedPage ?? Math.floor(step / historyPageSize), lastPage);
  const first = page * historyPageSize;
  return (
    <>
      <ol className="studio-history" start={first + 1}>
        {Array.from(
          { length: Math.min(historyPageSize, trace.finalStep + 1 - first) },
          (_, offset) => {
            const index = first + offset;
            const item = trace.frameAt(index);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={step === index ? 'step' : undefined}
                  aria-label={`Step ${index + 1}, ${item.operation}: ${item.description}`}
                  onClick={() => {
                    setSelectedPage(undefined);
                    seek?.(index);
                  }}
                >
                  <span>{index + 1}</span>
                  <span>
                    <strong>{item.operation}</strong>
                    {item.description}
                  </span>
                </button>
              </li>
            );
          },
        )}
      </ol>
      {lastPage > 0 && (
        <div className="studio-history-pagination">
          <button
            type="button"
            className="secondary-button"
            disabled={page === 0}
            onClick={() => setSelectedPage(page - 1)}
          >
            Earlier
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={page === lastPage}
            onClick={() => setSelectedPage(page + 1)}
          >
            Later
          </button>
          {selectedPage !== undefined && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setSelectedPage(undefined)}
            >
              Current step
            </button>
          )}
        </div>
      )}
    </>
  );
}

export function AlgorithmInfo({ entry }: { entry?: AlgorithmDefinition }) {
  const fields = [
    ['Best-case time', entry?.complexity?.best],
    ['Average-case time', entry?.complexity?.average],
    ['Worst-case time', entry?.complexity?.worst],
    ['Auxiliary space', entry?.complexity?.space],
    ['Stable', entry?.complexity?.stable],
    ['In-place', entry?.complexity?.inPlace],
    ['Adaptive', entry?.complexity?.adaptive],
  ] as const;
  return (
    <details className="panel studio-support">
      <summary>
        <Info size={16} aria-hidden="true" />{' '}
        {entry ? 'Algorithm information' : 'About this demonstration'}
      </summary>
      <div className="studio-inspector-body">
        <p>
          {entry?.description ??
            'These hand-authored events demonstrate array playback and execution counters.'}
        </p>
        {entry && (
          <p className="studio-muted">
            {entry.category} · {entry.difficulty}
          </p>
        )}
        {fields.some(([, value]) => value !== undefined) && (
          <dl className="studio-data">
            {fields.map(
              ([label, value]) =>
                value !== undefined && (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value}</dd>
                  </div>
                ),
            )}
          </dl>
        )}
      </div>
    </details>
  );
}
