import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Braces, Code2, Copy, History, Info } from 'lucide-react';
import type { AlgorithmDefinition, AlgorithmSource } from '@/algorithms/registry';
import type { ArrayFrame, PreparedExecutionTrace } from '@/execution/trace';
import { resolveDisplayedLine, sourceLines, type SourceView } from './source';

import { CallStack } from './RecursiveView';

function revealRow(list: HTMLElement | null, row: HTMLElement | null) {
  if (!list || !row || !list.clientHeight) return;
  const bounds = list.getBoundingClientRect();
  const selected = row.getBoundingClientRect();
  if (selected.top < bounds.top || selected.bottom > bounds.bottom) {
    list.scrollTop += selected.top - bounds.top - (list.clientHeight - row.clientHeight) / 2;
  }
}

export function SourcePanel({
  source,
  frame,
  view,
  setView,
}: {
  source?: AlgorithmSource;
  frame?: ArrayFrame;
  view: SourceView;
  setView: (view: SourceView) => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');
  const actualView = source?.algorithmView ? view : 'instrumented';
  const text = actualView === 'algorithm' ? source?.algorithmView?.text : source?.text;
  const language = source?.language;
  const lines = useMemo(
    () => language && text !== undefined && sourceLines({ language, text }),
    [language, text],
  );
  const activeLine = resolveDisplayedLine(source, frame?.source, actualView);
  const viewer = useRef<HTMLOListElement>(null);
  const activeRow = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    revealRow(viewer.current, activeRow.current);
  }, [activeLine, lines]);

  async function copy() {
    if (text === undefined) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Could not copy');
    }
  }

  if (!source || !lines)
    return <p className="studio-panel-empty">Source code is unavailable for this selection.</p>;

  return (
    <>
      <div className="studio-source-toolbar">
        {source.algorithmView && (
          <div className="studio-modes" role="group" aria-label="Source view">
            {(['algorithm', 'instrumented'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={actualView === option}
                onClick={() => {
                  setCopyStatus('');
                  setView(option);
                }}
              >
                {option === 'algorithm' ? 'Algorithm' : 'Instrumented'}
              </button>
            ))}
          </div>
        )}
        <span
          className="studio-source-file"
          title={`${source.language} · ${source.displayName ?? source.file}`}
        >
          {source.language} · {source.displayName ?? source.file}
        </span>
        <button type="button" className="secondary-button" onClick={copy}>
          <Copy size={14} /> Copy code
        </button>
        {copyStatus && <span role="status">{copyStatus}</span>}
      </div>
      {frame?.source && activeLine === undefined && (
        <p className="studio-source-note">
          {actualView === 'algorithm'
            ? 'No algorithm line for this trace step. See Instrumented for its recorded location.'
            : 'The recorded location does not match this source file.'}
        </p>
      )}
      <ol className="studio-code" aria-label="Source code lines" ref={viewer} tabIndex={0}>
        {lines.map((tokens, index) => (
          <li
            key={index}
            ref={activeLine === index + 1 ? activeRow : undefined}
            aria-current={activeLine === index + 1 ? 'step' : undefined}
          >
            <span>{index + 1}</span>
            <code>
              {tokens.map(({ text: token, kind }, tokenIndex) => (
                <span key={tokenIndex} data-token={kind}>
                  {token}
                </span>
              ))}
            </code>
          </li>
        ))}
      </ol>
    </>
  );
}

const metricLabels: Partial<Record<keyof ArrayFrame['metrics'], string>> = {
  sortingCalls: 'Sort calls',
  maxDepth: 'Max depth',
  merges: 'Merges',
  auxiliaryElements: 'Auxiliary cells',
  subarrayWrites: 'Split writes',
  mergeWrites: 'Merge writes',
};

export function MetricsStrip({
  frame,
  metrics = ['comparisons', 'swaps', 'reads', 'writes'],
}: {
  frame?: ArrayFrame;
  metrics?: readonly (keyof ArrayFrame['metrics'])[];
}) {
  return (
    <dl className="studio-metrics" aria-label="Cumulative metrics">
      {metrics.map((metric) => (
        <div key={metric}>
          <dt>{metricLabels[metric] ?? metric}</dt>
          <dd>{frame ? (frame.metrics[metric] ?? 0) : '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

const tabs = [
  { id: 'source', label: 'Source code', icon: Code2 },
  { id: 'variables', label: 'Variables', icon: Braces },
  { id: 'history', label: 'History', icon: History },
] as const;

export function Inspector({
  source,
  trace,
  frame,
  step,
  seek,
  recursive = false,
}: {
  recursive?: boolean;
  source?: AlgorithmSource;
  trace?: PreparedExecutionTrace;
  frame?: ArrayFrame;
  step?: number;
  seek?: (step: number) => void;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('source');
  const [view, setView] = useState<SourceView>('algorithm');
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function navigateTabs(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex(({ id }) => id === tab);
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(tabs[next].id);
    buttons.current[next]?.focus();
  }

  return (
    <aside className="studio-inspector" id="studio-inspector" aria-label="Execution inspector">
      <div
        role="tablist"
        aria-label="Inspector views"
        className="studio-tabs"
        onKeyDown={navigateTabs}
      >
        {tabs.map(({ id, label, icon: Icon }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`studio-tab-${id}`}
            aria-controls={`studio-tabpanel-${id}`}
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            onClick={() => setTab(id)}
          >
            <Icon size={15} aria-hidden="true" />{' '}
            {recursive && id === 'variables' ? 'Call stack' : label}
          </button>
        ))}
      </div>
      {tabs.map(({ id }) => (
        <div
          className="studio-tabpanel"
          key={id}
          id={`studio-tabpanel-${id}`}
          role="tabpanel"
          aria-labelledby={`studio-tab-${id}`}
          hidden={tab !== id}
          tabIndex={tab === id ? 0 : undefined}
        >
          {tab === id && id === 'source' && (
            <SourcePanel source={source} frame={frame} view={view} setView={setView} />
          )}
          {tab === id && id === 'variables' && (
            <div className="studio-inspector-body">
              {recursive ? (
                frame?.recursive ? (
                  <CallStack state={frame.recursive} />
                ) : (
                  <p className="studio-muted">No active calls.</p>
                )
              ) : frame && Object.keys(frame.variables).length ? (
                <dl className="studio-data">
                  {Object.entries(frame.variables).map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{JSON.stringify(value)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="studio-muted">No variables recorded at this step.</p>
              )}
            </div>
          )}
          {tab === id &&
            id === 'history' &&
            (trace ? (
              <HistoryList key={trace.id} trace={trace} step={step ?? 0} seek={seek} />
            ) : (
              <p className="studio-panel-empty">Steps appear here when a trace is loaded.</p>
            ))}
        </div>
      ))}
    </aside>
  );
}

const historyPageSize = 80;

function HistoryList({
  trace,
  step,
  seek,
}: {
  trace: PreparedExecutionTrace;
  step: number;
  seek?: (step: number) => void;
}) {
  const [selectedPage, setSelectedPage] = useState<number>();
  const lastPage = Math.floor(trace.finalStep / historyPageSize);
  const page = Math.min(selectedPage ?? Math.floor(step / historyPageSize), lastPage);
  const first = page * historyPageSize;
  const list = useRef<HTMLOListElement>(null);
  const selected = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    if (selectedPage === undefined) revealRow(list.current, selected.current);
    else if (list.current) list.current.scrollTop = 0;
  }, [page, selectedPage, step]);

  return (
    <>
      <ol
        ref={list}
        className="studio-history"
        start={first + 1}
        tabIndex={0}
        aria-label="Recorded steps"
      >
        {Array.from(
          { length: Math.min(historyPageSize, trace.finalStep + 1 - first) },
          (_, offset) => {
            const index = first + offset;
            const item = trace.frameAt(index);
            return (
              <li key={item.id} ref={index === step ? selected : undefined}>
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

export function AlgorithmFacts({ entry }: { entry?: AlgorithmDefinition }) {
  const fields = [
    ['Best-case time', entry?.complexity?.best],
    ['Average-case time', entry?.complexity?.average],
    ['Worst-case time', entry?.complexity?.worst],
    ['Auxiliary space', entry?.complexity?.space],
    ['Comparisons', entry?.complexity?.comparisons],
    ['Maximum swaps', entry?.complexity?.maxSwaps],
    ['Stable', entry?.complexity?.stable],
    ['In-place', entry?.complexity?.inPlace],
    ['Adaptive', entry?.complexity?.adaptive],
  ] as const;
  if (!fields.some(([, value]) => value !== undefined)) return null;
  return (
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
  );
}

export function AlgorithmInfo({ entry }: { entry?: AlgorithmDefinition }) {
  return (
    <details className="studio-info studio-config">
      <summary
        className="secondary-button"
        aria-label={entry ? 'Algorithm information' : 'About this demonstration'}
      >
        <Info size={16} aria-hidden="true" />{' '}
        {entry ? 'Algorithm information' : 'About this demonstration'}
      </summary>
      <div className="studio-inspector-body studio-info-content">
        <p>
          {entry?.description ??
            'These hand-authored events demonstrate array playback and execution counters.'}
        </p>
        {entry && (
          <p className="studio-muted">
            {entry.category} · {entry.difficulty}
          </p>
        )}
        <AlgorithmFacts entry={entry} />
      </div>
    </details>
  );
}
