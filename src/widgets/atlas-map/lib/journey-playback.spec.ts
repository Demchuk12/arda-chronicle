import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FIVE_ARMIES_BATTLE,
  SMAUG_ATTACK,
  type CameraKeyframe,
  type WorldTransition,
} from '@entities/atlas';
import { Journey, type SceneCaption } from './journey';
import type { Relief } from './relief';
import { MAX_VISUAL_STEP } from './journey-timing';
import type { TerrainState } from './state-dates';

type Draw = Parameters<Relief['draw']>;

describe('rendered journey continuity', () => {
  let now: number;
  let reduced: boolean;
  let hidden: boolean;
  let ambientMotion: boolean;
  let paintCost: number;
  let nextFrame: number;
  let frames: Map<number, FrameRequestCallback>;
  let motions: Set<() => void>;
  let draws: Draw[];
  let captions: (SceneCaption | null)[];
  let journey: Journey;
  let prepared: WorldTransition[];
  let loads: TerrainState[];
  let readiness: boolean[];
  let paintedBeat: 'geography' | 'local' | undefined;
  const view: CameraKeyframe = { x: 1000, y: 700, span: 2000, tilt: 0 };
  const visible = new Set<string>();

  const painted = () => draws.at(-1)!;
  const flush = async () => {
    for (let i = 0; i < 6; i++) await Promise.resolve();
  };
  const frame = (gap: number) => {
    now += gap;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(now);
  };

  beforeEach(() => {
    now = 100;
    reduced = false;
    hidden = false;
    ambientMotion = false;
    paintCost = 0;
    nextFrame = 0;
    draws = [];
    captions = [];
    prepared = [];
    loads = [];
    readiness = [];
    paintedBeat = undefined;
    frames = new Map();
    motions = new Set();
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      const id = ++nextFrame;
      frames.set(id, callback);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        return query.includes('reduced-motion') && reduced;
      },
      addEventListener: (_type: string, callback: () => void) => {
        if (query.includes('reduced-motion')) motions.add(callback);
      },
      removeEventListener: (_type: string, callback: () => void) => motions.delete(callback),
    }));
    const relief = {
      get ambientMotion() {
        return ambientMotion;
      },
      load: vi.fn(async (key: TerrainState) => {
        loads.push(key);
        return {};
      }),
      prepare: vi.fn((event: WorldTransition) => prepared.push(event)),
      use: vi.fn(),
      draw: vi.fn((...args: Draw) => {
        draws.push(args);
        now += paintCost;
        return paintedBeat;
      }),
      dispose: vi.fn(),
      cancelPreparation: vi.fn(),
      resetFrameCadence: vi.fn(),
    } as unknown as Relief;
    journey = new Journey(
      relief,
      () => view,
      () => 1.2,
      (caption) => captions.push(caption),
      (ready) => readiness.push(ready),
      (error) => {
        throw error;
      },
    );
  });

  afterEach(() => {
    journey.dispose();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('schedules only due ambient paints and lets immediate invalidations preempt the wait', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    ambientMotion = true;
    journey.show({ era: 'TA', year: 3019 }, undefined, visible, () => visible);
    await flush();
    expect(draws).toHaveLength(1);
    expect(frames.size).toBe(0);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(64);
    expect(frames.size).toBe(0);
    vi.advanceTimersByTime(1);
    expect(frames.size).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
    frame(80);
    expect(draws).toHaveLength(2);
    expect(painted()[5]).toBeCloseTo(0.08);
    expect(vi.getTimerCount()).toBe(1);

    // No pose or date changes here: a new texture, grade or viewport still
    // requires a draw on the next frame, not the next ambient tick.
    journey.redraw();
    const pending = [...frames.keys()];
    journey.redraw();
    expect(vi.getTimerCount()).toBe(0);
    expect(frames.size).toBe(1);
    expect([...frames.keys()]).toEqual(pending);
    frame(8);
    expect(draws).toHaveLength(3);
    expect(painted()[5]).toBeCloseTo(0.088);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('counts paint work toward the absolute next ambient deadline', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    ambientMotion = true;
    paintCost = 30;
    journey.show({ era: 'TA', year: 3019 }, undefined, visible, () => visible);
    await flush();
    expect(draws).toHaveLength(1);
    // A 30 ms paint leaves 35 ms until the next due picture, not 65 ms.
    vi.advanceTimersByTime(34);
    expect(frames.size).toBe(0);
    vi.advanceTimersByTime(1);
    expect(frames.size).toBe(1);
    frame(35);
    expect(draws).toHaveLength(2);
    expect(painted()[5]).toBeCloseTo(0.065);
  });

  it('cancels ambient waits when hidden or paused and resumes without counting hidden time', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    ambientMotion = true;
    journey.show({ era: 'TA', year: 3019 }, undefined, visible, () => visible);
    await flush();
    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(vi.getTimerCount()).toBe(0);
    expect(frames.size).toBe(0);
    vi.advanceTimersByTime(2000);
    frame(2000);
    expect(draws).toHaveLength(1);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(frames.size).toBe(1);
    frame(16);
    expect(draws).toHaveLength(2);
    expect(painted()[5]).toBe(0);
    expect(vi.getTimerCount()).toBe(1);
    journey.pause();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1000);
    frame(1000);
    expect(draws).toHaveLength(2);
  });

  it('waits to paint a terrain load completed while the tab is hidden', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    ambientMotion = true;
    hidden = true;
    journey.show({ era: 'TA', year: 3019 }, undefined, visible, () => visible);
    await flush();
    expect(draws).toHaveLength(0);
    expect(frames.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    frame(16);
    expect(draws).toHaveLength(1);
    expect(painted()[5]).toBe(0);
    expect(readiness.at(-1)).toBe(true);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('honours explicit invalidations without ambient motion, even inside its old throttle', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    journey.show({ era: 'TA', year: 3019 }, undefined, visible, () => visible);
    await flush();
    expect(draws).toHaveLength(1);
    journey.redraw();
    frame(8);
    expect(draws).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
    ambientMotion = true;
    reduced = true;
    for (const callback of motions) callback();
    frame(8);
    expect(draws).toHaveLength(3);
    expect(painted()[5]).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('replaces the resting timer with full-rate cinematic frames and cancels on disposal', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    ambientMotion = true;
    journey.show({ era: 'SA', year: 3300 }, undefined, visible, () => visible);
    await flush();
    expect(vi.getTimerCount()).toBe(1);
    journey.show({ era: 'TA', year: 3019 }, { era: 'SA', year: 3300 }, visible, () => visible);
    await flush();
    expect(vi.getTimerCount()).toBe(0);
    frame(16);
    frame(16);
    expect(draws).toHaveLength(3);
    expect(painted()[4]).toBeDefined();
    expect(frames.size).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
    journey.skip();
    await flush();
    expect(vi.getTimerCount()).toBe(1);
    journey.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(frames.size).toBe(0);
  });

  it('reloads the actual terrain key on same-age Ringil boundary and reverse without a fake chapter', async () => {
    const before = { era: 'YT', year: 1098 } as const;
    const after = { era: 'YT', year: 1099 } as const;
    journey.show(before, undefined, visible, () => visible);
    await flush();
    expect(loads.at(-1)).toBe('ringil-inland');
    expect(readiness.at(-1)).toBe(true);
    journey.show(after, before, visible, () => visible);
    expect(readiness.at(-1)).toBe(false);
    await flush();
    expect(loads.at(-1)).toBe('beleriand');
    expect(painted()[7]).toEqual(after);
    expect(painted()[4]).toBeUndefined();
    expect(captions.at(-1)).toBeNull();
    journey.show(before, after, visible, () => visible);
    expect(readiness.at(-1)).toBe(false);
    await flush();
    expect(loads.at(-1)).toBe('ringil-inland');
    expect(painted()[7]).toEqual(before);
    expect(prepared).toEqual([]);
  });

  it('freezes the actual shader time and camera phase, bounds a stall, and resumes without a time jump on skip', async () => {
    journey.show({ era: 'SA', year: 3300 }, undefined, visible, () => visible);
    await flush();
    journey.redraw();
    frame(80);
    const restTime = painted()[5];

    journey.show({ era: 'TA', year: 3019 }, { era: 'SA', year: 3300 }, visible, () => visible);
    await flush();
    frame(16);
    expect(painted()[5]).toBeCloseTo(restTime);
    frame(16);
    const before = painted()[5];
    frame(900);
    expect(painted()[5] - before).toBeCloseTo(MAX_VISUAL_STEP / 1000);

    // A click can occur between presentations. A pause must freeze the last painted pose.
    const frozen = painted();
    now += 30;
    journey.togglePlayback();
    frame(1500);
    expect(painted()[3]).toBe(frozen[3]);
    expect(painted()[5]).toBe(frozen[5]);
    expect(painted()[0]).toEqual(frozen[0]);
    expect(captions.at(-1)?.paused).toBe(true);
    journey.togglePlayback();
    frame(32);
    expect(painted()[5] - frozen[5]).toBeCloseTo(0.032);

    const lastTime = painted()[5];
    journey.skip();
    await flush();
    expect(captions.at(-1)).toBeNull();
    expect(painted()[4]).toBeUndefined();
    expect(painted()[5]).toBeCloseTo(lastTime);
    journey.redraw();
    frame(80);
    expect(painted()[5] - lastTime).toBeCloseTo(0.08);
  });

  it('replays Smaug forwards, pauses the rendered phase, skips to the same geography, and reverses archivally', async () => {
    const prior = { era: 'TA', year: 2941 } as const;
    const next = { era: 'TA', year: 2942 } as const;
    journey.show(next, prior, visible, () => visible);
    await flush();
    frame(16);
    expect(prepared).toEqual([SMAUG_ATTACK]);
    expect(painted()[1]).toBe('exile');
    expect(painted()[2]).toBe('exile');
    expect(painted()[4]).toBe(SMAUG_ATTACK);
    frame(120);
    journey.togglePlayback();
    const frozen = painted();
    frame(1000);
    expect(painted()[3]).toBe(frozen[3]);
    expect(painted()[5]).toBe(frozen[5]);
    expect(captions.at(-1)?.paused).toBe(true);
    journey.skip();
    await flush();
    expect(painted()[4]).toBeUndefined();
    expect(painted()[7]).toEqual(next);
    expect(captions.at(-1)).toBeNull();

    journey.show(prior, next, visible, () => visible);
    await flush();
    frame(16);
    expect(prepared).toEqual([SMAUG_ATTACK]);
    expect(painted()[4]).toBeUndefined();
    expect(captions.at(-1)?.reverse).toBe(true);
    journey.skip();
    await flush();

    reduced = true;
    journey.show(next, prior, visible, () => visible);
    await flush();
    expect(prepared).toEqual([SMAUG_ATTACK]);
    expect(captions.at(-1)).toBeNull();
    expect(painted()[4]).toBeUndefined();
    expect(painted()[7]).toEqual(next);
  });

  it('replays Five Armies at the same chosen date and returns to that date without replaying Smaug', async () => {
    const current = { era: 'TA', year: 3019 } as const;
    journey.show(current, current, visible, () => visible, 'five-armies-local');
    await flush();
    frame(16);
    expect(prepared).toEqual([FIVE_ARMIES_BATTLE]);
    expect(painted()[4]).toBe(FIVE_ARMIES_BATTLE);
    expect(painted()[7]).toEqual({ era: 'TA', year: 2941 });
    expect(captions.at(-1)?.target).toContain('3019');
    frame(120);
    journey.togglePlayback();
    const frozen = painted();
    frame(1000);
    expect(painted()[3]).toBe(frozen[3]);
    expect(painted()[5]).toBe(frozen[5]);
    journey.skip();
    await flush();
    expect(captions.at(-1)).toBeNull();
    expect(painted()[7]).toEqual(current);

    // Repeating the explicit request does not require a new date or route.
    journey.show(current, current, visible, () => visible, 'five-armies-local');
    await flush();
    frame(16);
    expect(prepared).toEqual([FIVE_ARMIES_BATTLE, FIVE_ARMIES_BATTLE]);
    journey.skip();
    await flush();
    expect(painted()[7]).toEqual(current);

    reduced = true;
    journey.show(current, current, visible, () => visible, 'five-armies-local');
    await flush();
    expect(prepared).toHaveLength(2);
    expect(captions.at(-1)).toBeNull();
    expect(painted()[7]).toEqual(current);
  });

  it.each([
    { start: { era: 'YL', year: 1000 }, end: { era: 'YT', year: 1 }, to: 'trees' },
    { start: { era: 'YT', year: 1495 }, end: { era: 'FA', year: 472 }, to: 'beleriand' },
    { start: { era: 'FA', year: 587 }, end: { era: 'FA', year: 588 }, to: 'remnants' },
    { start: { era: 'FA', year: 588 }, end: { era: 'SA', year: 1 }, to: 'numenor' },
  ] as const)('prepares $to only for forward animated travel', async ({ start, end, to }) => {
    journey.show(end, start, visible, () => visible);
    await flush();
    frame(16);
    expect(prepared.map((event) => event.to)).toEqual([to]);
    expect(painted()[4]?.to).toBe(to);

    journey.show(start, end, visible, () => visible);
    await flush();
    frame(16);
    expect(prepared).toHaveLength(1);
    expect(painted()[4]).toBeUndefined();

    reduced = true;
    journey.show(end, start, visible, () => visible);
    await flush();
    frame(16);
    expect(prepared).toHaveLength(1);
    expect(painted()[4]).toBeUndefined();
  });

  it('only labels a local story when the renderer genuinely reveals that beat, including pause and fallback', async () => {
    journey.show({ era: 'TA', year: 2942 }, { era: 'TA', year: 2941 }, visible, () => visible);
    await flush();
    frame(16);
    for (let i = 0; i < 100 && painted()[3] < 0.32; i++) frame(120);
    expect(painted()[3]).toBeGreaterThanOrEqual(0.32);
    // A missing/rejected stage must not imply that its hidden local view is on screen.
    expect(captions.at(-1)?.storyBeat).toBeUndefined();
    paintedBeat = 'local';
    frame(1);
    expect(captions.at(-1)?.storyBeat).toBe('Займаються дерев’яні квартали');
    journey.togglePlayback();
    expect(captions.at(-1)?.paused).toBe(true);
    expect(captions.at(-1)?.storyBeat).toBe('Займаються дерев’яні квартали');
    journey.togglePlayback();
    paintedBeat = undefined;
    frame(1);
    expect(captions.at(-1)?.storyBeat).toBeUndefined();
    journey.skip();
    await flush();
    expect(captions.at(-1)).toBeNull();
  });

  it('labels only a genuinely revealed panoramic draw and keeps it during pause', async () => {
    journey.show({ era: 'YT', year: 1 }, { era: 'YL', year: 900 }, visible, () => visible);
    await flush();
    frame(16);
    expect(captions.at(-1)?.geography).toBeUndefined();
    // The shared renderer, not the progress counter, reports a painted wide view.
    paintedBeat = 'geography';
    frame(1);
    expect(captions.at(-1)?.geography).toBe('Нові обриси материків');
    journey.togglePlayback();
    expect(captions.at(-1)?.geography).toBe('Нові обриси материків');
    expect(captions.at(-1)?.paused).toBe(true);
    paintedBeat = undefined;
    journey.show({ era: 'YL', year: 900 }, { era: 'YT', year: 1 }, visible, () => visible);
    await flush();
    frame(16);
    expect(captions.at(-1)?.reverse).toBe(true);
    expect(captions.at(-1)?.geography).toBeUndefined();
  });

  it('samples the fully covered reverse cut and paints a terminal pose, even with sparse frames', async () => {
    journey.show({ era: 'SA', year: 3300 }, { era: 'TA', year: 3019 }, visible, () => visible);
    await flush();
    frame(16);
    for (let i = 0; i < 24; i++) {
      frame(1000);
      await flush();
      if (captions.at(-1) === null) break;
    }
    const switchIndex = draws.findIndex((draw) => draw[1] === 'numenor');
    expect(switchIndex).toBeGreaterThan(0);
    expect(draws[switchIndex][8]).toBeCloseTo(1);
    expect(draws[switchIndex - 1][1]).toBe('exile');
    expect(captions.some((caption) => caption?.progress === 100)).toBe(true);
    expect(captions.at(-1)).toBeNull();
    expect(painted()[0]).toEqual(view);
  });

  it('replacement preserves visible time, while switching to reduced motion resets the frozen map', async () => {
    journey.show({ era: 'TA', year: 3019 }, { era: 'SA', year: 3300 }, visible, () => visible);
    await flush();
    frame(16);
    frame(80);
    const oldTime = painted()[5];
    journey.show({ era: 'FA', year: 472 }, { era: 'TA', year: 3019 }, visible, () => visible);
    await flush();
    frame(16);
    expect(painted()[5]).toBeCloseTo(oldTime);
    reduced = true;
    for (const callback of motions) callback();
    await flush();
    expect(captions.at(-1)).toBeNull();
    expect(painted()[4]).toBeUndefined();
    expect(painted()[5]).toBe(0);
  });
  it('does not count hidden-tab time and preserves a manual pause across visibility changes', async () => {
    journey.show({ era: 'TA', year: 3019 }, { era: 'SA', year: 3300 }, visible, () => visible);
    await flush();
    frame(16);
    frame(64);
    const before = painted()[5];
    const count = draws.length;
    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    frame(2500);
    expect(draws).toHaveLength(count);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    frame(40);
    expect(painted()[5] - before).toBeCloseTo(0.04);

    journey.togglePlayback();
    frame(16);
    const frozen = painted()[5];
    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    frame(2000);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    frame(40);
    expect(painted()[5]).toBe(frozen);
    journey.togglePlayback();
    frame(32);
    expect(painted()[5] - frozen).toBeCloseTo(0.032);
  });
});
