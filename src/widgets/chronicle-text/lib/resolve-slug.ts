import { ARTIFACTS } from '@entities/artifact';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { ERA_ENTRIES } from '@entities/era';
import { EVENTS } from '@entities/event';
import { FIGURES } from '@entities/figure';
import { PLACES } from '@entities/place';

export interface ResolvedSlug {
  readonly label: string;
  readonly original: string;
  readonly route: readonly string[] | null;
}

const REGISTRY = new Map<string, ResolvedSlug>();

for (const era of ERA_ENTRIES) {
  REGISTRY.set(era.slug, {
    label: era.name.uk,
    original: era.name.original,
    route: ['/epokhy', era.slug],
  });
}
for (const place of PLACES) {
  REGISTRY.set(place.slug, {
    label: place.name.uk,
    original: place.name.original,
    route: ['/mistsia', place.slug],
  });
}
for (const battle of BATTLES) {
  REGISTRY.set(battle.slug, {
    label: battle.name.uk,
    original: battle.name.original,
    route: ['/bytvy', battle.slug],
  });
}
for (const marker of BATTLE_MARKERS) {
  REGISTRY.set(marker.slug, {
    label: marker.name.uk,
    original: marker.name.original,
    route: ['/mistsia', marker.placeSlug],
  });
}
for (const figure of FIGURES) {
  REGISTRY.set(figure.slug, {
    label: figure.name.uk,
    original: figure.name.original,
    route: ['/postati', figure.slug],
  });
}
for (const artifact of ARTIFACTS) {
  REGISTRY.set(artifact.slug, {
    label: artifact.name.uk,
    original: artifact.name.original,
    route: ['/artefakty', artifact.slug],
  });
}
for (const event of EVENTS) {
  const route = event.battleSlug
    ? ['/bytvy', event.battleSlug]
    : event.placeSlug
      ? ['/mistsia', event.placeSlug]
      : null;
  REGISTRY.set(event.slug, {
    label: event.name.uk,
    original: event.name.original,
    route,
  });
}

export function resolveSlug(slug: string): ResolvedSlug | undefined {
  return REGISTRY.get(slug);
}
