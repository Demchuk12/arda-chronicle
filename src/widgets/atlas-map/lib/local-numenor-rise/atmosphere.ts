import {
  BackSide,
  Color,
  DataTexture,
  DirectionalLight,
  DynamicDrawUsage,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { terrainNoise, terrainNoiseSize } from '../terrain-noise';

export const RISE_FOG_COLOR = 0x9aafb8;
export const RISE_FOG_DENSITY = 0.00023;
export const RISE_CLEAR_FOG_COLOR = 0x86aebd;
export const RISE_CLEAR_FOG_DENSITY = 0.00016;

/** Authored, dawn-like backlight direction shared with the water reflection. */
export const RISE_SUN = [-0.74, 0.24, -0.63] as const;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const swell = (a: number, b: number, c: number, d: number, n: number) =>
  ease(a, b, n) * (1 - ease(c, d, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fract = (n: number) => n - Math.floor(n);
const TAU = Math.PI * 2;

/** A calm creation, not the storm of the later Downfall played backward. */
export function riseWeather(phase: number) {
  return {
    clear: ease(0.4, 0.73, phase),
    mist: 1 - ease(0.31, 0.59, phase),
    emergence: swell(0.3, 0.42, 0.63, 0.75, phase),
  };
}

type Height = (x: number, z: number) => number;
type Offset = (phase: number) => number;
interface ShoreSample {
  radius: number;
  height: number;
}

const SHORE_LIMIT = 760;
const SHORE_STEP = 16;

/**
 * Sample once along each spray direction. The runtime shore follows the
 * lifting terrain's real height/offset, including separate emerging peaks.
 * No fixed circular coast or repeated costly procedural terrain sampling.
 */
export function riseShoreProfile(height: Height, angle: number): ShoreSample[] {
  const samples: ShoreSample[] = [];
  for (let radius = 0; radius <= SHORE_LIMIT; radius += SHORE_STEP)
    samples.push({
      radius,
      height: height(Math.cos(angle) * radius, Math.sin(angle) * radius),
    });
  return samples;
}

/** Outermost emerged land/sea crossing on this radial profile, or no land yet. */
export function riseShoreRadius(profile: readonly ShoreSample[], offset: number) {
  for (let i = profile.length - 1; i >= 0; i--) {
    const inside = profile[i];
    const land = inside.height + offset;
    if (land <= 0) continue;
    const outside = profile[i + 1];
    if (!outside) return inside.radius;
    const sea = outside.height + offset;
    const t = clamp(land / Math.max(0.001, land - sea));
    return mix(inside.radius, outside.radius, t);
  }
  return undefined;
}

const skyVertex = /* glsl */ `
varying vec3 direction;
void main(){
  direction=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

const skyFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 horizon,upperMist,upperClear,cloudBlue,cloudGold,cloudSilver,goldenAir,sunDir;
uniform float clock,clear,mist;
varying vec3 direction;
float deck(vec2 p){
  vec2 curl=texture2D(noiseMap,p*.63+vec2(.31,.56)).rg-.45;
  p+=.22*curl;
  return .74*texture2D(noiseMap,p).r+
    .19*texture2D(noiseMap,p*2.14+.24).g+
    .07*texture2D(noiseMap,p*4.26-.18).r;
}
void main(){
  vec3 ray=normalize(direction);
  float h=max(0.,ray.y);
  float reveal=smoothstep(.001,.045,h);
  // The geometric horizon matches the changing fog. Clearer blue sky
  // emerges above it, rather than replacing the ocean with a white fade.
  vec3 color=mix(horizon,mix(upperMist,upperClear,clear),1.-exp(-h*5.7));
  float towards=max(0.,dot(ray,sunDir));
  float warm=pow(towards,5.5)*reveal;
  float aureole=pow(towards,29.)*reveal;
  // Broad warm horizon and a silver-to-gold glow behind the maritime
  // clouds. No giant sun disk, ring, or sudden fullscreen flash.
  color+=goldenAir*(warm*.105+aureole*.18)*(.56+.44*clear);

  // Independent low and high maritime layers drift in world space.
  // The low deck is an irregular soft mass, not a second ocean texture.
  vec2 cloud=ray.xz/(.29+h*.78)*vec2(.24,.23)
    +vec2(.28-clock*.00165,.53+clock*.00057);
  float density=deck(cloud);
  float threshold=mix(.41,.52,clear);
  float coverage=smoothstep(threshold,threshold+.17,density);
  float thickness=smoothstep(threshold+.02,threshold+.28,density);
  float lit=clamp(.56+2.8*(density-deck(cloud-vec2(.047,.031))),0.,1.);
  vec3 edge=mix(cloudSilver,cloudGold,warm*(.65+.25*clear));
  vec3 mass=mix(cloudBlue,edge,lit*(1.-.66*thickness));
  mass+=goldenAir*aureole*(.09+.10*lit)*(1.-.58*thickness);
  float lowerReveal=smoothstep(.001,.06,h);
  // A much thinner high cloud layer leaves open sky between the decks.
  vec2 upper=ray.xz/(.36+h*.69)*.16+vec2(.65-clock*.00077,.18);
  float cirrus=texture2D(noiseMap,upper*vec2(.90,1.26)).r*.72+
    texture2D(noiseMap,upper*vec2(2.1,3.2)).g*.28;
  color=mix(color,edge,smoothstep(.54,.72,cirrus)*lowerReveal*.29);
  float remote=texture2D(noiseMap,ray.xz*.30+h*.32+vec2(.42-clock*.00058,.61)).r;
  float distant=smoothstep(.39,.68,remote)*smoothstep(.002,.039,h)*(1.-smoothstep(.08,.28,h));
  color=mix(color,mix(horizon,cloudSilver,.29),distant*(.28+.19*mist));
  color=mix(color,mass,coverage*lowerReveal*.92);

  // A restrained shaft-like warmth through broad gaps in the cloud cover;
  // its shape is world-directional and softly disappears at the horizon.
  float opening=pow(towards,16.)*reveal*(1.-coverage);
  float scattered=smoothstep(.35,.68,density);
  color+=goldenAir*opening*(.035+.055*clear)*(.72+.28*scattered);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

const mistVertex = /* glsl */ `
attribute vec4 body;
attribute vec4 tint;
attribute vec3 style;
varying vec2 fieldUV;
varying vec4 shade;
varying float seed;
varying float fogDepth;
void main(){
  vec4 p=modelViewMatrix*vec4(body.xyz,1.);
  float c=cos(style.y),s=sin(style.y);
  p.xy+=mat2(c,-s,s,c)*position.xy*vec2(body.w,body.w*style.z);
  fieldUV=uv*2.-1.;
  shade=tint;
  seed=style.x;
  fogDepth=-p.z;
  gl_Position=projectionMatrix*p;
}
`;

const mistFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 horizon;
uniform float fogDensity;
varying vec2 fieldUV;
varying vec4 shade;
varying float seed;
varying float fogDepth;
void main(){
  vec2 p=fieldUV;
  vec2 curl=texture2D(noiseMap,p*vec2(.15,.21)+vec2(seed,.41)).rg-.45;
  float density=texture2D(noiseMap,p*vec2(.27,.42)+curl*.26+vec2(seed*.71,seed)).r;
  float lace=texture2D(noiseMap,p*vec2(.55,.82)+curl*.14+vec2(.72,seed*.43)).g;
  float edge=1.-smoothstep(.24,1.,length(p+curl*.34));
  float inside=smoothstep(.28,.68,.75*density+.25*lace);
  float alpha=shade.a*edge*(.19+.81*inside);
  if(alpha<.004)discard;
  // The wisps softly scatter the backlight, rather than painting a
  // broad white foam disc onto the screen.
  vec3 color=shade.rgb*(.77+.23*inside+.09*smoothstep(-.5,.8,p.y));
  float fog=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
  gl_FragColor=vec4(mix(color,horizon,fog),alpha*(1.-fog*.42));
  #include <colorspace_fragment>
}
`;

interface Wisp {
  seed: number;
  angle: number;
  speed: number;
  shift: number;
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  aspect: number;
  spin: number;
  tint: Color;
  profile?: ShoreSample[];
}

function makeWisps(count: number, seed: number) {
  let n = seed;
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return Array.from({ length: count }, (): Wisp => ({
    seed: random(),
    angle: random() * TAU,
    speed: random(),
    shift: random(),
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    alpha: 0,
    aspect: 1,
    spin: 0,
    tint: new Color(),
  }));
}

/**
 * Founding Númenor: a sun-warmed sea, broad drifting maritime cloud and
 * modest shoreline-following mist as the island rises. No settlement,
 * later ecology, external footage or disaster replay.
 */
export function createRiseAtmosphere(
  compact: boolean,
  height: Height,
  offset: Offset,
  waterHeight: (x: number, z: number, phase: number, time: number) => number = () => 0,
): {
  root: Group;
  update(phase: number, time: number, camera?: PerspectiveCamera): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Local founding Númenor dawn-like atmosphere';
  const mistHaze = new Color(RISE_FOG_COLOR);
  const clearHaze = new Color(RISE_CLEAR_FOG_COLOR);
  const haze = mistHaze.clone();
  const noise = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;

  const sunDir = new Vector3(...RISE_SUN).normalize();
  const skyUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    upperMist: { value: new Color(0x7894a8) },
    upperClear: { value: new Color(0x4b8bb5) },
    cloudBlue: { value: new Color(0x8c9eaf) },
    cloudGold: { value: new Color(0xffe4b4) },
    cloudSilver: { value: new Color(0xe0e9e9) },
    goldenAir: { value: new Color(0xffd08e) },
    sunDir: { value: sunDir },
    clock: { value: 0 },
    clear: { value: 0 },
    mist: { value: 1 },
  };
  const skyGeometry = new SphereGeometry(5500, compact ? 25 : 38, compact ? 15 : 22);
  const skyMaterial = new ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    uniforms: skyUniforms,
    side: BackSide,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sky = new Mesh(skyGeometry, skyMaterial);
  sky.name = 'Warm layered maritime cloud sky';
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  root.add(sky);

  // Warm low backlight and cool opposing skylight reveal wet stone and
  // mountain relief without an artificial white flash or rapid greening.
  const sun = new DirectionalLight(0xffe5c0, 1.38);
  sun.position.copy(sunDir).multiplyScalar(2000);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
  sun.shadow.camera.left = -850;
  sun.shadow.camera.right = 850;
  sun.shadow.camera.top = 850;
  sun.shadow.camera.bottom = -850;
  sun.shadow.camera.near = 100;
  sun.shadow.camera.far = 3600;
  sun.shadow.bias = -0.00014;
  sun.shadow.normalBias = 1.2;
  const fill = new HemisphereLight(0xc7ddeb, 0x8a958c, 1.4);
  const front = new DirectionalLight(0xc4dce8, 0.93);
  front.position.set(950, 660, 960);
  root.add(sun, sun.target, fill, front);
  const earlySun = new Color(0xf5e6d6);
  const clearSun = new Color(0xffe0b2);
  const earlyFill = new Color(0xc7ddeb);
  const clearFill = new Color(0xbad8e9);

  const openingCount = compact ? 10 : 17;
  const coastCount = compact ? 19 : 33;
  const wisps = makeWisps(openingCount + coastCount, 1_032);
  // Spread the radial coastline samples evenly, with a small phase-free
  // variation, so the emerging five peninsulas have distinct shore wisps.
  for (let i = 0; i < coastCount; i++) {
    const p = wisps[openingCount + i];
    p.angle = ((i + 0.18 + p.seed * 0.46) / coastCount) * TAU;
    p.profile = riseShoreProfile(height, p.angle);
  }
  const sorted = [...wisps];
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));
  const body = new InstancedBufferAttribute(new Float32Array(wisps.length * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  const tint = new InstancedBufferAttribute(new Float32Array(wisps.length * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  const style = new InstancedBufferAttribute(new Float32Array(wisps.length * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  geometry.setAttribute('body', body);
  geometry.setAttribute('tint', tint);
  geometry.setAttribute('style', style);
  const mistUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    fogDensity: { value: RISE_FOG_DENSITY },
  };
  const mistMaterial = new ShaderMaterial({
    vertexShader: mistVertex,
    fragmentShader: mistFragment,
    uniforms: mistUniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const wispsMesh = new Mesh(geometry, mistMaterial);
  wispsMesh.name = 'Opening sea mist and moving wet coastline wisps';
  wispsMesh.renderOrder = 3;
  wispsMesh.frustumCulled = false;
  root.add(wispsMesh);
  const eye = new Vector3(800, 300, 1050);
  const coolMist = new Color(0xc1d4df);
  const warmMist = new Color(0xf3dec0);

  function update(phase: number, time: number, camera?: PerspectiveCamera) {
    if (camera) camera.getWorldPosition(eye);
    sky.position.copy(eye);
    const { clear, mist, emergence } = riseWeather(phase);
    const islandOffset = offset(phase);
    haze.copy(mistHaze).lerp(clearHaze, clear);
    skyUniforms.clock.value = time;
    skyUniforms.clear.value = clear;
    skyUniforms.mist.value = mist;
    mistUniforms.fogDensity.value = mix(RISE_FOG_DENSITY, RISE_CLEAR_FOG_DENSITY, clear);

    sun.color.copy(earlySun).lerp(clearSun, clear);
    // A diffuse, cool maritime morning gives way to a raking dawn key,
    // letting the new island gain relief as its fog disperses.
    sun.intensity = mix(0.94, 2.85, clear);
    fill.color.copy(earlyFill).lerp(clearFill, clear);
    fill.intensity = mix(1.47, 0.95, clear);
    front.intensity = mix(0.82, 0.59, clear);

    for (const [i, p] of wisps.entries()) {
      const age = fract(p.shift + time * mix(0.043, 0.074, p.speed));
      const feather = swell(0, 0.14, 0.73, 1, age);
      if (i < openingCount) {
        // A shallow irregular maritime bank over the empty sea. Wind carries
        // it slowly east as the sacred mountain appears through it.
        const radius = mix(35, 435, p.seed);
        p.x = Math.cos(p.angle) * radius + 62 * age + 60 * clear;
        p.z = Math.sin(p.angle) * radius * 0.86 + 27 * age;
        p.y = 7 + 13 * p.speed + 8 * Math.sin(age * Math.PI);
        p.size = mix(150, 318, age) * mix(0.77, 1.09, p.seed);
        p.aspect = mix(0.34, 0.58, p.speed);
        p.alpha = mist * feather * mix(0.13, 0.3, p.seed);
        p.spin = (p.speed - 0.5) * 0.37;
        p.tint.copy(coolMist).lerp(warmMist, 0.22 + 0.26 * clear);
      } else {
        const shore = p.profile && riseShoreRadius(p.profile, islandOffset);
        if (shore === undefined) {
          p.alpha = 0;
          continue;
        }
        // Track the actual rising waterline of each promontory rather than
        // emit a circular spray ring which ignores the star-shaped coast.
        // The crown is visible through rapidly dispersing small wisps.
        const radius = shore + mix(2, 26, age);
        p.x = Math.cos(p.angle) * radius + 7 * age;
        p.z = Math.sin(p.angle) * radius + 4 * age;
        p.y = waterHeight(p.x, p.z, phase, time) + 5 + 12 * Math.sin(age * Math.PI) + 7 * p.speed;
        p.size = Math.min(mix(58, 162, age), 46 + shore * 0.66);
        p.aspect = mix(0.39, 0.71, p.speed);
        p.alpha = emergence * feather * mix(0.1, 0.25, p.seed) * (1 - 0.6 * clear);
        p.spin = (p.speed - 0.5) * 0.51;
        const sunlight = clamp(((-p.x * 0.74 - p.z * 0.63) / Math.max(60, shore)) * 0.5 + 0.5);
        p.tint.copy(coolMist).lerp(warmMist, 0.16 + 0.69 * clear * sunlight);
      }
    }
    const distance = (p: Wisp) => (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2;
    sorted.sort((a, b) => distance(b) - distance(a));
    let active = 0;
    for (const p of sorted) {
      if (p.alpha <= 0.004) continue;
      body.setXYZW(active, p.x, p.y, p.z, p.size);
      tint.setXYZW(active, p.tint.r, p.tint.g, p.tint.b, p.alpha);
      style.setXYZ(active, p.seed, p.spin, p.aspect);
      active++;
    }
    geometry.instanceCount = active;
    wispsMesh.visible = active > 0;
    body.needsUpdate = true;
    tint.needsUpdate = true;
    style.needsUpdate = true;
  }

  update(0.24, 0);
  return {
    root,
    update,
    dispose() {
      sun.shadow.dispose();
      skyGeometry.dispose();
      skyMaterial.dispose();
      geometry.dispose();
      plane.dispose();
      mistMaterial.dispose();
      noise.dispose();
      root.clear();
    },
  };
}
