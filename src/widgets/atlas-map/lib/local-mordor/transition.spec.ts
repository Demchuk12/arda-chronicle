import { describe, expect, it, vi } from 'vitest';
import {
  localSceneFor,
  localStageFrame,
  LOCAL_STAGE_WINDOW,
  OptionalLocalStage,
} from './transition';

const flush = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

describe('optional historical local scenes', () => {
  it('arms only the three authored local chapter endpoints', () => {
    expect(localSceneFor('beleriand')).toBe('two-trees-local');
    expect(localSceneFor('exile')).toBe('numenor-local');
    expect(localSceneFor('renewed')).toBe('barad-dur-local');
    for (const state of ['lamps', 'trees', 'remnants', 'numenor', undefined] as const) {
      expect(localSceneFor(state)).toBeUndefined();
    }
  });

  it('covers the change of renderer direction with an identical opaque cloud', () => {
    const { approach, enter, reveal, departure, exit, clear } = LOCAL_STAGE_WINDOW;
    expect(localStageFrame(approach)).toEqual({ local: false, veil: 0 });
    expect(localStageFrame(enter)).toEqual({ local: true, veil: 1 });
    expect(localStageFrame(enter - 0.00001).veil).toBeCloseTo(1);
    expect(localStageFrame(reveal)).toEqual({ local: true, veil: 0 });
    expect(localStageFrame(departure)).toEqual({ local: true, veil: 0 });
    expect(localStageFrame(exit - 0.00001).veil).toBeCloseTo(1);
    expect(localStageFrame(exit)).toEqual({ local: false, veil: 1 });
    expect(localStageFrame(clear)).toEqual({ local: false, veil: 0 });
  });

  it('uses a preloaded scene for the whole window and disposes it on the next chapter', async () => {
    const loader = new OptionalLocalStage<{ dispose: () => void }>();
    const asset = { dispose: vi.fn() };
    loader.prepare(async () => asset);
    expect(loader.state).toBe('loading');
    await flush();
    expect(loader.state).toBe('ready');
    expect(loader.frame(0.1)).toBeUndefined();
    expect(loader.frame(0.2)).toEqual({ asset, local: true, veil: 1 });
    expect(loader.frame(0.8)).toEqual({ asset, local: false, veil: 1 });
    expect(loader.frame(0.9)).toBeUndefined();
    loader.cancel();
    loader.cancel();
    expect(asset.dispose).toHaveBeenCalledOnce();
    expect(loader.state).toBe('idle');
  });

  it('does not cut into the local scene when a lazy chunk arrives after the deadline', async () => {
    const loader = new OptionalLocalStage<{ dispose: () => void }>();
    const asset = { dispose: vi.fn() };
    let resolve!: (value: typeof asset) => void;
    loader.prepare(() => new Promise((done) => (resolve = done)));
    await flush();
    expect(loader.frame(LOCAL_STAGE_WINDOW.approach)).toBeUndefined();
    expect(loader.state).toBe('fallback');
    resolve(asset);
    await flush();
    expect(loader.frame(0.4)).toBeUndefined();
    expect(loader.state).toBe('fallback');
    expect(asset.dispose).toHaveBeenCalledOnce();
  });

  it('rejects stale asset completions after cancellation or replacement', async () => {
    const loader = new OptionalLocalStage<{ dispose: () => void }>();
    const stale = { dispose: vi.fn() },
      fresh = { dispose: vi.fn() };
    let resolve!: (value: typeof stale) => void;
    loader.prepare(() => new Promise((done) => (resolve = done)));
    await flush();
    loader.cancel();
    loader.prepare(async () => fresh);
    resolve(stale);
    await flush();
    expect(stale.dispose).toHaveBeenCalledOnce();
    expect(loader.frame(0.5)?.asset).toBe(fresh);
    loader.abandon();
    expect(fresh.dispose).toHaveBeenCalledOnce();
    expect(loader.frame(0.6)).toBeUndefined();
    expect(loader.state).toBe('fallback');
  });

  it('disposes immediately when a skip cancels pending GPU warmup', async () => {
    const loader = new OptionalLocalStage<{ dispose: () => void }>();
    const asset = { dispose: vi.fn() };
    let finish!: () => void;
    loader.prepare(
      async () => asset,
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    await flush();
    expect(loader.state).toBe('loading');
    loader.cancel();
    expect(asset.dispose).toHaveBeenCalledOnce();
    finish();
    await flush();
    expect(loader.state).toBe('idle');
    expect(asset.dispose).toHaveBeenCalledOnce();
  });
  it('falls back on failed imports and lets later chapters try again', async () => {
    const loader = new OptionalLocalStage<{ dispose: () => void }>();
    loader.prepare(async () => {
      throw Error('offline');
    });
    await flush();
    expect(loader.state).toBe('fallback');
    expect(loader.frame(0.3)).toBeUndefined();
    loader.prepare(async () => ({ dispose: vi.fn() }));
    await flush();
    expect(loader.frame(0.3)?.local).toBe(true);
  });
});
