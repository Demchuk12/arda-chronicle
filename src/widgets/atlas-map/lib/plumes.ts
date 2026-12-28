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
    float lit=eventId==2?1.-smoothstep(mix(.18,.25,gold),mix(.34,.43,gold),phase+.05*(seed.y-.5)):1.;
    float wither=eventId==2?smoothstep(.34,.62,phase+.22*(seed.z-.5)):0.;
    float grown=eventId==2?1.:smoothstep(.0,.9,trees);
    at=leaf.xyz*grown;
    at.xy+=2.*wither*vec2(sin(seed.y*30.+phase*20.),cos(seed.z*30.));
    at.z=mix(at.z,2.,wither*wither);
    at.x+=.30*sin(time*.6+seed.y*20.);
    at=vec3(anchor.x,-anchor.y,max(0.,terrain(anchor.xy).x))+poised(at);
    // Blossom sits on the outside of the crown, where the light is.
    float bloom=step(.72-.34*leaf.w,seed.x);
    size=(6.4+3.6*seed.z)*grown*(1.-.75*wither);
    spray=vec3(bloom,1.-gold,wither);
    vec3 shine=mix(mix(vec3(.52,.58,.64),vec3(1.14,1.15,1.17),leaf.w),mix(vec3(.78,.64,.40),vec3(1.27,1.10,.86),leaf.w),gold);
    shine*=1.+.12*bloom;
    tone=vec4(mix(vec3(.16,.14,.15),shine,lit),(1.-smoothstep(.75,1.,wither))*min(1.,trees*3.+float(eventId==2)));
    // Golden clusters hang, everything else grows every way.
    if(bloom>.5 && gold>.5) sway=vec2(1.,.45*(seed.y-.5));
  }else if(kind==2.){
    if(anchor.z<2. && eventId!=0 && eventId!=1 && eventId!=2){ size=0.; }
    else if(anchor.z<2.){
      // The lamps burn at the top of their pillars.
      float south=anchor.z;
      float tip=lampTip(anchor.xy,south);
      float power=(south<.5?beacons.x:beacons.y)*(1.+2.2*lampBreak(south));
      at=vec3(anchor.x,-anchor.y,0.)+poised(vec3(tip,0.,sqrt(max(0.,260.*260.-tip*tip))));
      make.z=.16+.8*lampBreak(south);
      size=330.*sqrt(power);
      tone=vec4(south<.5?vec3(.56,.76,1.):vec3(1.,.66,.28),power);
    }else if(anchor.z<4.){
      float warm=anchor.z-2.;
      float lit=eventId==2?1.-smoothstep(mix(.18,.25,warm),mix(.34,.43,warm),phase):trees;
      at=vec3(anchor.x,-anchor.y,0.)+poised(vec3(0.,0.,44.));
      size=175.;
      tone=vec4(mix(vec3(.46,.62,.78),vec3(.90,.58,.20),warm)*.42,lit);
    }else if(eventId==2){
      // The Moon goes first, the Sun follows. Both climb out of the West.
      float sun=anchor.z-4.;
      float path=smoothstep(mix(.41,.63,sun),mix(1.04,1.10,sun),phase);
      at=vec3(-1560.+path*mix(1750.,1250.,sun),-660.+mix(260.,-60.,sun)*path,520.*sin(path*1.9));
      size=mix(420.,900.,sun);
      tone=vec4(mix(vec3(.60,.70,.86),vec3(1.,.70,.32),sun),
        smoothstep(.0,.08,path)*(1.-smoothstep(.86,.97,phase)));
      make.y=mix(1.,2.,sun);
      make.z=1.;
    }
  }else if(eventId==1){
    // Fire and smoke burst from the places where the lamps strike.
    float south=step(.5,fract(order*2.));
    float struck=mix(.33,.43,south);
    float since=clamp((phase-struck-.06*seed.x)/.30,0.,1.);
    vec2 base=south>.5?ormal:illuin;
    base.x+=(south>.5?1.:-1.)*260.*(.25+.75*seed.z);
    float ring=step(.45,seed.x);
    float rush=1.-pow(1.-since,3.);
    at=vec3(base.x,-base.y,8.);
    at.xy+=around*vec2(1.,.8)*mix(70.,430.,ring)*rush*(.12+.88*sqrt(seed.z));
    at.z+=mix(300.,26.,ring)*rush*(.3+.7*seed.y);
    size=mix(80.,150.,seed.z)*(.35+1.1*rush);
    float glow=(1.-smoothstep(.02,.34,since));
    tone=vec4(mix(vec3(.105,.095,.095),vec3(1.15,.42,.10),glow),
      smoothstep(0.,.04,since)*(1.-smoothstep(.42,1.,since))*.72);
  }else if(eventId==2){
    // The Unlight of Ungoliant creeps up from the south and drinks the crowns.
    float creep=smoothstep(.06,.34,phase+.10*seed.x);
    vec2 goal=vec2(-1142.,744.)+around*vec2(82.,30.)*sqrt(seed.z)*(.55+.75*seed.x);
    vec2 lair=vec2(-1100.+90.*(seed.y-.5),930.+70.*seed.z);
    vec2 path=mix(lair,goal,creep)+vec2(26.*sin(creep*5.+seed.y*6.),0.);
    at=vec3(path.x,-path.y,8.+creep*62.*seed.x);
    size=11.+30.*seed.z*creep;
    tone=vec4(vec3(.012,.010,.020),smoothstep(.05,.14,phase)*(1.-smoothstep(.46,.60,phase))*(.07+.10*creep));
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
    if(order<.42){
      // The cataracts raise cold mist within and just above the gulf, not towering smoke.
      float age=ageOf(3.);
      float y=765.+(seed.z-.5)*630.;
      at=vec3(chasmLine(y)+(seed.y-.5)*32.+30.*age*age,-y,-32.+65.*age*(.54+.46*seed.y));
      size=(13.+21.*seed.z)*(.64+1.1*age);
      tone=vec4(mix(vec3(.28,.38,.43),vec3(.69,.78,.82),age),
        chasmDepth()*sin(age*3.1416)*.24*(1.-smoothstep(245.,320.,abs(y-765.))));
    }else{
      // Wind tears short, irregular strips of sea spray from the curved surge.
      // The open angle lets spray follow the water around both sides of the island.
      float age=ageOf(7.);
      float angle=mix(-1.65,1.65,seed.z);
      vec2 ray=vec2(cos(angle),sin(angle)/.78);
      float radius=surgeFront()-2.-25.*age+(seed.y-.5)*18.;
      vec2 p=gulf+ray*radius+vec2(-12.*age,0.);
      float level=seaLevel(p);
      float water=level-terrain(p).x;
      at=vec3(p.x,-p.y,max(0.,level)+3.+15.*sin(age*3.1416)*(.48+.52*seed.y));
      size=(5.+10.*seed.y)*(.65+1.1*age);
      tone=vec4(vec3(.78,.86,.88),smoothstep(2.,9.,level)*smoothstep(-4.,2.,water)*sin(age*3.1416)*.16);
    }
  }else if(eventId==6){
    if(order<.32){
      // Ash climbs steadily from the vent, expands into the cooler air and
      // drifts east with the wind. Young jets are briefly lit from beneath;
      // after the Ring's end the old ash disperses without new fiery births.
      float age=ageOf(5.4);
      float born=phase-age/5.4;
      float power=smoothstep(.025,.15,born)*(1.-smoothstep(.47,.66,born));
      float rise=1.-pow(1.-age,1.55);
      float rim=max(0.,terrain(orodruin+vec2(5.,0.)).x);
      at=vec3(orodruin.x,-orodruin.y,rim+1.);
      at.xy+=around*(2.+rise*rise*(16.+35.*seed.z));
      at.z+=rise*(90.+86.*seed.z);
      at.x+=age*age*(30.+93.*smoothstep(.57,.78,phase));
      size=(7.+10.*seed.z)*(.55+2.6*rise);
      vec3 ash=mix(vec3(.115,.105,.105),vec3(.31,.28,.26),age);
      vec3 hot=mix(vec3(.67,.24,.065),ash,smoothstep(.0,.17,age));
      hot=mix(hot,ash,smoothstep(.48,.72,born));
      tone=vec4(hot,power*smoothstep(.0,.035,age)*(1.-smoothstep(.57,1.,age))*.75);
    }else if(order<.74){
      // The upper shafts shed dust first; heavier blocks strike lower down
      // and let a squat rolling bank spill through the ruined outer walls.
      float upper=step(.53,seed.z);
      float born=mix(.45,.35,upper)+seed.x*mix(.14,.095,upper);
      float since=clamp((phase-born)/mix(.37,.29,upper),0.,1.);
      float rush=1.-pow(1.-since,2.8);
      float base=max(0.,terrain(tower).x);
      float releaseHeight=mix(1.,28.+30.*seed.y,upper);
      at=vec3(tower.x,-tower.y,base+releaseHeight*(1.-since*.76));
      at.xy+=around*(mix(11.,5.,upper)+rush*mix(78.,39.,upper))*(.42+.58*seed.z);
      at.z+=rush*mix(8.+24.*seed.y,16.+17.*seed.y,upper);
      at.x+=since*since*8.;
      size=(6.+15.*seed.y)*(.55+1.8*rush);
      vec3 dust=mix(vec3(.18,.16,.145),vec3(.36,.31,.26),since);
      float envelope=smoothstep(.0,.055,since)*(1.-smoothstep(.41,1.,since));
      tone=vec4(dust,envelope*mix(.75,.55,upper));
    }else{
      // Sauron's shadow rises dark over the wreck and reaches west; the west
      // wind disperses it eastward. This is vapour, not a solid creature.
      float lift=smoothstep(.47,.65,phase+.04*seed.x);
      float blown=smoothstep(.65,.90,phase+.065*(seed.y-.5));
      float level=seed.x;
      float shoulders=.38+.97*smoothstep(.14,.72,level)*(1.-.55*smoothstep(.78,1.,level));
      float base=max(0.,terrain(tower).x);
      at=vec3(tower.x-12.,-tower.y,base+6.+lift*level*285.);
      at.x+=around.x*76.*shoulders*lift*sqrt(seed.z)-49.*lift*level*level;
      at.y+=around.y*23.*shoulders*lift;
      at.x+=blown*blown*(235.+300.*level);
      at.y+=blown*67.*(seed.z-.4);
      at.z+=blown*28.*(seed.z-.2);
      size=(25.+37.*seed.z)*(.35+.75*lift)*(1.+1.3*blown);
      tone=vec4(mix(vec3(.023,.019,.025),vec3(.18,.165,.16),blown),
        smoothstep(.46,.56,phase)*(1.-smoothstep(.24,1.,blown))*.66);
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
