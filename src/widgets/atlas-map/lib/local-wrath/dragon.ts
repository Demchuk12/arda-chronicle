import {
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = readonly [number, number, number];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function taper(
  points: readonly Point[],
  radius: readonly number[],
  steps: number,
  sides: number,
): BufferGeometry {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const frames = path.computeFrenetFrames(steps, false);
  const positions: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const at = path.getPointAt(t);
    const r = t * (radius.length - 1);
    const j = Math.min(radius.length - 2, Math.floor(r));
    const w = radius[j] + (radius[j + 1] - radius[j]) * (r - j);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const p = at
        .clone()
        .addScaledVector(frames.normals[i], w * Math.cos(a))
        .addScaledVector(frames.binormals[i], w * Math.sin(a));
      positions.push(p.x, p.y, p.z);
      uv.push(k / sides, t);
      if (i < steps && k < sides) {
        const a = i * (sides + 1) + k;
        const b = a + sides + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const result = new BufferGeometry();
  result.setAttribute('position', new Float32BufferAttribute(positions, 3));
  result.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  result.setIndex(index);
  result.computeVertexNormals();
  return result;
}

function ellipsoid(at: Point, scale: Point, sides: number) {
  const mesh = new SphereGeometry(1, sides, Math.max(6, Math.round(sides / 2)));
  mesh.scale(...scale);
  mesh.translate(...at);
  return mesh;
}

function horn(from: Point, to: Point, width: number, sides: number) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const direction = b.clone().sub(a);
  const cone = new ConeGeometry(width, direction.length(), sides);
  cone.applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize()),
  );
  cone.translate(...a.add(b).multiplyScalar(0.5).toArray());
  return cone;
}

function combined(parts: BufferGeometry[]): BufferGeometry {
  // Every primitive is indexed and provides position, normal and UV.
  const result = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!result) throw new Error('Could not assemble the distant dragon silhouette.');
  return result;
}

function body(compact: boolean) {
  const sides = compact ? 9 : 14;
  const parts = [
    taper(
      [
        [0, -2, -65],
        [0, 3, -22],
        [0, 0, 27],
        [0, 11, 63],
        [3, 18, 91],
      ],
      [3, 20, 24, 12, 7],
      compact ? 20 : 34,
      sides,
    ),
    taper(
      [
        [0, -2, -62],
        [7, -9, -102],
        [16, -18, -142],
        [37, -9, -183],
        [62, 1, -215],
      ],
      [15, 12, 8, 4, 0.7],
      compact ? 22 : 36,
      sides,
    ),
    ellipsoid([3, 18, 99], [12, 10, 19], sides),
    ellipsoid([3, 14, 119], [9, 5.8, 11], sides),
  ];
  for (const side of [-1, 1]) {
    parts.push(
      horn([side * 9 + 3, 24, 91], [side * 15 + 3, 43, 78], 3.8, sides),
      taper(
        [
          [side * 13, -7, 7],
          [side * 24, -26, 10],
          [side * 23, -35, 31],
        ],
        [7, 5, 2.1],
        compact ? 8 : 12,
        sides,
      ),
      taper(
        [
          [side * 11, -5, -39],
          [side * 28, -24, -52],
          [side * 26, -32, -30],
        ],
        [9, 5, 2.8],
        compact ? 8 : 12,
        sides,
      ),
    );
    for (let claw = -1; claw <= 1; claw++)
      parts.push(
        horn([side * 23 + claw * 2.2, -35, 31], [side * 23 + claw * 3, -39, 38], 1.1, 5),
        horn([side * 26 + claw * 2.2, -32, -30], [side * 26 + claw * 3, -37, -24], 1.1, 5),
      );
  }
  for (let k = 0; k < 10; k++) {
    const z = 68 - k * 20;
    const y = z > 20 ? 21 : z > -65 ? 18 : 3 - (k - 6) * 0.8;
    parts.push(horn([0, y, z], [2, y + 8 - k * 0.32, z - 5], 3.3 - k * 0.16, 5));
  }
  return combined(parts);
}

/** An original membranous wing, visible mostly as a distant moving silhouette.
 * Curved panels and articulated spars give it volume without a rig or external asset. */
function wingPoint(t: number, u: number, side: number): Point {
  const lift = Math.sin(Math.PI * t);
  const span = 205 * t;
  const leadZ = 21 * lift - 29 * t ** 3;
  const rear = 100 * Math.pow(lift, 0.65) * (0.82 + 0.18 * Math.sin(t * Math.PI * 6 + 0.6));
  const y = 24 * lift - 13 * t + Math.sin(u * Math.PI) * 10 * lift - u * lift * 12;
  return [side * span, y, leadZ - rear * u];
}

function wing(
  compact: boolean,
  side: number,
  scale: MeshStandardMaterial,
  membrane: MeshStandardMaterial,
) {
  const group = new Group();
  group.position.set(side * 15, 8, 17);
  const span = compact ? 18 : 30;
  const chord = compact ? 7 : 11;
  const vertices: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= span; i++)
    for (let j = 0; j <= chord; j++) {
      const t = i / span;
      const u = j / chord;
      vertices.push(...wingPoint(t, u, side));
      uv.push(t, u);
      if (i < span && j < chord) {
        const a = i * (chord + 1) + j;
        const b = a + chord + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  const skin = new BufferGeometry();
  skin.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  skin.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  skin.setIndex(idx);
  skin.computeVertexNormals();
  const spars: BufferGeometry[] = [
    taper(
      [0, 0.23, 0.52, 0.77, 1].map((t) => wingPoint(t, 0, side)),
      [7, 5, 3, 1.4, 0.6],
      compact ? 12 : 20,
      6,
    ),
  ];
  for (const t of [0.28, 0.48, 0.69, 0.87])
    spars.push(
      taper(
        [
          wingPoint(Math.max(0, t - 0.26), 0, side),
          wingPoint(t - 0.08, 0.48, side),
          wingPoint(t, 1, side),
        ],
        [3.1 - t * 1.5, 1.5, 0.5],
        compact ? 8 : 12,
        5,
      ),
    );
  group.add(new Mesh(skin, membrane), new Mesh(combined(spars), scale));
  return group;
}

/** Deterministic scene-space fall of a distant dragon. The silhouette and
 * flight dimensions are artistic; the textual source describes its fall
 * breaking the peaks, not the shape or exact trajectory of the creature. */
export function wrathDragonPose(phase: number) {
  const travel = clamp((phase - 0.255) / 0.19);
  const fall = travel * travel;
  const hit = ease(0.36, 0.429, phase);
  // The creature tumbles into the central failing massif, not through the
  // still-upright eastern peak. Its nose pitches down and wings fold
  // under their own weight. The last trajectory descends into rock.
  const burial = ease(0.405, 0.432, phase);
  return {
    visible: phase >= 0.255 && phase <= 0.432,
    position: [
      -375 + 385 * ease(0.255, 0.422, phase),
      866 - 790 * fall - 185 * burial,
      -970 + 695 * ease(0.255, 0.423, phase),
    ] as Point,
    yaw: 0.42 - hit * 0.29,
    pitch: -0.1 + (1.22 + 0.08 * Math.sin(travel * 6)) * fall + hit * 0.28,
    bank: 0.16 + hit * 0.4,
    left: 0.08 + 0.36 * Math.sin(travel * 9 + 0.2) * (1 - hit) + hit * 1.17,
    right: -0.06 - 0.31 * Math.sin(travel * 9 + 0.7) * (1 - hit) - hit * 1.12,
  };
}

export function createWrathDragon(compact: boolean) {
  const root = new Group();
  root.name = 'Distant falling dragon above Thangorodrim (interpretive)';
  const figure = new Group();
  figure.scale.setScalar(1.15);
  root.add(figure);
  const scales = new MeshStandardMaterial({
    color: 0x232229,
    roughness: 0.84,
    metalness: 0.07,
    emissive: 0x171721,
    emissiveIntensity: 0.12,
  });
  const membrane = new MeshStandardMaterial({
    color: 0x35292e,
    roughness: 0.92,
    metalness: 0,
    side: DoubleSide,
    emissive: 0x17151c,
    emissiveIntensity: 0.1,
  });
  const trunk = new Mesh(body(compact), scales);
  const left = wing(compact, -1, scales, membrane);
  const right = wing(compact, 1, scales, membrane);
  figure.add(trunk, left, right);
  let disposed = false;
  return {
    root,
    update(phase: number, time: number) {
      if (disposed) return;
      const pose = wrathDragonPose(phase);
      root.visible = pose.visible;
      figure.position.set(...pose.position);
      figure.rotation.set(pose.pitch, pose.yaw, pose.bank, 'YXZ');
      const small = 0.035 * Math.sin(time * 2.8);
      left.rotation.z = pose.left + small;
      right.rotation.z = pose.right - small;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      figure.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      scales.dispose();
      membrane.dispose();
      root.clear();
    },
  };
}
