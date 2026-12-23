import { raiseLamp } from './lamps';
import { growTree, LAURELIN, TELPERION } from './two-trees';

describe('models of the elder days', () => {
  for (const [name, habit] of Object.entries({ TELPERION, LAURELIN }))
    it(`grows ${name} one unit tall with its crown clear of the ground`, () => {
      const { wood, leaves } = growTree(habit, 400);
      wood.computeBoundingBox();
      expect(wood.boundingBox!.max.y).toBeGreaterThan(0.85);
      expect(wood.boundingBox!.max.y).toBeLessThanOrEqual(1);
      expect(leaves).toHaveLength(400);
      for (const { at, shade } of leaves) {
        expect(at[1]).toBeGreaterThan(0.12);
        expect(Math.hypot(at[0], at[2])).toBeLessThan(0.65);
        expect(shade).toBeGreaterThanOrEqual(0);
        expect(shade).toBeLessThanOrEqual(1);
      }
      expect(growTree(habit, 400).leaves).toEqual(leaves);
    });

  it('sets the vessel of each lamp inside its cage', () => {
    for (const which of ['illuin', 'ormal'] as const) {
      const { pillar, vessel } = raiseLamp(which);
      pillar.computeBoundingBox();
      vessel.computeBoundingBox();
      expect(vessel.boundingBox!.min.y).toBeGreaterThan(0.93);
      expect(pillar.boundingBox!.max.y).toBeGreaterThan(vessel.boundingBox!.max.y);
    }
  });
});
