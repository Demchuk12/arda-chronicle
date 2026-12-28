import { describe, expect, it } from 'vitest';
import { createValinorEnvironment, valinorHeight } from './environment';

describe('local Valinor landscape', () => {
  it('provides a broad green hill supporting both tree roots and continuous foot slopes', () => {
    for (const x of [-100, 100]) {
      const h = valinorHeight(x, 0);
      expect(h).toBeGreaterThan(30);
      expect(h).toBeLessThan(39);
      for (const [dx, dz] of [
        [40, 0],
        [-40, 0],
        [0, 40],
        [0, -40],
      ]) {
        expect(Math.abs(valinorHeight(x + dx, dz) - h)).toBeLessThan(9);
      }
    }
    expect(valinorHeight(0, 0)).toBeGreaterThan(valinorHeight(0, 200));
    expect(valinorHeight(0, 350)).toBeLessThan(10);
  });
  it('leaves the western gate and Valimar on a plain in front of the far eastern Pelóri', () => {
    for (const x of [420, 650, 950]) {
      expect(valinorHeight(x, 0)).toBeGreaterThan(0);
      expect(valinorHeight(x, 200)).toBeLessThan(8);
    }
    expect(valinorHeight(1510, 0)).toBeGreaterThan(280);
    expect(valinorHeight(1685, 650)).toBeGreaterThan(490);
  });
  it('does not move or remove the ground or dew vessels during darkening and owns disposal', () => {
    const env = createValinorEnvironment(true);
    expect(env.root.children).toHaveLength(4);
    const ground = env.root.getObjectByName('Unbroken green hill and eastern mountain range');
    const bowls = env.root.getObjectByName('Interpretive dew collecting vessels');
    expect(ground).toBeTruthy();
    expect(bowls?.children.length).toBe(6);
    const before = env.root.position.clone();
    env.update(0.22, 2);
    env.update(0.69, 14);
    expect(env.root.position.equals(before)).toBe(true);
    expect(ground?.visible).toBe(true);
    expect(bowls?.visible).toBe(true);
    env.dispose();
    expect(env.root.children).toHaveLength(0);
  });
});
