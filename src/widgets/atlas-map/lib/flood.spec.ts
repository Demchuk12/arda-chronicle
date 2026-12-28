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
  it('preserves successive arrivals beyond the old fixed travel horizon', () => {
    const elevation = new Int16Array([-1, 1, 1, 1, 1, 1, 1, 1, 1]);
    const mask = new Uint8Array([0, 1, 1, 1, 1, 1, 1, 1, 1]);
    const arrival = floodArrival(elevation.length, elevation, mask, 1);
    for (let x = 2; x < elevation.length; x++) {
      expect(arrival[x]).toBeGreaterThan(arrival[x - 1]);
    }
    expect(arrival[8]).toBe(255);
  });

  it('cannot take a diagonal shortcut through two surviving ridges', () => {
    const elevation = new Int16Array([-1, 1, 70, 70, 70, 1, 70, 70, 70]);
    const mask = new Uint8Array([0, 1, 0, 0, 0, 1, 0, 0, 0]);
    const arrival = floodArrival(3, elevation, mask, 10);
    expect(arrival[1]).toBeGreaterThan(0);
    expect(arrival[5]).toBe(0);
  });

  it('allows a lake to carry the flood only after the sea reaches its bank', () => {
    const elevation = new Int16Array([-1, 8, -1, -1, 1, 1, 1]);
    const mask = new Uint8Array([0, 1, 0, 0, 1, 1, 1]);
    const arrival = floodArrival(7, elevation, mask, 6);
    expect(arrival[1]).toBeGreaterThan(0);
    expect(arrival[2]).toBe(0);
    expect(arrival[3]).toBe(0);
    expect(arrival[4]).toBeGreaterThan(arrival[1]);
    expect(arrival[6]).toBeGreaterThan(arrival[4]);
  });
});
