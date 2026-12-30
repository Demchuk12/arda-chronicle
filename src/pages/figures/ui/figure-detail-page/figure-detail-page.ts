import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { artifactBySlug } from '@entities/artifact';
import { battleBySlug } from '@entities/battle';
import { familyTreesFor, figureBySlug, RACE_LABELS } from '@entities/figure';
import { findGuidedJourney } from '@features/guided-journey';
import { formatParam, formatShort, nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { ChronicleText } from '@widgets/chronicle-text';
import { chronicleMapTarget, RouteMap } from '@widgets/route-map';

@Component({
  selector: 'ac-figure-detail-page',
  imports: [RouterLink, ChronicleText, RouteMap],
  templateUrl: './figure-detail-page.html',
  styleUrl: './figure-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FigureDetailPage {
  readonly slug = input.required<string>();

  protected readonly raceLabels = RACE_LABELS;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;

  protected readonly figure = computed(() => figureBySlug(this.slug()));

  protected readonly guidedJourney = computed(() => {
    const slug = this.slug();
    const journey = findGuidedJourney(
      slug === 'bilbo'
        ? 'bilbo'
        : slug === 'frodo' || slug === 'sam'
          ? 'frodo-sam'
          : slug === 'beren' || slug === 'luthien'
            ? 'beren-luthien'
            : slug === 'feanor'
              ? 'feanor-exile'
              : slug === 'fingolfin'
                ? 'fingolfin-ice'
                : slug === 'tuor'
                  ? 'tuor-gondolin'
                  : ['aragorn', 'legolas', 'gimli'].includes(slug)
                    ? 'aragorn-grey-company'
                    : '',
    );
    const first = journey?.stops[0];
    return journey && first
      ? {
          title: journey.title,
          params: { journey: journey.slug, stop: first.slug, t: formatParam(first.date) },
        }
      : undefined;
  });

  protected readonly familyTrees = computed(() => familyTreesFor(this.slug()));

  protected readonly timeline = computed(() =>
    (this.figure()?.timeline ?? []).map((item) => {
      const battle = item.battleSlug ? battleBySlug(item.battleSlug) : undefined;
      return {
        item,
        target: chronicleMapTarget(item.date, item.placeSlug ?? battle?.placeSlug),
      };
    }),
  );

  protected readonly lifeSpan = computed(() => {
    const f = this.figure();
    if (!f) return '';
    const parts: string[] = [];
    if (f.born) parts.push(`нар. ${formatShort(f.born)}`);
    if (f.died) parts.push(`пом. ${formatShort(f.died)}`);
    if (f.departed) parts.push(`відплив за Море ${formatShort(f.departed)}`);
    if (f.lifeNote) parts.push(f.lifeNote);
    return parts.join(' · ') || '—';
  });

  protected readonly battles = computed(() =>
    (this.figure()?.battleSlugs ?? []).map((s) => battleBySlug(s)).filter((b) => b !== undefined),
  );

  protected readonly artifacts = computed(() =>
    (this.figure()?.artifactSlugs ?? [])
      .map((s) => artifactBySlug(s))
      .filter((a) => a !== undefined),
  );

  protected readonly mapDate = computed(() => {
    const f = this.figure();
    return f?.timeline[f.timeline.length - 1]?.date ?? f?.died ?? f?.departed ?? f?.born;
  });

  constructor() {
    nameTab(() => this.figure()?.name.uk);
  }
}
