import { describe, expect, it } from 'vitest';
import { EVENTS, eventBySlug } from '../../event/config/events';
import { placeBySlug, PLACES } from '../../place/config/places';
import { placeNameAt } from '../../place/lib/place-name-at';
import { placeDate, searchPlaces } from '../../place/lib/place-search';
import { existsAt } from '../lib/existence';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { MIRKWOOD_JUNCTIONS } from './mirkwood';

const river = (id: string) => ATLAS_GEOGRAPHY.rivers.find((r) => r.id === id)!;
const road = (id: string) => ATLAS_GEOGRAPHY.roads.find((r) => r.id === id)!;
const ta = (year: number) => ({ era: 'TA' as const, year });

describe('Mirkwood source geography', () => {
  it('shares the Forest River tributary confluence and keeps ferry and king’s bridge distinct', () => {
    expect(river('enchanted-river').d.endsWith(MIRKWOOD_JUNCTIONS.tributary)).toBe(true);
    expect(river('forest-river').d).toContain(MIRKWOOD_JUNCTIONS.tributary);
    expect(river('enchanted-river').d).toContain(MIRKWOOD_JUNCTIONS.enchantedFerry);
    expect(placeBySlug('enchanted-ferry')!.coords.join(' ')).toBe(
      MIRKWOOD_JUNCTIONS.enchantedFerry,
    );
    expect(road('elf-path').d).toContain('1363 250 M1369 250');
    expect(road('elf-path').d).toContain(MIRKWOOD_JUNCTIONS.kingBridge);
    expect(river('forest-river').d).toContain(MIRKWOOD_JUNCTIONS.kingBridge);
    expect(placeBySlug('woodland-realm')!.coords).toEqual([1478, 205]);
  });

  it('keeps the old road south of the mountains, with exact shared river crossings', () => {
    expect(road('old-forest-road').d).toContain(MIRKWOOD_JUNCTIONS.anduinBridge);
    expect(river('anduin').d).toContain(MIRKWOOD_JUNCTIONS.anduinBridge);
    expect(road('old-forest-road').d).toContain(MIRKWOOD_JUNCTIONS.runningBridge);
    const mountains = ATLAS_GEOGRAPHY.ranges.find((r) => r.id === 'emyn-duir')!;
    expect(Math.max(...mountains.points.map((p) => p[1]))).toBeLessThan(369);
    expect(road('old-forest-road').d).toContain('1388 369 T1480 373');
    expect(existsAt(road('elf-path').exists, ta(2940))).toBe(false);
    expect(existsAt(road('elf-path').exists, ta(2941))).toBe(true);
  });

  it('leaves the East Bight clear and preserves a connected forest waist', () => {
    const trees = ATLAS_GEOGRAPHY.forests.filter((forest) => forest.id.startsWith('greenwood-'));
    const forestAt = (x: number, y: number) =>
      trees.some((f) => f.points.some(([px, py]) => Math.hypot(px - x, py - y) <= (f.reach ?? 17)));
    expect(forestAt(1454, 420)).toBe(false);
    expect(forestAt(1300, 420)).toBe(false);
    expect(forestAt(1365, 423)).toBe(true);
    for (let y = 380; y <= 460; y += 4) expect(forestAt(1365, y)).toBe(true);
  });

  it('changes the name and regional borders only after the annual 3019 boundary', () => {
    const realms = ATLAS_GEOGRAPHY.realms.filter((r) => r.id.endsWith('after-war'));
    expect(realms).toHaveLength(3);
    expect(realms.every((r) => !existsAt(r.exists, ta(3019)) && existsAt(r.exists, ta(3020)))).toBe(
      true,
    );
    const names = ATLAS_GEOGRAPHY.labels.filter((label) =>
      ['greenwood', 'mirkwood', 'eryn-lasgalen'].includes(label.id),
    );
    for (const [year, id] of [
      [1049, 'greenwood'],
      [1050, 'mirkwood'],
      [3019, 'mirkwood'],
      [3020, 'eryn-lasgalen'],
    ] as const) {
      expect(names.filter((label) => existsAt(label.exists, ta(year))).map((l) => l.id)).toEqual([
        id,
      ]);
    }
    expect(existsAt(placeBySlug('east-lorien')!.exists, ta(3019))).toBe(false);
  });

  it('keeps one Amon Lanc route and lets searched aliases choose accurate dates', () => {
    const site = placeBySlug('dol-guldur')!;
    expect(PLACES.filter((p) => p.slug === 'dol-guldur')).toHaveLength(1);
    expect(existsAt(site.exists, ta(1049))).toBe(true);
    expect(existsAt(site.exists, ta(3020))).toBe(true);
    expect(placeNameAt(site, ta(1049)).original).toBe('Amon Lanc');
    expect(placeNameAt(site, ta(1050)).original).toBe('Dol Guldur');
    expect(placeNameAt(site, ta(3020)).original).toBe('Amon Lanc');
    expect(placeDate(site, ta(3018), 'Amon Lanc')).toEqual(ta(1049));
    expect(placeDate(site, ta(3020), 'Amon Lanc')).toEqual(ta(3020));
    const forest = placeBySlug('mirkwood')!;
    expect(placeNameAt(forest, ta(1049)).original).toBe('Greenwood the Great');
    expect(placeNameAt(forest, ta(1050)).original).toBe('Mirkwood');
    expect(placeNameAt(forest, ta(3020)).original).toBe('Eryn Lasgalen');
    expect(searchPlaces('Eryn Lasgalen', ta(3018))[0].date).toEqual(ta(3020));
    expect(searchPlaces('Greenwood the Great', ta(3018))[0].date).toEqual(ta(1049));
  });

  it('records sourced chronology without conflating the fall and April cleansing', () => {
    const milestones = [
      ['event-shadow-greenwood', 1050],
      ['event-wise-dol-guldur', 1100],
      ['event-watchful-peace', 2063],
      ['event-watchful-peace-end', 2460],
      ['event-gandalf-dol-guldur', 2850],
      ['event-white-council-dol-guldur', 2941],
      ['event-nazgul-dol-guldur', 2951],
      ['event-battle-under-trees', 3019],
      ['event-fall-dol-guldur', 3019],
      ['event-eryn-lasgalen', 3019],
    ] as const;
    for (let i = 0; i < milestones.length; i++) {
      const [slug, year] = milestones[i];
      const event = eventBySlug(slug)!;
      expect(event.date).toEqual(ta(year));
      expect(event.sources.length).toBeGreaterThan(0);
      if (i)
        expect(EVENTS.findIndex((e) => e.slug === slug)).toBeGreaterThan(
          EVENTS.findIndex((e) => e.slug === milestones[i - 1][0]),
        );
    }
  });
});
