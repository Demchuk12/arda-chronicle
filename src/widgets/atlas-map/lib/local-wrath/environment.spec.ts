import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh } from 'three';
import {
  createWrathEnvironment,
  THANGORODRIM,
  wrathAftermathHeight,
  wrathCollapseProgress,
  wrathHeight,
  wrathHeightAt,
} from './environment';

describe('Thangorodrim local reconstruction', () => {
  it('has three independent slag peaks of different heights without blocking the gate', () => {
    const h = THANGORODRIM.map((p) => wrathHeight(p.x, p.z));
    expect(h[0]).toBeGreaterThan(385);
    expect(h[1]).toBeGreaterThan(h[0] + 55);
    expect(h[2]).toBeGreaterThan(375);
    for (const x of [-75, 0, 75]) {
      expect(wrathHeight(x, 30)).toBeCloseTo(0);
      expect(wrathAftermathHeight(x, 30)).toBeCloseTo(0);
    }
    expect(wrathHeight(0, -12)).toBeLessThan(4);
    expect(wrathHeight(0, -70)).toBeGreaterThan(110);
  });
  it('ruptures the peaks in stages with continuous terrain and a grounded aftermath', () => {
    expect(wrathCollapseProgress(0.34, 1)).toBeGreaterThan(0);
    expect(wrathCollapseProgress(0.34, 0)).toBe(0);
    expect(wrathCollapseProgress(0.38, 0)).toBeGreaterThan(0);
    expect(wrathCollapseProgress(0.38, 2)).toBe(0);
    for (let i = 0; i < 3; i++) {
      const { x, z } = THANGORODRIM[i];
      expect(wrathHeightAt(x, z, 0.25)).toBeCloseTo(wrathHeight(x, z));
      expect(wrathHeightAt(x, z, 0.59)).toBeCloseTo(wrathAftermathHeight(x, z));
      expect(wrathAftermathHeight(x, z)).toBeGreaterThan(70);
      expect(wrathAftermathHeight(x, z)).toBeLessThan(160);
      let last = 0;
      for (let j = 25; j <= 62; j++) {
        const p = wrathCollapseProgress(j / 100, i);
        expect(p).toBeGreaterThanOrEqual(last);
        last = p;
      }
    }
    expect(wrathHeightAt(0, 500, 0.59)).toBeCloseTo(wrathHeight(0, 500));
  });
  it('applies relative mesh morphs, moves and settles fragments without changing the root', () => {
    const env = createWrathEnvironment(true);
    const terrain = env.root.getObjectByName(
      'Independent collapsing slag peaks, continuous plain and northern ridges',
    ) as Mesh;
    const slabs = env.root.getObjectByName('Torn ridge slabs') as InstancedMesh;
    expect(terrain.geometry.morphAttributes['position']).toHaveLength(3);
    expect(terrain.geometry.morphAttributes['normal']).toHaveLength(3);
    const before = new Matrix4();
    slabs.getMatrixAt(1, before);
    // Unreleased chunks are part of the continuous mountain, not hovering props.
    expect(Math.hypot(before.elements[0], before.elements[1], before.elements[2])).toBeLessThan(
      0.01,
    );
    env.update(0.4, 3);
    expect(terrain.morphTargetInfluences?.[1]).toBeGreaterThan(
      terrain.morphTargetInfluences?.[0] ?? 1,
    );
    const during = new Matrix4();
    slabs.getMatrixAt(1, during);
    expect(during.equals(before)).toBe(false);
    env.update(0.46, 4);
    const fragment = new Matrix4();
    for (let i = 0; i < slabs.count; i++) {
      slabs.getMatrixAt(i, fragment);
      const size = Math.hypot(fragment.elements[0], fragment.elements[1], fragment.elements[2]);
      if (size > 0.02) {
        const [x, y, z] = fragment.elements.slice(12, 15);
        expect(y - wrathHeightAt(x, z, 0.46)).toBeLessThan(20);
      }
    }
    env.update(0.59, 5);
    expect(terrain.morphTargetInfluences).toEqual([1, 1, 1]);
    const settled = new Matrix4();
    slabs.getMatrixAt(1, settled);
    env.update(0.64, 8);
    const final = new Matrix4();
    slabs.getMatrixAt(1, final);
    expect(settled.equals(final)).toBe(true);
    expect(env.root.position.length()).toBe(0);
    env.dispose();
    expect(env.root.children).toHaveLength(0);
  });
});
