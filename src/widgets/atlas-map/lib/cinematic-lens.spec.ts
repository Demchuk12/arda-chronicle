import { describe, expect, it } from 'vitest';
import { TRANSITIONS, type CameraKeyframe } from '@entities/atlas';
import { PerspectiveCamera, Vector3 } from 'three';
import { flight, LAMP_SCENE_CUT } from './flight';
import { lampAngle } from './elder-motion';
import { cinematicLens, type CinematicLens } from './cinematic-lens';

/** Project a landmark into the cinematic frustum, in normalized screen coordinates. */
function screen(
  view: CameraKeyframe,
  lens: CinematicLens,
  [x, y, z]: readonly [number, number, number],
) {
  const east = x - view.x;
  const north = view.y - y;
  const side = east * lens.cosBearing + north * lens.sinBearing;
  const forward = north * lens.cosBearing - east * lens.sinBearing;
  const up = forward * Math.cos(view.tilt) + (z - lens.elevation) * Math.sin(view.tilt);
  const depth =
    lens.distance + forward * Math.sin(view.tilt) - (z - lens.elevation) * Math.cos(view.tilt);
  return [side / (depth * lens.tanHorizontal), up / (depth * lens.tanVertical), depth];
}

describe('Cinematic framing', () => {
  const downfall = TRANSITIONS.find((event) => event.to === 'exile')!;
  const renewed = TRANSITIONS.find((event) => event.to === 'renewed')!;
  const island = TRANSITIONS.find((event) => event.to === 'numenor')!;

  it('hands the map and the rounding world back to the orthographic projection', () => {
    for (const aspect of [0.55, 1.6]) {
      expect(cinematicLens(flight(downfall, aspect, 0.5), aspect, undefined, 0.5)).toBeUndefined();
      expect(cinematicLens(flight(downfall, aspect, 0), aspect, downfall, 0)).toBeUndefined();
      expect(cinematicLens(flight(downfall, aspect, 0.77), aspect, downfall, 0.77)).toBeUndefined();
      expect(cinematicLens(flight(renewed, aspect, 1), aspect, renewed, 1)).toBeUndefined();
    }
  });

  it.each([0.46, 0.5, 0.65, 1.6, 1.9, 2.05])(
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
      for (const phase of [0.37, 0.44, 0.51]) {
        const view = flight(downfall, aspect, phase);
        const lens = cinematicLens(view, aspect, downfall, phase)!;
        expect(lens).toBeDefined();
        for (const point of bounds) {
          const [x, y, depth] = screen(view, lens, point);
          expect(depth).toBeGreaterThan(lens.near);
          expect(Math.abs(x)).toBeLessThan(0.94);
          expect(Math.abs(y), JSON.stringify({ phase, point, x, y })).toBeLessThan(0.94);
        }
      }
      // At the late close shot the island is already being submerged. Follow
      // its last central ridges rather than framing a now-empty coastline.
      for (const phase of [0.58, 0.64, 0.69]) {
        const view = flight(downfall, aspect, phase);
        const lens = cinematicLens(view, aspect, downfall, phase)!;
        for (const point of [
          [-474, 765, 125],
          [-550, 750, 42],
          [-420, 825, 38],
        ] as const) {
          const [x, y, depth] = screen(view, lens, point);
          expect(depth).toBeGreaterThan(lens.near);
          expect(Math.abs(x)).toBeLessThan(0.94);
          expect(Math.abs(y)).toBeLessThan(0.94);
        }
      }
    },
  );

  it.each([0.46, 0.5, 0.65, 1.6, 1.9, 2.05])(
    'holds tower summit and volcanic cone in the climax at aspect %s',
    (aspect) => {
      // The crown envelope allows a generous height above the ground mesh.
      for (const phase of [0.35, 0.43, 0.51, 0.59, 0.63, 0.72]) {
        const landmarks = [
          [1700, 864, phase < 0.52 ? 152 : phase < 0.63 ? 124 : 88],
          [1700, 864, 26],
          [1580, 944, 81],
        ] as const;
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

  it.each([0.46, 0.65, 1.6, 2.05])(
    'frames both falling Lamps and the Two Trees in the local shots at aspect %s',
    (aspect) => {
      const lamps = TRANSITIONS.find((event) => event.to === 'trees')!;
      const trees = TRANSITIONS.find((event) => event.to === 'beleriand')!;
      for (const phase of [0.19, 0.25, 0.33, 0.355, 0.365, 0.4, 0.43, 0.5]) {
        const view = flight(lamps, aspect, phase);
        const lens = cinematicLens(view, aspect, lamps, phase)!;
        const south = phase < LAMP_SCENE_CUT ? 0 : 1;
        const y = south ? 1490 : 140;
        const angle = lampAngle(south, phase);
        for (const point of [
          [400, y, 35],
          [400 + Math.sin(angle) * 270, y, 60 + Math.cos(angle) * 270],
        ] as const) {
          const [sx, sy, depth] = screen(view, lens, point);
          expect(depth).toBeGreaterThan(lens.near);
          expect(Math.abs(sx)).toBeLessThan(0.96);
          expect(Math.abs(sy), JSON.stringify({ phase, aspect, point, sx, sy })).toBeLessThan(0.96);
        }
      }
      for (const phase of [0.22, 0.35, 0.44]) {
        const view = flight(trees, aspect, phase);
        const lens = cinematicLens(view, aspect, trees, phase)!;
        for (const point of [
          [-1174, 741, 15],
          [-1174, 741, 95],
          [-1110, 750, 15],
          [-1110, 750, 88],
        ] as const) {
          const [sx, sy, depth] = screen(view, lens, point);
          expect(depth).toBeGreaterThan(lens.near);
          expect(Math.abs(sx)).toBeLessThan(0.96);
          expect(Math.abs(sy), JSON.stringify({ phase, aspect, point, sx, sy })).toBeLessThan(0.96);
        }
      }
    },
  );

  it('uses real depth, a measured orbit, and a shallower portrait shot', () => {
    const view = flight(renewed, 1.6, 0.55);
    const lens = cinematicLens(view, 1.6, renewed, 0.55)!;
    expect(lens.fov).toBeGreaterThan(40);
    expect(lens.terrainFar).toBeGreaterThan(lens.distance + 1000);
    // The upward edge of the wide frustum sees sky, not merely a slanted map.
    expect(view.tilt + Math.atan(lens.tanVertical)).toBeGreaterThan(Math.PI / 2);
    // A second landmark of equal width close to the camera appears larger.
    const point = (side: number, forward: number) =>
      [
        view.x + side * lens.cosBearing - forward * lens.sinBearing,
        view.y - side * lens.sinBearing - forward * lens.cosBearing,
        lens.elevation,
      ] as const;
    expect(screen(view, lens, point(10, -50))[0]).toBeGreaterThan(
      screen(view, lens, point(10, 50))[0],
    );
    const phone = flight(renewed, 0.46, 0.55);
    const phoneLens = cinematicLens(phone, 0.46, renewed, 0.55)!;
    expect(phone.tilt + Math.atan(phoneLens.tanVertical)).toBeLessThan(Math.PI / 2 - 0.05);
    expect(
      Math.abs(cinematicLens(flight(renewed, 1.6, 0.34), 1.6, renewed, 0.34)!.bearing),
    ).toBeGreaterThan(0.18);
    expect(cinematicLens(flight(island, 1.6, 0.53), 1.6, island, 0.53)?.fov).toBeGreaterThan(40);
  });

  it('matches Three.js world projection and keeps the landmark motion continuous', () => {
    const aspect = 1.6;
    let previous: number[] | undefined;
    for (let step = 180; step <= 420; step++) {
      const phase = step / 600;
      const view = flight(renewed, aspect, phase);
      const lens = cinematicLens(view, aspect, renewed, phase)!;
      const landmark = [1700, 864, 65] as const;
      const projected = screen(view, lens, landmark);
      if (previous)
        expect(Math.hypot(projected[0] - previous[0], projected[1] - previous[1])).toBeLessThan(
          0.025,
        );
      previous = projected;
      if (step % 30 !== 0) continue;
      const camera = new PerspectiveCamera(lens.fov, aspect, lens.near, lens.far);
      camera.position.set(lens.eyeX, -lens.eyeY, lens.eyeZ);
      camera.rotation.set(view.tilt, 0, lens.bearing, 'ZYX');
      camera.updateMatrixWorld();
      const real = new Vector3(landmark[0], -landmark[1], landmark[2]).project(camera);
      expect(real.x).toBeCloseTo(projected[0], 6);
      expect(real.y).toBeCloseTo(projected[1], 6);
    }
  });
});
