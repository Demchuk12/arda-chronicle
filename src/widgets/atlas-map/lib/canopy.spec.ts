import { describe, expect, it } from 'vitest';
import { canopyLight, canopySize } from './canopy';

describe('canopy lighting', () => {
  it('recreates the same highlights and shaded gaps after a map reload', () => {
    const first = canopyLight();
    const next = canopyLight();
    expect(first.length).toBe(canopySize ** 2);
    expect(first.every((value, i) => value === next[i])).toBe(true);
    expect(first.some((value) => value < 40)).toBe(true);
    expect(first.some((value) => value > 210)).toBe(true);
  });
});
