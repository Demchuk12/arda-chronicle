import { describe, expect, it } from 'vitest';
import { canopyLight, canopySize } from './canopy';

describe('canopy lighting', () => {
  it('recreates the same highlights and shaded gaps after a map reload', () => {
    const first = canopyLight();
    const next = canopyLight();
    expect(first.length).toBe(4 * canopySize ** 2);
    expect(first.every((value, i) => value === next[i])).toBe(true);
  });
  it('keeps lit and shaded crowns, gaps and isolated trees in each stand', () => {
    const data = canopyLight();
    for (const channel of [0, 2]) {
      const light = data.filter((_, i) => i % 4 === channel);
      const ranks = data.filter((_, i) => i % 4 === channel + 1);
      expect(light.some((v) => v < 40)).toBe(true);
      expect(light.some((v) => v > 210)).toBe(true);
      expect(ranks.includes(0)).toBe(true);
      const isolated = ranks.filter((v) => v > 0 && v < 64);
      expect(isolated.length).toBeGreaterThan(ranks.length * 0.05);
      expect(isolated.length).toBeLessThan(ranks.length * 0.25);
    }
  });
});
