import { describe, expect, it } from 'vitest';
import { placeBySlug } from '../config/places';
import { normalizePlaceName, placeDate, searchPlaces } from './place-search';
import type { ArdaDate } from '@shared/lib';

const present: ArdaDate = { era: 'TA', year: 3019 };

describe('location search', () => {
  it('matches Ukrainian, original, and alternate spellings without punctuation or accents', () => {
    expect(normalizePlaceName('Khazad-dûm')).toBe(normalizePlaceName('khazad dum'));
    expect(searchPlaces('Рівендел', present)[0].place.slug).toBe('rivendell');
    expect(searchPlaces('Imladris', present)[0].place.slug).toBe('rivendell');
    expect(searchPlaces('Khazad Dum', present)[0].place.slug).toBe('moria');
    expect(searchPlaces('Aglon', present)[0].place.slug).toBe('aglon');
    expect(searchPlaces('гімрінг', present)[0].place.slug).toBe('himring');
    expect(searchPlaces('no-such-place', present)).toEqual([]);
  });

  it('finds eastern Rohan landmarks at their source-aware reconstruction dates', () => {
    expect(searchPlaces('East Wall of Rohan', present)[0].place.slug).toBe('east-wall-rohan');
    expect(searchPlaces('Істемнет', present)[0].place.slug).toBe('eastemnet');
    expect(searchPlaces('Eastemnet Downs', { era: 'TA', year: 3018 })[0]).toMatchObject({
      place: { slug: 'eastemnet-downs' },
      date: present,
    });
    expect(searchPlaces('Східна стіна Рогану', { era: 'TA', year: 2509 })[0].date).toEqual({
      era: 'TA',
      year: 2510,
    });
  });

  it('ranks a primary name above a historical alias and preserves both records', () => {
    const results = searchPlaces('Minas Tirith', present);
    expect(results[0].place.slug).toBe('minas-tirith');
    expect(results.find((hit) => hit.place.slug === 'tol-sirion')?.date).toEqual({
      era: 'FA',
      year: 456,
    });
  });

  it('suggests an appropriate date for historical aliases', () => {
    expect(searchPlaces('Minas Ithil', present)[0].date).toEqual({ era: 'TA', year: 2001 });
    expect(searchPlaces('Tol-in-Gaurhoth', present)[0].date).toEqual({ era: 'FA', year: 464 });
    expect(searchPlaces('Tol-in-Gaurhoth', { era: 'FA', year: 460 })[0].date).toEqual({
      era: 'FA',
      year: 460,
    });
  });

  it('keeps a valid date and chooses the nearest available boundary otherwise', () => {
    const arn = placeBySlug('arnor')!;
    expect(placeDate(arn, { era: 'TA', year: 900 })).toEqual({ era: 'TA', year: 860 });
    expect(placeDate(arn, present)).toEqual({ era: 'FO', year: 1 });
    expect(placeDate(arn, { era: 'TA', year: 100 })).toEqual({ era: 'TA', year: 100 });
    expect(placeDate(placeBySlug('helevorn')!, present)).toEqual({ era: 'FA', year: 587 });
  });

  it('keeps later map dates for sites whose ruins are visible', () => {
    expect(placeDate(placeBySlug('weathertop')!, present)).toEqual(present);
    expect(placeDate(placeBySlug('fornost')!, present)).toEqual(present);
  });

  it('does not select undated later geography on the Lamps map', () => {
    expect(placeDate(placeBySlug('mirrormere')!, { era: 'YL', year: 1 })).toEqual({
      era: 'YT',
      year: 1,
    });
  });

  it('filters the whole catalog by kind', () => {
    const mountains = searchPlaces('', present, 'mountain');
    expect(mountains.length).toBeGreaterThan(0);
    expect(mountains.every(({ place }) => place.kind === 'mountain')).toBe(true);
  });
});
