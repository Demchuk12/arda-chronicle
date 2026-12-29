import { describe, expect, it } from 'vitest';
import { placeBySlug } from '../config/places';
import { placeVisibleAt, searchPlaces } from './place-search';

describe('distant mountain geography', () => {
  it('keeps the ancient and northern Grey Mountains separate in the catalog', () => {
    const present = { era: 'TA', year: 3019 } as const;
    const bare = searchPlaces('Grey Mountains', present);
    expect(bare.map(({ place }) => place.slug).slice(0, 2)).toEqual([
      'grey-mountains',
      'ancient-grey-mountains',
    ]);
    expect(bare[0].date).toEqual(present);
    expect(bare[1].date).toEqual({ era: 'YT', year: 1098 });
    expect(searchPlaces('Ered Mithrin', present)[0].place.slug).toBe('grey-mountains');
    expect(searchPlaces('Давні Сірі гори', present)[0].place.slug).toBe('ancient-grey-mountains');
  });

  it('does not imply a post-war extent for ranges depicted only in Map IV', () => {
    for (const slug of ['ancient-grey-mountains', 'yellow-mountains', 'mountains-of-the-wind']) {
      const place = placeBySlug(slug)!;
      expect(placeVisibleAt(place, { era: 'YL', year: 1000 })).toBe(false);
      expect(placeVisibleAt(place, { era: 'YT', year: 1089 })).toBe(true);
      expect(placeVisibleAt(place, { era: 'YT', year: 1098 })).toBe(true);
      expect(placeVisibleAt(place, { era: 'YT', year: 1099 })).toBe(false);
      expect(place.showOnMap).toBe(false);
      expect(place.sources.some(({ book }) => book === 'shaping-of-middle-earth')).toBe(true);
    }
  });

  it('recognizes Orocarni and uses an early reconstruction rather than certain later geography', () => {
    const present = { era: 'TA', year: 3019 } as const;
    const hit = searchPlaces('Red Mountains', present)[0];
    expect(hit.place.slug).toBe('orocarni');
    expect(hit.date).toEqual({ era: 'FA', year: 587 });
    expect(hit.place.sources.some(({ book }) => book === 'morgoths-ring')).toBe(true);
    expect(hit.place.note).toContain('доля гір');
  });
});
