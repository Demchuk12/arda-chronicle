import type { EraId } from '@shared/lib';
import type { NameEntry, SourceRef } from '@shared/model';

export interface EraEntry {
  slug: string;
  eraId: EraId;
  name: NameEntry;
  summary: string;
  retelling: string;
  keyEvents: readonly string[];
  sources: readonly SourceRef[];
}
