import { describe, it, expect } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { flight, LAMP_SCENE_CUT } from './flight';

describe('Camera flight', () => {
  it.each(TRANSITIONS)('never halts or lurches between waypoints of $title', (event) => {
    const step = 1 / 600;
    let last = flight(event, 1.6, 0);
    let speed = 0;
    for (let phase = step; phase <= 1; phase += step) {
      const view = flight(event, 1.6, phase);
      const next = Math.log(view.span / last.span);
      // A single deliberate editorial cut between the two impacts.
      if (event.to !== 'trees' || Math.abs(phase - LAMP_SCENE_CUT) > 2 * step)
        expect(Math.abs(next - speed)).toBeLessThan(0.0011);
      speed = next;
      last = view;
    }
  });

  it('keeps the subject in a portrait frame', () => {
    const event = TRANSITIONS[4];
    expect(flight(event, 0.5, 0.44).span).toBeGreaterThan(400);
    expect(flight(event, 1.8, 0.44).span).toBeGreaterThan(flight(event, 0.5, 0.44).span);
  });
});
