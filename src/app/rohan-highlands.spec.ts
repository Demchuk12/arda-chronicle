import { describe, expect, it } from 'vitest';
import { placeBySlug } from '@entities/place';
import { ATLAS_GEOGRAPHY, existsAt } from '@entities/atlas';
const HARROWDALE_ROADS = ['harrowdale-road', 'dunharrow-ascent', 'firienfeld-path'].map((id) =>
  ATLAS_GEOGRAPHY.roads.find((road) => road.id === id)!,
);

describe('Harrowdale and the refuge above the Snowbourn', () => {
  const point = (slug: string) => placeBySlug(slug)!.coords;
  const [ex, ey] = point('edoras');
  const [dx, dy] = point('dunharrow');
  it('locates the valley hamlets upriver and the refuge on the eastern cliff', () => {
    expect(point('upbourn')[1]).toBeGreaterThan(ey);
    expect(point('underharrow')[1]).toBeGreaterThan(point('upbourn')[1]);
    expect(dy).toBeGreaterThan(point('underharrow')[1]);
    expect(dx).toBeGreaterThan(ex);
    expect(point('irensaga')[1]).toBeLessThan(dy);
    expect(point('starkhorn')[1]).toBeGreaterThan(dy);
    expect(point('dwimorberg')[0]).toBeGreaterThan(dx);
    expect(point('dimholt')[0]).toBeGreaterThan(point('firienfeld')[0]);
    expect(point('dark-door')[0]).toBeGreaterThan(point('dimholt')[0]);
  });
  it('connects the surface road from Edoras to the Door, never pretending to map an underground route', () => {
    const [road, ascent, field] = HARROWDALE_ROADS;
    expect(road.d.startsWith('M968 888')).toBe(true);
    expect(road.d.endsWith('972 907')).toBe(true);
    expect(ascent.d.startsWith('M972 907')).toBe(true);
    expect(ascent.d.endsWith('982 905')).toBe(true);
    expect(field.d.startsWith('M982 905')).toBe(true);
    expect(field.d.endsWith('993 907')).toBe(true);
    expect(ATLAS_GEOGRAPHY.roads.filter((r) => HARROWDALE_ROADS.includes(r))).toHaveLength(3);
    expect(ATLAS_GEOGRAPHY.roads.some(({ id }) => id === 'paths-of-the-dead')).toBe(false);
    expect(point('paths-of-the-dead')).toEqual(point('dark-door'));
  });
  it('shows the named Rohan refuge from the foundation of Rohan but dates the unverified hamlets conservatively', () => {
    expect(existsAt(placeBySlug('dunharrow')!.exists, { era: 'TA', year: 2509 })).toBe(false);
    expect(existsAt(placeBySlug('dunharrow')!.exists, { era: 'TA', year: 2510 })).toBe(true);
    expect(existsAt(placeBySlug('upbourn')!.exists, { era: 'TA', year: 3018 })).toBe(false);
    expect(existsAt(placeBySlug('upbourn')!.exists, { era: 'TA', year: 3019 })).toBe(true);
  });
});
