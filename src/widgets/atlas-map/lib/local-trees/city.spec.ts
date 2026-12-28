import { Box3, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { createValinorCity } from './city';

const height = (x: number, z: number) => 4 * Math.sin(x / 180) + 0.03 * z;

describe('local Valimar reconstruction', () => {
  for (const compact of [true, false]) {
    it('keeps the distant halls and separate Ring of Doom grounded with bounded geometry', () => {
      const city = createValinorCity(compact, height);
      const bounds = new Box3().setFromObject(city.root);
      expect(bounds.min.x).toBeGreaterThan(245);
      expect(bounds.max.x).toBeLessThan(955);
      expect(bounds.max.y).toBeLessThan(110);
      expect(bounds.min.z).toBeGreaterThan(-190);
      expect(bounds.max.z).toBeLessThan(190);
      let triangles = 0;
      let draws = 0;
      city.root.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const positions = o.geometry.getAttribute('position');
        const colors = o.geometry.getAttribute('color');
        expect(colors.count).toBe(positions.count);
        expect(positions.array.every(Number.isFinite)).toBe(true);
        expect(o.geometry.boundingBox).not.toBeNull();
        triangles += (o.geometry.index?.count ?? positions.count) / 3;
        draws++;
      });
      expect(triangles).toBeGreaterThan(15_000);
      expect(triangles).toBeLessThan(compact ? 35_000 : 75_000);
      expect(draws).toBeLessThanOrEqual(3);

      const ring = city.root.getObjectByName('mahanaxar-ring-stone')!;
      const halls = city.root.getObjectByName('valimar-halls-stone')!;
      const ringBounds = new Box3().setFromObject(ring);
      const cityBounds = new Box3().setFromObject(halls);
      expect(ringBounds.max.x).toBeLessThan(cityBounds.min.x);
      expect(ringBounds.min.y).toBeLessThan(height(280, -140));
      expect(cityBounds.min.x).toBeLessThan(425);
      expect(cityBounds.max.x).toBeGreaterThan(900);
      expect(cityBounds.max.y).toBeGreaterThan(60);
      for (const phase of [0, 0.3, 0.52, 0.8, 1]) {
        city.update(phase, phase * 20);
        expect(new Box3().setFromObject(city.root).equals(bounds)).toBe(true);
      }
      city.dispose();
    });
  }

  it('disposes each merged geometry and shared material exactly once', () => {
    const city = createValinorCity(true, height);
    const geometries = new Set();
    const materials = new Set<MeshStandardMaterial>();
    let geometryReleases = 0;
    let materialReleases = 0;
    city.root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      geometries.add(o.geometry);
      materials.add(o.material);
      o.geometry.addEventListener('dispose', () => geometryReleases++);
    });
    for (const material of materials)
      material.addEventListener('dispose', () => materialReleases++);
    city.dispose();
    city.dispose();
    expect(geometryReleases).toBe(geometries.size);
    expect(materialReleases).toBe(materials.size);
    expect(city.root.children).toHaveLength(0);
  });
});
