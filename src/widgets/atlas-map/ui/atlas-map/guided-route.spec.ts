import { placeBySlug, placeVisibleAt } from '@entities/place';
import { findGuidedJourney, GUIDED_JOURNEYS } from '@features/guided-journey';
import { describe, expect, it } from 'vitest';
import {
  guidedContextWidth,
  guidedMarkers,
  guidedOverviewFit,
  guidedOverviewPoints,
  guidedRouteKey,
  guidedSegments,
} from './guided-route';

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

  it('includes only available geographical anchors without changing the route diagram', () => {
    for (const journey of GUIDED_JOURNEYS) {
      for (const [stopIndex, stop] of journey.stops.entries()) {
        const route = { journey, stopIndex, overview: true };
        const points = guidedOverviewPoints(route, stop.date);
        expect(points).toContain(stop.coords);
        for (const candidate of journey.stops) {
          if (placeVisibleAt(placeBySlug(candidate.placeSlug)!, stop.date))
            expect(points).toContain(candidate.coords);
        }
        const ordinary = { journey, stopIndex };
        expect(guidedRouteKey(route, stop.date)).toBe(
          guidedRouteKey(ordinary, stop.date) + ':overview',
        );
        expect(guidedSegments(route)).toEqual(guidedSegments(ordinary));
      }
    }
    const journey = findGuidedJourney('aragorn-grey-company')!;
    const points = guidedOverviewPoints({ journey, stopIndex: 7 }, journey.stops[7].date);
    expect(points).toContainEqual([980, 1000]);
    expect(points).toContainEqual([1219, 1163]);
  });

  it('fits the full date-valid route within the unobscured viewport on desktop and phone', () => {
    const journey = findGuidedJourney('frodo-sam')!;
    const stopIndex = journey.stops.length - 1;
    const points = guidedOverviewPoints({ journey, stopIndex }, journey.stops[stopIndex].date);
    for (const { size, extent, panel, narrow } of [
      {
        size: [1440, 900],
        extent: [
          [-120, 0],
          [2120, 1400],
        ],
        panel: [
          [1000, 12],
          [1364, 556],
        ],
        narrow: false,
      },
      {
        size: [390, 690],
        extent: [
          [0, -1069.23],
          [2000, 2469.23],
        ],
        panel: [
          [12, 385],
          [378, 678],
        ],
        narrow: true,
      },
    ] as const) {
      const fit = guidedOverviewFit(points, extent, size, panel, narrow, [0.36, 6], 3)!;
      expect(fit.scale).toBeGreaterThanOrEqual(0.36);
      expect(fit.scale).toBeLessThanOrEqual(3);
      const [[left, top], [right, bottom]] = extent;
      for (const [x, y] of points) {
        const px =
          ((fit.target[0] + (x - fit.center[0]) * fit.scale - left) * size[0]) / (right - left);
        const py =
          ((fit.target[1] + (y - fit.center[1]) * fit.scale - top) * size[1]) / (bottom - top);
        expect(px).toBeGreaterThan(0);
        expect(px).toBeLessThan(narrow ? size[0] : panel[0][0]);
        expect(py).toBeGreaterThan(0);
        expect(py).toBeLessThan(narrow ? panel[0][1] : size[1]);
      }
      expect(
        guidedOverviewFit([points[0]], extent, size, panel, narrow, [0.36, 6], 3)?.center,
      ).toEqual(points[0]);
    }
  });
});
