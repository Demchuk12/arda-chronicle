import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BATTLES, BATTLE_MARKERS } from '@entities/battle';
import { placeBySlug } from '@entities/place';
import { formatShort } from '@shared/lib';
import { ChronicleText } from '@widgets/chronicle-text';

@Component({
  selector: 'ac-battles-list-page',
  imports: [RouterLink, ChronicleText],
  templateUrl: './battles-list-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BattlesListPage {
  protected readonly battles = BATTLES;
  protected readonly markers = BATTLE_MARKERS;
  protected readonly formatShort = formatShort;
  protected readonly placeBySlug = placeBySlug;
}
