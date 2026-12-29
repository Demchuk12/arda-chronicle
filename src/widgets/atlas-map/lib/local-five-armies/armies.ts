import {
  BoxGeometry,
  CylinderGeometry,
  OctahedronGeometry,
  DynamicDrawUsage,
  DoubleSide,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ease, mix, random, GATE, TAU } from './timing';
import { riverGap } from './environment';

type Kind = 'elf' | 'man' | 'dwarf' | 'goblin' | 'wolf';
type Key = readonly [number, number, number, number]; // phase, x, z, heading
interface Formation {
  name: string;
  kind: Kind;
  desktop: number;
  phone: number;
  width: number;
  depth: number;
  color: number;
  keys: readonly Key[];
  delay?: number;
}
const F: readonly Formation[] = [
  {
    name: 'Woodland Elves on the southern arm',
    kind: 'elf',
    desktop: 440,
    phone: 220,
    width: 98,
    depth: 45,
    color: 0x8ea575,
    keys: [
      [0.19, -255, -90, 0],
      [0.28, -217, -2, 0],
      [0.38, -205, 45, 0.45],
      [0.46, -268, -84, 1.8],
      [0.6, -258, -78, 1.5],
      [0.7, -140, 36, 0.8],
      [0.79, -125, 58, 1.1],
    ],
  },
  {
    name: 'Bard’s Lake-men on the eastern arm',
    kind: 'man',
    desktop: 450,
    phone: 210,
    width: 94,
    depth: 48,
    color: 0x9cadcf,
    keys: [
      [0.19, 288, -119, 0],
      [0.28, 240, -49, 0],
      [0.37, 215, 98, -0.7],
      [0.46, 289, -94, -1.7],
      [0.6, 285, -65, -1.8],
      [0.7, 190, 60, -0.6],
      [0.79, 160, 85, 0],
    ],
  },
  {
    name: 'Dáin’s folk',
    kind: 'dwarf',
    desktop: 330,
    phone: 170,
    width: 74,
    depth: 48,
    color: 0xc6a45d,
    keys: [
      [0.19, 365, -62, -1],
      [0.28, 310, -33, -1],
      [0.38, 252, 82, -0.6],
      [0.46, 275, -110, -1.6],
      [0.55, 130, -225, -1.6],
      [0.63, 95, -130, -0.4],
      [0.7, 125, 40, 0.2],
      [0.79, 132, 78, 0.3],
    ],
  },
  {
    name: 'Goblins moving up the vale, western mass',
    kind: 'goblin',
    desktop: 900,
    phone: 350,
    width: 140,
    depth: 115,
    color: 0x514438,
    keys: [
      [0.19, -240, 514, Math.PI],
      [0.28, -195, 263, Math.PI],
      [0.38, -155, 120, Math.PI],
      [0.5, -162, 75, Math.PI],
      [0.6, -110, 38, Math.PI],
      [0.67, -125, 90, 0],
      [0.73, -211, 236, 0],
      [0.79, -280, 524, 0],
    ],
  },
  {
    name: 'Goblins moving up the vale, eastern mass',
    kind: 'goblin',
    desktop: 920,
    phone: 370,
    width: 130,
    depth: 125,
    color: 0x615044,
    keys: [
      [0.19, 165, 523, Math.PI],
      [0.28, 215, 290, Math.PI],
      [0.38, 200, 145, Math.PI],
      [0.5, 170, 53, Math.PI],
      [0.62, 120, -18, Math.PI],
      [0.68, 145, 75, 0],
      [0.74, 240, 278, 0],
      [0.79, 298, 586, 0],
    ],
  },
  {
    name: 'Goblins coming down from above, southern spur',
    kind: 'goblin',
    desktop: 290,
    phone: 130,
    width: 65,
    depth: 80,
    color: 0x605041,
    delay: 0.3,
    keys: [
      [0.3, -326, -458, 0.2],
      [0.4, -285, -254, 0.2],
      [0.51, -265, -135, 0],
      [0.61, -267, -115, 0],
      [0.67, -292, -195, 3],
      [0.76, -420, -285, 3],
    ],
  },
  {
    name: 'Goblins coming down from above, eastern spur',
    kind: 'goblin',
    desktop: 320,
    phone: 150,
    width: 65,
    depth: 78,
    color: 0x685345,
    delay: 0.31,
    keys: [
      [0.31, 338, -462, 0],
      [0.41, 312, -245, 0],
      [0.52, 302, -156, 0],
      [0.61, 301, -128, 0],
      [0.67, 320, -191, 3],
      [0.76, 430, -345, 3],
    ],
  },
  {
    name: 'Wolves on the flanks',
    kind: 'wolf',
    desktop: 170,
    phone: 75,
    width: 98,
    depth: 90,
    color: 0x4d4840,
    keys: [
      [0.19, 325, 440, Math.PI],
      [0.28, 275, 238, Math.PI],
      [0.4, 230, 155, Math.PI],
      [0.59, 191, 91, Math.PI],
      [0.67, 227, 150, 0],
      [0.79, 395, 510, 0],
    ],
  },
  {
    name: 'Thorin’s company at the gate',
    kind: 'dwarf',
    desktop: 24,
    phone: 18,
    width: 17,
    depth: 12,
    color: 0xd5bd7f,
    delay: 0.435,
    keys: [
      [0.435, GATE[0] + 28, GATE[1] + 12, 0],
      [0.5, 82, -455, 0],
      [0.58, 72, -220, 0],
      [0.64, 80, -138, 0],
      [0.7, 79, -153, 0],
      [0.79, 88, -155, 0],
    ],
  },
] as const;

export function formationAt(index: number, phase: number) {
  const keys = F[index].keys;
  let k = 0;
  while (k < keys.length - 2 && phase > keys[k + 1][0]) k++;
  const a = keys[k],
    b = keys[k + 1],
    u = ease(a[0], b[0], phase);
  return [mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u)] as const;
}
export const formationDescriptions = F.map((f) => f.name);
function paint(g: BufferGeometry, color: number) {
  const a = g.getAttribute('position'),
    c = new Color(color),
    v = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    v[i * 3] = c.r;
    v[i * 3 + 1] = c.g;
    v[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new Float32BufferAttribute(v, 3));
  return g;
}
/** Original silhouettes: symbolic representative ranks, not exact canonical counts or scale. */
function unit(kind: Kind, compact: boolean) {
  const dwarf = kind === 'dwarf',
    goblin = kind === 'goblin',
    wolf = kind === 'wolf';
  const parts: BufferGeometry[] = [];
  function bit(g: BufferGeometry, color: number, x: number, y: number, z: number) {
    const v = g.index ? g.toNonIndexed() : g;
    if (v !== g) g.dispose();
    parts.push(paint(v.translate(x, y, z), color));
  }
  if (wolf) {
    bit(new BoxGeometry(0.68, 0.58, 1.54), 0xb9b0a1, 0, 0.84, 0);
    bit(new OctahedronGeometry(0.4).scale(0.8, 0.9, 1.35), 0xd7c8b3, 0, 1.03, 0.93);
    for (const x of [-0.22, 0.22])
      for (const z of [-0.51, 0.53]) bit(new BoxGeometry(0.15, 0.75, 0.17), 0xb5ad9d, x, 0.37, z);
    if (!compact) bit(new BoxGeometry(0.18, 0.18, 0.78).rotateX(0.36), 0xb9b0a1, 0, 0.94, -1.02);
  } else {
    const height = dwarf ? 1.49 : goblin ? 1.73 : 1.95,
      body = dwarf ? 0.72 : 0.55,
      legs = height * 0.42;
    // Compact ranks retain a torso, helmet and separated leg silhouette but
    // omit tiny geometry that cannot contribute a pixel at the larger scale.
    if (compact) {
      bit(new BoxGeometry(body * 0.7, legs, 0.27), 0x918a7d, 0, legs * 0.5, 0);
      bit(new BoxGeometry(body, height * 0.45, 0.43), 0xf3ebdd, 0, legs + height * 0.18, 0);
      bit(new OctahedronGeometry(height * 0.15), 0xd4d0c5, 0, height * 0.86, 0);
      bit(
        new BoxGeometry(body * 0.76, height * 0.27, 0.08),
        0xb9b5a5,
        -body * 0.36,
        height * 0.56,
        0.22,
      );
    } else {
      for (const side of [-1, 1])
        bit(new BoxGeometry(body * 0.36, legs, 0.32), 0x938c80, side * body * 0.25, legs * 0.5, 0);
      bit(
        new CylinderGeometry(body * 0.52, body * 0.66, height * 0.4, 4),
        0xf3ebdd,
        0,
        legs + height * 0.18,
        0,
      );
      bit(new OctahedronGeometry(height * 0.14), 0xd4d0c5, 0, height * 0.89, 0);
      const shield = dwarf
        ? new CylinderGeometry(0.34, 0.34, 0.08, 5).rotateX(Math.PI / 2)
        : new BoxGeometry(0.31, height * 0.36, 0.09);
      bit(shield, 0xc8c1ae, -body * 0.5, height * 0.56, 0.19);
      bit(
        new BoxGeometry(0.065, height * 0.83, 0.065).rotateZ(-0.12),
        0xbfb6a3,
        body * 0.52,
        height * 0.63,
        0.08,
      );
    }
  }
  const g = mergeGeometries(parts)!;
  parts.forEach((v) => v.dispose());
  return g;
}
export function createArmies(compact: boolean, h: (x: number, z: number) => number) {
  const root = new Group();
  root.name = 'Moving representative army ranks and flanking silhouettes';
  const geometries = new Map<Kind, BufferGeometry>(),
    material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.91 });
  const o = new Object3D(),
    rng = random(7822);
  const flagGeometry = new BufferGeometry();
  flagGeometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        0, 0, 0, 0.11, 0, 0, 0.11, 7.8, 0, 0, 7.8, 0, 0.1, 7.75, 0, 3.4, 7.28, 0.7, 3.1, 5.65, 0.2,
        0.1, 5.5, 0,
      ],
      3,
    ),
  );
  flagGeometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  flagGeometry.computeVertexNormals();
  const flagMat = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.92 });
  const formations = F.map((f, i) => {
    if (!geometries.has(f.kind)) geometries.set(f.kind, unit(f.kind, compact));
    const count = compact ? Math.ceil(f.phone * 0.82) : Math.ceil(f.desktop * 0.85),
      mesh = new InstancedMesh(geometries.get(f.kind)!, material, count);
    mesh.name = f.name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const cols = Math.max(3, Math.round(Math.sqrt((count * f.width) / f.depth))),
      rows = Math.ceil(count / cols);
    const points = Array.from({ length: count }, (_, j) => ({
      x:
        (((j % cols) + (Math.floor(j / cols) % 2) * 0.35) / (cols - 1) - 0.5) *
          f.width *
          (0.82 + 0.2 * rng()) +
        (rng() - 0.5) * (f.kind === 'goblin' ? 8 : 3.8),
      z:
        (Math.floor(j / cols) / Math.max(1, rows - 1) - 0.5) * f.depth +
        (rng() - 0.5) * (f.kind === 'goblin' ? 9 : 4),
      step: rng() * TAU,
      size: 1.38 + rng() * 0.31,
      lean: rng() * 0.25 - 0.125,
    }));
    for (let j = 0; j < count; j++)
      mesh.setColorAt(j, new Color(f.color).multiplyScalar(0.89 + rng() * 0.4));
    root.add(mesh);
    const flags = new InstancedMesh(
      flagGeometry,
      flagMat,
      i === 8 ? 1 : f.kind === 'wolf' ? 0 : compact ? 3 : 5,
    );
    flags.frustumCulled = false;
    for (let j = 0; j < flags.count; j++)
      flags.setColorAt(j, new Color(f.color).multiplyScalar(f.kind === 'goblin' ? 0.65 : 1.35));
    root.add(flags);
    return { mesh, points, i, f, flags };
  });
  function update(phase: number, time: number) {
    for (const { mesh, points, i, f, flags } of formations) {
      mesh.visible = phase >= (f.delay ?? 0);
      flags.visible = mesh.visible;
      if (!mesh.visible) continue;
      const [cx, cz, angle] = formationAt(i, phase),
        a = Math.sin(angle),
        b = Math.cos(angle);
      const fight = ease(0.29, 0.4, phase) * (1 - ease(0.68, 0.75, phase));
      for (let j = 0; j < points.length; j++) {
        const p = points[j],
          drift = f.kind === 'goblin' || f.kind === 'wolf' ? fight * 3.5 : fight * 1.7;
        let x = cx + p.x * b + p.z * a + Math.sin(p.step + time * 2.3) * drift,
          z = cz - p.x * a + p.z * b + Math.cos(p.step + time * 1.7) * drift;
        // If a representative rank intersects the river channel, stand on the
        // closest bank, rather than marching on the water surface.
        if (h(x, z) < -1.1) {
          const candidates = [
            [x + 18, z],
            [x - 18, z],
            [x, z + 18],
            [x, z - 18],
          ];
          const dry = candidates.find(([u, v]) => h(u, v) > -0.5 && riverGap(u, v) > 10);
          if (dry) {
            x = dry[0];
            z = dry[1];
          }
        }
        const walk = Math.sin(time * (f.kind === 'wolf' ? 11 : 7.5) + p.step),
          scale = p.size * (i === 8 ? 1.24 : 1);
        o.position.set(x, Math.max(-0.6, h(x, z)) + 0.1 + Math.abs(walk) * 0.11, z);
        o.rotation.set(
          walk * 0.045,
          angle + p.lean + fight * Math.sin(p.step + time) * 0.15,
          walk * 0.025,
        );
        o.scale.setScalar(scale);
        o.updateMatrix();
        mesh.setMatrixAt(j, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < flags.count; k++) {
        const offset = (k - Math.floor(flags.count / 2)) * Math.min(16, f.width * 0.2),
          x = cx + offset * b,
          z = cz - offset * a;
        o.position.set(x, h(x, z), z);
        o.scale.setScalar(i === 8 ? 0.86 : 1);
        o.rotation.set(0.04 * Math.sin(time * 4 + k), angle + Math.sin(time * 2 + k) * 0.17, 0);
        o.updateMatrix();
        flags.setMatrixAt(k, o.matrix);
      }
      flags.instanceMatrix.needsUpdate = true;
    }
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      geometries.forEach((g) => g.dispose());
      material.dispose();
      flagGeometry.dispose();
      flagMat.dispose();
      root.clear();
    },
  };
}
