import { clamp, mix } from './timing';

type Point = readonly [number, number, number];
interface Shot {
  position: Point;
  target: Point;
  fov: number;
}
interface Key {
  at: number;
  wide: Shot;
  tall: Shot;
}
const key = (at: number, p: Point, t: Point, f: number, pp: Point, tt: Point, pf: number): Key => ({
  at,
  wide: { position: p, target: t, fov: f },
  tall: { position: pp, target: tt, fov: pf },
});

// Lift the eye above the quays as the fire crosses the town, then draw back
// over the lake so the old site is visibly reduced to stumps and flotsam.
const KEYS = [
  key(0.18, [279, 108, 325], [0, 25, -22], 43, [250, 194, 535], [0, 18, -25], 59),
  key(0.27, [238, 91, 280], [-12, 30, -36], 45, [235, 158, 480], [-10, 22, -25], 60),
  key(0.35, [210, 102, 255], [-20, 31, -20], 44, [225, 166, 465], [-7, 30, -12], 60),
  key(0.397, [177, 93, 207], [58, 28, 9], 43, [185, 143, 355], [36, 26, 9], 57),
  key(0.427, [159, 94, 209], [38, 24, 28], 42, [173, 140, 342], [36, 24, 27], 57),
  key(0.44, [211, 133, 268], [2, 13, 0], 46, [193, 193, 490], [0, 13, 0], 60),
  key(0.54, [249, 140, 302], [20, 10, 10], 44, [229, 208, 510], [21, 13, 10], 60),
  key(0.61, [261, 145, 330], [38, 9, 20], 46, [245, 224, 545], [36, 14, 20], 61),
  key(0.69, [272, 148, 310], [0, 7, 0], 45, [238, 199, 482], [0, 10, 0], 61),
  key(0.76, [236, 126, 276], [0, 4, 0], 43, [215, 179, 435], [0, 5, 0], 58),
  key(0.8, [388, 213, 405], [0, 0, 0], 48, [300, 265, 620], [0, 5, 0], 62),
] as const;

export function smaugShot(phase: number, aspect: number): Shot {
  let i = 0;
  while (i < KEYS.length - 2 && phase > KEYS[i + 1].at) i++;
  const a = KEYS[i],
    b = KEYS[i + 1];
  const u = clamp((phase - a.at) / (b.at - a.at));
  const t = u * u * (3 - 2 * u);
  const p = clamp((1.6 - aspect) / 1.05);
  const portrait = p * p * (3 - 2 * p);
  const component = (field: 'position' | 'target') =>
    [0, 1, 2].map((j) =>
      mix(
        mix(a.wide[field][j], b.wide[field][j], t),
        mix(a.tall[field][j], b.tall[field][j], t),
        portrait,
      ),
    ) as [number, number, number];
  return {
    position: component('position'),
    target: component('target'),
    fov: mix(mix(a.wide.fov, b.wide.fov, t), mix(a.tall.fov, b.tall.fov, t), portrait),
  };
}
