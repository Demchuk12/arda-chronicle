import { describe, expect, it } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { localStageFrame, LOCAL_STAGE_WINDOW } from './local-mordor/transition';
import {
  AmbientClock,
  archivePhase,
  chapterCheckpoints,
  chapterPhase,
  chapterSlowdownBudget,
  chapterTiming,
  PlaybackClock,
  MAX_VISUAL_STEP,
  returnPhase,
} from './journey-timing';

describe('cinematic timing', () => {
  it('preserves normal frame timing and excludes overlapping pauses', () => {
    const clock = new PlaybackClock(100);
    expect(clock.advance(116)).toBe(16);
    expect(clock.advance(132)).toBe(32);
    clock.pause();
    clock.pause();
    expect(clock.advance(5100)).toBe(32);
    clock.resume(5100);
    clock.resume(5108);
    expect(clock.advance(5116)).toBe(48);
  });

  it('starts a hidden-tab chapter paused', () => {
    const clock = new PlaybackClock(100, false);
    expect(clock.advance(2000)).toBe(0);
    clock.resume(2000);
    expect(clock.advance(2040)).toBe(40);
  });

  it('absorbs an isolated long stall without jumping the camera through it', () => {
    const clock = new PlaybackClock(0);
    expect(clock.advance(16)).toBe(16);
    expect(clock.advance(1016)).toBe(16 + MAX_VISUAL_STEP);
    expect(clock.advance(1032)).toBe(32 + MAX_VISUAL_STEP);
  });

  it('bounds the extra playback time even on continuously slow hardware', () => {
    const clock = new PlaybackClock(0, true, 400);
    for (let now = 1000; now < 5000; now += 1000) clock.advance(now);
    expect(clock.advance(5000)).toBe(4600);
    expect(chapterSlowdownBudget(chapterTiming(TRANSITIONS[4], false, false, true))).toBe(2400);
  });

  it('never crosses a mandatory frame without actually sampling it, even after the stall budget', () => {
    const timing = chapterTiming(TRANSITIONS[4], true, true, true);
    const checkpoints = chapterCheckpoints(timing, true);
    const clock = new PlaybackClock(0, true, 0);
    expect(clock.advance(100_000, checkpoints)).toBe(timing.lead);
    const middle = clock.advance(200_000, checkpoints);
    expect(chapterPhase(timing, middle)).toBe(0.5);
    expect(archivePhase(chapterPhase(timing, middle)).veil).toBe(1);
    expect(clock.advance(300_000, checkpoints)).toBe(timing.lead + timing.action);
    expect(clock.advance(400_000, checkpoints)).toBe(timing.total - timing.restore);
    expect(clock.advance(500_000, checkpoints)).toBe(timing.total);
  });

  it.each(TRANSITIONS.filter(({ to }) => to === 'beleriand' || to === 'exile' || to === 'renewed'))(
    'paints both covered cuts for $title even when a slow draw jumps',
    (event) => {
      const timing = chapterTiming(event, false, false, true);
      const checkpoints = chapterCheckpoints(timing, false, event);
      const clock = new PlaybackClock(0, true, 0);
      expect(clock.advance(100_000, checkpoints)).toBe(timing.lead);
      const approach = chapterPhase(timing, clock.advance(200_000, checkpoints));
      expect(approach).toBeCloseTo(LOCAL_STAGE_WINDOW.approach);
      const enter = chapterPhase(timing, clock.advance(300_000, checkpoints));
      expect(enter).toBeCloseTo(LOCAL_STAGE_WINDOW.enter);
      expect(localStageFrame(enter).veil).toBeCloseTo(1);
      const exit = chapterPhase(timing, clock.advance(400_000, checkpoints));
      expect(exit).toBeCloseTo(LOCAL_STAGE_WINDOW.exit);
      expect(localStageFrame(exit).veil).toBeCloseTo(1);
      expect(clock.advance(500_000, checkpoints)).toBe(timing.lead + timing.action);
    },
  );

  it('keeps shader time continuous across motion, preparation, pause and the resting atlas', () => {
    const ambient = new AmbientClock();
    expect(ambient.rest(100)).toBe(0);
    expect(ambient.rest(160)).toBeCloseTo(0.06);
    const first = ambient.beginChapter();
    expect(ambient.chapter(first, 2400)).toBeCloseTo(2.46);
    expect(ambient.chapter(first, 2400)).toBeCloseTo(2.46);
    const next = ambient.beginChapter();
    expect(ambient.chapter(next, 0)).toBeCloseTo(2.46);
    expect(ambient.chapter(next, 500)).toBeCloseTo(2.96);
    ambient.pause();
    expect(ambient.rest(80_000)).toBeCloseTo(2.96);
    expect(ambient.rest(80_060)).toBeCloseTo(3.02);
    ambient.reset();
    expect(ambient.rest(90_000)).toBe(0);
  });

  it('preserves the landmark reveal before a distinct final return beat', () => {
    const timing = chapterTiming(TRANSITIONS[4], true, false, true);
    expect(timing.action).toBeGreaterThan(11_000);
    expect(chapterPhase(timing, timing.lead / 2)).toBe(0);
    expect(chapterPhase(timing, timing.lead + timing.action)).toBe(1);
    expect(returnPhase(timing, timing.lead + timing.action)).toBe(0);
    expect(returnPhase(timing, timing.total)).toBe(1);
  });

  it('cuts from the after-state to the before-state at full archival veil', () => {
    expect(archivePhase(0)).toEqual({ before: false, veil: 0 });
    expect(archivePhase(0.49).before).toBe(false);
    expect(archivePhase(0.5)).toEqual({ before: true, veil: 1 });
    expect(archivePhase(1)).toEqual({ before: true, veil: 0 });
  });
});
