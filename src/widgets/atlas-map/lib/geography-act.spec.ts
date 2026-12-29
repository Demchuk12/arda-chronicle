import { describe, expect, it } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { geographyFlight, geographyPhase } from './geography-act';
import { chapterCheckpoints, chapterPhase, chapterTiming } from './journey-timing';
import { localSceneFor, localStageWindow } from './local-mordor/transition';

describe('Continental aftermath', () => {
  it.each(TRANSITIONS)('holds a visible actual map morph after the local cut: $title', (event) => {
    const { exit, clear } = localStageWindow(localSceneFor(event.to));
    const timing = chapterTiming(event, false, false, true);
    // The local cut remains at its authored time; the visible morphology gets
    // several real seconds instead of disappearing in the last camera zoom.
    const clearTime = chapterCheckpoints(timing, false, event).find(
      (t) => Math.abs(chapterPhase(timing, t) - clear) < 1e-8,
    );
    expect(timing.action - timing.baseAction * exit).toBeGreaterThanOrEqual(6500);
    if (clearTime !== undefined)
      expect(timing.lead + timing.action - clearTime).toBeGreaterThan(4400);
    const begin = geographyPhase(event, clear);
    expect(geographyPhase(event, exit)).toBe(begin);
    const middle = geographyPhase(event, (clear + 1) / 2);
    expect(middle - begin).toBeGreaterThan(0.2);
    expect(1 - middle).toBeGreaterThan(0.2);
    expect(geographyPhase(event, 1)).toBe(1);
    for (const aspect of [0.45, 1.6]) {
      const wide = geographyFlight(event, aspect, clear);
      expect(wide.tilt).toBeCloseTo(0.06);
      expect(geographyFlight(event, aspect, 1)).toEqual(wide);
    }
  });
  it('frames the Lamps together and opens the maritime Downfall framing', () => {
    const lamps = geographyFlight(TRANSITIONS[0], 0.45, 1);
    expect(lamps.span).toBeGreaterThan(3900);
    const wrath = geographyFlight(TRANSITIONS[2], 1.6, 1);
    expect(wrath.x - wrath.span / 2).toBeLessThan(-700);
    expect(wrath.x + wrath.span / 2).toBeGreaterThan(900);
    const downfall = geographyFlight(TRANSITIONS[4], 1.6, 1);
    expect(downfall.x - downfall.span / 2).toBeLessThan(-1330);
    expect(downfall.x + downfall.span / 2).toBeGreaterThan(1000);
  });
});
