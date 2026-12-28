/** Local artistic reconstruction of Ezellohar, independent of the atlas coordinates. */
export interface ValinorShot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}

interface CameraKey extends ValinorShot {
  at: number;
  portraitPosition: ValinorShot['position'];
  portraitTarget: ValinorShot['target'];
  portraitFov: number;
}

const key = (
  at: number,
  position: ValinorShot['position'],
  target: ValinorShot['target'],
  fov: number,
  portraitPosition: ValinorShot['position'],
  portraitTarget: ValinorShot['target'],
  portraitFov: number,
): CameraKey => ({ at, position, target, fov, portraitPosition, portraitTarget, portraitFov });

// Begin as a quiet, wide portrait of the living pair. Drift forward and lower
// to the wounded roots/branches without losing either crown, then draw back
// with both extinguished silhouettes still side by side. No camera shock:
// grief is expressed by what changes in the scene, not by a spinning camera.
const SHOTS: readonly CameraKey[] = [
  key(0.18, [-149, 101, 445], [35, 113, -8], 51, [-110, 145, 850], [15, 92, 0], 65),
  key(0.24, [-135, 90, 390], [30, 114, -5], 53, [-102, 136, 815], [15, 90, 0], 66),
  key(0.32, [-112, 76, 337], [18, 118, 0], 54, [-95, 108, 752], [16, 88, 0], 68),
  key(0.4, [-93, 65, 298], [8, 122, 0], 56, [-78, 87, 710], [18, 83, 0], 70),
  key(0.48, [-57, 62, 289], [7, 120, 0], 56, [-43, 86, 700], [18, 81, 0], 70),
  key(0.56, [-24, 78, 340], [10, 112, 0], 54, [-6, 100, 730], [18, 78, 0], 69),
  key(0.65, [12, 106, 460], [13, 100, -5], 50, [12, 126, 785], [15, 75, 0], 67),
  key(0.76, [32, 145, 650], [22, 91, -14], 47, [18, 155, 865], [15, 76, 0], 66),
  key(0.84, [35, 178, 735], [24, 90, -18], 49, [20, 182, 940], [15, 77, 0], 66),
];

const clamp = (t: number) => Math.max(0, Math.min(1, t));

/** Monotone cubic through each component, keeping continuous motion and avoiding overshoot. */
function curve(phase: number, value: (shot: CameraKey) => number): number {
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

export function valinorShot(phase: number, aspect: number): ValinorShot {
  const p = clamp((1.6 - aspect) / 1.1);
  const portrait = p * p * (3 - 2 * p);
  const mix = (a: number, b: number) => a + (b - a) * portrait;
  const at = (selector: (shot: CameraKey) => number) => curve(phase, selector);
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
