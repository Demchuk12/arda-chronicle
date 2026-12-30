import { cinematicGroundGLSL } from '../cinematic-ground';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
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
import { applyCinematicSurface, surfaceKind } from '../cinematic-surface';

const TAU = Math.PI * 2;
const LIMIT = 770;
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
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const tx = smooth(0, 1, x - ix);
  const tz = smooth(0, 1, z - iz);
  return lerp(
    lerp(hash(ix, iz), hash(ix + 1, iz), tx),
    lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), tx),
    tz,
  );
}
function fractal(x: number, z: number) {
  return (
    noise(x, z) * 0.56 +
    noise(x * 2.13 + 31, z * 2.13) * 0.29 +
    noise(x * 4.71, z * 4.71 + 17) * 0.15
  );
}

// Reconstructed five promontories and their unequal bights. Angles measured clockwise
// from east in the local XZ plane. The textual geography and original atlas coast
// inform these proportions; not an inferred canonical survey.
const COAST: readonly [number, number][] = [
  [0, 438],
  [7, 417],
  [11, 411],
  [16, 428],
  [24, 518],
  [34, 615],
  [42, 605],
  [53, 475],
  [63, 339],
  [78, 292],
  [90, 302],
  [104, 333],
  [116, 480],
  [127, 604],
  [135, 590],
  [145, 407],
  [158, 249],
  [170, 187],
  [180, 181],
  [191, 235],
  [201, 456],
  [211, 590],
  [220, 565],
  [232, 409],
  [241, 304],
  [251, 361],
  [262, 520],
  [272, 608],
  [282, 523],
  [292, 354],
  [302, 312],
  [315, 435],
  [326, 582],
  [333, 597],
  [342, 534],
  [351, 449],
  [360, 438],
];

function coastRadius(angle: number) {
  const a = ((angle * 180) / Math.PI + 360) % 360;
  let i = 0;
  while (i < COAST.length - 2 && a > COAST[i + 1][0]) i++;
  const [first, r1] = COAST[i];
  const [last, r2] = COAST[i + 1];
  const t = (a - first) / (last - first);
  // Monotone cubic Hermite tangents preserve deliberate narrow bay head and headland
  // without the repeated scalloping of independent smoothstep arcs.
  const prev = COAST[Math.max(0, i - 1)];
  const next = COAST[Math.min(COAST.length - 1, i + 2)];
  const secant = (r2 - r1) / (last - first);
  const m1 = (r2 - prev[1]) / (last - prev[0]);
  const m2 = (next[1] - r1) / (next[0] - first);
  const tangent = (m: number) => secant * clamp(m / (Math.abs(secant) < 1e-8 ? 1 : secant), 0, 2.3);
  const d = last - first;
  const tt = t * t;
  const r =
    (2 * tt * t - 3 * tt + 1) * r1 +
    (tt * t - 2 * tt + t) * d * tangent(m1) +
    (-2 * tt * t + 3 * tt) * r2 +
    (tt * t - tt) * d * tangent(m2);
  const scallop =
    6.5 * Math.sin(angle * 23 + 1.4) +
    3.7 * Math.cos(angle * 41 - 0.9) +
    2.2 * Math.sin(angle * 73 + 1.8);
  const harbour =
    1 - smooth(0.04, 0.42, Math.abs(Math.atan2(Math.sin(angle - 0.17), Math.cos(angle - 0.17))));
  return r + scallop * (1 - 0.82 * harbour);
}

/** Approximate signed inward distance to shore. Positive on land, zero at sea level. */
export function numenorShoreDistance(x: number, z: number): number {
  const radius = Math.hypot(x, z);
  const mainland = coastRadius(Math.atan2(z, x)) - radius;
  const islet = 16 - Math.hypot(x - 450, (z - 111) * 1.18);
  return Math.max(mainland, islet);
}

function elongated(
  x: number,
  z: number,
  cx: number,
  cz: number,
  long: number,
  short: number,
  a: number,
) {
  const dx = x - cx;
  const dz = z - cz;
  const u = dx * Math.cos(a) + dz * Math.sin(a);
  const v = -dx * Math.sin(a) + dz * Math.cos(a);
  return Math.exp(-((u / long) ** 2 + (v / short) ** 2));
}

function coastalCliffs(x: number, z: number) {
  const a = Math.atan2(z, x);
  const westNorth = 0.56 + 0.44 * Math.cos(a - 3.85);
  const southWest = Math.exp(-(((a - 2.18) / 0.57) ** 2));
  const delta = Math.exp(-(((a - Math.PI / 2) / 0.47) ** 2));
  return clamp(westNorth * 0.87 + southWest * 0.82 - delta * 0.85);
}

// The Siril springs south of the central mountain, between the southern roots.
// Nunduinë takes a quieter, western valley toward Eldanna.
function sirilX(z: number) {
  return 15 + 10 * Math.sin(z / 45) + 7 * Math.sin(z / 27);
}
function nunduineZ(x: number) {
  return 21 + 10 * Math.sin(x / 39) - 5 * Math.sin(x / 18);
}

function riverCut(x: number, z: number, d: number) {
  const siril =
    10 * Math.exp(-(((x - sirilX(z)) / 11) ** 2)) * smooth(80, 117, z) * (1 - smooth(276, 330, z));
  const nunduine =
    6.8 *
    Math.exp(-(((z - nunduineZ(x)) / 9) ** 2)) *
    smooth(55, 90, -x) *
    (1 - smooth(165, 201, -x));
  const lake = 9 * elongated(x, z, -143, 25, 27, 11, 0.19);
  return (siril + nunduine + lake) * smooth(0, 15, d);
}

/** Metres above original sea. Stable under the global shared subsidence transform. */
export function numenorHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const islet = 16 - Math.hypot(x - 450, (z - 111) * 1.18);
  const main = coastRadius(Math.atan2(z, x)) - r;
  const d = Math.max(main, islet);
  if (islet > main && islet > -17) {
    return islet < 0 ? -76 * (1 - Math.exp(islet / 87)) : 8.5 * smooth(0, 14, islet);
  }
  if (d <= 0) return -76 * (1 - Math.exp(d / 87));
  const cliff = coastalCliffs(x, z);
  const inland = smooth(0, 83, d);
  // Cliff faces are steep where the descriptions indicate hard rock; the eastern
  // haven and Siril delta instead have a broad beach and low lying land.
  const shelf =
    15 * smooth(0, 63, d) +
    (18 + 12 * fractal(x / 41, z / 41)) * cliff * smooth(0, 15 + 9 * noise(x / 32, z / 32), d);
  const rolling =
    13 + 24 * (fractal(x / 108, z / 108) - 0.45) + 11 * (fractal(x / 32, z / 32) - 0.5);
  const a = Math.atan2(z, x);
  const shoulder =
    1 + 0.08 * Math.cos(a * 5) + 0.045 * Math.sin(a * 13 + noise(x / 45, z / 45) * 2);
  const summit = 125 * (1 - smooth(27, 174, r / shoulder));
  const slopeBand = smooth(30, 67, r) * (1 - smooth(156, 199, r));
  // Uneven ravines and smaller rocky ribs on the slopes; leave the sacred
  // broad summit and the capital/harbour grading intact.
  const mountainErosion =
    slopeBand *
    (10 * (fractal(x / 27, z / 27) - 0.5) +
      8 * (fractal(x / 12 + z / 55, z / 24) - 0.5) +
      4.5 * (noise(x / 6.5, z / 7.9) - 0.5));

  const roots = [
    [-Math.PI / 2, 260, 67, 34],
    [-0.58, 245, 63, 25],
    [0.64, 257, 64, 25],
    [2.23, 260, 65, 31],
    [3.67, 255, 62, 30],
  ] as const;
  let root = 0;
  for (const [a, l, w, h] of roots) {
    const u = x * Math.cos(a) + z * Math.sin(a);
    const v = -x * Math.sin(a) + z * Math.cos(a);
    const profile = smooth(45, 105, u) * (1 - smooth(l * 0.7, l * 1.52, u));
    root = Math.max(root, h * profile * Math.exp(-((v / w) ** 2)));
  }
  const sorontil = 59 * elongated(x, z, 7, -487, 93, 52, -1.56);
  const westRidges =
    42 * elongated(x, z, -359, -183, 150, 57, 0.38) +
    40 * elongated(x, z, -247, 346, 148, 73, 2.13);
  const eastHills =
    17 * elongated(x, z, 303, -155, 102, 59, -0.46) + 10 * elongated(x, z, 384, 232, 134, 78, 0.65);
  const cliffRoughness =
    cliff *
    (11 * (fractal(x / 22, z / 19) - 0.5) + 5 * (noise(x / 7.8, z / 11.4) - 0.5)) *
    smooth(3, 22, d);
  // A broken apron of talus at the foot of the western cliffs.
  const talus =
    cliff * (1.7 + 4.2 * fractal(x / 18, z / 16)) * smooth(0, 7, d) * (1 - smooth(12, 28, d));
  const roughTerrain =
    shelf +
    inland * (rolling + summit + mountainErosion + root + sorontil + westRidges + eastHills) +
    cliffRoughness +
    talus -
    riverCut(x, z, d);
  // An inhabitable gentle east plateau and a lower, gently graded harbour ward.
  const raw = lerp(roughTerrain, 151, 1 - smooth(17, 38, r));
  const city = Math.exp(-(((x - 180) / 99) ** 4 + ((z + 20) / 78) ** 4));
  const cityLevel =
    32 + 0.022 * (180 - x) + 0.025 * (-20 - z) + 2.7 * (noise(x / 42, z / 42) - 0.5);
  const harbourWard = Math.exp(-(((x - 351) / 66) ** 4 + ((z - 70) / 56) ** 4));
  const harbourLevel = 3.9 + Math.max(0, 405 - x) * 0.13 + 0.8 * (noise(x / 29, z / 29) - 0.5);
  return Math.max(
    0.02,
    lerp(lerp(raw, cityLevel, city * inland), harbourLevel, harbourWard * smooth(0, 23, d)),
  );
}

/** Same transformation is applied by terrain, settlements and sea-coast interaction. */
export function numenorSubsidence(phase: number): number {
  return -(
    17 * smooth(0.32, 0.445, phase) +
    44 * smooth(0.39, 0.565, phase) +
    76 * smooth(0.5, 0.672, phase) +
    67 * smooth(0.61, 0.72, phase)
  );
}

function detailTexture() {
  const size = 128;
  const bytes = new Uint8Array(size * size * 4);
  const tile = (x: number, z: number, period: number) => {
    const u = (x * period) / size;
    const v = (z * period) / size;
    const ix = Math.floor(u);
    const iz = Math.floor(v);
    const a = smooth(0, 1, u - ix);
    const b = smooth(0, 1, v - iz);
    const h = (i: number, j: number) => hash((i + period) % period, (j + period) % period);
    return lerp(lerp(h(ix, iz), h(ix + 1, iz), a), lerp(h(ix, iz + 1), h(ix + 1, iz + 1), a), b);
  };
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const coarse = tile(x, z, 7);
      const fine = tile(x, z, 37);
      const mids = tile(x, z, 17),
        grit = tile(x, z, 53);
      const crack = 1 - smooth(0.013, 0.18, Math.abs(tile(x, z, 11) - tile(x + 13, z + 31, 11)));
      const stone = clamp(
        0.24 + 0.28 * coarse + 0.24 * mids + 0.14 * fine + 0.08 * grit - 0.1 * crack,
      );
      const turf = clamp(0.38 + 0.29 * tile(x, z, 19) + 0.22 * fine + 0.1 * grit);
      const moisture = clamp(0.28 + 0.35 * tile(x, z, 4) + 0.26 * mids + 0.12 * grit);
      const i = (z * size + x) * 4;
      bytes[i] = Math.round(stone * 255);
      bytes[i + 1] = Math.round(turf * 255);
      bytes[i + 2] = Math.round(moisture * 255);
      bytes[i + 3] = 255;
    }
  }
  const tex = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType);
  tex.colorSpace = NoColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Irregular grove foci around the reconstructed woodland regions; coordinates
// deliberately avoid the capital/harbour and their eastward road.
const GROVES = [
  [-248, 76, 44],
  [-314, -112, 48],
  [-377, -193, 38],
  [-441, -239, 28],
  [-56, -249, 45],
  [29, -329, 44],
  [-16, -419, 34],
  [24, -493, 24],
  [135, 164, 39],
  [217, 204, 44],
  [286, 246, 44],
  [356, 275, 37],
  [405, 312, 28],
  [244, 310, 31],
  [162, 237, 29],
  [-129, 251, 37],
  [-232, 329, 40],
  [-313, 411, 29],
  [332, -171, 34],
  [414, -235, 28],
] as const;
function forestDensity(x: number, z: number) {
  let wood = 0;
  for (const [cx, cz, r] of GROVES) {
    const q = ((x - cx) / r) ** 2 + ((z - cz) / r) ** 2;
    if (q < 4.5) wood = Math.max(wood, Math.exp(-q * 0.95));
  }
  const region =
    0.3 * elongated(x, z, -244, 65, 202, 73, 0.55) +
    0.17 * elongated(x, z, 12, -300, 187, 101, -Math.PI / 2) +
    0.14 * elongated(x, z, 303, 245, 157, 75, 0.63);
  return clamp((wood * 0.96 + region) * (0.65 + fractal(x / 25, z / 25) * 0.52));
}

function terrainGeometry(compact: boolean) {
  const n = compact ? 224 : 340;
  const positions = new Float32Array((n + 1) ** 2 * 3);
  const colors = new Float32Array(positions.length);
  const uv = new Float32Array((n + 1) ** 2 * 2);
  const farmland = new Float32Array((n + 1) ** 2);
  const indices: number[] = [];
  const sand = new Color('#b9aa8c');
  const damp = new Color('#6d7466');
  const rock = new Color('#8f8d80');
  const darkRock = new Color('#686b64');
  const rockFace = new Color();
  const grass = new Color('#536842');
  const pasture = new Color('#a69e5b');
  const forest = new Color('#233d2c');
  const color = new Color();
  const axis = (i: number) => ((i * 2) / n - 1) * LIMIT;
  const grid = new Float32Array((n + 1) ** 2);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) grid[j * (n + 1) + i] = numenorHeight(axis(i), axis(j));
  const step = (LIMIT * 2) / n;
  const sample = (i: number, j: number) => grid[clamp(j, 0, n) * (n + 1) + clamp(i, 0, n)];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = axis(i);
      const z = axis(j);
      const k = j * (n + 1) + i;
      const y = grid[k];
      const d = numenorShoreDistance(x, z);
      const slope = Math.hypot(
        (sample(i + 1, j) - sample(i - 1, j)) / (step * (i === 0 || i === n ? 1 : 2)),
        (sample(i, j + 1) - sample(i, j - 1)) / (step * (j === 0 || j === n ? 1 : 2)),
      );
      positions.set([x, y, z], 3 * k);
      uv.set([x / 14, z / 14], 2 * k);
      const variation = fractal(x / 53, z / 53);
      const woods =
        smooth(0.16, 0.65, forestDensity(x, z)) * smooth(9, 37, d) * (1 - smooth(0.35, 0.9, slope));
      const farmlandMask =
        smooth(6, 35, d) *
        (1 - smooth(0.15, 0.43, slope)) *
        (1 - smooth(45, 94, y)) *
        (1 - clamp(woods * 1.45));
      farmland[k] = farmlandMask * (0.42 + 0.58 * noise(x / 93, z / 93));
      color
        .copy(grass)
        .lerp(pasture, variation * 0.53)
        .lerp(forest, woods * 0.96);
      rockFace.copy(darkRock).lerp(rock, 0.24 + 0.76 * fractal(x / 33 + z / 49, z / 38));
      const exposure =
        smooth(0.22, 1.2, slope) * (0.54 + 0.34 * noise(x / 40, z / 40)) +
        smooth(116, 154, y) * 0.15;
      color.lerp(rockFace, Math.min(1, exposure));
      color.lerp(sand, (1 - smooth(0, 15, d)) * (1 - smooth(0.18, 0.65, slope)));
      color.lerp(damp, 0.33 * smooth(3, 9, riverCut(x, z, d)));
      if (d <= 0) color.copy(damp).lerp(sand, (1 - smooth(-40, 0, d)) * 0.25);
      color.multiplyScalar(0.86 + variation * 0.23);
      colors.set([color.r, color.g, color.b], 3 * k);
      if (i < n && j < n) {
        const p = k + n + 1;
        indices.push(k, p, k + 1, k + 1, p, p + 1);
      }
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setAttribute('fieldMask', new BufferAttribute(farmland, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function groundMaterial(tex: DataTexture) {
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms['numenorDetail'] = { value: tex };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float fieldMask; varying vec3 islandP; varying vec3 islandN; varying float islandFields;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nislandP=position; islandN=normal; islandFields=fieldMask;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D numenorDetail; varying vec3 islandP; varying vec3 islandN; varying float islandFields;
${cinematicGroundGLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 w=pow(abs(normalize(islandN)),vec3(3.0)); w/=max(dot(w,vec3(1.0)),.001);
        vec3 p=islandP/17.3;
        vec3 layerP=islandP/vec3(20.3,12.6,19.7);
        float rocky=texture2D(numenorDetail,layerP.yz).r*w.x+texture2D(numenorDetail,p.xz).r*w.y+texture2D(numenorDetail,layerP.xy).r*w.z;
        vec4 meadowDetail=texture2D(numenorDetail,p.xz);
        float grassy=meadowDetail.g;
        float slope=1.0-abs(normalize(islandN).y);
        float side=smoothstep(.05,.34,slope);
        float broad=texture2D(numenorDetail,islandP.xz/68.4+vec2(.131,.57)).b;
        float warpRock=texture2D(numenorDetail,islandP.xz/38.6).g-.55;
        vec2 fractureX=vec2(islandP.z/21.5+warpRock*.69,islandP.y/31.6+islandP.x*.009);
        vec2 fractureZ=vec2(islandP.x/19.8-warpRock*.57,islandP.y/35.1-islandP.z*.008);
        float fracture=texture2D(numenorDetail,fractureX).r*w.x
          +texture2D(numenorDetail,fractureZ).r*w.z + broad*w.y;
        // Irregular dark seams, weathered exposed stone, talus and wet lower
        // rock contrast without the previous repeating horizontal stripes.
        float seams=smoothstep(.26,.58,fracture);
        float scree=smoothstep(.36,.70,texture2D(numenorDetail,islandP.xz/25.7+warpRock*.3).g);
        float stoneShade=(.43+rocky*1.05)*(.72+.39*seams+.20*scree)*(.69+.56*broad);
        // Subtle clods and meadow patches are visible even outside field parcels.
        float pastureGrain=(.61+.74*grassy)*(.75+.53*meadowDetail.b);
        diffuseColor.rgb*=mix(pastureGrain,stoneShade,side);
        float terrainRelief=mix((grassy-.5)*.85+(meadowDetail.r-.5)*.45,
          (rocky-.5)*1.55+(fracture-.5)*1.8+(broad-.5)*2.4,side);
        float terrainRoughness=mix(.83+.15*grassy,.69+.26*rocky,side);
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.76,.84,.83),vec3(1.13,1.09,.95),smoothstep(.32,.67,broad)),side*.51);
        float wet=1.-smoothstep(.2,8.5,islandP.y);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.73,.83,.83),wet*.31);
        // Irregular crop plots on shallow lowland only; breaks and gaps avoid grid-like
        // repeated linework over the whole island.
        vec2 parcel=mat2(.955,-.296,.296,.955)*islandP.xz;
        float warp=texture2D(numenorDetail,islandP.xz/113.).g-0.65;
        parcel += vec2(warp*13.,warp*7.);
        vec2 cell=parcel/vec2(19.,13.);
        vec2 q=fract(cell);
        float id=texture2D(numenorDetail,(floor(cell)+.5)/31.).g;
        float hedge=1.-smoothstep(.018,.065,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
        float crops=.5+.5*sin(parcel.y*1.8+id*13.);
        float district=texture2D(numenorDetail,islandP.xz/110.+vec2(.22,.77)).g;
        float cultivation=smoothstep(.44,.72,id)*smoothstep(.36,.61,district)*islandFields;
        diffuseColor.rgb*=1.+cultivation*(id*.44-.23-hedge*.19+crops*.035);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.79,.94,.76),vec3(1.42,1.17,.70),smoothstep(.55,.78,id)),cultivation*.68);
        // Narrow, subdued river-water colours follow the sculpted valleys. The
        // low-lying Siril mouth vanishes gradually under the independent sea.
        float sirilC=15.+10.*sin(islandP.z/45.)+7.*sin(islandP.z/27.);
        float sirilWidth=1.2+1.8*smoothstep(140.,303.,islandP.z);
        float siril=(1.-smoothstep(sirilWidth,sirilWidth+1.3,abs(islandP.x-sirilC)))
          *smoothstep(99.,130.,islandP.z)*(1.-smoothstep(287.,312.,islandP.z));
        float nundC=21.+10.*sin(islandP.x/39.)-5.*sin(islandP.x/18.);
        float nund=(1.-smoothstep(1.6,3.1,abs(islandP.z-nundC)))
          *smoothstep(70.,103.,-islandP.x)*(1.-smoothstep(166.,188.,-islandP.x));
        float lake=1.-smoothstep(.78,1.0,length(vec2((islandP.x+143.)/24.,(islandP.z-25.)/6.8)));
        float rivers=max(siril,max(nund,lake))*smoothstep(.1,1.5,islandP.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.091,.087),rivers*.88);
        terrainRelief*=1.-rivers*.91;
        terrainRoughness=mix(terrainRoughness,.62,max(rivers,wet*.29));

      `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=terrainRoughness;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=cinematicGroundNormal(-vViewPosition,normal,terrainRelief);',
      );
  };
  mat.customProgramCacheKey = () => 'numenor-terrain-v4-relief';
  return mat;
}

/** Crown plus a slim angular trunk, 26 triangles per broad-canopy tree. */
function broadTreeGeometry() {
  const crown = new IcosahedronGeometry(1, 0);
  const source = crown.attributes['position'];
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < source.count; i++) {
    const x = source.getX(i),
      y = source.getY(i),
      z = source.getZ(i);
    const ripple = 1 + 0.16 * Math.sin(x * 9 + y * 7 + z * 13);
    positions.push(x * 0.66 * ripple, 0.64 + y * 0.39 * ripple, z * 0.59 * ripple);
    normals.push(x, y, z);
    const light = 0.78 + 0.22 * (y * 0.5 + 0.5);
    colors.push(light, light, light);
  }
  // Three-sided bark prism, tapered into the canopy.
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3,
      b = (TAU * (i + 1)) / 3;
    const p0 = [Math.cos(a) * 0.078, 0, Math.sin(a) * 0.078];
    const p1 = [Math.cos(b) * 0.078, 0, Math.sin(b) * 0.078];
    const p2 = [Math.cos(a) * 0.04, 0.63, Math.sin(a) * 0.04];
    const p3 = [Math.cos(b) * 0.04, 0.63, Math.sin(b) * 0.04];
    for (const p of [p0, p2, p1, p1, p2, p3]) {
      positions.push(...p);
      normals.push(Math.cos((a + b) * 0.5), 0, Math.sin((a + b) * 0.5));
      colors.push(0.37, 0.27, 0.18);
    }
  }
  crown.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  return geometry;
}

function makeGrove(compact: boolean, texture: DataTexture) {
  const group = new Group();
  const broad = broadTreeGeometry();
  const fir = new ConeGeometry(1, 1.8, 5, 1);
  const broadMaterial = new MeshStandardMaterial({ roughness: 1, vertexColors: true });
  const firMaterial = new MeshStandardMaterial({ roughness: 1, flatShading: true });
  // The island's existing mipmapped detail field also breaks up smooth crown
  // silhouettes optically; no extra forest geometry or separate texture.
  applyCinematicSurface(broadMaterial, texture, { kind: surfaceKind.foliage, period: 2.4 });
  applyCinematicSurface(firMaterial, texture, { kind: surfaceKind.foliage, period: 2.4 });
  const amount = compact ? 450 : 1080;
  const broadMesh = new InstancedMesh(broad, broadMaterial, amount);
  const firMesh = new InstancedMesh(fir, firMaterial, amount);
  const obj = new Object3D();
  const c = new Color();
  const leaf = new Color('#788557');
  const deep = new Color('#374b34');
  let b = 0,
    f = 0;
  // Interleaving the foci preserves distribution in compact mode. The per-grove
  // jitter gives denser organic groups with open gaps rather than stray cones.
  for (let i = 0; i < amount * 6 && b + f < amount; i++) {
    const [cx, cz, r] = GROVES[i % GROVES.length];
    const angle = hash(i, 31) * TAU;
    const radius = Math.sqrt(hash(i, 19)) * r;
    const x = cx + Math.cos(angle) * radius;
    const z = cz + Math.sin(angle) * radius;
    const y = numenorHeight(x, z);
    const d = numenorShoreDistance(x, z);
    if (y < 7 || y > 104 || d < 13) continue;
    const capital = x > 102 && x < 260 && z > -82 && z < 52;
    const harbour = x > 295 && x < 421 && z > 13 && z < 133;
    const road = x > 130 && x < 410 && Math.abs(z - (0.43 * x - 97)) < 16;
    if (capital || harbour || road) continue;
    const slope =
      Math.hypot(
        numenorHeight(x + 2, z) - numenorHeight(x - 2, z),
        numenorHeight(x, z + 2) - numenorHeight(x, z - 2),
      ) / 4;
    if (slope > 0.45 || riverCut(x, z, d) > 2.2) continue;
    const isFir = z < -190 && hash(i, 44) > 0.2;
    const h = 3.6 + 4.9 * hash(i, 39);
    obj.rotation.set(0, hash(i, 52) * TAU, 0);
    if (isFir) {
      obj.position.set(x, y + h * 0.4, z);
      obj.scale.set(h * 0.24, h * 0.67, h * 0.24);
    } else {
      obj.position.set(x, y - 0.13, z);
      obj.scale.set(h * (0.78 + 0.27 * hash(i, 51)), h, h * (0.76 + 0.27 * hash(i, 53)));
    }
    obj.updateMatrix();
    c.copy(deep).lerp(leaf, hash(i, 41));
    const m = isFir ? firMesh : broadMesh;
    const k = isFir ? f++ : b++;
    m.setMatrixAt(k, obj.matrix);
    m.setColorAt(k, c);
  }
  broadMesh.count = b;
  firMesh.count = f;
  group.add(broadMesh, firMesh);
  return {
    group,
    dispose() {
      broad.dispose();
      fir.dispose();
      broadMaterial.dispose();
      firMaterial.dispose();
      broadMesh.dispose();
      firMesh.dispose();
    },
  };
}

export function createNumenorIsland(compact: boolean): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Númenor island, Meneltarma and Tol Uinen';
  const texture = detailTexture();
  const geometry = terrainGeometry(compact);
  const material = groundMaterial(texture);
  const terrain = new Mesh(geometry, material);
  terrain.name = 'Five promontories with coast cliffs, fields and wooded valleys';
  terrain.receiveShadow = true;
  root.add(terrain);
  const grove = makeGrove(compact, texture);
  root.add(grove.group);
  return {
    root,
    update(phase) {
      root.position.y = numenorSubsidence(phase);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      grove.dispose();
      root.clear();
    },
  };
}
