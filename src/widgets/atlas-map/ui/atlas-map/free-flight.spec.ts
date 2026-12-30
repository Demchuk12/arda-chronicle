import { WORLD, type CameraKeyframe } from '@entities/atlas';
import { describe, expect, it } from 'vitest';
import { EXPLORATION_LIMITS, type ExplorationView } from '../../lib/exploration-lens';
import {
  blendFlight,
  flightFromMap,
  flightFromLink,
  flightKeyAction,
  flightLandmarkGuide,
  FreeFlightController,
  panFlight,
  stepFlight,
} from './free-flight';

const map: CameraKeyframe = { x: 1000, y: 700, span: 1000, tilt: 0 };

function fakeClock(reduce = false) {
  let now = 0;
  let serial = 0;
  const callbacks = new Map<number, FrameRequestCallback>();
  return {
    request: (callback: FrameRequestCallback) => {
      const id = ++serial;
      callbacks.set(id, callback);
      return id;
    },
    cancel: (id: number) => void callbacks.delete(id),
    now: () => now,
    reduced: () => reduce,
    pending: () => callbacks.size,
    advance: (frames: number, milliseconds = 16) => {
      for (let i = 0; i < frames; i++) {
        now += milliseconds;
        const active = [...callbacks.values()];
        callbacks.clear();
        active.forEach((callback) => callback(now));
      }
    },
  };
}

describe('interactive atlas flight', () => {
  it('starts at the real map target and constrains world, pitch and horizontal span', () => {
    const view = flightFromMap(map);
    expect(view).toMatchObject({
      x: 1000,
      y: 700,
      span: 1000,
      tilt: 0.66,
      bearing: 0,
      explore: true,
    });

    const far = panFlight(view, 1e6, -1e6);
    expect(far.x).toBe(WORLD.x + WORLD.width);
    expect(far.y).toBe(WORLD.y + WORLD.height);
    expect(stepFlight(view, 'zoom-in', 100).span).toBe(EXPLORATION_LIMITS.minSpan);
    expect(stepFlight(view, 'zoom-out', 100).span).toBe(EXPLORATION_LIMITS.maxSpan);
    expect(stepFlight(view, 'pitch-down', 100).tilt).toBe(EXPLORATION_LIMITS.minTilt);
    expect(stepFlight(view, 'pitch-up', 100).tilt).toBe(EXPLORATION_LIMITS.maxTilt);
  });

  it('uses screen-relative pan and the shortest heading interpolation', () => {
    const north = flightFromMap(map);
    expect(panFlight(north, 30, 40)).toMatchObject({ x: 1030, y: 660 });
    const west = { ...north, bearing: Math.PI / 2 };
    const moved = panFlight(west, 30, 40);
    expect(moved.x).toBeCloseTo(960);
    expect(moved.y).toBeCloseTo(670);
    const from = { ...north, bearing: Math.PI * 0.95 };
    const to = { ...north, bearing: -Math.PI * 0.95 };
    expect(Math.abs(blendFlight(from, to, 0.5).bearing)).toBeCloseTo(Math.PI);
  });

  it('describes approximate plan offsets relative to the live flight heading, never the eye', () => {
    const north = flightFromMap(map);
    expect(flightLandmarkGuide(north, { x: 1000, y: 700 })).toBe('Біля центру огляду');
    const east = { x: 1032, y: 700 };
    expect(flightLandmarkGuide(north, east)).toBe('≈ 30 од. карти · праворуч');
    expect(flightLandmarkGuide({ ...north, bearing: -Math.PI / 2 }, east)).toBe(
      '≈ 30 од. карти · попереду',
    );
    expect(flightLandmarkGuide({ ...north, bearing: Math.PI / 2 }, east)).toBe(
      '≈ 30 од. карти · позаду',
    );
    const moved = panFlight(north, 30, 0);
    expect(flightLandmarkGuide(moved, east)).toBe('Біля центру огляду');
    expect(flightLandmarkGuide(north, { x: 970, y: 670 })).toBe(
      '≈ 40 од. карти · попереду ліворуч',
    );
  });

  it('responds to taps, drag, zoom and held keyboard motion; settles and cancels cleanly', () => {
    const clock = fakeClock();
    const published: ExplorationView[] = [];
    const controller = new FreeFlightController(map, (view) => published.push(view), clock);
    controller.press('pan-up');
    controller.release('pan-up');
    clock.advance(100);
    expect(controller.view.y).toBeLessThan(700);
    expect(clock.pending()).toBe(0);
    const beforeDrag = controller.view.x;
    controller.drag(30, 0, 1000);
    clock.advance(100);
    expect(controller.view.x).toBeLessThan(beforeDrag);
    const beforeZoom = controller.view.span;
    controller.wheel(-80);
    clock.advance(100);
    expect(controller.view.span).toBeLessThan(beforeZoom);

    controller.press('orbit-right');
    clock.advance(25);
    expect(controller.view.bearing).toBeLessThan(0);
    controller.stopMotion();
    const stopped = controller.view;
    clock.advance(60);
    expect(controller.view).toBe(stopped);
    expect(clock.pending()).toBe(0);

    controller.command('reset');
    clock.advance(100);
    expect(controller.view).toEqual(flightFromMap(map));
    expect(clock.pending()).toBe(0);
    controller.press('pan-right');
    const count = published.length;
    controller.dispose();
    clock.advance(100);
    expect(published).toHaveLength(count);
    expect(clock.pending()).toBe(0);
  });

  it('restores explicit map or oblique links and cancels stale held motion', () => {
    const clock = fakeClock();
    const link = { x: 450, y: 490, span: 720, tilt: 0.7, bearing: -1.2 };
    const controller = new FreeFlightController(map, () => undefined, clock, link);
    expect(controller.view).toEqual(flightFromLink(link));
    controller.press('pan-up');
    clock.advance(10);
    expect(clock.pending()).toBe(1);
    const second = { x: -340, y: 600, span: 500 };
    controller.setPose(second);
    expect(controller.view).toEqual(flightFromLink(second));
    expect(controller.view.tilt).toBe(0.66);
    expect(clock.pending()).toBe(0);
    clock.advance(30);
    expect(controller.view).toEqual(flightFromLink(second));
    controller.command('zoom-in');
    clock.advance(100);
    controller.command('reset');
    clock.advance(100);
    expect(controller.view).toEqual(flightFromLink(second));
  });

  it('does not snap a live camera when its own rounded share URL is published', () => {
    const clock = fakeClock(true);
    const link = { x: 450.004, y: 490.001, span: 720.003, tilt: 0.70001, bearing: -1.20002 };
    const controller = new FreeFlightController(map, () => undefined, clock, link);
    const actual = controller.view;
    controller.setPose({ x: 450, y: 490, span: 720, tilt: 0.7, bearing: -1.2 });
    expect(controller.view).toBe(actual);
  });

  it('reduced motion applies keyboard and phone control changes immediately', () => {
    const clock = fakeClock(true);
    const controller = new FreeFlightController(map, () => undefined, clock);
    expect(flightKeyAction('ArrowUp')).toBe('pan-up');
    expect(flightKeyAction('Q')).toBe('orbit-left');
    expect(flightKeyAction('R')).toBe('pitch-up');
    expect(flightKeyAction('+')).toBe('zoom-in');
    expect(flightKeyAction('Enter')).toBeUndefined();
    controller.press('pan-right');
    expect(controller.view.x).toBeGreaterThan(1000);
    controller.command('zoom-in');
    expect(controller.view.span).toBeLessThan(1000);
    controller.command('reset');
    expect(controller.view).toEqual(flightFromMap(map));
    expect(clock.pending()).toBe(0);
  });
});
