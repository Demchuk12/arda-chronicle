import { describe, expect, it } from 'vitest';
import {
  FIVE_ARMIES_BATTLE,
  SMAUG_ATTACK,
  TRANSITIONS,
  crossing,
  geographyAt,
  journeyChapters,
} from '@entities/atlas';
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

describe('Battle of Five Armies: explicit regional replay', () => {
  it('keeps the Smaug boundary as the only automatic northern chapter', () => {
    expect(TRANSITIONS).toHaveLength(6);
    expect(crossing(year(2941), year(2942))).toEqual({ reverse: false, events: [SMAUG_ATTACK] });
    expect(crossing(year(2942), year(2941))).toEqual({ reverse: true, events: [SMAUG_ATTACK] });
    expect(journeyChapters(year(2941), year(2942), 'five-armies-local')).toEqual({
      reverse: false,
      events: [SMAUG_ATTACK],
    });
    expect(journeyChapters(year(2941), year(2941)).events).toEqual([]);
    expect(journeyChapters(year(2941), year(2941), 'five-armies-local')).toEqual({
      reverse: false,
      events: [FIVE_ARMIES_BATTLE],
    });
    expect(journeyChapters(year(3019), year(3019), 'five-armies-local').events).toEqual([
      FIVE_ARMIES_BATTLE,
    ]);
    expect(geographyAt(year(2941))).toBe('exile');
    expect(geographyAt(year(2942))).toBe('exile');
    expect(historicalDate(FIVE_ARMIES_BATTLE, false)).toEqual(year(2941));
    expect(historicalDate(FIVE_ARMIES_BATTLE, true)).toEqual(year(2942));
  });

  it('preserves optical cuts and every authored stage beat without a geography act', () => {
    const id = localSceneForTransition(FIVE_ARMIES_BATTLE);
    expect(id).toBe('five-armies-local');
    const window = localStageWindow(id);
    expect(localStageFrame(window.enter, window)).toEqual({ local: true, veil: 1 });
    expect(localStageFrame(window.reveal, window)).toEqual({ local: true, veil: 0 });
    expect(localStageFrame(window.departure, window)).toEqual({ local: true, veil: 0 });
    expect(localStageFrame(window.exit, window)).toEqual({ local: false, veil: 1 });
    expect(localStageFrame(window.clear, window)).toEqual({ local: false, veil: 0 });
    const timing = chapterTiming(FIVE_ARMIES_BATTLE, false, false, true);
    expect(timing.action).toBe(20_000);
    expect(timing.action).toBe(timing.baseAction);
    expect(timing.geographyAt).toBe(1);
    const phases = chapterCheckpoints(timing, false, FIVE_ARMIES_BATTLE).map((t) =>
      chapterPhase(timing, t),
    );
    for (const phase of [
      window.enter,
      window.reveal,
      0.28,
      0.4,
      0.52,
      0.56,
      0.63,
      0.7,
      0.76,
      window.departure,
      window.exit,
      window.clear,
    ]) {
      expect(phases.some((actual) => Math.abs(actual - phase) < 1e-8)).toBe(true);
    }
  });

  it.each([0.45, 1.6])(
    'frames Dale and Erebor without modifying geography at aspect %s',
    (aspect) => {
      for (let i = 0; i <= 20; i++) {
        const phase = i / 20;
        const camera = geographyFlight(FIVE_ARMIES_BATTLE, aspect, phase);
        expect(camera).toEqual(flight(FIVE_ARMIES_BATTLE, aspect, phase));
        expect(camera.x).toBeGreaterThan(1500);
        expect(camera.x).toBeLessThan(1570);
        expect(camera.y).toBeGreaterThan(140);
        expect(camera.y).toBeLessThan(190);
        expect(geographyPhase(FIVE_ARMIES_BATTLE, phase)).toBe(phase);
        expect(atmosphere(FIVE_ARMIES_BATTLE.from, FIVE_ARMIES_BATTLE.to, phase)).toEqual(
          atmosphere('exile', 'exile', 0),
        );
        expect(cinematicLens(camera, aspect, FIVE_ARMIES_BATTLE, phase)).toBeUndefined();
      }
    },
  );
});
