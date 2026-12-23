import type { Figure } from '../model/figure.types';
import { ELDERS_FOES_AND_KINGS } from './elders-and-foes';
import { FIRST_AGE_FIGURES } from './first-age';
import { FELLOWSHIP_AND_HOBBITS } from './fellowship';
import { REALMS_FIGURES } from './realms';
import { SECOND_AGE_FIGURES } from './second-age';

export const FIGURES: readonly Figure[] = [
  ...FELLOWSHIP_AND_HOBBITS,
  ...REALMS_FIGURES,
  ...ELDERS_FOES_AND_KINGS,
  ...SECOND_AGE_FIGURES,
  ...FIRST_AGE_FIGURES,
];

const bySlug = new Map(FIGURES.map((f) => [f.slug, f]));

export function figureBySlug(slug: string): Figure | undefined {
  return bySlug.get(slug);
}
