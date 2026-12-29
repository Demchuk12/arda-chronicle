import { InstancedBufferGeometry, Mesh, PerspectiveCamera, PointLight, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createLampsAtmosphere, lampWeather } from './atmosphere';
import { lampMonumentPose } from './monuments';

const flat = () => 0;

describe('Local Fall of the Lamps atmosphere', () => {
  it('keeps the two sites and their light/dust envelopes distinct across the covered cut', () => {
    expect(lampWeather(0.24)).toEqual({ site: 0, glow: 1, darkness: 0, spill: 0, smoke: 0 });
    expect(lampWeather(0.35).glow).toBe(1);
    expect(lampWeather(0.405).glow).toBeLessThan(1);
    expect(lampWeather(0.41).glow).toBe(0);
    expect(lampWeather(0.41).spill).toBeGreaterThan(0.85);
    expect(lampWeather(0.425).spill).toBeGreaterThan(0);
    expect(lampWeather(0.46).smoke).toBeGreaterThan(0);
    expect(lampWeather(0.47)).toEqual({ site: 1, glow: 1, darkness: 0, spill: 0, smoke: 0 });
    expect(lampWeather(0.52).glow).toBe(1);
    expect(lampWeather(0.67).glow).toBeLessThan(1);
    expect(lampWeather(0.68).glow).toBe(0);
    expect(lampWeather(0.68).spill).toBeGreaterThan(0.85);
    expect(lampWeather(0.7).spill).toBeGreaterThan(0);
    expect(lampWeather(0.8).spill).toBe(0);
  });

  it.each([0.24, 0.37, 0.406, 0.41, 0.51, 0.6, 0.675, 0.68])(
    'follows the exact model glow at phase %f',
    (phase) => {
      const weather = lampWeather(phase);
      expect(weather.glow).toBe(lampMonumentPose(weather.site, phase, flat).glow);
    },
  );

  it('moves the actual luminous vessel with the model and grounds the impact light', () => {
    const atmosphere = createLampsAtmosphere(true, flat);
    const vessel = atmosphere.root.getObjectByName('Actual moving luminous vessel') as PointLight;
    const spill = atmosphere.root.getObjectByName('Local light spilled at impact') as PointLight;
    const sky = atmosphere.root.getObjectByName('World-oriented lamp-lit pre-Sun sky');
    const camera = new PerspectiveCamera();
    camera.position.set(-3000, 240, 800);
    atmosphere.update(0.37, 4.5, camera);
    expect(vessel.position.distanceTo(lampMonumentPose(0, 0.37, flat).core)).toBeCloseTo(0);
    expect(vessel.intensity).toBeGreaterThan(0);
    expect(spill.intensity).toBe(0);
    expect(sky?.position.distanceTo(new Vector3(-3000, 240, 800))).toBeCloseTo(0);
    atmosphere.update(0.425, 5.2, camera);
    expect(vessel.intensity).toBe(0);
    expect(spill.intensity).toBeGreaterThan(0);
    expect(spill.position.x).toBeCloseTo(lampMonumentPose(0, 0.41, flat).core.x);
    expect(spill.position.y).toBe(32);
    camera.position.set(4000, 240, 800);
    atmosphere.update(0.52, 6.2, camera);
    expect(vessel.position.distanceTo(lampMonumentPose(1, 0.52, flat).core)).toBeCloseTo(0);
    expect(spill.intensity).toBe(0);
    expect(vessel.castShadow).toBe(false);
    atmosphere.dispose();
    expect(atmosphere.root.children).toHaveLength(0);
  });

  it('raises a towering debris cloud while the dust front reaches across each valley', () => {
    const atmosphere = createLampsAtmosphere(true, flat);
    const mesh = atmosphere.root.getObjectByName(
      'Vessel glow, spilled light, impact dust and settling smoke',
    ) as Mesh<InstancedBufferGeometry>;
    const body = mesh.geometry.getAttribute('body');
    const camera = new PerspectiveCamera();
    for (const [phase, origin, direction] of [
      [0.435, -3500, 1],
      [0.725, 3500, -1],
    ]) {
      camera.position.set(origin, 350, 1100);
      atmosphere.update(phase, 5, camera);
      const center = origin + 492 * direction;
      const centers = Array.from({ length: mesh.geometry.instanceCount }, (_, i) => ({
        height: body.getY(i),
        radius: Math.hypot(body.getX(i) - center, body.getZ(i)),
      }));
      expect(Math.max(...centers.map(({ height }) => height))).toBeGreaterThan(135);
      expect(Math.max(...centers.map(({ radius }) => radius))).toBeGreaterThan(500);
      expect(centers.some(({ height, radius }) => height < 110 && radius > 350)).toBe(true);
    }
    atmosphere.dispose();
  });

  it('keeps compact effects bounded and deterministic, without carrying old-site wisps into the new site', () => {
    const atmosphere = createLampsAtmosphere(true, flat);
    const mesh = atmosphere.root.getObjectByName(
      'Vessel glow, spilled light, impact dust and settling smoke',
    ) as Mesh<InstancedBufferGeometry>;
    const camera = new PerspectiveCamera();
    camera.position.set(-3000, 240, 800);
    atmosphere.update(0.24, 3, camera);
    expect(mesh.geometry.instanceCount).toBe(8);
    atmosphere.update(0.435, 5.3, camera);
    const body = mesh.geometry.getAttribute('body');
    expect(mesh.geometry.instanceCount).toBeGreaterThan(8);
    expect(mesh.geometry.instanceCount).toBeLessThanOrEqual(44);
    const before = Array.from(body.array).slice(0, mesh.geometry.instanceCount * 4);
    expect(before.every(Number.isFinite)).toBe(true);
    camera.position.set(4000, 240, 800);
    atmosphere.update(0.52, 6.2, camera);
    expect(mesh.geometry.instanceCount).toBe(8);
    for (let i = 0; i < mesh.geometry.instanceCount; i++)
      expect(body.getX(i)).toBeGreaterThan(3000);
    camera.position.set(-3000, 240, 800);
    atmosphere.update(0.435, 5.3, camera);
    expect(Array.from(body.array).slice(0, mesh.geometry.instanceCount * 4)).toEqual(before);
    atmosphere.dispose();
  });
});
