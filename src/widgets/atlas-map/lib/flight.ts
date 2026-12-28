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
  // Establish both pillars from the atlas, then lower the eye to see each fall.
  trees: [
    point(0, 400, 800, 2450, 0.28),
    point(0.28, 400, 370, 1250, 0.8),
    point(0.44, 400, 860, 2000, 0.66),
    point(0.72, 200, 780, 2700, 0.42),
    point(1, 100, 760, 2700, 0.25),
  ],
  // From the land of the Valar to the dying Trees, then far back for the first dawn.
  beleriand: [
    point(0, -1120, 760, 620, 0.38),
    point(0.17, -1142, 752, 350, 0.78),
    point(0.34, -1142, 752, 240, 0.96),
    point(0.48, -1110, 735, 520, 0.8),
    point(0.78, -120, 690, 2350, 0.5),
    point(1, 150, 660, 2350, 0.4),
  ],
  // Angband breaks first, the water then drives the flight south and back to the new coast.
  remnants: [
    point(0, 60, 400, 1250, 0.3),
    point(0.18, 60, 290, 690, 0.8),
    point(0.42, 0, 560, 860, 0.7),
    point(0.6, 90, 520, 960, 0.62),
    point(0.82, 150, 480, 1420, 0.38),
    point(1, 150, 480, 1420, 0.36),
  ],
  // From the sea to the new island: keep its shores in frame as the peak rises.
  numenor: [
    point(0, -455, 765, 1480, 0.24),
    point(0.2, -470, 748, 980, 0.52),
    point(0.43, -470, 736, 720, 1.03),
    point(0.61, -470, 736, 710, 1.14),
    point(0.78, -466, 749, 800, 0.72),
    point(1, -455, 780, 1040, 0.38),
  ],
  // The western sea and chasm first, then the island and its last high ground.
  // Hold both coasts in the frame through the surge, and pull out progressively
  // before the curved world is revealed. Camera positions are map units, not metres.
  exile: [
    point(0, -450, 760, 1640, 0.22),
    point(0.14, -505, 753, 1140, 0.5),
    point(0.28, -535, 744, 820, 0.86),
    point(0.4, -476, 735, 740, 1.06),
    point(0.54, -470, 740, 740, 1.16),
    point(0.65, -458, 748, 760, 0.95),
    point(0.78, -110, 718, 1660, 0.52),
    point(0.9, 180, 690, 2820, 0.22),
    point(1, 200, 690, 2900, 0.16),
  ],
  // See the extent of Mordor before lowering toward its citadel. Mount Doom
  // and Barad-dûr share the frame, not just an isolated tower on a hillside.
  renewed: [
    point(0, 1500, 840, 1440, 0.24),
    point(0.14, 1590, 845, 860, 0.54),
    point(0.3, 1638, 833, 470, 0.84),
    point(0.43, 1645, 835, 360, 1.1),
    point(0.56, 1650, 835, 350, 1.16),
    point(0.69, 1640, 818, 475, 0.92),
    point(0.83, 1565, 800, 850, 0.58),
    point(1, 1480, 820, 1280, 0.28),
  ],
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function blend(a: CameraKeyframe, b: CameraKeyframe, t: number): CameraKeyframe {
  t = clamp(t);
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
  const along = (value: (p: Waypoint) => number) => curve(times, path.map(value), clamp(phase));
  // Waypoint spans reserve a horizontal envelope for phones. On wider screens,
  // increase it in proportion to the frame's aspect, preserving vertical room
  // for the oblique relief and landmarks. Never crop the wider subjects on phones.
  const minimum = event.to === 'exile' || event.to === 'numenor' ? 1 : 0.88;
  return {
    x: along((p) => p.x),
    y: along((p) => p.y),
    span: Math.exp(along((p) => Math.log(p.span))) * Math.max(minimum, aspect * 0.79),
    tilt: along((p) => p.tilt),
  };
}
