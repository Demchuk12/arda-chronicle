import { Box3, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createMordorTower } from './tower';
import { mordorHeight } from './environment';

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

  it('anchors the staggered ashlar coordinates to rigid fracture geometry', () => {
    const tower = createMordorTower(true, mordorHeight);
    const part = tower.root.children.find(
      (obj): obj is Mesh =>
        obj instanceof Mesh && !(obj instanceof InstancedMesh) && obj.position.y > 250,
    )!;
    const p = part.geometry.getAttribute('position'),
      stone = part.geometry.getAttribute('stoneAtlas');
    expect(stone.count).toBe(p.count);
    expect(stone.getX(0)).toBeCloseTo(p.getX(0) + part.position.x, 3);
    expect(stone.getY(0)).toBeCloseTo(p.getY(0) + part.position.y, 3);
    expect(stone.getZ(0)).toBeCloseTo(p.getZ(0) + part.position.z, 3);
    const snapshot = Array.from(stone.array);
    tower.update(0.71, 8.2);
    expect(Array.from(stone.array)).toEqual(snapshot);
    tower.update(0.24, 2);
    expect(Array.from(stone.array)).toEqual(snapshot);
    tower.dispose();
  });
  it('emits ordered masonry contacts and retains terrain-supported chips through a deterministic seek', () => {
    const tower = createMordorTower(true, mordorHeight);
    expect(tower.contacts.length).toBeGreaterThan(30);
    let previous = 0;
    for (const contact of tower.contacts) {
      expect(contact.release).toBeLessThan(contact.impact);
      expect(contact.impact).toBeGreaterThanOrEqual(previous);
      expect(contact.impact).toBeLessThan(0.9);
      expect(contact.ground.every(Number.isFinite)).toBe(true);
      previous = contact.impact;
    }
    const chips = tower.root.children.find(
      (object): object is InstancedMesh => object instanceof InstancedMesh,
    )!;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    function poses() {
      return Array.from(chips.instanceMatrix.array);
    }
    tower.update(0.72, 8);
    const active = poses();
    tower.update(1, 12);
    for (let i = 0; i < chips.count; i++) {
      chips.getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      scale.setFromMatrixScale(matrix);
      expect(scale.length()).toBeGreaterThan(0);
      expect(position.y).toBeGreaterThan(mordorHeight(position.x, position.z));
      expect(position.y - mordorHeight(position.x, position.z)).toBeLessThan(14);
    }
    tower.update(0.72, 8);
    expect(poses()).toEqual(active);
    tower.update(0.25, 3);
    chips.getMatrixAt(4, matrix);
    expect(scale.setFromMatrixScale(matrix).length()).toBe(0);
    tower.dispose();
  });
});
