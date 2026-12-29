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

// A tall display cannot frame two side-by-side trees at meaningful scale with
// a frontal view. Establish their relationship diagonally from the southwest,
// approach the silver tree as the light drains, then recede to the pair in
// silhouette. Valimar and the eastern mountains give the camera real depth.
// Keep both crowns in the frame and both trunks and wounds above the
// caption, including the closest beat.
const PORTRAIT_SHOTS: readonly (ValinorShot & { at: number })[] = [
  { at: 0.18, position: [-475, 128, 404], target: [28, 100, -4], fov: 65 },
  { at: 0.24, position: [-495, 100, 335], target: [20, 100, -6], fov: 67 },
  { at: 0.32, position: [-455, 83, 256], target: [-5, 103, -14], fov: 67 },
  { at: 0.4, position: [-415, 70, 192], target: [-26, 104, -10], fov: 69 },
  { at: 0.48, position: [-395, 64, 180], target: [-30, 102, -10], fov: 71 },
  { at: 0.56, position: [-420, 83, 230], target: [-7, 100, -15], fov: 69 },
  { at: 0.65, position: [-455, 112, 314], target: [10, 98, -13], fov: 67 },
  { at: 0.76, position: [-500, 144, 390], target: [18, 96, 0], fov: 65 },
  { at: 0.84, position: [-545, 174, 490], target: [22, 94, 0], fov: 66 },
];

const clamp = (t: number) => Math.max(0, Math.min(1, t));

/** Monotone cubic through each component, keeping continuous motion and avoiding overshoot. */
function curve<T extends { at: number }>(
  phase: number,
  shots: readonly T[],
  value: (shot: T) => number,
): number {
  const values = shots.map(value);
  const slope = (i: number) => (values[i + 1] - values[i]) / (shots[i + 1].at - shots[i].at);
  const tangent = (i: number) => {
    if (i === 0 || i === shots.length - 1) return 0;
    const before = slope(i - 1);
    const after = slope(i);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const t = Math.max(shots[0].at, Math.min(shots[shots.length - 1].at, phase));
  let i = 0;
  while (i < shots.length - 2 && t > shots[i + 1].at) i++;
  const duration = shots[i + 1].at - shots[i].at;
  const u = (t - shots[i].at) / duration;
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
  const at = (selector: (shot: CameraKey) => number) => curve(phase, SHOTS, selector);
  const tuple = (property: 'position' | 'target', tall: 'portraitPosition' | 'portraitTarget') =>
    [0, 1, 2].map((i) =>
      mix(
        at((shot) => shot[property][i]),
        at((shot) => shot[tall][i]),
      ),
    ) as [number, number, number];
  const wholePair = {
    position: tuple('position', 'portraitPosition'),
    target: tuple('target', 'portraitTarget'),
    fov: mix(
      at((shot) => shot.fov),
      at((shot) => shot.portraitFov),
    ),
  };
  // Preserve the landscape and almost-square framing exactly. Blend toward
  // the diagonal blocking only for portrait displays, without a breakpoint cut.
  const focus = clamp((0.96 - aspect) / 0.31);
  const weight = focus * focus * (3 - 2 * focus);
  if (!weight) return wholePair;
  const portraitTuple = (property: 'position' | 'target') =>
    wholePair[property].map(
      (value, i) =>
        value + weight * (curve(phase, PORTRAIT_SHOTS, (shot) => shot[property][i]) - value),
    ) as [number, number, number];
  const fov =
    wholePair.fov + weight * (curve(phase, PORTRAIT_SHOTS, (shot) => shot.fov) - wholePair.fov);
  // Keep the same horizontal framing on unusually narrow displays rather than
  // cutting the trunks out of the sides of the view.
  const narrowScale = Math.max(1, 390 / 844 / Math.max(aspect, 0.2));
  return {
    position: portraitTuple('position'),
    target: portraitTuple('target'),
    fov: (Math.atan(Math.tan((fov * Math.PI) / 360) * narrowScale) * 360) / Math.PI,
  };
}
