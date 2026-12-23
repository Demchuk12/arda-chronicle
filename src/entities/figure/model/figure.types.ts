import type { ArdaDate } from '@shared/lib';
import type { Heraldry, NameEntry, SourceRef } from '@shared/model';

export type Race = 'hobbit' | 'man' | 'elf' | 'dwarf' | 'maia' | 'vala';

export const RACE_LABELS: Readonly<Record<Race, string>> = {
  hobbit: 'Гобіт',
  man: 'Людина',
  elf: 'Ельф',
  dwarf: 'Ґном',
  maia: 'Мая',
  vala: 'Вала',
};

export interface TimelineItem {
  date: ArdaDate;
  text: string;
  placeSlug?: string;
  battleSlug?: string;
  eventSlug?: string;
}

export interface Figure {
  slug: string;
  name: NameEntry;
  race: Race;
  born?: ArdaDate;
  died?: ArdaDate;
  departed?: ArdaDate;
  /** Clarifies unrecorded, approximate, or non-mortal life dates. */
  lifeNote?: string;
  allegiance: readonly string[];
  heraldry?: Heraldry;
  summary: string;
  retelling: string;
  timeline: readonly TimelineItem[];
  battleSlugs: readonly string[];
  artifactSlugs: readonly string[];
  /** Key places associated with the figure, used for "show on map" and route display. */
  placeSlugs: readonly string[];
  note?: string;
  sources: readonly SourceRef[];
}
