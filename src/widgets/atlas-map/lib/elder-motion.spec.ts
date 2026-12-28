import { describe, expect, it } from 'vitest';
import { LAMP_FALL, TREE_DRAIN, lampAngle, lampPower, treePower } from './elder-motion';

describe('motion of the elder lights', () => {
  it.each([0, 1] as const)('topples Lamp %s around its foot and settles after impact', (index) => {
    const [start, impact] = LAMP_FALL[index];
    expect(lampAngle(index, start)).toBeCloseTo(0);
    const early = Math.abs(lampAngle(index, start + (impact - start) * 0.25));
    const late = Math.abs(lampAngle(index, start + (impact - start) * 0.75));
    expect(late).toBeGreaterThan(early * 5);
    expect(Math.abs(lampAngle(index, impact))).toBeCloseTo(1.555);
    expect(Math.abs(lampAngle(index, 1))).toBeCloseTo(1.555);
    expect(lampPower(index, 0)).toBe(1);
    expect(lampPower(index, impact)).toBeGreaterThan(0);
    expect(lampPower(index, impact + 0.07)).toBe(0);
  });
  it('drains the silver Tree before the golden Tree, not both at once', () => {
    expect(treePower(0, 0)).toBe(1);
    expect(treePower(1, 0)).toBe(1);
    expect(treePower(0, 0.28)).toBeLessThan(treePower(1, 0.28));
    expect(treePower(0, TREE_DRAIN[0][1])).toBe(0);
    expect(treePower(1, TREE_DRAIN[1][1])).toBe(0);
  });
});
