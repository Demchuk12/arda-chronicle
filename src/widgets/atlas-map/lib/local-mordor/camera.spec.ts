import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { mordorShot } from './camera';

function projection(phase: number, aspect: number) {
  const shot = mordorShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 9000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: readonly [number, number, number]) => new Vector3(...point).project(camera);
}

describe('Local Mordor shot', () => {
  it.each([390 / 844, 0.65, 1, 1.6, 2.05])(
    'contains the intact tower and first descending masonry at aspect %s',
    (aspect) => {
      for (const phase of [0.2, 0.27, 0.34, 0.4, 0.48, 0.54, 0.6]) {
        const screen = projection(phase, aspect);
        const crown = screen([21, 420, -6]);
        const base = screen([0, 0, 0]);
        expect(crown.y).toBeLessThan(0.94);
        expect(crown.y - base.y).toBeGreaterThan(0.65);
        // Include the corners of a conservative square around the circular
        // footing, so a slightly enlarged plinth cannot crop on a phone.
        for (const x of [-85, 85]) {
          for (const z of [-85, 85]) {
            const point = screen([x, 0, z]);
            expect(Math.abs(point.x)).toBeLessThan(0.94);
            expect(point.y).toBeGreaterThan(-0.57);
            expect(Math.abs(point.z)).toBeLessThan(1);
          }
        }
      }
    },
  );

  it.each([390 / 844, 0.65, 1.6, 2.05])(
    'keeps the outward rubble visible through the major impact at aspect %s',
    (aspect) => {
      for (const phase of [0.62, 0.68, 0.72, 0.76, 0.8]) {
        const screen = projection(phase, aspect);
        for (let i = 0; i < 24; i++) {
          const theta = (i / 24) * 2 * Math.PI;
          const point = screen([170 * Math.cos(theta), -5, 170 * Math.sin(theta)]);
          expect(Math.abs(point.x)).toBeLessThan(0.92);
          expect(point.y).toBeGreaterThan(-0.56);
          expect(Math.abs(point.z)).toBeLessThan(1);
        }
      }
    },
  );

  it('places the volcanic summit left of the massive fortress during the landscape shots', () => {
    for (const phase of [0.2, 0.25, 0.77, 0.8]) {
      const screen = projection(phase, 1.6);
      const volcano = screen([-560, 180, -420]);
      const tower = screen([0, 120, 0]);
      expect(tower.x - volcano.x).toBeGreaterThan(0.2);
      expect(Math.abs(volcano.x)).toBeLessThan(0.88);
      expect(Math.abs(volcano.y)).toBeLessThan(0.88);
    }
  });

  it('moves smoothly above the valley, lowers to a strong angle, and lifts for the aftermath', () => {
    let previous: Vector3 | undefined;
    let velocity: Vector3 | undefined;
    let previousFov: number | undefined;
    const minStep = 1 / 600;
    for (let phase = 0.18; phase <= 0.84; phase += minStep) {
      const shot = mordorShot(phase, 1.6);
      const position = new Vector3(...shot.position);
      // Stay beyond the tower's rocky base/plateau, with clearance over the
      // authored valley (the terrain height-field is tested independently).
      expect(Math.hypot(position.x, position.z)).toBeGreaterThan(800);
      expect(position.y).toBeGreaterThan(90);
      if (previous) {
        const movement = position.clone().sub(previous);
        expect(movement.length()).toBeLessThan(4.5);
        if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(0.32);
        velocity = movement;
      }
      if (previousFov !== undefined) expect(Math.abs(shot.fov - previousFov)).toBeLessThan(0.25);
      previous = position;
      previousFov = shot.fov;
    }
    const close = mordorShot(0.43, 1.6);
    const aftermath = mordorShot(0.8, 1.6);
    expect(close.target[1]).toBeGreaterThan(close.position[1]);
    expect(aftermath.position[1]).toBeGreaterThan(close.position[1] + 125);
    expect(aftermath.fov).toBeGreaterThan(close.fov + 8);
    expect(mordorShot(0.1, 1.6)).toEqual(mordorShot(0.18, 1.6));
    expect(mordorShot(0.85, 1.6)).toEqual(mordorShot(0.84, 1.6));
  });
});
