import { describe, expect, it } from 'vitest';
import { ATLAS_GEOGRAPHY, existsAt } from '@entities/atlas';
import { placeBySlug } from '@entities/place';

const point = (slug: string) => placeBySlug(slug)!.coords;
const river = (id: string) => ATLAS_GEOGRAPHY.rivers.find((candidate) => candidate.id === id)!;
const road = (id: string) => ATLAS_GEOGRAPHY.roads.find((candidate) => candidate.id === id)!;

describe('Source-aware geography of the fortress approaches', () => {
  it('connects the West Road to the outside dike and north-opening Helm’s Deep without asserting an unknown river outlet', () => {
    const [x, y] = point('helms-deep');
    expect(point('deeping-coomb')[1]).toBeLessThan(point('helms-dike')[1]);
    expect(point('helms-dike')[1]).toBeLessThan(y);
    expect(point('thrihyrne')[1]).toBeGreaterThan(y);
    expect(point('hornrock')[0]).toBeLessThanOrEqual(x);
    expect(road('greenway').d).toContain('907 855');
    expect(road('deeping-road').d.startsWith('M907 855')).toBe(true);
    expect(road('deeping-road').d.endsWith(x + ' ' + y)).toBe(true);
    expect(river('deeping-stream').d.endsWith('896 865')).toBe(true);
    expect(river('isen').d).not.toContain('896 865');
    expect(ATLAS_GEOGRAPHY.rivers.filter((r) => r.id === 'deeping-stream')).toHaveLength(1);
    // The caves exist before Gimli's later-founded settlement.
    expect(existsAt(placeBySlug('aglarond')!.exists, { era: 'TA', year: 3019 })).toBe(true);
  });

  it('puts the Front Gate at the source, with Ravenhill to the southwest and the secret door on the western side', () => {
    const [x, y] = point('erebor');
    const [gx, gy] = point('erebor-front-gate');
    expect(gy).toBeGreaterThan(y);
    expect(point('ravenhill')[0]).toBeLessThan(gx);
    expect(point('ravenhill')[1]).toBeGreaterThan(gy);
    expect(point('erebor-secret-door')[0]).toBeLessThan(x);
    expect(river('running-river').d.startsWith('M' + gx + ' ' + gy)).toBe(true);
    expect(road('erebor-road').d.startsWith('M' + gx + ' ' + gy)).toBe(true);
    expect(road('erebor-road').d).toContain('1555 172');
    expect(road('iron-hills-road').d.startsWith('M1555 172')).toBe(true);
    expect(point('long-lake')[1]).toBeGreaterThan(point('dale')[1]);
    expect(existsAt(placeBySlug('desolation-of-smaug')!.exists, { era: 'TA', year: 2940 })).toBe(
      true,
    );
    expect(existsAt(placeBySlug('desolation-of-smaug')!.exists, { era: 'TA', year: 2942 })).toBe(
      false,
    );
  });

  it('separates the early east gate and later west gate, historic channel and attested late pool', () => {
    const [x] = point('moria');
    expect(point('doors-of-durin')[0]).toBeLessThan(x);
    expect(point('great-gates-moria')[0]).toBeGreaterThan(x);
    expect(point('great-gates-moria')[1]).toBeLessThan(point('mirrormere')[1]);
    expect(road('moria-west-road').d.startsWith('M844 596')).toBe(true);
    expect(road('moria-west-road').d.endsWith('938 560')).toBe(true);
    expect(existsAt(placeBySlug('doors-of-durin')!.exists, { era: 'SA', year: 749 })).toBe(false);
    expect(existsAt(placeBySlug('doors-of-durin')!.exists, { era: 'SA', year: 750 })).toBe(true);
    expect(existsAt(placeBySlug('watcher-pool')!.exists, { era: 'TA', year: 2993 })).toBe(false);
    expect(existsAt(placeBySlug('watcher-pool')!.exists, { era: 'TA', year: 2994 })).toBe(true);
    expect(point('bridge-of-khazad-dum')).toEqual(point('moria'));
    expect(point('chamber-of-mazarbul')).toEqual(point('moria'));
    expect(ATLAS_GEOGRAPHY.roads.some((r) => r.id === 'bridge-of-khazad-dum')).toBe(false);
    expect(river('sirannon').d.endsWith('890 574')).toBe(true);
  });
});
