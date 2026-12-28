import { AddEquation, CustomBlending, Mesh, OneFactor, OneMinusSrcAlphaFactor } from 'three';
import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  ShaderMaterial,
  type IUniform,
} from 'three';
import { geography } from './landscape';
import { chance } from '@shared/lib';

/** Kinds of billboard. */
const PUFF = 0;
const LEAF = 1;
const LIGHT = 2;

/** Where Telperion and Laurelin stand. */
export const TREE_FEET = [
  [-1174, 741],
  [-1110, 750],
] as const;

export interface Leaf {
  /** East, north and up from the foot of the trunk. */
  at: readonly [number, number, number];
  /** Light that reaches the place, 0 to 1. */
  shade: number;
  /** 0 for Telperion, 1 for Laurelin. */
  tree: number;
}

const vertex =
  geography +
  `
attribute vec3 anchor;
attribute vec4 seed;
attribute float kind;
attribute vec4 leaf;
varying vec2 uvs;
varying vec4 tone;
varying vec3 make;
varying float clearance;
varying vec3 spray;
const vec2 tower=vec2(1700.,864.);

float pulse(float a,float b,float c,float d){
  return smoothstep(a,b,phase)*(1.-smoothstep(c,d,phase));
}
// Particles are born in rounds. The age follows from the phase, so smoke can flow backwards.
float ageOf(float rounds){
  return fract(phase*rounds+seed.x);
}
void main(){
  uvs=position.xy*2.;
  make=vec3(kind,seed.y*7.,seed.z);
  float order=seed.w;
  vec3 at=vec3(0.);
  float size=0.;
  tone=vec4(0.);
  float turn=seed.y*6.283;
  vec2 around=vec2(cos(turn),sin(turn));

  vec2 sway=vec2(0.);
  spray=vec3(0.);
  if(kind==1.){
    float gold=anchor.z;
    float height=mix(66.,60.,gold);
    float lit=eventId==2?treeLightAt(gold,phase+.035*(seed.y-.5)):trees;
    float wither=eventId==2?smoothstep(treeDrainStart(gold)+.04,treeDrainEnd(gold)+.23,phase+.12*(seed.z-.5)):0.;
    float opacity=treePresence();
    // Each spray follows the same bent limbs as the wood. Once it lets go,
    // it keeps that release point and falls under gravity, with a little wind.
    vec3 local=vec3(leaf.x,leaf.z,-leaf.y);
    float detached=0.;
    if(eventId==2){
      float release=treeDrainStart(gold)+.10+.23*seed.x+.07*leaf.z/height;
      release+=.12*step(.84,seed.z);
      detached=clamp((phase-release)/(.23+.13*seed.y),0.,1.);
      local=treeBent(local,height,gold,min(phase,release));
      float descent=detached*detached;
      local.y=mix(local.y,.5+.8*seed.z,descent);
      float drift=sin(detached*15.+seed.y*30.)*detached;
      local.x+=detached*(5.+10.*seed.z)+2.1*drift;
      local.z+=detached*(seed.y-.5)*10.+1.6*sin(detached*12.+seed.z*20.)*detached;
      opacity*=1.-smoothstep(.79,1.,detached);
    }
    local.x+=.28*sin(time*.6+seed.y*20.)*(1.-detached);
    at=vec3(anchor.x,-anchor.y,max(0.,terrain(anchor.xy).x))+poised(vec3(local.x,-local.z,local.y));
    // Blossom sits on the outside of the crown, where the light is.
    float bloom=step(.72-.34*leaf.w,seed.x);
    size=(6.4+3.6*seed.z)*(1.-.13*wither);
    spray=vec3(bloom,1.-gold,wither);
    vec3 shine=mix(mix(vec3(.52,.58,.64),vec3(1.14,1.15,1.17),leaf.w),mix(vec3(.78,.64,.40),vec3(1.27,1.10,.86),leaf.w),gold);
    shine*=1.+.12*bloom;
    vec3 dry=mix(vec3(.20,.19,.18),vec3(.38,.28,.15),gold);
    tone=vec4(mix(dry,shine,lit),opacity);
    // Golden clusters hang, everything else grows every way.
    if(bloom>.5 && gold>.5) sway=vec2(1.,.45*(seed.y-.5)+.55*detached*sin(seed.z*30.+detached*14.));
  }else if(kind==2.){
    if(anchor.z<2. && eventId!=0 && eventId!=1 && eventId!=2){ size=0.; }
    else if(anchor.z<2.){
      // The vessel and its light share precisely the crowned length's motion.
      // Its range contracts as it comes down to the land, with a brief final flare.
      float south=anchor.z;
      vec3 head=lampHead(south);
      float power=(south<.5?beacons.x:beacons.y)*(1.+1.25*lampBreak(south));
      at=vec3(anchor.x,-anchor.y,max(0.,terrain(anchor.xy).x))+poised(vec3(head.x,-head.z,head.y));
      make.z=.16+.32*lampBreak(south);
      size=mix(124.,245.,smoothstep(0.,lampHeight,head.y))*sqrt(power);
      tone=vec4(south<.5?vec3(.56,.76,1.):vec3(1.,.66,.28),power);
    }else if(anchor.z<4.){
      float warm=anchor.z-2.;
      float lit=treeLight(warm);
      vec3 glow=vec3(0.,44.,0.);
      if(eventId==2) glow=treeBent(glow,mix(66.,60.,warm),warm,phase);
      at=vec3(anchor.x,-anchor.y,max(0.,terrain(anchor.xy).x))+poised(vec3(glow.x,-glow.z,glow.y));
      size=145.;
      tone=vec4(mix(vec3(.46,.62,.78),vec3(.90,.58,.20),warm)*.40,lit);
    }else if(eventId==2){
      // The Moon goes first, the Sun follows. Both climb out of the West.
      float sun=anchor.z-4.;
      float path=smoothstep(mix(.41,.63,sun),mix(1.04,1.10,sun),phase);
      at=vec3(-1560.+path*mix(1750.,1250.,sun),-660.+mix(260.,-60.,sun)*path,520.*sin(path*1.9));
      size=mix(280.,580.,sun);
      tone=vec4(mix(vec3(.60,.70,.86),vec3(1.,.70,.32),sun),
        smoothstep(.0,.08,path)*(1.-smoothstep(.86,.97,phase)));
      make.y=mix(1.,2.,sun);
      make.z=1.;
    }
  }else if(eventId==1){
    // A strike throws a short ballistic shower of stone, then a low rolling
    // pressure bank and a slower, wind-bent column. None follows the lamp's glow.
    float south=step(.5,order);
    float group=fract(order*2.);
    float struck=lampImpact(south);
    vec2 strikeAt=lampStrikePoint(south);
    float dir=mix(-1.,1.,south);
    if(group<.20){
      float since=clamp((phase-struck-.026*seed.x)/.18,0.,1.);
      float rise=4.*since*(1.-since);
      float rush=1.-pow(1.-since,2.15);
      vec2 ground=strikeAt+around*(15.+rush*(48.+100.*seed.z))+vec2(-dir*22.*seed.y,0.);
      at=vec3(ground.x,-ground.y,max(0.,terrain(ground).x)+1.5+rise*(22.+54.*seed.z));
      size=3.+8.*seed.y;
      make.x=3.;
      tone=vec4(mix(vec3(.30,.28,.26),vec3(.70,.36,.14),(1.-smoothstep(.0,.16,since))*.58),
        smoothstep(0.,.025,since)*(1.-smoothstep(.69,1.,since))*.92);
    }else if(group<.65){
      float since=clamp((phase-struck-.045*seed.x)/.34,0.,1.);
      float rush=1.-pow(1.-since,2.7);
      vec2 ground=strikeAt+around*vec2(1.,.82)*(24.+rush*(60.+190.*seed.z));
      at=vec3(ground.x,-ground.y,max(0.,terrain(ground).x)+3.+rush*(9.+31.*seed.y));
      at.x+=since*since*18.;
      size=(22.+29.*seed.z)*(.55+1.65*rush);
      tone=vec4(mix(vec3(.40,.31,.23),vec3(.30,.27,.24),since),
        smoothstep(0.,.07,since)*(1.-smoothstep(.44,1.,since))*.68);
    }else{
      float since=clamp((phase-struck-.025-.09*seed.x)/.42,0.,1.);
      float rise=1.-pow(1.-since,1.55);
      vec2 ground=strikeAt+around*(8.+rise*(28.+56.*seed.z));
      at=vec3(ground.x,-ground.y,max(0.,terrain(ground).x)+5.+rise*(65.+125.*seed.y));
      at.x+=since*since*(35.+58.*seed.z);
      size=(21.+40.*seed.z)*(.65+1.65*rise);
      vec3 smoke=mix(vec3(.18,.16,.15),vec3(.31,.29,.27),since);
      vec3 warm=mix(vec3(.72,.32,.10),smoke,smoothstep(.0,.22,since));
      tone=vec4(warm,smoothstep(0.,.05,since)*(1.-smoothstep(.49,1.,since))*.64);
    }
  }else if(eventId==2){
    // A thin winding bank approaches along the ground, climbs around the
    // wounded crowns, then drifts away. It is Unlight, not two black spheres.
    float creep=smoothstep(.045+.075*seed.x,.34+.055*seed.z,phase);
    float disperse=smoothstep(.42,.78,phase+.04*(seed.y-.5));
    float gold=step(.5,order);
    vec2 centre=gold>.5?vec2(-1110.,750.):vec2(-1174.,741.);
    vec2 goal=centre+around*vec2(32.,22.)*sqrt(seed.z)*(.62+.58*seed.x);
    vec2 lair=vec2(-1108.+110.*(seed.y-.5),920.+60.*seed.z);
    vec2 route=mix(lair,goal,creep)+vec2(13.*sin(creep*4.+seed.y*7.),0.);
    route+=disperse*vec2(75.+64.*seed.z,38.*(seed.y-.5));
    float groundHeight=max(0.,terrain(route).x);
    at=vec3(route.x,-route.y,groundHeight+3.+creep*(9.+38.*seed.x)+disperse*28.*seed.z);
    size=(10.+16.*seed.z)*(.65+1.1*creep+.6*disperse);
    tone=vec4(mix(vec3(.025,.023,.037),vec3(.15,.14,.15),disperse),
      smoothstep(.04,.15,phase)*(1.-smoothstep(.39,.76,phase))*(.035+.060*creep));
  }else if(eventId==3){
    // Thangorodrim breaks in dust and fire.
    float since=clamp((phase-.13-.09*seed.x)/.36,0.,1.);
    float rush=1.-pow(1.-since,2.4);
    vec2 base=angband+(seed.yz-.5)*vec2(110.,40.);
    float high=step(seed.x,.55);
    at=vec3(base.x,-base.y,20.);
    at.xy+=around*rush*mix(170.,52.,high)*(.15+.85*sqrt(seed.z));
    at.z+=rush*mix(24.,190.,high)*(.35+.65*seed.z);
    at.x+=70.*since*since*(.4+seed.z);
    size=(26.+46.*seed.z)*(.4+1.4*rush);
    tone=vec4(mix(vec3(.17,.155,.15),vec3(1.35,.42,.09),1.-smoothstep(.0,.22,since)),
      smoothstep(0.,.05,since)*(1.-smoothstep(.45,1.,since))*.66);
  }else if(eventId==4){
    // Spray hangs around the rising shores.
    float ring=mix(30.,140.,smoothstep(.2,.7,phase))*(.35+.75*seed.z);
    float age=ageOf(5.);
    at=vec3(meneltarma.x+10.,-meneltarma.y-12.,3.);
    at.xy+=around*ring*vec2(1.12,.86);
    at.z+=22.*age;
    size=(16.+26.*seed.y)*(.5+.9*age);
    tone=vec4(vec3(.80,.86,.88),pulse(.14,.26,.52,.76)*sin(age*3.1416)*.10);
  }else if(eventId==5){
    if(order<.39){
      // Low, cold vapour is born at the opening lip and then drifts independently.
      // Birth time freezes the throat's age: nothing teleports as the gulf closes.
      float age=ageOf(4.2);
      float born=phase-age/4.2;
      float y=765.+(seed.z-.5)*640.;
      float gulfOpen=gulfActivity(y,born);
      float side=seed.y<.5?-1.:1.;
      float x=chasmLine(y)+side*gulfWidth(y,gulfOpen)*(.9+.26*seed.x);
      float rise=1.-pow(1.-age,2.);
      at=vec3(x+27.*age*age,-y-6.*age,1.+17.*rise*(.6+.4*seed.y));
      size=(7.+13.*seed.z)*(.58+1.25*rise);
      float alive=smoothstep(.0,.10,age)*(1.-smoothstep(.50,1.,age));
      tone=vec4(mix(vec3(.32,.42,.47),vec3(.66,.77,.81),age),gulfOpen*alive*.22);
    }else{
      // Each spray is launched from a particular crest at its own birth phase.
      // Its small ballistic arch, wind drift and fade happen in world coordinates.
      float train=order<.76?0.:order<.91?1.:2.;
      float age=ageOf(9.8);
      float born=phase-age/9.8;
      float angle=mix(-1.63,1.63,seed.z);
      vec2 ray=vec2(cos(angle),sin(angle)/.80);
      float radius=swellFrontAt(born,train)-7.+(seed.y-.5)*14.;
      vec2 source=gulf+ray*radius;
      float coast=decode(texture2D(previousMap,(source-bounds.xy)/bounds.zw));
      source-=ray*(18.*exp(-abs(coast)/14.)+22.*smoothstep(-2.,16.,coast));
      float level=seaLevelAt(source,born);
      float water=seaLevel(source)-terrain(source).x;
      vec2 p=source+ray*(5.+12.*seed.y)*age+vec2(20.,-5.)*age*age;
      float arc=4.*age*(1.-age);
      at=vec3(p.x,-p.y,max(0.,level)+1.2+(7.+9.*seed.y)*arc);
      size=(2.0+4.2*seed.y)*(.65+1.2*age);
      float alive=smoothstep(.0,.10,age)*(1.-smoothstep(.54,1.,age));
      float lift=wavePowerAt(born,train)*smoothstep(1.,7.,level);
      tone=vec4(vec3(.76,.86,.89),lift*smoothstep(-3.,2.,water)*alive*.22);
    }
  }else if(eventId==6){
    if(order<.29){
      // Several continuous convective jets share the vent. Rising ash
      // expands, cools and bends gradually in the wind; later births cease.
      float age=ageOf(4.1);
      float born=phase-age/4.1;
      float power=smoothstep(.015,.12,born)*(1.-smoothstep(.52,.73,born));
      float rise=1.-pow(1.-age,1.30);
      float rim=max(0.,terrain(orodruin+vec2(5.,0.)).x);
      at=vec3(orodruin.x,-orodruin.y,rim+1.);
      at.xy+=around*(1.8+rise*rise*(14.+33.*seed.z));
      at.z+=rise*(83.+80.*seed.z);
      at.x+=age*age*(28.+105.*smoothstep(.57,.83,phase));
      size=(5.5+10.*seed.z)*(.65+2.30*rise);
      vec3 ash=mix(vec3(.17,.15,.14),vec3(.36,.32,.29),age);
      vec3 hot=mix(vec3(.69,.27,.086),ash,smoothstep(.0,.15,age));
      hot=mix(hot,ash,smoothstep(.44,.69,born));
      tone=vec4(hot,power*smoothstep(.0,.05,age)*(1.-smoothstep(.51,1.,age))*.52);
    }else if(order<.81){
      // Three tied waves, rather than scenery-wide smoke balls: crown seams
      // at the first fracture, dust following falling shafts, and rolling
      // impact fronts along the hill exactly as the lower walls arrive.
      float family=fract((order-.29)/.52);
      float upper=1.-step(.37,family);
      float impact=step(.67,family);
      float born=mix(mix(.49,.37,upper),.61,impact)+seed.x*mix(.10,.13,impact);
      float span=mix(mix(.28,.24,upper),.35,impact);
      float age=clamp((phase-born)/span,0.,1.);
      float rush=1.-exp(-3.0*age);
      float remaining=1.-smoothstep(.52,1.,age);
      float summit=max(0.,terrain(tower).x);
      float radius=mix(mix(7.,4.,upper),20.,impact);
      radius+=rush*mix(mix(30.,13.,upper),60.,impact)*(0.42+.58*seed.z);
      vec2 p=tower+around*radius+vec2(9.*age*age,0.);
      float floor=max(0.,terrain(p).x);
      float seamHeight=mix(22.+29.*seed.y,54.+17.*seed.y,upper);
      float fall=age*age;
      float z=mix(summit+seamHeight*(1.-.84*fall),floor+3.+(9.+11.*seed.y)*rush,impact);
      at=vec3(p.x,-p.y,max(floor+2.,z));
      at.z+=mix(3.2,1.8,impact)*sin(age*3.1416);
      size=mix(mix(4.5,2.6,upper),8.5,impact)*(1.+2.15*rush)*(0.72+.56*seed.y);
      vec3 dust=mix(vec3(.26,.22,.19),vec3(.48,.43,.36),rush);
      // The younger seams are denser; broad dusty talus is lit from the sky.
      float alpha=mix(mix(.32,.31,upper),.38,impact);
      tone=vec4(dust,smoothstep(.0,.045,age)*remaining*alpha);
    }else{
      // The defeated shadow is a high, diffuse vapor only after the physical
      // collapse is underway. The wind tears the wisps apart towards the east.
      float lift=smoothstep(.63,.81,phase+.035*seed.x);
      float blown=smoothstep(.76,.98,phase+.045*(seed.y-.5));
      float level=seed.x;
      float shoulders=.42+.84*smoothstep(.16,.67,level)*(1.-.5*smoothstep(.78,1.,level));
      float base=max(0.,terrain(tower).x);
      at=vec3(tower.x-10.,-tower.y,base+18.+lift*level*205.);
      at.x+=around.x*64.*shoulders*lift*sqrt(seed.z)-31.*lift*level*level;
      at.y+=around.y*30.*shoulders*lift;
      at.x+=blown*blown*(190.+260.*level);
      at.y+=blown*61.*(seed.z-.4);
      at.z+=blown*25.*(seed.z-.2);
      size=(17.+30.*seed.z)*(.5+.84*lift)*(1.+.8*blown);
      tone=vec4(mix(vec3(.085,.080,.088),vec3(.30,.29,.30),blown),
        smoothstep(.64,.74,phase)*(1.-smoothstep(.15,1.,blown))*.24);
    }
  }
  // Over a resting map the glow lies behind its lamp or tree and leaves the model clear.
  if(kind==2. && anchor.z<4.) at.z=mix(at.z,90.,lying()/.92);
  if(size<=0. || tone.a<=.003){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float spin=kind==2.?0.:sway.x>.5?sway.y:seed.y*6.283+(kind==0.?(seed.z-.5)*phase*5.:0.);
  vec2 corner=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*position.xy*size;
  if(eventId==6 && kind==0. && order>=.29){
    float low=step(.67,fract((order-.29)/.52))*(1.-step(.81,order));
    // Shallow, overlapping ground fronts; much less spherical than ash.
    corner*=mix(vec2(1.26,.82),vec2(1.62,.53),low);
  }
  // Turn the card towards the tilted camera.
  // Smoke thins out where a card would cut into the ground.
  clearance=kind==0.?(at.z+corner.y*sin(tilt)-max(0.,terrain(vec2(at.x,-at.y)).x))/(.22*size):1.;
  at+=vec3(corner.x,corner.y*cos(tilt),corner.y*sin(tilt));
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}
`;

const fragment = `
uniform sampler2D noiseMap;
uniform sampler2D foliage;
uniform float time;
varying vec2 uvs;
varying vec4 tone;
varying vec3 make;
varying float clearance;
varying vec3 spray;
void main(){
  if(make.x>.5 && make.x<1.5){
    vec4 leaf=texture2D(foliage,(clamp(uvs*.5+.5,.01,.99)+spray.xy)*.5);
    if(leaf.a<.02) discard;
    float grey=dot(leaf.rgb,vec3(.3,.6,.1));
    gl_FragColor=vec4(mix(leaf.rgb,vec3(grey),spray.z)*tone.rgb*tone.a,leaf.a*tone.a);
    return;
  }
  float r=length(uvs);
  if(r>1.) discard;
  if(make.x>2.5){
    // Small spinning stone silhouettes, not a spherical smoke card.
    float shape=max(abs(uvs.x)*.9+abs(uvs.y)*.24,abs(uvs.y)*.82+abs(uvs.x)*.35);
    float chip=texture2D(noiseMap,uvs*.21+make.yz).r;
    float a=(1.-smoothstep(.72,.91,shape+.14*(chip-.5)))*tone.a*smoothstep(0.,.8,clearance);
    gl_FragColor=vec4(tone.rgb*(.72+.58*chip)*a,a);
    return;
  }
  if(make.x>1.5){
    // Additive bloom. Sun and Moon keep a disc.
    float bloom=exp(-r*r*7.5)*.52+exp(-r*r*70.)*.9*make.z;
    float edge=1.-smoothstep(.72,1.,r);
    float disc=make.y>1.5?1.-smoothstep(.040,.085,r):make.y>.5?1.-smoothstep(.052,.066,r):0.;
    float face=make.y>.5 && make.y<1.5?.72+.45*texture2D(noiseMap,uvs*2.2).r:1.;
    gl_FragColor=vec4((tone.rgb*bloom*(make.y>.5?.8:1.)+disc*face*mix(tone.rgb,vec3(1.),.55))*edge*tone.a,0.);
    return;
  }
  vec2 cell=texture2D(noiseMap,uvs*.12+make.yz).rg;
  float billow=cell.r*.65+.35*texture2D(noiseMap,uvs*.31-make.zy+time*.002).g;
  float body=(1.-r)*1.25+(billow-.47)*1.7-.12;
  float a=smoothstep(0.,.62,body)*tone.a*smoothstep(0.,1.,clearance);
  float light=.74+.34*dot(uvs,vec2(-.5,.62))+.95*(billow-.44);
  gl_FragColor=vec4(tone.rgb*max(.12,light)*a,a);
}
`;

/** Smoke, spray, leaves and lights. One draw call of cards placed by the vertex shader. */
export function createPlumes(
  uniforms: Record<string, IUniform>,
  leaves: readonly Leaf[],
  puffs: number,
) {
  const anchor: number[] = [];
  const seed: number[] = [];
  const kind: number[] = [];
  const random = chance(7919);
  const leaf: number[] = [];
  // Far leaves first, so that near ones cover them.
  const depth = ({ at }: Leaf) => 0.75 * at[2] - 0.65 * at[1];
  for (const { at, shade, tree } of [...leaves].sort((a, b) => depth(a) - depth(b))) {
    anchor.push(...TREE_FEET[tree], tree);
    leaf.push(...at, shade);
    seed.push(random(), random(), random(), 0);
    kind.push(LEAF);
  }
  for (let i = 0; i < puffs; i++) {
    anchor.push(0, 0, 0);
    seed.push(random(), random(), random(), (i + 0.5) / puffs);
    kind.push(PUFF);
  }
  const lights = [
    [400, 140, 0],
    [400, 1490, 1],
    [...TREE_FEET[0], 2],
    [...TREE_FEET[1], 3],
    [0, 0, 4],
    [0, 0, 5],
  ];
  for (const light of lights) {
    anchor.push(...light);
    seed.push(0, 0, 0, 0);
    kind.push(LIGHT);
  }
  while (leaf.length < kind.length * 4) leaf.push(0);
  const card = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = card.index;
  geometry.setAttribute('position', card.attributes['position']);
  geometry.setAttribute('anchor', new InstancedBufferAttribute(new Float32Array(anchor), 3));
  geometry.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(seed), 4));
  geometry.setAttribute('leaf', new InstancedBufferAttribute(new Float32Array(leaf), 4));
  geometry.setAttribute('kind', new InstancedBufferAttribute(new Float32Array(kind), 1));
  geometry.instanceCount = kind.length;
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    // Premultiplied colour lets one material both cover (smoke) and add light (glow).
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
