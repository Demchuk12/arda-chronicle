import {
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
} from 'three';
import { FIRE_SITES } from './timing';
import { shoreline } from './shoreline';

/** Concentrate real mesh vertices where the town meets the impact wake. */
function axis(extent: number, reach: number, near: number, far: number) {
  const values: number[] = [];
  for (let x = -extent; x < -reach; x += far) values.push(x);
  values.push(-reach);
  for (let x = -reach + near; x < reach; x += near) values.push(x);
  values.push(reach);
  for (let x = reach + far; x < extent; x += far) values.push(x);
  values.push(extent);
  return values;
}

export function lakeSurfaceGeometry(compact: boolean) {
  const xs = axis(1700, 330, compact ? 12 : 8, 65);
  const zs = axis(2000, 350, compact ? 12 : 8, 68);
  const positions: number[] = [],
    shoreDistances: number[] = [],
    indices: number[] = [];
  for (let j = 0; j < zs.length; j++) {
    const bank = shoreline(zs[j]);
    for (let i = 0; i < xs.length; i++) {
      positions.push(xs[i], 0, zs[j]);
      shoreDistances.push(xs[i] - bank);
      if (j + 1 < zs.length && i + 1 < xs.length) {
        const n = j * xs.length + i;
        indices.push(n, n + xs.length, n + 1, n + 1, n + xs.length, n + xs.length + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('shoreDistance', new Float32BufferAttribute(shoreDistances, 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const vertex = `
uniform float clock,wake,phase;
attribute float shoreDistance;
varying float vShoreDistance;
varying vec3 world;
varying vec3 ray;
#include <fog_pars_vertex>
float swells(vec2 p) {
 return .18*sin(dot(p,vec2(.12,.071))+clock*.79)
 +.13*sin(dot(p,vec2(-.096,.19))-clock*1.27)
 +.067*sin(dot(p,vec2(.271,.102))+clock*1.55);
}
void main(){
 vec3 p=position;
 float d=distance(p.xz,vec2(136.,68.));
 float radius=max(0.,(phase-.605)*690.);
 p.y+=swells(p.xz);
 p.y+=wake*3.1*sin((d-radius)*.23)*exp(-pow((d-radius)/18.,2.));
 world=p;
 vShoreDistance=shoreDistance;
 ray=cameraPosition-p;
 vec4 mvPosition=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}
`;

const fragment = `
uniform float clock,wake,phase,heat[7];
uniform vec2 sources[7];
varying float vShoreDistance;
varying vec3 world;
varying vec3 ray;
#include <fog_pars_fragment>
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
vec2 slope(vec2 p,vec2 k,float amp,float speed,float offset) {
 return amp*k*cos(dot(p,k)+clock*speed+offset);
}
// Analytic gradient of interpolated noise. This adds non-periodic slopes
// without sampling a grid of repeated sine crossings or finite differences.
vec2 irregularSlope(vec2 p) {
 vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);
 float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.));
 return vec2(mix(b-a,d-c,u.y),mix(c-a,d-b,u.x))*du;
}
void main(){
 // The authored lake ends at the western bank, not at every terrain
 // depression below the water plane. Keep isolated inland hollows dry.
 if(vShoreDistance<0.) discard;
 vec2 p=world.xz;
 vec3 eye=normalize(ray);
 // Broad rolling swells, oblique wind ripple trains and short capillary
 // ripples contribute independently to the normal. The finest wavelengths
 // attenuate to zero when they become sub-pixel instead of forming tiles.
 float warp=noise(p*.019+vec2(clock*.012,-clock*.016));
 float warp2=noise(p*.037+vec2(-clock*.024,clock*.009));
 vec2 q=p+vec2(13.*warp,9.*warp2);
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float fine=1.-smoothstep(.63,2.8,footprint);
 float medium=1.-smoothstep(2.1,8.5,footprint);
 vec2 wind=vec2(clock*.63,-clock*.32);
 vec2 gradient=.67*(slope(p,vec2(.12,.071),.18,.79,0.)
   +slope(q,vec2(-.096,.19),.11,-1.27,warp*2.8))
  +.041*irregularSlope(q*.14+wind*.11)
  +medium*(.046*irregularSlope(q*.38-wind*.22)
  +.023*irregularSlope(q*vec2(.21,.66)+wind*.35))
  +fine*(.028*irregularSlope(q*.91+wind*.52)
  +.021*irregularSlope(q*vec2(1.7,.65)-wind*.61));
 float radius=max(0.,(phase-.605)*690.);
 float delta=length(p-vec2(136.,68.))-radius;
 float wakeSlope=wake*.52*cos(delta*.23)*exp(-pow(delta/17.,2.));
 gradient+=normalize(p-vec2(136.,68.)+vec2(.0001))*wakeSlope;
 vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
 float facing=max(0.,dot(n,eye));
 float fresnel=.025+.975*pow(1.-facing,4.4);
 vec3 reflected=reflect(-eye,n);
 vec3 sky=mix(vec3(.047,.079,.137),vec3(.009,.022,.052),smoothstep(0.,.85,reflected.y));
 float cloud=noise(reflected.xz/(.2+max(0.,reflected.y))*2.8);
 sky+=vec3(.014,.021,.030)*smoothstep(.33,.72,cloud);
 vec3 water=vec3(.008,.020,.035)*(1.-fresnel)+sky*fresnel;
 // Soft depth cues on the west shallows. The shore itself is real geometry.
 float shallows=exp(-pow(vShoreDistance/40.,2.))*smoothstep(-2.,4.,vShoreDistance)*smoothstep(.35,.72,noise(p*.025));
 water+=shallows*vec3(.009,.016,.014)*(1.-fresnel);
 vec3 moon=normalize(vec3(-.46,.25,-.84));
 float moonFacing=max(0.,dot(reflected,moon));
 float moonBreak=.32+.68*noise(q*.085+vec2(clock*.032,-clock*.025));
 water+=vec3(.63,.75,.95)*(pow(moonFacing,82.)*.095+pow(moonFacing,23.)*.018)*moonBreak;
 // Area light from each district: a perspective-correct line of scattered
 // highlights between viewer and fire, perturbed by the moving wave normal.
 // The seven sources use the same fire envelopes as the actual roofs.
 for(int i=0;i<7;i++){
   vec2 a=sources[i],toEye=normalize(cameraPosition.xz-a);
   vec2 v=p-a;
   float along=dot(v,toEye),across=dot(v,vec2(-toEye.y,toEye.x));
   float wide=(5.5+max(0.,along)*.10)*(.7+.62*warp2);
   float beam=exp(-pow((across+gradient.x*24.)/wide,2.))*exp(-abs(along)*.0078)*smoothstep(-12.,10.,along);
   vec3 source=normalize(vec3(a.x-p.x,12.,a.y-p.y));
   float alignment=max(0.,dot(reflected,source));
   float glint=.23*pow(alignment,11.)+.44*pow(alignment,55.);
   float breakup=(.24+.76*noise(q*vec2(.23,.57)+wind*.062))*smoothstep(-.095,.08,gradient.x-gradient.y*.62);
   float shine=beam*(glint+.18*breakup)*heat[i];
   water+=shine*vec3(.72,.172,.022);
 }
 float grain=noise(p*.36+vec2(clock*.18,-clock*.12));
 float ring=(exp(-pow(delta/5.,2.))+.52*exp(-pow((delta+12.)/6.,2.)))*(.28+.72*grain);
 water+=wake*ring*vec3(.25,.34,.43)*.92;
 // Retain the readable twilight floor now the local renderer grades
 // this authored radiance just like the sculpture and terrain.
 float radiance=max(water.r,max(water.g,water.b));
 water*=mix(1.18,1.,smoothstep(.045,.22,radiance));
 gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}
`;

export function lakeSurfaceMaterial() {
  return new ShaderMaterial({
    fog: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      clock: { value: 0 },
      wake: { value: 0 },
      phase: { value: 0 },
      heat: { value: new Float32Array(7) },
      sources: { value: FIRE_SITES.map(([x, z]) => new Vector2(x, z)) },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  });
}
