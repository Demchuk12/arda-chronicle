/** Authored shots for the local reconstruction; distances are stage units, not canonical measurements. */
export interface MordorShot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}

interface ShotKey extends MordorShot {
  phase: number;
  /** Blend the landscape's two landmarks toward the tower-only portrait framing. */
  portraitTargetX: number;
  portraitTargetY: number;
  portraitFov: number;
}

const key = (
  phase: number,
  position: MordorShot['position'],
  target: MordorShot['target'],
  fov: number,
  portraitTargetX: number,
  portraitTargetY: number,
  portraitFov: number,
): ShotKey => ({ phase, position, target, fov, portraitTargetX, portraitTargetY, portraitFov });

// A single measured journey at ridge height. The smoke-covered entry and exit
// belong to the atlas/local crossfade rather than to this camera path.
// Keep the crown in frame as the shaft gives way, then raise the eye to show
// the widening rubble and surrounding plain. No shake or event-time reversal.
const SHOTS: readonly ShotKey[] = [
  key(0.18, [370, 218, 1010], [-170, 154, -72], 52, -10, 118, 58),
  key(0.25, [380, 190, 930], [-110, 157, -40], 48, 0, 119, 56),
  key(0.34, [395, 108, 805], [-55, 169, -4], 43, 0, 132, 56),
  key(0.43, [418, 97, 765], [-42, 166, 0], 42, 0, 128, 55),
  key(0.52, [440, 104, 752], [-38, 151, 5], 42, 0, 117, 55),
  key(0.61, [467, 118, 770], [-35, 124, 10], 44, -5, 86, 56),
  key(0.7, [485, 164, 840], [-58, 91, 4], 48, -20, 62, 58),
  key(0.77, [476, 210, 970], [-125, 68, -50], 53, -30, 44, 58),
  key(0.84, [440, 260, 1090], [-195, 66, -80], 54, -40, 40, 59),
];

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Monotone cubic interpolation keeps movement C1 through waypoints.
 * A sequence of ease-in-out segments would repeatedly brake for no reason.
 */
function curve(t: number, value: (shot: ShotKey) => number): number {
  const values = SHOTS.map(value);
  const slope = (i: number) => (values[i + 1] - values[i]) / (SHOTS[i + 1].phase - SHOTS[i].phase);
  const tangent = (i: number) => {
    if (i === 0 || i === SHOTS.length - 1) return 0;
    const before = slope(i - 1);
    const after = slope(i);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  t = Math.max(SHOTS[0].phase, Math.min(SHOTS[SHOTS.length - 1].phase, t));
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1].phase) i++;
  const length = SHOTS[i + 1].phase - SHOTS[i].phase;
  const u = (t - SHOTS[i].phase) / length;
  const v = 1 - u;
  return (
    values[i] * v * v * (1 + 2 * u) +
    values[i + 1] * u * u * (3 - 2 * u) +
    length * (tangent(i) * u * v * v - tangent(i + 1) * u * u * v)
  );
}

export function mordorShot(phase: number, aspect: number): MordorShot {
  const along = (value: (shot: ShotKey) => number) => curve(phase, value);
  const t = clamp((1.15 - aspect) / 0.65);
  const portrait = t * t * (3 - 2 * t);
  const mix = (a: number, b: number) => a + (b - a) * portrait;
  return {
    position: [
      along((shot) => shot.position[0]),
      along((shot) => shot.position[1]),
      along((shot) => shot.position[2]),
    ],
    target: [
      mix(
        along((shot) => shot.target[0]),
        along((shot) => shot.portraitTargetX),
      ),
      mix(
        along((shot) => shot.target[1]),
        along((shot) => shot.portraitTargetY),
      ),
      along((shot) => shot.target[2]) * (1 - portrait),
    ],
    fov: mix(
      along((shot) => shot.fov),
      along((shot) => shot.portraitFov),
    ),
  };
}
