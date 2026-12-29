import { describe, expect, it } from 'vitest';
import {
  CAMERA_LINK_BOUNDS,
  clampCameraLink,
  decodeCameraLink,
  encodeCameraLink,
  isFlightCameraLink,
} from '../index';

describe('camera sharing URL codec', () => {
  it('round trips a broad and close 2D camera without a flight indicator', () => {
    expect(encodeCameraLink({ x: -475, y: 765, span: 3800, tilt: 0, bearing: 0 })).toBe(
      '-475,765,3800',
    );
    expect(decodeCameraLink('-475,765,3800')).toEqual({ x: -475, y: 765, span: 3800 });
    const close = { x: 1540.0123, y: 216.2345, span: 12.3456 };
    const encoded = encodeCameraLink(close)!;
    expect(encoded).toBe('1540.01,216.23,12.35');
    expect(decodeCameraLink(encoded)).toEqual({ x: 1540.01, y: 216.23, span: 12.35 });
    expect(isFlightCameraLink(decodeCameraLink(encoded)!)).toBe(false);
    expect(encodeCameraLink(decodeCameraLink(encoded)!)).toBe(encoded);
  });

  it('retains opt-in finite flight orientation in radians with reusable precision', () => {
    const flight = { x: 400, y: 650, span: 580, tilt: 1.023456, bearing: -0.234567 };
    const encoded = encodeCameraLink(flight)!;
    expect(encoded).toBe('400,650,580,1.0235,-0.2346');
    const decoded = decodeCameraLink(encoded)!;
    expect(decoded.tilt).toBeCloseTo(flight.tilt, 4);
    expect(decoded.bearing).toBeCloseTo(flight.bearing, 4);
    expect(isFlightCameraLink(decoded)).toBe(true);
    expect(encodeCameraLink(decoded)).toBe(encoded);
    expect(encodeCameraLink({ x: 0, y: 0, span: 100, tilt: 0.7 })).toBe('0,0,100,0.7,0');
    expect(encodeCameraLink({ x: 0, y: 0, span: 100, tilt: 0.000001 })).toBe('0,0,100');
    expect(decodeCameraLink('0,0,100,0,0')).toEqual({ x: 0, y: 0, span: 100 });
  });

  it('rejects malformed, nonfinite, partial and out-of-bounds external values', () => {
    const invalid = [
      null,
      undefined,
      '',
      '0,0',
      '0,0,1,0.4',
      '0,0,1,0.4,0,0',
      '0,,100',
      ' 0,0,100',
      '0,0,100 ',
      'Infinity,0,100',
      'NaN,0,100',
      '0,0,Infinity',
      '0,0,0',
      '0,0,-10',
      '-1800.1,0,100',
      '3000.01,0,100',
      '0,-600.1,100',
      '0,2600.1,100',
      '0,0,13333.34',
      '0,0,100,-0.1,0',
      '0,0,100,1.21,0',
      '0,0,100,1,3.2',
      '0,0,100,1,-3.2',
      '1e3,0,100',
      '0x10,0,100',
      '1234567,0,100',
      '0,0,1.1234567',
      '0,0,100&place=barad-dur',
      '0'.repeat(200),
    ];
    for (const value of invalid) expect(decodeCameraLink(value), String(value)).toBeNull();
    expect(encodeCameraLink({ x: NaN, y: 0, span: 100 })).toBeUndefined();
    expect(encodeCameraLink({ x: 0, y: 0, span: 100, bearing: 1 })).toBeUndefined();
  });

  it('clamps programmatic finite values, preserving exact allowed bounds after quantization', () => {
    const clamped = clampCameraLink({ x: -9000, y: 8000, span: 40000, tilt: 3, bearing: 4 })!;
    expect(clamped).toEqual({
      x: CAMERA_LINK_BOUNDS.x.min,
      y: CAMERA_LINK_BOUNDS.y.max,
      span: CAMERA_LINK_BOUNDS.span.max,
      tilt: CAMERA_LINK_BOUNDS.tilt.max,
      bearing: CAMERA_LINK_BOUNDS.bearing.max,
    });
    const shared = decodeCameraLink(encodeCameraLink(clamped)!)!;
    expect(shared.bearing).toBeLessThanOrEqual(Math.PI);
    expect(shared.bearing).toBeCloseTo(Math.PI, 3);
    expect(clampCameraLink({ x: 0, y: 0, span: -5 })).toEqual({ x: 0, y: 0, span: 1 });
    expect(clampCameraLink({ x: 0, y: 0, span: NaN })).toBeNull();
    expect(clampCameraLink({ x: 0, y: 0, span: 1, tilt: Infinity })).toBeNull();
    expect(clampCameraLink({ x: 0, y: 0, span: 1, bearing: 0 })).toBeNull();
  });

  it('works with URLSearchParams without changing journey/date/place query values', () => {
    const params = new URLSearchParams(
      't=FA-587&journey=great-journey&step=2&place=angband&keep=x',
    );
    params.set('cam', encodeCameraLink({ x: 125, y: 520, span: 1780 })!);
    const read = new URLSearchParams(params.toString());
    expect(read.get('t')).toBe('FA-587');
    expect(read.get('journey')).toBe('great-journey');
    expect(read.get('step')).toBe('2');
    expect(read.get('place')).toBe('angband');
    expect(read.get('keep')).toBe('x');
    expect(decodeCameraLink(read.get('cam'))).toEqual({ x: 125, y: 520, span: 1780 });
  });
});
