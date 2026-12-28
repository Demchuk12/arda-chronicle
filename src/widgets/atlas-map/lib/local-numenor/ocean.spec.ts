import { describe, expect, it } from 'vitest';
import { Mesh, ShaderMaterial } from 'three';
import { createNumenorOcean, numenorWaterHeight } from './ocean';

describe('Númenor local ocean', () => {
  it('starts with calm water, then transports multiple swells from west to east', () => {
    for (const x of [-600, -300, 0, 300, 600]) {
      expect(Math.abs(numenorWaterHeight(x, 0, 0.23, 0))).toBeLessThan(2);
    }
    function peak(phase: number) {
      let x = -1000;
      for (let sample = -1000; sample <= 1000; sample += 10) {
        if (numenorWaterHeight(sample, 0, phase, 5) > numenorWaterHeight(x, 0, phase, 5))
          x = sample;
      }
      return x;
    }
    expect(peak(0.37)).toBeLessThan(-500);
    expect(peak(0.52)).toBeGreaterThan(0);
    expect(peak(0.64)).toBeGreaterThan(400);
    expect(numenorWaterHeight(0, 0, 0.5, 4)).toBe(numenorWaterHeight(0, 0, 0.5, 4));
    expect(Math.abs(numenorWaterHeight(0, 0, 0.78, 10))).toBeLessThan(9);
  });

  it('updates the coastline and disposes all resources exactly once', () => {
    const ocean = createNumenorOcean(
      true,
      (x, z) => 100 - Math.hypot(x, z) / 5,
      (p) => -p * 180,
    );
    const mesh = ocean.root.children[0] as Mesh;
    const material = mesh.material as ShaderMaterial;
    expect(mesh.geometry.index!.count / 3).toBeLessThan(100000);
    ocean.update(0.55, 4.2);
    expect(material.uniforms['phase'].value).toBe(0.55);
    expect(material.uniforms['subsidence'].value).toBeCloseTo(-99);
    let released = 0;
    for (const resource of [
      mesh.geometry,
      material,
      material.uniforms['shoreMap'].value,
      material.uniforms['noiseMap'].value,
    ])
      resource.addEventListener('dispose', () => released++);
    ocean.dispose();
    ocean.dispose();
    expect(released).toBe(4);
    expect(ocean.root.children).toHaveLength(0);
  });
});
