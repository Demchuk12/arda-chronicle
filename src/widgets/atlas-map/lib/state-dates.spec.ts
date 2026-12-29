import { TRANSITIONS } from '@entities/atlas';
import { STATE_DATES, terrainKey, terrainGeography, transitionTerrainKeys } from './state-dates';
import { describe, expect, it } from 'vitest';
import { beleriandSurface } from './state-dates';

describe('Beleriand surface through the First Age', () => {
  it('keeps Ard-galen unburnt before the Battle of Sudden Flame', () => {
    expect(beleriandSurface({ era: 'YT', year: 1000 })).toEqual({
      scorched: false,
      hillOfSlain: false,
      ivrinDefiled: false,
    });
    expect(beleriandSurface({ era: 'FA', year: 454 }).scorched).toBe(false);
    expect(beleriandSurface({ era: 'FA', year: 455 })).toEqual({
      scorched: true,
      hillOfSlain: false,
      ivrinDefiled: false,
    });
  });

  it('only shows the green mound after the Nirnaeth, until the drowning', () => {
    expect(beleriandSurface({ era: 'FA', year: 471 }).hillOfSlain).toBe(false);
    expect(beleriandSurface({ era: 'FA', year: 472 })).toEqual({
      scorched: true,
      hillOfSlain: true,
      ivrinDefiled: false,
    });
    expect(beleriandSurface({ era: 'FA', year: 587 }).hillOfSlain).toBe(true);
    expect(beleriandSurface({ era: 'FA', year: 494 }).ivrinDefiled).toBe(false);
    expect(beleriandSurface({ era: 'FA', year: 495 }).ivrinDefiled).toBe(true);
    expect(beleriandSurface({ era: 'FA', year: 588 })).toEqual({
      scorched: false,
      hillOfSlain: false,
      ivrinDefiled: false,
    });
    expect(beleriandSurface({ era: 'SA', year: 455 }).scorched).toBe(false);
  });
});

describe('Dated terrain cache keys', () => {
  it('distinguishes the two Trees geography variants, without new shader states', () => {
    expect(terrainKey('trees', { era: 'YT', year: 1089 })).toBe('ringil-inland');
    expect(terrainKey('trees', { era: 'YT', year: 1098 })).toBe('ringil-inland');
    expect(terrainKey('trees', { era: 'YT', year: 1099 })).toBe('beleriand');
    expect(terrainKey('trees', { era: 'YT', year: 1500 })).toBe('beleriand');
    expect(terrainKey('ringil-inland')).toBe('ringil-inland');
    expect(terrainKey('renewed')).toBe('exile');
    expect(terrainGeography('ringil-inland')).toBe('trees');
    expect(STATE_DATES['ringil-inland']).toEqual({ era: 'YT', year: 1 });
  });

  it('ends the Lamps before the War of the Powers and starts the death of the Trees after it', () => {
    expect(transitionTerrainKeys(TRANSITIONS[0])).toEqual({ from: 'lamps', to: 'ringil-inland' });
    expect(transitionTerrainKeys(TRANSITIONS[1])).toEqual({ from: 'beleriand', to: 'beleriand' });
    expect(TRANSITIONS.slice(2).map(transitionTerrainKeys)).toEqual([
      { from: 'beleriand', to: 'remnants' },
      { from: 'remnants', to: 'numenor' },
      { from: 'numenor', to: 'exile' },
      { from: 'exile', to: 'exile' },
    ]);
  });
});
