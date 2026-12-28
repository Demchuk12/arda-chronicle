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

/** A small disturbance spreading away from the newly exposed island; a
 * different motion signature from the Downfall's incoming storm waves. */
export function riseWaterHeight(x: number, z: number, phase: number, time: number) {
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const main = rings.reduce((y, ring) => y + ringHeight(r, theta, phase, ring), 0);
  const detail =
    (1 - smooth(1050, 2500, r)) *
    (0.7 + 0.55 * smooth(0.32, 0.49, phase) * (1 - smooth(0.61, 0.78, phase)));
  return (
    main +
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
  uniform float phase,clock;
  varying vec3 waterPosition,waterNormal;
  varying float crest;
  #include <fog_pars_vertex>
  vec2 bell(float q){float v=exp(-q*q);return vec2(v,-2.*q*v);}
  vec3 wave(float r,float theta,float start,float end,float from,float to,float amp,float width){
    float c=mix(from,to,smoothstep(start,end,phase))+58.*cos(theta*5.+.65)+26.*sin(theta*3.+.6)+22.*cos(theta*2.-1.7);
    float q=(r-c)/width;
    float a=amp*smoothstep(start,start+.08,phase)*(1.-.84*smoothstep(end-.055,end+.06,phase))*(.6+.4*(.5+.5*sin(theta*4.+start*21.)));
    vec2 top=bell(q),trough=bell(q-1.05);
    float center=q/.44;
    return vec3(a*(top.x-.3*trough.x),a*(top.y-.3*trough.y)/width,a/8.*exp(-center*center));
  }
  void main(){
    vec2 p=position.xz;
    float rad=length(p);
    float theta=atan(p.y,p.x);
    vec3 total=vec3(0.);
    ${ringCode}
    float detail=(1.-smoothstep(1050.,2500.,rad))*(.7+.55*smoothstep(.32,.49,phase)*(1.-smoothstep(.61,.78,phase)));
    float u=dot(p,vec2(.038,.034))-clock*1.4,v=dot(p,vec2(.024,-.048))+clock*1.8;
    float y=total.x+detail*(sin(u)+.6*sin(v));
    vec2 grad=p/max(rad,1.)*total.y+detail*(vec2(.038,.034)*cos(u)+.6*vec2(.024,-.048)*cos(v));
    vec3 moved=vec3(p.x,y,p.y);
    waterPosition=(modelMatrix*vec4(moved,1.)).xyz;
    waterNormal=normalize(vec3(-grad.x,1.,-grad.y));
    crest=clamp(total.z,0.,1.);
    vec4 mvPosition=modelViewMatrix*vec4(moved,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D shoreMap,noiseMap;
  uniform float phase,clock,offset;
  uniform vec3 deepWater,blueWater,shallowWater,skyReflection,sunColor,foamColor;
  varying vec3 waterPosition,waterNormal;
  varying float crest;
  #include <fog_pars_fragment>
  void main(){
    vec2 p=waterPosition.xz;
    vec3 V=normalize(cameraPosition-waterPosition);
    float dist=length(cameraPosition-waterPosition);
    float detail=1.-smoothstep(950.,3100.,dist);
    vec2 drift=vec2(-clock*.008,clock*.004);
    vec2 q=p*.007+drift;
    vec2 n=texture2D(noiseMap,q).rg;
    vec3 n2=texture2D(noiseMap,q*3.2+vec2(.21,-clock*.006)).rgb;
    vec3 N=normalize(waterNormal+vec3((n.r-.42)*.42+(n2.r-.42)*.15,0.,(n.g-.42)*.42+(n2.g-.42)*.15)*detail);
    float fresnel=.03+.97*pow(1.-clamp(dot(N,V),0.,1.),4.7);
    float inside=1.-smoothstep(720.,800.,max(abs(p.x),abs(p.y)));
    vec2 shoreUV=clamp((p+800.)/1600.,0.,1.);
    float ground=mix(-225.,texture2D(shoreMap,shoreUV).r*260.-85.+offset,inside);
    float depth=waterPosition.y-ground;
    float visibleShoal=inside*(1.-smoothstep(2.,58.,max(depth,0.)));
    float shore=inside*(1.-smoothstep(0.,15.,max(depth,0.)));
    vec3 sea=mix(deepWater,blueWater,.60+.24*n.r);
    sea=mix(sea,shallowWater,visibleShoal*.85);
    sea=mix(sea,shallowWater*.91,shore*.43);
    // Low dawn-like reflective direction agrees with the atmospheric light.
    vec3 sun=normalize(vec3(-.74,.24,-.63));
    vec3 H=normalize(sun+V);
    float glow=pow(max(dot(N,H),0.),10.);
    float sparkle=pow(max(dot(N,H),0.),68.);
    vec3 reflected=skyReflection+sunColor*glow*.29;
    vec3 color=mix(sea,reflected,fresnel*.87);
    float clear=smoothstep(.42,.72,phase);
    color+=sunColor*sparkle*(.22+.68*clear)*(.55+.45*n2.b);
    color*=.88+.23*max(0.,dot(N,sun));
    float mottled=smoothstep(.39,.79,.85*texture2D(noiseMap,p*.024+drift).r+.44*n2.r);
    float edge=inside*(1.-smoothstep(.8,5.2,depth))*smoothstep(-1.,.7,depth);
    float foam=edge*(.27+.48*mottled);
    // Low radial ripples leave narrow broken foam and fade into a calm sea.
    foam=max(foam,smoothstep(.52,.98,crest)*mottled*.12);
    color=mix(color,foamColor*(.77+.23*mottled),clamp(foam,0.,.72));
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
  const side = compact ? 128 : 256;
  const shore = new Uint8Array(side * side * 4);
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++) {
      const x = -800 + (1600 * (col + 0.5)) / side;
      const z = -800 + (1600 * (row + 0.5)) / side;
      const v = Math.round(clamp((height(x, z) + 85) / 260) * 255);
      shore.set([v, v, v, 255], (row * side + col) * 4);
    }
  const shoreMap = new DataTexture(shore, side, side, RGBAFormat, UnsignedByteType);
  shoreMap.colorSpace = NoColorSpace;
  shoreMap.minFilter = shoreMap.magFilter = LinearFilter;
  shoreMap.needsUpdate = true;
  const noiseMap = new DataTexture(terrainNoise(), terrainNoiseSize, terrainNoiseSize, RGBAFormat);
  noiseMap.colorSpace = NoColorSpace;
  noiseMap.wrapS = noiseMap.wrapT = RepeatWrapping;
  noiseMap.minFilter = LinearMipmapLinearFilter;
  noiseMap.magFilter = LinearFilter;
  noiseMap.generateMipmaps = true;
  noiseMap.needsUpdate = true;
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    shoreMap: { value: shoreMap },
    noiseMap: { value: noiseMap },
    phase: { value: 0 },
    clock: { value: 0 },
    offset: { value: offset(0) },
    deepWater: { value: new Color(0x1e4d62) },
    blueWater: { value: new Color(0x386d80) },
    shallowWater: { value: new Color(0x529c98) },
    skyReflection: { value: new Color(0xa5bac3) },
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
  return {
    root,
    update(phase: number, time: number) {
      if (disposed) return;
      uniforms.phase.value = phase;
      uniforms.clock.value = time;
      uniforms.offset.value = offset(phase);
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
