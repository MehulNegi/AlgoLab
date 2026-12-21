import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import type { AlgorithmRegistration } from '@/algorithms/registry';
import type { AlgorithmLesson } from '@/content/lessons/sorting';
import type { ArrayFrame, PreparedTrace } from '@/execution/trace';
import { runRegisteredAlgorithm } from '@/features/visualizer/session';
import { usePreparedPlayback } from '@/features/visualizer/usePlayback';
import { RecursiveVisualization } from '@/features/visualizer/RecursiveView';
import { lessonFrames } from './lessonFrames';

export function ArrayCells({
  values,
  active = [],
  settled = [],
}: {
  values: readonly string[];
  active?: readonly number[];
  settled?: readonly number[];
}) {
  return (
    <ol className="lesson-cells" aria-label="Array values">
      {values.map((value, index) => {
        const state = active.includes(index)
          ? 'active'
          : settled.includes(index)
            ? 'settled'
            : undefined;
        return (
          <li key={index} data-state={state}>
            <span aria-hidden="true">{value}</span>
            <span className="sr-only">
              Index {index}, value {value}
              {state ? `, ${state}` : ''}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function LessonPlayback({
  trace,
  walkthrough,
}: {
  trace: PreparedTrace<ArrayFrame>;
  walkthrough: AlgorithmLesson['walkthrough'];
}) {
  const { snapshot, actions } = usePreparedPlayback(trace);
  const { step, frame } = snapshot;
  const moment = walkthrough.moments[step];
  return (
    <>
      {frame.recursive ? (
        <RecursiveVisualization state={frame.recursive} />
      ) : (
        <ArrayCells values={frame.values.map(String)} active={frame.highlights} />
      )}
      <div className="lesson-step" aria-live="polite" aria-atomic="true">
        <span className="lesson-mono">
          Step {step + 1} of {snapshot.totalSteps}
        </span>
        <h3>{moment.title}</h3>
        <p>{moment.detail}</p>
        {'key' in frame.variables && (
          <p className="lesson-key">
            <span>Saved key</span> <code>{String(frame.variables.key)}</code>
          </p>
        )}
      </div>
      <div className="lesson-toolbar">
        <button
          type="button"
          className="secondary-button"
          aria-disabled={step === 0}
          onClick={actions.previous}
        >
          <ArrowLeft size={15} aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          className="secondary-button"
          aria-disabled={step === trace.finalStep}
          onClick={actions.next}
        >
          Next <ArrowRight size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="secondary-button lesson-reset-step"
          aria-disabled={step === 0}
          onClick={actions.restart}
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset walkthrough
        </button>
      </div>
    </>
  );
}

export function Walkthrough({
  registration,
  walkthrough,
}: {
  registration: AlgorithmRegistration;
  walkthrough: AlgorithmLesson['walkthrough'];
}) {
  const [trace, setTrace] = useState<PreparedTrace<ArrayFrame>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    void runRegisteredAlgorithm(registration, walkthrough.input, {
      language: 'typescript',
      signal: request.signal,
    })
      .then((result) => {
        if (!request.signal.aborted) setTrace(lessonFrames(result, walkthrough.moments));
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [registration, walkthrough]);

  return (
    <div className="lesson-walkthrough">
      {trace ? (
        <LessonPlayback trace={trace} walkthrough={walkthrough} />
      ) : (
        <>
          <ArrayCells values={walkthrough.input.map(String)} />
          <p role="status">
            {failed
              ? 'The guided trace is unavailable. Try the full visualizer below.'
              : 'Preparing guided steps…'}
          </p>
        </>
      )}
    </div>
  );
}
