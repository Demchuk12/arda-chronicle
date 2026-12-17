import {
  compareDates,
  eraSpan,
  formatLong,
  formatParam,
  formatShort,
  fromScale,
  parseDate,
  toAbsolute,
  toScale,
} from './arda-time';
import { ERAS } from './eras';

describe('arda-time', () => {
  it('orders dates across eras', () => {
    expect(compareDates({ era: 'SA', year: 3441 }, { era: 'TA', year: 1 })).toBeLessThan(0);
    expect(compareDates({ era: 'TA', year: 3019 }, { era: 'TA', year: 2941 })).toBeGreaterThan(0);
    expect(toAbsolute({ era: 'TA', year: 1 }) - toAbsolute({ era: 'SA', year: 3441 })).toBe(1);
  });

  it('parses and formats the URL form', () => {
    expect(parseDate('TA-3019')).toEqual({ era: 'TA', year: 3019 });
    expect(formatParam({ era: 'SA', year: 32 })).toBe('SA-32');
    for (const bad of ['', null, 'TA', 'XX-5', 'TA-0', 'TA-3022', 'ta-3019'])
      expect(parseDate(bad)).toBeNull();
  });

  it('formats for people, marking nominal years', () => {
    expect(formatShort({ era: 'TA', year: 3019 })).toBe('ТЕ 3019');
    expect(formatLong({ era: 'TA', year: 3019 })).toBe('рік 3019 Третьої епохи');
    expect(formatShort({ era: 'YT', year: 10 })).toBe('бл. РД 10');
  });

  it('splits the scale by era weights without gaps', () => {
    expect(eraSpan('YL').start).toBe(0);
    expect(eraSpan('FO').end).toBe(1);
    for (let i = 1; i < ERAS.length; i++)
      expect(eraSpan(ERAS[i].id).start).toBe(eraSpan(ERAS[i - 1].id).end);
  });

  it('maps first and last years to era edges and back', () => {
    for (const era of ERAS) {
      expect(fromScale(toScale({ era: era.id, year: 1 }))).toEqual({ era: era.id, year: 1 });
      expect(fromScale(toScale({ era: era.id, year: era.length }))).toEqual({
        era: era.id,
        year: era.length,
      });
    }
    expect(fromScale(toScale({ era: 'TA', year: 3019 }))).toEqual({ era: 'TA', year: 3019 });
    expect(fromScale(-1)).toEqual({ era: 'YL', year: 1 });
    expect(fromScale(2)).toEqual({ era: 'FO', year: 220 });
  });
});
