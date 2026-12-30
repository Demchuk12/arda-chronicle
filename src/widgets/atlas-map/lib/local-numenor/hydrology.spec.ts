import { describe, expect, it } from 'vitest';
import { NISINEN, nunduineZ, sirilX } from './hydrology';
import { numenorHeight } from './island';
import { riseHeight, islandRiseOffset } from '../local-numenor-rise/island';

describe('shared Númenor freshwater reconstruction', () => {
  it('places the Siril centreline in the original descending valley in both eras', () => {
    let previous = Infinity;
    for (const z of [135, 150, 180, 210, 230]) {
      const x = sirilX(z);
      const height = numenorHeight(x, z);
      expect(riseHeight(x, z)).toBe(height);
      expect(height).toBeLessThan(previous);
      expect(height).toBeLessThan(numenorHeight(x - 11, z));
      expect(height).toBeLessThan(numenorHeight(x + 11, z));
      previous = height;
    }
  });

  it('keeps the westward valley and rotated Nísinen basin in the unchanged shared terrain', () => {
    for (const x of [-104, -120, -170]) {
      const z = nunduineZ(x);
      const height = numenorHeight(x, z);
      expect(riseHeight(x, z)).toBe(height);
      expect(height).toBeLessThan(numenorHeight(x, z - 9));
      expect(height).toBeLessThan(numenorHeight(x, z + 9));
    }
    const { x, z, angle } = NISINEN;
    const sampleBasin = (u: number, v: number) => {
      const px = x + u * Math.cos(angle) - v * Math.sin(angle);
      const pz = z + u * Math.sin(angle) + v * Math.cos(angle);
      expect(riseHeight(px, pz)).toBe(numenorHeight(px, pz));
      return numenorHeight(px, pz);
    };
    expect(angle).toBe(0.19);
    for (const u of [-12, 0, 12]) {
      expect(sampleBasin(u, 0)).toBeLessThan(sampleBasin(u, -10));
      expect(sampleBasin(u, 0)).toBeLessThan(sampleBasin(u, 10));
    }
  });

  it('keeps low river reaches below sea until the late emergence instead of lifting them separately', () => {
    const z = 260;
    const low = riseHeight(sirilX(z), z);
    expect(low + islandRiseOffset(0.62)).toBeLessThan(0);
    expect(low + islandRiseOffset(0.73)).toBeGreaterThan(1.5);
  });
});
