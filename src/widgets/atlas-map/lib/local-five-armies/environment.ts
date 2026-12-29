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
} from 'three';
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
export const BATTLE_DENSITY = 0.00034;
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
  const cut = clamp(1 - r / 845);
  const ribs =
    0.77 + 0.2 * Math.cos(a * 6 + 0.22 * Math.sin(r / 72)) + 0.15 * fractal(x / 70, z / 79);
  const ridgeMask = ease(10, 85, r) * (1 - ease(650, 830, r));
  const fractured =
    0.62 * Math.cos(a * 7 + Math.sin(r / 74) * 0.5) +
    0.24 * Math.cos(a * 12 - r / 110) +
    0.14 * Math.sin(a * 19 + r / 80);
  const shoulder =
    83 * bell(x, z, sx - 215, sz + 155, 170, 215) + 108 * bell(x, z, sx + 165, sz + 98, 145, 176);
  const crags = 56 * ridgeMask * fractured + 20 * (fractal(x / 19, z / 21) - 0.5) * ridgeMask;
  const mountain = Math.max(0, 690 * Math.pow(cut, 1.21) * ribs + shoulder + crags);
  const west = 125 * bell(x, z, -368, -330, 150, 370) * (0.66 + 0.56 * fractal(x / 100, z / 106));
  const east = 100 * bell(x, z, 405, -375, 184, 410) * (0.68 + 0.44 * fractal(x / 94, z / 100));
  const raven = 39 * bell(x, z, RAVENHILL[0], RAVENHILL[1], 60, 85);
  const eastShoulder = 26 * bell(x, z, EAST_SPUR[0], EAST_SPUR[1], 85, 110);
  const plain = 3 + 9 * (fractal(x / 160, z / 142) - 0.44) + 2.9 * (noise(x / 30, z / 31) - 0.5);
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
  if (z >= GATE[1] - 8) h = mix(-7, h, ease(8, 28, river));
  return h;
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
  const soil = new Color(0x817a68),
    rock = new Color(0x84817c),
    snow = new Color(0xd5d9dd);
  const n = xs.length,
    heights = new Float32Array(n * zs.length);
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < n; i++) {
      const x = xs[i],
        z = zs[j],
        y = battleHeight(x, z);
      heights[j * n + i] = y;
      p.push(x, y, z);
      uv.push(x * 0.013, z * 0.013);
      const high = ease(45, 180, y),
        shade = fractal(x / 24, z / 24);
      const tone = soil
        .clone()
        .lerp(rock, high)
        .lerp(snow, ease(365, 520, y) * (0.67 + 0.33 * shade))
        .multiplyScalar(0.72 + 0.35 * shade);
      c.push(tone.r, tone.g, tone.b);
      if (i < n - 1 && j < zs.length - 1) {
        const k = j * n + i;
        ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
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
    ix: number[] = [];
  for (let i = 0; i < RIVER.length; i++) {
    const q = RIVER[i],
      a = RIVER[Math.max(0, i - 1)],
      b = RIVER[Math.min(RIVER.length - 1, i + 1)],
      d = new Vector3().subVectors(b, a).normalize();
    for (const k of [-1, 1]) {
      p.push(q.x + d.z * k * 11, RIVER_LEVEL, q.z - d.x * k * 11);
      uv.push((k + 1) / 2, i / 22);
    }
    if (i < RIVER.length - 1) {
      const j = i * 2;
      ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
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
const waterVertex = `varying vec2 uvw; void main(){uvw=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const waterFragment = `varying vec2 uvw;uniform float time,dusk;void main(){float ripple=sin(uvw.y*75.-time*2.+sin(uvw.x*18.))*sin(uvw.x*11.+uvw.y*30.+time);
vec3 c=mix(vec3(.036,.070,.080),vec3(.105,.077,.058),dusk)+ripple*.008;
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
function groundTexture() {
  const size = 128,
    rgba = new Uint8Array(size * size * 4),
    rng = random(531);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v = Math.round(185 + 36 * (fractal(x / 11, y / 12) - 0.35) + 27 * (rng() - 0.5));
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
  const land = new Mesh(g, landMat);
  land.receiveShadow = true;
  root.add(land);
  const wg = water(),
    wm = new ShaderMaterial({
      uniforms: { time: { value: 0 }, dusk: { value: 0 } },
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      side: DoubleSide,
    });
  root.add(new Mesh(wg, wm));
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
    rm = new MeshStandardMaterial({ color: 0x858077, roughness: 1 }),
    rocks = new InstancedMesh(rg, rm, compact ? 180 : 380),
    o = new Object3D(),
    rng = random(405);
  for (let i = 0; i < rocks.count; i++) {
    const x = (rng() - 0.5) * 1370,
      z = -950 + rng() * 1600,
      r = 0.6 + rng() ** 3 * 6;
    o.position.set(x, heightAt(x, z) + r * 0.24, z);
    o.scale.set(r, r * 0.52, r * 0.8);
    o.rotation.set(rng(), rng() * TAU, rng() * 0.7);
    o.updateMatrix();
    rocks.setMatrixAt(i, o.matrix);
    rocks.setColorAt(i, new Color(0xffffff).multiplyScalar(0.69 + rng() * 0.3));
  }
  root.add(rocks);
  const hemi = new HemisphereLight(0xe5ebfa, 0x544433, 1.15),
    sun = new DirectionalLight(0xffe1ad, 2.8),
    rim = new DirectionalLight(0xabb9d9, 0.55);
  sun.position.set(-760, 420, 390);
  rim.position.set(780, 240, -470);
  root.add(hemi, sun, rim);
  return {
    root,
    heightAt,
    update(phase: number, time: number) {
      const state = battleState(phase);
      sm.uniforms['dusk'].value = state.sunset;
      sm.uniforms['time'].value = time;
      wm.uniforms['time'].value = time;
      wm.uniforms['dusk'].value = state.sunset;
      sun.color.set(0xffe0af).lerp(new Color(0xff9b4e), state.sunset);
      sun.intensity = mix(2.8, 2.0, state.sunset);
      hemi.intensity = mix(1.15, 1.08, state.sunset);
      sun.position.y = mix(420, 95, state.sunset);
    },
    dispose() {
      g.dispose();
      landMat.dispose();
      detail.dispose();
      wg.dispose();
      wm.dispose();
      sg.dispose();
      sm.dispose();
      rg.dispose();
      rm.dispose();
      root.clear();
    },
  };
}
