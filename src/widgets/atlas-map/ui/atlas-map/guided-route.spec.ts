import { findGuidedJourney, GUIDED_JOURNEYS } from '@features/guided-journey';
import { describe, expect, it } from 'vitest';
import { guidedContextWidth, guidedMarkers, guidedRouteKey, guidedSegments } from './guided-route';

describe('guided map diagram', () => {
  it('keeps every stop ID, exact active pin and stable readable numbers, including return visits', () => {
    const journey = findGuidedJourney('bilbo')!;
    for (const stopIndex of [0, 1, journey.stops.length - 2, journey.stops.length - 1]) {
      const route = { journey, stopIndex };
      for (const scale of [0.45, 1, 2]) {
        const marks = guidedMarkers(route, scale);
        expect(marks).toHaveLength(journey.stops.length);
        expect(new Set(marks.map((mark) => mark.slug)).size).toBe(marks.length);
        const current = marks.at(-1)!;
        expect(current.current).toBe(true);
        expect(current.coords).toBe(journey.stops[stopIndex].coords);
        expect(current.offset).toEqual([0, 0]);
        expect(current.digits).toHaveLength(String(stopIndex + 1).length);
        expect(marks.some((mark) => mark.offset[0] || mark.offset[1])).toBe(true);
        expect(marks.every((mark) => mark.digits.every(Boolean))).toBe(true);
      }
    }
  });

  it('marks only previously traversed segments as completed and retains the route across years', () => {
    for (const journey of GUIDED_JOURNEYS) {
      for (const stopIndex of [0, 2, journey.stops.length - 1]) {
        const segments = guidedSegments({ journey, stopIndex });
        expect(segments.length).toBeGreaterThan(0);
        expect(segments.every((segment) => segment.completed === segment.index < stopIndex)).toBe(
          true,
        );
        expect(segments.every((segment) => /^M-?[\d.]+ -?[\d.]+L/.test(segment.path))).toBe(true);
        expect(guidedContextWidth({ journey, stopIndex }, true)).toBeGreaterThanOrEqual(380);
        expect(guidedContextWidth({ journey, stopIndex }, true)).toBeLessThanOrEqual(640);
        expect(guidedContextWidth({ journey, stopIndex }, false)).toBeGreaterThanOrEqual(540);
        expect(guidedContextWidth({ journey, stopIndex }, false)).toBeLessThanOrEqual(870);
      }
    }
  });

  it('draws ordered intermediate geography without adding numbered map markers', () => {
    for (const journey of GUIDED_JOURNEYS) {
      const segment = guidedSegments({ journey, stopIndex: journey.stops.length - 1 });
      for (const [i, stop] of journey.stops.entries()) {
        if (!stop.via?.length) continue;
        const leg = segment.find(({ index }) => index === i - 1)!;
        const previous = journey.stops[i - 1];
        const points = [previous.coords, ...stop.via.map(({ coords }) => coords), stop.coords];
        const expected = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join('');
        expect(leg.path).toBe(expected);
        expect(leg.completed).toBe(true);
      }
      expect(guidedMarkers({ journey, stopIndex: 0 })).toHaveLength(journey.stops.length);
    }
  });

  it('refuses to focus a stop against a mismatching historical date', () => {
    const journey = findGuidedJourney('great-journey')!;
    expect(guidedRouteKey({ journey, stopIndex: 0 }, journey.stops[0].date)).toContain(
      'great-journey:0:YT-',
    );
    expect(guidedRouteKey({ journey, stopIndex: 0 }, { era: 'TA', year: 3019 })).toBeUndefined();
    expect(guidedRouteKey(undefined, journey.stops[0].date)).toBeUndefined();
  });
});
