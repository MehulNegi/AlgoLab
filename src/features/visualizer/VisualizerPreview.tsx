import { Activity, Pause, Play, RotateCcw, SkipBack, SkipForward, StepForward } from 'lucide-react';
import { IconButton } from '@/shared/ui/controls';
import type { TraceValue } from '@/execution/trace';
import { syntheticTrace } from './fixtures';
import { usePlayback } from './usePlayback';
import './visualizer.css';

const speeds = [0.25, 0.5, 1, 1.5, 2, 4];

function displayValue(value: TraceValue) {
  return typeof value === 'string' ? JSON.stringify(value) : String(value);
}

export function VisualizerPreview() {
  const { snapshot, actions } = usePlayback(syntheticTrace);
  const { frame, step, totalSteps, status, speed } = snapshot;
  const atEnd = status === 'ended';
  const playing = status === 'playing';

  return (
    <div className="visualizer-preview">
      <header className="visualizer-heading">
        <p className="eyebrow">
          <Activity size={15} aria-hidden="true" /> Synthetic execution demonstration
        </p>
        <h1>Algorithm Visualizer</h1>
        <p>Inspect a hand-authored array trace one step at a time.</p>
      </header>

      <div className="visualizer-layout">
        <section className="panel trace-panel" aria-labelledby="trace-title">
          <header className="trace-header">
            <h2 id="trace-title">Array state</h2>
            <span className="trace-status">
              {atEnd ? 'At final step' : playing ? 'Playing' : 'Paused'}
            </span>
          </header>

          <div className="trace-stage">
            <ol className="trace-array" aria-label="Array values">
              {frame.values.map((value, index) => {
                const active = frame.highlights.includes(index);
                return (
                  <li key={index} className={active ? 'trace-cell-active' : undefined}>
                    <span className="trace-value">
                      <span className="sr-only">Index {index}, value </span>
                      {displayValue(value)}
                      {active && <span className="sr-only">, active</span>}
                    </span>
                    <span className="trace-index" aria-hidden="true">
                      {index}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="trace-operation" aria-live={playing ? 'off' : 'polite'}>
              <div>
                <span className="trace-operation-type">{frame.operation}</span>
                {frame.source && (
                  <span className="trace-source">
                    {frame.source.file ? `${frame.source.file} · ` : ''}Line {frame.source.line}
                  </span>
                )}
              </div>
              <p>{frame.description}</p>
            </div>
          </div>

          <div className="trace-playback">
            <div className="trace-timeline">
              <label htmlFor="trace-step">Timeline</label>
              <span>
                Step {step + 1} / {totalSteps}
              </span>
              <input
                id="trace-step"
                type="range"
                min={0}
                max={totalSteps - 1}
                value={step}
                aria-valuetext={`Step ${step + 1} of ${totalSteps}`}
                onChange={(event) => actions.seek(event.currentTarget.valueAsNumber)}
              />
            </div>
            <div className="trace-controls">
              <div className="trace-buttons" role="group" aria-label="Playback controls">
                <IconButton
                  label="Restart"
                  onClick={actions.restart}
                  disabled={step === 0 && !playing}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                </IconButton>
                <IconButton label="Previous step" onClick={actions.previous} disabled={step === 0}>
                  <SkipBack size={16} aria-hidden="true" />
                </IconButton>
                <button
                  type="button"
                  className="primary-button trace-play"
                  aria-disabled={atEnd}
                  onClick={playing ? actions.pause : actions.play}
                >
                  {playing ? (
                    <Pause size={15} aria-hidden="true" />
                  ) : (
                    <Play size={15} aria-hidden="true" />
                  )}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <IconButton label="Next step" onClick={actions.next} disabled={atEnd}>
                  <StepForward size={16} aria-hidden="true" />
                </IconButton>
                <IconButton label="Jump to end" onClick={actions.jumpToEnd} disabled={atEnd}>
                  <SkipForward size={16} aria-hidden="true" />
                </IconButton>
              </div>
              <label className="trace-speed">
                Speed
                <select
                  id="trace-speed"
                  value={speed}
                  onChange={(event) => actions.setSpeed(Number(event.currentTarget.value))}
                >
                  {speeds.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}×
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        <aside className="trace-inspector" aria-label="Execution inspection">
          <section className="panel activity-panel">
            <h2>Execution counters</h2>
            <dl className="trace-metrics">
              {Object.entries(frame.metrics).map(([name, count]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{count}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="panel activity-panel">
            <h2>Variables</h2>
            <dl className="trace-variables">
              {Object.entries(frame.variables).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{displayValue(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
