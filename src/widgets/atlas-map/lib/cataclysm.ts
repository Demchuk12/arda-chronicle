import { numenorClock } from './numenor-motion';
import { elderMotion } from './elder-motion';

/**
 * Movement of land and sea during a transition. Everything follows from the phase and the
 * place, so a scene can stop at any moment and run backwards.
 */
export const upheaval =
  numenorClock +
  `
const vec2 illuin=vec2(400.,140.), ormal=vec2(400.,1490.);
const vec2 meneltarma=vec2(-474.,765.);
const vec2 angband=vec2(64.,112.);

${elderMotion}
vec2 lampStrikePoint(float south){
  return mix(illuin,ormal,south)+vec2(mix(-1.,1.,south)*lampHeight*(1.-lampHinge)*sin(1.555),0.);
}
// Moment when the ruin spreading from the fallen lamps reaches a place.
float ruinArrival(vec2 p){
  float drift=.045*(texture2D(noiseMap,p/700.).g-.5)+.025*(texture2D(noiseMap,p/190.).r-.5);
  return min(lampImpact(0.)+max(0.,distance(p,lampStrikePoint(0.))/3900.+drift),
             lampImpact(1.)+max(0.,distance(p,lampStrikePoint(1.))/3900.+drift));
}
float ezellohar(vec2 p){
  return 1.-smoothstep(.72,1.,length((p-vec2(-1142.,746.))/vec2(84.,44.)));
}
// A resting map is seen from straight above, where a tree or a pillar is only a dot. There the
// Lamps and the Trees lean back as if the eye stood lower. In a scene they stand upright.
float lying(){
  float atlasPose=.92*(1.-smoothstep(0.,.45,tilt));
  // Ease out of the atlas symbol into an upright body, then return only as the
  // next age is shown from above. A cinematic pillar does not lean with the camera.
  float upright=(eventId==1 || eventId==2)?smoothstep(0.,.13,phase)*(1.-smoothstep(.84,1.,phase)):0.;
  return atlasPose*(1.-upright);
}
vec3 poised(vec3 at){
  float back=lying(), c=cos(back), s=sin(back);
  // The lift cannot be seen from above. It keeps the near side out of the ground.
  return vec3(at.x,at.y*c+at.z*s,at.z*c-at.y*s+170.*s);
}
float lampBreak(float south){
  float since=phase-lampImpact(south);
  return eventId==1?smoothstep(-.012,.002,since)*(1.-smoothstep(.018,.07,since)):0.;
}
bool overNumenor(vec2 p){
  return p.x>-715. && p.x<-220. && p.y>540. && p.y<995.;
}
// The cataclysm is an analytic sequence of moving surfaces, not a fluid simulation.
// Every travelling crest, reflection, spray and settling block reads the same phase.
const vec2 gulf=vec2(-670.,765.);
float surgeDistance(vec2 p){
  vec2 q=p-gulf;
  // Broad wavefronts bend differently around Forostar and Hyarnustar.
  float r=length(q*vec2(1.,.80));
  float bow=14.*sin(q.y/108.)+9.*sin(q.y/47.+q.x/170.);
  return r+bow+11.*(texture2D(noiseMap,p/250.).r-.45);
}
float wavePowerAt(float at,float train){
  float lag=.042*train;
  return smoothstep(.25+lag,.37+lag,at)*(1.-smoothstep(.59+lag,.78+lag,at));
}
float chasmDepth(){
  return smoothstep(.11,.29,phase)*(1.-smoothstep(.53,.73,phase));
}
// The gulf opens outwards from a broken central throat; its ends close first.
float gulfActivity(float y,float at){
  float along=abs((y-765.)/335.);
  float start=.105+.105*along+.018*sin(y/46.);
  float end=.52+.065*(1.-along)+.012*sin(y/56.);
  return smoothstep(start,start+.16,at)*(1.-smoothstep(end,end+.155,at))
    *(1.-smoothstep(.72,1.,along));
}
float chasmLine(float y){
  float along=y-765.;
  return -668.+24.*sin(along/124.)+13.*sin(along/52.)
    +34.*(texture2D(noiseMap,vec2(y/620.,.71)).g-.43);
}
float squared(float value){ return value*value; }
float gulfWidth(float y,float gulfOpen){
  return (5.+19.*gulfOpen)*(.65+.65*texture2D(noiseMap,vec2(.64,y/179.)).r)
    *(.84+.16*cos((y-765.)/61.));
}
float gulfSide(vec2 p){
  return p.x-chasmLine(p.y)+8.*(texture2D(noiseMap,p/111.).r-.43);
}
float chasmAt(vec2 p,float at){
  if(abs(p.x+668.)>115. || abs(p.y-765.)>350.) return 0.;
  float gulfOpen=gulfActivity(p.y,at);
  float gap=gulfSide(p)/max(3.,gulfWidth(p.y,gulfOpen));
  return gulfOpen*exp(-gap*gap);
}
float chasm(vec2 p){
  return eventId==5?chasmAt(p,phase):0.;
}
// Refract the swell on the original shelf. Fixed geography keeps the travel clock from
// jumping when the higher resolution stage arrives; low shores and shelves slow the crest.
float waveTravel(vec2 p,float coast){
  float shelf=exp(-abs(coast)/14.);
  float delay=18.*shelf+22.*smoothstep(-2.,16.,coast);
  return surgeDistance(p)+delay;
}
// A broad asymmetric pulse, small preceding drawdown and following trough.
// x = height, y = derivative of height with distance, z = crest, w = spent wake.
vec4 swellPulse(float delta,float strength,float width){
  float frontWidth=width*.73;
  float backWidth=width*1.40;
  float span=mix(backWidth,frontWidth,smoothstep(-8.,8.,delta));
  float q=delta/span;
  float crest=exp(-q*q);
  float d=delta+width*1.85;
  float trough=exp(-squared(d/(width*1.18)));
  float ebbAt=delta-width*1.20;
  float ebb=exp(-squared(ebbAt/(width*.95)));
  float height=strength*(crest-.22*trough-.17*ebb);
  float slope=strength*(-2.*q/span*crest+.44*d/(width*width*1.39)*trough
    +.34*ebbAt/(width*width*.90)*ebb);
  return vec4(height,slope,strength*crest,strength*exp(-squared((delta+width*.90)/(width*1.4))));
}
// x = the moving sea height (including directional wind chop), y its radial gradient,
// z and w carry continuous breaking/wake energy for the fragment shader.
vec4 numenorWaves(vec2 p,float at){
  if(at<.11 || at>.89 || abs(p.y-765.)>810. || p.x>420. || p.x<-1520.) return vec4(0.);
  vec2 q=p-gulf;
  float coast=decode(texture2D(previousMap,(p-bounds.xy)/bounds.zw));
  float travel=waveTravel(p,coast);
  float shelf=exp(-abs(coast)/18.);
  float reach=exp(-squared(q.y/520.))*(.32+.68*smoothstep(-185.,24.,q.x));
  float shoal=.80+.34*shelf;
  float spread=.78+.22*exp(-travel/450.);
  // Each crest moves on its own clock and successively loses energy.
  float d0=travel-swellFrontAt(at,0.);
  float d1=travel-swellFrontAt(at,1.);
  float d2=travel-swellFrontAt(at,2.);
  float w0=(30.+.035*swellFrontAt(at,0.))*(1.-.22*shelf);
  float w1=(24.+.029*swellFrontAt(at,1.))*(1.-.22*shelf);
  float w2=(22.+.024*swellFrontAt(at,2.))*(1.-.18*shelf);
  vec4 rolling=swellPulse(d0,swellAmplitude(0.)*wavePowerAt(at,0.),w0)
    +swellPulse(d1,swellAmplitude(1.)*wavePowerAt(at,1.),w1)
    +swellPulse(d2,swellAmplitude(2.)*wavePowerAt(at,2.),w2);
  rolling*=reach*shoal*spread;
  // Longer wind waves still move between the main crests. Use phase, not wall clock,
  // so pausing or reversing the scene does not reset the sea.
  float gust=smoothstep(.14,.32,at)*(1.-smoothstep(.68,.89,at))*reach
    *(1.-smoothstep(920.,1800.,extent.x));
  float wind=gust*(.80*sin(dot(p,vec2(.173,.091))-46.*at)
    +.44*sin(dot(p,vec2(.092,-.153))-36.*at));
  rolling.x+=wind;
  return rolling;
}
float seaLevelAt(vec2 p,float at){
  if(at<=.11 || at>=.89 || abs(p.y-765.)>810. || p.x>420. || p.x<-1520.) return 0.;
  float waves=numenorWaves(p,at).x;
  if(abs(p.x+668.)>125. || abs(p.y-765.)>350.) return waves;
  float opened=chasmAt(p,at);
  float gulfOpen=gulfActivity(p.y,at);
  float side=abs(gulfSide(p));
  float pull=gulfOpen*2.8*exp(-squared((side-1.8*gulfWidth(p.y,gulfOpen))/20.));
  return waves-56.*opened-pull;
}
float seaLevel(vec2 p){
  return eventId==5?seaLevelAt(p,phase):0.;
}
// Water displaced by the changing land. Broad, low swells carry across
// the continental shelf rather than a rigid vertical wall. The rise of the
// island pushes irregular waves outward, with a smaller following swell.
float earlySeaLevel(vec2 p){
  if(eventId==3){
    if(phase<=.12 || phase>=.91 || abs(p.y-515.)>720. || p.x<-850. || p.x>660.) return 0.;
    float drift=texture2D(noiseMap,p/1240.).r-.43;
    float front=-420.+720.*smoothstep(.11,.85,phase);
    float distance=p.x+.065*(p.y-500.)+42.*drift-front;
    float swell=.67*exp(-pow(distance/60.,2.))+.33*exp(-pow((distance+105.)/108.,2.));
    float trough=.23*exp(-pow((distance-57.)/49.,2.));
    return 5.6*(swell-trough)*exp(-pow((p.y-515.)/470.,2.))
      *smoothstep(.12,.28,phase)*(1.-smoothstep(.69,.91,phase));
  }
  if(eventId==4){
    vec2 q=p-meneltarma;
    if(phase<=.18 || phase>=.94 || dot(q,q)>520.*520.) return 0.;
    vec2 drift=texture2D(noiseMap,p/870.).rg-.43;
    // Vary wave paths around the island's peninsulas; the swell is not
    // a perfectly circular pulse on the map.
    float reach=length(q*vec2(.79,1.08)+vec2(19.,-12.)+58.*drift)
      +32.*drift.g+q.x*.09;
    float distance=reach-(42.+332.*smoothstep(.16,.87,phase));
    float crest=exp(-pow(distance/39.,2.));
    float wake=.37*exp(-pow((distance+73.)/57.,2.));
    float trough=.27*exp(-pow((distance-40.)/33.,2.));
    float windward=.46+.54*smoothstep(.21,.71,drift.r+.43);
    return 2.2*(crest+wake-trough)*windward*smoothstep(.18,.34,phase)
      *(1.-smoothstep(.76,.94,phase))*exp(-pow(reach/470.,2.));
  }
  return 0.;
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
    t=max(smoothstep(-.01,.19,clock),smoothstep(.82,.995,phase));
    h=mix(ha,hb,t);
    // The ground gapes, burns and closes again behind the front.
    float gape=smoothstep(-.035,.03,clock)*(1.-smoothstep(.12,.30,clock))*(1.-smoothstep(.80,.95,phase));
    float line=abs(warp.x+.26*inlets.x+.03);
    float fault=1.-smoothstep(.0,.006+.022*gape,line);
    turmoil=gape*fault;
    h=mix(h,min(h,1.5),turmoil*.8);
    // A low swell of earth runs with the front.
    h+=5.*exp(-pow((clock+.005)/.021,2.))*smoothstep(0.,4.,h)*(1.-smoothstep(.88,1.,phase));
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
      float arrival=.235+.48*front+.032*ridge+.030*warp.g+.018*inlets.r;
      float clock=phase-arrival;
      // Low valleys subside gently ahead of the sea. Only the country
      // around Angband opens into fissures before the main flood.
      float north=falloff(p,angband,165.);
      float rent=north*smoothstep(.05,.16,phase)*(1.-smoothstep(.32,.53,phase));
      float line=abs(warp.r+.32*inlets.g-.01);
      float fissure=1.-smoothstep(.001,.007+.015*rent,line);
      float slump=smoothstep(-.19,-.015,clock)*smoothstep(0.,.04,phase)*(.14+.22*ridge);
      float face=ha*(1.-slump);
      face=mix(face,-4.,fissure*rent*.55);
      // A timed coast crossing independent of the eventual ocean depth.
      // Deep target pixels must not instantly drown the low valleys just
      // because their final bathymetry is -100. Broken ridges settle into
      // the water, then the basin continues to deepen under the waves.
      float fall=1.-smoothstep(-.105,.012,clock);
      float drowned=smoothstep(-.008,.20,clock);
      float finish=smoothstep(.86,.985,phase);
      h=mix(face*fall+hb*drowned,hb,finish);
      t=max(smoothstep(-.06,.20,clock),finish);
      // Foam is tied to the height crossing the water line, not painted
      // across an arbitrary advancing strip of dry land.
      float shore=1.-smoothstep(.55,6.5,abs(h));
      float breaking=smoothstep(-.05,.005,clock)*(1.-smoothstep(.045,.17,clock));
      float crest=shore*breaking;
      float wake=smoothstep(.016,.08,clock)*(1.-smoothstep(.17,.40,clock));
      wake*=1.-smoothstep(-3.,.5,h);
      turmoil=(crest-.86*wake)*(1.-smoothstep(.88,.99,phase));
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
      // Raise the broad central platform with the crest, while lower
      // peninsulas and bays are still submerged. This is a landmass
      // emerging, not an isolated spike growing out of the ocean.
      float core=falloff(p,meneltarma,108.);
      float riseAt=.24+.115*(1.-peak)+.095*(1.-front)+.07*(1.-core)+.025*inlets.r;
      float clock=phase-riseAt;
      float seabed=ha*(1.-smoothstep(-.22,.001,clock));
      float raised=hb*smoothstep(-.01,.27,clock);
      float finish=smoothstep(.85,.985,phase);
      t=max(smoothstep(-.10,.27,clock),finish);
      h=mix(seabed+raised,hb,finish);
      // Newly exposed stone and beaches shed water, then dry in place.
      float fresh=smoothstep(-2.,3.5,h)*(1.-smoothstep(.19,.42,clock));
      turmoil=fresh*(1.-smoothstep(.79,.98,phase));
    }
  }else if(eventId==5){
    float removal=smoothstep(.69,.77,phase);
    float opening=smoothstep(.40,.78,phase);
    t=mix(removal,opening,smoothstep(-760.,-705.,p.x));
    h=mix(ha,hb,t);
    // The country descends as a coherent land mass, preserving the mountain profiles
    // above the water. The worker's sea-connected arrival field gives the low shores
    // an earlier, smaller settlement; it does not dissolve one pixel at a time.
    if(overNumenor(p) && ha>0. && hb<0.){
      float front=texture2D(floodMap,uv).r;
      if(front<.002) front=clamp(ha/70.,.04,1.);
      float east=smoothstep(-640.,-280.,p.x);
      float first=.30+.085*front+.026*inlets.r;
      float coastal=(.48+.52*(1.-front))*6.*smoothstep(first,first+.26,phase);
      float hinge=(1.-east)*4.*smoothstep(.31,.52,phase);
      float settled=ha-islandSubsidence(phase)-coastal-hinge;
      // After passing below the sea, the drowned bed can blend quietly into the
      // final bathymetry. A last common tail guarantees the exact destination map.
      float buried=(1.-smoothstep(-28.,-2.,settled))*smoothstep(.48,.83,phase);
      float finalBed=smoothstep(.78,.94,phase);
      t=max(buried,finalBed);
      h=mix(settled,hb,t);
      float contact=exp(-abs(settled)*.17);
      float energy=smoothstep(.27,.40,phase)*(1.-smoothstep(.72,.87,phase));
      float wet=contact*energy;
      float wake=smoothstep(.34,.49,phase)*(1.-smoothstep(.71,.91,phase))
        *smoothstep(.5,8.,-settled)*exp(-max(0.,-settled)*.048);
      turmoil=wet-.62*wake;
      t=max(smoothstep(ha*.22,max(ha*.65,1.),ha-settled),t);
    }
    h-=84.*chasm(p);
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
  vec4 rolling=numenorWaves(p,phase);
  float opened=chasm(p);
  if(abs(rolling.x)+rolling.z+rolling.w+opened<.025) return color;
  vec2 ray=normalize((p-gulf)*vec2(1.,.64)+vec2(.01,0.));
  vec2 tangent=vec2(-ray.y,ray.x);
  float timeAlong=phase*15.;
  float gust=smoothstep(.14,.32,phase)*(1.-smoothstep(.68,.89,phase));
  vec2 windSlope=gust*.14*vec2(cos(dot(p,vec2(.173,.091))-46.*phase),
    cos(dot(p,vec2(.092,-.153))-36.*phase));
  // An analytic normal follows the same evolving crests as the displaced sea.
  vec2 slope=ray*rolling.y+windSlope;
  vec3 normal=normalize(vec3(-slope.x,slope.y,1.));
  float diffuse=max(0.,dot(normal,normalize(vec3(-.57,.42,.72))));
  float glint=pow(max(0.,dot(normal,normalize(vec3(-.30,-.23,.93)))),35.);
  float ruffle=smoothstep(.6,11.,abs(rolling.x))*.50+clamp(abs(rolling.y),0.,.5);
  vec3 body=mix(vec3(.017,.066,.106),vec3(.075,.235,.27),diffuse);
  color=mix(color,body+vec3(.13,.19,.21)*glint,clamp(ruffle,0.,.68));
  // Break in patches along the travelling crests. Long pale strands shear with
  // the tangential wind; fine foam rides behind the front rather than repainting
  // one fixed contour or forming a flat white wall.
  vec2 flow=p-ray*(timeAlong*18.)-tangent*(timeAlong*3.5);
  vec2 strands=vec2(dot(flow,ray),dot(flow,tangent));
  float lace=ribbon(strands+vec2(10.*grit.r,7.*grit.g),vec2(72.,43.));
  float finer=texture2D(noiseMap,(strands+vec2(timeAlong*3.,0.))/vec2(32.,19.)).r;
  float foam=smoothstep(.38,.65,.57*lace+.26*finer+.17*wave);
  float shore=exp(-abs(h)*.12);
  float breaking=smoothstep(4.,13.,rolling.z)*(.50+.50*shore);
  float wake=smoothstep(2.,12.,rolling.w)*smoothstep(.51,.72,finer+.14*lace);
  float lip=breaking*foam*smoothstep(.40,.70,lace+.10*grit.g);
  color=mix(color,vec3(.70,.81,.83),lip*.72+wake*.19);
  // Water drains into the growing, curved gulf. Its darkness is real depth;
  // foam streams inward in broken streaks and thins as the throat closes.
  if(opened>.005){
    float gulfOpen=gulfActivity(p.y,phase);
    float side=gulfSide(p);
    float across=abs(side)/max(3.,gulfWidth(p.y,gulfOpen));
    float run=abs(side)+timeAlong*13.;
    float streaks=ribbon(vec2(run,p.y+3.*sin(run*.1)),vec2(104.,14.));
    float grain=texture2D(noiseMap,vec2(run,p.y)/vec2(31.,21.)).g;
    float fall=smoothstep(.06,.25,opened);
    float darkness=smoothstep(.35,.96,opened);
    float stream=smoothstep(.31,.68,streaks*.78+.22*grain);
    vec3 cataract=mix(vec3(.048,.13,.18),vec3(.29,.45,.50),stream);
    float glimmer=smoothstep(.53,.76,streaks+.13*grain)*gulfOpen;
    cataract=mix(cataract,vec3(.64,.75,.78),glimmer*.56);
    cataract=mix(cataract,vec3(.006,.017,.027),darkness*(.83+.16*(1.-stream)));
    color=mix(color,cataract,fall);
    float edge=gulfOpen*exp(-squared((across-1.26)/.25));
    color=mix(color,vec3(.66,.78,.81),edge*foam*.52);
  }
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
  float eddy=smoothstep(.29,.68,lace*.72+grit.b*.18+wave*.16);
  color=mix(color,silt,wake*(.29+.37*shallow)*(.38+.62*eddy));
  color=mix(color,vec3(.64,.72,.71),wake*froth*(.07+.24*shallow));
  if(field.w>0.){
    float spray=smoothstep(.42,.64,.50*grit.g+.22*wave+.35*lace);
    color=mix(color,mix(vec3(.27,.39,.39),vec3(.84,.87,.84),spray),field.w*(.19+.68*spray));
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
    // Broken, charred ground remains behind the moving upheaval. Only the late
    // passage into the next age replaces it, rather than grass sprouting at once.
    float scorch=smoothstep(-.005,.07,clock)*(1.-smoothstep(.87,.99,phase));
    float fracture=smoothstep(.36,.75,n.b*.55+grit.g*.45);
    color=mix(color,color*vec3(.46,.38,.32),scorch*land*(.40+.40*fracture));
    float heat=max(falloff(p,lampStrikePoint(0.),210.),falloff(p,lampStrikePoint(1.),210.));
    float ember=smoothstep(.69,.88,grit.g*.62+n.b*.48)*scorch*(1.-smoothstep(.09,.32,clock));
    float edge=exp(-pow(clock/.018,2.))*fracture*(1.-smoothstep(.70,.90,phase));
    float flicker=.86+.14*sin(time*1.4+grit.r*17.);
    color+=land*flicker*(moltenGround(field.w*.82,grit.b*1.2)
      +moltenGround(ember*(.24+.45*heat),grit.r)+vec3(.70,.25,.055)*edge*heat*.66);
    // The sea rises in tumult behind the same front.
    float surge=exp(-pow((clock-.05)/.035,2.))*(1.-land)*smoothstep(-62.,-4.,h)*(1.-smoothstep(.75,.9,phase));
    color+=vec3(.42,.50,.50)*surge*smoothstep(.40,.68,grit.g*.7+wave*.25+n.b*.2);
  }
  if(eventId==2){
    // Ungoliant's unlight gathers around Ezellohar and strips the living hill
    // of its sheen. Keep the aftermath local; the world's dawn follows later.
    float reach=ezellohar(p+7.*(n.rg-.5));
    float shadow=reach*smoothstep(.10,.33,phase)*(1.-smoothstep(.48,.78,phase));
    float dry=reach*smoothstep(.25,.62,phase)*(1.-smoothstep(.86,1.,phase));
    color=mix(color,color*vec3(.40,.42,.51),shadow*.62);
    color=mix(color,color*vec3(.69,.55,.43),dry*(.42+.38*grit.g));
  }
  if(eventId==3 || eventId==4){
    // Moving crest and dark trough follow the actual displaced sea height.
    // Thin broken reflections, no painted circular white wave rings.
    float level=field.x-h;
    float water=1.-smoothstep(-.3,.4,h);
    float glint=smoothstep(.50,.75,ribbon(p+vec2(-time*3.,time*.8),vec2(154.,48.))*.76+wave*.28);
    float crest=smoothstep(.4,eventId==3?3.9:1.9,level);
    float trough=smoothstep(.14,1.1,-level);
    color=mix(color,color*vec3(.63,.76,.80),water*trough*.28);
    // The emerging island displaces the water, but only scattered
    // wind-facing wavelets catch bright sky. The sea is not a blue ring.
    float scatter=eventId==4?smoothstep(.39,.68,n.g*.72+grit.b*.28):1.;
    vec3 reflection=eventId==4?vec3(.045,.085,.095):vec3(.11,.20,.21);
    color+=water*crest*reflection*(.14+.66*glint)*scatter;
    color=mix(color,vec3(.55,.68,.70),water*crest*glint*scatter*(eventId==4?.10:.25));
  }
  if(eventId==3){
    color=breakingWater(color,p,h,field,grit,wave);
    // Fires of Angband show through the first chasms.
    float north=falloff(p,angband,170.)*smoothstep(.06,.16,phase)*(1.-smoothstep(.30,.50,phase));
    vec2 cracks=texture2D(noiseMap,p/1060.).rg-.5+.32*(texture2D(noiseMap,p/141.).gr-.5);
    float vein=1.-smoothstep(.0,.020,abs(cracks.x-.01));
    float web=1.-smoothstep(.0,.030,abs(n.r-.5+.2*(grit.r-.5)));
    // Fires reveal the breaking fortress; the remainder of the coast
    // has dark fractured rock rather than luminous cracks everywhere.
    color+=moltenGround(north*max(vein,.46*web)*.72,grit.b*1.15);
  }
  if(eventId==4){
    float around=falloff(p,meneltarma,310.);
    float land=smoothstep(-.4,.8,h);
    float bare=field.w*land;
    // Seabed comes up as dark wet rock and silt, shedding the sea in runnels.
    vec3 rock=mix(vec3(.085,.092,.088),vec3(.29,.265,.215),n.r*.45+grit.b*.5);
    float shape=dot(color,vec3(.34,.5,.16));
    color=mix(color,rock*(.45+1.9*shape),bare*.93);
    vec2 downhill=normalize(p-meneltarma+.1);
    // Water streams away from the central ridge in uneven valleys.
    vec2 rill=vec2(dot(p,vec2(-downhill.y,downhill.x)),distance(p,meneltarma));
    float runnel=smoothstep(.54,.71,ribbon(rill+vec2(0.,-time*6.),vec2(19.,49.))*.70+grit.r*.35);
    color=mix(color,vec3(.55,.65,.65),bare*runnel*.31*(1.-smoothstep(.53,.76,phase)));
    float moment=smoothstep(.07,.22,phase)*(1.-smoothstep(.78,.94,phase));
    float shoal=smoothstep(-37.,-2.,h)*(1.-land)*moment*min(1.,1.8*around);
    float rim=shoal*(1.-smoothstep(.5,10.,abs(h)));
    float boil=smoothstep(.43,.67,.46*grit.g+.35*ribbon(p+time*4.,vec2(58.,47.))+.19*wave);
    color=mix(color,vec3(.12,.32,.34),shoal*.32);
    color=mix(color,vec3(.72,.82,.83),rim*(.16+.59*boil)+shoal*boil*.12);
  }
  if(eventId==5){
    float submerged=1.-smoothstep(-.5,.5,h);
    color=mix(color,disturbedSea(color,p,h,grit,wave),submerged);
    // The retreating shore has a wet tidal edge and wakes that advect into the
    // newly flooded shallows. The entire drowned island never becomes a pale sticker.
    float wet=max(0.,field.w);
    float wake=max(0.,-field.w);
    vec2 ray=normalize((p-gulf)*vec2(1.,.64)+vec2(.01,0.));
    vec2 flow=p-ray*(phase*220.)+vec2(phase*17.,-phase*31.);
    float streak=ribbon(flow,vec2(93.,47.));
    float foam=smoothstep(.39,.65,streak*.65+grit.g*.36+.12*wave);
    float contact=exp(-abs(h)*.20);
    float energy=smoothstep(.25,.36,phase)*(1.-smoothstep(.76,.88,phase));
    color=mix(color,color*vec3(.52,.62,.60),energy*contact*(1.-submerged)*.40);
    color=mix(color,vec3(.66,.78,.78),max(wet,energy*.8)*contact*submerged*(.13+.52*foam));
    vec3 silt=mix(vec3(.11,.21,.23),vec3(.31,.37,.31),grit.b);
    float shallow=exp(-max(0.,-h)*.095);
    float muddy=wake*submerged*shallow*(.24+.76*foam);
    color=mix(color,silt,muddy*.41);
    color=mix(color,vec3(.65,.76,.76),muddy*foam*.28);
    // Aman and Eressëa pass into light, out of the circles of the world.
    // Broad patterns, since the camera is already far away and small ones would repeat.
    vec3 broad=texture2D(noiseMap,(p+vec2(phase*135.,0.))/2900.).rgb;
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
  float unlight=smoothstep(.10,.39,phase-.055*reach/3200.);
  float west=(p.x+1800.+260.*(n.r-.5))/4200.;
  float moon=smoothstep(-.10,.26,(phase-.46)*3.4-west);
  float sun=smoothstep(-.08,.36,(phase-.66)*4.0-west);
  sun=max(sun,smoothstep(.93,.995,phase));
  float bright=dot(color,vec3(.3,.55,.15));
  vec3 dark=mix(color,vec3(bright),.55)*vec3(.34,.39,.54);
  vec3 moonlit=mix(color,vec3(bright),.62)*vec3(.34,.44,.62);
  vec3 night=mix(dark,moonlit,moon);
  float glow=sun*(1.-sun)*4.;
  vec3 day=color*mix(vec3(1.),vec3(1.32,.90,.60),glow*.85);
  return mix(color,mix(night,day,sun),unlight);
}
`;
