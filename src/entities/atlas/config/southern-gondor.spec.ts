import { describe, expect, it } from 'vitest';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { GONDOR_JUNCTIONS, GONDOR_RIVERS, GONDOR_RIVER_LABELS } from './southern-gondor';
import { placeBySlug } from '@entities/place';

const river = (id: string) => GONDOR_RIVERS.find((r) => r.id === id)!;
const joins = GONDOR_JUNCTIONS;

describe('Southern Gondor river network', () => {
  it('replaces generic tributaries with nine distinctly named waterways', () => {
    expect(GONDOR_RIVERS.map((r) => r.id)).toEqual([
      'lefnui',
      'morthond',
      'ciril',
      'ringlo',
      'gilrain',
      'serni',
      'celos',
      'sirith',
      'erui',
    ]);
    for (const { id } of GONDOR_RIVERS) {
      expect(ATLAS_GEOGRAPHY.rivers.filter((r) => r.id === id)).toHaveLength(1);
      expect(GONDOR_RIVER_LABELS.some((l) => l.id === id + '-label')).toBe(true);
    }
    expect(ATLAS_GEOGRAPHY.rivers.some((r) => r.id === 'gondor-rivers')).toBe(false);
  });

  it('joins Ciril to Ringló and Ringló to Morthond before Cobas Haven', () => {
    expect(river('ciril').d.endsWith(joins.cirilRinglo)).toBe(true);
    expect(river('ringlo').d).toContain(joins.cirilRinglo);
    expect(river('ringlo').d.endsWith(joins.ringloMorthond)).toBe(true);
    expect(river('morthond').d).toContain(joins.ringloMorthond);
    expect(river('morthond').d.endsWith('1005 1169')).toBe(true);
  });

  it('keeps the Serni lower course and the western Celos feeding Sirith', () => {
    expect(river('gilrain').d).toContain(joins.gilrainSerni);
    expect(river('serni').d).toContain(joins.gilrainSerni);
    expect(river('serni').d.endsWith('1104 1279')).toBe(true);
    expect(river('celos').d.endsWith(joins.celosSirith)).toBe(true);
    expect(river('sirith').d).toContain(joins.celosSirith);
  });

  it('preserves Pelargir and the two exact Anduin confluences', () => {
    const anduin = ATLAS_GEOGRAPHY.rivers.find((r) => r.id === 'anduin')!;
    for (const [name, point] of [
      ['sirith', joins.sirithAnduin],
      ['erui', joins.eruiAnduin],
    ]) {
      expect(river(name).d.endsWith(point)).toBe(true);
      expect(anduin.d).toContain(point);
    }
  });

  it('keeps the historical sites and their labels consistent', () => {
    for (const slug of ['edhellond', 'dol-amroth', 'erech', 'linhir']) {
      const place = placeBySlug(slug)!;
      const label = ATLAS_GEOGRAPHY.labels.find((l) => l.id === slug + '-label')!;
      expect([label.x, label.y]).toEqual(place.coords);
      expect(label.exists).toEqual(place.exists);
    }
    const crossing = placeBySlug('ethring')!;
    expect(river('ringlo').d).toContain(crossing.coords.join(' '));
  });
});
