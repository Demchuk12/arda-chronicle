import type { ArdaDate } from '@shared/lib';

/** Multiple reconstructions of the same site. A calendar year cannot resolve the day of a fall;
 * we do not guess which side of it the reader meant. No scene is a surveyed city plan.
 */
export interface HistoricalModelState {
  viewId: string;
  label: string;
  representative?: true;
}

export function hasHistoricalViews(slug: string): boolean {
  return (
    slug === 'fornost' ||
    slug === 'weathertop' ||
    slug === 'utumno' ||
    slug === 'minas-morgul' ||
    slug === 'isengard' ||
    slug === 'pelargir' ||
    slug === 'umbar' ||
    slug === 'grey-havens' ||
    slug === 'dol-guldur' ||
    slug === 'woodland-realm' ||
    slug === 'lorien' ||
    slug === 'fangorn' ||
    slug === 'dale' ||
    slug === 'esgaroth'
  );
}

export function historicalModelState(
  slug: string,
  date?: ArdaDate | null,
): HistoricalModelState | undefined {
  // A single representative reconstruction is not an exact snapshot of every
  // selectable year. State the illustrated period even on the undated page.
  if (slug === 'pelargir' || slug === 'umbar' || slug === 'grey-havens') {
    const label =
      slug === 'pelargir'
        ? 'Пеларґір наприкінці Третьої епохи; сцена захоплення флоту — 13 березня 3019 року'
        : slug === 'umbar'
          ? 'Умбар корсарів наприкінці Третьої епохи'
          : 'Мітлонд наприкінці Третьої епохи; прощання біля корабля — 29 вересня 3021 року';
    return { viewId: 'whole', label, representative: true };
  }
  if (slug === 'lorien' || slug === 'fangorn') {
    return {
      viewId: 'whole',
      label:
        slug === 'lorien'
          ? 'Лотлорієн наприкінці Третьої епохи; сцени з Братством Персня — січень і лютий 3019 року'
          : 'Фанґорн наприкінці Третьої епохи; місцини, описані під час подорожі Мері й Піпіна 3019 року',
      representative: true,
    };
  }
  if (slug === 'woodland-realm') {
    return {
      viewId: 'whole',
      label:
        'Палати Трандуїла наприкінці Третьої епохи; сцени з ґномами та бочками — осінь 2941 року',
      representative: true,
    };
  }
  if (!date || !hasHistoricalViews(slug)) return;
  if (slug === 'dale') {
    const prosperous = { viewId: 'whole', label: 'Відбудований Дол за Барда та його нащадків' };
    const ruins = { viewId: 'ruins', label: 'Руїни Долу після нападу Смоґа' };
    if (date.era === 'FO') return { ...prosperous, representative: true };
    if (date.era !== 'TA' || date.year < 2590) return;
    if (date.year < 2770) {
      return {
        ...prosperous,
        label:
          'Давній Дол до Смоґа: показано пізнішу реконструкцію відбудованого міста; точного первісного плану немає',
        representative: true,
      };
    }
    if (date.year === 2770) {
      return {
        ...prosperous,
        label: 'Рік нападу Смоґа: порівняйте умовний вигляд міста й руїни після руйнування',
      };
    }
    if (date.year < 2944) return ruins;
    if (date.year === 2944) {
      return {
        ...prosperous,
        label: 'Рік відбудови Долу за Барда: умовний вигляд нового міста',
        representative: true,
      };
    }
    return { ...prosperous, representative: true };
  }
  if (slug === 'esgaroth') {
    const oldTown = { viewId: 'old-lake', label: 'Старе Озерне місто до нападу Смоґа' };
    const rebuilt = {
      viewId: 'rebuilt',
      label: 'Новий Есґарот вище по озеру; точний рік завершення відбудови невідомий',
      representative: true as const,
    };
    if (date.era === 'FO') return rebuilt;
    if (date.era !== 'TA' || date.year < 2590) return;
    if (date.year < 2941) return { ...oldTown, representative: true };
    if (date.year === 2941) {
      return {
        ...oldTown,
        label: 'Рік нападу Смоґа: порівняйте старе місто, спалені палі та відбудований Есґарот',
      };
    }
    return rebuilt;
  }
  if (slug === 'dol-guldur') {
    const hill = {
      viewId: 'amon-lanc',
      label: 'Амон Ланк до появи тіні: давній лисий пагорб, без пізнішої твердині',
    };
    const fortress = { viewId: 'whole', label: 'Дол Ґулдур наприкінці Третьої епохи' };
    const ruins = {
      viewId: 'ruins',
      label: 'Руїни Дол Ґулдура: реконструкція після руйнування мурів 3019 року',
    };
    if (date.era === 'SA') return hill;
    if (date.era === 'FO') return ruins;
    if (date.era !== 'TA') return;
    if (date.year < 1050) return hill;
    if (date.year < 1100) {
      return {
        ...fortress,
        label:
          'Близько 1050 року на ліс упала тінь: точна дата спорудження твердині невідома, показано пізніший вигляд',
        representative: true,
      };
    }
    if (date.year >= 2063 && date.year < 2460) {
      return {
        ...fortress,
        label:
          'Саурон полишив Дол Ґулдур; вигляд у час його відсутності не описано, показано пізню реконструкцію',
        representative: true,
      };
    }
    if (date.year >= 2941 && date.year < 2951) {
      return {
        ...fortress,
        label:
          'Після нападу Білої Ради й до повернення назґулів: вигляд не описано, показано пізню реконструкцію',
        representative: true,
      };
    }
    if (date.year === 3019) {
      return {
        ...fortress,
        label:
          'Рік падіння Дол Ґулдура: порівняйте міцну твердиню й відкриті руїни після руйнування',
      };
    }
    if (date.year > 3019) return ruins;
    return {
      ...fortress,
      label: 'Пізня реконструкція твердині; точний вигляд у вибраному році невідомий',
      representative: true,
    };
  }
  if (slug === 'isengard') {
    // The annual atlas cannot distinguish the Ents' March attack from the
    // Treegarth seen by the travellers in August of the same year. The
    // gradual conversion under Saruman is likewise not dated year by year.
    const green = { viewId: 'green', label: 'Зелений Анґреност до перетворень Сарумана' };
    const works = { viewId: 'whole', label: 'Ізенґард із кузнями за влади Сарумана' };
    const restored = {
      viewId: 'flooded',
      label: 'Відновлений Сад Ортанка: вигляд після подій 3019 року',
    };
    if (date.era === 'SA') {
      if (date.year < 3320) return;
      return date.year < 3430
        ? { ...green, label: 'Ранній Анґреност: точний рік спорудження невідомий' }
        : green;
    }
    if (date.era === 'FO') {
      return { ...restored, label: 'Сад Ортанка: реконструкція стану після 3019 року' };
    }
    if (date.era !== 'TA') return;
    if (date.year < 2759) return green;
    if (date.year < 2953) {
      return {
        ...green,
        label: 'Початок влади Сарумана: зелений стан є ранньою реконструкцією',
      };
    }
    if (date.year < 3018) {
      return {
        ...works,
        label: 'Поступові перетворення після 2953 року: показано пізній стан кузень',
      };
    }
    if (date.year === 3018) return works;
    if (date.year === 3019) {
      return {
        ...works,
        label: 'Рік падіння Ізенґарда: порівняйте кузні, ранній вигляд і Сад Ортанка',
      };
    }
    return restored;
  }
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
    case 'dale':
      return [
        {
          label: 'Дол · відбудоване місто',
          viewId: 'whole',
          views: ['whole', 'quay', 'square', 'toys', 'bridge', 'king', 'valley'],
        },
        {
          label: 'Дол · руїни після Смоґа',
          viewId: 'ruins',
          views: ['ruins', 'ruins-valley', 'ruins-square', 'ruins-bridge'],
        },
      ];
    case 'esgaroth':
      return [
        {
          label: 'Старий Есґарот',
          viewId: 'old-lake',
          views: ['old-lake', 'whole', 'bridge', 'pool', 'master', 'river'],
        },
        { label: 'Спалене місто', viewId: 'ruins', views: ['ruins', 'ruins-piles'] },
        { label: 'Новий Есґарот', viewId: 'rebuilt', views: ['rebuilt', 'rebuilt-quays'] },
      ];
    case 'dol-guldur':
      return [
        {
          label: 'Амон Ланк · до тіні',
          viewId: 'amon-lanc',
          views: ['amon-lanc', 'amon-lanc-summit'],
        },
        {
          label: 'Дол Ґулдур · твердиня',
          viewId: 'whole',
          views: ['whole', 'keep', 'ravine', 'walls', 'pits'],
        },
        {
          label: 'Після падіння · руїни',
          viewId: 'ruins',
          views: ['ruins', 'ruins-pits', 'ruins-walls'],
        },
      ];
    case 'isengard':
      return [
        {
          label: 'Анґреност · до перетворень',
          viewId: 'green',
          views: ['green', 'green-gate', 'green-orthanc'],
        },
        {
          label: 'Ізенґард · кузні Сарумана',
          viewId: 'whole',
          views: ['whole', 'gate', 'orthanc', 'works', 'hand'],
        },
        {
          label: 'Сад Ортанка · після падіння',
          viewId: 'flooded',
          views: ['flooded', 'flooded-gate', 'flooded-orthanc'],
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

/** Alternate state posters are rendered from their actual camera stop. */
export function historicalPoster(slug: string, state?: HistoricalModelState): string | undefined {
  const id = state?.viewId;
  if (
    slug === 'dale' &&
    id &&
    ['valley', 'square', 'bridge', 'ruins-valley', 'ruins-square', 'ruins-bridge'].includes(id)
  ) {
    return `models/dale.${id}.webp`;
  }
  if (slug === 'dale' || slug === 'esgaroth') {
    if (
      slug === 'esgaroth' &&
      (id === 'old-lake' || id === 'ruins-piles' || id === 'rebuilt-quays')
    )
      return `models/esgaroth.${id}.webp`;
    if (id === 'ruins' || id?.startsWith('ruins-')) return `models/${slug}.ruins.webp`;
    if (slug === 'esgaroth' && (id === 'rebuilt' || id?.startsWith('rebuilt-')))
      return 'models/esgaroth.rebuilt.webp';
  }
  if (slug === 'dol-guldur') {
    if (id === 'amon-lanc' || id?.startsWith('amon-lanc-'))
      return 'models/dol-guldur.amon-lanc.webp';
    if (id === 'ruins' || id?.startsWith('ruins-')) return 'models/dol-guldur.ruins.webp';
  }
  if (slug === 'isengard') {
    if (id === 'green' || id?.startsWith('green-')) return 'models/isengard.green.webp';
    if (id === 'flooded' || id?.startsWith('flooded-')) return 'models/isengard.flooded.webp';
  }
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

/** Phone compositions are independently rendered where a historical state has a dedicated one. */
export function historicalPortraitPoster(slug: string, viewId: string): string | undefined {
  if (slug === 'dale' && (viewId === 'valley' || viewId === 'ruins-valley')) {
    return `models/dale.${viewId}.portrait.webp`;
  }
  if (slug === 'dale' && (viewId === 'ruins-square' || viewId === 'ruins-bridge')) return;
  if (slug === 'dale' || slug === 'esgaroth') {
    if (
      slug === 'esgaroth' &&
      (viewId === 'old-lake' || viewId === 'ruins-piles' || viewId === 'rebuilt-quays')
    )
      return `models/esgaroth.${viewId}.portrait.webp`;
    if (viewId === 'ruins' || viewId.startsWith('ruins-'))
      return `models/${slug}.ruins.portrait.webp`;
    if (slug === 'esgaroth' && (viewId === 'rebuilt' || viewId.startsWith('rebuilt-')))
      return 'models/esgaroth.rebuilt.portrait.webp';
    return;
  }
  if (slug !== 'dol-guldur') return;
  if (viewId === 'amon-lanc' || viewId.startsWith('amon-lanc-')) {
    return 'models/dol-guldur.amon-lanc.portrait.webp';
  }
  if (viewId === 'ruins' || viewId.startsWith('ruins-')) {
    return 'models/dol-guldur.ruins.portrait.webp';
  }
  return;
}
