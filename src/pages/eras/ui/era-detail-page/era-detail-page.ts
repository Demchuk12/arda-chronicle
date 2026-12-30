import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ERA_ENTRIES, eraEntryBySlug } from '@entities/era';
import { battleBySlug } from '@entities/battle';
import { eventBySlug } from '@entities/event';
import { journeysForChronicleEntry } from '@features/guided-journey';
import { compareDates, eraOf, formatParam, formatShort, nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { ChronicleText } from '@widgets/chronicle-text';
import { chronicleMapTarget } from '@widgets/route-map';

@Component({
  selector: 'ac-era-detail-page',
  imports: [RouterLink, ChronicleText],
  templateUrl: './era-detail-page.html',
  styleUrl: './era-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EraDetailPage {
  readonly slug = input.required<string>();

  private readonly route = inject(ActivatedRoute);
  protected readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  private readonly eventEntries = viewChildren<ElementRef<HTMLElement>>('eventEntry');

  protected readonly allEras = ERA_ENTRIES;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;

  protected readonly era = computed(() => eraEntryBySlug(this.slug()));
  protected readonly meta = computed(() => {
    const e = this.era();
    return e ? eraOf(e.eraId) : undefined;
  });

  protected readonly events = computed(() =>
    (this.era()?.keyEvents ?? [])
      .map((s) => eventBySlug(s))
      .filter((ev) => ev !== undefined)
      .sort((a, b) => compareDates(a.date, b.date))
      .map((event) => {
        const battle = event.battleSlug ? battleBySlug(event.battleSlug) : undefined;
        return {
          event,
          battle,
          journeyLinks: journeysForChronicleEntry('event', event.slug).map(
            ({ journey, stop, reference }) => ({
              id: journey.slug + ':' + stop.slug,
              title: journey.title,
              episode: stop.title,
              note: reference.note,
              params: { journey: journey.slug, stop: stop.slug, t: formatParam(stop.date) },
            }),
          ),
          target: chronicleMapTarget(event.date, event.placeSlug ?? battle?.placeSlug),
          endTarget: event.endDate
            ? chronicleMapTarget(event.endDate, event.placeSlug ?? battle?.placeSlug)
            : undefined,
        };
      }),
  );

  protected readonly mapParams = computed<Record<string, string>>(() => {
    const m = this.meta();
    const params: Record<string, string> = {};
    if (m) params['t'] = formatParam({ era: m.id, year: m.defaultYear });
    return params;
  });

  constructor() {
    nameTab(() => this.era()?.name.uk);
    // The reading page uses its own scrolling container and is lazy-loaded.
    // Wait for the actual timeline rows instead of scrolling the window on navigation.
    afterRenderEffect(() => {
      const fragment = this.fragment();
      const entries = this.eventEntries();
      const row = entries.find((entry) => entry.nativeElement.id === fragment)?.nativeElement;
      if (!row) return;
      row.scrollIntoView?.({ block: 'start', inline: 'nearest', behavior: 'instant' });
      row.focus({ preventScroll: true });
    });
  }
}
