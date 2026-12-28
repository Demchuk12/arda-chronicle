import { Box3, InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createWrathFortress } from './fortress';

const terrain = (x: number, z: number) => Math.max(0, (-z - 15) * 1.1 - Math.abs(x) * 0.3);
const aftermath = () => 0;

describe('Angband local visible gate', () => {
  for (const compact of [true, false]) {
    it(`builds a substantial recessed ${compact ? 'compact' : 'desktop'} gate within budget`, () => {
      const model = createWrathFortress(compact, terrain, aftermath);
      const arches = model.root.children.filter((part) => part.name === 'Fracturing arch stone');
      expect(arches).toHaveLength(30);
      expect(model.root.children.filter((part) => part.name === 'Iron door leaf')).toHaveLength(2);
      let tris = 0;
      let calls = 0;
      model.root.traverse((obj) => {
        if (!(obj instanceof Mesh)) return;
        calls++;
        const vertices = obj.geometry.getAttribute('position');
        expect(vertices.count).toBeGreaterThan(0);
        tris +=
          ((obj.geometry.index?.count ?? vertices.count) / 3) *
          (obj instanceof InstancedMesh ? obj.count : 1);
      });
      expect(tris).toBeLessThan(compact ? 60_000 : 100_000);
      expect(tris).toBeGreaterThan(8_000);
      expect(calls).toBeLessThan(85);
      const bbox = new Box3().setFromObject(model.root);
      expect(bbox.max.y).toBeGreaterThan(115);
      expect(bbox.max.y).toBeLessThan(145);
      expect(bbox.max.x).toBeGreaterThan(90);
      expect(bbox.max.z).toBeGreaterThan(150);
      model.dispose();
      expect(model.root.children).toHaveLength(0);
    });
  }

  it('breaks arch and piers into rigid deterministic pieces with a stable footing and ruin', () => {
    const model = createWrathFortress(true, terrain, aftermath);
    const parts = model.root.children.filter(
      (obj) => obj instanceof Mesh && !(obj instanceof InstancedMesh),
    );
    const pose = () =>
      parts.flatMap((part) => [
        ...part.position.toArray(),
        ...part.quaternion.toArray(),
        ...part.scale.toArray(),
      ]);
    const base = model.root.children.find((obj) => obj.name === 'Steps and deep foundations')!;
    const originalBase = base.position.clone();
    const intact = pose();
    model.update(0.45, 6.0);
    const falling = pose();
    expect(falling).not.toEqual(intact);
    model.update(0.63, 8.0);
    const settled = new Box3().setFromObject(model.root);
    expect(settled.max.y).toBeLessThan(100);
    expect(base.position).toEqual(originalBase);
    expect(
      parts.every((part) => part.scale.x === 1 && part.scale.y === 1 && part.scale.z === 1),
    ).toBe(true);
    model.update(0.45, 6.0);
    expect(pose()).toEqual(falling);
    model.update(0, 0);
    expect(pose()).toEqual(intact);
    model.dispose();
  });
});
