import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { numenorShot } from './camera';
import { numenorHeight, numenorSubsidence } from './island';
import { numenorWaterHeight } from './ocean';

function projection(phase: number, aspect: number) {
  const shot = numenorShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 12000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: readonly [number, number, number]) => new Vector3(...point).project(camera);
}

const aspects = [390 / 844, 0.65, 1, 1.6, 2.05];

describe('Local Númenor shot', () => {
  it.each(aspects)('establishes the entire distinct five-point island at aspect %s', (aspect) => {
    const screen = projection(0.24, aspect);
    // Envelopes of the independently authored coastline and central mountain.
    const tips = [
      [20, 0, -610],
      [510, 0, -295],
      [500, 0, 370],
      [-405, 0, 460],
      [-530, 0, -285],
      [0, 150, 0],
    ] as const;
    for (const tip of tips) {
      const point = screen(tip);
      expect(Math.abs(point.x)).toBeLessThan(0.94);
      expect(Math.abs(point.y)).toBeLessThan(0.85);
      expect(Math.abs(point.z)).toBeLessThan(1);
    }
    const x = tips.map((tip) => screen(tip).x);
    expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(0.8);
  });

  it.each(aspects)(
    'shows the capital at the first surge and then the harbour at aspect %s',
    (aspect) => {
      for (const phase of [0.4, 0.43, 0.45, 0.48]) {
        const screen = projection(phase, aspect);
        // The conservative envelope is larger than the sinking city at impact.
        for (const point of [
          [115, -5, -65],
          [245, -5, 35],
          [115, 90, 35],
          [245, 90, -65],
        ] as const) {
          const p = screen(point);
          expect(Math.abs(p.x)).toBeLessThan(0.96);
          expect(p.y).toBeGreaterThan(-0.52);
          expect(p.y).toBeLessThan(0.9);
        }
      }
      for (const phase of [0.5, 0.53, 0.55, 0.58]) {
        const screen = projection(phase, aspect);
        for (const point of [
          [320, 0, 30],
          [410, 0, 125],
          [320, 60, 125],
          [410, 60, 30],
        ] as const) {
          const p = screen(point);
          expect(Math.abs(p.x)).toBeLessThan(0.96);
          // On portrait displays the history caption occupies the bottom fifth.
          expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.52 : -0.85);
          expect(p.y).toBeLessThan(0.9);
        }
      }
    },
  );

  it.each(aspects)(
    'returns to the last central ridge and ocean without overshooting at aspect %s',
    (aspect) => {
      for (const phase of [0.64, 0.67, 0.7, 0.73, 0.76, 0.8]) {
        const screen = projection(phase, aspect);
        // Allow a conservative residual summit height, even though it has mostly sunk.
        const point = screen([0, 60, 0]);
        expect(Math.abs(point.x)).toBeLessThan(0.75);
        expect(point.y).toBeGreaterThan(-0.5);
        expect(point.y).toBeLessThan(0.85);
      }
      const close = numenorShot(0.55, aspect);
      const aftermath = numenorShot(0.8, aspect);
      expect(aftermath.position[1]).toBeGreaterThan(close.position[1] + 300);
      expect(aftermath.fov).toBeGreaterThan(close.fov + 8);
    },
  );

  it('drifts smoothly above the actual stage terrain and water', () => {
    for (const aspect of [390 / 844, 1.6]) {
      let previous: Vector3 | undefined;
      let velocity: Vector3 | undefined;
      let previousFov: number | undefined;
      for (let phase = 0.18; phase <= 0.84; phase += 1 / 600) {
        const s = numenorShot(phase, aspect);
        const position = new Vector3(...s.position);
        const land = numenorHeight(position.x, position.z) + numenorSubsidence(phase);
        const sea = numenorWaterHeight(position.x, position.z, phase, 15 * phase, land);
        expect(position.y - Math.max(land, sea)).toBeGreaterThan(90);
        if (previous) {
          const movement = position.clone().sub(previous);
          expect(movement.length()).toBeLessThan(18.5);
          if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(1.15);
          velocity = movement;
        }
        if (previousFov !== undefined) expect(Math.abs(s.fov - previousFov)).toBeLessThan(0.36);
        previous = position;
        previousFov = s.fov;
      }
      expect(numenorShot(0.1, aspect)).toEqual(numenorShot(0.18, aspect));
      expect(numenorShot(0.9, aspect)).toEqual(numenorShot(0.84, aspect));
    }
  });
});
