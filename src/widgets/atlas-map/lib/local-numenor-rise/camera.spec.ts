import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { riseShot } from './camera';
import { numenorHeight } from '../local-numenor/island';

function projection(phase: number, aspect: number) {
  const shot = riseShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 12000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: readonly [number, number, number]) => new Vector3(...point).project(camera);
}

const aspects = [390 / 844, 0.65, 1, 1.3, 1.6, 2.05];
const tips = [
  [20, 0, -610],
  [510, 0, -295],
  [500, 0, 370],
  [-405, 0, 460],
  [-530, 0, -285],
] as const;

describe('The first sight of Númenor', () => {
  it.each(aspects)('keeps the sea-level summit emergence visible at aspect %s', (aspect) => {
    for (const phase of [0.24, 0.3, 0.33, 0.37, 0.43]) {
      const screen = projection(phase, aspect);
      // Before the rest of the island rises, stage the first high summit
      // and the nearby sea. It is still a small rock above the water.
      const height = phase <= 0.33 ? 15 : phase <= 0.37 ? 35 : 65;
      for (const x of [-60, 60]) {
        for (const z of [-60, 60]) {
          for (const y of [0, height]) {
            const p = screen([x, y, z]);
            expect(Math.abs(p.x)).toBeLessThan(0.95);
            expect(p.y).toBeGreaterThan(-0.52);
            expect(Math.abs(p.y)).toBeLessThan(0.94);
          }
        }
      }
    }
  });

  it.each(aspects)(
    'reveals the five complete capes and the summit in the elevated dawn view at aspect %s',
    (aspect) => {
      for (const phase of [0.66, 0.73, 0.8]) {
        const screen = projection(phase, aspect);
        for (const tip of tips) {
          const p = screen(tip);
          expect(Math.abs(p.x)).toBeLessThan(0.96);
          expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.52 : -0.82);
          expect(Math.abs(p.y)).toBeLessThan(0.9);
        }
        const summit = screen([0, 155, 0]);
        expect(Math.abs(summit.x)).toBeLessThan(0.6);
        expect(Math.abs(summit.y)).toBeLessThan(0.7);
      }
      const screen = projection(0.73, aspect);
      const x = tips.map((tip) => screen(tip).x);
      expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(0.8);
    },
  );

  it('cranes deliberately above the rising terrain and storm-free wave envelope', () => {
    for (const aspect of [390 / 844, 1, 1.6]) {
      const before = riseShot(0.32, aspect);
      const reveal = riseShot(0.73, aspect);
      expect(before.position[1]).toBeLessThan(80);
      expect(reveal.position[1]).toBeGreaterThan(before.position[1] + 600);
      expect(Math.hypot(...[reveal.position[0], reveal.position[2]])).toBeGreaterThan(
        Math.hypot(...[before.position[0], before.position[2]]) + 850,
      );
      let previous: Vector3 | undefined;
      let velocity: Vector3 | undefined;
      let previousFov: number | undefined;
      for (let phase = 0.18; phase <= 0.84; phase += 1 / 600) {
        const shot = riseShot(phase, aspect);
        const position = new Vector3(...shot.position);
        // Conservative upper elevation envelope: the authored island remains
        // at least 125 units down before .37 and 55 down before .51. Later,
        // allow the already fully formed terrain even if the shoreline is not done.
        const offset = phase <= 0.37 ? -125 : phase <= 0.51 ? -55 : 0;
        const terrain = numenorHeight(position.x, position.z) + offset;
        expect(position.y - Math.max(terrain, 12)).toBeGreaterThan(35);
        if (previous) {
          const movement = position.clone().sub(previous);
          expect(movement.length()).toBeLessThan(15.8);
          if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(0.6);
          velocity = movement;
        }
        if (previousFov !== undefined) expect(Math.abs(shot.fov - previousFov)).toBeLessThan(0.17);
        previous = position;
        previousFov = shot.fov;
      }
      expect(riseShot(0.1, aspect)).toEqual(riseShot(0.18, aspect));
      expect(riseShot(0.9, aspect)).toEqual(riseShot(0.84, aspect));
    }
  });
});
