import { describe, expect, it } from 'vitest';
import { mapReference } from './map-reference';

describe('schematic map reference', () => {
  it('uses the real atlas-to-screen ratio with readable decimal steps', () => {
    for (const scale of [0.002, 0.08, 0.55, 1, 1.7, 12, 83]) {
      const { units, pixels } = mapReference(scale);
      expect(pixels).toBeGreaterThanOrEqual(44);
      expect(pixels).toBeLessThanOrEqual(112.001);
      expect(pixels * scale).toBeCloseTo(units, 6);
    }
    expect(mapReference(1)).toEqual({ units: 100, pixels: 100 });
  });

  it('does not invent a distance when the viewport is still unmeasured', () => {
    expect(mapReference(0)).toEqual({ units: 0, pixels: 0 });
    expect(mapReference(Infinity)).toEqual({ units: 0, pixels: 0 });
  });
});
