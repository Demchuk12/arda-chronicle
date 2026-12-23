import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ATLAS_GEOGRAPHY, existsAt } from '@entities/atlas';
import { placeBySlug, type PlaceEntry } from '@entities/place';
import { formatParam, type ArdaDate } from '@shared/lib';

type Frame = readonly [left: number, top: number, right: number, bottom: number];

const WESTERN_LANDS: Frame = [220, 60, 1800, 1300];
const BELERIAND: Frame = [-560, 70, 660, 1000];
const MARGIN = 190;

const FIRST_AGE: ArdaDate = { era: 'FA', year: 400 };
const SECOND_AGE: ArdaDate = { era: 'SA', year: 2000 };
const THIRD_AGE: ArdaDate = { era: 'TA', year: 3018 };

/** Compact atlas inset showing a figure's or artifact's route and linking to the main map. */
@Component({
  selector: 'ac-route-map',
  imports: [RouterLink],
  templateUrl: './route-map.html',
  styleUrl: './route-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteMap {
  readonly placeSlugs = input.required<readonly string[]>();
  readonly connect = input(true);
  readonly date = input<ArdaDate>();
  readonly caption = input('На карті');

  protected readonly places = computed<readonly PlaceEntry[]>(() =>
    this.placeSlugs()
      .map((slug) => placeBySlug(slug))
      .filter((p): p is PlaceEntry => p !== undefined),
  );

  /** Lands that later sank are drawn as they stood: the time comes from the places that perished. */
  private readonly time = computed(() => {
    const ends = this.places().map((place) => place.exists?.at(-1)?.to?.era);
    if (ends.some((era) => era === 'YT' || era === 'FA')) return FIRST_AGE;
    return ends.includes('SA') ? SECOND_AGE : THIRD_AGE;
  });

  protected readonly coasts = computed(() =>
    ATLAS_GEOGRAPHY.coasts.filter((coast) => existsAt(coast.exists, this.time())),
  );
  protected readonly rivers = computed(() =>
    ATLAS_GEOGRAPHY.rivers.filter((river) => existsAt(river.exists, this.time())),
  );

  /** The frame of the age, widened when a place lies outside it. */
  protected readonly view = computed(() => {
    let [left, top, right, bottom] = this.time() === FIRST_AGE ? BELERIAND : WESTERN_LANDS;
    for (const { coords } of this.places()) {
      left = Math.min(left, coords[0] - MARGIN);
      right = Math.max(right, coords[0] + MARGIN);
      top = Math.min(top, coords[1] - MARGIN / 2);
      bottom = Math.max(bottom, coords[1] + MARGIN / 2);
    }
    return `${left} ${top} ${right - left} ${bottom - top}`;
  });

  protected readonly routePath = computed(() => {
    const pts = this.places();
    if (!this.connect() || pts.length < 2) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.coords[0]} ${p.coords[1]}`).join(' ');
  });

  protected readonly mapParams = computed<Record<string, string>>(() => {
    const params: Record<string, string> = {};
    const first = this.places()[0];
    if (first) params['place'] = first.slug;
    const d = this.date();
    if (d) params['t'] = formatParam(d);
    return params;
  });
}
