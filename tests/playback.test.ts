import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prepareArrayTrace } from '@/execution/interpreter';
import { createPlaybackController } from '@/execution/playback';
import { syntheticTrace } from '@/features/visualizer/fixtures';
import { emptyTrace, singleEventTrace } from './synthetic-fixtures';

const trace = prepareArrayTrace(syntheticTrace);
const intervalMs = 100;

describe('playback controller', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('steps in both directions, seeks, jumps and restarts without scheduling', () => {
    const controller = createPlaybackController(trace, { intervalMs });
    const read = controller.getSnapshot;
    expect(read()).toMatchObject({ step: 0, totalSteps: 10, speed: 1, status: 'paused' });
    const initial = read();
    controller.previous();
    expect(read()).toBe(initial);
    controller.next();
    expect(read()).toMatchObject({ step: 1, frame: { operation: 'compare' } });
    controller.seek(5);
    expect(read().frame.metrics.writes).toBe(1);
    controller.previous();
    expect(read()).toMatchObject({ step: 4, frame: { metrics: { writes: 0 } } });
    controller.jumpToEnd();
    expect(read()).toMatchObject({ status: 'ended', step: 9 });
    controller.play();
    controller.next();
    expect(read().step).toBe(9);
    controller.restart();
    expect(read()).toEqual(initial);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('pauses and resumes and naturally transitions to ended', () => {
    const controller = createPlaybackController(trace, { intervalMs });
    controller.play();
    controller.play();
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(200);
    expect(controller.getSnapshot()).toMatchObject({ step: 2, status: 'playing' });
    controller.pause();
    vi.advanceTimersByTime(500);
    expect(controller.getSnapshot()).toMatchObject({ step: 2, status: 'paused' });
    controller.play();
    vi.runAllTimers();
    expect(controller.getSnapshot()).toMatchObject({ step: 9, status: 'ended' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reschedules from seek or speed change while playing and pauses on manual steps', () => {
    const controller = createPlaybackController(trace, { intervalMs });
    controller.play();
    vi.advanceTimersByTime(75);
    controller.seek(3);
    vi.advanceTimersByTime(25);
    expect(controller.getSnapshot()).toMatchObject({ step: 3, status: 'playing' });
    controller.setSpeed(2);
    vi.advanceTimersByTime(49);
    expect(controller.getSnapshot().step).toBe(3);
    vi.advanceTimersByTime(1);
    expect(controller.getSnapshot().step).toBe(4);
    controller.previous();
    expect(controller.getSnapshot()).toMatchObject({ step: 3, status: 'paused', speed: 2 });
    expect(vi.getTimerCount()).toBe(0);
    controller.play();
    controller.seek(9);
    expect(controller.getSnapshot().status).toBe('ended');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('replaces traces and preserves speed across empty and single-event traces', () => {
    const controller = createPlaybackController(trace, { intervalMs });
    controller.setSpeed(0.5);
    controller.play();
    controller.loadTrace(prepareArrayTrace(emptyTrace));
    expect(controller.getSnapshot()).toMatchObject({
      status: 'ended',
      step: 0,
      totalSteps: 1,
      speed: 0.5,
    });
    controller.play();
    controller.seek(0);
    controller.previous();
    controller.restart();
    expect(vi.getTimerCount()).toBe(0);
    controller.loadTrace(prepareArrayTrace(singleEventTrace));
    expect(controller.getSnapshot()).toMatchObject({
      status: 'paused',
      step: 0,
      totalSteps: 2,
      speed: 0.5,
    });
    controller.play();
    vi.advanceTimersByTime(200);
    expect(controller.getSnapshot()).toMatchObject({
      status: 'ended',
      step: 1,
      frame: { operation: 'complete' },
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rejects invalid steps and speed without changing the current schedule', () => {
    const controller = createPlaybackController(trace, { intervalMs });
    controller.play();
    const snapshot = controller.getSnapshot();
    for (const step of [-1, 10, 0.1, NaN, Infinity])
      expect(() => controller.seek(step)).toThrow(RangeError);
    for (const speed of [0, -1, NaN, Infinity])
      expect(() => controller.setSpeed(speed)).toThrow(RangeError);
    expect(controller.getSnapshot()).toBe(snapshot);
    expect(vi.getTimerCount()).toBe(1);
    controller.dispose();
  });

  it('disposes timers and subscriptions and makes subsequent actions inert', () => {
    const controller = createPlaybackController(trace, { intervalMs });
    const listener = vi.fn();
    const detached = vi.fn();
    controller.subscribe(listener);
    controller.subscribe(detached)();
    controller.play();
    expect(listener).toHaveBeenCalledOnce();
    expect(detached).not.toHaveBeenCalled();
    controller.dispose();
    controller.dispose();
    controller.play();
    controller.seek(9);
    vi.runAllTimers();
    expect(vi.getTimerCount()).toBe(0);
    expect(listener).toHaveBeenCalledOnce();
    expect(controller.getSnapshot()).toMatchObject({ status: 'paused', step: 0 });
  });

  it('ignores stale callbacks after rapid actions and trace replacement', () => {
    const callbacks: (() => void)[] = [];
    const controller = createPlaybackController(trace, {
      schedule(callback) {
        callbacks.push(callback);
        return () => {};
      },
    });
    controller.play();
    controller.pause();
    controller.play();
    controller.setSpeed(4);
    controller.loadTrace(prepareArrayTrace(singleEventTrace));
    controller.play();
    for (const callback of callbacks.slice(0, -1)) callback();
    expect(controller.getSnapshot()).toMatchObject({ status: 'playing', step: 0 });
    callbacks.at(-1)?.();
    expect(controller.getSnapshot()).toMatchObject({ status: 'ended', step: 1 });
  });
});
