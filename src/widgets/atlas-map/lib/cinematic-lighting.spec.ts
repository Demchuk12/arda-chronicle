import { DirectionalLight, HemisphereLight, Light, PointLight, type Group } from 'three';
import { describe, expect, it } from 'vitest';
import { createLampsAtmosphere } from './local-lamps/atmosphere';
import { createValinorAtmosphere } from './local-trees/atmosphere';
import { createWrathAtmosphere } from './local-wrath/atmosphere';
import { createNumenorAtmosphere } from './local-numenor/atmosphere';
import { createRiseAtmosphere } from './local-numenor-rise/atmosphere';
import { createMordorAtmosphere } from './local-mordor/atmosphere';
import { createSmaugEnvironment } from './local-smaug/environment';
import { createSmaugEffects } from './local-smaug/effects';
import { createBattleEnvironment } from './local-five-armies/environment';

const lights = (root: Group) => {
  const result: Light[] = [];
  root.traverse((object) => {
    if (object instanceof Light) result.push(object);
  });
  return result;
};
const lightingSample = (root: Group) =>
  lights(root).map((light) => ({
    type: light.type,
    intensity: light.intensity,
    position: light.position.toArray(),
    rgb: light.color.toArray(),
    ground: light instanceof HemisphereLight ? light.groundColor.toArray() : undefined,
  }));

describe('Cinematic light rigs', () => {
  it.each([
    ['Lamps', () => createLampsAtmosphere(true, () => 0), 4, 0],
    ['Two Trees', () => createValinorAtmosphere(true, () => 0), 4, 0],
    ['War of Wrath', () => createWrathAtmosphere(true, () => 0), 3, 1],
    ['Downfall of Númenor', () => createNumenorAtmosphere(true), 3, 1],
    [
      'Rising Númenor',
      () =>
        createRiseAtmosphere(
          true,
          () => 0,
          () => 0,
        ),
      3,
      1,
    ],
    ['Mordor', () => createMordorAtmosphere(true, []), 4, 1],
    ['Smaug environment', () => createSmaugEnvironment(true), 3, 0],
    ['Smaug fires', () => createSmaugEffects(true), 7, 0],
    ['Five Armies', () => createBattleEnvironment(true), 3, 0],
  ] as const)(
    '%s keeps the original light and shadow budget and seeks deterministically',
    (_, create, count, shadows) => {
      const part = create();
      try {
        const rig = lights(part.root);
        expect(rig).toHaveLength(count);
        expect(rig.filter((light) => light.castShadow)).toHaveLength(shadows);
        part.update(0.48, 7.2);
        const first = lightingSample(part.root);
        part.update(0.8, 12);
        expect(rig.every((light) => Number.isFinite(light.intensity) && light.intensity >= 0)).toBe(
          true,
        );
        part.update(0.48, 7.2);
        expect(lightingSample(part.root)).toEqual(first);
      } finally {
        part.dispose();
      }
    },
  );

  it('lets the storm remove directional sunlight while retaining broad maritime fill', () => {
    const scene = createNumenorAtmosphere(true);
    try {
      const key = lights(scene.root).find(
        (light) => light instanceof DirectionalLight && light.castShadow,
      )!;
      const fill = lights(scene.root).find((light) => light instanceof HemisphereLight)!;
      scene.update(0.24, 3.6);
      const calm = key.intensity / fill.intensity;
      scene.update(0.52, 7.8);
      expect(key.intensity / fill.intensity).toBeLessThan(0.65);
      expect(calm).toBeGreaterThan(2);
      expect(fill.intensity).toBeGreaterThan(1);
      scene.update(0.8, 12);
      expect(key.intensity / fill.intensity).toBeGreaterThan(1.5);
    } finally {
      scene.dispose();
    }
  });

  it('gives the Valinor reflected palette the last surviving crown, then removes both sources', () => {
    const scene = createValinorAtmosphere(true, () => 0);
    try {
      const fill = lights(scene.root).find(
        (light): light is HemisphereLight => light instanceof HemisphereLight,
      )!;
      scene.update(0.24, 3.6);
      const mingled = fill.color.r / fill.color.b;
      scene.update(0.64, 9.6);
      expect(fill.color.r / fill.color.b).toBeGreaterThan(mingled);
      scene.update(0.8, 12);
      expect(
        lights(scene.root)
          .filter((light) => light instanceof PointLight)
          .every((light) => light.intensity === 0),
      ).toBe(true);
      expect(fill.color.r / fill.color.b).toBeLessThan(mingled);
      expect(fill.intensity).toBeGreaterThan(0);
    } finally {
      scene.dispose();
    }
  });
});
