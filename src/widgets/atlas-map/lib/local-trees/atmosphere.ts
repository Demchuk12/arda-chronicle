import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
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
  PointLight,
  Points,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { terrainNoise, terrainNoiseSize } from '../terrain-noise';

/** Local reconstruction of the mingled Light and its loss, not sunlight. */
export const VALINOR_FOG_COLOR = 0x425575;
export const VALINOR_FOG_DENSITY = 0.00022;
export const VALINOR_DARK_FOG_COLOR = 0x1d2d45;
export const VALINOR_DARK_FOG_DENSITY = 0.00035;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const swell = (a: number, b: number, c: number, d: number, n: number) =>
  ease(a, b, n) * (1 - ease(c, d, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;

/**
 * The feast is at the mingling of the Light (Silmarillion, ch. 8).
 * The Trees are wounded and their light consumed, not physically felled.
 * These separate, overlapping drain envelopes are an authored cinematic
 * timing, not a claim about the order or duration of the historical events.
 */
export function valinorLight(phase: number) {
  const silver = 1 - ease(0.39, 0.64, phase);
  const gold = 1 - ease(0.44, 0.69, phase);
  const shadow = swell(0.32, 0.46, 0.63, 0.79, phase);
  const remaining = (silver + gold) * 0.5;
  return {
    silver,
    gold,
    shadow,
    // The advancing unlight briefly darkens even the surrounding air
    // before the actual luminous crowns begin to fail.
    darkness: clamp(1 - remaining + 0.14 * shadow * remaining),
  };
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
uniform vec3 horizon,skyOpen,skyDark,silverHue,goldHue;
uniform vec3 silverDir,goldDir;
uniform float clock,silver,gold,shadow,darkness;
varying vec3 direction;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float stars(vec3 ray){
  vec2 uv=vec2(atan(ray.z,ray.x)/6.283185+.5,asin(clamp(ray.y,-1.,1.))/3.141593+.5);
  vec2 grid=uv*vec2(390.,195.);
  vec2 id=floor(grid);
  vec2 offset=fract(grid)-vec2(.18+.64*hash(id+4.1),.18+.64*hash(id+7.2));
  float size=mix(110.,270.,hash(id+2.17));
  return step(.985,hash(id))*exp(-dot(offset,offset)*size)*mix(.17,.65,hash(id+3.5));
}
void main(){
  vec3 ray=normalize(direction);
  float h=max(0.,ray.y);
  float above=1.-exp(-h*5.8);
  vec3 color=mix(horizon,mix(skyOpen,skyDark,darkness),above);
  // Local scattering from the two crowns. There is no solar or lunar
  // disk, and the horizon meets the terrain fog exactly.
  float reveal=smoothstep(.002,.16,h);
  float silverGlow=pow(max(0.,dot(ray,silverDir)),13.5)*silver;
  float goldGlow=pow(max(0.,dot(ray,goldDir)),13.5)*gold;
  float veil=texture2D(noiseMap,ray.xz/(.35+h)*.19+vec2(.17-clock*.0011,.68)).r;
  // Irregular thin illuminated air, local to each canopy direction.
  // The surrounding pre-Sun sky stays a deep celestial indigo, rather
  // than mixing the two glows into a neutral grey full-screen wash.
  float scattered=smoothstep(.29,.68,veil);
  color+=reveal*(silverHue*silverGlow*.095+goldHue*goldGlow*.093)*(.45+.68*scattered);
  float diffuseSilver=pow(max(0.,dot(ray,silverDir)),5.)*silver;
  float diffuseGold=pow(max(0.,dot(ray,goldDir)),5.)*gold;
  color+=reveal*(silverHue*diffuseSilver*.018+goldHue*diffuseGold*.017)*scattered;
  // The unlight comes from the south-west, but never forms an invented
  // literal creature or a screen-sized black rectangle.
  float southWest=smoothstep(.03,.82,dot(normalize(ray.xz+.0001),normalize(vec2(-.65,.75))));
  float ink=smoothstep(.35,.69,texture2D(noiseMap,ray.xz/(.20+h)*.22+vec2(.42,.25+clock*.001)).r);
  float darkCover=shadow*southWest*ink*smoothstep(.012,.35,h);
  color=mix(color,skyDark,darkCover*.61);
  // Stars are already present before the Trees. Some remain faintly
  // visible beyond the local shadow; nothing implies the Sun has risen.
  float star=stars(ray)*smoothstep(.025,.23,h)*(1.-darkCover*.86);
  color+=vec3(.57,.72,1.)*star*(.18+.045*darkness)*(1.-.52*max(silverGlow,goldGlow));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

const veilVertex = /* glsl */ `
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

const veilFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 horizon;
uniform float fogDensity;
varying vec2 fieldUV;
varying vec4 shade;
varying float seed;
varying float fogDepth;
void main(){
  vec2 p=fieldUV;
  vec2 curl=texture2D(noiseMap,p*.15+vec2(seed,.41)).rg-.45;
  float density=texture2D(noiseMap,p*.28+curl*.30+vec2(seed*.71,seed)).r;
  float threads=texture2D(noiseMap,p*vec2(.47,.80)+curl*.14+vec2(.73,seed*.44)).g;
  float radial=length(p+curl*.38);
  float falloff=1.-smoothstep(.18,1.,radial);
  float folds=smoothstep(.29,.68,.71*density+.29*threads);
  float alpha=shade.a*falloff*(.16+.84*folds);
  if(alpha<.004)discard;
  float fog=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
  vec3 color=shade.rgb*(.72+.28*folds);
  gl_FragColor=vec4(mix(color,horizon,fog),alpha*(1.-fog*.43));
  #include <colorspace_fragment>
}
`;

const dewVertex = /* glsl */ `
attribute vec4 light;
varying vec4 shine;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(740./max(1.,-p.z),1.,2.5);
  shine=light;
}
`;
const dewFragment = /* glsl */ `
varying vec4 shine;
void main(){
  float soft=1.-smoothstep(.10,.5,length(gl_PointCoord-.5));
  if(soft*shine.a<.009)discard;
  gl_FragColor=vec4(shine.rgb,soft*shine.a);
  #include <colorspace_fragment>
}
`;

type Height = (x: number, z: number) => number;
interface Wisp {
  seed: number;
  azimuth: number;
  speed: number;
  offset: number;
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  aspect: number;
  spin: number;
  tint: Color;
}

function makeWisps(count: number, seed: number) {
  let n = seed;
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return Array.from({ length: count }, (): Wisp => ({
    seed: random(),
    azimuth: random() * TAU,
    speed: random(),
    offset: random(),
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
 * Lighting and atmosphere of Ezellohar before the rising of the Sun and
 * Moon. Two actual local light sources, faint sky bounce, restrained
 * world-space wisps of illuminated air and the consuming shadow. No
 * external assets, no fullscreen halo, no invented celestial lights.
 */
export function createValinorAtmosphere(
  compact: boolean,
  height: Height,
): {
  root: Group;
  update(phase: number, time: number, camera?: PerspectiveCamera): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Local mingling and darkening of the Light';
  const openHaze = new Color(VALINOR_FOG_COLOR);
  const darkHaze = new Color(VALINOR_DARK_FOG_COLOR);
  const haze = openHaze.clone();
  const noise = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;

  const silverBase = height(-100, 0);
  const goldBase = height(100, 0);
  const silverCrown = new Vector3(-100, silverBase + 125, 0);
  const goldCrown = new Vector3(100, goldBase + 109, 0);
  const eye = new Vector3(0, 115, 520);
  const silverDir = new Vector3();
  const goldDir = new Vector3();
  const skyUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    skyOpen: { value: new Color(0x111f3a) },
    skyDark: { value: new Color(0x0d1729) },
    silverHue: { value: new Color(0xcce4ff) },
    goldHue: { value: new Color(0xffce78) },
    silverDir: { value: silverDir },
    goldDir: { value: goldDir },
    clock: { value: 0 },
    silver: { value: 1 },
    gold: { value: 1 },
    shadow: { value: 0 },
    darkness: { value: 0 },
  };
  const skyGeometry = new SphereGeometry(5500, compact ? 25 : 36, compact ? 15 : 21);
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
  sky.name = 'Star-dusted, sunless Valinor sky';
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  root.add(sky);

  // Giant extended crowns produce a broad light field; the softened
  // distance falloff avoids an artificial hotspot in the nearby branches.
  // Each light is positioned in its real tree, not in the sky.
  const telperion = new PointLight(0xcfe7ff, 290, 820, 1);
  telperion.name = 'Telperion silver light';
  telperion.position.copy(silverCrown);
  const laurelin = new PointLight(0xffc36a, 258, 820, 1);
  laurelin.name = 'Laurelin golden light';
  laurelin.position.copy(goldCrown);
  const bounce = new HemisphereLight(0x9bacc8, 0x6c7357, 0.78);
  bounce.name = 'Faint starlight and reflected light';
  // A faint broad cool fill from the dark sky keeps the unlit
  // silhouettes legible after the Trees die. It casts no shadow
  // and is not a solar/lunar source.
  const starRim = new DirectionalLight(0x9db6df, 0);
  starRim.name = 'Faint diffuse starlight silhouette fill';
  starRim.position.set(320, 520, -250);
  root.add(telperion, laurelin, bounce, starRim);
  const skyBounce = new Color(0xa6bad9);
  const goldBounce = new Color(0xd4b891);
  const darkBounce = new Color(0x93a8c7);
  const grassBounce = new Color(0x708778);
  const goldGrass = new Color(0x988663);
  const darkGrass = new Color(0x3d4b59);

  const haloCount = compact ? 7 : 12;
  const shadowCount = compact ? 17 : 29;
  const wisps = makeWisps(haloCount * 2 + shadowCount, 1495);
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
  const veilUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    fogDensity: { value: VALINOR_FOG_DENSITY },
  };
  const veilMaterial = new ShaderMaterial({
    vertexShader: veilVertex,
    fragmentShader: veilFragment,
    uniforms: veilUniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const veils = new Mesh(geometry, veilMaterial);
  veils.name = 'Mingled luminous air and local consuming shadow';
  veils.renderOrder = 3;
  veils.frustumCulled = false;
  root.add(veils);
  const silverMist = new Color(0xd0e9ff);
  const goldMist = new Color(0xffdca0);
  const ink = new Color(0x101724);
  const unlightEdge = new Color(0x252939);

  // A few drifting dewdrops catch the local light around the lower
  // branches. They fade with their actual crown and remain tiny in frame.
  const dewPerTree = compact ? 6 : 12;
  const dew = makeWisps(dewPerTree * 2, 1591);
  const dewGeometry = new BufferGeometry();
  const dewPosition = new BufferAttribute(new Float32Array(dew.length * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  const dewLight = new BufferAttribute(new Float32Array(dew.length * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  dewGeometry.setAttribute('position', dewPosition);
  dewGeometry.setAttribute('light', dewLight);
  const dewMaterial = new ShaderMaterial({
    vertexShader: dewVertex,
    fragmentShader: dewFragment,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const dewPoints = new Points(dewGeometry, dewMaterial);
  dewPoints.name = 'Sparse airborne silver and golden dew';
  dewPoints.frustumCulled = false;
  dewPoints.renderOrder = 4;
  root.add(dewPoints);

  function update(phase: number, time: number, camera?: PerspectiveCamera) {
    if (camera) camera.getWorldPosition(eye);
    sky.position.copy(eye);
    silverDir.copy(silverCrown).sub(eye).normalize();
    goldDir.copy(goldCrown).sub(eye).normalize();
    const light = valinorLight(phase);
    const { silver, gold, shadow, darkness } = light;
    haze.copy(openHaze).lerp(darkHaze, darkness);
    skyUniforms.clock.value = time;
    skyUniforms.silver.value = silver;
    skyUniforms.gold.value = gold;
    skyUniforms.shadow.value = shadow;
    skyUniforms.darkness.value = darkness;
    veilUniforms.fogDensity.value = mix(VALINOR_FOG_DENSITY, VALINOR_DARK_FOG_DENSITY, darkness);

    // A very small trembling of the wounded crowns only while light
    // remains. The main decay is identical to the tree foliage envelope.
    const tremble = shadow * 0.045;
    telperion.intensity = 340 * silver * (1 - tremble * (0.5 + 0.5 * Math.sin(time * 2.1)));
    laurelin.intensity = 310 * gold * (1 - tremble * (0.5 + 0.5 * Math.sin(time * 1.8 + 1.1)));
    // The reflected field follows the surviving crown energy: silver and
    // gold mix across marble/grass, then fade to neutral starlight.
    const goldenShare = gold / Math.max(0.001, silver + gold);
    // Colour stays tied to the surviving crown until its light is nearly
    // gone; overall brightness still decays with the encroaching darkness.
    const stars = 1 - ease(0.015, 0.18, Math.max(silver, gold));
    bounce.color.copy(skyBounce).lerp(goldBounce, goldenShare).lerp(darkBounce, stars);
    bounce.groundColor.copy(grassBounce).lerp(goldGrass, goldenShare).lerp(darkGrass, stars);
    bounce.intensity = mix(0.76, 0.54, darkness);
    starRim.intensity = 0.49 * darkness;

    // Small irregular pockets of luminous air remain near each crown and
    // its lower branches. They move in world space and never become a
    // large concentric glow or lit disk against the sky.
    for (const [i, p] of wisps.entries()) {
      if (i < haloCount * 2) {
        const first = i < haloCount;
        const anchor = first ? silverCrown : goldCrown;
        const base = first ? silverBase : goldBase;
        const power = first ? silver : gold;
        const breathe = 0.88 + 0.12 * Math.sin(time * 0.61 + p.azimuth);
        const radius = mix(28, 83, p.seed);
        const angle = p.azimuth + 0.055 * Math.sin(time * 0.54 + p.speed * TAU);
        p.x = anchor.x + Math.cos(angle) * radius + 5 * Math.sin(time * 0.48 + p.seed * TAU);
        p.y = base + mix(35, first ? 164 : 144, p.offset) + 5 * Math.sin(time * 0.67 + p.azimuth);
        p.z = anchor.z + Math.sin(angle) * radius * 0.68;
        p.size = mix(40, 113, p.speed);
        p.aspect = mix(0.59, 1.06, p.offset);
        p.alpha = power * breathe * mix(0.058, 0.155, p.seed) * (1 - 0.42 * shadow);
        p.spin = (p.speed - 0.5) * 0.44;
        p.tint.copy(first ? silverMist : goldMist);
      } else {
        // The shadow is an irregular ground-hugging veil coming from the
        // south-west. As it reaches the Trees it climbs the trunks rather
        // than blocking the camera or inventing a literal monster.
        const progress = ease(0.32 + 0.04 * p.offset, 0.59 + 0.045 * p.speed, phase);
        const late = ease(0.63, 0.79, phase);
        const spread = mix(25, 80, p.seed) + 32 * late;
        const targetX = p.seed < 0.51 ? -100 : 100;
        const curl = p.azimuth + time * 0.19;
        p.x = mix(-278 - 66 * p.offset, targetX, progress) + Math.cos(curl) * spread - 50 * late;
        p.z = mix(157 + 65 * p.speed, 2, progress) + Math.sin(curl) * spread * 0.63 - 55 * late;
        const climb = ease(0.4 + 0.055 * p.offset, 0.58 + 0.04 * p.speed, phase);
        const sink = 1 - 0.68 * late;
        p.y = height(p.x, p.z) + 4 + (10 + 82 * p.offset) * climb * sink;
        p.size = mix(52, 143, p.speed) * mix(0.8, 1.1, progress);
        p.aspect = mix(0.42, 0.93, climb);
        const ripple = 0.8 + 0.2 * Math.sin(time * 0.85 + p.azimuth);
        p.alpha = shadow * ripple * mix(0.22, 0.42, p.seed) * (0.8 + 0.2 * progress);
        p.spin = (p.speed - 0.5) * 0.82 + (p.seed - 0.5) * climb;
        p.tint.copy(ink).lerp(unlightEdge, 0.32 * p.offset);
      }
    }
    dew.forEach((p, i) => {
      const first = i < dewPerTree;
      const anchor = first ? silverCrown : goldCrown;
      const base = first ? silverBase : goldBase;
      const power = first ? silver : gold;
      const tint = first ? silverMist : goldMist;
      const age = (p.offset + time * (0.045 + 0.022 * p.speed)) % 1;
      const radial = 24 + 53 * p.seed;
      const wind = 5 * Math.sin(time * 0.58 + p.azimuth);
      dewPosition.setXYZ(
        i,
        anchor.x + Math.cos(p.azimuth) * radial + wind,
        base + mix(92, 12, age) + 22 * p.speed,
        anchor.z + Math.sin(p.azimuth) * radial * 0.76,
      );
      const twinkle =
        swell(0, 0.15, 0.7, 1, age) * (0.75 + 0.25 * Math.sin(time * 1.8 + p.azimuth));
      dewLight.setXYZW(i, tint.r, tint.g, tint.b, power * twinkle * mix(0.16, 0.46, p.seed));
    });
    dewPosition.needsUpdate = true;
    dewLight.needsUpdate = true;
    dewPoints.visible = silver + gold > 0.01;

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
    veils.visible = active > 0;
    body.needsUpdate = true;
    tint.needsUpdate = true;
    style.needsUpdate = true;
  }

  update(0.24, 0);
  return {
    root,
    update,
    dispose() {
      skyGeometry.dispose();
      skyMaterial.dispose();
      geometry.dispose();
      plane.dispose();
      veilMaterial.dispose();
      dewGeometry.dispose();
      dewMaterial.dispose();
      noise.dispose();
      root.clear();
    },
  };
}
