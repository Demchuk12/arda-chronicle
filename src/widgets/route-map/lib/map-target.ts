import { existsAt } from '@entities/atlas';
import { placeBySlug } from '@entities/place';
import { formatParam, type ArdaDate } from '@shared/lib';
import type { PlaceEntry } from '@entities/place';

export interface ChronicleMapTarget {
  readonly params: { readonly t: string; readonly place?: string };
  /** A place can have a page without a marker in this period. */
  readonly place?: PlaceEntry;
  readonly focused: boolean;
}

/** Never pin a city outside its recorded period. The date remains available for every event. */
export function chronicleMapTarget(date: ArdaDate, slug?: string): ChronicleMapTarget {
  const t = formatParam(date);
  const place = slug ? placeBySlug(slug) : undefined;
  const focused = !!(
    place?.showOnMap &&
    existsAt(place.exists, date) &&
    (date.era !== 'YL' || place.exists)
  );
  return { params: focused ? { t, place: place!.slug } : { t }, place, focused };
}
