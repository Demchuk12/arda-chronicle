import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { numenorShot } from './camera';
import { numenorHeight, numenorShoreDistance, numenorSubsidence } from './island';
import { createNumenorOcean, numenorWaterHeight } from './ocean';
import { createNumenorSettlement } from './settlement';

function projection(phase: number, aspect: number) {
  const shot = numenorShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 12000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: readonly [number, number, number]) => new Vector3(...point).project(camera);
}

const aspects = [390 / 844, 0.65, 1, 1.6, 2.05];

describe('Local Númenor shot', () => {
  it.each(aspects)('establishes the entire distinct five-point island at aspect %s', (aspect) => {
    const screen = projection(0.24, aspect);
    // Envelopes of the independently authored coastline and central mountain.
    const tips = [
      [20, 0, -610],
      [510, 0, -295],
      [500, 0, 370],
      [-405, 0, 460],
      [-530, 0, -285],
      [0, 150, 0],
    ] as const;
    for (const tip of tips) {
      const point = screen(tip);
      expect(Math.abs(point.x)).toBeLessThan(0.94);
      expect(Math.abs(point.y)).toBeLessThan(0.85);
      expect(Math.abs(point.z)).toBeLessThan(1);
    }
    const x = tips.map((tip) => screen(tip).x);
    expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(0.8);
  });

  it.each(aspects)(
    'shows the capital at the first surge and then the harbour at aspect %s',
    (aspect) => {
      for (const phase of [0.4, 0.43, 0.45, 0.48]) {
        const screen = projection(phase, aspect);
        // The conservative envelope is larger than the sinking city at impact.
        for (const point of [
          [115, -5, -65],
          [245, -5, 35],
          [115, 90, 35],
          [245, 90, -65],
        ] as const) {
          const p = screen(point);
          expect(Math.abs(p.x)).toBeLessThan(0.96);
          expect(p.y).toBeGreaterThan(-0.52);
          expect(p.y).toBeLessThan(0.9);
        }
      }
      for (const phase of [0.5, 0.53, 0.55, 0.58]) {
        const screen = projection(phase, aspect);
        for (const point of [
          [320, 0, 30],
          [410, 0, 125],
          [320, 60, 125],
          [410, 60, 30],
        ] as const) {
          const p = screen(point);
          expect(Math.abs(p.x)).toBeLessThan(0.96);
          // On portrait displays the history caption occupies the bottom fifth.
          expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.52 : -0.85);
          expect(p.y).toBeLessThan(0.9);
        }
      }
    },
  );

  it.each(aspects)(
    'returns to the last central ridge and ocean without overshooting at aspect %s',
    (aspect) => {
      for (const phase of [0.64, 0.67, 0.7, 0.73, 0.76, 0.8]) {
        const screen = projection(phase, aspect);
        // Allow a conservative residual summit height, even though it has mostly sunk.
        const point = screen([0, 60, 0]);
        expect(Math.abs(point.x)).toBeLessThan(0.75);
        expect(point.y).toBeGreaterThan(-0.5);
        expect(point.y).toBeLessThan(0.85);
      }
      const close = numenorShot(0.55, aspect);
      const aftermath = numenorShot(0.8, aspect);
      expect(aftermath.position[1]).toBeGreaterThan(close.position[1] + 300);
      expect(aftermath.fov).toBeGreaterThan(close.fov + 8);
    },
  );

  it.each(aspects)(
    'reveals the retreating lowlands before the last ridge disappears at aspect %s',
    (aspect) => {
      // Sample the authored island on a regular lattice, then apply its actual
      // subsidence. This is geometric framing above the nominal sea level;
      // dynamic storm-crest occlusion is deliberately not inferred here.
      for (const [phase, minimum] of [
        [0.48, 0.59],
        [0.5, 0.6],
        [0.55, 0.49],
        [0.58, 0.95],
      ]) {
        const screen = projection(phase, aspect);
        let remaining = 0;
        let framed = 0;
        for (let x = -610; x <= 610; x += 15) {
          for (let z = -610; z <= 610; z += 15) {
            if (numenorShoreDistance(x, z) < 0) continue;
            const y = numenorHeight(x, z) + numenorSubsidence(phase);
            if (y <= 0) continue;
            remaining++;
            const p = screen([x, y, z]);
            if (Math.abs(p.x) < 0.96 && p.y > (aspect < 0.9 ? -0.52 : -0.9) && p.y < 0.94) framed++;
          }
        }
        expect(remaining).toBeGreaterThan(200);
        expect(framed / remaining, `phase ${phase}`).toBeGreaterThan(minimum);
      }
      // Rise continuously before the regional subsidence has finished; no
      // mid-escape dip or new cut is needed to reveal the drowned coast.
      let last = numenorShot(0.43, aspect).position[1];
      for (let phase = 0.435; phase <= 0.84; phase += 0.005) {
        const next = numenorShot(phase, aspect).position[1];
        expect(next).toBeGreaterThanOrEqual(last);
        last = next;
      }
    },
  );

  it.each([true, false])(
    'retains all nine escaping ships on the final sweep (compact %s)',
    (compact) => {
      const ocean = createNumenorOcean(compact, numenorHeight, numenorSubsidence);
      const settlement = createNumenorSettlement(
        compact,
        numenorHeight,
        numenorSubsidence,
        ocean.surfaceHeight,
      );
      try {
        const fleet = settlement.root.children[1];
        expect(fleet.children).toHaveLength(9);
        for (let phase = 0.55; phase <= 0.8; phase += 0.005) {
          settlement.update(phase, phase * 15);
          for (const aspect of compact ? [390 / 844, 0.65, 1] : [1.6, 2.05]) {
            const screen = projection(phase, aspect);
            for (const ship of fleet.children) {
              const p = screen(ship.position.toArray());
              expect(Math.abs(p.x), `phase ${phase}, aspect ${aspect}`).toBeLessThan(0.98);
              expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.52 : -0.85);
              expect(p.y).toBeLessThan(0.9);
            }
          }
        }
      } finally {
        settlement.dispose();
        ocean.dispose();
      }
    },
  );

  it('drifts smoothly above the actual stage terrain and water', () => {
    for (const aspect of [390 / 844, 1.6]) {
      let previous: Vector3 | undefined;
      let velocity: Vector3 | undefined;
      let previousFov: number | undefined;
      for (let phase = 0.18; phase <= 0.84; phase += 1 / 600) {
        const s = numenorShot(phase, aspect);
        const position = new Vector3(...s.position);
        const land = numenorHeight(position.x, position.z) + numenorSubsidence(phase);
        const sea = numenorWaterHeight(position.x, position.z, phase, 15 * phase, land);
        expect(position.y - Math.max(land, sea)).toBeGreaterThan(90);
        if (previous) {
          const movement = position.clone().sub(previous);
          expect(movement.length()).toBeLessThan(18.5);
          if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(1.15);
          velocity = movement;
        }
        if (previousFov !== undefined) expect(Math.abs(s.fov - previousFov)).toBeLessThan(0.36);
        previous = position;
        previousFov = s.fov;
      }
      expect(numenorShot(0.1, aspect)).toEqual(numenorShot(0.18, aspect));
      expect(numenorShot(0.9, aspect)).toEqual(numenorShot(0.84, aspect));
    }
  });
});
