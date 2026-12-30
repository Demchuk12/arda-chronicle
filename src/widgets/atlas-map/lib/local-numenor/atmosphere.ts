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
import { NUMENOR_TRAINS, numenorTrainFront } from './ocean';

export const NUMENOR_FOG_COLOR = 0x758695;
export const NUMENOR_FOG_DENSITY = 0.00019;
export const NUMENOR_STORM_FOG_COLOR = 0x526677;
export const NUMENOR_STORM_FOG_DENSITY = 0.00028;

/** West-southwest late daylight, shared with the sea's reflected light. */
export const NUMENOR_SUN = [-0.85, 0.26, 0.44] as const;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const swell = (a: number, b: number, c: number, d: number, n: number) =>
  ease(a, b, n) * (1 - ease(c, d, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fract = (n: number) => n - Math.floor(n);

/** Pure global chapter timing: deterministic even during a backward seek. */
export function numenorWeather(phase: number) {
  return {
    storm: swell(0.3, 0.43, 0.68, 0.8, phase),
    // Two distant soft illuminations in the storm, not a repeating strobe.
    flash:
      0.45 * swell(0.394, 0.403, 0.409, 0.438, phase) +
      0.38 * swell(0.531, 0.54, 0.546, 0.577, phase),
    aftermath: ease(0.72, 0.8, phase),
    breaking: swell(0.37, 0.45, 0.67, 0.75, phase),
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
uniform vec3 horizon,clearSky,stormSky,sunDir;
uniform vec3 cloudClear,cloudLight,cloudStorm,cloudEdge,sunGold;
uniform float clock,windDrift,storm,flash,aftermath;
varying vec3 direction;

// The dome is camera-centred but world-oriented; the clouds retain their
// compass direction while the camera travels. Two independent cloud layers
// have different drift and scale, no high-frequency radial streak texture.
float deck(vec2 p){
  vec2 wind=texture2D(noiseMap,p*.62+vec2(.27,.58)).rg-.45;
  p+=.22*wind;
  return .74*texture2D(noiseMap,p).r+
         .19*texture2D(noiseMap,p*2.18+.26).g+
         .07*texture2D(noiseMap,p*4.42-.31).r;
}
void main(){
  vec3 ray=normalize(direction);
  float height=max(0.,ray.y);
  float skyMix=1.-exp(-height*7.8);
  float west=smoothstep(-.22,.78,-ray.x);
  float weather=storm*(.78+.22*west);
  vec3 top=mix(clearSky,stormSky,weather);
  vec3 color=mix(horizon,top,skyMix);
  // Keep the same colour as the scene fog at the geometric horizon, even
  // while the storm evolves. The warm sun is obscured by the front.
  float sun=max(0.,dot(ray,sunDir));
  float reveal=smoothstep(.001,.044,height);
  float glow=pow(sun,18.)*.24+pow(sun,140.)*.43;
  float sunlight=(1.-storm)*(.82-.54*aftermath);
  color+=sunGold*glow*sunlight*reveal;
  color+=sunGold*sunlight*west*smoothstep(.001,.025,height)
    *(1.-smoothstep(.06,.25,height))*.10;

  // Coarse maritime cloud masses. A finite altitude projection avoids
  // horizon-long stripes and keeps the underside softly broken.
  vec2 heading=ray.xz;
  vec2 cloud=heading/(.29+height*.83)*vec2(.24,.22)
    +vec2(.13-clock*.0015-windDrift,.62-clock*.00095);
  float density=deck(cloud);
  float threshold=mix(.55,.36,weather);
  float coverage=smoothstep(threshold,threshold+.17,density);
  float thickness=smoothstep(threshold+.025,threshold+.28,density);
  float light=clamp(.58+2.75*(density-deck(cloud-vec2(.049,-.027))),0.,1.);
  vec3 base=mix(cloudClear,cloudStorm,weather);
  vec3 edge=mix(cloudLight,cloudEdge,weather);
  vec3 bank=mix(base,edge,light*(1.-.71*thickness));
  float localFlash=flash*pow(max(0.,dot(normalize(ray.xz+.0001),normalize(vec2(-1.,.26)))),2.);
  bank+=vec3(.30,.37,.42)*localFlash*(.25+.34*light);
  float revealCloud=smoothstep(.001,.047,height);

  // High sparse cirrus above the lower front; a distant cloud stratum
  // darkens the horizon only lightly and blends to the scene fog.
  vec2 high=heading/(.36+height*.72)*.15+vec2(.57-clock*.0008,.17+clock*.00037);
  float wisps=texture2D(noiseMap,high*vec2(.83,1.43)).r*.72+
    texture2D(noiseMap,high*vec2(2.2,3.15)).g*.28;
  float cirrus=smoothstep(.56,.72,wisps)*(1.-.83*storm);
  color=mix(color,cloudLight,cirrus*revealCloud*.45);
  float distant=texture2D(noiseMap,heading*.29+height*.38+vec2(clock*-.0008,.69)).g;
  float farBank=smoothstep(.39,.68,distant)*smoothstep(.002,.026,height)*(1.-smoothstep(.055,.16,height));
  color=mix(color,mix(horizon,cloudStorm,.52),farBank*(.14+.26*storm));
  color=mix(color,bank,coverage*revealCloud*.94);

  // A small distant sun disk and subtle aureole, blocked by cloud density.
  float disc=smoothstep(.9990,.99976,sun);
  color+=sunGold*(.18*pow(sun,70.)+.95*disc)*sunlight*reveal*(1.-coverage);
  // After the sea has settled, a quiet break in the western cloud cover.
  color+=sunGold*aftermath*west*reveal*(1.-height)*.06;
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

const mistVertex = /* glsl */ `
attribute vec4 body;
attribute vec4 tint;
attribute vec2 style;
varying vec2 fieldUV;
varying vec4 shade;
varying float seed;
varying float fogDepth;
void main(){
  vec4 p=modelViewMatrix*vec4(body.xyz,1.);
  float c=cos(style.y),s=sin(style.y);
  vec2 tile=mat2(c,-s,s,c)*position.xy*vec2(body.w,body.w*.48);
  p.xy+=tile;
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
  vec2 curl=texture2D(noiseMap,p*vec2(.16,.20)+vec2(seed,.36)).rg-.45;
  float mist=texture2D(noiseMap,p*vec2(.24,.45)+curl*.23+vec2(seed*.78,seed)).r;
  float rag=texture2D(noiseMap,p*vec2(.57,.89)+curl*.16+vec2(.74,seed*.42)).g;
  float softness=1.-smoothstep(.28,1.,length(p+curl*.29));
  float interior=smoothstep(.31,.68,.76*mist+.24*rag);
  float alpha=shade.a*softness*(.22+.78*interior);
  if(alpha<.006) discard;
  float fog=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
  vec3 color=shade.rgb*(.81+.18*interior);
  gl_FragColor=vec4(mix(color,horizon,fog),alpha*(1.-.4*fog));
  #include <colorspace_fragment>
}
`;

interface Wisp {
  seed: number;
  angle: number;
  speed: number;
  offset: number;
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
}

function makeWisps(count: number, seed: number) {
  let n = seed;
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return Array.from({ length: count }, (): Wisp => ({
    seed: random(),
    angle: random() * Math.PI * 2,
    speed: random(),
    offset: random(),
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    alpha: 0,
  }));
}

/**
 * The local sea/island reconstruction uses metre-like stage coordinates.
 * Dynamic lighting, sky, fog and a bounded amount of near-water mist.
 * All artwork is procedural; no image/film or sound assets.
 */
export function createNumenorAtmosphere(
  compact: boolean,
  waterHeight: (x: number, z: number, phase: number, time: number) => number = () => 0,
  crestShift: (x: number, z: number, phase: number) => number = () => 0,
  shelterAt: (x: number, z: number, phase: number) => number = () => 0,
): {
  root: Group;
  update(phase: number, time: number, camera?: PerspectiveCamera): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Local Númenor atmosphere';
  const calmHaze = new Color(NUMENOR_FOG_COLOR);
  const stormHaze = new Color(NUMENOR_STORM_FOG_COLOR);
  const haze = calmHaze.clone();
  const noise = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;

  const sunDir = new Vector3(...NUMENOR_SUN).normalize();
  const skyUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    clearSky: { value: new Color(0x5785a3) },
    stormSky: { value: new Color(0x263b50) },
    cloudClear: { value: new Color(0xa9bac9) },
    cloudLight: { value: new Color(0xf6e7ce) },
    cloudStorm: { value: new Color(0x233442) },
    cloudEdge: { value: new Color(0x8f9da6) },
    sunGold: { value: new Color(0xffc68a) },
    sunDir: { value: sunDir },
    clock: { value: 0 },
    windDrift: { value: 0 },
    storm: { value: 0 },
    flash: { value: 0 },
    aftermath: { value: 0 },
  };
  const skyGeometry = new SphereGeometry(5100, compact ? 26 : 38, compact ? 15 : 22);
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
  sky.name = 'World-oriented Númenor storm sky';
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  root.add(sky);

  // Late, warm western light with cool opposing bounce. The storm dims
  // direct sun but not the entire world: stone, green slopes and roofs stay
  // visible while the sea and cloud bases become darker.
  const key = new DirectionalLight(0xffe3b9, 2.35);
  key.position.copy(sunDir).multiplyScalar(1900);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
  key.shadow.camera.left = -900;
  key.shadow.camera.right = 900;
  key.shadow.camera.top = 900;
  key.shadow.camera.bottom = -900;
  key.shadow.camera.near = 100;
  key.shadow.camera.far = 3400;
  key.shadow.bias = -0.00014;
  key.shadow.normalBias = 1.15;
  const fill = new HemisphereLight(0xc9dceb, 0x8f9278, 1.36);
  const rim = new DirectionalLight(0xb6d1e7, 0.82);
  rim.position.set(1200, 800, -450);
  root.add(key, key.target, fill, rim);
  const warm = new Color(0xffe4c7);
  const stormLight = new Color(0xbac9d5);
  const late = new Color(0xffe6cc);
  const clearBounce = new Color(0xc9dceb);
  const stormBounce = new Color(0xa8bdcc);
  const sandBounce = new Color(0x8f9278);
  const stormGround = new Color(0x7b8e97);

  const count = compact ? 22 : 38;
  const wisps = makeWisps(count, 3319);
  const sorted = [...wisps];
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));
  const body = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  const tint = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(
    DynamicDrawUsage,
  );
  const style = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(
    DynamicDrawUsage,
  );
  geometry.setAttribute('body', body);
  geometry.setAttribute('tint', tint);
  geometry.setAttribute('style', style);
  const mistUniforms = {
    noiseMap: { value: noise },
    horizon: { value: haze },
    fogDensity: { value: NUMENOR_FOG_DENSITY },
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
  const spray = new Mesh(geometry, mistMaterial);
  spray.name = 'Low maritime spray and aftermath mist';
  spray.renderOrder = 3;
  spray.frustumCulled = false;
  root.add(spray);
  const eye = new Vector3(850, 300, 1050);
  const sprayColor = new Color(0xc4d3d3);
  const stormSpray = new Color(0xabc3ce);
  const tintColor = new Color();

  function update(phase: number, time: number, camera?: PerspectiveCamera) {
    if (camera) camera.getWorldPosition(eye);
    sky.position.copy(eye);
    const weather = numenorWeather(phase);
    const { storm, flash, aftermath, breaking } = weather;
    haze.copy(calmHaze).lerp(stormHaze, storm);
    skyUniforms.clock.value = time;
    skyUniforms.windDrift.value = 0.17 * ease(0.3, 0.8, phase);
    skyUniforms.storm.value = storm;
    skyUniforms.flash.value = flash;
    skyUniforms.aftermath.value = aftermath;
    mistUniforms.fogDensity.value = mix(NUMENOR_FOG_DENSITY, NUMENOR_STORM_FOG_DENSITY, storm);

    key.color
      .copy(warm)
      .lerp(stormLight, storm)
      .lerp(late, aftermath * 0.48);
    // Storm clouds suppress the directional sun, not the broad reflected
    // seawater/skylight; lightning remains brief and comes from the same sky.
    key.intensity = mix(2.4, 0.64, storm) + flash * 1.02 - aftermath * 0.2;
    fill.color.copy(clearBounce).lerp(stormBounce, storm);
    fill.groundColor.copy(sandBounce).lerp(stormGround, storm);
    fill.intensity = mix(0.98, 1.42, storm) + flash * 0.22;
    rim.intensity = mix(0.74, 0.49, storm) + aftermath * 0.3;

    // The three moving mist bands follow the actual western swell
    // trajectories. Their elevation is injected from the ocean sampler;
    // white-water geometry and foam belong exclusively to the sea.
    const waveCount = Math.round(wisps.length * 0.74);
    for (const [index, p] of wisps.entries()) {
      const age = fract(p.offset + time * mix(0.065, 0.1, p.speed));
      const shape = swell(0, 0.18, 0.64, 1, age);
      if (index < waveCount) {
        const train = NUMENOR_TRAINS[index % NUMENOR_TRAINS.length];
        p.z = mix(-690, 690, p.seed) + 50 * Math.sin(p.angle + age) + 56 * age;
        const front = numenorTrainFront(p.z, phase, train);
        // The light mist blows ahead of the crest, with the tallest part of
        // each wisp still near the actual sloping water surface.
        p.x = front - crestShift(front, p.z, phase) + mix(-34, 25, p.offset) + 52 * age;
        const shelter = shelterAt(p.x, p.z, phase);
        // The ridge breaks the tall whitewater curtain into lower turbulent
        // wash. Keep mist above its real sampled surface and avoid masking the city.
        p.y =
          waterHeight(p.x, p.z, phase, time) +
          7 +
          (10 + 23 * p.speed) * Math.sin(age * Math.PI) * (1 - shelter * 0.57);
        p.size = mix(65, 167, age) * mix(0.74, 1.12, p.speed) * (1 - shelter * 0.28);
        const waveLife = swell(
          train.start + 0.015,
          train.start + 0.08,
          train.end - 0.035,
          train.end + 0.05,
          phase,
        );
        p.alpha = breaking * shape * waveLife * mix(0.15, 0.3, p.seed) * (1 - shelter * 0.22);
      } else {
        // A separate low marine-mist population fades in after the land
        // disappears. No particle teleports at the storm/aftermath cut.
        p.x = mix(-750, 680, p.seed) + 150 * age;
        p.z = mix(-620, 620, p.offset) + 49 * age;
        p.y = waterHeight(p.x, p.z, phase, time) + 5 + 8 * Math.sin(age * Math.PI) + 7 * p.speed;
        p.size = mix(120, 265, age);
        p.alpha = aftermath * shape * mix(0.055, 0.13, p.speed);
      }
    }
    const distance = (p: Wisp) => (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2;
    sorted.sort((a, b) => distance(b) - distance(a));
    tintColor.copy(sprayColor).lerp(stormSpray, storm);
    let active = 0;
    for (const p of sorted) {
      if (p.alpha <= 0.004) continue;
      body.setXYZW(active, p.x, p.y, p.z, p.size);
      tint.setXYZW(active, tintColor.r, tintColor.g, tintColor.b, p.alpha);
      style.setXY(active, p.seed, (p.speed - 0.5) * 0.38);
      active++;
    }
    geometry.instanceCount = active;
    spray.visible = active > 0;
    body.needsUpdate = true;
    tint.needsUpdate = true;
    style.needsUpdate = true;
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
      mistMaterial.dispose();
      noise.dispose();
      root.clear();
    },
  };
}
