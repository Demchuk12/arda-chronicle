import {
  AdditiveBlending,
  BufferAttribute,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  PointLight,
  ShaderMaterial,
  Vector3,
} from 'three';
import { breathAt, breathTarget, dragonMouth } from './dragon';
import {
  disasterState,
  ease,
  fireAt,
  roofFall,
  FIRE_SITES,
  LAKE_IMPACT,
  random,
  TAU,
} from './timing';
import { townPlan } from './town';

const vertex = `
attribute vec4 centerSize;
attribute vec4 detail;
varying vec2 field;
varying vec4 style;
void main(){
 vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
 float a=detail.z,c=cos(a),s=sin(a);
 vec2 offset=mat2(c,-s,s,c)*vec2(position.x*centerSize.w,position.y*centerSize.w*detail.w);
 p.xy+=offset;
 field=position.xy+.5;style=detail;
 gl_Position=projectionMatrix*p;
}
`;
const fragment = `
varying vec2 field;
varying vec4 style;
uniform float clock;
uniform float kind;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void main(){
 vec2 uv=field*2.-1.;
 float t=style.y,alpha=style.x;
 float n=noise(uv*3.5+vec2(t*18.,clock*.57))+noise(uv*7.2-vec2(t*8.,clock*.4))*.37;
 float r=length(uv);
 vec3 color;
 if(kind<.5||kind>3.5){
   // Eroded, curling tongues rather than round pale sprites. The hot core
   // is small; orange/red outer flames remain visible under multiple layers.
   vec2 p=uv;
   p.x+=.18*sin(p.y*3.7+t*8.+clock*2.)*(.45+.55*p.y*p.y);
   p.x*=mix(.85,1.7,smoothstep(-.15,.98,p.y));
   float shape=length(vec2(p.x,p.y*.91+.055));
   float turbulent=noise(p*vec2(5.,3.8)+vec2(t*7.,-clock*2.6));
   float mask=1.-smoothstep(.12,.99,shape+.34*(turbulent-.53));
   float inner=pow(mask,3.6);
   color=mix(vec3(.66,.022,.0015),vec3(1.,.29,.018),mask*.72+.12*turbulent);
   color=mix(color,vec3(1.,.75,.23),inner*.86);
   color=mix(color,vec3(1.,.96,.64),pow(inner,3.)*.55);
   alpha*=mask*mask*(.72+.28*n);
 }else if(kind<1.5){
   float billow=noise(uv*vec2(3.2,3.8)+vec2(t*5.,clock*.13));
   float mask=(1.-smoothstep(.10,.99,r+.42*(billow-.50)+.13*(n-.6)));
   alpha*=mask*mask*(.62+.38*billow);
   // Dark, denser smoke core and cool moonlit edges; warm light only at base.
   color=mix(vec3(.009,.012,.018),vec3(.107,.122,.149),clamp(.82*billow+.32*r,0.,1.));
   color+=vec3(.086,.026,.004)*(1.-t)*pow(mask,2.);
 }else if(kind<2.5){
   alpha*=1.-smoothstep(.14,.92,r);
   color=mix(vec3(1.,.19,.015),vec3(1.,.87,.34),1.-r);
 }else{
   alpha*=(1.-smoothstep(.12,.97,r+.21*(n-.6)))*(.6+.4*n);
   color=vec3(.60,.73,.83)*(.65+.35*n);
 }
 if(alpha<.006)discard;
 gl_FragColor=vec4(color,alpha);
 #include <colorspace_fragment>
}
`;
function particles(count: number, kind: number, order: number) {
  const g = new InstancedBufferGeometry();
  g.setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
      3,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = count;
  const values = new Float32Array(count * 4),
    style = new Float32Array(count * 4);
  const centers = new InstancedBufferAttribute(values, 4).setUsage(DynamicDrawUsage),
    styles = new InstancedBufferAttribute(style, 4).setUsage(DynamicDrawUsage);
  g.setAttribute('centerSize', centers);
  g.setAttribute('detail', styles);
  const m = new ShaderMaterial({
    uniforms: { clock: { value: 0 }, kind: { value: kind } },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending: kind === 2 ? AdditiveBlending : NormalBlending,
    toneMapped: false,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return {
    mesh,
    values,
    style,
    count,
    set(
      i: number,
      x: number,
      y: number,
      z: number,
      size: number,
      alpha: number,
      t: number,
      angle: number,
      aspect: number,
    ) {
      values.set([x, y, z, size], i * 4);
      style.set([alpha, t, angle, aspect], i * 4);
    },
    done(time: number) {
      centers.needsUpdate = true;
      styles.needsUpdate = true;
      m.uniforms['clock'].value = time;
    },
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}
const fract = (n: number) => n - Math.floor(n);

export function createSmaugEffects(compact: boolean) {
  const root = new Group();
  root.name = 'advancing roof fires, smoke plumes, flame breath, sparks and lake impact spray';
  const per = compact ? 62 : 96,
    smokePer = compact ? 36 : 62,
    sparkPer = compact ? 24 : 48,
    jetCount = compact ? 85 : 150,
    splashCount = compact ? 92 : 170;
  const fire = particles(per * 7, 0, 12),
    smoke = particles(smokePer * 7, 1, 13),
    embers = particles(sparkPer * 7, 2, 14),
    jet = particles(jetCount, 4, 15),
    spray = particles(splashCount, 3, 16);
  const rng = random(941),
    seeds = Array.from(
      { length: Math.max(fire.count, smoke.count, embers.count, jet.count, spray.count) },
      () => [rng(), rng(), rng(), rng(), rng(), rng()],
    );
  const lights = FIRE_SITES.map(([x, z]) => {
    const l = new PointLight(0xff9655, 0, 112, 2);
    l.position.set(x, 11, z);
    root.add(l);
    return l;
  });
  root.add(fire.mesh, smoke.mesh, embers.mesh, jet.mesh, spray.mesh);
  const point = new Vector3();
  const homes = townPlan(compact).homes;
  // Match puffs to real house roofs, not to invisible circular emitters in
  // open water. Same seed and plan as the actual collapsing town.
  const fireHomes = FIRE_SITES.map(([x, z]) =>
    homes.filter((h) => Math.hypot(h.x - x, h.z - z) < 38),
  );

  function update(phase: number, time: number) {
    const state = disasterState(phase);
    for (const [i, [x, z, start]] of FIRE_SITES.entries()) {
      const heat = state.burning[i],
        before = ease(start, start + 0.055, phase),
        aftermath = 1 - ease(0.7, 0.81, phase);
      lights[i].intensity = heat * (1700 + 360 * Math.sin(time * 5 + i * 1.4));
      for (let k = 0; k < per; k++) {
        const j = i * per + k,
          [a, b, c, d, e, f] = seeds[j],
          t = fract(time * 0.36 + a + i * 0.11),
          angle = b * TAU;
        const house = fireHomes[i][k % Math.max(1, fireHomes[i].length)];
        const radius = house ? 1.0 + house.w * 0.28 * Math.sqrt(c) : 3 + 10 * Math.sqrt(c);
        const px = (house?.x ?? x) + Math.cos(angle) * radius,
          pz = (house?.z ?? z) + Math.sin(angle) * radius;
        const localHeat = house ? fireAt(phase, house.ignition) : heat;
        const fall = house ? roofFall(phase, house.ignition, house.delay) : 0;
        const base = house ? 3.3 + (house.h + house.roofHeight * 0.65) * (1 - fall) : 4;
        const life = Math.sin(Math.PI * t),
          height = 1.8 + 14 * t + 8 * localHeat * t * t;
        const alpha = Math.max(localHeat, heat * 0.31) * life * (0.67 + 0.32 * d) * before;
        fire.set(
          j,
          px + Math.sin(e * 7 + time) * t * 2.8,
          base + height,
          pz + t * 2.2,
          4.8 + 5.8 * e + t * 5.5,
          alpha,
          t,
          (f - 0.5) * 0.53,
          1.7 + t * 1.45,
        );
      }
      for (let k = 0; k < smokePer; k++) {
        const j = i * smokePer + k,
          [a, b, c, d, e, f] = seeds[j],
          t = fract(time * 0.09 + a + i * 0.13);
        const density =
          ease(start + 0.012, start + 0.1, phase) *
          aftermath *
          Math.sin(Math.PI * t) *
          (0.31 + 0.56 * heat);
        smoke.set(
          j,
          x + (b - 0.5) * 26 + t * (34 + 12 * c) + Math.sin(t * 8 + i) * 7,
          17 + t * (68 + 41 * c),
          z + (d - 0.5) * 26 - t * (18 + 8 * e),
          19 + 53 * t + 19 * e,
          density,
          t,
          f * TAU,
          1.1 + 0.32 * e,
        );
      }
      for (let k = 0; k < sparkPer; k++) {
        const j = i * sparkPer + k,
          [a, b, c, d, e, f] = seeds[j],
          t = fract(time * 0.23 + a);
        const lift = 4 + 48 * t * (1 - t * 0.45),
          spread = 6 + 20 * t;
        embers.set(
          j,
          x + Math.cos(b * TAU) * spread + t * 21,
          4 + lift,
          z + Math.sin(b * TAU) * spread,
          0.4 + c * 1.2,
          Math.max(heat, 0.12 * ease(0.66, 0.7, phase) * (1 - ease(0.76, 0.8, phase))) *
            Math.sin(Math.PI * t) *
            (0.4 + 0.6 * d),
          e,
          f * TAU,
          2.0 + t,
        );
      }
    }
    const mouth = dragonMouth(phase),
      aim = breathTarget(phase),
      breath = breathAt(phase);
    for (let i = 0; i < jet.count; i++) {
      const [a, b, c, d, e, f] = seeds[i],
        t = fract(time * 0.86 + a);
      point.copy(mouth).lerp(aim, t);
      const width = 0.65 + 10.3 * t * t + 3.4 * Math.sin(t * Math.PI);
      point.x += Math.cos(b * TAU) * c * width;
      point.z += Math.sin(b * TAU) * c * width;
      point.y +=
        Math.sin(d * TAU) * c * width * 0.73 +
        5 * Math.sin(t * Math.PI) +
        1.3 * Math.sin(time * 7 + t * 16) * t;
      const opacity = breath * (0.69 + 0.31 * e) * ease(0, 0.07, t) * (1 - ease(0.82, 1, t));
      jet.set(
        i,
        point.x,
        point.y,
        point.z,
        2.1 + 10.5 * t + f * 3,
        opacity,
        t,
        (b - 0.5) * 1.1,
        1.3,
      );
    }
    for (let i = 0; i < spray.count; i++) {
      const [a, b, c, d, e, f] = seeds[i];
      const t = Math.max(0, (phase - 0.6) / (0.075 + 0.045 * a));
      const velocity = 19 + 32 * b,
        radius = t * (34 + 69 * c);
      const h = Math.max(0.15, velocity * t * (1 - t) * 4.2);
      const visible =
        state.wake * ease(0.601, 0.613, phase) * (1 - ease(0.68, 0.75, phase)) * Math.max(0, 1 - t);
      spray.set(
        i,
        LAKE_IMPACT[0] + Math.cos(d * TAU) * radius,
        h,
        LAKE_IMPACT[1] + Math.sin(d * TAU) * radius,
        2.4 + 9.5 * e + t * 5,
        visible,
        f,
        e * TAU,
        1.4 + t,
      );
    }
    for (const p of [fire, smoke, embers, jet, spray]) p.done(time);
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      for (const p of [fire, smoke, embers, jet, spray]) p.dispose();
      root.clear();
    },
  };
}
