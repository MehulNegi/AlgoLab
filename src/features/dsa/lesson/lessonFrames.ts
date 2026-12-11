import type { AlgorithmLesson } from '@/content/lessons/sorting';
import type { PreparedArrayTrace } from '@/execution/trace';

/** A projection of validated frames, in playback order. */
export function lessonFrames(
  trace: PreparedArrayTrace,
  moments: AlgorithmLesson['walkthrough']['moments'],
): PreparedArrayTrace {
  let cursor = 0;
  const steps = moments.map(({ select, title }) => {
    while (cursor <= trace.finalStep && !select(trace.frameAt(cursor))) cursor++;
    if (cursor > trace.finalStep) throw new Error(`Missing lesson checkpoint: ${title}.`);
    return cursor++;
  });

  return {
    ...trace,
    finalStep: steps.length - 1,
    frameAt(step) {
      const sourceStep = steps[step];
      if (sourceStep === undefined) throw new RangeError('Invalid lesson step.');
      return trace.frameAt(sourceStep);
    },
  };
}
