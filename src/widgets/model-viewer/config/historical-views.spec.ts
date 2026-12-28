import { describe, expect, it } from 'vitest';
import { cityBySlug } from './cities';
import { historicalComparisons, historicalModelState } from './historical-views';

describe('historical city opening views', () => {
  it('selects the intact fortress or ruins for the historical year', () => {
    expect(historicalModelState('fornost', { era: 'TA', year: 1973 })?.viewId).toBe('whole');
    expect(historicalModelState('fornost', { era: 'TA', year: 1975 })?.viewId).toBe('dike');
    expect(historicalModelState('weathertop', { era: 'TA', year: 1408 })?.viewId).toBe('tower');
    expect(historicalModelState('weathertop', { era: 'TA', year: 3018 })?.viewId).toBe('whole');
  });
  it('does not guess a state for periods not covered and labels the year of destruction', () => {
    expect(historicalModelState('fornost', { era: 'FA', year: 590 })).toBeUndefined();
    expect(historicalModelState('fornost', { era: 'FO', year: 1 })).toBeUndefined();
    expect(historicalModelState('fornost', { era: 'TA', year: 1974 })?.label).toMatch(
      /Рік руйнування/,
    );
  });
  it('labels Utumno using nominal years rather than exact chronology', () => {
    expect(historicalModelState('utumno', { era: 'YT', year: 1100 })?.viewId).toBe('after');
    expect(historicalModelState('utumno', { era: 'YT', year: 1100 })?.label).toMatch(/умовний/);
    for (const slug of ['fornost', 'weathertop', 'utumno']) {
      const city = cityBySlug(slug)!;
      const grouped = historicalComparisons(slug).flatMap((group) => group.views);
      expect(new Set(grouped)).toEqual(new Set(city.views.map((view) => view.id)));
    }
  });
  it('references actual camera stops, not invented geometry', () => {
    for (const slug of ['fornost', 'weathertop']) {
      for (const year of [1200, 3019]) {
        expect(
          cityBySlug(slug)!.views.some(
            (v) => v.id === historicalModelState(slug, { era: 'TA', year })?.viewId,
          ),
        ).toBe(true);
      }
    }
  });
});
