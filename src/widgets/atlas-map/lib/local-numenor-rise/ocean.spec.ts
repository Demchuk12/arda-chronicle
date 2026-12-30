import { describe, expect, it } from 'vitest';
import { Mesh, ShaderMaterial } from 'three';
import { islandRiseOffset } from './island';
import { createRiseOcean, riseWaterHeight, emergencePush, emergenceSpeed } from './ocean';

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
  it('pushes water off the emerging rock according to the rate of uplift, then settles', () => {
    expect(emergenceSpeed(0.2, islandRiseOffset)).toBe(0);
    expect(emergenceSpeed(0.43, islandRiseOffset)).toBeGreaterThan(0.4);
    expect(emergenceSpeed(0.75, islandRiseOffset)).toBe(0);
    expect(emergencePush(-90, 1)).toBe(0);
    expect(emergencePush(-10, 1)).toBe(8);
    expect(emergencePush(30, 1)).toBe(0);
    expect(emergencePush(-10, 0)).toBe(0);
    const p = 0.43;
    // A shelf crossing the active shoreline raises the actual surface; the
    // same formation in deep ocean has only the travelling disturbance.
    const shallow = createRiseOcean(true, () => -10 - islandRiseOffset(p), islandRiseOffset);
    const deep = createRiseOcean(true, () => -80, islandRiseOffset);
    const water = shallow.surfaceHeight(100, 20, p, 5);
    expect(water - deep.surfaceHeight(100, 20, p, 5)).toBeGreaterThan(3);
    shallow.update(p, 5);
    const material = (shallow.root.children[0] as Mesh).material as ShaderMaterial;
    expect(material.uniforms['uplift'].value).toBeCloseTo(emergenceSpeed(p, islandRiseOffset), 8);
    shallow.update(0.75, 8);
    expect(material.uniforms['uplift'].value).toBe(0);
    shallow.update(p, 5);
    expect(shallow.surfaceHeight(100, 20, p, 5)).toBe(water);
    shallow.dispose();
    deep.dispose();
  });

  it('uses submerged terrain and disposes the single bounded water mesh', () => {
    const ocean = createRiseOcean(
      true,
      () => 40,
      (phase) => -185 * (1 - phase),
    );
    const mesh = ocean.root.children[0] as Mesh;
    const material = mesh.material as ShaderMaterial;
    const detail = material.uniforms['waterDetailMap'].value;
    expect(ocean.root.children).toHaveLength(1);
    expect(detail.image.width).toBe(256);
    expect(detail.image.height).toBe(256);
    expect(material.fragmentShader).toContain('waterFresnel');
    expect(material.fragmentShader).toContain('waterWindSlope');
    expect(mesh.geometry.index!.count / 3).toBeLessThan(65000);
    ocean.update(0.52, 6);
    expect(material.uniforms['offset'].value).toBeCloseTo(-88.8);
    let dispose = 0;
    for (const asset of [
      mesh.geometry,
      material,
      material.uniforms['shoreMap'].value,
      material.uniforms['noiseMap'].value,
      material.uniforms['waterDetailMap'].value,
    ])
      asset.addEventListener('dispose', () => dispose++);
    ocean.dispose();
    ocean.dispose();
    expect(dispose).toBe(5);
    expect(ocean.root.children.length).toBe(0);
  });
});
