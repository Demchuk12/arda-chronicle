import { describe, expect, it } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { localSceneFor, localStageFrame, localStageWindow } from './local-mordor/transition';
import { lampSiteAt, lampsInternalVeil, LAMPS_STORY_CHECKPOINTS } from './local-lamps/timing';
import { valinorLight } from './local-trees/atmosphere';
import { WRATH_IMPACT_CHECKPOINT } from './local-wrath/timing';
import { NUMENOR_DOWNFALL_CHECKPOINTS } from './local-numenor/timing';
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

  it.each(
    TRANSITIONS.filter(
      ({ to }) =>
        to === 'trees' ||
        to === 'beleriand' ||
        to === 'remnants' ||
        to === 'numenor' ||
        to === 'exile' ||
        to === 'renewed',
    ),
  )('paints both covered cuts for $title even when a slow draw jumps', (event) => {
    const window = localStageWindow(localSceneFor(event.to));
    const timing = chapterTiming(event, false, false, true);
    const checkpoints = chapterCheckpoints(timing, false, event);
    const clock = new PlaybackClock(0, true, 0);
    expect(clock.advance(100_000, checkpoints)).toBe(timing.lead);
    const approach = chapterPhase(timing, clock.advance(200_000, checkpoints));
    expect(approach).toBeCloseTo(window.approach);
    const enter = chapterPhase(timing, clock.advance(300_000, checkpoints));
    expect(enter).toBeCloseTo(window.enter);
    expect(localStageFrame(enter, window).veil).toBeCloseTo(1);
    let now = 300_000;
    const sample = () => chapterPhase(timing, clock.advance((now += 100_000), checkpoints));
    if (event.to === 'beleriand') {
      const lights = [0.24, 0.46, 0.56, 0.65, 0.72].map((phase) => {
        const actual = sample();
        expect(actual).toBeCloseTo(phase);
        expect(localStageFrame(actual, window)).toEqual({ local: true, veil: 0 });
        return valinorLight(actual);
      });
      expect(lights[0]).toEqual({ silver: 1, gold: 1, shadow: 0, darkness: 0 });
      expect(lights[1].shadow).toBeCloseTo(1);
      expect(lights[2].silver).toBeLessThan(lights[2].gold);
      expect(lights[3].silver).toBe(0);
      expect(lights[3].gold).toBeGreaterThan(0);
      expect(lights[4].silver).toBe(0);
      expect(lights[4].gold).toBe(0);
      expect(lights[4].darkness).toBe(1);
    }
    if (event.to === 'numenor') {
      for (const phase of [0.24, 0.48, 0.72]) {
        const actual = sample();
        expect(actual).toBeCloseTo(phase);
        expect(localStageFrame(actual, window)).toEqual({ local: true, veil: 0 });
      }
    }
    if (event.to === 'exile') {
      for (const phase of NUMENOR_DOWNFALL_CHECKPOINTS) {
        const actual = sample();
        expect(actual).toBeCloseTo(phase);
        expect(localStageFrame(actual, window)).toEqual({ local: true, veil: 0 });
      }
    }
    if (event.to === 'remnants' || event.to === 'renewed') {
      const visible =
        event.to === 'remnants'
          ? [window.reveal, 0.36, WRATH_IMPACT_CHECKPOINT, 0.45, 0.55, window.departure]
          : [window.reveal, 0.45, 0.6, 0.7, window.departure];
      for (const phase of visible) {
        const actual = sample();
        expect(actual).toBeCloseTo(phase);
        expect(localStageFrame(actual, window).local).toBe(true);
        expect(localStageFrame(actual, window).veil).toBeCloseTo(0);
      }
    }
    if (event.to === 'trees') {
      for (const phase of LAMPS_STORY_CHECKPOINTS) {
        const actual = sample();
        expect(actual).toBeCloseTo(phase);
        expect(localStageFrame(actual, window)).toEqual({ local: true, veil: 0 });
        expect(lampsInternalVeil(actual)).toBeCloseTo(phase === 0.47 ? 1 : 0);
        expect(lampSiteAt(actual)).toBe(phase < 0.47 ? 0 : 1);
      }
    }
    const exit = sample();
    expect(exit).toBeCloseTo(window.exit);
    expect(localStageFrame(exit, window).veil).toBeCloseTo(1);
    const clear = sample();
    expect(clear).toBeCloseTo(window.clear);
    expect(localStageFrame(clear, window)).toEqual({ local: false, veil: 0 });
    for (const fraction of [0.5, 0.8]) {
      const active = sample();
      expect(active).toBeCloseTo(window.clear + (1 - window.clear) * fraction);
      expect(localStageFrame(active, window)).toEqual({ local: false, veil: 0 });
    }
    expect(clock.advance((now += 100_000), checkpoints)).toBe(timing.lead + timing.action);
  });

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
