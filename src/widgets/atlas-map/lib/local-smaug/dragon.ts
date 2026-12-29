import {
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  DoubleSide,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, ease, FIRE_SITES, LAKE_IMPACT, mix, random } from './timing';

type Point = readonly [number, number, number];
const ROUTE: readonly [number, Point][] = [
  [0.18, [-90, 118, -390]],
  [0.24, [-145, 81, -196]],
  [0.285, [-122, 60, -115]],
  [0.325, [-35, 54, -132]],
  [0.365, [67, 51, -101]],
  [0.405, [133, 50, -6]],
  [0.445, [68, 48, 112]],
  [0.49, [-74, 63, 152]],
  [0.535, [-166, 85, 45]],
  [0.565, [-75, 78, -89]],
  [0.588, [35, 39, -8]],
  [0.614, [LAKE_IMPACT[0], 1.5, LAKE_IMPACT[1]]],
  [0.645, [153, -21, 83]],
  [0.8, [153, -26, 83]],
];
const up = new Vector3(0, 1, 0);

export function dragonPosition(phase: number): Vector3 {
  let i = 0;
  while (i < ROUTE.length - 2 && phase > ROUTE[i + 1][0]) i++;
  const [a, p] = ROUTE[i],
    [b, q] = ROUTE[i + 1],
    v = clamp((phase - a) / (b - a));
  // Interpolate all axes through a Catmull-Rom segment; the terminal drop
  // uses the same continuous path and cannot be changed by scrub history.
  const before = ROUTE[Math.max(0, i - 1)][1],
    after = ROUTE[Math.min(ROUTE.length - 1, i + 2)][1];
  const result = new Vector3();
  for (let k = 0; k < 3; k++) {
    const m0 = (q[k] - before[k]) * 0.5,
      m1 = (after[k] - p[k]) * 0.5,
      t = v,
      t2 = t * t,
      t3 = t2 * t;
    result.setComponent(
      k,
      (2 * t3 - 3 * t2 + 1) * p[k] +
        (t3 - 2 * t2 + t) * m0 +
        (-2 * t3 + 3 * t2) * q[k] +
        (t3 - t2) * m1,
    );
  }
  return result;
}

export function breathAt(phase: number) {
  const first = ease(0.282, 0.303, phase) * (1 - ease(0.356, 0.37, phase));
  const second = ease(0.372, 0.387, phase) * (1 - ease(0.455, 0.468, phase));
  return Math.max(first, second);
}
export function breathTarget(phase: number) {
  let i = 0;
  while (i < FIRE_SITES.length - 2 && phase > FIRE_SITES[i + 1][2]) i++;
  const a = FIRE_SITES[i],
    b = FIRE_SITES[i + 1],
    t = clamp((phase - a[2]) / (b[2] - a[2]));
  return new Vector3(mix(a[0], b[0], t), 4.5, mix(a[1], b[1], t));
}

export function dragonDirection(phase: number) {
  const point = dragonPosition(phase);
  const motion = dragonPosition(phase + 0.003)
    .sub(dragonPosition(phase - 0.003))
    .normalize();
  const fire = breathAt(phase);
  const aim = breathTarget(phase).sub(point).normalize();
  return motion.lerp(aim, fire * 0.31).normalize();
}
export function dragonMouth(phase: number) {
  return dragonPosition(phase)
    .addScaledVector(dragonDirection(phase), 17)
    .add(new Vector3(0, 1.2, 0));
}

function tube(points: readonly Point[], radius: readonly number[], steps: number, sides: number) {
  const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    frames = path.computeFrenetFrames(steps, false);
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      point = path.getPointAt(t),
      r = t * (radius.length - 1),
      j = Math.min(radius.length - 2, Math.floor(r)),
      w = mix(radius[j], radius[j + 1], r - j);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2,
        p = point
          .clone()
          .addScaledVector(frames.normals[i], w * Math.cos(a))
          .addScaledVector(frames.binormals[i], w * Math.sin(a));
      positions.push(p.x, p.y, p.z);
      uv.push(k / sides, t);
      if (i < steps && k < sides) {
        const m = i * (sides + 1) + k,
          n = m + sides + 1;
        indices.push(m, n, m + 1, m + 1, n, n + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function orb(p: Point, s: Point, sides: number) {
  const g = new SphereGeometry(1, sides, Math.max(5, Math.round(sides / 2)));
  g.scale(...s);
  g.translate(...p);
  return g;
}
function thorn(p: Point, q: Point, w: number) {
  const a = new Vector3(...p),
    b = new Vector3(...q),
    d = b.clone().sub(a),
    g = new ConeGeometry(w, d.length(), 6);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(up, d.normalize()));
  g.translate(...a.add(b).multiplyScalar(0.5).toArray());
  return g;
}
function merge(parts: BufferGeometry[]) {
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (!g) throw Error('Could not assemble Smaug silhouette');
  return g;
}

function body(compact: boolean) {
  const sides = compact ? 11 : 18,
    parts = [
      orb([0, 0.4, -2], [3.8, 3.8, 8.4], sides),
      tube(
        [
          [0, 1.4, 3],
          [0, 2.8, 9],
          [0.4, 1.5, 13],
          [0.5, 0.8, 15],
        ],
        [3.1, 2.2, 1.3, 1.05],
        16,
        sides,
      ),
      orb([0.5, 1.1, 15.2], [1.8, 1.5, 2.7], sides),
      orb([0.5, 0.55, 17.3], [1.45, 0.75, 1.7], sides),
    ];
  for (const side of [-1, 1]) {
    parts.push(
      thorn([side * 1.4 + 0.5, 1.8, 14.8], [side * 2.5 + 0.5, 4.5, 11.5], 0.54),
      tube(
        [
          [side * 2.6, -1.1, 2],
          [side * 4, -3.8, 2.8],
          [side * 3.2, -4.8, 4.4],
        ],
        [1.1, 0.72, 0.3],
        9,
        sides,
      ),
      tube(
        [
          [side * 2.4, -1.4, -5],
          [side * 4.4, -4.3, -7.2],
          [side * 3.3, -5.5, -4.9],
        ],
        [1.35, 0.79, 0.34],
        9,
        sides,
      ),
    );
    for (let i = -1; i <= 1; i++) {
      parts.push(
        thorn([side * 3.2 + i * 0.4, -4.7, 4.1], [side * 3.2 + i * 0.47, -5.25, 5.5], 0.22),
        thorn([side * 3.4 + i * 0.42, -5.4, -5.2], [side * 3.4 + i * 0.5, -5.9, -3.5], 0.24),
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = 8 - i * 2.6,
      y = z > -9 ? 4 : z > -19 ? 2.1 : 0.3;
    parts.push(thorn([0, y, z], [0.1, y + 1.5 * (1 - i * 0.045), z - 1.3], 0.58 * (1 - i * 0.04)));
  }
  return merge(parts);
}

function tail(compact: boolean) {
  const sides = compact ? 9 : 13;
  const parts = [
    tube(
      [
        [0, 0, 0],
        [0, -1, -7],
        [-1.7, -1.8, -15],
        [-3.8, 0.6, -23],
        [-6.5, 2, -27],
      ],
      [2.6, 1.8, 1.15, 0.6, 0.13],
      compact ? 25 : 40,
      sides,
    ),
  ];
  for (let i = 1; i <= 7; i++) {
    const z = -i * 3.35,
      x = -0.0065 * z * z;
    parts.push(thorn([x, 1.8 - i * 0.19, z], [x - 0.15, 3 - i * 0.27, z - 1.5], 0.39 - i * 0.035));
  }
  return merge(parts);
}
function reptileTexture(membrane: boolean) {
  const size = 256,
    pixels = new Uint8Array(size * size * 4),
    rng = random(membrane ? 911 : 714);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      let value: number;
      if (membrane) {
        // Long radial folds between the finger bones, very fine leather grain.
        const veins =
          Math.abs(Math.sin((u * 6.2 + 0.5 * v) * Math.PI)) * Math.abs(Math.sin(v * Math.PI));
        const striae = 0.5 + 0.5 * Math.sin((u * 49 + v * 18 + 0.38 * Math.sin(v * 13)) * Math.PI);
        value = 154 + veins * 52 + striae * 14 + rng() * 19;
      } else {
        // Staggered overlapping scales, irregular raised centres and dark seams.
        const row = Math.floor(v * 21),
          cx = ((u * 27 + (row % 2) * 0.5) % 1) - 0.5,
          cy = ((v * 21) % 1) - 0.4;
        const dist = Math.sqrt(cx * cx * 3.6 + cy * cy * 2.05);
        value =
          115 + 95 * (1 - ease(0.47, 0.89, dist)) + 8 * Math.sin(row * 5.1 + x * 0.12) + rng() * 22;
      }
      pixels.set(
        [Math.round(value), Math.round(value), Math.round(value), 255],
        (y * size + x) * 4,
      );
    }
  const tex = new DataTexture(pixels, size, size, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
function wingPoint(t: number, u: number, side: number): Point {
  const span = 33.5 * t,
    arch = Math.sin(Math.PI * t);
  const lead = 11.7 * arch - 6.5 * t ** 2;
  const scallop = 0.79 + 0.21 * Math.cos(t * 7 * Math.PI);
  const chord = 20.5 * Math.pow(Math.max(0, arch), 0.58) * scallop;
  return [
    side * span,
    3.3 * arch - 2.8 * t + Math.sin(u * Math.PI) * 1.9 * arch - u * arch * 1.6,
    lead - u * chord,
  ];
}

function wing(
  compact: boolean,
  side: number,
  scale: MeshStandardMaterial,
  skin: MeshStandardMaterial,
) {
  const group = new Group();
  group.position.set(side * 2.6, 1.9, 2.5);
  const n = compact ? 22 : 34,
    m = compact ? 7 : 12,
    points: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const t = i / n,
        u = j / m;
      points.push(...wingPoint(t, u, side));
      uv.push(t, u);
      if (i < n && j < m) {
        const a = i * (m + 1) + j,
          b = a + m + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  const membrane = new BufferGeometry();
  membrane.setAttribute('position', new Float32BufferAttribute(points, 3));
  membrane.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  membrane.setIndex(index);
  membrane.computeVertexNormals();
  const spars = [
    tube(
      [0, 0.23, 0.52, 0.78, 1].map((t) => wingPoint(t, 0, side)),
      [1.15, 0.87, 0.5, 0.27, 0.12],
      18,
      5,
    ),
  ];
  for (const t of [0.24, 0.44, 0.62, 0.81, 0.94])
    spars.push(
      tube(
        [wingPoint(t * 0.5, 0, side), wingPoint(t - 0.09, 0.52, side), wingPoint(t, 1, side)],
        [0.48, 0.27, 0.08],
        9,
        5,
      ),
    );
  const ribs = merge(spars);
  group.add(new Mesh(membrane, skin), new Mesh(ribs, scale));
  return { group, membrane, ribs };
}

export function createSmaugDragon(compact: boolean) {
  const root = new Group();
  root.name = 'original Smaug silhouette: articulated leathern wings, long tail and horns';
  const bodyTex = reptileTexture(false),
    wingTex = reptileTexture(true);
  const material = new MeshStandardMaterial({
    color: 0x9b5034,
    roughness: 0.69,
    metalness: 0.12,
    map: bodyTex,
    bumpMap: bodyTex,
    bumpScale: 0.14,
  });
  const membrane = new MeshStandardMaterial({
    color: 0x805043,
    roughness: 0.78,
    side: DoubleSide,
    map: wingTex,
    bumpMap: wingTex,
    bumpScale: 0.11,
  });
  const jawMat = new MeshStandardMaterial({ color: 0x8f6446, roughness: 0.83, map: bodyTex });
  const eyeMat = new MeshStandardMaterial({
    color: 0xffc779,
    roughness: 0.55,
    emissive: 0xd35510,
    emissiveIntensity: 0.65,
  });
  const core = body(compact),
    tailG = tail(compact),
    left = wing(compact, -1, material, membrane),
    right = wing(compact, 1, material, membrane);
  const tailMesh = new Mesh(tailG, material);
  tailMesh.position.set(0, -0.2, -7);
  const jawG = orb([0, -0.25, 2.2], [1.31, 0.4, 2.0], compact ? 9 : 14),
    jaw = new Mesh(jawG, jawMat);
  jaw.position.set(0.5, -0.18, 14.45);
  const eyeG = merge(
    [-1, 1].map((side) => orb([0.5 + side * 1.44, 1.72, 16.46], [0.22, 0.28, 0.34], 10)),
  );
  root.add(
    new Mesh(core, material),
    tailMesh,
    jaw,
    new Mesh(eyeG, eyeMat),
    left.group,
    right.group,
  );
  function update(phase: number, time: number) {
    const p = dragonPosition(phase),
      d = dragonDirection(phase);
    root.position.copy(p);
    root.lookAt(p.clone().add(d));
    const fold = ease(0.585, 0.627, phase);
    const flap = Math.sin(phase * 112) * 0.43 + 0.09 * Math.sin(time * 0.9);
    const drive = (1 - fold) * flap;
    left.group.rotation.z = drive + 0.36 * fold;
    right.group.rotation.z = -drive - 0.81 * fold;
    left.group.rotation.y = -0.1 - 0.48 * fold;
    right.group.rotation.y = 0.1 + 0.57 * fold;
    root.rotateZ(Math.sin(phase * 22) * 0.14 * (1 - fold) - 0.46 * fold);
    root.visible = phase < 0.654;
    const fire = breathAt(phase);
    jaw.rotation.x = 0.32 * fire + 0.08 * fold;
    tailMesh.rotation.y =
      0.23 * Math.sin(phase * 39 - 1.2) + 0.28 * ease(0.55, 0.59, phase) - 0.29 * fold;
    tailMesh.rotation.x = 0.12 * Math.sin(phase * 42 - 0.8) + 0.29 * fold;
    material.emissive.setRGB(0.076 * fire, 0.017 * fire, 0.003 * fire);
    membrane.emissive.setRGB(0.027 * fire, 0.007 * fire, 0.002 * fire);
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      core.dispose();
      tailG.dispose();
      jawG.dispose();
      eyeG.dispose();
      left.membrane.dispose();
      left.ribs.dispose();
      right.membrane.dispose();
      right.ribs.dispose();
      material.dispose();
      membrane.dispose();
      jawMat.dispose();
      eyeMat.dispose();
      bodyTex.dispose();
      wingTex.dispose();
      root.clear();
    },
  };
}
