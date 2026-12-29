import { WORLD, type CameraKeyframe } from '@entities/atlas';
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { clampExplorationView, EXPLORATION_LIMITS, explorationLens } from './exploration-lens';

const view: CameraKeyframe = { x: 960, y: 620, span: 420, tilt: 0.72, bearing: 0.3, explore: true };

describe('Explicit exploration perspective', () => {
  it('never adds perspective to the ordinary atlas or an archival flight', () => {
    expect(explorationLens({ ...view, explore: undefined }, 1.5)).toBeUndefined();
    expect(
      explorationLens({ ...view, explore: undefined, tilt: 0, bearing: undefined }, 1.5),
    ).toBeUndefined();
  });

  it('clamps world targets, span, pitch and cyclic bearing without churning valid identity', () => {
    expect(clampExplorationView(view)).toBe(view);
    const out = clampExplorationView({
      x: WORLD.x - 500,
      y: WORLD.y + WORLD.height + 500,
      span: 0,
      tilt: 9,
      bearing: 4 * Math.PI + 0.4,
    });
    expect(out).toMatchObject({
      x: WORLD.x,
      y: WORLD.y + WORLD.height,
      span: EXPLORATION_LIMITS.minSpan,
      tilt: EXPLORATION_LIMITS.maxTilt,
      explore: true,
    });
    expect(out.bearing).toBeCloseTo(0.4);
    const invalid = clampExplorationView({
      x: NaN,
      y: Infinity,
      span: Infinity,
      tilt: NaN,
      bearing: NaN,
    });
    expect(Object.values(invalid).every((n) => n === true || Number.isFinite(n))).toBe(true);
  });

  it.each([0.46, 0.65, 1, 1.6, 2.1])(
    'centres and rotates the true world target at every safe zoom and pitch, aspect %s',
    (aspect) => {
      for (const span of [180, 420, 720, 2200]) {
        for (const tilt of [0.35, 0.72, 0.95]) {
          for (const bearing of [-Math.PI, -1, 0, 1, Math.PI]) {
            const target = { ...view, span, tilt, bearing };
            const lens = explorationLens(target, aspect)!;
            expect(lens.fov).toBeGreaterThan(0);
            expect(lens.fov).toBeLessThanOrEqual(58.001);
            expect(lens.eyeZ).toBeGreaterThanOrEqual(160 - 1e-8);
            expect(lens.near).toBeGreaterThan(0);
            expect(lens.near).toBeLessThan(lens.distance);
            expect(lens.far).toBeGreaterThan(lens.terrainFar);
            const camera = new PerspectiveCamera(lens.fov, aspect, lens.near, lens.far);
            camera.position.set(lens.eyeX, -lens.eyeY, lens.eyeZ);
            camera.rotation.set(tilt, 0, lens.bearing, 'ZYX');
            camera.updateMatrixWorld();
            const point = (side: number, forward: number, z = lens.elevation) =>
              new Vector3(
                target.x + side * lens.cosBearing - forward * lens.sinBearing,
                -target.y + side * lens.sinBearing + forward * lens.cosBearing,
                z,
              ).project(camera);
            expect(point(0, 0).x).toBeCloseTo(0);
            expect(point(0, 0).y).toBeCloseTo(0);
            expect(point(span / 2, 0).x).toBeCloseTo(1);
            expect(point(-span / 2, 0).x).toBeCloseTo(-1);
            // Perspective parallax: a near object of the same size appears larger.
            expect(point(span * 0.1, -span * 0.1).x).toBeGreaterThan(
              point(span * 0.1, span * 0.1).x,
            );
          }
        }
      }
    },
  );

  it('keeps the same horizontal framing with a narrower portrait lens', () => {
    const phone = explorationLens(view, 0.46)!;
    const desktop = explorationLens(view, 1.6)!;
    expect(phone.tanHorizontal).toBeLessThan(desktop.tanHorizontal);
    expect(phone.distance).toBeGreaterThan(desktop.distance);
    expect(phone.distance * phone.tanHorizontal).toBeCloseTo(view.span / 2);
    expect(desktop.distance * desktop.tanHorizontal).toBeCloseTo(view.span / 2);
  });
});
