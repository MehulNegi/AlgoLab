import type { ReactNode } from 'react';
import { Activity, Grid2X2, ChartNoAxesColumn, Maximize2, Minimize2 } from 'lucide-react';
import type { ArrayFrame } from '@/execution/trace';
import { barScale } from './geometry';

export type CanvasMode = 'bars' | 'cells';

export function TraceCanvas({
  frame,
  mode,
  setMode,
  expanded,
  onExpand,
  children,
  recursive = false,
  visualization,
}: {
  frame?: ArrayFrame;
  mode: CanvasMode;
  setMode: (mode: CanvasMode) => void;
  expanded: boolean;
  onExpand: () => void;
  children: ReactNode;
  recursive?: boolean;
  visualization?: ReactNode;
}) {
  const values = (frame?.values ?? []) as readonly number[];
  const scale = barScale(values);

  return (
    <section
      id="studio-visual-pane"
      className="studio-canvas"
      aria-labelledby="studio-canvas-title"
    >
      <header className="studio-panel-heading">
        <h2 id="studio-canvas-title">
          <Activity size={16} aria-hidden="true" />{' '}
          {recursive ? 'Recursive visualization' : 'Array visualization'}
        </h2>
        <div
          className="studio-modes"
          role="group"
          aria-label={recursive ? 'Visualization controls' : 'Visualization mode'}
        >
          {!recursive && (
            <>
              <button type="button" aria-pressed={mode === 'bars'} onClick={() => setMode('bars')}>
                <ChartNoAxesColumn size={15} aria-hidden="true" /> Bars
              </button>
              <button
                type="button"
                aria-pressed={mode === 'cells'}
                onClick={() => setMode('cells')}
              >
                <Grid2X2 size={14} aria-hidden="true" /> Cells
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen visualization'}
            title={expanded ? 'Exit fullscreen' : 'Fullscreen visualization'}
            onClick={onExpand}
            aria-pressed={expanded}
          >
            {expanded ? (
              <Minimize2 size={16} aria-hidden="true" />
            ) : (
              <Maximize2 size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>
      {recursive ? (
        (visualization ?? (
          <div className="studio-canvas-empty">
            Run the algorithm to explore its recursive calls.
          </div>
        ))
      ) : !frame || !values.length ? (
        <div className="studio-canvas-empty">
          {frame
            ? 'This trace has an empty input array.'
            : 'Load a trace to inspect its array state.'}
        </div>
      ) : (
        <div className={`studio-array-scroll ${mode === 'bars' ? 'studio-bar-view' : ''}`}>
          <ol
            className={mode === 'bars' ? 'studio-bars' : 'studio-cells'}
            aria-label="Array values"
          >
            {values.map((value, index) => {
              const active = frame.highlights.includes(index);
              const position = scale.position(value);
              return (
                <li key={index} data-active={active}>
                  <span className="sr-only">
                    Index {index}, value {value}
                    {active ? ', active' : ''}
                  </span>
                  {mode === 'bars' && (
                    <div className="studio-plot" aria-hidden="true">
                      <span className="studio-zero" style={{ top: `${scale.baseline}%` }} />
                      <span
                        className={`studio-bar ${value === 0 ? 'studio-zero-value' : ''}`}
                        style={{
                          top: `${Math.min(position, scale.baseline)}%`,
                          height: `${Math.abs(position - scale.baseline)}%`,
                        }}
                      />
                    </div>
                  )}
                  <span className="studio-value" aria-hidden="true">
                    {value}
                    {active && <span className="studio-marker" />}
                  </span>
                  <span className="studio-index" aria-hidden="true">
                    {index}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {!recursive && (
        <footer className="studio-canvas-footer">
          <span>
            <i className="studio-marker" aria-hidden="true" /> Active index
          </span>
          {mode === 'bars' && (
            <span>
              <i className="studio-zero-key" aria-hidden="true" /> Zero baseline
            </span>
          )}
          <span>{values.length} values</span>
        </footer>
      )}
      {children}
    </section>
  );
}
