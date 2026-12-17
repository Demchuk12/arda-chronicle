import { PLACEHOLDER_ATLAS, type Atlas, type BattleMark, type Place } from '@entities/atlas';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { PLACES } from '@entities/place';

/**
 * Builds the atlas fed to the map widget: placeholder contours from M1 paired with sourced
 * Third Age places and battles from the M2 data model.
 */
export function buildAtlas(): Atlas {
  const places: readonly Place[] = PLACES.filter((p) => p.showOnMap).map((p) => ({
    slug: p.slug,
    name: p.name.uk,
    x: p.coords[0],
    y: p.coords[1],
    side: p.labelSide,
    exists: p.exists,
  }));

  const battles: readonly BattleMark[] = [...BATTLES, ...BATTLE_MARKERS].map((b) => ({
    slug: b.slug,
    name: b.name.uk,
    x: b.coords[0],
    y: b.coords[1],
    side: b.labelSide,
    date: b.date,
  }));

  return {
    ...PLACEHOLDER_ATLAS,
    places,
    battles,
  };
}
