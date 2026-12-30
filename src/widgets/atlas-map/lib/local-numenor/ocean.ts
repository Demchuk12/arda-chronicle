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
  UnsignedByteType,
} from 'three';
import { terrainNoise, terrainNoiseSize } from '../terrain-noise';
import { cinematicWaterGLSL, createCinematicWaterTexture } from '../cinematic-water-material';
import {
  bathymetryGLSL,
  createBathymetry,
  ridgeBathymetryGLSL,
  ridgeShelter,
  shoalCoupling,
} from './bathymetry';

/** Original reconstruction in local scene units, not claimed wave dimensions.
 * Three west-to-east swells reach the shore in sequence. The leading face is
 * much steeper than the trailing swell, rather than a flat rising water plane. */
export const NUMENOR_TRAINS = [
  { start: 0.27, end: 0.65, from: -1160, to: 1150, height: 61, width: 142, bend: 0.84 },
  { start: 0.34, end: 0.74, from: -1230, to: 1020, height: 45, width: 117, bend: 2.6 },
  { start: 0.4, end: 0.81, from: -1320, to: 1050, height: 29, width: 96, bend: 4.4 },
] as const;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const square = (x: number) => x * x;
/** A bounded lee delay and loss, shared exactly by CPU buoyancy and GLSL. */
const RIDGE_DELAY = 64;
const RIDGE_LOSS = 0.66;

/** The three broad travelling swells have unequal curling sections along each
 * front. Mist uses these same locations, and vessels use the same height. */
export function numenorTrainFront(
  z: number,
  phase: number,
  train: (typeof NUMENOR_TRAINS)[number],
) {
  const travel = smooth(train.start, train.end, phase),
    b = train.bend;
  return (
    train.from +
    (train.to - train.from) * travel +
    42 * Math.sin(z * 0.006 + b) +
    18 * Math.sin(z * 0.018 - b) +
    10 * Math.sin(z * 0.038 + b * 1.7 + 0.4 * Math.sin(z * 0.011)) +
    3 * Math.cos(z * 0.073 - b * 0.8)
  );
}
export function numenorTrainAmplitude(z: number, train: (typeof NUMENOR_TRAINS)[number]) {
  const b = train.bend;
  return (
    0.94 +
    0.12 * Math.sin(z * 0.0053 + b) +
    0.075 * Math.cos(z * 0.0147 - b * 1.6) +
    0.026 * Math.sin(z * 0.041 + b * 0.9)
  );
}
function trainWidth(z: number, train: (typeof NUMENOR_TRAINS)[number]) {
  return (
    train.width *
    (1 + 0.11 * Math.sin(z * 0.012 + train.bend) + 0.055 * Math.cos(z * 0.027 - train.bend * 1.1))
  );
}
function trainHeight(x: number, z: number, phase: number, train: (typeof NUMENOR_TRAINS)[number]) {
  const front = numenorTrainFront(z, phase, train);
  const delta = (x - front) / trainWidth(z, train);
  const gain = smooth(train.start, train.start + 0.065, phase);
  const decay = 1 - 0.72 * smooth(train.end - 0.045, train.end + 0.055, phase);
  const reach = 1 - smooth(1250, 3300, Math.abs(z)),
    width = delta > 0 ? 0.36 : 1.12;
  return (
    train.height *
    gain *
    decay *
    reach *
    numenorTrainAmplitude(z, train) *
    (Math.exp(-square(delta / width)) - 0.17 * Math.exp(-square((delta - 0.63) / 0.38)))
  );
}

/** CPU equivalent of the shader; also used for vessels. No frame-dependent randomness. */
export function numenorWaterHeight(
  x: number,
  z: number,
  phase: number,
  time: number,
  ground = -180,
  upstream = ground,
) {
  const storm = smooth(0.3, 0.44, phase) * (1 - 0.57 * smooth(0.72, 0.8, phase));
  const shoal = shoalCoupling(ground);
  const shelter = ridgeShelter(ground, upstream);
  const swell =
    NUMENOR_TRAINS.reduce(
      (y, train) => y + trainHeight(x + 48 * shoal + RIDGE_DELAY * shelter, z, phase, train),
      0,
    ) *
    (1 + 0.22 * shoal) *
    (1 - RIDGE_LOSS * shelter);
  const detail = 1 - smooth(1000, 2450, Math.hypot(x, z));
  return (
    swell +
    detail *
      ((0.58 + 1.24 * storm) *
        (Math.sin(x * 0.047 + z * 0.029 - time * 1.72 + 0.8 * Math.sin(z * 0.019)) +
          0.55 * Math.sin(x * 0.017 - z * 0.063 + time * 2.18 + 0.9 * Math.cos(x * 0.016))) +
        (0.19 + 0.46 * storm) * Math.sin(x * 0.1 + z * 0.087 - time * 3.12))
  );
}

/** Inner high-resolution sea, wide outer ocean. Rings share edges and use one
 * indexed mesh, avoiding either a visible seam or excessive horizon geometry. */
function oceanGeometry(compact: boolean) {
  const inner = compact ? 66 : 112;
  const outer = compact ? 15 : 24;
  const axis: number[] = [];
  for (let i = outer; i > 0; i--) axis.push(-1040 - 10000 * (i / outer) ** 2);
  for (let i = 0; i <= 2 * inner; i++) axis.push(-1040 + (2080 * i) / (2 * inner));
  for (let i = 1; i <= outer; i++) axis.push(1040 + 10000 * (i / outer) ** 2);
  const count = axis.length;
  const pos = new Float32Array(count * count * 3);
  const idx = new Uint32Array((count - 1) * (count - 1) * 6);
  let v = 0;
  for (const z of axis)
    for (const x of axis) {
      pos[v++] = x;
      pos[v++] = 0;
      pos[v++] = z;
    }
  let i = 0;
  for (let row = 0; row < count - 1; row++)
    for (let col = 0; col < count - 1; col++) {
      const a = row * count + col;
      idx[i++] = a;
      idx[i++] = a + count;
      idx[i++] = a + 1;
      idx[i++] = a + 1;
      idx[i++] = a + count;
      idx[i++] = a + count + 1;
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setIndex(new BufferAttribute(idx, 1));
  return geo;
}

const f = (value: number) => value.toFixed(4);
const trainCode = NUMENOR_TRAINS.map(
  (t) =>
    `s += swell(refracted,${f(t.start)},${f(t.end)},${f(t.from)},${f(t.to)},${f(t.height)},${f(t.width)},${f(t.bend)},waterWake);`,
).join('\n');
const oceanVertex = /* glsl */ `
  uniform float phase,clock,storm,subsidence;
  uniform sampler2D shoreMap;
  varying vec3 seaPosition, seaNormal;
  varying float crestStrength,wakeStrength,brokenWake;
  #include <fog_pars_vertex>
  ${bathymetryGLSL}
  ${ridgeBathymetryGLSL}
  // Each smooth Gaussian has an analytic derivative; no finite-difference
  // texture lookups or duplicated geometric evaluation on compact devices.
  vec2 bell(float q){float v=exp(-q*q);return vec2(v,-2.*q*v);}
  // Height, dY/dX, dY/dZ, normalized crest intensity.
  vec4 swell(vec2 p,float begin,float end,float from,float to,float amp,float width,float bend,inout float wake){
    float travel=smoothstep(begin,end,phase),z=p.y;
    float curve=z*.038+bend*1.7+.4*sin(z*.011);
    float front=mix(from,to,travel)+42.*sin(z*.006+bend)+18.*sin(z*.018-bend)
      +10.*sin(curve)+3.*cos(z*.073-bend*.8);
    float dz=42.*.006*cos(z*.006+bend)+18.*.018*cos(z*.018-bend)
      +10.*cos(curve)*(.038+.4*.011*cos(z*.011))-3.*.073*sin(z*.073-bend*.8);
    float localWidth=width*(1.+.11*sin(z*.012+bend)+.055*cos(z*.027-bend*1.1));
    float dwidth=width*(.11*.012*cos(z*.012+bend)-.055*.027*sin(z*.027-bend*1.1));
    float q=(p.x-front)/localWidth;
    float w=q>0.?.36:1.12;
    vec2 top=bell(q/w), trough=bell((q-.63)/.38);
    float reach=1.-smoothstep(1250.,3300.,abs(z));
    float gain=amp*smoothstep(begin,begin+.065,phase)*(1.-.72*smoothstep(end-.045,end+.055,phase));
    float modulate=.94+.12*sin(z*.0053+bend)+.075*cos(z*.0147-bend*1.6)+.026*sin(z*.041+bend*.9);
    float modSlope=.12*.0053*cos(z*.0053+bend)-.075*.0147*sin(z*.0147-bend*1.6)+.026*.041*cos(z*.041+bend*.9);
    float a=gain*reach*modulate, profile=top.x-.17*trough.x;
    float y=a*profile;
    float du=a*(top.y/w-.17*trough.y/.38);
    float d=du/localWidth;
    float zGradient=du*(-dz-q*dwidth)/localWidth+
      gain*(reach*modSlope-modulate*slopeEase(1250.,3300.,abs(z))*sign(z))*profile;
    float c=(q+.035)/.11;
    float crest=(a/61.)*exp(-c*c);
    float tail=(q+.55)/.88;
    wake+=(a/61.)*exp(-tail*tail)*smoothstep(.04,.38,-q);
    return vec4(y,d,zGradient,crest);
  }
  void main(){
    vec2 p=position.xz;
    vec4 bed=bedWithRidge(p,subsidence,-180.);
    float shoal=shoalCoupling(bed.x),shoalGain=1.+.22*shoal;
    float shelter=ridgeShelter(bed.x,bed.w);
    float retained=1.-${RIDGE_LOSS}*shelter;
    float kineticGain=shoalGain*retained;
    vec2 slope=shoalDerivative(bed.x)*bed.yz;
    vec2 leeSlope=vec2(0.);
    if(phase>.27&&shelter>.0001&&shelter<.9999) leeSlope=ridgeShelterSlope(p,bed,subsidence);
    vec2 shiftSlope=48.*slope+${RIDGE_DELAY.toFixed(1)}*leeSlope;
    vec2 gainSlope=.22*slope*retained-${RIDGE_LOSS}*shoalGain*leeSlope;
    vec2 refracted=p+vec2(48.*shoal+${RIDGE_DELAY.toFixed(1)}*shelter,0.);
    float waterWake=0.;
    vec4 s=vec4(0.);
    ${trainCode}
    // A continuously bending shoal crest, additionally delayed and broken in
    // the lee of an emergent upstream ridge. Chain-rule normals follow the
    // actual displaced geometry, not an intact crest spanning the mountain.
    vec2 swellGrad=kineticGain*(s.yz+s.y*shiftSlope)+s.x*gainSlope;
    s.x*=kineticGain;
    float detail=1.-smoothstep(1000.,2450.,length(p));
    float a=(.58+1.24*storm)*detail;
    float u=dot(p,vec2(.047,.029))-clock*1.72+.8*sin(p.y*.019);
    float v=dot(p,vec2(.017,-.063))+clock*2.18+.9*cos(p.x*.016);
    float w=dot(p,vec2(.1,.087))-clock*3.12;
    float b=(.19+.46*storm)*detail;
    s.x+=a*(sin(u)+.55*sin(v))+b*sin(w);
    vec2 grad=swellGrad+a*(vec2(.047,.029+.8*.019*cos(p.y*.019))*cos(u)+.55*vec2(.017-.9*.016*sin(p.x*.016),-.063)*cos(v))+b*vec2(.1,.087)*cos(w);
    vec3 moved=vec3(p.x,s.x,p.y);
    seaPosition=(modelMatrix*vec4(moved,1.)).xyz;
    seaNormal=normalize(vec3(-grad.x,1.,-grad.y));
    crestStrength=clamp(s.w*(1.+.3*shoal)*retained,0.,1.);
    wakeStrength=clamp(waterWake*(1.+.45*shoal),0.,1.);
    // The lost coherent crest becomes a broad wake of churned whitewater.
    brokenWake=clamp(shelter*(.75*s.w+.85*waterWake),0.,1.);
    vec4 mvPosition=modelViewMatrix*vec4(moved,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;

const oceanFragment = /* glsl */ `
  uniform sampler2D shoreMap, noiseMap;
  uniform float clock,phase,storm,subsidence;
  uniform vec3 calmWater,deepWater,shallowWater,stormWater,sunColor,cloudColor,stormReflection,foamColor;
  varying vec3 seaPosition,seaNormal;
  varying float crestStrength,wakeStrength,brokenWake;
  #include <fog_pars_fragment>
  ${bathymetryGLSL}
  ${cinematicWaterGLSL}
  void main(){
    vec2 p=seaPosition.xz;
    vec3 V=normalize(cameraPosition-seaPosition);
    float dist=length(cameraPosition-seaPosition);
    // Geometry carries the tsunami; independent, derivative-filtered wind
    // ripples supply finer surface slopes. Do not magnify far mesh wave
    // crossings into repeated V-shaped bands on the ocean.
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    vec2 drift=vec2(clock*.014,-clock*.006);
    vec2 q=p*.007+drift;
    vec2 surfaceUV=waterFaceUV(seaPosition,seaNormal);
    vec2 ripple=waterWindSlope(surfaceUV,clock,storm,footprint)*mix(1.,.72,smoothstep(.18,.68,1.-seaNormal.y));
    float large=max(smoothstep(.035,.22,1.-seaNormal.y),max(crestStrength,wakeStrength));
    float keep=max(large,1.-smoothstep(840.,2160.,dist));
    vec3 N=waterNormalDetail(normalize(mix(vec3(0.,1.,0.),seaNormal,keep)),ripple);
    float fresnel=waterFresnel(N,V);
    vec3 n2=texture2D(noiseMap,q*2.4-vec2(clock*.018,.25)).rgb;
    // The texture stores original terrain heights + live subsidence so the
    // breaking surf follows the coastline as the island disappears.
    float within=1.-smoothstep(720.,800.,max(abs(p.x),abs(p.y)));
    vec3 bed=bedAt(p,subsidence,-180.);
    float terrain=bed.x;
    float depth=max(0.,seaPosition.y-terrain);
    vec3 transmitted=within*waterTransmission(depth);
    vec3 sea=mix(calmWater,stormWater,storm);
    // Flood water picking up sediment where the moving surge meets the
    // island. Do not tint the whole ocean or conceal the island silhouette.
    float suspended=storm*within*shoalCoupling(terrain)*
      (.30+.70*smoothstep(.03,.35,wakeStrength+crestStrength))*(1.-smoothstep(8.,75.,depth));
    sea=mix(sea,shallowWater,transmitted*(1.-.64*storm));
    sea=mix(sea,vec3(.115,.125,.09),suspended*.68);
    sea=mix(sea,deepWater,.38*smoothstep(20.,95.,depth));
    vec3 sun=normalize(vec3(-.85,.26,.44)),R=reflect(-V,N);
    // A thin, backlit wave lip carries more teal transmitted light than
    // the deep body. Keep the large storm face dark and the geography legible.
    float thinCrest=smoothstep(.18,.8,crestStrength)*smoothstep(.12,.60,1.-seaNormal.y);
    sea=mix(sea,shallowWater*.72,thinCrest*(.17+.18*max(0.,dot(-seaNormal,sun))));
    float glimmer=pow(max(0.,dot(R,sun)),14.);
    float clouds=texture2D(noiseMap,R.xz/(.29+max(0.,R.y))*.31+drift*.34).r;
    vec3 reflected=mix(cloudColor,stormReflection,storm);
    reflected*=mix(.76,1.16,smoothstep(.29,.68,clouds));
    reflected*=mix(1.04,.69,smoothstep(.01,.82,R.y));
    reflected+=sunColor*glimmer*(.085+.17*(1.-storm));
    reflected=mix(reflected,mix(cloudColor,stormReflection,storm),smoothstep(2200.,6500.,dist)*.67);
    vec3 color=mix(sea,reflected,fresnel*.94);
    float rough=mix(.19,.30,storm)+.10*smoothstep(2.,15.,footprint);
    color+=sunColor*waterSunSpec(N,V,sun,rough)*(.58-.39*storm)*(.50+.50*n2.b);
    color*=.87+.20*max(0.,dot(N,sun));
    // Broken spindrift on crest and open, backlit water between patches.
    // Different anisotropic scales avoid a uniform white wall.
    vec2 advected=vec2(surfaceUV.x-clock*12.,surfaceUV.y)-bed.yz*18.*shoalCoupling(terrain);
    vec2 curl=texture2D(noiseMap,p*.012+drift*2.).rg-.44;
    vec2 foamQ=advected+curl*23.;
    float coarse=texture2D(noiseMap,foamQ*vec2(.009,.018)+drift).r;
    float lace=texture2D(noiseMap,foamQ*vec2(.026,.053)+drift*1.7).g;
    float filament=texture2D(noiseMap,foamQ*vec2(.045,.078)-drift*.8).r;
    float foamPatch=smoothstep(.39,.71,.77*coarse+.32*lace);
    float holes=smoothstep(.34,.66,filament+.12*(lace-.45));
    vec2 bubbles=waterFoamCells(foamQ*vec2(.027,.041));
    // Little porous cells interrupt the larger streaks, with mipmaps
    // softening the network at a distance rather than painted white ribbons.
    float fragmented=foamPatch*(.29+.49*holes+.22*bubbles.x);
    float crest=smoothstep(.20,.78,crestStrength);
    float breaking=crest*(.07+.93*fragmented);
    float slopeFront=smoothstep(.14,.68,1.-seaNormal.y);
    float thrown=crest*slopeFront*smoothstep(.39,.71,lace);
    // Depth gives a wet leading contact, not permanent white paint around
    // every part of the island. Sediment and gaps remain visible.
    float wetness=smoothstep(-1.5,.85,seaPosition.y-terrain);
    float surf=within*(1.-smoothstep(.65,3.2+storm*2.9,depth))*wetness*(.08+.92*fragmented);
    float streak=texture2D(noiseMap,foamQ*vec2(.012,.062)+curl*.35).g;
    float cellular=(1.-smoothstep(.022,.14,abs(streak-.51)))*smoothstep(.30,.63,coarse);
    float churn=smoothstep(.18,.73,wakeStrength)*(.08+.92*cellular)*(.34+.66*foamPatch);
    float wash=within*shoalCoupling(terrain)*storm*
      smoothstep(.13,.69,crestStrength+wakeStrength)*(1.-smoothstep(8.,31.,depth));
    float foam=max(surf*.69,breaking*.84+thrown*.13);
    foam=max(foam,churn*.48+wash*cellular*.25);
    // Disordered, patchy bore left in a ridge's shelter, not another opaque
    // wave wall. The effect disappears automatically with the high ground.
    float leeBreak=smoothstep(.09,.65,brokenWake)*(.20+.80*fragmented);
    foam=max(foam,leeBreak*.77);
    // Air entrained into the steep, moving face makes broken vertical
    // whitewater threads. Keep them sparse and dimmer than the crest;
    // otherwise the whole wave reads as a flat opaque sheet.
    float faceFlow=slopeFront*storm*smoothstep(.34,.71,.42*coarse+.58*lace);
    faceFlow*=.32+.68*holes;
    foam=max(foam,faceFlow*.36*(.70+.30*bubbles.x));
    float cap=smoothstep(.13,.31,length(ripple))*smoothstep(.64,.85,bubbles.y)*storm;
    foam=max(foam,cap*.055*smoothstep(.65,.92,seaNormal.y)*(1.-smoothstep(2.,8.,footprint)));
    vec3 white=foamColor*mix(.58,1.08,fragmented)*mix(.83,1.12,bubbles.y);
    white=mix(white,vec3(.22,.29,.29),storm*(1.-holes)*.19);
    color=mix(color,white,clamp(foam,0.,.82));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function createNumenorOcean(
  compact: boolean,
  terrainHeight: (x: number, z: number) => number,
  islandSubsidence: (phase: number) => number,
) {
  const root = new Group();
  root.name = 'Three travelling ocean swells and receding shore';
  const geometry = oceanGeometry(compact);
  const bathymetry = createBathymetry(compact, terrainHeight, true);
  const shoreMap = bathymetry.texture;
  const noiseMap = new DataTexture(
    terrainNoise(),
    terrainNoiseSize,
    terrainNoiseSize,
    RGBAFormat,
    UnsignedByteType,
  );
  noiseMap.colorSpace = NoColorSpace;
  noiseMap.wrapS = noiseMap.wrapT = RepeatWrapping;
  noiseMap.generateMipmaps = true;
  noiseMap.minFilter = LinearMipmapLinearFilter;
  noiseMap.magFilter = LinearFilter;
  noiseMap.needsUpdate = true;
  const waterDetailMap = createCinematicWaterTexture();
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    waterDetailMap: { value: waterDetailMap },
    shoreMap: { value: shoreMap },
    noiseMap: { value: noiseMap },
    phase: { value: 0 },
    clock: { value: 0 },
    storm: { value: 0 },
    subsidence: { value: 0 },
    calmWater: { value: new Color(0x235663) },
    deepWater: { value: new Color(0x173b47) },
    shallowWater: { value: new Color(0x488f85) },
    stormWater: { value: new Color(0x223d48) },
    sunColor: { value: new Color(0xfad8a0) },
    cloudColor: { value: new Color(0x93aaba) },
    stormReflection: { value: new Color(0x526b7a) },
    foamColor: { value: new Color(0xb6d1cd) },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: oceanVertex,
    fragmentShader: oceanFragment,
    fog: true,
    depthWrite: true,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  root.add(mesh);
  let disposed = false;
  return {
    root,
    crestShift(x: number, z: number, phase: number) {
      const offset = islandSubsidence(phase);
      const ground = bathymetry.groundAt(x, z, offset);
      return (
        48 * shoalCoupling(ground) +
        RIDGE_DELAY * ridgeShelter(ground, bathymetry.upstreamAt(x, z, offset))
      );
    },
    shelterAt(x: number, z: number, phase: number) {
      const offset = islandSubsidence(phase);
      return ridgeShelter(bathymetry.groundAt(x, z, offset), bathymetry.upstreamAt(x, z, offset));
    },
    surfaceHeight(x: number, z: number, phase: number, time: number) {
      const offset = islandSubsidence(phase);
      return numenorWaterHeight(
        x,
        z,
        phase,
        time,
        bathymetry.groundAt(x, z, offset),
        bathymetry.upstreamAt(x, z, offset),
      );
    },
    update(phase: number, time: number) {
      if (disposed) return;
      uniforms.phase.value = phase;
      uniforms.clock.value = time;
      uniforms.storm.value = smooth(0.3, 0.44, phase) * (1 - 0.57 * smooth(0.72, 0.8, phase));
      uniforms.subsidence.value = islandSubsidence(phase);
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
