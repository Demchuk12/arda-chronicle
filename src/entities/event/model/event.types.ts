import type { ArdaDate } from '@shared/lib';
import type { NameEntry, SourceRef } from '@shared/model';

export interface ChronicleEvent {
  slug: string;
  name: NameEntry;
  date: ArdaDate;
  endDate?: ArdaDate;
  placeSlug?: string;
  summary: string;
  figures: readonly string[];
  artifacts?: readonly string[];
  battleSlug?: string;
  sources: readonly SourceRef[];
}
