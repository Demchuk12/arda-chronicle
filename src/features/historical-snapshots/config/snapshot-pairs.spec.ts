import { crossing, geographyAt, TRANSITIONS } from '@entities/atlas';
import { formatParam, parseDate, toAbsolute } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { describe, expect, it } from 'vitest';
import { encodeCameraLink, findSnapshotPair, SNAPSHOT_PAIRS, snapshotPairsForTrip } from '../index';

describe('global historical snapshot pairs', () => {
  it('uses exactly the six stable global presets in timeline order', () => {
    expect(SNAPSHOT_PAIRS.map(({ id }) => id)).toEqual([
      'fall-of-lamps',
      'darkening-of-trees',
      'flooding-beleriand',
      'rise-numenor',
      'downfall-numenor',
      'fall-barad-dur',
    ]);
    expect(SNAPSHOT_PAIRS.map(({ from, to }) => [formatParam(from), formatParam(to)])).toEqual([
      ['YL-1000', 'YT-1'],
      ['YT-1500', 'FA-1'],
      ['FA-587', 'FA-588'],
      ['FA-590', 'SA-1'],
      ['SA-3319', 'SA-3320'],
      ['TA-3019', 'TA-3020'],
    ]);
    expect(findSnapshotPair('local-smaug')).toBeUndefined();
    expect(findSnapshotPair('not-a-snapshot')).toBeUndefined();
  });

  it('derives each state from the original adjacent transition and verifies valid dates', () => {
    expect(SNAPSHOT_PAIRS).toHaveLength(TRANSITIONS.length);
    for (const [index, pair] of SNAPSHOT_PAIRS.entries()) {
      const transition = TRANSITIONS[index];
      expect(findSnapshotPair(pair.id)).toBe(pair);
      expect(pair.to).toEqual(transition.boundary);
      expect(pair.title).toBe(transition.title);
      expect(pair.dateLabel).toBe(transition.date);
      expect(geographyAt(pair.from)).toBe(transition.from);
      expect(geographyAt(pair.to)).toBe(transition.to);
      expect(pair.fromState).toBe(transition.from);
      expect(pair.toState).toBe(transition.to);
      expect(toAbsolute(pair.to) - toAbsolute(pair.from)).toBe(1);
      expect(parseDate(formatParam(pair.from))).toEqual(pair.from);
      expect(parseDate(formatParam(pair.to))).toEqual(pair.to);
      expect(crossing(pair.from, pair.to).events).toEqual([transition]);
      expect(pair.summary && pair.note).toBeTruthy();
      expect(pair.sources.length).toBeGreaterThan(0);
      for (const ref of pair.sources) expect(BOOK_TITLES[ref.book] && ref.section).toBeTruthy();
      expect(pair.focus && encodeCameraLink(pair.focus)).toBeTruthy();
    }
  });

  it('finds crossed global comparisons in travel order without treating local stories as geography', () => {
    const ids = (from: string, to: string) =>
      snapshotPairsForTrip({ from: parseDate(from)!, to: parseDate(to)! }).map((pair) => pair.id);
    expect(ids('SA-3300', 'TA-3019')).toEqual(['downfall-numenor']);
    expect(ids('FA-587', 'SA-1')).toEqual(['flooding-beleriand', 'rise-numenor']);
    expect(ids('SA-1', 'FA-587')).toEqual(['rise-numenor', 'flooding-beleriand']);
    expect(ids('TA-2941', 'TA-2942')).toEqual([]);
    expect(ids('TA-3019', 'TA-3019')).toEqual([]);
  });

  it('distinguishes atlas state boundaries from the actual in-world event chronology', () => {
    expect(findSnapshotPair('darkening-of-trees')?.note).toContain('РД 1495');
    expect(findSnapshotPair('rise-numenor')?.note).toContain('ДЕ 32');
    expect(findSnapshotPair('downfall-numenor')?.note).toContain('ДЕ 3319');
    expect(findSnapshotPair('fall-barad-dur')?.note).toContain('25 березня ТЕ 3019');
  });
});
