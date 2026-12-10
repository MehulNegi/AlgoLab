import { Pause, Play, RotateCcw, SkipBack, SkipForward, StepForward } from 'lucide-react';
import type { PlaybackSnapshot } from '@/execution/playback';
import type { ArrayFrame } from '@/execution/trace';
import { IconButton } from '@/shared/ui/controls';
import type { usePreparedPlayback } from './usePlayback';

export function PlaybackToolbar({
  snapshot,
  actions,
}: {
  snapshot?: PlaybackSnapshot<ArrayFrame>;
  actions?: ReturnType<typeof usePreparedPlayback>['actions'];
}) {
  const step = snapshot?.step ?? 0;
  const playing = snapshot?.status === 'playing';
  const canAdvance = Boolean(snapshot && snapshot.status !== 'ended');
  const source = snapshot?.frame.source;

  return (
    <section className="panel studio-playback" aria-label="Playback">
      <div className="studio-transport">
        <div className="studio-transport-buttons" role="group" aria-label="Playback controls">
          <IconButton
            label="Restart"
            onClick={actions?.restart}
            disabled={!snapshot || (step === 0 && !playing)}
          >
            <RotateCcw size={16} />
          </IconButton>
          <IconButton label="Previous step" onClick={actions?.previous} disabled={step === 0}>
            <SkipBack size={16} />
          </IconButton>
          <button
            type="button"
            className="primary-button studio-play"
            disabled={!snapshot}
            aria-disabled={snapshot ? !canAdvance : undefined}
            onClick={playing ? actions?.pause : actions?.play}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <IconButton label="Next step" onClick={actions?.next} disabled={!canAdvance}>
            <StepForward size={16} />
          </IconButton>
          <IconButton label="Jump to end" onClick={actions?.jumpToEnd} disabled={!canAdvance}>
            <SkipForward size={16} />
          </IconButton>
        </div>
        <label className="studio-speed" htmlFor="studio-speed">
          Speed
          <select
            id="studio-speed"
            value={snapshot?.speed ?? 1}
            disabled={!snapshot}
            onChange={(event) => actions?.setSpeed(Number(event.currentTarget.value))}
          >
            {[0.25, 0.5, 1, 1.5, 2, 4].map((rate) => (
              <option key={rate} value={rate}>
                {rate}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="studio-timeline">
        <label htmlFor="studio-timeline">Timeline</label>
        <span>{snapshot ? `Step ${step + 1} / ${snapshot.totalSteps}` : 'No steps'}</span>
        <input
          id="studio-timeline"
          type="range"
          min={0}
          max={Math.max(0, (snapshot?.totalSteps ?? 1) - 1)}
          disabled={!snapshot || snapshot.totalSteps === 1}
          value={step}
          aria-valuetext={snapshot ? `Step ${step + 1} of ${snapshot.totalSteps}` : undefined}
          onChange={(event) => actions?.seek(event.currentTarget.valueAsNumber)}
        />
      </div>
      <div className="studio-operation" aria-live={playing ? 'off' : 'polite'}>
        <div>
          <span className="studio-event-type">
            {snapshot?.frame.operation ?? 'Waiting for trace'}
          </span>
          {source && (
            <span className="studio-muted">
              {source.file ? `${source.file} · ` : ''}Line {source.line}
            </span>
          )}
        </div>
        <p>
          {snapshot?.frame.description ??
            'Choose an available implementation or load the synthetic demonstration.'}
        </p>
      </div>
      <p className="studio-shortcuts" id="studio-shortcuts">
        Focus the playback workspace for shortcuts <kbd>Space</kbd> play / pause <kbd>←</kbd>
        <kbd>→</kbd> step <kbd>Home</kbd> restart <kbd>End</kbd> finish
      </p>
    </section>
  );
}
