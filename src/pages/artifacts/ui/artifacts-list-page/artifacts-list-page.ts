import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTIFACT_KIND_LABELS, ARTIFACTS, type ArtifactKind } from '@entities/artifact';

const KINDS: readonly ArtifactKind[] = [
  'ring',
  'weapon',
  'armour',
  'palantir',
  'jewel',
  'heirloom',
];

@Component({
  selector: 'ac-artifacts-list-page',
  imports: [RouterLink],
  templateUrl: './artifacts-list-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArtifactsListPage {
  protected readonly kinds = KINDS;
  protected readonly kindLabels = ARTIFACT_KIND_LABELS;
  protected readonly selectedKind = signal<ArtifactKind | null>(null);
  protected readonly query = signal('');

  protected readonly filtered = computed(() => {
    const kind = this.selectedKind();
    const q = this.query().trim().toLowerCase();
    return ARTIFACTS.filter((a) => {
      if (kind && a.kind !== kind) return false;
      if (!q) return true;
      return (
        a.name.uk.toLowerCase().includes(q) ||
        a.name.original.toLowerCase().includes(q) ||
        (a.name.aliases?.some(
          (al) => al.uk.toLowerCase().includes(q) || al.original.toLowerCase().includes(q),
        ) ??
          false)
      );
    });
  });

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
