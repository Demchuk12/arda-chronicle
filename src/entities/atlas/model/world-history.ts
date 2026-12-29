import { compareDates, type ArdaDate } from '@shared/lib';

export type GeographyState =
  'lamps' | 'trees' | 'beleriand' | 'remnants' | 'numenor' | 'exile' | 'renewed';

export interface CameraKeyframe {
  x: number;
  y: number;
  span: number;
  tilt: number;
  /** Optional flight-only heading in radians, measured from the southward eye. */
  bearing?: number;
  /** Explicit interactive perspective; never an authored historical transition. */
  explore?: true;
}

/** Regional stories are not geographical states. */
export type LocalHistoricalScene = 'smaug-local' | 'five-armies-local';

/** Additional chapters opened explicitly, never inferred from a timeline jump. */
export type AtlasReplayId = 'five-armies-local';

export interface AtlasTrip {
  from: ArdaDate;
  to: ArdaDate;
  replay?: AtlasReplayId;
}

export interface WorldTransition {
  from: GeographyState;
  to: GeographyState;
  boundary: ArdaDate;
  title: string;
  date: string;
  seconds: number;
  /** A local historical chapter keeps the same geography on both sides. */
  localScene?: LocalHistoricalScene;
}

export const TRANSITIONS: readonly WorldTransition[] = [
  {
    from: 'lamps',
    to: 'trees',
    boundary: { era: 'YT', year: 1 },
    title: 'Падіння Світильників',
    date: 'Кінець Років Світильників',
    seconds: 12,
  },
  {
    from: 'trees',
    to: 'beleriand',
    boundary: { era: 'FA', year: 1 },
    title: 'Згасання Двох Дерев',
    date: 'Кінець Років Дерев',
    seconds: 12,
  },
  {
    from: 'beleriand',
    to: 'remnants',
    boundary: { era: 'FA', year: 588 },
    title: 'Затоплення Белеріанду',
    date: 'Війна Гніву · ПЕ 587',
    seconds: 13,
  },
  {
    from: 'remnants',
    to: 'numenor',
    boundary: { era: 'SA', year: 1 },
    title: 'Постання Нуменору',
    date: 'Початок Другої епохи',
    seconds: 10,
  },
  {
    from: 'numenor',
    to: 'exile',
    boundary: { era: 'SA', year: 3320 },
    title: 'Загибель Нуменору',
    date: 'ДЕ 3319',
    seconds: 15,
  },
  {
    from: 'exile',
    to: 'renewed',
    boundary: { era: 'TA', year: 3020 },
    title: 'Падіння Барад-дура',
    date: 'ТЕ 3019',
    seconds: 12,
  },
];

/**
 * The Hobbit, ch. 14: the attack and Smaug's death occur in TA 2941. The
 * annual atlas cannot identify the moment inside that year; its first
 * clearly post-event year is 2942. This is a local story, not a seventh
 * geological transition (shader IDs and continent history remain intact).
 */
export const SMAUG_ATTACK: WorldTransition = {
  from: 'exile',
  to: 'exile',
  boundary: { era: 'TA', year: 2942 },
  title: 'Загибель Озерного міста',
  date: 'Смоґ · ТЕ 2941',
  seconds: 18,
  localScene: 'smaug-local',
};

/**
 * The Hobbit, chs. 17–18: the battle follows Smaug's death in the same year.
 * A separate explicit replay avoids replaying two incomparable events on a
 * single annual boundary. 2942 is only the first unambiguously later year.
 */
export const FIVE_ARMIES_BATTLE: WorldTransition = {
  from: 'exile',
  to: 'exile',
  boundary: { era: 'TA', year: 2942 },
  title: 'Битва П’яти воїнств',
  date: 'Еребор · ТЕ 2941',
  seconds: 20,
  localScene: 'five-armies-local',
};

export const REPLAY_CHAPTERS: Readonly<Record<AtlasReplayId, WorldTransition>> = {
  'five-armies-local': FIVE_ARMIES_BATTLE,
};

export function geographyAt(date: ArdaDate): GeographyState {
  return TRANSITIONS.find((event) => compareDates(date, event.boundary) < 0)?.from ?? 'renewed';
}

export function crossing(from: ArdaDate, to: ArdaDate) {
  const reverse = compareDates(from, to) > 0;
  const [start, end] = reverse ? [to, from] : [from, to];
  const events = TRANSITIONS.filter(
    (event) => compareDates(start, event.boundary) < 0 && compareDates(end, event.boundary) >= 0,
  );
  // Include a local chapter only on an intra-age trip which crosses no
  // continental boundary. An age-spanning montage remains a history of Arda.
  if (
    events.length === 0 &&
    start.era === 'TA' &&
    end.era === 'TA' &&
    compareDates(start, SMAUG_ATTACK.boundary) < 0 &&
    compareDates(end, SMAUG_ATTACK.boundary) >= 0
  ) {
    events.push(SMAUG_ATTACK);
  }
  return { reverse, events: reverse ? events.reverse() : events };
}

/** Replay is a deliberate same-date action; ordinary timeline crossings retain their semantics. */
export function journeyChapters(from: ArdaDate, to: ArdaDate, replay?: AtlasReplayId) {
  if (replay && compareDates(from, to) === 0) {
    return { reverse: false, events: [REPLAY_CHAPTERS[replay]] };
  }
  return crossing(from, to);
}
