export const geography = `
uniform sampler2D previousMap, nextMap, noiseMap, floodMap, localMap;
uniform sampler2D previousLight, nextLight, localLight;
uniform sampler2D mistyMap;
uniform float mistyReady, volcanicActivity;
uniform vec4 localBounds;
uniform vec4 bounds;
uniform float time, phase, storm, lamps, trees, dawn, eruption, night, renewal;
uniform int eventId;
uniform vec2 centre, extent;
uniform float tilt,meres;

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
float riverField(vec2 p){
  vec2 uv=(p-bounds.xy)/bounds.zw;
  float river=mix(texture2D(previousMap,uv).a,texture2D(nextMap,uv).a,phase);
  if(localBounds.z>0.){
    vec2 localUV=(p-localBounds.xy)/localBounds.zw;
    vec2 edge=min(localUV,1.-localUV);
    river=mix(river,texture2D(localMap,localUV).a,smoothstep(0.,.045,min(edge.x,edge.y)));
  }
  return river;
}
// Coordinates of the last terrain() lookup in the source fields.
vec2 fieldPoint;
vec4 terrain(vec2 p){
  float breakerFront=0.;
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
  float river=riverField(p);
  float dryland=bankDistance(river);
  // The overview changes slowly enough to hide the steps of its packed distance.
  float valley=bankDistance(texture2D(previousMap,(p-bounds.xy)/bounds.zw).a);
  samplePoint=mix(p,samplePoint,smoothstep(1.,30.,valley));
  fieldPoint=samplePoint;
  vec2 uv=(samplePoint-bounds.xy)/bounds.zw;
  vec4 a=texture2D(previousMap,uv), b=texture2D(nextMap,uv);
  if(localBounds.z>0.){
    vec2 localUV=(samplePoint-localBounds.xy)/localBounds.zw;
    vec2 edge=min(localUV,1.-localUV);
    a=mix(a,texture2D(localMap,localUV),smoothstep(0.,.045,min(edge.x,edge.y)));
  }
  float t=phase;
  if(eventId==3){
    t=smoothstep(.2,.75,phase);
  }else if(eventId==5){
    t=p.x < -735.?smoothstep(.76,.89,phase):smoothstep(.25,.81,phase);
  }else if(eventId==4){
    t=smoothstep(.12,.8,phase);
  }else if(eventId==1){
    t=smoothstep(.23,.85,phase+.22*warp.x);
  }
  float ha=decode(a), hb=decode(b);
  float h=mix(ha,hb,t);
  if(eventId==3 || eventId==4 || eventId==5){

    float before=eventId==4?hb:ha;
    float after=eventId==4?ha:hb;
    bool island=p.x> -715. && p.x< -220. && p.y>540. && p.y<995.;
    if(before>0. && after<0. && (eventId==3 || island)){
      float front=texture2D(floodMap,uv).r;
      if(eventId!=4 && front==0.) front=1.;
      float clock=eventId==4 ? 1.-phase:phase;
      float start=eventId==3?.19:.27;
      float offset=clock-start-(eventId==3?.49:.38)*front-.09*warp.g-.025*inlets.r;
      // The crest follows the arrival field, including when time runs backwards.
      breakerFront=(1.-smoothstep(.0,.031,abs(offset+.008)))*smoothstep(.0,.05,front);
      float sink=smoothstep(-.085,.12,offset);
      h=mix(before,0.,smoothstep(-.085,.0,offset))+
        after*smoothstep(0.,.12,offset);
      t=eventId==4?1.-sink:sink;
      if(eventId==3){
        // The cliff gives way before the water arrives. Low valleys flood
        // early, while high ridges remain visible until their own front.
        float escarpment=smoothstep(13.,55.,before);
        float fracture=.65+.35*sin(92.*inlets.x+46.*warp.y);
        float collapse=smoothstep(-.15,-.037,offset);
        float face=before*(1.-.68*escarpment*fracture*collapse);
        float inundation=smoothstep(-.04,.13,offset);
        h=mix(face,after,inundation);
        t=inundation;
        // Positive values are breaking water, negative values its wake.
        // Keep both bound to the arrival field when the scene runs backwards.
        float crest=1.-smoothstep(.009,.031,abs(offset-.025));
        float wake=smoothstep(.026,.055,offset)*(1.-smoothstep(.09,.22,offset));
        breakerFront=crest-.68*wake;
      }else if(eventId==5){
        // Raise the tide into the low country first. Meneltarma and the
        // headlands keep their height until the arrival field reaches them.
        offset=phase-.22-.54*front-.035*warp.g-.018*inlets.r;
        float ridge=smoothstep(12.,48.,before);
        float swell=smoothstep(-.072,.015,offset);
        float drop=smoothstep(-.006,.115,offset);
        float shoal=mix(before,1.2,swell*(1.-.77*ridge));
        h=mix(shoal,after,drop);
        t=drop;
        float breaker=1.-smoothstep(.007,.024,abs(offset-.022));
        float undertow=smoothstep(.030,.060,offset)*(1.-smoothstep(.11,.21,offset));
        breakerFront=breaker-.83*undertow;
      }
    }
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
    h+=closeUp*smoothstep(0.,8.,h)*(crag.x*.44+crag.y*.3+
       rockWeight*(crag.y*3.8+crag.x*1.7-cleft*2.8));
  }
  if(eventId==0 && h>0.){
    // A low uneven bank borders the water.
    float bank=1.-smoothstep(0.,.8+2.2*rough,dryland);
    h-=closeUp*min(h*.4,1.3*bank);
  }
  // Cut a narrow pass between the two ranges at the Morannon.
  vec2 gap=p-vec2(1432.,744.);
  gap.x-=gap.y*.26+inlets.x*5.;
  vec2 corridor=gap/vec2(7.,44.);
  h=mix(h,min(h,18.+detail*3.),1.-smoothstep(.05,1.,dot(corridor,corridor)));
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
    h=mix(h,cone,(1.-smoothstep(20.,54.,r))*smoothstep(0.,6.,h));
  }
  if(eventId!=0) h-=riverWater(mix(a.a,b.a,t))*min(max(h,0.)*.44,1.8);
  if(eventId==1) h-=storm*48.*(1.-smoothstep(.0,.014,abs(warp.x)));

  if(eventId!=0) river=mix(a.a,b.a,t);
  return vec4(h,mix(a.b,b.b,t),river,breakerFront);
}
`;

export const groundVertex =
  geography +
  `
varying vec2 coord;
void main(){
  coord=centre+vec2(position.x,-position.y)*extent;
  float altitude=max(0.,terrain(coord).x);
  if(altitude==0.) altitude=storm*4.*noiseAt(coord*3.+time*4.);
  gl_Position=projectionMatrix*viewMatrix*vec4(coord.x,-coord.y,altitude,1.);
}
`;

export const groundFragment =
  geography +
  `
varying vec2 coord;
uniform sampler2D crownMap;
// Signed distance across a cooling tongue, tapered from vent to tip.
float lavaRun(vec2 q,vec2 endPoint,float width){
  float t=clamp(dot(q,endPoint)/dot(endPoint,endPoint),0.,1.);
  return length(q-endPoint*t)-width*(1.-.81*t);
}
// Baked sun and height above the surroundings, see sunlight.ts.
vec2 bakedLight(vec2 q){
  vec2 uv=(q-bounds.xy)/bounds.zw;
  vec2 light=mix(texture2D(previousLight,uv).rg,texture2D(nextLight,uv).rg,phase);
  if(localBounds.z>0.){
    vec2 localUV=(q-localBounds.xy)/localBounds.zw;
    vec2 edge=min(localUV,1.-localUV);
    light=mix(light,texture2D(localLight,localUV).rg,smoothstep(0.,.045,min(edge.x,edge.y)));
  }
  return vec2(light.r,(light.g-.502)*2.);
}
float hash(vec2 p){
  p=fract(p*vec2(.1031,.1030));
  p+=dot(p,p.yx+33.33);
  return fract((p.x+p.y)*p.x);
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
vec3 lightField(vec2 p,vec2 origin,vec3 color,float radius){
  float strength=falloff(p,origin,radius);
  float ray=atan(p.y-origin.y,p.x-origin.x);
  float shafts=.85+.15*sin(ray*19.+sin(ray*32.)+time*.25);
  return color*(strength*.55*shafts+falloff(p,origin,radius*.13)*1.35);
}
void main(){
  vec2 p=coord;
  vec4 field=terrain(p);
  vec2 sun=bakedLight(fieldPoint);
  float bankside=bankDistance(field.z);
  float proximity=1.-bankside/36.;
  field.z=riverWater(field.z);
  float h=field.x;
  vec4 n=texture2D(noiseMap,p/400.);
  vec4 grit=texture2D(noiseMap,p/83.);
  float moisture=noiseAt(p*.28);
  float fine=1.-smoothstep(320.,1350.,extent.x);
  vec2 hills=p+85.*(n.rg-.5);
  float north=1.-smoothstep(-75.,285.,hills.y+moisture*115.);
  float dry=max(smoothstep(1570.,2370.,hills.x+moisture*220.),
                smoothstep(1180.,1530.,hills.y+80.*n.g)*smoothstep(760.,1280.,p.x));
  float pasture=falloff(hills,vec2(1020.,852.),239.)+falloff(hills,vec2(1030.,1100.),215.)*.64;
  vec2 basin=abs(hills-vec2(1595.,941.))/vec2(212.,178.);
  float cinders=falloff(p,orodruin,56.);
  float regrowth=renewal*(1.-cinders)*smoothstep(.16,.75,n.g*.58+grit.g*.42);
  float ash=(1.-smoothstep(.73,1.15,max(basin.x,basin.y)))*(1.-.83*regrowth);
  // Windblown ash reaches north through the pass beyond the basin.
  vec2 vale=p-vec2(1432.,744.)+5.*(grit.rg-.5);
  vale.x-=.26*vale.y;
  vec2 wastes=vale/vec2(26.,53.);
  ash=max(ash,(1.-smoothstep(.23,1.35,dot(wastes,wastes)))*(1.-.78*renewal));
  float canopy=field.y+.7*(n.r-.5)+.7*(grit.g-.5)-.4*field.z;
  float wood=max(smoothstep(.07,1.04,canopy),smoothstep(.57,.78,n.g*.4+moisture*.6)*.79);
  // A broken fringe of trees follows wet ground below the foothills.
  float wetness=proximity+.41*(n.g-.5)+.28*(grit.r-.5);
  float floodplain=smoothstep(.14,.93,wetness)*(1.-smoothstep(16.,29.,h))*(1.-ash)*(1.-north);
  float grove=smoothstep(.39,.68,.53*n.r+.47*grit.g);
  wood*=1.-.48*dry*(1.-floodplain)*(1.-field.y);
  wood=max(wood,grove*floodplain*.84*(1.-field.z));
  float marsh=falloff(p,vec2(51.,632.),49.)*meres;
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
  grass=mix(grass,vec3(.61,.56,.33),.62*pasture);
  grass=mix(grass,vec3(.63,.52,.37),dry*.81);
  // Damp hollows stay darker, open crests bleach to dry turf.
  grass=mix(grass,vec3(.13,.21,.10),.62*smoothstep(.02,.42,-sun.g)*(1.-.6*dry));
  grass=mix(grass,vec3(.57,.52,.36),.42*smoothstep(.03,.4,sun.g));
  float straw=smoothstep(.39,.69,.6*tussock.r+.4*grit.g);
  float swale=1.-smoothstep(.014,.082,abs(.65*n.g+.35*grit.r-.48));
  vec3 herbs=mix(vec3(.25,.33,.15),vec3(.66,.59,.35),straw);
  herbs=mix(herbs,vec3(.48,.34,.21),dry);
  grass=mix(grass,herbs,flats*(.16+.27*fine));
  grass*=1.+flats*((tussock.b-.5)*(.17+.32*fine)-swale*.10);
  vec3 reeds=mix(vec3(.145,.225,.125),vec3(.42,.43,.23),straw);
  grass=mix(grass,reeds,floodplain*(.68+.21*swale));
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
  // First Age Beleriand: emerald vale of Tumladen and the scorched plain of Anfauglith.
  float tumladen=falloff(p,vec2(84.,335.),21.)*meres*(1.-smoothstep(12.,24.,h));
  grass=mix(grass,mix(vec3(.18,.41,.18),vec3(.52,.66,.28),meadow),tumladen*.75);
  float anfauglith=falloff(p,vec2(82.,202.),74.)*meres*(1.-smoothstep(14.,30.,h));
  grass=mix(grass,vec3(.27,.22,.19)+.08*n.r,anfauglith*.72);
  float wilderMarsh=max(falloff(p,vec2(1528.,224.),24.),falloff(p,vec2(1742.,545.),28.))
    *(1.-smoothstep(5.,15.,h));
  grass=mix(grass,reeds,wilderMarsh*.62);
  vec3 foliage=mix(vec3(.045,.098,.052),vec3(.135,.205,.085),grit.b);
  float goldwood=falloff(hills,vec2(1075.,589.),63.)*field.y;
  float pine=smoothstep(.39,.72,.45*grit.g+.42*n.r+.39*upland+.37*north+.14*deepwood)
    *(1.-goldwood)*(1.-.65*floodplain);
  foliage=mix(foliage,vec3(.043,.118,.083),.67*pine);
  foliage=mix(foliage,vec3(.032,.116,.084),deepwood*(.78-.53*glade));
  foliage=mix(foliage,mix(vec3(.27,.31,.11),vec3(.70,.54,.20),thicket),goldwood*.88);
  grass=mix(grass,foliage,wood*(.97-.29*fine));
  grass=mix(grass,vec3(.68,.61,.5),north);
  grass=mix(grass,vec3(.105,.077,.106)+.1*n.r,ash);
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
    vec3 surface=vec3(p.x,-p.y,h*.71);
    normal=normalize(cross(dFdx(surface),dFdy(surface)));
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
  float headland=(1.-smoothstep(6.,10.,h))*smoothstep(.015,.145,1.-normal.z)
    *smoothstep(0.,.72,h)*(1.-floodplain)*fine;
  cliffs=max(cliffs,headland);
  base=mix(base,mix(vec3(.19,.17,.15),vec3(.73,.68,.57),ledges),headland);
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
    }
    float blades=texture2D(noiseMap,grassWind/vec2(35.,12.)).b;
    land*=1.+fine*((grain.g-.5)*.09+snow*(grain.b-.5)*.17+flats*(blades-.5)*.31);
  }
  if(distance(p,orodruin)<70.){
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
    land+=intensity*(vec3(.47,.052,.006)*(halo+1.3*cinders*exp(-r*.095))+
      vec3(1.,.31,.023)*heat+vec3(.6,.43,.13)*smoothstep(.72,1.,heat));
  }
  land-=max(land-.8,vec3(0.))*.58;
  if(eventId!=0) land=mix(land,vec3(.15,.29,.33),field.z*.9);
  else if(fine>0. && proximity>.6){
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
    // Current lines and a soft reflection of the sky.
    float current=texture2D(noiseMap,(p+3.*(grit.rg-.5)+vec2(0.,-time*.5))/vec2(9.,23.)).b;
    channel*=.93+.17*current;
    channel+=vec3(.05,.07,.075)*smoothstep(.45,.80,current)*smoothstep(.1,.6,deep);
    channel*=.62+.38*sun.r;
    float ripple=max(fwidth(field.z),.02);
    land=mix(land,channel,fine*smoothstep(0.,ripple,field.z));
  }
  float wave=noiseAt(p*3.+vec2(time*3.,-time*1.7));
  float swell=sin(h*1.25+time*1.6+wave*7.+grit.g*3.);
  // Vary shelf width with seabed relief while keeping the waterline at h=0.
  float depth=max(0.,-h);
  float seabed=depth*clamp(.98+1.3*(n.g-.5)+.78*(grit.b-.5),.48,1.6);
  float shelf=exp(-seabed*.064);
  float shallows=exp(-seabed*.24);
  vec3 ocean=mix(vec3(.022,.072,.142),vec3(.052,.176,.298),.14+.57*moisture+.20*n.b);
  ocean=mix(ocean,vec3(.055,.25,.33),shelf*.72);
  ocean=mix(ocean,vec3(.20,.47,.44),shallows*(.34+.46*fine));
  // Stretch two bands of moving water around slow, broad eddies.
  vec2 currents=vec2(p.x+.36*p.y,p.y-.36*p.x)+78.*(n.rg-.5)+8.*(grit.rg-.5);
  vec2 driftUV=currents+vec2(-time*3.6,time*.32);
  float stream=texture2D(noiseMap,driftUV/vec2(1120.,178.)).r;
  float streak=texture2D(noiseMap,(currents+vec2(-time*5.,0.))/vec2(320.,41.)).b;
  float tide=smoothstep(2.,21.,depth)*(.36+.4*fine)*smoothstep(.32,.81,stream);
  ocean+=vec3(.036,.103,.11)*tide*(.48+streak);
  ocean+=vec3(.16,.25,.27)*tide*smoothstep(.67,.86,streak)*fine;
  float foam=smoothstep(.44,.8,swell*.35+grit.r);
  float breaker=exp(-abs(depth-.85)*1.65)+.38*exp(-abs(depth-2.3)*2.);
  ocean+=vec3(.55,.65,.69)*breaker*foam*(.36+.64*fine);
  // Silt fans out over the shelf. Sand bars shelter the reed beds.
  float plume=floodplain*exp(-depth*.15)*(.48+.38*streak);
  ocean=mix(ocean,vec3(.32,.52,.39),plume);
  float sand=smoothstep(.32,.67,n.r+.34*(grit.g-.5));
  float bar=1.-smoothstep(.08,.54,abs(seabed-.75-1.35*grit.r));
  ocean=mix(ocean,vec3(.65,.69,.45),bar*sand*plume*fine);
  float beach=(1.-smoothstep(.04,.48+.65*grit.b,h))*sand*(1.-.74*floodplain);
  land=mix(land,vec3(.81,.75,.54),fine*beach*.76*(1.-north)*(1.-headland)*(1.-field.z));
  ocean+=vec3(.44,.58,.75)*pow(wave,7.)*(.4+storm);
  float edge=clamp(fwidth(h)*.55,.085,1.15);
  ocean=mix(ocean,vec3(.17,.41,.43),marsh);
  vec3 color=mix(ocean,land,smoothstep(-edge,edge,h));
  if(eventId==3 || eventId==5){
    float shallows=1.-smoothstep(2.,35.,abs(h));
    float wake=max(0.,-field.w)*(1.-smoothstep(-4.,-.5,h));
    vec3 sediment=mix(vec3(.24,.35,.31),vec3(.51,.48,.35),streak);
    color=mix(color,sediment,wake*(.44+.29*shallows));
    float foamVeins=smoothstep(.43,.72,streak*.55+grit.r*.3+wave*.15);
    color+=vec3(.26,.42,.43)*wake*foamVeins*shallows;
    if(eventId==5){
      vec2 sea=p-vec2(-467.,765.);
      sea.x*=.84;
      float distanceFromIsland=length(sea);
      float windWave=distanceFromIsland-(170.+(phase-.67)*420.)+10.*(n.r-.5)+4.*(grit.g-.5);
      float surge=exp(-abs(windWave)*.06)+.49*exp(-abs(windWave+26.)*.096);
      float dispersal=smoothstep(.63,.73,phase)*(1.-smoothstep(.84,.98,phase));
      color+=vec3(.19,.31,.34)*surge*dispersal*foamVeins*smoothstep(3.,13.,depth);
    }
  }
  if(field.w>0.){
    float spray=smoothstep(.32,.72,.55*grit.g+.3*wave+.15*swell);
    color=mix(color,vec3(.72,.88,.9),field.w*(.14+.65*spray));
  }
  float cloud=noiseAt(p*.37+vec2(time*4.,time*.7))*.7+.3*noiseAt(p*1.25+time*3.);
  float cover=smoothstep(.62-.3*storm,.84-.19*storm,cloud);
  // Wind-stretched wisps over open water and polar ice.
  vec2 wind=vec2(p.x+.68*p.y,p.y)+n.rg*45.+vec2(time*3.,0.);
  float vapour=texture2D(noiseMap,wind/vec2(980.,260.)).r;
  float wisps=smoothstep(.625,.81,.55*vapour+.28*n.b+.17*grit.g);
  color=mix(color,vec3(.91,.94,.99),wisps*(1.-fine)*max(north,1.-smoothstep(-52.,-4.,h))*.88);
  // Wind on the ridges lifts a thin veil over nearby valleys.
  float mist=smoothstep(.47,.76,vapour*.46+cloud*.54)
    *smoothstep(3.,15.,h)*(1.-smoothstep(23.,45.,h));
  color=mix(color,vec3(.73,.84,.90),mist*(.13+.19*tilt)*(1.-dry)*(1.-ash));
  float shade=texture2D(noiseMap,(wind-vec2(11.,18.))/vec2(980.,260.)).r;
  color*=1.-.18*cover-.32*storm-.095*smoothstep(.58,.79,shade);
  color*=mix(vec3(1.),vec3(.41,.57,.75),night*.75);
  color*=1.-.45*lamps-.4*trees;
  color+=lamps*(lightField(p,vec2(400.,140.),vec3(.72,.85,1.),570.)+
          lightField(p,vec2(400.,1490.),vec3(1.,.72,.34),590.));
  float silver=eventId==2?1.-smoothstep(.23,.46,phase):trees;
  float gold=eventId==2?1.-smoothstep(.37,.62,phase):trees;
  color+=silver*lightField(p,vec2(-1174.,741.),vec3(.76,.88,1.),154.)+
          gold*lightField(p,vec2(-1110.,750.),vec3(1.,.74,.32),172.);
  color+=vec3(.92,.46,.17)*dawn*exp(-abs(p.y-640.)/490.);
  if(eruption>0.){
    vec2 centreFire=orodruin;
    color+=vec3(1.,.32,.025)*eruption*(falloff(p,centreFire,55.)+
      falloff(p,centreFire,133.)*(1.-smoothstep(.0,.035,abs(n.r-.5))));
    float plume=falloff(p,vec2(1700.,864.)+vec2(15.,-22.)*phase,20.+phase*64.);
    color=mix(color,vec3(.53,.41,.33),smoothstep(.35,.66,phase)*(1.-smoothstep(.73,1.,phase))*plume*n.g);
    cover+=eruption*falloff(p,centreFire+vec2(62.,-44.),98.)*n.g;
  }
  float fog=tilt*smoothstep(.0,.7,(centre.y-p.y)/extent.y);
  color=mix(color,vec3(.81,.84,.82),fog*.65);
  vec3 vapor=mix(vec3(.95,.97,.98),vec3(.32,.37,.43),storm);
  float shroud=eventId==5?smoothstep(.64,.78,phase)*(1.-smoothstep(.9,1.,phase))*(1.-smoothstep(-790.,-615.,p.x)):0.;
  color=mix(color,vapor,clamp(cover*(.17+storm*.56)+shroud,0.,1.));
  if(eventId==2){
    float darkness=smoothstep(.28,.55,phase)*(1.-smoothstep(.56,.83,phase));
    color=mix(color,vec3(.025,.034,.091)+vec3(.9)*smoothstep(.97,1.,grit.a),darkness*.88);
  }
  if(eventId==1){
    vec2 origin=vec2(400.,790.);
    float dust=falloff(p,origin,phase*780.+15.)*storm;
    color=mix(color,vec3(.65,.55,.44),dust*cloud);
    color+=vec3(1.,.42,.07)*dust*(1.-smoothstep(.0,.011,abs(n.r-.5)));
  }
  if(eventId==4){
    float crest=exp(-abs(h+1.+wave*1.3)*.62);
    color+=vec3(.58,.75,.8)*storm*crest*smoothstep(.21,.68,grit.r+wave*.24);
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
void main(){
  vec3 field=terrain(anchor.xy).xyz;
  float scale=anchor.z*smoothstep(.0,3.,field.x);
  if(kind==0.)scale*=smoothstep(.1,.75,field.y)*smoothstep(0.,1.,(1600.-extent.x)/700.);

  if(kind==3.||kind==4.)scale*=smoothstep(.0,.25,lamps);
  if(kind>=5.)scale*=smoothstep(.0,.33,trees);
  vec3 local=position*scale;
  if(kind==2.){
    float fall=smoothstep(.21,.84,renewal);
    float delay=.12*fract(anchor.x*.724+anchor.y*.44);
    float drop=smoothstep(delay,.94,fall);
    local.y=max(-.4,local.y-74.*drop*drop);
    local.x+=sin(anchor.x*3.)*drop*6.;
    local.z+=cos(anchor.y*4.)*drop*6.;
  }
  if(kind==3.||kind==4.){
    float angle=(1.-lamps)*1.5*sign(anchor.y-790.);
    local.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*local.xy;
  }
  vec3 world=vec3(anchor.x,-anchor.y,max(0.,field.x))+vec3(local.x,-local.z,local.y);
  tint=kind==0.?vec3(.15,.29,.18):kind==2.?vec3(.13,.105,.09):vec3(.85,.72,.54);
  tint*=.75+.32*normal.y-.33*normal.x;
  if(kind==2.) tint+=vec3(.56,.17,.036)*eruption*(.3+max(0.,-normal.x));
  if(kind==4.)tint=mix(vec3(.55,.36,.16),vec3(1.,.98,.8),lamps);
  if(kind==5.)tint=vec3(.32,.24,.16);
  if(kind==6.)tint=mix(vec3(.11,.13,.15),anchor.x < -1142.?vec3(.82,.94,1.):vec3(1.,.72,.22),trees)*(.87+.2*normal.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
