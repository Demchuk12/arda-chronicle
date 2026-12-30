import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

type Point = readonly [number, number, number];
type Tint = readonly [number, number, number];
const TAU = Math.PI * 2;

/** Low-cost reusable indexed prototypes, rooted at y=0. Crown whorls,
 * off-axis lobes and fern leaflets improve silhouettes, not instance counts. */
class VegetationGeometry {
  private readonly positions: number[] = [];
  private readonly indices: number[] = [];
  private readonly colors: number[] = [];

  vertex(p: Point, c: Tint) {
    const id = this.positions.length / 3;
    this.positions.push(...p);
    this.colors.push(...c);
    return id;
  }

  triangle(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  ring(vertices: number[], next: number[]) {
    for (let i = 0; i < vertices.length; i++) {
      const j = (i + 1) % vertices.length;
      this.triangle(vertices[i], next[i], vertices[j]);
      this.triangle(vertices[j], next[i], next[j]);
    }
  }

  /** Tapered bark branches, sharing an orthonormal cross-section. */
  branch(start: Point, end: Point, r0: number, r1: number, sides: number) {
    const p0 = new Vector3(...start),
      p1 = new Vector3(...end);
    const axis = p1.clone().sub(p0).normalize();
    const e = new Vector3(0, 0, 1).cross(axis).normalize();
    const f = axis.clone().cross(e);
    const section = (p: Vector3, r: number) => {
      const ids: number[] = [];
      for (let i = 0; i < sides; i++) {
        const a = (i * TAU) / sides;
        const q = p
          .clone()
          .addScaledVector(e, r * Math.cos(a))
          .addScaledVector(f, r * Math.sin(a));
        const shade = 0.84 + 0.14 * Math.sin(a * 2 + 0.4);
        ids.push(this.vertex([q.x, q.y, q.z], [0.39 * shade, 0.28 * shade, 0.19 * shade]));
      }
      return ids;
    };
    // e × f points along the branch. Reverse both rings to match the
    // outward winding of the horizontal crown loops.
    this.ring(section(p0, r0).reverse(), section(p1, r1).reverse());
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingBox();
    return g;
  }
}

function tone(light: number): Tint {
  return [0.82 * light, 0.94 * light, 0.75 * light];
}

/** Irregular lobe: ring radii and poles are warped deterministically.
 * No sphere primitive or alpha foliage card. */
function lobe(
  b: VegetationGeometry,
  center: Point,
  radii: Point,
  segments: number,
  levels: readonly number[],
  seed: number,
  brightness: number,
) {
  const low = b.vertex(
    [center[0] - 0.025, center[1] - radii[1], center[2] + 0.015],
    tone(brightness * 0.68),
  );
  const high = b.vertex(
    [center[0] + 0.035, center[1] + radii[1], center[2] - 0.024],
    tone(brightness * 1.08),
  );
  const rings: number[][] = [];
  for (const y of levels) {
    const ring: number[] = [];
    for (let i = 0; i < segments; i++) {
      const a = (TAU * i) / segments + seed * 0.51 + y * 0.29;
      const radial =
        Math.sqrt(1 - y * y) *
        (1 + 0.13 * Math.sin(a * 3 + seed) + 0.08 * Math.cos(a * 5 - seed + y));
      const x = center[0] + Math.cos(a) * radii[0] * radial + y * 0.035;
      const z = center[2] + Math.sin(a) * radii[2] * radial;
      const height = center[1] + radii[1] * y + 0.035 * Math.sin(a * 2 + seed);
      ring.push(
        b.vertex(
          [x, height, z],
          tone(brightness * (0.87 + 0.11 * y + 0.1 * Math.sin(a * 3 + seed))),
        ),
      );
    }
    rings.push(ring);
  }
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    b.triangle(low, rings[0][i], rings[0][j]);
    b.triangle(high, rings[rings.length - 1][j], rings[rings.length - 1][i]);
  }
  for (let i = 1; i < rings.length; i++) b.ring(rings[i - 1], rings[i]);
}

/** Númenor's woodland: a continuous main crown, two offset lobes and a
 * visible branching trunk. 48 compact / 56 full triangles in one mesh. */
export function clusteredBroadleafGeometry(compact: boolean) {
  const b = new VegetationGeometry();
  b.branch([0, 0, 0], [0.04, 0.62, -0.025], 0.076, 0.027, 3);
  b.branch([0.018, 0.26, -0.01], [-0.29, 0.57, 0.04], 0.035, 0.013, 3);
  lobe(b, [0.025, 0.7, -0.04], [0.45, 0.34, 0.39], compact ? 5 : 6, [-0.34, 0.31], 1.2, 0.94);
  lobe(b, [-0.3, 0.61, 0.06], [0.31, 0.23, 0.28], compact ? 4 : 5, [0], 3.9, 0.88);
  lobe(b, [0.29, 0.7, 0.075], [0.33, 0.25, 0.29], compact ? 4 : 5, [0.04], 7.2, 1.0);
  return b.geometry();
}

/** A continuous taper of asymmetrical branch whorls instead of cones.
 * Used for both the ancestral woodland and later narrow conifers. */
export function whorledTreeGeometry(compact: boolean, ancient: boolean) {
  const b = new VegetationGeometry();
  b.branch([0, 0, 0], [0.025, 0.95, 0], ancient ? 0.071 : 0.052, 0.02, 3);
  const segments = compact ? 4 : 5;
  const profile: readonly (readonly [number, number])[] = compact
    ? [
        [0.35, 0.29],
        [0.47, 0.15],
        [0.59, 0.25],
        [0.7, 0.11],
        [0.81, 0.16],
      ]
    : [
        [0.3, 0.3],
        [0.44, 0.15],
        [0.53, 0.26],
        [0.63, 0.13],
        [0.73, 0.19],
        [0.84, 0.1],
      ];
  const rings: number[][] = [];
  const width = ancient ? 1.15 : 0.9;
  for (let r = 0; r < profile.length; r++) {
    const [y, radius] = profile[r];
    const ring: number[] = [];
    for (let i = 0; i < segments; i++) {
      const a = (TAU * i) / segments + r * 0.59;
      const rad =
        radius * width * (0.78 + 0.24 * Math.sin(a * 3 + r * 2.3) + 0.14 * Math.cos(a * 2 - r));
      const x = rad * Math.cos(a) + y * 0.055,
        z = rad * Math.sin(a) - y * 0.025;
      const yy = y + 0.045 * Math.sin(a * 2 + r * 1.3) - (r % 2 === 0 ? 0.035 : 0);
      ring.push(b.vertex([x, yy, z], tone((0.76 + 0.2 * y) * (0.88 + 0.12 * Math.cos(a * 3 + r)))));
    }
    rings.push(ring);
  }
  const bottom = b.vertex([0, 0.31, 0], tone(0.6)),
    top = b.vertex([0.045, 1.04, -0.025], tone(1.03));
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    b.triangle(bottom, rings[0][i], rings[0][j]);
    b.triangle(top, rings[rings.length - 1][j], rings[rings.length - 1][i]);
  }
  for (let i = 1; i < rings.length; i++) b.ring(rings[i - 1], rings[i]);
  return b.geometry();
}

/** Primitive ferns: connected sweeping midribs and tapering paired
 * leaflets instead of solid folded fans. No flowering/palm forms. */
export function archedFernGeometry(compact: boolean, tall: boolean) {
  const b = new VegetationGeometry();
  const root = tall ? 0.73 : 0.04;
  if (tall) b.branch([0, 0, 0], [0.008, root, 0], 0.055, 0.025, 5);
  const fronds = tall ? (compact ? 6 : 7) : compact ? 5 : 6;
  const pairs = tall ? 3 : 2;
  for (let i = 0; i < fronds; i++) {
    const a = (i * TAU) / fronds + 0.14 * Math.sin(i * 8.3);
    const dx = Math.cos(a),
      dz = Math.sin(a),
      ux = -dz,
      uz = dx;
    const span = (tall ? 0.49 : 0.55) * (0.84 + 0.18 * Math.cos(i * 4.3));
    const arc = (t: number) =>
      root + Math.sin(t * Math.PI * 0.86) * (tall ? 0.3 : 0.43) - t * (tall ? 0.11 : 0.03);
    // Every leaflet base lies on the same two-segment midrib.
    const arch = (t: number) =>
      t < 0.54
        ? arc(0) + ((arc(0.54) - arc(0)) * t) / 0.54
        : arc(0.54) + ((arc(1) - arc(0.54)) * (t - 0.54)) / 0.46;
    const point = (t: number, side = 0): Point => [
      dx * span * t + ux * side,
      arch(t),
      dz * span * t + uz * side,
    ];
    const base = b.vertex(point(0), tone(0.76)),
      tip = b.vertex(point(1), tone(0.92));
    const ml = b.vertex(point(0.54, 0.018), tone(0.88)),
      mr = b.vertex(point(0.54, -0.018), tone(0.84));
    b.triangle(base, ml, mr);
    b.triangle(ml, tip, mr);
    for (let k = 0; k < pairs; k++) {
      const t = 0.21 + k * (0.68 / pairs),
        leaf = span * 0.36 * (1 - 0.69 * t);
      for (const sign of [-1, 1]) {
        const start = b.vertex(point(t - 0.105), tone(0.84)),
          stop = b.vertex(point(t + 0.17), tone(0.94));
        const crown = point(t + 0.075, sign * leaf);
        const leafTip = b.vertex([crown[0], crown[1] - 0.042, crown[2]], tone(0.96));
        if (sign > 0) b.triangle(start, leafTip, stop);
        else b.triangle(start, stop, leafTip);
      }
    }
  }
  return b.geometry();
}
