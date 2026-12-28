import type { GeographyState } from '@entities/atlas';
import type { ArdaDate } from '@shared/lib';

/** A year that stands for each state of the world. */
export const STATE_DATES: Record<GeographyState, ArdaDate> = {
  lamps: { era: 'YL', year: 1 },
  trees: { era: 'YT', year: 1 },
  beleriand: { era: 'FA', year: 472 },
  remnants: { era: 'FA', year: 590 },
  numenor: { era: 'SA', year: 3300 },
  exile: { era: 'TA', year: 3019 },
  renewed: { era: 'FO', year: 1 },
};

// The ground changes within one geographical state, even when there is no coastline transition.
export function beleriandSurface(date: ArdaDate) {
  const present = date.era === 'FA' && date.year >= 455 && date.year < 588;
  return {
    scorched: present,
    hillOfSlain: present && date.year >= 472,
    ivrinDefiled: present && date.year >= 495,
  };
}
