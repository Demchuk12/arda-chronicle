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
import { mordorHeight, ORODRUIN } from './environment';
import { impactDustPose, type MasonryContact } from './contact';

export const MORDOR_FOG_COLOR = 0x4e4647;
export const MORDOR_FOG_DENSITY = 0.00029;

const skyVertex = /* glsl */ `
varying vec3 direction;
void main(){
  direction=position.xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

const skyFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform float clock,eruption,ash;
uniform vec3 haze,zenith,stormBase,stormEdge,ember;
varying vec3 direction;
float deck(vec2 q){
  vec2 curl=texture2D(noiseMap,q*.74+vec2(.36,.12)).rg-.45;
  q+=curl*.24;
  return .74*texture2D(noiseMap,q).r
    +.19*texture2D(noiseMap,q*2.26+.17).g
    +.07*texture2D(noiseMap,q*4.68-.23).r;
}
void main(){
  vec3 ray=normalize(direction);
  float height=max(0.,ray.y);
  float above=smoothstep(.005,.63,height);
  // Every direction at the terrain horizon uses exactly the fog colour.
  vec3 color=mix(haze,zenith,above);
  // The open sky is a broad, lifted layer of ash clouds, not a screen overlay.
  vec2 heading=ray.xz;
  vec2 cloud=heading/(.32+height*.78)*.33+vec2(clock*.0015,-clock*.0008);
  float density=deck(cloud+vec2(.57,.42));
  float low=smoothstep(.31,.65,density);
  float shade=clamp(.57+3.2*(density-deck(cloud+vec2(.49,.38))),0.,1.);
  float thick=smoothstep(.40,.68,density);
  vec3 bank=mix(stormBase,stormEdge,shade*(1.-.76*thick));
  color=mix(color,bank,low*smoothstep(.012,.19,height)*.92);
  // An independent distant band drifts under the upper cloud masses.
  float wisps=texture2D(noiseMap,heading*vec2(.34,.42)+height*.38+vec2(.14-clock*.00065,.29)).g;
  float farBank=smoothstep(.41,.66,wisps)*smoothstep(.004,.08,height)*(1.-smoothstep(.08,.34,height));
  color=mix(color,stormBase,farBank*(.27+.24*ash));
  // Localised ember-red scattering in the direction of Orodruin, fading at the horizon.
  float toward=max(0.,dot(normalize(ray.xz+.0001),normalize(vec2(-.80,-.60))));
  float glow=pow(toward,5.)*smoothstep(.01,.08,height)*(1.-smoothstep(.19,.58,height));
  color+=ember*glow*(.07+.18*eruption)*(1.-.45*low);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

// Instanced soft density fields rather than intersecting opaque spheres. The
// particle positions are in world units, so circling the tower changes parallax.
const smokeVertex = /* glsl */ `
attribute vec4 body;
attribute vec4 tint;
attribute vec2 style;
varying vec2 edgeUV;
varying vec4 shade;
varying vec2 form;
varying float fogDepth;
void main(){
  vec4 at=modelViewMatrix*vec4(body.xyz,1.);
  float c=cos(style.y),s=sin(style.y);
  vec2 tile=mat2(c,-s,s,c)*position.xy;
  at.xy+=tile*body.w;
  edgeUV=uv*2.-1.;
  shade=tint;
  form=style;
  fogDepth=-at.z;
  gl_Position=projectionMatrix*at;
}
`;

const smokeFragment = /* glsl */ `
uniform sampler2D noiseMap;
uniform vec3 haze;
uniform float fogDensity;
varying vec2 edgeUV;
varying vec4 shade;
varying vec2 form;
varying float fogDepth;
void main(){
  vec2 p=edgeUV;
  float seed=form.x;
  vec2 warp=texture2D(noiseMap,p*.13+vec2(seed,seed*.73)).rg-.45;
  float billow=texture2D(noiseMap,p*.23+warp*.30+vec2(seed*.49,seed)).r;
  float wisp=texture2D(noiseMap,p*.63+warp*.20+vec2(seed*.86,.17)).g;
  float radial=length(p*(vec2(1.,1.06))+warp*.34);
  float edge=1.-smoothstep(.30,1.,radial);
  float interior=smoothstep(.25,.69,billow*.77+wisp*.23);
  float alpha=shade.a*edge*(.26+.74*interior);
  if(alpha<.007) discard;
  // The lower, denser side of each billow is in shadow; its broken edges
  // catch cool skylight. Only the base colour is warm from nearby lava.
  vec3 color=shade.rgb*(.62+.35*interior+.18*smoothstep(-.4,.7,p.y));
  float fog=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
  gl_FragColor=vec4(mix(color,haze,fog),alpha*(1.-fog*.45));
  #include <colorspace_fragment>
}
`;

const sparkVertex = /* glsl */ `
attribute float intensity;
attribute float radius;
varying float burn;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(radius*410./max(1.,-p.z),.8,3.8);
  burn=intensity;
}
`;
const sparkFragment = /* glsl */ `
varying float burn;
void main(){
  float shape=1.-smoothstep(.14,.48,length(gl_PointCoord-.5));
  if(shape*burn<.01) discard;
  gl_FragColor=vec4(vec3(.86,.26,.055),shape*burn);
  #include <colorspace_fragment>
}
`;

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
// Sample the authoritative crater rim. The cone's quoted height is relative
// to the ash plain, not the local-stage y=0 fortress footing.
const ventY =
  Math.max(
    ...Array.from({ length: 12 }, (_, i) =>
      mordorHeight(
        ORODRUIN.x + 47 * Math.cos((i * TAU) / 12),
        ORODRUIN.z + 47 * Math.sin((i * TAU) / 12),
      ),
    ),
  ) - 12;

interface Particle {
  seed: number;
  angle: number;
  life: number;
  drift: number;
  spin: number;
  x: number;
  y: number;
  z: number;
  size: number;
  opacity: number;
  color: Color;
}

function particles(count: number, seed: number): Particle[] {
  let n = seed;
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    seed: random(),
    angle: random() * TAU,
    life: random(),
    drift: random(),
    spin: random() * 2 - 1,
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    opacity: 0,
    color: new Color(),
  }));
}

function batch(
  root: Group,
  name: string,
  count: number,
  seed: number,
  noiseMap: DataTexture,
  renderOrder: number,
) {
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));
  geometry.instanceCount = count;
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
  const material = new ShaderMaterial({
    vertexShader: smokeVertex,
    fragmentShader: smokeFragment,
    uniforms: {
      noiseMap: { value: noiseMap },
      haze: { value: new Color(MORDOR_FOG_COLOR) },
      fogDensity: { value: MORDOR_FOG_DENSITY },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = renderOrder;
  root.add(mesh);
  const items = particles(count, seed);
  const ordered = [...items];
  function upload(camera: Vector3, time: number) {
    // The small instance list is sorted by actual distance, avoiding hard
    // intersecting transparent layers as the camera circles the scene.
    const distance = (p: Particle) =>
      (p.x - camera.x) ** 2 + (p.y - camera.y) ** 2 + (p.z - camera.z) ** 2;
    ordered.sort((a, b) => distance(b) - distance(a));
    let drawn = 0;
    for (const p of ordered) {
      if (p.opacity <= 0.004) continue;
      body.setXYZW(drawn, p.x, p.y, p.z, p.size);
      tint.setXYZW(drawn, p.color.r, p.color.g, p.color.b, p.opacity);
      style.setXY(drawn, p.seed, p.angle + p.spin * time * 0.075);
      drawn++;
    }
    body.needsUpdate = true;
    tint.needsUpdate = true;
    style.needsUpdate = true;
    geometry.instanceCount = drawn;
    mesh.visible = drawn > 0;
  }
  return {
    items,
    upload,
    dispose: () => {
      mesh.removeFromParent();
      material.dispose();
      geometry.dispose();
      plane.dispose();
    },
  };
}

/**
 * Atmosphere for the original, local-scale Mordor reconstruction. All
 * positions and sizes are metre-like scene units, and phase drives the
 * destructive weather. No external textures or video.
 */
export function createMordorAtmosphere(
  compact: boolean,
  contacts: readonly MasonryContact[],
): {
  root: Group;
  update(phase: number, time: number, camera?: PerspectiveCamera): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Local Mordor atmosphere';
  const haze = new Color(MORDOR_FOG_COLOR);
  const noiseMap = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize);
  noiseMap.wrapS = noiseMap.wrapT = RepeatWrapping;
  noiseMap.minFilter = LinearMipmapLinearFilter;
  noiseMap.magFilter = LinearFilter;
  noiseMap.generateMipmaps = true;
  noiseMap.needsUpdate = true;
  const skyUniforms = {
    noiseMap: { value: noiseMap },
    clock: { value: 0 },
    eruption: { value: 0 },
    ash: { value: 0 },
    haze: { value: haze },
    zenith: { value: new Color(0x1c2430) },
    stormBase: { value: new Color(0x181b24) },
    stormEdge: { value: new Color(0x776b65) },
    ember: { value: new Color(0xd16937) },
  };
  const skyGeometry = new SphereGeometry(4800, compact ? 24 : 36, compact ? 14 : 20);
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
  sky.name = 'World-oriented ash cloud dome';
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  root.add(sky);

  // Warm lateral key light separates dark masonry from the smoke. Cooler
  // sky bounce keeps unlit sides readable, rather than a uniformly black ruin.
  const fill = new HemisphereLight(0xb8c6d2, 0x776052, 1.4);
  const key = new DirectionalLight(0xe6d4c0, 2.18);
  key.position.set(-850, 560, 900);
  key.target.position.set(0, 80, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
  key.shadow.camera.left = -700;
  key.shadow.camera.right = 700;
  key.shadow.camera.top = 700;
  key.shadow.camera.bottom = -700;
  key.shadow.camera.near = 100;
  key.shadow.camera.far = 2500;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 1.4;
  const rim = new DirectionalLight(0xa9bdd5, 1.08);
  rim.position.set(1050, 580, 300);
  const fire = new PointLight(0xff874e, 34000, 620, 2);
  fire.position.set(ORODRUIN.x, ventY + 35, ORODRUIN.z);
  root.add(fill, key, key.target, rim, fire);

  const volcano = batch(root, 'Orodruin plume', compact ? 19 : 32, 7741, noiseMap, 1);
  const rubble = batch(root, 'Masonry fall dust', compact ? 17 : 30, 1277, noiseMap, 2);
  const impact = batch(root, 'Footing impact dust', compact ? 32 : 54, 4207, noiseMap, 3);
  const eye = new Vector3(550, 240, 660);
  const soot = new Color(0x24232a);
  const ashGray = new Color(0x514c50);
  const hotSmoke = new Color(0x543a2f);
  const stoneDust = new Color(0x807467);
  const powder = new Color(0xa09588);
  // Distribute the bounded billboard list across the actual masonry contacts
  // in time rather than letting the whole cloud begin in an arbitrary ring.
  const contactSectors = Array.from({ length: 4 }, (_, sector) =>
    contacts.filter(({ ground: [x, z] }) => (x < 0 ? 1 : 0) + (z < 0 ? 2 : 0) === sector),
  );
  const contactAt = (index: number, count: number, seed: number) => {
    const sector = contactSectors[index % 4];
    const pool = sector.length ? sector : contacts;
    const t = (Math.floor(index / 4) + seed * 0.9) / Math.ceil(count / 4);
    return pool[Math.min(pool.length - 1, Math.floor(t * pool.length))];
  };

  const sparkItems = particles(compact ? 20 : 34, 2081);
  const sparkGeo = new BufferGeometry();
  const sparkPosition = new BufferAttribute(new Float32Array(sparkItems.length * 3), 3).setUsage(
    DynamicDrawUsage,
  );
  const intensity = new BufferAttribute(new Float32Array(sparkItems.length), 1).setUsage(
    DynamicDrawUsage,
  );
  const radius = new BufferAttribute(new Float32Array(sparkItems.length), 1);
  sparkGeo.setAttribute('position', sparkPosition);
  sparkGeo.setAttribute('intensity', intensity);
  sparkGeo.setAttribute('radius', radius);
  sparkItems.forEach((p, i) => radius.setX(i, mix(1.0, 3.0, p.drift)));
  const sparkMat = new ShaderMaterial({
    vertexShader: sparkVertex,
    fragmentShader: sparkFragment,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sparks = new Points(sparkGeo, sparkMat);
  sparks.renderOrder = 4;
  sparks.frustumCulled = false;
  root.add(sparks);

  function update(phase: number, time: number, camera?: PerspectiveCamera) {
    if (camera) camera.getWorldPosition(eye);
    sky.position.copy(eye);
    skyUniforms.clock.value = time;
    const erupt = swell(0.28, 0.4, 0.62, 0.78, phase);
    const collapse = swell(0.36, 0.46, 0.67, 0.79, phase);
    const fallout = ease(0.61, 0.75, phase);
    skyUniforms.eruption.value = erupt;
    skyUniforms.ash.value = fallout;
    // Ash attenuates the pale lateral daylight, while the localized vent
    // and cool sky remain legible. Do not flood the whole scene orange.
    key.intensity = 2.18 - 0.42 * collapse + 0.29 * fallout;
    fill.intensity = 1.4 + 0.18 * fallout;
    rim.intensity = 1.12 - 0.1 * collapse;
    fire.intensity =
      (34000 + 42000 * erupt) * (0.94 + 0.06 * Math.sin(time * 3.2 + Math.sin(time * 1.3)));

    // Orodruin: the crater emits a narrow rising column which expands into
    // soft billows and drifts away from Barad-dûr, leaving separate silhouettes.
    for (const [i, p] of volcano.items.entries()) {
      // A few small constantly renewing billows connect the turbulent
      // column to the actual vent instead of floating above the summit.
      const anchored = i < 3;
      const age = anchored
        ? 0.014 + i * 0.045 + 0.008 * Math.sin(time * 1.9 + p.angle)
        : fract(p.life + time * (0.045 + 0.025 * erupt));
      const edge = anchored ? 0.77 : swell(0, 0.08, 0.75, 1, age);
      const spread = 12 + age * (65 + 48 * erupt);
      const gust = Math.sin(time * 0.65 + p.seed * TAU) * (4 + 20 * age);
      p.x = ORODRUIN.x - (138 + 45 * erupt) * age ** 1.6 + Math.cos(p.angle) * spread + gust;
      p.y = ventY + (390 + 215 * erupt) * age + 19 * Math.sin(p.angle + 6 * age);
      p.z = ORODRUIN.z - 180 * age ** 1.42 + Math.sin(p.angle) * spread;
      p.size = mix(76, 253 + 43 * erupt, age) * mix(0.83, 1.22, p.drift);
      p.opacity = edge * mix(0.39, 0.68, erupt) * (1 - 0.31 * age);
      p.color
        .copy(soot)
        .lerp(ashGray, age * 0.67)
        .lerp(hotSmoke, (1 - age) * erupt * 0.33);
    }
    volcano.upload(eye, time);

    // Follow the actual fracture sources down to their landing points.
    // The tower supplies a deterministic event list; no simulated frame
    // history, so pause, seek and renderer recovery stay in sync.
    for (const [i, p] of rubble.items.entries()) {
      const contact = contactAt(i, rubble.items.length, p.seed);
      if (!contact) {
        p.opacity = 0;
        continue;
      }
      const birth = contact.release;
      const duration = Math.max(0.055, contact.impact - birth + 0.025);
      const age = clamp((phase - birth) / duration);
      const pulse = swell(0, 0.06, 0.65, 1, age) * +(phase >= birth);
      const [sx, sy, sz] = contact.source;
      const [gx, gz] = contact.ground;
      const spread = mix(7, 63, age) * mix(0.72, 1.25, p.drift);
      p.x = mix(sx, gx, age) + Math.cos(p.angle) * spread + 14 * age;
      p.z = mix(sz, gz, age) + Math.sin(p.angle) * spread - 12 * age;
      p.size = mix(24 + contact.size * 0.48, 116, age) * mix(0.74, 1.2, p.seed);
      const floor = mordorHeight(p.x, p.z);
      p.y = Math.max(floor + p.size * 0.13, mix(sy, mordorHeight(gx, gz) + 12, age * age));
      p.opacity = pulse * mix(0.27, 0.49, p.seed);
      p.color.copy(stoneDust).lerp(powder, 0.12 + age * 0.52);
    }
    rubble.upload(eye, time);

    // Powder hugs the mapped footing, falls down its eroded buttresses
    // and then spreads across the lower ash plain. Every cloud starts at
    // impact, with a bias along the outward collapse direction.
    for (const [i, p] of impact.items.entries()) {
      const contact = contactAt(i, impact.items.length, p.life);
      if (!contact) {
        p.opacity = 0;
        continue;
      }
      const outward = Math.atan2(contact.ground[1], contact.ground[0]);
      const pose = impactDustPose(
        contact,
        phase,
        outward + Math.sin(p.angle) * 1.1,
        p.seed,
        p.drift,
        mordorHeight,
      );
      p.x = pose.x;
      p.y = pose.y;
      p.z = pose.z;
      p.size = pose.size;
      p.opacity = pose.opacity;
      p.color.copy(stoneDust).lerp(powder, 0.28 + 0.38 * pose.age);
    }
    impact.upload(eye, time);

    // Sparse pinpricks above the crater rim. Small, fading and local; never
    // a uniform screen of glowing particles.
    let active = false;
    for (let i = 0; i < sparkItems.length; i++) {
      const p = sparkItems[i];
      const age = fract(p.life + time * mix(0.23, 0.38, p.drift));
      const spread = mix(9, 75, age);
      sparkPosition.setXYZ(
        i,
        ORODRUIN.x + Math.cos(p.angle) * spread - 23 * age,
        ventY + (100 + 65 * p.seed) * Math.sin(age * Math.PI * 0.72),
        ORODRUIN.z + Math.sin(p.angle) * spread - 36 * age,
      );
      const alpha =
        erupt *
        swell(0, 0.11, 0.4, 1, age) *
        mix(0.12, 0.63, p.seed) *
        (0.84 + 0.16 * Math.sin(time * 5 + p.angle));
      intensity.setX(i, alpha);
      active ||= alpha > 0.02;
    }
    sparkPosition.needsUpdate = true;
    intensity.needsUpdate = true;
    sparks.visible = active;
  }

  update(0.2, 0);
  return {
    root,
    update,
    dispose() {
      volcano.dispose();
      rubble.dispose();
      impact.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      skyGeometry.dispose();
      skyMaterial.dispose();
      noiseMap.dispose();
      key.shadow.dispose();
      root.clear();
    },
  };
}
