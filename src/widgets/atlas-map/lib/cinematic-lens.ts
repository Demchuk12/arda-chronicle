import type { CameraKeyframe, WorldTransition } from '@entities/atlas';
import { ease } from './atmosphere';
import { lampAngle } from './elder-motion';
import { LAMP_SCENE_CUT } from './flight';

export interface CinematicLens {
  /** Field of view in degrees; Three.js expects the vertical angle. */
  fov: number;
  distance: number;
  elevation: number;
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  /** An orbit about the landmark in the map's horizontal plane. */
  bearing: number;
  sinBearing: number;
  cosBearing: number;
  tanVertical: number;
  tanHorizontal: number;
  near: number;
  far: number;
  /** At the horizon the ground mesh ends here, lost in air. */
  terrainFar: number;
}

/** Only the low-angle chapters use perspective; the map and the globe stay orthographic.
 * A narrowing field of view tends towards the atlas camera before handing back control.
 */
export function cinematicLens(
  view: CameraKeyframe,
  aspect: number,
  event: WorldTransition | undefined,
  phase: number,
): CinematicLens | undefined {
  if (
    !event ||
    event.localScene ||
    !['numenor', 'exile', 'renewed', 'trees', 'beleriand'].includes(event.to)
  )
    return;
  // Finish the flat-earth flight before the sphere appears; its own projection
  // handles the globe's limb. This also gives the reverse journey the same camera.
  const beforeGlobe =
    event.to === 'exile'
      ? 1 - ease(0.69, 0.77, phase)
      : event.to === 'trees' || event.to === 'beleriand'
        ? 1 - ease(0.55, 0.68, phase)
        : 1;
  const weight = ease(0.4, 0.94, view.tilt) * beforeGlobe;
  if (weight <= 0.002) return;

  const maxFov = Math.min(58, (Math.atan(Math.tan((42 * Math.PI) / 180) / aspect) * 360) / Math.PI);
  const fov = Math.max(0.25, maxFov * weight);
  const tanVertical = Math.tan((fov * Math.PI) / 360);
  const tanHorizontal = tanVertical * aspect;
  const distance = view.span / (2 * tanHorizontal);
  // Look toward the structures rather than their feet. These are atlas-scale
  // composition offsets, not measured elevations of Tolkien's buildings.
  const focus =
    event.to === 'renewed'
      ? 69 * (1 - 0.54 * ease(0.52, 0.78, phase))
      : event.to === 'exile'
        ? 23 * (1 - 0.45 * ease(0.58, 0.76, phase))
        : event.to === 'trees'
          ? 33 + 114 * Math.cos(lampAngle(phase < LAMP_SCENE_CUT ? 0 : 1, phase))
          : event.to === 'beleriand'
            ? 52 - 10 * ease(0.2, 0.5, phase)
            : 26;
  const elevation = focus * weight;
  const bearing = (view.bearing ?? 0) * weight;
  const sinBearing = Math.sin(bearing);
  const cosBearing = Math.cos(bearing);
  const horizontal = Math.sin(view.tilt) * distance;
  const eyeX = view.x + sinBearing * horizontal;
  const eyeY = view.y + cosBearing * horizontal;
  const eyeZ = elevation + Math.cos(view.tilt) * distance;
  const terrainReach = Math.max(1150, view.span * 2.4);
  const cameraReach = Math.max(2500, view.span * 4.2);

  return {
    fov,
    distance,
    elevation,
    eyeX,
    eyeY,
    eyeZ,
    bearing,
    sinBearing,
    cosBearing,
    tanVertical,
    tanHorizontal,
    near: Math.max(0.8, distance - cameraReach),
    far: distance + cameraReach,
    terrainFar: distance + terrainReach,
  };
}
