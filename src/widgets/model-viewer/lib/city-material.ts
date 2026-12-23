import { MeshStandardMaterial, type Color, type IUniform, type Vector3 } from 'three';

export interface Air {
  /** Direction towards the sun. */
  sun: IUniform<Vector3>;
  haze: IUniform<Color>;
  /** Haze around the sun. */
  shine: IUniform<Color>;
  /** Share of the view lost per metre. */
  density: IUniform<number>;
}

/** Colour of the air in a direction, shared with the sky. */
export const AIR = /* glsl */ `
uniform vec3 sun;
uniform vec3 haze;
uniform vec3 shine;
vec3 airColor(vec3 dir){
  float glare=pow(max(dot(normalize(dir),sun),0.),5.);
  return mix(haze,shine,glare*.7);
}`;

// Kinds follow tools/cities/kit.py.
const SURFACES = /* glsl */ `
varying vec4 vTint;
varying vec2 vMetres;
varying vec4 vKind;
varying vec3 vSpot;
uniform float density;
${AIR}
float speck(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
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
struct Surface{vec3 color;float rough;float metal;float height;float glow;};
// Blocks in shifted courses: x is the joint, y the shade of one block.
vec2 courses(vec2 p,vec2 size,float joint,float soft){
  float row=floor(p.y/size.y);
  float run=p.x/size.x+.5*mod(row,2.)+.3*speck(vec2(row,3.));
  vec2 f=vec2(fract(run),fract(p.y/size.y));
  vec2 edge=min(f,1.-f)*size;
  return vec2(smoothstep(joint-soft,joint+soft,min(edge.x,edge.y)),speck(vec2(floor(run),row)));
}
Surface surfaceAt(int kind,vec3 color,vec2 p,vec3 spot,float px){
  Surface s=Surface(color,.9,0.,0.,0.);
  float broad=cloudy(spot*.09);
  float mid=cloudy(spot*.7);
  if(kind==0){
    // Plaster stained by rain.
    float drip=grain(vec2(p.x*1.7,p.y*.16));
    s.color*=.86+.20*mid+.12*(drip-.5)+.12*(broad-.5);
    s.height=.012*mid;
  }else if(kind==1){
    float on=seen(.6,px);
    vec2 b=courses(p,vec2(1.45,.62),.022,max(.012,px*.7));
    float drip=grain(vec2(p.x*1.1,p.y*.07));
    s.color*=(1.+on*(.20*(b.y-.5)))*mix(1.,mix(.62,1.,b.x),on);
    s.color*=.80+.24*mid+.26*(broad-.5)+.22*(drip-.4);
    s.color=mix(s.color,s.color*vec3(.86,.90,.76),smoothstep(.55,.8,broad)*.5);
    s.height=on*(.035*b.x+.02*mid);
    s.rough=.86;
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
    float crack=abs(grain3(q*.38+broad*3.)-.5)*2.;
    float fine=cloudy(spot*2.6);
    float strata=grain(vec2(spot.y*.45+broad*5.,broad*3.));
    float wide=seen(4.,px),near=seen(1.3,px),close=seen(.4,px);
    s.color*=.56+.26*mix(.75,smoothstep(0.,.3,slab),wide)+.20*mix(.8,smoothstep(0.,.28,crack),near)
      +.40*(mid-.5)*near+.16*(strata-.5)*wide+.40*(broad-.5)+.4*(fine-.42)*close;
    s.height=2.2*smoothstep(0.,.7,slab)*wide+(.45*smoothstep(0.,.7,crack)+.4*mid)*seen(.7,px)+.10*fine*close;
    s.rough=.96;
  }else if(kind==6){
    float tuft=cloudy(spot*2.4);
    float blade=grain(spot.xz*11.);
    s.color*=.62+.40*broad+.36*mid+.5*(tuft-.5)*seen(.5,px)+.4*(blade-.5)*seen(.1,px);
    s.color=mix(s.color,s.color.ggg*vec3(1.35,1.08,.52),smoothstep(.46,.75,broad)*.5);
    s.height=.10*tuft*seen(.5,px)+.03*blade*seen(.1,px);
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
    s.color*=.34+1.05*leaf*mix(1.,.55+.9*fine,seen(.25,px));
    s.rough=.8;
  }else if(kind==9){
    float wave=grain(spot.xz*.5+3.)*.6+grain(spot.xz*1.7)*.4;
    s.color*=.8+.3*broad;
    s.height=.10*wave*seen(1.4,px);
    s.rough=.09;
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
    if(d>(framed?.17:0.))discard;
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
    vec3 crop=pick<.3?vec3(1.5,1.2,.75):pick<.55?vec3(.75,.95,.6):pick<.75?vec3(.95,.72,.62):vec3(1.,1.12,.8);
    float hedge=smoothstep(2.6,1.2,min(e.x,e.y)+2.*(mid-.5));
    s.color*=crop*(.82+.30*mid+.12*furrow*seen(1.5,px));
    s.color=mix(s.color,vec3(.055,.085,.025)*(.6+.8*mid),hedge*.85);
    s.color*=1.+.4*(grain(spot.xz*5.)-.5)*seen(.2,px);
    s.height=.05*furrow*seen(1.5,px)*(1.-hedge)+.8*hedge*mid*seen(1.6,px);
    s.rough=1.;
  }else{
    float fall=grain(vec2(p.x*2.2,p.y*.22))*.6+grain(vec2(p.x*6.,p.y*.5))*.4;
    s.color*=.55+.75*fall;
    s.height=.3*fall;
    s.rough=.5;
  }
  return s;
}
vec3 bump(vec3 n,vec3 view,float height){
  vec3 dx=dFdx(view),dy=dFdy(view);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(dx,a);
  vec3 grad=sign(det)*(dFdx(height)*a+dFdy(height)*b);
  // Steep pixels at the edge of a joint would sparkle.
  return normalize(max(abs(det),1e-9)*n-clamp(grad,-abs(det)*1.4,abs(det)*1.4));
}`;

/** One material for a whole city: the kind of each face picks its pattern. */
export function cityMaterial(air: Air) {
  const material = new MeshStandardMaterial({ color: 0xffffff });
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
vSpot=(modelMatrix*vec4(position,1.)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACES}`)
      .replace(
        '#include <map_fragment>',
        `float px=max(length(dFdx(vSpot)),length(dFdy(vSpot)));
int kind=int(vKind.x+.5);
Surface surface=surfaceAt(kind,vTint.rgb,vMetres,vSpot,px);
diffuseColor.rgb=max(surface.color,0.);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=surface.rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=surface.metal;')
      .replace(
        '#include <normal_fragment_maps>',
        `if(kind==8){
  // Leaves thin out towards the outline of a crown.
  float rim=abs(dot(normal,normalize(vViewPosition)));
  if(rim<.62*grain3(vSpot*2.2)*seen(1.,px))discard;
  // Clumps of leaves face every way.
  vec3 q=vSpot*1.7;
  vec3 stir=vec3(grain3(q),grain3(q+13.),grain3(q+29.))-.5;
  vec3 fine=vec3(grain3(q*3.1),grain3(q*3.1+13.),grain3(q*3.1+29.))-.5;
  normal=normalize(normal+1.1*stir*seen(1.2,px)+.9*fine*seen(.4,px));
}else normal=bump(normal,-vViewPosition,surface.height);`,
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
if(kind==8){
  vec3 dir=normalize(vSpot-cameraPosition);
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.9,1.,.35)*.5*pow(max(dot(dir,sun),0.),3.)*open;
}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
vec3 sight=vSpot-cameraPosition;
float lost=1.-exp(-density*length(sight)*mix(1.,.35,smoothstep(0.,420.,vSpot.y)));
gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(sight),lost);`,
      );
  };
  return material;
}
