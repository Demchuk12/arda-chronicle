import { LAMP_SITE_X, lampSiteAt } from './timing';

/** Local-stage reconstruction, not a geographic measurement of the Lamps. */
export interface LampsShot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}

interface Keyframe extends LampsShot {
  at: number;
  portraitPosition: LampsShot['position'];
  portraitTarget: LampsShot['target'];
  portraitFov: number;
}

const key = (
  at: number,
  position: LampsShot['position'],
  target: LampsShot['target'],
  fov: number,
  portraitPosition: LampsShot['position'],
  portraitTarget: LampsShot['target'],
  portraitFov: number,
): Keyframe => ({ at, position, target, fov, portraitPosition, portraitTarget, portraitFov });

// Each site has its own camera path in local coordinates. We never interpolate
// between their remote locations; the shared fully opaque ash cut is the only
// edit. The north is approached from a colder, western shoulder, the south
// from the opposite side, with the bowl falling into the open plain.
const NORTH: readonly Keyframe[] = [
  key(0.18, [-175, 179, 1060], [0, 222, 0], 48, [-135, 201, 1070], [0, 186, 0], 49),
  key(0.24, [-148, 128, 900], [6, 242, 0], 47, [-114, 155, 955], [0, 200, 0], 50),
  key(0.29, [-111, 104, 830], [18, 239, 0], 48, [-85, 143, 930], [5, 194, 0], 51),
  key(0.33, [-44, 119, 845], [105, 214, 0], 49, [-12, 150, 970], [98, 178, 0], 55),
  key(0.36, [15, 153, 860], [187, 164, 2], 49, [58, 195, 1050], [172, 130, 3], 64),
  key(0.39, [85, 230, 930], [234, 82, 5], 50, [136, 275, 1160], [240, 70, 5], 67),
  key(0.42, [141, 305, 1040], [244, 36, -30], 52, [181, 335, 1280], [255, 34, -30], 67),
  key(0.47, [155, 425, 1240], [248, 17, -95], 54, [205, 460, 1430], [255, 10, -95], 68),
];

const SOUTH: readonly Keyframe[] = [
  key(0.47, [204, 172, 1060], [0, 233, 0], 48, [148, 201, 1080], [0, 184, 0], 50),
  key(0.51, [166, 130, 910], [-4, 239, 0], 47, [115, 157, 965], [0, 197, 0], 50),
  key(0.53, [135, 110, 845], [-14, 244, 0], 48, [90, 145, 940], [-5, 197, 0], 51),
  key(0.57, [80, 112, 830], [-77, 225, 0], 49, [40, 153, 960], [-63, 185, 0], 54),
  key(0.61, [11, 153, 840], [-156, 177, -2], 49, [-18, 190, 1045], [-153, 142, -2], 62),
  key(0.65, [-64, 230, 930], [-225, 90, -10], 50, [-96, 265, 1150], [-235, 74, -10], 66),
  key(0.68, [-130, 310, 1050], [-246, 42, -42], 52, [-159, 340, 1280], [-250, 40, -42], 67),
  key(0.72, [-154, 405, 1190], [-244, 22, -80], 54, [-184, 445, 1430], [-242, 24, -80], 67),
  key(0.8, [-175, 580, 1510], [-230, -12, -135], 55, [-200, 620, 1740], [-224, -10, -135], 67),
];

const clamp = (p: number) => Math.max(0, Math.min(1, p));

/** Monotone cubic through the site's own poses, never through the inter-site cut. */
function curve(path: readonly Keyframe[], phase: number, value: (shot: Keyframe) => number) {
  const values = path.map(value);
  const slope = (i: number) => (values[i + 1] - values[i]) / (path[i + 1].at - path[i].at);
  const tangent = (i: number) => {
    if (i === 0 || i === path.length - 1) return 0;
    const before = slope(i - 1);
    const after = slope(i);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const t = Math.max(path[0].at, Math.min(path[path.length - 1].at, phase));
  let i = 0;
  while (i < path.length - 2 && t > path[i + 1].at) i++;
  const duration = path[i + 1].at - path[i].at;
  const u = (t - path[i].at) / duration;
  const v = 1 - u;
  return (
    values[i] * v * v * (1 + 2 * u) +
    values[i + 1] * u * u * (3 - 2 * u) +
    duration * (tangent(i) * u * v * v - tangent(i + 1) * u * u * v)
  );
}

export function lampsShot(phase: number, aspect: number): LampsShot {
  const site = lampSiteAt(phase);
  const path = site === 0 ? NORTH : SOUTH;
  const p = clamp((1.4 - aspect) / 0.9);
  const portrait = p * p * (3 - 2 * p);
  const mix = (a: number, b: number) => a + (b - a) * portrait;
  const at = (selector: (shot: Keyframe) => number) => curve(path, phase, selector);
  const tuple = (property: 'position' | 'target', tall: 'portraitPosition' | 'portraitTarget') =>
    [0, 1, 2].map(
      (i) =>
        mix(
          at((shot) => shot[property][i]),
          at((shot) => shot[tall][i]),
        ) + (i === 0 ? LAMP_SITE_X[site] : 0),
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
