import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh } from 'three';
import { numenorHeight } from '../local-numenor/island';
import { createRiseIsland, islandRiseOffset, riseHeight } from './island';

describe('uninhabited Númenor emergence', () => {
  it('uses the same geographical reconstruction as the later island', () => {
    for (const [x, z] of [
      [0, 0],
      [-320, 450],
      [390, 70],
      [450, 111],
      [-560, -250],
      [600, 300],
      [800, 0],
    ]) {
      expect(riseHeight(x, z)).toBe(numenorHeight(x, z));
    }
    expect(riseHeight(0, 0)).toBeGreaterThan(145);
    expect(riseHeight(450, 111)).toBeGreaterThan(0);
  });
  it('rises monotonically from beneath the sea and arrives at the original coastline', () => {
    expect(islandRiseOffset(0.24)).toBe(-185);
    expect(islandRiseOffset(0.37)).toBeCloseTo(-130, -1);
    expect(islandRiseOffset(0.51)).toBeCloseTo(-60, -1);
    expect(islandRiseOffset(0.63)).toBeCloseTo(-12, -1);
    expect(islandRiseOffset(0.7)).toBeCloseTo(0);
    let last = -185;
    for (let i = 25; i <= 75; i++) {
      const y = islandRiseOffset(i / 100);
      expect(y).toBeGreaterThanOrEqual(last);
      expect(y - last).toBeLessThan(10);
      last = y;
    }
    expect(riseHeight(0, 0) + islandRiseOffset(0.24)).toBeLessThan(0);
    expect(riseHeight(0, 0) + islandRiseOffset(0.37)).toBeGreaterThan(0);
  });
  it('moves terrain and natural woodland together without a late city and hides trees until their land emerges', () => {
    const island = createRiseIsland(true);
    const terrain = island.root.getObjectByName(
      'Wet coastal cliffs, Meneltarma and natural meadow',
    ) as Mesh;
    const woods = island.root.getObjectByName('Uncultivated woodland clusters') as InstancedMesh;
    expect(island.root.children).toHaveLength(2);
    expect(terrain.geometry.index!.count / 3).toBeLessThan(140_000);
    expect(woods.count).toBeGreaterThan(100);
    island.update(0.24, 0);
    const early = new Matrix4();
    woods.getMatrixAt(0, early);
    expect(Math.hypot(early.elements[0], early.elements[1], early.elements[2])).toBeLessThan(0.01);
    island.update(0.51, 3);
    expect(island.root.position.y).toBe(islandRiseOffset(0.51));
    island.update(0.7, 7);
    const final = new Matrix4();
    woods.getMatrixAt(0, final);
    expect(Math.hypot(final.elements[0], final.elements[1], final.elements[2])).toBeGreaterThan(1);
    expect(island.root.position.y).toBeCloseTo(0);
    island.dispose();
    expect(island.root.children).toHaveLength(0);
  });
});
