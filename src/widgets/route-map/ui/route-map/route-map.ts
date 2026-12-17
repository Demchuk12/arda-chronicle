import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PLACEHOLDER_ATLAS } from '@entities/atlas';
import { placeBySlug, type PlaceEntry } from '@entities/place';
import { formatParam, type ArdaDate } from '@shared/lib';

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

  protected readonly width = PLACEHOLDER_ATLAS.width;
  protected readonly height = PLACEHOLDER_ATLAS.height;
  protected readonly coast = PLACEHOLDER_ATLAS.coasts.find((c) => c.id === 'middle-earth')?.d ?? '';
  protected readonly rivers = PLACEHOLDER_ATLAS.rivers;

  protected readonly places = computed<readonly PlaceEntry[]>(() =>
    this.placeSlugs()
      .map((slug) => placeBySlug(slug))
      .filter((p): p is PlaceEntry => p !== undefined),
  );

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
