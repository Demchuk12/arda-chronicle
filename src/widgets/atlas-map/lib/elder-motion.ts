/** The timings are shared by the terrain, masonry, bloom and particles. */
export const LAMP_FALL = [
  [0.17, 0.33],
  [0.27, 0.43],
] as const;

export const TREE_DRAIN = [
  [0.14, 0.36],
  [0.21, 0.43],
] as const;

export const LAMP_HEIGHT = 260;
export const LAMP_HINGE = 0.112;

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (start: number, end: number, phase: number) => {
  const t = clamp((phase - start) / (end - start));
  return t * t * (3 - 2 * t);
};

/** A weakening light follows the falling vessel, then dies at the blow. */
export function lampPower(index: 0 | 1, phase: number): number {
  const [start, impact] = LAMP_FALL[index];
  const weak = 1 - 0.34 * smooth(start - 0.04, impact - 0.025, phase);
  return weak * (1 - smooth(impact - 0.014, impact + 0.06, phase));
}

export function treePower(index: 0 | 1, phase: number): number {
  const [start, end] = TREE_DRAIN[index];
  return 1 - smooth(start, end, phase);
}

/** Slow unseating of the stone, accelerating descent, and a small damped rebound. */
export function lampAngle(index: 0 | 1, phase: number): number {
  const [start, impact] = LAMP_FALL[index];
  const t = clamp((phase - start) / (impact - start));
  const age = Math.max(0, phase - impact);
  const rebound = 0.055 * Math.exp(-age * 26) * Math.sin(age * 58) * smooth(0, 0.018, age);
  return (index ? 1 : -1) * (1.555 * t * t * (0.88 + 0.12 * t) - rebound);
}

/** Shared geometry motion, evaluated in map units; the models stay rigid until they strike. */
export const elderMotion = `
const float lampHeight=${LAMP_HEIGHT.toFixed(1)}, lampHinge=${LAMP_HINGE.toFixed(3)};
float lampStart(float south){return mix(${LAMP_FALL[0][0]},${LAMP_FALL[1][0]},south);}
float lampImpact(float south){return mix(${LAMP_FALL[0][1]},${LAMP_FALL[1][1]},south);}
float lampAngle(float south){
  if(eventId!=1) return 0.;
  float impact=lampImpact(south);
  float t=clamp((phase-lampStart(south))/(impact-lampStart(south)),0.,1.);
  float age=max(0.,phase-impact);
  float rebound=.055*exp(-26.*age)*sin(58.*age)*smoothstep(.0,.018,age);
  return mix(-1.,1.,south)*(1.555*t*t*(.88+.12*t)-rebound);
}
// Each separated length moves around its own centre once the seams strike the ground.
// Until then all parts rotate around the same fixed hinge above the masonry plinth.
vec3 lampLocal(vec3 local,float south,float section,float height){
  if(eventId!=1) return local;
  float angle=lampAngle(south), c=cos(angle), s=sin(angle);
  mat2 fall=mat2(c,-s,s,c);
  float hinge=height*lampHinge;
  local.y-=hinge;
  local.xy=fall*local.xy;
  local.y+=hinge;
  float impact=lampImpact(south);
  float spread=smoothstep(impact+.006,impact+.17,phase);
  float settle=smoothstep(impact,impact+.12,phase);
  float kicked=sin(3.14159*clamp((phase-impact)/.105,0.,1.));
  float middle=mix(mix(.245,.52,step(.5,section)),.91,step(1.5,section));
  vec2 pivot=fall*vec2(0.,height*middle-hinge)+vec2(0.,hinge);
  float yaw=mix(-1.,1.,south)*spread*(.035+.09*section);
  vec2 relative=local.xz-vec2(pivot.x,0.);
  local.xz=vec2(pivot.x,0.)+mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*relative;
  local.x+=mix(-1.,1.,south)*height*spread*(.009+.045*section);
  local.z+=mix(-1.,1.,south)*height*spread*(section<.5?.014:section<1.5?-.041:.067);
  local.y+=height*(.020+.014*section)*kicked-height*.075*settle;
  return local;
}
vec3 lampHead(float south){return lampLocal(vec3(0.,lampHeight,0.),south,2.,lampHeight);}
float treeDrainStart(float gold){return mix(${TREE_DRAIN[0][0]},${TREE_DRAIN[1][0]},gold);}
float treeDrainEnd(float gold){return mix(${TREE_DRAIN[0][1]},${TREE_DRAIN[1][1]},gold);}
float treeLightAt(float gold,float at){return 1.-smoothstep(treeDrainStart(gold),treeDrainEnd(gold),at);}
float treeLight(float gold){return eventId==2?treeLightAt(gold,phase):trees;}
float treePresence(){
  if(eventId==1) return smoothstep(.72,.95,phase);
  if(eventId==2) return 1.-smoothstep(.86,.99,phase);
  return smoothstep(.0,.5,trees);
}
float lampPresence(){return eventId==1?1.-smoothstep(.84,.99,phase):lamps;}
// The roots do not move. The exhausted upper limbs bend and their crown settles,
// without shrinking the trunk or pretending that the Trees were felled with axes.
vec3 treeBent(vec3 local,float height,float gold,float at){
  float wilt=smoothstep(treeDrainStart(gold)+.06,treeDrainEnd(gold)+.23,at);
  float crown=smoothstep(.22,.94,local.y/height);
  float branch=length(local.xz)/height;
  local.y-=height*wilt*crown*(.065+.18*branch);
  local.x+=height*wilt*crown*crown*mix(-.055,.082,gold);
  local.z+=height*wilt*crown*(.026+.05*branch);
  return local;
}
`;
