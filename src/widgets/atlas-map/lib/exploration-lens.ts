import { WORLD, type CameraKeyframe } from '@entities/atlas';
import type { CinematicLens } from './cinematic-lens';

export const EXPLORATION_LIMITS = {
  minSpan: 180,
  maxSpan: 2200,
  minTilt: 0.35,
  maxTilt: 0.95,
} as const;

export type ExplorationView = CameraKeyframe & { explore: true; bearing: number };

function clamp(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

/** Constrain only an explicitly open exploration view. Coordinates remain in
 * the atlas's own units and heading is measured from a southward eye. */
export function clampExplorationView(view: CameraKeyframe): ExplorationView {
  const x = clamp(view.x, WORLD.x, WORLD.x + WORLD.width, WORLD.x + WORLD.width / 2);
  const y = clamp(view.y, WORLD.y, WORLD.y + WORLD.height, WORLD.y + WORLD.height / 2);
  const span = clamp(view.span, EXPLORATION_LIMITS.minSpan, EXPLORATION_LIMITS.maxSpan, 720);
  const tilt = clamp(view.tilt, EXPLORATION_LIMITS.minTilt, EXPLORATION_LIMITS.maxTilt, 0.72);
  const angle = view.bearing ?? 0;
  const bearing = !Number.isFinite(angle)
    ? 0
    : angle >= -Math.PI && angle <= Math.PI
      ? angle
      : Math.atan2(Math.sin(angle), Math.cos(angle));
  if (
    view.explore === true &&
    x === view.x &&
    y === view.y &&
    span === view.span &&
    tilt === view.tilt &&
    bearing === view.bearing
  ) {
    // The resting renderer memoizes the live camera by identity.
    return view as ExplorationView;
  }
  return { x, y, span, tilt, bearing, explore: true };
}

/**
 * Perspective over the real atlas heightfield, with a horizontal span at the
 * target plane. This has no date, event, staged meshes, or catastrophe phase.
 * Terrain units are reconstructed map units, not real-world metres.
 */
export function explorationLens(view: CameraKeyframe, aspect: number): CinematicLens | undefined {
  if (!view.explore) return;
  const camera = clampExplorationView(view);
  aspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const { x, y, span, tilt, bearing } = camera;
  // Keep a comfortable vertical field in portrait, and limit horizontal
  // distortion in landscape. Lift the close-shot target slightly above sea
  // level and prevent a steep zoom from putting the eye inside the relief.
  const elevation = 36 * Math.max(0, Math.min(1, (720 - span) / 540));
  const cosTilt = Math.cos(tilt);
  const tanHorizontalMax = Math.min(
    Math.tan((40 * Math.PI) / 180),
    Math.tan((58 * Math.PI) / 360) * aspect,
  );
  const distance = Math.max(span / (2 * tanHorizontalMax), (160 - elevation) / cosTilt);
  const tanHorizontal = span / (2 * distance);
  const tanVertical = tanHorizontal / aspect;
  const fov = (Math.atan(tanVertical) * 360) / Math.PI;
  const sinBearing = Math.sin(bearing);
  const cosBearing = Math.cos(bearing);
  const horizontal = Math.sin(tilt) * distance;
  const terrainFar = distance + Math.max(1150, span * 2.4);

  return {
    fov,
    distance,
    elevation,
    eyeX: x + sinBearing * horizontal,
    eyeY: y + cosBearing * horizontal,
    eyeZ: elevation + cosTilt * distance,
    bearing,
    sinBearing,
    cosBearing,
    tanVertical,
    tanHorizontal,
    near: Math.max(0.9, distance * 0.005),
    far: terrainFar + Math.max(500, span),
    terrainFar,
  };
}
