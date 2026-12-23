import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  LatheGeometry,
  Vector2,
  Vector3,
} from 'three';

type Grid = (row: number, column: number) => readonly [x: number, y: number, z: number];

/** A sheet of quads over a grid of points, both shares running from 0 to 1. */
export function sheet(rows: number, columns: number, at: Grid): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let row = 0; row <= rows; row++)
    for (let column = 0; column <= columns; column++) {
      positions.push(...at(row / rows, column / columns));
      uvs.push(column / columns, row / rows);
      if (row === rows || column === columns) continue;
      const here = row * (columns + 1) + column;
      const above = here + columns + 1;
      index.push(here, here + 1, above, here + 1, above + 1, above);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A closed bar along a path: the section is `wide` across the path and `deep` along z. */
export function bar(
  path: (t: number) => readonly [x: number, y: number],
  wide: (t: number) => number,
  deep: (t: number) => number,
  { rows = 48, sides = 24, square = 1 } = {},
): BufferGeometry {
  const step = 0.001;
  const round = (v: number) => Math.sign(v) * Math.abs(v) ** square;
  const geometry = sheet(rows, sides, (t, turn) => {
    const [x, y] = path(t);
    const [ax, ay] = path(Math.min(1, t + step));
    const [bx, by] = path(Math.max(0, t - step));
    const size = Math.hypot(ax - bx, ay - by) || 1;
    const angle = turn * Math.PI * 2;
    const reach = wide(t) * round(Math.cos(angle));
    return [
      x + ((ay - by) / size) * reach,
      y - ((ax - bx) / size) * reach,
      -deep(t) * round(Math.sin(angle)),
    ];
  });
  weld(geometry, rows, sides);
  return geometry;
}

/** The first and the last column of a tube meet, so they must share their light. */
function weld(geometry: BufferGeometry, rows: number, sides: number) {
  const normal = geometry.attributes['normal'];
  const a = new Vector3();
  const b = new Vector3();
  for (let row = 0; row <= rows; row++) {
    const first = row * (sides + 1);
    a.fromBufferAttribute(normal, first).add(b.fromBufferAttribute(normal, first + sides));
    a.normalize();
    normal.setXYZ(first, a.x, a.y, a.z);
    normal.setXYZ(first + sides, a.x, a.y, a.z);
  }
}

export type Spot = readonly [x: number, y: number, z: number];

/** A smooth line through a few points. */
export const line = (...points: readonly Spot[]) =>
  new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));

/** A round body along a line, thick or thin as `radius` says. `flat` presses it along its normal. */
export function hose(
  curve: CatmullRomCurve3,
  radius: (t: number) => number,
  { rows = 80, sides = 20, flat = 1 } = {},
): BufferGeometry {
  const frames = curve.computeFrenetFrames(rows);
  const points = curve.getSpacedPoints(rows);
  const geometry = sheet(rows, sides, (t, turn) => {
    const i = Math.round(t * rows);
    const angle = turn * Math.PI * 2;
    const spot = points[i]
      .clone()
      .addScaledVector(frames.normals[i], Math.cos(angle) * radius(t) * flat)
      .addScaledVector(frames.binormals[i], Math.sin(angle) * radius(t));
    return [spot.x, spot.y, spot.z];
  });
  weld(geometry, rows, sides);
  return geometry;
}

/** A turned body from pairs of radius and height. */
export const turned = (profile: readonly (readonly [number, number])[], sides = 48) =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    sides,
  );
