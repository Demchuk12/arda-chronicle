import type { GeographyState, WorldTransition } from '@entities/atlas';
import { ERAS, type ArdaDate } from '@shared/lib';

/**
 * A terrain-only key. The atlas keeps its seven geographical story states
 * and six shader event IDs; YT has two distinct coast fields within trees.
 */
export type TerrainState = GeographyState | 'ringil-inland';

/** Select a terrain cache key using the actual represented date. */
export function terrainKey(state: TerrainState, date?: ArdaDate): TerrainState {
  if (state === 'trees') {
    return date?.era === 'YT' && date.year < 1099 ? 'ringil-inland' : 'beleriand';
  }
  return state === 'renewed' ? 'exile' : state;
}

/** The physical relief of the early variant uses the existing trees algorithm. */
export function terrainGeography(state: TerrainState): GeographyState {
  return state === 'ringil-inland' ? 'trees' : state;
}

/** A year that stands for each terrain state of the world. */
export const STATE_DATES: Record<TerrainState, ArdaDate> = {
  lamps: { era: 'YL', year: 1 },
  trees: { era: 'YT', year: 1 },
  'ringil-inland': { era: 'YT', year: 1 },
  beleriand: { era: 'FA', year: 472 },
  remnants: { era: 'FA', year: 590 },
  numenor: { era: 'SA', year: 3300 },
  exile: { era: 'TA', year: 3019 },
  renewed: { era: 'FO', year: 1 },
};

/** Years immediately to either side of an atlas boundary, not the user's destination. */
export function historicalDate(event: WorldTransition, after: boolean): ArdaDate {
  const { era, year } = event.boundary;
  if (after) return event.boundary;
  if (year > 1) return { era, year: year - 1 };
  const previous = ERAS[ERAS.findIndex((item) => item.id === era) - 1];
  return previous ? { era: previous.id, year: previous.length } : event.boundary;
}

/** The Lamps end at YT1; the Trees end at YT1500. Their coast fields differ. */
export function transitionTerrainKeys(event: WorldTransition) {
  return {
    from: terrainKey(event.from, historicalDate(event, false)),
    to: terrainKey(event.to, historicalDate(event, true)),
  };
}

// The ground changes within one geographical state, even when there is no coastline transition.
export function beleriandSurface(date: ArdaDate) {
  const present = date.era === 'FA' && date.year >= 455 && date.year < 588;
  return {
    scorched: present,
    hillOfSlain: present && date.year >= 472,
    ivrinDefiled: present && date.year >= 495,
  };
}
