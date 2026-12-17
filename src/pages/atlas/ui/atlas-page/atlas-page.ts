import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { placeBySlug } from '@entities/place';
import { DEFAULT_DATE, ERAS, formatLong, formatParam, parseDate, type ArdaDate } from '@shared/lib';
import { AtlasMap } from '@widgets/atlas-map';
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

  protected readonly atlas = buildAtlas();
  protected readonly date = computed(() => parseDate(this.t()) ?? DEFAULT_DATE);
  protected readonly selected = computed(() => this.place() ?? null);
  protected readonly selectedPlace = computed(() => {
    const slug = this.selected();
    return slug ? placeBySlug(slug) : undefined;
  });
  protected readonly sheet = computed(() => ROMAN[ERAS.findIndex((e) => e.id === this.date().era)]);
  protected readonly when = computed(() => `в ${formatLong(this.date())}`);

  protected setDate(date: ArdaDate): void {
    this.update({ t: formatParam(date) });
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
