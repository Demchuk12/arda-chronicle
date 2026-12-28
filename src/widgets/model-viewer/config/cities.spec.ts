import { placeBySlug } from '@entities/place';
import { CITIES } from './cities';
import { hasModel, modelFile } from './modelled-places';

describe('city models', () => {
  it.each(CITIES.map((city) => [city.slug, city] as const))('%s is complete', (slug, city) => {
    expect(placeBySlug(slug)).toBeDefined();
    expect(hasModel(slug)).toBe(true);
    expect(new Set(city.views.map((view) => view.id)).size).toBe(city.views.length);
    for (const view of city.views) expect(view.note).not.toBe('');
  });

  it('gives phones the lighter copy of a heavy model only', () => {
    expect(modelFile('minas-tirith', true)).toBe('models/minas-tirith.phone.glb.gz');
    expect(modelFile('minas-tirith', false)).toBe('models/minas-tirith.glb.gz');
    expect(modelFile('black-gate', true)).toBe('models/black-gate.glb.gz');
    expect(modelFile('vinyamar', true)).toBe('models/vinyamar.glb.gz');
    expect(modelFile('himring', true)).toBe('models/himring.glb.gz');
    expect(modelFile('tol-sirion', true)).toBe('models/tol-sirion.glb.gz');
  });
});
