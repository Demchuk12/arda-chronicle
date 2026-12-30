import { describe, expect, it } from 'vitest';
import { Mesh, ShaderMaterial } from 'three';
import { createBathymetry } from './bathymetry';
import { NUMENOR_DOWNFALL_CHECKPOINTS } from './timing';
import { numenorHeight, numenorSubsidence } from './island';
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

  it.each([true, false])(
    'breaks the coherent crest behind Meneltarma and washes over the entire sunk island (%s compact)',
    (compact) => {
      const bath = createBathymetry(compact, numenorHeight, true);
      const ocean = createNumenorOcean(compact, numenorHeight, numenorSubsidence);
      const prior = (x: number, z: number, phase: number) =>
        numenorWaterHeight(x, z, phase, phase * 15, bath.groundAt(x, z, numenorSubsidence(phase)));
      const actual = (x: number, z: number, phase: number) =>
        ocean.surfaceHeight(x, z, phase, phase * 15);
      const phase = 0.48;
      // The original west-to-east crest is intact windward and on the open
      // flank; in the real capital valley Meneltarma is still above the sea.
      expect(ocean.shelterAt(180, -20, phase)).toBeGreaterThan(0.95);
      expect(ocean.shelterAt(-100, 0, phase)).toBe(0);
      expect(ocean.shelterAt(180, -200, phase)).toBe(0);
      expect(actual(-100, 0, phase)).toBe(prior(-100, 0, phase));
      expect(actual(180, -200, phase)).toBe(prior(180, -200, phase));
      expect(prior(180, -20, phase) - actual(180, -20, phase)).toBeGreaterThan(30);
      // The reduced crest doesn't halt the catastrophe: sea already floods
      // the low terraces, then waves regain full travel as land is submerged.
      expect(actual(180, -20, phase)).toBeGreaterThan(
        bath.groundAt(180, -20, numenorSubsidence(phase)),
      );
      expect(ocean.shelterAt(180, -20, 0.55)).toBeLessThan(0.5);
      expect(ocean.shelterAt(180, -20, 0.64)).toBe(0);
      expect(actual(180, -20, 0.64)).toBe(prior(180, -20, 0.64));
      for (const submerged of [0.72, 0.8]) {
        for (let x = -600; x <= 600; x += 40) {
          for (let z = -600; z <= 600; z += 40) {
            expect(ocean.shelterAt(x, z, submerged)).toBe(0);
            expect(actual(x, z, submerged)).toBe(prior(x, z, submerged));
            expect(
              actual(x, z, submerged) - bath.groundAt(x, z, numenorSubsidence(submerged)),
            ).toBeGreaterThan(25);
          }
        }
      }
      const original = actual(180, -20, phase);
      ocean.update(0.8, 12);
      ocean.update(phase, phase * 15);
      expect(actual(180, -20, phase)).toBe(original);
      ocean.dispose();
      bath.texture.dispose();
    },
  );
  it.each([true, false])(
    'preserves meaningful physical changes at the visible Downfall checkpoints (%s compact)',
    (compact) => {
      const bath = createBathymetry(compact, numenorHeight, true);
      const ocean = createNumenorOcean(compact, numenorHeight, numenorSubsidence);
      const [intact, approach, westernImpact, capitalFlood, lastRidge, submerged, aftermath] =
        NUMENOR_DOWNFALL_CHECKPOINTS;
      const clearance = (x: number, z: number, phase: number) =>
        ocean.surfaceHeight(x, z, phase, phase * 15) -
        bath.groundAt(x, z, numenorSubsidence(phase));
      const wetFraction = (phase: number, westernOnly = false) => {
        let wet = 0;
        let original = 0;
        for (let x = -600; x <= (westernOnly ? -120 : 600); x += 20)
          for (let z = -600; z <= 600; z += 20) {
            if (numenorHeight(x, z) <= 2) continue;
            original++;
            if (clearance(x, z, phase) > 0) wet++;
          }
        return wet / original;
      };

      expect(wetFraction(intact)).toBe(0);
      expect(numenorTrainFront(0, approach, NUMENOR_TRAINS[0])).toBeLessThan(-600);
      expect(wetFraction(approach, true)).toBeLessThan(0.05);
      expect(wetFraction(westernImpact, true)).toBeGreaterThan(0.3);
      expect(wetFraction(capitalFlood)).toBeGreaterThan(0.45);
      expect(clearance(180, -20, capitalFlood)).toBeGreaterThan(5);
      expect(clearance(390, 70, capitalFlood)).toBeGreaterThan(25);
      expect(wetFraction(lastRidge)).toBeGreaterThan(0.9);
      expect(clearance(0, 0, lastRidge)).toBeLessThan(-20);
      expect(wetFraction(submerged)).toBe(1);
      expect(clearance(0, 0, submerged)).toBeGreaterThan(25);
      expect(clearance(0, 0, aftermath)).toBeGreaterThan(45);
      expect(numenorSubsidence(aftermath)).toBeCloseTo(-204);
      ocean.dispose();
      bath.texture.dispose();
    },
  );
  it('updates the coastline and disposes all resources exactly once', () => {
    const ocean = createNumenorOcean(
      true,
      (x, z) => 100 - Math.hypot(x, z) / 5,
      (p) => -p * 180,
    );
    const mesh = ocean.root.children[0] as Mesh;
    const material = mesh.material as ShaderMaterial;
    const detail = material.uniforms['waterDetailMap'].value;
    expect(ocean.root.children).toHaveLength(1);
    expect(detail.image.width).toBe(256);
    expect(detail.image.height).toBe(256);
    expect(material.fragmentShader).toContain('waterFresnel');
    expect(material.fragmentShader).toContain('waterWindSlope');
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
      material.uniforms['waterDetailMap'].value,
    ])
      resource.addEventListener('dispose', () => released++);
    ocean.dispose();
    ocean.dispose();
    expect(released).toBe(5);
    expect(ocean.root.children).toHaveLength(0);
  });
});
