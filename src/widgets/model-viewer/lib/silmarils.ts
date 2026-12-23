import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

/**
 * The three Silmarils in decimetres. The book likens them to diamonds that burn from within with
 * the mingled light of the Two Trees. It gives no cut and no size, so both are ours.
 */
const SIDES = 12;
type Ring = readonly [radius: number, height: number, shift: number];
interface Shape {
  sides: number;
  rings: readonly Ring[];
  top: number;
  foot: number;
}
const DROP: Shape = {
  sides: SIDES,
  rings: [
    [0.42, 0.7, 0],
    [0.8, 0.44, 0.5],
    [1, 0.06, 0],
    [0.93, -0.16, 0.5],
    [0.58, -0.62, 0],
  ],
  top: 0.86,
  foot: -1.02,
};
/** A ball of many small facets. */
const GLOBE: Shape = {
  sides: 26,
  rings: Array.from({ length: 13 }, (_, i): Ring => {
    const lift = Math.PI * (0.5 - (i + 1) / 14);
    return [Math.cos(lift), Math.sin(lift), (i % 2) / 2];
  }),
  top: 1,
  foot: -1,
};

/** A round cut without a flat table: rings of facets between two points, every facet on its own. */
function cutStone(radius: number, turn: number, shape: Shape): BufferGeometry {
  const { sides, rings } = shape;
  const point = ([r, h, shift]: Ring, i: number) => {
    const angle = ((i + shift) / sides) * Math.PI * 2 + turn;
    return new Vector3(Math.cos(angle) * r, h, -Math.sin(angle) * r).multiplyScalar(radius);
  };
  const top = new Vector3(0, shape.top * radius, 0);
  const foot = new Vector3(0, shape.foot * radius, 0);
  const last = rings[rings.length - 1];
  const faces: Vector3[] = [];
  for (let i = 0; i < sides; i++) {
    faces.push(point(rings[0], i), point(rings[0], i + 1), top);
    faces.push(point(last, i + 1), point(last, i), foot);
    for (let k = 0; k + 1 < rings.length; k++) {
      const [upper, lower] = [rings[k], rings[k + 1]];
      // Neighbouring rings are half a step apart, so triangles fill the belt between them.
      const ahead = lower[2] > upper[2] ? 0 : 1;
      faces.push(point(upper, i), point(lower, i + ahead), point(upper, i + 1));
      faces.push(point(lower, i), point(lower, i + 1), point(upper, i + 1 - ahead));
    }
  }
  const geometry = new BufferGeometry().setFromPoints(faces);
  geometry.computeVertexNormals();
  geometry.setAttribute(
    'facet',
    new Float32BufferAttribute(
      faces.map((_, i) => Math.floor(i / 3)),
      1,
    ),
  );
  return geometry;
}

const VERTEX = /* glsl */ `
attribute float facet;
varying vec3 vSpot;
varying vec3 vEye;
varying vec3 vFace;
varying vec3 vWorld;
varying float vFacet;
void main(){
  vSpot=position;
  vFace=normal;
  vFacet=facet;
  vec4 world=modelMatrix*vec4(position,1.);
  vWorld=mat3(modelMatrix)*normal;
  vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;

/** Light bends into the stone, bounces off the far facets and gathers the fire of its heart. */
const FRAGMENT = /* glsl */ `
uniform float size;
uniform vec3 silver;
uniform vec3 gold;
uniform float rainbow;
varying vec3 vSpot;
varying vec3 vEye;
varying vec3 vFace;
varying vec3 vWorld;
varying float vFacet;
float noise(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
/** The far wall is cut too: the direction snaps to the facet that it meets. */
vec3 facetOf(vec3 d){
  float around=floor(atan(d.z,d.x)*1.9099+.5)/1.9099;
  float up=floor(d.y*3.+.5)/3.;
  return normalize(vec3(cos(around)*sqrt(max(0.,1.-up*up)),up,sin(around)*sqrt(max(0.,1.-up*up))));
}
float fire(vec3 spot,vec3 way,out float side){
  float sum=0.;side=0.;
  for(int i=0;i<3;i++){
    float along=-dot(spot,way);
    float near=length(spot+way*max(0.,along));
    float hot=exp(-near*near*16.);
    sum+=hot*(i==0?.75:1.15-.25*float(i));
    side+=hot*dot(way,vec3(.6,.3,.74));
    // Go on to the surface of a ball and bounce there.
    float reach=along+sqrt(max(0.,along*along-dot(spot,spot)+1.));
    spot+=way*reach;
    way=reflect(way,-facetOf(spot));
  }
  return sum;
}
void main(){
  vec3 spot=vSpot/size;
  vec3 look=normalize(vSpot-vEye);
  vec3 face=normalize(vFace);
  if(dot(look,face)>0.)discard;
  float edge=pow(1.+dot(look,face),4.);
  vec3 light=vec3(0.);
  float side;
  // Colours part a little on the way in.
  float r=fire(spot,refract(look,face,1./2.36),side);
  float g=fire(spot,refract(look,face,1./2.42),side);
  float b=fire(spot,refract(look,face,1./2.5),side);
  vec3 tone=mix(silver,gold,smoothstep(-.5,.5,side+.35*(noise(vec3(vFacet))-.5)));
  // Soft windows of a dark hall in the polish.
  vec3 back=reflect(look,face);
  float pane=smoothstep(.72,.8,dot(back,normalize(vec3(-.5,.7,.5))))+.6*smoothstep(.86,.9,dot(back,normalize(vec3(.8,.2,.5))));
  // White light may part into the colours of the rainbow, facet by facet.
  tone*=mix(vec3(1.),.62+.62*cos(6.283*(noise(vec3(vFacet+7.))+side+vec3(0.,.33,.67))),rainbow);
  light=vec3(r,g,b)*tone;
  light=light*light*.42+light*.2+tone*.05+vec3(.9,.95,1.)*(edge*.5+pane*(.22+edge));
  // Few facets flash at a time.
  float flash=pow(max(0.,dot(normalize(vWorld),normalize(vec3(.25,.45,1.)))),90.);
  light+=mix(silver,gold,noise(vec3(vFacet+3.)))*flash*1.8;
  gl_FragColor=vec4(light,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const HALO = /* glsl */ `
uniform vec3 tone;
varying vec3 vNormalView;
varying vec3 vSight;
void main(){
  float middle=max(0.,dot(normalize(vNormalView),normalize(vSight)));
  float glow=pow(middle,3.)*.3+pow(middle,9.)*.55;
  gl_FragColor=vec4(tone*glow,glow);
}`;
const HALO_VERTEX = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vSight;
void main(){
  vec4 spot=modelViewMatrix*vec4(position,1.);
  vNormalView=normalMatrix*normal;
  vSight=-spot.xyz;
  gl_Position=projectionMatrix*spot;
}`;

interface Cut {
  size: number;
  /** The two lights that mingle in the stone. */
  tones: readonly [Color, Color];
  turn?: number;
  /** Share of white light that parts into colours. */
  rainbow?: number;
  /** A ball of small facets in place of the round cut. */
  globe?: boolean;
}
/** A cut stone that burns from within. */
export function cutGem({ size, tones, turn = 0, rainbow = 0, globe = false }: Cut): Mesh {
  return new Mesh(
    cutStone(size, turn, globe ? GLOBE : DROP),
    new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        size: { value: size },
        silver: { value: tones[0] },
        gold: { value: tones[1] },
        rainbow: { value: rainbow },
      },
    }),
  );
}
/** Light that stands in the air round a source. */
export function haloOf(radius: number, tone: Color): Mesh {
  return new Mesh(
    new SphereGeometry(radius, 48, 32),
    new ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO,
      uniforms: { tone: { value: tone } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
}

export const SILVER_LIGHT = new Color(0.72, 0.86, 1);
export const GOLD_LIGHT = new Color(1, 0.72, 0.3);

export function buildSilmarils(): Group {
  const group = new Group();
  // Each stone leans towards another share of the two lights.
  const stones = [
    { at: [0, 1.4, 0.1], size: 0.92, turn: 0.1, tilt: 0.12, mix: 0.45 },
    { at: [-1.35, -0.9, 0.25], size: 0.86, turn: 0.5, tilt: 0.24, mix: 0.2 },
    { at: [1.35, -0.9, -0.1], size: 0.88, turn: 0.9, tilt: -0.2, mix: 0.75 },
  ] as const;
  for (const { at, size, turn, tilt, mix } of stones) {
    const stone = cutGem({ size, turn, tones: [SILVER_LIGHT, GOLD_LIGHT] });
    const halo = haloOf(size * 2.6, SILVER_LIGHT.clone().lerp(GOLD_LIGHT, mix));
    for (const mesh of [stone, halo]) mesh.position.set(at[0], at[1], at[2]);
    stone.rotation.z = tilt;
    group.add(stone, halo);
  }
  return group;
}
