import { MathUtils, Raycaster, Vector3, Mesh } from 'three';
import type { CityView, GroundStation } from '../config/cities';

export const EYE_HEIGHT = 1.75;
const MAX_PITCH = MathUtils.degToRad(78);
const MIN_FIELD = 24;
const MAX_FIELD = 82;

export interface GroundLook {
  readonly eye: Vector3;
  readonly focusDistance: number;
  readonly field: number;
  readonly portraitField: number;
  yaw: number;
  pitch: number;
  magnification: number;
}

/** Raycast the actually loaded (desktop or phone) model once per station. A
 * rebuilt asset may no longer have a walkable surface here: fail closed to its
 * safe orbit rather than placing the camera inside a new wall or canopy. */
export function standingEye(station: GroundStation, meshes: readonly Mesh[]): Vector3 | undefined {
  const [east, north] = station.point;
  const ray = new Raycaster(
    // Start well above every currently reconstructed city, so a tall roof or
    // tree introduced in a rebuilt mesh cannot be missed by a short local ray.
    new Vector3(east, station.elevation + 4000, -north),
    new Vector3(0, -1, 0),
    0,
    4003,
  );
  const surface = ray.intersectObjects([...meshes], false)[0];
  if (!surface || Math.abs(surface.point.y - station.elevation) > 1.2) return undefined;
  const kind =
    surface.object instanceof Mesh ? surface.object.geometry.getAttribute('_kind') : undefined;
  // The decoded city mesh identifies grass, stone paving, soil and natural rock;
  // a roof, tree, standing person or water is not a walking surface.
  if (kind && surface.face && ![5, 6, 7, 14].includes(kind.getX(surface.face.a))) return undefined;
  return new Vector3(east, surface.point.y + EYE_HEIGHT, -north);
}

export function groundLook(view: CityView, eye: Vector3): GroundLook | undefined {
  if (!view.ground) return undefined;
  const [east, north, height] = view.at;
  const delta = new Vector3(east, height, -north).sub(eye);
  const focusDistance = delta.length();
  if (!Number.isFinite(focusDistance) || focusDistance < 2) return undefined;
  return {
    eye: eye.clone(),
    focusDistance,
    field: view.ground.field,
    portraitField: view.ground.portraitField,
    yaw: Math.atan2(-delta.z, delta.x),
    pitch: MathUtils.clamp(
      Math.atan2(delta.y, Math.hypot(delta.x, delta.z)),
      -MAX_PITCH,
      MAX_PITCH,
    ),
    magnification: 1,
  };
}

/** The eye remains stationary: turning changes only the direction, never the
 * position. Optical zoom means even a maximum pinch cannot cross a wall. */
export function turnGround(look: GroundLook, yaw: number, pitch: number) {
  if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return;
  look.yaw = Math.atan2(Math.sin(look.yaw + yaw), Math.cos(look.yaw + yaw));
  look.pitch = MathUtils.clamp(look.pitch + pitch, -MAX_PITCH, MAX_PITCH);
}

export function zoomGround(look: GroundLook, factor: number) {
  if (!Number.isFinite(factor) || factor <= 0) return;
  look.magnification = MathUtils.clamp(look.magnification * factor, 0.72, 2.8);
}

export function groundField(look: GroundLook, aspect: number): number {
  const field = MathUtils.lerp(
    look.portraitField,
    look.field,
    MathUtils.smoothstep(aspect, 0.55, 1.2),
  );
  const radians = MathUtils.degToRad(field) / 2;
  return MathUtils.clamp(
    MathUtils.radToDeg(2 * Math.atan(Math.tan(radians) / look.magnification)),
    MIN_FIELD,
    MAX_FIELD,
  );
}

export function groundTarget(look: GroundLook) {
  const flat = Math.cos(look.pitch) * look.focusDistance;
  return new Vector3(
    look.eye.x + flat * Math.cos(look.yaw),
    look.eye.y + Math.sin(look.pitch) * look.focusDistance,
    look.eye.z - flat * Math.sin(look.yaw),
  );
}
