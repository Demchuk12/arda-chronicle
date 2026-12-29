import { PLACES } from '../config/places';
import type { PlaceEntry, PlaceKind } from '../model/place.types';
import { compareDates, formatShort, toAbsolute, type ArdaDate, type Interval } from '@shared/lib';

export const PLACE_KIND_LABELS: Readonly<Record<PlaceKind, string>> = {
  city: 'Місто',
  fortress: 'Твердиня',
  settlement: 'Поселення',
  region: 'Край',
  mountain: 'Гора',
  forest: 'Ліс',
  'river-crossing': 'Переправа',
  ruin: 'Руїни',
};

/** Ignore accents, apostrophes and punctuation while preserving Cyrillic and Latin scripts. */
export function normalizePlaceName(value: string): string {
  return value
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[ґ]/g, 'г')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export interface PlaceSearchHit {
  place: PlaceEntry;
  match: string;
  date: ArdaDate;
}

function aliasInterval(place: PlaceEntry, alias: string): Interval | undefined {
  const normalized = normalizePlaceName(alias);
  if (place.slug === 'minas-morgul' && ['minasithil', 'мінасітіль'].includes(normalized)) {
    return { from: { era: 'SA', year: 3320 }, to: { era: 'TA', year: 2001 } };
  }
  if (place.slug === 'dol-guldur' && ['amonlanc', 'амонланк'].includes(normalized)) {
    return { from: { era: 'SA', year: 1 }, to: { era: 'TA', year: 1049 } };
  }
  if (place.slug === 'mirkwood') {
    if (['greenwoodthegreat', 'зеленолісся', 'eryngalen', 'ерінгален'].includes(normalized)) {
      return { from: { era: 'SA', year: 1 }, to: { era: 'TA', year: 1049 } };
    }
    if (['erynlasgalen', 'ерінласгален'].includes(normalized)) {
      return { from: { era: 'TA', year: 3020 } };
    }
  }
  if (place.slug === 'tol-sirion') {
    if (['tolingaurhoth', 'толінгаурхот'].includes(normalized)) {
      return { from: { era: 'FA', year: 457 }, to: { era: 'FA', year: 464 } };
    }
    if (['minastirith', 'мінастіріт'].includes(normalized)) {
      return { from: { era: 'FA', year: 50 }, to: { era: 'FA', year: 456 } };
    }
  }
  return undefined;
}

function closestDate(intervals: readonly Interval[], date: ArdaDate): ArdaDate {
  const candidates = intervals.map(({ from, to }) =>
    compareDates(date, from) < 0 ? from : to && compareDates(date, to) > 0 ? to : date,
  );
  return candidates.reduce((closest, candidate) =>
    Math.abs(toAbsolute(candidate) - toAbsolute(date)) <
    Math.abs(toAbsolute(closest) - toAbsolute(date))
      ? candidate
      : closest,
  );
}

/** The atlas retains the ruins of these four sites through later years. */
const RUINS = new Set(['barad-dur', 'black-gate', 'weathertop', 'fornost']);

export function placeVisibleAt(place: PlaceEntry, date: ArdaDate): boolean {
  return (
    (!place.exists && date.era !== 'YL') ||
    place.exists?.some(
      ({ from, to }) => compareDates(from, date) <= 0 && (!to || compareDates(date, to) <= 0),
    ) ||
    (RUINS.has(place.slug) && compareDates(date, { era: 'TA', year: 1 }) >= 0)
  );
}

/** Keep the requested date if visible; otherwise choose the closest date when the location exists. */
export function placeDate(place: PlaceEntry, date: ArdaDate, alias = ''): ArdaDate {
  if (
    place.slug === 'dol-guldur' &&
    ['amonlanc', 'амонланк'].includes(normalizePlaceName(alias)) &&
    compareDates(date, { era: 'TA', year: 3020 }) >= 0
  )
    return date;
  const historicalAlias = aliasInterval(place, alias);
  if (historicalAlias) return closestDate([historicalAlias], date);
  if (placeVisibleAt(place, date)) return date;
  // Un-dated geography is displayed from the Years of the Trees; the Lamps map uses other land.
  if (!place.exists && date.era === 'YL') return { era: 'YT', year: 1 };
  return place.exists?.length ? closestDate(place.exists, date) : date;
}

export function placeSpanLabel(place: PlaceEntry): string {
  return (
    place.exists
      ?.map((span) =>
        span.to
          ? `${formatShort(span.from)} — ${formatShort(span.to)}`
          : `від ${formatShort(span.from)}`,
      )
      .join('; ') || 'Із давніх часів'
  );
}

/** Present the same visibility interval without claiming unsupported historical dates. */
export function placeDateWindow(place: PlaceEntry): {
  label: string;
  span: string;
  caveat?: string;
} {
  const span = placeSpanLabel(place);
  return place.dateWindowKind === 'reconstruction'
    ? {
        label: 'Період реконструкції',
        span,
        caveat: 'Межі показу на карті, не дати виникнення чи зникнення.',
      }
    : { label: 'Існування', span };
}

export function searchPlaces(query: string, date: ArdaDate, kind?: PlaceKind): PlaceSearchHit[] {
  const q = normalizePlaceName(query.trim());
  const results: { hit: PlaceSearchHit; rank: number }[] = [];
  for (const place of PLACES) {
    if (kind && place.kind !== kind) continue;
    const names = [
      place.name.uk,
      place.name.original,
      ...(place.name.aliases?.flatMap((a) => [a.uk, a.original]) ?? []),
    ];
    const matches = names
      .map((match, index) => {
        const normalized = normalizePlaceName(match);
        const rank = !q
          ? 0
          : normalized === q
            ? index < 2
              ? 0
              : 1
            : normalized.startsWith(q)
              ? 2
              : normalized.includes(q)
                ? 3
                : Infinity;
        return { match, rank, index };
      })
      .sort((a, b) => a.rank - b.rank || a.index - b.index);
    const best = matches[0];
    if (!Number.isFinite(best.rank)) continue;
    results.push({
      hit: {
        place,
        match: best.match,
        date: placeDate(place, date, best.index >= 2 ? best.match : ''),
      },
      rank: best.rank,
    });
  }
  return results
    .sort((a, b) => a.rank - b.rank || a.hit.place.name.uk.localeCompare(b.hit.place.name.uk, 'uk'))
    .map(({ hit }) => hit);
}
