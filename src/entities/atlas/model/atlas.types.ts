import { ArdaDate } from '@shared/lib';

/** A span of existence; `to` left out means it still stands. */
export interface Interval {
  from: ArdaDate;
  to?: ArdaDate;
}

/** Left out means always there. Several spans for a thing destroyed and rebuilt. */
export type Existence = readonly Interval[] | undefined;

export type Point = readonly [number, number];
export type LabelSide = 'start' | 'end';

export interface Coast {
  id: string;
  d: string;
  exists?: Existence;
}

export interface Realm {
  id: string;
  d: string;
  exists?: Existence;
}

export interface River {
  id: string;
  d: string;
  width: number;
}

export interface MountainRange {
  id: string;
  points: readonly Point[];
  size: number;
}

export interface Forest {
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface Place {
  slug: string;
  name: string;
  x: number;
  y: number;
  side: LabelSide;
  exists?: Existence;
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
  kind: 'region' | 'feature' | 'sea';
  exists?: Existence;
}

export interface Atlas {
  width: number;
  height: number;
  coasts: readonly Coast[];
  realms: readonly Realm[];
  rivers: readonly River[];
  ranges: readonly MountainRange[];
  forests: readonly Forest[];
  places: readonly Place[];
  battles: readonly BattleMark[];
  labels: readonly MapLabel[];
}
