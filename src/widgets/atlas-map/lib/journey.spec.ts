import { describe, it, expect } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { highlights, historicalDate } from './journey';

describe('Journey montage', () => {
  it('keeps departure, both floods, and final destination in either travel direction', () => {
    const forward = highlights(TRANSITIONS);
    expect(forward.map((e) => e.to)).toEqual(['trees', 'remnants', 'exile', 'renewed']);
    expect(highlights([...TRANSITIONS].reverse())).toEqual([...forward].reverse());
  });
  it('retains all events in a short jump', () => {
    const nearby = TRANSITIONS.slice(2, 5);
    expect(highlights(nearby)).toEqual(nearby);
  });
  it('always includes the last crossed boundary even after montage omissions', () => {
    for (let end = 1; end <= TRANSITIONS.length; end++) {
      const events = TRANSITIONS.slice(0, end);
      const forward = highlights(events);
      const reverse = highlights([...events].reverse());
      expect(forward.at(-1)).toBe(events.at(-1));
      expect(reverse.at(-1)).toBe(events[0]);
    }
  });
  it('uses historical sides of each boundary instead of the target year', () => {
    expect(historicalDate(TRANSITIONS[4], false)).toEqual({ era: 'SA', year: 3319 });
    expect(historicalDate(TRANSITIONS[4], true)).toEqual({ era: 'SA', year: 3320 });
    expect(historicalDate(TRANSITIONS[5], false)).toEqual({ era: 'TA', year: 3019 });
    expect(historicalDate(TRANSITIONS[1], false)).toEqual({ era: 'YT', year: 1500 });
  });
});
