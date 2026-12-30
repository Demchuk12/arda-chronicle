import { describe, expect, it } from 'vitest';
import { DataTexture, InstancedMesh, Mesh, MeshStandardMaterial } from 'three';
import { createValinorCity } from './local-trees/city';
import { createValinorTrees } from './local-trees/trees';
import { createMordorTower } from './local-mordor/tower';
import { createSmaugTown } from './local-smaug/town';
import { createArmies } from './local-five-armies/armies';
import { createLandmarks } from './local-five-armies/landmarks';

function shader(material: MeshStandardMaterial) {
  const shader = {
    vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
    fragmentShader: [
      '#include <common>',
      '#include <color_fragment>',
      '#include <roughnessmap_fragment>',
      '#include <metalnessmap_fragment>',
      '#include <normal_fragment_maps>',
      '#include <emissivemap_fragment>',
    ].join('\n'),
    uniforms: {},
  } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, undefined as never);
  return shader;
}

describe('local object materials', () => {
  it('shares one material tile for Valimar stone and metal and keeps the tree wounds in the original animation', () => {
    const city = createValinorCity(true, () => 0);
    const stone = city.root.getObjectByName('valimar-halls-stone') as Mesh;
    const metal = city.root.getObjectByName('valimar-halls-metal') as Mesh;
    const a = shader(stone.material as MeshStandardMaterial);
    const b = shader(metal.material as MeshStandardMaterial);
    const detail = a.uniforms['cinematicMaterialMap'].value as DataTexture;
    expect(b.uniforms['cinematicMaterialMap'].value).toBe(detail);
    expect(a.fragmentShader).toContain('float materialKind=1.0');
    expect(b.fragmentShader).toContain('float materialKind=4.0');
    let released = 0;
    detail.addEventListener('dispose', () => released++);
    city.dispose();
    city.dispose();
    expect(released).toBe(1);

    const trees = createValinorTrees(true, () => 32);
    const bark = trees.root.children[0].children.find(
      (o): o is Mesh => o instanceof Mesh && !(o instanceof InstancedMesh),
    )!;
    const trunk = shader(bark.material as MeshStandardMaterial);
    expect(trunk.vertexShader).toContain('transformed=boughSag');
    expect(trunk.fragmentShader).toContain('float barkHeight');
    expect(trunk.fragmentShader).toContain('normal=barkNormal');
    expect(trunk.fragmentShader).toContain('sap*wounded(vBark)');
    trees.dispose();
  });

  it('labels rigid Mordor fragments with stone, bedrock, iron and emissive apertures without restarting their original coordinates', () => {
    const tower = createMordorTower(true);
    const materialKinds = new Set<number>();
    const meshes = tower.root.children.filter(
      (o): o is Mesh => o instanceof Mesh && !(o instanceof InstancedMesh),
    );
    for (const mesh of meshes) {
      const kinds = mesh.geometry.getAttribute('masonryKind');
      expect(kinds.count).toBe(mesh.geometry.getAttribute('position').count);
      for (const kind of kinds.array) materialKinds.add(kind);
    }
    expect([...materialKinds].sort()).toEqual([0, 1, 2, 3]);
    const material = shader(meshes[0].material as MeshStandardMaterial);
    expect(material.fragmentShader).toContain('float mortar=max(seamX*.75,seamY)*ashlar');
    expect(material.fragmentShader).toContain('metalnessFactor=mix(.02,.58');
    expect(material.fragmentShader).toContain('normal=masonryNormal');
    expect(material.fragmentShader).toContain('totalEmissiveRadiance+=');
    const detail = material.uniforms['masonryDetail'].value as DataTexture;
    let released = 0;
    detail.addEventListener('dispose', () => released++);
    const original = Array.from(meshes[0].geometry.getAttribute('masonryKind').array);
    tower.update(0.7, 8);
    expect(Array.from(meshes[0].geometry.getAttribute('masonryKind').array)).toEqual(original);
    tower.dispose();
    expect(released).toBe(1);
  });

  it('distinguishes Lake-town resting timber, shingle, cylindrical pile and stone chimney surfaces', () => {
    const town = createSmaugTown(true);
    const meshes = town.root.children as InstancedMesh[];
    const [deck, pile, walls, roof, chimney] = meshes.map(
      (o) => o.material as MeshStandardMaterial,
    );
    expect(walls).toBe(deck);
    expect(deck.map).toBe(deck.bumpMap);
    expect(roof.map).toBe(roof.bumpMap);
    expect(deck.map).not.toBe(roof.map);
    expect((deck.map as DataTexture).image.width).toBe(128);
    expect((roof.map as DataTexture).image.width).toBe(256);
    const pixels = (deck.map as DataTexture).image.data as Uint8Array;
    const average = (rows: number[]) =>
      rows.reduce((sum, y) => {
        for (let x = 0; x < 128; x++) sum += pixels[(y * 128 + x) * 4];
        return sum;
      }, 0) /
      (128 * rows.length);
    expect(average([0, 15, 16, 31])).toBeLessThan(average([6, 7, 22, 23]) - 20);
    const wet = shader(pile);
    const soot = shader(chimney);
    expect(wet.fragmentShader).toContain('float materialKind=3.0');
    expect(soot.fragmentShader).toContain('float materialKind=1.0');
    const detail = wet.uniforms['cinematicMaterialMap'].value as DataTexture;
    expect(soot.uniforms['cinematicMaterialMap'].value).toBe(detail);
    let released = 0;
    detail.addEventListener('dispose', () => released++);
    town.dispose();
    expect(released).toBe(1);
  });

  it('keeps the existing articulated ranks while distinguishing textile and forged surfaces, and shares one stone tile across gate and ruins', () => {
    const army = createArmies(true, () => 8);
    const rank = army.root.children[0] as InstancedMesh;
    const flags = army.root.children[1] as InstancedMesh;
    const kinds = rank.geometry.getAttribute('surfaceKind');
    expect(kinds.count).toBe(rank.geometry.getAttribute('position').count);
    expect([...new Set(kinds.array)].sort()).toEqual([0, 3, 4, 5]);
    const banner = flags.geometry.getAttribute('surfaceKind');
    expect([...new Set(banner.array)].sort()).toEqual([3, 5]);
    const material = shader(rank.material as MeshStandardMaterial);
    const flagShader = shader(flags.material as MeshStandardMaterial);
    expect(material.vertexShader).toContain('gaitClock');
    expect(material.vertexShader).toContain('vSurfaceKind=surfaceKind');
    expect(material.fragmentShader).toContain('textureMetalness');
    expect(flagShader.uniforms['cinematicMaterialMap'].value).toBe(
      material.uniforms['cinematicMaterialMap'].value,
    );
    army.dispose();

    const landmarks = createLandmarks(() => 8, true);
    const walls = landmarks.root.children[0] as Mesh;
    const gate = landmarks.root.children[1] as Mesh;
    const wallShader = shader(walls.material as MeshStandardMaterial);
    const gateShader = shader(gate.material as MeshStandardMaterial);
    expect(wallShader.uniforms['cinematicMaterialMap'].value).toBe(
      gateShader.uniforms['cinematicMaterialMap'].value,
    );
    expect(gateShader.fragmentShader).toContain('float mineral=');
    expect(gateShader.fragmentShader).not.toContain('float stagger=');
    landmarks.dispose();
  });
});
