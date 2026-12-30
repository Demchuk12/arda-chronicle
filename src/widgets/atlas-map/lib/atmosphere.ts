import type { GeographyState } from '@entities/atlas';
import { LAMP_FALL, lampPower, treePower } from './elder-motion';

export { LAMP_FALL } from './elder-motion';

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const ease = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Rises over [a, b], holds, and fades over [c, d]. */
const swell = (a: number, b: number, c: number, d: number, value: number) =>
  ease(a, b, value) * (1 - ease(c, d, value));
/** A sudden blow that dies away. */
const blow = (at: number, fade: number, value: number) =>
  ease(at - 0.012, at, value) * (1 - ease(at, at + fade, value));

/**
 * Weather and light of a transition as a pure function of its phase, so that a scene can run
 * backwards. Every value matches the resting map at phases 0 and 1.
 */
export function atmosphere(
  from: GeographyState,
  to: GeographyState,
  phase: number,
  geographyAfterLocal = false,
) {
  const calm = {
    storm: 0,
    flash: 0,
    strike: [0, 0] as readonly [number, number],
    lamps: from === 'lamps' ? 1 : 0,
    beacons: (from === 'lamps' ? [1, 1] : [0, 0]) as readonly [number, number],
    trees: from === 'trees' ? 1 : 0,
    eruption: 0,
    renewal: from === 'renewed' ? 1 : 0,
    globe: 0,
    shake: 0,
  };
  if (from === to) return calm;
  switch (to) {
    case 'trees': {
      const [north, south] = LAMP_FALL;
      return {
        ...calm,
        storm: 0.68 * swell(0.25, 0.48, 0.69, 0.97, phase),
        // Once both local falling shots have actually played, the panoramic
        // geography clock is rewound to unfold the coastline, not to relight
        // the fallen Lamps. The global-only fallback still starts illuminated.
        lamps: geographyAfterLocal ? 0 : 1 - ease(north[1], 0.6, phase),
        beacons: geographyAfterLocal
          ? ([0, 0] as const)
          : ([lampPower(0, phase), lampPower(1, phase)] as const),
        trees: ease(0.72, 1, phase),
        shake: 0.48 * blow(north[1], 0.12, phase) + 0.48 * blow(south[1], 0.12, phase),
      };
    }
    case 'beleriand':
      return {
        ...calm,
        trees: (treePower(0, phase) + treePower(1, phase)) * 0.5,
      };
    case 'remnants':
      return {
        ...calm,
        storm: 0.5 * swell(0.06, 0.24, 0.62, 0.94, phase),
        flash: blow(0.17, 0.05, phase),
        strike: [64, 130] as const,
        shake: 0.8 * swell(0.1, 0.17, 0.3, 0.6, phase),
      };
    case 'numenor':
      return {
        ...calm,
        storm: 0.16 * swell(0.05, 0.25, 0.5, 0.85, phase),
        shake: 0.25 * swell(0.14, 0.26, 0.4, 0.6, phase),
      };
    case 'exile':
      return {
        ...calm,
        // Thunderheads gather before the sea breaks, linger over the sinking island
        // and clear before the remade world is revealed. No volcanic activity here.
        storm: 0.84 * swell(0.06, 0.3, 0.64, 0.84, phase),
        flash: 0.7 * blow(0.23, 0.045, phase) + 0.8 * blow(0.4, 0.045, phase),
        strike: phase < 0.33 ? ([-728, 590] as const) : ([-705, 875] as const),
        globe: swell(0.77, 0.86, 0.9, 0.98, phase),
        shake: 0.58 * swell(0.16, 0.29, 0.56, 0.72, phase),
      };
    default:
      return {
        ...calm,
        storm: 0.78 * swell(0.05, 0.22, 0.58, 0.8, phase),
        flash: blow(0.5, 0.05, phase) + 0.8 * blow(0.6, 0.05, phase),
        strike: [1680, 800] as const,
        eruption: swell(0.1, 0.24, 0.52, 0.8, phase),
        renewal: ease(0.3, 0.95, phase),
        shake: 0.9 * swell(0.14, 0.24, 0.4, 0.62, phase),
      };
  }
}
