import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { createPlaybackController } from '@/execution/playback';
import { prepareArrayTrace } from '@/execution/interpreter';
import type { ArrayTrace } from '@/execution/trace';

export function usePlayback(trace: ArrayTrace) {
  const controller = useMemo(() => createPlaybackController(prepareArrayTrace(trace)), [trace]);
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  // Strict Mode reuses this controller through its effect rehearsal. Cancel the timer
  // on cleanup while allowing the replayed effect to subscribe to the same controller.
  useLayoutEffect(() => controller.pause, [controller]);

  return { snapshot, actions: controller };
}
