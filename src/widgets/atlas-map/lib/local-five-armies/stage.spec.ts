import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh, PerspectiveCamera, ShaderMaterial, Vector3 } from 'three';
import { battleState, GATE, EAST_SPUR, RAVENHILL } from './timing';
import {
  battleHeight,
  riverGap,
  onBattleRiver,
  RIVER_LEVEL,
  RIVER,
  createBattleEnvironment,
} from './environment';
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
  it('advects water along physical river distance without adding triangles or changing banks', () => {
    const environment = createBattleEnvironment(true);
    const river = environment.root.getObjectByName('Flowing Dale river') as Mesh;
    const geometry = river.geometry;
    const material = river.material as ShaderMaterial;
    const position = geometry.getAttribute('position');
    const coordinate = geometry.getAttribute('riverCoord');
    const tangent = geometry.getAttribute('riverTangent');
    expect(position.count).toBe(RIVER.length * 2);
    expect(geometry.index!.count).toBe((RIVER.length - 1) * 6);
    expect(coordinate.count).toBe(position.count);
    expect(tangent.count).toBe(position.count);
    for (let i = 0; i < RIVER.length; i++) {
      const a = i * 2;
      expect(position.getY(a)).toBe(RIVER_LEVEL);
      expect(position.getY(a + 1)).toBe(RIVER_LEVEL);
      expect(coordinate.getX(a)).toBeCloseTo(-coordinate.getX(a + 1));
      expect(coordinate.getY(a)).toBe(coordinate.getY(a + 1));
      expect(Math.hypot(tangent.getX(a), tangent.getY(a))).toBeCloseTo(1, 5);
      if (i) expect(coordinate.getY(a)).toBeGreaterThan(coordinate.getY(a - 2));
    }
    const map = material.uniforms['waterDetailMap'].value;
    expect(map.image.width).toBe(256);
    expect(material.fog).toBe(true);
    environment.update(0.7, 17.4);
    expect(material.uniforms['time'].value).toBe(17.4);
    expect(material.uniforms['dusk'].value).toBe(battleState(0.7).sunset);
    environment.update(0.28, 5);
    expect(material.uniforms['time'].value).toBe(5);
    expect(material.uniforms['dusk'].value).toBe(battleState(0.28).sunset);
    let released = 0;
    map.addEventListener('dispose', () => released++);
    environment.dispose();
    expect(released).toBe(1);
    expect(environment.root.children).toHaveLength(0);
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
  it('keeps moving rank and standard centres dry and supplies actual articulated leg vertices', () => {
    const army = createArmies(true, () => 8),
      m = new Matrix4();
    const meshes = army.root.children.filter((x): x is InstancedMesh => x instanceof InstancedMesh);
    // The final aggregate is the shared contact shadow mesh, not a rank.
    const ranks = meshes.slice(0, -1);
    const gait = ranks[0].geometry.getAttribute('aGait').array;
    expect(Array.from(gait).some((v) => v > 0)).toBe(true);
    expect(Array.from(gait).some((v) => v < 0)).toBe(true);
    for (const p of RIVER.slice(0, -1)) expect(onBattleRiver(p.x, p.z)).toBe(true);
    expect(onBattleRiver(800, 800)).toBe(false);
    for (const phase of [0.19, 0.28, 0.4, 0.52, 0.63, 0.7, 0.76]) {
      army.update(phase, phase * 26);
      let wet = 0;
      for (const rank of ranks)
        if (rank.visible)
          for (let i = 0; i < rank.count; i++) {
            rank.getMatrixAt(i, m);
            if (onBattleRiver(m.elements[12], m.elements[14])) wet++;
          }
      expect(wet).toBe(0);
    }
    army.dispose();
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
  it('frames the actual arriving eagle silhouettes and the western slope on portrait, before the bear shot', () => {
    const phase = 0.56;
    for (const [aspect, compact] of [
      [390 / 844, true],
      [1280 / 800, false],
    ] as const) {
      const fx = createBattleEffects(compact, battleHeight);
      const eagles = fx.root.getObjectByName('Eagles arriving from west')!;
      const bear = fx.root.getObjectByName('Beorn, separate bear silhouette')!;
      const flock = eagles.children as InstancedMesh[];
      const matrix = new Matrix4();
      const cameraAt = (p: number) => {
        const shot = fiveArmiesShot(p, aspect);
        const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 8500);
        camera.position.set(...shot.position);
        camera.lookAt(...shot.target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        return camera;
      };
      try {
        fx.update(phase, 1.3 + phase * 20);
        const camera = cameraAt(phase);
        expect(eagles.visible).toBe(true);
        expect(bear.visible).toBe(false);
        let wholeBirds = 0;
        for (let i = 0; i < flock[0].count; i++) {
          const fits = flock.every((mesh) => {
            mesh.getMatrixAt(i, matrix);
            mesh.geometry.computeBoundingBox();
            const { min, max } = mesh.geometry.boundingBox!;
            return [min.x, max.x].every((x) =>
              [min.y, max.y].every((y) =>
                [min.z, max.z].every((z) => {
                  const projected = new Vector3(x, y, z).applyMatrix4(matrix).project(camera);
                  return (
                    Math.abs(projected.x) < 1 &&
                    Math.abs(projected.y) < 1 &&
                    Math.abs(projected.z) < 1
                  );
                }),
              ),
            );
          });
          if (fits) wholeBirds++;
          if (compact) {
            flock[2].getMatrixAt(i, matrix);
            const center = new Vector3().setFromMatrixPosition(matrix);
            // All the arriving bodies have direct sightlines above the landscape.
            for (let n = 1; n < 100; n++) {
              const ray = camera.position.clone().lerp(center, n / 100);
              expect(ray.y).toBeGreaterThan(battleHeight(ray.x, ray.z));
            }
          }
        }
        // Portrait formerly clipped the entire flock. Wide composition stays
        // as authored, with some of the incoming wings still beyond its edge.
        expect(wholeBirds).toBeGreaterThanOrEqual(compact ? flock[0].count : 14);
        if (compact) {
          for (const [x, z] of [RAVENHILL, [-555, -540]]) {
            const context = new Vector3(x, battleHeight(x, z), z).project(camera);
            expect(Math.abs(context.x)).toBeLessThan(0.85);
            expect(Math.abs(context.y)).toBeLessThan(0.85);
          }
        }
        // The next shot still follows the Eagles, not Beorn behind the eye.
        fx.update(0.63, 1.3 + 0.63 * 20);
        expect(bear.visible).toBe(true);
        expect(bear.position.clone().project(cameraAt(0.63)).z).toBeGreaterThan(1);
        for (const p of [0.69, 0.7]) {
          fx.update(p, 1.3 + p * 20);
          const center = bear.position
            .clone()
            .add(new Vector3(0, 4.6, 0))
            .project(cameraAt(p));
          expect(Math.abs(center.x)).toBeLessThan(0.5);
          expect(Math.abs(center.y)).toBeLessThan(0.5);
          expect(Math.abs(center.z)).toBeLessThan(1);
        }
      } finally {
        fx.dispose();
      }
    }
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
