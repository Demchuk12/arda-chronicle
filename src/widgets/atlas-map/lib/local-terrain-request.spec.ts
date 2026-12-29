import { describe, expect, it } from 'vitest';
import {
  coversLocalTerrain,
  LocalTerrainRequest,
  localTerrainTarget,
  type LocalTerrainView,
  type LocalTerrainLocation,
} from './local-terrain-request';
import { TerrainQueue } from './terrain-queue';

const view = (changes: Partial<LocalTerrainView> = {}): LocalTerrainView => ({
  x: 1000,
  y: 600,
  span: 200,
  height: 150,
  state: 'exile',
  ...changes,
});

describe('local relief coverage', () => {
  it('keeps the existing local resolution levels and overview padding', () => {
    for (const [span, level] of [
      [99, 260],
      [100, 450],
      [229, 450],
      [230, 640],
      [399, 640],
      [400, 1120],
      [849, 1120],
      [850, 1900],
      [1450, 1900],
    ]) {
      const current = view({ span, height: span / 2 });
      expect(localTerrainTarget(current)).toEqual({
        state: 'exile',
        region: { x: 1000 - level / 2, y: 600 - level / 2, width: level, height: level },
      });
    }
    expect(localTerrainTarget(view({ span: 1451 }))).toBeUndefined();
    expect(localTerrainTarget(view({ height: 1451 }))).toBeUndefined();
  });

  it('reuses a pending or cached tile across small movements, not across its padding', () => {
    const location = localTerrainTarget(view())!;
    expect(coversLocalTerrain(location, view({ x: 1030, y: 630 }))).toBe(true);
    // 450 detail level: (450−200)/2 − 63 = 62 world units.
    expect(coversLocalTerrain(location, view({ x: 1061 }))).toBe(true);
    expect(coversLocalTerrain(location, view({ x: 1062 }))).toBe(false);
    expect(coversLocalTerrain(location, view({ x: 1200 }))).toBe(false);
    expect(coversLocalTerrain(location, view({ state: 'ringil-inland' }))).toBe(false);
    expect(coversLocalTerrain(location, view({ span: 230 }))).toBe(false);
  });

  it('invalidates a stationary camera when the actual viewport height changes', () => {
    const location = localTerrainTarget(view())!;
    expect(coversLocalTerrain(location, view({ height: 160 }))).toBe(true);
    expect(coversLocalTerrain(location, view({ height: 600 }))).toBe(false);
    expect(localTerrainTarget(view({ height: 600 }))?.region.width).toBe(1120);
    expect(coversLocalTerrain(location, view({ height: 1500 }))).toBe(false);
  });
});

describe('local relief request invalidation', () => {
  it('lets the serial active bake finish, drops stale queued work and accepts only the latest reply', () => {
    const started: { id: number; location: LocalTerrainLocation }[] = [];
    const queue = new TerrainQueue<LocalTerrainLocation>((id, location) =>
      started.push({ id, location }),
    );
    const wanted = new LocalTerrainRequest();

    const request = (viewport: LocalTerrainView) => {
      const target = localTerrainTarget(viewport)!;
      const id = queue.request(target, 'local');
      wanted.start(id, target);
      return id;
    };
    const retarget = (viewport: LocalTerrainView) => {
      expect(wanted.staleFor(viewport)).toBe(true);
      queue.discardQueued(() => true);
      wanted.clear();
      return request(viewport);
    };
    const first = request(view());
    expect(wanted.pending).toBe(true);
    expect(wanted.staleFor(view({ x: 1020 }))).toBe(false);
    expect(wanted.accepts(first)).toBe(true);

    const outdatedQueued = retarget(view({ x: 1300 }));
    const latest = retarget(view({ x: 1600 }));
    // No new worker message while the original bake is active.
    expect(started.map(({ id }) => id)).toEqual([first]);
    expect(queue.active(first)).toBeDefined();
    expect(wanted.accepts(first)).toBe(false);
    expect(wanted.accepts(outdatedQueued)).toBe(false);
    expect(wanted.accepts(latest)).toBe(true);

    // Renderer uses this guard before constructing textures, but still
    // finishes the serial queue for an ignored response.
    const allocated: number[] = [];
    const complete = (id: number) => {
      if (wanted.accepts(id)) {
        allocated.push(id);
        wanted.clear();
      }
      queue.finish(id);
    };
    complete(first);
    expect(allocated).toEqual([]);
    expect(started.map(({ id }) => id)).toEqual([first, latest]);
    complete(latest);
    expect(allocated).toEqual([latest]);
    expect(wanted.pending).toBe(false);
  });

  it('rejects a reply after returning to an overview or cancelling a scene', () => {
    const wanted = new LocalTerrainRequest();
    wanted.start(1, localTerrainTarget(view())!);
    expect(wanted.staleFor(view({ span: 1600 }))).toBe(true);
    wanted.clear();
    expect(wanted.accepts(1)).toBe(false);
    expect(wanted.pending).toBe(false);
  });
});
