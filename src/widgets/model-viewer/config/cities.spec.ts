import {
  MODELLED_PLACES,
  hasModel as catalogHasModel,
  hasHistoricalViews as catalogHasHistoricalViews,
  historicalModelState as catalogHistoricalState,
  historicalPoster as catalogPoster,
  modelFile as catalogModelFile,
} from '@entities/model-catalog';
import { placeBySlug } from '@entities/place';
import {
  hasModel as viewerHasModel,
  hasHistoricalViews as viewerHasHistoricalViews,
  historicalModelState as viewerHistoricalState,
  historicalPoster as viewerPoster,
} from '../index';
import { CITIES } from './cities';
import { hasModel, modelFile } from './modelled-places';

describe('city models', () => {
  it('keeps the lightweight registry in exact one-to-one correspondence with full city models', () => {
    expect(new Set(MODELLED_PLACES).size).toBe(MODELLED_PLACES.length);
    expect(new Set(CITIES.map(({ slug }) => slug))).toEqual(new Set(MODELLED_PLACES));
    expect(CITIES.length).toBe(MODELLED_PLACES.length);
    expect(hasModel).toBe(catalogHasModel);
    expect(modelFile).toBe(catalogModelFile);
    expect(viewerHasModel).toBe(catalogHasModel);
    expect(viewerHasHistoricalViews).toBe(catalogHasHistoricalViews);
    expect(viewerHistoricalState).toBe(catalogHistoricalState);
    expect(viewerPoster).toBe(catalogPoster);
  });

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
    expect(city.views.map(({ id }) => id)).toEqual([
      'whole',
      'stair',
      'king',
      'trees',
      'well',
      'market',
      'ainion',
      'precipice',
      'steel',
    ]);
    expect(city.views[0]).toMatchObject({
      at: [0, -35, 298],
      from: -128,
      lift: 15,
      portraitLift: 34,
      distance: 3413,
    });
    expect(city.views[0].note).toContain('осушеного озера');
    expect(city.views.find(({ id }) => id === 'stair')?.note).toContain('ґрунтовому насипі');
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
