/** Interpretive cinematic timing, not a historical clock. Raw chapter phase. */
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const LAKE_IMPACT = [136, 68] as const; // east side of the old town, across its quays
export const FALL_START = 0.585;
export const FALL_END = 0.64;
export const FIRE_SITES = [
  [-98, -69, 0.292],
  [-35, -106, 0.32],
  [73, -80, 0.355],
  [91, 16, 0.382],
  [65, 86, 0.407],
  [-38, 101, 0.434],
  [-87, 25, 0.458],
] as const;

export function random(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

export function fireAt(phase: number, ignition: number) {
  return (
    ease(ignition, ignition + 0.038, phase) *
    (1 - 0.94 * ease(Math.max(0.6, ignition + 0.145), 0.77, phase))
  );
}

export function roofFall(phase: number, ignition: number, delay: number) {
  return ease(ignition + 0.09 + delay, ignition + 0.147 + delay, phase);
}

/** A deterministic west-to-east line of ignition, spreading to neighboring quays. */
export function ignitionAt(x: number, z: number) {
  let nearest = Infinity;
  for (const [a, b, phase] of FIRE_SITES) {
    nearest = Math.min(nearest, phase + Math.hypot(x - a, z - b) * 0.00068);
  }
  return Math.min(0.49, nearest);
}

/** Headline stages for diagnostics and book-grounded animation tests. */
export function disasterState(phase: number) {
  return {
    burning: FIRE_SITES.map(([, , ignition]) => fireAt(phase, ignition)),
    bridgeCut: true,
    retreat: ease(0.2, 0.69, phase),
    fall: ease(FALL_START, FALL_END, phase),
    wake: ease(0.602, 0.627, phase) * (1 - ease(0.677, 0.76, phase)),
  };
}
