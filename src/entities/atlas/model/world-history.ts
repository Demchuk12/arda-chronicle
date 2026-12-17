import { compareDates, type ArdaDate } from '@shared/lib';

export type GeographyState =
  'lamps' | 'trees' | 'beleriand' | 'remnants' | 'numenor' | 'exile' | 'renewed';

export interface CameraKeyframe {
  x: number;
  y: number;
  span: number;
  tilt: number;
}

export interface WorldTransition {
  from: GeographyState;
  to: GeographyState;
  boundary: ArdaDate;
  title: string;
  date: string;
  seconds: number;
  focus: CameraKeyframe;
}

export const TRANSITIONS: readonly WorldTransition[] = [
  {
    from: 'lamps',
    to: 'trees',
    boundary: { era: 'YT', year: 1 },
    title: 'Падіння Світильників',
    date: 'Кінець Років Світильників',
    seconds: 7,
    focus: { x: 400, y: 790, span: 2200, tilt: 0.56 },
  },
  {
    from: 'trees',
    to: 'beleriand',
    boundary: { era: 'FA', year: 1 },
    title: 'Згасання Двох Дерев',
    date: 'Кінець Років Дерев',
    seconds: 6,
    focus: { x: -1142, y: 745, span: 530, tilt: 0.84 },
  },
  {
    from: 'beleriand',
    to: 'remnants',
    boundary: { era: 'FA', year: 588 },
    title: 'Затоплення Белеріанду',
    date: 'Війна Гніву · ПЕ 587',
    seconds: 8,
    focus: { x: 65, y: 525, span: 1160, tilt: 0.66 },
  },
  {
    from: 'remnants',
    to: 'numenor',
    boundary: { era: 'SA', year: 1 },
    title: 'Постання Нуменору',
    date: 'Початок Другої епохи',
    seconds: 5,
    focus: { x: -464, y: 775, span: 490, tilt: 0.73 },
  },
  {
    from: 'numenor',
    to: 'exile',
    boundary: { era: 'SA', year: 3320 },
    title: 'Загибель Нуменору',
    date: 'ДЕ 3319',
    seconds: 8,
    focus: { x: -464, y: 775, span: 490, tilt: 0.78 },
  },
  {
    from: 'exile',
    to: 'renewed',
    boundary: { era: 'TA', year: 3020 },
    title: 'Падіння Барад-дура',
    date: 'ТЕ 3019',
    seconds: 6,
    focus: { x: 1630, y: 899, span: 420, tilt: 0.9 },
  },
];

export function geographyAt(date: ArdaDate): GeographyState {
  return TRANSITIONS.find((event) => compareDates(date, event.boundary) < 0)?.from ?? 'renewed';
}

export function crossing(from: ArdaDate, to: ArdaDate) {
  const reverse = compareDates(from, to) > 0;
  const [start, end] = reverse ? [to, from] : [from, to];
  const events = TRANSITIONS.filter(
    (event) => compareDates(start, event.boundary) < 0 && compareDates(end, event.boundary) >= 0,
  );
  return { reverse, events: reverse ? events.reverse() : events };
}
