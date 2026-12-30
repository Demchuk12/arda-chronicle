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
import { lampMonumentPose, type LampSite } from './monuments';
import { lampShockRadius } from './environment';
import { lampFaultContacts } from './landfall';

export const LAMPS_FOG_COLOR = 0x62788e;
export const LAMPS_SOUTH_FOG_COLOR = 0x9b8063;
export const LAMPS_NORTH_DARK_FOG_COLOR = 0x34475e;
export const LAMPS_SOUTH_DARK_FOG_COLOR = 0x493b3c;
export const LAMPS_FOG_DENSITY = 0.0002;
export const LAMPS_DARK_FOG_DENSITY = 0.00033;

const SITE_ORIGINS = [-3500, 3500] as const;
const IMPACTS = [0.41, 0.68] as const;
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
 * The two sites are distinct. The covered optical cut at .47 changes the
 * viewpoint and luminous field, not their geographical coordinates.
 * The vessel fades at contact, followed by a brief spill of light and ash.
 */
export function lampWeather(phase: number) {
  const site: LampSite = phase < 0.47 ? 0 : 1;
  const impact = IMPACTS[site];
  const { glow } = lampMonumentPose(site, phase);
  const spill = swell(impact - 0.009, impact + 0.002, impact + 0.035, impact + 0.105, phase);
  const smoke = swell(impact + 0.004, impact + 0.054, impact + 0.097, impact + 0.16, phase);
  return {
    site,
    glow,
    spill,
    smoke,
    darkness: clamp((1 - glow) * (1 - 0.17 * spill)),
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
uniform vec3 horizon,openSky,darkSky,lampHue,cloudHue,lampDir,spillDir;
uniform float clock,glow,darkness,spill;
varying vec3 direction;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float stars(vec3 ray){
  vec2 uv=vec2(atan(ray.z,ray.x)/6.283185+.5,asin(clamp(ray.y,-1.,1.))/3.141593+.5);
  vec2 grid=uv*vec2(360.,180.);
  vec2 id=floor(grid);
  vec2 offset=fract(grid)-vec2(.19+.62*hash(id+4.1),.19+.62*hash(id+7.2));
  float size=mix(110.,260.,hash(id+2.17));
  return step(.986,hash(id))*exp(-dot(offset,offset)*size)*mix(.18,.64,hash(id+3.5));
}
float deck(vec2 p){
  vec2 curl=texture2D(noiseMap,p*.63+vec2(.24,.52)).rg-.45;
  p+=.22*curl;
  return .74*texture2D(noiseMap,p).r+
    .19*texture2D(noiseMap,p*2.21+.24).g+
    .07*texture2D(noiseMap,p*4.13-.17).r;
}
void main(){
  vec3 ray=normalize(direction);
  float h=max(0.,ray.y);
  float reveal=smoothstep(.002,.075,h);
  vec3 color=mix(horizon,mix(openSky,darkSky,darkness),1.-exp(-h*5.4));
  // Light is from the actual moving vessel, not the pre-existent Sun
  // or Moon. Broad, irregular cloud scattering follows the core.
  float source=pow(max(0.,dot(ray,lampDir)),8.5)*glow;
  float broken=pow(max(0.,dot(ray,spillDir)),7.0)*spill;
  vec2 cloud=ray.xz/(.27+h*.79)*vec2(.22,.23)
    +vec2(.19-clock*.0015,.67+clock*.00065);
  float density=deck(cloud);
  float coverage=smoothstep(.39,.70,density);
  float lit=clamp(.60+2.5*(density-deck(cloud-vec2(.053,.026))),0.,1.);
  float grain=smoothstep(.34,.67,density);
  color+=lampHue*reveal*(source*.115+broken*.055)*(.44+.67*grain);
  vec3 bank=mix(mix(openSky,darkSky,darkness),cloudHue,lit*(.39+.41*glow));
  bank+=lampHue*source*(.08+.14*lit);
  color=mix(color,bank,coverage*reveal*(.55+.12*darkness));
  // A few stars beyond the local light remain faintly visible as the
  // vessel dies; there is never an invented celestial light disk.
  float star=stars(ray)*smoothstep(.035,.24,h)*(1.-coverage*.64);
  color+=vec3(.60,.73,1.)*star*(.11+.095*darkness)*(1.-.67*source);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

const particlesVertex = /* glsl */ `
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

const particlesFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 horizon;
uniform float fogDensity;
varying vec2 fieldUV;
varying vec4 shade;
varying float seed;
varying float fogDepth;
void main(){
  vec2 p=fieldUV;
  vec2 curl=texture2D(noiseMap,p*.14+vec2(seed,.31)).rg-.45;
  float billow=texture2D(noiseMap,p*.27+curl*.31+vec2(seed*.69,seed)).r;
  float threads=texture2D(noiseMap,p*vec2(.61,.85)+curl*.15+vec2(.69,seed*.43)).g;
  float edge=1.-smoothstep(.3,1.,length(p+curl*.63));
  float folds=smoothstep(.19,.73,billow*.72+threads*.28);
  float alpha=shade.a*edge*(.19+.81*folds);
  if(alpha<.004)discard;
  vec3 color=shade.rgb*(.49+.54*folds+.21*smoothstep(-.5,.8,p.y));
  float fog=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
  gl_FragColor=vec4(mix(color,horizon,fog),alpha*(1.-fog*.43));
  #include <colorspace_fragment>
}
`;

const sparkVertex = /* glsl */ `
attribute float opacity;
attribute float radius;
varying float shine;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(radius*760./max(1.,-p.z),1.,3.8);
  shine=opacity;
}
`;
const sparkFragment = /* glsl */ `
uniform vec3 lightHue;
varying float shine;
void main(){
  float feather=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
  if(feather*shine<.009)discard;
  gl_FragColor=vec4(lightHue,feather*shine);
  #include <colorspace_fragment>
}
`;

type Height = (site: LampSite, x: number, z: number) => number;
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
 * The fall of the Two Lamps (Silmarillion ch. 1): the original luminous
 * vessel travels with its fractured monument; the very light is released
 * across the ground, followed by local stone dust and smoke. No Sun/Moon,
 * no volcano, no copied adaptation images or external art.
 */
export function createLampsAtmosphere(
  compact: boolean,
  height: Height,
): {
  root: Group;
  update(phase: number, time: number, camera?: PerspectiveCamera): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Local Illuin and Ormal light and atmospheric collapse';
  const northAir = new Color(LAMPS_FOG_COLOR);
  const southAir = new Color(LAMPS_SOUTH_FOG_COLOR);
  const northDark = new Color(LAMPS_NORTH_DARK_FOG_COLOR);
  const southDark = new Color(LAMPS_SOUTH_DARK_FOG_COLOR);
  const haze = northAir.clone();
  const silver = new Color(0xb5eaff);
  const gold = new Color(0xffc46d);
  const northSky = new Color(0x233b56);
  const southSky = new Color(0x54404b);
  const northNight = new Color(0x1b2a43);
  const southNight = new Color(0x2b2434);
  const northCloud = new Color(0x9eb5c8);
  const southCloud = new Color(0xc5a278);
  const noise = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;

  const eye = new Vector3(SITE_ORIGINS[0] + 400, 240, 1080);
  const lampDir = new Vector3();
  const spillDir = new Vector3();
  const skyUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    openSky: { value: northSky.clone() },
    darkSky: { value: northNight.clone() },
    lampHue: { value: silver.clone() },
    cloudHue: { value: northCloud.clone() },
    lampDir: { value: lampDir },
    spillDir: { value: spillDir },
    clock: { value: 0 },
    glow: { value: 1 },
    darkness: { value: 0 },
    spill: { value: 0 },
  };
  const skyGeometry = new SphereGeometry(5700, compact ? 25 : 36, compact ? 15 : 21);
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
  sky.name = 'World-oriented lamp-lit pre-Sun sky';
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  root.add(sky);

  // A real luminous field follows the model core: no unrelated animated
  // sun. Decay is softened for the immense extended vessel, so nearby
  // stone remains identifiable while the ground is broadly lit.
  const vessel = new PointLight(silver, 950, 2600, 1);
  vessel.name = 'Actual moving luminous vessel';
  const spilled = new PointLight(silver, 0, 1600, 1);
  spilled.name = 'Local light spilled at impact';
  const bounce = new HemisphereLight(0xc1d4e4, 0x778e69, 0.94);
  const starFill = new DirectionalLight(0x9eb4d1, 0);
  starFill.name = 'Faint diffuse silhouette fill after extinguishing';
  root.add(vessel, spilled, bounce, starFill, starFill.target);
  const northBounce = new Color(0xc1d4e4);
  const southBounce = new Color(0xe1c9ac);
  const darkBounce = new Color(0x9eb0c7);
  // The huge luminous vessel also lights the terrain beneath it; the
  // reflected ground gives the lower stone and metal an upward fill.
  const northGround = new Color(0x8ba8a6);
  const southGround = new Color(0xa39170);
  const darkGround = new Color(0x596571);

  const landing = ([0, 1] as const).map((site) => {
    const core = lampMonumentPose(site, IMPACTS[site], height).core;
    return new Vector3(core.x, height(site, core.x - SITE_ORIGINS[site], core.z), core.z);
  });

  const haloCount = compact ? 8 : 13;
  const spillCount = compact ? 8 : 15;
  const dustCount = compact ? 17 : 37;
  const faultCount = compact ? 9 : 20;
  const faultContacts = ([0, 1] as const).map((site) => lampFaultContacts(site, faultCount));
  const smokeCount = compact ? 11 : 22;
  const wisps = makeWisps(haloCount + spillCount + dustCount + smokeCount, 1099);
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
    fogDensity: { value: LAMPS_FOG_DENSITY },
  };
  const mistMaterial = new ShaderMaterial({
    vertexShader: particlesVertex,
    fragmentShader: particlesFragment,
    uniforms: mistUniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const particles = new Mesh(geometry, mistMaterial);
  particles.name = 'Vessel glow, spilled light, impact dust and settling smoke';
  particles.renderOrder = 3;
  particles.frustumCulled = false;
  root.add(particles);
  const coldDust = new Color(0x8b8990);
  const warmDust = new Color(0x9b7963);
  const coldSmoke = new Color(0x333f4c);
  const warmSmoke = new Color(0x49403c);
  const paleAsh = new Color(0x9d9284);

  const sparks = makeWisps(compact ? 12 : 22, 2281);
  const sparkGeometry = new BufferGeometry();
  const sparkPosition = new BufferAttribute(new Float32Array(sparks.length * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  const sparkOpacity = new BufferAttribute(new Float32Array(sparks.length), 1).setUsage(
    DynamicDrawUsage,
  );
  const sparkRadius = new BufferAttribute(new Float32Array(sparks.length), 1);
  sparkGeometry.setAttribute('position', sparkPosition);
  sparkGeometry.setAttribute('opacity', sparkOpacity);
  sparkGeometry.setAttribute('radius', sparkRadius);
  sparks.forEach((p, i) => sparkRadius.setX(i, mix(1.1, 3.3, p.speed)));
  const sparkMaterial = new ShaderMaterial({
    vertexShader: sparkVertex,
    fragmentShader: sparkFragment,
    uniforms: { lightHue: { value: silver.clone() } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const flecks = new Points(sparkGeometry, sparkMaterial);
  flecks.name = 'Sparse fleeting fragments of spilled light';
  flecks.renderOrder = 4;
  flecks.frustumCulled = false;
  root.add(flecks);

  function update(phase: number, time: number, camera?: PerspectiveCamera) {
    const weather = lampWeather(phase);
    const { site, darkness, spill, smoke } = weather;
    const origin = SITE_ORIGINS[site];
    const impact = IMPACTS[site];
    const cold = site === 0;
    const hue = cold ? silver : gold;
    const groundColor = cold ? coldDust : warmDust;
    const smokeColor = cold ? coldSmoke : warmSmoke;
    const direction = cold ? 1 : -1;
    const pose = lampMonumentPose(site, phase, height);
    const { glow } = pose;
    const strike = landing[site];
    strike.y = height(site, strike.x - origin, strike.z);
    const dustPower = swell(impact - 0.018, impact + 0.007, impact + 0.066, impact + 0.125, phase);
    if (camera) camera.getWorldPosition(eye);
    sky.position.copy(eye);
    lampDir.copy(pose.core).sub(eye).normalize();
    spillDir.copy(strike).sub(eye).normalize();
    haze.copy(cold ? northAir : southAir).lerp(cold ? northDark : southDark, darkness);
    skyUniforms.openSky.value.copy(cold ? northSky : southSky);
    skyUniforms.darkSky.value.copy(cold ? northNight : southNight);
    skyUniforms.cloudHue.value.copy(cold ? northCloud : southCloud);
    skyUniforms.lampHue.value.copy(hue);
    skyUniforms.clock.value = time;
    skyUniforms.glow.value = glow;
    skyUniforms.darkness.value = darkness;
    skyUniforms.spill.value = spill;
    mistUniforms.fogDensity.value = mix(LAMPS_FOG_DENSITY, LAMPS_DARK_FOG_DENSITY, darkness);
    sparkMaterial.uniforms['lightHue'].value.copy(hue);

    vessel.position.copy(pose.core);
    vessel.color.copy(hue);
    vessel.intensity = (cold ? 1580 : 1450) * glow * (0.97 + 0.03 * Math.sin(time * 1.2));
    spilled.position.copy(strike);
    spilled.position.y += 32;
    spilled.color.copy(hue);
    const flash = swell(impact - 0.003, impact + 0.003, impact + 0.008, impact + 0.024, phase);
    spilled.intensity = (1250 * spill + 950 * flash) * (0.94 + 0.06 * Math.sin(time * 3.1));
    bounce.color.copy(cold ? northBounce : southBounce).lerp(darkBounce, darkness);
    bounce.groundColor.copy(cold ? northGround : southGround).lerp(darkGround, darkness);
    bounce.intensity = mix(0.94, 0.63, darkness);
    starFill.position.set(origin + 500, 680, 700);
    starFill.target.position.set(origin, 10, 0);
    // Keep the extinguished landscape readable without reintroducing a sun.
    starFill.intensity = 0.72 * darkness;

    // All effects stay in the active site. The old site's dying light
    // is not interpolated or moved across the hidden inter-site cut.
    for (const [i, p] of wisps.entries()) {
      if (i < haloCount) {
        // Small irregular pockets of luminous air close to the moving
        // vessel. No artificial huge light disk follows the head.
        const angle = p.angle + 0.1 * Math.sin(time * 0.54 + p.seed * TAU);
        const radius = mix(13, 84, p.seed);
        p.x = pose.core.x + Math.cos(angle) * radius;
        p.y = pose.core.y + Math.sin(angle) * radius * 0.6 + 12 * Math.sin(time * 0.67 + p.angle);
        p.z = pose.core.z + Math.sin(angle + 0.8) * radius * 0.6;
        p.size = mix(75, 175, p.speed);
        p.aspect = mix(0.61, 1.02, p.shift);
        p.alpha = glow * mix(0.1, 0.24, p.seed) * (0.82 + 0.18 * Math.sin(time * 0.62 + p.angle));
        p.spin = (p.speed - 0.5) * 0.48;
        p.tint.copy(hue);
      } else if (i < haloCount + spillCount) {
        const age = clamp((phase - impact + 0.007) / mix(0.079, 0.12, p.speed));
        p.alpha = spill * swell(0, 0.09, 0.54, 1, age) * mix(0.28, 0.52, p.seed);
        if (p.alpha <= 0.004) continue;
        const spread = mix(12, 245, ease(0, 1, age));
        p.x = strike.x + Math.cos(p.angle) * spread + direction * 45 * age;
        p.z = strike.z + Math.sin(p.angle) * spread * 0.69;
        const rush = Math.sqrt(age) * (1 - age);
        p.y = height(site, p.x - origin, p.z) + 12 + (235 + 225 * p.speed) * rush;
        p.size = mix(142, 350, Math.sqrt(age));
        p.aspect = mix(0.5, 0.83, p.shift);
        p.spin = direction * (p.shift - 0.5) * 0.61;
        p.tint.copy(hue);
      } else if (i < haloCount + spillCount + dustCount) {
        const k = i - haloCount - spillCount;
        const contact = faultContacts[site][k];
        if (contact) {
          // The fault opens when the compression wave reaches its lip.
          // Ash runs down the same slope as the talus, staying attached to
          // the freshly deformed surface instead of appearing in midair.
          const age = (phase - contact.birth) / mix(0.05, 0.09, p.speed);
          const pulse = swell(0, 0.1, 0.55, 1, age);
          p.alpha = dustPower * pulse * mix(0.55, 0.86, p.seed);
          if (p.alpha <= 0.004) continue;
          const travel = ease(0, 0.7, age);
          const drift = ease(0.37, 1, age);
          p.x = origin + mix(contact.x, contact.endX, travel) + direction * drift * 40;
          p.z = mix(contact.z, contact.endZ, travel) + drift * 35;
          p.size = mix(118, 350, age) * mix(0.85, 1.22, p.seed);
          p.aspect = mix(0.36, 0.66, p.shift);
          // Embed the bottom of each soft billow in the surface. The
          // advancing edge is low, while the wake rises as turbulence.
          p.y = height(site, p.x - origin, p.z) + p.size * p.aspect * 0.18 + 47 * drift;
          p.spin = (p.shift - 0.5) * 0.45;
          p.tint
            .copy(groundColor)
            .lerp(paleAsh, age * 0.28)
            .lerp(hue, spill * 0.16);
        } else {
          // A broad compression front extends beyond the three ruptures.
          // Keep those pockets very close to the ground, and let the fault
          // trails provide the denser, brighter dust immediately below it.
          const birth = impact + mix(-0.004, 0.013, p.shift);
          const age = clamp((phase - birth) / mix(0.074, 0.12, p.speed));
          const pulse = swell(0, 0.15, 0.51, 1, age) * +(phase >= birth);
          p.alpha = dustPower * pulse * mix(0.48, 0.78, p.seed);
          if (p.alpha <= 0.004) continue;
          const travel = ease(0, 1, age);
          const radial =
            lampShockRadius(site, phase) * mix(0.65, 0.94, p.shift) + mix(20, 80, travel);
          p.x = strike.x + Math.cos(p.angle) * radial;
          p.z = strike.z + Math.sin(p.angle) * radial * 0.86;
          p.size = mix(230, 460, age) * mix(0.82, 1.2, p.seed);
          p.aspect = mix(0.4, 0.72, p.speed);
          p.y = height(site, p.x - origin, p.z) + p.size * p.aspect * (0.16 + age * 0.2);
          p.spin = (p.speed - 0.5) * 0.37;
          p.tint
            .copy(groundColor)
            .lerp(paleAsh, 0.27 * age)
            .lerp(hue, spill * 0.14);
        }
      } else {
        // Residual smoke rises from the scorched strike site and drifts
        // along the wind. It is not a volcanic plume or upright blast.
        const birth = impact + mix(0.0, 0.018, p.shift ** 2);
        const age = clamp((phase - birth) / mix(0.12, 0.19, p.speed));
        p.alpha =
          Math.max(smoke, dustPower * 0.82) *
          swell(0, 0.07, 0.69, 1, age) *
          +(phase >= birth) *
          mix(0.43, 0.72, p.seed);
        if (p.alpha <= 0.004) continue;
        const rise = Math.min(1, Math.sqrt(age) * 1.37);
        const spread = mix(36, 450, rise);
        p.x = strike.x + direction * 198 * rise + Math.cos(p.angle) * spread;
        p.z = strike.z + 145 * rise + Math.sin(p.angle) * spread * 0.6;
        p.y = height(site, p.x - origin, p.z) + 13 + mix(82, 450, rise) * mix(0.76, 1.1, p.seed);
        p.size = mix(160, 460, rise) * mix(0.78, 1.14, p.seed);
        p.aspect = mix(0.74, 1.24, p.shift);
        p.spin = (p.speed - 0.5) * 0.64 + rise * 0.22 * direction;
        p.tint
          .copy(smokeColor)
          .lerp(groundColor, 0.42)
          .lerp(hue, spill * (1 - rise) * 0.32);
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
    particles.visible = active > 0;
    body.needsUpdate = true;
    tint.needsUpdate = true;
    style.needsUpdate = true;

    // Tiny, fleeting shards of the spilled light skim the scorched terrain
    // around the physical strike point, then die away with the light.
    let fleckActive = false;
    sparks.forEach((p, i) => {
      const age = clamp((phase - impact - p.shift * 0.016) / mix(0.06, 0.1, p.speed));
      const alpha = spill * swell(0, 0.12, 0.44, 1, age) * mix(0.24, 0.73, p.speed);
      sparkOpacity.setX(i, alpha);
      if (alpha <= 0.01) return;
      fleckActive = true;
      const radial = mix(10, 158, ease(0, 1, age));
      const x = strike.x + Math.cos(p.angle) * radial + direction * 37 * age;
      const z = strike.z + Math.sin(p.angle) * radial * 0.71;
      sparkPosition.setXYZ(
        i,
        x,
        height(site, x - origin, z) + 2 + (17 + 33 * p.seed) * Math.sin(age * Math.PI),
        z,
      );
    });
    sparkPosition.needsUpdate = true;
    sparkOpacity.needsUpdate = true;
    flecks.visible = fleckActive;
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
      mistMaterial.dispose();
      sparkGeometry.dispose();
      sparkMaterial.dispose();
      noise.dispose();
      root.clear();
    },
  };
}
