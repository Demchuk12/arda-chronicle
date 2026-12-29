import { describe, expect, it } from 'vitest';
import { Mesh, PerspectiveCamera, Vector3 } from 'three';
import { wrathShot } from './camera';
import { THANGORODRIM, wrathHeightAt } from './environment';
import { createWrathDragon } from './dragon';

function project(phase: number, aspect: number) {
  const shot = wrathShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 9000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: readonly [number, number, number]) => new Vector3(...point).project(camera);
}

const aspects = [390 / 844, 0.65, 1, 1.3, 1.6, 2.05];

describe('Thangorodrim local camera', () => {
  it.each(aspects)(
    'holds the three actual peak silhouettes through their staggered collapse at aspect %s',
    (aspect) => {
      for (const phase of [0.24, 0.31, 0.37, 0.43, 0.49, 0.55, 0.6]) {
        const screen = project(phase, aspect);
        for (const peak of THANGORODRIM) {
          const point = screen([peak.x, wrathHeightAt(peak.x, peak.z, phase), peak.z]);
          expect(Math.abs(point.x)).toBeLessThan(0.9);
          expect(Math.abs(point.y)).toBeLessThan(0.9);
          expect(Math.abs(point.z)).toBeLessThan(1);
        }
        // Use the sampled height field instead of assuming a rectangle of
        // full-height rock. Keep the raised mass and the broken saddles in view.
        for (let x = -500; x <= 500; x += 20) {
          for (let z = -525; z <= 30; z += 20) {
            const y = wrathHeightAt(x, z, phase);
            if (y < 85) continue; // surrounding low foothills may run to the edges
            const p = screen([x, y, z]);
            expect(Math.abs(p.x)).toBeLessThan(0.98);
            expect(Math.abs(p.y)).toBeLessThan(0.95);
          }
        }
      }
    },
  );

  it.each(aspects)(
    'keeps the gate and front collapse visible above the phone caption at aspect %s',
    (aspect) => {
      for (const phase of [0.24, 0.31, 0.37, 0.43, 0.49, 0.55]) {
        const screen = project(phase, aspect);
        for (const x of [-93, 93]) {
          for (const z of [-55, 38]) {
            for (const y of [0, 132]) {
              const p = screen([x, y, z]);
              expect(Math.abs(p.x)).toBeLessThan(0.8);
              expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.52 : -0.67);
              expect(Math.abs(p.y)).toBeLessThan(0.9);
            }
          }
        }
      }
    },
  );

  it.each(aspects)(
    'reserves space for the high falling silhouette in the opening sky at aspect %s',
    (aspect) => {
      // Project the actual articulated geometry, including rotation and
      // folded wings, not a duplicated approximation of the old trajectory.
      const model = createWrathDragon(true);
      const local = new Vector3();
      for (const phase of [0.255, 0.28, 0.31, 0.34, 0.37, 0.4]) {
        model.update(phase, phase * 26);
        model.root.updateMatrixWorld(true);
        const screen = project(phase, aspect);
        model.root.traverse((mesh) => {
          if (!(mesh instanceof Mesh)) return;
          const vertices = mesh.geometry.getAttribute('position');
          for (let i = 0; i < vertices.count; i++) {
            const world = local.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
            const point = screen([world.x, world.y, world.z]);
            expect(Math.abs(point.x)).toBeLessThan(0.98);
            expect(Math.abs(point.y)).toBeLessThan(0.98);
          }
        });
      }
      model.dispose();
    },
  );

  it('lowers toward the imposing ridge and retreats into the cloud smoothly', () => {
    for (const aspect of [390 / 844, 1.3, 1.6]) {
      let previous: Vector3 | undefined;
      let velocity: Vector3 | undefined;
      let previousFov: number | undefined;
      for (let phase = 0.18; phase <= 0.68; phase += 1 / 600) {
        const shot = wrathShot(phase, aspect);
        const position = new Vector3(...shot.position);
        expect(position.y - wrathHeightAt(position.x, position.z, phase)).toBeGreaterThan(110);
        if (previous) {
          const movement = position.clone().sub(previous);
          expect(movement.length()).toBeLessThan(9.8);
          if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(0.9);
          velocity = movement;
        }
        if (previousFov !== undefined) expect(Math.abs(shot.fov - previousFov)).toBeLessThan(0.16);
        previous = position;
        previousFov = shot.fov;
      }
      const before = wrathShot(0.24, aspect);
      const close = wrathShot(0.37, aspect);
      const end = wrathShot(0.6, aspect);
      expect(before.position[2]).toBeGreaterThan(close.position[2] + 200);
      expect(end.position[2]).toBeGreaterThan(wrathShot(0.49, aspect).position[2] + 300);
      expect(end.position[1]).toBeGreaterThan(close.position[1] + 120);
      expect(wrathShot(0.1, aspect)).toEqual(wrathShot(0.18, aspect));
      expect(wrathShot(0.9, aspect)).toEqual(wrathShot(0.68, aspect));
    }
    const close = wrathShot(0.37, 1.6);
    expect(close.target[1]).toBeGreaterThan(close.position[1]);
  });
});
