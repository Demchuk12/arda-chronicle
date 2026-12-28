/** A new local view of the sea and the rising land, not a reversed downfall flight. */
export interface RiseShot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}

interface Keyframe extends RiseShot {
  at: number;
  portraitPosition: RiseShot['position'];
  portraitTarget: RiseShot['target'];
  portraitFov: number;
}

const key = (
  at: number,
  position: RiseShot['position'],
  target: RiseShot['target'],
  fov: number,
  portraitPosition: RiseShot['position'],
  portraitTarget: RiseShot['target'],
  portraitFov: number,
): Keyframe => ({ at, position, target, fov, portraitPosition, portraitTarget, portraitFov });

// The first summit breaks the water in a quiet low-angle western sea shot.
// Then crane over the newly exposed slopes, keeping a little ocean horizon;
// the camera gradually reveals the five capes, not an island scaling up or
// a disaster running backward. No settlements or vessels belong to this scene.
const SHOTS: readonly Keyframe[] = [
  key(0.18, [-290, 79, 450], [0, 12, 0], 43, [-196, 73, 350], [0, 10, 0], 55),
  key(0.24, [-275, 62, 412], [0, 14, 0], 42, [-190, 62, 335], [0, 12, 0], 56),
  key(0.32, [-248, 53, 365], [0, 20, 0], 42, [-185, 57, 325], [0, 19, 0], 56),
  key(0.37, [-288, 73, 410], [0, 30, 0], 44, [-222, 78, 387], [0, 26, 0], 57),
  key(0.43, [-438, 180, 610], [0, 42, 0], 47, [-400, 190, 670], [0, 34, 0], 60),
  key(0.5, [-650, 405, 870], [0, 47, 0], 47, [-685, 440, 1120], [0, 36, 0], 65),
  key(0.58, [-760, 570, 980], [-12, 30, 0], 48, [-895, 675, 1520], [0, 20, 0], 69),
  key(0.66, [-790, 685, 1010], [-15, 18, 0], 49, [-1040, 800, 1710], [0, 12, 0], 70),
  key(0.73, [-825, 750, 1040], [-18, 10, 0], 49, [-1130, 870, 1760], [0, 8, 0], 70),
  key(0.84, [-900, 820, 1120], [-20, 8, 0], 50, [-1240, 955, 1900], [0, 6, 0], 70),
];

const clamp = (p: number) => Math.max(0, Math.min(1, p));

/** Monotone cubic interpolation keeps continuous motion without snapping across the changing sea. */
function curve(phase: number, value: (shot: Keyframe) => number): number {
  const values = SHOTS.map(value);
  const slope = (i: number) => (values[i + 1] - values[i]) / (SHOTS[i + 1].at - SHOTS[i].at);
  const tangent = (i: number) => {
    if (i === 0 || i === SHOTS.length - 1) return 0;
    const before = slope(i - 1);
    const after = slope(i);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const t = Math.max(SHOTS[0].at, Math.min(SHOTS[SHOTS.length - 1].at, phase));
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1].at) i++;
  const duration = SHOTS[i + 1].at - SHOTS[i].at;
  const u = (t - SHOTS[i].at) / duration;
  const v = 1 - u;
  return (
    values[i] * v * v * (1 + 2 * u) +
    values[i + 1] * u * u * (3 - 2 * u) +
    duration * (tangent(i) * u * v * v - tangent(i + 1) * u * u * v)
  );
}

export function riseShot(phase: number, aspect: number): RiseShot {
  const p = clamp((1.35 - aspect) / 0.85);
  const portrait = p * p * (3 - 2 * p);
  const mix = (a: number, b: number) => a + (b - a) * portrait;
  const at = (selector: (shot: Keyframe) => number) => curve(phase, selector);
  const tuple = (property: 'position' | 'target', tall: 'portraitPosition' | 'portraitTarget') =>
    [0, 1, 2].map((i) =>
      mix(
        at((shot) => shot[property][i]),
        at((shot) => shot[tall][i]),
      ),
    ) as [number, number, number];
  return {
    position: tuple('position', 'portraitPosition'),
    target: tuple('target', 'portraitTarget'),
    fov: mix(
      at((shot) => shot.fov),
      at((shot) => shot.portraitFov),
    ),
  };
}
