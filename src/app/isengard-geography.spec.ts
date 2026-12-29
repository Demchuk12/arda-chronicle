import { describe, expect, it } from 'vitest';
import { ATLAS_GEOGRAPHY, existsAt } from '@entities/atlas';
import { placeBySlug } from '@entities/place';

const place = (slug: string) => placeBySlug(slug)!;
const point = (slug: string) => place(slug).coords;
const river = (id: string) => ATLAS_GEOGRAPHY.rivers.find((candidate) => candidate.id === id)!;
const road = (id: string) => ATLAS_GEOGRAPHY.roads.find((candidate) => candidate.id === id)!;
const forest = (id: string) => ATLAS_GEOGRAPHY.forests.find((candidate) => candidate.id === id)!;
const inYear = (slug: string, year: number) => existsAt(place(slug).exists, { era: 'TA', year });

describe('Source-aware Isengard valley and the Isen crossing', () => {
  it('links an upper Isen from beneath Methedras through the bridge and two ford arms to the sea', () => {
    const [x, y] = point('isengard');
    const [sx, sy] = point('isen-source');
    const [bx, by] = point('bridge-of-isen');
    expect(point('methedras')[1]).toBeLessThan(sy);
    expect(sy).toBeLessThan(y);
    expect(river('isen').d.startsWith('M' + sx + ' ' + sy)).toBe(true);
    expect(bx).toBeGreaterThan(x);
    expect(point('gate-of-isengard')[1]).toBeGreaterThan(y);
    expect(river('isen').d).toContain(bx + ' ' + by);
    expect(river('isen-east-ford').d.startsWith('M884 829')).toBe(true);
    expect(river('isen-east-ford').d.endsWith('872 852')).toBe(true);
    expect(river('isen').d).toContain('884 829 Q872 831 872 840 Q871 847 872 852');
    expect(river('isen').d.endsWith('556 1109')).toBe(true);
    expect(point('isen-fords-eyot')).toEqual(point('fords-of-isen'));
    expect(point('fords-of-isen')[1]).toBeGreaterThan(by);
    expect(point('dol-baran')[0]).toBeLessThan(point('fords-of-isen')[0]);
  });

  it('connects the Greenway to the ancient western-bank highway, the eastern bridge and the Westfold road', () => {
    expect(road('greenway').d).toContain('869 840 L876 840 884 840');
    expect(road('isengard-road').d.startsWith('M869 840')).toBe(true);
    expect(road('isengard-road').d.endsWith(point('gate-of-isengard').join(' '))).toBe(true);
    expect(road('isengard-road').d).toContain('888 808');
    expect(road('isen-bridge-road').d.startsWith('M888 808')).toBe(true);
    expect(road('isen-bridge-road').d).toContain(point('bridge-of-isen').join(' '));
    expect(road('greenway').d).toContain('907 855');
    expect(road('deeping-road').d.startsWith('M907 855')).toBe(true);
    expect(existsAt(road('isen-bridge-road').exists, { era: 'TA', year: 3018 })).toBe(false);
    expect(existsAt(road('isengard-road').exists, { era: 'TA', year: 1 })).toBe(true);
  });

  it('joins Adorn downstream and follows its boundary around the nominal West-march', () => {
    expect(river('adorn').d.endsWith('750 986')).toBe(true);
    expect(river('isen').d).toContain('750 986 Q714');
    const [wx, wy] = point('west-march');
    expect(wx).toBeGreaterThan(750);
    expect(wy).toBeLessThan(986);
    const rohan = ATLAS_GEOGRAPHY.realms.find((candidate) => candidate.id === 'rohan')!;
    expect(rohan.d.startsWith('M750 986 C766 972 778 964 796 960 Q812 955 826 963')).toBe(true);
    expect(rohan.d.endsWith('C828 940 786 941 750 986 Z')).toBe(true);
  });

  it('respects known dates without implying precise months or dates of construction', () => {
    expect(inYear('nan-curunir', 2758)).toBe(false);
    expect(inYear('nan-curunir', 2759)).toBe(true);
    expect(inYear('west-march', 2509)).toBe(false);
    expect(inYear('west-march', 2510)).toBe(true);
    expect(inYear('treegarth-of-orthanc', 3018)).toBe(false);
    expect(inYear('treegarth-of-orthanc', 3019)).toBe(true);
    expect(inYear('ring-of-isengard', 3019)).toBe(true);
    expect(existsAt(place('ring-of-isengard').exists, { era: 'FO', year: 1 })).toBe(false);
    expect(existsAt(place('orthanc').exists, { era: 'FO', year: 1 })).toBe(true);
    expect(point('orthanc')).toEqual(point('isengard'));
    expect(place('orthanc').showOnMap).toBe(false);
    expect(place('treegarth-of-orthanc').note).toContain('серпні 3019');
    expect(existsAt(forest('old-isengard-groves').exists, { era: 'TA', year: 2759 })).toBe(true);
    expect(existsAt(forest('old-isengard-groves').exists, { era: 'TA', year: 2953 })).toBe(false);
    expect(existsAt(forest('treegarth-groves').exists, { era: 'TA', year: 3018 })).toBe(false);
    expect(existsAt(forest('treegarth-groves').exists, { era: 'TA', year: 3019 })).toBe(true);
  });
});
