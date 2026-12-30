import {
  BoxGeometry,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  BufferGeometry,
  Float32BufferAttribute,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  Shape,
} from 'three';
import { clamp, ease, fireAt, ignitionAt, random, roofFall, TAU, LAKE_IMPACT } from './timing';
import {
  applyCinematicSurface,
  createCinematicSurfaceTexture,
  surfaceKind,
} from '../cinematic-surface';

interface Timber {
  x: number;
  z: number;
  y: number;
  w: number;
  h: number;
  d: number;
  angle: number;
  tint: Color;
  ignition: number;
  delay: number;
}
interface House extends Timber {
  roofHeight: number;
  roofTint: Color;
  hall?: boolean;
  // The waterfront reconstruction is architectural, not an exact historical plan.
  form?: 'dwelling' | 'merchant' | 'storehouse';
}
const DECK = 3.5;
const CUTS = [-0.48, 0.77, 1.95, 3.21, 4.54];
const EDGE = [119, 143, 103, 132, 113];
const brown = new Color(0x79624c),
  char = new Color(0x291d1a);
const BODIES = [0x977c60, 0x84715d, 0x806557, 0xa48b72, 0x655043];
const ROOFS = [0x4a3931, 0x594438, 0x604738, 0x78513b, 0x51443d];

const sector = (a: number) => {
  const t = ((((a - CUTS[0]) % TAU) + TAU) % TAU) + CUTS[0];
  for (let i = 4; i >= 0; i--) if (t >= CUTS[i]) return i;
  return 0;
};
const angularDistance = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const lane = (x: number, z: number) =>
  Math.min(...CUTS.map((a) => angularDistance(Math.atan2(z, x), a))) * Math.hypot(x, z);
const inside = (x: number, z: number) => {
  const r = Math.hypot(x, z),
    a = Math.atan2(z, x);
  return r >= 32 && r < EDGE[sector(a)] && lane(x, z) > 6;
};

export function townPlan(compact: boolean) {
  const rng = random(2941);
  const decks: Timber[] = [],
    piles: Timber[] = [],
    homes: House[] = [],
    fragments: Timber[] = [];
  const piece = (
    x: number,
    z: number,
    y: number,
    w: number,
    h: number,
    d: number,
    angle: number,
    color: number | Color,
  ): Timber => ({
    x,
    z,
    y,
    w,
    h,
    d,
    angle,
    tint: new Color(color).multiplyScalar(0.83 + rng() * 0.26),
    ignition: ignitionAt(x, z),
    delay: rng() * 0.075,
  });
  // The circular pool and open radial boat lanes remain actual gaps, not
  // blue paint on one solid platform. Modular sections vary in footprint.
  for (let x = -144; x <= 144; x += 12)
    for (let z = -144; z <= 144; z += 12) {
      if (!inside(x, z) || !inside(x + 3, z + 3) || !inside(x - 3, z - 3)) continue;
      decks.push(piece(x, z, DECK - 0.36, 12.08, 0.72, 12.08, 0, brown));
      for (const [dx, dz] of [
        [-4.8, -4.8],
        [4.8, 4.8],
      ]) {
        const px = x + dx,
          pz = z + dz;
        piles.push(
          piece(px, pz, 0.5, 0.8 + rng() * 0.7, 8 + rng() * 1.9, 0.8 + rng() * 0.7, 0, 0x644932),
        );
      }
      if (rng() < 0.28) {
        fragments.push(
          piece(
            x + rng() * 4,
            z + rng() * 4,
            0.1,
            3 + rng() * 6,
            0.45,
            1.2 + rng() * 2,
            rng() * TAU,
            char,
          ),
        );
      }
    }
  // Unequal houses face the open market and foot lanes, with cross-street
  // sightlines rather than repetitive concentric roof circles.
  for (let r = 43; r < 132; r += 16) {
    const n = Math.floor((TAU * r) / 13);
    for (let i = 0; i < n; i++) {
      const t = (TAU * (i + 0.25 * (r % 3))) / n,
        x = Math.cos(t) * (r + rng() * 2),
        z = Math.sin(t) * (r + rng() * 2);
      if (
        !inside(x, z) ||
        lane(x, z) < 10 ||
        (x < -35 && Math.abs(z + 2) < 11) ||
        Math.hypot(x - 46, z + 30) < 22
      )
        continue;
      if (Math.hypot(x, z) > EDGE[sector(t)] - 7 || rng() < 0.16) continue;
      const width = 7.2 + rng() * 3.9,
        depth = 6.8 + rng() * 3.2,
        h = 4.1 + rng() * 4.6;
      homes.push({
        ...piece(
          x,
          z,
          DECK + h / 2,
          width,
          h,
          depth,
          -t + Math.PI / 2 + (rng() - 0.5) * 0.44,
          BODIES[Math.floor(rng() * BODIES.length)],
        ),
        roofHeight: 2.9 + rng() * 3.2,
        roofTint: new Color(ROOFS[Math.floor(rng() * ROOFS.length)]),
      });
    }
  }
  // The great house on the inner pool; the text describes its destruction.
  const hall = {
    ...piece(46, -30, DECK + 5.5, 20, 11, 29, -0.44, 0x997654),
    roofHeight: 8.2,
    roofTint: new Color(0x715040),
    hall: true,
  };
  hall.ignition = 0.395;
  hall.delay = 0.075;
  homes.push(hall);
  // Sloped timber piers on the rim, access to the pool, and the great bridge.
  for (let i = 0; i < 15; i++) {
    const t = (i * TAU) / 15 + 0.2,
      r = EDGE[sector(t)] - 4;
    const x = Math.cos(t) * r,
      z = Math.sin(t) * r;
    const dx = Math.cos(t),
      dz = Math.sin(t);
    decks.push(piece(x + dx * 10, z + dz * 10, DECK - 0.45, 5, 0.65, 22, -t + Math.PI / 2, brown));
    for (let k = 2; k <= 18; k += 8)
      piles.push(piece(x + dx * k, z + dz * k, 0.6, 1.1, 8.0, 1.1, 0, 0x644932));
  }
  // People deliberately cut the bridge before the attack. Its physical
  // gap is present in the first revealed frame, not caused by dragon fire.
  for (let x = -253; x <= -105; x += 7) {
    if (x < -172 && x > -218) continue;
    decks.push({
      ...piece(x, -2, DECK - 0.34, 7.1, 0.68, 9, 0, brown),
      ignition: x < -220 ? 0.47 : 0.415,
    });
    for (const z of [-5.7, 1.7])
      piles.push({ ...piece(x, z, 0.5, 1.25, 8.5, 1.25, 0, 0x72533b), ignition: 0.42 });
  }
  decks.push({ ...piece(-270, -2, DECK - 0.63, 25, 0.62, 9, 0, brown), ignition: 0.49 });
  for (const z of [-5.7, 1.7])
    piles.push({ ...piece(-260, z, 0.5, 1.2, 8.0, 1.2, 0, 0x72533b), ignition: 0.49 });
  for (let x = -217; x <= -173; x += 7) piles.push(piece(x, -2, -1.5, 1, 3.5, 1, 0, char));
  // Retain the original RNG stream, all building centres, the fire sites and
  // every pre-existing wreck. Make the ordinary roofs read as homes and
  // waterfront storehouses rather than identical tents in concentric rings.
  for (const [i, h] of homes.entries()) {
    if (!h.hall) {
      const choice = random(37041 + i * 193)();
      const shore = Math.hypot(h.x, h.z) > EDGE[sector(Math.atan2(h.z, h.x))] - 27;
      h.form = shore && choice < 0.64 ? 'storehouse' : choice > 0.65 ? 'merchant' : 'dwelling';
      if (h.form === 'storehouse') {
        h.h = h.h * 0.72;
        h.roofHeight = Math.min(2.65, h.roofHeight * 0.63);
        h.roofTint.multiplyScalar(0.9);
      } else if (h.form === 'merchant') {
        h.h = Math.max(7.2, h.h * 1.18);
        h.roofHeight = Math.max(3.7, h.roofHeight);
        h.tint.multiplyScalar(1.1);
      }
      h.y = DECK + h.h / 2;
    }
  }
  // A dry house may overhang a quay, but never float unsupported across a
  // boat lane. Add small, individually piled landing stages only under
  // footprint corners without existing deck; keep the pool and bridge gap.
  const existing = decks.slice();
  const point = (h: House, u: number, v: number) => ({
    x: h.x + u * Math.cos(h.angle) + v * Math.sin(h.angle),
    z: h.z - u * Math.sin(h.angle) + v * Math.cos(h.angle),
  });
  const covered = (x: number, z: number) =>
    existing.some((s) => {
      const dx = x - s.x,
        dz = z - s.z;
      return (
        Math.abs(dx * Math.cos(s.angle) - dz * Math.sin(s.angle)) <= s.w / 2 &&
        Math.abs(dx * Math.sin(s.angle) + dz * Math.cos(s.angle)) <= s.d / 2
      );
    });
  for (const h of homes) {
    const corners = [-0.43, 0.43].flatMap((u) =>
      [-0.43, 0.43].map((v) => point(h, u * h.w, v * h.d)),
    );
    const missing = corners.filter((c) => !covered(c.x, c.z));
    if (!missing.length) continue;
    // Below the original deck surface, so overlapping timber does not z-fight.
    decks.push({
      ...h,
      y: DECK - 0.27,
      w: h.w + 0.35,
      h: 0.44,
      d: h.d + 0.35,
      tint: brown.clone().multiplyScalar(0.92),
    });
    for (const c of missing)
      piles.push({
        ...c,
        y: 0.03,
        w: 1.1,
        h: 7.1,
        d: 1.1,
        angle: 0,
        tint: new Color(0x68503b),
        ignition: h.ignition,
        delay: h.delay,
      });
  }
  return {
    decks,
    piles,
    homes,
    fragments: compact ? fragments.filter((_, i) => i % 2 === 0) : fragments,
  };
}

function roofGeometry() {
  const shape = new Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0, 1);
  shape.lineTo(0.5, 0);
  shape.lineTo(0.44, 0);
  shape.lineTo(0, 0.88);
  shape.lineTo(-0.44, 0);
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
}

function gableGeometry() {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      [-0.44, 0, 0.5, 0.44, 0, 0.5, 0, 0.88, 0.5, 0.44, 0, -0.5, -0.44, 0, -0.5, 0, 0.88, -0.5],
      3,
    ),
  );
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1], 2));
  g.computeVertexNormals();
  return g;
}

function place(
  mesh: InstancedMesh,
  index: number,
  o: Object3D,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  a: number,
  rx = 0,
  rz = 0,
) {
  o.position.set(x, y, z);
  o.rotation.set(rx, a, rz);
  o.scale.set(sx, sy, sz);
  o.updateMatrix();
  mesh.setMatrixAt(index, o.matrix);
}

export function createSmaugTown(compact: boolean) {
  const root = new Group(),
    plan = townPlan(compact),
    o = new Object3D(),
    color = new Color();
  root.name = 'lake-town timber foundations, five quarters and the cut bridge';
  const box = new BoxGeometry(1, 1, 1),
    pole = new CylinderGeometry(0.5, 0.68, 1, compact ? 5 : 7),
    roof = roofGeometry(),
    lantern = new BoxGeometry(1, 1, 1),
    gable = gableGeometry();
  // Prepare original sawn boards with enough seam scale to read from the
  // lake camera. The UVs and structural poses remain unchanged through fire.
  const rng = random(441),
    pixels = new Uint8Array(128 * 128 * 4);
  const boardTones = Array.from({ length: 8 }, () => 205 + rng() * 26);
  const knots = Array.from({ length: 8 }, () => ({ x: rng() * TAU, y: 0.25 + rng() * 0.5 }));
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const plank = Math.floor(y / 16);
      const v = ((y % 16) + 0.5) / 16;
      const u = ((x + 0.5) / 128) * TAU;
      const knot = knots[plank];
      // Ring distortion around occasional board knots; periodic longitudinal
      // grain avoids a hard texture repeat across adjoining dock segments.
      const dx = Math.atan2(Math.sin(u - knot.x), Math.cos(u - knot.x));
      const r = Math.hypot(dx * 3.2, (v - knot.y) * 8.4);
      const burl = Math.exp(-r * r * 0.66);
      const fibre = Math.sin(TAU * (v * 5.5 + 0.14 * Math.sin(u * 2 + v * 3) + 0.28 * burl));
      const fine = Math.sin(TAU * (v * 12 + 0.1 * Math.cos(u * 3)));
      const wet = 0.5 + 0.5 * Math.sin(u * 2.0 + plank * 1.3);
      const seam = 1 - ease(0.04, 0.145, Math.min(v, 1 - v));
      const tone = Math.round(
        boardTones[plank] + 12 * fibre + 5 * fine - 13 * wet - 27 * burl - 67 * seam + rng() * 8,
      );
      const value = Math.max(0, Math.min(255, tone));
      pixels.set([value, value, value, 255], (y * 128 + x) * 4);
    }
  const tex = new DataTexture(pixels, 128, 128, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    map: tex,
    bumpMap: tex,
    bumpScale: 0.1,
  });
  const shinglePixels = new Uint8Array(256 * 256 * 4);
  const shingleTones = Array.from({ length: 16 * 16 }, () => 196 + rng() * 37);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const row = Math.floor(y / 16);
      const along = (x + (row % 2) * 8) % 256;
      const column = Math.floor(along / 16);
      const v = ((y % 16) + 0.5) / 16;
      const u = ((along % 16) + 0.5) / 16;
      const rowEdge = 1 - ease(0.04, 0.18, v);
      const sideEdge = 1 - ease(0.04, 0.13, Math.min(u, 1 - u));
      const grain = Math.sin(TAU * (u * 5.0 + 0.12 * Math.sin(v * TAU)));
      const tone = Math.round(
        shingleTones[row * 16 + column] + grain * 6 - 53 * rowEdge - 29 * sideEdge + rng() * 9,
      );
      const value = Math.max(0, Math.min(255, tone));
      shinglePixels.set([value, value, value, 255], (y * 256 + x) * 4);
    }
  const shingleTex = new DataTexture(shinglePixels, 256, 256, RGBAFormat);
  shingleTex.wrapS = shingleTex.wrapT = RepeatWrapping;
  shingleTex.magFilter = LinearFilter;
  shingleTex.minFilter = LinearMipmapLinearFilter;
  shingleTex.generateMipmaps = true;
  shingleTex.needsUpdate = true;
  const roofMat = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.81,
    map: shingleTex,
    bumpMap: shingleTex,
    bumpScale: 0.17,
  });

  // A wet round pile is not a siding board, and chimney caps are rough soot-
  // marked masonry rather than wood. Same instanced geometry and burn poses.
  const detailTex = createCinematicSurfaceTexture();
  const pileMat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.91 });
  const chimneyMat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  applyCinematicSurface(pileMat, detailTex, { period: 0.58, kind: surfaceKind.timber });
  applyCinematicSurface(chimneyMat, detailTex, {
    period: 0.58,
    kind: surfaceKind.stone,
    course: 0.3,
  });
  const windows = new MeshBasicMaterial({ color: 0xffffff });
  const mesh = (g: BufferGeometry, n: number, m = material) => {
    const inst = new InstancedMesh(g, m, n);
    inst.frustumCulled = false;
    root.add(inst);
    return inst;
  };
  const deck = mesh(box, plan.decks.length),
    pile = mesh(pole, plan.piles.length, pileMat),
    walls = mesh(box, plan.homes.length),
    roofs = mesh(roof, plan.homes.length, roofMat),
    caps = mesh(box, plan.homes.length, chimneyMat),
    gables = mesh(gable, plan.homes.length),
    debris = mesh(box, plan.fragments.length);
  const lamps = new InstancedMesh(lantern, windows, plan.homes.length * 3);
  lamps.frustumCulled = false;
  root.add(lamps);
  const trim = mesh(box, plan.homes.length * 8),
    braces = mesh(box, Math.ceil(plan.decks.length / 2)),
    shards = mesh(box, plan.homes.length);
  const local = new Object3D(),
    parent = new Matrix4(),
    product = new Matrix4();
  const beamTint = new Color(0x69503a),
    doorTint = new Color(0x5b422c);
  const detail = (
    idx: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    tint: Color,
    burn: number,
  ) => {
    local.position.set(x, y, z);
    local.rotation.set(0, 0, 0);
    local.scale.set(sx, sy, sz);
    local.updateMatrix();
    trim.setMatrixAt(idx, product.multiplyMatrices(parent, local.matrix));
    trim.setColorAt(idx, color.copy(tint).lerp(char, burn));
  };
  const parts = [deck, pile, walls, roofs, caps, debris, lamps, trim, braces, shards, gables];
  const lit = new Color(0xffc27d),
    dim = new Color(0x5b3a26);
  function update(phase: number, time: number) {
    for (const [i, s] of plan.decks.entries()) {
      const fall = roofFall(phase, s.ignition, s.delay + 0.018);
      const turn = fall * (i % 2 === 0 ? 0.35 : -0.43);
      place(
        deck,
        i,
        o,
        s.x + fall * Math.sin(i) * 1.7,
        s.y - fall * 5.7,
        s.z,
        s.w,
        Math.max(0.15, s.h * (1 - fall * 0.45)),
        s.d,
        s.angle,
        turn,
        turn * 0.45,
      );
      deck.setColorAt(
        i,
        color.copy(s.tint).lerp(char, ease(s.ignition + 0.015, s.ignition + 0.12, phase)),
      );
      if (i % 2 === 0) {
        place(
          braces,
          i / 2,
          o,
          s.x,
          1.6 - fall * 2.8,
          s.z,
          0.37,
          0.46,
          Math.min(s.w, s.d) * 0.82,
          s.angle + 0.67,
          0.36 + turn * 0.7,
          turn,
        );
        braces.setColorAt(
          i / 2,
          color.copy(beamTint).lerp(char, ease(s.ignition, s.ignition + 0.13, phase)),
        );
      }
    }
    for (const [i, s] of plan.piles.entries()) {
      const fall = ease(s.ignition + 0.09, s.ignition + 0.25, phase),
        h = s.h * (1 - fall * (0.24 + (i % 6) * 0.1));
      place(
        pile,
        i,
        o,
        s.x,
        s.y - (s.h - h) * 0.5,
        s.z,
        s.w,
        h,
        s.d,
        s.angle,
        fall * Math.sin(i) * 0.09,
        fall * Math.cos(i) * 0.14,
      );
      pile.setColorAt(i, color.copy(s.tint).lerp(char, ease(s.ignition, s.ignition + 0.14, phase)));
    }
    for (const [i, h] of plan.homes.entries()) {
      const progress = roofFall(phase, h.ignition, h.delay);
      const force = h.hall
        ? ease(0.555, 0.595, phase)
        : byImpact(h.x, h.z)
          ? ease(0.588, 0.635, phase)
          : 0;
      const fall = Math.max(progress, force),
        turn = (i % 2 === 0 ? 1 : -1) * fall * 0.96;
      const slump = fall * (h.h + 2.9) + ease(0.61, 0.74, phase) * fall * 8,
        x = h.x + fall * Math.sin(i * 0.8) * 3,
        z = h.z + fall * Math.cos(i * 0.65) * 3;
      const scale = 1; // Structures tumble and sink rather than shrinking.
      place(
        walls,
        i,
        o,
        x,
        h.y - slump,
        z,
        h.w * scale,
        h.h * scale,
        h.d * scale,
        h.angle,
        turn * 0.55,
        turn * 0.35,
      );
      walls.setColorAt(i, color.copy(h.tint).lerp(char, ease(h.ignition, h.ignition + 0.1, phase)));
      parent.copy(o.matrix);
      const burn = ease(h.ignition, h.ignition + 0.11, phase);
      // Corner posts, two horizontal sill beams and an inset human-scale door.
      // They inherit the entire collapsing wall pose rather than floating in place.
      detail(i * 8, -0.49, 0, 0.49, 0.055, 1.04, 0.065, beamTint, burn);
      detail(i * 8 + 1, 0.49, 0, 0.49, 0.055, 1.04, 0.065, beamTint, burn);
      detail(i * 8 + 2, -0.49, 0, -0.49, 0.055, 1.04, 0.065, beamTint, burn);
      detail(i * 8 + 3, 0.49, 0, -0.49, 0.055, 1.04, 0.065, beamTint, burn);
      detail(i * 8 + 4, 0, -0.43, 0.51, 1.02, 0.064, 0.04, beamTint, burn);
      detail(i * 8 + 5, 0, 0.42, 0.51, 1.04, 0.054, 0.04, beamTint, burn);
      detail(i * 8 + 6, 0.12, -0.29, 0.522, 0.13, 0.41, 0.045, doorTint, burn);
      // The floor is a continuous timber sill projecting just beyond the
      // boards. It ties the cantilevered ends into the added support piles.
      detail(i * 8 + 7, 0, -0.49, 0, 1.04, 0.065, 1.05, beamTint, burn);
      // A heavy rafter breaks free during roof failure, arcs then floats or sinks.
      const lift = 4 * fall * (1 - fall),
        visible = ease(0.05, 0.29, fall),
        heading = i * 1.23;
      place(
        shards,
        i,
        o,
        h.x + Math.sin(heading) * fall * 6,
        Math.max(0.18, h.y + h.h / 2 + h.roofHeight * 0.3 - (h.y + h.h / 2) * fall + lift),
        h.z + Math.cos(heading) * fall * 7,
        0.42 * visible,
        0.39 * visible,
        h.d * 0.58 * visible,
        h.angle + fall * 1.8,
        turn * 1.15,
        fall * 0.58,
      );
      shards.setColorAt(i, color.copy(beamTint).lerp(char, burn));

      place(
        roofs,
        i,
        o,
        x + fall * 2,
        h.y + h.h / 2 - slump * 0.93,
        z + fall * 2,
        (h.w + 1.5) * scale,
        h.roofHeight * scale,
        (h.d + 1.6) * scale,
        h.angle,
        -turn * 0.7,
        turn,
      );
      place(
        gables,
        i,
        o,
        x + fall * 2,
        h.y + h.h / 2 - slump * 0.93,
        z + fall * 2,
        (h.w + 1.5) * scale,
        h.roofHeight * scale,
        h.d * scale,
        h.angle,
        -turn * 0.7,
        turn,
      );
      gables.setColorAt(i, color.copy(h.tint).lerp(char, burn));
      roofs.setColorAt(
        i,
        color.copy(h.roofTint).lerp(char, ease(h.ignition + 0.02, h.ignition + 0.13, phase)),
      );
      place(
        caps,
        i,
        o,
        x - h.w * 0.18,
        h.y + h.h / 2 + h.roofHeight * 0.5 - slump,
        z - 0.5,
        0.94 * scale,
        (h.form === 'storehouse' ? 1.9 : 3.1) * scale,
        0.94 * scale,
        h.angle,
        turn,
        0,
      );
      caps.setColorAt(i, color.setHex(0x514a43).lerp(char, burn));
      for (let w = 0; w < 3; w++) {
        const u = (w - 1) * h.w * 0.28;
        const vx = x + u * Math.cos(h.angle) + h.d * 0.502 * Math.sin(h.angle);
        const vz = z - u * Math.sin(h.angle) + h.d * 0.502 * Math.cos(h.angle);
        const glow = fireAt(phase, h.ignition);
        place(
          lamps,
          i * 3 + w,
          o,
          vx,
          h.y - slump + h.h * 0.03,
          vz,
          0.66 * scale,
          1.2 * scale,
          0.1,
          h.angle,
          0,
          turn * 0.35,
        );
        const alive = (1 - fall) * (1 - 0.7 * ease(0.57, 0.7, phase));
        lamps.setColorAt(
          i * 3 + w,
          color
            .copy(dim)
            .lerp(lit, clamp(alive * 0.65 + glow * (0.26 + 0.15 * Math.sin(time * 3 + i))))
            .multiplyScalar(alive + 0.02),
        );
      }
    }
    for (const [i, s] of plan.fragments.entries()) {
      const show = ease(s.ignition + 0.05, s.ignition + 0.17, phase),
        a = 0.14 * Math.sin(time * 0.55 + i);
      place(
        debris,
        i,
        o,
        s.x + s.delay * show * 18,
        0.16 + Math.sin(i + time) * 0.17,
        s.z + show * Math.cos(i) * 7,
        s.w * show,
        s.h * show,
        s.d * show,
        s.angle + a,
        0,
        0.07 * Math.cos(time + i),
      );
      debris.setColorAt(i, char);
    }
    for (const part of parts) {
      part.instanceMatrix.needsUpdate = true;
      if (part.instanceColor) part.instanceColor.needsUpdate = true;
    }
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      for (const p of parts) p.dispose();
      box.dispose();
      pole.dispose();
      roof.dispose();
      lantern.dispose();
      gable.dispose();
      material.dispose();
      pileMat.dispose();
      chimneyMat.dispose();
      detailTex.dispose();
      tex.dispose();
      shingleTex.dispose();
      roofMat.dispose();
      windows.dispose();
      root.clear();
    },
  };
}

/** Only the quays on the falling dragon's path receive the first heavy wake. */
export function byImpact(x: number, z: number) {
  return Math.hypot(x - LAKE_IMPACT[0], z - LAKE_IMPACT[1]) < 65;
}
