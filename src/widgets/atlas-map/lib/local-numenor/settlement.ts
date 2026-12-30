import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  Uint8BufferAttribute,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chance } from '@shared/lib';
import {
  applyCinematicSurface,
  createCinematicSurfaceTexture,
  surfaceKind,
} from '../cinematic-surface';

type XYZ = readonly [number, number, number];
type Tone = readonly [number, number, number];
type Ground = (x: number, z: number) => number;
type Water = (x: number, z: number, phase: number, time: number) => number;

const STONE: Tone = [0.37, 0.31, 0.23];
const PALE: Tone = [0.55, 0.48, 0.36];
const GOLD: Tone = [0.42, 0.24, 0.056];
const BLUE: Tone = [0.07, 0.15, 0.22];
const TILE: Tone = [0.35, 0.13, 0.055];
const PAVE: Tone = [0.36, 0.31, 0.23];
const VOID: Tone = [0.054, 0.045, 0.038];
const WOOD: Tone = [0.22, 0.115, 0.052];
const DARKWOOD: Tone = [0.105, 0.054, 0.028];
const SILVER: Tone = [0.13, 0.14, 0.15];
const IVORY: Tone = [0.82, 0.76, 0.61];

function ease(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function box(at: XYZ, w: number, h: number, d: number, turn = 0) {
  return new BoxGeometry(w, h, d).rotateY(turn).translate(...at);
}

function cylinder(x: number, y: number, z: number, h: number, r: number, top = r, sides = 10) {
  return new CylinderGeometry(top, r, h, sides).translate(x, y + h / 2, z);
}

function beam(a: XYZ, b: XYZ, r: number, sides = 5) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const delta = end.clone().sub(start);
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.clone().normalize());
  return new CylinderGeometry(r, r, delta.length(), sides)
    .applyQuaternion(turn)
    .translate(...start.lerp(end, 0.5).toArray());
}

function meshGeometry(vertices: number[][], faces: number[]) {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      faces.flatMap((i) => vertices[i]),
      3,
    ),
  );
  g.computeVertexNormals();
  return g;
}

/** Low-pitched roof with actual triangular gables or hipped ends and overhanging eaves. */
function roof(
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  turn: number,
  hip = 0.35,
) {
  const a = w / 2 + 0.45;
  const b = d / 2 + 0.45;
  const ridge = a * (1 - hip);
  const vertices = [
    [-a, 0, -b],
    [a, 0, -b],
    [a, 0, b],
    [-a, 0, b],
    [-ridge, h, 0],
    [ridge, h, 0],
  ];
  const faces = [0, 4, 5, 0, 5, 1, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2, 0, 1, 2, 0, 2, 3];
  return meshGeometry(vertices, faces).rotateY(turn).translate(x, y, z);
}

class Masonry {
  private parts: BufferGeometry[] = [];
  constructor(private readonly rng: () => number) {}
  add(original: BufferGeometry, color: Tone, variation = 0.1) {
    const g = original.index ? original.toNonIndexed() : original;
    if (g !== original) original.dispose();
    g.deleteAttribute('uv');
    const n = g.getAttribute('position').count;
    const tint = 1 + (this.rng() - 0.5) * variation;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      colors[i * 3] = color[0] * tint;
      colors[i * 3 + 1] = color[1] * tint;
      colors[i * 3 + 2] = color[2] * tint;
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    // A byte per vertex keeps each original material type explicit after merging.
    const kind =
      color === TILE || color === BLUE
        ? surfaceKind.tile
        : color === GOLD || color === SILVER
          ? surfaceKind.metal
          : color === WOOD || color === DARKWOOD
            ? surfaceKind.timber
            : color === IVORY
              ? surfaceKind.canvas
              : color === VOID || color[1] > color[0]
                ? surfaceKind.plain
                : surfaceKind.stone;
    g.setAttribute('surfaceKind', new Uint8BufferAttribute(new Uint8Array(n).fill(kind), 1));
    this.parts.push(g);
  }
  finish(material: MeshStandardMaterial, parent: Group, name: string) {
    if (!this.parts.length) return;
    const geometry = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

function house(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  turn: number,
  color: Tone,
  compact: boolean,
  roofTone: Tone,
) {
  m.add(box([x, y + h / 2, z], w, h, d, turn), color);
  m.add(roof(x, y + h, z, w, d, d * 0.29, turn, 0.35), roofTone);
  m.add(box([x, y + h - 0.15, z], w + 0.25, 0.45, d + 0.25, turn), PALE);
  // Small recessed dark doorways/windows and raised stone frames give the
  // dense wards a credible human scale, even in the wide island shot.
  const point = (a: number, b: number, height: number): XYZ => [
    x + a * Math.cos(turn) + b * Math.sin(turn),
    y + height,
    z - a * Math.sin(turn) + b * Math.cos(turn),
  ];
  for (const side of [-1, 1]) {
    const edge = side * (d / 2 + 0.065);
    m.add(box(point(0, edge, 1.17), 1.06, 2.3, 0.15, turn), VOID);
    for (const u of [-0.3, 0.3]) {
      m.add(box(point(w * u, edge, h * 0.64), 0.72, 1.1, 0.14, turn), VOID);
      if (!compact) m.add(box(point(w * u, edge, h * 0.64 - 0.68), 1.1, 0.25, 0.4, turn), PALE);
    }
  }
  if (!compact) {
    for (const side of [-1, 1]) {
      m.add(box(point(side * (w / 2 + 0.05), 0, h * 0.69), 0.15, 0.95, 1.0, turn), VOID);
    }
  }
}

/** The five authored terraces remain fixed. Their neighbourhood plans are
 * artistic reconstructions, not assertions about historical street layout. */
export const ARMENELOS_TERRACES = [
  [219, 247, 38],
  [193, 219, 44],
  [168, 193, 40],
  [143, 168, 34],
  [115, 143, 27],
] as const;

export interface ArmenelosPlot {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  side: -1 | 1;
  type: 'house' | 'hall' | 'court';
  roof: 'tile' | 'slate';
  hip: number;
  pitch: number;
  pale: boolean;
}

/** The same inhabited footprint in compact and desktop versions. Individual
 * plots keep the processional avenue open, leave lanes between overhanging
 * roofs, and reserve a courtyard and a larger hall in lower wards. */
export function armenelosWardPlots(terrace: number): ArmenelosPlot[] {
  if (terrace < 0 || terrace > 2) return [];
  const [west, east, width] = ARMENELOS_TERRACES[terrace];
  const xCell = (east - west - 6) / 3;
  const zCell = (width - 12.5) / 4;
  const random = chance(28319 + terrace * 9);
  const plots: ArmenelosPlot[] = [];
  for (const side of [-1, 1] as const) {
    if (terrace === 2 && side === 1) continue; // Temple precinct untouched.
    for (let ix = 0; ix < 3; ix++) {
      for (let j = 0; j < 4; j++) {
        const hallRow = terrace === 1 ? 1 : 3;
        const hall = ix === 0 && j === hallRow && (terrace + side) % 2 !== 0;
        if (ix === 1 && j === hallRow && (terrace + side) % 2 !== 0) continue;
        const court = j === 0 && ix === (terrace === 0 ? 2 : 1);
        const span = hall ? 2 : 1;
        const w = xCell * span - 1.65 - random() * 0.36;
        const d = zCell - 1.65 - random() * 0.3;
        const x = west + 3 + xCell * (ix + span / 2) + (random() - 0.5) * 0.17;
        const z = -20 + side * (9.5 + zCell * (j + 0.5));
        const height = hall
          ? 7.3 + random() * 1.2
          : (j === 0 ? 6.4 : 4.1) + random() * (terrace === 0 ? 2.3 : 3.4);
        plots.push({
          x,
          z,
          width: w,
          depth: d,
          height,
          side,
          type: hall ? 'hall' : court ? 'court' : 'house',
          roof: random() < 0.28 ? 'slate' : 'tile',
          hip: hall ? 0.08 : 0.2 + random() * 0.58,
          pitch: 0.26 + random() * 0.2,
          pale: random() > 0.33,
        });
      }
    }
  }
  return plots;
}

/** Irregular working suburbs outside the walled platforms, within the
 * originally cleared capital footprint. Their lane bends around the hill
 * and meets the eastern road; the historic Temple and citadel stay put. */
export function armenelosApproachPlots(): ArmenelosPlot[] {
  const random = chance(3319007),
    plots: ArmenelosPlot[] = [];
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 7; i++) {
      const x = 186 + i * 9 + (random() - 0.5) * 0.65;
      const z = side === 1 ? [38, 43, 37, 44.5, 39, 43.5, 37.5][i] : -76 + (i % 3) * 0.8;
      const hall = i === (side === 1 ? 3 : 5);
      plots.push({
        x,
        z,
        width: 6.1 + random() * 1.4,
        depth: 5.1 + random() * 0.9,
        height: hall ? 6.5 : 3.4 + random() * 2.7,
        side,
        type: hall ? 'hall' : 'house',
        roof: random() < 0.18 ? 'slate' : 'tile',
        hip: hall ? 0.04 : 0.28 + random() * 0.42,
        pitch: 0.27 + random() * 0.2,
        pale: random() < 0.36,
      });
    }
  }
  return plots;
}

/** A dark reveal at the wall plane costs two triangles rather than a box
 * for each tiny window. Framing and eaves retain real depth. */
function wardReveal(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  side: -1 | 1,
) {
  const vertices = [
    [x - width / 2, y, z],
    [x + width / 2, y, z],
    [x + width / 2, y + height, z],
    [x - width / 2, y + height, z],
  ];
  m.add(meshGeometry(vertices, side === 1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]), VOID, 0.03);
}

function wardBuilding(m: Masonry, plot: ArmenelosPlot, y: number, compact: boolean) {
  const { x, z, width: w, depth: d, height: h, side, type } = plot;
  if (type === 'court') {
    m.add(box([x, y + 0.09, z], w, 0.18, d), PALE);
    m.add(box([x - w * 0.27, y + 0.31, z + d * 0.24], w * 0.31, 0.44, d * 0.26), STONE);
    return;
  }
  const hall = type === 'hall';
  m.add(box([x, y + h / 2, z], w, h, d), plot.pale ? PALE : STONE);
  m.add(
    roof(x, y + h, z, w, d, Math.min(d, w) * plot.pitch, 0, plot.hip),
    plot.roof === 'tile' ? TILE : BLUE,
  );
  m.add(box([x, y + h - 0.13, z], w + 0.16, 0.3, d + 0.16), PALE);
  for (const facing of [-1, 1] as const) {
    const edge = z + facing * (d / 2 + 0.024);
    wardReveal(m, x, y + 0.06, edge, Math.min(1.06, w * 0.27), Math.min(2.2, h * 0.43), facing);
    const twoStoreys = h > 6.0,
      width = Math.min(0.75, w * 0.18);
    for (const u of [-0.29, 0.29]) {
      if (twoStoreys) wardReveal(m, x + w * u, y + 1.05, edge, width, 1.18, facing);
      wardReveal(
        m,
        x + w * u,
        y + h * (twoStoreys ? 0.64 : 0.51),
        edge,
        width,
        hall ? 1.56 : 1.13,
        facing,
      );
      if (!compact)
        m.add(
          box(
            [x + w * u, y + h * (twoStoreys ? 0.64 : 0.51) - 0.09, edge],
            width + 0.15,
            0.17,
            0.31,
          ),
          PALE,
        );
    }
    if (hall) wardReveal(m, x, y + h * 0.65, edge, 1, 1.6, facing);
  }
  if (hall) {
    const porticoZ = z - side * (d / 2 - 0.12);
    m.add(box([x, y + 3.75, porticoZ], w + 0.3, 0.44, 0.9), PALE);
    for (const u of [-0.4, -0.13, 0.13, 0.4])
      m.add(box([x + w * u, y + 1.85, porticoZ], 0.35, 3.7, 0.38), PALE);
  }
}

/** Modest square watch bastions leave the gate and historic towers
 * recognisably taller, replacing the repeated golden round towers. */
function wardBastion(m: Masonry, x: number, y: number, z: number, h: number, roofed: boolean) {
  const w = 3.9;
  m.add(box([x, y + h / 2, z], w, h, w), STONE);
  m.add(box([x, y + 0.48, z], w + 0.5, 0.96, w + 0.5), PALE);
  m.add(box([x, y + h - 0.2, z], w + 0.55, 0.55, w + 0.55), PALE);
  if (roofed) m.add(roof(x, y + h + 0.08, z, w, w, 1.45, 0, 0.8), TILE);
  else
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.add(box([x + a * 1.55, y + h + 0.38, z + b * 1.55], 0.86, 0.76, 0.86), PALE);
  for (const side of [-1, 1] as const)
    wardReveal(m, x, y + h * 0.54, z + side * (w / 2 + 0.024), 0.38, 1.35, side);
}

function wallSegment(m: Masonry, a: XYZ, b: XYZ, h: number, depth: number, crenel: boolean) {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const length = Math.hypot(dx, dz);
  const turn = -Math.atan2(dz, dx);
  m.add(
    box(
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h / 2, (a[2] + b[2]) / 2],
      length + 0.1,
      h,
      depth,
      turn,
    ),
    STONE,
  );
  m.add(
    box(
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h + 0.23, (a[2] + b[2]) / 2],
      length + 0.15,
      0.46,
      depth + 0.38,
      turn,
    ),
    PALE,
  );
  if (crenel) {
    const n = Math.max(2, Math.floor(length / 2.7));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      m.add(
        box(
          [a[0] + dx * t, a[1] + (b[1] - a[1]) * t + h + 0.76, a[2] + dz * t],
          (length / n) * 0.52,
          0.92,
          depth + 0.15,
          turn,
        ),
        PALE,
      );
    }
  }
}

function tower(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  gold = true,
  compact = false,
) {
  m.add(cylinder(x, y, z, h, r, r * 0.83, 10), STONE);
  m.add(cylinder(x, y + h - 1.0, z, 1.5, r, r * 1.06, 12), PALE);
  for (const t of [0.3, 0.62, 0.85]) {
    const radius = r * (1 - 0.17 * t);
    m.add(cylinder(x, y + h * t, z, 0.5, radius * 1.08, radius * 1.08, 12), PALE);
  }
  m.add(cylinder(x, y + h + 0.52, z, r * 1.58, r * 1.04, 0.08, 10), gold ? GOLD : TILE);
  const rows = compact ? 2 : 3;
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) * Math.PI) / 4;
      const t = 0.25 + (j * 0.52) / rows;
      const radius = r * (1 - t * 0.17) * Math.cos(Math.PI / 10) + 0.12;
      const turn = Math.PI / 2 - a;
      m.add(
        box([x + radius * Math.cos(a), y + h * t, z + radius * Math.sin(a)], 0.8, 1.6, 0.16, turn),
        VOID,
      );
    }
  }
}

/** Two original matching stone sections share the same intact tower outline. */
function fracturedTower(
  lower: Masonry,
  upper: Masonry,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  split: number,
  gold: boolean,
  compact: boolean,
) {
  const radiusAt = (t: number) => r * (1 - 0.17 * t);
  const cut = h * split;
  const radius = radiusAt(split);
  lower.add(cylinder(x, y, z, cut, r, radius, 10), STONE);
  upper.add(cylinder(x, y + cut, z, h - cut, radius, r * 0.83, 10), STONE);
  upper.add(cylinder(x, y + h - 1, z, 1.5, r, r * 1.06, 12), PALE);
  for (const t of [0.3, 0.62, 0.85]) {
    const owner = t < split ? lower : upper;
    const band = radiusAt(t) * 1.08;
    owner.add(cylinder(x, y + h * t, z, 0.5, band, band, 12), PALE);
  }
  upper.add(cylinder(x, y + h + 0.52, z, r * 1.58, r * 1.04, 0.08, 10), gold ? GOLD : TILE);
  const rows = compact ? 2 : 3;
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) * Math.PI) / 4;
      const t = 0.25 + (j * 0.52) / rows;
      const owner = t < split ? lower : upper;
      const radius = radiusAt(t) * Math.cos(Math.PI / 10) + 0.12;
      owner.add(
        box(
          [x + radius * Math.cos(a), y + h * t, z + radius * Math.sin(a)],
          0.8,
          1.6,
          0.16,
          Math.PI / 2 - a,
        ),
        VOID,
      );
    }
  }
  return { x, y, z, cut, radius };
}

interface Failure {
  mesh: Mesh;
  pivot: Vector3;
  start: number;
  end: number;
  drop: number;
  drift: number;
  radius: number;
  floor: number;
}

interface Chip {
  from: Vector3;
  velocity: Vector3;
  rotation: Vector3;
  scale: Vector3;
  start: number;
  end: number;
  floor: number;
}

/** The pivot lies on the leeward fracture edge. Before release the entire
 * section is precisely the intact tower; the falling pose remains rigid. */
function attachFailure(
  mesh: Mesh,
  at: ReturnType<typeof fracturedTower>,
  start: number,
  end: number,
): Failure {
  const pivot = new Vector3(at.x + at.radius * 0.72, at.y + at.cut, at.z);
  mesh.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
  mesh.position.copy(pivot);
  return {
    mesh,
    pivot,
    start,
    end,
    drop: Math.max(1, at.cut - at.radius * 0.25),
    drift: at.radius * 0.8,
    radius: at.radius,
    floor: at.y,
  };
}

function updateFailure(failure: Failure, phase: number) {
  const q = Math.max(0, Math.min(1, (phase - failure.start) / (failure.end - failure.start)));
  // A brief hinge, then accelerating leverage as the upper shaft breaks
  // free. Ground-relative descent occurs only once it is visibly tilting.
  const swing = Math.max(0, Math.min(1, (q - 0.12) / 0.85));
  const angle = 0.14 * ease(0, 0.2, q) + 1.34 * swing * swing;
  const fall = Math.max(0, Math.min(1, (q - 0.38) / 0.62));
  const contact = ease(0.9, 1, q);
  failure.mesh.position.copy(failure.pivot);
  failure.mesh.position.x += failure.drift * (0.84 * fall + 0.16 * contact);
  failure.mesh.position.y -= failure.drop * fall * fall;
  failure.mesh.position.y += 0.4 * Math.sin(contact * Math.PI) * (1 - contact);
  failure.mesh.rotation.set(0, 0, q > 0 ? -angle : 0);
}

function column(m: Masonry, x: number, y: number, z: number, r: number, h: number) {
  m.add(cylinder(x, y, z, 0.38, r * 1.36, r * 1.36, 8), PALE);
  m.add(cylinder(x, y + 0.38, z, h - 0.76, r, r * 0.79, 8), PALE);
  m.add(cylinder(x, y + h - 0.38, z, 0.38, r * 1.3, r * 1.3, 8), STONE);
}

function tree(m: Masonry, x: number, y: number, z: number, size: number, rng: () => number) {
  m.add(cylinder(x, y, z, size * 0.82, 0.19 * size, 0.13 * size, 6), WOOD);
  const foliage: Tone = [0.11 + rng() * 0.04, 0.2 + rng() * 0.08, 0.059];
  m.add(
    new DodecahedronGeometry(size * 0.61, 0).scale(0.82, 1.15, 0.82).translate(x, y + size, z),
    foliage,
  );
}

function road(
  m: Masonry,
  points: readonly (readonly [number, number])[],
  ground: Ground,
  width = 2.3,
) {
  const vertices: number[][] = [];
  const faces: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const n = Math.hypot(dx, dz) || 1;
    for (const side of [-1, 1]) {
      const x = p[0] - (((dz / n) * width) / 2) * side;
      const z = p[1] + (((dx / n) * width) / 2) * side;
      vertices.push([x, ground(x, z) + 0.22, z]);
    }
    if (i) faces.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1);
  }
  // Front- and back-facing surfaces make a narrow graded road visible regardless
  // of direction of travel, and the height follows the terrain sampler.
  const twoSided = faces.flatMap((_, index) =>
    index % 3 ? [] : [faces[index], faces[index + 2], faces[index + 1]],
  );
  m.add(meshGeometry(vertices, [...faces, ...twoSided]), PAVE, 0.02);
}

function pathBetween(x0: number, z0: number, x1: number, z1: number, bend = 0) {
  return Array.from({ length: 31 }, (_, k) => {
    const t = k / 30;
    return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t + bend * Math.sin(Math.PI * t)] as const;
  });
}

interface Ship {
  root: Group;
  x: number;
  z: number;
  heading: number;
  distance: number;
  seed: number;
}

/** Graceful wooden hull with tapering bow and stern, and a real raised deck edge. */
function hull(length: number, width: number) {
  const vertices: number[][] = [];
  const faces: number[] = [];
  const stations = 12;
  const levels = 5;
  for (let k = 0; k <= stations; k++) {
    const t = k / stations;
    const x = (t - 0.5) * length;
    const profile = 0.1 + 0.9 * Math.pow(Math.sin(Math.PI * t), 0.7);
    const turn = 0.95 + 0.75 * Math.abs(t - 0.5) ** 2 * 4;
    for (let j = 0; j <= levels * 2; j++) {
      const a = -Math.PI / 2 + (j * Math.PI) / (levels * 2);
      vertices.push([x, turn - 2.3 * Math.cos(a) * profile, (Math.sin(a) * width * profile) / 2]);
      if (k && j) {
        const i = k * (levels * 2 + 1) + j;
        const prev = i - levels * 2 - 1;
        faces.push(i, prev, prev - 1, i, prev - 1, i - 1);
      }
    }
  }
  return meshGeometry(vertices, faces);
}

/** Wind-bellied quadrilateral sail; its woven shape and seam bands are geometry. */
function sail(m: Masonry, x: number, y: number, width: number, height: number, color: Tone) {
  const rows = 6;
  const cols = 8;
  const vertices: number[][] = [];
  const faces: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    for (let k = 0; k <= cols; k++) {
      const u = k / cols;
      const z = (u - 0.5) * width * (0.85 + 0.15 * v);
      const bulge = Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * width * 0.22;
      vertices.push([x + bulge, y + v * height - 0.32 * Math.sin(u * Math.PI), z]);
      if (j && k) {
        const i = j * (cols + 1) + k;
        faces.push(i, i - 1, i - cols - 2, i, i - cols - 2, i - cols - 1);
      }
    }
  }
  // Actual geometry is double sided to keep the sails readable from shore/sea.
  const back = faces.flatMap((_, i) => (i % 3 ? [] : [faces[i], faces[i + 2], faces[i + 1]]));
  m.add(meshGeometry(vertices, [...faces, ...back]), color, 0.05);
  m.add(
    beam([x, y + height - 0.12, -width * 0.55], [x, y + height - 0.12, width * 0.55], 0.2),
    DARKWOOD,
  );
  m.add(beam([x, y + 0.12, -width * 0.48], [x, y + 0.12, width * 0.48], 0.13), DARKWOOD);
}

function shipModel(root: Group, material: MeshStandardMaterial, rng: () => number, length: number) {
  const m = new Masonry(rng);
  const w = length * 0.29;
  m.add(hull(length, w), WOOD);
  // Deck plank strips follow the tapered gunwales, rather than a generic solid box.
  for (let k = 0; k < 11; k++) {
    const t = (k + 0.5) / 11;
    const width = w * (0.14 + 0.86 * Math.pow(Math.sin(t * Math.PI), 0.7));
    m.add(
      box(
        [(t - 0.5) * length, 1.36 + 0.4 * Math.abs(t - 0.5), 0],
        (length / 11) * 0.99,
        0.32,
        width,
      ),
      DARKWOOD,
    );
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 10; k++) {
      const u = k / 10;
      const v = (k + 1) / 10;
      const pt = (t: number): XYZ => [
        (t - 0.5) * length,
        1.77 + 0.43 * Math.abs(t - 0.5),
        side * w * (0.09 + 0.41 * Math.pow(Math.sin(Math.PI * t), 0.7)),
      ];
      m.add(beam(pt(u), pt(v), 0.17), WOOD);
      const a = pt(u);
      m.add(beam([a[0], a[1] - 0.7, a[2]], a, 0.1), DARKWOOD);
    }
  }
  // Fore- and sterncastles with curved bowsprit and a steering oar.
  m.add(box([-length * 0.31, 2.05, 0], 4.3, 1.35, w * 0.64), WOOD);
  m.add(box([length * 0.36, 1.9, 0], 2.8, 1.1, w * 0.5), WOOD);
  m.add(beam([-length * 0.47, 1.6, 0], [-length * 0.58, -0.8, 0.0], 0.2), WOOD);
  m.add(beam([length * 0.38, 2.0, 0], [length * 0.64, 4.3, 0], 0.22), DARKWOOD);
  for (const [index, x] of [length * 0.08, -length * 0.25].entries()) {
    const height = length * (index ? 0.68 : 0.84);
    m.add(cylinder(x, 1.6, 0, height, 0.26, 0.17, 7), DARKWOOD);
    sail(m, x + 0.12, 4.2, w * (index ? 1.18 : 1.5), height * 0.67, IVORY);
    for (const z of [-w * 0.42, w * 0.42])
      m.add(beam([x, height + 1.2, 0], [x - 0.7, 1.72, z], 0.055, 4), DARKWOOD);
  }
  m.finish(material, root, 'planked hull, full canvas sails and rigging');
}

/**
 * Original local reconstructions of the last years of Númenor, informed by
 * the project's textual-source city models (armenelos.py and romenna.py).
 * Akallabêth and Unfinished Tales II.1–2: Elros's hill citadel, road east,
 * blackened silver-domed Temple, Rómenna's harbour and Tol Uinen's light-tower.
 * Exact local plan, proportions, quays, roofs and ship designs are invented.
 * The nine Faithful ships are already offshore, as recorded in Akallabêth;
 * they are never attached to the sinking land.
 */
export function createNumenorSettlement(
  compact: boolean,
  height: Ground,
  subsidence: (phase: number) => number,
  water: Water = () => 0,
): { root: Group; update(phase: number, time: number): void; dispose(): void } {
  const root = new Group();
  root.name = 'Númenor, the last years';
  const land = new Group();
  land.name = 'Settlements attached to the island';
  root.add(land);
  let rng = chance(3319);
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.79,
    metalness: 0.045,
  });
  const texture = createCinematicSurfaceTexture();
  applyCinematicSurface(material, texture, { kind: 'attribute', period: 7.5, course: 1.05 });
  const clothMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.89,
    metalness: 0,
  });
  applyCinematicSurface(clothMaterial, texture, { kind: 'attribute', period: 5.0 });
  const levels: number[] = [];
  const failures: Failure[] = [];
  for (const [i, [west, east, width]] of ARMENELOS_TERRACES.entries()) {
    const m = new Masonry(rng);
    const center = (west + east) / 2;
    const z = -20;
    const low = Math.min(
      ...[west, center, east].flatMap((x) => [z - width, z, z + width].map((v) => height(x, v))),
    );
    const high = Math.max(
      ...[west, center, east].flatMap((x) => [z - width, z, z + width].map((v) => height(x, v))),
    );
    const top = Math.max(high + 0.45, (levels[i - 1] ?? high - 2.5) + 2.1);
    levels.push(top);
    // Deep retaining walls bind the terraced city to the real hill; paving
    // caps the platforms and shared avenue climbs the five steps.
    m.add(box([center, (low - 2 + top) / 2, z], east - west, top - low + 2, width * 2), STONE);
    m.add(box([center, top - 0.16, z], east - west, 0.35, width * 2), PAVE);
    for (const side of [-1, 1]) {
      m.add(box([center, top - 1.2, z + side * (width + 0.04)], east - west, 0.65, 0.55), PALE);
      if (top - low > 3)
        m.add(box([center, top - 3.0, z + side * (width + 0.04)], east - west, 0.4, 0.32), STONE);
    }
    const front = east - 0.6;
    for (const side of [-1, 1]) {
      const edge = z + side * (width - 0.4);
      wallSegment(m, [west + 0.8, top, edge], [east - 0.8, top, edge], 3.0, 1.5, true);
      wallSegment(m, [front, top, edge], [front, top, z + side * 5.5], 2.8, 1.5, true);
      wardBastion(
        m,
        front - 1.2,
        top,
        edge - side * 1.9,
        5.1 + ((i + (side === 1 ? 1 : 0)) % 3) * 0.75,
        (i + side) % 2 === 0,
      );
    }
    // An avenue wide enough for carts, guarded at the lower eastern gate.
    if (i === 0) {
      for (const side of [-1, 1])
        tower(m, east - 1.1, top, z + side * 6.3, 3.1, 11.2, true, compact);
      m.add(box([east - 1, top + 7.3, z], 3.2, 2.0, 12.1), PALE);
    }
    if (i > 0) {
      const prev = levels[i - 1];
      const rise = top - prev;
      const steps = Math.max(3, Math.ceil(rise / 0.62));
      for (let k = 0; k < steps; k++) {
        const y = prev + (rise * (k + 1)) / steps;
        m.add(box([east + 4 - (k * 4.5) / steps, y - 0.38, z], 0.86 + 4.5 / steps, 0.8, 8.1), PALE);
      }
    }
    // Individually composed lower wards, open courtyards and larger halls.
    for (const plot of armenelosWardPlots(i)) wardBuilding(m, plot, top, compact);
    if (i === 3) {
      // Open stone courts and gardens; Nimloth no longer stands in late Númenor.
      for (const side of [-1, 1]) {
        m.add(box([center, top + 0.12, z + side * 17], 18, 0.32, 21), PAVE);
        for (let j = 0; j < 4; j++) {
          const x = west + 5 + 5 * j;
          column(m, x, top, z + side * 8.5, 0.7, 6.0);
          tree(m, x, top, z + side * 25, 2.3, rng);
        }
        m.add(box([center, top + 6.2, z + side * 8.5], 21, 0.8, 2.5), PALE);
      }
    }
    // Retaining-wall ribs, not an unbroken featureless box front.
    for (const side of [-1, 1]) {
      for (let k = 0; k < (compact ? 4 : 6); k++) {
        const x = west + ((east - west) * (k + 0.5)) / (compact ? 4 : 6);
        const bottom = height(x, z + side * width) - 1.0;
        if (top > bottom)
          m.add(box([x, (top + bottom) / 2, z + side * width], 1.0, top - bottom, 1.1), PALE);
      }
    }
    m.finish(material, land, 'Armenelos terrace ' + (i + 1));
  }

  // The Citadel and Tower of Elros upon the western hill, with colonnades and
  // gilded roofs. Its actual architecture was never specified in the text.
  // Preserve the previous authored palace and harbour appearance streams,
  // independently from new district details; neither historic structure
  // changes colour or pose.
  rng = chance(compact ? 1048207462 : 780620871);
  const palace = new Masonry(rng);
  const pY = levels[4];
  palace.add(box([130, pY + 1.6, -20], 22, 3.2, 39), PALE);
  for (const side of [-1, 1]) {
    const z = -20 + side * 14;
    palace.add(box([127, pY + 6.3, z], 15, 10, 10), STONE);
    palace.add(roof(127, pY + 11.4, z, 15, 10, 4.2, 0, 0.45), GOLD);
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 3.5;
      column(palace, x, pY + 3.2, z - side * 6.7, 0.65, 7.0);
    }
    palace.add(box([127, pY + 10.5, z - side * 6.7], 17.6, 1.0, 2.2), PALE);
  }
  // Inundation failure is an artistic structural interpretation, not a
  // claimed moment or specific fracture of Elros's historical tower.
  const elrosUpper = new Masonry(rng);
  const elrosCut = fracturedTower(
    palace,
    elrosUpper,
    126,
    pY + 3.2,
    -20,
    5.5,
    30.5,
    0.52,
    true,
    compact,
  );
  for (const z of [-39, -1]) tower(palace, 137.8, pY, z, 2.8, 12, true, compact);
  palace.add(box([141, pY + 3.4, -20], 3.4, 4.2, 8), STONE);
  palace.add(roof(141, pY + 5.6, -20, 4.4, 9.2, 2.2, Math.PI / 2), GOLD);
  palace.finish(material, land, 'Citadel and Tower of Elros');
  const elrosSection = elrosUpper.finish(material, land, 'Elros upper shaft — inundation fracture');
  if (elrosSection) failures.push(attachFailure(elrosSection, elrosCut, 0.395, 0.49));

  // In the last years the Temple stood apart. Its monumental circle and dark
  // silver dome are textual; exact relative dimensions are compressed here.
  const temple = new Masonry(rng);
  const tx = 180.3;
  const tz = 1.5;
  const ty = levels[2];
  temple.add(cylinder(tx, ty, tz, 1.7, 12.5, 12.5, 28), PALE);
  temple.add(cylinder(tx, ty + 1.7, tz, 13.0, 10.9, 10.9, 28), STONE);
  temple.add(cylinder(tx, ty + 14.5, tz, 1.4, 11.55, 11.35, 28), PALE);
  temple.add(
    new SphereGeometry(10.9, compact ? 18 : 32, compact ? 8 : 14, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(1, 0.79, 1)
      .translate(tx, ty + 15.8, tz),
    SILVER,
  );
  for (let k = 0; k < 12; k++) {
    const a = (2 * Math.PI * k) / 12;
    const arc = (t: number): XYZ => [
      tx + 10.98 * Math.sin(t) * Math.cos(a),
      ty + 15.8 + 8.66 * Math.cos(t),
      tz + 10.98 * Math.sin(t) * Math.sin(a),
    ];
    for (let j = 0; j < 5; j++) {
      temple.add(beam(arc(j * 0.29), arc((j + 1) * 0.29), 0.12, 5), SILVER);
    }
  }
  temple.add(cylinder(tx, ty + 23.7, tz, 1.8, 2.2, 1.8, 14), SILVER);
  temple.add(cylinder(tx, ty + 25.2, tz, 0.6, 1.9, 1.9, 16), VOID);
  for (let k = 0; k < (compact ? 12 : 18); k++) {
    const a = (k * 2 * Math.PI) / (compact ? 12 : 18);
    const x = tx + 10.4 * Math.cos(a);
    const z = tz + 10.4 * Math.sin(a);
    column(temple, x, ty + 1.9, z, 0.48, 12.8);
    const turn = Math.PI / 2 - a;
    temple.add(
      box([tx + 10.95 * Math.cos(a), ty + 10.1, tz + 10.95 * Math.sin(a)], 0.85, 2.8, 0.15, turn),
      VOID,
    );
  }
  temple.add(box([tx + 11, ty + 4.3, tz], 0.3, 6.7, 4.6), VOID);
  temple.add(box([tx + 11.5, ty + 8.3, tz], 1.8, 1.0, 6.6), PALE);
  temple.finish(material, land, 'Blackened silver dome of the Temple');

  const connection = new Masonry(rng);
  road(connection, pathBetween(247, -20, 350, 70, -12), height, 3.2);
  connection.finish(material, land, 'Road to Rómenna');

  // Connected lower working quarter and hill-side streets. All plinths
  // use sampled corner heights and move with the original island.
  const approach = new Masonry(chance(331901));
  road(approach, pathBetween(247, -20, 253, -17, -0.5), height, 3.1);
  road(approach, pathBetween(253, -17, 253, 30, 0), height, 2.5);
  road(approach, pathBetween(253, -17, 253, -69, 0), height, 2.5);
  road(approach, pathBetween(253, 30, 180, 30, 1.1), height, 2.8);
  road(approach, pathBetween(253, -69, 180, -69, -0.7), height, 2.5);
  for (const plot of armenelosApproachPlots()) {
    const { x, z, width: w, depth: d } = plot;
    const samples = [
      height(x, z),
      ...[-1, 1].flatMap((a) => [-1, 1].map((b) => height(x + a * w * 0.5, z + b * d * 0.5))),
    ];
    const low = Math.min(...samples),
      high = Math.max(...samples);
    if (low < 2 || high - low > 8) continue;
    const top = high + 0.17,
      bottom = low - 0.35;
    approach.add(box([x, (top + bottom) / 2, z], w + 0.13, top - bottom, d + 0.13), STONE);
    wardBuilding(approach, plot, top, compact);
    const lane = plot.side === 1 ? 30 : -69,
      door = z - plot.side * d * 0.5;
    road(
      approach,
      [
        [x, door],
        [x, lane],
      ],
      height,
      1.3,
    );
  }
  approach.finish(material, land, 'Armenelos lower approach wards');

  // Coastal ward: low warehouses, paved curved quay, fan of lanes and raised
  // light towers. All land buildings are supported by the sampled terrain.
  const harbour = new Masonry(rng);
  const hx = 386;
  const hz = 70;
  for (let row = 0; row < (compact ? 3 : 4); row++) {
    const x = 352 + row * 11;
    const extent = 32 - row * 2.0;
    const count = compact ? 6 : 8;
    for (let i = 0; i < count; i++) {
      const z = hz - extent + (2 * extent * (i + 0.5)) / count;
      if (height(x, z) < 1.0) continue;
      const y = height(x, z) + 0.1;
      const w = 6.8 + rng() * 1.2;
      const d = 5.2 + rng() * 1.1;
      house(
        harbour,
        x,
        y,
        z,
        w,
        d,
        4.5 + rng() * 2.8,
        ((i % 3) * Math.PI) / 2,
        STONE,
        compact,
        i % 3 ? TILE : BLUE,
      );
    }
    road(harbour, pathBetween(x - 4.2, hz - extent, x - 4.0, hz + extent, 1.1), height, 1.9);
  }
  for (const z of [42, 99]) {
    const y = height(hx - 7, z);
    if (y > 0) tower(harbour, hx - 7, y, z, 2.7, 11.5, false, compact);
  }
  // The shoreline is carved by terrain; find the crossing independently at
  // each mole so the deck never begins in an unsupported void.
  const shore = (z: number) => {
    let last = 377;
    for (let x = 377; x <= 445; x += 1.5) {
      if (height(x, z) < 0.4) break;
      last = x;
    }
    return last;
  };
  // A waterfront row of long storehouses and open paved lanes connects
  // the inland wards to the working quays instead of leaving them isolated.
  for (let k = 0; k < 7; k++) {
    const z = hz - 28 + k * 9.2;
    const x = shore(z) - 7.0;
    const y = height(x, z);
    if (y < 0.25) continue;
    house(harbour, x, y, z, 9.0, 6.7, 5.4 + rng() * 1.8, Math.PI / 2, STONE, compact, TILE);
    road(harbour, pathBetween(378, z, shore(z) - 1, z, 1.0), height, 2.3);
  }
  for (let i = 0; i <= 12; i++) {
    const z = hz - 31 + i * 5.2;
    const x = shore(z) - 1;
    const y = Math.max(1.7, height(x, z) + 0.35);
    harbour.add(box([x, y - 1.8, z], 4.5, 4.0, 5.6), STONE);
    harbour.add(box([x, y + 0.25, z], 5.4, 0.6, 5.6), PAVE);
    harbour.add(cylinder(x + 1.0, y + 0.5, z, 1.0, 0.44, 0.5, 8), DARKWOOD);
  }
  for (const [i, z] of [47, 70, 92].entries()) {
    const x0 = shore(z) - 1.5;
    const y = Math.max(2.0, height(x0, z) + 0.6);
    const length = 15 + (i === 1 ? 7 : 0);
    harbour.add(box([x0 + length / 2, y - 0.4, z], length, 1.2, 4.8), WOOD);
    for (let k = 0; k < 5; k++) {
      const x = x0 + 2 + (k * (length - 3)) / 4;
      for (const side of [-1, 1]) {
        const bottom = Math.min(height(x, z + side * 1.8), y - 4.5) - 0.4;
        harbour.add(cylinder(x, bottom, z + side * 1.8, y - bottom + 0.6, 0.46, 0.5, 7), DARKWOOD);
      }
    }
    harbour.add(box([x0 + length - 1.3, y + 0.15, z], 3.5, 0.4, 6.4), PAVE);
    for (const side of [-1, 1]) {
      const zz = z + side * 1.9;
      harbour.add(
        beam([x0 + 2, y - 0.9, zz], [x0 + length * 0.62, y - 3.6, zz], 0.24, 5),
        DARKWOOD,
      );
      harbour.add(cylinder(x0 + length - 2.7, y + 0.1, zz, 0.94, 0.35, 0.42, 7), WOOD);
    }
    for (let k = 0; k < 3; k++) {
      const x = x0 + 3 + k * 2.1,
        zz = z + (k % 2 ? 0.9 : -0.9);
      harbour.add(box([x, y + 0.6, zz], 1.32, 0.83, 1.14, (rng() - 0.5) * 0.25), WOOD);
      harbour.add(box([x, y + 0.65, zz], 1.38, 0.16, 1.18), DARKWOOD);
    }
  }
  // The guild's harbour-facing hall, a roofed shipyard and simple cranes.
  const gx = 369;
  const gz = 108;
  const gy = height(gx, gz);
  if (gy > 0.0) {
    house(harbour, gx, gy, gz, 12, 7.0, 7.6, 0, PALE, compact, GOLD);
    for (const s of [-1, 1]) {
      column(harbour, gx + 4, gy, gz + s * 4, 0.6, 5.8);
      harbour.add(
        beam([gx + 4, gy + 5.8, gz + s * 4], [gx + 10, gy + 5.8, gz + s * 4], 0.42),
        WOOD,
      );
    }
  }
  // Tol Uinen is supplied by the island terrain. The attached base remains,
  // while the light-tower's exposed upper shaft topples with the early influx.
  const lightTower = new Masonry(rng);
  const ly = height(450, 111);
  if (ly > 0) {
    const cut = fracturedTower(harbour, lightTower, 450, ly, 111, 3.4, 16.2, 0.46, false, compact);
    lightTower.add(cylinder(450, ly + 17.3, 111, 1.9, 1.7, 1.7, 10), GOLD);
    lightTower.add(cylinder(450, ly + 19.1, 111, 1.5, 2.0, 0.1, 10), TILE);
    const section = lightTower.finish(
      material,
      land,
      'Calmindon on Tol Uinen — inundation fracture',
    );
    if (section) failures.push(attachFailure(section, cut, 0.365, 0.435));
  }
  harbour.finish(material, land, 'Rómenna quays and harbour wards');

  // Only a few angular chips are shed from the broken shafts. They remain
  // in the island's local coordinate system and settle under gravity (no
  // splash particles masquerading as masonry).
  const rubbleMaterial = new MeshStandardMaterial({ color: 0xa28e72, roughness: 0.92 });
  applyCinematicSurface(rubbleMaterial, texture, {
    kind: surfaceKind.stone,
    period: 1.7,
    vein: true,
  });
  const rubbleGeometry = new DodecahedronGeometry(1, 0);
  const chipsPerTower = compact ? 10 : 16;
  const rubble = new InstancedMesh(rubbleGeometry, rubbleMaterial, failures.length * chipsPerTower);
  rubble.name = 'Small inundation fracture debris';
  rubble.frustumCulled = false;
  land.add(rubble);
  const fragments: Chip[] = [];
  const debrisRandom = chance(7523319);
  for (const failure of failures) {
    for (let i = 0; i < chipsPerTower; i++) {
      const a = debrisRandom() * 2 * Math.PI;
      const rad = failure.radius * (0.65 + debrisRandom() * 0.45);
      const size = 0.36 + debrisRandom() * 0.72;
      const from = failure.pivot
        .clone()
        .add(
          new Vector3(
            Math.cos(a) * rad - failure.radius * 0.72,
            debrisRandom() * 1.0,
            Math.sin(a) * rad,
          ),
        );
      const floor = failure.floor + size * 0.6;
      fragments.push({
        from,
        velocity: new Vector3(2.0 + debrisRandom() * 5.5, 0, (debrisRandom() - 0.5) * 5.0),
        rotation: new Vector3(debrisRandom() * 2.1, debrisRandom() * 2.2, debrisRandom() * 4.1),
        scale: new Vector3(size * 0.85, size, size * 1.26),
        start: failure.start + 0.012 + debrisRandom() * 0.022,
        end: failure.end + debrisRandom() * 0.017,
        floor,
      });
    }
  }
  const cursor = new Object3D();

  // Locked legacy fleet streams preserve all nine original ships, their
  // appearance, sailing paths and buoyancy in both geometry budgets.
  rng = chance(compact ? -610932863 : -363659081);
  const fleet = new Group();
  fleet.name = 'The nine ships of the Faithful';
  root.add(fleet);
  const ships: Ship[] = [];
  for (let i = 0; i < 9; i++) {
    const z = 14 + i * 16 + (i % 2 ? 4 : -3);
    let x = 446 + Math.floor(i / 3) * 23 + rng() * 12;
    // Allow for the actual island outline, keeping the full hull afloat.
    while (
      x < 650 &&
      [x - 13, x, x + 13].some((u) => [z - 4, z, z + 4].some((v) => height(u, v) > -0.5))
    )
      x += 12;
    const vessel = new Group();
    vessel.name = 'Faithful ship ' + (i + 1);
    shipModel(vessel, clothMaterial, rng, 19.5 + 4.6 * rng());
    fleet.add(vessel);
    ships.push({
      root: vessel,
      x,
      z,
      heading: -0.1 + rng() * 0.2,
      distance: 210 + rng() * 90,
      seed: rng() * 6.28,
    });
  }

  function update(p: number, time: number) {
    land.position.y = subsidence(p);
    for (const failure of failures) updateFailure(failure, p);
    for (const [i, chip] of fragments.entries()) {
      const q = Math.max(0, Math.min(1, (p - chip.start) / (chip.end - chip.start)));
      cursor.position.copy(chip.from).addScaledVector(chip.velocity, q);
      cursor.position.y = chip.from.y - Math.max(0, chip.from.y - chip.floor) * q * q;
      cursor.rotation.set(chip.rotation.x * q, chip.rotation.y * q, chip.rotation.z * q);
      if (p < chip.start) cursor.scale.setScalar(0);
      else cursor.scale.copy(chip.scale);
      cursor.updateMatrix();
      rubble.setMatrixAt(i, cursor.matrix);
    }
    rubble.instanceMatrix.needsUpdate = true;
    rubble.boundingBox = null;
    rubble.boundingSphere = null;
    // The faithful were offshore. Their fleet sails away from the eastern
    // coast, carried by independent waves rather than the sinking transform.
    for (const ship of ships) {
      const sailAway = ease(0.27, 0.85, p);
      const x = ship.x + ship.distance * sailAway;
      const z = ship.z + Math.sin(sailAway * 1.6 + ship.seed) * 5.0 * sailAway;
      const surface = water(x, z, p, time);
      const pitch = Math.atan((water(x + 5, z, p, time) - water(x - 5, z, p, time)) / 10);
      const roll = Math.atan((water(x, z + 3, p, time) - water(x, z - 3, p, time)) / 6);
      ship.root.position.set(x, surface + 0.3 + 0.17 * Math.sin(time * 1.7 + ship.seed), z);
      ship.root.rotation.set(-roll, ship.heading, pitch);
    }
  }
  update(0, 0);
  return {
    root,
    update,
    dispose() {
      root.traverse((obj) => {
        if (obj instanceof Mesh) obj.geometry.dispose();
      });
      material.dispose();
      clothMaterial.dispose();
      rubbleMaterial.dispose();
      texture.dispose();
      root.clear();
    },
  };
}
