/**
 * Shared air colour for the sky and the last visible terrain. A storm has a
 * different aerosol palette over the sea and Mordor, and no event leaves a
 * permanent colour cast when returning to the atlas.
 */
export const airPalette = `
vec3 horizonAir(float storm, float night, int eventId){
  vec3 clearAir=vec3(.73,.80,.83);
  vec3 stormAir=eventId==6?vec3(.39,.30,.27):vec3(.45,.56,.63);
  vec3 haze=mix(clearAir,stormAir,smoothstep(0.,.84,storm));
  return mix(haze,haze*vec3(.58,.69,.85),night*.76);
}
vec3 upperAir(float storm,float night,int eventId){
  vec3 darkSky=eventId==6?vec3(.16,.16,.19):vec3(.13,.24,.32);
  vec3 blue=mix(vec3(.29,.49,.64),darkSky,smoothstep(0.,.84,storm));
  return mix(blue,blue*vec3(.51,.61,.84),night*.78);
}
`;

/**
 * Two inexpensive projected cloud decks instead of full-screen colour wash.
 * The grazing-angle projection compresses distant bands towards the horizon;
 * the high wisps move in a different wind from the lower broken thunderheads.
 * No new textures or volumetric ray march are required.
 */
export const skyDecks = `
float deck(vec2 q){
  vec2 curl=texture2D(noiseMap,q*.62+vec2(.18,.67)).rg-.5;
  vec2 warp=q+.24*curl;
  return .76*texture2D(noiseMap,warp).r+
         .18*texture2D(noiseMap,warp*2.13+.16).g+
         .06*texture2D(noiseMap,warp*4.1).r;
}
vec3 skyColor(vec2 at){
  vec3 air=horizonAir(storm,night,eventId);
  float elevation=max(0.,at.y-skyLine);
  float vertical=elevation*flightLens.z;
  vec3 color=mix(air,upperAir(storm,night,eventId),1.-exp(-vertical*9.5));
  // Ground and sky approach exactly the same colour at the horizon.
  float reveal=smoothstep(.003,.055,vertical);
  if(reveal>.001){
    // A raised cloud deck is seen as masses against the sky, not a
    // second water surface with rapidly repeating grazing-angle stripes.
    float grazing=1./(.24+vertical*1.5);
    // Project into world-space headings, so the sky does not follow
    // the screen when the camera orbits the tower or the island.
    vec2 side=vec2(flightAzimuth.z,-flightAzimuth.y);
    vec2 ahead=vec2(-flightAzimuth.y,-flightAzimuth.z);
    vec2 ray=at.x*flightLens.w*side+ahead;
    vec2 lower=ray*grazing*vec2(.17,.16)+centre/31000.
      +vec2(.21-time*.0044,.57+time*.0018);
    vec2 upper=ray*grazing*vec2(.115,.12)+centre/47000.
      +vec2(.41+time*-.002,time*-.0009);
    float low=deck(lower);
    float threshold=mix(.56,.38,smoothstep(0.,.8,storm));
    float coverage=smoothstep(threshold,threshold+.19,low);
    // Broad self-shadowing and softly illuminated edges of thick clouds.
    float light=clamp(.60+2.3*(low-deck(lower-vec2(.056,.036))),0.,1.);
    float thickness=smoothstep(threshold+.015,threshold+.24,low);
    vec3 edge=vec3(.94,.95,.93),base=vec3(.53,.61,.65);
    vec3 stormEdge=eventId==6?vec3(.59,.43,.35):vec3(.53,.62,.69);
    vec3 stormBase=eventId==6?vec3(.17,.15,.15):vec3(.13,.18,.23);
    float weather=smoothstep(0.,.8,storm);
    edge=mix(edge,stormEdge,weather);
    base=mix(base,stormBase,weather);
    vec3 cloud=mix(base,edge,light*(1.-.76*thickness));
    cloud=mix(cloud,cloud*vec3(.58,.69,.85),night*.76);
    cloud+=flash*vec3(.22,.27,.34)*(.15+.6*light);
    // Distant cloud banks reach nearly to the horizon, not a flat
    // featureless stripe under the nearer cloud ceiling.
    vec2 remote=ray*.94+ahead*vertical*22.+vec2(time*-.006,.27)+centre/51000.;
    float farDeck=texture2D(noiseMap,remote*vec2(.48,.78)).r;
    float remoteCover=smoothstep(.43,.62,farDeck)
      *smoothstep(.002,.023,vertical)*(1.-smoothstep(.055,.13,vertical));
    color=mix(color,mix(air,base,.56),remoteCover*(.25+.42*weather));
    float high=texture2D(noiseMap,upper*vec2(.95,1.25)).r*.67+
      texture2D(noiseMap,upper*vec2(2.1,2.8)).g*.33;
    float wisps=smoothstep(.52,.72,high)*(1.-.82*weather);
    color=mix(color,mix(vec3(.88,.92,.93),edge,weather),wisps*.38*reveal);
    color=mix(color,cloud,coverage*reveal*.92);
  }
  return color;
}
`;

export const skyFragment = `
varying vec2 at;
uniform sampler2D noiseMap;
uniform vec2 centre;
uniform vec4 flightLens;
uniform vec3 flightAzimuth;
uniform float time,storm,night,veil,skyLine,flash;
uniform int eventId;
${airPalette}
${skyDecks}
void main(){
  vec3 color=mix(skyColor(at),horizonAir(storm,night,eventId),veil);
  gl_FragColor=vec4(color,1.);
}
`;
