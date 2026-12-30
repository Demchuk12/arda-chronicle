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
  Points,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { terrainNoise, terrainNoiseSize } from '../terrain-noise';
import {
  THANGORODRIM,
  wrathCollapseProgress,
  wrathHeightAt,
  wrathRoutePoint,
  wrathSlideProgress,
  wrathDebrisRoute,
} from './environment';

export const WRATH_FOG_COLOR = 0x626d79;
export const WRATH_FOG_DENSITY = 0.00028;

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
 * A distinct dust envelope follows each tower's actual terrain collapse.
 * The centre falls first, then west/east. These authored intervals are an
 * original visual reconstruction, not a measured chronology in the book.
 */
export function wrathDust(phase: number, index: number) {
  const peak = THANGORODRIM[index];
  if (!peak) return 0;
  const collapse = wrathCollapseProgress(phase, index);
  return ease(0, 0.19, collapse) * (1 - ease(peak.end + 0.012, 0.615, phase));
}

/** Low dust from the fortress entrance as its supporting massif fails. */
export const wrathGateDust = (phase: number) => swell(0.4, 0.465, 0.55, 0.61, phase);

const skyVertex = /* glsl */ `
varying vec3 direction;
void main(){
  direction=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

const skyFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 horizon,upperSky,cloudDark,cloudLit,silverAir;
uniform float clock,collapse;
varying vec3 direction;

float deck(vec2 p){
  vec2 curl=texture2D(noiseMap,p*.65+vec2(.22,.47)).rg-.45;
  p+=.24*curl;
  return .74*texture2D(noiseMap,p).r+
    .19*texture2D(noiseMap,p*2.17+.27).g+
    .07*texture2D(noiseMap,p*4.1-.19).r;
}
void main(){
  vec3 ray=normalize(direction);
  float h=max(0.,ray.y);
  float reveal=smoothstep(.003,.07,h);
  vec3 color=mix(horizon,upperSky,1.-exp(-5.7*h));
  // A broad, silver break in the northern/western cloud ceiling keeps
  // the falling dragon and three ridge silhouettes visible. No invented
  // disk, volcano, or fire-coloured horizon.
  float breakToward=pow(max(0.,dot(normalize(ray.xz+.0001),normalize(vec2(-.48,-.87)))),2.2);
  float pale=breakToward*reveal*(1.-.68*smoothstep(.25,.77,h));
  color+=silverAir*pale*.11;
  vec2 cloud=ray.xz/(.28+h*.83)*vec2(.24,.23)
    +vec2(.32+clock*.0017,.63-clock*.00071);
  float density=deck(cloud);
  float coverage=smoothstep(.36,.65,density);
  float thick=smoothstep(.43,.72,density);
  float light=clamp(.59+2.6*(density-deck(cloud-vec2(.048,-.032))),0.,1.);
  vec3 mass=mix(cloudDark,cloudLit,light*(1.-.74*thick));
  // Diffuse silver backlighting along the cloud edges, never a repeated
  // fine streak pattern. At the horizon the terrain and sky still agree.
  mass+=silverAir*pale*(.07+.06*light);
  color=mix(color,mass,coverage*reveal*(.86+.09*collapse));
  float far=texture2D(noiseMap,ray.xz*.31+h*.38+vec2(.24+clock*.0007,.49)).g;
  float remote=smoothstep(.40,.70,far)*smoothstep(.002,.038,h)*(1.-smoothstep(.08,.29,h));
  color=mix(color,mix(horizon,cloudDark,.56),remote*.31);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

const dustVertex = /* glsl */ `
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

const dustFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 horizon;
uniform float fogDensity;
varying vec2 fieldUV;
varying vec4 shade;
varying float seed;
varying float fogDepth;
void main(){
  vec2 p=fieldUV;
  vec2 curl=texture2D(noiseMap,p*.13+vec2(seed,.41)).rg-.45;
  float billow=texture2D(noiseMap,p*.29+curl*.32+vec2(seed*.71,seed)).r;
  float grain=texture2D(noiseMap,p*vec2(.69,.78)+curl*.16+vec2(.63,seed*.44)).g;
  float edge=1.-smoothstep(.27,1.,length(p+curl*.59));
  float folds=smoothstep(.19,.74,billow*.72+grain*.28);
  float alpha=shade.a*edge*(.19+.81*folds);
  if(alpha<.004)discard;
  // Ash-grey lit dust, subtly denser below. Its edges scatter pale
  // light; this is not black smoke or incandescent volcanic debris.
  vec3 color=shade.rgb*(.44+.51*folds+.23*smoothstep(-.4,.8,p.y));
  float fog=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
  gl_FragColor=vec4(mix(color,horizon,fog),alpha*(1.-fog*.42));
  #include <colorspace_fragment>
}
`;

const ashVertex = /* glsl */ `
attribute float opacity;
varying float density;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(910./max(1.,-p.z),1.,2.7);
  density=opacity;
}
`;

const ashFragment = /* glsl */ `
varying float density;
void main(){
  float feather=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));
  if(feather*density<.009)discard;
  gl_FragColor=vec4(vec3(.39,.43,.46),feather*density);
  #include <colorspace_fragment>
}
`;

type Height = (x: number, z: number) => number;
interface Billow {
  seed: number;
  angle: number;
  speed: number;
  offset: number;
  x: number;
  y: number;
  z: number;
  size: number;
  opacity: number;
  aspect: number;
  spin: number;
  tint: Color;
}

function makeBillows(count: number, seed: number) {
  let n = seed;
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return Array.from({ length: count }, (): Billow => ({
    seed: random(),
    angle: random() * TAU,
    speed: random(),
    offset: random(),
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    opacity: 0,
    aspect: 1,
    spin: 0,
    tint: new Color(),
  }));
}

/**
 * Original local reconstruction of the last battle at Angband. Dust follows
 * independently failing mountain slopes and the entrance; no simulated
 * combatants, explosion mechanism, volcanic eruption, or external footage.
 */
export function createWrathAtmosphere(
  compact: boolean,
  height: Height,
  surfaceHeight = wrathHeightAt,
): {
  root: Group;
  update(phase: number, time: number, camera?: PerspectiveCamera): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Local Angband ash-silver atmosphere';
  const haze = new Color(WRATH_FOG_COLOR);
  const noise = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  const skyUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    upperSky: { value: new Color(0x344657) },
    cloudDark: { value: new Color(0x303a46) },
    cloudLit: { value: new Color(0xa5adb3) },
    silverAir: { value: new Color(0xc9d8e1) },
    clock: { value: 0 },
    collapse: { value: 0 },
  };
  const skyGeometry = new SphereGeometry(5300, compact ? 25 : 37, compact ? 15 : 21);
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
  sky.name = 'Brooding cold-silver sky';
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  root.add(sky);

  const key = new DirectionalLight(0xd6e5ef, 2.3);
  key.position.set(-1120, 840, -720);
  key.target.position.set(0, 70, -180);
  key.castShadow = true;
  key.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
  key.shadow.camera.left = -720;
  key.shadow.camera.right = 720;
  key.shadow.camera.top = 690;
  key.shadow.camera.bottom = -690;
  key.shadow.camera.near = 100;
  key.shadow.camera.far = 2900;
  key.shadow.bias = -0.00017;
  key.shadow.normalBias = 1.5;
  const fill = new HemisphereLight(0xc3cbd5, 0x746a60, 1.36);
  const front = new DirectionalLight(0xc2cbcf, 1.28);
  front.position.set(900, 400, 1180);
  root.add(key, key.target, fill, front);
  const clearLight = new Color(0xd6e5ef);
  const ashLight = new Color(0xc6c3ba);
  const clearGround = new Color(0x746a60);
  const dustGround = new Color(0x978572);

  const perPeak = compact ? 12 : 21;
  const gateCount = compact ? 13 : 22;
  const billows = makeBillows(perPeak * 3 + gateCount, 587);
  const dustRoutes = Array.from({ length: perPeak * 3 }, (_, i) => {
    const index = Math.floor(i / perPeak);
    const local = i % perPeak;
    const major = local < (compact ? 9 : 16);
    // Follow the same seeded routes as the actual moving rock fragments.
    const debrisIndex = index + (major ? local : local * 2) * 3;
    return wrathDebrisRoute(compact, major, debrisIndex);
  });
  const sorted = [...billows];
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));
  const body = new InstancedBufferAttribute(new Float32Array(billows.length * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  const tint = new InstancedBufferAttribute(new Float32Array(billows.length * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  const style = new InstancedBufferAttribute(new Float32Array(billows.length * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  geometry.setAttribute('body', body);
  geometry.setAttribute('tint', tint);
  geometry.setAttribute('style', style);
  const dustMaterial = new ShaderMaterial({
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    uniforms: {
      noiseMap: { value: noise },
      horizon: { value: haze },
      fogDensity: { value: WRATH_FOG_DENSITY },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const dust = new Mesh(geometry, dustMaterial);
  dust.name = 'Three independent slope avalanches and gate dust';
  dust.renderOrder = 3;
  dust.frustumCulled = false;
  root.add(dust);
  const eye = new Vector3(250, 200, 900);
  const gateY = height(0, 30);
  const darkDust = new Color(0x686260);
  const lightDust = new Color(0xa29b90);
  const gateDust = new Color(0x89786b);

  const ash = makeBillows(compact ? 15 : 28, 1729);
  const ashRoutes = ash.map((_, i) => wrathDebrisRoute(compact, false, i * 7));
  const ashGeo = new BufferGeometry();
  const ashPosition = new BufferAttribute(new Float32Array(ash.length * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  const ashOpacity = new BufferAttribute(new Float32Array(ash.length), 1).setUsage(
    DynamicDrawUsage,
  );
  ashGeo.setAttribute('position', ashPosition);
  ashGeo.setAttribute('opacity', ashOpacity);
  const ashMaterial = new ShaderMaterial({
    vertexShader: ashVertex,
    fragmentShader: ashFragment,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const driftingAsh = new Points(ashGeo, ashMaterial);
  driftingAsh.name = 'Fine drifting stone particulate';
  driftingAsh.renderOrder = 4;
  driftingAsh.frustumCulled = false;
  root.add(driftingAsh);

  function update(phase: number, time: number, camera?: PerspectiveCamera) {
    if (camera) camera.getWorldPosition(eye);
    sky.position.copy(eye);
    skyUniforms.clock.value = time;
    const amounts = THANGORODRIM.map((_, i) => wrathDust(phase, i));
    const impact = wrathGateDust(phase);
    const turmoil = Math.max(...amounts, impact);
    skyUniforms.collapse.value = turmoil;
    // The bright overcast is unchanged in kind; dust merely reduces the
    // direct light during failure and releases it as the debris settles.
    key.color.copy(clearLight).lerp(ashLight, turmoil * 0.6);
    key.intensity = 2.52 - 0.77 * turmoil;
    fill.groundColor.copy(clearGround).lerp(dustGround, turmoil);
    fill.intensity = 1.15 + 0.15 * turmoil;
    front.intensity = 1.28 - 0.14 * turmoil;

    for (const [i, p] of billows.entries()) {
      if (i < perPeak * 3) {
        const index = Math.floor(i / perPeak);
        const peak = THANGORODRIM[index];
        const route = dustRoutes[i];
        const birth = route.start + mix(0.001, 0.009, p.offset);
        const life = mix(0.1, 0.154, p.speed);
        const age = clamp((phase - birth) / life);
        const pulse = swell(0, 0.1, 0.6, 1, age) * +(phase >= birth);
        p.opacity = amounts[index] * pulse * mix(0.39, 0.67, p.seed);
        if (p.opacity <= 0.004) continue;
        // The powder wake is generated at the same route as a moving
        // fragment. The slower cloud remains just behind the moving rock
        // and follows the live slope; it expands only after contact.
        const follow = wrathSlideProgress(Math.max(birth, phase - 0.01 - p.speed * 0.006), route);
        const point = wrathRoutePoint(route, follow);
        const drift = ease(0.37, 1, age);
        const wake = Math.sqrt(age);
        p.x = point.x + Math.cos(p.angle) * (4 + 70 * drift) + peak.turn * 58 * drift;
        p.z = point.z + Math.sin(p.angle) * (4 + 34 * drift) + 122 * drift;
        p.size = mix(92, 306, wake) * mix(0.73, 1.12, p.seed);
        p.aspect = mix(0.53, 1.03, p.offset);
        // Embed the lower cloud in the terrain while its turbulent wake
        // thickens. The silhouettes of surviving ridges remain readable.
        p.y =
          surfaceHeight(p.x, p.z, phase) + p.size * p.aspect * 0.23 + (34 + p.speed * 42) * wake;
        p.spin = (p.speed - 0.5) * 0.58 + peak.turn * drift * 0.19;
        p.tint.copy(darkDust).lerp(lightDust, 0.17 + 0.39 * age);
      } else {
        // Crown cracks first, then the main masonry fragments reach the
        // approach. Keep the portal readable until it actually fails.
        const upper = i - perPeak * 3 < Math.round(gateCount * 0.28);
        const birth = upper ? mix(0.404, 0.455, p.offset) : mix(0.46, 0.54, p.offset);
        const age = clamp((phase - birth) / mix(0.09, 0.16, p.speed));
        const pulse = swell(0, 0.11, 0.47, 1, age) * +(phase >= birth);
        p.opacity = impact * pulse * (upper ? mix(0.16, 0.29, p.seed) : mix(0.28, 0.51, p.seed));
        if (p.opacity <= 0.004) continue;
        const travel = upper ? mix(20, 94, ease(0, 1, age)) : mix(38, 270, 1 - (1 - age) ** 2);
        p.x = Math.cos(p.angle) * travel + 31 * age;
        p.z = 32 + Math.sin(p.angle) * travel * 0.7 + (upper ? 32 : 190) * age;
        const ground = surfaceHeight(p.x, p.z, phase);
        const release = gateY + mix(98, 125, p.seed);
        p.y = upper
          ? Math.max(ground + 6, mix(release, ground + 9, age ** 1.25))
          : ground + 5 + (31 + 65 * p.seed) * Math.sin(age * Math.PI);
        p.size = upper ? mix(43, 105, age) : mix(77, 250, Math.sqrt(age)) * mix(0.79, 1.06, p.seed);
        p.aspect = mix(0.49, 0.79, p.offset);
        p.spin = (p.speed - 0.5) * 0.54;
        p.tint.copy(gateDust).lerp(lightDust, age * 0.5);
      }
    }
    const distance = (p: Billow) => (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2;
    sorted.sort((a, b) => distance(b) - distance(a));
    let active = 0;
    for (const p of sorted) {
      if (p.opacity <= 0.004) continue;
      body.setXYZW(active, p.x, p.y, p.z, p.size);
      tint.setXYZW(active, p.tint.r, p.tint.g, p.tint.b, p.opacity);
      style.setXYZ(active, p.seed, p.spin, p.aspect);
      active++;
    }
    geometry.instanceCount = active;
    dust.visible = active > 0;
    body.needsUpdate = true;
    tint.needsUpdate = true;
    style.needsUpdate = true;

    // Sparse small stone particles drift downward with the sliding rock.
    // They disappear with the dust, not as a persistent screen effect.
    let ashActive = false;
    for (const [i, p] of ash.entries()) {
      const index = i % 3;
      const route = ashRoutes[i];
      const birth = route.start + 0.006;
      const age = clamp((phase - birth) / mix(0.085, 0.14, p.speed));
      const alpha =
        amounts[index] *
        swell(0, 0.085, 0.44, 1, age) *
        +(phase >= birth) *
        mix(0.15, 0.49, p.seed);
      ashOpacity.setX(i, alpha);
      if (alpha <= 0.009) continue;
      ashActive = true;
      const point = wrathRoutePoint(route, wrathSlideProgress(phase - 0.003, route));
      const x = point.x + Math.cos(p.angle) * (6 + 17 * age);
      const z = point.z + Math.sin(p.angle) * (6 + 14 * age);
      ashPosition.setXYZ(i, x, surfaceHeight(x, z, phase) + 4 + 24 * Math.sin(age * Math.PI), z);
    }
    ashPosition.needsUpdate = true;
    ashOpacity.needsUpdate = true;
    driftingAsh.visible = ashActive;
  }

  update(0.24, 0);
  return {
    root,
    update,
    dispose() {
      key.shadow.dispose();
      skyGeometry.dispose();
      skyMaterial.dispose();
      geometry.dispose();
      plane.dispose();
      dustMaterial.dispose();
      ashGeo.dispose();
      ashMaterial.dispose();
      noise.dispose();
      root.clear();
    },
  };
}
