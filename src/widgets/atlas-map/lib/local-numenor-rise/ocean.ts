import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from 'three';
import { terrainNoise, terrainNoiseSize } from '../terrain-noise';
import { cinematicWaterGLSL, createCinematicWaterTexture } from '../cinematic-water-material';
import { bathymetryGLSL, createBathymetry } from '../local-numenor/bathymetry';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rings = [
  { start: 0.28, end: 0.65, from: 100, to: 1080, amp: 8, width: 81 },
  { start: 0.39, end: 0.75, from: 210, to: 1190, amp: 5.3, width: 69 },
  { start: 0.49, end: 0.84, from: 360, to: 1320, amp: 3.3, width: 54 },
] as const;

function ringHeight(r: number, theta: number, phase: number, ring: (typeof rings)[number]) {
  const center =
    ring.from +
    (ring.to - ring.from) * smooth(ring.start, ring.end, phase) +
    58 * Math.cos(theta * 5 + 0.65) +
    26 * Math.sin(theta * 3 + 0.6) +
    22 * Math.cos(theta * 2 - 1.7);
  const q = (r - center) / ring.width;
  const life =
    smooth(ring.start, ring.start + 0.08, phase) *
    (1 - 0.84 * smooth(ring.end - 0.055, ring.end + 0.06, phase));
  const reach = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(theta * 4 + ring.start * 21));
  return ring.amp * life * reach * (Math.exp(-q * q) - 0.3 * Math.exp(-((q - 1.05) ** 2)));
}

/**
 * The emergence forces a transient mound of water above the actual shallow
 * seabed. Its magnitude follows the vertical speed of the raised rock,
 * returning to zero before the first land and after the island settles.
 */
export function emergenceSpeed(phase: number, offset: (phase: number) => number) {
  const velocity = (offset(phase + 0.001) - offset(phase - 0.001)) / 0.002;
  return clamp(velocity / 920);
}

export function emergencePush(ground: number, speed: number) {
  return 8 * speed * smooth(-52, -11, ground) * (1 - smooth(-2, 18, ground));
}

/** A small disturbance spreading away from the newly exposed island; a
 * different motion signature from the Downfall's incoming storm waves. */
export function riseWaterHeight(
  x: number,
  z: number,
  phase: number,
  time: number,
  ground = -225,
  uplift = 0,
) {
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const main = rings.reduce((y, ring) => y + ringHeight(r, theta, phase, ring), 0);
  const detail =
    (1 - smooth(1050, 2500, r)) *
    (0.7 + 0.55 * smooth(0.32, 0.49, phase) * (1 - smooth(0.61, 0.78, phase)));
  return (
    main +
    emergencePush(ground, uplift) +
    detail *
      (Math.sin(x * 0.038 + z * 0.034 - time * 1.4) +
        0.6 * Math.sin(x * 0.024 - z * 0.048 + time * 1.8))
  );
}

function waterGeometry(compact: boolean) {
  const inner = compact ? 62 : 100;
  const outer = compact ? 14 : 22;
  const axis: number[] = [];
  for (let i = outer; i > 0; i--) axis.push(-1050 - 12500 * (i / outer) ** 2);
  for (let i = 0; i <= 2 * inner; i++) axis.push(-1050 + (2100 * i) / (2 * inner));
  for (let i = 1; i <= outer; i++) axis.push(1050 + 12500 * (i / outer) ** 2);
  const n = axis.length;
  const position = new Float32Array(n * n * 3);
  const index = new Uint32Array((n - 1) * (n - 1) * 6);
  let v = 0;
  for (const z of axis)
    for (const x of axis) {
      position[v++] = x;
      position[v++] = 0;
      position[v++] = z;
    }
  let j = 0;
  for (let row = 0; row < n - 1; row++)
    for (let col = 0; col < n - 1; col++) {
      const a = row * n + col;
      index[j++] = a;
      index[j++] = a + n;
      index[j++] = a + 1;
      index[j++] = a + 1;
      index[j++] = a + n;
      index[j++] = a + n + 1;
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(position, 3));
  geo.setIndex(new BufferAttribute(index, 1));
  return geo;
}
const f = (x: number) => x.toFixed(4);
const ringCode = rings
  .map(
    (r) =>
      `total+=wave(rad,theta,${f(r.start)},${f(r.end)},${f(r.from)},${f(r.to)},${f(r.amp)},${f(r.width)});`,
  )
  .join('\n');
const vertex = /* glsl */ `
  uniform float phase,clock,offset,uplift;
  uniform sampler2D shoreMap;
  varying vec3 waterPosition,waterNormal;
  varying float crest,displaced;
  #include <fog_pars_vertex>
  ${bathymetryGLSL}
  vec2 bell(float q){float v=exp(-q*q);return vec2(v,-2.*q*v);}
  vec4 wave(float r,float theta,float start,float end,float from,float to,float amp,float width){
    float c=mix(from,to,smoothstep(start,end,phase))+58.*cos(theta*5.+.65)+26.*sin(theta*3.+.6)+22.*cos(theta*2.-1.7);
    float q=(r-c)/width;
    float life=amp*smoothstep(start,start+.08,phase)*(1.-.84*smoothstep(end-.055,end+.06,phase));
    float a=life*(.8+.2*sin(theta*4.+start*21.));
    vec2 top=bell(q),trough=bell(q-1.05);
    float center=q/.44;
    float profile=top.x-.3*trough.x;
    float radial=a*(top.y-.3*trough.y)/width;
    float turn=-290.*sin(theta*5.+.65)+78.*cos(theta*3.+.6)-44.*sin(theta*2.-1.7);
    float angular=life*.8*cos(theta*4.+start*21.)*profile-radial*turn;
    return vec4(a*profile,radial,angular,a/8.*exp(-center*center));
  }
  void main(){
    vec2 p=position.xz;
    float rad=length(p);
    float theta=atan(p.y,p.x);
    vec4 total=vec4(0.);
    ${ringCode}
    float detail=(1.-smoothstep(1050.,2500.,rad))*(.7+.55*smoothstep(.32,.49,phase)*(1.-smoothstep(.61,.78,phase)));
    float u=dot(p,vec2(.038,.034))-clock*1.4,v=dot(p,vec2(.024,-.048))+clock*1.8;
    vec3 bed=bedAt(p,offset,-225.);
    float shorelinePush=smoothstep(-52.,-11.,bed.x)*(1.-smoothstep(-2.,18.,bed.x));
    float pushSlope=slopeEase(-52.,-11.,bed.x)*(1.-smoothstep(-2.,18.,bed.x))-
      smoothstep(-52.,-11.,bed.x)*slopeEase(-2.,18.,bed.x);
    float y=total.x+8.*uplift*shorelinePush+detail*(sin(u)+.6*sin(v));
    vec2 outward=p/max(rad,1.);
    vec2 around=vec2(-outward.y,outward.x)/max(rad,10.);
    vec2 grad=outward*total.y+around*total.z+bed.yz*pushSlope*8.*uplift+
      detail*(vec2(.038,.034)*cos(u)+.6*vec2(.024,-.048)*cos(v));
    vec3 moved=vec3(p.x,y,p.y);
    waterPosition=(modelMatrix*vec4(moved,1.)).xyz;
    waterNormal=normalize(vec3(-grad.x,1.,-grad.y));
    crest=clamp(total.w,0.,1.);
    displaced=uplift*shorelinePush;
    vec4 mvPosition=modelViewMatrix*vec4(moved,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D shoreMap,noiseMap;
  uniform float phase,clock,offset,uplift;
  uniform vec3 deepWater,blueWater,shallowWater,skyReflection,upperReflection,sunColor,foamColor;
  varying vec3 waterPosition,waterNormal;
  varying float crest,displaced;
  #include <fog_pars_fragment>
  ${bathymetryGLSL}
  ${cinematicWaterGLSL}
  void main(){
    vec2 p=waterPosition.xz;
    vec3 V=normalize(cameraPosition-waterPosition);
    float dist=length(cameraPosition-waterPosition);
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    vec2 drift=vec2(-clock*.008,clock*.004);
    vec2 q=p*.007+drift;
    vec2 n=texture2D(noiseMap,q).rg;
    vec3 n2=texture2D(noiseMap,q*3.2+vec2(.21,-clock*.006)).rgb;
    vec2 surfaceUV=waterFaceUV(waterPosition,waterNormal);
    float keep=max(max(crest,displaced),1.-smoothstep(1050.,3400.,dist));
    vec3 base=normalize(mix(vec3(0.,1.,0.),waterNormal,keep));
    vec3 N=waterNormalDetail(base,waterWindSlope(surfaceUV,clock,.18+.24*uplift,footprint));
    float fresnel=waterFresnel(N,V);
    float inside=1.-smoothstep(720.,800.,max(abs(p.x),abs(p.y)));
    vec3 bed=bedAt(p,offset,-225.);
    float ground=bed.x;
    float depth=waterPosition.y-ground;
    vec3 visibleShoal=inside*waterTransmission(depth);
    vec3 sea=mix(deepWater,blueWater,.54+.20*n.r);
    sea=mix(sea,shallowWater*(.88+.20*n2.r),visibleShoal*.88);
    // Suspended material from newly exposed seabed dissipates seaward.
    float silt=displaced*(1.-smoothstep(8.,49.,depth));
    sea=mix(sea,vec3(.17,.26,.21),silt*.34);
    // The low dawn reflection shares the sky's actual direction and a
    // layered cloud field, so it varies with the moving surface normal.
    vec3 sun=normalize(vec3(-.74,.24,-.63)),R=reflect(-V,N);
    float clear=smoothstep(.42,.72,phase);
    float glow=pow(max(dot(R,sun),0.),13.);
    float cloud=texture2D(noiseMap,R.xz/(.29+max(0.,R.y))*.28+drift*.45).r;
    vec3 reflected=mix(skyReflection,upperReflection,smoothstep(.02,.84,R.y)*(.45+.55*clear));
    reflected=mix(reflected,skyReflection*1.14,smoothstep(.36,.70,cloud)*.60);
    reflected+=sunColor*glow*(.10+.15*clear);
    reflected=mix(reflected,skyReflection,smoothstep(2300.,6600.,dist)*.63);
    vec3 color=mix(sea,reflected,fresnel*.94);
    float rough=.19+.045*uplift+.095*smoothstep(2.,15.,footprint);
    color+=sunColor*waterSunSpec(N,V,sun,rough)*(.33+.43*clear)*(.54+.46*n2.b);
    color*=.88+.20*max(0.,dot(N,sun));
    float mottled=smoothstep(.39,.79,.85*texture2D(noiseMap,p*.024+drift).r+.44*n2.r);
    float edge=inside*(1.-smoothstep(.8,5.2,depth))*smoothstep(-1.,.7,depth);
    // Seaward jets peel away from the moving shoreline as water is pushed
    // off the rock. Texture streaks align with downhill drainage rather
    // than with an arbitrary fixed ring or camera-facing sprite.
    vec2 radial=normalize(p+vec2(.01,0.));
    vec2 direction=normalize(radial*.28-bed.yz+vec2(.001,0.));
    // Stable outward coordinates keep the foam attached to the moving
    // shoreline without rotating world coordinates on a rough gradient.
    vec2 advected=surfaceUV-clock*9.*direction-bed.yz*15.;
    vec2 fold=texture2D(noiseMap,p*.011+drift).rg-.44;
    float jets=texture2D(noiseMap,advected*.026+fold*.4).g;
    vec2 bubbles=waterFoamCells((advected+fold*16.)*vec2(.025,.037));
    float broken=smoothstep(.36,.67,jets)*(.22+.50*mottled+.28*bubbles.x);
    float surge=displaced*(1.-smoothstep(13.,38.,depth))*(.08+.92*broken);
    float foam=edge*(.12+.34*mottled+.30*bubbles.x);
    float radialSpill=smoothstep(.30,.9,crest)*(.13+.52*mottled+.35*bubbles.x)*uplift;
    foam=max(foam,surge*.64+radialSpill*.27);
    // Lace-like whitewater with dark water gaps at the outlets and shoals.
    color=mix(color,foamColor*(.58+.25*mottled+.22*bubbles.y),clamp(foam,0.,.82));
    // Edge of the actual mesh is beyond the camera's far plane. Gradual far
    // haze connects the sea to the atmospheric horizon, not a square cut.
    color=mix(color,skyReflection,.25*smoothstep(4500.,12000.,dist));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function createRiseOcean(
  compact: boolean,
  height: (x: number, z: number) => number,
  offset: (phase: number) => number,
) {
  const root = new Group();
  root.name = 'Shallow dawn sea and outward emergence ripples';
  const geometry = waterGeometry(compact);
  const bathymetry = createBathymetry(compact, height);
  const shoreMap = bathymetry.texture;
  const noiseMap = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize, RGBAFormat);
  noiseMap.colorSpace = NoColorSpace;
  noiseMap.wrapS = noiseMap.wrapT = RepeatWrapping;
  noiseMap.minFilter = LinearMipmapLinearFilter;
  noiseMap.magFilter = LinearFilter;
  noiseMap.generateMipmaps = true;
  noiseMap.needsUpdate = true;
  const waterDetailMap = createCinematicWaterTexture();
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    waterDetailMap: { value: waterDetailMap },
    shoreMap: { value: shoreMap },
    noiseMap: { value: noiseMap },
    phase: { value: 0 },
    clock: { value: 0 },
    offset: { value: offset(0) },
    uplift: { value: 0 },
    deepWater: { value: new Color(0x254b5a) },
    blueWater: { value: new Color(0x3d6978) },
    shallowWater: { value: new Color(0x56948d) },
    skyReflection: { value: new Color(0xa5bac3) },
    upperReflection: { value: new Color(0x658faf) },
    sunColor: { value: new Color(0xffdba2) },
    foamColor: { value: new Color(0xe3e5cf) },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    fog: true,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  root.add(mesh);
  let disposed = false;
  // Reuse the phase-dependent uplift for hundreds of spray/outlet samples
  // during one local frame. The sampler still supports arbitrary seeks.
  let sampledPhase = Number.NaN;
  let sampledOffset = 0;
  let sampledSpeed = 0;
  function samplePhase(phase: number) {
    if (sampledPhase === phase) return;
    sampledPhase = phase;
    sampledOffset = offset(phase);
    sampledSpeed = emergenceSpeed(phase, offset);
  }
  return {
    root,
    surfaceHeight(x: number, z: number, phase: number, time: number) {
      samplePhase(phase);
      return riseWaterHeight(
        x,
        z,
        phase,
        time,
        bathymetry.groundAt(x, z, sampledOffset, -225),
        sampledSpeed,
      );
    },
    update(phase: number, time: number) {
      if (disposed) return;
      uniforms.phase.value = phase;
      uniforms.clock.value = time;
      samplePhase(phase);
      uniforms.offset.value = sampledOffset;
      uniforms.uplift.value = sampledSpeed;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.clear();
      geometry.dispose();
      material.dispose();
      shoreMap.dispose();
      noiseMap.dispose();
      waterDetailMap.dispose();
    },
  };
}
