import { Location } from '@angular/common';
import {
  Component,
  afterRenderEffect,
  computed,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { AMAN, journeyChapters, existsAt, type AtlasTrip } from '@entities/atlas';
import { findGuidedJourney } from '@features/guided-journey';
import { placeBySlug, placeVisibleAt, type PlaceSearchHit } from '@entities/place';
import {
  DEFAULT_DATE,
  ERAS,
  formatLong,
  formatParam,
  formatShort,
  parseDate,
  type ArdaDate,
} from '@shared/lib';
import { ArdaIcon } from '@shared/ui';
import { AtlasMap } from '@widgets/atlas-map';
import { FreeFlightControls } from '@widgets/free-flight-controls';
import { GuidedJourneyPanel } from '@widgets/guided-journey';
import { hasHistoricalViews, hasModel } from '@widgets/model-viewer';
import { PlacePanel } from '@widgets/place-panel';
import { PlaceSearch } from '@widgets/place-search';
import { TimeScale } from '@widgets/time-scale';
import { CityFlight } from '../city-flight/city-flight';
import { buildAtlas } from '../../lib/build-atlas';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** The map with the time scale and a separate, URL-addressable guided itinerary. */
@Component({
  selector: 'ac-atlas-page',
  imports: [
    ArdaIcon,
    AtlasMap,
    CityFlight,
    FreeFlightControls,
    GuidedJourneyPanel,
    PlacePanel,
    PlaceSearch,
    TimeScale,
  ],
  templateUrl: './atlas-page.html',
  styleUrls: ['./atlas-page.scss', './atlas-flight.scss'],
  host: {
    '[class.cinematic]': 'cinematic()',
    '[class.exploring]': 'exploring()',
    '(keydown.escape)': 'escapeMode($event)',
  },
})
export class AtlasPage {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly map = viewChild.required(AtlasMap);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroy = inject(DestroyRef);

  readonly t = input<string>();
  readonly place = input<string>();
  readonly view = input<string>();
  readonly journey = input<string>();
  readonly stop = input<string>();

  protected readonly hasModel = hasModel;
  protected readonly placeVisibleAt = placeVisibleAt;
  protected readonly hasHistoricalViews = hasHistoricalViews;
  protected readonly atlas = buildAtlas();
  protected readonly activeJourney = computed(() => findGuidedJourney(this.journey() ?? ''));
  protected readonly guidedIndex = computed(() =>
    Math.max(0, this.activeJourney()?.stops.findIndex((stop) => stop.slug === this.stop()) ?? 0),
  );
  private readonly activeStop = computed(() => this.activeJourney()?.stops[this.guidedIndex()]);
  protected readonly guidedPanelOpen = computed(
    () => this.journey() === 'list' || !!this.activeJourney(),
  );
  protected readonly exploring = computed(
    () => this.view() === 'flight' && !this.guidedPanelOpen(),
  );
  protected readonly flightUnavailable = signal(false);
  protected readonly guidedPlaying = signal(false);
  private readonly committed = computed(
    () => this.activeStop()?.date ?? parseDate(this.t()) ?? DEFAULT_DATE,
  );
  protected readonly preview = signal<ArdaDate | undefined>(undefined);
  protected readonly date = computed(() => this.preview() ?? this.committed());
  protected readonly guidedRoute = computed(() => {
    const journey = this.activeJourney();
    return journey && !this.preview() ? { journey, stopIndex: this.guidedIndex() } : undefined;
  });
  protected readonly trip = signal<AtlasTrip | undefined>(undefined);
  protected readonly notice = computed(() => {
    const trip = this.trip();
    return trip
      ? journeyChapters(trip.from, trip.to, trip.replay)
          .events.map((event) => event.title)
          .join(' · ')
      : '';
  });
  protected readonly showWest = computed(
    () => this.date().era === 'YL' || existsAt(AMAN.exists, this.date()),
  );
  protected readonly selected = computed(() =>
    this.guidedPanelOpen() ? null : (this.place() ?? null),
  );
  protected readonly selectedPlace = computed(() => {
    const slug = this.selected();
    return slug ? placeBySlug(slug) : undefined;
  });
  /** The place whose 3D model covers the map. */
  protected readonly city = computed(() => {
    const place = this.selectedPlace();
    return this.view() === '3d' && place && hasModel(place.slug) ? place : undefined;
  });
  protected readonly diving = signal(false);
  protected readonly cinematic = signal(false);
  private beforeCinema?: HTMLElement;
  private scrollBeforeCinema = 0;
  private returnFrame = 0;
  /** The city was opened from the map, so the browser's own way back leads there. */
  private dived = false;
  protected readonly sheet = computed(() => ROMAN[ERAS.findIndex((e) => e.id === this.date().era)]);
  protected readonly when = computed(() => `в ${formatLong(this.date())}`);
  protected readonly shortWhen = computed(() => formatShort(this.date()));

  constructor() {
    this.destroy.onDestroy(() => cancelAnimationFrame(this.returnFrame));
    // The list (before a route is picked) occupies map space too.
    afterRenderEffect(() => {
      this.guidedPanelOpen();
      this.activeJourney();
      untracked(() => this.map().relayout());
    });
    this.router.events.pipe(takeUntilDestroyed(this.destroy)).subscribe((event) => {
      if (event instanceof NavigationStart && event.navigationTrigger === 'popstate') {
        this.pauseGuided();
      }
    });
    const visibilityChanged = () => {
      if (document.hidden) this.pauseGuided();
    };
    document.addEventListener('visibilitychange', visibilityChanged);
    this.destroy.onDestroy(() =>
      document.removeEventListener('visibilitychange', visibilityChanged),
    );

    // A shared link may omit or contain a stale year. The attested stop
    // determines the historical map state; never replay a catastrophe here.
    effect(() => {
      const stop = this.activeStop();
      if (
        stop &&
        (this.t() !== formatParam(stop.date) ||
          this.stop() !== stop.slug ||
          this.place() ||
          this.view())
      ) {
        untracked(() => {
          this.preview.set(undefined);
          this.trip.set(undefined);
          this.update({ t: formatParam(stop.date), stop: stop.slug, place: null, view: null });
        });
      }
    });

    // Let readers take their time. Only an explicit Play starts the tour;
    // closing, manual exploration, history navigation or a hidden tab pauses.
    effect((onCleanup) => {
      const playing = this.guidedPlaying();
      const journey = this.activeJourney();
      const index = this.guidedIndex();
      const stop = this.activeStop();
      if (!playing || !journey || !stop) return;
      if (index >= journey.stops.length - 1) {
        this.guidedPlaying.set(false);
        return;
      }
      const readingTime = Math.min(16000, Math.max(9000, 1500 + stop.summary.length * 45));
      const timer = window.setTimeout(() => {
        if (
          !this.destroy.destroyed &&
          this.guidedPlaying() &&
          this.activeJourney() === journey &&
          this.guidedIndex() === index
        ) {
          this.goToGuidedStop(index + 1, true);
        }
      }, readingTime);
      onCleanup(() => window.clearTimeout(timer));
    });

    let covered = false;
    effect(() => {
      const city = this.city();
      if (covered && !city) {
        this.dived = false;
        void untracked(() => this.map().retreat());
      }
      covered = !!city;
    });
  }

  protected setCinematic(active: boolean): void {
    if (active === this.cinematic()) return;
    cancelAnimationFrame(this.returnFrame);
    const main = this.host.nativeElement.closest('main');
    if (active) {
      this.pauseGuided();
      const focused = document.activeElement;
      this.beforeCinema = focused instanceof HTMLElement ? focused : undefined;
      this.scrollBeforeCinema = main?.scrollTop ?? 0;
      this.cinematic.set(true);
      if (main) main.scrollTop = 0;
      return;
    }

    this.cinematic.set(false);
    const previous = this.beforeCinema;
    this.beforeCinema = undefined;
    // Restore after the atlas controls have returned from their hidden state.
    this.returnFrame = requestAnimationFrame(() => {
      if (this.destroy.destroyed || this.cinematic()) return;
      const host = this.host.nativeElement;
      if (main) main.scrollTop = this.scrollBeforeCinema;
      const target =
        previous?.isConnected &&
        host.contains(previous) &&
        previous.getClientRects().length > 0 &&
        !previous.closest('[inert]')
          ? previous
          : host.querySelector<HTMLInputElement>('ac-time-scale input[type="range"]');
      target?.focus({ preventScroll: true });
    });
  }

  protected beginFlight(): void {
    if (this.cinematic() || this.city() || this.diving()) return;
    this.flightUnavailable.set(false);
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    this.update(
      {
        t: formatParam(this.committed()),
        view: 'flight',
        place: this.selected(),
        journey: null,
        stop: null,
      },
      false,
    );
  }

  protected leaveFlight(): void {
    if (!this.exploring()) return;
    void this.navigateGuided({ view: null }, true, '.flight-launch');
  }

  protected onFlightUnavailable(): void {
    if (!this.exploring()) return;
    this.flightUnavailable.set(true);
    this.update({ view: null });
  }

  protected canOpenFlightCity(slug: string | undefined): boolean {
    const place = slug ? placeBySlug(slug) : undefined;
    return !!place && hasModel(place.slug) && placeVisibleAt(place, this.date());
  }

  protected openFlightCity(slug: string | undefined): void {
    if (!this.exploring() || !slug || !this.canOpenFlightCity(slug)) return;
    this.dived = false;
    this.trip.set(undefined);
    this.update({ view: '3d', place: slug, t: formatParam(this.committed()) }, false);
  }

  protected async descend(slug: string): Promise<void> {
    this.diving.set(true);
    await this.map().approach(slug);
    this.diving.set(false);
    if (this.selected() !== slug) return;
    this.dived = true;
    this.update({ view: '3d' }, false);
  }

  protected leaveCity(): void {
    if (this.dived) this.location.back();
    else this.update({ view: null });
  }

  protected setDate(date: ArdaDate): void {
    const from = this.committed();
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set({ from, to: date });
    this.update({ t: formatParam(date), place: null, view: null, journey: null, stop: null });
  }

  protected previewDate(date: ArdaDate): void {
    this.pauseGuided();
    this.preview.set(date);
  }

  protected replaySmaug(): void {
    const selected = this.selectedPlace();
    if (selected?.slug !== 'esgaroth' || !placeVisibleAt(selected, this.date())) return;
    const date: ArdaDate = { era: 'TA', year: 2942 };
    this.preview.set(undefined);
    this.trip.set({ from: { era: 'TA', year: 2941 }, to: date });
    this.update({ t: formatParam(date), place: 'esgaroth', view: null }, false);
  }

  protected replayFiveArmies(): void {
    const selected = this.selectedPlace();
    const date = this.committed();
    if (selected?.slug !== 'erebor' || !placeVisibleAt(selected, date)) return;
    this.preview.set(undefined);
    // This story is a visit to 2941, not travel to a different atlas year.
    // The original date, marker, URL, and browser history stay untouched.
    this.trip.set({ from: date, to: date, replay: 'five-armies-local' });
  }

  protected replayStory(slug: string): void {
    if (slug === 'erebor') this.replayFiveArmies();
    else if (slug === 'esgaroth') this.replaySmaug();
  }

  protected jumpToPlace(hit: PlaceSearchHit): void {
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    this.update(
      {
        t: formatParam(hit.date),
        place: hit.place.slug,
        view: null,
        journey: null,
        stop: null,
      },
      false,
    );
  }

  protected jumpToDate(date: ArdaDate): void {
    this.pauseGuided();
    const place = this.selectedPlace();
    this.preview.set(undefined);
    this.trip.set(undefined);
    this.update(
      {
        t: formatParam(date),
        place: place && placeVisibleAt(place, date) ? place.slug : null,
        view: null,
        journey: null,
        stop: null,
      },
      false,
    );
  }

  protected togglePlace(slug: string): void {
    this.pauseGuided();
    this.update({
      place: slug === this.selected() ? null : slug,
      view: null,
      journey: null,
      stop: null,
    });
  }

  protected clearPlace(): void {
    this.pauseGuided();
    this.update({ place: null, view: null });
  }

  protected toggleJourneys(): void {
    if (this.guidedPanelOpen()) {
      this.closeGuided();
      return;
    }
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateGuided(
      { journey: 'list', stop: null, t: formatParam(this.committed()), place: null, view: null },
      false,
      '.journey-choice',
    );
  }

  protected chooseJourney(slug: string): void {
    const journey = findGuidedJourney(slug);
    const stop = journey?.stops[0];
    if (!journey || !stop) return;
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateGuided(
      {
        journey: journey.slug,
        stop: stop.slug,
        t: formatParam(stop.date),
        place: null,
        view: null,
      },
      true,
      '[data-journey-focus]',
    );
  }

  protected chooseJourneyList(): void {
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateGuided(
      { journey: 'list', stop: null, t: formatParam(this.committed()), place: null, view: null },
      true,
      '.journey-choice',
    );
  }

  protected async goToGuidedStop(index: number, automatic = false): Promise<boolean> {
    const journey = this.activeJourney();
    const stop = journey?.stops[index];
    if (!journey || !stop) return false;
    if (!automatic) this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    return this.navigateGuided(
      {
        journey: journey.slug,
        stop: stop.slug,
        t: formatParam(stop.date),
        place: null,
        view: null,
      },
      true,
    );
  }

  protected async toggleGuidedPlayback(): Promise<void> {
    const journey = this.activeJourney();
    if (!journey) return;
    if (this.guidedPlaying()) {
      this.pauseGuided();
      return;
    }
    if (this.guidedIndex() === journey.stops.length - 1) {
      const restarted = await this.goToGuidedStop(0, true);
      if (!restarted || this.activeJourney() !== journey) return;
    }
    this.guidedPlaying.set(true);
  }

  protected pauseGuided(): void {
    this.guidedPlaying.set(false);
  }

  protected closeGuided(): void {
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateGuided(
      { journey: null, stop: null, t: formatParam(this.committed()), place: null, view: null },
      true,
      '.journey-launch',
    );
  }

  protected escapeMode(event: Event): void {
    if (event.defaultPrevented || this.cinematic()) return;
    if (this.exploring()) {
      event.preventDefault();
      this.leaveFlight();
    } else if (this.guidedPanelOpen()) {
      event.preventDefault();
      this.closeGuided();
    }
  }

  private async navigateGuided(
    queryParams: Record<string, string | null>,
    replaceUrl: boolean,
    focus?: string,
  ): Promise<boolean> {
    const navigated = await this.router.navigate([], {
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    });
    if (!navigated) {
      this.pauseGuided();
      return false;
    }
    if (focus) {
      requestAnimationFrame(() => {
        if (this.destroy.destroyed) return;
        this.host.nativeElement.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
      });
    }
    return true;
  }

  private update(queryParams: Record<string, string | null>, replaceUrl = true): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl });
  }
}
