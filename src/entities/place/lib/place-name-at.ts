import { compareDates, type ArdaDate } from '@shared/lib';
import type { NameEntry } from '@shared/model';
import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

/** Name shown at the selected historical date without changing a place's
 * stable route or reordering its search aliases. The year of capture cannot
 * identify which side of the event the reader meant. */
export function placeNameAt(place: PlaceEntry, date?: ArdaDate | null): NameEntry {
  if (!date) return place.name;
  const shadow = compareDates(date, { era: 'TA', year: 1050 });
  const renewed = compareDates(date, { era: 'TA', year: 3020 }) >= 0;
  // Dates are annual: the late 3019 state is described in the page, but the
  // atlas uses the following year for the settled name and territorial division.
  if (place.slug === 'dol-guldur') {
    if (shadow < 0 || renewed) {
      const name = NAMES['dol-guldur'].aliases[0];
      return { ...name, aliases: [{ uk: place.name.uk, original: place.name.original }] };
    }
    return place.name;
  }
  if (place.slug === 'mirkwood') {
    const name =
      shadow < 0 ? NAMES.mirkwood.aliases[1] : renewed ? NAMES.mirkwood.aliases[3] : place.name;
    return name === place.name
      ? place.name
      : { ...name, aliases: [{ uk: place.name.uk, original: place.name.original }] };
  }
  if (place.slug === 'mirkwood-mountains' && shadow < 0) {
    return {
      ...NAMES['mirkwood-mountains'].aliases[0],
      aliases: [{ uk: place.name.uk, original: place.name.original }],
    };
  }
  if (place.slug !== 'minas-morgul') return place.name;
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
