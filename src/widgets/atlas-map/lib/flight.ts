import type { CameraKeyframe, WorldTransition } from '@entities/atlas';
import { ease } from './atmosphere';

interface Waypoint extends CameraKeyframe {
  at: number;
}
const point = (
  at: number,
  x: number,
  y: number,
  span: number,
  tilt: number,
  bearing = 0,
): Waypoint => ({
  at,
  x,
  y,
  span,
  tilt,
  bearing,
});

/** Match the second impact with a direct edit between the two sites.
 * They stand 1350 atlas units apart, while the impacts are just over a second apart.
 * Panning at that speed makes both disappear; a deliberate edit is gentler. */
export const LAMP_SCENE_CUT = 0.357;
const LAMPS_NORTH = [
  point(0, 400, 650, 1800, 0.28),
  point(0.095, 400, 260, 1000, 0.53),
  point(0.18, 391, 151, 620, 0.93, -0.17),
  point(0.25, 345, 151, 580, 1.03, -0.19),
  point(0.33, 289, 140, 580, 0.94, -0.1),
  point(LAMP_SCENE_CUT, 282, 141, 580, 0.89, -0.08),
];
// The local story approaches Esgaroth from the north, then returns to the
// same lake basin. A low oblique atlas flight is only a framing device;
// the actual dragon and burning city belong to the dedicated stage.
const SMAUG_FLIGHT = [
  point(0, 1542, 195, 270, 0.12),
  point(0.11, 1542, 215, 150, 0.22),
  point(0.19, 1540, 216, 115, 0.28),
  point(0.43, 1540, 216, 115, 0.28),
  point(0.8, 1540, 216, 115, 0.28),
  point(0.88, 1543, 225, 190, 0.18),
  point(1, 1545, 205, 270, 0.08),
];
// Same mountain-valley geography before and after the battle. The regional
// stage handles the interpreted armies; no world-state changes are implied.
const FIVE_ARMIES_FLIGHT = [
  point(0, 1542, 174, 310, 0.12),
  point(0.11, 1540, 169, 185, 0.22),
  point(0.19, 1540, 167, 140, 0.29),
  point(0.4, 1540, 168, 140, 0.29),
  point(0.8, 1540, 168, 140, 0.29),
  point(0.88, 1541, 171, 205, 0.18),
  point(1, 1544, 177, 310, 0.08),
];
const FLIGHTS: Record<string, readonly Waypoint[]> = {
  // Cut from Illuin (above) to Ormal while the second column is already breaking.
  // Hold the strike and debris, then retreat to see the world change.
  trees: [
    point(LAMP_SCENE_CUT, 475, 1490, 580, 0.96, 0.12),
    point(0.43, 515, 1500, 580, 0.92, 0.16),
    point(0.49, 520, 1480, 720, 0.84, 0.12),
    point(0.61, 440, 1080, 1460, 0.65, 0.03),
    point(0.72, 200, 780, 2700, 0.42),
    point(1, 100, 760, 2700, 0.25),
  ],
  // Descend to the same grove long enough to see both crowns drain; the next
  // moonlit shot lifts toward the east above the mountains and distant sea.
  beleriand: [
    point(0, -1120, 760, 480, 0.38),
    point(0.11, -1142, 755, 280, 0.7, -0.1),
    point(0.205, -1142, 754, 190, 0.99, -0.28),
    point(0.35, -1142, 748, 180, 1.05, -0.17),
    point(0.45, -1142, 751, 190, 1.02, -0.04),
    point(0.57, -1120, 735, 425, 0.85),
    point(0.82, -120, 690, 2350, 0.5),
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
  // Circle the breach from the western sea, then track the surge across the
  // island. Once the coasts are drowned, linger on Meneltarma instead of leaving
  // the subject before its last ridges disappear. Only then rise to the globe.
  exile: [
    point(0, -475, 765, 1450, 0.28),
    point(0.13, -525, 771, 1050, 0.5, -0.08),
    point(0.24, -553, 762, 780, 0.8, -0.22),
    point(0.34, -500, 805, 650, 1.01, -0.24),
    point(0.46, -475, 830, 610, 1.04, -0.1),
    point(0.57, -469, 818, 575, 1.06, 0.07),
    point(0.66, -474, 792, 500, 1.05, 0.16),
    point(0.72, -440, 788, 630, 0.88, 0.11),
    point(0.79, -240, 742, 1330, 0.52, 0.02),
    point(0.89, 130, 700, 2550, 0.22),
    point(0.94, 180, 690, 2820, 0.18),
    point(1, 200, 690, 2900, 0.16),
  ],
  // Descend across Mordor, keeping Mount Doom in the foreground. The eye makes
  // one measured orbit while the tower loses crown, shaft and base, following
  // the collapse before retreating over the devastated plain.
  renewed: [
    point(0, 1500, 850, 1280, 0.26),
    point(0.13, 1550, 870, 910, 0.48, -0.05),
    point(0.23, 1605, 870, 570, 0.78, -0.15),
    point(0.34, 1640, 860, 375, 1.01, -0.27),
    point(0.46, 1650, 860, 295, 1.06, -0.18),
    point(0.58, 1660, 855, 285, 1.08, -0.05),
    point(0.7, 1658, 858, 305, 1.02, 0.1),
    point(0.78, 1650, 862, 385, 0.9, 0.15),
    point(0.88, 1570, 840, 810, 0.53, 0.03),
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
    bearing: (a.bearing ?? 0) + ((b.bearing ?? 0) - (a.bearing ?? 0)) * k,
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
  const path =
    event.localScene === 'smaug-local'
      ? SMAUG_FLIGHT
      : event.localScene === 'five-armies-local'
        ? FIVE_ARMIES_FLIGHT
        : event.to === 'trees' && phase < LAMP_SCENE_CUT
          ? LAMPS_NORTH
          : FLIGHTS[event.to];
  const times = path.map((p) => p.at);
  const along = (value: (p: Waypoint) => number) => curve(times, path.map(value), clamp(phase));
  // Waypoint spans reserve a horizontal envelope for phones. On wider screens,
  // increase it in proportion to the frame's aspect, preserving vertical room
  // for the oblique relief and landmarks. Never crop the wider subjects on phones.
  const composed =
    event.to === 'exile' ||
    event.to === 'renewed' ||
    event.to === 'trees' ||
    event.to === 'beleriand';
  const minimum = event.to === 'exile' || event.to === 'numenor' ? 1 : composed ? 0.84 : 0.88;
  const tilt = along((p) => p.tilt);
  // A tall screen has much more room above the horizon than a wide one.
  // Lower the pitch and lift the landmark's composition slightly, rather than
  // spending a third of the phone on featureless sky or blocking it with the caption.
  const portrait = composed ? (1 - ease(0.55, 1.1, aspect)) * ease(0.62, 1, tilt) : 0;
  return {
    x: along((p) => p.x),
    y: along((p) => p.y) + (event.to === 'beleriand' ? 5 : 16) * portrait,
    span:
      Math.exp(along((p) => Math.log(p.span))) *
      Math.max(minimum, aspect * (composed ? 0.74 : 0.79)),
    tilt: tilt - 0.15 * portrait,
    bearing: along((p) => p.bearing ?? 0),
  };
}
