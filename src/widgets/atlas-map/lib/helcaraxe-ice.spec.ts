import {
  HELCARAXE_FLOES,
  HELCARAXE_ICE,
  TRANSITIONS,
  ATLAS_GEOGRAPHY,
  existsAt,
} from '@entities/atlas';
import { describe, expect, it } from 'vitest';
import { helcaraxeDistance, helcaraxeWeight, helcaraxeMaterialGLSL } from './helcaraxe-ice';

describe('Helcaraxë material is restricted to the authored active floes', () => {
  it('preserves the three original SVG polygons byte-for-byte', () => {
    expect(HELCARAXE_ICE.d).toBe(
      'M-428 45l31 -23 25 6 10 29 -40 13Z M-355 43l28 -29 31 13 -8 28 -27 11Z M-312 3l31 -13 12 21 -33 6Z',
    );
    expect(ATLAS_GEOGRAPHY.coasts.filter((c) => c.id === 'ice')).toEqual([HELCARAXE_ICE]);
    expect(HELCARAXE_FLOES.map((f) => f.length)).toEqual([5, 5, 4]);
  });
  it('covers the exact floes and excludes the water gaps and unrelated mainland', () => {
    for (const floe of HELCARAXE_FLOES) {
      const x = floe.reduce((sum, p) => sum + p[0], 0) / floe.length;
      const y = floe.reduce((sum, p) => sum + p[1], 0) / floe.length;
      expect(helcaraxeDistance(x, y)).toBeGreaterThan(0);
      for (const [vx, vy] of floe)
        expect(Math.abs(helcaraxeDistance(vx, vy))).toBeLessThan(0.000001);
    }
    expect(helcaraxeDistance(-333, 42)).toBeGreaterThan(0);
    for (const [x, y] of [
      [-372, 9],
      [-358, 29],
      [-800, 237],
      [-389, 255],
      [-126, 264],
      [-264, 25],
      [-420, 80],
    ]) {
      expect(helcaraxeDistance(x, y)).toBeLessThan(0);
    }
    expect(helcaraxeMaterialGLSL.match(/dot\(p,vec2\(/g)).toHaveLength(14);
  });
  it('follows the existing coast existence and transitions without altering any terrain state', () => {
    const dates = [
      { era: 'YL', year: 1000 },
      { era: 'YT', year: 1 },
      { era: 'YT', year: 1098 },
      { era: 'YT', year: 1099 },
      { era: 'YT', year: 1497 },
      { era: 'YT', year: 1500 },
      { era: 'FA', year: 1 },
      { era: 'FA', year: 587 },
      { era: 'FA', year: 588 },
      { era: 'TA', year: 3019 },
    ] as const;
    for (const date of dates)
      expect(helcaraxeWeight(date)).toBe(+existsAt(HELCARAXE_ICE.exists, date));
    const lamps = TRANSITIONS[0],
      trees = TRANSITIONS[1],
      wrath = TRANSITIONS[2],
      date = dates[4];
    expect([0, 0.5, 1].map((phase) => helcaraxeWeight(date, lamps, phase))).toEqual([0, 0.5, 1]);
    expect([0, 0.5, 1].map((phase) => helcaraxeWeight(date, trees, phase))).toEqual([1, 1, 1]);
    expect([0, 0.5, 1].map((phase) => helcaraxeWeight(date, wrath, phase))).toEqual([1, 0.5, 0]);
    for (const event of TRANSITIONS.slice(3)) expect(helcaraxeWeight(date, event, 0.5)).toBe(0);
  });
});
