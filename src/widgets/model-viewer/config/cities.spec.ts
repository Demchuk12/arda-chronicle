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

  it('keeps the burial valley and sacred mountain accessible before the final years', () => {
    const city = CITIES.find((entry) => entry.slug === 'armenelos')!;
    const mountain = city.views.find((view) => view.id === 'meneltarma')!;
    const valley = city.views.find((view) => view.id === 'noirinan')!;
    const prayer = city.views.find((view) => view.id === 'prayer')!;
    expect(valley.apart).toBeUndefined();
    expect(valley.at[1]).toBeLessThan(mountain.at[1]);
    expect(valley.note).toContain('Сіріл');
    expect(valley.note).toContain('реконструкцією');
    expect(prayer.apart).toBeUndefined();
    expect(modelFile('armenelos', true)).toBe('models/armenelos.phone.glb.gz');
  });

  it('raises and illustrates the narrow opening camera in Gondolin', () => {
    const city = CITIES.find((entry) => entry.slug === 'gondolin')!;
    expect(city.portraitPoster).toBe(true);
    expect(city.views[0].portraitLift).toBeGreaterThan(city.views[0].lift);
  });

  it('gives phones the lighter copy of a heavy model only', () => {
    expect(modelFile('minas-tirith', true)).toBe('models/minas-tirith.phone.glb.gz');
    expect(modelFile('minas-tirith', false)).toBe('models/minas-tirith.glb.gz');
    expect(modelFile('black-gate', true)).toBe('models/black-gate.glb.gz');
    expect(modelFile('vinyamar', true)).toBe('models/vinyamar.glb.gz');
    expect(modelFile('himring', true)).toBe('models/himring.glb.gz');
    expect(modelFile('tol-sirion', true)).toBe('models/tol-sirion.glb.gz');
    expect(modelFile('argonath', true)).toBe('models/argonath.glb.gz');
    expect(modelFile('minas-ithil', true)).toBe('models/minas-ithil.glb.gz');
    expect(modelFile('minas-morgul', true)).toBe('models/minas-morgul.phone.glb.gz');
    expect(hasModel('minas-ithil')).toBe(false); // same atlas site, not an extra marker
  });
});
