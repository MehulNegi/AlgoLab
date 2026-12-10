import type { PreparedTrace } from './trace';

export type PlaybackStatus = 'paused' | 'playing' | 'ended';

interface Position {
  readonly step: number;
  readonly status: PlaybackStatus;
  readonly speed: number;
}

export interface PlaybackSnapshot<Frame> extends Position {
  readonly totalSteps: number;
  readonly frame: Frame;
}

export interface PlaybackOptions {
  readonly intervalMs?: number;
  /** Schedule an asynchronous one-shot callback and return its cancellation function. */
  readonly schedule?: (callback: () => void, delayMs: number) => () => void;
}

type Action =
  | { type: 'play' | 'pause' | 'tick' | 'next' | 'previous' | 'restart' | 'end' }
  | { type: 'seek'; step: number }
  | { type: 'speed'; speed: number };

function transition(position: Position, action: Action, finalStep: number): Position {
  const move = (step: number, playing = false): Position => ({
    ...position,
    step,
    status: step === finalStep ? 'ended' : playing ? 'playing' : 'paused',
  });

  switch (action.type) {
    case 'play':
      return position.step === finalStep ? position : { ...position, status: 'playing' };
    case 'pause':
      return position.status === 'playing' ? { ...position, status: 'paused' } : position;
    case 'tick':
      return position.status === 'playing' ? move(position.step + 1, true) : position;
    case 'next':
      return move(Math.min(position.step + 1, finalStep));
    case 'previous':
      return move(Math.max(position.step - 1, 0));
    case 'seek':
      return move(action.step, position.status === 'playing');
    case 'restart':
      return move(0);
    case 'end':
      return move(finalStep);
    case 'speed':
      return { ...position, speed: action.speed };
  }
}

function scheduleTimeout(callback: () => void, delayMs: number) {
  const timer = setTimeout(callback, delayMs);
  return () => clearTimeout(timer);
}

export function createPlaybackController<Frame>(
  initialTrace: PreparedTrace<Frame>,
  { intervalMs = 900, schedule = scheduleTimeout }: PlaybackOptions = {},
) {
  if (!Number.isFinite(intervalMs) || intervalMs < 1 || intervalMs > 2_147_483_647) {
    throw new RangeError('Base interval must be between 1 and 2147483647 milliseconds');
  }

  let trace = initialTrace;
  let snapshot = makeSnapshot({ step: 0, status: trace.finalStep ? 'paused' : 'ended', speed: 1 });
  let cancelTimer: (() => void) | undefined;
  let generation = 0;
  let disposed = false;
  const listeners = new Set<() => void>();

  function makeSnapshot(position: Position): PlaybackSnapshot<Frame> {
    return Object.freeze({
      ...position,
      totalSteps: trace.finalStep + 1,
      frame: trace.frameAt(position.step),
    });
  }

  function cancelPending() {
    generation += 1;
    cancelTimer?.();
    cancelTimer = undefined;
  }

  function publish(position: Position) {
    cancelPending();
    snapshot = makeSnapshot(position);
    if (snapshot.status === 'playing') {
      const scheduledGeneration = generation;
      const delay = Math.min(2_147_483_647, Math.max(1, intervalMs / snapshot.speed));
      cancelTimer = schedule(() => {
        if (scheduledGeneration !== generation) return;
        cancelTimer = undefined;
        dispatch({ type: 'tick' });
      }, delay);
    }
    for (const listener of [...listeners]) {
      if (listeners.has(listener)) listener();
    }
  }

  function dispatch(action: Action) {
    if (disposed) return;
    const next = transition(
      { step: snapshot.step, status: snapshot.status, speed: snapshot.speed },
      action,
      trace.finalStep,
    );
    if (
      next.step === snapshot.step &&
      next.status === snapshot.status &&
      next.speed === snapshot.speed
    ) {
      return;
    }
    publish(next);
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      if (disposed) return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    play: () => dispatch({ type: 'play' }),
    pause: () => dispatch({ type: 'pause' }),
    next: () => dispatch({ type: 'next' }),
    previous: () => dispatch({ type: 'previous' }),
    restart: () => dispatch({ type: 'restart' }),
    jumpToEnd: () => dispatch({ type: 'end' }),
    seek(step: number) {
      if (disposed) return;
      trace.frameAt(step);
      dispatch({ type: 'seek', step });
    },
    setSpeed(speed: number) {
      if (disposed) return;
      if (!Number.isFinite(speed) || speed <= 0) {
        throw new RangeError('Playback speed must be a positive finite multiplier');
      }
      dispatch({ type: 'speed', speed });
    },
    loadTrace(nextTrace: PreparedTrace<Frame>) {
      if (disposed) return;
      trace = nextTrace;
      publish({ step: 0, status: trace.finalStep ? 'paused' : 'ended', speed: snapshot.speed });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelPending();
      if (snapshot.status === 'playing')
        snapshot = makeSnapshot({
          step: snapshot.step,
          speed: snapshot.speed,
          status: 'paused',
        });
      listeners.clear();
    },
  };
}
