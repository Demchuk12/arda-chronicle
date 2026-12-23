import { placeBySlug } from '@entities/place';
import { CITIES } from './cities';
import { hasModel } from './modelled-places';

describe('city models', () => {
  it.each(CITIES.map((city) => [city.slug, city] as const))('%s is complete', (slug, city) => {
    expect(placeBySlug(slug)).toBeDefined();
    expect(hasModel(slug)).toBe(true);
    expect(new Set(city.views.map((view) => view.id)).size).toBe(city.views.length);
    for (const view of city.views) expect(view.note).not.toBe('');
  });
});
