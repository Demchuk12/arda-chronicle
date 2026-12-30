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
// A wide valley reveal, close enough to see moving ranks, then the western sky
// and final retreat. Narrow screens have their own axial compositions.
const KEYS = [
  key(0.19, [555, 425, 1020], [0, 218, -495], 44, [210, 490, 1170], [0, 210, -420], 57),
  key(0.24, [425, 92, 450], [25, 22, 180], 47, [280, 115, 530], [48, 25, 177], 58),
  key(0.28, [380, 64, 365], [5, 23, 165], 48, [255, 92, 435], [55, 18, 165], 59),
  key(0.4, [326, 73, 240], [-50, 49, -5], 47, [225, 100, 330], [25, 46, -20], 60),
  key(0.46, [210, 100, -70], [65, 55, -310], 46, [155, 116, 60], [50, 55, -290], 59),
  key(0.52, [147, 43, -328], [68, 28, -480], 46, [132, 55, -270], [68, 25, -457], 58),
  // The narrow composition looks west over Ravenhill as the flock arrives.
  // Keep the wide shot and all other authored camera stations intact.
  key(0.56, [195, 84, -136], [-22, 110, -358], 50, [120, 140, 120], [-580, 185, -390], 63),
  key(0.63, [90, 130, -25], [-275, 165, -312], 52, [45, 145, 65], [-230, 145, -302], 62),
  key(0.7, [197, 37, 135], [118, 17, -15], 46, [145, 62, 197], [116, 18, -8], 57),
  key(0.76, [455, 255, 870], [10, 130, -250], 43, [100, 350, 945], [0, 110, -215], 59),
  key(0.8, [580, 405, 1015], [0, 190, -405], 48, [180, 465, 1160], [0, 190, -410], 60),
] as const;
export function fiveArmiesShot(phase: number, aspect: number): Shot {
  let i = 0;
  while (i < KEYS.length - 2 && phase > KEYS[i + 1].at) i++;
  const a = KEYS[i],
    b = KEYS[i + 1],
    u = clamp((phase - a.at) / (b.at - a.at)),
    t = u * u * (3 - 2 * u),
    p = clamp((1.6 - aspect) / 1.05),
    q = p * p * (3 - 2 * p);
  const component = (f: 'position' | 'target') =>
    [0, 1, 2].map((j) =>
      mix(mix(a.wide[f][j], b.wide[f][j], t), mix(a.tall[f][j], b.tall[f][j], t), q),
    ) as [number, number, number];
  return {
    position: component('position'),
    target: component('target'),
    fov: mix(mix(a.wide.fov, b.wide.fov, t), mix(a.tall.fov, b.tall.fov, t), q),
  };
}
