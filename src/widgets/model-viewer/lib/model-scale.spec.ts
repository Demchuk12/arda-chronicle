import { describe, expect, it } from 'vitest';
import { formatModelScale, modelScale } from './model-scale';

describe('scale at the camera target', () => {
  it('fits the reference length to a desktop or phone without claiming a map projection', () => {
    for (const width of [360, 1000]) {
      const scale = modelScale(1000, 34, width, 640)!;
      expect(scale.pixels).toBeGreaterThan(0);
      expect(scale.pixels).toBeLessThanOrEqual(Math.round(Math.min(140, width * 0.38)));
      expect(scale.pixels).toBe(
        Math.round((scale.metres * 640) / (2000 * Math.tan((17 * Math.PI) / 180))),
      );
    }
  });

  it('reduces the displayed reference on zoom and supports short distances', () => {
    const far = modelScale(2200, 34, 1000, 500)!;
    const near = modelScale(22, 34, 1000, 500)!;
    expect(far.metres).toBeGreaterThan(near.metres);
    expect(formatModelScale(1000)).toBe('1 км');
    expect(formatModelScale(20)).toBe('20 м');
  });

  it('does not show a scale for a degenerate viewport', () => {
    expect(modelScale(0, 34, 800, 500)).toBeUndefined();
    expect(modelScale(2, 34, 0, 0)).toBeUndefined();
    expect(modelScale(Infinity, 34, 800, 500)).toBeUndefined();
  });
});
