export const geography = `
uniform sampler2D previousMap, nextMap, noiseMap, floodMap, localMap;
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
float decode(vec4 field){
  return dot(field.rg,vec2(255.,255./256.))-128.;
}
vec3 terrain(vec2 p){
  vec2 warp=texture2D(noiseMap,p/1060.).rg-.5;
  vec2 inlets=texture2D(noiseMap,p/141.).rg-.5;
  vec2 uv=(p+warp*12.+inlets*5.-bounds.xy)/bounds.zw;
  vec4 a=texture2D(previousMap,uv), b=texture2D(nextMap,uv);
  if(localBounds.z>0.){
    vec2 localUV=(p+warp*12.+inlets*5.-localBounds.xy)/localBounds.zw;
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
      float clock=eventId==4 ? 1.-phase:phase;
      float start=eventId==3?.19:.27;
      float offset=clock-start-(eventId==3?.49:.38)*front-.09*warp.g-.025*inlets.r;
      float sink=smoothstep(-.085,.12,offset);
      h=mix(before,0.,smoothstep(-.085,.0,offset))+
        after*smoothstep(0.,.12,offset);
      t=eventId==4?1.-sink:sink;
    }
  }
  float detail=texture2D(noiseMap,p/610.).b;
  float rough=noiseAt(p*.21);
  float massif=smoothstep(16.,70.,h);
  h*=mix(.77+rough*.46,.22+detail*.86,massif);
  h+=massif*17.*(texture2D(noiseMap,p/148.).b-.5);
  h+=smoothstep(0.,7.,h)*(detail-.5)*8.;
  if(eventId!=0) h-=mix(a.a,b.a,t)*min(max(h,0.)*.44,1.8);
  if(eventId==1) h-=storm*48.*(1.-smoothstep(.0,.014,abs(warp.x)));

  return vec3(h,mix(a.ba,b.ba,t));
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
vec3 lightField(vec2 p,vec2 origin,vec3 color,float radius){
  float strength=falloff(p,origin,radius);
  float ray=atan(p.y-origin.y,p.x-origin.x);
  float shafts=.85+.15*sin(ray*19.+sin(ray*32.)+time*.25);
  return color*(strength*.55*shafts+falloff(p,origin,radius*.13)*1.35);
}
void main(){
  vec2 p=coord;
  vec3 field=terrain(p);
  float h=field.x;
  vec4 n=texture2D(noiseMap,p/400.);
  vec4 grit=texture2D(noiseMap,p/83.);
  float climate=noiseAt(p*.28);
  float wood=smoothstep(.36,.85,field.y+grit.r*.5-.18);
  wood=max(wood,smoothstep(.58,.83,n.g*.42+climate*.58)*.85);
  float marsh=falloff(p,vec2(51.,632.),49.)*meres;
  float sand=smoothstep(1210.,1720.,p.y+climate*220.)+
    smoothstep(1650.,2390.,p.x)*.54;
  float ash=falloff(p,vec2(1600.,932.),219.)*(1.-.6*renewal);
  float snow=smoothstep(65.,108.,h+grit.r*18.+max(0.,105.-p.y)*.19);
  vec3 grass=mix(vec3(.22,.35,.23),vec3(.69,.62,.38),climate);
  grass=mix(grass,vec3(.15,.31,.21),wood*.91);
  grass=mix(grass,vec3(.85,.63,.37),min(1.,sand));
  grass=mix(grass,vec3(.25,.18,.145),ash);
  vec3 rock=mix(vec3(.39,.35,.29),vec3(.68,.65,.58),n.r);
  vec3 base=mix(grass,rock,smoothstep(19.,48.,h));
  base=mix(base,vec3(.88,.87,.83),snow*(1.-ash));
  base=mix(mix(vec3(.9,.79,.57),vec3(.25,.38,.21),marsh),base,smoothstep(.2,3.6,h));
  vec3 normal;
  if(eventId==0){
    float radius=clamp(length(fwidth(p))*.65,1.1,6.);
    vec2 dx=vec2(radius,0.);
    vec2 slope=vec2(terrain(p-dx).x-terrain(p+dx).x,
                    terrain(p+dx.yx).x-terrain(p-dx.yx).x);
    normal=normalize(vec3(slope,2.8*radius));
  }else{
    vec3 surface=vec3(p.x,-p.y,h*.71);
    normal=normalize(cross(dFdx(surface),dFdy(surface)));
  }
  float diffuse=max(0.,dot(normal,normalize(vec3(-.75,.5,.68))));
  vec3 land=base*(.53+.82*diffuse)*(.83+.21*n.b+.14*grit.g);
  if(eventId!=0) land=mix(land,vec3(.18,.41,.45),field.z*.9);
  float wave=noiseAt(p*3.+vec2(time*3.,-time*1.7));
  float swell=sin(h*1.25+time*1.6+wave*7.+grit.g*3.);
  vec3 ocean=mix(vec3(.035,.16,.239),vec3(.11,.36,.44),.27+.55*climate+.18*n.b);
  ocean=mix(ocean,vec3(.18,.53,.56),exp(min(0.,h)*.086));
  ocean+=vec3(.3,.4,.35)*exp(min(h,0.)*.48)*smoothstep(-.4,1.,swell+.45*wave)*(.25+grit.r);
  ocean+=vec3(.47,.54,.48)*pow(wave,7.)*(.35+storm);
  float edge=clamp(fwidth(h)*.55,.085,1.15);
  ocean=mix(ocean,vec3(.17,.41,.43),marsh);
  vec3 color=mix(ocean,land,smoothstep(-edge,edge,h));
  float cloud=noiseAt(p*.37+vec2(time*4.,time*.7))*.7+.3*noiseAt(p*1.25+time*3.);
  float cover=smoothstep(.62-.3*storm,.84-.19*storm,cloud);
  color*=1.-.18*cover-.32*storm;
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
    vec2 centreFire=vec2(1580.,944.);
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
  if(eventId==3 || eventId==5 || eventId==4){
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
  vec3 field=terrain(anchor.xy);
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
