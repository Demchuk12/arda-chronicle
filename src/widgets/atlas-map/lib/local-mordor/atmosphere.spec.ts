import { InstancedBufferGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createMordorAtmosphere } from './atmosphere';
import { createMordorTower } from './tower';
import { mordorHeight } from './environment';

describe('Local Mordor atmosphere', () => {
  it('stages local smoke, falling masonry dust and ground impact independently', () => {
    const tower = createMordorTower(true, mordorHeight);
    const scene = createMordorAtmosphere(true, tower.contacts);
    const batch = (name: string) =>
      scene.root.getObjectByName(name) as Mesh<InstancedBufferGeometry>;
    const plume = batch('Orodruin plume');
    const rubble = batch('Masonry fall dust');
    const impact = batch('Footing impact dust');
    const camera = new PerspectiveCamera();
    camera.position.set(360, 200, 950);
    scene.update(0.28, 3.3, camera);
    expect(plume.geometry.instanceCount).toBeGreaterThan(0);
    expect(rubble.geometry.instanceCount).toBe(0);
    expect(impact.geometry.instanceCount).toBe(0);
    const sky = scene.root.getObjectByName('World-oriented ash cloud dome');
    expect(sky?.position.distanceTo(new Vector3(360, 200, 950))).toBeCloseTo(0);
    scene.update(0.46, 5.5, camera);
    expect(rubble.geometry.instanceCount).toBeGreaterThan(0);
    expect(impact.geometry.instanceCount).toBe(0);
    scene.update(0.72, 8.6, camera);
    expect(impact.geometry.instanceCount).toBeGreaterThan(0);
    const body = impact.geometry.getAttribute('body');
    for (let i = 0; i < impact.geometry.instanceCount; i++) {
      const localHeight = mordorHeight(body.getX(i), body.getZ(i));
      expect(body.getY(i) - localHeight).toBeGreaterThan(0);
      expect(body.getY(i) - localHeight).toBeLessThan(98);
    }
    expect(plume.geometry.instanceCount).toBeLessThanOrEqual(19);
    expect(rubble.geometry.instanceCount).toBeLessThanOrEqual(17);
    expect(impact.geometry.instanceCount).toBeLessThanOrEqual(32);
    scene.update(1, 12, camera);
    expect(rubble.geometry.instanceCount).toBe(0);
    expect(impact.geometry.instanceCount).toBe(0);
    scene.dispose();
    tower.dispose();
    expect(scene.root.children).toHaveLength(0);
  });

  it('returns to exactly the same active particle state after a backward seek', () => {
    const tower = createMordorTower(false, mordorHeight);
    const scene = createMordorAtmosphere(false, tower.contacts);
    const batch = scene.root.getObjectByName(
      'Footing impact dust',
    ) as Mesh<InstancedBufferGeometry>;
    const snapshot = () =>
      Array.from(batch.geometry.getAttribute('body').array).slice(
        0,
        batch.geometry.instanceCount * 4,
      );
    const camera = new PerspectiveCamera();
    camera.position.set(420, 120, 810);
    scene.update(0.7, 8.4, camera);
    const before = snapshot();
    expect(before.length).toBeGreaterThan(0);
    expect(before.every(Number.isFinite)).toBe(true);
    scene.update(0.79, 9.48, camera);
    scene.update(0.7, 8.4, camera);
    expect(snapshot()).toEqual(before);
    scene.dispose();
    tower.dispose();
  });
});
