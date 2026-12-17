import { describe, it, expect } from 'vitest';
import { floodArrival } from './flood';

describe('coastal inundation', () => {
  it('crosses the sill before reaching a basin and leaves a surviving island dry', () => {
    const arrival = floodArrival(
      5,
      new Int16Array([
        -1, -1, -1, -1, -1, -1, 70, 70, 70, -1, -1, 20, 1, 70, -1, -1, 70, 70, 70, -1, -1, -1, -1,
        -1, -1,
      ]),
      new Uint8Array(25).fill(1).fill(0, 18, 19),
      80,
    );
    expect(arrival[12]).toBeGreaterThan(arrival[11]);
    expect(arrival[12]).toBeLessThan(arrival[7]);
    expect(arrival[18]).toBe(0);
    expect(arrival[0]).toBe(0);
  });
  it('does not seed inland lakes or wrap across rows', () => {
    const mask = new Uint8Array(20);
    mask[5] = mask[13] = 1;
    const arrival = floodArrival(
      5,
      new Int16Array([-1, -1, -1, -1, -1, 10, 5, 5, 5, 5, 5, 5, -1, 1, 5, 5, 5, 5, 5, 5]),
      mask,
      60,
    );
    expect(arrival[5]).toBeGreaterThan(0);
    expect(arrival[13]).toBe(0);
    const seam = floodArrival(
      4,
      new Int16Array([-1, -1, -1, -1, 5, 1, 1, -1, 5, 1, 1, 1]),
      new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]),
      60,
    );
    expect(seam[8]).toBe(0);
  });
});
