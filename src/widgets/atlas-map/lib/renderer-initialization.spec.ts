import { describe, expect, it, vi } from 'vitest';
import { RendererInitialization } from './renderer-initialization';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((ok, no) => {
    resolve = ok;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe('WebGL renderer initialization ownership', () => {
  it('never publishes a pre-loss import after the restored context has started its new journey', async () => {
    const initialization = new RendererInitialization();
    const oldImport = deferred<string>();
    const newImport = deferred<string>();
    const create = vi.fn((module: string, current: () => boolean) => ({
      module,
      current,
      dispose: vi.fn(),
    }));
    const publish = vi.fn();
    const failed = vi.fn();
    let usable = true;
    const request = (load: () => Promise<string>) => ({
      load,
      usable: () => usable,
      create,
      publish,
      failed,
    });

    const old = initialization.run(request(() => oldImport.promise));
    // A loss while import() is held invalidates that generation immediately.
    usable = false;
    initialization.cancel();
    usable = true;
    const restored = initialization.run(request(() => newImport.promise));
    newImport.resolve('restored');
    await restored;
    oldImport.resolve('before-loss');
    await old;

    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith('restored', expect.any(Function));
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0][0].module).toBe('restored');
    expect(failed).not.toHaveBeenCalled();
  });

  it('disposes a just-created candidate if its generation became stale during construction', async () => {
    const initialization = new RendererInitialization();
    const asset = { dispose: vi.fn() };
    const publish = vi.fn();
    const failed = vi.fn();
    await initialization.run({
      usable: () => true,
      load: async () => 'module',
      create: () => {
        initialization.cancel();
        return asset;
      },
      publish,
      failed,
    });
    expect(asset.dispose).toHaveBeenCalledOnce();
    expect(publish).not.toHaveBeenCalled();
    expect(failed).not.toHaveBeenCalled();
  });

  it('ignores a rejected obsolete import and prevents loading after route destruction', async () => {
    const initialization = new RendererInitialization();
    const held = deferred<string>();
    const create = vi.fn(() => ({ dispose: vi.fn() }));
    const publish = vi.fn();
    const failed = vi.fn();
    const load = vi.fn(() => held.promise);
    const request = { usable: () => true, load, create, publish, failed };
    const pending = initialization.run(request);
    initialization.close();
    held.reject(new Error('late failed import'));
    await pending;
    await initialization.run(request);
    expect(load).toHaveBeenCalledOnce();
    expect(create).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
    expect(failed).not.toHaveBeenCalled();
  });

  it('does not construct when the underlying context is lost before the notification arrives', async () => {
    const initialization = new RendererInitialization();
    const held = deferred<string>();
    let usable = true;
    const create = vi.fn(() => ({ dispose: vi.fn() }));
    const failed = vi.fn();
    const pending = initialization.run({
      load: () => held.promise,
      usable: () => usable,
      create,
      publish: vi.fn(),
      failed,
    });
    usable = false;
    held.resolve('module');
    await pending;
    expect(create).not.toHaveBeenCalled();
    expect(failed).toHaveBeenCalledOnce();
  });

  it('invalidates old renderer callbacks before installing the next generation', async () => {
    const initialization = new RendererInitialization();
    const create = vi.fn((_module: string, current: () => boolean) => ({
      current,
      dispose: vi.fn(),
    }));
    const publish = vi.fn();
    const failed = vi.fn();
    const request = { usable: () => true, load: async () => 'module', create, publish, failed };
    await initialization.run(request);
    const first = publish.mock.calls[0][0];
    expect(first.current()).toBe(true);
    initialization.cancel();
    expect(first.current()).toBe(false);
    await initialization.run(request);
    const next = publish.mock.calls[1][0];
    expect(next.current()).toBe(true);
    expect(first.current()).toBe(false);
    initialization.close();
    expect(next.current()).toBe(false);
  });
});
