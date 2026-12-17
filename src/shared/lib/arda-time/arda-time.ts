import { ArdaDate, Era, EraId } from './arda-time.types';
import { ERAS } from './eras';

const byId = new Map(ERAS.map((era, index) => [era.id, { era, index }]));
const totalWeight = ERAS.reduce((sum, era) => sum + era.weight, 0);

export const DEFAULT_DATE: ArdaDate = { era: 'TA', year: 3019 };

export function eraOf(id: EraId): Era {
  return byId.get(id)!.era;
}

/** One comparable number: years since the start of the Years of the Lamps. */
export function toAbsolute({ era, year }: ArdaDate): number {
  const { index } = byId.get(era)!;
  return ERAS.slice(0, index).reduce((sum, e) => sum + e.length, 0) + year;
}

export function compareDates(a: ArdaDate, b: ArdaDate): number {
  return toAbsolute(a) - toAbsolute(b);
}

/** `TA-3019` in the URL. Anything else gives null. */
export function parseDate(value: string | null | undefined): ArdaDate | null {
  const match = /^([A-Z]{2})-(\d{1,4})$/.exec(value ?? '');
  const entry = match && byId.get(match[1] as EraId);
  if (!entry) return null;
  const year = Number(match![2]);
  return year >= 1 && year <= entry.era.length ? { era: entry.era.id, year } : null;
}

export function formatParam({ era, year }: ArdaDate): string {
  return `${era}-${year}`;
}

/** `ТЕ 3019`, with `бл.` where the count is nominal. */
export function formatShort({ era, year }: ArdaDate): string {
  const e = eraOf(era);
  return `${e.approximate ? 'бл. ' : ''}${e.short} ${year}`;
}

/** `рік 3019 Третьої епохи`. */
export function formatLong({ era, year }: ArdaDate): string {
  const e = eraOf(era);
  return `${e.approximate ? 'близько ' : ''}рік ${year} ${e.nameOf}`;
}

/** Where an era starts and ends on the scale, as shares from 0 to 1. */
export function eraSpan(id: EraId): { start: number; end: number } {
  const { index } = byId.get(id)!;
  const before = ERAS.slice(0, index).reduce((sum, e) => sum + e.weight, 0);
  return { start: before / totalWeight, end: (before + ERAS[index].weight) / totalWeight };
}

/** Each year owns an equal slice `[start, end)` of its era's span. */
export function toScale(date: ArdaDate): number {
  const { start, end } = eraSpan(date.era);
  return start + ((end - start) * (date.year - 1)) / eraOf(date.era).length;
}

export function fromScale(position: number): ArdaDate {
  const p = Math.min(1, Math.max(0, position));
  const era = ERAS.find((e) => p < eraSpan(e.id).end) ?? ERAS[ERAS.length - 1];
  const { start, end } = eraSpan(era.id);
  const year = 1 + Math.floor(((p - start) / (end - start)) * era.length + 1e-9);
  return { era: era.id, year: Math.min(era.length, Math.max(1, year)) };
}
