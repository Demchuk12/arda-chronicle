import { WORLD } from '@entities/atlas';
import type { CameraLink } from '../model/historical-snapshot.types';

/**
 * This envelope is for shared atlas coordinates, not the particular 3D lens.
 * The map's normal minimum D3 scale is 0.36; deep place plans may zoom much
 * further than the ordinary maximum. A renderer must still constrain the
 * resulting transform for its actual viewport, era and flight mode.
 */
export const CAMERA_LINK_BOUNDS = {
  x: { min: WORLD.x, max: WORLD.x + WORLD.width },
  y: { min: WORLD.y, max: WORLD.y + WORLD.height },
  span: { min: 1, max: Math.floor((WORLD.width / 0.36) * 100) / 100 },
  tilt: { min: 0, max: 1.2 },
  bearing: { min: -Math.PI, max: Math.PI },
} as const;

const NUMBER = /^-?\d{1,6}(?:\.\d{1,6})?$/;
const MAX_LINK_LENGTH = 80;

const inRange = (value: number, min: number, max: number) =>
  Number.isFinite(value) && min <= value && value <= max;

function validCamera(camera: CameraLink): boolean {
  const { x, y, span, tilt, bearing } = camera;
  const bounds = CAMERA_LINK_BOUNDS;
  if (
    !inRange(x, bounds.x.min, bounds.x.max) ||
    !inRange(y, bounds.y.min, bounds.y.max) ||
    !inRange(span, bounds.span.min, bounds.span.max)
  )
    return false;
  if (tilt === undefined && bearing !== undefined) return false;
  return (
    (tilt === undefined || inRange(tilt, bounds.tilt.min, bounds.tilt.max)) &&
    (bearing === undefined || inRange(bearing, bounds.bearing.min, bounds.bearing.max))
  );
}

function bounded(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Safe programmatic normalization; unlike decoding, clamps out-of-bounds finite values. */
export function clampCameraLink(camera: CameraLink): CameraLink | null {
  const { x, y, span, tilt, bearing } = camera;
  if (![x, y, span].every(Number.isFinite)) return null;
  if (tilt === undefined && bearing !== undefined) return null;
  if (tilt !== undefined && !Number.isFinite(tilt)) return null;
  if (bearing !== undefined && !Number.isFinite(bearing)) return null;
  const bounds = CAMERA_LINK_BOUNDS;
  const plan = {
    x: bounded(x, bounds.x.min, bounds.x.max),
    y: bounded(y, bounds.y.min, bounds.y.max),
    span: bounded(span, bounds.span.min, bounds.span.max),
  };
  return tilt === undefined
    ? plan
    : {
        ...plan,
        tilt: bounded(tilt, bounds.tilt.min, bounds.tilt.max),
        bearing: bounded(bearing ?? 0, bounds.bearing.min, bounds.bearing.max),
      };
}

function round(value: number, precision: number, min: number, max: number): string {
  const factor = 10 ** precision;
  // Round inward at non-decimal bounds such as ±π so encoded links are valid.
  const quantized =
    bounded(Math.round(value * factor), Math.ceil(min * factor), Math.floor(max * factor)) / factor;
  return String(quantized === 0 ? 0 : quantized);
}

/** Orientation fields are an explicit indication of a flight camera, not a normal map pan. */
export function isFlightCameraLink(camera: CameraLink): boolean {
  return camera.tilt !== undefined && (camera.tilt !== 0 || (camera.bearing ?? 0) !== 0);
}

/**
 * Canonical cam query value: x,y,span for plan; x,y,span,tilt,bearing for a
 * nonzero oblique camera. No URI encoding here: use URLSearchParams, which
 * preserves the date, journey, place and unrelated query parameters.
 */
export function encodeCameraLink(camera: CameraLink): string | undefined {
  if (!validCamera(camera)) return undefined;
  const bounds = CAMERA_LINK_BOUNDS;
  const values = [
    round(camera.x, 2, bounds.x.min, bounds.x.max),
    round(camera.y, 2, bounds.y.min, bounds.y.max),
    round(camera.span, 2, bounds.span.min, bounds.span.max),
  ];
  if (isFlightCameraLink(camera)) {
    values.push(
      round(camera.tilt!, 4, bounds.tilt.min, bounds.tilt.max),
      round(camera.bearing ?? 0, 4, bounds.bearing.min, bounds.bearing.max),
    );
    // If tiny angles round to zero, the canonical value is a plan camera.
    if (values[3] === '0' && values[4] === '0') values.length = 3;
  }
  return values.join(',');
}

/**
 * Pure URL decoding. Untrusted values must be complete, finite and in bounds;
 * never silently coerce malformed strings or clamp invalid incoming links.
 * Presence of valid orientation fields does not start flight/UI on its own.
 */
export function decodeCameraLink(value: string | null | undefined): CameraLink | null {
  if (!value || value.length > MAX_LINK_LENGTH) return null;
  const tokens = value.split(',');
  if ((tokens.length !== 3 && tokens.length !== 5) || !tokens.every((token) => NUMBER.test(token)))
    return null;
  const [x, y, span, tilt, bearing] = tokens.map(Number);
  const plan = { x, y, span };
  const camera = tokens.length === 5 ? { ...plan, tilt, bearing } : plan;
  if (!validCamera(camera)) return null;
  return isFlightCameraLink(camera) ? camera : plan;
}
