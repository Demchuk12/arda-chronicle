import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { chance } from '@shared/lib';
import { geography } from './landscape';

/** Atlas coordinates, in map units. This is an intentionally compressed miniature, not the city GLB. */
export const BARAD_DUR = [1700, 864] as const;
const TAU = Math.PI * 2;
type Point = readonly [number, number, number];
type Tone = readonly [number, number, number];

const BASALT: Tone = [0.15, 0.142, 0.139];
const IRON: Tone = [0.103, 0.101, 0.106];
const COURSE: Tone = [0.18, 0.162, 0.157];
const ROCK: Tone = [0.126, 0.124, 0.128];
const APERTURE: Tone = [0.024, 0.021, 0.024];
const EMBER: Tone = [0.72, 0.19, 0.039];

interface Piece {
  pivot: Point;
  /** Release phase, travel time, outward direction, overturn angle. */
  motion: readonly [number, number, number, number];
  /** Resting height, outward travel, rubble scale, debris-only marker. */
  rest: readonly [number, number, number, number];
}

/**
 * A single mesh, with independent rigid pieces. Each wall sector/tower storey
 * carries its own pivot and release time, so scrubbing is deterministic and
 * never needs a physics simulation or hundreds of draw calls.
 *
 * The broad, offset terraces, machicolated heads and iron crown follow this
 * project's original Barad-dûr reconstruction (tools/cities/places/barad_dur.py).
 * ROTK VI.3 describes black walls and towers on a mountain-throne, not their
 * dimensions or plan. The miniature, its colours and fracture choreography are
 * artistic interpretations; no adaptation imagery or giant flaming Eye is used.
 */
class Fragments {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly tones: number[] = [];
  private readonly pivots: number[] = [];
  private readonly motions: number[] = [];
  private readonly rests: number[] = [];
  private readonly surfaces: number[] = [];

  add(mesh: BufferGeometry, piece: Piece, tone: Tone, surface = 0): void {
    const geometry = mesh.index ? mesh.toNonIndexed() : mesh;
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    for (let i = 0; i < positions.count; i++) {
      this.positions.push(positions.getX(i), positions.getY(i), positions.getZ(i));
      this.normals.push(normals.getX(i), normals.getY(i), normals.getZ(i));
      this.tones.push(...tone);
      this.pivots.push(...piece.pivot);
      this.motions.push(...piece.motion);
      this.rests.push(...piece.rest);
      this.surfaces.push(surface);
    }
    if (geometry !== mesh) geometry.dispose();
    mesh.dispose();
  }

  build(): BufferGeometry {
    const out = new BufferGeometry();
    out.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    out.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    out.setAttribute('stoneTone', new Float32BufferAttribute(this.tones, 3));
    out.setAttribute('pivot', new Float32BufferAttribute(this.pivots, 3));
    out.setAttribute('release', new Float32BufferAttribute(this.motions, 4));
    out.setAttribute('settle', new Float32BufferAttribute(this.rests, 4));
    out.setAttribute('surface', new Float32BufferAttribute(this.surfaces, 1));
    out.computeBoundingSphere();
    return out;
  }
}

/** A battered, thick stone wall segment, with real fracture faces. */
function sector(
  centre: readonly [number, number],
  a: readonly [number, number],
  b: readonly [number, number],
  low: number,
  high: number,
  batter: number,
): BufferGeometry {
  const pt = (p: readonly [number, number], radius: number, y: number) => [
    centre[0] + (p[0] - centre[0]) * radius,
    y,
    centre[1] + (p[1] - centre[1]) * radius,
  ];
  // Thick wall segments instead of huge triangular wedges reaching the core.
  const inner = 0.57;
  const points = [
    pt(a, batter, low),
    pt(b, batter, low),
    pt(a, inner, low),
    pt(b, inner, low),
    pt(a, 1, high),
    pt(b, 1, high),
    pt(a, inner, high),
    pt(b, inner, high),
  ];
  // Outward-facing triangles (the outline winds clockwise in X/Z).
  const indices = [
    0,
    5,
    1,
    0,
    4,
    5, // exterior
    2,
    7,
    6,
    2,
    3,
    7, // interior
    0,
    6,
    4,
    0,
    2,
    6, // fracture faces
    1,
    7,
    3,
    1,
    5,
    7,
    4,
    7,
    5,
    4,
    6,
    7, // top
    0,
    3,
    2,
    0,
    1,
    3, // footing
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      indices.flatMap((i) => points[i]),
      3,
    ),
  );
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Continuous bedrock skirt under the masonry. A deep hidden rim overlaps
 * even the coarse software-rendered terrain, so the city cannot read as a
 * suspended sculpture. Irregular rings evoke a weathered volcanic spur.
 */
function rootedSpur(): BufferGeometry {
  const sides = 48;
  const rings = [
    [25.5, 18.8, 4.7],
    [29.0, 22.5, -3.7],
    [34.0, 25.4, -11.0],
    [39.6, 31.0, -22.5],
    [44.2, 35.0, -39.0],
    [49.0, 39.0, -68.0],
  ] as const;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [ring, [rx, rz, height]] of rings.entries()) {
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides;
      const serration = 0.055 * Math.sin(a * 7.0 + 0.4) + 0.046 * Math.sin(a * 11.0);
      const erosion = 1 + serration + 0.035 * Math.sin(a * 14.0 + ring * 0.55);
      const ridge = 1.7 * Math.sin(a * 5 + ring * 0.62) + 0.9 * Math.sin(a * 9 - ring);
      positions.push(
        -3 + rx * Math.cos(a) * erosion,
        height + ridge * (ring === 0 ? 0.22 : 1.05),
        1 + rz * Math.sin(a) * erosion,
      );
      if (ring === 0) continue;
      const here = ring * sides + i;
      const next = ring * sides + ((i + 1) % sides);
      const top = here - sides;
      const topNext = next - sides;
      indices.push(here, top, topNext, here, topNext, next);
    }
  }
  const centre = positions.length / 3;
  positions.push(-3, 4.7, 1);
  for (let i = 0; i < sides; i++) indices.push(centre, (i + 1) % sides, i);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function box(at: Point, x: number, y: number, z: number, yaw = 0) {
  return new BoxGeometry(x, y, z).rotateY(yaw).translate(...at);
}
function shaft(at: Point, foot: number, head: number, radius: number, slim: number, sides = 8) {
  return new CylinderGeometry(slim, radius, head - foot, sides, 1, false).translate(
    at[0],
    (foot + head) / 2,
    at[2],
  );
}

/**
 * Builds a modest triangle budget using only atlas-scale geometry. Large
 * coherent masonry sections break separately, followed by much smaller
 * tumbling fragments. The original full-resolution place remains inspectable
 * through the city viewer without being downloaded for the atlas transition.
 */
export function baradDurGeometry(): BufferGeometry {
  const maker = new Fragments();
  const random = chance(3019);
  const movement = (at: Point, bias = 0, debris = false): Piece => {
    const height = Math.max(0, at[1]);
    const radial = Math.atan2(at[2], at[0]) + (random() - 0.5) * 0.72;
    // The first fracture travels from the high western crown through the
    // supporting shafts. Lower, thicker masonry yields later.
    const propagation = Math.min(height / 82, 1);
    const westFirst = (1 + Math.cos(radial)) * 0.019;
    const start = 0.555 - propagation * 0.18 + westFirst + bias + random() * 0.025;
    // Drop time scales with sqrt(height), preserving gravitational weight.
    const duration = 0.095 + Math.sqrt(height / 82) * 0.135 + random() * 0.04;
    const distance = (debris ? 7 : 4) + height * (debris ? 0.3 : 0.17);
    return {
      pivot: at,
      motion: [start, duration, radial, (0.62 + 1.24 * random()) * (random() < 0.5 ? 1 : -1)],
      rest: [
        debris ? 0.9 + random() * 1.5 : 1.8 + random() * 2.4,
        distance * (0.65 + random() * 0.7),
        debris ? 1 : 0.63 + random() * 0.24,
        +debris,
      ],
    };
  };
  // Colour variations are deliberately restrained. Soot-dark stone is not flat black.
  const tint = (base: Tone, amount = 0.12): Tone => {
    const t = 1 + (random() - 0.5) * amount;
    return [base[0] * t, base[1] * t, base[2] * t];
  };

  const levels = [
    // centre east/south, half-width, half-depth, bottom/top, sectors
    [-3, 1, 28, 21, -3, 6, 15],
    [-2, 0, 25, 18, 5.8, 16, 14],
    [0, -1, 20, 14, 15.8, 26, 12],
    [2.5, -2, 15, 10.8, 25.8, 36.5, 11],
    [4.5, -2.6, 10.5, 8, 36.3, 48, 10],
  ] as const;

  for (const [level, [cx, cz, rx, rz, low, high, sides]] of levels.entries()) {
    const outline = Array.from({ length: sides }, (_, i) => {
      const a = (i * TAU) / sides + level * 0.15;
      const uneven = 1 + 0.045 * Math.sin(i * 2.3 + level) + 0.035 * Math.sin(i * 5.1);
      return [cx + rx * Math.cos(a) * uneven, cz + rz * Math.sin(a) * uneven] as const;
    });
    for (const [i, a] of outline.entries()) {
      const b = outline[(i + 1) % sides];
      const mid: Point = [(a[0] + b[0]) / 2, (high + low) / 2, (a[1] + b[1]) / 2];
      const pivot: Point = [cx + (mid[0] - cx) * 0.72, mid[1], cz + (mid[2] - cz) * 0.72];
      const piece = movement(pivot, level === 0 ? 0.045 : 0);
      maker.add(
        sector([cx, cz], a, b, low, high, level === 0 ? 1.13 : 1.045),
        piece,
        tint(level === 0 ? ROCK : BASALT),
        0,
      );
      if (level === 0) continue;

      // Courses, bastions and battlements repeat around each distinct terrace.
      const distance = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      const normal = new Vector3(mid[0] - cx, 0, mid[2] - cz).normalize();
      maker.add(
        box(
          [mid[0] + normal.x * 0.24, high - 0.1, mid[2] + normal.z * 0.24],
          distance + 0.2,
          0.55,
          0.7,
          yaw,
        ),
        piece,
        tint(COURSE),
      );
      const merlons = Math.max(2, Math.floor(distance / 2.05));
      for (let j = 0; j < merlons; j++) {
        const t = (j + 0.5) / merlons;
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[1] + (b[1] - a[1]) * t;
        maker.add(
          box([x + normal.x * 0.14, high + 0.7, z + normal.z * 0.14], 0.8, 1.15, 0.82, yaw),
          piece,
          tint(IRON),
        );
        // Narrow, dark apertures above a restrained few glowing windows.
        for (const h of [low + (high - low) * 0.31, low + (high - low) * 0.67]) {
          const lit = (j + i + level) % 5 === 0;
          const outward = 1.07 - ((h - low) / Math.max(1, high - low)) * 0.05;
          const px = cx + (x - cx) * outward + normal.x * 0.26;
          const pz = cz + (z - cz) * outward + normal.z * 0.26;
          maker.add(
            box([px, h, pz], 0.42, 0.96, 0.12, yaw),
            piece,
            lit ? EMBER : APERTURE,
            lit ? 1 : 0,
          );
        }
      }
      // One strong corner bastion, narrower at each successive terrace.
      const r = 1.65 - level * 0.16;
      maker.add(
        shaft([a[0], 0, a[1]], low + 0.25, high + 2.4, r * 1.1, r * 0.83),
        piece,
        tint(IRON),
      );
      maker.add(
        shaft([a[0], 0, a[1]], high + 2.05, high + 2.65, r * 1.04, r * 1.12),
        piece,
        tint(COURSE),
      );
      maker.add(
        shaft([a[0], 0, a[1]], high + 2.6, high + 5.1 + level * 0.25, r * 0.85, 0.05, 5),
        piece,
        tint(IRON),
      );
    }
  }

  // A cluster of tall lesser towers around the keep. Each shaft is fractured
  // at several bands; neighbouring buttresses and crowns travel with it.
  const peaks = [
    [-15, -8, 2.45, 11, 37],
    [-12, 9, 2.25, 14, 42],
    [0, 12, 2.5, 15, 53],
    [14, 10, 2.4, 12, 40],
    [19, -5, 2.3, 12, 47],
    [7.5, -11, 2.25, 24, 58],
    [12, 2, 2.45, 28, 60],
    [-2, -7, 2.0, 26, 49],
  ] as const;

  const riseTower = (x: number, z: number, r: number, foot: number, head: number, keep = false) => {
    const rows = keep ? 4 : 3;
    for (let k = 0; k < rows; k++) {
      const lo = foot + ((head - foot) * k) / rows;
      const hi = foot + ((head - foot) * (k + 1)) / rows;
      const r0 = r * (1 - (0.42 * k) / rows);
      const r1 = r * (1 - (0.42 * (k + 1)) / rows);
      const piece = movement([x, (lo + hi) / 2, z], keep ? -0.014 : 0.01);
      maker.add(shaft([x, 0, z], lo, hi + 0.06, r0, r1, keep ? 10 : 8), piece, tint(BASALT));
      maker.add(
        shaft([x, 0, z], hi - 0.5, hi + 0.18, r1 * 1.04, r1 * 1.12, 10),
        piece,
        tint(COURSE),
      );
      const buttresses = keep ? 6 : 4;
      for (let j = 0; j < buttresses; j++) {
        const a = (j * TAU) / buttresses + 0.15;
        const bx = x + Math.cos(a) * r0 * 0.91;
        const bz = z + Math.sin(a) * r0 * 0.91;
        maker.add(shaft([bx, 0, bz], lo, hi + 0.5, r * 0.2, r * 0.12, 5), piece, tint(IRON));
      }
      for (let j = 0; j < 6; j++) {
        const a = ((j + 0.4) * TAU) / 6;
        const px = x + Math.cos(a) * ((r0 + r1) / 2 + 0.12);
        const pz = z + Math.sin(a) * ((r0 + r1) / 2 + 0.12);
        const lit = (j + k) % 4 === 0;
        maker.add(
          box([px, (lo + hi) / 2, pz], 0.38, keep ? 1.75 : 1.2, 0.12, Math.PI / 2 - a),
          piece,
          lit ? EMBER : APERTURE,
          lit ? 1 : 0,
        );
      }
    }
    const top = movement([x, head + 1.2, z], -0.028);
    maker.add(shaft([x, 0, z], head - 0.2, head + 1.65, r * 0.64, r * 0.82, 10), top, tint(IRON));
    const points = keep ? 8 : 6;
    for (let j = 0; j < points; j++) {
      const a = (j * TAU) / points;
      const bx = x + Math.cos(a) * r * 0.68;
      const bz = z + Math.sin(a) * r * 0.68;
      maker.add(
        shaft(
          [bx, 0, bz],
          head + 1.5,
          head + (keep ? 5.4 : 3.75) + 0.35 * (j % 2),
          r * 0.19,
          0.035,
          5,
        ),
        top,
        tint(IRON),
      );
    }
    maker.add(
      shaft([x, 0, z], head + 1.35, head + (keep ? 3.1 : 6.2), r * 0.42, 0.02, 7),
      top,
      tint(IRON),
    );
  };
  for (const [x, z, r, foot, head] of peaks) riseTower(x, z, r, foot, head);
  riseTower(5.6, -2.8, 5.1, 44, 76, true);

  // Thin elevated passages between adjacent towers, a compressed nod to the
  // bridges on the detailed Barad-dûr model.
  for (const [a, b, y] of [
    [peaks[0], peaks[1], 29],
    [peaks[1], peaks[2], 34],
    [peaks[2], peaks[6], 44],
    [peaks[5], peaks[6], 49],
  ] as const) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const at: Point = [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2];
    maker.add(
      box(at, Math.hypot(dx, dz), 1.3, 1.25, -Math.atan2(dz, dx)),
      movement(at, 0.008),
      tint(IRON),
    );
  }

  // A western approach and a recessed steel gate in the lower dark walls.
  const gate: Point = [-28, 6, 0];
  const entrance = movement(gate, 0.028);
  maker.add(box([-28.2, 4.2, 0], 0.5, 8.0, 5.1), entrance, APERTURE);
  maker.add(box([-28.55, 7.1, 0], 0.6, 0.7, 5.7), entrance, COURSE);
  for (const z of [-2.8, 2.8]) maker.add(box([-28.4, 3.6, z], 1.8, 7.4, 1.1), entrance, IRON);

  // Small fragments are hidden until released; their trajectories are
  // computed exactly like the masonry, without a game-physics dependency.
  for (let i = 0; i < 142; i++) {
    const a = random() * TAU;
    const h = 6 + random() * 68;
    const r = (25 - h * 0.29) * (0.75 + random() * 0.38);
    const at: Point = [Math.cos(a) * r + h * 0.075, h, Math.sin(a) * r * 0.72];
    const size = i < 34 ? 1.55 + random() * 1.2 : 0.48 + random() * 0.94;
    const irregular = new DodecahedronGeometry(size, 0)
      .scale(0.72 + random() * 0.65, 0.55 + random() * 0.9, 0.75 + random() * 0.5)
      .translate(...at);
    maker.add(irregular, movement(at, 0.012, true), tint(BASALT));
  }
  maker.add(rootedSpur(), { pivot: [0, 0, 0], motion: [2, 1, 0, 0], rest: [0, 0, 1, 0] }, ROCK, 3);
  return maker.build();
}

const vertex =
  geography +
  `
attribute vec3 stoneTone;
attribute vec3 pivot;
attribute vec4 release;
attribute vec4 settle;
attribute float surface;
varying vec3 rockTone;
varying vec3 masonry;
varying float warmth;
varying float roughness;
varying float edgeFall;

vec3 aroundAxis(vec3 v,vec3 axis,float angle){
  return v*cos(angle)+cross(axis,v)*sin(angle)+axis*dot(axis,v)*(1.-cos(angle));
}
void main(){
  vec2 anchor=vec2(1700.,864.);
  vec3 at=position;
  vec3 n=normal;
  float moving=0.;
  float spent=0.;
  float heat=1.;
  float base=max(0.,terrain(anchor).x);
  if(surface>2.5){
    // This is geological support, not flying rubble. The separate terrain
    // already contains the hill; the skirt grades into it as we pull back.
    if(eventId==6) at.y-=smoothstep(.82,.99,phase)*(max(0.,at.y+45.)+5.);
  }else if(eventId==6){
    float q=clamp((phase-release.x)/release.y,0.,1.);
    if(settle.w>.5 && q<=.0){ gl_Position=vec4(2.,2.,2.,1.);return; }
    // A brief hinge gives way; then free fall accelerates under gravity.
    // Translation preserves momentum until contact. Angular momentum slowly
    // dies in the smaller post-impact tumble, not in mid-air.
    float fall=clamp((q-.11)/.77,0.,1.);
    float hit=smoothstep(.86,1.,q);
    moving=smoothstep(.0,.22,q);
    spent=hit;
    vec2 dir=vec2(cos(release.z),sin(release.z));
    vec3 axis=normalize(vec3(-dir.y,0.,dir.x));
    float angle=release.w*(.18*smoothstep(.0,.18,q)+.72*fall+.10*hit);
    vec3 relative=aroundAxis(position-pivot,axis,angle);
    n=aroundAxis(normal,axis,angle);
    vec2 travel=dir*settle.y;
    float ground=q>0.?max(0.,terrain(anchor+pivot.xz+travel).x)-base:0.;
    float contact=ground+settle.x;
    // Pivots below the hill's summit can drop and slide down its flanks.
    float drop=max(0.,pivot.y-contact);
    vec3 pieceCentre=pivot+vec3(travel.x,0.,travel.y)*(.12*moving+.76*fall+.12*hit);
    pieceCentre.y=pivot.y-drop*fall*fall;
    pieceCentre.y+=.7*sin(hit*3.1416)*(1.-hit);
    // Post-contact crumbling sediments large walls into a bed of angular
    // fragments. The released loose stones retain their size to the end.
    relative*=mix(1.,settle.z,hit);
    relative.y*=mix(1.,settle.w>.5?.84:.46,hit);
    float tremble=smoothstep(.23,.33,phase)*(1.-smoothstep(.36,.49,phase))*(1.-moving);
    pieceCentre.x+=.34*tremble*sin(phase*166.+pivot.y*.17);
    pieceCentre.z+=.24*tremble*cos(phase*153.+pivot.x*.13);
    at=pieceCentre+relative;
    // At the close of the shot the broken plinth blends into the mountain.
    // Rubble grades into its dusty terrain footprint rather than levitating.
    float burial=smoothstep(.88,.99,phase)*hit;
    at.y-=burial*(2.9+settle.x);
    float flicker=.80+.20*sin(phase*177.+pivot.y*.33+pivot.x*.55);
    heat=(1.-smoothstep(release.x-.027,release.x+.115,phase))*flicker;
  } else if(settle.w>.5){ gl_Position=vec4(2.,2.,2.,1.);return; }
  vec3 world=vec3(anchor.x+at.x,-anchor.y-at.z,base+at.y);
  float light=max(0.,dot(normalize(n),normalize(vec3(-.52,.72,.35))));
  rockTone=stoneTone*(.49+.82*light);
  if(surface>1.5) rockTone*=mix(.70,1.,smoothstep(-20.,4.,position.y));
  // The eruption briefly lights western planes but does not make stone glow.
  rockTone+=vec3(.19,.052,.012)*eruption*max(0.,-n.x)*(.34+.42*(1.-smoothstep(30.,80.,at.y)))*(surface>1.5?.28:1.);
  warmth=surface>.5&&surface<1.5?heat:0.;
  roughness=surface>1.5?1.:surface>.5?0.:.38;
  masonry=position;
  edgeFall=spent;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
const fragment = `
uniform sampler2D noiseMap;
uniform float storm;
varying vec3 rockTone;
varying vec3 masonry;
varying float warmth;
varying float roughness;
varying float edgeFall;
void main(){
  vec2 uv=vec2(masonry.x+masonry.z*.47,masonry.y)*.17;
  float grit=texture2D(noiseMap,uv).r;
  float veins=texture2D(noiseMap,uv*.39+vec2(.17,.37)).g;
  float wear=roughness>.9?.55+.90*grit:.75+.50*grit;
  float course=1.-smoothstep(.025,.10,abs(fract(masonry.y*.72+.11*veins)-.03));
  float bands=roughness>.9?.0:course*.24;
  vec3 stone=rockTone*mix(1.,wear*(1.-bands),roughness);
  stone+=vec3(.56,.12,.015)*warmth;
  stone=mix(stone,stone*vec3(.69,.63,.59),storm*.32);
  stone=mix(stone,stone*.78,edgeFall);
  gl_FragColor=vec4(stone,1.);
}
`;

export function createBaradDurFall(uniforms: Record<string, IUniform>) {
  const mesh = new Mesh(
    baradDurGeometry(),
    new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
