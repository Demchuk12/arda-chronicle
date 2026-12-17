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

/** A peak with three hachures on its shaded flank. */
function peak(x: number, y: number, s: number): string {
  let d = `M${r(x - s)} ${r(y + s * 0.6)} L${r(x)} ${r(y - s)} L${r(x + s)} ${r(y + s * 0.6)}`;
  for (const t of [0.3, 0.55, 0.8]) {
    d += ` M${r(x + t * s)} ${r(y - s + t * 1.6 * s)} L${r(x + t * s)} ${r(y + s * 0.6)}`;
  }
  return d;
}

/** Peaks along the range's line, slightly irregular but the same on every render. */
export function rangePath({ points, size }: MountainRange): string {
  return along(points, size * 1.9)
    .map(([x, y], i) =>
      peak(x + Math.sin(i * 2.1) * 6, y + Math.cos(i * 1.7) * 6, size + (i % 3) * 3),
    )
    .join(' ');
}

function tree(x: number, y: number): string {
  return `M${r(x - 6)} ${r(y - 4)} a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M${r(x)} ${r(y + 2)} L${r(x)} ${r(y + 10)}`;
}

/** Tree stamps on a jittered grid inside the forest's ellipse. */
export function forestPath({ cx, cy, rx, ry }: Forest): string {
  const parts: string[] = [];
  for (let y = cy - ry; y <= cy + ry; y += 26) {
    for (let x = cx - rx; x <= cx + rx; x += 26) {
      const jx = x + Math.sin(x * 0.35 + y) * 6;
      const jy = y + Math.cos(x + y * 0.15) * 6;
      if (((jx - cx) / rx) ** 2 + ((jy - cy) / ry) ** 2 <= 1) parts.push(tree(jx, jy));
    }
  }
  return parts.join(' ');
}
