import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { chance } from '@shared/lib';

type Height = (x: number, z: number) => number;
type WaterHeight = (x: number, z: number, phase: number, time: number) => number;
type Point = readonly [number, number, number]; // x, height above original sea, z
export interface RunoffRoute {
  sector: number;
  path: Point[];
  score: number;
}

const PROMONTORIES = [34, 127, 211, 272, 333] as const;
const DEG = Math.PI / 180;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Only a finite pulse of water left on the emerging land, not a perpetual river. */
export function runoffActivity(phase: number) {
  return smooth(0.31, 0.4, phase) * (1 - smooth(0.65, 0.75, phase));
}

function shoreRadius(angle: number, height: Height) {
  let last = 0;
  for (let r = 20; r <= 780; r += 5) {
    if (height(r * Math.cos(angle), r * Math.sin(angle)) > 0.4) last = r;
  }
  return last;
}

/**
 * Trace a coherent outward fall down the actual sampled land. Candidate steps
 * follow the steepest available local descent, with a mild outward preference
 * and bend penalty. If a rib traps a route uphill, discard it rather than draw
 * a straight waterfall through a ridge.
 */
function trace(angle: number, inset: number, height: Height): Point[] {
  const coast = shoreRadius(angle, height);
  if (coast < 80 || coast - inset < 25) return [];
  let x = (coast - inset) * Math.cos(angle);
  let z = (coast - inset) * Math.sin(angle);
  let y = height(x, z);
  if (y < 5) return [];
  const path: Point[] = [[x, y, z]];
  let heading = angle;
  for (let k = 0; k < 46 && y > -0.55; k++) {
    const outward = Math.atan2(z, x);
    const oldRadius = Math.hypot(x, z);
    let best: Point | undefined;
    let bestHeading = outward;
    let bestScore = -Infinity;
    // Long step alternatives bypass minor sampled depressions, but still
    // demand a downhill exit and a predominantly seaward direction.
    for (const step of [4.2, 6.5, 9.0]) {
      for (let j = -4; j <= 4; j++) {
        const a = outward + j * 0.19;
        const nx = x + step * Math.cos(a);
        const nz = z + step * Math.sin(a);
        const ny = height(nx, nz);
        const drop = y - ny;
        const advance = Math.hypot(nx, nz) - oldRadius;
        if (advance < step * 0.55 || drop < -0.24) continue;
        const bend = Math.abs(Math.atan2(Math.sin(a - heading), Math.cos(a - heading)));
        const score =
          (drop / step) * 3.6 + (advance / step) * 0.9 - bend * 0.35 - (step - 4.2) * 0.025;
        if (score > bestScore) {
          bestScore = score;
          best = [nx, ny, nz];
          bestHeading = a;
        }
      }
    }
    if (!best) break;
    [x, y, z] = best;
    path.push(best);
    heading = bestHeading;
    if (Math.hypot(x, z) > coast + 85) break;
  }
  return path;
}

function candidateScore(path: Point[]) {
  if (path.length < 6 || path[path.length - 1][1] > 0.6) return -Infinity;
  let steepest = 0;
  let distance = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
    distance += run;
    steepest = Math.max(steepest, (a[1] - b[1]) / Math.max(0.1, run));
  }
  const drop = path[0][1] - path[path.length - 1][1];
  return drop + steepest * 8 + Math.min(115, distance) * 0.055;
}

/**
 * Build several natural-looking, independent drainage courses at the five
 * headlands. The shoreline shape is supplied by the island's height field;
 * only the documented five-promontory relationship fixes their sectors.
 * Individual gullies, water volume and timing are artistic interpretations.
 */
export function buildRunoffRoutes(height: Height, compact: boolean): RunoffRoute[] {
  const result: RunoffRoute[] = [];
  for (const [sector, degrees] of PROMONTORIES.entries()) {
    const candidates: RunoffRoute[] = [];
    for (const offset of [-21, -13, -7, 0, 7, 13, 21]) {
      for (const inset of [42, 73, 104, 135]) {
        const path = trace((degrees + offset) * DEG, inset, height);
        const score = candidateScore(path);
        if (Number.isFinite(score)) candidates.push({ sector, path, score });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const chosen: RunoffRoute[] = [];
    for (const c of candidates) {
      const last = c.path[c.path.length - 1];
      const first = c.path[0];
      // Distinct outlets and channels, not duplicate parallel ribbons.
      const distinct = chosen.every((r) => {
        const end = r.path[r.path.length - 1];
        return (
          Math.hypot(last[0] - end[0], last[2] - end[2]) > 24 &&
          Math.hypot(first[0] - r.path[0][0], first[2] - r.path[0][2]) > 16
        );
      });
      if (distinct) chosen.push(c);
      if (chosen.length >= (compact ? 2 : 3)) break;
    }
    result.push(...chosen);
  }
  return result;
}

interface Ribbon {
  geometry: BufferGeometry;
  routes: RunoffRoute[];
}

/** Resample the route for a smooth contour-following ribbon. Every lateral
 * vertex samples the true ground so the water wraps the local rock slope.
 */
function makeRibbons(routes: RunoffRoute[], height: Height, compact: boolean): Ribbon {
  const points: number[] = [];
  const flows: number[] = [];
  const seeds: number[] = [];
  const indices: number[] = [];
  const rng = chance(587332);
  const across = compact ? 5 : 7;
  for (const route of routes) {
    const path = route.path;
    const seed = rng() * 11.0;
    const widthFactor = 0.74 + rng() * 0.5;
    let distance = 0;
    // Subdivide each descent interval into two samples. That maintains the
    // terrain correspondence even over the broken short coastal cliffs.
    const fine: Point[] = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const x = (a[0] + b[0]) / 2;
      const z = (a[2] + b[2]) / 2;
      fine.push([x, height(x, z), z], b);
    }
    const start = points.length / 3;
    for (const [i, p] of fine.entries()) {
      const before = fine[Math.max(0, i - 1)];
      const after = fine[Math.min(fine.length - 1, i + 1)];
      const dx = after[0] - before[0];
      const dz = after[2] - before[2];
      const length = Math.hypot(dx, dz) || 1;
      const steep = Math.max(0, (before[1] - after[1]) / length);
      const normal = [-dz / length, dx / length];
      const progress = i / Math.max(1, fine.length - 1);
      if (i) distance += Math.hypot(p[0] - before[0], p[1] - before[1], p[2] - before[2]);
      // A narrow inland channel becomes a broadening frothy fan at its coastal
      // lip. Uneven widths reflect rills which converge, then part over rock.
      const width =
        widthFactor *
        (1.35 + 4.8 * progress + 2.25 * smooth(0.23, 0.9, steep)) *
        (0.87 + 0.13 * Math.sin(seed + progress * 12.0));
      for (let j = 0; j <= across; j++) {
        const edge = (2 * j) / across - 1;
        const x = p[0] + (normal[0] * edge * width) / 2;
        const z = p[2] + (normal[1] * edge * width) / 2;
        const ground = height(x, z);
        // Lift a very thin film over the rough triangular terrain mesh. At
        // steep lips the middle channel breaks slightly free of the rock.
        const lift =
          0.53 +
          0.48 * smooth(0.12, 0.85, steep) +
          (1 - edge * edge) * 0.41 * smooth(0.4, 1.3, steep);
        points.push(x, ground + lift, z);
        flows.push(distance, edge, clamp(steep / 1.45));
        seeds.push(seed);
        if (i && j) {
          const current = start + i * (across + 1) + j;
          const prior = current - across - 1;
          indices.push(current, current - 1, prior - 1, current, prior - 1, prior);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('flow', new Float32BufferAttribute(flows, 3));
  geometry.setAttribute('pattern', new Float32BufferAttribute(seeds, 1));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return { geometry, routes };
}

const vertex = `
attribute vec3 flow;
attribute float pattern;
varying vec3 vFlow;
varying float vPattern;
varying float vAbove;
void main(){
  vFlow=flow;vPattern=pattern;
  vec4 world=modelMatrix*vec4(position,1.);
  vAbove=world.y;
  gl_Position=projectionMatrix*viewMatrix*world;
}
`;
const fragment = `
uniform float activity, sceneClock;
varying vec3 vFlow;
varying float vPattern;
varying float vAbove;
void main(){
  // The water is physically clipped by the raised land's current world
  // height: no ribbon hangs below the sea or persists after it has drained.
  float exposed=smoothstep(.15,1.15,vAbove);
  if(exposed<.006 || activity<.004)discard;
  float edgeNoise=.06*sin(vFlow.x*.24+sceneClock*2.8+vPattern);
  float edge=1.-smoothstep(.42,1.,abs(vFlow.y)+edgeNoise);
  float drift=vFlow.x*.20-sceneClock*(2.6+vFlow.z*1.4);
  float fine=sin(drift*2.8+vFlow.y*21.+vPattern)*.54
      +sin(drift*5.6-vFlow.y*36.+vPattern*.8)*.26;
  float streams=smoothstep(.05,.72,fine);
  float threads=smoothstep(.04,.52,sin(vFlow.y*26.+sin(drift*.50+vPattern)*1.4));
  float froth=(streams*.55+threads*.25)*(.36+.64*vFlow.z);
  float toe=(1.-smoothstep(1.5,5.6,vAbove))*edge;
  float white=clamp(froth+toe*.72,0.,1.);
  vec3 wet=vec3(.125,.26,.29);
  vec3 foam=vec3(.70,.83,.85);
  vec3 tone=mix(wet,foam,white);
  float alpha=activity*exposed*edge*(.30+.58*white);
  gl_FragColor=vec4(tone,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Water drains from Númenor's original five headlands as the island rises.
 * The raising of the island is textual; these short-lived water courses are
 * an explicitly artistic reconstruction, and are never infinite rivers.
 */
export function createRiseRunoff(
  compact: boolean,
  height: Height,
  offset: (phase: number) => number,
  waterHeight: WaterHeight = () => 0,
): { root: Group; update(phase: number, time: number): void; dispose(): void } {
  const root = new Group();
  root.name = 'Water draining from the emerging island';
  const routes = buildRunoffRoutes(height, compact);
  const ribbons = makeRibbons(routes, height, compact);
  const uniforms = { activity: { value: 0 }, sceneClock: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new Mesh(ribbons.geometry, material);
  mesh.name = 'Grounded coastal cascades';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  root.add(mesh);

  // Very small sprays at each temporarily exposed outlet. The droplets are
  // generated at the moving waterline, not a fixed point above the ocean.
  const dropsPerRoute = compact ? 7 : 11;
  const dropletGeometry = new SphereGeometry(0.65, 5, 4);
  const dropletMaterial = new MeshStandardMaterial({
    color: new Color(0xc4d7d9),
    roughness: 0.58,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const drops = new InstancedMesh(dropletGeometry, dropletMaterial, routes.length * dropsPerRoute);
  drops.name = 'Short-lived coastal spray';
  drops.frustumCulled = false;
  drops.renderOrder = 3;
  root.add(drops);
  const cursor = new Object3D();
  const rng = chance(49552);
  const seeds = Array.from({ length: drops.count }, () => [rng(), rng(), rng()]);
  function update(phase: number, time: number) {
    const rise = offset(phase);
    const activity = runoffActivity(phase);
    root.position.y = rise;
    root.visible = activity > 0.003;
    uniforms.activity.value = activity;
    uniforms.sceneClock.value = time;
    if (!root.visible) return;
    for (const [r, route] of routes.entries()) {
      let outlet: Point | undefined;
      let directionX = 0;
      let directionZ = 1;
      // Find the active intersection with the displaced, moving ocean.
      // A steep stream ends at the rising contact ridge, not at a fixed
      // sea level hidden below a wave. Only a few outlets are sampled.
      const first = route.path[0];
      let airA = first[1] + rise - waterHeight(first[0], first[2], phase, time);
      for (let k = 1; k < route.path.length; k++) {
        const a = route.path[k - 1];
        const b = route.path[k];
        const airB = b[1] + rise - waterHeight(b[0], b[2], phase, time);
        if (airA >= 0.2 && airB <= 0.2) {
          const t = clamp((airA - 0.2) / Math.max(0.01, airA - airB));
          const x = a[0] + (b[0] - a[0]) * t;
          const z = a[2] + (b[2] - a[2]) * t;
          outlet = [x, waterHeight(x, z, phase, time) - rise + 0.2, z];
          const length = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
          directionX = (b[0] - a[0]) / length;
          directionZ = (b[2] - a[2]) / length;
          break;
        }
        airA = airB;
      }
      for (let n = 0; n < dropsPerRoute; n++) {
        const i = r * dropsPerRoute + n;
        const [a, b, c] = seeds[i];
        const t = (((time * (0.9 + c * 0.55) + a) % 1) + 1) % 1;
        const size = activity * Math.sin(t * Math.PI) * (0.42 + b * 0.72);
        if (!outlet || activity <= 0.003) {
          cursor.position.set(0, -1000, 0);
          cursor.scale.setScalar(0);
        } else {
          const along = t * (4.8 + 4.1 * c);
          const sideways = (b - 0.5) * (1 + 6.5 * t);
          cursor.position.set(
            outlet[0] + directionX * along - directionZ * sideways,
            outlet[1] + Math.sin(t * Math.PI) * (1.8 + c * 2.7),
            outlet[2] + directionZ * along + directionX * sideways,
          );
          cursor.scale.set(size * 1.25, size * 0.72, size);
        }
        cursor.updateMatrix();
        drops.setMatrixAt(i, cursor.matrix);
      }
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);
  return {
    root,
    update,
    dispose() {
      ribbons.geometry.dispose();
      material.dispose();
      dropletGeometry.dispose();
      dropletMaterial.dispose();
      drops.dispose();
      root.clear();
    },
  };
}
