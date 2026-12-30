import { cinematicGroundGLSL } from '../cinematic-ground';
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
  const plain =
    -7 +
    13 * (fractal(x / 220, z / 220) - 0.4) +
    6 * (fractal(x / 49, z / 49) - 0.5) +
    2.8 * (fractal(x / 18.1, z / 23.7) - 0.5);
  // Stable excavated approach in front of the underground entrance, not a
  // fortress sitting on top of the volcano. No terrain collapse under the gate.
  const gate = entranceClearing(x, z);
  const shoulder = 62 * ellipse(x, z, 0, -245, 560, 214, 0) * smooth(-22, -132, z);
  const sill = 10 * ellipse(x, z, 0, -78, 115, 45, 0) * smooth(-4, -25, z);
  const western = 51 * ellipse(x, z, -485, -202, 300, 103, -0.47);
  const eastern = 43 * ellipse(x, z, 502, -188, 284, 116, 0.42);
  // Weathered toes connect the massif to a much broader slag shelf. The
  // two adjacent shoulders embrace the gate's recessed footing instead of
  // putting Angband at the foot of a detached trio of conical hills.
  const basalShelf =
    (43 * ellipse(x, z, -273, -165, 315, 140, -0.35) +
      47 * ellipse(x, z, 276, -151, 290, 131, 0.31) +
      27 * ellipse(x, z, -148, -63, 132, 60, -0.48) +
      31 * ellipse(x, z, 155, -60, 158, 67, 0.45)) *
    (0.72 + 0.56 * fractal(x / 56, z / 38)) *
    smooth(55, 145, Math.min(...THANGORODRIM.map((p) => Math.hypot(x - p.x, z - p.z)))) *
    (1 - smooth(260, 405, Math.abs(x)));
  // Dry channels comb the ash plain; the excavated entrance remains clear.
  const erodedPlain =
    -5.5 * ellipse(x, z, -305, 345, 340, 37, -0.71) - 6.2 * ellipse(x, z, 384, 410, 385, 45, 0.82);
  // The northern Ered Engrin is distant. Layered spurs framing the slag towers
  // keep the view spatial, while the open Anfauglith plain stretches south.
  const farAxis = -1420 + 128 * Math.sin(x / 360) + 58 * Math.sin(x / 180);
  const far =
    398 * Math.exp(-(((z - farAxis) / 317) ** 2)) * (0.38 + 0.64 * fractal(x / 150, z / 179));
  const spurs =
    112 * ellipse(x, z, -930, -790, 425, 134, -0.68) +
    128 * ellipse(x, z, 1120, -950, 485, 125, 0.59) +
    94 * ellipse(x, z, -1300, -390, 320, 132, -0.29);
  const mountainDetail =
    (far + spurs) *
    (0.24 * (fractal(x / 39, z / 39) - 0.5) +
      0.18 * (Math.abs(fractal(x / 70, z / 120) - 0.49) * 2 - 0.31));
  return (
    (plain +
      shoulder +
      sill +
      western +
      eastern +
      basalShelf +
      erodedPlain +
      far +
      spurs +
      mountainDetail) *
    (1 - gate)
  );
}

function peakRaw(x: number, z: number, peak: Peak, index: number) {
  const u = (x - peak.x) / peak.width,
    v = (z - peak.z) / peak.depth;
  const a = Math.atan2(v, u);
  // A massive, irregular heap with broken shoulders instead of one
  // mathematically regular cone. Keep the same three summit positions and
  // their distinct heights, but vary the ridges and profile between them.
  const r =
    Math.hypot(u, v) /
    (1 +
      0.14 * Math.sin(a * 3 + index * 0.9) +
      0.08 * Math.cos(a * 5 - index * 0.72) +
      0.05 * Math.sin(a * 9 + 1.9));
  const shoulderBias = noise(Math.cos(a) * 2.9 + index * 11, Math.sin(a) * 2.9);
  const core = peak.height * Math.pow(clamp(1 - r), 1.04 + 0.3 * shoulderBias);
  // Deep, winding runnels cut through chunky asymmetric buttresses; the
  // domain warp stops repeating radial stripes. Small talus channels are
  // suppressed near the summit and at the continuous contact with the plain.
  const ridgeMask = smooth(0.035, 0.16, r) * (1 - smooth(0.56, 0.99, r));
  const bend = a + 0.24 * Math.sin(r * 8.1 + index) + 0.32 * (noise(x / 51, z / 57) - 0.5);
  const spur =
    0.56 * Math.cos(bend * 4 + index * 1.5) +
    0.28 * Math.sin(bend * 7 - r * 5) +
    0.16 * Math.cos(bend * 11 + r * 3.7);
  const channel = (1 - Math.abs(Math.sin(bend * 5.1 + r * 2 + index * 1.2))) ** 4;
  const coarse = fractal(x / 41, z / 39);
  const shale = fractal(x / 16.7, z / 19.1);
  const fractured =
    (58 * spur - 56 * channel + 73 * (coarse - 0.5) + 29 * (shale - 0.5)) * ridgeMask;
  // Broken crest slabs and oblique seams form steep, exposed mineral faces,
  // rather than thin painted horizontal bands.
  const bedding = 13 * Math.sin(r * 25 + coarse * 8.1 + a * 0.9) * ridgeMask * (coarse - 0.29);
  // Narrow lower-angle scars slope across the dominant ridges. Their
  // angle changes independently between the three peaks.
  const seam =
    (1 - smooth(0.035, 0.18, Math.abs(Math.sin(r * 9.6 + a * 0.61 + coarse * 2.2)))) *
    -16 *
    ridgeMask;
  return Math.max(0, core + (fractured + bedding + seam) * clamp(1 - r + 0.24));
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
      38 * ellipse(x, z, peak.x + peak.turn * 92, peak.z + 128, 188, 113, 0.15 + peak.turn * 0.39);
    const tail =
      25 * ellipse(x, z, peak.x + peak.turn * 153, peak.z + 205, 211, 83, 0.2 + peak.turn * 0.45);
    const talus = fractal(x / 24.1 + i * 11, z / 19.7);
    const rough = 0.08 + 0.105 * fractal(x / 21 + i * 5, z / 21);
    // The fallen mass lands in oblique, rough scree fans and fractured
    // stumps rather than disappearing into a uniformly scaled cone.
    return (
      v * rough +
      (apron + tail) *
        (0.74 + 0.52 * talus) *
        smooth(-3, -82, z) *
        clear *
        (1 - smooth(315, 465, Math.abs(x)))
    );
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
  const size = 192,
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
      const strata = 0.64 * tile(x + 29, z + 13, 11) + 0.36 * tile(x + 43, z + 29, 27);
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
      uv.set([x / 34.7, z / 34.7], k * 2);
      for (let m = 0; m < 3; m++) deltas[m][k * 3 + 1] = p.end[m] - p.intact[m];
      if (i < n && j < n) {
        const q = k + n + 1;
        indices.push(k, q, k + 1, k + 1, q, q + 1);
      }
    }
  const sample = (i: number, j: number) => grid[clamp(j, 0, n) * (n + 1) + clamp(i, 0, n)];
  const ash = new Color('#6d625a'),
    darkAsh = new Color('#42403d');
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

/** Sample the triangles the GPU actually draws, including all three
 * relative morph targets. The analytic field is used for route planning,
 * but the final support point must use this piecewise-linear surface,
 * especially where the sharp crags are undersampled by compact terrain. */
export function wrathMeshHeightSampler(geo: BufferGeometry) {
  const positions = geo.getAttribute('position');
  const deltas = geo.morphAttributes['position'];
  if (!deltas || deltas.length !== 3) return wrathHeightAt;
  const side = Math.round(Math.sqrt(positions.count));
  const xs = Array.from({ length: side }, (_, i) => positions.getX(i));
  const zs = Array.from({ length: side }, (_, i) => positions.getZ(i * side));
  const weights = [0, 0, 0];
  let last = -1;
  const lower = (axis: number[], value: number) => {
    let left = 0,
      right = axis.length - 1;
    while (right - left > 1) {
      const mid = (left + right) >>> 1;
      if (axis[mid] <= value) left = mid;
      else right = mid;
    }
    return left;
  };
  const yAt = (i: number) =>
    positions.getY(i) +
    deltas[0].getY(i) * weights[0] +
    deltas[1].getY(i) * weights[1] +
    deltas[2].getY(i) * weights[2];
  return (x: number, z: number, phase: number) => {
    if (x < xs[0] || z < zs[0] || x > xs[side - 1] || z > zs[side - 1]) {
      return wrathHeightAt(x, z, phase);
    }
    if (phase !== last) {
      last = phase;
      for (let i = 0; i < 3; i++) weights[i] = wrathCollapseProgress(phase, i);
    }
    const i = lower(xs, x),
      j = lower(zs, z);
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]),
      v = (z - zs[j]) / (zs[j + 1] - zs[j]);
    const a = j * side + i,
      b = a + 1,
      c = a + side,
      d = c + 1;
    // Match the winding/order of terrainGeometry's two indexed triangles.
    return u + v <= 1
      ? yAt(a) * (1 - u - v) + yAt(b) * u + yAt(c) * v
      : yAt(b) * (1 - v) + yAt(c) * (1 - u) + yAt(d) * (u + v - 1);
  };
}

function terrainMaterial(tex: DataTexture) {
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.97,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms['wrathRockDetail'] = { value: tex };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 wrathPoint; varying vec3 wrathSurface; varying vec3 wrathNormal;',
      )
      .replace(
        '#include <morphnormal_vertex>',
        '#include <morphnormal_vertex>\nwrathNormal=objectNormal;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwrathPoint=position;')
      .replace(
        '#include <morphtarget_vertex>',
        '#include <morphtarget_vertex>\nwrathSurface=transformed;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D wrathRockDetail; varying vec3 wrathPoint; varying vec3 wrathSurface; varying vec3 wrathNormal;
${cinematicGroundGLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 normalLocal=normalize(wrathNormal);
        vec3 w=pow(abs(normalLocal),vec3(3.));w/=max(dot(w,vec3(1.)),.001);
        vec3 warp=texture2D(wrathRockDetail,wrathPoint.xz/143.7).rgb-.5;
        vec3 strataP=wrathSurface/vec3(34.1,21.7,29.9)+warp*.73;
        vec3 p=wrathSurface/vec3(62.9,51.3,57.7)+warp*.86;
        float stone=texture2D(wrathRockDetail,strataP.yz).r*w.x+texture2D(wrathRockDetail,p.xz).r*w.y+texture2D(wrathRockDetail,strataP.xy).r*w.z;
        vec4 ashDetail=texture2D(wrathRockDetail,p.xz);
        float ash=ashDetail.g;
        float broad=texture2D(wrathRockDetail,wrathPoint.xz/172.3).b;
        float coarse=texture2D(wrathRockDetail,wrathPoint.xz/59.3+warp.xz).r;
        float fines=texture2D(wrathRockDetail,wrathPoint.xz/14.9+warp.xz).g;
        float slope=1.-abs(normalLocal.y);
        float side=smoothstep(.045,.42,slope);
        float bedding=sin(wrathSurface.y*.21+warp.z*12.1+wrathSurface.x*.019+wrathSurface.z*.012+coarse*3.7);
        float debris=smoothstep(.36,.65,stone*.47+coarse*.36+fines*.17);
        float joint=sin(wrathSurface.y*.13+wrathSurface.x*.016-wrathSurface.z*.025+warp.x*12.+coarse*4.3);
        float strata=smoothstep(.42,.89,abs(joint))*smoothstep(.32,.69,coarse);
        float veins=smoothstep(.53,.85,stone)*smoothstep(.18,.48,slope);
        float rockShade=(.43+1.02*stone)*(.78+.33*coarse+.065*bedding)*(.62+.68*broad);
        rockShade*=1.-strata*.17+veins*.25;
        float grit=texture2D(wrathRockDetail,wrathPoint.xz/7.3+warp.xz*.5).r;
        float ashShade=(.61+.76*ash)*(.70+.57*broad)*(.73+.49*fines)*(.76+.45*grit);
        diffuseColor.rgb*=mix(ashShade,rockShade,side);
        // Warm-brown scoria and light ash scree occur in patches, distinct
        // from the continuous blue-black slag on the exposed slopes.
        float scoria=smoothstep(.27,.69,broad*.68+coarse*.32);
        diffuseColor.rgb*=mix(vec3(.86,.93,.98),vec3(1.20,1.07,.94),scoria*mix(.44,.79,side));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.26,1.19,1.12),side*debris*.27);
        // Freshly revealed material follows the actual morph displacement.
        // This distinguishes a visible opened slope from an intact crag;
        // the terrain and deposit fade together rather than overlaying a decal.
        float moved=wrathPoint.y-wrathSurface.y;
        float exposed=smoothstep(7.,62.,moved);
        float deposit=smoothstep(1.2,18.,-moved);
        vec3 newlyBroken=vec3(.105,.087,.072)*(.54+.84*stone+.34*coarse);
        vec3 freshScree=vec3(.13,.102,.082)*(.60+.78*ash+.19*fines);
        diffuseColor.rgb=mix(diffuseColor.rgb,newlyBroken,exposed*(.47+.31*side));
        diffuseColor.rgb=mix(diffuseColor.rgb,freshScree,deposit*.59);
        float terrainRelief=mix((ash-.5)*1.8+(fines-.5)*.9+(grit-.5)*.45,
          (stone-.5)*2.8+(coarse-.5)*3.2-strata*.55,side);
        float terrainRoughness=mix(.88+.11*fines,.74+.23*stone,side);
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
  mat.customProgramCacheKey = () => 'wrath-slag-terrain-v4-relief';
  return mat;
}

interface SlidePoint {
  x: number;
  z: number;
}

export interface WrathSlideRoute {
  peak: number;
  start: number;
  end: number;
  points: readonly SlidePoint[];
  distances: readonly number[];
}

/**
 * An avalanche follows the ridge that actually exists during failure, not
 * a decorative straight line that can cross over an adjacent summit. Each
 * step compares a handful of nearby downslope candidates in the live
 * heightfield. Routes are seeded and only computed once, at scene creation.
 */
export function wrathSlideRoute(
  peakIndex: number,
  seed: number,
  major: boolean,
  parentSeed?: number,
): WrathSlideRoute {
  const peak = THANGORODRIM[peakIndex];
  let angle = 0.12 + hash(seed, 12) * (Math.PI - 0.24);
  let r = (major ? 24 : 45) + (major ? 82 : 152) * hash(seed, 17);
  if (parentSeed !== undefined) {
    // Gravel and smaller shards break away around the same large slab;
    // their independent route then spreads the debris into a scree fan.
    angle = clamp(
      0.12 + hash(parentSeed, 12) * (Math.PI - 0.24) + 0.34 * (hash(seed, 12) - 0.5),
      0.08,
      Math.PI - 0.08,
    );
    r = 24 + 82 * hash(parentSeed, 17) + 7 + 20 * hash(seed, 17);
  }
  const x = peak.x + Math.cos(angle) * r,
    z = peak.z + Math.sin(angle) * r * 0.8;
  const start =
    parentSeed === undefined
      ? peak.start + 0.013 + 0.038 * hash(seed, 55)
      : Math.min(
          peak.end - 0.05,
          peak.start + 0.013 + 0.038 * hash(parentSeed, 55) + 0.007 * hash(seed, 55),
        );
  const end = Math.min(0.592, peak.end + 0.008 + 0.027 * hash(seed, 71));
  const reach = (major ? 92 : 122) + (major ? 122 : 209) * hash(seed, 49);
  const step = reach / 6;
  const points: SlidePoint[] = [{ x, z }];
  const distances = [0];
  let heading = angle + peak.turn * 0.27;
  for (let i = 1; i <= 6; i++) {
    const current = points[i - 1];
    const phase = lerp(start, end, i / 7);
    const currentHeight = wrathHeightAt(current.x, current.z, phase);
    let best: SlidePoint | undefined;
    let score = -Infinity;
    let bearing = heading;
    for (const turn of [0, -0.28, 0.28, -0.58, 0.58, -0.92, 0.92, -1.24, 1.24, -1.45, 1.45]) {
      const candidate = heading + turn;
      const nx = current.x + Math.cos(candidate) * step;
      const nz = current.z + Math.sin(candidate) * step * 0.88;
      // Allow all three slides to run in front of the mountain. The gate's
      // supporting shoulder stays visible until the separately timed masonry
      // failure, rather than immediately being covered by giant boulders.
      if (nz > (major ? 36 : 168) || (Math.abs(nx) < 115 && nz > -58)) continue;
      // Each step should stay outward of the peak, not reverse uphill.
      if (
        Math.hypot(nx - peak.x, nz - peak.z) <
        Math.hypot(current.x - peak.x, current.z - peak.z) - step * 0.14
      )
        continue;
      const targetHeight = wrathHeightAt(nx, nz, phase);
      const drop = currentHeight - targetHeight;
      const forward = Math.sin(candidate);
      const value = drop + step * (0.19 * forward - 0.09 * Math.abs(turn));
      if (value > score) {
        score = value;
        best = { x: nx, z: nz };
        bearing = candidate;
      }
    }
    if (!best || score < -step * 0.23) {
      points.push({ ...current });
      distances.push(distances[i - 1]);
      continue;
    }
    points.push(best);
    distances.push(distances[i - 1] + Math.hypot(best.x - current.x, best.z - current.z));
    heading = bearing * 0.68 + heading * 0.32;
  }
  return { peak: peakIndex, start, end, points, distances };
}

/** Generate visible rock clusters from one seed convention so that the
 * dust stage can trace the very same avalanche routes. */
export function wrathDebrisRoute(compact: boolean, major: boolean, index: number): WrathSlideRoute {
  const peakIndex = index % 3;
  const local = Math.floor(index / 3);
  const parentCount = compact ? 9 : 16;
  const parentSeed =
    !major && local % 4 !== 3 ? 100 + peakIndex + (local % parentCount) * 3 : undefined;
  return wrathSlideRoute(peakIndex, index + (major ? 100 : 700), major, parentSeed);
}

/** Seekable distance along the same routed talus path used by ash. */
export function wrathRoutePoint(route: WrathSlideRoute, progress: number): SlidePoint {
  const total = route.distances[route.distances.length - 1];
  const distance = clamp(progress) * total;
  for (let i = 1; i < route.points.length; i++) {
    const length = route.distances[i] - route.distances[i - 1];
    if (distance > route.distances[i] || length < 0.0001) continue;
    const p = (distance - route.distances[i - 1]) / length;
    return {
      x: lerp(route.points[i - 1].x, route.points[i].x, p),
      z: lerp(route.points[i - 1].z, route.points[i].z, p),
    };
  }
  return route.points[route.points.length - 1];
}

export function wrathSlideProgress(phase: number, route: WrathSlideRoute) {
  const u = clamp((phase - route.start) / (route.end - route.start));
  // Accelerate out of the scar, then come to rest in its scree fan.
  return smooth(0, 1, u);
}

interface Fragment {
  route: WrathSlideRoute;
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
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const rugged =
      0.8 +
      0.21 * Math.abs(Math.sin(x * 13.1 + y * 9.7 + z * 11.9)) +
      0.1 * Math.sin(x * 19 - z * 17);
    p.setXYZ(i, x * rugged, y * rugged, z * rugged);
    // Fractured stone keeps mottled mineral faces and weathered side
    // surfaces; a chunk no longer reads as a uniformly shaded polygon.
    const shade = 0.82 + 0.26 * noise(x * 3.1 + y * 1.7, z * 3.2 + y * 1.9);
    colors.set([shade * (1 + 0.04 * y), shade, shade * (1 - 0.03 * y)], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function makeFragments(
  compact: boolean,
  major: boolean,
  surfaceHeight: (x: number, z: number, phase: number) => number,
) {
  const count = major ? (compact ? 27 : 48) : compact ? 142 : 312;
  const geo = rockGeometry(major ? 1 : 0);
  const mat = new MeshStandardMaterial({ roughness: 0.98, flatShading: true, vertexColors: true });
  const mesh = new InstancedMesh(geo, mat, count);
  const obj = new Object3D(),
    c = new Color();
  const dark = new Color('#5b5757'),
    light = new Color('#897b71');
  const data: Fragment[] = [];
  for (let i = 0; i < count; i++) {
    const seed = i + (major ? 100 : 700);
    const route = wrathDebrisRoute(compact, major, i);
    const end = route.points[route.points.length - 1];
    let sx = (major ? 6.2 : 1.2) + (major ? 14.1 : 7.8) * hash(seed, 27) ** (major ? 2.3 : 1.7);
    if (Math.abs(end.x) < 160 && end.z > -90) sx *= major ? 0.65 : 0.73;
    const sy = sx * (major ? 0.28 + 0.36 * hash(seed, 33) : 0.54 + 0.58 * hash(seed, 33));
    const sz = sx * (major ? 0.79 + 0.63 * hash(seed, 51) : 0.61 + 0.56 * hash(seed, 51));
    data.push({
      route,
      sx,
      sy,
      sz,
      rx: hash(seed, 67) * TAU,
      ry: hash(seed, 79) * TAU,
      rz: hash(seed, 83) * TAU,
      spin: (major ? 1.5 : 3.4) + hash(seed, 91) * (major ? 2.1 : 4.7),
    });
    c.copy(dark).lerp(light, hash(seed, 59) * 0.78);
    mesh.setColorAt(i, c);
  }
  mesh.frustumCulled = false;
  // The slabs now cast the same bounded terrain shadow as the gate on
  // desktop. Keep compact performance bounded without an extra shadow pass.
  mesh.castShadow = !compact;
  mesh.receiveShadow = !compact;
  const vertices = geo.getAttribute('position');
  let previous = -1;
  return {
    mesh,
    update(phase: number) {
      if (phase === previous) return;
      const wasSettled = previous >= 0.6;
      previous = phase;
      if (wasSettled && phase >= 0.6) return;
      for (let i = 0; i < count; i++) {
        const f = data[i],
          u = clamp((phase - f.route.start) / (f.route.end - f.route.start));
        const motion = wrathSlideProgress(phase, f.route);
        const { x, z } = wrathRoutePoint(f.route, motion);
        // The contiguous mountain already contains the unreleased chunks;
        // no visible model is placed in the air before the scar opens.
        const release = Math.max(0.0001, smooth(0, 0.16, u));
        obj.rotation.set(
          f.rx + f.spin * motion,
          f.ry + f.spin * 0.48 * motion,
          f.rz - f.spin * 0.72 * motion,
        );
        obj.scale.set(f.sx * release, f.sy * release, f.sz * release);
        if (u <= 0) {
          obj.position.set(x, 0, z);
          obj.updateMatrix();
          mesh.setMatrixAt(i, obj.matrix);
          continue;
        }
        obj.position.set(0, 0, 0);
        obj.updateMatrix();
        const ground = surfaceHeight(x, z, phase);
        // Find the underside of the oriented, scaled chunk against a local
        // terrain tangent. Unlike placing its centre at a constant height,
        // this keeps irregular slabs partially in contact on steep faces.
        const d = Math.min(8, Math.max(2, f.sx * 0.22));
        const gx = (surfaceHeight(x + d, z, phase) - ground) / d;
        const gz = (surfaceHeight(x, z + d, phase) - ground) / d;
        const m = obj.matrix.elements;
        let support = 0;
        let tx = 0,
          ty = 0,
          tz = 0;
        let lowest = Infinity,
          lx = 0,
          lz = 0;
        for (let j = 0; j < vertices.count; j++) {
          const vx = vertices.getX(j),
            vy = vertices.getY(j),
            vz = vertices.getZ(j);
          const px = m[0] * vx + m[4] * vy + m[8] * vz;
          const py = m[1] * vx + m[5] * vy + m[9] * vz;
          const pz = m[2] * vx + m[6] * vy + m[10] * vz;
          const candidate = gx * px + gz * pz - py;
          if (candidate > support) {
            support = candidate;
            tx = px;
            ty = py;
            tz = pz;
          }
          if (py < lowest) {
            lowest = py;
            lx = px;
            lz = pz;
          }
        }
        // A tangent alone can overestimate support on a curved crag.
        // Test the predicted contact vertex against the *actual* height
        // field (and the bottommost vertex for larger blocks). An embedded
        // ledge now remains in contact even where the slope bends sharply.
        let actual = surfaceHeight(x + tx, z + tz, phase) - ground - ty;
        if (major)
          actual = Math.max(actual, surfaceHeight(x + lx, z + lz, phase) - ground - lowest);
        const hop = Math.sin(Math.PI * u) * Math.min(f.sy * 0.18, major ? 1.2 : 1.6);
        const clearance =
          Math.min(major ? 13.2 : 6.3, support * 0.61, actual - 0.45) - f.sy * (1 - release) * 0.44;
        obj.position.set(x, ground + clearance + hop, z);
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
  const mat = new MeshStandardMaterial({ roughness: 1, flatShading: true, vertexColors: true });
  const mesh = new InstancedMesh(geo, mat, count);
  const obj = new Object3D(),
    c = new Color(),
    aColor = new Color('#4c4746'),
    bColor = new Color('#7c6a5f');
  for (let i = 0; i < count; i++) {
    // Broken stone lies in irregular alluvial clusters rather than
    // uniformly sized isolated dots over the Anfauglith.
    const clustered = i % 4 !== 0;
    const a = clustered ? ((i % 7) * TAU) / 7 + (hash(i, 5) - 0.5) * 0.59 : hash(i, 5) * TAU;
    const r = clustered ? 262 + 510 * hash(i, 8) ** 1.25 : 240 + 650 * Math.sqrt(hash(i, 8));
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.68 - 120;
    const size = 0.48 + (clustered ? 9.7 : 5.4) * hash(i, 11) ** 2.7;
    const h = wrathHeight(x, z);
    const nearGate = Math.abs(x) < 105 && z > -40 && z < 170;
    const movingGround = Math.abs(h - wrathAftermathHeight(x, z)) > 3;
    obj.position.set(x, h - size * 0.12, z);
    obj.rotation.set(hash(i, 13) * TAU, hash(i, 17) * TAU, hash(i, 19) * TAU);
    const scale = nearGate || movingGround ? 0.001 : size;
    obj.scale.set(scale, scale * (0.43 + 0.55 * hash(i, 27)), scale * (0.73 + 0.56 * hash(i, 31)));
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
  heightAt(x: number, z: number, phase: number): number;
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
  const heightAt = wrathMeshHeightSampler(geometry);
  const major = makeFragments(compact, true, heightAt),
    minor = makeFragments(compact, false, heightAt),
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
    heightAt,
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
