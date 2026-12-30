import {
  journeyChapters,
  TRANSITIONS,
  type GeographyState,
  type WorldTransition,
  type AtlasTrip,
} from '@entities/atlas';
import { eventBySlug } from '@entities/event';
import { ERAS, type ArdaDate } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { CameraLink, SnapshotPair } from '../model/historical-snapshot.types';

interface SnapshotDescription {
  readonly id: string;
  readonly summary: string;
  readonly note: string;
  readonly eventSlugs: readonly string[];
  readonly focus: CameraLink;
}

/**
 * The camera suggestions deliberately use the same broad framing for both maps.
 * These are representative coordinates in the project's reconstruction, not
 * measurements of Tolkien's world.
 */
const DESCRIPTIONS = {
  trees: {
    id: 'fall-of-lamps',
    summary:
      'Порівняйте первісну сушу з Альмареном і двома Світильниками з розколотим світом, де валар оселилися на заході.',
    note: 'Роки Світильників у цьому атласі мають умовний відлік. Межа станів не є точною датою катастрофи; обриси материків і масштаби руйнування реконструйовані.',
    eventSlugs: ['event-fall-of-the-lamps'],
    focus: { x: 200, y: 770, span: 4050 },
  },
  beleriand: {
    id: 'darkening-of-trees',
    summary:
      'Від світу, освітленого Двома Деревами Валінору, до доби Сонця та Місяця і повернення нолдорів до Середзем’я.',
    note: 'Затьмарення Валінору в хроніці датоване РД 1495, а межа карти проходить між РД 1500 і ПЕ 1. Це зіставлення станів епох, не твердження, що Дерева світили до останнього року або що вся суша змінилася водночас.',
    eventSlugs: ['event-darkening-of-valinor', 'event-first-sunrise'],
    focus: { x: -160, y: 710, span: 3250 },
  },
  remnants: {
    id: 'flooding-beleriand',
    summary:
      'Розгляньте Белеріанд перед кінцем Війни Гніву та залишки його суші після падіння Анґбанда і затоплення західних земель.',
    note: 'ПЕ 587 і 588 — суміжні річні стани карти, а не відомі дні паводку. Точні береги й послідовність затоплення невідомі; частина пагорбів зображена як острови за пізнішими відомостями.',
    eventSlugs: ['event-war-of-wrath'],
    focus: { x: 125, y: 520, span: 1780 },
  },
  numenor: {
    id: 'rise-numenor',
    summary:
      'Порівняйте море на заході Середзем’я з новим островом Нуменор, дарованим едайн після Війни Гніву.',
    note: 'Поява острова показана від ДЕ 1 за моделлю атласу; заселення едайн датоване ДЕ 32. Ці межі не встановлюють день або тривалість підняття острова.',
    eventSlugs: ['event-numenor-settled'],
    focus: { x: -475, y: 765, span: 1060 },
  },
  exile: {
    id: 'downfall-numenor',
    summary:
      'Після походу Ар-Фаразона Нуменор гине, Аман вилучається з досяжного для смертних світу, а Вірні рятуються в Середзем’ї.',
    note: 'Катастрофа сталася у ДЕ 3319. Атлас зіставляє останній стан із Нуменором (3319) і перший річний стан після загибелі (3320). Пласкі контури й пізніша географія — умовне зіставлення різних космографічних моделей.',
    eventSlugs: ['event-downfall', 'event-realms-in-exile'],
    focus: { x: 100, y: 745, span: 3450 },
  },
  renewed: {
    id: 'fall-barad-dur',
    summary:
      'Від Мордору під владою Саурона до земель після знищення Єдиного Персня, падіння Барад-дура й відновлення західних королівств.',
    note: 'Перстень знищено 25 березня ТЕ 3019; ТЕ 3020 є першим повним післявоєнним станом карти. Зміни позначають руйнування твердинь і політичне оновлення, а не глобальну зміну форми материків.',
    eventSlugs: ['event-ring-destroyed', 'event-fall-dol-guldur'],
    focus: { x: 1470, y: 850, span: 1650 },
  },
} as const satisfies Readonly<Record<Exclude<GeographyState, 'lamps'>, SnapshotDescription>>;

/** The atlas's immediately preceding valid year, even across an era boundary. */
function previousDate(boundary: ArdaDate): ArdaDate {
  if (boundary.year > 1) return { era: boundary.era, year: boundary.year - 1 };
  const era = ERAS[ERAS.findIndex((candidate) => candidate.id === boundary.era) - 1];
  if (!era) throw new Error(`No atlas year precedes ${boundary.era}-${boundary.year}`);
  return { era: era.id, year: era.length };
}

function eventSources(slugs: readonly string[]): readonly SourceRef[] {
  const refs = new Map<string, SourceRef>();
  for (const slug of slugs) {
    const event = eventBySlug(slug);
    if (!event) throw new Error(`Unknown snapshot source event: ${slug}`);
    for (const ref of event.sources) refs.set(`${ref.book}|${ref.section}`, ref);
  }
  return [...refs.values()];
}

function snapshotFor(transition: WorldTransition): SnapshotPair {
  if (transition.to === 'lamps') throw new Error('No global snapshot transition ends at Lamps');
  const description = DESCRIPTIONS[transition.to];
  return {
    id: description.id,
    title: transition.title,
    dateLabel: transition.date,
    summary: description.summary,
    note: description.note,
    from: previousDate(transition.boundary),
    to: { ...transition.boundary },
    fromState: transition.from,
    toState: transition.to,
    sources: eventSources(description.eventSlugs),
    focus: description.focus,
  };
}

/** Derived from the same global transition table as the cinematic route. */
export const SNAPSHOT_PAIRS: readonly SnapshotPair[] = TRANSITIONS.map(snapshotFor);

export function findSnapshotPair(id: string): SnapshotPair | undefined {
  return SNAPSHOT_PAIRS.find((pair) => pair.id === id);
}

/** Compare only global changes crossed by the current timeline passage, in travel order. */
export function snapshotPairsForTrip(trip: AtlasTrip): readonly SnapshotPair[] {
  return journeyChapters(trip.from, trip.to, trip.replay).events.flatMap((event) => {
    if (event.localScene) return [];
    const pair = SNAPSHOT_PAIRS.find(
      (item) => item.fromState === event.from && item.toState === event.to,
    );
    return pair ? [pair] : [];
  });
}
