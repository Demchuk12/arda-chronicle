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
import { bathymetryGLSL, createBathymetry, shoalCoupling } from './bathymetry';

/** Original reconstruction in local scene units, not claimed wave dimensions.
 * Three west-to-east swells reach the shore in sequence. The leading face is
 * much steeper than the trailing swell, rather than a flat rising water plane. */
const TRAINS = [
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

function trainHeight(x: number, z: number, phase: number, train: (typeof TRAINS)[number]) {
  const travel = smooth(train.start, train.end, phase);
  const front =
    train.from +
    (train.to - train.from) * travel +
    42 * Math.sin(z * 0.006 + train.bend) +
    18 * Math.sin(z * 0.018 - train.bend);
  const delta = (x - front) / train.width;
  const gain = smooth(train.start, train.start + 0.065, phase);
  const decay = 1 - 0.72 * smooth(train.end - 0.045, train.end + 0.055, phase);
  const reach = 1 - smooth(1250, 3300, Math.abs(z));
  const width = delta > 0 ? 0.36 : 1.12;
  return (
    train.height *
    gain *
    decay *
    reach *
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
) {
  const storm = smooth(0.3, 0.44, phase) * (1 - 0.57 * smooth(0.72, 0.8, phase));
  const shoal = shoalCoupling(ground);
  const swell =
    TRAINS.reduce((y, train) => y + trainHeight(x + 48 * shoal, z, phase, train), 0) *
    (1 + 0.22 * shoal);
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
const trainCode = TRAINS.map(
  (t) =>
    `s += swell(refracted,${f(t.start)},${f(t.end)},${f(t.from)},${f(t.to)},${f(t.height)},${f(t.width)},${f(t.bend)},waterWake);`,
).join('\n');
const oceanVertex = /* glsl */ `
  uniform float phase,clock,storm,subsidence;
  uniform sampler2D shoreMap;
  varying vec3 seaPosition, seaNormal;
  varying float crestStrength,wakeStrength;
  #include <fog_pars_vertex>
  ${bathymetryGLSL}
  // Each smooth Gaussian has an analytic derivative; no finite-difference
  // texture lookups or duplicated geometric evaluation on compact devices.
  vec2 bell(float q){float v=exp(-q*q);return vec2(v,-2.*q*v);}
  // Height, dY/dX, dY/dZ, normalized crest intensity.
  vec4 swell(vec2 p,float begin,float end,float from,float to,float amp,float width,float bend,inout float wake){
    float travel=smoothstep(begin,end,phase);
    float front=mix(from,to,travel)+42.*sin(p.y*.006+bend)+18.*sin(p.y*.018-bend);
    float dz=42.*.006*cos(p.y*.006+bend)+18.*.018*cos(p.y*.018-bend);
    float q=(p.x-front)/width;
    float w=q>0.?.36:1.12;
    vec2 top=bell(q/w);
    vec2 trough=bell((q-.63)/.38);
    float a=amp*smoothstep(begin,begin+.065,phase)*(1.-.72*smoothstep(end-.045,end+.055,phase))*(1.-smoothstep(1250.,3300.,abs(p.y)));
    float y=a*(top.x-.17*trough.x);
    float d=a*(top.y/w-.17*trough.y/.38)/width;
    float c=(q+.035)/.11;
    float crest=(a/61.)*exp(-c*c);
    // Turbulence remains in the bore's trailing water, not only on its crest.
    float tail=(q+.55)/.88;
    wake+=(a/61.)*exp(-tail*tail)*smoothstep(.04,.38,-q);
    return vec4(y,d,-d*dz,crest);
  }
  void main(){
    vec2 p=position.xz;
    vec3 bed=bedAt(p,subsidence,-180.);
    float shoal=shoalCoupling(bed.x), kineticGain=1.+.22*shoal;
    vec2 slope=shoalDerivative(bed.x)*bed.yz;
    vec2 refracted=p+vec2(48.*shoal,0.);
    float waterWake=0.;
    vec4 s=vec4(0.);
    ${trainCode}
    // A continuously bending shoal crest. Chain-rule normals follow its
    // altered geometry rather than the unperturbed open-ocean swell.
    vec2 swellGrad=kineticGain*(s.yz+s.y*48.*slope)+s.x*.22*slope;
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
    crestStrength=clamp(s.w*(1.+.3*shoal),0.,1.);
    wakeStrength=clamp(waterWake*(1.+.45*shoal),0.,1.);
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
  varying float crestStrength,wakeStrength;
  #include <fog_pars_fragment>
  ${bathymetryGLSL}
  void main(){
    vec2 p=seaPosition.xz;
    vec3 V=normalize(cameraPosition-seaPosition);
    float dist=length(cameraPosition-seaPosition);
    // Make small capillary waves fade with distance; the visible large
    // swell geometry and long foam ribbons remain even at the horizon.
    float detail=1.-smoothstep(980.,3600.,dist);
    vec2 drift=vec2(clock*.014,-clock*.006);
    vec2 q=p*.007+drift;
    vec2 n1=texture2D(noiseMap,q).rg;
    vec3 n2=texture2D(noiseMap,q*2.4-vec2(clock*.018,.25)).rgb;
    vec3 N=normalize(seaNormal+vec3((n1.x-.38)*.68+(n2.x-.38)*.22,0.,(n1.y-.38)*.67+(n2.y-.38)*.22)*detail);
    float facing=clamp(dot(N,V),0.,1.);
    float fresnel=.027+.973*pow(1.-facing,4.6);
    // The texture stores original terrain heights + live subsidence so the
    // breaking surf follows the coastline as the island disappears.
    float within=1.-smoothstep(720.,800.,max(abs(p.x),abs(p.y)));
    vec3 bed=bedAt(p,subsidence,-180.);
    float terrain=bed.x;
    float depth=max(0.,seaPosition.y-terrain);
    float shallow=within*(1.-smoothstep(3.,29.,depth));
    vec3 sea=mix(calmWater,stormWater,storm);
    // Flood water picking up sediment where the moving surge meets the
    // island. Do not tint the whole ocean or conceal the island silhouette.
    float suspended=storm*within*shoalCoupling(terrain)*
      (.30+.70*smoothstep(.03,.35,wakeStrength+crestStrength))*(1.-smoothstep(8.,75.,depth));
    sea=mix(sea,shallowWater,shallow*(1.-.74*storm));
    sea=mix(sea,vec3(.115,.125,.09),suspended*.68);
    sea=mix(sea,deepWater,.38*smoothstep(20.,95.,depth));
    vec3 sun=normalize(vec3(-.85,.26,.44));
    vec3 H=normalize(sun+V);
    float sparkle=pow(max(dot(N,H),0.),mix(74.,28.,storm));
    float glimmer=pow(max(dot(N,H),0.),12.);
    vec3 reflected=mix(cloudColor,stormReflection,storm);
    reflected+=sunColor*glimmer*(.28+.38*(1.-storm));
    vec3 color=mix(sea,reflected,fresnel*.89);
    color+=sunColor*sparkle*(.85-.66*storm)*(.5+.5*n2.b);
    color*=.82+.26*max(0.,dot(N,sun));
    float bands=texture2D(noiseMap,p*vec2(.011,.028)+drift*.7).r;
    float lace=texture2D(noiseMap,p*.033+drift*1.4).r;
    float fragmented=smoothstep(.37,.75,.84*bands+.48*lace);
    // Jagged lace, not an opaque uniform white crest. The front rolls
    // forward across geometry while a fainter field remains on its back.
    float breaking=smoothstep(.18,.78,crestStrength)*(.07+.93*fragmented);
    // Only the immediate wet contact breaks into white surf. On broad
    // flooded flats/harbours the water remains visible between fragments.
    float surf=within*(1.-smoothstep(.9,4.2+storm*3.6,depth))*
      smoothstep(-1.4,.6,seaPosition.y-terrain)*(.16+.84*fragmented);
    // Advect turbulence eastward and turn it down the actual slope. The
    // broken lace on the wave face is narrower than its recirculating wake.
    // Use a local slope displacement, not a rotation of absolute world
    // coordinates (which would stretch the turbulence near sharp ridges).
    vec2 advected=vec2(p.x-clock*12.,p.y)-bed.yz*18.*shoalCoupling(terrain);
    vec2 warped=texture2D(noiseMap,p*.012+drift*2.).rg-.44;
    float streak=texture2D(noiseMap,advected*vec2(.009,.041)+warped*.35).g;
    float cellular=1.-smoothstep(.035,.19,abs(streak-.49));
    float churn=smoothstep(.15,.7,wakeStrength)*(.06+.94*cellular)*
      (.42+.58*fragmented);
    float splash=smoothstep(.12,.62,crestStrength)*smoothstep(.15,.74,1.-seaNormal.y)*
      smoothstep(.28,.59,streak);
    float wash=within*shoalCoupling(terrain)*storm*
      smoothstep(.12,.68,crestStrength+wakeStrength)*(1.-smoothstep(12.,36.,depth));
    float foam=max(surf*.58,breaking*.85);
    foam=max(foam,churn*.49+splash*.23+wash*cellular*.27);
    float cap=smoothstep(.55,.78,n2.b+.4*n1.x)*smoothstep(.025,.11,1.-N.y)*storm;
    cap*=1.-smoothstep(.065,.16,1.-seaNormal.y);
    foam=max(foam,cap*.06*detail);
    color=mix(color,foamColor*(.70+.30*fragmented),clamp(foam,0.,.83));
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
  const bathymetry = createBathymetry(compact, terrainHeight);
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
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    shoreMap: { value: shoreMap },
    noiseMap: { value: noiseMap },
    phase: { value: 0 },
    clock: { value: 0 },
    storm: { value: 0 },
    subsidence: { value: 0 },
    calmWater: { value: new Color(0x256c79) },
    deepWater: { value: new Color(0x184752) },
    shallowWater: { value: new Color(0x419f93) },
    stormWater: { value: new Color(0x233f48) },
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
      return 48 * shoalCoupling(bathymetry.groundAt(x, z, islandSubsidence(phase)));
    },
    surfaceHeight(x: number, z: number, phase: number, time: number) {
      return numenorWaterHeight(
        x,
        z,
        phase,
        time,
        bathymetry.groundAt(x, z, islandSubsidence(phase)),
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
    },
  };
}
