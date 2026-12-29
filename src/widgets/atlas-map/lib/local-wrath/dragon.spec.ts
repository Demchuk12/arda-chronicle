import { describe, expect, it } from 'vitest';
import { Mesh } from 'three';
import { createWrathDragon, wrathDragonPose } from './dragon';
import { wrathHeightAt } from './environment';

describe('War of Wrath distant dragon', () => {
  it('enters above the peaks, falls continuously and is gone by their aftermath', () => {
    expect(wrathDragonPose(0.24).visible).toBe(false);
    expect(wrathDragonPose(0.28).visible).toBe(true);
    expect(wrathDragonPose(0.32).position[1]).toBeGreaterThan(wrathDragonPose(0.38).position[1]);
    expect(wrathDragonPose(0.36).position[2]).toBeGreaterThan(wrathDragonPose(0.28).position[2]);
    expect(wrathDragonPose(0.44).position[1]).toBeLessThan(200);
    expect(wrathDragonPose(0.55).visible).toBe(false);
    expect(wrathDragonPose(0.38)).toEqual(wrathDragonPose(0.38));
  });
  it('tumbles nose-first into the central broken summit, folding its wings rather than crossing a side peak', () => {
    const approach = wrathDragonPose(0.37);
    expect(approach.pitch).toBeGreaterThan(0);
    expect(approach.position[1]).toBeGreaterThan(
      wrathHeightAt(approach.position[0], approach.position[2], 0.37),
    );
    const impact = wrathDragonPose(0.43);
    expect(Math.abs(impact.position[0])).toBeLessThan(40);
    expect(impact.position[1]).toBeLessThan(
      wrathHeightAt(impact.position[0], impact.position[2], 0.43),
    );
    expect(impact.left).toBeGreaterThan(0.85);
    expect(impact.right).toBeLessThan(-0.85);
    expect(wrathDragonPose(0.44).visible).toBe(false);
  });
  it('builds five bounded draw meshes and disposes each geometry once', () => {
    const dragon = createWrathDragon(true);
    let meshes = 0;
    let triangles = 0;
    let released = 0;
    dragon.root.traverse((item) => {
      if (!(item instanceof Mesh)) return;
      meshes++;
      triangles += item.geometry.index!.count / 3;
      item.geometry.addEventListener('dispose', () => released++);
    });
    expect(meshes).toBe(5);
    expect(triangles).toBeLessThan(15000);
    dragon.update(0.36, 5);
    expect(dragon.root.visible).toBe(true);
    dragon.update(0.6, 8);
    expect(dragon.root.visible).toBe(false);
    dragon.dispose();
    dragon.dispose();
    expect(released).toBe(5);
    expect(dragon.root.children).toHaveLength(0);
  });
});
