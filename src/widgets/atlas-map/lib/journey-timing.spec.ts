import { describe, expect, it } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import {
  archivePhase,
  chapterPhase,
  chapterTiming,
  PlaybackClock,
  returnPhase,
} from './journey-timing';

describe('cinematic timing', () => {
  it('excludes overlapping user/visibility pauses from elapsed time', () => {
    const clock = new PlaybackClock(100);
    expect(clock.time(1100)).toBe(1000);
    clock.pause(1100);
    clock.pause(2100);
    expect(clock.time(5100)).toBe(1000);
    clock.resume(5100);
    clock.resume(5600);
    expect(clock.time(6100)).toBe(2000);
  });

  it('starts a hidden-tab chapter paused', () => {
    const clock = new PlaybackClock(100, false);
    expect(clock.time(2000)).toBe(0);
    clock.resume(2000);
    expect(clock.time(2400)).toBe(400);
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
