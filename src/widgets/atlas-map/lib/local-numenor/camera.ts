/** Shot coordinates belong to the detailed local stage, not to the atlas projection. */
export interface NumenorShot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}

interface Keyframe extends NumenorShot {
  at: number;
  portraitPosition: NumenorShot['position'];
  portraitTarget: NumenorShot['target'];
  portraitFov: number;
}

const key = (
  at: number,
  position: NumenorShot['position'],
  target: NumenorShot['target'],
  fov: number,
  portraitPosition: NumenorShot['position'],
  portraitTarget: NumenorShot['target'],
  portraitFov: number,
): Keyframe => ({ at, position, target, fov, portraitPosition, portraitTarget, portraitFov });

// An unbroken sweep from the southeast. The wide view establishes the western
// surge and the distinctive island silhouette; the nearer pass follows the
// flooding capital and then climbs beside the eastern harbour. Start the
// retreat while the lowlands are still sinking, so the distant ridge and
// coastline remain in view during the regional inundation, not just afterwards.
// Finish over the ocean before the atlas returns through the cloud.
// The island is physically sinking in the stage, not shrinking away with the camera.
const SHOTS: readonly Keyframe[] = [
  key(0.18, [760, 760, 1330], [-60, 38, 0], 50, [950, 870, 1950], [-25, 10, 0], 70),
  key(0.24, [740, 640, 1210], [-52, 40, 0], 48, [915, 780, 1800], [-18, 8, 0], 70),
  key(0.32, [600, 390, 805], [20, 40, 0], 46, [765, 475, 1150], [25, 20, 0], 60),
  key(0.375, [505, 215, 515], [130, 45, -15], 40, [570, 255, 740], [135, 25, -15], 54),
  key(0.43, [430, 148, 335], [183, 47, -20], 40, [480, 165, 435], [190, 28, -20], 52),
  key(0.48, [510, 205, 450], [185, 35, -5], 42, [615, 245, 645], [170, 18, 0], 56),
  key(0.55, [720, 315, 760], [235, 26, 25], 41, [880, 340, 1075], [315, 8, 20], 58),
  key(0.585, [830, 420, 970], [200, 20, 23], 44, [975, 455, 1310], [235, 8, 22], 61),
  key(0.64, [940, 520, 1120], [80, 18, 10], 47, [1050, 550, 1460], [65, 8, 10], 63),
  key(0.71, [1020, 625, 1230], [15, 18, 0], 49, [1100, 630, 1500], [0, 5, 0], 65),
  key(0.84, [1110, 710, 1340], [0, 8, 0], 51, [1150, 745, 1540], [0, 0, 0], 67),
];

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** A monotone cubic interpolant avoids both oscillation and repeated braking. */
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

export function numenorShot(phase: number, aspect: number): NumenorShot {
  const x = clamp((1.2 - aspect) / 0.7);
  const weight = x * x * (3 - 2 * x);
  const mix = (a: number, b: number) => a + (b - a) * weight;
  const along = (selector: (shot: Keyframe) => number) => curve(phase, selector);
  const tuple = (
    property: 'position' | 'target',
    portrait: 'portraitPosition' | 'portraitTarget',
  ) =>
    [0, 1, 2].map((i) =>
      mix(
        along((shot) => shot[property][i]),
        along((shot) => shot[portrait][i]),
      ),
    ) as [number, number, number];
  const target = tuple('target', 'portraitTarget');
  // On narrow screens the offshore Faithful fleet was outside the right
  // edge at the final wave. Follow it modestly after the harbour shot while
  // retaining the central ridge and the original desktop compositions.
  const focusEase = (a: number, b: number) => {
    const t = clamp((phase - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const fleetFocus = weight * focusEase(0.58, 0.635) * (1 - focusEase(0.8, 0.84));
  target[0] += 205 * fleetFocus + 70 * weight * focusEase(0.69, 0.74) * (1 - focusEase(0.8, 0.84));
  target[2] += 32 * fleetFocus;
  return {
    position: tuple('position', 'portraitPosition'),
    target,
    fov: mix(
      along((shot) => shot.fov),
      along((shot) => shot.portraitFov),
    ),
  };
}
