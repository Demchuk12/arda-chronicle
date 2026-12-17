import { describe, it, expect } from 'vitest';
import { TRANSITIONS } from '@entities/atlas';
import { highlights } from './journey';

describe('Journey montage', () => {
  it('keeps both floods in order across a long jump in either direction', () => {
    const forward = highlights(TRANSITIONS);
    expect(forward.map((e) => e.to)).toEqual(['trees', 'remnants', 'exile']);
    expect(highlights([...TRANSITIONS].reverse())).toEqual([...forward].reverse());
  });
  it('retains all events in a short jump', () => {
    const nearby = TRANSITIONS.slice(2, 5);
    expect(highlights(nearby)).toEqual(nearby);
  });
});
