import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PLACEHOLDER_ATLAS } from '@entities/atlas';
import { DEFAULT_DATE, ERAS, formatLong, formatParam, parseDate, type ArdaDate } from '@shared/lib';
import { AtlasMap } from '@widgets/atlas-map';
import { TimeScale } from '@widgets/time-scale';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** The map with the time scale. State lives in the URL: `?t=TA-3019&place=minas-tirith`. */
@Component({
  selector: 'ac-atlas-page',
  imports: [AtlasMap, TimeScale],
  templateUrl: './atlas-page.html',
  styleUrl: './atlas-page.scss',
})
export class AtlasPage {
  private readonly router = inject(Router);

  readonly t = input<string>();
  readonly place = input<string>();

  protected readonly atlas = PLACEHOLDER_ATLAS;
  protected readonly date = computed(() => parseDate(this.t()) ?? DEFAULT_DATE);
  protected readonly selected = computed(() => this.place() ?? null);
  protected readonly sheet = computed(() => ROMAN[ERAS.findIndex((e) => e.id === this.date().era)]);
  protected readonly when = computed(() => `в ${formatLong(this.date())}`);

  protected setDate(date: ArdaDate): void {
    this.update({ t: formatParam(date) });
  }

  protected togglePlace(slug: string): void {
    this.update({ place: slug === this.selected() ? null : slug });
  }

  private update(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
