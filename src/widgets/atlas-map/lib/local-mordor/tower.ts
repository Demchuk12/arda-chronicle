import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DataTexture,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Vector3,
  Uint8BufferAttribute,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chance } from '@shared/lib';
import { createCinematicSurfaceTexture } from '../cinematic-surface';
import { chipRunout, runoutAt, type GroundPoint, type MasonryContact } from './contact';

type XYZ = readonly [number, number, number];
type Stone = readonly [number, number, number];
type XY = readonly [number, number];

const TAU = Math.PI * 2;
const BASALT: Stone = [0.117, 0.122, 0.13];
const BLACKSTONE: Stone = [0.074, 0.079, 0.088];
const MOLDING: Stone = [0.152, 0.149, 0.146];
const ROCK: Stone = [0.082, 0.081, 0.079];
const IRON: Stone = [0.05, 0.056, 0.065];
const VOID: Stone = [0.007, 0.006, 0.007];
const EMBER: Stone = [0.15, 0.031, 0.008];

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function polar(x: number, z: number, r: number, a: number): XY {
  return [x + r * Math.cos(a), z + r * Math.sin(a)];
}

function box(at: XYZ, width: number, height: number, depth: number, turn = 0) {
  return new BoxGeometry(width, height, depth).rotateY(turn).translate(...at);
}

function shaft(at: XY, low: number, high: number, r0: number, r1: number, sides = 8) {
  return new CylinderGeometry(r1, r0, high - low, sides).translate(at[0], (low + high) / 2, at[1]);
}

function beam(a: XYZ, b: XYZ, width: number, depth: number) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const axis = end.clone().sub(start);
  const rotation = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    axis.clone().normalize(),
  );
  return new BoxGeometry(width, axis.length(), depth)
    .applyQuaternion(rotation)
    .translate(...start.lerp(end, 0.5).toArray());
}

/** A thick polygonal wall, with actual inner surface, top walkway and fracture faces. */
function wall(centre: XY, a: XY, b: XY, low: number, high: number, inner: number, batter = 1.035) {
  const pt = (p: XY, t: number, y: number) => [
    centre[0] + (p[0] - centre[0]) * t,
    y,
    centre[1] + (p[1] - centre[1]) * t,
  ];
  const verts = [
    pt(a, batter, low),
    pt(b, batter, low),
    pt(a, inner, low),
    pt(b, inner, low),
    pt(a, 1, high),
    pt(b, 1, high),
    pt(a, inner, high),
    pt(b, inner, high),
  ];
  const indices = [
    0, 5, 1, 0, 4, 5, 2, 7, 6, 2, 3, 7, 0, 6, 4, 0, 2, 6, 1, 7, 3, 1, 5, 7, 4, 7, 5, 4, 6, 7, 0, 3,
    2, 0, 1, 3,
  ];
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      indices.flatMap((i) => verts[i]),
      3,
    ),
  );
  g.computeVertexNormals();
  return g;
}

/** A slate-dark PBR material. Inset slits have individually timed, warm emissive cores. */
function stoneMaterial(phase: { value: number }, clock: { value: number }, detail: DataTexture) {
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.045,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms['collapsePhase'] = phase;
    shader.uniforms['sceneClock'] = clock;
    shader.uniforms['masonryDetail'] = { value: detail };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 furnace;
        attribute vec3 stoneAtlas;
        attribute float masonryKind;
        varying float vMasonryKind;
        varying vec2 vFurnace;
        varying vec3 vMasonry;
        varying vec3 vFace;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFurnace=furnace;
        vMasonry=stoneAtlas;
        vMasonryKind=masonryKind;
        vFace=normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float collapsePhase;
        uniform float sceneClock;
        uniform sampler2D masonryDetail;
        varying float vMasonryKind;
        varying vec2 vFurnace;
        varying vec3 vMasonry;
        varying vec3 vFace;
        float grain(vec3 p){
          return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453);
        }
        // Sample the *unbroken* coordinates so pores, weathering and joints
        // retain continuity across rigid pieces instead of sliding as they fall.
        vec4 stoneSample(vec3 p,vec3 n){
          vec3 w=pow(abs(normalize(n)),vec3(4.)); w/=max(.001,w.x+w.y+w.z);
          return texture2D(masonryDetail,p.zy)*w.x+
            texture2D(masonryDetail,p.xz)*w.y+texture2D(masonryDetail,p.xy)*w.z;
        }
        vec3 masonryNormal(vec3 p,vec3 n,float h){
          vec3 px=dFdx(p),py=dFdy(p),r1=cross(py,n),r2=cross(n,px);
          float det=dot(px,r1);
          vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)/max(abs(det),.00001);
          return normalize(n-g/max(1.,length(g)*4.0));
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // The original unfractured stone coordinates stay attached to each
        // rigid piece. Staggered ashlar joints do not slide through the tower
        // or restart at each fractured section when the piece rotates.
        vec3 n=abs(normalize(vFace));
        float along=mix(vMasonry.x,vMasonry.z,smoothstep(.24,.76,n.x));
        float height=mix(vMasonry.y,vMasonry.z,smoothstep(.63,.93,n.y));
        float row=floor(height/3.15);
        vec2 grid=vec2(along/6.15+mod(row,2.)*.5,height/3.15);
        vec2 cell=floor(grid);
        vec2 dist=min(fract(grid),1.-fract(grid));
        vec2 aa=fwidth(grid);
        float seamX=(1.-smoothstep(.024,.069+aa.x,dist.x))*(1.-smoothstep(.18,.57,aa.x));
        float seamY=(1.-smoothstep(.025,.074+aa.y,dist.y))*(1.-smoothstep(.16,.54,aa.y));
        float kind=floor(vMasonryKind+.5);
        // Iron lattice and rough bedrock are not courses of cut ashlar.
        float ashlar=1.-step(.5,kind);
        float iron=1.-step(.5,abs(kind-2.));
        float aperture=step(2.5,kind);
        float mortar=max(seamX*.75,seamY)*ashlar;
        float block=grain(vec3(cell,row*.23));
        vec4 detail=stoneSample(vMasonry/6.9,n);
        vec4 weather=stoneSample(vMasonry/24.0+vec3(.17,.43,.71),n);
        float coarse=weather.r,fine=detail.r;
        float damp=texture2D(masonryDetail,vec2(along/19.4,height/47.)).b;
        float worn=.95+.26*(coarse-.5)+.16*(fine-.5)+.14*(block-.5)*ashlar-.09*(damp-.5);
        // Just before a masonry section releases, newly exposed narrow
        // cracks darken instead of pretending the stone is molten.
        float strain=smoothstep(vFurnace.y-.055,vFurnace.y-.014,collapsePhase)*
            (1.-smoothstep(vFurnace.y+.04,vFurnace.y+.13,collapsePhase));
        float cut=abs(sin(along*.37+height*.21+coarse*.91));
        float fissure=(1.-smoothstep(.012,.075,cut))*strain*(1.-smoothstep(.11,.56,fwidth(cut)))*ashlar;
        float stoneTint=worn*(1.-.39*mortar)*(1.-.34*fissure);
        vec3 stoneColour=vec3(stoneTint)*mix(vec3(.87,.91,1.05),vec3(1.12,1.04,.9),weather.b);
        float oxide=smoothstep(.54,.84,.65*weather.b+.35*detail.b);
        vec3 ironColour=mix(vec3(.91,.94,1.02),vec3(1.18,.84,.69),oxide)*(.87+.22*detail.r);
        vec3 materialColour=mix(stoneColour,ironColour,iron);
        diffuseColor.rgb*=mix(materialColour,vec3(1.),aperture);
        float stoneRelief=.21*(coarse-.5)+.09*(fine-.5)-.15*mortar-.11*fissure;
        float relief=mix(stoneRelief,.048*(detail.r-.5),iron)*(1.-aperture);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor=mix(clamp(.73+.23*detail.r+.16*mortar,.70,.99),.38+.29*oxide,iron);
        roughnessFactor=mix(roughnessFactor,.94,aperture);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor=mix(.02,.58-.18*oxide,iron)*(1.-aperture);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal=masonryNormal(-vViewPosition,normal,relief);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float alive=1.-smoothstep(vFurnace.y-.045,vFurnace.y+.06,collapsePhase);
        float flicker=.88+.12*sin(sceneClock*9.+vFurnace.x*31.);
        totalEmissiveRadiance+=vec3(1.42,.31,.046)*vFurnace.x*alive*flicker;`,
      );
  };
  material.customProgramCacheKey = () => 'arda-local-masonry-v3';
  return material;
}

class Masonry {
  private parts: BufferGeometry[] = [];
  constructor(
    private readonly release: number,
    private readonly random: () => number,
    private readonly compact: boolean,
  ) {}

  add(g: BufferGeometry, color: Stone, glow = 0) {
    const original = g;
    if (g.index) g = g.toNonIndexed();
    if (g !== original) original.dispose();
    g.deleteAttribute('uv');
    const n = g.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    const emit = new Float32Array(n * 2);
    const shade = 0.88 + this.random() * 0.24;
    for (let i = 0; i < n; i++) {
      colors.set(
        color.map((channel) => channel * shade),
        i * 3,
      );
      emit[i * 2] = glow;
      emit[i * 2 + 1] = this.release;
    }
    const unbroken = new Float32Array(g.getAttribute('position').array);
    g.setAttribute('stoneAtlas', new Float32BufferAttribute(unbroken, 3));
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.setAttribute('furnace', new Float32BufferAttribute(emit, 2));
    const kind =
      color === ROCK ? 1 : color === IRON ? 2 : color === VOID || color === EMBER ? 3 : 0;
    g.setAttribute('masonryKind', new Uint8BufferAttribute(new Uint8Array(n).fill(kind), 1));
    this.parts.push(g);
  }

  finish(pivot: Vector3) {
    const out = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts = [];
    out.translate(-pivot.x, -pivot.y, -pivot.z);
    out.computeBoundingBox();
    out.computeBoundingSphere();
    return out;
  }

  /** A framed slit, following the outward normal of a wall or polygonal shaft. */
  slit(x: number, y: number, z: number, outward: XY, w: number, h: number, hot: boolean) {
    const turn = Math.atan2(outward[0], outward[1]);
    // A dark negative space rimmed with actual small projecting stone jambs.
    this.add(box([x, y, z], w * 1.22, h * 1.16, 0.4, turn), VOID);
    if (hot) {
      const plane = new PlaneGeometry(w * 0.63, h * 0.73)
        .rotateY(turn)
        .translate(x + outward[0] * 0.235, y, z + outward[1] * 0.235);
      this.add(plane, EMBER, 0.28 + this.random() * 0.65);
    }
    const along: XY = [outward[1], -outward[0]];
    for (const d of [-1, 1]) {
      if (!this.compact)
        this.add(
          box([x + along[0] * w * 0.7, y, z + along[1] * w * 0.7], 0.35, h * 1.15, 0.72, turn),
          BLACKSTONE,
        );
      this.add(box([x, y + d * h * 0.59, z], w * 1.58, 0.38, 0.85, turn), MOLDING);
    }
  }
}

interface Falling {
  mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  origin: Vector3;
  axis: Vector3;
  direction: Vector3;
  release: number;
  flight: number;
  angle: number;
  reach: number;
  landingY: number;
  seed: number;
}
interface StoneChip {
  origin: Vector3;
  direction: Vector3;
  axis: Vector3;
  start: number;
  duration: number;
  reach: number;
  spin: number;
  scale: Vector3;
  landing: number;
  runout: readonly GroundPoint[];
  rolling: number;
  settledY: number;
  color: Color;
}

function minYAfterRotation(bounds: Box3, axis: Vector3, angle: number) {
  const rotation = new Quaternion().setFromAxisAngle(axis, angle);
  let min = Infinity;
  const p = new Vector3();
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        min = Math.min(min, p.set(x, y, z).applyQuaternion(rotation).y);
      }
    }
  }
  return min;
}

/**
 * An original, compressed local-scale reconstruction inspired by the project's
 * Barad-dûr city model and Tolkien, ROTK VI.3 and FOTR II.10. Offset terraces,
 * innumerable black battlements, iron bridges and pinnacles form a massive
 * skyline; exact dimensions, ground plan and fracture paths are invented.
 * No film Eye or adaptation assets. Y-up; the summit of the natural spur is 0.
 */
export function createMordorTower(
  compact: boolean,
  groundHeight: (x: number, z: number) => number = () => 0,
): {
  root: Group;
  /** Authored fracture events; dust is generated from these same contacts. */
  contacts: readonly MasonryContact[];
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Barad-dûr reconstruction';
  const rng = chance(3019);
  const phase = { value: 0 };
  const clock = { value: 0 };
  const detail = createCinematicSurfaceTexture();
  const material = stoneMaterial(phase, clock, detail);
  const pieces: Falling[] = [];
  const geometries: BufferGeometry[] = [];

  function fragment(at: XYZ, variation: number, build: (m: Masonry) => void, fixed = false) {
    const height = Math.max(0, at[1]);
    const radial = Math.atan2(at[2], at[0]) + (rng() - 0.5) * 0.7;
    const release = fixed
      ? 2
      : 0.555 -
        Math.min(height / 420, 1) * 0.195 +
        0.022 * (1 + Math.cos(radial)) +
        variation +
        rng() * 0.021;
    const m = new Masonry(release, rng, compact);
    build(m);
    const origin = new Vector3(...at);
    const geometry = m.finish(origin);
    geometries.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(origin);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    if (fixed) return;
    const direction = new Vector3(Math.cos(radial), 0, Math.sin(radial));
    const axis = new Vector3(direction.z, 0, -direction.x);
    const angle = (0.85 + rng() * 0.75) * (rng() < 0.16 ? -1 : 1);
    const flight = 0.08 + 0.11 * Math.sqrt(height / 420) + rng() * 0.025;
    // Major sections remain near the base; tiny chips scatter farther.
    const reach = 9 + Math.min(42, height * 0.12) * (0.55 + rng() * 0.65);
    const landX = origin.x + direction.x * reach;
    const landZ = origin.z + direction.z * reach;
    const landingY =
      groundHeight(landX, landZ) -
      minYAfterRotation(geometry.boundingBox!, axis, angle) +
      0.45 +
      rng() * 1.8;
    pieces.push({
      mesh,
      origin,
      axis,
      direction,
      release,
      flight,
      angle,
      reach,
      landingY,
      seed: rng() * TAU,
    });
  }

  // The initial stone footing extends slightly below the natural summit.
  // It remains as a low irregular scar after the massive upper walls collapse.
  fragment(
    [0, 0, 0],
    0,
    (m) => {
      const rings = 36;
      const outline = Array.from({ length: rings }, (_, k) => {
        const a = (TAU * k) / rings;
        const edge = 1 + 0.042 * Math.sin(a * 7) + 0.027 * Math.cos(a * 13);
        return [86 * Math.cos(a) * edge, 68 * Math.sin(a) * edge] as XY;
      });
      for (let k = 0; k < rings; k++) {
        m.add(wall([0, 0], outline[k], outline[(k + 1) % rings], -9, 5.5, 0.48, 1.04), ROCK);
      }
      m.add(shaft([0, 0], -7, 5.0, 57, 57, 32).scale(1, 1, 0.77), ROCK);
    },
    true,
  );

  // Height, width and offset of five battered, outward-buttressed terraces.
  const tiers = [
    [0, 0, 81, 63, 4, 54, compact ? 12 : 16],
    [8, -1, 66, 49, 50, 113, compact ? 11 : 14],
    [17, -3, 50, 37, 109, 178, compact ? 10 : 13],
    [25, -5, 37, 28, 174, 236, compact ? 9 : 11],
    [33, -7, 26, 21, 231, 286, compact ? 8 : 10],
  ] as const;
  for (const [level, [cx, cz, rx, rz, low, high, sides]] of tiers.entries()) {
    const corners = Array.from({ length: sides }, (_, k) => {
      const a = (TAU * k) / sides + level * 0.115;
      const rock = 1 + 0.034 * Math.sin(k * 2.37 + level) + 0.022 * Math.cos(k * 5.1);
      return [cx + rx * Math.cos(a) * rock, cz + rz * Math.sin(a) * rock] as XY;
    });
    for (let k = 0; k < sides; k++) {
      const a = corners[k];
      const b = corners[(k + 1) % sides];
      const mx = (a[0] + b[0]) / 2;
      const mz = (a[1] + b[1]) / 2;
      const along = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize();
      const outward = new Vector3(along.z, 0, -along.x);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const turn = -Math.atan2(along.z, along.x);
      const ratio = level === 4 ? 0.48 : 0.7;
      fragment([mx, (low + high) / 2, mz], level === 0 ? 0.023 : 0, (m) => {
        m.add(wall([cx, cz], a, b, low, high, ratio), BASALT);
        // Tapering ribs support each battered face, with a deep machicolated cornice.
        for (const t of [0.18, 0.5, 0.82]) {
          const x = a[0] + (b[0] - a[0]) * t + outward.x * 1.8;
          const z = a[1] + (b[1] - a[1]) * t + outward.z * 1.8;
          m.add(box([x, (low + high) / 2, z], 1.8, high - low - 3, 3.3, turn), BLACKSTONE);
          m.add(box([x, high - 2.5, z], 2.6, 3.2, 3.9, turn), MOLDING);
        }
        for (const y of [
          low + 3.2,
          low + (high - low) * 0.38,
          low + (high - low) * 0.7,
          high - 1.8,
        ]) {
          m.add(
            box([mx + outward.x * 1.25, y, mz + outward.z * 1.25], length + 0.6, 1.35, 2.5, turn),
            MOLDING,
          );
        }
        m.add(
          box([mx + outward.x * 1.1, high + 1, mz + outward.z * 1.1], length + 0.6, 2.2, 2.4, turn),
          BLACKSTONE,
        );
        const merlons = Math.max(3, Math.floor(length / (compact ? 6.2 : 4.0)));
        for (let j = 0; j < merlons; j++) {
          const t = (j + 0.5) / merlons;
          const x = a[0] + (b[0] - a[0]) * t;
          const z = a[1] + (b[1] - a[1]) * t;
          m.add(box([x, high + 3.3, z], (length / merlons) * 0.56, 4.8, 2.2, turn), BLACKSTONE);
          if (j % 2 === 0) {
            m.add(
              shaft(
                [x + outward.x * 0.5, z + outward.z * 0.5],
                high + 5.1,
                high + 8.1,
                0.73,
                0.03,
                5,
              ),
              IRON,
            );
          }
        }
        const rows = compact ? 3 : 5;
        const bays = Math.max(3, Math.floor(length / (compact ? 7.0 : 4.6)));
        for (let r = 0; r < rows; r++) {
          const elevation = low + (high - low) * (0.22 + (0.6 * r) / (rows - 1));
          const batter = 1.035 - 0.035 * ((elevation - low) / (high - low));
          for (let j = 0; j < bays; j++) {
            if (rng() < 0.13) continue;
            const t = (j + 0.5) / bays;
            const x = cx + (a[0] + (b[0] - a[0]) * t - cx) * batter + outward.x * 0.28;
            const z = cz + (a[1] + (b[1] - a[1]) * t - cz) * batter + outward.z * 0.28;
            m.slit(x, elevation, z, [outward.x, outward.z], 1.25, 4.3 + level * 0.35, rng() < 0.27);
          }
        }
        // Tall polygonal bastions punctuate the terraces, with flared heads.
        const r = 3.7 - level * 0.32;
        m.add(shaft(a, low + 1, high + 2, r * 1.17, r * 0.88, 7), BLACKSTONE);
        m.add(shaft(a, high + 1, high + 5.5, r * 0.88, r * 1.24, 8), MOLDING);
        m.add(shaft(a, high + 5.4, high + 12 + (k % 3) * 1.9, r * 0.79, 0.07, 6), IRON);
        // Service buildings on the upper walkway provide human scale.
        if (level < 4 && k % 2 === 0) {
          const x = cx + (mx - cx) * 0.84;
          const z = cz + (mz - cz) * 0.84;
          const h = 5.5 + rng() * 4;
          m.add(box([x, high + h / 2, z], 8.1, h, 5.4, turn), BLACKSTONE);
          m.add(box([x, high + h + 0.7, z], 9, 1.4, 6.2, turn), MOLDING);
        }
      });
    }
  }

  // Lesser peaks rise independently from the underlying terraces. Their
  // separate storeys retain all attached relief and windows during failure.
  const peaks = [
    [-62, -30, 11.2, 4, 185],
    [-55, 40, 10.2, 4, 165],
    [-25, -53, 13.1, 4, 226],
    [-21, 36, 11.6, 41, 263],
    [55, -34, 11.5, 4, 207],
    [69, 4, 9.4, 4, 176],
    [49, 39, 12.0, 4, 238],
    [12, 53, 10.1, 4, 193],
    [29, -34, 10.3, 136, 318],
    [55, 4, 10.2, 136, 337],
  ] as const;

  function rise(x: number, z: number, r: number, foot: number, top: number, keep = false) {
    const sections = keep ? 4 : compact ? 3 : 4;
    const sides = keep ? 10 : 8;
    for (let k = 0; k < sections; k++) {
      const low = foot + ((top - foot) * k) / sections;
      const high = foot + ((top - foot) * (k + 1)) / sections;
      const r0 = r * (1 - (0.36 * k) / sections);
      const r1 = r * (1 - (0.36 * (k + 1)) / sections);
      fragment([x, (low + high) / 2, z], keep ? -0.012 : 0.009, (m) => {
        m.add(shaft([x, z], low, high + 0.17, r0, r1, sides), BASALT);
        m.add(shaft([x, z], high - 1.8, high + 0.9, r1 * 1.04, r1 * 1.13, sides), MOLDING);
        const ribs = keep ? 8 : 5;
        for (let j = 0; j < ribs; j++) {
          const a = (TAU * j) / ribs + 0.12;
          const p = polar(x, z, (r0 + r1) * 0.48, a);
          m.add(
            shaft(p, low, high + 0.8, r * (keep ? 0.22 : 0.15), r * (keep ? 0.15 : 0.1), 5),
            BLACKSTONE,
          );
          if (k === sections - 1) {
            m.add(shaft(p, high, high + 7 + (j % 2) * 3, r * 0.14, 0.025, 6), IRON);
          }
        }
        const rows = compact ? 3 : 5;
        for (let row = 0; row < rows; row++) {
          const t = 0.16 + (0.67 * row) / (rows - 1);
          const y = low + (high - low) * t;
          const radius = (r0 + (r1 - r0) * t) * Math.cos(Math.PI / sides) + 0.3;
          for (let j = 0; j < sides; j++) {
            const a = (TAU * (j + 0.5)) / sides;
            const p = polar(x, z, radius, a);
            m.slit(
              p[0],
              y,
              p[1],
              [Math.cos(a), Math.sin(a)],
              keep ? 2.1 : 1.3,
              keep ? 6.6 : 4.8,
              rng() < 0.3,
            );
          }
        }
      });
    }
    // Distinct iron battlements and tapered pinnacles, never a film Eye.
    fragment([x, top + 5, z], -0.03, (m) => {
      m.add(shaft([x, z], top - 1, top + 3.2, r * 0.65, r * 0.9, sides), MOLDING);
      m.add(shaft([x, z], top + 3.1, top + 6.2, r * 0.9, r * 0.74, sides), BLACKSTONE);
      for (let j = 0; j < sides; j++) {
        const a = (TAU * j) / sides + 0.1;
        const p = polar(x, z, r * 0.76, a);
        m.add(shaft(p, top + 5, top + (keep ? 23 : 12) + 2.2 * (j % 2), r * 0.15, 0.05, 6), IRON);
        if (keep) {
          // Cruel blades of varying heights sweep round the topmost chamber.
          const outer = polar(x, z, r * 0.98, a);
          m.add(shaft(outer, top - 11, top + 17 + 3 * (j % 3), r * 0.19, 0.04, 5), BLACKSTONE);
        }
      }
      if (!keep) m.add(shaft([x, z], top + 5.5, top + 17.5, r * 0.28, 0.035, 7), IRON);
      else {
        m.add(shaft([x, z], top + 5, top + 16, r * 0.49, r * 0.31, 9), BLACKSTONE);
        // A single narrow, dark high window, not an external burning symbol.
        m.slit(x, top + 10, z + r * 0.44, [0, 1], 3.1, 6.7, true);
      }
    });
  }
  for (const [i, p] of peaks.entries()) {
    if (!compact || ![1, 5, 7].includes(i)) rise(p[0], p[1], p[2], p[3], p[4]);
  }
  rise(33, -7, 17, 278, 394, true);

  // Elevated bridges, subdivided in two at their weak span. Iron railings and
  // struts are attached to each segment so they travel with the masonry.
  const bridges: readonly (readonly [number, number, number])[] = [
    [0, 2, 132],
    [2, 3, 170],
    [3, 8, 236],
    [4, 9, 170],
    [6, 9, 193],
    [8, 9, 275],
  ];
  for (const [ai, bi, y] of bridges) {
    const a = peaks[ai];
    const b = peaks[bi];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    const turn = -Math.atan2(dz, dx);
    const normal = new Vector3(dz, 0, -dx).normalize();
    for (const t of [0.25, 0.75]) {
      const x = a[0] + dx * t;
      const z = a[1] + dz * t;
      fragment([x, y, z], -0.006, (m) => {
        m.add(box([x, y, z], length * 0.51, 3.0, 4.3, turn), BLACKSTONE);
        for (const side of [-1, 1]) {
          m.add(
            box(
              [x + normal.x * side * 2.2, y + 2.1, z + normal.z * side * 2.2],
              length * 0.51,
              2.3,
              0.7,
              turn,
            ),
            IRON,
          );
        }
        m.add(box([x, y - 4.2, z], length * 0.36, 6.4, 2.6, turn), BASALT);
      });
    }
  }

  // The steel gate faces the western approach. Massive jambs and a dark
  // portcullis recess are distinct from the repeated tiny window scale.
  fragment([-79, 12, 0], 0.029, (m) => {
    m.add(box([-83.1, 11, 0], 1.3, 22, 13.2), VOID);
    for (const z of [-7.4, 7.4]) {
      m.add(box([-83.8, 12, z], 5.3, 26, 4.1), BLACKSTONE);
      m.add(shaft([-84, z], 24, 32, 2.0, 0.08, 6), IRON);
    }
    m.add(box([-84, 23.0, 0], 4.5, 3.6, 16.1), MOLDING);
    for (let z = -5.5; z <= 5.5; z += 1.5) m.add(box([-84.1, 10.6, z], 0.7, 20.0, 0.45), IRON);
  });

  // The immense iron bridge across the western chasm (ROTK VI.3).
  // Its exact length, slope and truss/arch layout are an artistic reconstruction.
  // Four structural sections fail late, in sympathy with the gate.
  const deckY = (x: number) => 1 + ((x + 84) * 26) / 136;
  for (let section = 0; section < 4; section++) {
    const right = -84 - section * 34;
    const left = right - 34;
    const middle = (left + right) / 2;
    const y = deckY(middle);
    fragment([middle, y, 0], 0.075 + section * 0.008, (m) => {
      m.add(beam([left, deckY(left), 0], [right, deckY(right), 0], 3.0, 12.6), BLACKSTONE);
      for (let x = left + 1; x < right; x += 3.0) {
        m.add(box([x, deckY(x) + 1.3, 0], 2.6, 0.65, 12.2), MOLDING);
      }
      for (const side of [-1, 1]) {
        const z = side * 6.1;
        m.add(beam([left, deckY(left) + 3.5, z], [right, deckY(right) + 3.5, z], 0.8, 0.7), IRON);
        m.add(
          beam([left, deckY(left) - 2.1, z], [right, deckY(right) - 2.1, z], 1.4, 1.35),
          BLACKSTONE,
        );
        for (let n = 0; n < 7; n++) {
          const a = left + n * 4.85;
          const b = a + 4.85;
          m.add(beam([a, deckY(a) + 0.5, z], [a, deckY(a) + 3.5, z], 0.7, 0.7), IRON);
          m.add(beam([a, deckY(a) - 1.7, z], [b, deckY(b) - 6.7, z], 0.85, 1.1), IRON);
          m.add(beam([a, deckY(a) - 6.7, z], [b, deckY(b) - 1.7, z], 0.85, 1.1), IRON);
        }
        // Vaulted support beneath each deck section.
        for (let n = 0; n < 8; n++) {
          const a = left + n * 4.25;
          const b = a + 4.25;
          const arc = (t: number) => deckY(t) - 18 + 12 * Math.sin((Math.PI * (t - left)) / 34);
          m.add(beam([a, arc(a), z], [b, arc(b), z], 2.4, 2.6), BLACKSTONE);
          m.add(beam([a, arc(a), z], [a, deckY(a) - 2, z], 1.7, 1.8), BLACKSTONE);
        }
      }
    });
  }

  // Deep masonry piers extend into the carved ravine; damaged lower
  // supports remain as isolated remnants below the failed iron spans.
  for (const x of [-118, -152, -186]) {
    const top = deckY(x) - 15;
    const foot = Math.min(top - 4, groundHeight(x, 0) - 4);
    fragment(
      [x, (foot + top) / 2, 0],
      0,
      (m) => {
        m.add(shaft([x, 0], foot, top, 5.5, 4.1, 8), BLACKSTONE);
        m.add(box([x, top - 1.5, 0], 9.1, 3.0, 10.0), MOLDING);
      },
      true,
    );
  }

  // Angular rock fragments shed from several heights, instanced in a single
  // draw call, with independent gravity, drift and rotation. No mesh shrinking.
  const chipGeometry = new DodecahedronGeometry(1, 0);
  const chipPosition = chipGeometry.getAttribute('position');
  for (let i = 0; i < chipPosition.count; i++) {
    const x = chipPosition.getX(i),
      y = chipPosition.getY(i),
      z = chipPosition.getZ(i);
    const shear = 0.79 + 0.24 * Math.abs(Math.sin(x * 17 + y * 23 + z * 13));
    chipPosition.setXYZ(i, x * shear + y * 0.11, y * shear, z * shear + x * 0.07);
  }
  chipGeometry.computeVertexNormals();
  const chipMaterial = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0.02,
  });
  const count = compact ? 152 : 300;
  const chips = new InstancedMesh(chipGeometry, chipMaterial, count);
  chips.castShadow = true;
  chips.receiveShadow = true;
  chips.frustumCulled = false;
  root.add(chips);
  geometries.push(chipGeometry);
  const loose: StoneChip[] = [];
  for (let i = 0; i < count; i++) {
    const owner = pieces[Math.floor(rng() * pieces.length)];
    const origin = owner.origin
      .clone()
      .add(new Vector3((rng() - 0.5) * 12, (rng() - 0.5) * 16, (rng() - 0.5) * 12));
    const a = Math.atan2(origin.z, origin.x) + (rng() - 0.5) * 1.6;
    const direction = new Vector3(Math.cos(a), 0, Math.sin(a));
    const size = i < count * 0.14 ? 4.1 + rng() * 4.3 : 0.62 + rng() * 2.9;
    const scale = new Vector3(
      size * (0.7 + rng() * 1.1),
      size * (0.6 + rng() * 0.8),
      size * (0.75 + rng() * 0.75),
    );
    const chip = {
      origin,
      direction,
      axis: new Vector3(-direction.z, 0.25 + rng() * 0.65, direction.x).normalize(),
      start: owner.release + (rng() - 0.2) * 0.028,
      duration: 0.065 + 0.105 * Math.sqrt(Math.max(0, origin.y) / 420) + rng() * 0.035,
      reach: 19 + rng() * (i % 4 === 0 ? 110 : 56) + Math.max(0, origin.y) * 0.1,
      spin: 1.1 + rng() * 5.8,
      scale,
      landing: 0,
      runout: [] as readonly GroundPoint[],
      rolling: 0.06 + (0.04 * (i % 8)) / 7,
      settledY: 0,
      color: new Color().setRGB(0.055 + rng() * 0.05, 0.05 + rng() * 0.04, 0.049 + rng() * 0.04),
    };
    const footing: GroundPoint = [
      origin.x + direction.x * chip.reach,
      origin.z + direction.z * chip.reach,
    ];
    chip.landing = groundHeight(...footing) + Math.max(scale.x, scale.y, scale.z) * 0.74;
    chip.runout = chipRunout(footing, a, 46 + 84 * Math.min(1, chip.reach / 155), groundHeight);
    chip.settledY = groundHeight(...chip.runout[chip.runout.length - 1]);
    loose.push(chip);
    chips.setColorAt(i, chip.color);
  }
  const cursor = new Object3D();
  const spin = new Quaternion();

  function update(p: number, time: number) {
    clock.value = time;
    phase.value = Math.min(1, Math.max(0, p));
    for (const piece of pieces) {
      const elapsed = p - piece.release;
      const q = Math.max(0, Math.min(1, elapsed / piece.flight));
      const fall = Math.max(0, Math.min(1, (q - 0.13) / 0.8));
      const settle = smooth(0.9, 1, q);
      const tilt = piece.angle * (0.14 * smooth(0, 0.16, q) + 0.79 * fall + 0.07 * settle);
      const surge = 0.14 * smooth(0, 0.2, q) + 0.78 * fall + 0.08 * settle;
      piece.mesh.position.copy(piece.origin).addScaledVector(piece.direction, piece.reach * surge);
      // Gravity accelerates after the initial structural hinge. A brief low
      // bounce and final supported rigid pose replace artificial shrinkage.
      piece.mesh.position.y =
        piece.origin.y - Math.max(0, piece.origin.y - piece.landingY) * fall * fall;
      piece.mesh.position.y += 2.5 * Math.sin(settle * Math.PI) * (1 - settle);
      if (q === 0) {
        const tremor = smooth(0.25, 0.32, p) * (1 - smooth(0.34, 0.42, p));
        piece.mesh.position.x += Math.sin(p * 160 + piece.seed) * tremor * 0.65;
        piece.mesh.position.z += Math.cos(p * 137 + piece.seed) * tremor * 0.45;
      }
      piece.mesh.quaternion.setFromAxisAngle(piece.axis, tilt);
    }
    for (const [i, chip] of loose.entries()) {
      if (p < chip.start) {
        cursor.position.copy(chip.origin);
        cursor.quaternion.identity();
        cursor.scale.setScalar(0);
      } else {
        const q = Math.max(0, Math.min(1, (p - chip.start) / chip.duration));
        const radius = Math.max(chip.scale.x, chip.scale.y, chip.scale.z) * 0.74;
        const rolling = Math.max(0, Math.min(1, (p - chip.start - chip.duration) / chip.rolling));
        if (q === 1) {
          const [x, z] = runoutAt(chip.runout, 1 - (1 - rolling) ** 2);
          // A short ground-relative rebound, then the fragment remains solid.
          const y = rolling === 1 ? chip.settledY : groundHeight(x, z);
          cursor.position.set(x, y + radius + 2.7 * Math.sin(Math.PI * rolling), z);
        } else {
          cursor.position.copy(chip.origin).addScaledVector(chip.direction, chip.reach * q);
          cursor.position.y = Math.max(
            groundHeight(cursor.position.x, cursor.position.z) + radius,
            chip.origin.y -
              Math.max(0, chip.origin.y - chip.landing) * q * q +
              6 * Math.sin(Math.PI * q) * q,
          );
        }
        const runLength = (chip.runout.length - 1) * 8;
        spin.setFromAxisAngle(
          chip.axis,
          chip.spin * q + (rolling * runLength) / Math.max(1, radius),
        );
        cursor.quaternion.copy(spin);
        cursor.scale.copy(chip.scale);
      }
      cursor.updateMatrix();
      chips.setMatrixAt(i, cursor.matrix);
    }
    chips.instanceMatrix.needsUpdate = true;
    chips.boundingBox = null;
    chips.boundingSphere = null;
  }

  const contacts: MasonryContact[] = pieces
    .map((piece) => {
      const extent = piece.mesh.geometry.boundingBox!.getSize(new Vector3());
      return {
        release: piece.release,
        impact: piece.release + piece.flight * 0.93,
        source: [piece.origin.x, piece.origin.y, piece.origin.z] as const,
        ground: [
          piece.origin.x + piece.direction.x * piece.reach,
          piece.origin.z + piece.direction.z * piece.reach,
        ] as const,
        size: Math.min(70, Math.hypot(extent.x, extent.y, extent.z) * 0.55),
      };
    })
    .filter((contact) => contact.size > 13)
    .sort((a, b) => a.impact - b.impact);
  update(0, 0);
  return {
    root,
    contacts,
    update,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
      detail.dispose();
      chipMaterial.dispose();
      root.clear();
    },
  };
}
