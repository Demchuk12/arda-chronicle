import type { ArdaDate, Existence, Interval } from '@shared/lib';
import type { LabelSide, Point } from '@shared/model';

export type { Existence, Interval, LabelSide, Point };

export interface GeographicPath {
  id: string;
  d: string;
  exists?: Existence;
}

export type Coast = GeographicPath;
export type Realm = GeographicPath;

export interface River {
  exists?: Existence;
  id: string;
  d: string;
  width: number;
}

export interface MountainRange {
  exists?: Existence;
  id: string;
  points: readonly Point[];
  size: number;
}

export interface Forest {
  exists?: Existence;
  id: string;
  /** Woodland around each point, in map units. */
  reach?: number;
  points: readonly Point[];
}

export interface Place {
  slug: string;
  name: string;
  x: number;
  y: number;
  side: LabelSide;
  exists?: Existence;
  /** Mark only when selected from the catalog; avoid adding a permanent map symbol. */
  selectedOnly?: boolean;
  /** Marked only in a close view. */
  near?: boolean;
  /** Marked once a region, such as Númenor, fills the view. */
  local?: boolean;
}

export interface BattleMark {
  slug: string;
  name: string;
  x: number;
  y: number;
  side: LabelSide;
  date: ArdaDate;
}

export interface MapLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  /** `detail` shows from a regional view, `local` closer in and `near` only close by. */
  kind: 'region' | 'feature' | 'sea' | 'detail' | 'local' | 'near';
  exists?: Existence;
}

export interface Atlas {
  width: number;
  height: number;
  coasts: readonly Coast[];
  realms: readonly Realm[];
  roads: readonly GeographicPath[];
  rivers: readonly River[];
  ranges: readonly MountainRange[];
  forests: readonly Forest[];
  places: readonly Place[];
  battles: readonly BattleMark[];
  labels: readonly MapLabel[];
}
