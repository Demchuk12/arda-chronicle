import { InstancedBufferGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createNumenorAtmosphere, numenorWeather } from './atmosphere';

describe('Local Númenor weather', () => {
  it('preserves a calm opening, stages the storm and clears toward the aftermath', () => {
    expect(numenorWeather(0.24).storm).toBe(0);
    expect(numenorWeather(0.36).storm).toBeGreaterThan(0);
    expect(numenorWeather(0.46).storm).toBe(1);
    expect(numenorWeather(0.64).storm).toBe(1);
    expect(numenorWeather(0.8).storm).toBe(0);
    expect(numenorWeather(0.72).aftermath).toBe(0);
    expect(numenorWeather(0.8).aftermath).toBe(1);
    expect(numenorWeather(0.8).breaking).toBe(0);
  });

  it('uses two isolated distant illuminations, not a repeating flash', () => {
    let edges = 0;
    let lit = false;
    for (let p = 0; p <= 1; p += 0.001) {
      const flash = numenorWeather(p).flash;
      expect(flash).toBeLessThanOrEqual(0.45);
      const next = flash > 0.15;
      if (next && !lit) edges++;
      lit = next;
    }
    expect(edges).toBe(2);
  });

  it('reduces coherent high spray in ridge shelter but keeps the sea-contact mist', () => {
    const open = createNumenorAtmosphere(true, () => 42);
    const lee = createNumenorAtmosphere(
      true,
      () => 42,
      () => 0,
      () => 1,
    );
    const get = (scene: typeof open) => {
      const obj = scene.root.getObjectByName(
        'Low maritime spray and aftermath mist',
      ) as Mesh<InstancedBufferGeometry>;
      const body = obj.geometry.getAttribute('body');
      const style = obj.geometry.getAttribute('style');
      const tint = obj.geometry.getAttribute('tint');
      return new Map(
        Array.from({ length: obj.geometry.instanceCount }, (_, i) => [
          style.getX(i),
          { y: body.getY(i), size: body.getW(i), alpha: tint.getW(i) },
        ]),
      );
    };
    open.update(0.52, 7.8);
    lee.update(0.52, 7.8);
    const openPuffs = get(open);
    const leePuffs = get(lee);
    expect(leePuffs.size).toBeGreaterThan(0);
    for (const [seed, puff] of leePuffs) {
      const original = openPuffs.get(seed)!;
      expect(original).toBeDefined();
      expect(puff.y).toBeGreaterThan(42);
      expect(puff.y).toBeLessThan(original.y);
      expect(puff.size).toBeLessThan(original.size);
      expect(puff.alpha).toBeLessThan(original.alpha);
    }
    open.update(0.8, 12);
    lee.update(0.8, 12);
    expect(get(lee)).toEqual(get(open));
    open.dispose();
    lee.dispose();
  });

  it('anchors the mist to the supplied sea height and keeps the compact layer bounded', () => {
    const scene = createNumenorAtmosphere(true, () => 42);
    const spray = scene.root.getObjectByName(
      'Low maritime spray and aftermath mist',
    ) as Mesh<InstancedBufferGeometry>;
    const camera = new PerspectiveCamera();
    camera.position.set(870, 300, 610);
    scene.update(0.24, 3.6, camera);
    expect(spray.geometry.instanceCount).toBe(0);
    const sky = scene.root.getObjectByName('World-oriented Númenor storm sky');
    expect(sky?.position.distanceTo(new Vector3(870, 300, 610))).toBeCloseTo(0);
    scene.update(0.52, 7.8, camera);
    expect(spray.geometry.instanceCount).toBeGreaterThan(0);
    expect(spray.geometry.instanceCount).toBeLessThanOrEqual(22);
    const body = spray.geometry.getAttribute('body');
    for (let i = 0; i < spray.geometry.instanceCount; i++) expect(body.getY(i)).toBeGreaterThan(42);
    const before = Array.from(body.array).slice(0, spray.geometry.instanceCount * 4);
    scene.update(0.78, 11.7, camera);
    expect(spray.geometry.instanceCount).toBeGreaterThan(0);
    scene.update(0.52, 7.8, camera);
    expect(Array.from(body.array).slice(0, spray.geometry.instanceCount * 4)).toEqual(before);
    scene.dispose();
    expect(scene.root.children).toHaveLength(0);
  });
});
