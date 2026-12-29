import {
  BackSide,
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
} from 'three';
import { disasterState, ease, FIRE_SITES, random } from './timing';

export const SMAUG_FOG = 0x25354a;
export const SMAUG_DENSITY = 0.00023;

const skyVertex = `
varying vec3 ray;
void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const skyFragment = `
varying vec3 ray;
uniform float clock,ash;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void main(){
 vec3 v=normalize(ray);
 float h=max(0.,v.y);
 vec3 color=mix(vec3(.040,.066,.11),vec3(.009,.018,.042),1.-exp(-h*3.5));
 vec3 moon=normalize(vec3(-.46,.25,-.84));
 float d=length(v-moon);
 color+=vec3(.11,.16,.24)*exp(-d*d*35.);
 color+=vec3(1.0,.95,.78)*(1.-smoothstep(.023,.029,d))*.82;
 vec2 p=v.xz/(.16+h)*2.4+vec2(clock*.002,0.);
 float clouds=noise(p)*.65+noise(p*2.4)*.25+noise(p*5.7)*.10;
 float density=smoothstep(.43,.73,clouds)*(1.-smoothstep(.38,.84,h));
 color=mix(color,vec3(.017,.028,.052)+vec3(.05,.067,.10)*exp(-d*d*5.), density*.65);
 float star=step(.9978,hash(floor(vec2(atan(v.z,v.x),asin(v.y))*720.)))*smoothstep(.12,.28,h);
 color+=star*(1.-density)*.24;
 float glow=exp(-pow((v.x+.25)*2.5,2.))*exp(-h*6.)*ash*.11;
 color+=vec3(glow,glow*.30,glow*.10);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`;

const waterVertex = `
uniform float clock,wake,phase;
varying vec3 world;varying vec3 ray;
void main(){
 vec3 p=position;
 float d=distance(p.xz,vec2(136.,68.));
 float radius=max(0.,(phase-.605)*690.);
 p.y+=.17*sin(p.x*.081+p.z*.122+clock*1.11)+.13*sin(p.x*.14-p.z*.071-clock*.8);
 p.y+=wake*3.5*sin((d-radius)*.20)*exp(-pow((d-radius)/22.,2.));
 world=p;
 vec4 view=modelViewMatrix*vec4(p,1.);
 ray=(cameraPosition-p);
 gl_Position=projectionMatrix*view;
}
`;
const waterFragment = `
uniform float clock,wake,phase,heat[7];
uniform vec2 sources[7];
varying vec3 world;varying vec3 ray;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void main(){
 vec3 e=normalize(ray);
 vec2 q=world.xz;
 float warp=noise(q*.039+vec2(clock*.035,0.));
 float waves=.52*sin(q.x*.13+q.y*.18+clock*1.4+warp*5.)+.31*sin(q.x*.32-q.y*.09-clock*.92+warp*3.);
 float tiny=.62*noise(q*.19+vec2(clock*.16,-clock*.1))+.38*noise(q*.47+vec2(-clock*.22,clock*.13));
 vec3 normal=normalize(vec3(.045*sin(q.x*.11+clock+warp*2.),1.,.046*sin(q.y*.17-clock+warp*4.)));
 float fresnel=pow(1.-max(0.,dot(normal,e)),2.4);
 vec3 water=mix(vec3(.009,.022,.036),vec3(.042,.078,.12),fresnel*.72);
 water+=vec3(.009,.015,.024)*(waves*.28+tiny*.55);
 // Reflected light stretches toward the viewer and breaks into moving ripples.
 // Source intensities are the same analytic fire envelopes as the town fire.
 for(int i=0;i<7;i++){
   vec2 a=sources[i];
   vec2 toEye=normalize(cameraPosition.xz-a);
   vec2 toWater=q-a;
   float along=dot(toWater,toEye),across=abs(dot(toWater,vec2(-toEye.y,toEye.x)));
   float wide=5.+max(0.,along)*.10;
   float beam=exp(-pow(across/wide,2.))*exp(-abs(along)*.008)*smoothstep(-9.,15.,along);
   float broken=pow(max(0.,.52+.29*waves+.47*(tiny-.5)),2.9);
   water+=heat[i]*beam*broken*vec3(.55,.15,.024)*1.25;
 }
 vec2 moonDir=normalize(vec2(-.46,-.84));
 float shimmer=pow(max(0.,dot(normalize(q-cameraPosition.xz),moonDir)),18.)*fresnel;
 water+=vec3(.073,.11,.15)*max(0.,shimmer)*(tiny+.4*waves);
 float d=length(q-vec2(136.,68.)),radius=max(0.,(phase-.605)*690.);
 float ring=(exp(-pow((d-radius)/5.,2.))+.55*exp(-pow((d-radius+13.)/5.,2.)))*(.38+.62*tiny);
 water+=wake*ring*vec3(.30,.39,.47)*.92;
 float fog=1.-exp(-pow(length(ray)*.00023,2.));
 water=mix(water,vec3(.032,.050,.080),fog);
 gl_FragColor=vec4(water,1.);
 #include <colorspace_fragment>
}
`;

function terrainHeight(x: number, z: number) {
  const shore = -252 + 24 * Math.sin(z * 0.017) + 12 * Math.cos(z * 0.041);
  const away = Math.max(0, shore - x);
  return (
    -2 +
    4.7 * ease(0, 12, away) +
    away * 0.075 +
    15 * Math.sin(x * 0.011) * Math.sin(z * 0.008) * ease(20, 150, away)
  );
}

function terrain(compact: boolean) {
  const count = compact ? 35 : 56,
    rows = compact ? 45 : 70,
    points: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  const tint = new Color(),
    grass = new Color(0x535f54),
    rock = new Color(0x5a646a);
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= count; i++) {
      const z = -1450 + (j / rows) * 2900,
        x = -1480 + (i / count) * 1380,
        y = terrainHeight(x, z);
      points.push(x, y, z);
      tint
        .copy(grass)
        .lerp(rock, 0.25 + 0.24 * Math.sin(x * 0.023 + z * 0.012))
        .multiplyScalar(0.75 + 0.15 * Math.sin(x * 0.039) * Math.cos(z * 0.041));
      colors.push(tint.r, tint.g, tint.b);
      if (i < count && j < rows) {
        const n = j * (count + 1) + i;
        index.push(n, n + count + 1, n + 1, n + 1, n + count + 1, n + count + 2);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function ridgeline(compact: boolean) {
  const nx = compact ? 54 : 86,
    nz = compact ? 20 : 32,
    points: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const base = new Color(0x47586d),
    stone = new Color(0x6b7480);
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = -2480 + (4960 * i) / nx,
        z = -2830 + (1510 * j) / nz;
      const spine = -2100 + 150 * Math.sin(x * 0.0022) + 105 * Math.cos(x * 0.0051);
      const ridge = Math.exp(-Math.pow((z - spine) / 360, 2));
      const profile =
        115 +
        260 * Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(x * 0.0038 + 0.8)), 2.0) +
        180 * Math.pow(Math.max(0, Math.cos(x * 0.0067 - 0.6)), 3);
      // The foothills taper into the lake; layered sloping terrain, not an upright curtain.
      const detail =
        (24 * Math.sin(x * 0.015 + z * 0.009) + 16 * Math.sin(x * 0.035 - z * 0.013)) * ridge;
      const y = -3 + ridge * profile * (0.82 + 0.18 * Math.sin(z * 0.019 + x * 0.005)) + detail;
      points.push(x, y, z);
      const tone = base
        .clone()
        .lerp(stone, 0.13 + 0.21 * Math.max(0, Math.sin(x * 0.012 + z * 0.006)))
        .multiplyScalar(0.76 + 0.15 * Math.cos(x * 0.023 + z * 0.021));
      colors.push(tone.r, tone.g, tone.b);
      if (i < nx && j < nz) {
        const a = j * (nx + 1) + i;
        indices.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function createSmaugEnvironment(compact: boolean) {
  const root = new Group();
  root.name = 'Long Lake water, moonlit western shore and distant hills';
  const skyG = new SphereGeometry(5400, 28, 16),
    skyM = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, ash: { value: 0 } },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    });
  const sky = new Mesh(skyG, skyM);
  sky.frustumCulled = false;
  root.add(sky);
  const waterG = new PlaneGeometry(3200, 3600, compact ? 78 : 110, compact ? 86 : 124);
  waterG.rotateX(-Math.PI / 2);
  const waterM = new ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      wake: { value: 0 },
      phase: { value: 0 },
      heat: { value: new Float32Array(7) },
      sources: { value: FIRE_SITES.map(([x, z]) => new Vector2(x, z)) },
    },
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
  });
  const water = new Mesh(waterG, waterM);
  root.add(water);
  const groundG = terrain(compact),
    ridgeG = ridgeline(compact),
    landM = new MeshStandardMaterial({ vertexColors: true, roughness: 0.98, side: DoubleSide });
  const land = new Mesh(groundG, landM),
    distant = new Mesh(ridgeG, landM);
  root.add(land, distant);
  const rng = random(714),
    treeG = new ConeGeometry(1, 1, 5),
    treeM = new MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const trees = new InstancedMesh(treeG, treeM, compact ? 240 : 480),
    o = new Object3D();
  trees.frustumCulled = false;
  for (let i = 0; i < trees.count; i++) {
    const z = -1250 + rng() * 2500,
      x = -300 - rng() * 770;
    const h = 8 + rng() * 14;
    // Sparse grass and trees by shore; dense stands up the hillside.
    o.position.set(x, terrainHeight(x, z) + h * 0.45, z);
    o.scale.set(h * 0.23, h, h * 0.23);
    o.rotation.y = rng() * 6.28;
    o.updateMatrix();
    trees.setMatrixAt(i, o.matrix);
    trees.setColorAt(i, new Color(0x334b43).multiplyScalar(0.75 + rng() * 0.4));
  }
  root.add(trees);
  const hemisphere = new HemisphereLight(0xb9d4fe, 0x514033, 1.65),
    moon = new DirectionalLight(0xbccfed, 2.25);
  moon.position.set(-260, 230, -450);
  root.add(hemisphere, moon);
  const rim = new DirectionalLight(0x8299b6, 0.65);
  rim.position.set(350, 130, 400);
  root.add(rim);
  function update(phase: number, time: number) {
    const state = disasterState(phase);
    skyM.uniforms['clock'].value = time;
    skyM.uniforms['ash'].value = ease(0.32, 0.5, phase) * (1 - ease(0.64, 0.8, phase));
    waterM.uniforms['clock'].value = time;
    waterM.uniforms['phase'].value = phase;
    waterM.uniforms['wake'].value = state.wake;
    waterM.uniforms['heat'].value.set(state.burning);
    // Keep intact silhouettes legible and the final wreck moonlit, rather than crushing shadows.
    moon.intensity = 2.25 - 0.45 * ease(0.37, 0.53, phase) + 0.25 * ease(0.65, 0.8, phase);
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      for (const g of [skyG, waterG, groundG, ridgeG, treeG]) g.dispose();
      for (const m of [skyM, waterM, landM, treeM]) m.dispose();
      trees.dispose();
      root.clear();
    },
  };
}
export { terrainHeight };
