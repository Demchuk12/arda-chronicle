/** Local artistic reconstruction at the northern gates, independent of the atlas coordinates. */
export interface WrathShot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}

interface CameraKey extends WrathShot {
  at: number;
  portraitPosition: WrathShot['position'];
  portraitTarget: WrathShot['target'];
  portraitFov: number;
}

const key = (
  at: number,
  position: WrathShot['position'],
  target: WrathShot['target'],
  fov: number,
  portraitPosition: WrathShot['position'],
  portraitTarget: WrathShot['target'],
  portraitFov: number,
): CameraKey => ({ at, position, target, fov, portraitPosition, portraitTarget, portraitFov });

// Establish all three peaks over the gate as one oppressive mass. Descend
// toward the plain before the first peak fails; the slow arc reveals depth
// between the crags while the silhouette breaks downward. Raise the eye over
// the rubble and recede before the cloud returns us to the continental map.
// This is a distant reconstruction, not a combatant's viewpoint.
const SHOTS: readonly CameraKey[] = [
  key(0.18, [250, 270, 1200], [0, 193, -88], 48, [165, 300, 1700], [20, 153, -75], 64),
  key(0.24, [235, 225, 1060], [0, 198, -100], 49, [160, 265, 1580], [30, 147, -80], 64),
  key(0.31, [208, 150, 830], [0, 203, -100], 48, [146, 218, 1430], [35, 143, -80], 65),
  key(0.37, [218, 132, 745], [-18, 190, -95], 49, [148, 194, 1370], [38, 137, -70], 66),
  key(0.43, [165, 135, 650], [28, 141, -58], 46, [170, 200, 1380], [40, 122, -70], 66),
  key(0.49, [135, 125, 545], [32, 106, -30], 45, [155, 190, 1190], [38, 91, -45], 66),
  key(0.55, [220, 205, 765], [14, 92, -80], 49, [195, 245, 1300], [9, 76, -70], 64),
  key(0.6, [215, 286, 1000], [0, 82, -105], 52, [188, 325, 1530], [0, 64, -85], 64),
  key(0.68, [220, 360, 1320], [0, 75, -110], 54, [180, 408, 1850], [0, 60, -90], 65),
];

const clamp = (p: number) => Math.max(0, Math.min(1, p));

/** Monotone cubic interpolation supplies continuous velocity through the authored poses. */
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

export function wrathShot(phase: number, aspect: number): WrathShot {
  const p = clamp((1.52 - aspect) / 1.02);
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
      // The new irregular shoulders have less regular silhouettes. Keep
      // both outer buttresses inside the compact portrait composition.
      at((shot) => shot.portraitFov) + 1.5,
    ),
  };
}
