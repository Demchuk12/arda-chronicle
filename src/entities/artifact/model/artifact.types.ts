import type { ArdaDate } from '@shared/lib';
import type { NameEntry, SourceRef } from '@shared/model';

export type ArtifactKind = 'ring' | 'weapon' | 'armour' | 'palantir' | 'jewel' | 'heirloom';

export const ARTIFACT_KIND_LABELS: Readonly<Record<ArtifactKind, string>> = {
  ring: 'Перстень',
  weapon: 'Зброя',
  armour: 'Обладунок',
  palantir: 'Палантір',
  jewel: 'Самоцвіт',
  heirloom: 'Реліквія',
};

export interface OwnerRecord {
  /** Slug in `entities/figure` when the owner is catalogued there. */
  ownerSlug?: string;
  ownerName: NameEntry;
  from?: ArdaDate;
  to?: ArdaDate;
  note: string;
}

export interface Artifact {
  slug: string;
  name: NameEntry;
  kind: ArtifactKind;
  created?: ArdaDate;
  createdNote?: string;
  destroyed?: ArdaDate;
  fateNote?: string;
  makerSlug?: string;
  makerName: NameEntry;
  summary: string;
  retelling: string;
  owners: readonly OwnerRecord[];
  placeSlugs: readonly string[];
  note?: string;
  sources: readonly SourceRef[];
}
