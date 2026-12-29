import { describe, expect, it } from 'vitest';
import { Mesh, ShaderMaterial } from 'three';
import {
  createNumenorOcean,
  numenorWaterHeight,
  NUMENOR_TRAINS,
  numenorTrainFront,
  numenorTrainAmplitude,
} from './ocean';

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

  it('varies crest amplitude and curved fronts while all three travel coherently', () => {
    for (const train of NUMENOR_TRAINS) {
      const z = [-530, -270, -65, 80, 275, 530];
      const amplitudes = z.map((v) => numenorTrainAmplitude(v, train));
      expect(Math.max(...amplitudes) - Math.min(...amplitudes)).toBeGreaterThan(0.07);
      expect(amplitudes.every((a) => a > 0.7 && a < 1.2)).toBe(true);
      for (const v of z) {
        const begin = numenorTrainFront(v, train.start, train);
        const middle = numenorTrainFront(v, (train.start + train.end) / 2, train);
        const end = numenorTrainFront(v, train.end, train);
        expect(begin < middle && middle < end).toBe(true);
        expect(end - begin).toBeCloseTo(train.to - train.from);
      }
    }
  });

  it('refracts and increases a shallow-water crest while retaining a calm deep sea', () => {
    const peak = (ground: number) => {
      let x = -1000;
      const phase = 0.52,
        time = 5;
      for (let sample = -1000; sample <= 1000; sample += 2)
        if (
          numenorWaterHeight(sample, 0, phase, time, ground) >
          numenorWaterHeight(x, 0, phase, time, ground)
        )
          x = sample;
      return { x, y: numenorWaterHeight(x, 0, phase, time, ground) };
    };
    const ocean = peak(-180),
      shoal = peak(-6);
    expect(ocean.x - shoal.x).toBeGreaterThan(25);
    expect(shoal.y - ocean.y).toBeGreaterThan(6);
    expect(peak(90)).toEqual(ocean);
    expect(numenorWaterHeight(200, 100, 0.23, 5, -6)).toBe(
      numenorWaterHeight(200, 100, 0.23, 5, -180),
    );

    const surface = createNumenorOcean(
      true,
      () => -7,
      (phase) => (phase > 0.65 ? -190 : 0),
    );
    expect(surface.crestShift(200, 100, 0.52)).toBeGreaterThan(46);
    expect(surface.crestShift(200, 100, 0.72)).toBe(0);
    expect(surface.crestShift(900, 100, 0.52)).toBe(0);
    expect(surface.surfaceHeight(400, 0, 0.52, 5)).not.toBe(numenorWaterHeight(400, 0, 0.52, 5));
    expect(surface.surfaceHeight(400, 0, 0.72, 5)).toBe(numenorWaterHeight(400, 0, 0.72, 5));
    surface.dispose();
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
