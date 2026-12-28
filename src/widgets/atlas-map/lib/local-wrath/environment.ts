import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(x: number, z: number) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, z: number) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    u = smooth(0, 1, x - ix),
    v = smooth(0, 1, z - iz);
  return lerp(
    lerp(hash(ix, iz), hash(ix + 1, iz), u),
    lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u),
    v,
  );
}
function fractal(x: number, z: number) {
  return (
    noise(x, z) * 0.55 +
    noise(x * 2.13 + 39, z * 2.13) * 0.29 +
    noise(x * 4.71, z * 4.71 - 17) * 0.16
  );
}
function ellipse(
  x: number,
  z: number,
  cx: number,
  cz: number,
  long: number,
  short: number,
  a: number,
) {
  const dx = x - cx,
    dz = z - cz,
    u = dx * Math.cos(a) + dz * Math.sin(a),
    v = -dx * Math.sin(a) + dz * Math.cos(a);
  return Math.exp(-((u / long) ** 2 + (v / short) ** 2));
}

/** Each summit is an independent reconstruction of the three slag towers, not a survey. */
export const THANGORODRIM = [
  { x: -210, z: -228, height: 355, width: 247, depth: 264, start: 0.35, end: 0.51, turn: -1 },
  { x: 0, z: -250, height: 435, width: 260, depth: 285, start: 0.31, end: 0.47, turn: 0.65 },
  { x: 210, z: -214, height: 340, width: 242, depth: 250, start: 0.39, end: 0.55, turn: 1 },
] as const;

type Peak = (typeof THANGORODRIM)[number];

export function wrathCollapseProgress(phase: number, index: number) {
  const peak = THANGORODRIM[index];
  if (!peak) return 0;
  // Incipient shear, bulk rockslide, then the last lower ledges give way.
  const p = clamp((phase - peak.start) / (peak.end - peak.start));
  return 0.18 * smooth(0, 0.29, p) + 0.68 * smooth(0.16, 0.8, p) + 0.14 * smooth(0.63, 1, p);
}

function entranceClearing(x: number, z: number) {
  return smooth(138, 80, Math.abs(x)) * smooth(-62, -7, z) * (1 - smooth(130, 235, z));
}

function plainHeight(x: number, z: number) {
  const plain = -7 + 13 * (fractal(x / 220, z / 220) - 0.4) + 6 * (fractal(x / 49, z / 49) - 0.5);
  // Stable excavated approach in front of the underground entrance, not a
  // fortress sitting on top of the volcano. No terrain collapse under the gate.
  const gate = entranceClearing(x, z);
  const shoulder = 62 * ellipse(x, z, 0, -245, 560, 214, 0) * smooth(-22, -132, z);
  const western = 51 * ellipse(x, z, -485, -202, 300, 103, -0.47);
  const eastern = 43 * ellipse(x, z, 502, -188, 284, 116, 0.42);
  // The northern Ered Engrin is distant. Layered spurs framing the slag towers
  // keep the view spatial, while the open Anfauglith plain stretches south.
  const farAxis = -1420 + 128 * Math.sin(x / 360) + 58 * Math.sin(x / 180);
  const far =
    398 * Math.exp(-(((z - farAxis) / 317) ** 2)) * (0.38 + 0.64 * fractal(x / 150, z / 179));
  const spurs =
    112 * ellipse(x, z, -930, -790, 425, 134, -0.68) +
    128 * ellipse(x, z, 1120, -950, 485, 125, 0.59) +
    94 * ellipse(x, z, -1300, -390, 320, 132, -0.29);
  const mountainDetail = (far + spurs) * 0.24 * (fractal(x / 39, z / 39) - 0.5);
  return (plain + shoulder + western + eastern + far + spurs + mountainDetail) * (1 - gate);
}

function peakRaw(x: number, z: number, peak: Peak, index: number) {
  const u = (x - peak.x) / peak.width,
    v = (z - peak.z) / peak.depth;
  const a = Math.atan2(v, u);
  const r =
    Math.hypot(u, v) /
    (1 + 0.105 * Math.sin(a * 4 + index * 0.8) + 0.068 * Math.cos(a * 9 - index * 0.6));
  const core = peak.height * Math.pow(clamp(1 - r), 1.31);
  // Radial ridges and angular ravines reveal a rough, irregular slag mass.
  // Erosion is suppressed at the apex and at its continuous foot.
  const ribs =
    31 *
    Math.sin(a * 9 + r * 7 + noise(x / 35, z / 35) * 2.4) *
    smooth(0.08, 0.23, r) *
    (1 - smooth(0.68, 0.99, r));
  const jagged =
    27 * (fractal(x / 25, z / 25) - 0.5) * smooth(0.02, 0.18, r) * (1 - smooth(0.72, 1, r));
  return Math.max(0, core + (ribs + jagged) * clamp(1 - r + 0.1));
}

/** Shared finite reconstruction, so entrance and falling fixtures agree at both endpoints. */
function terrainPieces(x: number, z: number) {
  const base = plainHeight(x, z);
  const clear = 1 - entranceClearing(x, z);
  const raws = THANGORODRIM.map((p, i) => peakRaw(x, z, p, i) * clear);
  const weights = raws.map((v) => v ** 5);
  const sum = weights[0] + weights[1] + weights[2];
  const dominant = sum > 0 ? Math.pow(sum, 0.2) : 0;
  // A soft maximum joins the separate peaks at ragged saddles; normalized
  // contributions make independent collapses coherent wherever two ridges meet.
  const intact = weights.map((w) => (sum > 0 ? (dominant * w) / sum : 0));
  const end = intact.map((v, i) => {
    const peak = THANGORODRIM[i];
    const apron =
      29 * ellipse(x, z, peak.x + peak.turn * 46, peak.z + 110, 125, 91, 0.15 + peak.turn * 0.39);
    const tail =
      14 * ellipse(x, z, peak.x + peak.turn * 82, peak.z + 181, 148, 62, 0.2 + peak.turn * 0.45);
    const rough = 0.13 + 0.092 * fractal(x / 21 + i * 5, z / 21);
    // Shape of the fractured stump is uneven, not a uniformly scaled outline.
    return v * rough + (apron + tail) * smooth(-3, -82, z) * clear;
  });
  return { base, intact, end };
}

export function wrathHeight(x: number, z: number): number {
  const p = terrainPieces(x, z);
  return p.base + p.intact[0] + p.intact[1] + p.intact[2];
}
export function wrathAftermathHeight(x: number, z: number): number {
  const p = terrainPieces(x, z);
  return p.base + p.end[0] + p.end[1] + p.end[2];
}
export function wrathHeightAt(x: number, z: number, phase: number): number {
  const p = terrainPieces(x, z);
  return (
    p.base +
    p.intact.reduce((sum, v, i) => sum + lerp(v, p.end[i], wrathCollapseProgress(phase, i)), 0)
  );
}

function ashTexture() {
  const size = 128,
    data = new Uint8Array(size * size * 4);
  const tile = (x: number, z: number, period: number) => {
    const u = (x * period) / size,
      v = (z * period) / size,
      ix = Math.floor(u),
      iz = Math.floor(v);
    const a = smooth(0, 1, u - ix),
      b = smooth(0, 1, v - iz);
    const h = (i: number, j: number) => hash((i + period) % period, (j + period) % period);
    return lerp(lerp(h(ix, iz), h(ix + 1, iz), a), lerp(h(ix, iz + 1), h(ix + 1, iz + 1), a), b);
  };
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const broad = tile(x, z, 5),
        coarse = tile(x, z, 14),
        fine = tile(x, z, 39),
        grain = tile(x, z, 64);
      const strata =
        0.5 +
        0.27 * Math.sin(TAU * ((z * 5) / size + broad * 1.1)) +
        0.23 * Math.sin(TAU * ((z * 11) / size - coarse * 0.6));
      const fissure = smooth(0.025, 0.15, Math.abs(tile(x, z, 9) - tile(x + 21, z + 35, 9)));
      const rock = clamp(
        0.19 + 0.24 * broad + 0.18 * fine + 0.11 * grain + 0.15 * strata + 0.13 * fissure,
      );
      const ash = clamp(0.24 + 0.29 * coarse + 0.21 * fine + 0.26 * grain);
      const i = (z * size + x) * 4;
      data[i] = Math.round(rock * 255);
      data[i + 1] = Math.round(ash * 255);
      data[i + 2] = Math.round(broad * 255);
      data[i + 3] = 255;
    }
  const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  tex.colorSpace = NoColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function terrainGeometry(compact: boolean) {
  const n = compact ? 242 : 350;
  const count = (n + 1) ** 2;
  const positions = new Float32Array(count * 3),
    colors = new Float32Array(count * 3),
    uv = new Float32Array(count * 2);
  const grid = new Float32Array(count);
  const deltas = THANGORODRIM.map(() => new Float32Array(count * 3));
  const indices: number[] = [];
  // Concentrate physical grid resolution around the fortress and all three peaks.
  const axis = (i: number) => {
    const u = (2 * i) / n - 1;
    return 2300 * (0.29 * u + 0.71 * u ** 3);
  };
  const coords = Array.from({ length: n + 1 }, (_, i) => axis(i));
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        x = coords[i],
        z = coords[j] - 130;
      const p = terrainPieces(x, z);
      const y = p.base + p.intact[0] + p.intact[1] + p.intact[2];
      grid[k] = y;
      positions.set([x, y, z], k * 3);
      uv.set([x / 17, z / 17], k * 2);
      for (let m = 0; m < 3; m++) deltas[m][k * 3 + 1] = p.end[m] - p.intact[m];
      if (i < n && j < n) {
        const q = k + n + 1;
        indices.push(k, q, k + 1, k + 1, q, q + 1);
      }
    }
  const sample = (i: number, j: number) => grid[clamp(j, 0, n) * (n + 1) + clamp(i, 0, n)];
  const ash = new Color('#80736a'),
    darkAsh = new Color('#514c49');
  const stone = new Color('#545257'),
    darkRock = new Color('#2d3035');
  const scoria = new Color('#78584d'),
    color = new Color(),
    rockColor = new Color();
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        x = coords[i],
        z = coords[j] - 130,
        y = grid[k];
      const slope = Math.hypot(
        (sample(i + 1, j) - sample(i - 1, j)) /
          (coords[Math.min(n, i + 1)] - coords[Math.max(0, i - 1)]),
        (sample(i, j + 1) - sample(i, j - 1)) /
          (coords[Math.min(n, j + 1)] - coords[Math.max(0, j - 1)]),
      );
      const variation = fractal(x / 75, z / 75);
      color.copy(darkAsh).lerp(ash, 0.18 + 0.74 * variation);
      rockColor.copy(darkRock).lerp(stone, 0.25 + 0.75 * fractal(x / 34, z / 37));
      const rise = smooth(28, 190, y),
        exposure = clamp(smooth(0.14, 0.96, slope) * 0.7 + rise * 0.26);
      color
        .lerp(rockColor, exposure)
        .lerp(scoria, 0.25 * smooth(20, 130, y) * fractal(x / 62, z / 62));
      color.multiplyScalar(0.82 + 0.25 * variation);
      colors.set([color.r, color.g, color.b], k * 3);
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const originalNormal = geo.attributes['normal'].array as Float32Array;
  const morphNormals: BufferAttribute[] = [];
  for (const d of deltas) {
    const vertex = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i++) vertex[i] = positions[i] + d[i];
    const tmp = new BufferGeometry();
    tmp.setAttribute('position', new BufferAttribute(vertex, 3));
    tmp.setIndex(geo.index);
    tmp.computeVertexNormals();
    const nrm = tmp.attributes['normal'].array as Float32Array;
    const relative = new Float32Array(nrm.length);
    for (let i = 0; i < nrm.length; i++) relative[i] = nrm[i] - originalNormal[i];
    morphNormals.push(new BufferAttribute(relative, 3));
    tmp.dispose();
  }
  geo.morphAttributes['position'] = deltas.map((d) => new BufferAttribute(d, 3));
  geo.morphAttributes['normal'] = morphNormals;
  geo.morphTargetsRelative = true;
  return geo;
}

function terrainMaterial(tex: DataTexture) {
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.97,
    bumpMap: tex,
    bumpScale: 1.4,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms['wrathRockDetail'] = { value: tex };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 wrathPoint; varying vec3 wrathNormal;',
      )
      .replace(
        '#include <morphnormal_vertex>',
        '#include <morphnormal_vertex>\nwrathNormal=objectNormal;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwrathPoint=position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D wrathRockDetail; varying vec3 wrathPoint; varying vec3 wrathNormal;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 w=pow(abs(normalize(wrathNormal)),vec3(3.));w/=max(dot(w,vec3(1.)),.001);
        vec3 strataP=wrathPoint/vec3(19.,9.5,21.);
        vec3 p=wrathPoint/17.;
        float stone=texture2D(wrathRockDetail,strataP.yz).r*w.x+texture2D(wrathRockDetail,p.xz).r*w.y+texture2D(wrathRockDetail,strataP.xy).r*w.z;
        float ash=texture2D(wrathRockDetail,p.xz).g;
        float broad=texture2D(wrathRockDetail,wrathPoint.xz/78.9).b;
        float erode=texture2D(wrathRockDetail,wrathPoint.xz/42.3+vec2(.37,.61)).r;
        float slope=1.-abs(normalize(wrathNormal).y);
        float side=smoothstep(.06,.35,slope);
        float bedding=.5+.27*sin(wrathPoint.y*.47+broad*7.+wrathPoint.x*.034)
          +.23*sin(wrathPoint.y*.83-erode*9.+wrathPoint.z*.018);
        vec2 seamX=vec2(wrathPoint.z/14.1+erode*.42,wrathPoint.y/41.);
        vec2 seamZ=vec2(wrathPoint.x/13.5-broad*.36,wrathPoint.y/39.);
        float fissure=texture2D(wrathRockDetail,seamX).r*w.x+texture2D(wrathRockDetail,seamZ).r*w.z+broad*w.y;
        float rockShade=(.43+stone*.84)*(.80+.19*bedding+.28*smoothstep(.39,.64,fissure))*(.76+.39*broad);
        diffuseColor.rgb *= mix((.60+ash*.60)*(.74+.39*broad),rockShade,side);
      `,
      );
  };
  mat.customProgramCacheKey = () => 'wrath-slag-terrain-v1';
  return mat;
}

interface Fragment {
  peak: number;
  start: number;
  end: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
  sx: number;
  sy: number;
  sz: number;
  rx: number;
  ry: number;
  rz: number;
  spin: number;
}

function rockGeometry(detail: number) {
  const g = new IcosahedronGeometry(1, detail),
    p = g.attributes['position'];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const rugged =
      0.8 +
      0.21 * Math.abs(Math.sin(x * 13.1 + y * 9.7 + z * 11.9)) +
      0.1 * Math.sin(x * 19 - z * 17);
    p.setXYZ(i, x * rugged, y * rugged, z * rugged);
  }
  g.computeVertexNormals();
  return g;
}

function makeFragments(compact: boolean, major: boolean) {
  const count = major ? (compact ? 27 : 48) : compact ? 100 : 225;
  const geo = rockGeometry(major ? 1 : 0);
  const mat = new MeshStandardMaterial({ roughness: 0.98, flatShading: true });
  const mesh = new InstancedMesh(geo, mat, count);
  const obj = new Object3D(),
    c = new Color();
  const dark = new Color('#39383b'),
    light = new Color('#736763');
  const data: Fragment[] = [];
  for (let i = 0; i < count; i++) {
    const peakIndex = i % 3,
      peak = THANGORODRIM[peakIndex];
    const seed = i + (major ? 100 : 700);
    // Front and lateral crown facets tear away in separated angular blocks.
    const a = 0.1 + hash(seed, 12) * (Math.PI - 0.2);
    const r = (major ? 24 : 45) + (major ? 82 : 152) * hash(seed, 17);
    const x = peak.x + Math.cos(a) * r,
      z = peak.z + Math.sin(a) * r * 0.8;
    let sx = (major ? 9 : 1.4) + (major ? 16 : 6.5) * hash(seed, 27);

    const descend = (major ? 66 : 93) + (major ? 120 : 204) * hash(seed, 49);
    const fallX = x + Math.cos(a + peak.turn * 0.47) * descend + peak.turn * 28;
    const fallZ = z + Math.sin(a + 0.14) * descend * 0.9;
    // Keep the front plain accessible, but leave landslide rubble at the fortress shoulder.
    const toZ = Math.min(major ? -38 : 92, fallZ);
    // Fortress's own stones provide the large close collapse. Keep the mountain
    // avalanche slabs behind the entry, smaller across the close central approach.
    if (Math.abs(fallX) < 160 && toZ > -90) sx *= major ? 0.65 : 0.73;
    const sy = sx * (major ? 0.43 + 0.48 * hash(seed, 33) : 0.62 + 0.62 * hash(seed, 33));
    const sz = sx * (major ? 0.8 + 0.65 * hash(seed, 51) : 0.65 + 0.55 * hash(seed, 51));
    const y = wrathHeight(x, z) - sy * 0.9;
    const toY = wrathAftermathHeight(fallX, toZ) + Math.min(sx, sy, sz) * 0.35;
    const start = peak.start + 0.013 + 0.038 * hash(seed, 55);
    const end = Math.min(0.592, peak.end + 0.008 + 0.027 * hash(seed, 71));
    data.push({
      peak: peakIndex,
      start,
      end,
      fromX: x,
      fromY: y,
      fromZ: z,
      toX: fallX,
      toY,
      toZ,
      sx,
      sy,
      sz,
      rx: hash(seed, 67) * TAU,
      ry: hash(seed, 79) * TAU,
      rz: hash(seed, 83) * TAU,
      spin: (major ? 1.6 : 3.4) + hash(seed, 91) * (major ? 2.3 : 4.7),
    });
    c.copy(dark).lerp(light, hash(seed, 59) * 0.78);
    mesh.setColorAt(i, c);
  }
  mesh.frustumCulled = false;
  return {
    mesh,
    update(phase: number) {
      for (let i = 0; i < count; i++) {
        const f = data[i],
          u = clamp((phase - f.start) / (f.end - f.start));
        const motion = smooth(0, 1, u);
        const travel = u * u * (2 - u);
        const x = lerp(f.fromX, f.toX, travel),
          z = lerp(f.fromZ, f.toZ, travel);
        // Before rupture all these rocks are inside the continuous slag mass.
        // Then they emerge into a sliding, rolling avalanche on the *actual*
        // moving ridge, never hanging high above a slope that has already fallen.
        const release = Math.max(0.0001, smooth(0, 0.16, u));
        let y = f.fromY;
        if (u === 1 && phase >= 0.55) y = f.toY;
        else if (u > 0) {
          const clearance = lerp(-f.sy * 0.9, Math.min(f.sx, f.sy, f.sz) * 0.35, smooth(0, 0.2, u));
          const hop =
            Math.sin(Math.PI * u) * Math.min(f.sy * (major ? 0.33 : 0.58), major ? 7 : 3.5);
          y = wrathHeightAt(x, z, phase) + clearance + hop;
        }
        obj.position.set(x, y, z);
        obj.rotation.set(
          f.rx + f.spin * motion,
          f.ry + f.spin * 0.48 * motion,
          f.rz - f.spin * 0.72 * motion,
        );
        obj.scale.set(f.sx * release, f.sy * release, f.sz * release);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

function foothillRubble(compact: boolean) {
  const count = compact ? 440 : 1080,
    geo = rockGeometry(0);
  const mat = new MeshStandardMaterial({ roughness: 1, flatShading: true });
  const mesh = new InstancedMesh(geo, mat, count);
  const obj = new Object3D(),
    c = new Color(),
    aColor = new Color('#4c4746'),
    bColor = new Color('#7c6a5f');
  for (let i = 0; i < count; i++) {
    const a = hash(i, 5) * TAU;
    const r = 240 + 650 * Math.sqrt(hash(i, 8));
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.68 - 120;
    const size = 0.65 + 7.4 * hash(i, 11) ** 2;
    const h = wrathHeight(x, z);
    const nearGate = Math.abs(x) < 105 && z > -40 && z < 170;
    const movingGround = Math.abs(h - wrathAftermathHeight(x, z)) > 3;
    obj.position.set(x, h - size * 0.12, z);
    obj.rotation.set(hash(i, 13) * TAU, hash(i, 17) * TAU, hash(i, 19) * TAU);
    obj.scale.setScalar(nearGate || movingGround ? 0.001 : size);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
    c.copy(aColor).lerp(bColor, hash(i, 21));
    mesh.setColorAt(i, c);
  }
  return {
    mesh,
    dispose() {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createWrathEnvironment(compact: boolean): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Anfauglith and the three towers of Thangorodrim';
  const texture = ashTexture(),
    geometry = terrainGeometry(compact),
    material = terrainMaterial(texture);
  const terrain = new Mesh(geometry, material);
  terrain.name = 'Independent collapsing slag peaks, continuous plain and northern ridges';
  terrain.receiveShadow = true;
  root.add(terrain);
  const major = makeFragments(compact, true),
    minor = makeFragments(compact, false),
    rubble = foothillRubble(compact);
  major.mesh.name = 'Torn ridge slabs';
  minor.mesh.name = 'Scoria rockslide';
  rubble.mesh.name = 'Foothill rubble';
  root.add(major.mesh, minor.mesh, rubble.mesh);
  const update = (phase: number) => {
    if (terrain.morphTargetInfluences)
      for (let i = 0; i < 3; i++)
        terrain.morphTargetInfluences[i] = wrathCollapseProgress(phase, i);
    major.update(phase);
    minor.update(phase);
  };
  update(0.2);
  return {
    root,
    update(phase) {
      update(phase);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      major.dispose();
      minor.dispose();
      rubble.dispose();
      root.clear();
    },
  };
}
