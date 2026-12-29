import { spectacle, upheaval } from './cataclysm';
import { airPalette, skyDecks } from './sky';
import { helcaraxeMaterialGLSL } from './helcaraxe-ice';

export const geography =
  `
uniform sampler2D previousMap, nextMap, noiseMap, floodMap, localMap, localNext;
uniform sampler2D previousLight, nextLight, localLight, localNextLight;
uniform sampler2D mistyMap;
uniform float mistyReady, volcanicActivity;
uniform vec4 localBounds;
uniform float localWeight;
uniform vec4 bounds;
uniform float time, storm, shadow, lamps, trees, eruption, night, renewal;
// The resting map gets a program of its own, so the compiler can drop every scene from it.
#ifdef RESTING
const int eventId=0;
const float phase=0.;
#else
uniform int eventId;
uniform float phase;
#endif
uniform vec2 centre, extent, beacons, strike;
uniform vec3 globe;
uniform float flash, veil, overviewClarity;
uniform float tilt,meres,beleriandScorched,hillOfSlain,ivrinDefiled;
// Fields around the towns that stand at this date: the Shire, Dale, lower Anduin.
uniform vec3 tilled;

float noiseAt(vec2 point) {
  return texture2D(noiseMap,point/512.).r;
}
float falloff(vec2 p,vec2 source,float radius){
  vec2 d=(p-source)/radius;
  return exp(-dot(d,d));
}
// Alluvial terrace between Mindolluin and the west bank of the Anduin.
float pelennor(vec2 p){
  vec2 offset=(p-vec2(1250.,944.))/vec2(34.,31.);
  return 1.-smoothstep(.48,1.32,dot(offset,offset));
}
const vec2 orodruin=vec2(1580.,944.);
const vec2 utumno=vec2(770.,-112.);
// Use the same distorted radial coordinates for the rim, lava and cooled basalt.
vec2 caldera(vec2 p){
  vec2 q=p-orodruin;
  vec2 drift=texture2D(noiseMap,p/96.).rg-.5;
  return q+drift*min(length(q)*.56,6.)+(texture2D(noiseMap,p/24.).rg-.5)*.9;
}
float decode(vec4 field){
  return dot(field.rg,vec2(255.,255./256.))-128.;
}
// Inverse of packRiver. Valley moisture alone never cuts a water channel.
float riverWater(float encoded){
  return max(0.,(encoded-.4)/.6);
}
// Map units to the nearest bank on dry land.
float bankDistance(float encoded){
  float k=max(0.,1.-encoded/.4);
  return 36.*k*k;
}
// Rivers use unwarped world coordinates, like the waterways of the SVG.
float localShare(vec2 p){
  if(localBounds.z<=0.) return 0.;
  vec2 localUV=(p-localBounds.xy)/localBounds.zw;
  vec2 edge=min(localUV,1.-localUV);
  return localWeight*smoothstep(0.,.045,min(edge.x,edge.y));
}
float riverField(vec2 p,float share){
  vec2 uv=(p-bounds.xy)/bounds.zw;
  float near=localShare(p);
#ifdef RESTING
  float river=texture2D(previousMap,uv).a;
  return near>0.?mix(river,texture2D(localMap,(p-localBounds.xy)/localBounds.zw).a,near):river;
#else
  vec2 rivers=vec2(texture2D(previousMap,uv).a,texture2D(nextMap,uv).a);
  if(near>0.){
    vec2 localUV=(p-localBounds.xy)/localBounds.zw;
    rivers=mix(rivers,vec2(texture2D(localMap,localUV).a,texture2D(localNext,localUV).a),near);
  }
  return mix(rivers.x,rivers.y,share);
#endif
}
` +
  upheaval +
  `
// Coordinates of the last terrain() lookup in the source fields.
vec2 fieldPoint;
vec4 terrain(vec2 p){
  vec2 warp=texture2D(noiseMap,p/1060.).rg-.5;
  vec2 inlets=texture2D(noiseMap,p/141.).rg-.5;
  vec2 samplePoint=p+warp*12.+inlets*5.;
  float nearView=1.-smoothstep(320.,1350.,extent.x);
  if(nearView>0.){
    // Smaller coves share the same coordinates across tiles and flood phases.
    vec2 coves=texture2D(noiseMap,(p+inlets*4.)/54.).rg-.5;
    samplePoint+=nearView*(3.4*coves+1.1*(texture2D(noiseMap,p/17.).rg-.5));
  }
  // Valleys and river mouths must meet their rivers, so the distortion fades towards the water.
  float river=riverField(p,phase);
  float dryland=bankDistance(river);
  // The overview changes slowly enough to hide the steps of its packed distance.
  float valley=bankDistance(texture2D(previousMap,(p-bounds.xy)/bounds.zw).a);
  samplePoint=mix(p,samplePoint,smoothstep(1.,30.,valley));
  fieldPoint=samplePoint;
  vec2 uv=(samplePoint-bounds.xy)/bounds.zw;
  vec4 a=texture2D(previousMap,uv);
#ifdef RESTING
  vec4 b=a;
#else
  vec4 b=texture2D(nextMap,uv);
#endif
  // Heights are packed in two bytes. Decode each source before blending them.
  float ha=decode(a), hb=decode(b);
  float near=localShare(samplePoint);
  if(near>0.){
    vec2 localUV=(samplePoint-localBounds.xy)/localBounds.zw;
    vec4 closeA=texture2D(localMap,localUV);
#ifdef RESTING
    vec4 closeB=closeA;
#else
    vec4 closeB=texture2D(localNext,localUV);
#endif
    ha=mix(ha,decode(closeA),near);
    hb=mix(hb,decode(closeB),near);
    a=mix(a,closeA,near);
    b=mix(b,closeB,near);
  }
  float h=heave(p,uv,ha,hb,warp,inlets);
  if(eventId!=0){
    river=riverField(p,morph);
    dryland=bankDistance(river);
  }
  float detail=texture2D(noiseMap,p/690.).b;
  float rough=noiseAt(p*.21);
  float massif=smoothstep(16.,70.,h);
  h*=mix(.77+rough*.46,.22+detail*.86,massif);
  h+=massif*9.*(texture2D(noiseMap,p/205.).b-.5);
  h+=smoothstep(0.,7.,h)*(detail-.5)*5.;
  // Keep the ridges in world coordinates as the camera moves.
  float closeUp=1.-smoothstep(320.,1350.,extent.x);
  // Same origin and sample spacing as tools/bake-terrain.py. Use the original
  // elevation near seams, shorelines and the northern junction with the Grey Mountains.
  vec2 tile=(p-vec2(768.,16.))/vec2(384.,768.);
  vec2 margin=min(tile,1.-tile);
  float weight=mistyReady*(1.-lamps)*smoothstep(0.,12.,h)
    *smoothstep(.0,.18,margin.x)*smoothstep(.0,.13,margin.y);
  if(weight>0.){
    vec2 packedHeight=texture2D(mistyMap,tile).rg;
    float altitude=dot(packedHeight,vec2(127.5,255./512.));
    h=mix(h,altitude,weight);
  }
  h=mix(h,min(h,16.+2.*detail),.98*pelennor(p));
  // Carve the final elevation, including the high-resolution Misty Mountains.
  // The narrow channels follow the same warped ridges at every zoom.
  if(closeUp>0.){
    vec2 face=p+warp*9.+inlets*2.;
    vec2 crag=texture2D(noiseMap,face/39.).rb-.5;
    // Lift exposed headlands behind the waterline. Leave estuaries flat.
    float exposed=smoothstep(.34,.61,rough+.32*inlets.y)
      *smoothstep(2.,25.,dryland);
    float bluff=smoothstep(0.,1.5,h)*(1.-smoothstep(1.5,6.,h));
    h+=closeUp*bluff*exposed*(4.2+crag.x*1.6+crag.y*2.);
    // Eroded tiles bring their own gullies.
    float rockWeight=smoothstep(17.,60.,h)*(1.-.85*weight);
    float fissure=texture2D(noiseMap,(face+crag*1.8)/vec2(64.,129.)).r;
    float cleft=1.-smoothstep(.0,.079,abs(fissure-.51));
    h+=closeUp*smoothstep(0.,8.,h)*(crag.x*.24+crag.y*.16+
       rockWeight*(crag.y*3.8+crag.x*1.7-cleft*2.8));
  }
  if(h>0.){
    // A low uneven bank borders the water.
    float bank=1.-smoothstep(0.,.8+2.2*rough,dryland);
    h-=closeUp*min(h*.4,1.3*bank);
  }
  // Cut a narrow pass between the two ranges at the Morannon.
  vec2 gap=p-vec2(1432.,744.);
  gap.x-=gap.y*.26+inlets.x*5.;
  vec2 corridor=gap/vec2(7.,44.);
  h=mix(h,min(h,18.+detail*3.),1.-smoothstep(.05,1.,dot(corridor,corridor)));
  // Barad-dûr stands on a mountain-throne at the end of a rocky spur.
  // This low relief belongs to the terrain, not the destructible citadel.
  // The broad saddle stretches towards Ered Lithui and remains in the Fourth Age.
  if(distance(p,vec2(1700.,844.))<105. && h>0.){
    vec2 spur=p-vec2(1700.,864.);
    spur.x+=spur.y*.22;
    vec2 ridge=(spur+vec2(0.,21.))/vec2(49.,86.);
    float broad=exp(-dot(ridge,ridge)*2.6);
    vec2 crown=spur/vec2(44.,34.);
    float high=1.-smoothstep(.25,1.3,dot(crown,crown));
    float roughRock=(detail-.5)*4.+(rough-.5)*3.;
    float grown=eventId==1?morph:1.-lamps;
    h+=grown*(11.*broad+13.*high+roughRock*high);
  }
  if(distance(p,orodruin)<68. && h>0.){
    vec2 q=caldera(p);
    float r=length(q);
    float flank=max(0.,1.-r/52.);
    float cone=16.+flank*flank*65.;
    float rim=6.+renewal*2.3;
    float bowl=1.-smoothstep(rim-3.7,rim+.6,r);
    cone-=bowl*(39.+renewal*9.);
    vec2 ray=q/max(r,1.);
    float folds=texture2D(noiseMap,ray*.64+q*.004).b;
    cone+=flank*(folds-.5)*17.*smoothstep(3.,10.,r);
    // The mountain is younger than the Lamps.
    float grown=eventId==1?morph:1.-lamps;
    h=mix(h,cone,grown*(1.-smoothstep(20.,54.,r))*smoothstep(0.,6.,h));
  }
  return vec4(h,mix(a.b,b.b,morph),river,turmoil);
}
`;

export const groundVertex =
  geography +
  `
varying vec2 coord;
varying vec3 sphere;
varying float horizonFade;
uniform vec4 flightLens;
uniform vec2 flightDepth;
uniform vec3 flightAzimuth;
void main(){
  coord=centre+vec2(position.x,-position.y)*extent;
  horizonFade=0.;
#ifndef RESTING
  if(flightLens.z>0.){
    // Intersect the camera rays with the world plane. An expanded frustum keeps
    // elevated mountains in shot; vertices cluster naturally in the foreground
    // even when the view reaches far enough to show a horizon.
    vec2 ray=position.xy*vec2(2.72*flightLens.w,2.96*flightLens.z);
    float down=cos(tilt)-ray.y*sin(tilt);
    float north=sin(tilt)+ray.y*cos(tilt);
    float depth=min(flightDepth.y,flightLens.y/max(.0001,down));
    // Rotate with the camera's horizontal orbit. The land, waves and objects
    // all occupy the same world coordinates and therefore share the parallax.
    vec2 heading=vec2(ray.x*flightAzimuth.z-north*flightAzimuth.y,
      ray.x*flightAzimuth.y+north*flightAzimuth.z);
    coord=vec2(flightAzimuth.x+heading.x*depth,flightLens.x-heading.y*depth);
    horizonFade=smoothstep(.50,.98,(depth-flightDepth.x)/max(1.,flightDepth.y-flightDepth.x));
  }
#endif
  float sea=seaLevel(coord)+earlySeaLevel(coord);
  float ground=terrain(coord).x;
  // The Downfall supplies directional moving swells and its own wind chop;
  // do not superimpose the old random, time-dependent vertical water jitter.
  float chop=eventId==5?0.:storm*4.*noiseAt(coord*3.+time*4.);
  float altitude=ground>sea?ground:sea+chop;
  vec3 world=vec3(coord.x,-coord.y,altitude);
  sphere=vec3(0.,0.,1.);
  if(globe.z>0.){
    // Seen from afar the mountains hardly rise above the rim.
    altitude/=1.+1400.*globe.z;
    // Wrap the plain around a sphere that touches it below the camera.
    vec2 ray=world.xy-vec2(globe.x,-globe.y);
    float span=length(ray), angle=min(span*globe.z,3.);
    vec2 heading=ray/max(span,.001);
    sphere=vec3(heading*sin(angle),cos(angle));
    world=vec3(vec2(globe.x,-globe.y),0.)+sphere*(1./globe.z+altitude)-vec3(0.,0.,1./globe.z);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;

export const groundFragment =
  geography +
  airPalette +
  `
#ifndef RESTING
uniform vec4 flightLens;
uniform vec3 flightAzimuth;
uniform vec2 frameResolution;
uniform float skyLine;
` +
  skyDecks +
  `
#endif
varying vec2 coord;
varying vec3 sphere;
varying float horizonFade;
uniform sampler2D crownMap, downsMap;
uniform float downsReady;
// Signed distance across a cooling tongue, tapered from vent to tip.
float lavaRun(vec2 q,vec2 endPoint,float width){
  float t=clamp(dot(q,endPoint)/dot(endPoint,endPoint),0.,1.);
  return length(q-endPoint*t)-width*(1.-.81*t);
}
// Baked sun and height above the surroundings, see sunlight.ts.
vec2 bakedLight(vec2 q){
  vec2 uv=(q-bounds.xy)/bounds.zw;
  float near=localShare(q);
#ifdef RESTING
  vec2 light=texture2D(previousLight,uv).rg;
  if(near>0.) light=mix(light,texture2D(localLight,(q-localBounds.xy)/localBounds.zw).rg,near);
#else
  vec2 light=mix(texture2D(previousLight,uv).rg,texture2D(nextLight,uv).rg,morph);
  if(near>0.){
    vec2 localUV=(q-localBounds.xy)/localBounds.zw;
    light=mix(light,mix(texture2D(localLight,localUV).rg,texture2D(localNextLight,localUV).rg,morph),near);
  }
#endif
  return vec2(light.r,(light.g-.502)*2.);
}
float hash(vec2 p){
  p=fract(p*vec2(.1031,.1030));
  p+=dot(p,p.yx+33.33);
  return fract((p.x+p.y)*p.x);
}
// Strips of ploughland, corn and pasture behind crooked hedges. Returns colour and strength.
vec4 farmland(vec2 p,vec2 drift,float footprint){
  const vec2 plot=vec2(5.6,2.5);
  vec2 spot=p+drift;
  // Every hamlet lays its strips its own way around the middle of its land.
  vec2 home=floor(spot/21.), middle=vec2(0.);
  float nearest=9.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 land=home+vec2(float(i),float(j));
    vec2 heart=land+.5+.8*(vec2(hash(land+2.3),hash(land+8.9))-.5);
    vec2 way=spot/21.-heart;
    float reach=dot(way,way);
    if(reach<nearest){ nearest=reach; middle=heart; }
  }
  float lie=.35+1.5*(hash(middle*7.)-.5);
  vec2 q=mat2(cos(lie),sin(lie),-sin(lie),cos(lie))*(spot-middle*21.)/plot+40.*hash(middle*3.);
  float row=floor(q.y);
  q.x=q.x*(.7+.75*hash(vec2(row,8.1)))+hash(vec2(row,3.7))*7.;
  vec2 id=vec2(floor(q.x),row), at=fract(q);
  float crop=hash(id+21.3);
  vec3 color=crop<.36?vec3(.27,.36,.15):crop<.62?vec3(.37,.44,.19):crop<.82?vec3(.60,.53,.27):vec3(.36,.30,.19);
  color*=.88+.24*hash(id+5.9);
  // Furrows follow the long side of a strip and vanish before they can shimmer.
  color*=1.+.10*sin(q.y*32.)*(1.-smoothstep(.02,.07,footprint))*step(.5,crop);
  vec2 rim=min(at,1.-at)*plot;
  float hedge=(1.-smoothstep(.05,.24+footprint,min(rim.x,rim.y)))*step(.3,hash(id+31.7));
  color=mix(color,vec3(.11,.17,.075),.62*hedge*(1.-smoothstep(.3,1.,footprint)));
  return vec4(color,step(.30,hash(id+13.7)));
}
// Separate trees for close views: nearest crown light, coverage and cast shade.
vec4 treeCrowns(vec2 p,float cell,float density){
  // Bend the lattice so rows of trunks never line up.
  vec2 q=p/cell+2.6*(texture2D(noiseMap,p/(cell*64.)).rg-.5), base=floor(q);
  float top=0.,light=0.,shade=0.,tone=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=base+vec2(float(i),float(j));
    float rank=hash(id);
    if(rank>density) continue;
    vec2 trunk=id+.5+.95*(vec2(hash(id+17.3),hash(id+41.7))-.5);
    float radius=.30+.44*hash(id+7.9)*hash(id+1.7)+.1*hash(id+5.5);
    vec2 d=(q-trunk)/radius;
    d+=.22*(texture2D(noiseMap,q/11.+rank).rg-.5);
    float r=dot(d,d);
    if(r<1.){
      float height=radius*sqrt(1.-r)*(1.2+rank);
      if(height>top){
        top=height;
        light=.56-.42*d.x-.30*d.y+.24*(1.-r);
        tone=hash(id+3.1);
      }
    }
    vec2 fall=d-vec2(.62,.44);
    shade=max(shade,1.-smoothstep(.45,1.05,dot(fall,fall)));
  }
  return vec4(light,smoothstep(.0,.12,top),shade,tone);
}
// Loose stones of uneven size: light, cover, shade and tone of the one on top.
vec4 scree(vec2 p,float cell,float density){
  vec2 q=p/cell+1.7*(texture2D(noiseMap,p/(cell*47.)).rg-.5), base=floor(q);
  vec4 found=vec4(0.);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=base+vec2(float(i),float(j));
    float rank=hash(id+3.7);
    if(rank>density) continue;
    float size=.18+.42*hash(id+9.1)*hash(id+23.);
    vec2 d=(q-id-.5-.7*(vec2(hash(id+11.),hash(id+31.))-.5))/size;
    // Flat faces turned at random keep the stones from looking like beads.
    float turn=6.283*hash(id+5.9);
    d=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d*vec2(1.,1.35);
    float r=max(max(abs(d.x),abs(d.y)),.74*(abs(d.x)+abs(d.y)));
    vec2 world=vec2(cos(turn)*d.x-sin(turn)*d.y,sin(turn)*d.x+cos(turn)*d.y);
    if(r<1.&&found.y<rank+.01) found=vec4(.62-.34*world.x-.26*world.y,rank+.01,found.z,hash(id+2.3));
    vec2 fall=world-vec2(.45,.32);
    found.z=max(found.z,1.-smoothstep(.55,1.15,length(fall)));
  }
  found.y=step(.001,found.y);
  return found;
}
// A steady pool of light. The faint shafts turn slowly and never close into a star.
vec3 lightField(vec2 p,vec2 origin,vec3 color,float radius){
  vec2 ray=p-origin;
  float reach=length(ray)/radius;
  float haze=texture2D(noiseMap,normalize(ray+.001)*.31+reach*.05+time*.0009).r;
  float strength=.40*exp(-reach*reach)+.34*exp(-reach*reach*16.)+.10/(1.+18.*reach*reach);
  return color*strength*(.80+.42*haze);
}
` +
  helcaraxeMaterialGLSL +
  spectacle +
  `
void main(){
  vec2 p=coord;
  vec4 field=terrain(p);
  float held=morph;
  vec2 sun=bakedLight(fieldPoint);
  float bankside=bankDistance(field.z);
  float proximity=1.-bankside/36.;
  field.z=riverWater(field.z);
  float h=field.x;
  if(eventId==5) h-=seaLevel(p);
  if(eventId==3 || eventId==4) h-=earlySeaLevel(p);
  vec4 n=texture2D(noiseMap,p/400.);
  vec4 grit=texture2D(noiseMap,p/83.);
  float moisture=noiseAt(p*.28);
  float fine=1.-smoothstep(320.,1350.,extent.x);
  // Slow changes across whole provinces, on a warped and turned grid of their own.
  vec3 realm=texture2D(noiseMap,(mat2(.79,.61,-.61,.79)*p+60.*(n.rg-.5))/1730.).rgb;
  vec2 hills=p+85.*(n.rg-.5);
  float north=1.-smoothstep(-75.,285.,hills.y+moisture*115.+150.*(n.g-.5)+620.*(realm.g-.45));
  // Steppe spreads towards the east, desert towards the south.
  float steppe=smoothstep(1570.,2130.,hills.x+moisture*220.);
  float desert=smoothstep(1230.,1470.,hills.y+80.*n.g)*smoothstep(760.,1280.,p.x);
  steppe*=1.-desert;
  // In the Spring of Arda the whole land is green, up to the cold ground around Utumno.
  float elder=eventId==1?held:1.-lamps;
  steppe*=elder;
  desert*=elder;
  float dry=max(steppe,desert);
  // The Mark: open grassland from the Isen to the Emyn Muil, bounded by the White Mountains.
  vec2 mark=(hills-vec2(1078.,850.))/vec2(176.,70.);
  float rohan=(1.-smoothstep(.45,1.25,dot(mark,mark)))*(1.-lamps);
  float pasture=falloff(hills,vec2(1020.,852.),239.)+falloff(hills,vec2(1030.,1100.),215.)*.64;
  vec2 basin=abs(hills-vec2(1632.,941.))/vec2(250.,178.);
  float cinders=falloff(p,orodruin,56.)*(eventId==1?held:1.-lamps);
  float regrowth=renewal*(1.-cinders)*smoothstep(.16,.75,n.g*.58+grit.g*.42);
  // The dead ground thins out in tongues towards the plains of the East.
  float ash=(1.-smoothstep(.73,1.15,max(basin.x,basin.y)+.62*(n.g-.47)+.30*(grit.r-.47)))*(1.-.83*regrowth);
  // Windblown ash reaches north through the pass beyond the basin.
  vec2 vale=p-vec2(1432.,744.)+5.*(grit.rg-.5);
  vale.x-=.26*vale.y;
  vec2 wastes=vale/vec2(26.,53.);
  ash=max(ash,(1.-smoothstep(.23,1.35,dot(wastes,wastes)))*(1.-.78*renewal));
  // The slave-worked fields of Nurn lie around the bitter inland sea.
  ash*=1.-.5*falloff(p,vec2(1672.,1004.),74.)*smoothstep(.3,.7,n.g+.3*(grit.g-.5));
  // Mordor belongs to the world after the Lamps.
  ash*=eventId==1?held:1.-lamps;
  // The edge of a forest breaks into tongues, bays and outlying copses.
  float fringe=4.*field.y*(1.-field.y);
  float canopy=field.y+(.7+.9*fringe)*(n.r-.5)+(.7+.8*fringe)*(grit.g-.5)-.4*field.z;
  float wood=max(smoothstep(.07,1.04,canopy),smoothstep(.57,.78,n.g*.4+moisture*.6)*.79);
  // A broken fringe of trees follows wet ground below the foothills.
  float wetness=proximity+.41*(n.g-.5)+.28*(grit.r-.5);
  float floodplain=smoothstep(.14,.93,wetness)*(1.-smoothstep(16.,29.,h))*(1.-ash)*(1.-north);
  float grove=smoothstep(.39,.68,.53*n.r+.47*grit.g);
  wood*=1.-.88*dry*(1.-floodplain)*(1.-field.y);
  wood=max(wood,grove*floodplain*.84*(1.-field.z)*(1.-.72*max(rohan,desert)));
  // Fangorn ends at the open grass.
  wood*=1.-.94*rohan*(1.-smoothstep(.55,1.,field.y+.55*(grit.g-.5)+.4*(n.b-.45)));
  float serech=falloff(p,vec2(-15.,303.),19.)*meres*(1.-smoothstep(8.,20.,h));
  // Glaurung smashed Ivrin's basin and ruined its wooded hollow in FA 495.
  float ivrinMire=falloff(p,vec2(-149.,418.),13.)*meres*ivrinDefiled;
  float marsh=max(max(falloff(p,vec2(51.,632.),49.)*meres,serech),ivrinMire);
  // Broad patches of pasture give way to smaller tufts at regional zoom.
  // Warp the grain across the wind, keeping every patch anchored to the map.
  vec2 ground=p+26.*(n.rg-.5)+4.*(grit.rg-.5);
  vec2 grassWind=mat2(.8,.6,-.6,.8)*ground;
  vec3 tussock=texture2D(noiseMap,grassWind/vec2(168.,97.)).rgb;
  // Broken stands climb the foothills, thinning to scrub at the tree line.
  float upland=smoothstep(16.,30.,h+5.*(grit.g-.5));
  float timber=1.-smoothstep(23.,36.,h+7.*(tussock.r-.5)+north*12.);
  float thicket=smoothstep(.38,.67,.55*grit.g+.45*tussock.r);
  wood=max(wood,thicket*upland*(1.-dry)*.58);
  // The Dead Marshes, a treeless fen between the Emyn Muil and the Black Gate.
  float deadMarsh=smoothstep(.25,.7,falloff(p,vec2(1346.,738.),44.)+.5*(grit.r-.45))*(1.-lamps)*(1.-trees);
  float swanfleet=falloff(p,vec2(767.,664.),29.)*(1.-lamps)*(1.-trees)*(1.-smoothstep(7.,21.,h));
  wood*=1.-.9*max(deadMarsh,swanfleet);
  // Ezellohar, the green mound under the Two Trees, is open lawn.
  float mound=trees>0.||eventId==2?ezellohar(p+9.*(grit.rg-.5)):0.;
  if(eventId==2) mound*=1.-smoothstep(.86,1.,phase);
  wood*=1.-mound;
  wood=clamp(wood*timber*(1.-.36*smoothstep(.61,.78,tussock.g)),0.,1.);
  // Break up the interior of Mirkwood with small glades below the canopy.
  float deepwood=falloff(hills,vec2(1360.,385.),191.)*field.y;
  float glade=smoothstep(.55,.74,.49*n.g+.34*grit.r+.17*tussock.g);
  wood*=1.-.91*deepwood*glade;
  wood*=1.-.96*pelennor(p+3.*(grit.rg-.5));
  float flats=(1.-wood)*(1.-ash)*(1.-north)*(1.-field.z)
    *smoothstep(1.,7.,h)*(1.-smoothstep(18.,32.,h));
  float meadow=smoothstep(.18,.82,moisture*.57+n.g*.43);
  vec3 grass=mix(vec3(.17,.25,.115),vec3(.54,.55,.30),meadow);
  grass=mix(vec3(.19,.36,.12)+vec3(.24,.24,.10)*meadow,grass,elder);
  grass=mix(grass,vec3(.61,.56,.33),.62*pasture);
  // Lush lowland, chalk turf and heath follow one another from province to province.
  grass=mix(grass,vec3(.25,.35,.14),.55*smoothstep(.44,.62,realm.r));
  grass=mix(grass,vec3(.50,.46,.27),.50*smoothstep(.44,.60,realm.g));
  grass=mix(grass,mix(vec3(.47,.45,.26),vec3(.70,.63,.41),meadow),steppe*.86);
  if(steppe>.01){
    // Sagebrush, red earth and dry watercourses break up the plains of Rhûn.
    grass=mix(grass,vec3(.37,.39,.23),steppe*.58*smoothstep(.46,.60,.55*tussock.r+.45*n.g));
    grass=mix(grass,vec3(.56,.40,.25),steppe*.46*smoothstep(.47,.60,.7*realm.g+.3*n.r));
    float gully=1.-smoothstep(.006,.030,abs(.68*n.r+.32*grit.b-.46));
    grass*=1.-steppe*.09*gully;
  }
  // The vale where Men awoke lies green between its mountains and the sea.
  float hildorien=falloff(p,vec2(2356.,884.),44.)*(1.-smoothstep(12.,26.,h));
  grass=mix(grass,mix(vec3(.21,.36,.15),vec3(.50,.58,.24),meadow),hildorien*.8);
  vec3 sands=mix(vec3(.57,.43,.28),vec3(.80,.65,.44),smoothstep(.25,.75,.55*n.r+.45*moisture));
  // Dark gravel plains lie between the seas of sand.
  float hamada=smoothstep(.50,.66,.6*n.g+.4*tussock.r);
  sands=mix(sands,vec3(.42,.31,.23),.62*hamada);
  grass=mix(grass,sands,desert*.92);
  // Damp hollows stay darker, open crests bleach to dry turf.
  grass=mix(grass,vec3(.13,.21,.10),.62*smoothstep(.02,.42,-sun.g)*(1.-.6*dry));
  grass=mix(grass,vec3(.57,.52,.36),.42*smoothstep(.03,.4,sun.g));
  float straw=smoothstep(.39,.69,.6*tussock.r+.4*grit.g);
  float swale=1.-smoothstep(.014,.082,abs(.65*n.g+.35*grit.r-.48));
  // Hills and streambeds worn into the plains, see tools/bake-downs.py. A turned finer copy
  // over a bent one keeps the tile from repeating in sight.
  vec3 worn=vec3(0.);
  if(fine>0.){
    vec2 lie=p+13.*(n.rg-.5);
    vec3 broad=texture2D(downsMap,lie/152.).rgb-vec3(.494,.494,0.);
    vec3 small=texture2D(downsMap,mat2(.8,-.6,.6,.8)*lie/67.).rgb-vec3(.494,.494,0.);
    small.xy=mat2(.8,.6,-.6,.8)*small.xy;
    worn=downsReady*vec3(broad.xy+.5*small.xy,max(broad.z,.55*small.z));
  }
  float beds=smoothstep(.12,.62,worn.z);
  // Thickets follow the streambeds of the plains and leave lone trees on the slopes above.
  // The Field of Celebrant stays open.
  float bareLand=falloff(hills,vec2(1118.,650.),34.)*(1.-lamps)*(1.-trees);
  // Dry open pasture should not inherit a dense woodland corridor on every
  // synthetic erosion-tile streambed. Preserve riparian and authored stands.
  float openTemperate=flats*(1.-dry)*(1.-floodplain)*(1.-smoothstep(.15,.55,field.y));
  float bedAffinity=mix(.62*smoothstep(.04,.40,worn.z),.23*smoothstep(.13,.52,worn.z),openTemperate);
  wood=max(wood,fine*flats*(1.-dry)*(1.-.8*rohan)*(1.-.92*min(1.,1.6*bareLand))
    *(bedAffinity*smoothstep(.34,.50,tussock.g)+.06*smoothstep(.5,.66,grit.b)));
  vec3 herbs=mix(vec3(.25,.33,.15),vec3(.66,.59,.35),straw);
  herbs=mix(herbs,vec3(.56,.52,.30),steppe);
  herbs=mix(herbs,vec3(.58,.40,.24),desert);
  grass=mix(grass,herbs,flats*(.16+.27*fine));
  grass*=1.+flats*((tussock.b-.5)*(.17+.32*fine)-swale*.10);
  vec3 reeds=mix(vec3(.145,.225,.125),vec3(.42,.43,.23),straw);
  grass=mix(grass,reeds,floodplain*(.68+.21*swale));
  // Tall grass of the Mark runs in long bands, silver where the wind lays it down.
  if(rohan>.01){
    vec2 gust=(p*mat2(.93,.37,-.37,.93)+18.*(n.rg-.5))/vec2(210.,46.);
    float bent=texture2D(noiseMap,gust-vec2(time*.004,0.)).g;
    vec3 sward=mix(vec3(.33,.38,.18),vec3(.63,.59,.33),smoothstep(.24,.66,.62*bent+.38*n.r));
    sward=mix(sward,vec3(.78,.76,.51),.55*smoothstep(.52,.70,bent));
    grass=mix(grass,sward,rohan*flats*.84);
  }
  // Heather on the moors of the north-west, and the withered Brown Lands above the Emyn Muil.
  float moor=smoothstep(.40,.66,.5*tussock.g+.5*n.b)*falloff(hills,vec2(600.,330.),150.)*(1.-lamps);
  grass=mix(grass,vec3(.39,.30,.29),.66*moor*flats);
  float withered=falloff(hills,vec2(1330.,652.),66.)*(1.-lamps)*(1.-trees);
  grass=mix(grass,mix(vec3(.36,.29,.18),vec3(.55,.45,.28),straw),.80*withered*flats);
  wood*=1.-.95*smoothstep(.02,.3,withered);
  // The Siril opens onto warmer meadows between the wooded headlands.
  float siril=falloff(p,vec2(-462.,822.),36.)*(1.-smoothstep(9.,24.,h));
  grass=mix(grass,mix(vec3(.28,.42,.20),vec3(.68,.59,.29),straw),siril*.69);
  // Eldamar and Tol Eressëa keep pale pearl-lit beaches and sunlit coastal meadows.
  float eldamar=falloff(p,vec2(-915.,742.),125.)*(1.-smoothstep(10.,26.,h));
  grass=mix(grass,mix(vec3(.20,.37,.18),vec3(.62,.64,.33),meadow),eldamar*.42);
  // Warm vineyard slopes in Dorwinion and wet reedbeds at the Long Marshes and Celduin delta.
  float dorwinion=falloff(p,vec2(1752.,596.),46.)*(1.-smoothstep(12.,26.,h));
  grass=mix(grass,mix(vec3(.26,.39,.18),vec3(.66,.58,.29),straw),dorwinion*.55);
  // Green meadows of the Shire and coastal warmth along Belfalas and Lebennin.
  float shire=falloff(p,vec2(536.,516.),54.)*(1.-smoothstep(10.,22.,h));
  grass=mix(grass,mix(vec3(.19,.37,.16),vec3(.58,.64,.27),meadow),shire*.42);
  float belfalas=falloff(p,vec2(1135.,1185.),110.)*(1.-smoothstep(12.,26.,h));
  grass=mix(grass,mix(vec3(.22,.38,.17),vec3(.66,.61,.31),straw),belfalas*.36);
  // First Age Beleriand: Tumladen, green Ard-galen and Anfauglith after FA 455.
  float tumladen=falloff(p,vec2(84.,335.),21.)*meres*(1.-smoothstep(12.,24.,h));
  grass=mix(grass,mix(vec3(.18,.41,.18),vec3(.52,.66,.28),meadow),tumladen*.75);
  vec2 plainOffset=(p-vec2(82.,202.))/vec2(180.,57.);
  float ardGalen=exp(-dot(plainOffset,plainOffset))*meres*(1.-smoothstep(14.,30.,h));
  float moundGreen=hillOfSlain*falloff(p,vec2(96.,212.),5.);
  float burned=ardGalen*beleriandScorched*(1.-moundGreen);
  grass=mix(grass,mix(vec3(.21,.39,.13),vec3(.49,.58,.25),meadow),ardGalen*.85);
  grass=mix(grass,vec3(.27,.22,.19)+.08*n.r,burned*.95);
  wood*=1.-.95*max(ardGalen,ivrinMire);
  grass=mix(grass,vec3(.23,.43,.13),moundGreen*.85);

  float wilderMarsh=max(max(falloff(p,vec2(1528.,224.),24.),falloff(p,vec2(1742.,545.),28.))
    *(1.-smoothstep(5.,15.,h)),deadMarsh*(1.-smoothstep(18.,26.,h)));
  wilderMarsh=max(max(wilderMarsh,serech),swanfleet);
  grass=mix(grass,mix(reeds,vec3(.27,.27,.19),deadMarsh),wilderMarsh*.72);
  // Standing water between the tussocks of a bog.
  float pools=smoothstep(.56,.64,.55*grit.r+.45*tussock.b)*wilderMarsh;
  grass=mix(grass,vec3(.075,.12,.12),.85*pools);
  grass=mix(grass,mix(vec3(.22,.19,.16),vec3(.37,.35,.27),grit.g),ivrinMire*.85);
  if(tilled.x+tilled.y+tilled.z>0. && dry<.9){
    float farms=max(max(tilled.x*max(falloff(p,vec2(540.,512.),46.),.8*falloff(p,vec2(690.,494.),17.)),
      tilled.y*falloff(p,vec2(1516.,196.),16.)),
      tilled.z*max(falloff(p,vec2(1168.,1128.),66.),.9*falloff(p,vec2(1040.,1120.),50.)));
    // Noise breaks up the edge of the fields but never sows any outside their own country.
    farms=smoothstep(.04,.22,farms)*smoothstep(.30,.62,farms+.9*(n.g-.45)+.5*(grit.g-.45))*flats*(1.-smoothstep(21.,28.,h));
    if(farms>.01){
      vec4 plot=farmland(p,24.*(n.rg-.5)+4.*(grit.rg-.5),length(fwidth(p)));
      grass=mix(grass,plot.rgb,farms*plot.a*mix(.62,.40,smoothstep(120.,420.,extent.x)));
    }
  }
  vec3 foliage=mix(vec3(.045,.098,.052),vec3(.135,.205,.085),grit.b);
  // Up close a forest is a quilt of stands: sunlit beech, dull oak, dark wet hollows.
  foliage*=1.+fine*(1.5*clamp(tussock.r-.45,-.22,.24)+1.1*clamp(grit.g-.45,-.2,.2)-.30*beds);
  foliage=mix(foliage,vec3(.20,.225,.075),.5*fine*smoothstep(.48,.62,.6*tussock.b+.4*grit.r));
  float goldwood=falloff(hills,vec2(1075.,589.),63.)*field.y;
  float pine=smoothstep(.39,.72,.45*grit.g+.42*n.r+.39*upland+.37*north+.14*deepwood)
    *(1.-goldwood)*(1.-.65*floodplain);
  foliage=mix(foliage,vec3(.043,.118,.083),.67*pine);
  foliage=mix(foliage,vec3(.032,.116,.084),deepwood*(.78-.53*glade));
  // The pines of Dorthonion remain, but after the Bragollach the forest
  // becomes the dark, fearful Taur-nu-Fuin of the later tales.
  float dreadWood=falloff(p,vec2(168.,282.),47.)*meres*beleriandScorched;
  foliage=mix(foliage,vec3(.026,.048,.042),dreadWood*.82);
  // Stands of beech, oak and old dark wood.
  foliage*=.80+.62*smoothstep(.30,.66,.6*realm.r+.4*n.g);
  foliage=mix(foliage,vec3(.175,.205,.075),.42*smoothstep(.50,.64,.55*n.b+.45*realm.b));
  foliage=mix(foliage,mix(vec3(.27,.31,.11),vec3(.70,.54,.20),thicket),goldwood*.88);
  grass=mix(grass,foliage,wood*(.97-.29*fine));
  grass=mix(grass,vec3(.17,.33,.10)*(.8+.5*grit.b),mound*.8);
  grass=mix(grass,vec3(.68,.61,.5),north);
  vec3 cinder=vec3(.118,.092,.114)+.11*n.r;
  if(ash>.01){
    // Gorgoroth: pale ash in drifts, dark slag and dry ravines across the plain.
    float drifts=texture2D(noiseMap,(mat2(.9,.43,-.43,.9)*p+22.*(n.rg-.5))/vec2(196.,71.)).g;
    cinder=mix(cinder,vec3(.29,.245,.24),.78*smoothstep(.41,.60,.75*drifts+.25*grit.g));
    cinder=mix(cinder,vec3(.17,.105,.085),.34*smoothstep(.50,.66,grit.r));
    cinder*=1.-.38*fine*beds*(1.-smoothstep(24.,34.,h));
    // Nurn, round its bitter sea, is dry but tilled.
    float nurn=smoothstep(.22,.58,falloff(hills,vec2(1655.,1068.),150.)+.4*(n.b-.4))*(1.-smoothstep(26.,36.,h));
    nurn*=smoothstep(985.,1035.,hills.y);
    vec3 fallow=mix(vec3(.25,.225,.13),vec3(.43,.37,.215),straw);
    if(nurn>.02&&renewal+volcanicActivity>0.){
      vec4 plot=farmland(p,24.*(n.rg-.5)+4.*(grit.rg-.5),length(fwidth(p)));
      fallow=mix(fallow,plot.rgb*vec3(.86,.76,.68),.44*plot.a*smoothstep(.40,.55,n.r));
    }
    cinder=mix(cinder,fallow,nurn);
  }
  grass=mix(grass,cinder,ash);
  vec3 rock=mix(vec3(.22,.175,.144),vec3(.62,.56,.49),n.r);
  rock=mix(rock,vec3(.19,.17,.21),ash*.87);
  vec3 base=mix(grass,rock,smoothstep(21.,43.,h));
  vec3 strand=mix(vec3(.53,.49,.31),vec3(.76,.74,.65),eldamar*.72);
  base=mix(mix(strand,vec3(.25,.38,.21),marsh),base,
    smoothstep(.1,3.4,h+3.4*smoothstep(8.,1.,bankside)*smoothstep(0.,.6,h)));
  base=mix(base,reeds,floodplain*(1.-smoothstep(.05,3.4,h))*.86);
  vec3 normal;
  float shelter=0.;
  if(eventId==0){
    float radius=clamp(length(fwidth(p))*1.18,.46,6.);
    vec2 dx=vec2(radius,0.);
    vec2 westNorth=vec2(terrain(p-dx).x,terrain(p-dx.yx).x);
    vec2 eastSouth=vec2(terrain(p+dx).x,terrain(p+dx.yx).x);
    normal=normalize(vec3(westNorth-eastSouth,2.95*radius));
    // Reuse the four slope samples to darken enclosed gullies.
    vec2 bowl=(westNorth+eastSouth-2.*h)/radius;
    shelter=smoothstep(.38,4.,bowl.x+bowl.y)*smoothstep(15.,42.,h);
  }else{
    // Two samples instead of four, and none for the seabed, keep the flight smooth.
    float radius=clamp(length(fwidth(p))*1.18,.46,6.);
    normal=vec3(0.,0.,1.);
    if(h>-3.){
      vec2 fall=field.x-vec2(terrain(p+vec2(radius,0.)).x,terrain(p+vec2(0.,radius)).x);
      normal=normalize(vec3(fall*2.,2.95*radius));
      morph=held;
    }
  }
  // Snow gathers on sheltered slopes and slides off steep rock faces.
  float diffuse=max(0.,dot(normal,normalize(vec3(-.75,.5,.68))));
  float steep=smoothstep(.16,.62,1.-normal.z);
  float drift=13.*(grit.b-.5)+8.*(tussock.g-.5)+5.*normal.y;
  float snowline=47.+13.*smoothstep(420.,980.,p.y);
  float snow=smoothstep(snowline-11.,snowline+11.,h+north*62.+drift+9.*sun.g-6.*dry-13.*steep)
    *(1.-.57*steep)*(1.-ash);
  // Expose weathered rock on steep valley walls below the snow line.
  float cliffs=smoothstep(.1,.47,1.-normal.z)*smoothstep(9.,29.,h)*(1.-snow);
  vec2 strata=vec2(p.x+.38*p.y,h*.74+p.y*.13)+grit.rg*2.;
  float ledges=texture2D(noiseMap,strata/vec2(85.,22.)).b;
  base=mix(base,rock*(.72+.55*ledges),cliffs*(.48+.45*fine));
  // Sandy bays alternate with rocky shores.
  float sand=smoothstep(.32,.67,n.r+.34*(grit.g-.5));
  float rocky=(1.-sand)*(1.-floodplain)*(1.-marsh);
  float headland=(1.-smoothstep(6.,10.,h))*smoothstep(.015,.145,1.-normal.z)
    *smoothstep(0.,.72,h)*(1.-floodplain)*fine*mix(.12,1.,rocky);
  cliffs=max(cliffs,headland);
  base=mix(base,mix(vec3(.16,.145,.13),vec3(.56,.52,.44),ledges),headland);
  base=mix(base,vec3(.62,.58,.39),fine*.5*(1.-rocky)*(1.-smoothstep(.8,3.+3.*grit.b,h))*(1.-floodplain)*(1.-marsh)*(1.-north));
  // Grass bleaches on slopes that face the sun and stays lush in their lee.
  float sunward=clamp(-normal.y*2.6,-1.,1.)*(1.-cliffs)*(1.-snow)*(1.-ash)*(1.-desert);
  base*=1.+sunward*vec3(.11,.05,-.03);
  if(desert>.01){
    // Dunes: crests across the wind, a lit windward side and a slip face in shade.
    vec2 dune=(p+9.*(grit.rg-.5)+30.*(n.rg-.5))*mat2(.86,.5,-.5,.86)/vec2(74.,205.);
    float crest=texture2D(noiseMap,dune).b;
    float slip=crest-texture2D(noiseMap,dune+vec2(.017,.006)).b;
    float sea=desert*(1.-hamada)*smoothstep(3.,9.,h)*(1.-smoothstep(17.,27.,h))*(1.-floodplain)*(1.-wood);
    base*=1.+sea*clamp(slip*3.1,-.24,.20);
    base=mix(base,vec3(.86,.72,.51),sea*.26*smoothstep(.52,.74,crest));
  }
  // Direct sun fades inside cast shadows, leaving cool light from the sky.
  float sunlit=diffuse*mix(.24,1.,sun.r);
  float openSky=clamp(1.+.62*min(sun.g,0.)-.16*steep,.45,1.);
  vec3 daylight=vec3(1.08,1.02,.92)*1.13*sunlit+vec3(.40,.44,.50)*openSky;
  vec3 land=base*daylight*(.90+.17*n.b+.07*grit.g);
  vec3 ice=mix(vec3(.43,.49,.58),vec3(1.04,1.02,.98),smoothstep(.0,.9,sunlit));
  land=mix(land,ice*(.94+.12*ledges),snow);
  // Resolve mineral bands at a finer scale than the height field.
  vec2 bedding=vec2(p.x+.23*p.y,p.y-.23*p.x)+2.6*(grit.rg-.5);
  vec2 chips=texture2D(noiseMap,bedding/vec2(18.,7.)).rb;
  float faceDetail=cliffs*(.76*chips.y+.35*chips.x-.56)+snow*(chips.y-.5)*.19;
  // Follow contours with alternating outcrops and shaded recesses. Filter
  // tight bands on vertical walls where a pixel spans several height units.
  float seam=h*.52+dot(p,vec2(.11,-.07))+ledges*.63+chips.x*.19;
  float resolved=1.-smoothstep(.18,.65,fwidth(seam));
  // Broken beds of uneven thickness instead of an even contour pattern.
  float strataLight=(texture2D(noiseMap,vec2(seam*.045,dot(p,vec2(.0021,.0016)))).r-.45)*3.2*resolved;
  float stone=max(cliffs,smoothstep(21.,47.,h)*(1.-snow));
  float talus=smoothstep(.49,.69,chips.y+.24*shelter)*(1.-steep);
  land*=1.+fine*(faceDetail-.32*shelter+stone*(.13*strataLight+.16*talus));
  land+=fine*vec3(.09,.077,.053)*stone*talus*diffuse;
  // Small canopy crowns and rock faces only resolve at regional scale.
  if(fine>0.){
    vec4 grain=texture2D(noiseMap,(p+grit.rg*1.8)/19.);
    vec2 stand=(p+grit.rg*1.6+n.rg*7.)/112.;
    vec4 crowns=texture2D(crownMap,stand);
    vec4 shade=texture2D(crownMap,stand-vec2(.006,.004));
    float habitat=timber*(1.-cliffs)*(1.-snow)*(1.-ash)*(1.-field.z)*smoothstep(.5,3.,h);
    float density=clamp(wood+.22*(grain.r-.5)+.15*(thicket-.5),0.,1.);
    // Each crown has a stable threshold. Thin whole trees before fading the grove.
    vec2 limit=vec2(density)*(1.-.78*vec2(pine,1.-pine));
    vec2 cover=smoothstep(vec2(.01),vec2(.09),crowns.ga)
      *(1.-smoothstep(limit-.08,limit+.08,crowns.ga));
    vec2 shadow=smoothstep(vec2(.01),vec2(.09),shade.ga)
      *(1.-smoothstep(limit-.08,limit+.08,shade.ga));
    // The painted crowns blur when enlarged. Give way to separate trees up close.
    float nearTrees=1.-smoothstep(150.,300.,extent.x);
    float canopyShade=max(shadow.x,shadow.y)*smoothstep(.02,.24,wood);
    land*=1.-fine*habitat*canopyShade*.32*(1.-nearTrees);
    vec3 leaves=foliage*(.68+.74*diffuse)+vec3(.04,.053,.008)*grain.g;
    vec3 needles=mix(leaves,vec3(.045,.12,.082)*(.64+.86*diffuse),.51);
    float visibility=habitat*fine*smoothstep(.015,.24,wood)*(1.-nearTrees);
    land=mix(land,leaves*(.33+1.44*crowns.r),visibility*cover.x);
    land=mix(land,needles*(.36+1.58*crowns.b),visibility*cover.y);
    if(nearTrees>0.){
      float stand=habitat*smoothstep(.10,.62,wood+.55*(grain.r-.5)+.35*(thicket-.5));
      float tiny=1.-smoothstep(26.,62.,extent.x);
      // Thin one size of tree out before the other grows in.
      vec4 tree=treeCrowns(p,tiny>.5?.34:1.25,stand*abs(2.*tiny-1.));
      vec3 crown=mix(foliage,needles,.3*pine)*vec3(1.04,.88,.72)*(.66+.6*tree.a);
      land*=1.-nearTrees*(.46*tree.b+.18*stand);
      land=mix(land,crown*(.22+1.75*max(0.,tree.r)*(.45+.55*sun.r)),nearTrees*tree.g);
      // Turf, scree and soil below the size of the regional patches.
      vec3 turf=texture2D(noiseMap,p/5.3).rgb*.6+texture2D(noiseMap,p.yx/1.7).rgb*.4;
      land*=1.+nearTrees*(1.-tree.g)*((turf.r-.43)*.62+(turf.b-.3)*.22);
      float close=1.-smoothstep(55.,130.,extent.x);
      if(close>0.){
        // Tufts and clods catch the light from the north-west, like the town plans.
        vec2 q=mat2(.83,.56,-.56,.83)*p;
        vec2 reach=vec2(.75,.5)*max(length(fwidth(p)),.009);
        vec2 turned=mat2(.83,.56,-.56,.83)*reach;
        float clods=texture2D(noiseMap,p/6.1).b-texture2D(noiseMap,(p-reach*2.4)/6.1).b;
        float tufts=texture2D(noiseMap,q/1.1).b-texture2D(noiseMap,(q-turned)/1.1).b;
        float bare=max(cliffs,smoothstep(.5,.9,stone))*(1.-snow);
        float open=close*(1.-tree.g)*(1.-field.z);
        land*=1.+open*clamp(clods*mix(.9,2.6,bare)+tufts*mix(1.15,2.2,bare),-.36,.36);
        // Herbs, dry blades and trodden soil break up an even green.
        vec3 patches=texture2D(noiseMap,q/9.7).rgb;
        float meadow=open*(1.-bare)*(1.-snow)*(1.-ash)*(1.-dry);
        // Seen from close by, turf is duller and darker than a whole province of it.
        land=mix(land,mix(vec3(dot(land,vec3(.3,.6,.1))),land,.84)*vec3(.77,.87,.74),meadow);
        land=mix(land,land*vec3(1.22,1.10,.80),meadow*.5*smoothstep(.45,.60,patches.r));
        land=mix(land,land*vec3(.76,.88,.76),meadow*.5*smoothstep(.45,.60,patches.g));
        float stones=open*(1.-snow)*max(bare,.05*smoothstep(.46,.62,patches.g));
        if(stones>.02){
          vec4 rocks=scree(p,.62,.25+.6*bare);
          vec4 rubble=scree(q,.21,.2+.6*bare);
          vec3 tone=mix(vec3(.36,.33,.29),vec3(.66,.61,.53),.6*rocks.w+.4*n.r)*(1.-.6*ash);
          float cover=smoothstep(0.,.12,stones);
          land*=1.-cover*.38*max(rocks.z,rubble.z);
          land=mix(land,tone*rubble.x*1.35*(.45+.65*sunlit),cover*rubble.y*.8);
          land=mix(land,tone*rocks.x*1.5*(.45+.65*sunlit),cover*rocks.y*.92);
        }
      }
    }
    // Low swells and rills catch the light, so that a plain is land and not a wash of colour.
    float lowland=smoothstep(1.,7.,h)*(1.-smoothstep(18.,32.,h))*(1.-field.z);
    // Whole provinces lie nearly flat between the downs.
    float downs=smoothstep(.36,.58,.6*realm.b+.4*n.g);
    float rolling=dot(worn.xy,vec2(.83,.56));
    land*=1.+fine*lowland*clamp(rolling*mix(.72*mix(.35,1.,downs),1.,ash)*(1.+.35*wood),-.42,.5);
    // Damp turf in the beds of the green country, pale gravel in those of the dry.
    land=mix(land,land*mix(vec3(.80,.93,.70),vec3(1.24,1.17,1.05),dry),fine*flats*beds*.6);
    float blades=texture2D(noiseMap,grassWind/vec2(35.,12.)).b;
    land*=1.+fine*((grain.g-.5)*.09+snow*(grain.b-.5)*.17+flats*(blades-.5)*.20);
  }
  // The spur beneath the Black Tower is weathered dark basalt. Its local
  // talus and a scattered masonry footprint remain after the tower falls.
  if(distance(p,vec2(1700.,864.))<80. && elder>.5){
    vec2 foot=(p-vec2(1700.,864.))/vec2(46.,35.);
    float ridge=1.-smoothstep(.30,1.65,dot(foot,foot)+.32*(grit.r-.5));
    vec3 rock=vec3(.20,.18,.17)*(.60+.65*chips.y+.52*diffuse);
    float scar=smoothstep(.52,.83,renewal)*(1.-smoothstep(.20,1.0,dot(foot,foot)+.40*(grit.g-.5)));
    land=mix(land,rock,ridge*.60);
    land=mix(land,rock*.54,scar*smoothstep(.24,.61,grit.r));
    vec2 approach=p-vec2(1700.,864.);
    float road=1.-smoothstep(.65,1.85,abs(approach.y-5.*sin((approach.x+29.)*.056)));
    road*=smoothstep(-78.,-64.,approach.x)*(1.-smoothstep(-29.,-26.,approach.x));
    land=mix(land,rock*1.22,road*.76*(1.-.57*renewal));
    // Soft contact shadow and a cast silhouette root the structure in the
    // volcanic plain. The shadow shortens as the upper towers buckle.
    float standing=volcanicActivity*(1.-smoothstep(.43,.80,phase))* (1.-renewal);
    vec2 castShadow=(approach-vec2(20.,-9.))/vec2(43.,29.);
    float occlusion=(1.-smoothstep(.15,1.2,dot(castShadow,castShadow)))*standing;
    land*=1.-.35*occlusion;
  }
  if(distance(p,orodruin)<70. && (eventId==1?held:1.-lamps)>.5){
    vec2 q=caldera(p);
    float r=length(q);
    float rim=6.+renewal*2.3;
    float vent=1.-smoothstep(rim-2.5,rim-.8,r);
    vec2 bend=texture2D(noiseMap,p/178.).rg-.5;
    vec2 flow=q+smoothstep(3.,25.,r)*(13.*bend+vec2(2.9*sin(r*.23),2.1*cos(r*.35)))
      +3.7*(grit.rg-.5)+1.35*(chips-.5);
    float run=min(lavaRun(flow,vec2(-43.,-14.),1.6),lavaRun(flow,vec2(11.,-25.),1.08));
    run=min(run,lavaRun(flow,vec2(39.,19.),1.74));
    run=min(run,lavaRun(flow,vec2(-7.,35.),1.6));
    run=min(run,lavaRun(flow-vec2(19.,9.),vec2(19.,-7.),.9));
    run=min(run,lavaRun(flow-vec2(-21.,-7.),vec2(-9.,-17.),.95));
    float crust=1.-smoothstep(.2,2.6,run);
    float halo=exp(-max(0.,run)*.65);
    float melt=1.-smoothstep(-.65,.32,run+.64*(chips.x-.5)-eruption*.6);
    float pulse=.79+.21*sin(r*1.32-time*1.9+grit.r*6.);
    melt*=1.-.84*smoothstep(.46,.72,grit.g)*smoothstep(9.,36.,r);
    float intensity=volcanicActivity*(1.-smoothstep(.58,.98,renewal));
    vec3 basalt=vec3(.16,.135,.13)*(.38+chips.y*.84+diffuse*.52);
    land=mix(land,basalt,(1.-smoothstep(19.,46.,r))*.42+crust*.55);
    land=mix(land,basalt*.46,vent);
    float heat=max(melt*pulse,vent*(.76+.42*chips.y));
    if(eventId==6){
      // Thin exposed flows cool before the deep vent. A last weak glow
      // lingers beneath fractured basalt, then the Mountain is dark.
      float cooling=smoothstep(.40+.08*grit.g,.76+.07*grit.g,phase);
      float ventCooling=smoothstep(.61,.87,phase);
      heat=max(melt*pulse*(1.-cooling),vent*(.76+.42*chips.y)*(1.-ventCooling));
      intensity=volcanicActivity*(1.+.24*eruption)*(1.-smoothstep(.59,.88,phase));
      halo*=1.-cooling;
      land=mix(land,basalt*.61,crust*cooling*.55);
    }
    land+=intensity*(vec3(.47,.052,.006)*(halo+1.3*cinders*exp(-r*.095))+
      vec3(1.,.31,.023)*heat+vec3(.6,.43,.13)*smoothstep(.72,1.,heat));
  }
  land-=max(land-.8,vec3(0.))*.58;
  // The waterways of the SVG are hidden in flight.
  if(eventId!=0) land=mix(land,vec3(.13,.26,.30),field.z*.8*(1.-fine)
    *smoothstep(0.,.05,phase)*(1.-smoothstep(.95,1.,phase)));
  if(fine>0. && proximity>.6){
    // Gravel bars and wet earth line the channel. Water darkens with its depth.
    float wet=1.-smoothstep(0.,.5+1.1*grit.g,bankside);
    float gravel=smoothstep(.50,.62,.75*grit.r+.25*tussock.g)
      *(1.-smoothstep(.2,.5+2.*chips.x,bankside))*(1.-ash);
    land=mix(land,land*vec3(.56,.55,.50),fine*wet*.75);
    land=mix(land,mix(vec3(.43,.40,.33),vec3(.70,.66,.55),chips.y),fine*gravel*.72);
    float deep=1.-exp(-field.z*(2.6+1.8*n.g));
    vec3 channel=mix(vec3(.22,.29,.20),vec3(.115,.235,.225),smoothstep(.03,.4,deep));
    channel=mix(channel,vec3(.046,.14,.168),smoothstep(.4,.95,deep));
    channel=mix(channel,mix(vec3(.36,.38,.30),vec3(.55,.52,.42),chips.y),
      gravel*(1.-smoothstep(.05,.4,deep))*.7);
    // Shoals show through where the stream spreads out, and the deep thread wanders between them.
    float shoal=smoothstep(.36,.66,.85*texture2D(noiseMap,p/71.).g+.15*grit.r);
    channel=mix(channel,vec3(.23,.34,.28),.5*shoal);
    channel*=1.-.24*smoothstep(.55,.35,n.g)*(1.-shoal);
    // Current lines and a soft reflection of the sky.
    float current=texture2D(noiseMap,(p+3.*(grit.rg-.5)+vec2(0.,-time*.5))/vec2(9.,23.)).b;
    channel*=.93+.17*current;
    channel+=vec3(.05,.07,.075)*smoothstep(.45,.80,current)*smoothstep(.1,.6,deep);
    channel*=.62+.38*sun.r;
    float ripple=max(fwidth(field.z),.02);
    land=mix(land,channel,fine*smoothstep(0.,ripple,field.z));
  }
  float wave=noiseAt(p*3.+vec2(time*3.,-time*1.7));
  float swell=sin(h*(eventId==0?1.25:.3)+time*1.6+wave*7.+grit.g*3.);
  // Vary shelf width with seabed relief while keeping the waterline at h=0.
  float depth=max(0.,-h);
  float seabed=depth*clamp(.98+1.3*(n.g-.5)+.78*(grit.b-.5),.48,1.6);
  float shelf=exp(-seabed*.064);
  float shallows=exp(-seabed*.24);
  vec3 ocean=mix(vec3(.022,.072,.142),vec3(.052,.176,.298),.14+.57*moisture+.20*n.b);
  ocean=mix(ocean,vec3(.055,.25,.33),shelf*.72);
  ocean=mix(ocean,vec3(.20,.47,.44),shallows*(.34+.46*fine));
  // Inland lakes are fresh and dark, and Núrnen is bitter; none has the turquoise shelf of the sea.
  float lake=max(falloff(p,vec2(1548.,226.),42.),falloff(p,vec2(589.,324.),42.));
  lake=max(lake,falloff(p,vec2(1672.,1004.),78.));
  lake=smoothstep(.12,.4,lake)*(eventId==0?1.:0.);
  // Stretch two bands of moving water around slow, broad eddies.
  vec2 currents=vec2(p.x+.36*p.y,p.y-.36*p.x)+78.*(n.rg-.5)+8.*(grit.rg-.5);
  vec2 driftUV=currents+vec2(-time*3.6,time*.32);
  float stream=texture2D(noiseMap,driftUV/vec2(1120.,178.)).r;
  float streak=texture2D(noiseMap,(currents+vec2(-time*5.,0.))/vec2(320.,41.)).b;
  float tide=smoothstep(2.,21.,depth)*(.36+.4*fine)*smoothstep(.32,.81,stream);
  // Sandy bays shelve gently and shine. Rocky shores drop into darker water.
  ocean=mix(ocean,vec3(.036,.135,.175),rocky*shallows*.62);
  float ribs=texture2D(noiseMap,(currents.yx+h*5.)/vec2(210.,47.)).b;
  ocean=mix(ocean,mix(vec3(.16,.43,.42),vec3(.42,.62,.50),ribs),
    (1.-rocky)*exp(-seabed*.34)*(.16+.44*fine)*(1.-.6*north));
  ocean+=vec3(.036,.103,.11)*tide*(.48+streak);
  ocean+=vec3(.16,.25,.27)*tide*smoothstep(.67,.86,streak)*fine;
  float foam=smoothstep(.44,.8,swell*.35+grit.r);
  float breaker=exp(-abs(depth-.85)*1.65)+.38*exp(-abs(depth-2.3)*2.);
  // From afar the coast reads by its shoals. Surf only whitens as the view comes down.
  float surf=breaker*foam*mix(.10,mix(.55,.95,rocky),fine);
  if(fine>0.){
    // Rollers run ashore in broken lines over sand and burst around skerries off rock.
    float roll=sin(depth*3.1+time*1.3+9.*(n.g-.5)+5.*(grit.b-.5));
    float torn=smoothstep(.42,.66,grit.g+.25*(chips.x-.5));
    surf+=fine*(1.-rocky)*smoothstep(.80,.98,roll)*torn*exp(-abs(depth-2.2)*.55)*.62;
    float skerry=rocky*smoothstep(.60,.68,.55*chips.y+.45*grit.r)*smoothstep(.3,.9,depth)*(1.-smoothstep(2.4,4.2,depth));
    ocean=mix(ocean,vec3(.21,.19,.17)*(.6+.9*chips.x),fine*skerry*.85);
    surf+=fine*rocky*.5*smoothstep(.50,.60,.55*chips.y+.45*grit.r)*(1.-skerry)*exp(-depth*.7);
  }
  ocean+=vec3(.55,.65,.69)*surf*(1.-.6*floodplain);
  // Silt fans out over the shelf. Sand bars shelter the reed beds.
  ocean=mix(ocean,mix(vec3(.12,.235,.225),vec3(.045,.135,.17),smoothstep(.4,5.,depth))
    *(.9+.2*streak),lake*.9);
  float plume=floodplain*(1.-lake)*exp(-depth*.15)*(.48+.38*streak);
  ocean=mix(ocean,vec3(.32,.52,.39),plume);
  float bar=1.-smoothstep(.08,.54,abs(seabed-.75-1.35*grit.r));
  ocean=mix(ocean,vec3(.65,.69,.45),bar*sand*plume*fine);
  float beach=(1.-smoothstep(.04,.48+.65*grit.b,h))*sand*(1.-.74*floodplain);
  land=mix(land,vec3(.81,.75,.54),fine*beach*.76*(1.-north)*(1.-headland)*(1.-field.z));
  // Wet stone lines a rocky shore the way sand lines a bay.
  land=mix(land,rock*(.34+.5*chips.y),fine*rocky*.7*(1.-smoothstep(.05,1.1+.8*grit.b,h))*(1.-north)*(1.-field.z));
  ocean+=vec3(.44,.58,.75)*pow(wave,7.)*(mix(.07,.34,fine)+storm);
  float edge=clamp(fwidth(h)*.55,.085,1.15);
  // The Twilight Meres lie dark between their reeds.
  ocean=mix(ocean,mix(vec3(.13,.25,.20),vec3(.045,.125,.15),smoothstep(.3,3.,depth))*(.88+.24*streak),marsh);
  vec3 color=mix(ocean,land,smoothstep(-edge,edge,h));
  // Only the three date-limited floes: retain the authoritative land mask
  // and elevation, replace terrestrial pigment and gently cool wet margins.
  // The coarse bounding box avoids any extra material work elsewhere.
  float iceFootprint=length(fwidth(p));
  if(helcaraxePresence>0. && p.x>-431. && p.x<-266. && p.y>-13. && p.y<73.){
    float d=helcaraxeDistance(p);
    float aa=clamp(iceFootprint*.72,.12,1.6);
    float plate=smoothstep(0.,aa,d)*smoothstep(-edge,edge,h)*helcaraxePresence;
    if(plate>.001) color=mix(color,grindingIce(p,d,diffuse,fine,iceFootprint),plate);
    if(d<0. && h<0.){
      float wet=(1.-smoothstep(.15,2.4,-d))*helcaraxePresence;
      color=mix(color,vec3(.10,.24,.35)*(.88+.18*streak),.32*wet);
    }
  }
  if(eventId!=0) color=spectacle(color,p,h,field,n,grit,wave);
  float cloud=noiseAt(p*.37+vec2(time*4.,time*.7))*.7+.3*noiseAt(p*1.25+time*3.);
  float cover=smoothstep(.62-.3*storm,.84-.19*storm,cloud);
  if(eventId==5) cover*=1.-chasm(p);
  // Wind-stretched wisps over open water and polar ice.
  vec2 wind=vec2(p.x+.68*p.y,p.y)+n.rg*45.+vec2(time*3.,0.);
  float vapour=texture2D(noiseMap,wind/vec2(980.,260.)).r;
  float wisps=smoothstep(.625,.81,.55*vapour+.28*n.b+.17*grit.g);
  color=mix(color,vec3(.91,.94,.99),wisps*(1.-fine)*max(north*.88,.42*(1.-smoothstep(-52.,-4.,h)))*mix(1.,.4,overviewClarity));
  // Wind on the ridges lifts a thin veil over nearby valleys.
  float mist=smoothstep(.47,.76,vapour*.46+cloud*.54)
    *smoothstep(3.,15.,h)*(1.-smoothstep(23.,45.,h));
  color=mix(color,vec3(.73,.84,.90),mist*(.13+.19*tilt)*(1.-dry)*(1.-ash));
  float shade=texture2D(noiseMap,(wind-vec2(11.,18.))/vec2(980.,260.)).r;
  // Storm light is directional: broken cloud shadows traverse the ground,
  // while diffuse blue-grey (sea) or ash-brown (Mordor) light remains.
  if(eventId!=0){
    float weather=smoothstep(0.,.84,storm)*mix(1.,.55,overviewClarity);
    float cloudShade=smoothstep(.43-.10*weather,.73-.12*weather,vapour);
    vec3 overcast=eventId==6?vec3(.84,.73,.66):vec3(.76,.86,.94);
    color*=mix(vec3(1.),overcast,weather*.58);
    color*=1.-cloudShade*(.08+.25*weather)-.10*weather;
  }else color*=1.-.18*cover-.32*storm-.095*smoothstep(.58,.79,shade);
  color*=mix(vec3(1.),vec3(.41,.57,.75),night*.75);
  float darkGap=smoothstep(.35,.54,phase)*(1.-smoothstep(.72,.98,phase));
  float gloom=eventId==1?mix(.45,.4,smoothstep(.72,1.,phase))+.24*darkGap+.06*storm:
    eventId==2?.4*(1.-smoothstep(.65,1.,phase)):.45*lamps+.4*trees;
  color*=1.-gloom*mix(1.,.62,overviewClarity);
  if(eventId==2) color=firstDawn(color,p,n);
  if(lamps+beacons.x+beacons.y>0.){
    // The light goes down with its pillar and flares as the lamp breaks.
    vec3 northHead=lampHead(0.), southHead=lampHead(1.);
    float northReach=mix(145.,620.,smoothstep(0.,lampHeight,northHead.y));
    float southReach=mix(150.,640.,smoothstep(0.,lampHeight,southHead.y));
    vec3 blaze=beacons.x*(1.+.65*lampBreak(0.))*lightField(p,illuin+northHead.xz,vec3(.66,.82,1.),northReach)+
      beacons.y*(1.+.65*lampBreak(1.))*lightField(p,ormal+southHead.xz,vec3(1.,.73,.36),southReach);
    color=(color+blaze*(.30+1.3*color))/(1.+.65*blaze*color);
  }
  float silver=treeLight(0.);
  float gold=treeLight(1.);
  float flutter=eventId==2?1.-.18*smoothstep(.12,.3,phase)*texture2D(noiseMap,vec2(time*.013,.4)).r:1.;
  // The light falls on the land instead of covering it.
  vec3 radiance=flutter*(silver*lightField(p,vec2(-1174.,741.),vec3(.72,.86,1.),165.)+
          gold*lightField(p,vec2(-1110.,750.),vec3(1.,.74,.34),180.));
  color+=radiance*(.10+1.9*color);
  // Bright ground bends towards the hue of the light instead of burning out.
  color/=1.+.75*radiance*color;
  if(eruption>0.){
    vec2 centreFire=orodruin;
    float veins=1.-smoothstep(.0,.030,abs(n.r-.5+.16*(grit.r-.5)));
    color+=vec3(.55,.15,.035)*eruption*falloff(p,centreFire,52.)*.27;
    color+=eruption*moltenGround(falloff(p,centreFire,128.)*veins*smoothstep(0.,3.,h),grit.b*1.4)*.8;
    cover+=eruption*falloff(p,centreFire+vec2(62.,-44.),98.)*n.g;
  }
  if(shadow>0.){
    // The blight of Utumno creeps south from its mountains. Fumes drift over the pits.
    float reach=falloff(p,utumno,430.);
    float rot=shadow*smoothstep(.10,.62,reach+.75*(n.g-.5)+.35*(grit.r-.5));
    float ground=dot(color,vec3(.33,.5,.17));
    color=mix(color,vec3(1.02,.93,.80)*ground*.62,rot*(.72-.30*smoothstep(28.,60.,h)));
    float pits=falloff(p,utumno+vec2(0.,34.),62.);
    float seams=1.-smoothstep(.0,.034,abs(grit.g-.5+.14*(n.r-.5)));
    color+=shadow*pits*vec3(.95,.27,.05)*(.10+.85*seams*smoothstep(0.,3.,h))*(.86+.14*sin(time*.7));
    // Broad banks of smoke with finer wisps, thin over the peaks.
    vec2 drift=p+90.*(n.rg-.5)+vec2(-time*1.6,time*.5);
    float fumes=.62*texture2D(noiseMap,drift/vec2(1150.,520.)).r+.38*texture2D(noiseMap,drift/vec2(410.,190.)).g;
    float bank=smoothstep(.36,.66,fumes)*smoothstep(.06,.62,reach)*(1.-.65*smoothstep(24.,52.,h));
    color=mix(color,vec3(.075,.068,.072),shadow*bank*.66);
  }
  float fog=tilt*smoothstep(.0,.7,(centre.y-p.y)/extent.y);
  if(eventId==5) fog*=1.-.9*chasm(p);
  if(eventId!=0){
    // Atmospheric perspective, not an opaque grey veil over the distant ground.
    color=mix(color,horizonAir(storm,night,eventId),fog*.40);
  }else color=mix(color,vec3(.81,.84,.82),fog*.65);
  vec3 vapor=vec3(.95,.97,.98);
  if(storm>0.){
    // Light catches one side of the thunderheads.
    vec2 ahead=p-vec2(9.,7.);
    float beyond=noiseAt(ahead*.37+vec2(time*4.,time*.7))*.7+.3*noiseAt(ahead*1.25+time*3.);
    float relief=clamp(.42+(cloud-beyond)*5.,0.,1.);
    vec3 cloudBase=eventId==6?vec3(.16,.13,.13):vec3(.14,.21,.27);
    vec3 cloudLit=eventId==6?vec3(.53,.40,.33):vec3(.59,.69,.74);
    vapor=mix(vapor,mix(cloudBase,cloudLit,relief),smoothstep(0.,.32,storm));
    vapor+=flash*vec3(.27,.32,.42)*(falloff(p,strike,230.)+.25*falloff(p,strike,620.));
  }
  // Aircraft-height shots see moving banks and cast shadow, not the entire
  // cloud layer painted on the terrain. Aerial overhead views retain clouds.
  float opacity=eventId==0?(.17+storm*.62):(.13+storm*.42)*(1.-.66*smoothstep(.35,.95,tilt));
  // In the geographical panorama, cloud and haze remain atmospheric but
  // cannot obscure the visibly moving shoreline. Close shots keep the full effect.
  color=mix(color,vapor,clamp(cover*opacity*mix(1.,.28,overviewClarity),0.,1.));
  // One grade for every age: deep shades lean to blue, lights to warm, greens stay calm.
  float tone=dot(color,vec3(.30,.59,.11));
  color=mix(vec3(tone),color,.93-.10*smoothstep(.02,.16,color.g-max(color.r,color.b)));
  color*=mix(vec3(.95,1.,1.07),vec3(1.035,1.01,.95),smoothstep(.10,.62,tone));
  if(globe.z>0.){
    // The round world: day side, soft terminator and a thin rim of air.
    float day=smoothstep(-.12,.75,dot(sphere,normalize(vec3(-.48,.42,.62))));
    float limb=1.-clamp(sphere.z,0.,1.);
    vec3 air=vec3(.30,.52,.82)*pow(limb,2.6)*(.25+.95*day);
    color=color*(.10+.98*day)+air;
  }
#ifndef RESTING
  // The far edge of the ray-aligned grid melts into the sky instead of drawing
  // a hard rectangle around the finite world data.
  if(horizonFade>0.){
    // Continue the distant cloud deck over the finite terrain cutoff.
    // Screen coordinates match the background shader exactly.
    vec2 screen=gl_FragCoord.xy/frameResolution*2.-1.;
    color=mix(color,skyColor(screen),horizonFade);
  }
#endif
  if(veil>0.){
    float mist=smoothstep(1.-veil,1.6-veil,.5+.6*cloud+.35*n.b);
    vec3 cutAir=eventId==0?vec3(.80,.84,.86):horizonAir(storm,night,eventId);
    color=mix(color,cutAir*(.85+.25*cloud),max(mist,smoothstep(.72,1.,veil)));
  }
  gl_FragColor=vec4(color,1.);
}
`;

export const objectVertex =
  geography +
  `
attribute vec3 anchor;
attribute float kind;
varying vec3 tint;
varying vec3 bark;
varying float presence;
float hashed(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*4375.85); }
void main(){
  vec3 field=terrain(anchor.xy).xyz;
  float scale=anchor.z*smoothstep(.0,3.,field.x);
  // On sinking shores, buildings and vegetation vanish below the advancing sea,
  // rather than briefly standing at sea level on land already under water.
  if(eventId==5 && overNumenor(anchor.xy))
    scale*=smoothstep(.0,3.,field.x-seaLevel(anchor.xy));
  bool leafy=kind==0. || kind==7.;
  if(leafy)scale*=smoothstep(.1,.75,field.y)*smoothstep(0.,1.,(1600.-extent.x)/700.);

  bool lamp=kind==3.||kind==4.||kind==9.||kind==10.||kind==11., tree=kind==5.||kind==8.;
  if(leafy && eventId==2) scale*=1.-ezellohar(anchor.xy);
  // Broken masonry and withered trunks retain their physical size. The late
  // historical passage hides them at a distance instead of shrinking them.
  presence=lamp?lampPresence():tree?treePresence():1.;
  if((lamp && eventId==1) || (tree && (eventId==1||eventId==2))) scale=anchor.z;
  if(presence<=.0001) scale=0.;
  vec3 local=position*scale;
  float turn=hashed(anchor.xy);
  if(leafy){
    float angle=turn*6.283;
    local.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*local.xz;
  }
  float south=step(790.,anchor.y);
  float gold=step(-1142.,anchor.x);
  float section=kind==3.?0.:kind==9.?1.:2.;
  if(lamp && kind!=11.) local=lampLocal(local,south,section,anchor.z);
  if(tree && eventId==2 && kind==5.) local=treeBent(local,anchor.z,gold,phase);
  vec3 stand=vec3(local.x,-local.z,local.y);
  if(lamp||tree) stand=poised(stand);
  vec3 world=vec3(anchor.x,-anchor.y,max(0.,field.x))+stand;
  tint=vec3(.50,.46,.40);
  tint*=.70+.38*normal.y-.36*normal.x;
  bark=vec3(0.);
  if(leafy){
    // Light from the west, a dark foot under the crown, and no two crowns of one green.
    vec3 facing=normalize(normal);
    float spin=turn*6.283;
    facing.xz=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*facing.xz;
    float sunlit=max(0.,.62*facing.y-.52*facing.x-.34*facing.z);
    vec3 green=kind==0.?mix(vec3(.105,.20,.085),vec3(.19,.28,.115),fract(turn*7.3)):
      mix(vec3(.065,.14,.095),vec3(.11,.19,.105),fract(turn*7.3));
    // Mallorns of Lórien keep their gold.
    if(kind==0.) green=mix(green,vec3(.58,.44,.14),.85*falloff(anchor.xy,vec2(1075.,589.),58.));
    tint=green*(.62+.85*sunlit)*mix(.5,1.,smoothstep(.3,.95,position.y));
    if(position.y<.41 && length(position.xz)<.12) tint=vec3(.13,.10,.075);
    tint+=vec3(.05,.05,.035)*trees*sunlit;
    bark=vec3(anchor.xy*.13+position.xy*vec2(.21,.17)+position.zz*.13,1.);
  }
  if(kind==1.) tint*=.8+.5*fract(anchor.x*7.31+anchor.y*3.7);
  if(lamp){
    float power=south<.5?beacons.x:beacons.y;
    vec3 shine=mix(vec3(.66,.84,1.),vec3(1.,.76,.38),south);
    vec3 lampNormal=normal;
    if(kind!=11.){
      float angle=lampAngle(south);
      lampNormal.xy=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*lampNormal.xy;
    }
    if(kind!=4.){
      // Pale stone with cold or golden veins. The vessel lights the head of its own pillar.
      vec3 stone=mix(vec3(.50,.56,.63),vec3(.62,.50,.34),south);
      float near=exp(-pow((position.y-1.)/.085,2.));
      float side=.5-.42*lampNormal.x+.18*lampNormal.y+.20*lampNormal.z;
      float carved=smoothstep(.93,.95,position.y)*step(position.y,1.2);
      tint=stone*(.26+.95*side)*mix(.6,1.,smoothstep(0.,.10,position.y));
      tint+=shine*power*(.18*smoothstep(.3,.95,position.y)+.42*near*max(0.,-lampNormal.y+.35));
      // The ribs stand dark and golden before the light.
      tint=mix(tint,mix(vec3(.30,.38,.48),vec3(.56,.36,.12),south)*(.45+1.1*side),carved*.8);
      if(eventId==1) tint*=mix(1.,.60,smoothstep(lampImpact(south)+.02,lampImpact(south)+.22,phase));
      bark=vec3(uv.x*2.+anchor.y,position.y*7.,.55);
    }else{
      float pose=tilt+lying();
      float facing=max(0.,dot(lampNormal,vec3(0.,cos(pose),sin(pose))));
      tint=mix(vec3(.17,.16,.17),mix(shine*.55,mix(shine,vec3(1.),.80),pow(facing,1.7)),power);
    }
  }
  if(tree){
    float light=treeLight(gold);
    vec3 shine=mix(vec3(.74,.88,1.),vec3(1.,.77,.32),gold);
    float side=.5-.36*normal.x+.26*normal.y+.22*normal.z;
    if(kind==5.){
      // The light of the crown falls on the limbs, the foot of the trunk keeps its own colour.
      vec3 wood=mix(vec3(.36,.38,.40),vec3(.38,.27,.15),gold);
      tint=mix(vec3(.22,.19,.17)*(.55+.5*side),wood*(.30+1.05*side)+shine*.16*smoothstep(.15,.6,position.y),light);
      bark=vec3(uv.x*.9+gold*.37,uv.y*.55,1.);
    }else{
      // Wells of dew and light, in a kerb of white stone.
      float water=1.-step(.5,uv.y);
      tint=mix(vec3(.60,.60,.56)*(.35+.9*side),mix(shine,vec3(1.),.35)*(.72+.28*uv.x),water)*mix(.14,1.,light);
      bark=vec3(position.xz*1.7,.35);
    }
  }
  if(eventId==2) tint*=mix(1.,tree?.66:.28,smoothstep(.17,.39,phase)*(1.-smoothstep(.65,.995,phase)));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;

export const objectFragment = `
varying vec3 tint;
varying vec3 bark;
varying float presence;
uniform sampler2D noiseMap;
void main(){
  // A fine material dissolve is visible only in the distant transition into the next age.
  if(presence<.999){
    float fleck=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
    if(fleck>presence) discard;
  }
  // Clumps of leaves break up the flat faces of a crown.
  float clump=texture2D(noiseMap,bark.xy).r;
  gl_FragColor=vec4(tint*mix(1.,.66+.82*clump,bark.z),1.);
}
`;
