import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AMAN, crossing, existsAt } from '@entities/atlas';
import { placeBySlug } from '@entities/place';
import { DEFAULT_DATE, ERAS, formatLong, formatParam, parseDate, type ArdaDate } from '@shared/lib';
import { AtlasMap } from '@widgets/atlas-map';
import { hasModel } from '@widgets/model-viewer';
import { PlacePanel } from '@widgets/place-panel';
import { TimeScale } from '@widgets/time-scale';
import { buildAtlas } from '../../lib/build-atlas';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** The map with the time scale. State lives in the URL: `?t=TA-3019&place=minas-tirith`. */
@Component({
  selector: 'ac-atlas-page',
  imports: [AtlasMap, PlacePanel, TimeScale],
  templateUrl: './atlas-page.html',
  styleUrl: './atlas-page.scss',
})
export class AtlasPage {
  private readonly router = inject(Router);

  readonly t = input<string>();
  readonly place = input<string>();

  protected readonly hasModel = hasModel;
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
  protected readonly sheet = computed(() => ROMAN[ERAS.findIndex((e) => e.id === this.date().era)]);
  protected readonly when = computed(() => `в ${formatLong(this.date())}`);

  protected setDate(date: ArdaDate): void {
    const from = this.committed();
    this.preview.set(undefined);
    this.trip.set({ from, to: date });
    this.update({ t: formatParam(date), place: null });
  }

  protected togglePlace(slug: string): void {
    this.update({ place: slug === this.selected() ? null : slug });
  }

  protected clearPlace(): void {
    this.update({ place: null });
  }

  private update(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
