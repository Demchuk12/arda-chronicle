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

  it('thickens only the local-stage wood without shifting terminal foliage', () => {
    const standard = growTree(TELPERION, 400);
    const mature = growTree(TELPERION, 400, 1.3);
    expect(mature.leaves).toEqual(standard.leaves);
    expect(mature.wood.getAttribute('position').count).toBe(
      standard.wood.getAttribute('position').count,
    );
    expect(mature.wood.getAttribute('position').array).not.toEqual(
      standard.wood.getAttribute('position').array,
    );
    standard.wood.dispose();
    mature.wood.dispose();
  });

  it('sets the vessel of each lamp inside its cage', () => {
    for (const which of ['illuin', 'ormal'] as const) {
      const { foundation, sections, vessel } = raiseLamp(which);
      foundation.computeBoundingBox();
      sections.forEach((part) => part.computeBoundingBox());
      vessel.computeBoundingBox();
      expect(vessel.boundingBox!.min.y).toBeGreaterThan(0.93);
      expect(sections[2].boundingBox!.max.y).toBeGreaterThan(vessel.boundingBox!.max.y);
      expect(foundation.boundingBox!.max.y).toBeCloseTo(0.112);
      expect(sections[0].boundingBox!.max.y).toBeCloseTo(sections[1].boundingBox!.min.y, 2);
      expect(sections[1].boundingBox!.max.y).toBeCloseTo(sections[2].boundingBox!.min.y, 2);
      for (const part of [foundation, ...sections, vessel])
        expect(Array.from(part.attributes['normal'].array).every(Number.isFinite)).toBe(true);
    }
  });
});
