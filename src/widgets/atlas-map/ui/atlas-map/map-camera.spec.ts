import { describe, expect, it } from 'vitest';
import { mapCameraFromTransform, sameCameraPosition, transformForCamera } from './map-camera';

describe('world-space atlas camera links', () => {
  it('restores the same world centre and span on different viewport shapes', () => {
    const pose = { x: -543.21, y: 682.34, span: 960.12 };
    const wide: [[number, number], [number, number]] = [
      [-2000, 0],
      [4800, 2600],
    ];
    const phone: [[number, number], [number, number]] = [
      [-1200, -2300],
      [2400, 4200],
    ];
    for (const extent of [wide, phone]) {
      const transform = transformForCamera(pose, extent, [0.36, 24]);
      const actual = mapCameraFromTransform(transform, extent);
      expect(actual.x).toBeCloseTo(pose.x, 8);
      expect(actual.y).toBeCloseTo(pose.y, 8);
      expect(actual.span).toBeCloseTo(pose.span, 8);
    }
  });

  it('clamps zoom to allowed scales while retaining the intended target', () => {
    const extent: [[number, number], [number, number]] = [
      [0, 0],
      [2000, 1400],
    ];
    const pose = { x: 500, y: 600, span: 1 };
    const transform = transformForCamera(pose, extent, [0.36, 12]);
    expect(transform.k).toBe(12);
    expect(mapCameraFromTransform(transform, extent)).toMatchObject({ x: 500, y: 600 });
    expect(mapCameraFromTransform(transform, extent).span).toBeCloseTo(2000 / 12);
  });

  it('recognizes share rounding without ignoring distinct camera requests', () => {
    expect(
      sameCameraPosition(
        { x: 12.004, y: -50.004, span: 1900.005 },
        { x: 12, y: -50, span: 1900.01 },
      ),
    ).toBe(true);
    expect(
      sameCameraPosition({ x: 12.03, y: -50, span: 1900 }, { x: 12, y: -50, span: 1900 }),
    ).toBe(false);
  });
});
