import { figureBySlug } from '@entities/figure';
import { normalizePlaceName, placeBySlug, placeNameAt } from '@entities/place';
import { formatShort } from '@shared/lib';
import type { NameEntry } from '@shared/model';
import { GUIDED_JOURNEYS } from '../config/guided-journeys';
import type { GuidedJourney, JourneyStop } from '../model/guided-journey.types';

export interface JourneySearchHit {
  readonly id: string;
  readonly stopSlug: string;
  readonly title: string;
  readonly detail: string;
}

export interface JourneySearchResult {
  readonly journey: GuidedJourney;
  readonly hits: readonly JourneySearchHit[];
}

function names(name: NameEntry): readonly string[] {
  return [
    name.uk,
    name.original,
    ...(name.aliases ?? []).flatMap((alias) => [alias.uk, alias.original]),
  ];
}

function stopDate(stop: JourneyStop): string {
  return stop.dateLabel ?? formatShort(stop.date);
}

/** Discover actual episodes without conflating an intermediate landmark with a numbered stop. */
export function searchGuidedJourneys(query: string): JourneySearchResult[] {
  const q = normalizePlaceName(query);
  const matches = (value: string) => normalizePlaceName(value).includes(q);
  const matchesName = (name: NameEntry) => names(name).some(matches);

  return GUIDED_JOURNEYS.flatMap((journey) => {
    if (!q) return [{ journey, hits: [] }];
    const hits: JourneySearchHit[] = [];
    for (const [index, stop] of journey.stops.entries()) {
      const number = index + 1;
      for (const participant of journey.participants ?? []) {
        if (participant.entryStopSlug !== stop.slug) continue;
        const figure = figureBySlug(participant.figureSlug);
        if (!figure || !matchesName(figure.name)) continue;
        hits.push({
          id: 'participant:' + participant.figureSlug + ':' + stop.slug,
          stopSlug: stop.slug,
          title: 'Постать: ' + figure.name.uk,
          detail: 'Зупинка ' + number + ': ' + stop.title + ' · ' + stopDate(stop),
        });
      }
      const place = placeBySlug(stop.placeSlug);
      if (matches(stop.title) || (place && matchesName(place.name))) {
        const name = place ? placeNameAt(place, stop.date).uk : stop.title;
        hits.push({
          id: 'stop:' + stop.slug,
          stopSlug: stop.slug,
          title: 'Зупинка ' + number + ': ' + name,
          detail: stop.title + ' · ' + stopDate(stop),
        });
      }
      for (const [waypointIndex, waypoint] of (stop.via ?? []).entries()) {
        if (waypoint.certainty !== 'attested' || !waypoint.placeSlug) continue;
        const anchor = placeBySlug(waypoint.placeSlug);
        if (!anchor || (!matches(waypoint.title) && !matchesName(anchor.name))) continue;
        hits.push({
          id: 'waypoint:' + stop.slug + ':' + waypointIndex,
          stopSlug: stop.slug,
          title: 'Проміжний орієнтир: ' + waypoint.title,
          detail:
            'До зупинки ' +
            number +
            ': ' +
            stop.title +
            ' · ' +
            (waypoint.dateLabel ?? 'рік маршруту: ' + formatShort(stop.date)),
        });
      }
    }
    return matches(journey.title) || hits.length ? [{ journey, hits }] : [];
  });
}
