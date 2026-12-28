import { describe, expect, it } from 'vitest';
import { Mesh, ShaderMaterial } from 'three';
import { createRiseOcean, riseWaterHeight } from './ocean';

describe('Emergence ocean', () => {
  it('spreads bounded disturbance outward and settles rather than attacking the land', () => {
    const peak = (phase: number) => {
      let r = 0;
      for (let x = 0; x <= 1300; x += 10)
        if (riseWaterHeight(x, 0, phase, 2) > riseWaterHeight(r, 0, phase, 2)) r = x;
      return r;
    };
    expect(peak(0.4)).toBeLessThan(peak(0.62));
    expect(Math.abs(riseWaterHeight(0, 0, 0.24, 1))).toBeLessThan(2);
    expect(Math.abs(riseWaterHeight(0, 0, 0.78, 7))).toBeLessThan(2);
    for (let phase = 0.25; phase <= 0.8; phase += 0.03)
      for (let x = -1000; x < 1000; x += 100)
        expect(Math.abs(riseWaterHeight(x, 70, phase, 3))).toBeLessThan(17);
  });
  it('uses submerged terrain and disposes the single bounded water mesh', () => {
    const ocean = createRiseOcean(
      true,
      () => 40,
      (phase) => -185 * (1 - phase),
    );
    const mesh = ocean.root.children[0] as Mesh;
    const material = mesh.material as ShaderMaterial;
    expect(mesh.geometry.index!.count / 3).toBeLessThan(65000);
    ocean.update(0.52, 6);
    expect(material.uniforms['offset'].value).toBeCloseTo(-88.8);
    let dispose = 0;
    for (const asset of [
      mesh.geometry,
      material,
      material.uniforms['shoreMap'].value,
      material.uniforms['noiseMap'].value,
    ])
      asset.addEventListener('dispose', () => dispose++);
    ocean.dispose();
    ocean.dispose();
    expect(dispose).toBe(4);
    expect(ocean.root.children.length).toBe(0);
  });
});
