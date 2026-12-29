import type { Existence } from '@shared/lib';
import type { LabelSide, NameEntry, Point, SourceRef } from '@shared/model';

export type PlaceKind =
  'city' | 'fortress' | 'settlement' | 'region' | 'mountain' | 'forest' | 'river-crossing' | 'ruin';

export interface PlaceEntry {
  slug: string;
  name: NameEntry;
  kind: PlaceKind;
  coords: Point;
  labelSide: LabelSide;
  /** Whether this place has a marker on the atlas map: always, never, once a region fills the view, or only in a close view. */
  showOnMap: boolean | 'local' | 'near';
  exists?: Existence;
  /** The interval bounds an atlas reconstruction, not the historically established lifetime. */
  dateWindowKind?: 'reconstruction';
  summary: string;
  retelling: string;
  note?: string;
  sources: readonly SourceRef[];
}
