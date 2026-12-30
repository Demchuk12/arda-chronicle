import { describe, expect, it } from 'vitest';
import { createBathymetry, ridgeShelter, shoalCoupling } from './bathymetry';

describe('Shared local bathymetry', () => {
  it.each([true, false])(
    'encodes a quantised linear height raster and signed slope (%s compact)',
    (compact) => {
      const bathymetry = createBathymetry(compact, (x, z) => 0.055 * x - 0.045 * z + 22);
      const data = bathymetry.texture.image.data as Uint8Array;
      const width = bathymetry.texture.image.width;
      const center = (Math.floor(width / 2) * width + Math.floor(width / 2)) * 4;
      expect((data[center + 1] / 255 - 0.5) * 4).toBeCloseTo(0.055, 1);
      expect((data[center + 2] / 255 - 0.5) * 4).toBeCloseTo(-0.045, 1);
      for (const [x, z] of [
        [0, 0],
        [-240, 480],
        [580, -360],
        [211, 39],
      ]) {
        expect(Math.abs(bathymetry.heightAt(x, z) - (0.055 * x - 0.045 * z + 22))).toBeLessThan(
          260 / 255,
        );
        expect(bathymetry.groundAt(x, z, -40)).toBeCloseTo(bathymetry.heightAt(x, z) - 40, 8);
      }
      expect(bathymetry.groundAt(900, 0, 90)).toBe(-180);
      expect(bathymetry.groundAt(900, 0, 10, -225)).toBe(-225);
      bathymetry.texture.dispose();
    },
  );
  it.each([true, false])(
    'traces and gradually loses only upstream ridge height, keeping original RGB and texture dimensions (%s compact)',
    (compact) => {
      const height = (x: number, z: number) =>
        120 * Math.exp(-(((x + 100) / 40) ** 2 + (z / 90) ** 2)) - 10;
      const before = createBathymetry(compact, height);
      const lee = createBathymetry(compact, height, true);
      const a = before.texture.image.data as Uint8Array;
      const b = lee.texture.image.data as Uint8Array;
      expect(b.length).toBe(a.length);
      expect(a.every((byte, i) => (i % 4 === 3 ? byte === 255 : byte === b[i]))).toBe(true);
      const shelter = (x: number, z: number, offset: number) =>
        ridgeShelter(lee.groundAt(x, z, offset), lee.upstreamAt(x, z, offset));
      expect(shelter(0, 0, 0)).toBeGreaterThan(0.9);
      expect(shelter(-200, 0, 0)).toBe(0);
      expect(shelter(0, 240, 0)).toBe(0);
      expect(shelter(300, 0, 0)).toBe(0);
      expect(shelter(900, 0, 0)).toBe(0);
      expect(shelter(0, 0, -140)).toBe(0);
      expect(lee.upstreamAt(100, 0, 0)).toBeLessThan(lee.upstreamAt(0, 0, 0));
      expect(lee.upstreamAt(0, 0, -40)).toBeCloseTo(lee.upstreamAt(0, 0, 0) - 40, 8);
      expect(before.upstreamAt(0, 0, 0)).toBe(before.groundAt(0, 0, 0));
      before.texture.dispose();
      lee.texture.dispose();
    },
  );
  it('couples only the shallow wet shelf, not the deep ocean or high dry rock', () => {
    expect(shoalCoupling(-200)).toBe(0);
    expect(shoalCoupling(-35)).toBeGreaterThan(0.3);
    expect(shoalCoupling(-7)).toBe(1);
    expect(shoalCoupling(12)).toBe(1);
    expect(shoalCoupling(35)).toBeGreaterThan(0);
    expect(shoalCoupling(60)).toBe(0);
    for (let h = -180; h < 170; h += 0.5) {
      expect(shoalCoupling(h)).toBeGreaterThanOrEqual(0);
      expect(shoalCoupling(h)).toBeLessThanOrEqual(1);
    }
  });
});
