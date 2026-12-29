/** Ground-relative, random-access rock and dust trajectories for the local
 * reconstruction. Scene units and compression of time are interpretive. */
type Ground = (x: number, z: number) => number;
export type GroundPoint = readonly [number, number];

export interface MasonryContact {
  release: number;
  impact: number;
  source: readonly [number, number, number];
  ground: GroundPoint;
  size: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function smooth(a: number, b: number, v: number) {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Find a finite downhill route on the actual terrain, near the outward
 * momentum of the fragment. A natural bench arrests the rolling stone. */
export function chipRunout(
  start: GroundPoint,
  direction: number,
  distance: number,
  groundHeight: Ground,
): readonly GroundPoint[] {
  const route: GroundPoint[] = [start];
  const segments = Math.max(1, Math.ceil(distance / 8));
  const step = distance / segments;
  if (step < 0.001) return route;
  let heading = direction;
  for (let i = 0; i < segments; i++) {
    const [x, z] = route[route.length - 1];
    const ground = groundHeight(x, z);
    // Momentum biases the first step; subsequent travel follows the local
    // steepest available descent, without reversing abruptly.
    let best: GroundPoint | undefined;
    let bestScore = 0.035 * step;
    let bestHeading = heading;
    for (const bend of [0, -0.43, 0.43, -0.87, 0.87, -1.3, 1.3]) {
      const next = heading + bend;
      const sample: GroundPoint = [x + step * Math.cos(next), z + step * Math.sin(next)];
      const descent = ground - groundHeight(...sample);
      const score = descent - Math.abs(bend) * step * 0.075;
      if (score > bestScore) {
        best = sample;
        bestScore = score;
        bestHeading = next;
      }
    }
    if (!best) break;
    route.push(best);
    heading = bestHeading;
  }
  return route;
}

export function runoutAt(route: readonly GroundPoint[], progress: number): GroundPoint {
  const t = clamp(progress) * (route.length - 1);
  const i = Math.floor(t);
  if (i === route.length - 1) return route[i];
  return [mix(route[i][0], route[i + 1][0], t - i), mix(route[i][1], route[i + 1][1], t - i)];
}

/** A rolling powder cloud is born from the masonry's own contact point.
 * Its height is relative to local terrain throughout its horizontal travel,
 * including beneath the cliffs, rather than to the fortress's summit plane.
 * The billow may partially intersect the terrain (dust is born on it). */
export function impactDustPose(
  contact: MasonryContact,
  phase: number,
  angle: number,
  seed: number,
  drift: number,
  groundHeight: Ground,
) {
  const lifespan = Math.max(0.06, Math.min(0.29 + 0.06 * drift, 0.985 - contact.impact));
  const age = clamp((phase - contact.impact) / lifespan);
  const run = (100 + 220 * drift) * (1 - (1 - age) ** 2);
  const x = contact.ground[0] + Math.cos(angle) * run + 27 * age;
  const z = contact.ground[1] + Math.sin(angle) * run - 16 * age;
  const size = (53 + contact.size * 0.83 + 155 * age) * (0.82 + 0.32 * seed);
  const height = 6 + (18 + 12 * seed) * Math.sin(Math.PI * age) + size * 0.2;
  return {
    x,
    y: groundHeight(x, z) + height,
    z,
    size,
    age,
    opacity:
      Number(phase >= contact.impact) *
      smooth(0, 0.09, age) *
      (1 - smooth(0.32, 1, age)) *
      (0.39 + 0.24 * seed),
  };
}
