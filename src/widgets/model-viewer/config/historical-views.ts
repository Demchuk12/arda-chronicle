import type { ArdaDate } from '@shared/lib';

/** Two existing reconstructions of the same site. A calendar year cannot resolve the day of a fall;
 * we do not guess which side of it the reader meant. Neither scene is a surveyed city plan.
 */
export interface HistoricalModelState {
  viewId: string;
  label: string;
}

export function hasHistoricalViews(slug: string): boolean {
  return (
    slug === 'fornost' || slug === 'weathertop' || slug === 'utumno' || slug === 'minas-morgul'
  );
}

export function historicalModelState(
  slug: string,
  date?: ArdaDate | null,
): HistoricalModelState | undefined {
  if (!date || !hasHistoricalViews(slug)) return;
  if (slug === 'minas-morgul') {
    const before = { viewId: 'ithil', label: 'Мінас Ітіль до захоплення назґулами' };
    const after = { viewId: 'whole', label: 'Мінас-Морґул під владою назґулів' };
    if (date.era === 'SA' && date.year >= 3320) {
      return date.year >= 3429
        ? { ...before, label: 'Перша окупація міста не відтворена; показано давній Ітіль' }
        : before;
    }
    if (date.era !== 'TA' || date.year > 3019) return;
    if (date.year < 2002) return before;
    if (date.year > 2002) return after;
    return {
      viewId: before.viewId,
      label: 'Рік захоплення Мінас Ітіля: порівняйте вигляд до та після падіння',
    };
  }
  if (slug === 'utumno') {
    if ((date.era === 'YL' && date.year >= 900) || (date.era === 'YT' && date.year < 1090)) {
      return { viewId: 'whole', label: 'Утумно до облоги' };
    }
    if (date.era === 'YT' && date.year >= 1090 && date.year < 1100) {
      return {
        viewId: 'whole',
        label: 'Утумно за умовним ліком років облоги: порівняйте обидва ракурси',
      };
    }
    if (date.era === 'YT' && date.year === 1100)
      return { viewId: 'after', label: 'Утумно після облоги (умовний лік років)' };
    return;
  }
  const fornost = slug === 'fornost';
  const before = fornost
    ? { viewId: 'whole', label: 'Форност до падіння' }
    : { viewId: 'tower', label: 'Амон Сул до руйнування' };
  const after = fornost
    ? { viewId: 'dike', label: 'Рів Мерців після падіння Форноста' }
    : { viewId: 'whole', label: 'Руїни Амон Сул' };

  if (date.era === 'SA' && date.year >= 3320) return before;
  if (date.era !== 'TA') return;
  const fall = fornost ? 1974 : 1409;
  if (date.year < fall) return before;
  if (date.year > fall) return after;
  // The chosen year is the fall itself. Preserve the earlier default and let the visitor compare both views.
  return { viewId: before.viewId, label: 'Рік руйнування: порівняйте вигляд до та після падіння' };
}

export interface HistoricalComparison {
  label: string;
  viewId: string;
  views: readonly string[];
}

/** Groups cameras in the same reconstruction, with a quick switch between its intact and ruined sites. */
export function historicalComparisons(slug: string): readonly HistoricalComparison[] {
  switch (slug) {
    case 'fornost':
      return [
        {
          label: 'До падіння',
          viewId: 'whole',
          views: ['whole', 'gate', 'riders', 'town', 'castle', 'cliff'],
        },
        { label: 'Після падіння', viewId: 'dike', views: ['dike', 'dike-keep'] },
      ];
    case 'weathertop':
      return [
        { label: 'До руйнування', viewId: 'tower', views: ['tower'] },
        { label: 'Після руйнування', viewId: 'whole', views: ['whole', 'summit', 'dell', 'path'] },
      ];
    case 'minas-morgul':
      return [
        {
          label: 'До захоплення · Мінас Ітіль',
          viewId: 'ithil',
          views: ['ithil', 'ithil-bridge', 'ithil-tower', 'ithil-gate'],
        },
        {
          label: 'Після захоплення · Мінас-Морґул',
          viewId: 'whole',
          views: ['whole', 'bridge', 'tower', 'gate', 'flowers', 'crossroads', 'cirith-ungol'],
        },
      ];
    case 'utumno':
      return [
        { label: 'Стан до облоги', viewId: 'whole', views: ['whole', 'shaft', 'horns', 'gate'] },
        { label: 'Стан після облоги', viewId: 'after', views: ['after', 'pit'] },
      ];
    default:
      return [];
  }
}

/** The three alternate state posters are rendered from their actual camera stop. */
export function historicalPoster(slug: string, state?: HistoricalModelState): string | undefined {
  const id = state?.viewId;
  if (slug === 'minas-morgul' && (id === 'ithil' || id?.startsWith('ithil-'))) {
    return 'models/minas-morgul.ithil.webp';
  }
  if (
    (slug === 'fornost' && id === 'dike') ||
    (slug === 'weathertop' && id === 'tower') ||
    (slug === 'utumno' && id === 'after')
  ) {
    return `models/${slug}.${id}.webp`;
  }
  return;
}
