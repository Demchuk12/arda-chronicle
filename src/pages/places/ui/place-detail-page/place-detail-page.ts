import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTIFACTS } from '@entities/artifact';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { FIGURES } from '@entities/figure';
import { placeBySlug, type PlaceKind } from '@entities/place';
import { formatShort, nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { ChronicleText } from '@widgets/chronicle-text';
import { cityBySlug, ModelViewer } from '@widgets/model-viewer';
import { RouteMap } from '@widgets/route-map';

const KIND_LABELS: Readonly<Record<PlaceKind, string>> = {
  city: 'Місто',
  fortress: 'Твердиня',
  settlement: 'Поселення',
  region: 'Край',
  mountain: 'Гора',
  forest: 'Ліс',
  'river-crossing': 'Переправа',
  ruin: 'Руїни',
};

@Component({
  selector: 'ac-place-detail-page',
  imports: [RouterLink, ChronicleText, ModelViewer, RouteMap],
  templateUrl: './place-detail-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceDetailPage {
  readonly slug = input.required<string>();

  protected readonly kindLabels = KIND_LABELS;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;

  protected readonly place = computed(() => placeBySlug(this.slug()));

  protected readonly city = computed(() => cityBySlug(this.slug()));

  protected readonly spanLabel = computed(() => {
    const exists = this.place()?.exists;
    if (!exists?.length) return 'Із давніх часів';
    return exists
      .map((s) =>
        s.to ? `${formatShort(s.from)} — ${formatShort(s.to)}` : `від ${formatShort(s.from)}`,
      )
      .join('; ');
  });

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
    nameTab(() => this.place()?.name.uk);
  }
}
