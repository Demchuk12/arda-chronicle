import { describe, expect, it } from 'vitest';
import { Mesh, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import {
  createLampsEnvironment,
  lampDamageProgress,
  lampLocalDamage,
  LAMP_RUPTURE_SETTLING_WIDTH,
  lampShockRadius,
  lampSiteHeight,
  lampSiteAftermathHeight,
  lampSiteHeightAt,
  LAMP_SITE_ORIGINS,
} from './environment';

describe('two local Spring of Arda lamp landscapes', () => {
  it('has stable level foundations and unobstructed inward fall corridors matching both lamps', () => {
    for (const site of [0, 1] as const) {
      const sign = site === 0 ? 1 : -1;
      for (const [x, z] of [
        [0, 0],
        [90, 0],
        [-90, 0],
        [0, 90],
        [0, -90],
      ]) {
        expect(lampSiteHeight(site, x, z)).toBeCloseTo(0, 1);
        expect(lampSiteAftermathHeight(site, x, z)).toBeCloseTo(0, 1);
      }
      for (const x of [110, 342, 492, 560, 570]) {
        expect(lampSiteHeight(site, sign * x, sign * 9)).toBeLessThan(4);
        expect(lampSiteHeight(site, sign * x, sign * 65)).toBeLessThan(4);
      }
    }
    expect(lampSiteHeight(0, 0, -1000)).toBeGreaterThan(200);
    expect(lampSiteHeight(1, 0, -1000)).toBeLessThan(100);
  });
  it('fractures regional valleys and ridges after each separate bowl impact', () => {
    expect(lampDamageProgress(0, 0.36)).toBe(0);
    expect(lampDamageProgress(0, 0.45)).toBe(1);
    expect(lampDamageProgress(1, 0.63)).toBe(0);
    expect(lampDamageProgress(1, 0.75)).toBe(1);
    for (const site of [0, 1] as const) {
      const sign = site === 0 ? 1 : -1;
      const x = sign * 492,
        z = sign * 9;
      expect(lampSiteAftermathHeight(site, x, z)).toBeLessThan(lampSiteHeight(site, x, z) - 6);
      const remote = sign * 650;
      expect(
        Math.abs(lampSiteHeightAt(site, remote, -550, 0.76) - lampSiteHeight(site, remote, -550)),
      ).toBeGreaterThan(12);
      expect(
        Math.abs(lampSiteHeightAt(site, remote, 480, 0.76) - lampSiteHeight(site, remote, 480)),
      ).toBeGreaterThan(12);
      expect(lampSiteHeightAt(site, 0, -1900, 0.76)).toBeCloseTo(lampSiteHeight(site, 0, -1900));
      expect(lampSiteHeightAt(site, x, z, 0.76)).toBeCloseTo(lampSiteAftermathHeight(site, x, z));
    }
  });
  it('starts permanent deformation at bowl contact and propagates through a finite settling band', () => {
    for (const site of [0, 1] as const) {
      const sign = site === 0 ? 1 : -1;
      const impact = site === 0 ? 0.41 : 0.68;
      const duration = site === 0 ? 0.045 : 0.12;
      const near = [492 * sign, 9 * sign] as const;
      const far = [650 * sign, 480] as const;
      const distance = Math.hypot(far[0] - near[0], far[1] - near[1]);
      const phaseForRadius = (radius: number) => impact + duration * (radius / 1800) ** (1 / 0.78);
      const before = phaseForRadius(distance - 1);
      const arriving = phaseForRadius(distance + LAMP_RUPTURE_SETTLING_WIDTH / 2);
      const after = phaseForRadius(distance + LAMP_RUPTURE_SETTLING_WIDTH + 1);
      expect(lampLocalDamage(site, ...near, impact - 0.001)).toBe(0);
      expect(lampLocalDamage(site, ...far, before)).toBe(0);
      expect(lampSiteHeightAt(site, ...far, before)).toBe(lampSiteHeight(site, ...far));
      expect(lampLocalDamage(site, ...near, before)).toBeGreaterThan(0);
      expect(lampLocalDamage(site, ...far, arriving)).toBeCloseTo(
        lampDamageProgress(site, arriving) * 0.5,
      );
      expect(lampLocalDamage(site, ...far, after)).toBeCloseTo(lampDamageProgress(site, after));
      expect(lampSiteHeightAt(site, ...far, impact + duration)).toBeCloseTo(
        lampSiteAftermathHeight(site, ...far),
      );
    }
  });
  it('roots existing plants and stones to the same local deformation field and supports reverse seeks', () => {
    const env = createLampsEnvironment(true);
    const matrix = new Matrix4();
    for (const site of [0, 1] as const) {
      const start = site === 0 ? 0.32 : 0.62;
      const impact = site === 0 ? 0.41 : 0.68;
      const moving = site === 0 ? 0.422 : 0.714;
      const group = env.root.children[site];
      const meshes: InstancedMesh[] = [];
      group.traverse((object) => {
        if (object instanceof InstancedMesh) meshes.push(object);
      });
      env.update(start, 2);
      const initial = meshes.map((mesh) => Array.from(mesh.instanceMatrix.array));
      env.update(impact - 0.001, 3);
      expect(meshes.map((mesh) => Array.from(mesh.instanceMatrix.array))).toEqual(initial);
      env.update(moving, 5);
      let moved = 0;
      let unchanged = 0;
      for (const [m, mesh] of meshes.entries()) {
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          const [x, y, z] = matrix.elements.slice(12, 15);
          const displacement = lampSiteHeightAt(site, x, z, moving) - lampSiteHeight(site, x, z);
          expect(y - initial[m][i * 16 + 13]).toBeCloseTo(displacement, 2);
          if (Math.abs(displacement) > 0.01) moved++;
          else if (lampLocalDamage(site, x, z, moving) === 0) unchanged++;
        }
      }
      expect(moved).toBeGreaterThan(20);
      expect(unchanged).toBeGreaterThan(20);
      const changed = meshes.map((mesh) => Array.from(mesh.instanceMatrix.array));
      env.update(start, 2);
      expect(meshes.map((mesh) => Array.from(mesh.instanceMatrix.array))).toEqual(initial);
      env.update(moving, 5);
      expect(meshes.map((mesh) => Array.from(mesh.instanceMatrix.array))).toEqual(changed);
    }
    env.dispose();
  });
  it('deforms a deep regional scar, not merely a painted surface mark', () => {
    for (const site of [0, 1] as const) {
      const sign = site === 0 ? 1 : -1;
      const damage = (x: number, z: number) =>
        lampSiteAftermathHeight(site, x * sign, z) - lampSiteHeight(site, x * sign, z);
      expect(damage(492, 9 * sign)).toBeLessThan(-80);
      const sampled = [];
      for (let x = 150; x < 1050; x += 75)
        for (let z = -700; z <= 700; z += 100) sampled.push(damage(x, z));
      expect(Math.min(...sampled)).toBeLessThan(-110);
      expect(Math.max(...sampled)).toBeGreaterThan(10);
      expect(sampled.filter((v) => v < -25).length).toBeGreaterThan(25);
    }
  });
  it('moves the ground shockfront hundreds of units outward without carrying it to the other site', () => {
    expect(lampShockRadius(0, 0.4)).toBe(0);
    expect(lampShockRadius(0, 0.425)).toBeGreaterThan(600);
    expect(lampShockRadius(0, 0.445)).toBeGreaterThan(1200);
    expect(lampShockRadius(1, 0.52)).toBe(0);
    expect(lampShockRadius(1, 0.73)).toBeGreaterThan(700);
  });
  it('shares one textured water map and roughens each pond only when its own pressure front arrives', () => {
    const env = createLampsEnvironment(true);
    const ponds = env.root.children.map(
      (site) => site.getObjectByName('Ancient quiet inland water') as Mesh,
    );
    const materials = ponds.map((water) => water.material as MeshStandardMaterial);
    const shaders = materials.map((material) => {
      const s = {
        uniforms: {},
        vertexShader: '#include <common>\n#include <begin_vertex>',
        fragmentShader:
          '#include <common>\n#include <color_fragment>\n#include <normal_fragment_maps>',
      } as Parameters<MeshStandardMaterial['onBeforeCompile']>[0];
      material.onBeforeCompile(s, {} as Parameters<MeshStandardMaterial['onBeforeCompile']>[1]);
      expect(s.fragmentShader).toContain('pondSlope');
      expect(s.fragmentShader).toContain('normal=normalize(normal-tx*pondSlope.x-tz*pondSlope.y)');
      return s;
    });
    const map = shaders[0].uniforms['pondWaterDetail'].value;
    expect(shaders[1].uniforms['pondWaterDetail'].value).toBe(map);
    expect(map.image.width).toBe(256);
    expect(materials.every((material) => material.metalness === 0)).toBe(true);
    for (const [site, before, after] of [
      [0, 0.29, 0.438],
      [1, 0.53, 0.76],
    ] as const) {
      env.update(before, 2);
      expect(shaders[site].uniforms['pondSurge'].value).toBe(0);
      expect(materials[site].roughness).toBeCloseTo(0.23);
      env.update(after, 5);
      expect(shaders[site].uniforms['pondSurge'].value).toBeGreaterThan(0);
      expect(materials[site].roughness).toBeGreaterThan(0.23);
      env.update(before, 2);
      expect(shaders[site].uniforms['pondSurge'].value).toBe(0);
      expect(shaders[site].uniforms['pondClock'].value).toBe(2);
    }
    let released = 0;
    map.addEventListener('dispose', () => released++);
    env.dispose();
    expect(released).toBe(1);
  });
  it('separates site transforms, only renders one at a time and applies the local terrain morph', () => {
    const env = createLampsEnvironment(true);
    expect(env.root.children).toHaveLength(2);
    const [north, south] = env.root.children;
    expect(north.position.x).toBe(LAMP_SITE_ORIGINS[0]);
    expect(south.position.x).toBe(LAMP_SITE_ORIGINS[1]);
    const ng = north.getObjectByName('Local terrain with regional impact rupture') as Mesh;
    const sg = south.getObjectByName('Local terrain with regional impact rupture') as Mesh;
    expect(ng.geometry.morphAttributes['position']).toHaveLength(1);
    env.update(0.42, 4);
    expect(north.visible).toBe(true);
    expect(south.visible).toBe(false);
    expect(ng.morphTargetInfluences?.[0]).toBeGreaterThan(0.3);
    env.update(0.52, 5);
    expect(north.visible).toBe(false);
    expect(south.visible).toBe(true);
    expect(sg.morphTargetInfluences?.[0]).toBe(0);
    env.update(0.76, 9);
    expect(sg.morphTargetInfluences?.[0]).toBe(1);
    for (const group of [north, south]) {
      let tris = 0;
      group.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const g = child.geometry;
        const size = g.index ? g.index.count / 3 : g.attributes['position'].count / 3;
        tris += size * (child instanceof InstancedMesh ? child.count : 1);
      });
      expect(tris).toBeLessThan(130_000);
    }
    env.dispose();
    expect(env.root.children).toHaveLength(0);
  });
});
