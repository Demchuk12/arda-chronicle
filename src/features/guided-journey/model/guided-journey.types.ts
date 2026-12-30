import type { ArdaDate } from '@shared/lib';
import type { Point, SourceRef } from '@shared/model';

/** Intermediate map geometry; no extra numbered itinerary stop or URL.
 * "attested" means the named visit is in the source, not that its coordinates
 * are surveyed; "approximate" means a geographic bend interpreted from it. */
export interface JourneyWaypoint {
  readonly title: string;
  readonly coords: Point;
  readonly certainty: 'attested' | 'approximate';
  readonly sources: readonly SourceRef[];
  readonly placeSlug?: string;
  readonly dateLabel?: string;
}

/** One attested episode or explicitly marked representative geographic anchor. */
export interface JourneyEpisodeReference {
  readonly kind: 'battle' | 'event';
  readonly slug: string;
  /** Explains the episode's relationship to the article, not an assumed coordinate match. */
  readonly note: string;
}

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
  /** Incoming leg, in narrative order; omitted where there are no safe anchors. */
  readonly via?: readonly JourneyWaypoint[];
  readonly related?: readonly JourneyEpisodeReference[];
}

/** A documented participant and the episode that introduces their own path.
 * The note limits their participation rather than implying the whole route. */
export interface JourneyParticipant {
  readonly figureSlug: string;
  readonly entryStopSlug: string;
  readonly note: string;
}

export interface GuidedJourney {
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  /** How to read the schematic route and where its sources are uncertain. */
  readonly note: string;
  readonly stops: readonly JourneyStop[];
  readonly participants?: readonly JourneyParticipant[];
}
