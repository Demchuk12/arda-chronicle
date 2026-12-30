import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { battleBySlug } from '@entities/battle';
import { figureBySlug } from '@entities/figure';
import { placeBySlug } from '@entities/place';
import { journeysForChronicleEntry } from '@features/guided-journey';
import { formatParam, formatShort, nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { BattleMap } from '@widgets/battle-map';
import { ChronicleText } from '@widgets/chronicle-text';
import { RouteMap } from '@widgets/route-map';

@Component({
  selector: 'ac-battle-detail-page',
  imports: [RouterLink, BattleMap, ChronicleText, RouteMap],
  templateUrl: './battle-detail-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BattleDetailPage {
  readonly slug = input.required<string>();

  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;
  protected readonly figureBySlug = figureBySlug;

  protected readonly battle = computed(() => battleBySlug(this.slug()));
  protected readonly guidedJourneys = computed(() =>
    journeysForChronicleEntry('battle', this.slug()).map(({ journey, stop, reference }) => ({
      id: journey.slug + ':' + stop.slug,
      title: journey.title,
      episode: stop.title,
      note: reference.note,
      params: { journey: journey.slug, stop: stop.slug, t: formatParam(stop.date) },
    })),
  );
  protected readonly place = computed(() => {
    const b = this.battle();
    return b ? placeBySlug(b.placeSlug) : undefined;
  });

  constructor() {
    nameTab(() => this.battle()?.name.uk);
  }
}
