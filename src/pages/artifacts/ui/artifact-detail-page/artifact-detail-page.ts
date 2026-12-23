import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTIFACT_KIND_LABELS, artifactBySlug, type OwnerRecord } from '@entities/artifact';
import { formatShort, nameTab } from '@shared/lib';
import { BOOK_TITLES } from '@shared/model';
import { ChronicleText } from '@widgets/chronicle-text';
import { exhibitBySlug, ModelViewer } from '@widgets/model-viewer';
import { RouteMap } from '@widgets/route-map';

@Component({
  selector: 'ac-artifact-detail-page',
  imports: [RouterLink, ChronicleText, ModelViewer, RouteMap],
  templateUrl: './artifact-detail-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArtifactDetailPage {
  readonly slug = input.required<string>();

  protected readonly kindLabels = ARTIFACT_KIND_LABELS;
  protected readonly bookTitles = BOOK_TITLES;
  protected readonly formatShort = formatShort;

  protected readonly artifact = computed(() => artifactBySlug(this.slug()));
  protected readonly exhibit = computed(() => exhibitBySlug(this.slug()));

  protected ownerSpan(owner: OwnerRecord): string {
    if (owner.from && owner.to) {
      const from = formatShort(owner.from);
      const to = formatShort(owner.to);
      return from === to ? from : `${from} — ${to}`;
    }
    if (owner.from) return `від ${formatShort(owner.from)}`;
    if (owner.to) return `до ${formatShort(owner.to)}`;
    return '—';
  }

  constructor() {
    nameTab(() => this.artifact()?.name.uk);
  }
}
