import { describe, it, expect } from 'vitest';
import { crossing, geographyAt, TRANSITIONS } from './world-history';

describe('Atlas chronology', () => {
  it('preserves the geography through the year of each catastrophe', () => {
    expect(geographyAt({ era: 'FA', year: 587 })).toBe('beleriand');
    expect(geographyAt({ era: 'FA', year: 588 })).toBe('remnants');
    expect(geographyAt({ era: 'SA', year: 1 })).toBe('numenor');
    expect(geographyAt({ era: 'SA', year: 3319 })).toBe('numenor');
    expect(geographyAt({ era: 'SA', year: 3320 })).toBe('exile');
    expect(geographyAt({ era: 'TA', year: 3019 })).toBe('exile');
    expect(geographyAt({ era: 'TA', year: 3020 })).toBe('renewed');
  });
  it('orders the same boundaries in reverse and never replays an unchanged date', () => {
    const start = { era: 'YL', year: 1 } as const;
    const end = { era: 'FO', year: 1 } as const;
    expect(crossing(start, end)).toEqual({ reverse: false, events: TRANSITIONS });
    expect(crossing(end, start)).toEqual({ reverse: true, events: [...TRANSITIONS].reverse() });
    for (const { boundary } of TRANSITIONS) expect(crossing(boundary, boundary).events).toEqual([]);
  });
});
