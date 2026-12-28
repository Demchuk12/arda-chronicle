import type { CameraKeyframe, WorldTransition } from '@entities/atlas';
import { ease } from './atmosphere';

export interface CinematicLens {
  /** Field of view in degrees; Three.js expects the vertical angle. */
  fov: number;
  distance: number;
  elevation: number;
  eyeY: number;
  eyeZ: number;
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
  if (event?.to !== 'numenor' && event?.to !== 'exile' && event?.to !== 'renewed') return;
  // Finish the flat-earth flight before the sphere appears; its own projection
  // handles the globe's limb. This also gives the reverse journey the same camera.
  const beforeGlobe = event.to === 'exile' ? 1 - ease(0.65, 0.73, phase) : 1;
  const weight = ease(0.4, 0.94, view.tilt) * beforeGlobe;
  if (weight <= 0.002) return;

  const maxFov = Math.min(58, (Math.atan(Math.tan((42 * Math.PI) / 180) / aspect) * 360) / Math.PI);
  const fov = Math.max(0.25, maxFov * weight);
  const tanVertical = Math.tan((fov * Math.PI) / 360);
  const tanHorizontal = tanVertical * aspect;
  const distance = view.span / (2 * tanHorizontal);
  // Look toward the structures rather than their feet. These are atlas-scale
  // composition offsets, not measured elevations of Tolkien's buildings.
  const elevation = (event.to === 'renewed' ? 52 : 26) * weight;
  const eyeY = view.y + Math.sin(view.tilt) * distance;
  const eyeZ = elevation + Math.cos(view.tilt) * distance;
  const terrainReach = Math.max(1150, view.span * 2.4);
  const cameraReach = Math.max(2500, view.span * 4.2);

  return {
    fov,
    distance,
    elevation,
    eyeY,
    eyeZ,
    tanVertical,
    tanHorizontal,
    near: Math.max(0.8, distance - cameraReach),
    far: distance + cameraReach,
    terrainFar: distance + terrainReach,
  };
}
