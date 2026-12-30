import { describe, expect, it } from 'vitest';
import { InstancedMesh, Mesh, PerspectiveCamera, ShaderMaterial, Vector3 } from 'three';
import { retreatingBoat } from './boats';
import { smaugShot } from './camera';
import { breathAt, createSmaugDragon, dragonPosition } from './dragon';
import { disasterState, FIRE_SITES, ignitionAt, LAKE_IMPACT } from './timing';
import { createSmaugTown, townPlan } from './town';
import { lakeSurfaceGeometry, lakeSurfaceMaterial } from './surface';
import { createSmaugEnvironment, shoreline, terrainHeight } from './environment';

describe('Smaug and old Lake-town cinematic', () => {
  it('reveals a pre-cut bridge, staggered fires, lake impact and cooling aftermath', () => {
    expect(disasterState(0.19).bridgeCut).toBe(true);
    expect(disasterState(0.19).burning.every((v) => v === 0)).toBe(true);
    expect(disasterState(0.43).burning.filter((v) => v > 0.5).length).toBeGreaterThan(2);
    expect(disasterState(0.55).burning.every((v) => v > 0.6)).toBe(true);
    expect(disasterState(0.63).wake).toBeGreaterThan(0.9);
    expect(disasterState(0.79).burning.every((v) => v < 0.07)).toBe(true);
    expect(ignitionAt(...(FIRE_SITES[0].slice(0, 2) as [number, number]))).toBeLessThan(0.35);
  });

  it('leaves a round open pool and a physically severed bridge on both budgets', () => {
    for (const compact of [false, true]) {
      const p = townPlan(compact);
      expect(p.homes.length).toBeGreaterThan(70);
      expect(p.piles.length).toBeGreaterThan(400);
      expect(p.decks.some((t) => Math.hypot(t.x, t.z) < 25)).toBe(false);
      expect(p.decks.some((t) => t.x > -218 && t.x < -172 && Math.abs(t.z + 2) < 4)).toBe(false);
      expect(p.decks.some((t) => t.x <= -218 && Math.abs(t.z + 2) < 4)).toBe(true);
      expect(p.homes.filter((h) => h.hall)).toHaveLength(1);
    }
  });

  it('gives the same old waterfront three building forms with grounded timber floors', () => {
    // Round very small floating point differences before fingerprinting the
    // old action plan. No original fire site, bridge segment, pile or piece of
    // flotsam is allowed to move when the architecture is restyled.
    const fingerprint = (value: unknown) => {
      let hash = 2166136261;
      const serialized = JSON.stringify(value, (_, v) =>
        typeof v === 'number' ? Math.round(v * 1e5) : v,
      );
      for (const c of serialized) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
      return hash >>> 0;
    };
    const wide = townPlan(false),
      compact = townPlan(true);
    expect(wide.homes).toEqual(compact.homes);
    expect(wide.decks).toEqual(compact.decks);
    expect(wide.piles).toEqual(compact.piles);
    expect(wide.homes).toHaveLength(118);
    expect(
      fingerprint(wide.homes.map((h) => [h.x, h.z, h.angle, h.ignition, h.delay, !!h.hall])),
    ).toBe(1258464169);
    expect(fingerprint(wide.decks.slice(0, 271))).toBe(3094006284);
    expect(fingerprint(wide.piles.slice(0, 564))).toBe(809810049);
    expect(fingerprint(wide.fragments)).toBe(803251273);
    expect(fingerprint(compact.fragments)).toBe(1415560938);
    expect(wide.homes.filter((h) => h.form === 'merchant')).toHaveLength(43);
    expect(wide.homes.filter((h) => h.form === 'storehouse')).toHaveLength(33);
    expect(wide.homes.filter((h) => h.form === 'dwelling')).toHaveLength(41);
    expect(wide.decks).toHaveLength(288);
    expect(wide.piles).toHaveLength(588);
    for (const h of wide.homes) {
      expect(h.y - h.h / 2).toBeCloseTo(3.5);
      for (const u of [-0.43, 0.43])
        for (const v of [-0.43, 0.43]) {
          const x = h.x + u * h.w * Math.cos(h.angle) + v * h.d * Math.sin(h.angle);
          const z = h.z - u * h.w * Math.sin(h.angle) + v * h.d * Math.cos(h.angle);
          expect(
            wide.decks.some((d) => {
              const dx = x - d.x,
                dz = z - d.z;
              return (
                Math.abs(dx * Math.cos(d.angle) - dz * Math.sin(d.angle)) <= d.w / 2 &&
                Math.abs(dx * Math.sin(d.angle) + dz * Math.cos(d.angle)) <= d.d / 2
              );
            }),
          ).toBe(true);
        }
    }
    // New support poles never intrude into the central harbour basin or the
    // outer escape-boat lanes. The exact pre-existing boat path is untouched.
    for (const p of wide.piles.slice(564)) {
      expect(Math.hypot(p.x, p.z)).toBeGreaterThan(32);
      expect(Math.abs(p.z) + p.d / 2).toBeLessThan(133);
    }
  });

  it('bounds instanced geometry and deterministic collapse on both budgets', () => {
    for (const compact of [false, true]) {
      const town = createSmaugTown(compact);
      const meshes = town.root.children.filter(
        (m): m is InstancedMesh => m instanceof InstancedMesh,
      );
      expect(meshes).toHaveLength(11);
      const triangles = meshes.reduce(
        (sum, m) =>
          sum +
          ((m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3) * m.count,
        0,
      );
      expect(triangles).toBeLessThanOrEqual(compact ? 40000 : 45000);
      for (const phase of [0.19, 0.43, 0.69, 0.76]) {
        town.update(phase, phase * 12);
        for (const m of meshes) expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      }
      town.dispose();
    }
  });

  it('samples the impact wake densely without spending the compact budget on distant water', () => {
    for (const compact of [false, true]) {
      const surface = lakeSurfaceGeometry(compact),
        position = surface.getAttribute('position');
      let nearby = 0;
      for (let i = 0; i < position.count; i++) {
        if (
          Math.abs(position.getX(i) - LAKE_IMPACT[0]) < 24 &&
          Math.abs(position.getZ(i) - LAKE_IMPACT[1]) < 24
        )
          nearby++;
      }
      expect(nearby).toBeGreaterThan(10);
      expect(surface.index!.count / 3).toBeLessThan(compact ? 30000 : 60000);
      expect(position.count).toBeGreaterThan(6000);
      surface.dispose();
    }
  });

  it('puts the western bridge landing on land while preserving the open bay and rocky cape', () => {
    expect(terrainHeight(-282, -2)).toBeGreaterThan(0);
    expect(terrainHeight(-150, -2)).toBeLessThan(0);
    expect(terrainHeight(0, 0)).toBeLessThan(0);
    expect(shoreline(-166)).toBeGreaterThan(shoreline(70) + 15);
    expect(
      townPlan(true).decks.some((t) => t.x - t.w / 2 <= shoreline(-2) && Math.abs(t.z + 2) < 4),
    ).toBe(true);
  });

  it('uses actual moving timber geometry and restores bit-identical pose on reverse scrub', () => {
    const town = createSmaugTown(true);
    const meshes = town.root.children.filter((c): c is InstancedMesh => c instanceof InstancedMesh);
    town.update(0.3, 7.8);
    const original = meshes.map((m) => Array.from(m.instanceMatrix.array));
    town.update(0.69, 17.94);
    expect(Array.from(meshes[0].instanceMatrix.array)).not.toEqual(original[0]);
    expect(Array.from(meshes[1].instanceMatrix.array)).not.toEqual(original[1]);
    town.update(0.3, 7.8);
    expect(meshes.map((m) => Array.from(m.instanceMatrix.array))).toEqual(original);
    town.dispose();
    expect(town.root.children).toHaveLength(0);
  });

  it('flies, directs two flame passes, falls across the old site and sinks', () => {
    expect(dragonPosition(0.19).y).toBeGreaterThan(80);
    expect(breathAt(0.31)).toBeGreaterThan(0.8);
    expect(breathAt(0.43)).toBeGreaterThan(0.8);
    expect(breathAt(0.54)).toBe(0);
    const at = dragonPosition(0.614);
    expect(at.x).toBeCloseTo(LAKE_IMPACT[0]);
    expect(at.z).toBeCloseTo(LAKE_IMPACT[1]);
    expect(dragonPosition(0.65).y).toBeLessThan(0);
    const dragon = createSmaugDragon(true);
    dragon.update(0.43, 10);
    expect(dragon.root.visible).toBe(true);
    dragon.update(0.68, 16);
    expect(dragon.root.visible).toBe(false);
    dragon.dispose();
    expect(dragon.root.children).toHaveLength(0);
  });

  it('retreats by boats beyond the town without crossing the central pool', () => {
    for (let i = 0; i < 12; i++) {
      const start = retreatingBoat(i, 0.19),
        end = retreatingBoat(i, 0.76);
      expect(end.x).toBeLessThan(start.x);
      expect(Math.abs(retreatingBoat(i, 0.43).z)).toBeGreaterThan(133);
      expect(retreatingBoat(i, 0.43)).toEqual(retreatingBoat(i, 0.43));
    }
  });

  it('keeps every yawed evacuation hull clear of the irregular western cape throughout the shot', () => {
    let smallestClearance = Infinity;
    for (let i = 0; i < 16; i++) {
      for (let tick = 18; tick <= 80; tick++) {
        const boat = retreatingBoat(i, tick / 100);
        const cos = Math.cos(boat.angle);
        const sin = Math.sin(boat.angle);
        // Sample a conservative rectangle containing the entire boat outline,
        // with more samples than the actual positioning constraint uses.
        for (let u = -8; u <= 8; u++)
          for (let v = -8; v <= 8; v++) {
            const dx = (u / 8) * boat.size * 0.215;
            const dz = (v / 8) * boat.size * 0.5;
            const x = boat.x + cos * dx + sin * dz;
            const z = boat.z - sin * dx + cos * dz;
            smallestClearance = Math.min(smallestClearance, x - shoreline(z));
          }
      }
    }
    expect(smallestClearance).toBeGreaterThan(2.3);
  });

  it('maps lake-bed shading and wet coverage to the actual bank in both water meshes', () => {
    // This real land hollow was visibly filled by the old infinite water
    // plane despite being disconnected and 98 units west of the bank.
    expect(terrainHeight(-370, -60)).toBeLessThan(-5);
    expect(-370 - shoreline(-60)).toBeLessThan(-90);
    const material = lakeSurfaceMaterial();
    expect(material.fragmentShader).toContain('if(vShoreDistance<0.) discard;');
    expect(material.fragmentShader).toContain('exp(-pow(vShoreDistance/40.,2.))');
    material.dispose();
    for (const compact of [false, true]) {
      const geometry = lakeSurfaceGeometry(compact);
      const position = geometry.getAttribute('position');
      const shoreDistance = geometry.getAttribute('shoreDistance');
      expect(shoreDistance.count).toBe(position.count);
      for (let i = 0; i < position.count; i += 13) {
        expect(shoreDistance.getX(i)).toBeCloseTo(
          position.getX(i) - shoreline(position.getZ(i)),
          3,
        );
      }
      geometry.dispose();
    }
  });

  it('grades the night sky and reflected lake in the local renderer and shares the scene fog', () => {
    const env = createSmaugEnvironment(true);
    try {
      const sky = (env.root.children[0] as Mesh).material as ShaderMaterial;
      const water = (env.root.children[1] as Mesh).material as ShaderMaterial;
      for (const material of [sky, water]) {
        expect(material.toneMapped).toBe(true);
        expect(material.fragmentShader).toContain('mix(1.18,1.,smoothstep(.045,.22,radiance))');
        expect(material.fragmentShader.indexOf('#include <tonemapping_fragment>')).toBeGreaterThan(
          0,
        );
        expect(material.fragmentShader.indexOf('#include <tonemapping_fragment>')).toBeLessThan(
          material.fragmentShader.indexOf('#include <colorspace_fragment>'),
        );
      }
      // Fog depth must use the displaced surface, exactly as solid terrain.
      expect(water.fog).toBe(true);
      expect(water.uniforms['fogColor']).toBeDefined();
      expect(water.uniforms['fogDensity']).toBeDefined();
      expect(water.vertexShader).toContain('vec4 mvPosition=modelViewMatrix*vec4(p,1.);');
      expect(water.vertexShader).toContain('#include <fog_vertex>');
      expect(water.fragmentShader).toContain('#include <fog_fragment>');
      expect(water.fragmentShader).not.toContain('distanceToEye*.00023');
      const independent = lakeSurfaceMaterial();
      expect(independent.uniforms['fogColor']).not.toBe(water.uniforms['fogColor']);
      independent.dispose();
    } finally {
      env.dispose();
    }
  });

  it('frames the town and the impact point in landscape and portrait', () => {
    for (const aspect of [1200 / 700, 480 / 800])
      for (const phase of [0.19, 0.31, 0.43, 0.55, 0.61, 0.68, 0.76]) {
        const shot = smaugShot(phase, aspect),
          camera = new PerspectiveCamera(shot.fov, aspect, 1, 6800);
        camera.position.set(...shot.position);
        camera.lookAt(...shot.target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        for (const point of [
          [0, 6, 0],
          [LAKE_IMPACT[0], 0, LAKE_IMPACT[1]],
        ] as const) {
          const projected = new Vector3(...point).project(camera);
          expect(Math.abs(projected.x)).toBeLessThan(1);
          expect(Math.abs(projected.y)).toBeLessThan(1);
        }
      }
  });
});
