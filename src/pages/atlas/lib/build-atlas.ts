import { ATLAS_GEOGRAPHY, type Atlas, type BattleMark, type Place } from '@entities/atlas';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { PLACES } from '@entities/place';

export function buildAtlas(): Atlas {
  const places: readonly Place[] = PLACES.map((p) => ({
    slug: p.slug,
    name: p.name.uk,
    x: p.coords[0],
    y: p.coords[1],
    side: p.labelSide,
    exists: p.exists,
    selectedOnly: !p.showOnMap,
    near: p.showOnMap === 'near',
    local: p.showOnMap === 'local',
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
    ...ATLAS_GEOGRAPHY,
    places,
    battles,
  };
}
