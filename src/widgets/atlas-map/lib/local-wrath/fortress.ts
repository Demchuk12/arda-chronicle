import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chance } from '@shared/lib';

type XYZ = readonly [number, number, number];
type XY = readonly [number, number];
type Tone = readonly [number, number, number];
type Height = (x: number, z: number) => number;

const BASALT: Tone = [0.137, 0.124, 0.118];
const BLACK: Tone = [0.085, 0.08, 0.083];
const IRON: Tone = [0.067, 0.069, 0.076];
const STEEL: Tone = [0.16, 0.149, 0.152];
const COURSE: Tone = [0.15, 0.128, 0.116];
const VOID: Tone = [0.003, 0.0025, 0.003];
const EMBER: Tone = [0.23, 0.039, 0.01];

const TAU = Math.PI * 2;
function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function box(at: XYZ, w: number, h: number, d: number, rot = 0) {
  return new BoxGeometry(w, h, d).rotateY(rot).translate(...at);
}
function shaft(
  x: number,
  z: number,
  foot: number,
  head: number,
  r: number,
  top: number,
  sides = 6,
) {
  return new CylinderGeometry(top, r, head - foot, sides).translate(x, (foot + head) / 2, z);
}
function segment(a: XYZ, b: XYZ, r0: number, r1: number, sides = 6) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const along = end.clone().sub(start);
  return new CylinderGeometry(r1, r0, along.length(), sides)
    .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()))
    .translate(...start.lerp(end, 0.5).toArray());
}
function surface(points: number[][], indices: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      indices.flatMap((i) => points[i]),
      3,
    ),
  );
  geometry.computeVertexNormals();
  return geometry;
}

/** A battered polygonal block with faceted corners and a heavy inclined foot. */
function battered(
  x: number,
  z: number,
  low: number,
  high: number,
  rx: number,
  rz: number,
  taper = 0.75,
) {
  const outline = [
    [-0.69, -1],
    [0.69, -1],
    [1, -0.66],
    [1, 0.66],
    [0.69, 1],
    [-0.69, 1],
    [-1, 0.66],
    [-1, -0.66],
  ];
  const points: number[][] = [];
  for (const [y, scale] of [
    [low, 1],
    [high, taper],
  ]) {
    for (const [a, b] of outline) points.push([x + a * rx * scale, y, z + b * rz * scale]);
  }
  const indices: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    indices.push(i, 8 + i, 8 + j, i, 8 + j, j);
    if (i > 0 && i < 7) indices.push(8, 8 + i + 1, 8 + i, 0, i, i + 1);
  }
  return surface(points, indices);
}

/** A genuinely thick pointed arch voussoir, with an inclined reveal and
 * individually closed fracture faces. The void is not a painted black box. */
function voussoir(a: XY, b: XY, c: XY, d: XY, front: number, rear: number) {
  const points = [
    [...a, front],
    [...b, front],
    [...c, front],
    [...d, front],
    [...a, rear],
    [...b, rear],
    [...c, rear],
    [...d, rear],
  ];
  const q = [0, 1, 2, 3];
  const indices: number[] = [];
  // Use both orientations on the thin joint surface if a ring sector's
  // clockwise order differs; the outer faces remain physically closed.
  indices.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6);
  for (let i = 0; i < 4; i++) {
    const j = q[(i + 1) % 4];
    indices.push(i, i + 4, j + 4, i, j + 4, j);
  }
  // Front faces of the left and right sectors share the same outline winding.
  return surface(points, indices);
}

function stoneMaterial(phase: { value: number }) {
  const m = new MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.91,
    metalness: 0.12,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms['wrathPhase'] = phase;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 furnace;
        varying vec2 vFurnace; varying vec3 vMasonry; varying vec3 vStoneNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFurnace=furnace; vMasonry=position; vStoneNormal=normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float wrathPhase;
        varying vec2 vFurnace; varying vec3 vMasonry; varying vec3 vStoneNormal;
        float grain(vec3 p){return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453);}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float macro=grain(vMasonry*.34),fine=grain(vMasonry*2.7);
        float vertical=1.-smoothstep(.15,.65,abs(normalize(vStoneNormal).y));
        float course=vMasonry.y*.21+.06*macro;
        float joint=1.-smoothstep(.018,.080,abs(fract(course)-.04));
        float lateral=vMasonry.x*.097+vMasonry.z*.123+mod(floor(course),2.)*.5;
        float upright=1.-smoothstep(.018,.065,abs(fract(lateral)-.04));
        float mortar=max(joint,upright*.71);
        diffuseColor.rgb*=mix((.71+.24*macro+.19*fine)*(1.-vertical*mortar*.20),1.,step(.01,vFurnace.x));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float alive=1.-smoothstep(vFurnace.y-.025,vFurnace.y+.10,wrathPhase);
        totalEmissiveRadiance+=vec3(.90,.10,.012)*vFurnace.x*alive;`,
      );
  };
  m.customProgramCacheKey = () => 'arda-angband-stone-v2';
  return m;
}

class Masonry {
  private parts: BufferGeometry[] = [];
  constructor(
    private readonly rng: () => number,
    private readonly release: number,
  ) {}
  add(original: BufferGeometry, color: Tone, glow = 0) {
    const g = original.index ? original.toNonIndexed() : original;
    if (g !== original) original.dispose();
    g.deleteAttribute('uv');
    const count = g.getAttribute('position').count;
    const rgb = new Float32Array(count * 3);
    const glowAttr = new Float32Array(count * 2);
    const tint = 0.89 + 0.25 * this.rng();
    for (let i = 0; i < count; i++) {
      rgb[i * 3] = color[0] * tint;
      rgb[i * 3 + 1] = color[1] * tint;
      rgb[i * 3 + 2] = color[2] * tint;
      glowAttr[i * 2] = glow;
      glowAttr[i * 2 + 1] = this.release;
    }
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    g.setAttribute('furnace', new Float32BufferAttribute(glowAttr, 2));
    this.parts.push(g);
  }
  finish(pivot: Vector3) {
    const geometry = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    geometry.translate(-pivot.x, -pivot.y, -pivot.z);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
  slit(x: number, y: number, z: number, w: number, h: number, hot: boolean) {
    this.add(box([x, y, z], w * 1.3, h * 1.16, 0.65), VOID);
    if (hot)
      this.add(box([x, y, z + 0.37], w * 0.61, h * 0.69, 0.31), EMBER, 0.48 + this.rng() * 0.32);
    this.add(box([x, y - h * 0.61, z], w * 1.7, 0.6, 1.25), COURSE);
  }
}

interface Fragment {
  mesh: Mesh;
  origin: Vector3;
  direction: Vector3;
  axis: Vector3;
  angle: number;
  release: number;
  duration: number;
  travel: number;
  landingY: number;
  offset: number;
}
interface Chip {
  origin: Vector3;
  direction: Vector3;
  scale: Vector3;
  start: number;
  duration: number;
  reach: number;
  landing: number;
  spin: number;
}
function landingY(bounds: Box3, axis: Vector3, angle: number) {
  const rotation = new Quaternion().setFromAxisAngle(axis, angle);
  let min = Infinity;
  const temp = new Vector3();
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z])
        min = Math.min(min, temp.set(x, y, z).applyQuaternion(rotation).y);
  return -min;
}

/**
 * Angband is primarily a subterranean stronghold under Thangorodrim. This
 * original open-front reconstruction follows the project's angband.py and
 * Silmarillion accounts (mighty gate, ash/slag fortress, pits and stairs).
 * Exterior dimensions, concentric pointed arch, visible masonry and exact
 * fracture choreography are artistic, not a claim of canonical plans.
 */
export function createWrathFortress(
  compact: boolean,
  height: Height,
  aftermathHeight: Height = height,
): { root: Group; update(phase: number, time: number): void; dispose(): void } {
  const root = new Group();
  root.name = 'The shattered gate of Angband';
  const rng = chance(587);
  const phase = { value: 0 };
  const material = stoneMaterial(phase);
  const geometries: BufferGeometry[] = [];
  const fragments: Fragment[] = [];

  function piece(
    name: string,
    at: XYZ,
    release: number,
    build: (m: Masonry) => void,
    options: { fixed?: boolean; reach?: number; angle?: number } = {},
  ) {
    const origin = new Vector3(...at);
    const builder = new Masonry(rng, options.fixed ? 2 : release);
    build(builder);
    const geometry = builder.finish(origin);
    geometries.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.position.copy(origin);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    if (options.fixed) return;
    // The gate is forced outward, with lateral variation as the piers fail.
    const direction = new Vector3(
      at[0] * (0.006 + rng() * 0.003) + (rng() - 0.5) * 0.35,
      0,
      0.82 + 0.4 * rng(),
    ).normalize();
    const axis = new Vector3(direction.z, 0, -direction.x).normalize();
    const angle = options.angle ?? (0.83 + rng() * 0.68) * (rng() < 0.15 ? -1 : 1);
    const duration = 0.067 + Math.sqrt(Math.max(0, at[1]) / 132) * 0.055 + 0.015 * rng();
    const travel =
      options.reach ?? 9 + Math.min(27, Math.max(0, at[1]) * 0.23) * (0.53 + 0.4 * rng());
    const targetX = at[0] + direction.x * travel;
    const targetZ = at[2] + direction.z * travel;
    const floor = aftermathHeight(targetX, targetZ);
    const landed = floor + landingY(geometry.boundingBox!, axis, angle) + 0.8 + rng() * 2.0;
    fragments.push({
      mesh,
      origin,
      direction,
      axis,
      angle,
      release,
      duration,
      travel,
      landingY: landed,
      offset: rng() * TAU,
    });
  }

  const gateY = height(0, 30);
  const base = gateY + 6.0;
  // Broad stair and paving follow the stable forecourt; the exposed masonry
  // roots remain even after the upper gateway has crumbled.
  piece(
    'Steps and deep foundations',
    [0, gateY, 46],
    2,
    (m) => {
      for (let k = 0; k < 12; k++) {
        const z = 82 - k * 3.65;
        const top = Math.max(height(0, z) + 0.4, gateY + (6 * (k + 1)) / 12);
        const bottom = Math.min(height(-29, z), height(29, z), height(0, z)) - 2.2;
        m.add(box([0, (top + bottom) / 2, z], 58 - k * 0.45, top - bottom, 3.75), BASALT);
        m.add(box([0, top - 0.12, z], 58 - k * 0.45, 0.24, 3.65), COURSE);
      }
      m.add(box([0, base - 1.65, 34], 70, 3.3, 18.0), BLACK);
      for (let k = 0; k < 22; k++) {
        const z = 86 + k * 4.4;
        const y = height(0, z);
        m.add(box([0, y + 0.18, z], 39 - k * 0.48, 0.35, 4.6), BASALT);
      }
      for (const side of [-1, 1]) {
        m.add(battered(side * 70, 17, height(side * 70, 17) - 8, gateY + 5.5, 30, 29, 0.96), BLACK);
        m.add(battered(side * 46, 29, height(side * 46, 29) - 7, base + 1.0, 13, 17, 0.9), BASALT);
      }
    },
    { fixed: true },
  );

  const inner: XY[] = [
    [-26, base],
    [-26, base + 23],
    [-25, base + 39],
    [-19, base + 55],
    [-10, base + 68],
    [0, base + 77],
    [10, base + 68],
    [19, base + 55],
    [25, base + 39],
    [26, base + 23],
    [26, base],
  ];
  // Stepped inward reveals and massive pointed black stone/iron frames.
  // Each ring's joints can break separately rather than the arch shrinking.
  const rings = [
    { z: 39, depth: 9, outer: 1.49, inner: 1.12, color: BLACK },
    { z: 31, depth: 12, outer: 1.25, inner: 1.02, color: BASALT },
    { z: 20, depth: 15, outer: 1.12, inner: 0.88, color: IRON },
  ] as const;
  // Make an inner and outer profile with the sill held fixed.
  const profile = (p: XY, scale: number): XY => [p[0] * scale, base + (p[1] - base) * scale];
  for (const [layer, ring] of rings.entries()) {
    for (let i = 0; i < inner.length - 1; i++) {
      const a = profile(inner[i], ring.inner);
      const b = profile(inner[i + 1], ring.inner);
      const c = profile(inner[i + 1], ring.outer);
      const d = profile(inner[i], ring.outer);
      // Maintain outward face winding on both pointed arch legs.
      const corners = [a, b, c, d] as XY[];
      const area = corners.reduce((sum, p, j) => {
        const next = corners[(j + 1) % 4];
        return sum + p[0] * next[1] - next[0] * p[1];
      }, 0);
      if (area < 0) corners.reverse();
      const cx = (a[0] + b[0] + c[0] + d[0]) / 4;
      const cy = (a[1] + b[1] + c[1] + d[1]) / 4;
      const release =
        0.345 + 0.093 * (1 - Math.min(1, (cy - base) / 112)) + 0.009 * layer + rng() * 0.012;
      piece(
        'Fracturing arch stone',
        [cx, cy, ring.z - ring.depth / 2],
        release,
        (m) => {
          m.add(
            voussoir(corners[0], corners[1], corners[2], corners[3], ring.z, ring.z - ring.depth),
            ring.color,
          );
          // A slender projecting outer stringcourse, chipped iron ribs and
          // hammered studs distinguish the three reveals at close range.
          m.add(
            segment([d[0], d[1], ring.z + 0.3], [c[0], c[1], ring.z + 0.3], 0.82, 0.78, 5),
            COURSE,
          );
          if (layer === 0) {
            for (const t of [0.24, 0.55, 0.84]) {
              const x = d[0] + (c[0] - d[0]) * t;
              const y = d[1] + (c[1] - d[1]) * t;
              m.add(
                new DodecahedronGeometry(0.82, 0)
                  .scale(0.93, 1.0, 0.68)
                  .translate(x, y, ring.z + 0.82),
                STEEL,
              );
            }
          }
        },
        { reach: 13 + cy * 0.16, angle: 0.75 + rng() * 0.64 },
      );
    }
  }

  // Deep dark rear volume recedes into the mountain, behind the open iron
  // doors. It is supported by the lowest cavern lining, not a foreground
  // black rectangle. The thin glow represents the furnaces far within.
  piece(
    'Vault recess and furnace darkness',
    [0, base + 31, -6],
    0.462,
    (m) => {
      const points = inner.map(([x, y]) => [x * 0.9, base + (y - base) * 0.9, -11.5]);
      points.push([0, base + 26, -11.5]);
      const centre = points.length - 1;
      const triangles: number[] = [];
      for (let i = 0; i < inner.length; i++) triangles.push(centre, (i + 1) % inner.length, i);
      m.add(surface(points, triangles), VOID);
      m.add(box([0, base + 22, -10.8], 9.8, 42, 0.85), EMBER, 0.72);
      for (const side of [-1, 1]) {
        m.add(box([side * 26.5, base + 26, -2.0], 5.8, 52, 25), BLACK);
        m.add(box([side * 24, base + 5.8, 6.3], 3, 8, 16.0), BASALT);
      }
    },
    { reach: 4, angle: 0.8 },
  );

  // Riveted iron leaves stand slightly apart, revealing depth and the fire
  // behind them. Oversized hinges are legible even in the wide terrain shot.
  for (const side of [-1, 1]) {
    const x = side * 13.0;
    const doorZ = 17.0;
    const yaw = side * -0.16;
    piece(
      'Iron door leaf',
      [x, base + 27, doorZ],
      0.403 + 0.015 * (side > 0 ? 1 : 0),
      (m) => {
        m.add(box([x, base + 27, doorZ], 23.4, 54, 3.4, yaw), IRON);
        for (const y of [base + 6, base + 16, base + 28, base + 40, base + 50]) {
          m.add(box([x, y, doorZ + 2.2], 23.9, 2.3, 0.9, yaw), STEEL);
          for (let k = 0; k < 5; k++) {
            const dx = -9.8 + k * 4.9;
            m.add(
              new DodecahedronGeometry(0.74, 0)
                .scale(0.9, 0.9, 0.68)
                .translate(x + dx, y, doorZ + 2.85 - dx * Math.sin(yaw)),
              STEEL,
            );
          }
        }
        for (const dx of [-9.8, 9.8])
          m.add(box([x + dx, base + 27, doorZ + 2.05], 1.6, 54.6, 1.1, yaw), BLACK);
      },
      { reach: 8, angle: 0.92 },
    );
  }

  // Brutal angular gate piers, not the tall tiered Barad-dûr skyline. The
  // walls and shoulders sink into the existing mountainous terrain.
  for (const side of [-1, 1]) {
    for (const [i, sx] of [42, 66, 88].entries()) {
      const x = side * sx;
      const z = 14 - i * 7;
      const bottom = Math.min(height(x, z), height(x, z + 22)) - 5;
      const high = gateY + [92, 72, 53][i];
      const rx = [14, 13, 11][i];
      const rz = [18, 21, 22][i];
      const mid = bottom + (high - bottom) * 0.5;
      for (const [j, [lo, hi]] of [
        [bottom, mid],
        [mid - 0.15, high],
      ].entries()) {
        piece(
          'Battered gate buttress',
          [x, (lo + hi) / 2, z],
          0.411 + i * 0.012 + (j === 0 ? 0.037 : 0) + rng() * 0.014,
          (m) => {
            m.add(battered(x, z, lo, hi, rx * (j ? 0.84 : 1), rz * (j ? 0.84 : 1), 0.87), BASALT);
            const face = z + rz * (j ? 0.78 : 0.89);
            // Architectural ribs, flared capitals and dark dungeon slits.
            for (const offset of [-rx * 0.57, rx * 0.57]) {
              m.add(box([x + offset, (lo + hi) / 2, face], 2.5, hi - lo - 1, 3.3), BLACK);
            }
            for (const y of [lo + 3.5, hi - 3.0]) {
              m.add(box([x, y, face + 0.4], rx * 1.68, 1.45, 3.1), COURSE);
            }
            const rows = compact ? 2 : 3;
            for (let r = 0; r < rows; r++) {
              const y = lo + (hi - lo) * (0.25 + (r * 0.48) / (rows - 1));
              for (const dx of [-rx * 0.27, rx * 0.27])
                m.slit(x + dx, y, face + 0.8, 1.75, 6.3, rng() < 0.38);
            }
            if (j === 1) {
              m.add(battered(x, z, high - 2.4, high + 3.5, rx * 0.83, rz * 0.83, 0.95), COURSE);
              for (let k = 0; k < 5; k++) {
                const u = x - rx * 0.68 + k * rx * 0.34;
                m.add(box([u, high + 5.0, z + rz * 0.73], rx * 0.22, 5.4, 3), BLACK);
                if (k % 2 === 0)
                  m.add(
                    shaft(u, z + rz * 0.72, high + 7, high + 13 + (k % 3) * 2, 1.25, 0.04, 4),
                    IRON,
                  );
              }
            }
          },
        );
      }
    }
    // Outer low curtain narrows toward the shoulder, sculpted by steep rock.
    for (let k = 0; k < 3; k++) {
      const x = side * (75 + 8 * k);
      const z = -20 - 13 * k;
      const baseH = height(x, z);
      const low = baseH - 6;
      const high = Math.max(44, baseH + 19);
      piece(
        'Outer curtain into the cliff',
        [x, (low + high) / 2, z],
        0.472 + 0.013 * k + rng() * 0.009,
        (m) => {
          m.add(battered(x, z, low, high, 11, 11, 0.86), BLACK);
          m.add(box([x, high + 0.2, z], 16, 2.4, 11.8), COURSE);
          for (const d of [-5, 0, 5]) m.add(box([x + d, high + 2.8, z + 4], 2.6, 5, 2.4), BLACK);
          m.slit(x, high - 8, z + 8, 1.9, 5.6, true);
        },
        { reach: 9, angle: 0.72 },
      );
    }
    // Iron tusks curve above the road, an original visible feature from the
    // existing gate reconstruction; each bends and then falls with its foot.
    for (let k = 0; k < 3; k++) {
      const x = side * (43 + 5 * k);
      const z = 43 + 10 * k;
      const y = height(x, z);
      const h = 69 - 13 * k;
      piece(
        'Curving iron tusk',
        [x, y + 14, z],
        0.425 + 0.013 * k,
        (m) => {
          const path: XYZ[] = [
            [x, y - 2, z],
            [side * (51 + 4 * k), y + h * 0.31, z + 2],
            [side * (48 + 2 * k), y + h * 0.69, z + 6],
            [side * (30 + 2 * k), y + h, z + 12],
          ];
          for (let j = 0; j < path.length - 1; j++)
            m.add(
              segment(path[j], path[j + 1], 4.1 * (1 - j * 0.28), 4.1 * (1 - (j + 1) * 0.33), 6),
              IRON,
            );
        },
        { reach: 11, angle: 1.2 },
      );
    }
  }

  // A low broken crown of iron blades on the brow, taller at the central
  // gate and shorter toward the mountain shoulder. Not a freestanding keep.
  for (let i = 0; i < 9; i++) {
    const x = -48 + i * 12;
    const top = gateY + 112 - 0.37 * Math.abs(x);
    const foot = top - 14;
    const z = 4.0;
    piece(
      'Brow of cruel pinnacles',
      [x, foot + 5, z],
      0.345 + 0.012 * (Math.abs(x) / 12) + rng() * 0.016,
      (m) => {
        m.add(battered(x, z, foot - 3, foot + 6, 7, 7, 0.77), BLACK);
        m.add(shaft(x, z, foot + 5, top + 10 + 12 * (1 - Math.abs(x) / 60), 3.05, 0.035, 5), IRON);
        for (const d of [-1, 1])
          m.add(shaft(x + d * 3.9, z + 2, foot + 4, top + 2, 1.45, 0.035, 4), BLACK);
      },
      { reach: 22, angle: 1.28 },
    );
  }

  // Restrained pre-existing slag at road edges, grounded on the real plain.
  piece(
    'Slag and broken rock beside the approach',
    [0, 0, 0],
    2,
    (m) => {
      // Low battered paving shoulders disappear into the excavated ash
      // approach. The varied block sizes make the great gate read in scale.
      for (const side of [-1, 1]) {
        for (let i = 0; i < (compact ? 13 : 23); i++) {
          const z = 89 + i * (compact ? 6.1 : 3.45);
          const x = side * (22 - (z - 89) * 0.052);
          const y = height(x, z);
          const gap = i % 5 === 3 ? 0.64 : 1;
          m.add(
            box(
              [x, y - 0.35, z],
              3.4 + 0.7 * (i % 3),
              1.8 + 0.3 * (i % 2),
              (compact ? 5.8 : 3.2) * gap,
              side * 0.04,
            ),
            i % 4 === 1 ? COURSE : BASALT,
          );
        }
      }
      const rockRandom = chance(632);
      for (let i = 0; i < (compact ? 30 : 55); i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (35 + rockRandom() * 72);
        const z = 56 + rockRandom() * 105;
        const size = 1.2 + rockRandom() * 3.2;
        const y = height(x, z);
        m.add(
          new DodecahedronGeometry(size, 0)
            .scale(0.65 + rockRandom() * 0.8, 0.75 + rockRandom(), 0.7 + rockRandom() * 0.45)
            .translate(x, y + size * 0.38, z),
          BLACK,
        );
      }
    },
    { fixed: true },
  );

  // Independent angular falling masonry. Mountains have their own animated
  // geometry; these smaller stones are specifically from the visible gate.
  const debrisGeometry = new DodecahedronGeometry(1, 0);
  const debrisMaterial = new MeshStandardMaterial({
    color: 0x4f4642,
    roughness: 0.93,
    metalness: 0.03,
  });
  const count = compact ? 90 : 170;
  const rubble = new InstancedMesh(debrisGeometry, debrisMaterial, count);
  rubble.name = 'Loose masonry fragments';
  rubble.frustumCulled = false;
  rubble.castShadow = true;
  rubble.receiveShadow = true;
  root.add(rubble);
  geometries.push(debrisGeometry);
  const chips: Chip[] = [];
  for (let i = 0; i < count; i++) {
    const owner = fragments[Math.floor(rng() * fragments.length)];
    const origin = owner.origin
      .clone()
      .add(new Vector3((rng() - 0.5) * 9, (rng() - 0.5) * 8, (rng() - 0.5) * 8));
    const d = owner.direction
      .clone()
      .add(new Vector3((rng() - 0.5) * 0.8, 0, (rng() - 0.5) * 0.4))
      .normalize();
    const size = i < count * 0.15 ? 2.1 + rng() * 1.4 : 0.65 + rng() * 1.4;
    const scale = new Vector3(
      size * (0.7 + rng() * 0.7),
      size * (0.65 + rng() * 0.65),
      size * (0.85 + rng() * 0.6),
    );
    const reach = 13 + rng() * 27 + Math.max(0, origin.y) * 0.07;
    chips.push({
      origin,
      direction: d,
      scale,
      start: owner.release + 0.008 + rng() * 0.025,
      duration: 0.065 + Math.sqrt(Math.max(0, origin.y) / 132) * 0.06 + rng() * 0.02,
      reach,
      landing: aftermathHeight(origin.x + d.x * reach, origin.z + d.z * reach) + size * 0.75,
      spin: 1.4 + rng() * 4.7,
    });
  }
  const cursor = new Object3D();

  function update(p: number, time: number) {
    phase.value = Math.max(0, Math.min(1, p));
    for (const f of fragments) {
      const q = Math.max(0, Math.min(1, (p - f.release) / f.duration));
      const fall = Math.max(0, Math.min(1, (q - 0.13) / 0.8));
      const hit = smooth(0.89, 1, q);
      const angle = f.angle * (0.15 * smooth(0, 0.2, q) + 0.78 * fall + 0.07 * hit);
      const travel = f.travel * (0.11 * smooth(0, 0.2, q) + 0.81 * fall + 0.08 * hit);
      f.mesh.position.copy(f.origin).addScaledVector(f.direction, travel);
      f.mesh.position.y = f.origin.y + (f.landingY - f.origin.y) * fall * fall;
      f.mesh.position.y += 1.3 * Math.sin(hit * Math.PI) * (1 - hit);
      if (q === 0) {
        const tremor = smooth(0.28, 0.34, p) * (1 - smooth(0.35, 0.43, p));
        f.mesh.position.x += 0.36 * tremor * Math.sin(time * 18 + f.offset);
        f.mesh.position.z += 0.27 * tremor * Math.cos(time * 14 + f.offset);
      }
      f.mesh.quaternion.setFromAxisAngle(f.axis, angle);
    }
    for (const [i, c] of chips.entries()) {
      const q = Math.max(0, Math.min(1, (p - c.start) / c.duration));
      cursor.position.copy(c.origin).addScaledVector(c.direction, c.reach * q);
      cursor.position.y =
        c.origin.y + (c.landing - c.origin.y) * q * q + 2.5 * Math.sin(q * Math.PI) * q;
      cursor.rotation.set(c.spin * q * 0.76, c.spin * q, c.spin * q * 0.56);
      if (p < c.start) cursor.scale.setScalar(0);
      else cursor.scale.copy(c.scale);
      cursor.updateMatrix();
      rubble.setMatrixAt(i, cursor.matrix);
    }
    rubble.instanceMatrix.needsUpdate = true;
    rubble.boundingBox = null;
    rubble.boundingSphere = null;
  }
  update(0, 0);
  return {
    root,
    update,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
      debrisMaterial.dispose();
      rubble.dispose();
      root.clear();
    },
  };
}
