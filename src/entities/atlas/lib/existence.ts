import { ArdaDate, compareDates } from '@shared/lib';
import { BattleMark, Existence } from '../model/atlas.types';

export function existsAt(exists: Existence, date: ArdaDate): boolean {
  return (
    !exists ||
    exists.some(
      ({ from, to }) => compareDates(from, date) <= 0 && (!to || compareDates(date, to) <= 0),
    )
  );
}

/** A battle stays marked from its year to the end of its era. */
export function battleShownAt(battle: BattleMark, date: ArdaDate): boolean {
  return battle.date.era === date.era && battle.date.year <= date.year;
}
