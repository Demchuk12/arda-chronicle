import type { CameraKeyframe, WorldTransition } from '@entities/atlas';

interface Waypoint extends CameraKeyframe {
  at: number;
}
const point = (at: number, x: number, y: number, span: number, tilt: number): Waypoint => ({
  at,
  x,
  y,
  span,
  tilt,
});

const FLIGHTS: Record<string, readonly Waypoint[]> = {
  // Both pillars, then the northern one as it falls, then the broken world with new seas.
  trees: [
    point(0, 400, 800, 2250, 0.5),
    point(0.28, 400, 370, 1250, 0.8),
    point(0.44, 400, 860, 2000, 0.66),
    point(0.72, 200, 780, 2700, 0.42),
    point(1, 100, 760, 2700, 0.36),
  ],
  // Close to the dying Trees, then far back for the first dawn over the continent.
  beleriand: [
    point(0, -1142, 758, 330, 0.88),
    point(0.34, -1142, 752, 240, 0.96),
    point(0.48, -1110, 735, 520, 0.8),
    point(0.78, -120, 690, 2350, 0.5),
    point(1, 150, 660, 2350, 0.4),
  ],
  // Angband breaks first, the water then drives the flight south and back to the new coast.
  remnants: [
    point(0, 60, 400, 900, 0.5),
    point(0.18, 60, 290, 690, 0.8),
    point(0.42, 0, 560, 860, 0.7),
    point(0.6, 90, 520, 960, 0.62),
    point(0.82, 150, 480, 1420, 0.38),
    point(1, 150, 480, 1420, 0.36),
  ],
  numenor: [
    point(0, -462, 790, 620, 0.62),
    point(0.34, -468, 772, 330, 0.92),
    point(0.62, -462, 778, 460, 0.8),
    point(0.86, -455, 780, 700, 0.55),
    point(1, -455, 780, 700, 0.5),
  ],
  // The chasm, the wave over the island, then the world drawn into a globe.
  exile: [
    point(0, -500, 790, 720, 0.6),
    point(0.24, -585, 790, 540, 0.84),
    point(0.44, -500, 775, 470, 0.9),
    point(0.6, -440, 770, 700, 0.74),
    point(0.83, 180, 690, 2900, 0.2),
    point(1, 200, 690, 2900, 0.16),
  ],
  renewed: [
    point(0, 1625, 912, 440, 0.84),
    point(0.3, 1622, 905, 330, 1),
    point(0.5, 1655, 850, 470, 0.98),
    point(0.7, 1620, 820, 760, 0.8),
    point(1, 1540, 800, 980, 0.5),
  ],
};

export function blend(a: CameraKeyframe, b: CameraKeyframe, t: number): CameraKeyframe {
  const k = t * t * t * (t * (t * 6 - 15) + 10);
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    span: a.span * Math.pow(b.span / a.span, k),
    tilt: a.tilt + (b.tilt - a.tilt) * k,
  };
}

/**
 * Monotone cubic through the waypoints. The camera keeps its speed across a waypoint and
 * never overshoots it, unlike a chain of eased segments that stops at each one.
 */
function curve(times: readonly number[], values: readonly number[], t: number) {
  const slope = (i: number) => (values[i + 1] - values[i]) / (times[i + 1] - times[i]);
  const tangent = (i: number) => {
    if (i === 0 || i === times.length - 1) return 0;
    const before = slope(i - 1);
    const after = slope(i);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  let i = 0;
  while (i < times.length - 2 && t > times[i + 1]) i++;
  const length = times[i + 1] - times[i];
  const u = (t - times[i]) / length;
  const v = 1 - u;
  return (
    values[i] * v * v * (1 + 2 * u) +
    values[i + 1] * u * u * (3 - 2 * u) +
    length * (tangent(i) * u * v * v - tangent(i + 1) * u * u * v)
  );
}

/** Camera of a scene at a phase, widened to keep the subject inside the frame. */
export function flight(event: WorldTransition, aspect: number, phase: number): CameraKeyframe {
  const path = FLIGHTS[event.to];
  const times = path.map((p) => p.at);
  const along = (value: (p: Waypoint) => number) => curve(times, path.map(value), phase);
  return {
    x: along((p) => p.x),
    y: along((p) => p.y),
    span: Math.exp(along((p) => Math.log(p.span))) * Math.max(0.88, aspect * 0.79),
    tilt: along((p) => p.tilt),
  };
}
