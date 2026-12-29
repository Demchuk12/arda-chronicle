import { describe, expect, it } from 'vitest';
import { createBathymetry, shoalCoupling } from './bathymetry';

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
