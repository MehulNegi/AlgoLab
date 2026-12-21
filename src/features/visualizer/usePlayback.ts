import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { createPlaybackController } from '@/execution/playback';
import { prepareArrayTrace } from '@/execution/interpreter';
import type { ArrayFrame, ArrayTrace, PreparedTrace } from '@/execution/trace';

export function usePlayback(trace: ArrayTrace) {
  const prepared = useMemo(() => prepareArrayTrace(trace), [trace]);
  return usePreparedPlayback(prepared);
}

export function usePreparedPlayback(trace: PreparedTrace<ArrayFrame>) {
  const controller = useMemo(() => createPlaybackController(trace), [trace]);
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  // Strict Mode reuses this controller through its effect rehearsal. Cancel the timer
  // on cleanup while allowing the replayed effect to subscribe to the same controller.
  useLayoutEffect(() => controller.pause, [controller]);

  return { snapshot, actions: controller };
}
