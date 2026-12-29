/** The Hobbit 17–18; these are authored poses, not a clock of the battle. */
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (a: number, b: number, p: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = 2 * Math.PI;
export const GATE = [52, -555] as const;
export const RAVENHILL = [-285, -83] as const;
export const EAST_SPUR = [320, -135] as const;
export const DALE = [18, 5] as const;
export const SUMMIT = [44, -1180] as const;

export function random(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export function battleState(phase: number) {
  return {
    advance: ease(0.19, 0.31, phase),
    highAssault: ease(0.3, 0.43, phase) * (1 - ease(0.67, 0.76, phase)),
    sortie: ease(0.43, 0.53, phase),
    sunset: ease(0.37, 0.64, phase),
    eagles: ease(0.55, 0.61, phase),
    beorn: ease(0.62, 0.69, phase),
    retreat: ease(0.675, 0.765, phase),
  };
}
