import { Location } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { AMAN, crossing, existsAt } from '@entities/atlas';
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
import { AtlasMap } from '@widgets/atlas-map';
import { hasHistoricalViews, hasModel } from '@widgets/model-viewer';
import { PlacePanel } from '@widgets/place-panel';
import { PlaceSearch } from '@widgets/place-search';
import { TimeScale } from '@widgets/time-scale';
import { CityFlight } from '../city-flight/city-flight';
import { buildAtlas } from '../../lib/build-atlas';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** The map with the time scale. State lives in the URL: `?t=TA-3019&place=minas-tirith&view=3d`. */
@Component({
  selector: 'ac-atlas-page',
  imports: [AtlasMap, CityFlight, PlacePanel, PlaceSearch, TimeScale],
  templateUrl: './atlas-page.html',
  styleUrl: './atlas-page.scss',
})
export class AtlasPage {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly map = viewChild.required(AtlasMap);

  readonly t = input<string>();
  readonly place = input<string>();
  readonly view = input<string>();

  protected readonly hasModel = hasModel;
  protected readonly hasHistoricalViews = hasHistoricalViews;
  protected readonly atlas = buildAtlas();
  private readonly committed = computed(() => parseDate(this.t()) ?? DEFAULT_DATE);
  protected readonly preview = signal<ArdaDate | undefined>(undefined);
  protected readonly date = computed(() => this.preview() ?? this.committed());
  protected readonly trip = signal<{ from: ArdaDate; to: ArdaDate } | undefined>(undefined);
  protected readonly notice = computed(() => {
    const trip = this.trip();
    return trip
      ? crossing(trip.from, trip.to)
          .events.map((event) => event.title)
          .join(' · ')
      : '';
  });
  protected readonly showWest = computed(
    () => this.date().era === 'YL' || existsAt(AMAN.exists, this.date()),
  );
  protected readonly selected = computed(() => this.place() ?? null);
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
  /** The city was opened from the map, so the browser's own way back leads there. */
  private dived = false;
  protected readonly sheet = computed(() => ROMAN[ERAS.findIndex((e) => e.id === this.date().era)]);
  protected readonly when = computed(() => `в ${formatLong(this.date())}`);
  protected readonly shortWhen = computed(() => formatShort(this.date()));

  constructor() {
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
    this.preview.set(undefined);
    this.trip.set({ from, to: date });
    this.update({ t: formatParam(date), place: null, view: null });
  }

  protected jumpToPlace(hit: PlaceSearchHit): void {
    this.preview.set(undefined);
    this.trip.set(undefined);
    this.update({ t: formatParam(hit.date), place: hit.place.slug, view: null }, false);
  }

  protected jumpToDate(date: ArdaDate): void {
    const place = this.selectedPlace();
    this.preview.set(undefined);
    this.trip.set(undefined);
    this.update(
      {
        t: formatParam(date),
        place: place && placeVisibleAt(place, date) ? place.slug : null,
        view: null,
      },
      false,
    );
  }

  protected togglePlace(slug: string): void {
    this.update({ place: slug === this.selected() ? null : slug, view: null });
  }

  protected clearPlace(): void {
    this.update({ place: null, view: null });
  }

  private update(queryParams: Record<string, string | null>, replaceUrl = true): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl });
  }
}
