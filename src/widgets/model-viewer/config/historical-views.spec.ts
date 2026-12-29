import { describe, expect, it } from 'vitest';
import { cityBySlug } from './cities';
import { historicalComparisons, historicalModelState, historicalPoster } from './historical-views';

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
  it('selects the true Ithil mesh before capture, distinguishes the earlier occupation, and groups every camera', () => {
    const slug = 'minas-morgul';
    expect(historicalModelState(slug, { era: 'SA', year: 3319 })).toBeUndefined();
    expect(historicalModelState(slug, { era: 'SA', year: 3428 })?.viewId).toBe('ithil');
    expect(historicalModelState(slug, { era: 'SA', year: 3429 })?.label).toContain('не відтворена');
    const intact = historicalModelState(slug, { era: 'TA', year: 2001 })!;
    const captured = historicalModelState(slug, { era: 'TA', year: 2003 })!;
    expect(intact.viewId).toBe('ithil');
    expect(captured.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 2002 })?.label).toContain(
      'Рік захоплення',
    );
    expect(historicalModelState(slug, { era: 'FO', year: 1 })).toBeUndefined();
    expect(historicalPoster(slug, intact)).toBe('models/minas-morgul.ithil.webp');
    expect(historicalPoster(slug, captured)).toBeUndefined();
    const city = cityBySlug(slug)!;
    const [before, after] = historicalComparisons(slug);
    expect(new Set([...before.views, ...after.views])).toEqual(
      new Set(city.views.map((v) => v.id)),
    );
    expect(
      city.views.filter((v) => before.views.includes(v.id)).every((v) => v.asset === 'minas-ithil'),
    ).toBe(true);
    expect(city.views.filter((v) => after.views.includes(v.id)).every((v) => !v.asset)).toBe(true);
    const view = (id: string) => city.views.find((v) => v.id === id)!;
    expect(view('ithil').at).toEqual(view('whole').at);
    expect(view('ithil').apart?.weather).toBe('morning');
    expect(city.weather).toBe('morgul');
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
