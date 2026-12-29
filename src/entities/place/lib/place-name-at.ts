import { compareDates, type ArdaDate } from '@shared/lib';
import type { NameEntry } from '@shared/model';
import type { PlaceEntry } from '../model/place.types';

/** Name shown at the selected historical date without changing a place's
 * stable route or reordering its search aliases. The year of capture cannot
 * identify which side of the event the reader meant. */
export function placeNameAt(place: PlaceEntry, date?: ArdaDate | null): NameEntry {
  if (place.slug !== 'minas-morgul' || !date) return place.name;
  const ithil = place.name.aliases?.find((alias) => alias.original === 'Minas Ithil');
  if (!ithil) return place.name;
  const capture = compareDates(date, { era: 'TA', year: 2002 });
  if (capture < 0) {
    return {
      ...ithil,
      aliases: [{ uk: place.name.uk, original: place.name.original }],
    };
  }
  if (capture === 0) {
    return {
      uk: ithil.uk + ' / ' + place.name.uk,
      original: ithil.original + ' / ' + place.name.original,
    };
  }
  return place.name;
}
