import { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { numenorHeight } from '../local-numenor/island';
import { buildRunoffRoutes, createRiseRunoff, runoffActivity } from './runoff';

const offset = (p: number) => -190 * Math.max(0, 1 - p / 0.68);

describe('drainage from Númenor as it rises', () => {
  it('traces distinct downhill outlets on all five promontories of the actual height field', () => {
    const routes = buildRunoffRoutes(numenorHeight, true);
    expect(routes).toHaveLength(10);
    expect(new Set(routes.map((r) => r.sector)).size).toBe(5);
    for (const route of routes) {
      expect(route.path.length).toBeGreaterThanOrEqual(6);
      expect(route.path[0][1]).toBeGreaterThan(10);
      expect(route.path.at(-1)![1]).toBeLessThanOrEqual(0.6);
      for (let i = 1; i < route.path.length; i++) {
        const a = route.path[i - 1];
        const b = route.path[i];
        expect(b[1]).toBeLessThanOrEqual(a[1] + 0.24 + 1e-6);
        expect(Math.hypot(b[0], b[2])).toBeGreaterThan(Math.hypot(a[0], a[2]));
        expect(b[1]).toBeCloseTo(numenorHeight(b[0], b[2]), 5);
      }
    }
    expect(buildRunoffRoutes(numenorHeight, true)).toEqual(routes);
  });

  it('never provides permanent cascades before emergence or after the water drains', () => {
    expect(runoffActivity(0.25)).toBe(0);
    expect(runoffActivity(0.5)).toBe(1);
    expect(runoffActivity(0.7)).toBeGreaterThan(0);
    expect(runoffActivity(0.75)).toBe(0);
  });

  it('anchors spray outlets to a raised moving water surface rather than fixed sea level', () => {
    const phase = 0.56,
      time = 8.1,
      sea = 7;
    const runoff = createRiseRunoff(true, numenorHeight, offset, () => sea);
    runoff.update(phase, time);
    const spray = runoff.root.children[1] as InstancedMesh;
    const matrix = spray.instanceMatrix.array;
    const activeY: number[] = [];
    for (let i = 0; i < spray.count; i++) {
      const y = matrix[i * 16 + 13] + offset(phase);
      if (y > -900) activeY.push(y);
    }
    expect(activeY.length).toBeGreaterThan(0);
    expect(Math.min(...activeY)).toBeGreaterThanOrEqual(sea + 0.19);
    runoff.dispose();
  });

  for (const compact of [true, false]) {
    it(`renders bounded ${compact ? 'compact' : 'desktop'} ribbons and spray synchronized to terrain`, () => {
      const runoff = createRiseRunoff(compact, numenorHeight, offset);
      expect(runoff.root.visible).toBe(false);
      const count = runoff.root.children.reduce((tri, child) => {
        if (!(child instanceof Mesh)) return tri;
        const index = child.geometry.index;
        return (
          tri +
          ((index?.count ?? child.geometry.getAttribute('position').count) / 3) *
            (child instanceof InstancedMesh ? child.count : 1)
        );
      }, 0);
      expect(count).toBeGreaterThan(3000);
      expect(count).toBeLessThan(compact ? 15_000 : 22_000);
      expect(runoff.root.children).toHaveLength(2);
      runoff.update(0.56, 8.1);
      expect(runoff.root.position.y).toBeCloseTo(offset(0.56));
      expect(runoff.root.visible).toBe(true);
      const spray = runoff.root.children[1] as InstancedMesh;
      const pose = spray.instanceMatrix.array.slice();
      runoff.update(0.72, 10.8);
      runoff.update(0.56, 8.1);
      expect(spray.instanceMatrix.array).toEqual(pose);
      runoff.update(0.8, 12);
      expect(runoff.root.visible).toBe(false);
      runoff.dispose();
      expect(runoff.root.children).toHaveLength(0);
    });
  }
});
