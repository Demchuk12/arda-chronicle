import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { valinorShot } from './camera';
import { valinorHeight } from './environment';
import { growTree, LAURELIN, TELPERION } from '../two-trees';

function projection(phase: number, aspect: number) {
  const shot = valinorShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 9000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: readonly [number, number, number]) => new Vector3(...point).project(camera);
}

const aspects = [0.4, 390 / 844, 0.55, 0.65, 0.8, 1, 1.3, 1.6, 2.05];
// Sample the same grown canopy rather than the corners of an impossible
// rectangular crown (the highest foliage is not also at every lateral edge).
const crowns = [
  { x: -100, height: 185, habit: TELPERION },
  { x: 100, height: 160, habit: LAURELIN },
].map(({ x, height, habit }) => {
  const shape = growTree(habit, 16000);
  const ground = valinorHeight(x, 0);
  const points = shape.leaves.map(
    ({ at }) => [x + at[0] * height, ground + at[1] * height, at[2] * height] as const,
  );
  shape.wood.dispose();
  return points;
});

describe('Ezellohar local camera', () => {
  it.each(aspects)(
    'contains both crowns throughout living, draining and darkened shots at aspect %s',
    (aspect) => {
      for (let phase = 0.24; phase <= 0.76; phase += 0.02) {
        const screen = projection(phase, aspect);
        for (const points of crowns) {
          let x = 0,
            y = 0,
            z = 0;
          for (const point of points) {
            const p = screen(point);
            x = Math.max(x, Math.abs(p.x));
            y = Math.max(y, Math.abs(p.y));
            z = Math.max(z, Math.abs(p.z));
          }
          // The extra screen margin accommodates leaf size and flutter.
          expect(x).toBeLessThan(0.96);
          expect(y).toBeLessThan(0.96);
          expect(z).toBeLessThan(1);
        }
        // Both roots and their south-facing wound locations are unobscured by a
        // portrait caption covering the bottom fifth of the viewport.
        for (const x of [-100, 100]) {
          for (const p of [screen([x, 31, 0]), screen([x, 62, 10])]) {
            expect(Math.abs(p.x)).toBeLessThan(0.9);
            expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.52 : -0.66);
          }
        }
      }
    },
  );

  it('gives a phone a tall, depth-layered close shot without losing the pair or hiding the roots under its caption', () => {
    const aspect = 390 / 844;
    const frontTreeHeight = (phase: number) => {
      const screen = projection(phase, aspect);
      const top = Math.max(...crowns[0].map((p) => screen(p).y));
      return top - screen([-100, valinorHeight(-100, 0), 0]).y;
    };
    // A crown that occupied under a fifth of the legacy phone's height
    // now approaches two fifths at the close beat (NDC has height two).
    expect(frontTreeHeight(0.48)).toBeGreaterThan(0.7);
    expect(frontTreeHeight(0.48)).toBeGreaterThan(frontTreeHeight(0.24) * 1.3);
    for (const phase of [0.24, 0.4, 0.48, 0.56, 0.76]) {
      const screen = projection(phase, aspect);
      const roots = [-100, 100].map((x) => screen([x, valinorHeight(x, 0), 0]));
      expect(roots[1].x - roots[0].x).toBeGreaterThan(0.55);
      // Actual 390×844 caption begins near y=665; retain extra clearance.
      expect(Math.min(...roots.map((p) => p.y))).toBeGreaterThan(-0.38);
      // The city gate is no longer outside the narrow camera's frustum.
      expect(Math.abs(screen([430, 40, 0]).x)).toBeLessThan(0.94);
    }
  });

  it('makes a deliberate closer low-angle composition and retains the city in the wide landscape', () => {
    const aspect = 1.6;
    const establish = projection(0.24, aspect);
    const close = projection(0.48, aspect);
    const width = (screen: ReturnType<typeof projection>) =>
      Math.abs(screen([-172, 120, 0]).x - screen([197, 120, 0]).x);
    expect(width(close)).toBeGreaterThan(width(establish) * 1.1);
    expect(width(close)).toBeGreaterThan(1.1);
    const closeShot = valinorShot(0.48, aspect);
    expect(closeShot.target[1]).toBeGreaterThan(closeShot.position[1]);
    // Valimar is glimpsed at the edge of the wide shot, not allowed to dominate
    // the close scene. The nearby ring also remains in the background.
    expect(Math.abs(establish([420, 40, 0]).x)).toBeLessThan(1.15);
    expect(Math.abs(establish([280, 40, -140]).x)).toBeLessThan(0.8);
  });

  it('recedes gently with both darkened silhouettes, safely clear of the hill and trees', () => {
    for (const aspect of [390 / 844, 1, 1.6]) {
      let previous: Vector3 | undefined;
      let velocity: Vector3 | undefined;
      let previousFov: number | undefined;
      for (let phase = 0.18; phase <= 0.84; phase += 1 / 600) {
        const shot = valinorShot(phase, aspect);
        const position = new Vector3(...shot.position);
        // The eye clears actual terrain and the grove-height envelope.
        expect(position.y - valinorHeight(position.x, position.z)).toBeGreaterThan(45);
        if (previous) {
          const movement = position.clone().sub(previous);
          expect(movement.length()).toBeLessThan(3.8);
          if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(0.25);
          velocity = movement;
        }
        if (previousFov !== undefined) expect(Math.abs(shot.fov - previousFov)).toBeLessThan(0.14);
        previous = position;
        previousFov = shot.fov;
      }
      const close = valinorShot(0.48, aspect);
      const after = valinorShot(0.76, aspect);
      expect(after.position[2]).toBeGreaterThan(close.position[2] + 140);
      expect(after.position[1]).toBeGreaterThan(close.position[1] + 50);
      expect(valinorShot(0.1, aspect)).toEqual(valinorShot(0.18, aspect));
      expect(valinorShot(0.9, aspect)).toEqual(valinorShot(0.84, aspect));
    }
  });
});
