import { describe, expect, it } from 'vitest';
import { SMAUG_ATTACK, TRANSITIONS, crossing, geographyAt } from '@entities/atlas';
import { atmosphere } from './atmosphere';
import { cinematicLens } from './cinematic-lens';
import { flight } from './flight';
import { geographyFlight, geographyPhase } from './geography-act';
import { historicalDate } from './journey';
import { chapterCheckpoints, chapterPhase, chapterTiming } from './journey-timing';
import {
  localSceneForTransition,
  localStageFrame,
  localStageWindow,
} from './local-mordor/transition';

const year = (value: number) => ({ era: 'TA' as const, year: value });

describe('Smaug: regional story without a continental transition', () => {
  it('uses a dated local boundary without inserting a geography state or montage chapter', () => {
    expect(TRANSITIONS).toHaveLength(6);
    expect(crossing(year(2940), year(2941)).events).toEqual([]);
    expect(crossing(year(2941), year(2942))).toEqual({ reverse: false, events: [SMAUG_ATTACK] });
    expect(crossing(year(2942), year(2941))).toEqual({ reverse: true, events: [SMAUG_ATTACK] });
    expect(crossing(year(2942), year(2942)).events).toEqual([]);
    expect(crossing(year(2941), year(3020)).events).toEqual([TRANSITIONS[5]]);
    expect(crossing({ era: 'SA', year: 3320 }, year(3019)).events).toEqual([]);
    expect(geographyAt(year(2940))).toBe('exile');
    expect(geographyAt(year(2942))).toBe('exile');
    expect(historicalDate(SMAUG_ATTACK, false)).toEqual(year(2941));
    expect(historicalDate(SMAUG_ATTACK, true)).toEqual(year(2942));
  });

  it('keeps both optical cuts fully covered and holds actual local beats without a flood act', () => {
    const id = localSceneForTransition(SMAUG_ATTACK);
    expect(id).toBe('smaug-local');
    const window = localStageWindow(id);
    expect(localStageFrame(window.enter, window)).toEqual({ local: true, veil: 1 });
    expect(localStageFrame(window.reveal, window)).toEqual({ local: true, veil: 0 });
    expect(localStageFrame(window.departure, window)).toEqual({ local: true, veil: 0 });
    expect(localStageFrame(window.exit, window)).toEqual({ local: false, veil: 1 });
    expect(localStageFrame(window.clear, window)).toEqual({ local: false, veil: 0 });
    const timing = chapterTiming(SMAUG_ATTACK, false, false, true);
    expect(timing.action).toBe(timing.baseAction);
    expect(timing.geographyAt).toBe(1);
    const actual = chapterCheckpoints(timing, false, SMAUG_ATTACK).map((t) =>
      chapterPhase(timing, t),
    );
    for (const phase of [
      window.enter,
      window.reveal,
      0.31,
      0.43,
      0.55,
      0.6,
      0.64,
      0.68,
      0.76,
      window.departure,
      window.exit,
      window.clear,
    ]) {
      expect(actual.some((p) => Math.abs(p - phase) < 1e-8)).toBe(true);
    }
  });

  it.each([0.45, 1.6])('holds the same local lake geography at aspect %s', (aspect) => {
    for (let i = 0; i <= 20; i++) {
      const phase = i / 20;
      const view = geographyFlight(SMAUG_ATTACK, aspect, phase);
      expect(view).toEqual(flight(SMAUG_ATTACK, aspect, phase));
      expect(view.x).toBeGreaterThan(1510);
      expect(view.x).toBeLessThan(1580);
      expect(view.y).toBeGreaterThan(175);
      expect(view.y).toBeLessThan(260);
      expect(geographyPhase(SMAUG_ATTACK, phase)).toBe(phase);
      expect(atmosphere(SMAUG_ATTACK.from, SMAUG_ATTACK.to, phase)).toEqual(
        atmosphere('exile', 'exile', 0),
      );
      expect(cinematicLens(view, aspect, SMAUG_ATTACK, phase)).toBeUndefined();
    }
  });
});
