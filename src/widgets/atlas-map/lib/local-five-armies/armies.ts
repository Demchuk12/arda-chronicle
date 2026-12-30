import {
  OctahedronGeometry,
  DynamicDrawUsage,
  DoubleSide,
  PlaneGeometry,
  ShaderMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Uint8BufferAttribute,
  Color,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  applyCinematicSurface,
  createCinematicSurfaceTexture,
  surfaceKind,
} from '../cinematic-surface';
import { ease, mix, random, GATE, TAU } from './timing';
import { onBattleRiver } from './environment';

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
/** A tiny hewn tapered volume rather than a Lego box. */
function tapered(
  sides: number,
  lowX: number,
  lowZ: number,
  topX: number,
  topZ: number,
  height: number,
) {
  const p: number[] = [],
    ix: number[] = [];
  for (const [y, rx, rz] of [
    [0, lowX, lowZ],
    [height, topX, topZ],
  ])
    for (let i = 0; i < sides; i++) {
      const a = ((i + 0.5) * TAU) / sides;
      p.push(rx * Math.cos(a), y, rz * Math.sin(a));
    }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    ix.push(i, j + sides, j, i, i + sides, j + sides);
  }
  for (let i = 1; i < sides - 1; i++) {
    ix.push(0, i, i + 1, sides, sides + i + 1, sides + i);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const flat = g.toNonIndexed();
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}
function shield(width: number, height: number, depth: number) {
  const g = new BufferGeometry(),
    p: number[] = [],
    ix: number[] = [];
  const outline = [
    [-width * 0.5, height * 0.45],
    [width * 0.5, height * 0.45],
    [width * 0.46, -height * 0.15],
    [0, -height * 0.55],
    [-width * 0.46, -height * 0.15],
  ];
  for (const z of [0, depth]) for (const [x, y] of outline) p.push(x, y, z);
  for (let i = 1; i < 4; i++) ix.push(0, i + 1, i, 5, 5 + i, 6 + i);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    ix.push(i, j, 5 + j, i, 5 + j, 5 + i);
  }
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const flat = g.toNonIndexed();
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}
const PALETTE = {
  elf: { cloth: 0x819367, leather: 0x554b39, steel: 0x909b96, skin: 0xb49f82, shield: 0x536845 },
  man: { cloth: 0x8196ad, leather: 0x514639, steel: 0x91999f, skin: 0xb29d87, shield: 0x5b7087 },
  dwarf: { cloth: 0x988461, leather: 0x604d37, steel: 0xb8b7af, skin: 0xaa937a, shield: 0xab8f60 },
  goblin: { cloth: 0x5e5548, leather: 0x403a30, steel: 0x66635d, skin: 0x827e69, shield: 0x5e5142 },
} as const;
/** Original representative silhouettes with cloth, alloy, hide and skin
 * differentiated by surface; no assertion of exact scale or equipment. */
function unit(kind: Kind, compact: boolean) {
  const parts: BufferGeometry[] = [];
  function bit(
    g: BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    leg = 0,
    top = 1,
  ) {
    const v = g.index ? g.toNonIndexed() : g;
    if (v !== g) g.dispose();
    v.translate(x, y, z);
    v.deleteAttribute('uv');
    paint(v, color);
    const pos = v.getAttribute('position'),
      gait = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++)
      gait[i] = leg * Math.max(0, Math.min(1, (top - pos.getY(i)) / Math.max(0.01, top)));
    v.setAttribute('aGait', new Float32BufferAttribute(gait, 1));
    // Physical surfaces encoded in the same merged geometry: forged fittings,
    // woven clothing and wooden shields keep distinct roughness and colour.
    const palette = kind === 'wolf' ? undefined : PALETTE[kind];
    const surface =
      !palette || color === palette.skin
        ? surfaceKind.plain
        : color === palette.steel
          ? surfaceKind.metal
          : color === palette.shield
            ? surfaceKind.timber
            : surfaceKind.canvas;
    v.setAttribute(
      'surfaceKind',
      new Uint8BufferAttribute(new Uint8Array(pos.count).fill(surface), 1),
    );
    parts.push(v);
  }
  if (kind === 'wolf') {
    // An angular canine body, long muzzle, ears and opposite strides,
    // instead of the earlier near-camera rectangular silhouette.
    bit(tapered(5, 0.38, 0.36, 0.29, 0.33, 1.42).rotateX(Math.PI / 2), 0x776e60, 0, 0.82, -0.73);
    bit(new OctahedronGeometry(0.4).scale(0.83, 0.85, 1.51), 0x928572, 0, 1.05, 0.86);
    for (const side of [-1, 1]) {
      bit(
        tapered(3, 0.06, 0.065, 0.12, 0.1, 0.25).rotateZ(side * 0.13),
        0x6a6054,
        side * 0.16,
        1.19,
        0.74,
      );
      for (const z of [-0.49, 0.52])
        bit(
          tapered(3, 0.105, 0.115, 0.13, 0.11, 0.74),
          0x655d51,
          side * 0.23,
          0,
          z,
          side * Math.sign(z),
          0.74,
        );
    }
    bit(
      tapered(3, 0.035, 0.035, 0.12, 0.12, 0.73).rotateX(-Math.PI * 0.35),
      0x6a6054,
      0,
      0.95,
      -1.15,
    );
  } else {
    const dwarf = kind === 'dwarf',
      goblin = kind === 'goblin',
      height = dwarf ? 1.49 : goblin ? 1.73 : 1.95,
      body = dwarf ? 0.68 : 0.52,
      legs = height * 0.42,
      p = PALETTE[kind];
    for (const side of [-1, 1])
      bit(
        tapered(3, body * 0.2, 0.135, body * 0.24, 0.18, legs),
        p.leather,
        side * body * 0.26,
        0,
        0,
        side,
        legs,
      );
    bit(
      tapered(4, body * 0.47, 0.22, body * 0.7, 0.26, height * 0.41).rotateY(Math.PI * 0.25),
      p.cloth,
      0,
      legs * 0.92,
      0,
    );
    // The compact head is sculpted by two simple, readable materials; the
    // desktop adds a distinct helmet rim and arm silhouettes.
    bit(
      new OctahedronGeometry(height * 0.143).scale(0.83, 0.82, 0.87),
      p.skin,
      0,
      height * 0.855,
      0.025,
    );
    if (!goblin || !compact)
      bit(
        tapered(3, height * 0.13, height * 0.125, height * 0.025, height * 0.025, height * 0.11),
        p.steel,
        0,
        height * 0.86,
        0.02,
      );
    const shieldG = compact
      ? tapered(3, 0.19, 0.025, 0.23, 0.04, height * 0.29).rotateZ(-0.1)
      : shield(0.43, height * 0.34, 0.09);
    bit(shieldG, p.shield, -body * 0.56, height * 0.5, 0.22);
    if (!compact) {
      for (const side of [-1, 1])
        bit(
          tapered(4, 0.096, 0.09, 0.12, 0.13, height * 0.3).rotateZ(side * 0.2),
          p.cloth,
          side * body * 0.57,
          height * 0.41,
          0,
        );
      // Offset darker cloak/coat panel and a lighter shoulder trim.
      bit(
        tapered(4, body * 0.5, 0.11, body * 0.43, 0.13, height * 0.32).rotateY(Math.PI * 0.25),
        p.leather,
        0,
        height * 0.44,
        -0.19,
      );
      bit(tapered(4, 0.09, 0.08, 0.12, 0.09, height * 0.13), p.steel, 0, height * 0.78, 0);
    }
  }
  const g = mergeGeometries(parts)!;
  parts.forEach((v) => v.dispose());
  return g;
}
const bankOffsets = [
  [16, 0],
  [-16, 0],
  [0, 16],
  [0, -16],
  [23, 0],
  [-23, 0],
  [0, 23],
  [0, -23],
  [20, 20],
  [-20, 20],
  [20, -20],
  [-20, -20],
] as const;

export function createArmies(compact: boolean, h: (x: number, z: number) => number) {
  const root = new Group();
  root.name = 'Moving representative army ranks and flanking silhouettes';
  const geometries = new Map<Kind, BufferGeometry>(),
    material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.91 });
  const gaitClock = { value: 0 },
    gaitStrength = { value: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms['gaitClock'] = gaitClock;
    shader.uniforms['gaitStrength'] = gaitStrength;
    shader.vertexShader =
      'attribute float aGait; uniform float gaitClock,gaitStrength;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float seed=instanceMatrix[3].x*.123 + instanceMatrix[3].z*.086;
      float stride=sin(gaitClock*7.1+seed)*aGait*gaitStrength;
      transformed.z+=stride*.28;
      transformed.y+=max(0.,stride)*.13;`,
    );
  };
  material.customProgramCacheKey = () => 'five-armies-articulated-ranks-v2';
  const grain = createCinematicSurfaceTexture();
  applyCinematicSurface(material, grain, { period: 0.56, kind: 'attribute' });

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
  flagGeometry.setAttribute(
    'surfaceKind',
    new Uint8BufferAttribute(
      [
        surfaceKind.timber,
        surfaceKind.timber,
        surfaceKind.timber,
        surfaceKind.timber,
        surfaceKind.canvas,
        surfaceKind.canvas,
        surfaceKind.canvas,
        surfaceKind.canvas,
      ],
      1,
    ),
  );
  const flagMat = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.92 });
  applyCinematicSurface(flagMat, grain, { period: 2.8, kind: 'attribute' });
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
      mesh.setColorAt(j, new Color(0xffffff).multiplyScalar(0.76 + rng() * 0.31));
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
  const shadowG = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    shadowM = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;void main(){float d=length((u-.5)*2.);gl_FragColor=vec4(.08,.075,.066,.34*(1.-smoothstep(.13,1.,d)));}`,
    });
  const shadows = new InstancedMesh(
    shadowG,
    shadowM,
    formations.reduce((n, f) => n + f.mesh.count, 0),
  );
  shadows.frustumCulled = false;
  root.add(shadows);
  const so = new Object3D();
  let dryX = 0,
    dryZ = 0;
  function keepDry(x: number, z: number) {
    dryX = x;
    dryZ = z;
    if (!onBattleRiver(x, z) && h(x, z) > -0.7) return;
    for (const [dx, dz] of bankOffsets) {
      const u = x + dx,
        v = z + dz;
      if (!onBattleRiver(u, v) && h(u, v) > -0.7) {
        dryX = u;
        dryZ = v;
        return;
      }
    }
  }
  function update(phase: number, time: number) {
    gaitClock.value = time;
    gaitStrength.value = 0.65 + 0.35 * (1 - ease(0.73, 0.79, phase));
    let shadowIndex = 0;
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
        keepDry(x, z);
        x = dryX;
        z = dryZ;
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
        // Cheap, soft contact shadow on the exact terrain surface. The
        // aggregate uses one draw and avoids per-rank shadow-map passes.
        const sy = h(x, z);
        if (sy > -0.7) {
          so.position.set(x + 0.3, sy + 0.06, z + 0.12);
          so.rotation.y = angle;
          so.scale.set(scale * 0.38, 1, scale * (f.kind === 'wolf' ? 0.82 : 0.54));
          so.updateMatrix();
          shadows.setMatrixAt(shadowIndex++, so.matrix);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < flags.count; k++) {
        const offset = (k - Math.floor(flags.count / 2)) * Math.min(16, f.width * 0.2),
          x = cx + offset * b,
          z = cz - offset * a;
        keepDry(x, z);
        o.position.set(dryX, h(dryX, dryZ), dryZ);
        o.scale.setScalar(i === 8 ? 0.86 : 1);
        o.rotation.set(0.04 * Math.sin(time * 4 + k), angle + Math.sin(time * 2 + k) * 0.17, 0);
        o.updateMatrix();
        flags.setMatrixAt(k, o.matrix);
      }
      flags.instanceMatrix.needsUpdate = true;
    }
    shadows.count = shadowIndex;
    shadows.instanceMatrix.needsUpdate = true;
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      geometries.forEach((g) => g.dispose());
      material.dispose();
      grain.dispose();
      flagGeometry.dispose();
      flagMat.dispose();
      shadowG.dispose();
      shadowM.dispose();
      root.clear();
    },
  };
}
