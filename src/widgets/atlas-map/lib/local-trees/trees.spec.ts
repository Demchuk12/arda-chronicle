import { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createValinorTrees, treeVitality } from './trees';

const terrain = (x: number, z: number) => 32 + x * 0.018 - z * 0.025;

describe('local Two Trees', () => {
  it('preserves mingled light, then drains silver and gold independently', () => {
    expect(treeVitality(0.3, false)).toBe(1);
    expect(treeVitality(0.3, true)).toBe(1);
    expect(treeVitality(0.5, false)).toBeLessThan(treeVitality(0.5, true));
    expect(treeVitality(0.65, false)).toBe(0);
    expect(treeVitality(0.65, true)).toBeGreaterThan(0);
    expect(treeVitality(0.7, true)).toBe(0);
  });

  for (const compact of [true, false]) {
    it(`grows two rooted, distinct ${compact ? 'compact' : 'desktop'} crowns within the triangle budget`, () => {
      const trees = createValinorTrees(compact, terrain);
      expect(trees.root.children).toHaveLength(2);
      expect(trees.root.children[0].name).toBe('Telperion');
      expect(trees.root.children[0].position.toArray()).toEqual([-100, terrain(-100, 0), 0]);
      expect(trees.root.children[1].position.toArray()).toEqual([100, terrain(100, 0), 0]);
      let triangles = 0;
      let calls = 0;
      trees.root.traverse((obj) => {
        if (!(obj instanceof Mesh)) return;
        calls++;
        triangles +=
          ((obj.geometry.index?.count ?? obj.geometry.getAttribute('position').count) / 3) *
          (obj instanceof InstancedMesh ? obj.count : 1);
        if (obj instanceof InstancedMesh) {
          const states = obj.geometry.getAttribute('leafState');
          expect(states.count).toBe(obj.count);
          expect(states.getY(0)).toBeGreaterThan(0.08);
          expect(Number.isFinite(states.getW(0))).toBe(true);
          // In the portrait close-up, compact leaves must not become giant
          // flat plates. The smaller leaf instance scale and added density
          // stay within the existing scene-wide triangle budget below.
          if (compact && (obj.name.includes('living leaves') || obj.name.includes('underleaf'))) {
            expect(obj.count).toBeGreaterThan(8_500);
            let maxLeafLength = 0;
            const matrices = obj.instanceMatrix.array;
            for (let i = 0; i < obj.count; i++) {
              const base = 16 * i;
              maxLeafLength = Math.max(
                maxLeafLength,
                Math.hypot(matrices[base + 4], matrices[base + 5], matrices[base + 6]),
              );
            }
            expect(maxLeafLength).toBeLessThan(4.1);
          }
          let released = 0;
          for (let i = 0; i < states.count; i++) if (states.getX(i) < 1) released++;
          expect(released).toBeGreaterThan(states.count * 0.75);
        }
      });
      expect(triangles).toBeLessThan(compact ? 140_000 : 300_000);
      expect(triangles).toBeGreaterThan(80_000);
      expect(calls).toBeLessThan(12);
      const roots = trees.root.children.map((tree) => tree.position.toArray());
      trees.update(0.72, 10);
      expect(trees.root.children.map((tree) => tree.position.toArray())).toEqual(roots);
      expect(
        trees.root.children.every(
          (tree) => tree.scale.x === 1 && tree.scale.y === 1 && tree.scale.z === 1,
        ),
      ).toBe(true);
      expect(trees.root.children.every((tree) => !tree.children.at(-1)!.visible)).toBe(true);
      trees.update(0.79, 13);
      expect(trees.root.children.every((tree) => tree.children.at(-1)!.visible)).toBe(true);
      trees.update(0.3, 4);
      expect(trees.root.children.every((tree) => !tree.children.at(-1)!.visible)).toBe(true);
      trees.dispose();
      expect(trees.root.children).toHaveLength(0);
    });
  }
});
