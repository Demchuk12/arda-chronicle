import { describe, it, expect } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { atmosphere } from './atmosphere';

describe('Weather of the transitions', () => {
  it.each(TRANSITIONS)('meets the resting map at both ends of $title', ({ from, to }) => {
    // The spot of a lightning strike does not matter without a flash.
    const strike = [0, 0];
    expect({ ...atmosphere(from, to, 0), strike }).toEqual(atmosphere(from, from, 0));
    expect({ ...atmosphere(from, to, 1), strike }).toEqual(atmosphere(to, to, 0));
  });

  it.each(TRANSITIONS)('changes without jumps during $title', ({ from, to }) => {
    const step = 1 / 2000;
    for (let phase = 0; phase < 1; phase += step) {
      const now = atmosphere(from, to, phase);
      const next = atmosphere(from, to, phase + step);
      for (const key of ['storm', 'flash', 'lamps', 'trees', 'eruption', 'globe', 'shake'] as const)
        expect(Math.abs(next[key] - now[key])).toBeLessThan(0.08);
    }
  });

  it('keeps the fallen Lamps dark during the rewound geographic act only', () => {
    expect(atmosphere('lamps', 'lamps', 0).beacons).toEqual([1, 1]);
    expect(atmosphere('lamps', 'trees', 0).beacons).toEqual([1, 1]);
    expect(atmosphere('lamps', 'trees', 0.35).beacons[1]).toBeGreaterThan(0.5);
    for (const phase of [0.35, 0.43, 0.675, 0.87, 1]) {
      const original = atmosphere('lamps', 'trees', phase);
      expect(atmosphere('lamps', 'trees', phase, true)).toEqual({
        ...original,
        lamps: 0,
        beacons: [0, 0],
      });
    }
    expect(atmosphere('lamps', 'trees', 1, true)).toEqual(atmosphere('trees', 'trees', 0));
    for (const event of TRANSITIONS.filter(({ to }) => to !== 'trees')) {
      expect(atmosphere(event.from, event.to, 0.35, true)).toEqual(
        atmosphere(event.from, event.to, 0.35),
      );
    }
  });

  it('stages the Downfall as a storm and sinking island, not an eruption', () => {
    const at = (phase: number) => atmosphere('numenor', 'exile', phase);
    expect(at(0.18).storm).toBeLessThan(at(0.4).storm);
    expect(at(0.6).storm).toBeGreaterThan(0.7);
    expect(at(0.88).storm).toBe(0);
    expect(at(0.7).globe).toBe(0);
    expect(at(0.88).globe).toBeGreaterThan(0.8);
    for (let phase = 0; phase <= 1; phase += 0.01) {
      expect(at(phase).eruption).toBe(0);
      expect(at(phase).shake).toBeLessThan(0.7);
    }
  });

  it.each(TRANSITIONS)('keeps lightning rare in $title', ({ from, to, seconds }) => {
    // WCAG 2.3.1 allows three flashes a second. These scenes have two at most.
    let flashes = 0;
    let bright = false;
    for (let phase = 0; phase <= 1; phase += 1 / (seconds * 60)) {
      const lit = atmosphere(from, to, phase).flash > 0.4;
      if (lit && !bright) flashes++;
      bright = lit;
    }
    expect(flashes).toBeLessThanOrEqual(2);
  });
});
