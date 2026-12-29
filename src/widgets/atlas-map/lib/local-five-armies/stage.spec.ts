import { describe, expect, it } from 'vitest';
import { InstancedMesh, PerspectiveCamera, Vector3 } from 'three';
import { battleState, GATE, EAST_SPUR, RAVENHILL } from './timing';
import { battleHeight, riverGap, RIVER_LEVEL, RIVER } from './environment';
import { formationAt, createArmies } from './armies';
import { createBattleEffects } from './effects';
import { fiveArmiesShot } from './camera';
import { createLandmarks } from './landmarks';

describe('The Battle of Five Armies local reconstruction', () => {
  it('orders approach, mountain assault, gate sortie, eagles, Beorn and retreat', () => {
    expect(battleState(0.19).advance).toBe(0);
    expect(battleState(0.4).highAssault).toBeGreaterThan(0.7);
    expect(battleState(0.52).sortie).toBeGreaterThan(0.8);
    expect(battleState(0.52).eagles).toBe(0);
    expect(battleState(0.63).eagles).toBe(1);
    expect(battleState(0.6).beorn).toBe(0);
    expect(battleState(0.7).beorn).toBe(1);
    expect(battleState(0.76).retreat).toBeGreaterThan(0.9);
  });
  it('uses distinct southern and eastern shoulders, with wet riverbed beyond the gate', () => {
    expect(RAVENHILL[0]).toBeLessThan(GATE[0]);
    expect(EAST_SPUR[0]).toBeGreaterThan(GATE[0]);
    expect(battleHeight(...RAVENHILL)).toBeGreaterThan(30);
    expect(battleHeight(...EAST_SPUR)).toBeGreaterThan(30);
    const p = RIVER.find((v) => v.z > 50)!;
    expect(riverGap(p.x, p.z)).toBeLessThan(0.001);
    expect(battleHeight(p.x, p.z)).toBeLessThan(RIVER_LEVEL);
    expect(formationAt(0, 0.19)[0]).toBeLessThan(0);
    expect(formationAt(1, 0.19)[0]).toBeGreaterThan(0);
    expect(formationAt(3, 0.38)[1]).toBeLessThan(formationAt(3, 0.19)[1]);
    expect(formationAt(3, 0.79)[1]).toBeGreaterThan(formationAt(3, 0.6)[1]);
  });
  it('updates and reverses deterministic instance transforms without rebuilding the scene', () => {
    for (const compact of [true, false]) {
      const army = createArmies(compact, () => 8);
      const meshes = army.root.children.filter(
        (x): x is InstancedMesh => x instanceof InstancedMesh,
      );
      army.update(0.28, 7);
      const sample = Array.from(meshes[0].instanceMatrix.array);
      army.update(0.7, 17.5);
      expect(Array.from(meshes[0].instanceMatrix.array)).not.toEqual(sample);
      army.update(0.28, 7);
      expect(Array.from(meshes[0].instanceMatrix.array)).toEqual(sample);
      army.dispose();
      expect(army.root.children).toHaveLength(0);
    }
  });
  it('keeps late Eagles and bear separate and the barricade geometry dynamic', () => {
    const fx = createBattleEffects(true, () => 8),
      e = fx.root.getObjectByName('Eagles arriving from west')!,
      b = fx.root.getObjectByName('Beorn, separate bear silhouette')!;
    fx.update(0.52, 12);
    expect(e.visible).toBe(false);
    expect(b.visible).toBe(false);
    fx.update(0.63, 14);
    expect(e.visible).toBe(true);
    expect(b.visible).toBe(true);
    fx.dispose();
    expect(fx.root.children).toHaveLength(0);
    const gate = createLandmarks(() => 8, true),
      meshes = gate.root.children.filter((x): x is InstancedMesh => x instanceof InstancedMesh),
      barricade = meshes.at(-1)!;
    gate.update(0.19, 2);
    const old = Array.from(barricade.instanceMatrix.array);
    gate.update(0.52, 12);
    expect(Array.from(barricade.instanceMatrix.array)).not.toEqual(old);
    gate.update(0.19, 2);
    expect(Array.from(barricade.instanceMatrix.array)).toEqual(old);
    gate.dispose();
  });
  it('has finite independent landscape and portrait camera stations', () => {
    for (const aspect of [1200 / 700, 480 / 800])
      for (let phase = 0.19; phase <= 0.8; phase += 0.01) {
        const shot = fiveArmiesShot(phase, aspect),
          camera = new PerspectiveCamera(shot.fov, aspect, 1, 8500);
        camera.position.set(...shot.position);
        camera.lookAt(...shot.target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        expect(shot.position.every(Number.isFinite)).toBe(true);
        const target = new Vector3(...shot.target).project(camera);
        expect(Math.abs(target.x)).toBeLessThan(0.001);
        expect(Math.abs(target.y)).toBeLessThan(0.001);
        expect(shot.position[1]).toBeGreaterThan(
          battleHeight(shot.position[0], shot.position[2]) + 3,
        );
      }
  });
});
