import { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import {
  ARMENELOS_TERRACES,
  armenelosWardPlots,
  armenelosApproachPlots,
  createNumenorSettlement,
} from './settlement';
import { numenorHeight, numenorSubsidence } from './island';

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

  it('leaves the main avenue and temple precinct open, with distinct non-overlapping roof footprints', () => {
    const bound = (p: ReturnType<typeof armenelosWardPlots>[number]) => ({
      minX: p.x - p.width / 2 - 0.45,
      maxX: p.x + p.width / 2 + 0.45,
      minZ: p.z - p.depth / 2 - 0.45,
      maxZ: p.z + p.depth / 2 + 0.45,
    });
    for (let terrace = 0; terrace < 3; terrace++) {
      const [west, east, width] = ARMENELOS_TERRACES[terrace];
      const plots = armenelosWardPlots(terrace);
      expect(plots).toEqual(armenelosWardPlots(terrace));
      expect(plots.some((p) => p.type === 'court')).toBe(true);
      for (const p of plots) {
        const a = bound(p);
        expect(a.minX).toBeGreaterThan(west + 1);
        expect(a.maxX).toBeLessThan(east - 1);
        expect(a.minZ).toBeGreaterThan(-20 - width + 1);
        expect(a.maxZ).toBeLessThan(-20 + width - 1);
        expect(p.side === 1 ? a.minZ > -10.5 : a.maxZ < -29.5).toBe(true);
        if (terrace === 2) expect(p.side).toBe(-1);
        for (const q of plots.filter((q) => q !== p)) {
          const b = bound(q);
          expect(a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ).toBe(
            false,
          );
        }
      }
    }
    expect(armenelosWardPlots(0).some((p) => p.type === 'hall')).toBe(true);
    for (const p of armenelosApproachPlots()) {
      const b = bound(p);
      expect(b.minX).toBeGreaterThan(102);
      expect(b.maxX).toBeLessThan(260);
      expect(b.minZ).toBeGreaterThan(-82);
      expect(b.maxZ).toBeLessThan(52);
      // The working quarter never overlaps the original terrace platforms.
      for (const [west, east, width] of ARMENELOS_TERRACES)
        expect(b.minX < east && b.maxX > west && b.minZ < -20 + width && b.maxZ > -20 - width).toBe(
          false,
        );
    }
  });
  it('grounds the approach houses and street in real terrain and keeps them attached during sinking', () => {
    const model = createNumenorSettlement(true, numenorHeight, numenorSubsidence);
    const land = model.root.children[0];
    const approach = land.children.find((o) => o.name === 'Armenelos lower approach wards') as Mesh;
    expect(approach).toBeInstanceOf(Mesh);
    const positions = approach.geometry.getAttribute('position');
    for (const plot of armenelosApproachPlots()) {
      const { x, z, width: w, depth: d } = plot;
      const samples = [
        numenorHeight(x, z),
        ...[-1, 1].flatMap((a) =>
          [-1, 1].map((b) => numenorHeight(x + a * w * 0.5, z + b * d * 0.5)),
        ),
      ];
      const bottom = Math.min(...samples) - 0.35;
      const top = Math.max(...samples) + 0.17;
      // Exact foundation corners prove that each house starts above the
      // highest sampled corner and anchors below the lowest.
      const corner = [x - (w + 0.13) / 2, z - (d + 0.13) / 2];
      const ys: number[] = [];
      for (let i = 0; i < positions.count; i++)
        if (
          Math.abs(positions.getX(i) - corner[0]) < 0.002 &&
          Math.abs(positions.getZ(i) - corner[1]) < 0.002
        )
          ys.push(positions.getY(i));
      expect(ys.some((y) => Math.abs(y - bottom) < 0.002)).toBe(true);
      expect(ys.some((y) => Math.abs(y - top) < 0.002)).toBe(true);
    }
    model.update(0.51, 5.1);
    expect(approach.position.y).toBe(0);
    expect(land.position.y).toBeCloseTo(numenorSubsidence(0.51));
    expect(approach.parent).toBe(land);
    model.dispose();
  });
  it('preserves the original nine authored offshore positions across the city redesign', () => {
    const starts = [
      [
        453.33104455284774, 456.4391041016206, 451.97382434178144, 476.61488716490567,
        480.27859141491354, 487.3254463505, 492.7415734017268, 492.4276123624295, 496.9239768823609,
      ],
      [
        453.38187146373093, 452.5866139084101, 455.8279400737956, 480.95640829764307,
        475.8473697165027, 486.44763515144587, 501.36420633550733, 495.5744852190837,
        496.31968663819134,
      ],
    ];
    for (const [i, compact] of [true, false].entries()) {
      const model = createNumenorSettlement(compact, numenorHeight, numenorSubsidence);
      expect(model.root.children[1].children.map((o) => o.position.x)).toEqual(starts[i]);
      model.dispose();
    }
  });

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
