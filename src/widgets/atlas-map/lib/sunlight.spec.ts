import { describe, expect, it } from 'vitest';
import { bakeLight } from './sunlight';

const size = 60;
function lightAround(height: number) {
  const surface = new Float32Array(size * size);
  for (let y = 28; y < 32; y++) for (let x = 28; x < 32; x++) surface[y * size + x] = height;
  const light = bakeLight(surface, size, size, 1);
  return {
    sun: (x: number, y: number) => light[2 * (y * size + x)],
    rise: (x: number, y: number) => light[2 * (y * size + x) + 1],
  };
}

describe('bakeLight', () => {
  it('lights level ground fully, up to the edges', () => {
    const light = bakeLight(new Float32Array(size * size), size, size, 1);
    expect(light.every((value, i) => value === (i % 2 ? 128 : 255))).toBe(true);
  });

  it('casts the shadow away from the west-northwest sun only', () => {
    const { sun } = lightAround(30);
    expect(sun(35, 33)).toBeLessThan(60);
    expect(sun(24, 27)).toBe(255);
    expect(sun(30, 30)).toBe(255);
  });

  it('lengthens the shadow with height', () => {
    expect(lightAround(8).sun(41, 37)).toBe(255);
    expect(lightAround(40).sun(41, 37)).toBeLessThan(128);
  });

  it('marks crests above and their foot below the surroundings', () => {
    const { rise } = lightAround(20);
    expect(rise(30, 30)).toBeGreaterThan(140);
    expect(rise(26, 30)).toBeLessThan(128);
  });
});
