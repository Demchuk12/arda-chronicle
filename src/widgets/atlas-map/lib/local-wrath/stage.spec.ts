import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createWrathDragon } from './dragon';
import { createWrathEnvironment, wrathCollapseProgress } from './environment';
import { wrathDust, wrathGateDust } from './atmosphere';
import { wrathCollapseScenePhase } from './timing';

describe('Wrath destruction follows the dragon contact', () => {
  it('holds the earlier damage clock until contact, then returns smoothly to the authored aftermath', () => {
    for (const phase of [0.18, 0.24, 0.31, 0.59, 0.62, 0.68]) {
      expect(wrathCollapseScenePhase(phase)).toBe(phase);
    }
    for (const phase of [0.32, 0.34, 0.37, 0.379, 0.38]) {
      expect(wrathCollapseScenePhase(phase)).toBe(0.31);
    }
    let previous = 0;
    for (let i = 1; i <= 1000; i++) {
      const mapped = wrathCollapseScenePhase(i / 1000);
      expect(mapped).toBeGreaterThanOrEqual(previous);
      expect(mapped - previous).toBeLessThanOrEqual(0.0021);
      previous = mapped;
    }
    // The retimed portion has a unit slope at .59, like the unchanged final shot.
    expect((0.59 - wrathCollapseScenePhase(0.58999)) / 0.00001).toBeCloseTo(1, 3);
  });

  it.each([false, true])(
    'keeps each summit intact until the transformed dragon contacts the rendered terrain (compact=%s)',
    (compact) => {
      const environment = createWrathEnvironment(compact);
      const dragon = createWrathDragon(compact);
      try {
        const surface = environment.root.children[0] as Mesh;
        const v = new Vector3();
        function sample(scenePhase: number) {
          const phase = wrathCollapseScenePhase(scenePhase);
          environment.update(phase, scenePhase * 18);
          dragon.update(scenePhase, scenePhase * 18);
          dragon.root.updateMatrixWorld(true);
          let closest = Infinity;
          dragon.root.traverse((object) => {
            if (!(object instanceof Mesh)) return;
            const positions = object.geometry.getAttribute('position');
            for (let i = 0; i < positions.count; i++) {
              v.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
              closest = Math.min(closest, v.y - environment.heightAt(v.x, v.z, phase));
            }
          });
          return closest;
        }
        expect(sample(0.34)).toBeGreaterThan(590);
        expect(surface.morphTargetInfluences).toEqual([0, 0, 0]);
        expect(sample(0.379)).toBeGreaterThan(3);
        expect(surface.morphTargetInfluences).toEqual([0, 0, 0]);
        // The actual nose reaches the piecewise-linear summit on this frame,
        // not an already collapsed rock surface hundreds of units below it.
        expect(sample(0.38)).toBeLessThan(-5);
        expect(surface.morphTargetInfluences).toEqual([0, 0, 0]);
        sample(0.42);
        expect(surface.morphTargetInfluences![1]).toBeGreaterThan(0.4);
        expect(surface.morphTargetInfluences![1]).toBeLessThan(1);
        expect(surface.morphTargetInfluences![2]).toBe(0);
        sample(0.59);
        expect(surface.morphTargetInfluences).toEqual([1, 1, 1]);
        // A backwards seek deterministically recreates the intact contact.
        expect(sample(0.379)).toBeGreaterThan(3);
        expect(surface.morphTargetInfluences).toEqual([0, 0, 0]);
      } finally {
        dragon.dispose();
        environment.dispose();
      }
    },
  );

  it('starts each dust envelope only with its own collapse and preserves the quiet closing shot', () => {
    for (const phase of [0.34, 0.379, 0.38]) {
      const mapped = wrathCollapseScenePhase(phase);
      expect(wrathGateDust(mapped)).toBe(0);
      for (let index = 0; index < 3; index++) {
        expect(wrathCollapseProgress(mapped, index)).toBe(0);
        expect(wrathDust(mapped, index)).toBe(0);
      }
    }
    for (let i = 381; i <= 620; i++) {
      const mapped = wrathCollapseScenePhase(i / 1000);
      for (let index = 0; index < 3; index++) {
        if (wrathDust(mapped, index) > 0) {
          expect(wrathCollapseProgress(mapped, index)).toBeGreaterThan(0);
        }
      }
    }
    const afterImpact = wrathCollapseScenePhase(0.42);
    expect(wrathDust(afterImpact, 1)).toBeGreaterThan(0);
    expect(wrathDust(afterImpact, 2)).toBe(0);
    expect(wrathGateDust(wrathCollapseScenePhase(0.49))).toBeGreaterThan(0);
    expect(wrathGateDust(wrathCollapseScenePhase(0.62))).toBe(0);
    for (let index = 0; index < 3; index++) {
      expect(wrathCollapseProgress(wrathCollapseScenePhase(0.59), index)).toBe(1);
      expect(wrathDust(wrathCollapseScenePhase(0.62), index)).toBe(0);
    }
  });
});
