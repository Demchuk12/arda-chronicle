import { describe, expect, it } from 'vitest';
import {
  archedFernGeometry,
  clusteredBroadleafGeometry,
  whorledTreeGeometry,
} from './cinematic-vegetation';

describe('bounded reusable vegetation prototypes', () => {
  it('keeps roots at ground level, finite normals and bounded crown dimensions', () => {
    for (const compact of [true, false]) {
      for (const g of [
        clusteredBroadleafGeometry(compact),
        whorledTreeGeometry(compact, false),
        whorledTreeGeometry(compact, true),
        archedFernGeometry(compact, true),
        archedFernGeometry(compact, false),
      ]) {
        expect(Array.from(g.getAttribute('normal').array).every(Number.isFinite)).toBe(true);
        expect(g.boundingBox!.min.y).toBeGreaterThanOrEqual(-0.01);
        expect(g.boundingBox!.max.y).toBeLessThan(1.1);
        expect(g.boundingBox!.max.x - g.boundingBox!.min.x).toBeLessThan(1.55);
        expect(g.boundingBox!.max.z - g.boundingBox!.min.z).toBeLessThan(1.55);
        expect(g.getIndex()!.count / 3).toBeLessThanOrEqual(compact ? 58 : 66);
        g.dispose();
      }
    }
  });
  it('uses an identical seeded prototype on reconstruction, with fewer triangles on compact tall vegetation', () => {
    for (const factory of [
      clusteredBroadleafGeometry,
      (compact: boolean) => whorledTreeGeometry(compact, true),
      (compact: boolean) => archedFernGeometry(compact, true),
    ]) {
      const a = factory(true),
        b = factory(true),
        c = factory(false);
      expect(Array.from(a.getAttribute('position').array)).toEqual(
        Array.from(b.getAttribute('position').array),
      );
      expect(Array.from(a.getIndex()!.array)).toEqual(Array.from(b.getIndex()!.array));
      expect(a.getIndex()!.count).toBeLessThan(c.getIndex()!.count);
      [a, b, c].forEach((g) => g.dispose());
    }
  });
});
