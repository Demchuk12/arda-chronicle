import { describe, expect, it } from 'vitest';
import { createMordorEnvironment, mordorHeight, ORODRUIN } from './environment';

describe('local Mordor terrain', () => {
  it('supports the fortress and western bridge abutments while leaving a deep ravine', () => {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      expect(mordorHeight(85 * Math.cos(a), 85 * Math.sin(a))).toBeCloseTo(0, 0);
    }
    expect(mordorHeight(-220, 0)).toBeCloseTo(-25, 1);
    expect(mordorHeight(-160, 0)).toBeLessThan(-90);
  });

  it('has a recessed volcano summit and clear camera approach from the southeast', () => {
    const crater = mordorHeight(ORODRUIN.x, ORODRUIN.z);
    expect(mordorHeight(ORODRUIN.x + 49, ORODRUIN.z)).toBeGreaterThan(crater + 12);
    expect(mordorHeight(390, 760)).toBeLessThan(0);
    expect(mordorHeight(550, 990)).toBeLessThan(0);
  });

  it('builds bounded compact geometry and disposes the detached environment', () => {
    const stage = createMordorEnvironment(true);
    expect(stage.root.children.length).toBe(3);
    expect(
      stage.root.getObjectByName('Basalt plateau, ash plains and distant ranges'),
    ).toBeTruthy();
    expect(() => stage.update(0.55, 5)).not.toThrow();
    expect(() => stage.update(0.82, 9)).not.toThrow();
    stage.dispose();
    expect(stage.root.children).toHaveLength(0);
  });
});
