import { describe, expect, it } from 'vitest';
import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping } from 'three';
import {
  createCinematicWaterTexture,
  createWaterDetailPixels,
  WATER_DETAIL_SIZE,
} from './cinematic-water-material';

describe('Original shared cinematic water material', () => {
  it('creates deterministic neutral signed slopes and a porous, varied foam field', () => {
    const n = WATER_DETAIL_SIZE;
    const data = createWaterDetailPixels();
    expect(data).toEqual(createWaterDetailPixels());
    expect(data).toHaveLength(n * n * 4);
    for (const c of [0, 1]) {
      let sum = 0,
        squared = 0;
      for (let i = c; i < data.length; i += 4) {
        sum += data[i];
        squared += data[i] ** 2;
      }
      const mean = sum / (n * n);
      const deviation = Math.sqrt(squared / (n * n) - mean ** 2);
      // Symmetric wave slopes around zero, with meaningful independent
      // variation rather than a flat or tinted imitation of a normal map.
      expect(Math.abs(mean - 127.5)).toBeLessThan(0.1);
      expect(deviation).toBeGreaterThan(15);
      expect(deviation).toBeLessThan(45);
    }
    let white = 0,
      transparent = 0;
    for (let i = 2; i < data.length; i += 4) {
      if (data[i] > 130) white++;
      if (data[i] < 10) transparent++;
    }
    expect(white / (n * n)).toBeGreaterThan(0.1);
    expect(white / (n * n)).toBeLessThan(0.4);
    expect(transparent / (n * n)).toBeGreaterThan(0.35);
  });

  it('tiles with no abnormal edge jump in either direction and uses mipmapped linear data', () => {
    const n = WATER_DETAIL_SIZE;
    const a = createCinematicWaterTexture();
    const b = createCinematicWaterTexture();
    const data = a.image.data as Uint8Array;
    expect(a).not.toBe(b);
    expect(a.image.width).toBe(n);
    expect(a.image.height).toBe(n);
    expect(a.image.data).toBe(b.image.data);
    for (const c of [0, 1, 2, 3]) {
      for (const vertical of [false, true]) {
        let seam = 0,
          inside = 0;
        const pixel = (x: number, y: number) => data[4 * (vertical ? x * n + y : y * n + x) + c];
        for (let y = 0; y < n; y++) {
          seam += Math.abs(pixel(0, y) - pixel(n - 1, y));
          for (let x = 1; x < n; x++) inside += Math.abs(pixel(x, y) - pixel(x - 1, y));
        }
        // Periodic adjacent texels may differ (they are not duplicate
        // endpoints), but the boundary is statistically like an ordinary
        // adjacent row/column, not a bright or dark discontinuity.
        expect(seam / n).toBeLessThan((1.8 * inside) / (n * (n - 1)));
      }
    }
    expect(a.colorSpace).toBe(NoColorSpace);
    expect(a.wrapS).toBe(RepeatWrapping);
    expect(a.wrapT).toBe(RepeatWrapping);
    expect(a.minFilter).toBe(LinearMipmapLinearFilter);
    expect(a.magFilter).toBe(LinearFilter);
    expect(a.generateMipmaps).toBe(true);
    a.dispose();
    b.dispose();
  });
});
