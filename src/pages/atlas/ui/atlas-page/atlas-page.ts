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
import {
  clampCameraLink,
  decodeCameraLink,
  encodeCameraLink,
  findSnapshotPair,
  snapshotPairsForTrip,
  type CameraLink,
} from '@features/historical-snapshots';
import { placeBySlug, placeVisibleAt, type PlaceSearchHit } from '@entities/place';
import {
  compareDates,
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
import { HistoricalSnapshotPanel, type SnapshotSide } from '@widgets/historical-snapshot';
import { hasHistoricalViews, hasModel } from '@entities/model-catalog';
import { PlacePanel } from '@widgets/place-panel';
import { PlaceSearch } from '@widgets/place-search';
import { TimeScale } from '@widgets/time-scale';
import { CityFlight } from '../city-flight/city-flight';
import { buildAtlas } from '../../lib/build-atlas';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const CLEAR_SPECIAL = { journey: null, stop: null, snapshot: null, side: null, cam: null };

/** A static comparison uses a flat camera even if an incoming link has orientation. */
function planCamera(camera: CameraLink): CameraLink {
  return { x: camera.x, y: camera.y, span: camera.span };
}

/** The map with the time scale and a separate, URL-addressable guided itinerary. */
@Component({
  selector: 'ac-atlas-page',
  imports: [
    ArdaIcon,
    AtlasMap,
    CityFlight,
    FreeFlightControls,
    GuidedJourneyPanel,
    HistoricalSnapshotPanel,
    PlacePanel,
    PlaceSearch,
    TimeScale,
  ],
  templateUrl: './atlas-page.html',
  styleUrls: ['./atlas-page.scss', './atlas-flight.scss', './atlas-snapshots.scss'],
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
  readonly snapshot = input<string>();
  readonly side = input<string>();
  readonly cam = input<string>();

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
  protected readonly activeSnapshot = computed(() =>
    this.guidedPanelOpen() ? undefined : findSnapshotPair(this.snapshot() ?? ''),
  );
  protected readonly snapshotSide = computed<SnapshotSide>(() =>
    this.side() === 'after' ? 'after' : 'before',
  );
  protected readonly snapshotPanelOpen = computed(
    () => !this.guidedPanelOpen() && (this.snapshot() === 'list' || !!this.activeSnapshot()),
  );
  private readonly comparisonDate = computed(() => {
    const snapshot = this.activeSnapshot();
    return snapshot ? (this.snapshotSide() === 'before' ? snapshot.from : snapshot.to) : undefined;
  });
  protected readonly exploring = computed(
    () => this.view() === 'flight' && !this.guidedPanelOpen() && !this.snapshotPanelOpen(),
  );
  protected readonly flightUnavailable = signal(false);
  protected readonly guidedPlaying = signal(false);
  protected readonly guidedOverview = signal(false);
  private readonly committed = computed(
    () => this.activeStop()?.date ?? this.comparisonDate() ?? parseDate(this.t()) ?? DEFAULT_DATE,
  );
  protected readonly preview = signal<ArdaDate | undefined>(undefined);
  protected readonly date = computed(() => this.preview() ?? this.committed());
  protected readonly cameraRequest = computed(() => {
    if (this.guidedPanelOpen() || this.preview() || this.view() === '3d') return undefined;
    const decoded = decodeCameraLink(this.cam()) ?? this.activeSnapshot()?.focus;
    if (!decoded) return undefined;
    return this.exploring() ? decoded : planCamera(decoded);
  });
  protected readonly shareLink = signal('');
  protected readonly shareMessage = signal('');
  private shareOpener?: HTMLElement;
  protected readonly guidedRoute = computed(() => {
    const journey = this.activeJourney();
    return journey && !this.preview()
      ? { journey, stopIndex: this.guidedIndex(), overview: this.guidedOverview() }
      : undefined;
  });
  protected readonly trip = signal<AtlasTrip | undefined>(undefined);
  private readonly completedTrip = computed(() => {
    const trip = this.trip();
    return trip && !this.preview() && !compareDates(trip.to, this.committed()) ? trip : undefined;
  });
  protected readonly comparisonNotices = computed(() => {
    const trip = this.completedTrip();
    return trip ? snapshotPairsForTrip(trip) : [];
  });
  private snapshotReturn?: { date: ArdaDate; camera?: CameraLink };
  protected readonly notice = computed(() => {
    const trip = this.completedTrip();
    return trip
      ? journeyChapters(trip.from, trip.to, trip.replay)
          .events.map((event) => event.title)
          .join(' · ')
      : '';
  });
  protected readonly showWest = computed(() => {
    const pair = this.activeSnapshot();
    const western = (date: ArdaDate) => date.era === 'YL' || existsAt(AMAN.exists, date);
    // The vanished western land must remain inside the same geographic
    // viewport on both sides; after the event it is rendered as sea.
    return pair ? western(pair.from) || western(pair.to) : western(this.date());
  });
  protected readonly selected = computed(() =>
    this.guidedPanelOpen() || this.snapshotPanelOpen() ? null : (this.place() ?? null),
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
      this.snapshotPanelOpen();
      this.activeSnapshot();
      this.shareLink();
      untracked(() => this.map().relayout());
    });
    this.router.events.pipe(takeUntilDestroyed(this.destroy)).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.shareLink.set('');
        this.shareMessage.set('');
        this.shareOpener = undefined;
        this.guidedOverview.set(false);
        if (event.navigationTrigger === 'popstate') {
          this.pauseGuided();
          this.snapshotReturn = undefined;
          this.trip.set(undefined);
        }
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
          this.view() ||
          this.snapshot() ||
          this.side() ||
          this.cam())
      ) {
        untracked(() => {
          this.preview.set(undefined);
          this.trip.set(undefined);
          this.update({
            t: formatParam(stop.date),
            stop: stop.slug,
            place: null,
            view: null,
            snapshot: null,
            side: null,
            cam: null,
          });
        });
      }
    });

    // A direct comparison link always selects the requested annual endpoint
    // and its saved flat camera (or the preset's suggested framing).
    effect(() => {
      const pair = this.activeSnapshot();
      const date = this.comparisonDate();
      const side = this.snapshotSide();
      if (!pair || !date) return;
      const requested = decodeCameraLink(this.cam()) ?? pair.focus;
      const encoded = requested ? (encodeCameraLink(planCamera(requested)) ?? null) : null;
      if (
        this.t() !== formatParam(date) ||
        this.side() !== side ||
        (this.cam() ?? null) !== encoded ||
        this.place() ||
        this.view() ||
        this.journey() ||
        this.stop()
      ) {
        untracked(() => {
          this.preview.set(undefined);
          this.trip.set(undefined);
          this.update({
            ...CLEAR_SPECIAL,
            snapshot: pair.id,
            side,
            t: formatParam(date),
            cam: encoded,
            place: null,
            view: null,
          });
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
        ...CLEAR_SPECIAL,
        t: formatParam(this.committed()),
        view: 'flight',
        place: this.selected(),
      },
      false,
    );
  }

  protected leaveFlight(): void {
    if (!this.exploring()) return;
    void this.navigateAtlas({ view: null, cam: null }, true, '.flight-launch');
  }

  protected onFlightUnavailable(): void {
    if (!this.exploring()) return;
    this.flightUnavailable.set(true);
    const requested = decodeCameraLink(this.cam());
    const cam = requested ? (encodeCameraLink(planCamera(requested)) ?? null) : null;
    this.update({ view: null, cam });
  }

  protected canOpenFlightCity(slug: string | undefined): boolean {
    const place = slug ? placeBySlug(slug) : undefined;
    return !!place && hasModel(place.slug) && placeVisibleAt(place, this.date());
  }

  protected openFlightCity(slug: string | undefined): void {
    if (!this.exploring() || !slug || !this.canOpenFlightCity(slug)) return;
    this.dived = false;
    this.trip.set(undefined);
    this.update({ view: '3d', place: slug, t: formatParam(this.committed()), cam: null }, false);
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
    this.update({ ...CLEAR_SPECIAL, t: formatParam(date), place: null, view: null });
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
    this.update({ ...CLEAR_SPECIAL, t: formatParam(date), place: 'esgaroth', view: null }, false);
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
        ...CLEAR_SPECIAL,
        t: formatParam(hit.date),
        place: hit.place.slug,
        view: null,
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
        ...CLEAR_SPECIAL,
        t: formatParam(date),
        place: place && placeVisibleAt(place, date) ? place.slug : null,
        view: null,
      },
      false,
    );
  }

  protected togglePlace(slug: string): void {
    this.pauseGuided();
    this.update({
      ...CLEAR_SPECIAL,
      place: slug === this.selected() ? null : slug,
      view: null,
    });
  }

  protected clearPlace(): void {
    this.pauseGuided();
    // A comparison reset restores the canonical shared view, not an
    // era-specific overview. Persist it without changing the selected side.
    const focus = this.activeSnapshot()?.focus;
    if (focus) {
      this.update({ place: null, view: null, cam: encodeCameraLink(planCamera(focus)) ?? null });
      return;
    }
    this.update(
      this.snapshotPanelOpen() || this.guidedPanelOpen()
        ? { place: null, view: null }
        : { place: null, view: null, cam: null },
    );
  }

  protected toggleJourneys(): void {
    if (this.guidedPanelOpen()) {
      this.closeGuided();
      return;
    }
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
        journey: 'list',
        t: formatParam(this.committed()),
        place: null,
        view: null,
      },
      false,
      '.journey-choice',
    );
  }

  protected chooseJourney(slug: string, stopSlug?: string): void {
    const journey = findGuidedJourney(slug);
    const stop = stopSlug
      ? journey?.stops.find((item) => item.slug === stopSlug)
      : journey?.stops[0];
    if (!journey || !stop) return;
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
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
    void this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
        journey: 'list',
        t: formatParam(this.committed()),
        place: null,
        view: null,
      },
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
    return this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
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

  protected toggleGuidedOverview(): void {
    if (!this.activeJourney()) return;
    this.pauseGuided();
    this.guidedOverview.update((value) => !value);
  }

  protected pauseGuided(): void {
    this.guidedPlaying.set(false);
  }

  protected closeGuided(): void {
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateAtlas(
      { ...CLEAR_SPECIAL, t: formatParam(this.committed()), place: null, view: null },
      true,
      '.journey-launch',
    );
  }

  protected toggleSnapshots(): void {
    if (this.snapshotPanelOpen()) {
      this.closeSnapshot();
      return;
    }
    this.snapshotReturn = undefined;
    this.chooseSnapshotList(false);
  }

  protected chooseSnapshotList(replace = true): void {
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
        snapshot: 'list',
        t: formatParam(this.committed()),
        place: null,
        view: null,
      },
      replace,
      '.snapshot-choice',
    );
  }

  protected chooseSnapshot(id: string, fromNotice = false): void {
    const pair = findSnapshotPair(id);
    if (!pair) return;
    if (fromNotice) {
      this.snapshotReturn = {
        date: this.committed(),
        camera: clampCameraLink(planCamera(this.map().cameraPose())) ?? undefined,
      };
    }
    this.pauseGuided();
    this.preview.set(undefined);
    this.trip.set(undefined);
    const camera = pair.focus ? (encodeCameraLink(planCamera(pair.focus)) ?? null) : null;
    void this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
        snapshot: id,
        side: 'before',
        t: formatParam(pair.from),
        cam: camera,
        place: null,
        view: null,
      },
      !fromNotice,
      '#historical-snapshot-panel .title',
    );
  }

  protected chooseSnapshotSide(side: SnapshotSide): void {
    const pair = this.activeSnapshot();
    if (!pair || side === this.snapshotSide()) return;
    // Capture the actual current map pose, not the preset. Switching sides
    // after a manual pan or zoom is therefore still a like-for-like view.
    const camera = clampCameraLink(planCamera(this.map().cameraPose())) ?? pair.focus;
    const cam = camera ? (encodeCameraLink(planCamera(camera)) ?? null) : null;
    this.preview.set(undefined);
    this.trip.set(undefined);
    this.update({
      ...CLEAR_SPECIAL,
      snapshot: pair.id,
      side,
      t: formatParam(side === 'before' ? pair.from : pair.to),
      cam,
      place: null,
      view: null,
    });
  }

  protected closeSnapshot(): void {
    const origin = this.snapshotReturn;
    this.snapshotReturn = undefined;
    const camera = origin
      ? origin.camera
      : this.activeSnapshot()
        ? clampCameraLink(planCamera(this.map().cameraPose()))
        : undefined;
    this.preview.set(undefined);
    this.trip.set(undefined);
    void this.navigateAtlas(
      {
        ...CLEAR_SPECIAL,
        t: formatParam(origin?.date ?? this.committed()),
        cam: camera ? (encodeCameraLink(camera) ?? null) : null,
        place: null,
        view: null,
      },
      true,
      '.snapshot-launch',
    );
  }

  protected openShare(event?: Event): void {
    if (this.cinematic() || this.city() || this.diving() || this.preview()) return;
    // A guided stop already has a canonical link. Its itinerary, rather
    // than a freely moved map camera, controls the shared stop framing.
    const guided = this.guidedPanelOpen();
    const camera = guided ? undefined : clampCameraLink(this.map().cameraPose());
    const cam = camera ? encodeCameraLink(camera) : undefined;
    if (!guided && !cam) {
      this.shareMessage.set('Не вдалося визначити вид карти.');
      return;
    }
    const url = this.router.createUrlTree([], {
      queryParams: { t: formatParam(this.committed()), cam: cam ?? null },
      queryParamsHandling: 'merge',
    });
    this.shareOpener =
      event?.currentTarget instanceof HTMLElement
        ? event.currentTarget
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : undefined;
    this.shareMessage.set('');
    this.shareLink.set(new URL(this.router.serializeUrl(url), window.location.origin).href);
    requestAnimationFrame(() => {
      if (this.destroy.destroyed) return;
      this.host.nativeElement.querySelector<HTMLInputElement>('.share-url')?.focus();
    });
  }

  protected async copyShare(): Promise<void> {
    const link = this.shareLink();
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      if (this.shareLink() === link) this.shareMessage.set('Посилання скопійовано.');
    } catch {
      if (this.shareLink() !== link) return;
      const input = this.host.nativeElement.querySelector<HTMLInputElement>('.share-url');
      input?.focus();
      input?.select();
      this.shareMessage.set('Посилання виділено. Його можна скопіювати вручну.');
    }
  }

  protected closeShare(): void {
    const opener = this.shareOpener;
    this.shareOpener = undefined;
    this.shareLink.set('');
    this.shareMessage.set('');
    const selector = this.exploring()
      ? '.flight-share'
      : this.activeSnapshot()
        ? '#historical-snapshot-panel .share-button'
        : '.share-launch';
    requestAnimationFrame(() => {
      if (this.destroy.destroyed) return;
      const target =
        opener?.isConnected && opener.getClientRects().length && !opener.closest('[inert]')
          ? opener
          : this.host.nativeElement.querySelector<HTMLElement>(selector);
      target?.focus({ preventScroll: true });
    });
  }

  protected escapeMode(event: Event): void {
    if (event.defaultPrevented || this.cinematic()) return;
    if (this.shareLink()) {
      event.preventDefault();
      this.closeShare();
    } else if (this.exploring()) {
      event.preventDefault();
      this.leaveFlight();
    } else if (this.guidedPanelOpen()) {
      event.preventDefault();
      this.closeGuided();
    } else if (this.snapshotPanelOpen()) {
      event.preventDefault();
      this.closeSnapshot();
    }
  }

  private async navigateAtlas(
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
