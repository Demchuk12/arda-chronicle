import { applyCinematicGroundMap } from '../cinematic-ground';
import {
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  InstancedMesh,
  Object3D,
  DodecahedronGeometry,
  ShaderMaterial,
  BackSide,
  SphereGeometry,
  DoubleSide,
  DataTexture,
  RGBAFormat,
  UnsignedByteType,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  UniformsLib,
  UniformsUtils,
} from 'three';
import { createCinematicWaterTexture } from '../cinematic-water-material';
import {
  clamp,
  ease,
  mix,
  random,
  battleState,
  GATE,
  RAVENHILL,
  EAST_SPUR,
  SUMMIT,
  TAU,
} from './timing';

export const BATTLE_FOG = 0x9da2a3;
export const BATTLE_DENSITY = 0.00029;
export const RIVER_LEVEL = -2;
const stream = [
  [96, 1010],
  [120, 840],
  [232, 600],
  [262, 420],
  [336, 250],
  [372, 80],
  [330, -70],
  [214, -146],
  [104, -150],
  [10, -204],
  [-110, -282],
  [-250, -268],
  [-318, -160],
  [-272, -44],
  [-226, 40],
  [-290, 130],
  [-420, 120],
  [-520, -40],
  [-480, -330],
  [-330, -640],
  [-220, -960],
  [-260, -1500],
  [-250, -2200],
  [-350, -4000],
];
// Same north/south orientation and broad meander as the Dale city reconstruction.
const curve = new CatmullRomCurve3(
  stream.map(([x, y]) => new Vector3(x * 0.55, RIVER_LEVEL, -y * 0.55)),
);
export const RIVER = curve.getPoints(340);
export function riverGap(x: number, z: number) {
  let min = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i],
      b = RIVER[i + 1],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
    min = Math.min(min, (x - a.x - u * dx) ** 2 + (z - a.z - u * dz) ** 2);
  }
  return Math.sqrt(min);
}
/** The narrow moving-rank bank check uses a small spatial bin of river
 * segments rather than allocating/searching the entire polyline each frame. */
const RIVER_CELL = 48,
  riverBins = new Map<number, number[]>();
const binKey = (x: number, z: number) => x * 100000 + z;
for (let i = 0; i < RIVER.length - 1; i++) {
  const a = RIVER[i],
    b = RIVER[i + 1];
  for (
    let x = Math.floor((Math.min(a.x, b.x) - 17) / RIVER_CELL);
    x <= Math.floor((Math.max(a.x, b.x) + 17) / RIVER_CELL);
    x++
  )
    for (
      let z = Math.floor((Math.min(a.z, b.z) - 17) / RIVER_CELL);
      z <= Math.floor((Math.max(a.z, b.z) + 17) / RIVER_CELL);
      z++
    ) {
      const key = binKey(x, z),
        entries = riverBins.get(key);
      if (entries) entries.push(i);
      else riverBins.set(key, [i]);
    }
}
export function onBattleRiver(x: number, z: number) {
  const entries = riverBins.get(binKey(Math.floor(x / RIVER_CELL), Math.floor(z / RIVER_CELL)));
  if (!entries) return false;
  const width = channelWidth(z) + 2.6;
  for (const i of entries) {
    const a = RIVER[i],
      b = RIVER[i + 1],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
    if ((x - a.x - u * dx) ** 2 + (z - a.z - u * dz) ** 2 < width * width) return true;
  }
  return false;
}
function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, z: number) {
  const u = Math.floor(x),
    v = Math.floor(z),
    a = ease(0, 1, x - u),
    b = ease(0, 1, z - v);
  return mix(mix(hash(u, v), hash(u + 1, v), a), mix(hash(u, v + 1), hash(u + 1, v + 1), a), b);
}
const fractal = (x: number, z: number) =>
  0.54 * noise(x, z) +
  0.29 * noise(x * 2.13 + 3, z * 2.13 - 6) +
  0.17 * noise(x * 4.7 - 4, z * 4.7 + 7);
const bell = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) =>
  Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
/** Approximate relief scaled from our Dale reconstruction; coordinates not historical dimensions. */
export function battleHeight(x: number, z: number) {
  const [sx, sz] = SUMMIT;
  const dx = x - sx,
    dz = z - sz;
  const a = Math.atan2(dz, dx);
  const r = Math.hypot(dx / 1.16, dz) / (1 + 0.08 * Math.cos(3 * a) + 0.06 * Math.sin(5 * a + 1));
  const warp =
    0.13 * Math.sin(a * 3 + 0.55 * Math.sin(r / 170)) + 0.055 * Math.cos(a * 9 + r / 180);
  const cut = clamp(1 - r / (845 * (1 + warp)));
  const ribs =
    0.77 + 0.2 * Math.cos(a * 6 + 0.22 * Math.sin(r / 72)) + 0.15 * fractal(x / 70, z / 79);
  const ridgeMask = ease(10, 85, r) * (1 - ease(650, 830, r));
  const fractured =
    0.62 * Math.cos(a * 7 + Math.sin(r / 74) * 0.5) +
    0.24 * Math.cos(a * 12 - r / 110) +
    0.14 * Math.sin(a * 19 + r / 80);
  const shoulder =
    83 * bell(x, z, sx - 215, sz + 155, 170, 215) + 108 * bell(x, z, sx + 165, sz + 98, 145, 176);
  // Six unequal main ribs with branching erosion and an asymmetric summit
  // ridge. Horizontal/slanted strata break up the previous smooth conical flanks.
  const strata = Math.sin((dx * 0.71 + dz * 0.52) / 24 + 3.2 * noise(x / 81, z / 86));
  const fine = 2 * fractal(x / 34, z / 43) - 1;
  const crags = ridgeMask * (76 * fractured + 31 * fine + 16 * strata);
  const spine =
    91 * bell(x, z, sx - 47, sz + 20, 66, 138) + 48 * bell(x, z, sx + 84, sz - 29, 82, 110);
  const mountain = Math.max(0, 655 * Math.pow(cut, 1.28) * ribs + shoulder + crags + spine);
  const west = 125 * bell(x, z, -368, -330, 150, 370) * (0.66 + 0.56 * fractal(x / 100, z / 106));
  const east = 100 * bell(x, z, 405, -375, 184, 410) * (0.68 + 0.44 * fractal(x / 94, z / 100));
  const raven = 39 * bell(x, z, RAVENHILL[0], RAVENHILL[1], 60, 85);
  const eastShoulder = 26 * bell(x, z, EAST_SPUR[0], EAST_SPUR[1], 85, 110);
  // Gullied talus fans and alluvial floor vary continuously: not a flat
  // tabletop, but still gentle enough for the source-backed troop paths.
  const fans =
    14 * bell(x, z, -244, -209, 168, 211) * fractal(x / 53, z / 55) +
    13 * bell(x, z, 269, -245, 215, 155) * fractal(x / 61, z / 49);
  const plain =
    3 + 7 * (fractal(x / 125, z / 142) - 0.44) + 2.7 * (noise(x / 24, z / 31) - 0.5) + fans;
  // Low saddle near the southern portal; the river emerges from the mountain.
  const portal = bell(x, z, GATE[0], GATE[1], 45, 45);
  let h = plain + mountain + west + east + raven + eastShoulder;
  h = mix(h, 12, portal);
  // The gate opens into the upper vale, with a walkable shelf along the
  // river rather than an implausible slit in an unbroken cliff.
  const apronCenter = GATE[0] + 0.15 * (z - GATE[1]);
  const apron =
    ease(-635, -560, z) * (1 - ease(-255, -155, z)) * Math.exp(-(((x - apronCenter) / 105) ** 2));
  h = mix(h, 8 + Math.max(0, -z - 160) * 0.025, apron * 0.96);
  h += 9 * bell(x, z, -15, -18, 125, 125);
  const river = riverGap(x, z);
  if (z >= GATE[1] - 8) {
    // A rough gravel shelf follows the meanders. Keep the channel wet,
    // and taper the slope outside the near gate so banks are not cliff walls.
    const outsideGate = ease(GATE[1] + 18, GATE[1] + 105, z);
    const floodplain = 1.8 + 1.4 * fractal(x / 44, z / 42);
    const bank = outsideGate * (1 - ease(17, 47, river)) * 0.54;
    h = mix(h, floodplain, bank);
    const half = channelWidth(z);
    h = mix(-7, h, ease(half - 3, half + 17, river));
  }
  return h;
}

function channelWidth(z: number) {
  return 10.4 + 1.8 * (noise(z / 150, 6) - 0.42) + 0.7 * Math.sin(z * 0.025);
}

function axis(min: number, max: number, coreMin: number, coreMax: number, compact: boolean) {
  const a: number[] = [];
  let n = min;
  while (n < max) {
    a.push(n);
    n += n >= coreMin && n < coreMax ? (compact ? 13 : 9) : compact ? 43 : 32;
  }
  a.push(max);
  return a;
}
function landscape(compact: boolean) {
  const xs = axis(-2400, 2400, -650, 670, compact),
    zs = axis(-2500, 2450, -1520, 650, compact);
  const p: number[] = [],
    c: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  const earth = new Color(0x817865),
    dryTurf = new Color(0x77775c),
    gravel = new Color(0x8b8477),
    rock = new Color(0x777c7b),
    darkRock = new Color(0x555d5f),
    snow = new Color(0xd6dee3);
  const n = xs.length,
    m = zs.length,
    heights = new Float32Array(n * m);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const x = xs[i],
        z = zs[j],
        y = battleHeight(x, z);
      heights[j * n + i] = y;
      p.push(x, y, z);
      uv.push(x * 0.028, z * 0.028);
      if (i < n - 1 && j < m - 1) {
        const k = j * n + i;
        ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
    }
  // Slope-aware ground cover and actual stratum color at world scale.
  // Snow stays broken on steep rock; only sparse dry vegetation survives
  // around the late desolation. Gravel follows the river channel, not a painted ribbon.
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const x = xs[i],
        z = zs[j],
        y = heights[j * n + i];
      const il = Math.max(0, i - 1),
        ir = Math.min(n - 1, i + 1),
        jt = Math.max(0, j - 1),
        jb = Math.min(m - 1, j + 1);
      const sx = (heights[j * n + ir] - heights[j * n + il]) / (xs[ir] - xs[il]),
        sz = (heights[jb * n + i] - heights[jt * n + i]) / (zs[jb] - zs[jt]);
      const slope = Math.hypot(sx, sz),
        heightMask = ease(37, 220, y),
        fine = fractal(x / 18, z / 21),
        patch = fractal(x / 58, z / 62);
      const stratum =
        0.5 + 0.5 * Math.sin((x * 0.75 + z * 0.49 + y * 0.34) / 22 + 2.8 * noise(x / 78, z / 85));
      const rocky = Math.max(ease(0.26, 0.67, slope), heightMask * 0.72);
      const shore = z > GATE[1] && Math.abs(x) < 690 ? 1 - ease(12, 43, riverGap(x, z)) : 0;
      const turf =
        ease(0.33, 0.7, patch) *
        (1 - ease(0.15, 0.42, slope)) *
        (1 - ease(55, 130, y)) *
        (1 - shore);
      const tone = earth
        .clone()
        .lerp(dryTurf, turf * 0.82)
        .lerp(gravel, shore * 0.95)
        .lerp(rock, rocky)
        .lerp(darkRock, rocky * ease(0.36, 0.78, stratum) * 0.43)
        .lerp(snow, ease(335, 515, y) * (1 - ease(0.72, 1.25, slope)) * (0.65 + 0.35 * fine))
        .multiplyScalar(0.82 + 0.38 * fine);
      c.push(tone.r, tone.g, tone.b);
    }
  const g = new BufferGeometry();
  g.setIndex(ix);
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  function index(a: number[], v: number) {
    let l = 0,
      r = a.length - 1;
    while (r - l > 1) {
      const m = (l + r) >> 1;
      if (a[m] <= v) l = m;
      else r = m;
    }
    return l;
  }
  /** Use the same actual mesh heights at unit feet, not a divergent simulation. */
  function heightAt(x: number, z: number) {
    const i = index(xs, x),
      j = index(zs, z),
      u = clamp((x - xs[i]) / (xs[i + 1] - xs[i])),
      v = clamp((z - zs[j]) / (zs[j + 1] - zs[j]));
    const k = j * n + i,
      a = heights[k],
      b = heights[k + 1],
      d = heights[k + n],
      e = heights[k + n + 1];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  }
  return { g, heightAt };
}
function water() {
  const p: number[] = [],
    uv: number[] = [],
    coordinates: number[] = [],
    tangents: number[] = [],
    ix: number[] = [];
  let distance = 0;
  for (let i = 0; i < RIVER.length; i++) {
    const q = RIVER[i],
      a = RIVER[Math.max(0, i - 1)],
      b = RIVER[Math.min(RIVER.length - 1, i + 1)],
      d = new Vector3().subVectors(b, a).normalize();
    if (i) distance += q.distanceTo(RIVER[i - 1]);
    for (const k of [-1, 1]) {
      const width = channelWidth(q.z) + 1.1;
      p.push(q.x + d.z * k * width, RIVER_LEVEL, q.z - d.x * k * width);
      uv.push((k + 1) / 2, i / 22);
      // Stable physical-distance flow coordinates around each meander.
      coordinates.push(k * width, distance);
      tangents.push(d.x, d.z);
    }
    if (i < RIVER.length - 1) {
      const j = i * 2;
      ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('riverCoord', new Float32BufferAttribute(coordinates, 2));
  g.setAttribute('riverTangent', new Float32BufferAttribute(tangents, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const skyVertex = `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyFragment = `
varying vec3 dir; uniform float dusk; uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(dir);float h=max(0.,d.y);
vec3 day=mix(vec3(.60,.60,.57),vec3(.19,.27,.35),pow(h,.42));
vec3 evening=mix(vec3(.82,.35,.12),vec3(.12,.17,.28),pow(h,.36));
float west=pow(max(0.,-d.x),8.)*exp(-h*8.);
vec3 c=mix(day,evening,dusk)+vec3(.3,.13,.025)*west*dusk;
vec2 q=d.xz/(.16+max(.02,d.y))*2.+vec2(time*.009,0.);
float cloud=.55*n(q)+.29*n(q*2.2)+.16*n(q*4.4);
float a=smoothstep(.43,.72,cloud)*smoothstep(0.,.14,h);
c=mix(c,mix(vec3(.22,.23,.25),vec3(.26,.12,.10),dusk),a*.75);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
const waterVertex = /* glsl */ `
  attribute vec2 riverCoord,riverTangent;
  varying vec2 uvw,flowCoord,flowTangent;
  varying vec3 waterWorld;
  #include <fog_pars_vertex>
  void main(){
    uvw=uv;flowCoord=riverCoord;flowTangent=riverTangent;
    waterWorld=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;
const waterFragment = /* glsl */ `
  varying vec2 uvw,flowCoord,flowTangent;
  varying vec3 waterWorld;
  uniform float time,dusk;
  uniform sampler2D waterDetailMap;
  #include <fog_pars_fragment>
  void main(){
    vec2 along=normalize(flowTangent),across=vec2(along.y,-along.x);
    vec2 p=flowCoord-vec2(0.,time*4.3);
    float footprint=max(length(dFdx(waterWorld.xz)),length(dFdy(waterWorld.xz)));
    // Two stretched, independently advancing bands follow the actual
    // downstream tangent, including all bends, instead of painted UV lines.
    vec4 broad=texture2D(waterDetailMap,p*vec2(.033,.012));
    vec4 finer=texture2D(waterDetailMap,p*vec2(.077,.031)+vec2(.21,-time*.018));
    vec2 g=(broad.rg*2.-1.)*.64*(1.-smoothstep(1.8,9.,footprint))+
      (finer.rg*2.-1.)*.34*(1.-smoothstep(.45,2.7,footprint));
    vec2 slope=across*g.x+along*g.y;
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 V=normalize(cameraPosition-waterWorld),R=reflect(-V,N);
    float fresnel=.0204+.9796*pow(1.-clamp(dot(N,V),0.,1.),5.);
    float bank=smoothstep(.24,.49,abs(uvw.x-.5));
    vec3 river=mix(vec3(.022,.050,.056),vec3(.055,.050,.045),dusk);
    river=mix(river,mix(vec3(.063,.079,.058),vec3(.097,.069,.045),dusk),bank*.42);
    river*=.91+.17*broad.a;
    // Mirror the local sky's directional day/sunset palette, dimmed by
    // rough water, with warm reflections only facing the actual western sun.
    float h=max(0.,R.y);
    vec3 day=mix(vec3(.53,.55,.53),vec3(.19,.27,.35),pow(h,.42));
    vec3 evening=mix(vec3(.45,.28,.19),vec3(.12,.17,.28),pow(h,.36));
    vec3 reflected=mix(day,evening,dusk)*(.68+.15*broad.a);
    vec3 sun=normalize(vec3(-760.,mix(420.,95.,dusk),mix(390.,220.,dusk)));
    float light=max(0.,dot(R,sun));
    vec3 sunColor=mix(vec3(1.,.85,.59),vec3(1.,.62,.30),dusk);
    reflected+=sunColor*pow(light,14.)*.075;
    vec3 color=mix(river,reflected,fresnel*.88);
    color+=sunColor*pow(light,mix(55.,36.,dusk))*.095*(.36+.64*finer.a);
    // Sparse porous bank eddies, not an unbroken white strip along both banks.
    float eddies=smoothstep(.19,.80,broad.b)*(.45+.55*finer.a);
    float foam=bank*eddies*.20;
    color=mix(color,mix(vec3(.36,.43,.41),vec3(.49,.36,.27),dusk),foam);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
function groundTexture() {
  const size = 256,
    rgba = new Uint8Array(size * size * 4),
    rng = random(531);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const grain = fractal(x / 4.3, y / 4.7),
        patch = fractal(x / 22, y / 23);
      const v = Math.max(
        88,
        Math.min(
          255,
          Math.round(194 + 57 * (patch - 0.48) + 49 * (grain - 0.45) + 37 * (rng() - 0.5)),
        ),
      );

      const i = (y * size + x) * 4;
      rgba[i] = v;
      rgba[i + 1] = v;
      rgba[i + 2] = v;
      rgba[i + 3] = 255;
    }
  const t = new DataTexture(rgba, size, size, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export function createBattleEnvironment(compact: boolean) {
  const root = new Group();
  root.name = 'Barren Dale valley, two arms and solitary Erebor';
  const { g, heightAt } = landscape(compact),
    detail = groundTexture(),
    landMat = new MeshStandardMaterial({
      vertexColors: true,
      map: detail,
      roughness: 1,
      side: DoubleSide,
    });
  applyCinematicGroundMap(landMat, 36);
  const land = new Mesh(g, landMat);
  land.receiveShadow = true;
  root.add(land);
  const wg = water(),
    waterDetail = createCinematicWaterTexture(),
    wm = new ShaderMaterial({
      uniforms: {
        ...UniformsUtils.clone(UniformsLib.fog),
        time: { value: 0 },
        dusk: { value: 0 },
        waterDetailMap: { value: waterDetail },
      },
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      side: DoubleSide,
      fog: true,
    });
  const river = new Mesh(wg, wm);
  river.name = 'Flowing Dale river';
  root.add(river);
  const sg = new SphereGeometry(6500, 30, 16),
    sm = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { dusk: { value: 0 }, time: { value: 0 } },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    });
  const sky = new Mesh(sg, sm);
  sky.frustumCulled = false;
  root.add(sky);
  const rg = new DodecahedronGeometry(1, 0),
    rm = new MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
    rocks = new InstancedMesh(rg, rm, compact ? 318 : 760),
    o = new Object3D(),
    rng = random(405);
  // Clusters of angular stones gather on the mountain fans and near wet
  // gravel, instead of an evenly sprinkled landscape. All rest on the same mesh.
  const sites = [
    [-290, -218, 78, 145],
    [295, -218, 93, 104],
    [-386, -560, 71, 130],
    [429, -449, 100, 149],
    [-125, 243, 85, 140],
    [250, 280, 94, 95],
    [248, 330, 66, 80],
    [-209, 182, 76, 116],
  ];
  let placed = 0;
  for (let attempt = 0; attempt < rocks.count * 5 && placed < rocks.count; attempt++) {
    const [cx, cz, rx, rz] = sites[attempt % sites.length],
      a = rng() * TAU,
      r = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rx * r,
      z = cz + Math.sin(a) * rz * r;
    if (riverGap(x, z) < 13 || Math.hypot(x - 20, z) < 145) continue;
    const radius = 0.45 + rng() ** 2.4 * 4.8,
      y = heightAt(x, z);
    const slope = Math.hypot(heightAt(x + 2, z) - y, heightAt(x, z + 2) - y) / 2;
    o.position.set(x, y - radius * (0.12 + Math.min(0.32, slope * 0.25)), z);
    o.scale.set(
      radius * (0.85 + rng() * 0.5),
      radius * (0.42 + rng() * 0.38),
      radius * (0.64 + rng() * 0.65),
    );
    o.rotation.set((rng() - 0.5) * 0.6, rng() * TAU, (rng() - 0.5) * 0.6);
    o.updateMatrix();
    rocks.setMatrixAt(placed, o.matrix);
    rocks.setColorAt(
      placed,
      new Color(slope > 0.35 ? 0x777b7d : 0x8c8376).multiplyScalar(0.65 + rng() * 0.45),
    );
    placed++;
  }
  rocks.count = placed;
  root.add(rocks);
  // The late desolation was barren. Limit vegetation to sparse low, dried
  // tufts in protected hollows beyond the ruins, never new crops or trees.
  const scrubG = new BufferGeometry();
  scrubG.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        -0.3, 0, 0, 0.15, 0, 0.04, -0.17, 0.77, 0.01, 0.04, 0, -0.26, 0.05, 0, 0.23, 0.08, 0.6,
        -0.17, -0.18, 0, -0.08, 0.23, 0, 0.13, 0.29, 0.52, 0.16,
      ],
      3,
    ),
  );
  scrubG.computeVertexNormals();
  const scrubM = new MeshStandardMaterial({ color: 0xffffff, side: DoubleSide, roughness: 0.99 });
  const scrub = new InstancedMesh(scrubG, scrubM, compact ? 700 : 1450);
  let sc = 0;
  for (let attempt = 0; attempt < scrub.count * 7 && sc < scrub.count; attempt++) {
    const x = (rng() - 0.5) * 1040,
      z = -330 + rng() * 965,
      y = heightAt(x, z),
      shore = riverGap(x, z);
    if (Math.hypot(x - 18, z) < 188 || y > 70 || shore < 15 || fractal(x / 49, z / 62) < 0.54)
      continue;
    if (Math.hypot(heightAt(x + 2, z) - y, heightAt(x, z + 2) - y) > 0.65) continue;
    const r = 0.68 + rng() * 1.28;
    o.position.set(x, y - 0.04, z);
    o.rotation.set(0, rng() * TAU, 0);
    o.scale.set(r, r * (0.65 + rng() * 0.45), r);
    o.updateMatrix();
    scrub.setMatrixAt(sc, o.matrix);
    scrub.setColorAt(
      sc,
      new Color(rng() > 0.6 ? 0x8c8355 : 0x777556).multiplyScalar(0.65 + rng() * 0.35),
    );
    sc++;
  }
  scrub.count = sc;
  root.add(scrub);
  const hemi = new HemisphereLight(0xd6e4f5, 0x6f6049, 0.96),
    sun = new DirectionalLight(0xffe4c2, 2.8),
    rim = new DirectionalLight(0xb0c1d8, 0.7);
  // Sun descends towards the same western glow the sky depicts.
  sun.position.set(-760, 420, 390);
  rim.position.set(780, 240, -470);
  root.add(hemi, sun, rim);
  const daySun = new Color(0xffe4c2);
  const duskSun = new Color(0xffb37b);
  const daySky = new Color(0xd6e4f5);
  const duskSky = new Color(0xb7c7e0);
  const duskGround = new Color(0x877d70);
  const dayGround = new Color(0x6f6049);
  return {
    root,
    heightAt,
    update(phase: number, time: number) {
      const state = battleState(phase);
      sm.uniforms['dusk'].value = state.sunset;
      sm.uniforms['time'].value = time;
      wm.uniforms['time'].value = time;
      wm.uniforms['dusk'].value = state.sunset;
      sun.color.copy(daySun).lerp(duskSun, state.sunset);
      sun.intensity = mix(2.8, 1.9, state.sunset);
      hemi.color.copy(daySky).lerp(duskSky, state.sunset);
      hemi.groundColor.copy(dayGround).lerp(duskGround, state.sunset);
      hemi.intensity = mix(0.96, 1.28, state.sunset);
      rim.intensity = mix(0.68, 0.96, state.sunset);
      sun.position.set(-760, mix(420, 95, state.sunset), mix(390, 220, state.sunset));
    },
    dispose() {
      g.dispose();
      landMat.dispose();
      detail.dispose();
      wg.dispose();
      wm.dispose();
      waterDetail.dispose();
      sg.dispose();
      sm.dispose();
      rg.dispose();
      rm.dispose();
      scrubG.dispose();
      scrubM.dispose();
      root.clear();
    },
  };
}
