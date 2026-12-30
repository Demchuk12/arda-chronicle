import { applyCinematicGroundMap } from '../cinematic-ground';
import {
  BackSide,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { disasterState, ease, random } from './timing';
import { lakeSurfaceGeometry, lakeSurfaceMaterial } from './surface';

export const SMAUG_FOG = 0x25354a;
export const SMAUG_DENSITY = 0.00023;

const skyVertex = `
varying vec3 ray;
void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const skyFragment = `
varying vec3 ray;
uniform float clock,ash;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void main(){
 vec3 v=normalize(ray);
 float h=max(0.,v.y);
 vec3 color=mix(vec3(.040,.066,.11),vec3(.009,.018,.042),1.-exp(-h*3.5));
 vec3 moon=normalize(vec3(-.46,.25,-.84));
 float d=length(v-moon);
 color+=vec3(.11,.16,.24)*exp(-d*d*35.);
 color+=vec3(1.0,.95,.78)*(1.-smoothstep(.023,.029,d))*.82;
 vec2 p=v.xz/(.16+h)*2.4+vec2(clock*.002,0.);
 float clouds=noise(p)*.65+noise(p*2.4)*.25+noise(p*5.7)*.10;
 float density=smoothstep(.43,.73,clouds)*(1.-smoothstep(.38,.84,h));
 color=mix(color,vec3(.017,.028,.052)+vec3(.05,.067,.10)*exp(-d*d*5.), density*.65);
 float star=step(.9978,hash(floor(vec2(atan(v.z,v.x),asin(v.y))*720.)))*smoothstep(.12,.28,h);
 color+=star*(1.-density)*.24;
 float glow=exp(-pow((v.x+.25)*2.5,2.))*exp(-h*6.)*ash*.11;
 color+=vec3(glow,glow*.30,glow*.10);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`;

function lattice(x: number, z: number) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
function noise(x: number, z: number, scale: number) {
  x /= scale;
  z /= scale;
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  const lerp = (x: number, y: number, t: number) => x + (y - x) * t;
  return lerp(
    lerp(lattice(i, j), lattice(i + 1, j), a),
    lerp(lattice(i, j + 1), lattice(i + 1, j + 1), a),
    b,
  );
}
function relief(x: number, z: number) {
  return (
    0.53 * noise(x, z, 170) +
    0.28 * noise(x + 163, z - 91, 75) +
    0.13 * noise(x - 31, z + 91, 30) +
    0.06 * noise(x, z, 12)
  );
}

/** Rocky cape north-west of the old town shields the bay from the current.
 * Exact contours are interpretive, but the bridge lands on the western shore. */
export function shoreline(z: number) {
  const cape = 48 * Math.exp(-Math.pow((z + 166) / 39, 2));
  return (
    -267 +
    15 * Math.exp(-Math.pow(z / 35, 2)) +
    27 * (noise(900, z, 120) - 0.5) +
    15 * (noise(91, z, 44) - 0.5) +
    7 * (noise(19, z, 16) - 0.5) +
    cape
  );
}
function terrainHeight(x: number, z: number) {
  const away = shoreline(z) - x;
  if (away < 0) return -2.4 + 2.4 * ease(-12, 0, away);
  const rise = 2.9 * ease(0, 12, away) + 0.058 * away;
  const ridge = (relief(x, z) - 0.45) * 60 * ease(12, 125, away);
  const shoulder = 8 * (noise(x, z, 44) - 0.5) * ease(3, 55, away);
  const cape = 9 * Math.exp(-Math.pow((z + 162) / 47, 2)) * ease(0, 22, away);
  return rise + ridge + shoulder + cape;
}
function segment(a: number, b: number, step: number) {
  const v: number[] = [];
  for (let i = a; i < b; i += step) v.push(i);
  return v;
}
function terrain(compact: boolean) {
  const xs = [
    ...segment(-1500, -480, compact ? 50 : 35),
    ...segment(-480, -180, compact ? 9 : 6),
    -170,
  ];
  const zs = [
    ...segment(-1550, -550, compact ? 57 : 40),
    ...segment(-550, 550, compact ? 12 : 8),
    ...segment(550, 1550, compact ? 57 : 40),
    1550,
  ];
  const points: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const grass = new Color(0x4a5a50),
    rock = new Color(0x69736b),
    gravel = new Color(0x8a8670),
    wet = new Color(0x454d49),
    tint = new Color();
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j],
        y = terrainHeight(x, z),
        away = shoreline(z) - x;
      points.push(x, y, z);
      uv.push(x / 46, z / 46);
      const mottling = relief(x, z),
        ledge = Math.abs(terrainHeight(x + 2, z) - terrainHeight(x - 2, z)) / 4;
      tint.copy(grass).lerp(rock, ease(0.13, 0.43, ledge) + (1 - ease(12, 35, away)) * 0.16);
      tint.lerp(gravel, (1 - ease(3, 16, away)) * ease(-1, 2, away));
      tint.lerp(wet, 1 - ease(-1, 2, away)).multiplyScalar(0.65 + 0.65 * mottling);
      colors.push(tint.r, tint.g, tint.b);
      if (i + 1 < xs.length && j + 1 < zs.length) {
        const n = j * xs.length + i;
        index.push(n, n + xs.length, n + 1, n + 1, n + xs.length, n + xs.length + 1);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function distantHeight(x: number, z: number) {
  const spine =
    -2190 + 135 * Math.sin(x * 0.0022) + 100 * Math.cos(x * 0.0061) + 92 * (noise(x, z, 270) - 0.5);
  const ridge = Math.exp(-Math.pow((z - spine) / 375, 2));
  const profile =
    94 +
    268 * Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(x * 0.0038 + 0.8)), 2) +
    168 * Math.pow(Math.max(0, Math.cos(x * 0.0067 - 0.6)), 3);
  const watershed = (0.63 + 0.64 * noise(x, z, 225)) * (0.72 + 0.56 * noise(x, z, 91));
  const gullies = (1 - Math.abs(2 * noise(x + 63, z, 57) - 1)) * 45;
  const foothill = Math.exp(-Math.pow((z - spine - 325) / 230, 2)) * 65 * (0.34 + noise(x, z, 110));
  return -3 + ridge * (profile * watershed + gullies + 22 * (noise(x, z, 23) - 0.5)) + foothill;
}
function ridgeline(compact: boolean) {
  const nx = compact ? 68 : 105,
    nz = compact ? 30 : 45,
    points: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const base = new Color(0x526273),
    stone = new Color(0x78828a),
    dark = new Color(0x3b4b5d),
    tone = new Color();
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = -2480 + (4960 * i) / nx,
        z = -2820 + (1510 * j) / nz,
        y = distantHeight(x, z);
      const slope =
        Math.hypot(
          distantHeight(x + 6, z) - distantHeight(x - 6, z),
          distantHeight(x, z + 6) - distantHeight(x, z - 6),
        ) / 12;
      points.push(x, y, z);
      uv.push(x / 95, z / 95);
      tone
        .copy(base)
        .lerp(stone, ease(0.23, 0.69, slope))
        .lerp(dark, (1 - ease(0.17, 0.38, slope)) * 0.35);
      tone.multiplyScalar(0.69 + 0.5 * relief(x, z) + 0.12 * noise(x, z, 57));
      colors.push(tone.r, tone.g, tone.b);
      if (i < nx && j < nz) {
        const a = j * (nx + 1) + i;
        indices.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function terrainTexture() {
  const size = 128,
    pixels = new Uint8Array(size * size * 4),
    rng = random(16411);
  // Seamless two-dimensional stochastic bands, not trigonometric grain.
  const tables = [4, 8, 16, 32, 64].map((n) => ({ n, values: Array.from({ length: n * n }, rng) }));
  const field = (u: number, v: number, n: number, values: number[]) => {
    const x = u * n,
      y = v * n,
      i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    const f = a * a * (3 - 2 * a),
      g = b * b * (3 - 2 * b),
      at = (x: number, y: number) => values[(y % n) * n + (x % n)];
    return mix2(mix2(at(i, j), at(i + 1, j), f), mix2(at(i, j + 1), at(i + 1, j + 1), f), g);
  };
  const mix2 = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const values = tables.map(({ n, values }) => field(x / size, y / size, n, values));
      const tone = Math.round(
        145 +
          values[0] * 44 +
          values[1] * 31 +
          values[2] * 22 +
          values[3] * 17 +
          values[4] * 13 +
          rng() * 14,
      );
      pixels.set([tone, Math.min(255, tone + 3), Math.max(0, tone - 3), 255], (y * size + x) * 4);
    }
  const tex = new DataTexture(pixels, size, size, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
function treeGeometry(compact: boolean) {
  const parts: BufferGeometry[] = [];
  const paint = (g: BufferGeometry, color: number) => {
    const tone = new Color(color),
      c = new Float32Array(g.attributes['position'].count * 3);
    for (let i = 0; i < c.length; i += 3) c.set([tone.r, tone.g, tone.b], i);
    g.setAttribute('color', new Float32BufferAttribute(c, 3));
    parts.push(g);
  };
  const trunk = new CylinderGeometry(0.035, 0.065, 0.9, compact ? 4 : 5);
  trunk.translate(0, -0.05, 0);
  paint(trunk, 0x6d6254);
  for (const [r, h, y] of [
    [0.28, 0.57, -0.22],
    [0.23, 0.54, 0.02],
    [0.17, 0.47, 0.23],
  ]) {
    const g = new ConeGeometry(r, h, compact ? 5 : 7);
    g.translate(0, y, 0);
    paint(g, 0x9dba9e);
  }
  const g = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!g) throw Error('Could not assemble Lake-town forest detail');
  return g;
}

export function createSmaugEnvironment(compact: boolean) {
  const root = new Group();
  root.name = 'Long Lake water, moonlit western shore and distant hills';
  const skyG = new SphereGeometry(5400, 28, 16),
    skyM = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, ash: { value: 0 } },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    });
  const sky = new Mesh(skyG, skyM);
  sky.frustumCulled = false;
  root.add(sky);
  const waterG = lakeSurfaceGeometry(compact);
  const waterM = lakeSurfaceMaterial();
  const water = new Mesh(waterG, waterM);
  root.add(water);
  const groundG = terrain(compact),
    ridgeG = ridgeline(compact),
    landTex = terrainTexture(),
    landM = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.98,
      side: DoubleSide,
      map: landTex,
    });
  applyCinematicGroundMap(landM, 54);
  const land = new Mesh(groundG, landM),
    distant = new Mesh(ridgeG, landM);
  root.add(land, distant);
  const rng = random(714),
    treeG = treeGeometry(compact),
    treeM = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true });
  const trees = new InstancedMesh(treeG, treeM, compact ? 220 : 390),
    o = new Object3D();
  trees.frustumCulled = false;
  for (let i = 0; i < trees.count; i++) {
    const z = -1250 + rng() * 2500;
    // Cluster old forest behind the exposed shoreline and bridge landing.
    const patch = 80 * Math.sin(z * 0.016) + 48 * Math.sin(z * 0.037);
    const x = shoreline(z) - 50 - rng() * 650 + patch * 0.35;
    const h = 8 + rng() * 13;
    // Sparse grass and trees by shore; dense stands up the hillside.
    o.position.set(x, terrainHeight(x, z) + h * 0.48, z);
    o.scale.set(h * 0.95, h, h * 0.95);
    o.rotation.y = rng() * 6.28;
    o.updateMatrix();
    trees.setMatrixAt(i, o.matrix);
    trees.setColorAt(i, new Color(0x566e54).multiplyScalar(0.72 + rng() * 0.35));
  }
  root.add(trees);
  const hemisphere = new HemisphereLight(0xb9d4e8, 0x685044, 1.12),
    moon = new DirectionalLight(0xc6d7ed, 2.3);
  // World direction agrees with the visible moon in the sky shader.
  moon.position.set(-230, 125, -420);
  root.add(hemisphere, moon);
  const rim = new DirectionalLight(0x9cb0ca, 0.62);
  rim.position.set(350, 130, 400);
  root.add(rim);
  function update(phase: number, time: number) {
    const state = disasterState(phase);
    skyM.uniforms['clock'].value = time;
    skyM.uniforms['ash'].value = ease(0.32, 0.5, phase) * (1 - ease(0.64, 0.8, phase));
    waterM.uniforms['clock'].value = time;
    waterM.uniforms['phase'].value = phase;
    waterM.uniforms['wake'].value = state.wake;
    waterM.uniforms['heat'].value.set(state.burning);
    // Keep intact silhouettes legible and the final wreck moonlit, rather than crushing shadows.
    const smoke = ease(0.37, 0.53, phase) * (1 - ease(0.65, 0.8, phase));
    moon.intensity = 2.3 - 0.65 * smoke;
    hemisphere.intensity = 1.12 + 0.12 * smoke;
    rim.intensity = 0.62 - 0.12 * smoke;
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      for (const g of [skyG, waterG, groundG, ridgeG, treeG]) g.dispose();
      for (const m of [skyM, waterM, landM, treeM]) m.dispose();
      landTex.dispose();
      trees.dispose();
      root.clear();
    },
  };
}
export { terrainHeight };
