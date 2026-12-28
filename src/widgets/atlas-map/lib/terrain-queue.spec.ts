import { describe, expect, it } from 'vitest';
import { TerrainQueue } from './terrain-queue';

describe('terrain request scheduler', () => {
  it('serializes bakes and chooses visible fields before optional detail', () => {
    const started: string[] = [];
    const queue = new TerrainQueue<string>((_, value) => started.push(value));
    const first = queue.request('first', 'visible');
    const local = queue.request('local', 'local');
    const stage = queue.request('stage', 'stage');
    const next = queue.request('next', 'lookahead');
    const visible = queue.request('visible', 'visible');
    expect(started).toEqual(['first']);
    expect(queue.active(local)).toBeUndefined();
    queue.finish(first);
    expect(queue.active(visible)).toBe('visible');
    queue.finish(visible);
    expect(queue.active(next)).toBe('next');
    queue.finish(next);
    expect(queue.active(stage)).toBe('stage');
    queue.finish(stage);
    expect(started).toEqual(['first', 'visible', 'next', 'stage', 'local']);
  });

  it('promotes a queued future endpoint without baking it twice', () => {
    const started: number[] = [];
    const queue = new TerrainQueue<string>((id) => started.push(id));
    const first = queue.request('current', 'visible');
    queue.request('scene hill', 'stage');
    const future = queue.request('next chapter', 'lookahead');
    queue.promote(future, 'visible');
    queue.finish(first);
    expect(started).toEqual([first, future]);
  });

  it('cancels obsolete queued detail and ignores out-of-order responses', () => {
    const started: number[] = [];
    const queue = new TerrainQueue((id) => started.push(id));
    const active = queue.request('active', 'local');
    const old = queue.request('old region', 'local');
    const next = queue.request('new state', 'visible');
    expect(queue.discardQueued((value) => value === 'old region')).toEqual(['old region']);
    queue.finish(old);
    expect(started).toEqual([active]);
    queue.finish(active);
    expect(started).toEqual([active, next]);
    queue.stop();
    queue.finish(next);
    queue.request('ignored', 'visible');
    expect(started).toEqual([active, next]);
  });
  it('can discard speculation without cancelling promoted or active endpoints', () => {
    const started: string[] = [];
    const queue = new TerrainQueue<string>((_, value) => started.push(value));
    const first = queue.request('active', 'lookahead');
    queue.request('future', 'lookahead');
    const required = queue.request('promoted', 'lookahead');
    queue.promote(required, 'visible');
    expect(queue.discardQueued((_, urgency) => urgency === 'lookahead')).toEqual(['future']);
    queue.finish(first);
    expect(started).toEqual(['active', 'promoted']);
  });
});
