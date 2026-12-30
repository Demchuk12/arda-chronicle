import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTIFACTS } from '@entities/artifact';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { FIGURES } from '@entities/figure';
import { PLACE_KIND_LABELS, placeBySlug, placeDateWindow, placeNameAt } from '@entities/place';
import { journeysVisitingPlace } from '@features/guided-journey';
import { formatParam, formatShort, nameTab, parseDate } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { ChronicleText } from '@widgets/chronicle-text';
import { cityBySlug, historicalModelState, ModelViewer } from '@widgets/model-viewer';
import { RouteMap } from '@widgets/route-map';
import { OuterWorldSchema, showsOuterWorldSchema } from '@widgets/outer-world-schema';

@Component({
  selector: 'ac-place-detail-page',
  imports: [RouterLink, ChronicleText, ModelViewer, RouteMap, OuterWorldSchema],
  templateUrl: './place-detail-page.html',
  styleUrl: './place-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceDetailPage {
  readonly slug = input.required<string>();
  readonly t = input<string>();
  readonly catalogT = input<string>();
  readonly q = input<string>();
  readonly kind = input<string>();
  readonly mode = input<string>();

  protected readonly kindLabels = PLACE_KIND_LABELS;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;
  protected readonly showsOuterWorldSchema = showsOuterWorldSchema;

  protected readonly place = computed(() => placeBySlug(this.slug()));

  protected readonly city = computed(() => cityBySlug(this.slug()));
  protected readonly date = computed(() => parseDate(this.t()));
  protected readonly period = computed(() => historicalModelState(this.slug(), this.date()));
  protected readonly displayName = computed(() => {
    const place = this.place();
    return place ? placeNameAt(place, this.date()) : undefined;
  });
  protected readonly catalogParams = computed(() => {
    const date = parseDate(this.catalogT());
    return date ? { t: formatParam(date), q: this.q(), kind: this.kind(), mode: this.mode() } : {};
  });
  protected readonly backParams = computed(() => {
    const date = this.date();
    return date ? { t: formatParam(date), place: this.slug() } : {};
  });

  protected readonly journeyVisits = computed(() =>
    journeysVisitingPlace(this.slug()).map((visit) => ({
      ...visit,
      date: visit.dateLabel ?? formatShort(visit.stop.date),
      params: {
        journey: visit.journey.slug,
        stop: visit.stop.slug,
        t: formatParam(visit.stop.date),
      },
    })),
  );

  protected readonly dateWindow = placeDateWindow;

  protected readonly battles = computed(() => {
    const s = this.slug();
    return BATTLES.filter((b) => b.placeSlug === s);
  });

  protected readonly markers = computed(() => {
    const s = this.slug();
    return BATTLE_MARKERS.filter((m) => m.placeSlug === s);
  });

  protected readonly figures = computed(() => {
    const s = this.slug();
    return FIGURES.filter((f) => f.placeSlugs.includes(s));
  });

  protected readonly artifacts = computed(() => {
    const s = this.slug();
    return ARTIFACTS.filter((a) => a.placeSlugs.includes(s));
  });

  constructor() {
    nameTab(() => this.displayName()?.uk);
  }
}
