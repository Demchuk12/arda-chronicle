import { WORLD_LABELS } from '../../atlas/config/world';
import { BOOK_TITLES } from '@shared/model';
import { describe, expect, it } from 'vitest';
import { PLACES, placeBySlug } from '../config/places';
import {
  placeDate,
  placeDateWindow,
  placeSpanLabel,
  placeVisibleAt,
  searchPlaces,
} from './place-search';

describe('the early-world encyclopedia', () => {
  it('labels only the documented reconstruction windows without altering their intervals', () => {
    const reconstructionSlugs = [
      'ancient-grey-mountains',
      'blackroot-vale',
      'dark-land',
      'east-sea',
      'east-wall-rohan',
      'eastemnet',
      'eastemnet-downs',
      'emyn-arnen',
      'henneth-annun',
      'ithilien-crossroads',
      'lamedon',
      'lands-of-sun',
      'morgulduin',
      'mountains-of-the-wind',
      'orocarni',
      'ringlo-vale',
      'sea-of-ringil',
      'tarlangs-neck',
      'walls-of-sun',
      'yellow-mountains',
    ];
    expect(
      PLACES.filter((place) => place.dateWindowKind === 'reconstruction')
        .map((place) => place.slug)
        .sort(),
    ).toEqual(reconstructionSlugs);

    for (const slug of reconstructionSlugs) {
      const place = placeBySlug(slug)!;
      expect(placeDateWindow(place)).toEqual({
        label: 'Період реконструкції',
        span: placeSpanLabel(place),
        caveat: 'Межі показу на карті, не дати виникнення чи зникнення.',
      });
    }

    for (const slug of ['dale', 'grey-mountains']) {
      const place = placeBySlug(slug)!;
      expect(placeDateWindow(place)).toEqual({
        label: 'Існування',
        span: placeSpanLabel(place),
      });
    }
  });

  it('selects the separate Dark Land only after the Battle of the Powers', () => {
    const place = placeBySlug('dark-land')!;
    expect(placeVisibleAt(place, { era: 'YT', year: 1098 })).toBe(false);
    expect(placeVisibleAt(place, { era: 'YT', year: 1099 })).toBe(true);
    expect(placeVisibleAt(place, { era: 'SA', year: 3319 })).toBe(true);
    expect(placeVisibleAt(place, { era: 'SA', year: 3320 })).toBe(false);
    expect(placeDate(place, { era: 'YT', year: 1 })).toEqual({ era: 'YT', year: 1099 });
    expect(WORLD_LABELS.find((label) => label.id === place.slug)?.exists).toEqual(place.exists);
  });

  it('finds the primary names and attested aliases without permanent duplicate markers', () => {
    const date = { era: 'TA', year: 3019 } as const;
    for (const [query, slug] of [
      ['South Land', 'dark-land'],
      ['Burnt Land of the Sun', 'lands-of-sun'],
      ['Mountains of the Sun', 'walls-of-sun'],
      ['Sea of Ringil', 'sea-of-ringil'],
      ['Eastern Sea', 'east-sea'],
    ] as const) {
      const hit = searchPlaces(query, date)[0];
      expect(hit.place.slug).toBe(slug);
      expect(hit.date).toEqual({ era: 'SA', year: 3319 });
      expect(hit.place.showOnMap).toBe(false);
      expect(hit.place.sources.some((source) => source.book === 'shaping-of-middle-earth')).toBe(
        true,
      );
      for (const source of hit.place.sources) {
        expect(BOOK_TITLES[source.book]).toBeTruthy();
      }
    }
  });
});
