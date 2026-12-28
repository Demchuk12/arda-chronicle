import {
  BufferGeometry,
  MathUtils,
  MeshStandardMaterial,
  type Color,
  type DataTexture,
  type IUniform,
  type Vector3,
} from 'three';
import { LEAF_AT, isSmoke, openSpray } from './foliage';

export interface Air {
  /** Direction towards the sun. */
  sun: IUniform<Vector3>;
  haze: IUniform<Color>;
  /** Haze around the sun. */
  shine: IUniform<Color>;
  /** Share of the view lost per metre. */
  density: IUniform<number>;
  /** Share of the sky under clouds. */
  clouds: IUniform<number>;
  /** Brightness of the stars; 2 is the sky before the Moon, with the signs that Varda set in it. */
  stars: IUniform<number>;
  /** Leaves and needles of the trees. */
  leaves: IUniform<DataTexture>;
}

/** Kinds of falls with rapids and of leaves in tools/cities/kit.py. */
const WHITE_WATER = 15;
const LEAVES = 8;

/** Colour of the air in a direction, shared with the sky. */
export const AIR = /* glsl */ `
uniform vec3 sun;
uniform vec3 haze;
uniform vec3 shine;
vec3 airColor(vec3 dir){
  float glare=pow(max(dot(normalize(dir),sun),0.),5.);
  return mix(haze,shine,glare*.7);
}`;

/** Unit vectors of the stars of a sign, from degrees right of and above its middle. */
function sign(turn: number, lift: number, tilt: number, spots: readonly (readonly number[])[]) {
  const lean = MathUtils.degToRad(tilt);
  return spots.map(([x, y]) => {
    const right = x * Math.cos(lean) - y * Math.sin(lean);
    const up = lift + x * Math.sin(lean) + y * Math.cos(lean);
    const a = MathUtils.degToRad(turn - right / Math.cos(MathUtils.degToRad(up)));
    const b = MathUtils.degToRad(up);
    return [Math.cos(a) * Math.cos(b), Math.sin(b), -Math.sin(a) * Math.cos(b)];
  });
}

/** Menelmacar with his belt in the east, and Valacirca, the Sickle, in the north. */
const SIGNS = [
  ...sign(6, 21, 24, [
    [-1.3, -0.4],
    [0, 0],
    [1.3, 0.5],
    [-3.4, 6.6],
    [2.6, 5.8],
    [3.2, -6.8],
    [-2.5, -7.2],
  ]),
  ...sign(92, 27, 8, [
    [-11, -1.6],
    [-6.6, 1.2],
    [-3, 0.8],
    [1.2, 0],
    [2.4, -3.8],
    [8.6, -4.6],
    [9.2, 0.8],
  ]),
];

/** The stars of a direction. Needs `speck`. */
export const STARS = /* glsl */ `
uniform float stars;
const vec3 SIGNS[${SIGNS.length}]=vec3[${SIGNS.length}](${SIGNS.map((s) => `vec3(${s.map((v) => v.toFixed(5)).join()})`).join()});
vec3 starlight(vec3 d){
  vec3 grid=d*150.;
  float pick=speck(floor(grid).xz+17.*floor(grid.y));
  float many=step(1.5,stars),power=fract(pick*913.7);
  float lit=step(mix(.988,.935,many),pick)*smoothstep(.34,.0,length(fract(grid)-.5))*mix(1.,.10+1.5*power*power*power,many);
  vec3 c=lit*mix(vec3(.75,.85,1.),mix(vec3(1.,.86,.7),vec3(.7,.84,1.),fract(power*7.)),many);
  if(many>.5)for(int i=0;i<${SIGNS.length};i++){
    float off=length(d-SIGNS[i]);
    c+=vec3(.85,.93,1.)*(2.*smoothstep(.0034,.0010,off)+.10*smoothstep(.013,.0,off));
  }
  return c*min(stars,1.)*smoothstep(.02,.3,d.y);
}`;

// Kinds follow tools/cities/kit.py.
const SURFACES = /* glsl */ `
varying vec4 vTint;
varying vec2 vMetres;
varying vec4 vKind;
varying vec3 vSpot;
uniform float density;
uniform float clouds;
${AIR}
float speck(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
${STARS}
float grain(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);
}
float grain3(vec3 p){
  float i=floor(p.z),f=fract(p.z);
  f=f*f*(3.-2.*f);
  return mix(grain(p.xy+i*vec2(37.1,17.7)),grain(p.xy+(i+1.)*vec2(37.1,17.7)),f);
}
float cloudy(vec3 p){
  return .54*grain3(p)+.29*grain3(p*2.13+7.)+.17*grain3(p*4.4+19.);
}
// Detail finer than two pixels fades to its mean.
float seen(float size,float px){return smoothstep(.9,.28,px/size);}
// Relief needs more pixels than colour, or its slopes turn into square specks.
float felt(float size,float px){return smoothstep(.42,.12,px/size);}
// Folds noise into rounded ridges.
float crest(float n){n=n*2.-1.;return 1.-sqrt(n*n+.03);}
struct Surface{vec3 color;float rough;float metal;float height;float glow;};
// Blocks in shifted courses: x is the joint, y the shade of one block.
vec2 courses(vec2 p,vec2 size,float joint,float soft){
  float row=floor(p.y/size.y);
  float run=p.x/size.x+.5*mod(row,2.)+.3*speck(vec2(row,3.));
  vec2 f=vec2(fract(run),fract(p.y/size.y));
  vec2 edge=min(f,1.-f)*size;
  return vec2(smoothstep(joint-soft,joint+soft,min(edge.x,edge.y)),speck(vec2(floor(run),row)));
}
// How far a face looks up, and how far it looks at the eye.
float upward,facing;
// Share of the light that a cloud of drops stops.
float veil=1.;
// Share of the pixel inside a cut edge. The samples of the canvas turn it into a smooth outline.
float inside=1.;
Surface surfaceAt(int kind,vec3 color,vec2 p,vec3 spot,float px){
  Surface s=Surface(color,.9,0.,0.,0.);
  float broad=cloudy(spot*.09);
  float mid=cloudy(spot*.7);
  if(kind==0){
    // Plaster stained by rain.
    float drip=grain(vec2(p.x*1.7,p.y*.16));
    // Damp streaks collect on sheltered, rough patches instead of coating every wall uniformly.
    float damp=smoothstep(.48,.72,drip*.55+broad*.45);
    s.color*=.89+.19*mid+.12*(drip-.5)+.14*(broad-.5);
    s.color=mix(s.color,s.color*vec3(.76,.83,.79),damp*.47);
    s.height=.012*mid;
    s.rough=mix(.96,.79,damp);
  }else if(kind==1){
    float on=seen(.6,px);
    // Loosely cut blocks retain straight courses, but joints and edges are slightly chipped.
    vec2 wornEdge=p+on*.038*vec2(mid-.5,broad-.5);
    vec2 b=courses(wornEdge,vec2(1.45,.62),.022,max(.012,px*.7));
    float drip=grain(vec2(p.x*1.1,p.y*.07));
    vec3 stoneHue=mix(vec3(.90,.94,1.04),vec3(1.08,1.03,.92),b.y);
    s.color*=mix(vec3(1.),stoneHue*(1.+.30*(b.y-.5)),on)*mix(1.,mix(.58,1.,b.x),on);
    s.color*=.80+.24*mid+.26*(broad-.5)+.22*(drip-.4);
    s.color=mix(s.color,s.color*vec3(.86,.90,.76),smoothstep(.55,.8,broad)*.5);
    // Repairs and old weather show as wide patches of another tone.
    float worn=grain3(spot*.26+53.);
    s.color*=mix(vec3(1.),mix(vec3(.88,.86,.83),vec3(1.07,1.06,1.03),smoothstep(.36,.62,worn)),seen(6.,px));
    s.height=on*(.045*b.x+.032*mid);
    s.rough=mix(.96,.78,mid);
  }else if(kind==2){
    // Overlapping tiles: each row rises towards its lower edge.
    float on=seen(.34,px);
    vec2 size=vec2(.30,.38);
    float row=floor(p.y/size.y);
    float run=p.x/size.x+.5*mod(row,2.);
    vec2 f=vec2(fract(run),fract(p.y/size.y));
    float shade=speck(vec2(floor(run),row));
    float lap=smoothstep(.0,.16,f.y)*smoothstep(0.,.10,min(f.x,1.-f.x));
    s.color*=1.+on*(.42*(shade-.5));
    s.color*=mix(1.,mix(.52,1.05,lap),on)*(.80+.40*mid);
    s.color=mix(s.color,vec3(.12,.13,.055),smoothstep(.60,.82,mid*.6+broad*.5)*.4);
    s.height=on*.05*(1.-f.y)*lap;
    s.rough=.72;
  }else if(kind==3){
    float straw=grain(vec2(p.x*16.,p.y*1.3))*.6+grain(vec2(p.x*42.,p.y*2.6))*.4;
    float on=seen(.12,px);
    float course=smoothstep(0.,.3,fract(p.y/1.15+.25*grain(p*.7)));
    s.color*=mix(1.,.62+.76*straw,on)*mix(1.,.9+.1*course,seen(1.1,px))*(.74+.5*mid);
    s.color=mix(s.color,vec3(.13,.13,.05),smoothstep(.56,.8,broad)*.35);
    s.height=.05*straw*on+.03*course;
    s.rough=1.;
  }else if(kind==4){
    float on=seen(.24,px);
    float board=p.x/.26;
    float edge=smoothstep(.0,.09,min(fract(board),1.-fract(board)));
    float shade=speck(vec2(floor(board),5.));
    float fibre=grain(vec2(p.x*24.,p.y*1.1+shade*9.));
    s.color*=mix(1.,(.66+.34*edge)*(.76+.4*shade)*(.80+.4*fibre),on)*(.84+.32*mid);
    s.height=on*(.02*edge+.006*fibre);
    s.rough=.85;
  }else if(kind==5){
    // Joints split the face into slabs at two scales.
    vec3 q=spot*vec3(1.,.55,1.);
    float slab=abs(grain3(q*.085+broad*1.5)-.5)*2.;
    float crack=abs(grain3(q*vec3(.46,.30,.46)+broad*4.+.5*mid)-.5)*2.;
    float fine=cloudy(spot*2.6);
    float strata=grain(vec2(spot.y*.45+broad*5.,broad*3.));
    float wide=seen(4.,px),near=seen(1.3,px),thin=seen(.5,px),close=seen(.4,px);
    s.color*=.63+.19*mix(.7,smoothstep(0.,.65,slab),wide)+.20*mix(.8,smoothstep(0.,.28,crack),thin)
      +.40*(mid-.5)*near+.16*(strata-.5)*wide+.40*(broad-.5)+.4*(fine-.42)*close;
    // A mountainside seen from afar shows ribs and gullies in place of cracks.
    float far=smoothstep(.12,.7,px);
    float rib=crest(grain3(spot*vec3(.021,.012,.021)));
    float gully=crest(grain3(spot.zyx*vec3(.052,.027,.052)+9.));
    s.color*=mix(1.,.62+.34*rib+.30*gully*seen(12.,px),far);
    // Bands of mineral colour and dampness are tied to stone ribs, not a tiled grey texture.
    float mineral=smoothstep(.26,.70,.55*strata+.45*broad);
    float weathered=smoothstep(.48,.82,gully*.50+broad*.50);
    s.color*=mix(vec3(.91,.95,1.06),vec3(1.075,1.025,.90),mineral);
    s.color=mix(s.color,s.color*vec3(.78,.86,.87),weathered*.26);
    s.height=far*(12.*rib*rib*felt(40.,px)+4.5*gully*gully*felt(16.,px))+2.2*smoothstep(0.,.8,slab)*felt(3.2,px)+.32*smoothstep(0.,.6,crack)*felt(.8,px)+.45*mid*felt(1.,px)+.10*fine*felt(.5,px);
    s.rough=.96;
  }else if(kind==6){
    float tuft=cloudy(spot*2.4);
    float blade=grain(spot.xz*11.);
    // Tussocks and scrub break up a meadow seen from afar.
    float scrub=.65*grain(spot.xz*.21+31.)+.35*grain(spot.xz*.49);
    s.color*=.60+.36*broad+.34*mid+.5*(tuft-.5)*seen(.5,px)+.4*(blade-.5)*seen(.1,px);
    s.color=mix(s.color,s.color.ggg*vec3(1.25,1.04,.55),smoothstep(.46,.75,broad)*.45);
    s.color*=mix(1.,mix(1.06,.76,smoothstep(.36,.76,scrub)),seen(5.,px)*smoothstep(.0,.12,color.g-color.r+.05));
    s.height=.10*tuft*felt(1.2,px)+.03*blade*felt(.3,px)+.35*scrub*felt(5.,px);
    s.rough=1.;
  }else if(kind==7){
    float on=seen(.6,px);
    vec2 b=courses(p+.12*vec2(grain(p*1.3),grain(p*1.3+9.)),vec2(.95,.66),.03,max(.02,px*.7));
    s.color*=(1.+on*.26*(b.y-.5))*mix(1.,mix(.62,1.,b.x),on)*(.72+.34*mid+.24*broad);
    s.height=on*.03*b.x;
    s.rough=.88;
  }else if(kind==8){
    float leaf=cloudy(spot*1.5);
    float fine=grain3(spot*5.5);
    s.color*=.42+1.05*leaf*mix(1.,.55+.9*fine,seen(.25,px));
    s.rough=.8;
  }else if(kind==9){
    // The second byte holds the depth in steps of 8 cm, zero stands for a basin.
    float deep=vKind.y>.5?(vKind.y-1.)*.08:1.6;
    float swell=grain(spot.xz*.16+7.);
    float wave=grain(spot.xz*vec2(.55,.42)+3.)*.6+grain(spot.zx*1.7)*.4;
    float ripple=grain(spot.xz*4.3+wave*2.);
    // Shallows let the bed through, and the wet strand is darker than the dry one.
    vec3 bed=mix(vec3(.19,.165,.105),vec3(.105,.11,.075),mid);
    vec3 shoal=mix(color*1.25+vec3(.0,.014,.011),color,smoothstep(.8,6.,deep));
    s.color=mix(bed*.8,shoal*(.86+.22*swell),1.-exp(-1.5*deep));
    // Foam runs along the shore in broken lines.
    if(vKind.y>.5){
      float lap=deep+.5*(wave-.5)+.35*(mid-.5);
      float line=smoothstep(.46,.10,abs(lap-.36)*1.6)*smoothstep(.36,.74,.45*grain(spot.xz*.8+19.)+.55*grain(spot.xz*3.1));
      s.color=mix(s.color,vec3(.52,.56,.55),.6*line*seen(1.6,px));
    }
    s.height=(.07*wave*felt(1.8,px)+.35*swell*felt(6.,px)+.012*ripple*felt(.25,px))*smoothstep(.0,1.2,deep);
    // Waves too small to see still blur what the water mirrors.
    s.rough=mix(.36,.09,seen(1.4,px))+.10*grain(spot.xz*.021+5.);
  }else if(kind==10){
    // One quad holds the frame and the opening; an arch rounds its head.
    float half_=vKind.y*.04,high=vKind.z*.1;
    int form=int(vKind.w+.5);
    bool arched=(form&1)>0,solid=(form&2)>0,framed=(form&4)==0;
    s.glow=(form&8)>0?1.:0.;
    float head=high-half_;
    float d=max(abs(p.x)-half_,max(-p.y,p.y-high));
    if(arched&&p.y>head)d=length(vec2(p.x,p.y-head))-half_;
    if((form&32)>0){
      // Two arcs of twice the half width meet in a point.
      float foot=high-1.732*half_;
      d=p.y>foot?length(vec2(abs(p.x)+half_,p.y-foot))-2.*half_:max(abs(p.x)-half_,-p.y);
    }
    if((form&16)>0)d=length(p-vec2(0.,high*.5))-half_;
    inside=clamp(.5+((framed?.17:0.)-d)/px,0.,1.);
    if(inside==0.)discard;
    float frame=smoothstep(-.02,.02,d);
    float bars=1.-smoothstep(.03,.055,min(abs(p.x),abs(fract(p.y/.6)-.5)*.6))*1.;
    vec3 glass=mix(color,vec3(.16,.14,.11),bars*seen(.3,px));
    if(solid){
      float board=abs(fract(p.x/.3)-.5)*.3;
      vec3 niche=color*(.8+.3*mid)*mix(.5,1.,smoothstep(0.,-.7,d))*mix(1.,.72,smoothstep(0.,high,p.y));
      glass=color*(.7+.5*mid)*mix(1.,.55+.45*smoothstep(.0,.03,board),seen(.3,px))*mix(1.,.45,smoothstep(.05,.02,abs(p.x)));
      // A pale filling is a blind arch of stone, not a door.
      if(s.glow<.5)glass=mix(glass,niche,smoothstep(.2,.26,color.g));
    }
    s.color=mix(glass,vec3(.56,.53,.47)*(.8+.4*mid),frame);
    s.rough=mix(solid?.7:.18,.9,frame);
    s.height=.12*frame;
  }else if(kind==11){
    s.metal=.85;
    s.color*=.8+.4*mid;
    s.rough=.34+.2*mid;
  }else if(kind==12){
    s.glow=1.;
    s.color*=.7+.6*mid;
    if(vKind.y>.5){
      // Molten rock: plates of dark crust with fire in the cracks, cooler towards the banks.
      float heart=(vKind.y-1.)/254.;
      float drift=grain(p*.045)*3.;
      float crack=abs(grain(p*vec2(.15,.085)+drift)-.5)*2.;
      float vein=abs(grain(p*vec2(.47,.31)+drift*2.+5.)-.5)*2.;
      float heat=max(smoothstep(.46,.02,crack),.75*smoothstep(.34,.0,vein));
      heat=mix(.52,heat,seen(5.,px));
      heat=clamp(heat+.5*smoothstep(.55,1.,heart)-.25,0.,1.)*smoothstep(.02,.42,heart+.34*(mid-.5));
      s.color=mix(vec3(.026,.012,.009),mix(vec3(.50,.045,.006),vec3(1.05,.36,.055),heat*heat),smoothstep(.04,.5,heat));
      s.height=.5*(1.-heat)*felt(5.,px);
    }
  }else if(kind==13){
    // Hard black stone without a joint.
    s.color*=.7+.6*mid;
    s.height=.05*mid;
    s.rough=.40+.24*broad;
  }else if(kind==14){
    // Farmland: strips in their own shades, ploughed along or across, with hedges between.
    vec2 g=mat2(.94,.34,-.34,.94)*spot.xz/vec2(74.,48.)+.35*(broad-.5);
    g.x+=.37*mod(floor(g.y),3.);
    vec2 cell=floor(g),e=min(fract(g),1.-fract(g))*vec2(74.,48.);
    float pick=speck(cell),way=speck(cell+7.);
    vec2 r=way>.5?p:p.yx;
    float furrow=sin(dot(r,vec2(.94,.34))*2.4);
    vec3 crop=pick<.3?vec3(1.3,1.12,.74):pick<.55?vec3(.80,.95,.66):pick<.75?vec3(.96,.80,.70):vec3(.98,1.06,.80);
    // Hedgerows swell into bushes and leave gaps.
    float hedge=smoothstep(2.4,1.,min(e.x,e.y)+4.5*(mid-.5))*smoothstep(.22,.42,grain(spot.xz*.11));
    s.color*=crop*(.82+.30*mid+.12*furrow*seen(1.5,px));
    s.color=mix(s.color,vec3(.055,.085,.025)*(.6+.8*mid),hedge*.8);
    s.color*=1.+.4*(grain(spot.xz*5.)-.5)*seen(.2,px);
    s.height=.05*furrow*seen(1.5,px)*(1.-hedge)+.8*hedge*mid*felt(2.4,px);
    s.rough=1.;
  }else{
    // White water: threads that part towards a ragged edge. The second byte is its thickness, the third marks drops.
    float thick=vKind.y>.5?(vKind.y-1.)/254.:1.;
    if(vKind.z>.5){
      float cloud=cloudy(spot*.35);
      veil=.5*thick*facing*facing*smoothstep(.22,.62,cloud);
      s.color=color*(.9+.3*cloud);
      s.rough=1.;
    }else{
      float level=smoothstep(.75,.97,abs(upward));
      // Foam on a stream is drawn out along its way.
      float broken=.6*cloudy(vec3(p*vec2(1.5,.34),4.))+.4*cloudy(vec3(p*vec2(4.2,1.1),9.));
      float thread=grain(vec2(p.x*1.7,p.y*.10))*.45+grain(vec2(p.x*4.6,p.y*.26))*.33+grain(vec2(p.x*12.,p.y*.7))*.22;
      float fall=mix(thread,broken,level);
      // Foam fades out in the calm water between the threads.
      inside=smoothstep(-.10,.35,thick-mix(.62,.95,level)*smoothstep(.75,.25,fall));
      if(inside==0.)discard;
      s.color=mix(vec3(.16,.23,.25),color*1.25,smoothstep(.22,.62,fall+.12*thick));
      s.height=.35*fall*felt(.9,px);
      s.rough=.55;
    }
  }
  return s;
}
vec3 bump(vec3 n,vec3 view,float height){
  vec3 dx=dFdx(view),dy=dFdy(view);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(dx,a);
  vec3 grad=sign(det)*(dFdx(height)*a+dFdy(height)*b);
  // Steep pixels at the edge of a joint would sparkle.
  return normalize(max(abs(det),1e-9)*n-clamp(grad,-abs(det)*1.1,abs(det)*1.1));
}`;

/**
 * One material for a whole city: the kind of each face picks its pattern.
 * Clouds of drops take a see-through copy.
 */
export function cityMaterial(air: Air, drops = false) {
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    transparent: drops,
    depthWrite: !drops,
    alphaToCoverage: !drops,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 _tint;
attribute vec2 _uv;
attribute vec4 _kind;
varying vec4 vTint;
varying vec2 vMetres;
varying vec4 vKind;
varying vec3 vSpot;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vTint=vec4(_tint.rgb*_tint.rgb,_tint.a);
vMetres=_uv*.02;
vKind=_kind;
${openSpray(0.45)}
vSpot=(modelMatrix*vec4(transformed,1.)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACES}\n${LEAF_AT}`)
      .replace(
        '#include <map_fragment>',
        `float px=max(length(dFdx(vSpot)),length(dFdy(vSpot)));
int kind=int(vKind.x+.5);
vec3 tint=vTint.rgb;
float relief=1.;
upward=(vec4(normalize(vNormal),0.)*viewMatrix).y;
facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
// Steep turf that is not brown earth shows rock. No relief where that choice flips.
float earthy=(tint.r-tint.b)/max(tint.r,.01);
bool ledge=kind==5||(kind==6&&upward<.8&&earthy<.5);
if(kind==6)relief=smoothstep(.0,.07,min(abs(upward-.8)+step(.57,earthy),abs(earthy-.5)+step(.87,upward)));
float ragged=0.;
if(ledge){
  // Turf creeps into the ledges in ragged edges, not in the straight ones of the mesh.
  float green=smoothstep(-.06,.16,(tint.g-tint.r)/max(tint.g,.01));
  ragged=smoothstep(.40,.60,green+1.3*(.6*grain3(vSpot*.33+11.)+.4*grain(vSpot.xz+vSpot.y)-.5)*seen(2.,px));
  float between=4.*green*(1.-green);
  float grey=dot(tint,vec3(.3,.5,.2));
  tint=mix(tint,mix(vec3(1.22,1.14,1.02)*grey,vec3(.86,1.,.42)*grey,ragged),between*.8);
  kind=5;
}
// A spray of leaves is a picture on a square, and the heart of a crown behind it needs no detail.
bool spray=kind==8&&vKind.y>.5;
bool heart=kind==8&&!spray&&vKind.z>.5;
vec4 leaf=vec4(.5);
if(spray){
  leaf=leafAt(vMetres,vKind);
  if(sortOf(vKind)>3.5)veil=leaf.a*mod(floor(vKind.w+.5),32.)/31.;
  // From afar the holes between the leaves close up.
  else inside=clamp(.5+(leaf.a-mix(.5,.3,smoothstep(.01,.08,px/halfOf(vKind))))/max(fwidth(leaf.a),.06),0.,1.);
  if(inside==0.)discard;
}
Surface surface=Surface(tint*(spray?1.8*leaf.r:.8),.82,0.,0.,0.);
// Fire is pale in its heart and red at its rim.
if(spray&&sortOf(vKind)==3.)surface=Surface(mix(tint*vec3(1.,.5,.4),vec3(1.,.52,.11),leaf.r*leaf.r),1.,0.,0.,.25+.85*leaf.r);
if(!spray&&!heart)surface=surfaceAt(kind,tint,vMetres,vSpot,px);
if(ragged>.02){
  // The turf lies over the relief of the rock, so the height has no step.
  surface.color=mix(surface.color,surfaceAt(6,tint,vMetres,vSpot,px).color,ragged);
  relief*=1.-.75*ragged;
}
diffuseColor=vec4(max(surface.color,0.),veil*inside);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=surface.rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=surface.metal;')
      .replace(
        '#include <normal_fragment_maps>',
        `if(spray&&veil==1.){
  // Every leaf has a slant of its own on the round of the crown.
  normal=normalize(normal+.55*vec3(leaf.gb*2.-1.,.25)+vec3(.35*vMetres/halfOf(vKind),0.));
}else if(kind==8&&!heart&&!spray){
  // Leaves thin out towards the outline of a crown.
  float rim=abs(dot(normal,normalize(vViewPosition)));
  if(rim<(.62*grain3(vSpot*.9+5.)+.42*grain3(vSpot*2.6))*seen(1.,px))discard;
  // The underside of a crown lies in its own shade.
  diffuseColor.rgb*=mix(.62,1.2,smoothstep(-.5,.8,(vec4(normal,0.)*viewMatrix).y));
  // Clumps of leaves face every way.
  vec3 q=vSpot*1.7;
  vec3 stir=vec3(grain3(q),grain3(q+13.),grain3(q+29.))-.5;
  vec3 fine=vec3(grain3(q*3.1),grain3(q*3.1+13.),grain3(q*3.1+29.))-.5;
  normal=normalize(normal+1.1*stir*seen(1.2,px)+.9*fine*seen(.4,px));
}else if(veil<1.)normal=normalize((viewMatrix*vec4(sun+vec3(0.,1.,0.),0.)).xyz);
else normal=normalize(mix(normal,bump(normal,-vViewPosition,surface.height),relief));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance=surface.color*surface.glow*1.7;',
      )
      .replace(
        '#include <aomap_fragment>',
        `float open=vTint.a;
// Light bounced between walls keeps corners warm.
vec3 shade=mix(vec3(open),vec3(1.),vec3(.16,.12,.08)*(1.-open));
reflectedLight.indirectDiffuse*=shade;
reflectedLight.indirectSpecular*=open*open;
reflectedLight.directDiffuse*=mix(.72,1.,open);
// Shadows of clouds lie over the land.
float cover=smoothstep(.40,.62,.65*grain(vSpot.xz*.0036+5.)+.35*grain(vSpot.xz*.0105));
// Relief must not catch the sun on a side turned away from it.
if(kind!=8&&veil==1.)reflectedLight.directDiffuse*=smoothstep(.02,.20,dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),(viewMatrix*vec4(sun,0.)).xyz));
// Smooth water would throw the sun back as a white sheet, so only glints stay bright.
if(kind==9)reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.03+.2*smoothstep(.62,.8,grain(vSpot.xz*1.3))*seen(1.2,length(fwidth(vSpot.xz)))));
reflectedLight.directDiffuse*=1.-.45*cover*smoothstep(0.,.5,clouds);
if(kind==8){
  vec3 dir=normalize(vSpot-cameraPosition);
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.9,1.,.35)*(spray?.3:.5)*pow(max(dot(dir,sun),0.),3.)*open;
}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
vec3 sight=vSpot-cameraPosition;
if(kind==9&&stars>.5){
  // Still water holds the stars.
  vec3 fro=normalize(sight);
  vec3 stir=vec3(grain(vSpot.xz*.35)-.5,0.,grain(vSpot.zx*.35+9.)-.5);
  gl_FragColor.rgb+=1.1*starlight(reflect(fro,normalize(vec3(0.,1.,0.)+.012*stir)))*mix(.08,1.,pow(1.-abs(fro.y),4.));
}
// Water reflects the colour of the sky at a shallow angle while keeping the bed at steep angles.
if(kind==9&&stars<.5){
  float fresnel=.025+.42*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);
  vec3 skyRay=vec3(sight.x,abs(sight.y)+.05,sight.z);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(skyRay),fresnel);
}
// Haze depends on the average altitude of the ray: looking downhill does not turn a high ridge into fog.
float rayAltitude=max(0.,(cameraPosition.y+vSpot.y)*.5);
float lost=1.-exp(-density*length(sight)*mix(1.,.35,smoothstep(0.,420.,rayAltitude)));
gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(sight),lost);`,
      );
  };
  return material;
}

/**
 * Takes the clouds of drops and smoke out of a city: the same corners under an index of their own.
 * Leaves go to the end of what stays, so that walls and hearts of crowns hide most of them unpainted.
 */
export function dropsOf(city: BufferGeometry): BufferGeometry | undefined {
  const kinds = city.getAttribute('_kind');
  const index = city.index;
  if (!kinds || !index) return;
  const solid: number[] = [];
  const sprays: number[] = [];
  const drops: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const corner = index.getX(i);
    const kind = kinds.getX(corner);
    const spray = kind === LEAVES && kinds.getY(corner) > 0;
    const cloudy =
      kind === WHITE_WATER ? kinds.getZ(corner) === 1 : spray && isSmoke(kinds.getZ(corner));
    const side = cloudy ? drops : spray ? sprays : solid;
    side.push(corner, index.getX(i + 1), index.getX(i + 2));
  }
  city.setIndex(solid.concat(sprays));
  if (!drops.length) return;
  const cloud = new BufferGeometry();
  for (const [name, values] of Object.entries(city.attributes)) cloud.setAttribute(name, values);
  cloud.setIndex(drops);
  return cloud;
}
