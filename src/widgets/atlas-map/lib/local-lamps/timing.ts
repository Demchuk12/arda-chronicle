/** Two distant locations, not twin pillars on a single hill. Coordinates
 * are relative local-stage reconstruction units, not geographic distances. */
export const LAMP_SITE_X = [-3500, 3500] as const;
export type LampSite = 0 | 1;
export const LAMPS_INTERNAL_CUT = 0.47;
export const LAMPS_CUT_APPROACH = 0.445;
export const LAMPS_CUT_CLEAR = 0.51;
/** Give the expanding southern rupture a visible beginning, middle and regional
 * aftermath before the outgoing dust veil. These are sampling checkpoints only;
 * the authored local window and duration stay unchanged. */
export const LAMPS_SOUTH_AFTERMATH_CHECKPOINTS = [0.71, 0.735, 0.755] as const;
export const LAMPS_STORY_CHECKPOINTS = [
  0.24,
  0.41,
  LAMPS_CUT_APPROACH,
  LAMPS_INTERNAL_CUT,
  LAMPS_CUT_CLEAR,
  0.68,
  ...LAMPS_SOUTH_AFTERMATH_CHECKPOINTS,
] as const;

export function lampSiteAt(phase: number): LampSite {
  return phase < LAMPS_INTERNAL_CUT ? 0 : 1;
}

function smooth(a: number, b: number, phase: number) {
  const t = Math.max(0, Math.min(1, (phase - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Same optical cloud over both sides: never expose the 7000-unit edit. */
export function lampsInternalVeil(phase: number): number {
  return phase < LAMPS_INTERNAL_CUT
    ? smooth(LAMPS_CUT_APPROACH, LAMPS_INTERNAL_CUT, phase)
    : 1 - smooth(LAMPS_INTERNAL_CUT, LAMPS_CUT_CLEAR, phase);
}
