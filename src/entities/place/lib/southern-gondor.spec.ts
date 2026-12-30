import { ATLAS_GEOGRAPHY } from '../../atlas/config/atlas-geography';
import { BOOK_TITLES } from '@shared/model';
import { describe, expect, it } from 'vitest';
import { placeBySlug } from '../config/places';
import { placeDateWindow, placeVisibleAt, searchPlaces } from './place-search';

const war = { era: 'TA', year: 3019 } as const;
const foundation = { era: 'SA', year: 3320 } as const;
const regions = ['blackroot-vale', 'tarlangs-neck', 'lamedon', 'ringlo-vale'];

describe('the southern Gondor geography catalog', () => {
  it('finds the four named regions and the original and alternate names at a valid date', () => {
    for (const [query, slug] of [
      ['Morthond Vale', 'blackroot-vale'],
      ['Blackroot Vale', 'blackroot-vale'],
      ['Долина Чорного Кореня', 'blackroot-vale'],
      ["Tarlang's Neck", 'tarlangs-neck'],
      ['Шия Тарланга', 'tarlangs-neck'],
      ['Lamedon', 'lamedon'],
      ['Ringlo Vale', 'ringlo-vale'],
    ]) {
      expect(searchPlaces(query, war)[0]).toMatchObject({ place: { slug }, date: war });
      expect(searchPlaces(query, { era: 'SA', year: 3319 })[0].date).toEqual(foundation);
    }
    for (const slug of regions) {
      const place = placeBySlug(slug)!;
      expect(place.kind).toBe('region');
      expect(placeVisibleAt(place, war)).toBe(true);
      expect(placeVisibleAt(place, foundation)).toBe(true);
      expect(placeVisibleAt(place, { era: 'SA', year: 3319 })).toBe(false);
      expect(placeDateWindow(place).label).toBe('Період реконструкції');
      expect(place.note).toContain('умовним орієнтиром');
      expect(place.sources.every(({ book, section }) => !!BOOK_TITLES[book] && !!section)).toBe(
        true,
      );
    }
  });

  it('uses representative anchors within their river valleys and the existing road corridor', () => {
    const [x, y] = placeBySlug('blackroot-vale')!.coords;
    const [ex, ey] = placeBySlug('erech')!.coords;
    const [tx, ty] = placeBySlug('tarlangs-neck')!.coords;
    const [cx, cy] = placeBySlug('calembel')!.coords;
    const [rx, ry] = placeBySlug('ringlo-vale')!.coords;
    expect(x).toBeLessThan(ex);
    expect(y).toBeGreaterThan(ey);
    expect(ex).toBeLessThan(tx);
    expect(tx).toBeLessThan(cx);
    expect(ty).toBeGreaterThan(ey);
    expect(ty).toBeLessThan(cy);
    expect(ATLAS_GEOGRAPHY.roads.find(({ id }) => id === 'erech-pelargir-road')?.d).toContain(
      'M953 985 Q982 1003 1009 1017',
    );
    expect(rx).toBeGreaterThan(cx);
    expect(ry).toBeLessThan(placeBySlug('ethring')!.coords[1]);
    const lamedon = placeBySlug('lamedon')!;
    expect(lamedon.showOnMap).toBe(false);
    expect(lamedon.coords).toEqual([1046, 1010]);
  });

  it('keeps linked descriptions navigable in both directions', () => {
    for (const [from, to] of [
      ['paths-of-the-dead', 'blackroot-vale'],
      ['blackroot-vale', 'paths-of-the-dead'],
      ['erech', 'tarlangs-neck'],
      ['tarlangs-neck', 'erech'],
      ['calembel', 'lamedon'],
      ['lamedon', 'calembel'],
      ['ethring', 'ringlo-vale'],
      ['ringlo-vale', 'ethring'],
      ['linhir', 'lamedon'],
      ['lamedon', 'linhir'],
    ]) {
      expect(placeBySlug(from)!.retelling).toContain('[[' + to + '|');
    }
  });
});
