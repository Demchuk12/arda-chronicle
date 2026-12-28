import { InstancedBufferGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createRiseAtmosphere, riseShoreProfile, riseShoreRadius, riseWeather } from './atmosphere';

describe('Founding Númenor atmosphere', () => {
  it('opens in calm sea mist, reveals the coast as it rises and clears without a storm', () => {
    expect(riseWeather(0.24)).toEqual({ clear: 0, mist: 1, emergence: 0 });
    expect(riseWeather(0.46).emergence).toBeGreaterThan(0);
    expect(riseWeather(0.46).clear).toBeGreaterThan(0);
    expect(riseWeather(0.78)).toEqual({ clear: 1, mist: 0, emergence: 0 });
  });

  it('finds the actual outward-moving shore of a lifting terrain profile', () => {
    const profile = riseShoreProfile((x, z) => 150 - Math.hypot(x, z) * 0.25, Math.PI / 4);
    expect(riseShoreRadius(profile, -170)).toBeUndefined();
    expect(riseShoreRadius(profile, -100)).toBeCloseTo(200);
    expect(riseShoreRadius(profile, -50)).toBeCloseTo(400);
    expect(riseShoreRadius(profile, 0)).toBeCloseTo(600);
    // Separate emerged ridge beyond an unraised saddle. The outermost
    // actual land/water crossing is used instead of a fixed circular shore.
    const ridged = [
      { radius: 0, height: 150 },
      { radius: 100, height: 30 },
      { radius: 200, height: 100 },
      { radius: 300, height: 10 },
    ];
    expect(riseShoreRadius(ridged, -55)).toBeCloseTo(250);
  });

  it('bounds compact mist and returns to the same state after a backward seek', () => {
    const height = (x: number, z: number) => 155 - Math.hypot(x, z) * 0.25;
    const offset = (p: number) => -180 + 180 * Math.max(0, Math.min(1, (p - 0.3) / 0.38));
    const stage = createRiseAtmosphere(true, height, offset);
    const mist = stage.root.getObjectByName(
      'Opening sea mist and moving wet coastline wisps',
    ) as Mesh<InstancedBufferGeometry>;
    const sky = stage.root.getObjectByName('Warm layered maritime cloud sky');
    const camera = new PerspectiveCamera();
    camera.position.set(850, 380, 1100);
    stage.update(0.24, 3, camera);
    expect(mist.geometry.instanceCount).toBeGreaterThan(0);
    expect(mist.geometry.instanceCount).toBeLessThanOrEqual(10);
    expect(sky?.position.distanceTo(new Vector3(850, 380, 1100))).toBeCloseTo(0);
    stage.update(0.48, 6, camera);
    expect(mist.geometry.instanceCount).toBeGreaterThan(0);
    expect(mist.geometry.instanceCount).toBeLessThanOrEqual(29);
    const body = mist.geometry.getAttribute('body');
    for (let i = 0; i < mist.geometry.instanceCount; i++) expect(body.getY(i)).toBeGreaterThan(0);
    const before = Array.from(body.array).slice(0, mist.geometry.instanceCount * 4);
    stage.update(0.78, 9, camera);
    expect(mist.geometry.instanceCount).toBe(0);
    stage.update(0.48, 6, camera);
    expect(Array.from(body.array).slice(0, mist.geometry.instanceCount * 4)).toEqual(before);
    stage.dispose();
    expect(stage.root.children).toHaveLength(0);
  });
});
