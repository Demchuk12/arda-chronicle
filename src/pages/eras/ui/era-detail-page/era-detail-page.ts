import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ERA_ENTRIES, eraEntryBySlug } from '@entities/era';
import { eventBySlug } from '@entities/event';
import { eraOf, formatParam, formatShort, nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { ChronicleText } from '@widgets/chronicle-text';

@Component({
  selector: 'ac-era-detail-page',
  imports: [RouterLink, ChronicleText],
  templateUrl: './era-detail-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EraDetailPage {
  readonly slug = input.required<string>();

  protected readonly allEras = ERA_ENTRIES;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;

  protected readonly era = computed(() => eraEntryBySlug(this.slug()));
  protected readonly meta = computed(() => {
    const e = this.era();
    return e ? eraOf(e.eraId) : undefined;
  });

  protected readonly events = computed(() =>
    (this.era()?.keyEvents ?? []).map((s) => eventBySlug(s)).filter((ev) => ev !== undefined),
  );

  protected readonly mapParams = computed<Record<string, string>>(() => {
    const m = this.meta();
    const params: Record<string, string> = {};
    if (m) params['t'] = formatParam({ era: m.id, year: m.defaultYear });
    return params;
  });

  constructor() {
    nameTab(() => this.era()?.name.uk);
  }
}
