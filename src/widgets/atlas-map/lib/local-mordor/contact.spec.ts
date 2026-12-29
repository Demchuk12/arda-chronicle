import { describe, expect, it } from 'vitest';
import { chipRunout, impactDustPose, runoutAt, type MasonryContact } from './contact';
import { mordorHeight } from './environment';

describe('masonry terrain contact', () => {
  it('travels along descending slopes until the next bench and never creates uphill runout', () => {
    const slope = (x: number, z: number) => -Math.min(60, Math.max(0, x)) + 0.2 * z * z;
    const route = chipRunout([0, 0], 0, 120, slope);
    expect(route.length).toBeGreaterThan(2);
    expect(route[route.length - 1][0]).toBeGreaterThan(50);
    expect(route[route.length - 1][0]).toBeLessThanOrEqual(64);
    for (let i = 1; i < route.length; i++) {
      expect(slope(...route[i])).toBeLessThan(slope(...route[i - 1]));
    }
    expect(runoutAt(route, 0)).toEqual([0, 0]);
    expect(runoutAt(route, 1.5)).toEqual(route[route.length - 1]);
    expect(runoutAt(route, 0.45)).toEqual(runoutAt(route, 0.45));
    expect(chipRunout([1, 2], 0, 120, () => 0)).toEqual([[1, 2]]);
  });

  it('releases dust only after actual impact, follows ground as it falls down the crag, and settles', () => {
    const contact: MasonryContact = {
      release: 0.48,
      impact: 0.6,
      source: [65, 180, 0],
      ground: [95, 0],
      size: 50,
    };
    const at = (phase: number) => impactDustPose(contact, phase, 0, 0.4, 0.8, mordorHeight);
    expect(at(0.57).opacity).toBe(0);
    const start = at(0.6);
    expect(start.x).toBeCloseTo(contact.ground[0]);
    const front = at(0.72);
    expect(front.x).toBeGreaterThan(start.x + 100);
    expect(front.opacity).toBeGreaterThan(0);
    expect(front.y).toBeLessThan(start.y - 30);
    expect(front.y - mordorHeight(front.x, front.z)).toBeGreaterThan(5);
    expect(front.y - mordorHeight(front.x, front.z)).toBeLessThan(90);
    expect(at(0.99).opacity).toBe(0);
    expect(at(0.72)).toEqual(front);
  });
});
