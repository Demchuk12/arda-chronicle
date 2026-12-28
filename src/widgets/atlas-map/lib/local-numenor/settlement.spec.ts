import { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createNumenorSettlement } from './settlement';

const height = (x: number, z: number) =>
  x > 405 ? (Math.hypot(x - 450, z - 111) < 12 ? 8 : -12) : Math.max(4, 46 - (x - 115) * 0.14);
const subsidence = (phase: number) => -220 * Math.max(0, phase - 0.3);
const water = (x: number, z: number, phase: number, time: number) =>
  2 * Math.sin(x * 0.02 + z * 0.04 + phase + time);

describe('local Númenor settlement', () => {
  for (const compact of [true, false]) {
    it(`keeps ${compact ? 'compact' : 'desktop'} architecture and ships in a bounded render budget`, () => {
      const model = createNumenorSettlement(compact, height, subsidence, water);
      const land = model.root.children[0];
      const fleet = model.root.children[1];
      expect(land.children.some((child) => child.name.includes('Temple'))).toBe(true);
      expect(land.children.some((child) => child.name.includes('Calmindon'))).toBe(true);
      expect(fleet.children).toHaveLength(9);
      let tris = 0;
      let calls = 0;
      model.root.traverse((obj) => {
        if (!(obj instanceof Mesh)) return;
        const vertices = obj.geometry.getAttribute('position');
        expect(vertices.count).toBeGreaterThan(0);
        expect(Number.isFinite(vertices.getX(0))).toBe(true);
        tris +=
          ((obj.geometry.index?.count ?? vertices.count) / 3) *
          (obj instanceof InstancedMesh ? obj.count : 1);
        calls++;
      });
      expect(tris).toBeGreaterThan(7000);
      expect(tris).toBeLessThan(compact ? 50_000 : 80_000);
      expect(calls).toBeLessThan(35);
      model.dispose();
      expect(model.root.children).toHaveLength(0);
    });
  }

  it('sinks land exactly with the island but floats all nine ships independently eastward', () => {
    const model = createNumenorSettlement(true, height, subsidence, water);
    const land = model.root.children[0];
    const fleet = model.root.children[1];
    const initial = fleet.children.map((ship) => ship.position.clone());
    model.update(0.78, 12);
    expect(land.position.y).toBeCloseTo(subsidence(0.78));
    expect(fleet.position.y).toBe(0);
    for (const [i, ship] of fleet.children.entries()) {
      expect(ship.position.x).toBeGreaterThan(initial[i].x + 140);
      expect(
        Math.abs(ship.position.y - water(ship.position.x, ship.position.z, 0.78, 12)),
      ).toBeLessThan(1);
      expect(height(ship.position.x, ship.position.z)).toBeLessThan(0);
    }
    const poses = fleet.children.map((ship) => [
      ...ship.position.toArray(),
      ...ship.rotation.toArray(),
    ]);
    model.update(0.35, 5);
    model.update(0.78, 12);
    expect(
      fleet.children.map((ship) => [...ship.position.toArray(), ...ship.rotation.toArray()]),
    ).toEqual(poses);
    model.dispose();
  });
  it('topples exposed shafts locally at inundation, retaining their base and rigid dimensions', () => {
    const model = createNumenorSettlement(true, height, subsidence, water);
    const land = model.root.children[0];
    const elros = land.children.find((part) => part.name.startsWith('Elros upper'))!;
    const calmindon = land.children.find((part) => part.name.startsWith('Calmindon'))!;
    expect(elros).toBeDefined();
    expect(calmindon).toBeDefined();
    const original = elros.position.clone();
    const lightOriginal = calmindon.position.clone();
    const fixed = land.children.find((part) => part.name === 'Citadel and Tower of Elros')!;
    const originalBase = fixed.position.clone();
    model.update(0.39, 5.7);
    expect(elros.rotation.z).toBe(0);
    expect(calmindon.rotation.z).toBeLessThan(0);
    model.update(0.475, 7.3);
    expect(elros.rotation.z).toBeLessThan(-0.25);
    expect(elros.position.y).toBeLessThan(original.y);
    expect(calmindon.position.y).toBeLessThan(lightOriginal.y);
    expect(land.position.y).toBeCloseTo(subsidence(0.475));
    expect(fixed.position).toEqual(originalBase);
    expect(elros.scale.toArray()).toEqual([1, 1, 1]);
    const fallen = [...elros.position.toArray(), ...elros.rotation.toArray()];
    model.update(0.3, 4);
    expect(elros.position).toEqual(original);
    expect(calmindon.position).toEqual(lightOriginal);
    expect(elros.rotation.z).toBe(0);
    model.update(0.475, 7.3);
    expect([...elros.position.toArray(), ...elros.rotation.toArray()]).toEqual(fallen);
    model.dispose();
  });
});
