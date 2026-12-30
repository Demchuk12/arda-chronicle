import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  PLACE_KIND_LABELS,
  placeNameAt,
  placeSpanLabel,
  searchPlaces,
  type PlaceKind,
  type PlaceSearchHit,
} from '@entities/place';
import { DEFAULT_DATE, formatParam, formatShort, parseDate } from '@shared/lib';
import { ArdaIcon } from '@shared/ui';
import { hasModel, historicalModelState, historicalPoster } from '@entities/model-catalog';

@Component({
  selector: 'ac-places-list-page',
  imports: [RouterLink, ArdaIcon],
  templateUrl: './places-list-page.html',
  styleUrl: './places-list-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlacesListPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly q = input<string>();
  readonly kind = input<string>();
  readonly t = input<string>();
  readonly mode = input<string>();
  protected readonly gallery = computed(() => this.mode() === 'gallery');
  protected readonly kinds = Object.keys(PLACE_KIND_LABELS) as PlaceKind[];
  protected readonly kindLabels = PLACE_KIND_LABELS;
  protected readonly date = computed(() => parseDate(this.t()) ?? DEFAULT_DATE);
  protected readonly formatShort = formatShort;
  protected readonly formatParam = formatParam;
  protected readonly placeSpanLabel = placeSpanLabel;
  protected readonly placeNameAt = placeNameAt;

  protected representativeFor(hit: PlaceSearchHit) {
    const state = historicalModelState(hit.place.slug, hit.date);
    return state?.representative ? state.label : undefined;
  }

  protected posterFor(hit: PlaceSearchHit) {
    const state = historicalModelState(hit.place.slug, hit.date);
    return historicalPoster(hit.place.slug, state) ?? 'models/' + hit.place.slug + '.webp';
  }

  protected readonly selectedKind = computed(() =>
    this.kinds.includes(this.kind() as PlaceKind) ? (this.kind() as PlaceKind) : undefined,
  );
  protected readonly matches = computed(() =>
    searchPlaces(this.q() ?? '', this.date(), this.selectedKind()),
  );
  protected readonly illustrated = computed(() =>
    this.matches().filter(({ place }) => hasModel(place.slug)),
  );
  protected readonly filtered = computed(() =>
    this.gallery() ? this.illustrated() : this.matches(),
  );

  protected setMode(gallery: boolean): void {
    this.update({ mode: gallery ? 'gallery' : null }, false);
  }

  protected setQuery(event: Event): void {
    this.update({ q: (event.target as HTMLInputElement).value || null });
  }

  protected setKind(event: Event): void {
    this.update({ kind: (event.target as HTMLSelectElement).value || null });
  }

  /** The article uses the nearest valid date; the catalogue retains its own date and filters. */
  protected detailParams(hit: PlaceSearchHit) {
    return {
      t: formatParam(hit.date),
      catalogT: formatParam(this.date()),
      q: this.q() || null,
      kind: this.selectedKind() ?? null,
      mode: this.gallery() ? 'gallery' : null,
    };
  }

  protected mapParams(hit: PlaceSearchHit) {
    return { place: hit.place.slug, t: formatParam(hit.date) };
  }

  private update(queryParams: Record<string, string | null>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
