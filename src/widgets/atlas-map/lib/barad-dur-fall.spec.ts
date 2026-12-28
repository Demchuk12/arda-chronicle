import { describe, expect, it } from 'vitest';
import { baradDurGeometry } from './barad-dur-fall';

describe('Dark Tower collapse proxy', () => {
  it('builds a deterministic, bounded mesh with per-vertex fragment data', () => {
    const mesh = baradDurGeometry();
    const second = baradDurGeometry();
    const positions = mesh.getAttribute('position');
    expect(positions.count % 3).toBe(0);
    expect(positions.count / 3).toBeLessThan(50_000);
    expect(positions.count / 3).toBeGreaterThan(2_000);
    for (const key of ['normal', 'stoneTone', 'pivot', 'release', 'settle', 'surface']) {
      expect(mesh.getAttribute(key).count).toBe(positions.count);
      expect(mesh.getAttribute(key).array).toEqual(second.getAttribute(key).array);
    }
    expect(positions.array).toEqual(second.getAttribute('position').array);
    mesh.computeBoundingBox();
    expect(mesh.boundingBox!.max.y).toBeGreaterThan(70);
    expect(mesh.boundingBox!.max.y).toBeLessThan(100);
    expect(mesh.boundingBox!.min.y).toBeLessThan(-60);
    expect(mesh.boundingBox!.max.x - mesh.boundingBox!.min.x).toBeLessThan(115);
    mesh.dispose();
    second.dispose();
  });

  it('releases the crown ahead of the foundation, with later loose debris', () => {
    const mesh = baradDurGeometry();
    const pivot = mesh.getAttribute('pivot');
    const release = mesh.getAttribute('release');
    const settle = mesh.getAttribute('settle');
    const surface = mesh.getAttribute('surface');
    const crown: number[] = [];
    const base: number[] = [];
    const debris: number[] = [];
    for (let i = 0; i < pivot.count; i += 3) {
      if (surface.getX(i) > 2.5) continue;
      if (settle.getW(i) > 0.5) debris.push(release.getX(i));
      else if (pivot.getY(i) > 70) crown.push(release.getX(i));
      else if (pivot.getY(i) < 5) base.push(release.getX(i));
    }
    expect(crown.length).toBeGreaterThan(0);
    expect(base.length).toBeGreaterThan(0);
    expect(debris.length).toBeGreaterThan(0);
    expect(Math.max(...crown)).toBeLessThan(Math.min(...base));
    expect(Math.min(...debris)).toBeGreaterThan(0.25);
    expect(Math.max(...debris)).toBeLessThan(0.85);
    mesh.dispose();
  });
  it('allows heavier upper masonry time to fall, retaining angular debris', () => {
    const mesh = baradDurGeometry();
    const pivot = mesh.getAttribute('pivot');
    const release = mesh.getAttribute('release');
    const settle = mesh.getAttribute('settle');
    const surface = mesh.getAttribute('surface');
    const topTravel: number[] = [];
    const baseTravel: number[] = [];
    const solid: number[] = [];
    const debris: number[] = [];
    for (let i = 0; i < pivot.count; i += 3) {
      if (surface.getX(i) > 2.5) continue;
      if (settle.getW(i) > 0.5) debris.push(settle.getZ(i));
      else {
        solid.push(settle.getZ(i));
        if (pivot.getY(i) > 70) topTravel.push(release.getY(i));
        if (pivot.getY(i) < 5) baseTravel.push(release.getY(i));
      }
      expect(release.getX(i) + release.getY(i)).toBeLessThan(0.86);
    }
    expect(Math.min(...topTravel)).toBeGreaterThan(Math.max(...baseTravel));
    expect(Math.min(...solid)).toBeGreaterThan(0.6);
    expect(Math.min(...debris)).toBe(1);
    expect(Math.max(...debris)).toBe(1);
    mesh.dispose();
  });
});
