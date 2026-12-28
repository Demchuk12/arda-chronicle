import { describe, expect, it } from 'vitest';
import {
  createNumenorIsland,
  numenorHeight,
  numenorSubsidence,
  numenorShoreDistance,
} from './island';

describe('local Númenor', () => {
  it('has five unequal land promontories with sea-filled bights', () => {
    for (const a of [34, 127, 211, 272, 333]) {
      const t = (a * Math.PI) / 180;
      expect(numenorHeight(515 * Math.cos(t), 515 * Math.sin(t))).toBeGreaterThan(2);
    }
    for (const a of [11, 78, 180, 241, 302]) {
      const t = (a * Math.PI) / 180;
      expect(numenorShoreDistance(490 * Math.cos(t), 490 * Math.sin(t))).toBeLessThan(0);
    }
    expect(numenorHeight(775, 0)).toBeLessThan(-40);
  });
  it('supports a broad mountain summit, the east capital, harbour and offshore Tol Uinen', () => {
    expect(numenorHeight(0, 0)).toBeGreaterThan(140);
    expect(Math.abs(numenorHeight(20, 0) - numenorHeight(0, 0))).toBeLessThan(6);
    expect(numenorHeight(180, -20)).toBeGreaterThan(25);
    expect(numenorHeight(390, 70)).toBeGreaterThan(3);
    expect(numenorHeight(420, 70)).toBeLessThan(0);
    expect(numenorHeight(450, 111)).toBeCloseTo(8.5);
  });
  it('subsides continuously and monotonically using the shared scene phase', () => {
    expect(numenorSubsidence(0.32)).toBeCloseTo(0);
    let prev = 0;
    for (let i = 33; i <= 75; i++) {
      const next = numenorSubsidence(i / 100);
      expect(next).toBeLessThanOrEqual(prev);
      expect(prev - next).toBeLessThan(17);
      prev = next;
    }
    expect(numenorHeight(0, 0) + numenorSubsidence(0.72)).toBeLessThan(-30);
  });
  it('updates compact island and its groves with an identical root transform and disposes', () => {
    const island = createNumenorIsland(true);
    expect(island.root.children).toHaveLength(2);
    island.update(0.52, 3);
    expect(island.root.position.y).toBe(numenorSubsidence(0.52));
    island.update(0.2, 0);
    expect(island.root.position.y).toBeCloseTo(0);
    island.dispose();
    expect(island.root.children).toHaveLength(0);
  });
});
