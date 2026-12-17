import type { ArdaDate, Existence, Interval } from '@shared/lib';
import type { LabelSide, Point } from '@shared/model';

export type { Existence, Interval, LabelSide, Point };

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
