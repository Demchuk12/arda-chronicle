import type { Forest, MountainRange, Point } from '@entities/atlas';

const r = (n: number) => Math.round(n * 10) / 10;

function along(points: readonly Point[], step: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
  }
  out.push(points[points.length - 1]);
  return out;
}

/** A broken ridgeline with tapering cuts on the leeward slope. */
function peak(x: number, y: number, s: number): string {
  const point = (dx: number, dy: number) => r(x + dx * s) + ' ' + r(y + dy * s);
  const ridge = [
    point(-1.06, 0.58),
    point(-0.66, 0.14),
    point(-0.49, 0.06),
    point(-0.12, -0.78),
    point(0.12, -0.39),
    point(0.24, -0.42),
    point(0.64, 0.2),
    point(0.97, 0.46),
  ];
  return [
    'M' + ridge.join(' L'),
    'M' + point(-0.12, -0.78) + 'L' + point(-0.09, -0.25) + ' ' + point(0.26, 0.35),
    'M' + point(-0.04, -0.49) + 'L' + point(0.49, 0.34),
    'M' + point(0.23, -0.29) + 'L' + point(0.64, 0.31),
    'M' + point(-0.59, 0.37) + 'L' + point(-0.27, -0.12),
  ].join(' ');
}

/** Peaks along the range's line, slightly irregular but the same on every render. */
export function rangePath({ points, size }: MountainRange): string {
  // An isolated summit belongs on its exact point (including the tiny island Tol Brandir).
  if (points.length === 1) return peak(...points[0], size);
  return along(points, size * 1.9)
    .map(([x, y], i) =>
      peak(x + Math.sin(i * 2.1) * 6, y + Math.cos(i * 1.7) * 6, size + (i % 3) * 3),
    )
    .join(' ');
}

function tree(x: number, y: number): string {
  return `M${x} ${y - 12}l-5 10 2 -1 -5 9 8 -2 7 2 -4 -9 2 1Z m0 7 3 8 m-3 1v7`;
}

function mallorn(x: number, y: number): string {
  return `M${x} ${y - 12}q-7 0 -7 7 0 6 7 7 7 -1 7 -7 0 -7 -7 -7Z M${x} ${y - 1}v11 m0 -6 -4 -4 m4 3 4 -4`;
}

export function forestPath({ id, points }: Forest): string {
  const symbol = id.startsWith('lorien-') ? mallorn : tree;
  return points.map(([x, y]) => symbol(x, y)).join(' ');
}
