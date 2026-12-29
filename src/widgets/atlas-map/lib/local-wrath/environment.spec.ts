import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import {
  createWrathEnvironment,
  THANGORODRIM,
  wrathAftermathHeight,
  wrathCollapseProgress,
  wrathHeight,
  wrathHeightAt,
  wrathSlideRoute,
  wrathRoutePoint,
  wrathSlideProgress,
  wrathDebrisRoute,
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
  it('routes each avalanche across the live descending slopes with a stable, seekable end', () => {
    for (let peak = 0; peak < THANGORODRIM.length; peak++) {
      let moving = 0;
      for (let n = 0; n < 12; n++) {
        const major = n < 6;
        const seed = (major ? 100 : 700) + peak + n * 3;
        const route = wrathSlideRoute(peak, seed, major);
        expect(route).toEqual(wrathSlideRoute(peak, seed, major));
        expect(route.start).toBeGreaterThan(THANGORODRIM[peak].start);
        expect(route.end).toBeGreaterThan(route.start);
        expect(wrathRoutePoint(route, -1)).toEqual(route.points[0]);
        expect(wrathRoutePoint(route, 2)).toEqual(route.points[route.points.length - 1]);
        expect(wrathSlideProgress(route.start - 0.1, route)).toBe(0);
        expect(wrathSlideProgress(route.end + 0.1, route)).toBe(1);
        if (route.distances[route.distances.length - 1] > 50) moving++;
        for (let i = 1; i < route.points.length; i++) {
          expect(route.distances[i]).toBeGreaterThanOrEqual(route.distances[i - 1]);
          const previous = route.points[i - 1],
            current = route.points[i];
          if (route.distances[i] === route.distances[i - 1]) continue;
          const phase = route.start + ((route.end - route.start) * i) / 7;
          const drop =
            wrathHeightAt(previous.x, previous.z, phase) -
            wrathHeightAt(current.x, current.z, phase);
          const travelled = route.distances[i] - route.distances[i - 1];
          // A shallow runout can cross a minor bump, never climb a new peak.
          expect(drop).toBeGreaterThan(-travelled * 0.45);
          expect(Math.abs(current.x) >= 115 || current.z <= -58).toBe(true);
          expect(current.z).toBeLessThanOrEqual(major ? 36 : 168);
        }
      }
      expect(moving).toBeGreaterThan(8);
    }
    for (const compact of [true, false]) {
      const parentCount = compact ? 9 : 16;
      for (let i = 0; i < 100; i++) {
        const local = Math.floor(i / 3);
        if (local % 4 === 3) continue;
        const major = wrathDebrisRoute(compact, true, (i % 3) + (local % parentCount) * 3);
        const minor = wrathDebrisRoute(compact, false, i);
        expect(
          Math.hypot(major.points[0].x - minor.points[0].x, major.points[0].z - minor.points[0].z),
        ).toBeLessThan(45);
      }
    }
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
        // Contact is measured against the actually rendered triangle; the
        // analytic route-planning field can differ at sharply sampled crests.
        expect(y - env.heightAt(x, z, 0.46)).toBeLessThan(20);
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
    // Check contact against the actual morphed indexed triangles, not just
    // the analytic field from which those triangles were initially sampled.
    const vertex = slabs.geometry.getAttribute('position');
    const point = new Vector3();
    for (let i = 0; i < slabs.count; i++) {
      slabs.getMatrixAt(i, fragment);
      let contact = Infinity;
      for (let j = 0; j < vertex.count; j++) {
        point.fromBufferAttribute(vertex, j).applyMatrix4(fragment);
        contact = Math.min(contact, point.y - env.heightAt(point.x, point.z, 0.64));
      }
      expect(contact).toBeLessThan(0.1);
    }
    expect(env.root.position.length()).toBe(0);
    env.dispose();
    expect(env.root.children).toHaveLength(0);
  });
});
