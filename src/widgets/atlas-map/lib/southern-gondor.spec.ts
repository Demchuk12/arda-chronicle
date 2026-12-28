import { describe, expect, it } from 'vitest';
import { ATLAS_GEOGRAPHY } from '@entities/atlas';
import { placeBySlug } from '@entities/place';

describe('Southern Gondor atlas places', () => {
  it('keeps historical sites and geographic labels consistent', () => {
    for (const slug of ['edhellond', 'dol-amroth', 'erech', 'linhir']) {
      const place = placeBySlug(slug)!;
      const label = ATLAS_GEOGRAPHY.labels.find((l) => l.id === slug + '-label')!;
      expect([label.x, label.y]).toEqual(place.coords);
      expect(label.exists).toEqual(place.exists);
    }
    const crossing = placeBySlug('ethring')!;
    expect(ATLAS_GEOGRAPHY.rivers.find((r) => r.id === 'ringlo')?.d).toContain(
      crossing.coords.join(' '),
    );
  });
});
