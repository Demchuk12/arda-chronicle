import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createLampsMonuments, lampMonumentPose } from './monuments';

describe('local Lamps', () => {
  const flat = () => 0;
  it('starts at the appropriate sites and lights a full height column', () => {
    for (const site of [0, 1] as const) {
      const pose = lampMonumentPose(site, 0.24);
      expect(pose.core.x).toBe(site ? 3500 : -3500);
      expect(pose.core.y).toBeCloseTo(440);
      expect(pose.glow).toBe(1);
      expect(pose.sections.every((part) => part.angle === 0)).toBe(true);
    }
  });
  it('falls in opposite directions at separate times and extinguishes on impact', () => {
    const north = lampMonumentPose(0, 0.41);
    const south = lampMonumentPose(1, 0.68);
    expect(north.core.x + 3500).toBeGreaterThan(460);
    expect(3500 - south.core.x).toBeGreaterThan(460);
    expect(north.core.y).toBeLessThan(40);
    expect(south.core.y).toBeLessThan(40);
    expect(north.glow).toBe(0);
    expect(south.glow).toBe(0);
    expect(lampMonumentPose(1, 0.41).glow).toBe(1);
    expect(north.sections.every((part) => part.angle < -1)).toBe(true);
    expect(south.sections.every((part) => part.angle > 1)).toBe(true);
  });
  it('grounds the settled sections on terrain and keeps rigid geometry across seeks', () => {
    const h = (_site: 0 | 1, x: number) => 5 + Math.abs(x) * 0.03;
    const pose = lampMonumentPose(0, 0.7, h);
    for (const section of pose.sections) {
      expect(section.position.y).toBeGreaterThan(h(0, section.position.x));
    }
    const model = createLampsMonuments(true, flat);
    model.update(0.36, 2);
    const snapshot = new Vector3().copy(model.root.children[0].children[1].position);
    model.update(0.7, 5);
    expect(model.root.children[0].visible).toBe(false);
    expect(model.root.children[1].visible).toBe(true);
    model.update(0.36, 2);
    expect(model.root.children[0].visible).toBe(true);
    expect(model.root.children[0].children[1].position.equals(snapshot)).toBe(true);
    model.dispose();
    expect(model.root.children.length).toBe(0);
  });
});
