import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ERA_ENTRIES } from '@entities/era';
import { normalizePlaceName, placeBySlug, placeNameAt } from '@entities/place';
import {
  journeyEpisodeReferences,
  searchGuidedJourneys,
  type GuidedJourney,
} from '@features/guided-journey';
import { formatParam, formatShort, type ArdaDate } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';

@Component({
  selector: 'ac-guided-journey-panel',
  imports: [RouterLink],
  templateUrl: './guided-journey-panel.html',
  styleUrls: [
    './guided-journey-panel.scss',
    './guided-journey-content.scss',
    './guided-journey-search.scss',
    './guided-route-disclosure.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidedJourneyPanel {
  readonly journey = input<GuidedJourney>();
  readonly stopIndex = input(0);
  readonly playing = input(false);
  readonly overview = input(false);

  readonly journeySelected = output<string>();
  readonly journeyEntrySelected = output<{ journeySlug: string; stopSlug: string }>();
  readonly stopSelected = output<number>();
  readonly playbackToggle = output<void>();
  readonly overviewToggle = output<void>();
  readonly closed = output<void>();
  readonly backToList = output<void>();

  protected readonly searchQuery = signal('');
  protected readonly searchActive = computed(() => !!normalizePlaceName(this.searchQuery()));
  protected readonly catalogResults = computed(() => searchGuidedJourneys(this.searchQuery()));
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly currentStop = computed(() => this.journey()?.stops[this.stopIndex()]);
  protected readonly stopPlace = computed(() => {
    const stop = this.currentStop();
    return stop ? this.placeLink(stop.placeSlug, stop.date) : undefined;
  });
  protected readonly relatedBattles = computed(() => {
    const stop = this.currentStop();
    return stop ? journeyEpisodeReferences(stop).filter((entry) => entry.kind === 'battle') : [];
  });
  protected readonly relatedEvents = computed(() => {
    const stop = this.currentStop();
    if (!stop) return [];
    return journeyEpisodeReferences(stop).flatMap((entry) => {
      if (entry.kind !== 'event') return [];
      const era = ERA_ENTRIES.find((item) => item.keyEvents.includes(entry.slug));
      return era ? [{ ...entry, eraSlug: era.slug }] : [];
    });
  });
  // Track the disclosure by stop slug: moving to another episode closes the
  // previous step's potentially long bibliography without hiding playback.
  protected readonly incomingLeg = computed(() => {
    const stop = this.currentStop();
    return stop?.via?.length
      ? [
          {
            slug: stop.slug,
            waypoints: stop.via.map((waypoint) => ({
              ...waypoint,
              place:
                waypoint.certainty === 'attested'
                  ? this.placeLink(waypoint.placeSlug, stop.date)
                  : undefined,
            })),
          },
        ]
      : [];
  });
  protected readonly lastStop = computed(
    () => this.stopIndex() === (this.journey()?.stops.length ?? 0) - 1,
  );
  protected readonly currentDate = computed(() => {
    const stop = this.currentStop();
    return stop ? (stop.dateLabel ?? formatShort(stop.date)) : '';
  });
  protected readonly currentYear = computed(() => {
    const stop = this.currentStop();
    return stop ? formatShort(stop.date) : '';
  });
  protected readonly stopLocation = computed(() => this.stopPlace()?.name ?? '');
  protected readonly playLabel = computed(() =>
    this.playing()
      ? 'Призупинити подорож'
      : this.lastStop()
        ? 'Почати подорож спочатку'
        : 'Відтворити подорож',
  );

  private readonly injector = inject(Injector);
  private readonly title = viewChild<ElementRef<HTMLElement>>('panelTitle');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('journeySearch');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly panelScroller = viewChild<ElementRef<HTMLElement>>('panelScroller');
  private readonly stopTitle = viewChild<ElementRef<HTMLElement>>('stopTitle');

  protected setSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
    this.searchInput()?.nativeElement.focus();
  }

  protected handleSearchEscape(event: Event): void {
    if (!this.searchQuery()) return;
    event.preventDefault();
    event.stopPropagation();
    this.clearSearch();
  }

  protected selectJourneyEntry(journeySlug: string, stopSlug: string): void {
    this.journeyEntrySelected.emit({ journeySlug, stopSlug });
    this.focusAfterRender(this.title);
  }

  protected selectJourney(slug: string): void {
    this.journeySelected.emit(slug);
    this.focusAfterRender(this.title);
  }

  protected back(): void {
    this.backToList.emit();
    this.focusAfterRender(this.title);
  }

  protected selectStop(index: number, fromItinerary = false): void {
    if (index < 0 || index >= (this.journey()?.stops.length ?? 0)) return;
    this.stopSelected.emit(index);
    afterNextRender(
      () => {
        this.scroller()?.nativeElement.scrollTo({ top: 0 });
        this.panelScroller()?.nativeElement.scrollTo({ top: 0 });
        if (fromItinerary) this.stopTitle()?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private placeLink(slug: string | undefined, date: ArdaDate) {
    const place = slug ? placeBySlug(slug) : undefined;
    return place
      ? { slug: place.slug, name: placeNameAt(place, date).uk, params: { t: formatParam(date) } }
      : undefined;
  }

  private focusAfterRender(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
