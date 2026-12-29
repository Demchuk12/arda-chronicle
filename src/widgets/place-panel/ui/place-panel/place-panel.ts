import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArdaIcon } from '@shared/ui';
import { BATTLES } from '@entities/battle';
import { FIGURES } from '@entities/figure';
import { placeNameAt, type PlaceEntry, type PlaceKind } from '@entities/place';
import { formatParam, formatShort, type ArdaDate } from '@shared/lib';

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

/** Side panel (desktop) or bottom sheet (mobile) shown when a place is selected on the atlas. */
@Component({
  selector: 'ac-place-panel',
  imports: [RouterLink, ArdaIcon],
  templateUrl: './place-panel.html',
  styleUrl: './place-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closed.emit()',
  },
})
export class PlacePanel {
  readonly place = input.required<PlaceEntry>();
  readonly date = input<ArdaDate>();
  readonly planAvailable = input(false);
  readonly planOpen = input(false);
  readonly modelAvailable = input(false);
  readonly storyAvailable = input(false);
  readonly storyLabel = input('');
  readonly storyNote = input('');
  readonly planToggle = output<void>();
  readonly descend = output<void>();
  readonly storyReplay = output<void>();
  readonly closed = output<void>();

  protected readonly placeParams = computed(() => {
    const date = this.date();
    return date ? { t: formatParam(date) } : {};
  });

  protected readonly displayName = computed(() => placeNameAt(this.place(), this.date()));
  protected readonly kindLabel = computed(() => KIND_LABELS[this.place().kind]);

  protected readonly spanLabel = computed(() => {
    const exists = this.place().exists;
    if (!exists?.length) return 'Із давніх часів';
    return exists
      .map((s) =>
        s.to ? `${formatShort(s.from)} — ${formatShort(s.to)}` : `від ${formatShort(s.from)}`,
      )
      .join('; ');
  });

  protected readonly relatedBattles = computed(() => {
    const slug = this.place().slug;
    return BATTLES.filter((b) => b.placeSlug === slug);
  });

  protected readonly relatedFigures = computed(() => {
    const slug = this.place().slug;
    return FIGURES.filter((f) => f.placeSlugs.includes(slug)).slice(0, 6);
  });
}
