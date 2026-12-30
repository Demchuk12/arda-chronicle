import { describe, expect, it } from 'vitest';
import { EVENTS, eventBySlug } from '../../event/config/events';
import { placeBySlug, PLACES } from '../../place/config/places';
import { existsAt } from '../lib/existence';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { FOREST_JUNCTIONS } from './forest-vales';

const river = (id: string) => ATLAS_GEOGRAPHY.rivers.find((r) => r.id === id)!;
const road = (id: string) => ATLAS_GEOGRAPHY.roads.find((r) => r.id === id)!;
const ta = (year: number) => ({ era: 'TA' as const, year });

describe('Forest vales source geography', () => {
  it('keeps Nimrodel separate from the Silverlode rope crossing', () => {
    expect(river('nimrodel').d.endsWith(FOREST_JUNCTIONS.nimrodelMouth)).toBe(true);
    expect(river('celebrant').d).toContain(FOREST_JUNCTIONS.nimrodelMouth);
    expect(river('celebrant').d).toContain(FOREST_JUNCTIONS.silverlodeBridge);
    expect(river('anduin').d).toContain(FOREST_JUNCTIONS.silverlodeMouth);
    expect(placeBySlug('nimrodel-crossing')!.coords.join(' ')).toBe(FOREST_JUNCTIONS.nimrodelFord);
    expect(placeBySlug('silverlode-rope-bridge')!.coords.join(' ')).toBe(
      FOREST_JUNCTIONS.silverlodeBridge,
    );
    expect(road('lorien-fellowship-approach').d).toContain('1045 622 M1049 625');
    expect(road('lorien-rope-crossing').d).toContain(FOREST_JUNCTIONS.silverlodeBridge);
    expect(road('redhorn-path').d.endsWith('1027 608')).toBe(true);
  });
  it('puts the city and Cerin Amroth within the wedge north of Silverlode before the Great River', () => {
    const city = placeBySlug('caras-galadhon')!;
    const forest = placeBySlug('lorien')!;
    expect(city.coords).toEqual(forest.coords);
    expect(city.showOnMap).toBe(false);
    expect(forest.showOnMap).toBe(true);
    expect(city.coords[0]).toBeLessThan(1179);
    expect(city.coords[1]).toBeLessThan(615);
    expect(placeBySlug('cerin-amroth')!.coords[0]).toBeLessThan(city.coords[0]);
    expect(placeBySlug('lorien-egladil')!.coords[0]).toBeGreaterThan(city.coords[0]);
    expect(existsAt(road('lorien-fellowship-approach').exists, ta(3018))).toBe(false);
    expect(existsAt(road('lorien-fellowship-approach').exists, ta(3019))).toBe(true);
  });
  it('joins genuinely connected headwaters above the known downstream Entwash and Snowbourn', () => {
    expect(river('entwash-north-spring').d.endsWith(FOREST_JUNCTIONS.entwashHead)).toBe(true);
    expect(river('wellinghall-stream').d.endsWith(FOREST_JUNCTIONS.wellinghallStream)).toBe(true);
    expect(river('entwash').d).toContain(FOREST_JUNCTIONS.entwashHead);
    expect(river('entwash').d).toContain(FOREST_JUNCTIONS.wellinghallStream);
    expect(river('entwash').d).toContain('C980 776 1002 808 1028 817 S1074 851 1101 838');
    expect(river('snowbourn').d).toContain('1064.125 835.75');
    expect(river('limlight').d.endsWith(FOREST_JUNCTIONS.limlightMouth)).toBe(true);
    expect(ATLAS_GEOGRAPHY.realms.find((r) => r.id === 'rohan')!.d).toContain(
      FOREST_JUNCTIONS.limlightMouth,
    );
    expect(placeBySlug('wellinghall')!.coords[1]).toBeLessThan(781);
    expect(placeBySlug('derndingle')!.coords[1]).toBeGreaterThan(781);
  });
  it('keeps a single Fangorn route and places forest glyphs north of the Entwash without occupying the Wold', () => {
    expect(PLACES.filter((p) => p.slug === 'fangorn')).toHaveLength(1);
    expect(placeBySlug('fangorn')!.showOnMap).toBe('near');
    const forest = ATLAS_GEOGRAPHY.forests.find((f) => f.id === 'fangorn')!;
    const points = forest.points;
    expect(points.some(([, y]) => y < 715)).toBe(true);
    expect(points.some(([, y]) => y > 815)).toBe(true);
    expect(points.every(([x]) => x < 1030)).toBe(true);
    const [isengardX, isengardY] = placeBySlug('isengard')!.coords;
    expect(points.every(([x, y]) => Math.hypot(x - isengardX, y - isengardY) > 25)).toBe(true);
  });
  it('locates the East Wall at the western ridge and the northern downs between Fangorn and the Wold', () => {
    const wall = placeBySlug('east-wall-rohan')!;
    const downs = placeBySlug('eastemnet-downs')!;
    const plain = placeBySlug('eastemnet')!;
    const wold = placeBySlug('wold')!;
    const fangorn = ATLAS_GEOGRAPHY.forests.find((f) => f.id === 'fangorn')!;
    const ridge = ATLAS_GEOGRAPHY.ranges.find((m) => m.id === 'emyn-muil')!;
    expect(
      Math.hypot(wall.coords[0] - ridge.points[0][0], wall.coords[1] - ridge.points[0][1]),
    ).toBeLessThan(4);
    expect(wall.coords[0]).toBeLessThan(placeBySlug('parth-galen')!.coords[0]);
    expect(downs.coords[0]).toBeGreaterThan(Math.max(...fangorn.points.map(([x]) => x)));
    expect(downs.coords[0]).toBeLessThan(wold.coords[0]);
    expect(downs.coords[1]).toBeGreaterThan(wold.coords[1]);
    expect(downs.coords[0]).toBeLessThan(wall.coords[0]);
    expect(downs.coords[1]).toBeLessThan(wall.coords[1]);
    expect(plain.coords[0]).toBeLessThan(wall.coords[0]);
    for (const place of [wall, downs, plain]) {
      expect(place.showOnMap).toBe('near');
      expect(place.dateWindowKind).toBe('reconstruction');
      expect(existsAt(place.exists, ta(3019))).toBe(true);
      expect(place.sources.some(({ book }) => book === 'lotr-tt')).toBe(true);
    }
    expect(existsAt(wall.exists, ta(2509))).toBe(false);
    expect(existsAt(wall.exists, ta(2510))).toBe(true);
    expect(existsAt(downs.exists, ta(3018))).toBe(false);
  });
  it('records witnessed events in annual order without inventing a settlement date', () => {
    const pairs = [
      ['event-amroth-departs', ta(1981)],
      ['event-fellowship-lorien', ta(3019)],
      ['event-entmoot', ta(3019)],
      ['event-entwash-wold', ta(3019)],
      ['event-assaults-lorien', ta(3019)],
      ['event-arwen-cerin-amroth', { era: 'FO', year: 121 }],
    ] as const;
    for (const [i, [slug, date]] of pairs.entries()) {
      const event = eventBySlug(slug)!;
      expect(event.date).toEqual(date);
      expect(event.sources.length).toBeGreaterThan(0);
      if (i)
        expect(EVENTS.indexOf(event)).toBeGreaterThan(
          EVENTS.indexOf(eventBySlug(pairs[i - 1][0])!),
        );
    }
  });
});
