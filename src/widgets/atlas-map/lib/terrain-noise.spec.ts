import { describe, expect, it } from 'vitest';
import { terrainNoise, terrainNoiseSize } from './terrain-noise';

describe('procedural terrain detail texture', () => {
  it('preserves all four channels of the original seeded atlas texture', () => {
    const pixels = terrainNoise();
    expect(pixels).toHaveLength(terrainNoiseSize * terrainNoiseSize * 4);
    // FNV-1a of the original full two-pass octave calculation (1 MiB).
    let hash = 2166136261;
    for (const byte of pixels) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
    expect(hash).toBe(0xe525954c);
  });
});
