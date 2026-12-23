import type { ArdaDate } from '@shared/lib';
import type { LabelSide, NameEntry, Point, SourceRef } from '@shared/model';

export interface BattleSide {
  name: string;
  /** Slugs of figures in `entities/figure` who commanded this side. */
  commanderSlugs: readonly string[];
  /** Canonical commanders not present in the current figure catalogue. */
  otherCommanders?: readonly NameEntry[];
  forces?: string;
  losses?: string;
}

export type TacticalSide = 'west' | 'foe';
export type UnitKind = 'infantry' | 'cavalry' | 'archers' | 'hero' | 'air' | 'siege';
export type TerrainKind = 'river' | 'hill' | 'wall' | 'forest' | 'gate' | 'marsh';
export type UnitStatus = 'active' | 'engaged' | 'routed' | 'hidden';

export interface TerrainFeature {
  id: string;
  kind: TerrainKind;
  d: string;
  label?: string;
  labelPos?: Point;
}

export interface TacticalUnit {
  id: string;
  label: string;
  side: TacticalSide;
  kind: UnitKind;
}

export interface UnitPosition {
  unitId: string;
  x: number;
  y: number;
  angle?: number;
  status?: UnitStatus;
}

export interface TacticalArrow {
  d: string;
  side: TacticalSide;
  dashed?: boolean;
}

export interface BattlePhase {
  title: string;
  summary: string;
  positions: readonly UnitPosition[];
  arrows?: readonly TacticalArrow[];
}

export interface TacticalMap {
  width: number;
  height: number;
  terrain: readonly TerrainFeature[];
  units: readonly TacticalUnit[];
}

export interface Battle {
  slug: string;
  name: NameEntry;
  date: ArdaDate;
  /** More precise Ukrainian date when known (e.g. month and day). */
  dateLabel?: string;
  placeSlug: string;
  coords: Point;
  labelSide: LabelSide;
  sides: readonly [BattleSide, BattleSide];
  outcome: string;
  retelling: string;
  tactical: TacticalMap;
  phases: readonly BattlePhase[];
  note?: string;
  sources: readonly SourceRef[];
}

/** A battle as written in the config, before its tactical map is attached. */
export type RawBattle = Omit<Battle, 'tactical' | 'phases'> & {
  phases: readonly Pick<BattlePhase, 'title' | 'summary'>[];
};

/** Battles shown as map markers only, without a dedicated tactical battle page. */
export interface BattleMarker {
  slug: string;
  name: NameEntry;
  date: ArdaDate;
  placeSlug: string;
  coords: Point;
  labelSide: LabelSide;
  summary: string;
  sources: readonly SourceRef[];
}
