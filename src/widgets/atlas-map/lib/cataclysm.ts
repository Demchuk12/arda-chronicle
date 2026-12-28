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
// The sea opens west of the island, then a broad surge travels around its headlands.
const vec2 gulf=vec2(-670.,765.);
float surgeDistance(vec2 p){
  vec2 q=p-gulf;
  // A wider bend around the northern and southern arms, with small irregularities.
  return length(q*vec2(1.,.78))+12.*(texture2D(noiseMap,p/290.).r-.45);
}
float surgeFront(){
  return 12.+560.*smoothstep(.25,.72,phase);
}
float waveHeight(){
  return 16.*smoothstep(.26,.38,phase)*(1.-smoothstep(.59,.78,phase));
}
float chasmDepth(){
  return smoothstep(.14,.30,phase)*(1.-smoothstep(.54,.71,phase));
}
float chasmLine(float y){
  float along=y-765.;
  return -666.+20.*sin(along/140.)+9.*sin(along/47.)
    +36.*(texture2D(noiseMap,vec2(y/680.,.71)).g-.43);
}
// A broken, tapered gulf with sloping lips. It is in the sea, not a rent through Meneltarma.
float chasm(vec2 p){
  if(eventId!=5 || abs(p.x+666.)>105.) return 0.;
  float along=(p.y-765.)/335.;
  float taper=max(0.,1.-along*along);
  float throat=.75+.55*texture2D(noiseMap,vec2(.64,p.y/168.)).r;
  float width=(3.+23.*chasmDepth())*sqrt(taper)*throat;
  float teeth=12.*(texture2D(noiseMap,p/135.).r-.43)+6.*(texture2D(noiseMap,p/47.).g-.43);
  float gap=(p.x-chasmLine(p.y)+teeth)/max(width,.01);
  return taper>0.?chasmDepth()*exp(-gap*gap)*smoothstep(0.,.2,taper):0.;
}
// An irregular long swell, a lower following swell, and the sea draining into the gulf.
// Heights are modest relative to the mountains; the island sinks rather than being
// swept away by a vertical wall of water.
float seaLevel(vec2 p){
  if(eventId!=5 || phase<=.12 || phase>=.80 || abs(p.y-765.)>850. || p.x>420. || p.x<-1530.) return 0.;
  vec2 q=p-gulf;
  float ahead=surgeDistance(p)-surgeFront();
  float reach=exp(-pow(q.y/515.,2.));
  float east=.30+.70*smoothstep(-160.,30.,q.x);
  float crest=.72*exp(-pow(ahead/43.,2.))+.28*exp(-pow((ahead+54.)/90.,2.));
  float second=.25*exp(-pow((ahead+135.)/52.,2.));
  float ebb=.14*exp(-pow((ahead-72.)/39.,2.));
  float swell=waveHeight()*reach*east*(crest+second-ebb);
  return swell-70.*chasm(p);
}
// Share of the change that has already happened at a place.
float morph;
// Per event: breaking water (+) and its wake (-), open fire, or bare wet ground.
float turmoil;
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
    // The geologically altered land settles independently of the water front.
    // Surviving highlands, including Tol Fuin, Himling and Tol Morwen, never
    // enter the drowning branch: they remain dry through the change.
    t=smoothstep(.18,.84,phase);
    h=mix(ha,hb,t);
    if(ha>0. && hb<0.){
      float front=texture2D(floodMap,uv).r;
      // An isolated interior depression is not a second ocean source: it
      // collapses late rather than starting an early, disconnected flood.
      if(front<.001) front=.95;
      float ridge=smoothstep(6.,58.,ha);
      float arrival=.14+.57*front+.046*ridge+.030*warp.g+.018*inlets.r;
      float clock=phase-arrival;
      // Low valleys subside gently ahead of the sea. Only the country
      // around Angband opens into fissures before the main flood.
      float north=falloff(p,angband,165.);
      float rent=north*smoothstep(.05,.16,phase)*(1.-smoothstep(.32,.53,phase));
      float line=abs(warp.r+.32*inlets.g-.01);
      float fissure=1.-smoothstep(.001,.007+.015*rent,line);
      float slump=smoothstep(-.16,.02,clock)*smoothstep(0.,.04,phase)*(.22+.31*ridge);
      float face=ha*(1.-slump);
      face=mix(face,-5.,fissure*rent*.70);
      t=max(smoothstep(-.07,.20,clock),smoothstep(.86,.985,phase));
      h=mix(face,hb,t);
      // Foam is tied to the height crossing the water line, not painted
      // across an arbitrary advancing strip of dry land.
      float shore=1.-smoothstep(.5,11.,abs(h));
      float breaking=smoothstep(-.06,.02,clock)*(1.-smoothstep(.08,.21,clock));
      float crest=shore*breaking;
      float wake=smoothstep(.05,.14,clock)*(1.-smoothstep(.21,.36,clock));
      wake*=1.-smoothstep(-4.,.4,h);
      turmoil=(crest-.72*wake)*(1.-smoothstep(.88,.99,phase));
    }
  }else if(eventId==4){
    // The island's surface is raised from its actual pre/post coast and
    // elevation fields. Central ridges break the sea before the shallow
    // arms and bays, with the flood-arrival field used in reverse order.
    t=smoothstep(.06,.90,phase);
    h=mix(ha,hb,t);
    if(overNumenor(p) && ha<0. && hb>0.){
      float front=texture2D(floodMap,uv).r;
      float peak=smoothstep(2.,60.,hb);
      float riseAt=.09+.26*(1.-peak)+.17*(1.-front)+.038*inlets.r;
      float clock=phase-riseAt;
      t=max(smoothstep(-.07,.41,clock),smoothstep(.85,.985,phase));
      h=mix(ha,hb,t);
      // Newly exposed stone and beaches shed water, then dry in place.
      float fresh=smoothstep(-2.,3.5,h)*(1.-smoothstep(.34,.58,clock));
      turmoil=fresh*(1.-smoothstep(.79,.98,phase));
    }
  }else if(eventId==5){
    float removal=smoothstep(.69,.77,phase);
    float opening=smoothstep(.40,.78,phase);
    t=mix(removal,opening,smoothstep(-760.,-705.,p.x));
    float before=ha;
    // Only the island's ground that will actually be submerged gets this timetable.
    if(overNumenor(p) && ha>0. && hb<0.){
      float ridge=smoothstep(12.,60.,ha);
      // The terrain worker supplies arrival times along paths connected to the ocean.
      // Floods therefore take the low shores, firths and valleys before the interior.
      float front=texture2D(floodMap,uv).r;
      if(front<.002) front=clamp(ha/65.,.02,1.);
      float east=smoothstep(-640.,-280.,p.x);
      float wetAt=.32+.24*front+.075*east+.08*ridge+.026*inlets.r;
      t=smoothstep(wetAt,wetAt+.16+.10*ridge,phase);
      t=max(t,smoothstep(.72,.82,phase));
      // Subsidence is gradual; central Meneltarma remains above low lands until late.
      float lean=chasmDepth()*smoothstep(-330.,-600.,p.x)*smoothstep(-715.,-650.,p.x);
      before-=5.5*lean+2.*smoothstep(.29,.53,phase)*ridge;
      // Churning water follows the retreating coast, then turns turbid with soil.
      float rise=smoothstep(wetAt-.035,wetAt+.025,phase)*(1.-smoothstep(wetAt+.09,wetAt+.16,phase));
      float wake=smoothstep(wetAt+.075,wetAt+.14,phase)*(1.-smoothstep(wetAt+.23,wetAt+.35,phase));
      turmoil=rise-.76*wake;
    }
    h=mix(before,hb,t)-106.*chasm(p);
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
  float level=seaLevel(p);
  if(abs(level)<.025) return color;
  // Light catches the gently rolling swell and the steeper lips of the gulf.
  vec2 gauge=vec2(3.5,0.);
  vec2 slope=(vec2(seaLevel(p+gauge),seaLevel(p+gauge.yx))-level)/gauge.x;
  float chop=ribbon(p+vec2(-time*6.,time*2.),vec2(58.,84.))-.33;
  slope+=chop*.4*smoothstep(1.,12.,abs(level));
  vec3 normal=normalize(vec3(-slope.x,slope.y,1.));
  float light=max(0.,dot(normal,normalize(vec3(-.62,.34,.55))));
  float glint=pow(max(0.,dot(normal,normalize(vec3(-.40,-.18,.9)))),30.);
  float swollen=smoothstep(.9,12.,level);
  vec3 body=mix(vec3(.014,.065,.092),vec3(.07,.25,.27),light);
  color=mix(color,body+vec3(.12,.17,.18)*glint,swollen*.57);
  float ahead=surgeDistance(p)-surgeFront();
  // Foam runs in broken arcs and streaks along the following swell, not a white wall.
  float run=ribbon(vec2(ahead+grit.r*11.,p.y)+vec2(-time*10.,time*2.),vec2(101.,38.));
  float lace=smoothstep(.38,.63,run*.64+grit.r*.30+.10*wave);
  float high=smoothstep(3.,9.,level);
  float plume=high*(1.-smoothstep(8.,30.,abs(ahead)))*lace;
  float trail=swollen*smoothstep(0.,-48.,ahead)*lace;
  color=mix(color,vec3(.65,.76,.78),plume*.48+trail*.16);
  // Cataracts run down both irregular sides of the gulf; depth, rather than fire,
  // darkens the bottom. Foam is concentrated in the outer lips.
  float opened=70.*chasm(p);
  float fall=smoothstep(3.,13.,opened);
  if(fall>0.){
    float side=p.x-chasmLine(p.y);
    float strands=ribbon(vec2(side*.58+sign(side)*time*18.,p.y),vec2(180.,16.));
    float veil=smoothstep(.22,.66,strands+.25*grit.g);
    vec3 cataract=mix(vec3(.055,.13,.18),vec3(.36,.50,.53),veil);
    float bright=smoothstep(.57,.78,strands+.25*grit.r)*smoothstep(.43,.68,grit.g);
    cataract=mix(cataract,vec3(.65,.77,.80),bright*.70);
    float abyss=smoothstep(28.,63.,opened);
    cataract=mix(cataract,vec3(.007,.015,.022),abyss*(.82+.18*(1.-veil)));
    color=mix(color,cataract,fall);
  }
  float rim=smoothstep(.5,3.5,opened)*(1.-smoothstep(3.5,13.,opened));
  color=mix(color,vec3(.62,.74,.78),rim*.47*smoothstep(.46,.68,grit.r+.2*wave));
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
    float around=falloff(p,meneltarma,310.);
    float land=smoothstep(-.4,.8,h);
    float bare=field.w*land;
    // Seabed comes up as dark wet rock and silt, shedding the sea in runnels.
    vec3 rock=mix(vec3(.085,.092,.088),vec3(.29,.265,.215),n.r*.45+grit.b*.5);
    float shape=dot(color,vec3(.34,.5,.16));
    color=mix(color,rock*(.45+1.9*shape),bare*.93);
    float runnel=smoothstep(.57,.72,ribbon(p+vec2(0.,-time*9.),vec2(13.,41.))*.7+grit.r*.4);
    color=mix(color,vec3(.66,.76,.77),bare*runnel*.34*(1.-smoothstep(.46,.72,phase)));
    float moment=smoothstep(.07,.22,phase)*(1.-smoothstep(.78,.94,phase));
    float shoal=smoothstep(-37.,-2.,h)*(1.-land)*moment*min(1.,1.8*around);
    float rim=shoal*(1.-smoothstep(.5,10.,abs(h)));
    float boil=smoothstep(.43,.67,.46*grit.g+.35*ribbon(p+time*4.,vec2(58.,47.))+.19*wave);
    color=mix(color,vec3(.10,.34,.36),shoal*.38);
    color=mix(color,vec3(.78,.88,.89),rim*(.28+.56*boil)+shoal*boil*.18);
  }
  if(eventId==5){
    float submerged=1.-smoothstep(-.5,.5,h);
    color=mix(color,disturbedSea(color,p,h,grit,wave),submerged);
    // A rising, ragged tide darkens the shore before it disappears. Once under water,
    // shallow mud and foam mark the last land. The sacred summit is not a volcano.
    float wet=max(0.,field.w);
    float wake=max(0.,-field.w);
    float lace=smoothstep(.34,.64,ribbon(p+vec2(-time*4.,time*2.),vec2(88.,53.))*.65+grit.g*.36);
    float fringe=wet*exp(-abs(h)*.14);
    color=mix(color,color*vec3(.54,.67,.66),fringe*(1.-submerged)*.45);
    color=mix(color,vec3(.58,.73,.75),fringe*submerged*(.18+.49*lace));
    vec3 silt=mix(vec3(.12,.22,.24),vec3(.31,.36,.32),grit.b);
    // Deeply submerged terrain quickly disappears in the murk; shallow plumes are torn
    // into patches, rather than drawing the whole former island as a flat silhouette.
    float shallow=exp(-max(0.,-h)*.075);
    float muddy=wake*submerged*shallow*(.25+.75*lace);
    color=mix(color,silt,muddy*.40);
    color=mix(color,vec3(.63,.74,.74),muddy*lace*.23);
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
