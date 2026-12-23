/**
 * Movement of land and sea during a transition. Everything follows from the phase and the
 * place, so a scene can stop at any moment and run backwards.
 */
export const upheaval = `
const vec2 illuin=vec2(400.,140.), ormal=vec2(400.,1490.);
const vec2 meneltarma=vec2(-474.,765.);
const vec2 angband=vec2(64.,112.);

// Moment when the ruin spreading from the fallen lamps reaches a place.
float ruinArrival(vec2 p){
  float drift=.10*(texture2D(noiseMap,p/700.).g-.5)+.05*(texture2D(noiseMap,p/190.).r-.5);
  return min(.335+distance(p,illuin)/3900.,.435+distance(p,ormal)/3900.)+drift;
}
// Where the top of a pillar stands east of its foot while it topples, 260 units tall.
float lampTip(vec2 foot,float south){
  if(eventId!=1) return 0.;
  float fall=clamp((phase-mix(.17,.27,south))/.16,0.,1.);
  return 260.*sin(1.53*fall*fall*fall)*(south>0.?1.:-1.);
}
float ezellohar(vec2 p){
  return 1.-smoothstep(.72,1.,length((p-vec2(-1142.,746.))/vec2(84.,44.)));
}
// A resting map is seen from straight above, where a tree or a pillar is only a dot. There the
// Lamps and the Trees lean back as if the eye stood lower. In a scene they stand upright.
float lying(){ return .92*(1.-smoothstep(0.,.45,tilt)); }
vec3 poised(vec3 at){
  float back=lying(), c=cos(back), s=sin(back);
  // The lift cannot be seen from above. It keeps the near side out of the ground.
  return vec3(at.x,at.y*c+at.z*s,at.z*c-at.y*s+170.*s);
}
float lampBreak(float south){
  float since=phase-mix(.33,.43,south);
  return eventId==1?smoothstep(-.012,.0,since)*(1.-smoothstep(.0,.05,since)):0.;
}
bool overNumenor(vec2 p){
  return p.x>-715. && p.x<-220. && p.y>540. && p.y<995.;
}
// The mounting wave rolls east out of the chasm at a steady pace.
float crestLine(float y){
  float bend=texture2D(noiseMap,vec2(.37,y/860.)).r-.43;
  float bow=(y-765.)/420.;
  return -712.+(phase-.33)*1390.+92.*bend-34.*bow*bow;
}
float waveHeight(){
  return 66.*smoothstep(.30,.41,phase)*(1.-smoothstep(.58,.74,phase));
}
float chasmDepth(){
  return smoothstep(.13,.34,phase)*(1.-smoothstep(.54,.70,phase));
}
float chasmLine(float y){
  return -664.+210.*(texture2D(noiseMap,vec2(y/900.,.71)).g-.43);
}
// How far the seabed has parted: 1 in the middle of the chasm, 0 outside.
float chasm(vec2 p){
  if(eventId!=5 || abs(p.x+668.)>150.) return 0.;
  float along=(p.y-760.)/400.;
  float taper=max(0.,1.-along*along);
  float width=(3.+27.*chasmDepth())*sqrt(taper);
  float teeth=26.*(texture2D(noiseMap,p/170.).r-.43)+4.*(texture2D(noiseMap,p/53.).g-.43);
  float gap=(p.x-chasmLine(p.y)+teeth)/max(width,.01);
  return taper>0.?chasmDepth()*exp(-abs(gap*gap*gap)):0.;
}
// Level of the sea surface. It stands at zero except around the Downfall.
float seaLevel(vec2 p){
  if(eventId!=5 || phase<.12 || phase>.75 || abs(p.y-765.)>900. || p.x>700.) return 0.;
  float along=(p.y-765.)/470.;
  float reach=exp(-along*along);
  float ahead=p.x-crestLine(p.y);
  float crest=ahead>0.?exp(-ahead*ahead/520.)
    :.62*exp(-ahead*ahead/2300.)+.38*exp(ahead/150.);
  // The sea draws back from the shore before the wave.
  float ebb=exp(-(ahead-88.)*(ahead-88.)/3200.);
  float level=waveHeight()*reach*(crest-.13*ebb);
  return level-128.*chasm(p);
}
// Share of the change that has already happened at a place.
float morph;
// Per event: breaking water (+) and its wake (-), open fire, or bare wet ground.
float turmoil;
// Dry land that goes under in the Downfall.
float drowned;
float heave(vec2 p,vec2 uv,float ha,float hb,vec2 warp,vec2 inlets){
  float t=phase;
  float h;
  turmoil=0.;
  if(eventId==1){
    float clock=phase-ruinArrival(p);
    t=smoothstep(-.01,.19,clock);
    h=mix(ha,hb,t);
    // The ground gapes, burns and closes again behind the front.
    float gape=smoothstep(-.035,.03,clock)*(1.-smoothstep(.12,.30,clock))*(1.-smoothstep(.80,.95,phase));
    float line=abs(warp.x+.26*inlets.x+.03);
    float fault=1.-smoothstep(.0,.006+.022*gape,line);
    turmoil=gape*fault;
    h=mix(h,min(h,1.5),turmoil*.8);
    // A low swell of earth runs with the front.
    h+=7.*exp(-pow((clock+.005)/.016,2.))*smoothstep(0.,4.,h);
  }else if(eventId==3){
    t=smoothstep(.2,.72,phase);
    h=mix(ha,hb,t);
    if(ha>0. && hb<0.){
      // The coming shore joins the land that stays without a step.
      float lost=smoothstep(0.,-7.,hb);
      float still=h;
      float front=texture2D(floodMap,uv).r;
      if(front==0.) front=1.;
      float offset=phase-.17-.50*front-.09*warp.g-.025*inlets.r;
      // Chasms split the ground ahead of the sea, which then roars in through them.
      float rent=smoothstep(-.20,-.03,offset);
      float line=abs(warp.r+.32*inlets.g-.01);
      float chasm=1.-smoothstep(.0,.004+.020*rent,line);
      float escarpment=smoothstep(13.,55.,ha);
      float fracture=.65+.35*sin(15.*inlets.x+12.*warp.y);
      float collapse=smoothstep(-.15,-.03,offset);
      float face=ha*(1.-.68*escarpment*fracture*collapse);
      face=mix(face,-7.,chasm*rent);
      t=mix(t,smoothstep(-.05,.13,offset),lost);
      h=mix(still,mix(face,hb,t),lost);
      float crest=1.-smoothstep(.004,.022,abs(offset-.020));
      float wake=smoothstep(.022,.055,offset)*(1.-smoothstep(.08,.24,offset));
      turmoil=(crest-.68*wake)*lost;
    }
  }else if(eventId==4){
    float front=0.;
    float inside=0.;
    if(overNumenor(p)){
      front=texture2D(floodMap,uv).r;
      inside=1.;
    }
    // The summit breaks the surface first, the shores follow.
    t=smoothstep(0.,1.,(phase-.03-.24*(1.-front)-.03*inlets.r)/.47);
    h=mix(ha,hb,t);
    turmoil=inside*(1.-smoothstep(.58,.84,phase+.34*(inlets.g+.4*warp.r)-.05*front));
  }else if(eventId==5){
    float removal=smoothstep(.69,.77,phase);
    float opening=smoothstep(.40,.78,phase);
    t=mix(removal,opening,smoothstep(-760.,-705.,p.x));
    float before=ha;
    drowned=0.;
    if(overNumenor(p)){
      drowned=smoothstep(-1.,9.,ha);
      float ridge=smoothstep(12.,60.,ha);
      float behind=(crestLine(p.y)-p.x)/135.;
      t=smoothstep(.08+.52*ridge,1.02+.42*ridge,behind+.30*inlets.r);
      t=max(t,smoothstep(.74,.84,phase));
      // The island leans towards the chasm before it goes under.
      float lean=chasmDepth()*smoothstep(-330.,-600.,p.x)*smoothstep(-715.,-650.,p.x);
      before-=11.*lean+5.*smoothstep(.36,.5,phase)*step(0.,ha);
    }
    h=mix(before,hb,t)-190.*chasm(p);
  }else{
    h=mix(ha,hb,t);
  }
  morph=t;
  return h;
}
`;

/** Water, fire and light of the transitions, painted over the finished ground. */
export const spectacle = `
float ribbon(vec2 p,vec2 stretch){
  return texture2D(noiseMap,p/stretch).b;
}
vec3 disturbedSea(vec3 color,vec2 p,float h,vec4 grit,float wave){
  // The level around the Downfall is steep enough to need its own light.
  float level=seaLevel(p);
  if(abs(level)<.002) return color;
  float high=max(waveHeight(),1.);
  vec2 gauge=vec2(2.6,0.);
  vec2 slope=(vec2(seaLevel(p+gauge),seaLevel(p+gauge.yx))-level)/gauge.x;
  float chop=ribbon(p+vec2(-time*7.,time*2.),vec2(64.,92.))-.33;
  slope+=chop*.5*smoothstep(1.,18.,abs(level));
  vec3 normal=normalize(vec3(-slope.x,slope.y,1.));
  float light=max(0.,dot(normal,normalize(vec3(-.62,.34,.55))));
  float glint=pow(max(0.,dot(normal,normalize(vec3(-.40,-.18,.9)))),30.);
  float swollen=smoothstep(1.5,20.,level);
  vec3 body=mix(vec3(.010,.055,.075),vec3(.075,.27,.27),light);
  // Thin water near the lip lets light through.
  float lip=smoothstep(.66,1.,level/high)*step(8.,high);
  body=mix(body,vec3(.20,.47,.42),lip*.62);
  color=mix(color,body+vec3(.25,.32,.33)*glint,swollen);
  float run=ribbon(vec2(p.x-crestLine(p.y),p.y)+8.*(grit.rg-.5),vec2(170.,31.));
  float lace=smoothstep(.40,.66,run*.7+grit.r*.3+.12*wave);
  float ahead=p.x-crestLine(p.y);
  float plume=smoothstep(.80,1.,level/high)*step(6.,high)*smoothstep(26.,-4.,ahead)*smoothstep(-34.,-4.,ahead);
  color=mix(color,vec3(.80,.88,.89),plume*(.38+.62*lace));
  float trail=swollen*smoothstep(0.,-40.,ahead)*lace;
  color=mix(color,vec3(.62,.74,.76),trail*.42);
  // Cataracts pour over both lips of the chasm into the dark.
  float opened=128.*chasm(p);
  float fall=smoothstep(3.,22.,opened);
  if(fall>0.){
    float side=p.x-chasmLine(p.y);
    float strands=ribbon(vec2(side*.55-sign(side)*-time*26.,p.y),vec2(210.,13.));
    float veil=smoothstep(.22,.62,strands+.25*grit.g);
    vec3 cataract=mix(vec3(.12,.27,.31),vec3(.82,.90,.92),veil);
    float abyss=smoothstep(40.,108.,opened);
    cataract=mix(cataract,vec3(.006,.010,.018),abyss*(.82+.18*(1.-veil)));
    color=mix(color,cataract,fall);
  }
  float rim=smoothstep(.4,4.,opened)*(1.-smoothstep(4.,24.,opened));
  color=mix(color,vec3(.78,.87,.89),rim*.55*smoothstep(.3,.6,grit.r+.2*wave));
  return color;
}
// Water torn loose by the drowning of a land, turbid with its soil.
vec3 breakingWater(vec3 color,vec2 p,float h,vec4 field,vec4 grit,float wave){
  float shallow=1.-smoothstep(2.,38.,abs(h));
  float wake=max(0.,-field.w)*(1.-smoothstep(-3.,-.3,h));
  vec2 drift=p+vec2(-time*2.6,-time*1.2)+12.*(grit.rg-.5);
  float lace=ribbon(drift,vec2(118.,76.));
  float froth=smoothstep(.37,.62,lace*.62+grit.g*.30+wave*.10);
  vec3 silt=mix(vec3(.15,.25,.25),vec3(.35,.36,.29),grit.b);
  color=mix(color,silt,wake*(.42+.34*shallow));
  color=mix(color,vec3(.70,.78,.77),wake*froth*(.12+.30*shallow));
  if(field.w>0.){
    float spray=smoothstep(.34,.60,.55*grit.g+.25*wave+.30*lace);
    color=mix(color,mix(vec3(.30,.40,.39),vec3(.84,.89,.89),spray),field.w*(.35+.55*spray));
  }
  return color;
}
vec3 moltenGround(float heat,float grain){
  float glow=heat*(.62+.55*grain);
  return vec3(1.25,.30,.035)*glow+vec3(.55,.42,.16)*smoothstep(.62,1.05,glow);
}
vec3 spectacle(vec3 color,vec2 p,float h,vec4 field,vec4 n,vec4 grit,float wave){
  if(eventId==1){
    float clock=phase-ruinArrival(p);
    float land=smoothstep(-.5,1.5,h);
    // Scorched behind the front, green again as the scene settles.
    float scorch=smoothstep(-.01,.05,clock)*(1.-smoothstep(.22,.48,clock))*(1.-smoothstep(.80,.96,phase));
    color=mix(color,color*vec3(.30,.25,.24),scorch*land);
    float ember=smoothstep(.60,.80,grit.g*.62+n.b*.48)*scorch*(1.-smoothstep(.04,.22,clock));
    float edge=exp(-pow(clock/.014,2.))*smoothstep(.10,.34,phase)*(1.-smoothstep(.70,.86,phase));
    float flicker=.80+.20*sin(time*2.3+grit.r*17.);
    color+=land*flicker*(moltenGround(field.w,grit.b*1.5)+moltenGround(ember*.55,grit.r)
      +vec3(1.,.36,.07)*edge*(.30+.9*smoothstep(.35,.7,grit.r)));
    // The sea rises in tumult behind the same front.
    float surge=exp(-pow((clock-.05)/.035,2.))*(1.-land)*smoothstep(-62.,-4.,h)*(1.-smoothstep(.75,.9,phase));
    color+=vec3(.42,.50,.50)*surge*smoothstep(.40,.68,grit.g*.7+wave*.25+n.b*.2);
  }
  if(eventId==3){
    color=breakingWater(color,p,h,field,grit,wave);
    // Fires of Angband show through the first chasms.
    float north=falloff(p,angband,170.)*smoothstep(.06,.16,phase)*(1.-smoothstep(.30,.50,phase));
    vec2 cracks=texture2D(noiseMap,p/1060.).rg-.5+.32*(texture2D(noiseMap,p/141.).gr-.5);
    float vein=1.-smoothstep(.0,.020,abs(cracks.x-.01));
    float web=1.-smoothstep(.0,.030,abs(n.r-.5+.2*(grit.r-.5)));
    color+=moltenGround(north*max(vein,.62*web),grit.b*1.5);
  }
  if(eventId==4){
    float near=falloff(p,meneltarma,210.);
    float land=smoothstep(-.4,.8,h);
    float bare=field.w*land;
    // Seabed comes up as dark wet rock and silt, shedding the sea in runnels.
    vec3 rock=mix(vec3(.085,.092,.088),vec3(.29,.265,.215),n.r*.45+grit.b*.5);
    float shape=dot(color,vec3(.34,.5,.16));
    color=mix(color,rock*(.45+1.9*shape),bare*.93);
    float runnel=smoothstep(.57,.72,ribbon(p+vec2(0.,-time*9.),vec2(13.,41.))*.7+grit.r*.4);
    color=mix(color,vec3(.66,.76,.77),bare*runnel*.34*(1.-smoothstep(.46,.72,phase)));
    float shoal=smoothstep(-34.,-3.,h)*(1.-land)*smoothstep(.08,.24,phase)*(1.-smoothstep(.70,.86,phase))*min(1.,1.6*near);
    float boil=smoothstep(.44,.66,.55*grit.g+.35*ribbon(p+time*4.,vec2(58.,47.))+.2*wave);
    color=mix(color,vec3(.12,.37,.38),shoal*.45);
    color=mix(color,vec3(.80,.88,.88),shoal*boil*.62*smoothstep(-26.,-2.,h));
  }
  if(eventId==5){
    float submerged=1.-smoothstep(-.5,.5,h);
    color=mix(color,disturbedSea(color,p,h,grit,wave),submerged);
    // Fire breaks from Meneltarma before the wave takes it.
    float fire=smoothstep(.20,.32,phase)*(1.-smoothstep(.50,.60,phase))*(1.-submerged);
    float peak=falloff(p,meneltarma,24.);
    float vein=1.-smoothstep(.0,.045,abs(grit.r-.48));
    color+=moltenGround(fire*peak*(.35+.8*vein),grit.b*1.4);
    // The drowned land leaves foam and wreckage on the sea.
    if(drowned>0.){
      float over=drowned*smoothstep(.04,.5,morph)*(1.-smoothstep(.60,.76,phase))*submerged;
      float raft=smoothstep(.42,.64,ribbon(p+time*2.,vec2(74.,58.))*.7+grit.g*.4);
      color=mix(color,mix(vec3(.17,.27,.27),vec3(.74,.82,.82),raft),over*.42);
    }
    // Aman and Eressëa pass into light, out of the circles of the world.
    // Broad patterns, since the camera is already far away and small ones would repeat.
    vec3 broad=texture2D(noiseMap,(p+vec2(time*9.,0.))/2900.).rgb;
    float west=1.-smoothstep(-1330.,-610.,p.x+620.*(broad.r-.45)+90.*(n.g-.45));
    float light=west*smoothstep(.54,.70,phase)*(1.-smoothstep(.74,.88,phase));
    vec3 radiance=mix(vec3(.46,.60,.76),vec3(.96,.93,.84),smoothstep(.20,.62,broad.g+.12*(n.b-.35)));
    color=mix(color,radiance,light);
  }
  return color;
}
// After the Trees comes darkness, then the Moon and the Sun, both first seen in the West.
vec3 firstDawn(vec3 color,vec2 p,vec4 n){
  float reach=distance(p,vec2(-1142.,745.));
  float unlight=smoothstep(0.,.20,phase-.20-.10*reach/3200.);
  float west=(p.x+1800.+260.*(n.r-.5))/4200.;
  float moon=smoothstep(-.10,.22,(phase-.43)*3.9-west);
  float sun=smoothstep(-.06,.30,(phase-.66)*4.4-west);
  sun=max(sun,smoothstep(.93,.995,phase));
  float bright=dot(color,vec3(.3,.55,.15));
  vec3 dark=mix(color,vec3(bright),.55)*vec3(.15,.18,.30);
  vec3 moonlit=mix(color,vec3(bright),.62)*vec3(.34,.44,.62);
  vec3 night=mix(dark,moonlit,moon);
  float glow=sun*(1.-sun)*4.;
  vec3 day=color*mix(vec3(1.),vec3(1.32,.90,.60),glow*.85);
  return mix(color,mix(night,day,sun),unlight);
}
`;
