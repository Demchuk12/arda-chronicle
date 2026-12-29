import { describe, expect, it } from 'vitest';
import { placeBySlug, PLACES } from '../../place/config/places';
import { existsAt } from '../lib/existence';
import { ATLAS_GEOGRAPHY } from './atlas-geography';
import { BARANDUIN, OLD_FOREST, SHIRE_JUNCTIONS, WITHYWINDLE } from './shire-east';

const ta = (year: number) => ({ era: 'TA' as const, year });
const point = (slug: string) => placeBySlug(slug)!.coords;
const join = (p: readonly number[]) => p.join(' ');

describe('East Shire source geography', () => {
  it('joins the Withywindle into the preserved Baranduin centreline', () => {
    const original = [
      [609, 533],
      [589, 553],
      [613, 592],
      [603, 625],
    ];
    const midpoint = [0, 1].map(
      (i) => (original[0][i] + 3 * original[1][i] + 3 * original[2][i] + original[3][i]) / 8,
    );
    expect(SHIRE_JUNCTIONS.withywindleMouth).toEqual(midpoint);
    expect(BARANDUIN.d).toContain(
      'C599 543 600 557.75 602.25 574.125 C604.5 590.5 608 608.5 603 625',
    );
    expect(BARANDUIN.d).toContain('S570 676 555 703 Q543 736 493 743 T416 794');
    expect(WITHYWINDLE.d).toMatch(/^M656 529/);
    expect(WITHYWINDLE.d.endsWith(join(SHIRE_JUNCTIONS.withywindleMouth))).toBe(true);
    expect(WITHYWINDLE.d).toContain(join(SHIRE_JUNCTIONS.willow));
    expect(ATLAS_GEOGRAPHY.rivers.filter((r) => r.id === 'withywindle')).toEqual([WITHYWINDLE]);
  });
  it('distinguishes the road bridge from ferry and places Buckland east of the crossing', () => {
    expect(point('brandywine-bridge')).toEqual(SHIRE_JUNCTIONS.bridge);
    expect(point('bucklebury-ferry')).toEqual(SHIRE_JUNCTIONS.ferry);
    expect(BARANDUIN.d).toContain(join(SHIRE_JUNCTIONS.ferry));
    expect(point('bucklebury-ferry')[1]).toBeGreaterThan(point('brandywine-bridge')[1]);
    expect(point('brandy-hall')[0]).toBeGreaterThan(point('bucklebury-ferry')[0]);
    expect(point('crickhollow')[0]).toBeGreaterThan(point('brandy-hall')[0]);
    expect(point('crickhollow')[1]).toBeLessThan(point('brandy-hall')[1]);
    expect(point('old-forest')[0]).toBeGreaterThan(point('buckland')[0]);
    expect(point('barrow-downs')[0]).toBeGreaterThan(point('old-forest')[0]);
    expect(point('bombadil-house')[0]).toBeGreaterThan(point('old-man-willow')[0]);
    expect(point('bombadil-house')[1]).toBeLessThan(545);
  });
  it('keeps the original Shire model identity and mapped forest south of the East Road', () => {
    expect(PLACES.filter((p) => p.slug === 'shire')).toHaveLength(1);
    expect(point('shire')).toEqual([524, 524]);
    expect(OLD_FOREST.points.length).toBeGreaterThan(12);
    expect(OLD_FOREST.points.every(([x, y]) => x >= 614 && x <= 639 && y >= 539)).toBe(true);
    expect(
      OLD_FOREST.points.every(([x, y]) => Math.hypot(x - 645, y - 540) >= (OLD_FOREST.reach ?? 5)),
    ).toBe(true);
    expect(ATLAS_GEOGRAPHY.forests.filter((f) => f.id === 'old-forest')).toEqual([OLD_FOREST]);
  });
  it('distinguishes attested history from undated natural features and links all ten entries', () => {
    for (const slug of ['buckland', 'brandy-hall']) {
      expect(existsAt(placeBySlug(slug)!.exists, ta(2339))).toBe(false);
      expect(existsAt(placeBySlug(slug)!.exists, ta(2340))).toBe(true);
    }
    for (const slug of ['bucklebury-ferry', 'crickhollow', 'old-man-willow', 'bombadil-house']) {
      expect(existsAt(placeBySlug(slug)!.exists, ta(3017))).toBe(false);
      expect(existsAt(placeBySlug(slug)!.exists, ta(3018))).toBe(true);
      expect(placeBySlug(slug)!.note).toContain('не встановлений рік заснування');
    }
    for (const slug of ['old-forest', 'barrow-downs', 'withywindle']) {
      expect(existsAt(placeBySlug(slug)!.exists, ta(1))).toBe(true);
      expect(placeBySlug(slug)!.note).toMatch(/умовн/);
    }
    const slugs = [
      'buckland',
      'brandywine-bridge',
      'bucklebury-ferry',
      'brandy-hall',
      'crickhollow',
      'old-forest',
      'withywindle',
      'old-man-willow',
      'bombadil-house',
      'barrow-downs',
    ];
    for (const slug of slugs) {
      const entry = placeBySlug(slug)!;
      expect(PLACES.filter((p) => p.slug === slug)).toHaveLength(1);
      expect(entry.sources.length).toBeGreaterThanOrEqual(2);
      expect(entry.note).toBeTruthy();
    }
  });
});
