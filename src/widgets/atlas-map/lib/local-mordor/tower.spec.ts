import { Box3, InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createMordorTower } from './tower';

describe('local Dark Tower', () => {
  for (const compact of [true, false]) {
    it(`keeps ${compact ? 'compact' : 'desktop'} reconstruction within the local stage budget`, () => {
      const tower = createMordorTower(compact);
      let triangles = 0;
      let calls = 0;
      tower.root.traverse((obj) => {
        if (!(obj instanceof Mesh)) return;
        calls++;
        triangles +=
          ((obj.geometry.index?.count ?? obj.geometry.getAttribute('position').count) / 3) *
          (obj instanceof InstancedMesh ? obj.count : 1);
      });
      expect(triangles).toBeLessThan(compact ? 100_000 : 250_000);
      expect(triangles).toBeGreaterThan(20_000);
      expect(calls).toBeLessThan(compact ? 115 : 160);
      tower.root.updateMatrixWorld(true);
      const bounds = new Box3().setFromObject(tower.root);
      expect(bounds.max.y).toBeGreaterThan(410);
      expect(bounds.max.y).toBeLessThan(425);
      expect(bounds.min.x).toBeLessThan(-210); // iron bridge
      tower.dispose();
      expect(tower.root.children).toHaveLength(0);
    });
  }

  it('follows deterministic reversible rigid fragment poses, retaining scale after impact', () => {
    const tower = createMordorTower(true, () => -4);
    const solid = tower.root.children.filter(
      (obj) => obj instanceof Mesh && !(obj instanceof InstancedMesh),
    );
    const pose = () =>
      solid.flatMap((part) => [
        ...part.position.toArray(),
        ...part.quaternion.toArray(),
        ...part.scale.toArray(),
      ]);
    const intact = pose();
    tower.update(0.55, 8);
    const falling = pose();
    expect(falling).not.toEqual(intact);
    tower.update(0.88, 12);
    expect(
      solid.every((part) => part.scale.x === 1 && part.scale.y === 1 && part.scale.z === 1),
    ).toBe(true);
    tower.root.updateMatrixWorld(true);
    const ruins = new Box3().setFromObject(tower.root);
    expect(ruins.max.y).toBeLessThan(115);
    tower.update(0.55, 8);
    expect(pose()).toEqual(falling);
    tower.update(0, 0);
    expect(pose()).toEqual(intact);
    tower.dispose();
  });
});
