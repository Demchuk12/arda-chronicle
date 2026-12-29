import type { ArdaDate } from '@shared/lib';
import type { Point, SourceRef } from '@shared/model';

/** One attested episode or explicitly marked representative geographic anchor. */
export interface JourneyStop {
  readonly slug: string;
  readonly placeSlug: string;
  /** Year used by the atlas, not a day-level date. */
  readonly date: ArdaDate;
  /** Optional finer chronology, only where supported by the cited source. */
  readonly dateLabel?: string;
  readonly title: string;
  readonly summary: string;
  readonly sources: readonly SourceRef[];
  readonly note?: string;
  /** Copied at lookup from the canonical place registry, never a second coordinate dataset. */
  readonly coords: Point;
}

export interface GuidedJourney {
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  /** How to read the schematic route and where its sources are uncertain. */
  readonly note: string;
  readonly stops: readonly JourneyStop[];
}
