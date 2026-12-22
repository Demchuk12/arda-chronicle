import { expect, it } from 'vitest';
import { packChannel, packRiver } from './terrain-field';

it('keeps the dry floodplain below the water threshold at every distance', () => {
  expect([Infinity, 40, 36, 18, 0].map((d) => packRiver(d, 0))).toEqual([0, 0, 0, 30, 102]);
});

it('preserves antialiasing at both banks even for subpixel channels', () => {
  for (let coverage = 1; coverage <= 255; coverage++) {
    const value = packRiver(12, coverage);
    expect(value).toBeGreaterThan(102);
    expect(Math.abs((value - 102) / 153 - coverage / 255)).toBeLessThan(1 / 255);
  }
});

it('grades a detailed channel from its bank to the deepest water', () => {
  expect([-36, -9, 0, 1, 3, 9].map((shore) => packChannel(shore))).toEqual([
    0, 51, 102, 153, 255, 255,
  ]);
});

it('keeps water in reaches thinner than a pixel of the detailed tile', () => {
  expect(packChannel(-0.51, 0.33)).toBeGreaterThan(108);
  expect(packChannel(-0.4, 0.01)).toBeGreaterThan(102);
});
