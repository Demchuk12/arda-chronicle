import {
  HemisphereLight,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  PointLight,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';
import { createValinorAtmosphere, valinorLight } from './atmosphere';

describe('Mingling and darkening of the Light', () => {
  it('starts with both Trees shining, drains their light at distinct intervals, and stays dark', () => {
    expect(valinorLight(0.24)).toEqual({ silver: 1, gold: 1, shadow: 0, darkness: 0 });
    expect(valinorLight(0.36).silver).toBe(1);
    expect(valinorLight(0.36).shadow).toBeGreaterThan(0);
    expect(valinorLight(0.4).silver).toBeLessThan(1);
    expect(valinorLight(0.4).gold).toBe(1);
    expect(valinorLight(0.55).silver).toBeLessThan(valinorLight(0.55).gold);
    expect(valinorLight(0.64).silver).toBe(0);
    expect(valinorLight(0.64).gold).toBeGreaterThan(0);
    expect(valinorLight(0.7).silver).toBe(0);
    expect(valinorLight(0.7).gold).toBe(0);
    expect(valinorLight(0.8)).toEqual({ silver: 0, gold: 0, shadow: 0, darkness: 1 });
  });

  it('keeps both light envelopes monotone, with no flicker or discontinuity in the phase function', () => {
    for (let i = 0; i < 1000; i++) {
      const a = valinorLight(i / 1000);
      const b = valinorLight((i + 1) / 1000);
      expect(b.silver).toBeLessThanOrEqual(a.silver);
      expect(b.gold).toBeLessThanOrEqual(a.gold);
      expect(Math.abs(b.darkness - a.darkness)).toBeLessThan(0.015);
    }
  });

  it('holds actual light sources in the two crowns and retains dim, non-solar bounce after extinction', () => {
    const atmosphere = createValinorAtmosphere(true, () => 32);
    const silver = atmosphere.root.getObjectByName('Telperion silver light') as PointLight;
    const gold = atmosphere.root.getObjectByName('Laurelin golden light') as PointLight;
    const bounce = atmosphere.root.getObjectByName(
      'Faint starlight and reflected light',
    ) as HemisphereLight;
    const camera = new PerspectiveCamera();
    camera.position.set(100, 110, 520);
    atmosphere.update(0.24, 2.4, camera);
    expect(silver.position.toArray()).toEqual([-100, 157, 0]);
    expect(gold.position.toArray()).toEqual([100, 141, 0]);
    expect(silver.intensity).toBeGreaterThan(0);
    expect(gold.intensity).toBeGreaterThan(0);
    expect(silver.castShadow).toBe(false);
    expect(gold.castShadow).toBe(false);
    const sky = atmosphere.root.getObjectByName('Star-dusted, sunless Valinor sky');
    expect(sky?.position.distanceTo(new Vector3(100, 110, 520))).toBeCloseTo(0);
    atmosphere.update(0.65, 6.5, camera);
    expect(silver.intensity).toBe(0);
    expect(gold.intensity).toBeGreaterThan(0);
    atmosphere.update(0.8, 8, camera);
    expect(silver.intensity).toBe(0);
    expect(gold.intensity).toBe(0);
    expect(bounce.intensity).toBeGreaterThan(0);
    atmosphere.dispose();
    expect(atmosphere.root.children).toHaveLength(0);
  });

  it('keeps translucent wisps bounded and deterministic when seeking backward', () => {
    const atmosphere = createValinorAtmosphere(true, () => 32);
    const mist = atmosphere.root.getObjectByName(
      'Mingled luminous air and local consuming shadow',
    ) as Mesh<InstancedBufferGeometry>;
    const camera = new PerspectiveCamera();
    camera.position.set(0, 105, 510);
    atmosphere.update(0.24, 3, camera);
    expect(mist.geometry.instanceCount).toBe(14);
    atmosphere.update(0.46, 5.5, camera);
    expect(mist.geometry.instanceCount).toBeGreaterThan(14);
    expect(mist.geometry.instanceCount).toBeLessThanOrEqual(31);
    const snapshot = () =>
      Array.from(mist.geometry.getAttribute('body').array).slice(
        0,
        mist.geometry.instanceCount * 4,
      );
    const before = snapshot();
    expect(before.every(Number.isFinite)).toBe(true);
    atmosphere.update(0.8, 9.6, camera);
    expect(mist.geometry.instanceCount).toBe(0);
    atmosphere.update(0.46, 5.5, camera);
    expect(snapshot()).toEqual(before);
    atmosphere.dispose();
  });
});
