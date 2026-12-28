import { describe, expect, it } from 'vitest';
import { TRANSITIONS, type CameraKeyframe } from '@entities/atlas';
import { flight } from './flight';
import { cinematicLens, type CinematicLens } from './cinematic-lens';

/** Project a landmark into the cinematic frustum, in normalized screen coordinates. */
function screen(
  view: CameraKeyframe,
  lens: CinematicLens,
  [x, y, z]: readonly [number, number, number],
) {
  const up = (view.y - y) * Math.cos(view.tilt) + (z - lens.elevation) * Math.sin(view.tilt);
  const depth =
    lens.distance + (view.y - y) * Math.sin(view.tilt) - (z - lens.elevation) * Math.cos(view.tilt);
  return [(x - view.x) / (depth * lens.tanHorizontal), up / (depth * lens.tanVertical), depth];
}

describe('Cinematic framing', () => {
  const downfall = TRANSITIONS.find((event) => event.to === 'exile')!;
  const renewed = TRANSITIONS.find((event) => event.to === 'renewed')!;
  const island = TRANSITIONS.find((event) => event.to === 'numenor')!;

  it('hands the map and the rounding world back to the orthographic projection', () => {
    for (const aspect of [0.55, 1.6]) {
      expect(cinematicLens(flight(downfall, aspect, 0.5), aspect, undefined, 0.5)).toBeUndefined();
      expect(cinematicLens(flight(downfall, aspect, 0), aspect, downfall, 0)).toBeUndefined();
      expect(cinematicLens(flight(downfall, aspect, 0.73), aspect, downfall, 0.73)).toBeUndefined();
      expect(cinematicLens(flight(renewed, aspect, 1), aspect, renewed, 1)).toBeUndefined();
    }
  });

  it.each([0.5, 0.65, 1.6, 1.9, 2.05])(
    'holds the island silhouette during the surge at aspect %s',
    (aspect) => {
      // Conservative coastline envelopes, not a claim of geographical precision.
      const bounds = [
        [-715, 765, 0],
        [-220, 765, 0],
        [-470, 540, 0],
        [-470, 995, 0],
        [-474, 765, 125],
      ] as const;
      for (const phase of [0.39, 0.47, 0.55, 0.62]) {
        const view = flight(downfall, aspect, phase);
        const lens = cinematicLens(view, aspect, downfall, phase)!;
        expect(lens).toBeDefined();
        for (const point of bounds) {
          const [x, y, depth] = screen(view, lens, point);
          expect(depth).toBeGreaterThan(lens.near);
          expect(Math.abs(x)).toBeLessThan(0.94);
          expect(Math.abs(y)).toBeLessThan(0.94);
        }
      }
    },
  );

  it.each([0.5, 0.65, 1.6, 1.9, 2.05])(
    'holds tower summit and volcanic cone in the climax at aspect %s',
    (aspect) => {
      // The crown envelope allows a generous height above the ground mesh.
      const landmarks = [
        [1700, 864, 144],
        [1700, 864, 26],
        [1580, 944, 81],
      ] as const;
      for (const phase of [0.35, 0.43, 0.51, 0.59, 0.63]) {
        const view = flight(renewed, aspect, phase);
        const lens = cinematicLens(view, aspect, renewed, phase)!;
        expect(lens).toBeDefined();
        for (const point of landmarks) {
          const [x, y, depth] = screen(view, lens, point);
          expect(depth).toBeGreaterThan(lens.near);
          expect(Math.abs(x)).toBeLessThan(0.94);
          expect(Math.abs(y)).toBeLessThan(0.94);
        }
      }
    },
  );

  it('uses real depth and preserves a distant horizon in a low-angle shot', () => {
    const view = flight(renewed, 2.05, 0.55);
    const lens = cinematicLens(view, 2.05, renewed, 0.55)!;
    expect(lens.fov).toBeGreaterThan(40);
    expect(lens.terrainFar).toBeGreaterThan(lens.distance + 1000);
    // The upward edge of the wide frustum sees sky, not merely a slanted map.
    expect(view.tilt + Math.atan(lens.tanVertical)).toBeGreaterThan(Math.PI / 2);
    // A second landmark of equal width close to the camera appears larger.
    expect(screen(view, lens, [view.x + 10, view.y + 50, lens.elevation])[0]).toBeGreaterThan(
      screen(view, lens, [view.x + 10, view.y - 50, lens.elevation])[0],
    );
    expect(cinematicLens(flight(island, 1.6, 0.53), 1.6, island, 0.53)?.fov).toBeGreaterThan(40);
  });
});
