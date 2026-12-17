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
  /** Whether this place is rendered as a marker on the overview atlas map. */
  showOnMap: boolean;
  exists?: Existence;
  summary: string;
  retelling: string;
  note?: string;
  sources: readonly SourceRef[];
}
