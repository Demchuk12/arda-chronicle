import type { CameraKeyframe } from '@entities/atlas';
import type { CameraLink } from '@features/historical-snapshots';
import { sameCameraPosition } from './map-camera';
import { clampExplorationView, type ExplorationView } from '../../lib/exploration-lens';

export type FreeFlightAction =
  | 'pan-up'
  | 'pan-down'
  | 'pan-left'
  | 'pan-right'
  | 'orbit-left'
  | 'orbit-right'
  | 'pitch-up'
  | 'pitch-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'reset';

type MotionAction = Exclude<FreeFlightAction, 'reset'>;

const KEY_ACTIONS: Readonly<Record<string, MotionAction>> = {
  w: 'pan-up',
  arrowup: 'pan-up',
  s: 'pan-down',
  arrowdown: 'pan-down',
  a: 'pan-left',
  arrowleft: 'pan-left',
  d: 'pan-right',
  arrowright: 'pan-right',
  q: 'orbit-left',
  e: 'orbit-right',
  r: 'pitch-up',
  f: 'pitch-down',
  '+': 'zoom-in',
  '=': 'zoom-in',
  '-': 'zoom-out',
  _: 'zoom-out',
};

export function flightKeyAction(key: string): MotionAction | undefined {
  return KEY_ACTIONS[key.toLowerCase()];
}

/** Begin at the ordinary map's target, not at an invented landmark or height. */
export function flightFromMap(view: CameraKeyframe): ExplorationView {
  return clampExplorationView({ ...view, tilt: 0.66, bearing: 0, explore: true });
}

/** Explicit links carry the internal radians; plan-only links use the
 * ordinary flight starting orientation rather than interpreting zero as tilt. */
export function flightFromLink(camera: CameraLink): ExplorationView {
  return clampExplorationView({
    ...camera,
    tilt: camera.tilt ?? 0.66,
    bearing: camera.bearing ?? 0,
    explore: true,
  });
}

/** Horizontal and vertical movement is measured in the camera's screen plane.
 * At zero bearing, screen-right is east and screen-up is north. */
export function panFlight(view: ExplorationView, right: number, up: number): ExplorationView {
  const c = Math.cos(view.bearing);
  const s = Math.sin(view.bearing);
  return clampExplorationView({
    ...view,
    x: view.x + c * right - s * up,
    y: view.y - s * right - c * up,
  });
}

/** An approximate orientation from the atlas target, not from the elevated eye.
 * This is a plan offset, never a projected screen marker or surveyed distance. */
export function flightLandmarkGuide(
  view: ExplorationView,
  point: { x: number; y: number },
): string {
  const dx = point.x - view.x;
  const dy = point.y - view.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 5) return 'Біля центру огляду';

  // Inverse of panFlight: convert the map vector to camera-relative right/up.
  const c = Math.cos(view.bearing);
  const s = Math.sin(view.bearing);
  const right = c * dx - s * dy;
  const up = -s * dx - c * dy;
  const angle = Math.atan2(right, up);
  const directions = [
    'попереду',
    'попереду праворуч',
    'праворуч',
    'позаду праворуч',
    'позаду',
    'позаду ліворуч',
    'ліворуч',
    'попереду ліворуч',
  ];
  const direction = directions[(Math.round(angle / (Math.PI / 4)) + 8) % 8];
  return `≈ ${Math.round(distance / 5) * 5} од. карти · ${direction}`;
}

export function stepFlight(
  view: ExplorationView,
  action: MotionAction,
  strength = 1,
): ExplorationView {
  const movement = view.span * 0.12 * strength;
  switch (action) {
    case 'pan-up':
      return panFlight(view, 0, movement);
    case 'pan-down':
      return panFlight(view, 0, -movement);
    case 'pan-left':
      return panFlight(view, -movement, 0);
    case 'pan-right':
      return panFlight(view, movement, 0);
    case 'orbit-left':
      return clampExplorationView({ ...view, bearing: view.bearing + (Math.PI / 12) * strength });
    case 'orbit-right':
      return clampExplorationView({ ...view, bearing: view.bearing - (Math.PI / 12) * strength });
    case 'pitch-up':
      return clampExplorationView({ ...view, tilt: view.tilt + 0.12 * strength });
    case 'pitch-down':
      return clampExplorationView({ ...view, tilt: view.tilt - 0.12 * strength });
    case 'zoom-in':
      return clampExplorationView({ ...view, span: view.span / Math.pow(1.2, strength) });
    case 'zoom-out':
      return clampExplorationView({ ...view, span: view.span * Math.pow(1.2, strength) });
  }
}

function bearingDelta(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function flightClose(a: ExplorationView, b: ExplorationView): boolean {
  return (
    Math.abs(a.x - b.x) < 0.025 &&
    Math.abs(a.y - b.y) < 0.025 &&
    Math.abs(a.span - b.span) < 0.035 &&
    Math.abs(a.tilt - b.tilt) < 0.0002 &&
    Math.abs(bearingDelta(a.bearing, b.bearing)) < 0.0002
  );
}

export function blendFlight(
  from: ExplorationView,
  to: ExplorationView,
  portion: number,
): ExplorationView {
  if (portion >= 1 || flightClose(from, to)) return to;
  const t = Math.max(0, portion);
  return clampExplorationView({
    ...from,
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    span: from.span * Math.pow(to.span / from.span, t),
    tilt: from.tilt + (to.tilt - from.tilt) * t,
    bearing: from.bearing + bearingDelta(from.bearing, to.bearing) * t,
  });
}

interface FlightClock {
  request(callback: FrameRequestCallback): number;
  cancel(id: number): void;
  now(): number;
  reduced(): boolean;
}

function browserClock(): FlightClock {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    request: (callback) => requestAnimationFrame(callback),
    cancel: (id) => cancelAnimationFrame(id),
    now: () => performance.now(),
    reduced: () => motion.matches,
  };
}

/** A short, damped interpolation to a user-controlled target. It never runs
 * endlessly at rest, overshoots bounds or advances the historical story clock. */
export class FreeFlightController {
  private initial: ExplorationView;
  private current: ExplorationView;
  private target: ExplorationView;
  private readonly held = new Set<MotionAction>();
  private frame = 0;
  private last = 0;
  private disposed = false;

  constructor(
    mapView: CameraKeyframe,
    private readonly changed: (view: ExplorationView) => void,
    private readonly clock: FlightClock = browserClock(),
    explicit?: CameraLink,
  ) {
    this.initial = explicit ? flightFromLink(explicit) : flightFromMap(mapView);
    this.current = this.initial;
    this.target = this.initial;
    this.changed(this.current);
  }

  get view(): ExplorationView {
    return this.current;
  }

  /** Navigation/restoration is exact, not a damped user command. Cancel
   * earlier held keys and make reset return to the newly requested anchor. */
  setPose(camera: CameraLink): void {
    if (this.disposed) return;
    const next = flightFromLink(camera);
    if (
      sameCameraPosition(this.current, next) &&
      Math.abs(this.current.tilt - next.tilt) <= 0.0001 &&
      Math.abs(bearingDelta(this.current.bearing, next.bearing)) <= 0.0001
    )
      return;
    this.stopMotion();
    this.initial = next;
    this.target = next;
    this.publish(next);
  }

  command(action: FreeFlightAction): void {
    if (this.disposed) return;
    if (action === 'reset') {
      this.held.clear();
      this.target = this.initial;
    } else this.target = stepFlight(this.target, action);
    this.move();
  }

  press(action: MotionAction): void {
    if (this.disposed) return;
    if (this.clock.reduced()) {
      this.command(action);
      return;
    }
    if (!this.held.has(action)) {
      this.held.add(action);
      // Even a quick keyboard tap before the next animation frame is useful.
      this.target = stepFlight(this.target, action, 0.33);
    }
    this.move();
  }

  release(action: MotionAction): void {
    this.held.delete(action);
  }

  drag(dx: number, dy: number, width: number): void {
    if (this.disposed || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const unitsPerPixel = this.current.span / Math.max(1, width);
    this.target = panFlight(this.target, -dx * unitsPerPixel, dy * unitsPerPixel);
    this.move();
  }

  wheel(pixels: number): void {
    if (this.disposed || !Number.isFinite(pixels)) return;
    const amount = Math.max(-0.5, Math.min(0.5, pixels / 450));
    this.target = clampExplorationView({
      ...this.target,
      span: this.target.span * Math.exp(amount),
    });
    this.move();
  }

  /** Clear held controls and any remaining interpolation on blur/visibility. */
  stopMotion(): void {
    this.held.clear();
    this.clock.cancel(this.frame);
    this.frame = 0;
    this.target = this.current;
  }

  dispose(): void {
    this.disposed = true;
    this.stopMotion();
  }

  private publish(view: ExplorationView): void {
    if (this.disposed || this.current === view) return;
    const previous = this.current;
    this.current = view;
    if (
      previous.x === view.x &&
      previous.y === view.y &&
      previous.span === view.span &&
      previous.tilt === view.tilt &&
      previous.bearing === view.bearing
    )
      return;
    this.changed(view);
  }

  private move(): void {
    if (this.disposed) return;
    if (this.clock.reduced()) {
      this.clock.cancel(this.frame);
      this.frame = 0;
      this.held.clear();
      this.publish(this.target);
      return;
    }
    if (!this.frame) {
      this.last = this.clock.now();
      this.frame = this.clock.request(this.tick);
    }
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    if (this.disposed) return;
    if (this.clock.reduced()) {
      this.held.clear();
      this.publish(this.target);
      return;
    }
    const seconds = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    for (const action of this.held) this.target = stepFlight(this.target, action, seconds * 4.5);
    if (!flightClose(this.current, this.target)) {
      this.publish(blendFlight(this.current, this.target, 1 - Math.exp(-seconds * 13)));
    } else this.publish(this.target);
    if (this.held.size || !flightClose(this.current, this.target))
      this.frame = this.clock.request(this.tick);
    else this.publish(this.target);
  };
}
