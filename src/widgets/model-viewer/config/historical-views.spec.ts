import { describe, expect, it } from 'vitest';
import { cityBySlug } from './cities';
import { hasModel, modelFile } from './modelled-places';
import {
  historicalComparisons,
  historicalModelState,
  historicalPoster,
  historicalPortraitPoster,
} from './historical-views';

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
  it('distinguishes Isengard before Saruman, the gradual works, the year of the attack, and the Treegarth', () => {
    const slug = 'isengard';
    expect(historicalModelState(slug, { era: 'FA', year: 590 })).toBeUndefined();
    expect(historicalModelState(slug, { era: 'SA', year: 3319 })).toBeUndefined();
    expect(historicalModelState(slug, { era: 'SA', year: 3320 })?.viewId).toBe('green');
    expect(historicalModelState(slug, { era: 'TA', year: 2758 })?.viewId).toBe('green');
    expect(historicalModelState(slug, { era: 'TA', year: 2759 })?.label).toContain('ранньою');
    expect(historicalModelState(slug, { era: 'TA', year: 2952 })?.viewId).toBe('green');
    expect(historicalModelState(slug, { era: 'TA', year: 2953 })?.label).toContain('Поступові');
    expect(historicalModelState(slug, { era: 'TA', year: 3017 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 3018 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 3019 })?.label).toContain('Рік падіння');
    expect(historicalModelState(slug, { era: 'TA', year: 3019 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 3020 })?.viewId).toBe('flooded');
    expect(historicalModelState(slug, { era: 'FO', year: 1 })?.viewId).toBe('flooded');
    expect(historicalPoster(slug, historicalModelState(slug, { era: 'TA', year: 2500 }))).toBe(
      'models/isengard.green.webp',
    );
    expect(historicalPoster(slug, historicalModelState(slug, { era: 'TA', year: 3020 }))).toBe(
      'models/isengard.flooded.webp',
    );
    expect(historicalPoster(slug, { viewId: 'flooded-gate', label: '' })).toBe(
      'models/isengard.flooded.webp',
    );
    expect(historicalPoster(slug, { viewId: 'works', label: '' })).toBeUndefined();
  });
  it('uses distinct assets, lightweight phone variants and identical overview framing across Isengard periods', () => {
    const slug = 'isengard';
    const city = cityBySlug(slug)!;
    const [green, industrial, restored] = historicalComparisons(slug);
    const groups = [green, industrial, restored];
    expect(new Set(groups.flatMap((group) => group.views))).toEqual(
      new Set(city.views.map((v) => v.id)),
    );
    const modelAssets = ['isengard-green', 'isengard', 'isengard-flooded'] as const;
    for (const [i, group] of groups.entries()) {
      const expectedAsset = modelAssets[i]!;
      for (const id of group.views) {
        const view = city.views.find((v) => v.id === id)!;
        expect(view.asset ?? slug).toBe(expectedAsset);
      }
      expect(modelFile(expectedAsset, true)).toBe('models/' + expectedAsset + '.phone.glb.gz');
      expect(modelFile(expectedAsset, false)).toBe('models/' + expectedAsset + '.glb.gz');
    }
    expect(hasModel('isengard-green')).toBe(false);
    expect(hasModel('isengard-flooded')).toBe(false);
    const whole = city.views.find((v) => v.id === 'whole')!;
    for (const id of ['green', 'flooded']) {
      const view = city.views.find((v) => v.id === id)!;
      expect([view.at, view.from, view.lift, view.distance]).toEqual([
        whole.at,
        whole.from,
        whole.lift,
        whole.distance,
      ]);
    }
  });
  it('selects the Dol Guldur historical period without inventing exact construction or abandonment dates', () => {
    const slug = 'dol-guldur';
    expect(historicalModelState(slug, { era: 'FA', year: 590 })).toBeUndefined();
    expect(historicalModelState(slug, { era: 'SA', year: 1700 })?.viewId).toBe('amon-lanc');
    expect(historicalModelState(slug, { era: 'TA', year: 1049 })?.viewId).toBe('amon-lanc');
    expect(historicalModelState(slug, { era: 'TA', year: 1050 })?.representative).toBe(true);
    expect(historicalModelState(slug, { era: 'TA', year: 2063 })?.label).toContain('відсутності');
    expect(historicalModelState(slug, { era: 'TA', year: 2459 })?.label).toContain('відсутності');
    expect(historicalModelState(slug, { era: 'TA', year: 2460 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 2941 })?.label).toContain('Білої Ради');
    expect(historicalModelState(slug, { era: 'TA', year: 2950 })?.label).toContain('Білої Ради');
    expect(historicalModelState(slug, { era: 'TA', year: 2951 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 3019 })?.label).toContain('Рік падіння');
    expect(historicalModelState(slug, { era: 'TA', year: 3019 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 3020 })?.viewId).toBe('ruins');
    expect(historicalModelState(slug, { era: 'FO', year: 1 })?.viewId).toBe('ruins');
    expect(historicalPoster(slug, { viewId: 'amon-lanc', label: '' })).toBe(
      'models/dol-guldur.amon-lanc.webp',
    );
    expect(historicalPoster(slug, { viewId: 'ruins', label: '' })).toBe(
      'models/dol-guldur.ruins.webp',
    );
    expect(historicalPoster(slug, { viewId: 'whole', label: '' })).toBeUndefined();
    expect(hasModel('dol-guldur-ruins')).toBe(false);
    expect(hasModel('dol-guldur-amon-lanc')).toBe(false);
    expect(modelFile('dol-guldur-ruins', true)).toBe('models/dol-guldur-ruins.phone.glb.gz');
    expect(modelFile('dol-guldur-amon-lanc', true)).toBe(
      'models/dol-guldur-amon-lanc.phone.glb.gz',
    );
  });
  it('selects real historical portrait posters only for models that have them', () => {
    expect(historicalPortraitPoster('dol-guldur', 'amon-lanc-summit')).toBe(
      'models/dol-guldur.amon-lanc.portrait.webp',
    );
    expect(historicalPortraitPoster('dol-guldur', 'ruins-pits')).toBe(
      'models/dol-guldur.ruins.portrait.webp',
    );
    expect(historicalPortraitPoster('dol-guldur', 'whole')).toBeUndefined();
    expect(historicalPortraitPoster('isengard', 'green')).toBeUndefined();
  });
  it('partitions Dol Guldur cameras by distinct lazy assets with identical overview framing', () => {
    const slug = 'dol-guldur';
    const city = cityBySlug(slug)!;
    const groups = historicalComparisons(slug);
    expect(groups.length).toBe(3);
    expect(new Set(groups.flatMap((group) => group.views))).toEqual(
      new Set(city.views.map((v) => v.id)),
    );
    const assets = ['dol-guldur-amon-lanc', 'dol-guldur', 'dol-guldur-ruins'];
    const whole = city.views.find((view) => view.id === 'whole')!;
    for (const [i, group] of groups.entries()) {
      for (const id of group.views) {
        const view = city.views.find((v) => v.id === id)!;
        expect(view.asset ?? slug).toBe(assets[i]);
      }
      const view = city.views.find((v) => v.id === group.viewId)!;
      expect([view.at, view.from, view.lift, view.distance]).toEqual([
        whole.at,
        whole.from,
        whole.lift,
        whole.distance,
      ]);
    }
  });
  it('distinguishes ruined Dale, rebuilt Dale and the ambiguous year of Smaug’s attack', () => {
    const slug = 'dale';
    expect(historicalModelState(slug, { era: 'SA', year: 2500 })).toBeUndefined();
    expect(historicalModelState(slug, { era: 'TA', year: 2769 })?.representative).toBe(true);
    expect(historicalModelState(slug, { era: 'TA', year: 2770 })?.label).toContain('Рік нападу');
    expect(historicalModelState(slug, { era: 'TA', year: 2771 })?.viewId).toBe('ruins');
    expect(historicalModelState(slug, { era: 'TA', year: 2941 })?.viewId).toBe('ruins');
    expect(historicalModelState(slug, { era: 'TA', year: 2943 })?.viewId).toBe('ruins');
    expect(historicalModelState(slug, { era: 'TA', year: 2944 })?.viewId).toBe('whole');
    expect(historicalModelState(slug, { era: 'TA', year: 3019 })?.viewId).toBe('whole');
    expect(historicalPoster(slug, { viewId: 'ruins', label: '' })).toBe('models/dale.ruins.webp');
    expect(historicalPortraitPoster(slug, 'ruins')).toBe('models/dale.ruins.portrait.webp');
    expect(hasModel('dale-ruins')).toBe(false);
    expect(modelFile('dale-ruins', true)).toBe('models/dale-ruins.phone.glb.gz');
  });
  it('uses a cautious annual boundary for old, destroyed and rebuilt Lake-town', () => {
    const slug = 'esgaroth';
    expect(historicalModelState(slug, { era: 'TA', year: 2940 })?.viewId).toBe('old-lake');
    expect(historicalModelState(slug, { era: 'TA', year: 2941 })?.label).toContain('спалені палі');
    expect(historicalModelState(slug, { era: 'TA', year: 2941 })?.viewId).toBe('old-lake');
    expect(historicalModelState(slug, { era: 'TA', year: 2942 })?.viewId).toBe('rebuilt');
    expect(historicalModelState(slug, { era: 'TA', year: 2942 })?.representative).toBe(true);
    expect(historicalModelState(slug, { era: 'FO', year: 1 })?.viewId).toBe('rebuilt');
    for (const state of ['ruins', 'rebuilt']) {
      expect(historicalPoster(slug, { viewId: state, label: '' })).toBe(
        `models/esgaroth.${state}.webp`,
      );
      expect(historicalPortraitPoster(slug, state)).toBe(`models/esgaroth.${state}.portrait.webp`);
    }
    expect(hasModel('esgaroth-ruins')).toBe(false);
    expect(hasModel('esgaroth-rebuilt')).toBe(false);
    expect(modelFile('esgaroth-ruins', true)).toBe('models/esgaroth-ruins.glb.gz');
    expect(modelFile('esgaroth-rebuilt', true)).toBe('models/esgaroth-rebuilt.phone.glb.gz');
  });
  it('keeps complete historical camera groups and the same overview framing for each lake region', () => {
    for (const slug of ['dale', 'esgaroth']) {
      const city = cityBySlug(slug)!;
      const groups = historicalComparisons(slug);
      expect(new Set(groups.flatMap((group) => group.views))).toEqual(
        new Set(city.views.map((v) => v.id)),
      );
      const frame = (id: string) => {
        const v = city.views.find((view) => view.id === id)!;
        return [v.at, v.from, v.lift, v.distance, v.portraitLift];
      };
      for (const group of groups) {
        expect(frame(group.viewId)).toEqual(frame(groups[0].viewId));
        const overview = city.views.find((view) => view.id === group.viewId)!;
        for (const id of group.views) {
          const view = city.views.find((v) => v.id === id)!;
          expect(view.asset ?? slug).toBe(overview.asset ?? slug);
        }
      }
    }
  });
  it('labels the late-age forest reconstructions without treating them as exact time snapshots', () => {
    for (const slug of ['lorien', 'fangorn']) {
      const state = historicalModelState(slug, { era: 'SA', year: 1000 })!;
      expect(state.representative).toBe(true);
      expect(state.viewId).toBe('whole');
      expect(state.label).toContain('3019');
      expect(historicalModelState(slug)).toEqual(state);
      expect(historicalComparisons(slug)).toEqual([]);
    }
    expect(hasModel('fangorn')).toBe(true);
    expect(modelFile('fangorn', true)).toBe('models/fangorn.phone.glb.gz');
    expect(modelFile('fangorn', false)).toBe('models/fangorn.glb.gz');
  });
  it('identifies the illustrated Woodland Realm period rather than an exact historical snapshot', () => {
    for (const date of [undefined, { era: 'SA', year: 2100 }] as const) {
      const state = historicalModelState('woodland-realm', date);
      expect(state?.viewId).toBe('whole');
      expect(state?.representative).toBe(true);
      expect(state?.label).toContain('2941');
    }
  });
  it('labels a single harbor reconstruction instead of claiming to reproduce the selected year', () => {
    for (const slug of ['pelargir', 'umbar', 'grey-havens']) {
      const state = historicalModelState(slug, { era: 'SA', year: 2500 })!;
      expect(state.representative).toBe(true);
      expect(state.viewId).toBe('whole');
      expect(state.label).toContain('Третьої епохи');
      expect(historicalModelState(slug)).toEqual(state);
      expect(historicalComparisons(slug)).toEqual([]);
      expect(cityBySlug(slug)!.views.some((view) => view.id === state.viewId)).toBe(true);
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
