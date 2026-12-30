import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Color,
  BufferGeometry,
  Shape,
  ShapeGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  applyCinematicSurface,
  createCinematicSurfaceTexture,
  surfaceKind,
} from '../cinematic-surface';
import { GATE, RAVENHILL, random, ease, mix, TAU } from './timing';
import { riverGap } from './environment';

type H = (x: number, z: number) => number;
interface Block {
  x: number;
  z: number;
  y: number;
  w: number;
  h: number;
  d: number;
  a: number;
}
const shape = [
  [132, -193],
  [157, -110],
  [183, -36],
  [167, 47],
  [106, 75],
  [45, 82],
  [-4, 110],
  [-70, 136],
  [-116, 119],
  [-145, 83],
  [-125, 12],
  [-97, -18],
  [-78, -88],
  [-5, -104],
  [65, -151],
] as const;
function inTown(x: number, z: number) {
  let yes = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = shape[i],
      [c, d] = shape[j];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes;
  }
  return yes;
}
function buildBlocks(h: H, compact: boolean) {
  const blocks: Block[] = [],
    rng = random(4005);
  // Dwindling irregular quay and empty, roofless houses in the former city.
  for (let i = 0; i < shape.length - 1; i++) {
    const [a, b] = shape[i],
      [c, d] = shape[i + 1],
      length = Math.hypot(c - a, d - b),
      n = Math.ceil(length / 10),
      rot = -Math.atan2(d - b, c - a);
    for (let j = 0; j < n; j++) {
      if (rng() < 0.19) continue;
      const u = (j + 0.5) / n,
        x = mix(a, c, u),
        z = mix(b, d, u);
      const tall = 1.8 + rng() * 2;
      blocks.push({
        x,
        z,
        y: h(x, z) + tall / 2 - 0.2,
        w: length / n + 0.2,
        h: tall,
        d: 2.1,
        a: rot,
      });
    }
  }
  const spread = compact ? 16 : 13;
  for (let z = -185; z < 140; z += spread)
    for (let x = -140; x < 182; x += spread) {
      const u = x + (rng() - 0.5) * 5,
        v = z + (rng() - 0.5) * 4;
      if (
        !inTown(u, v) ||
        riverGap(u, v) < 18 ||
        rng() < 0.29 ||
        Math.abs(u - 7) < 12 ||
        Math.abs(v + 35) < 11
      )
        continue;
      const a = (rng() - 0.5) * 0.7,
        hw = 3.9 + rng() * 1.4,
        hd = 4 + rng() * 1.3;
      for (let side = 0; side < 4; side++) {
        if (rng() < 0.18) continue;
        const ang = a + (side * Math.PI) / 2,
          sz = side % 2 ? hw : hd,
          along = side % 2 ? hd : hw;
        const bx = u + Math.cos(ang) * sz,
          bz = v + Math.sin(ang) * sz,
          tall = 1.3 + rng() * 4.9;
        blocks.push({
          x: bx,
          z: bz,
          y: h(bx, bz) + tall * 0.44,
          w: along * 1.45,
          h: tall,
          d: 0.85,
          a: Math.PI / 2 - ang,
        });
      }
    }
  return blocks;
}
/** Source: ch.17 gate barricade, ch.11 ruin settlement & Ravenhill watch-post.
 * Reconstructed stone shapes, not a film or surveyed layout. */
export function createLandmarks(h: H, compact: boolean) {
  const root = new Group();
  root.name = 'Dale ruins, Ravenhill watch post, blocked Front Gate';
  const g = new BoxGeometry(1, 1, 1),
    stone = new MeshStandardMaterial({ color: 0x918981, roughness: 0.94 }),
    dark = new MeshStandardMaterial({ color: 0x191c1c, roughness: 1 }),
    rubbleStone = new MeshStandardMaterial({ color: 0x918981, roughness: 0.96 }),
    watchStone = new MeshStandardMaterial({ color: 0x918981, roughness: 0.94 }),
    o = new Object3D();
  const grain = createCinematicSurfaceTexture();
  // Individual unit boxes remain the instanced geometry; use their local
  // scale for ruins and unjointed fallen stones, not a world-space decal.
  applyCinematicSurface(stone, grain, { period: 0.8, kind: surfaceKind.stone, course: 0.27 });
  applyCinematicSurface(rubbleStone, grain, { period: 0.78, kind: surfaceKind.stone });
  applyCinematicSurface(watchStone, grain, { period: 6, kind: surfaceKind.stone, course: 1.7 });
  const blocks = buildBlocks(h, compact),
    walls = new InstancedMesh(g, stone, blocks.length),
    rng = random(427);
  blocks.forEach((b, i) => {
    o.position.set(b.x, b.y, b.z);
    o.scale.set(b.w, b.h, b.d);
    o.rotation.set(0, b.a, 0);
    o.updateMatrix();
    walls.setMatrixAt(i, o.matrix);
    walls.setColorAt(i, new Color(0xffffff).multiplyScalar(0.7 + rng() * 0.25));
  });
  root.add(walls);
  const archPieces: BufferGeometry[] = [];
  const [gx, gz] = GATE,
    base = Math.max(1, h(gx + 24, gz + 5)),
    masonry = new MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }),
    rockRng = random(1304);
  // The gate already has authored solid voussoirs and joints. Add stone
  // microrelief without painting a second, conflicting coursing over them.
  applyCinematicSurface(masonry, grain, { period: 9, kind: surfaceKind.stone, vein: true });
  // Dressed gray ashlar follows the original Erebor city model, with a
  // darker recessed vault, not an applied flat facade. All pieces share one draw.
  function piece(raw: BufferGeometry, tone: number, variation = 1) {
    const v = raw.index ? raw.toNonIndexed() : raw;
    if (v !== raw) raw.dispose();
    v.deleteAttribute('uv');
    const color = new Color(tone).multiplyScalar(variation),
      n = v.getAttribute('position').count,
      colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const shade = 0.95 + 0.08 * rockRng();
      colors.set([color.r * shade, color.g * shade, color.b * shade], i * 3);
    }
    v.setAttribute('color', new Float32BufferAttribute(colors, 3));
    archPieces.push(v);
  }
  function stoneBox(
    x: number,
    y: number,
    z: number,
    w: number,
    t: number,
    d: number,
    tone = 0x787e80,
    rot = 0,
  ) {
    piece(new BoxGeometry(w, t, d).rotateZ(rot).translate(x, y, z), tone, 0.84 + rockRng() * 0.22);
  }
  // Solid annular voussoirs: each front face and side has real depth, and
  // the inner reveal can enter the mountain instead of exposing a cardboard cutout.
  function voussoir(
    inner: number,
    outer: number,
    a: number,
    b: number,
    front: number,
    back: number,
    tone: number,
  ) {
    const p: number[] = [],
      f = [
        0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3,
        7, 4, 3, 4, 0,
      ];
    for (const z of [front, back])
      for (const [r, t] of [
        [inner, a],
        [outer, a],
        [outer, b],
        [inner, b],
      ])
        p.push(gx + r * Math.cos(t), base + 19 + r * Math.sin(t), z);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.setIndex(f);
    const flat = g.toNonIndexed();
    g.dispose();
    flat.computeVertexNormals();
    piece(flat, tone, 0.83 + rockRng() * 0.23);
  }
  for (const side of [-1, 1]) {
    // Deep jambs and progressively lower, wider buttresses taper into the
    // actual asymmetric rock banks. Courses have subtly staggered joints.
    for (let j = 0; j < 5; j++) {
      stoneBox(gx + side * 21.2, base - 3 + (j + 0.5) * 4.4, gz - 1, 6.1, 4.32, 27, 0x747b80);
    }
    for (const [center, width, top, depth] of [
      [29, 10, 39, 28],
      [39, 12, 29, 32],
      [49, 13, 17, 35],
    ]) {
      const n = Math.ceil((top + 8) / 5.1),
        step = (top + 8) / n;
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n,
          w = width * (1 - 0.17 * u),
          z = gz - (center - 29) * 0.27 - 3 * u;
        stoneBox(
          gx + side * center,
          base - 8 + (j + 0.5) * step,
          z,
          w,
          step - 0.11,
          depth * (1 - 0.13 * u),
          0x747a7e,
        );
        if (j % 3 === 1)
          stoneBox(
            gx + side * center,
            base - 8 + (j + 0.5) * step,
            z + depth * 0.44,
            w * 0.53,
            step * 0.4,
            1.4,
            0x62696c,
          );
      }
      stoneBox(
        gx + side * center,
        base + top,
        gz - (center - 29) * 0.27 - 3,
        width * 0.86,
        1.4,
        depth * 0.9,
        0x8b9090,
      );
    }
    stoneBox(gx + side * 24.5, base - 4, gz + 4, 19, 7.8, 32, 0x646c70);
    // Low paved shoulder and parapet beside the water, with the foundation
    // sunk into local terrain. Exact dimensions are interpretive.
    const x = gx + side * 15.5;
    stoneBox(x, base - 1.8, gz + 14, 5.0, 4.2, 28, 0x656c6e);
    stoneBox(x - side * 2, base + 1.4, gz + 14, 1.0, 1.4, 27, 0x797f80);
  }
  const steps = compact ? 12 : 18;
  for (let i = 0; i < steps; i++) {
    const a = (Math.PI * i) / steps + 0.007,
      b = (Math.PI * (i + 1)) / steps - 0.007;
    voussoir(18.0, 23.2, a, b, gz + 13.2, gz - 16, 0x80858a);
    voussoir(23.5, 28.6, a, b, gz + 9.4, gz - 17, 0x6e777d);
    voussoir(16.8, 18.4, a, b, gz - 10, gz - 21, 0x4c545a);
  }
  // Over the arch, a recessed stepped cap and geometric relief; the
  // crown is partly consumed by talus rather than a bright suspended bar.
  stoneBox(gx, base + 47.2, gz - 5, 39, 3.6, 23, 0x70797d);
  stoneBox(gx, base + 50, gz - 8, 26, 2.0, 17, 0x687175);
  stoneBox(gx, base + 44.3, gz + 10, 4, 4, 1.1, 0x9b9f9f, Math.PI * 0.25);
  // Unequal, angular talus and two rock shoulders tie the hewn stonework
  // to the ground; keep the open arch and walking shelf clear.
  for (const side of [-1, 1])
    for (let k = 0; k < (compact ? 15 : 24); k++) {
      const x = gx + side * (38 + rockRng() * 40),
        z = gz - 28 + rockRng() * 45,
        r = 3 + rockRng() ** 1.3 * 12,
        y = h(x, z);
      const rock = new DodecahedronGeometry(1, 0).scale(
        r * (0.7 + rockRng() * 0.9),
        r * (0.4 + rockRng() * 0.65),
        r * (0.7 + rockRng() * 0.8),
      );
      rock
        .rotateY(rockRng() * TAU)
        .rotateZ((rockRng() - 0.5) * 0.5)
        .translate(x, y - r * 0.43, z);
      piece(rock, 0x777a7a, 0.72 + rockRng() * 0.37);
    }
  // Receding, fractured bedding behind the taller piers.
  for (const side of [-1, 1]) {
    const x = gx + side * (32 + rockRng() * 4),
      z = gz - 23,
      y = h(x, z) - 2;
    piece(
      new DodecahedronGeometry(1, 0)
        .scale(16, 16 + side * 4, 19)
        .rotateY(rockRng())
        .translate(x, y, z),
      0x72787a,
      0.91,
    );
  }
  const arch = mergeGeometries(archPieces)!;
  archPieces.forEach((g) => g.dispose());
  const gate = new Mesh(arch, masonry);
  root.add(gate);
  const voidShape = new Shape();
  voidShape.moveTo(-17, -base - 4);
  voidShape.lineTo(17, -base - 4);
  voidShape.lineTo(17, 19);
  voidShape.absarc(0, 19, 17, 0, Math.PI, false);
  voidShape.lineTo(-17, -base - 4);
  const voidG = new ShapeGeometry(voidShape, 12),
    voidMesh = new Mesh(voidG, dark);
  voidMesh.position.set(gx, base, gz - 8.5);
  root.add(voidMesh);
  const [rx, rz] = RAVENHILL,
    watchBase = h(rx, rz);
  const watchG = new CylinderGeometry(6.5, 8, 18, 8),
    watch = new Mesh(watchG, watchStone);
  watch.position.set(rx, watchBase + 8, rz);
  root.add(watch);
  const crownG = new CylinderGeometry(8, 6.5, 3, 8),
    crown = new Mesh(crownG, watchStone);
  crown.position.set(rx, watchBase + 17, rz);
  root.add(crown);
  const rubble = new InstancedMesh(g, rubbleStone, compact ? 36 : 60),
    ncol = compact ? 6 : 10;
  const rstate = Array.from({ length: rubble.count }, (_, i) => ({
    x: gx + ((i % ncol) - (ncol - 1) / 2) * 3.25,
    z: gz + 14 + rng() * 2,
    y: base + 1 + Math.floor(i / ncol) * 3.15,
    a: rng() * 0.24 - 0.12,
    t: rng(),
    w: 3 + rng() * 0.8,
  }));
  root.add(rubble);
  rubble.frustumCulled = false;
  const update = (phase: number, time: number) => {
    void time;
    rstate.forEach((b, i) => {
      const t = ease(0.435 + b.t * 0.025, 0.49 + b.t * 0.035, phase),
        x = b.x + (b.t - 0.5) * 16 * t,
        z = b.z + 17 * t;
      const y = mix(b.y, h(x, z) + 1.25, t) + Math.sin(Math.PI * t) * 5;
      o.position.set(x, y, z);
      o.scale.set(b.w, 3, 3.2);
      o.rotation.set(t * 1.5, b.a + t * (b.t - 0.5) * TAU, t * 0.72);
      o.updateMatrix();
      rubble.setMatrixAt(i, o.matrix);
    });
    rubble.instanceMatrix.needsUpdate = true;
  };
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      g.dispose();
      stone.dispose();
      rubbleStone.dispose();
      watchStone.dispose();
      grain.dispose();
      dark.dispose();
      arch.dispose();
      masonry.dispose();
      voidG.dispose();
      watchG.dispose();
      crownG.dispose();
      root.clear();
    },
  };
}
