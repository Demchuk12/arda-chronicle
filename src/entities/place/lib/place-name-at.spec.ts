import { describe, expect, it } from 'vitest';
import { placeBySlug } from '../config/places';
import { placeNameAt } from './place-name-at';

describe('dated place display names', () => {
  const place = placeBySlug('minas-morgul')!;
  it('retains one stable site but labels the earlier city Minas Ithil', () => {
    expect(place.slug).toBe('minas-morgul');
    expect(placeNameAt(place, { era: 'SA', year: 3320 }).original).toBe('Minas Ithil');
    const early = placeNameAt(place, { era: 'TA', year: 2001 });
    expect(early.uk).toBe('Мінас Ітіль');
    expect(early.aliases?.[0].original).toBe('Minas Morgul');
    expect(placeNameAt(place, { era: 'TA', year: 2003 }).original).toBe('Minas Morgul');
  });
  it('identifies the ambiguous year of capture and leaves undated/default names intact', () => {
    expect(placeNameAt(place, { era: 'TA', year: 2002 }).original).toBe(
      'Minas Ithil / Minas Morgul',
    );
    expect(placeNameAt(place)).toBe(place.name);
    const edoras = placeBySlug('edoras')!;
    expect(placeNameAt(edoras, { era: 'TA', year: 3019 })).toBe(edoras.name);
  });
});
