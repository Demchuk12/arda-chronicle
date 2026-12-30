import { placeBySlug, placeVisibleAt } from '@entities/place';
import type { GuidedJourney } from '@features/guided-journey';
import { compareDates, type ArdaDate } from '@shared/lib';
import type { Point } from '@shared/model';

export interface ActiveGuidedRoute {
  journey: GuidedJourney;
  stopIndex: number;
  overview?: boolean;
}

/** Consecutive visits and sourced intermediate geographic bends form a diagram. */
export function guidedSegments(route: ActiveGuidedRoute) {
  const points = route.journey.stops;
  return points.slice(1).flatMap((stop, index) => {
    const previous = points[index];
    const leg = [
      previous.coords,
      ...(stop.via ?? []).map(({ coords }) => coords),
      stop.coords,
    ].filter(
      (point, i, all) => i === 0 || point[0] !== all[i - 1][0] || point[1] !== all[i - 1][1],
    );
    if (leg.length < 2) return [];
    return [
      {
        index,
        completed: index < route.stopIndex,
        path: leg.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(''),
      },
    ];
  });
}

// Small cartographic figures drawn as outlines, not SVG <text>: the map's
// automatic text collision solver is intentionally reserved for geographic labels.
const DIGITS = [
  'M3 0Q0 0 0 5T3 10Q6 10 6 5T3 0Z',
  'M1 2L3 0V10M0 10H6',
  'M0 2Q0 0 3 0T6 2Q6 4 3 6L0 10H6',
  'M0 1Q2 0 3.5 0T6 2Q6 4 3 5Q6 5 6 8T3 10Q1 10 0 9',
  'M5 10V0L0 6H6',
  'M6 0H0V5Q6 3 6 7T3 10Q1 10 0 9',
  'M6 1Q0 -2 0 6Q0 10 3 10T6 7Q6 4 3 4L0 5',
  'M0 0H6L1 10',
  'M3 5Q0 5 0 2.5T3 0T6 2.5T3 5Q0 5 0 7.5T3 10T6 7.5T3 5',
  'M0 9Q6 13 6 4Q6 0 3 0T0 3Q0 6 3 6L6 5',
];

export function guidedMarkers(route: ActiveGuidedRoute, unitsPerPixel = 1) {
  const stops = route.journey.stops;
  // Place the current pin first at its actual point. Other visits to the
  // same (or very near) coordinates use a short leader to a nearby pin.
  // Separate visual bodies by 27 screen pixels, independent of zoom.
  const scale = Math.max(0.01, unitsPerPixel);
  const placed: Point[] = [];
  const ordered = stops
    .map((stop, index) => ({ stop, index }))
    .sort((a, b) => Math.abs(a.index - route.stopIndex) - Math.abs(b.index - route.stopIndex));
  const marks = ordered.map(({ stop, index }) => {
    const current = index === route.stopIndex;
    const [x, y] = stop.coords;
    const anchor: Point = [x / scale, y / scale];
    const clear = ([dx, dy]: Point) =>
      placed.every(([px, py]) => Math.hypot(anchor[0] + dx - px, anchor[1] + dy - py) >= 27);
    let offset: Point = [0, 0];
    if (!clear(offset)) {
      // Deterministic small offsets keep a dense itinerary readable; each
      // leader still begins exactly at its geographic anchor.
      const offsets: Point[] = [];
      for (const radius of [28, 40, 54]) {
        for (let direction = 0; direction < 8; direction++) {
          const angle = -Math.PI / 2 + (direction * Math.PI) / 4;
          offsets.push([
            Math.round(Math.cos(angle) * radius),
            Math.round(Math.sin(angle) * radius),
          ]);
        }
      }
      offset = offsets.find(clear) ?? offsets[offsets.length - 1];
    }
    placed.push([anchor[0] + offset[0], anchor[1] + offset[1]]);
    const digits = String(index + 1)
      .split('')
      .map((digit) => DIGITS[Number(digit)]);
    return {
      index,
      slug: stop.slug,
      coords: stop.coords,
      title: stop.title,
      current,
      visited: index < route.stopIndex,
      offset,
      digits,
      numberX: -((digits.length * 8 - 2) / 2),
    };
  });
  // The current marker must always sit on top, including a return visit.
  return marks.sort((a, b) => Number(a.current) - Number(b.current) || a.index - b.index);
}

export function guidedRouteKey(route: ActiveGuidedRoute | undefined, date: ArdaDate) {
  const stop = route?.journey.stops[route.stopIndex];
  return route && stop && compareDates(stop.date, date) === 0
    ? `${route.journey.slug}:${route.stopIndex}:${date.era}-${date.year}${route.overview ? ':overview' : ''}`
    : undefined;
}

/** Frame regional context, not a close-up of one numbered pin. Nearby route
 * legs influence the framing without distant cross-country visits zooming out
 * to the whole continent. A phone's tall sheet needs less horizontal span. */
export function guidedContextWidth(route: ActiveGuidedRoute, narrow: boolean): number {
  const stops = route.journey.stops;
  const at = stops[route.stopIndex]?.coords;
  if (!at) return narrow ? 420 : 620;
  const neighbors = [stops[route.stopIndex - 1], stops[route.stopIndex + 1]]
    .filter((stop) => !!stop)
    .map((stop) => Math.hypot(stop.coords[0] - at[0], stop.coords[1] - at[1]))
    .filter((distance) => distance > 1);
  const distance = neighbors.length ? Math.min(...neighbors) : 200;
  return narrow ? Math.min(640, 380 + distance * 0.23) : Math.min(870, 540 + distance * 0.34);
}

/** Date-valid route anchors and connecting waypoints for a geographic overview. */
export function guidedOverviewPoints(route: ActiveGuidedRoute, date: ArdaDate): Point[] {
  const stops = route.journey.stops;
  const visible = stops.map((stop, index) => {
    const place = placeBySlug(stop.placeSlug);
    return index === route.stopIndex || (!!place && placeVisibleAt(place, date));
  });
  return stops.flatMap((stop, index) => {
    if (!visible[index]) return [];
    const via =
      index && visible[index - 1]
        ? (stop.via ?? [])
            .filter(({ placeSlug }) => {
              if (!placeSlug) return true;
              const place = placeBySlug(placeSlug);
              return !!place && placeVisibleAt(place, date);
            })
            .map(({ coords }) => coords)
        : [];
    return [...via, stop.coords];
  });
}

type FrameRect = readonly [Point, Point];
/** Fit available geographical points into the unobstructed map viewport. */
export function guidedOverviewFit(
  points: readonly Point[],
  visible: FrameRect,
  size: Point,
  panel: FrameRect | undefined,
  narrow: boolean,
  scales: Point,
  localScale: number,
) {
  if (!points.length) return undefined;
  const [[left, top], [right, bottom]] = visible;
  const [width, height] = size;
  if (width <= 0 || height <= 0) return undefined;
  const freeRight = narrow ? width : Math.min(width, panel?.[0][0] ?? width * 0.72);
  const freeBottom = narrow ? Math.min(height, panel?.[0][1] ?? height * 0.56) : height;
  const padX = Math.min(66, freeRight * 0.19);
  const padY = Math.min(66, freeBottom * 0.19);
  const screenLeft = padX,
    screenRight = freeRight - padX,
    screenTop = padY,
    screenBottom = freeBottom - padY;
  const unitX = (right - left) / width,
    unitY = (bottom - top) / height;
  const minX = Math.min(...points.map(([x]) => x)),
    maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)),
    maxY = Math.max(...points.map(([, y]) => y));
  const spanX = Math.max(1, maxX - minX),
    spanY = Math.max(1, maxY - minY);
  const center: Point = [(minX + maxX) / 2, (minY + maxY) / 2];
  const target: Point = [
    left + ((screenLeft + screenRight) / 2) * unitX,
    top + ((screenTop + screenBottom) / 2) * unitY,
  ];
  const scale = Math.max(
    scales[0],
    Math.min(
      scales[1],
      localScale,
      ((screenRight - screenLeft) * unitX) / spanX,
      ((screenBottom - screenTop) * unitY) / spanY,
    ),
  );
  return { center, target, scale };
}
