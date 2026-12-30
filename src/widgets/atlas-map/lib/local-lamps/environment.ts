import { cinematicGroundGLSL } from '../cinematic-ground';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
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
import { createCinematicWaterTexture } from '../cinematic-water-material';

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export type LampSite = 0 | 1;
export const LAMP_SITE_ORIGINS = [-3500, 3500] as const;
const direction = (site: LampSite) => (site === 0 ? 1 : -1);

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
    noise(x * 2.13 + 31, z * 2.13) * 0.29 +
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

const PONDS = [
  { x: -445, z: 285, rx: 125, rz: 78, y: -2.8 },
  { x: 405, z: 335, rx: 174, rz: 103, y: -1.8 },
] as const;

function pondRadius(site: LampSite, x: number, z: number) {
  const p = PONDS[site];
  const u = (x - p.x) / p.rx,
    v = (z - p.z) / p.rz,
    a = Math.atan2(v, u);
  return Math.hypot(u, v) / (1 + 0.075 * Math.sin(a * 4 + 0.4) + 0.046 * Math.cos(a * 7 - 0.5));
}
function fallClearance(site: LampSite, x: number, z: number) {
  const d = x * direction(site);
  const foundation = 1 - smooth(90, 128, Math.hypot(x, z));
  const corridor =
    smooth(-100, 0, d) * (1 - smooth(572, 670, d)) * (1 - smooth(68, 126, Math.abs(z)));
  return Math.max(foundation, corridor);
}

/** Relative coordinates; each lamp remains rooted on a broad, nearly level shelf. */
export function lampSiteHeight(site: LampSite, x: number, z: number): number {
  const seed = site * 29;
  const low =
    4 +
    12 * (fractal(x / 175 + seed, z / 175) - 0.45) +
    7 * (fractal(x / 48, z / 48 + seed) - 0.5) +
    2.4 * (fractal(x / 19.3, z / 23.1 + seed) - 0.5);
  let land = low;
  if (site === 0) {
    // Far north: irregular dark mountains, nearer rocky moraine-like ridges.
    const ridgeZ = -1080 + 137 * Math.sin(x / 410) + 63 * Math.sin(x / 167);
    const mountains =
      555 * Math.exp(-(((z - ridgeZ) / 315) ** 2)) * (0.26 + 0.74 * fractal(x / 201, z / 172));
    const spurs =
      145 * ellipse(x, z, -795, -580, 390, 105, -0.63) +
      118 * ellipse(x, z, 807, -750, 400, 128, 0.58);
    const foothill =
      72 * ellipse(x, z, -600, -225, 320, 122, -0.67) +
      64 * ellipse(x, z, 700, -300, 330, 143, 0.4);
    // Nested gullies and weathered ribs break the distant ridge into
    // individual faces instead of a smooth repetitive height-field wall.
    const erosion =
      (Math.abs(fractal(x / 76 + 14, z / 180) - 0.49) * 2 - 0.29) * 0.29 +
      (fractal(x / 28, z / 67 + 7) - 0.5) * 0.12;
    land +=
      mountains +
      spurs +
      foothill +
      (mountains + spurs) * (erosion + 0.22 * (fractal(x / 43, z / 43) - 0.5));
  } else {
    // The warmer spring-land is broader and rounded rather than a copy of the north.
    const hills =
      76 * ellipse(x, z, -880, -865, 440, 255, 0.39) +
      94 * ellipse(x, z, 705, -905, 450, 245, -0.55) +
      62 * ellipse(x, z, 1070, -340, 390, 190, 0.41) +
      37 * ellipse(x, z, 515, 650, 390, 245, 0.7) +
      52 * ellipse(x, z, -1110, 250, 440, 174, -0.4);
    const ridge =
      270 *
      Math.exp(-(((z + 1475 + 110 * Math.sin(x / 420)) / 340) ** 2)) *
      (0.45 + 0.58 * fractal(x / 235, z / 230));
    land += hills + ridge + (hills + ridge) * 0.19 * (fractal(x / 61, z / 61) - 0.5);
  }
  const foundationShoulders =
    (site === 0 ? 44 : 31) *
    (ellipse(x, z, -126 * direction(site), -84, 210, 96, -0.62) +
      0.8 * ellipse(x, z, -105 * direction(site), 115, 188, 72, 0.58)) *
    (0.7 + 0.62 * fractal(x / 51, z / 47));
  // Two low, irregular shoulders grow from the valley rather than a floating
  // circular platform. Their approach to the masonry is cut by the shelf.
  land += foundationShoulders;
  const pond = pondRadius(site, x, z);
  const p = PONDS[site];
  land = lerp(land, p.y - 8.5 + 2.2 * fractal(x / 44, z / 44), 1 - smooth(0.65, 1.16, pond));
  // The foundation is level, and the inward fall corridor is open, but the
  // surrounding geology remains continuous (no platform edge or flat disc).
  const clear = fallClearance(site, x, z);
  const corridorLevel = 2.2 * smooth(92, 250, Math.abs(x)) * (0.6 + 0.4 * noise(x / 80, z / 80));
  return lerp(land, corridorLevel, clear);
}

export function lampDamageProgress(site: LampSite, phase: number): number {
  return site === 0 ? smooth(0.388, 0.445, phase) : smooth(0.674, 0.735, phase);
}
/** The bowl strike starts a regional system of rifts and depressed shelves.
 * Keep the pedestal stable enough for the independent rigid monument motion,
 * but do not limit the damage to the impact crater itself. */
function ruptureMask(site: LampSite, x: number, z: number) {
  const dx = x * direction(site) - 492;
  const localZ = z - 9 * direction(site);
  const foundation = smooth(98, 180, Math.hypot(x, z));
  const footprint = 1 - smooth(0.12, 1.08, Math.hypot(dx / 1050, localZ / 1240));
  return foundation * footprint;
}

function ruptureHeight(site: LampSite, x: number, z: number) {
  const dx = x * direction(site) - 492;
  const localZ = z - 9 * direction(site);
  const mask = ruptureMask(site, x, z);
  const jag = 13 * Math.sin(dx / 27 + 0.7 * Math.sin(dx / 14));
  const main = 1 - smooth(10, 76, Math.abs(localZ - 0.24 * dx - 32 * Math.sin(dx / 110) - jag));
  const north = 1 - smooth(11, 62, Math.abs(dx + 0.43 * localZ + 46 * Math.sin(localZ / 94)));
  const fork = 1 - smooth(8, 43, Math.abs(localZ + 0.65 * dx + 58 * Math.sin(dx / 131 + 1)));
  // Large tilted slabs and valleys make the distant land silhouette change.
  const downthrow = smooth(-65, 125, localZ - 0.24 * dx) * (1 - smooth(210, 890, Math.abs(dx)));
  const basin = Math.exp(-((dx / 370) ** 2 + (localZ / 410) ** 2));
  const uplift =
    smooth(50, 260, -localZ - 0.3 * dx) * (1 - smooth(410, 990, Math.hypot(dx, localZ)));
  const apron = 1 - smooth(16, 118, Math.abs(localZ - 0.51 * dx - 282 - 43 * Math.sin(dx / 146)));
  return (
    mask *
    (-22 * apron - 62 * main - 79 * north - 38 * fork - 72 * downthrow - 53 * basin + 75 * uplift)
  );
}

/** Several hundred local units of ground are swept in a few seconds.
 * A deterministic expanding front, independent of frame rate or wall clock. */
export function lampShockRadius(site: LampSite, phase: number): number {
  const impact = site === 0 ? 0.41 : 0.68;
  return 1800 * clamp((phase - impact) / (site === 0 ? 0.045 : 0.12)) ** 0.78;
}
/** Width of the settling band behind the compression front, in local units.
 * A point cannot deform before the front arrives, and the permanent scar
 * develops smoothly in its wake. CPU contacts and the vertex shader share
 * this same field; no additional terrain mesh or per-frame vertex upload.
 */
export const LAMP_RUPTURE_SETTLING_WIDTH = 240;

function impactDistance(site: LampSite, x: number, z: number): number {
  const d = direction(site);
  return Math.hypot(x - 492 * d, z - 9 * d);
}

function damageBehindFront(distance: number, radius: number, progress: number): number {
  return progress * smooth(0, LAMP_RUPTURE_SETTLING_WIDTH, radius - distance);
}

export function lampLocalDamage(site: LampSite, x: number, z: number, phase: number): number {
  return damageBehindFront(
    impactDistance(site, x, z),
    lampShockRadius(site, phase),
    lampDamageProgress(site, phase),
  );
}

export function lampSiteAftermathHeight(site: LampSite, x: number, z: number): number {
  return lampSiteHeight(site, x, z) + ruptureHeight(site, x, z);
}
export function lampSiteHeightAt(site: LampSite, x: number, z: number, phase: number): number {
  return (
    lampSiteHeight(site, x, z) + ruptureHeight(site, x, z) * lampLocalDamage(site, x, z, phase)
  );
}

function texture() {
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
        coarse = tile(x, z, 13),
        grain = tile(x, z, 37),
        fine = tile(x, z, 64);
      const band = fractal(x / 19 + broad * 2, z / 27 + coarse * 1.5);
      const fault = smooth(0.02, 0.15, Math.abs(tile(x, z, 9) - tile(x + 19, z + 31, 9)));
      const rock = clamp(
        0.21 + 0.25 * broad + 0.17 * grain + 0.12 * fine + 0.13 * band + 0.12 * fault,
      );
      const moss = clamp(0.26 + 0.29 * coarse + 0.24 * grain + 0.21 * fine);
      const i = (z * size + x) * 4;
      data[i] = Math.round(rock * 255);
      data[i + 1] = Math.round(moss * 255);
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

const NORTH_GROVES = [
  [505, 155, 64],
  [520, -153, 65],
  [-290, 280, 88],
  [-580, 425, 140],
  [-700, 80, 135],
  [-380, -280, 125],
  [-585, -390, 142],
  [260, -270, 111],
  [580, -235, 151],
  [680, 270, 130],
  [340, 380, 104],
  [-170, 590, 125],
] as const;
const SOUTH_GROVES = [
  [-500, 155, 71],
  [-515, -160, 76],
  [-280, 280, 121],
  [-660, 400, 155],
  [-725, -155, 165],
  [-340, -275, 155],
  [-620, -415, 150],
  [280, -225, 143],
  [565, -290, 165],
  [650, 170, 120],
  [140, 490, 160],
  [430, 585, 172],
  [-235, 660, 145],
] as const;
function groves(site: LampSite) {
  return site === 0 ? NORTH_GROVES : SOUTH_GROVES;
}
function groveDensity(site: LampSite, x: number, z: number) {
  let density = 0;
  for (const [cx, cz, r] of groves(site)) {
    const q = ((x - cx) / r) ** 2 + ((z - cz) / r) ** 2;
    if (q < 4.5) density = Math.max(density, Math.exp(-q));
  }
  return density;
}

function terrainGeometry(site: LampSite, compact: boolean) {
  const n = compact ? 216 : 328,
    count = (n + 1) ** 2;
  const positions = new Float32Array(count * 3),
    colors = new Float32Array(count * 3),
    uv = new Float32Array(count * 2);
  const grid = new Float32Array(count),
    morph = new Float32Array(count * 3),
    indices: number[] = [];
  // Dense near the lamp and impact, looser near the distant mountain silhouette.
  const axis = (i: number) => {
    const u = (2 * i) / n - 1;
    return 2050 * (0.34 * u + 0.66 * u ** 3);
  };
  const coords = Array.from({ length: n + 1 }, (_, i) => axis(i));
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        x = coords[i],
        z = coords[j] - 120;
      const y = lampSiteHeight(site, x, z);
      grid[k] = y;
      positions.set([x, y, z], k * 3);
      uv.set([x / 31.3, z / 31.3], k * 2);
      morph[k * 3 + 1] = ruptureHeight(site, x, z);
      if (i < n && j < n) {
        const q = k + n + 1;
        indices.push(k, q, k + 1, k + 1, q, q + 1);
      }
    }
  const sample = (i: number, j: number) => grid[clamp(j, 0, n) * (n + 1) + clamp(i, 0, n)];
  const grass = new Color(site === 0 ? '#53684f' : '#818857'),
    moss = new Color(site === 0 ? '#788064' : '#a0a268');
  const woods = new Color(site === 0 ? '#304836' : '#47613a'),
    rock = new Color(site === 0 ? '#5d6369' : '#8d8170');
  const slate = new Color(site === 0 ? '#343c44' : '#605c50'),
    shore = new Color(site === 0 ? '#697a70' : '#8f9578');
  const c = new Color(),
    r = new Color();
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        x = coords[i],
        z = coords[j] - 120,
        y = grid[k];
      const slope = Math.hypot(
        (sample(i + 1, j) - sample(i - 1, j)) /
          (coords[Math.min(n, i + 1)] - coords[Math.max(0, i - 1)]),
        (sample(i, j + 1) - sample(i, j - 1)) /
          (coords[Math.min(n, j + 1)] - coords[Math.max(0, j - 1)]),
      );
      const variation = fractal(x / 57 + site * 9, z / 52),
        wood = groveDensity(site, x, z) * (1 - fallClearance(site, x, z));
      c.copy(grass)
        .lerp(moss, 0.16 + 0.62 * variation)
        .lerp(woods, 0.86 * wood);
      r.copy(slate).lerp(rock, 0.2 + 0.8 * fractal(x / 39, z / 43 + site));
      c.lerp(r, clamp(smooth(0.22, 0.97, slope) * 0.8 + smooth(65, 240, y) * 0.23));
      c.lerp(shore, (1 - smooth(0.82, 1.18, pondRadius(site, x, z))) * 0.55);
      c.multiplyScalar(0.84 + 0.23 * variation);
      colors.set([c.r, c.g, c.b], k * 3);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('color', new BufferAttribute(colors, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const originalNormal = g.attributes['normal'].array as Float32Array,
    target = new Float32Array(positions.length);
  for (let i = 0; i < target.length; i++) target[i] = positions[i] + morph[i];
  const tmp = new BufferGeometry();
  tmp.setAttribute('position', new BufferAttribute(target, 3));
  tmp.setIndex(g.index);
  tmp.computeVertexNormals();
  const normal = tmp.attributes['normal'].array as Float32Array,
    delta = new Float32Array(normal.length);
  for (let i = 0; i < delta.length; i++) delta[i] = normal[i] - originalNormal[i];
  tmp.dispose();
  g.morphAttributes['position'] = [new BufferAttribute(morph, 3)];
  g.morphAttributes['normal'] = [new BufferAttribute(delta, 3)];
  g.morphTargetsRelative = true;
  return g;
}

function terrainMaterial(site: LampSite, tex: DataTexture) {
  const damage = { value: 0 },
    shock = { value: 0 },
    spill = { value: 0 },
    fallDirection = { value: direction(site) };
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms['lampsDetail'] = { value: tex };
    shader.uniforms['lampsDamage'] = damage;
    shader.uniforms['lampsShockRadius'] = shock;
    shader.uniforms['lampsSpill'] = spill;
    shader.uniforms['lampsDirection'] = fallDirection;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float lampsDamage,lampsShockRadius,lampsDirection;
        varying vec3 lampsPoint; varying vec3 lampsSurface; varying vec3 lampsNormal;
        // The existing baked before/after mesh supplies both slopes. Retiming
        // each vertex follows the same front as lampLocalDamage on the CPU.`,
      )
      .replace(
        '#include <morphnormal_vertex>',
        `#ifdef USE_MORPHTARGETS
        vec2 radial=position.xz-vec2(492.,9.)*lampsDirection;
        float distance=length(radial);
        float t=clamp((lampsShockRadius-distance)/${LAMP_RUPTURE_SETTLING_WIDTH.toFixed(1)},0.,1.);
        float spatialDamage=lampsDamage*t*t*(3.-2.*t);
        vec3 ruptureDelta=vec3(0.);
        // No morph texture fetch while the undamaged ground is being shown.
        if(spatialDamage>0.){
          ruptureDelta=getMorph(gl_VertexID,0,0).xyz;
          #ifdef USE_MORPHNORMALS
          vec3 fullNormal=normal+getMorph(gl_VertexID,0,1).xyz;
          // h = h0 + damage(x,z) * dh; include the derivative of the
          // moving settling band, not just a blend of endpoint normals.
          vec2 dGate=-radial/max(.001,distance) *
            (lampsDamage*6.*t*(1.-t)/${LAMP_RUPTURE_SETTLING_WIDTH.toFixed(1)});
          vec2 slope=mix(-normal.xz/max(.001,normal.y),
            -fullNormal.xz/max(.001,fullNormal.y),spatialDamage)+ruptureDelta.y*dGate;
          objectNormal=normalize(vec3(-slope.x,1.,-slope.y));
          #endif
        }
        #endif
        lampsNormal=objectNormal;`,
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nlampsPoint=position;')
      .replace(
        '#include <morphtarget_vertex>',
        `#ifdef USE_MORPHTARGETS
        transformed+=ruptureDelta*spatialDamage;
        #endif
        lampsSurface=transformed;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D lampsDetail; uniform float lampsDamage; uniform float lampsSpill; uniform float lampsShockRadius; uniform float lampsDirection; varying vec3 lampsPoint; varying vec3 lampsSurface; varying vec3 lampsNormal;
${cinematicGroundGLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 surfaceNormal=normalize(lampsNormal);
        vec3 w=pow(abs(surfaceNormal),vec3(3.));w/=max(dot(w,vec3(1.)),.001);
        // Blend independent, irregular geological scales in world coordinates.
        // A single bump tile on horizontal faces produced parallel ripples
        // across the entire valley. Restrict bedding to rock faces instead.
        vec3 p=lampsSurface/vec3(47.3,31.9,44.1);
        vec3 rockP=lampsSurface/vec3(23.9,16.7,19.7);
        vec3 drift=texture2D(lampsDetail,lampsPoint.xz/173.7).rgb-.5;
        p+=drift*1.3;rockP+=drift*.85;
        float stone=texture2D(lampsDetail,rockP.yz).r*w.x+texture2D(lampsDetail,p.xz).r*w.y+texture2D(lampsDetail,rockP.xy).r*w.z;
        vec4 mossDetail=texture2D(lampsDetail,p.xz);
        float moss=mossDetail.g;
        float broad=texture2D(lampsDetail,lampsPoint.xz/183.3).b;
        float fine=texture2D(lampsDetail,lampsPoint.xz/13.9+drift.xz).r;
        float field=texture2D(lampsDetail,lampsPoint.xz/57.9+vec2(.47,.28)+drift.xz).r;
        float detailField=texture2D(lampsDetail,lampsPoint.xz/31.9+drift.xz).r;
        float side=smoothstep(.045,.35,1.-abs(surfaceNormal.y));
        float bedding=sin(lampsSurface.y*.27+drift.z*9.+lampsSurface.x*.009+lampsSurface.z*.012);
        float scree=smoothstep(.37,.68,stone*.60+fine*.25+field*.15);
        float grassTone=(.61+.75*moss)*(.61+.77*broad)*(.73+.52*fine);
        float rockTone=(.45+1.02*stone)*(.78+.44*field+.08*bedding);
        rockTone*=.84+.31*smoothstep(.34,.69,detailField);
        diffuseColor.rgb*=mix(grassTone,rockTone,side);
        float macroPatch=texture2D(lampsDetail,lampsPoint.xz/385.+drift.xz*.45).b;
        float dryGrass=smoothstep(.33,.66,macroPatch*.76+field*.24)*(1.-side);
        diffuseColor.rgb*=mix(vec3(.83,.93,.94),vec3(1.22,1.07,.79),dryGrass*.72);
        // Broken strata and fine sediment streaks enrich slopes without
        // painting obvious repeated bands onto distant grassy flats.
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.16,1.06),side*scree*.28);
        // Branching fractures and ash reach far beyond the initial contact crater.
        float dx=lampsPoint.x*lampsDirection-492.;
        float localZ=lampsPoint.z-9.*lampsDirection;
        float radial=length(vec2(dx,localZ));
        float distanceToImpact=length(vec2(dx/1050.,localZ/1240.));
        float pedestal=smoothstep(98.,180.,length(lampsPoint.xz));
        float localDamage=lampsDamage*smoothstep(0.,${LAMP_RUPTURE_SETTLING_WIDTH.toFixed(1)},lampsShockRadius-radial);
        float injured=(1.-smoothstep(.12,1.08,distanceToImpact+(detailField-.5)*.10))*pedestal*localDamage;
        float jag=13.*sin(dx/27.+.7*sin(dx/14.));
        float crack1=1.-smoothstep(10.,76.,abs(localZ-.24*dx-32.*sin(dx/110.)-jag));
        float crack2=1.-smoothstep(11.,62.,abs(dx+.43*localZ+46.*sin(localZ/94.)));
        float crack3=1.-smoothstep(8.,43.,abs(localZ+.65*dx+58.*sin(dx/131.+1.)));
        float apron=1.-smoothstep(16.,118.,abs(localZ-.51*dx-282.-43.*sin(dx/146.)));
        float crack=max(apron*.56,max(crack1,max(crack2,crack3)));
        float darkFissure=crack*injured;
        vec3 ash=vec3(.092,.082,.068)*(.65+.75*stone);
        vec3 exposedStone=vec3(.19,.155,.115)*(.78+.39*field+.21*stone);
        // Flat land is scorched, but the exposed fracture lips and fresh
        // sidewalls retain mineral color. Avoid an unreadable solid black hole.
        float freshWall=injured*side*smoothstep(.17,.72,crack);
        diffuseColor.rgb=mix(diffuseColor.rgb,ash,injured*.68);
        diffuseColor.rgb=mix(diffuseColor.rgb,exposedStone,freshWall*.63);
        float fissureFloor=darkFissure*(1.-side*.72);
        diffuseColor.rgb*=1.-fissureFloor*.71;
        // Dust squeezed out of the ground along uneven, propagating compression fronts.
        // No holographic or emissive circles: the moving front is a mottled band of debris.
        float frontDistance=abs(radial-lampsShockRadius+(broad-.5)*125.);
        float gate=smoothstep(15.,120.,lampsShockRadius)*(1.-smoothstep(1350.,1800.,lampsShockRadius));
        float front=(1.-smoothstep(18.,145.,frontDistance))*gate*pedestal;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.17)*(.66+.65*stone),front*.8);
        float terrainRelief=mix((moss-.5)*1.8+(fine-.5)*.85,
          (stone-.5)*2.9+(field-.5)*2.8,side);
        terrainRelief+=injured*((detailField-.5)*1.25-fissureFloor*1.2);
        float terrainRoughness=mix(.85+.13*moss,.73+.23*stone,side);
      `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // The lamps' released light pours across the broken land, distinct
        // from glowing lava. A short, irregular scattering field advances
        // within the damaged terrain and disappears with the lost vessel.
        vec3 spilledHue=mix(vec3(1.,.61,.26),vec3(.47,.70,.82),step(0.,lampsDirection));
        float reach=max(180.,lampsShockRadius*.74);
        float invaded=1.-smoothstep(reach*.45,reach,radial+(detailField-.5)*92.);
        float nearby=exp(-radial*radial/(225.*225.));
        float hotPatch=smoothstep(.31,.72,broad*.72+field*.28);
        float withinScar=injured*pow(crack,1.32);
        float broadSpill=nearby*(.13+.15*field)+invaded*withinScar*(.11+.19*hotPatch)*hotPatch;
        totalEmissiveRadiance+=spilledHue*lampsSpill*broadSpill;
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
  mat.customProgramCacheKey = () => 'spring-lamps-terrain-v8-relief';
  return {
    mat,
    update(progress: number, phase: number) {
      damage.value = progress;
      shock.value = lampShockRadius(site, phase);
      const impact = site === 0 ? 0.41 : 0.68;
      spill.value =
        smooth(impact - 0.006, impact + 0.004, phase) *
        (1 - smooth(impact + 0.025, impact + (site === 0 ? 0.053 : 0.091), phase));
    },
  };
}

/** Primitive tall fern crown: no flowers or modern broadleaf planting. */
function fernGeometry(tall: boolean) {
  const positions: number[] = [],
    colors: number[] = [];
  const triangle = (a: number[], b: number[], c: number[], shade: number[]) => {
    positions.push(...a, ...b, ...c);
    colors.push(...shade, ...shade, ...shade);
  };
  if (tall) {
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5,
        b = (TAU * (i + 1)) / 5;
      const p0 = [Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055],
        p1 = [Math.cos(b) * 0.055, 0, Math.sin(b) * 0.055];
      const p2 = [Math.cos(a) * 0.025, 0.78, Math.sin(a) * 0.025],
        p3 = [Math.cos(b) * 0.025, 0.78, Math.sin(b) * 0.025];
      triangle(p0, p2, p1, [0.35, 0.26, 0.16]);
      triangle(p1, p2, p3, [0.35, 0.26, 0.16]);
    }
  }
  const fronds = tall ? 7 : 6,
    rootY = tall ? 0.76 : 0.05;
  for (let i = 0; i < fronds; i++) {
    const a = (TAU * i) / fronds + hash(i, 31) * 0.28,
      span = (tall ? 0.43 : 0.58) * (0.8 + 0.32 * hash(i, 7));
    const xx = Math.cos(a),
      zz = Math.sin(a),
      wx = -zz,
      wz = xx;
    const base = [0, rootY, 0];
    const middle = [xx * span * 0.55, rootY + (tall ? 0.22 : 0.5), zz * span * 0.55];
    const tip = [xx * span, rootY + (tall ? 0.04 : 0.3), zz * span];
    const left = [middle[0] + wx * span * 0.19, middle[1] - 0.06, middle[2] + wz * span * 0.19];
    const right = [middle[0] - wx * span * 0.19, middle[1] - 0.06, middle[2] - wz * span * 0.19];
    triangle(base, middle, left, [0.69, 0.82, 0.6]);
    triangle(base, right, middle, [0.61, 0.74, 0.53]);
    triangle(middle, tip, left, [0.78, 0.91, 0.67]);
    triangle(middle, right, tip, [0.72, 0.86, 0.6]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  g.computeVertexNormals();
  return g;
}

/** Stout ancestral tree with irregular, layered conifer-like whorls. */
function ancientTreeGeometry() {
  const positions: number[] = [],
    colors: number[] = [];
  const triangle = (a: number[], b: number[], c: number[], shade: number[]) => {
    positions.push(...a, ...b, ...c);
    colors.push(...shade, ...shade, ...shade);
  };
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5,
      b = (TAU * (i + 1)) / 5;
    const p0 = [Math.cos(a) * 0.071, 0, Math.sin(a) * 0.071],
      p1 = [Math.cos(b) * 0.071, 0, Math.sin(b) * 0.071];
    const p2 = [Math.cos(a) * 0.035, 0.92, Math.sin(a) * 0.035],
      p3 = [Math.cos(b) * 0.035, 0.92, Math.sin(b) * 0.035];
    triangle(p0, p2, p1, [0.4, 0.3, 0.22]);
    triangle(p1, p2, p3, [0.4, 0.3, 0.22]);
  }
  for (let tier = 0; tier < 3; tier++) {
    const y = 0.46 + tier * 0.17,
      r = 0.37 - tier * 0.082;
    for (let i = 0; i < 7; i++) {
      const a = (TAU * i) / 7 + tier * 0.6,
        b = (TAU * (i + 1)) / 7 + tier * 0.6;
      const p0 = [
        Math.cos(a) * r * (0.86 + 0.19 * hash(i, tier)),
        y - 0.04,
        Math.sin(a) * r * (0.86 + 0.19 * hash(i, tier)),
      ];
      const p1 = [
        Math.cos(b) * r * (0.86 + 0.19 * hash(i + 1, tier)),
        y - 0.04,
        Math.sin(b) * r * (0.86 + 0.19 * hash(i + 1, tier)),
      ];
      const apex = [0, y + 0.28, 0],
        base = [0, y - 0.065, 0];
      const shade = [0.7 + tier * 0.075, 0.82 + tier * 0.055, 0.59 + tier * 0.07];
      triangle(p0, apex, p1, shade);
      triangle(p0, p1, base, [0.51, 0.64, 0.43]);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  g.computeVertexNormals();
  return g;
}

interface Plant {
  x: number;
  z: number;
  y: number;
  h: number;
  yaw: number;
  wide: number;
  injury: number;
  distance: number;
  displacement: number;
  id: number;
}
function vegetation(site: LampSite, compact: boolean) {
  const group = new Group();
  const trees = ancientTreeGeometry(),
    ferns = fernGeometry(true),
    low = fernGeometry(false);
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.99, side: DoubleSide });
  const amount = compact ? (site === 0 ? 205 : 255) : site === 0 ? 550 : 790;
  const lowAmount = compact ? 380 : 920;
  const treeMesh = new InstancedMesh(trees, mat, amount);
  const fernMesh = new InstancedMesh(ferns, mat, amount);
  const lowMesh = new InstancedMesh(low, mat, lowAmount);
  const obj = new Object3D(),
    c = new Color();
  const dark = new Color(site === 0 ? '#48664b' : '#5a733e'),
    leaf = new Color(site === 0 ? '#82906a' : '#9ca765');
  const charred = new Color('#34312b');
  const byType: Plant[][] = [[], [], []];
  const centers = groves(site);
  const add = (type: number, x: number, z: number, h: number, seed: number) => {
    const y = lampSiteHeight(site, x, z);
    const injury = ruptureMask(site, x, z);
    byType[type].push({
      x,
      y,
      z,
      h,
      yaw: hash(seed, 49) * TAU,
      wide: 0.78 + 0.29 * hash(seed, 51),
      injury,
      distance: impactDistance(site, x, z),
      displacement: ruptureHeight(site, x, z),
      id: seed,
    });
  };
  for (let i = 0; i < amount * 5 && byType[0].length + byType[1].length < amount; i++) {
    const [cx, cz, r] = centers[i % centers.length],
      a = hash(i, 7) * TAU,
      d = Math.sqrt(hash(i, 13)) * r;
    const x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d;
    if (fallClearance(site, x, z) > 0.15 || pondRadius(site, x, z) < 1.16 || Math.hypot(x, z) < 135)
      continue;
    const slope =
      Math.hypot(
        lampSiteHeight(site, x + 3, z) - lampSiteHeight(site, x - 3, z),
        lampSiteHeight(site, x, z + 3) - lampSiteHeight(site, x, z - 3),
      ) / 6;
    if (slope > 0.48) continue;
    const isFern = hash(i, 21) < (site === 0 ? 0.39 : 0.65);
    add(isFern ? 1 : 0, x, z, site === 0 ? 9 + 14 * hash(i, 31) : 12 + 19 * hash(i, 31), i);
  }
  for (let i = 0; i < lowAmount * 5 && byType[2].length < lowAmount; i++) {
    const a = hash(i, 71) * TAU,
      r = 100 + 610 * Math.sqrt(hash(i, 67));
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      fallClearance(site, x, z) > 0.38 ||
      pondRadius(site, x, z) < 1.08 ||
      hash(i, 13) > 0.48 + 0.39 * groveDensity(site, x, z)
    )
      continue;
    add(2, x, z, 1.9 + 3.8 * hash(i, 83), i + 3000);
  }
  const meshes = [treeMesh, fernMesh, lowMesh];
  for (let i = 0; i < meshes.length; i++) {
    meshes[i].count = byType[i].length;
    meshes[i].frustumCulled = false;
    group.add(meshes[i]);
  }
  group.name = 'Moss, primitive fern crowns and ancient woodland; no blossoms';
  let previousRadius = -1;
  let previousProgress = -1;
  return {
    group,
    update(phase: number) {
      const radius = lampShockRadius(site, phase);
      const progress = lampDamageProgress(site, phase);
      if (radius === previousRadius && progress === previousProgress) return;
      previousRadius = radius;
      previousProgress = progress;
      for (let type = 0; type < meshes.length; type++) {
        const mesh = meshes[type];
        for (let i = 0; i < byType[type].length; i++) {
          const p = byType[type][i];
          const damage = damageBehindFront(p.distance, radius, progress);
          const burned = clamp(p.injury * 1.4) * damage;
          const tilt = (0.32 + 1.08 * hash(p.id, 97)) * burned;
          obj.position.set(p.x, p.y + p.displacement * damage - 0.12, p.z);
          const bearing = Math.atan2(p.z - 9 * direction(site), p.x - 492 * direction(site));
          obj.rotation.set(Math.sin(bearing) * tilt, p.yaw, -Math.cos(bearing) * tilt);
          obj.scale.set(p.h * p.wide, p.h, p.h);
          obj.updateMatrix();
          mesh.setMatrixAt(i, obj.matrix);
          c.copy(dark)
            .lerp(leaf, hash(p.id, 59))
            .lerp(charred, burned * 0.92);
          mesh.setColorAt(i, c);
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const m of meshes) m.dispose();
      trees.dispose();
      ferns.dispose();
      low.dispose();
      mat.dispose();
    },
  };
}

function pond(site: LampSite, detail: DataTexture) {
  const p = PONDS[site],
    positions: number[] = [p.x, p.y, p.z],
    indices: number[] = [];
  const n = 64;
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      rad = 0.99 * (1 + 0.075 * Math.sin(a * 4 + 0.4) + 0.046 * Math.cos(a * 7 - 0.5));
    positions.push(p.x + Math.cos(a) * rad * p.rx, p.y, p.z + Math.sin(a) * rad * p.rz);
    indices.push(0, ((i + 1) % n) + 1, i + 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const clock = { value: 0 };
  const surge = { value: 0 };
  const mat = new MeshStandardMaterial({
    color: site === 0 ? '#506e77' : '#608178',
    roughness: 0.23,
    metalness: 0,
    side: DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms['pondWaterDetail'] = { value: detail };
    s.uniforms['pondClock'] = clock;
    s.uniforms['pondSurge'] = surge;
    s.uniforms['pondCenter'] = { value: [p.x, p.z] };
    s.uniforms['pondRadii'] = { value: [p.rx, p.rz] };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 pondPoint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npondPoint=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D pondWaterDetail; uniform float pondClock,pondSurge; uniform vec2 pondCenter,pondRadii; varying vec2 pondPoint;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float footprint=max(length(dFdx(pondPoint)),length(dFdy(pondPoint)));
        vec4 broad=texture2D(pondWaterDetail,pondPoint*.018+vec2(-pondClock*.009,pondClock*.005));
        vec4 fine=texture2D(pondWaterDetail,pondPoint*.049+vec2(pondClock*.016,-pondClock*.012));
        vec2 pondSlope=(broad.rg*2.-1.)*(.36+.39*pondSurge)*(1.-smoothstep(2.,12.,footprint))+
          (fine.rg*2.-1.)*(.19+.22*pondSurge)*(1.-smoothstep(.6,4.2,footprint));
        diffuseColor.rgb*=.89+.18*broad.a;
        // The pressure pulse travelling through the land agitates the pond.
        // Crossing wave crests and small bubbles converge on its irregular
        // shore; no foam or extra roughness before the actual front arrives.
        vec2 relative=(pondPoint-pondCenter)/pondRadii;
        float shore=length(relative);
        float wave=.5+.26*sin(pondPoint.x*.18+pondPoint.y*.07-pondClock*3.)
          +.24*cos(pondPoint.y*.16-pondPoint.x*.035-pondClock*2.5);
        float bubbles=smoothstep(.17,.72,broad.b)*(.50+.50*fine.a);
        float foam=smoothstep(.59,.92,wave)*(.18+.82*smoothstep(.63,.95,shore))*(.20+.80*bubbles);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.30,.31),pondSurge*foam*.78);
        diffuseColor.rgb*=1.+pondSurge*(wave-.5)*.22;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        // Physical lamp/hemisphere lighting now sees the moving water normal,
        // rather than a flat material with oscillating stripes of pigment.
        vec3 tx=normalize(mat3(viewMatrix)*vec3(1.,0.,0.));
        vec3 tz=normalize(mat3(viewMatrix)*vec3(0.,0.,1.));
        normal=normalize(normal-tx*pondSlope.x-tz*pondSlope.y);`,
      );
  };
  mat.customProgramCacheKey = () => 'spring-shock-pond-v3-water-ripples';
  const mesh = new Mesh(geo, mat);
  mesh.name = 'Ancient quiet inland water';
  return {
    mesh,
    update(time: number, phase: number) {
      clock.value = time;
      const directionToImpact = direction(site);
      const distance = Math.hypot(p.x - 492 * directionToImpact, p.z - 9 * directionToImpact);
      const passage = lampShockRadius(site, phase) - distance;
      surge.value = smooth(-p.rx, 0, passage) * (1 - smooth(140, 680, passage));
      mat.roughness = 0.23 + 0.12 * surge.value;
      mesh.position.y = ruptureHeight(site, p.x, p.z) * lampLocalDamage(site, p.x, p.z, phase);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

function stones(site: LampSite, compact: boolean) {
  const count = compact ? 165 : 440,
    geo = new IcosahedronGeometry(1, 0);
  const p = geo.attributes['position'];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      deform = 0.82 + 0.22 * Math.abs(Math.sin(x * 13 + y * 9 + z * 11));
    p.setXYZ(i, x * deform, y * deform, z * deform);
  }
  geo.computeVertexNormals();
  const mat = new MeshStandardMaterial({ flatShading: true, roughness: 0.98 });
  const mesh = new InstancedMesh(geo, mat, count),
    obj = new Object3D(),
    c = new Color();
  const dark = new Color(site === 0 ? '#454d54' : '#665e50'),
    light = new Color(site === 0 ? '#757a7c' : '#937f68');
  let used = 0;
  const groundStones: {
    x: number;
    z: number;
    y: number;
    distance: number;
    displacement: number;
    injury: number;
    scale: number[];
    rotation: number[];
  }[] = [];
  for (let i = 0; i < count * 3 && used < count; i++) {
    const a = hash(i, 17) * TAU,
      r = 150 + 690 * Math.sqrt(hash(i, 21));
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (fallClearance(site, x, z) > 0.25 || pondRadius(site, x, z) < 1.1) continue;
    const size = (site === 0 ? 1.4 : 1.0) + (site === 0 ? 9.6 : 6.4) * hash(i, 25) ** 2;
    obj.position.set(x, lampSiteHeight(site, x, z) - size * 0.24, z);
    obj.rotation.set(hash(i, 31) * TAU, hash(i, 37) * TAU, hash(i, 41) * TAU);
    obj.scale.set(size, size * (0.39 + 0.44 * hash(i, 53)), size * (0.65 + 0.44 * hash(i, 61)));
    obj.updateMatrix();
    mesh.setMatrixAt(used, obj.matrix);
    groundStones.push({
      x,
      z,
      y: obj.position.y,
      distance: impactDistance(site, x, z),
      displacement: ruptureHeight(site, x, z),
      injury: ruptureMask(site, x, z),
      scale: obj.scale.toArray(),
      rotation: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
    });
    c.copy(dark).lerp(light, hash(i, 71));
    mesh.setColorAt(used, c);
    used++;
  }
  mesh.count = used;
  let previousRadius = -1;
  let previousProgress = -1;
  return {
    mesh,
    update(phase: number) {
      const radius = lampShockRadius(site, phase);
      const progress = lampDamageProgress(site, phase);
      if (radius === previousRadius && progress === previousProgress) return;
      previousRadius = radius;
      previousProgress = progress;
      groundStones.forEach((p, i) => {
        const damage = damageBehindFront(p.distance, radius, progress);
        obj.position.set(p.x, p.y + p.displacement * damage, p.z);
        obj.scale.set(p.scale[0], p.scale[1], p.scale[2]);
        obj.rotation.set(p.rotation[0], p.rotation[1], p.rotation[2] + damage * p.injury * 0.22);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

function createSite(site: LampSite, compact: boolean, pondDetail: DataTexture) {
  const root = new Group();
  root.position.x = LAMP_SITE_ORIGINS[site];
  root.name =
    site === 0 ? 'Illuin: rugged northern spring-land' : 'Ormal: warmer southern spring-land';
  const tex = texture(),
    geo = terrainGeometry(site, compact),
    surface = terrainMaterial(site, tex);
  const ground = new Mesh(geo, surface.mat);
  ground.name = 'Local terrain with regional impact rupture';
  ground.receiveShadow = true;
  const plants = vegetation(site, compact),
    water = pond(site, pondDetail),
    rocks = stones(site, compact);
  root.add(ground, plants.group, water.mesh, rocks.mesh);
  return {
    root,
    update(phase: number, time: number) {
      const progress = lampDamageProgress(site, phase);
      if (ground.morphTargetInfluences) ground.morphTargetInfluences[0] = progress;
      surface.update(progress, phase);
      plants.update(phase);
      rocks.update(phase);
      water.update(time, phase);
    },
    dispose() {
      geo.dispose();
      surface.mat.dispose();
      tex.dispose();
      plants.dispose();
      water.dispose();
      rocks.dispose();
      root.clear();
    },
  };
}

export function createLampsEnvironment(compact: boolean): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Two separate spring landscapes before the Sun';
  const pondDetail = createCinematicWaterTexture();
  const north = createSite(0, compact, pondDetail),
    south = createSite(1, compact, pondDetail);
  root.add(north.root, south.root);
  const update = (phase: number, time: number) => {
    north.root.visible = phase < 0.47;
    south.root.visible = phase >= 0.47;
    (north.root.visible ? north : south).update(phase, time);
  };
  update(0.24, 0);
  return {
    root,
    update,
    dispose() {
      north.dispose();
      south.dispose();
      pondDetail.dispose();
      root.clear();
    },
  };
}
