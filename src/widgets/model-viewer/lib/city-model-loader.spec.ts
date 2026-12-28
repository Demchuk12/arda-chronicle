import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadCityModel } from './city-model-loader';

function model() {
  const geometry = new BoxGeometry();
  const texture = new Texture();
  const material = new MeshStandardMaterial({ map: texture });
  const another = new MeshStandardMaterial({ map: texture });
  const scene = new Group();
  const alternate = new Group();
  scene.add(new Mesh(geometry, [material, another]), new Mesh(geometry, material));
  alternate.add(new Mesh(geometry, another));
  const file = { scene, scenes: [scene, alternate] } as GLTF;
  return {
    file,
    geometry,
    texture,
    material,
    another,
    geometryDispose: vi.spyOn(geometry, 'dispose'),
    textureDispose: vi.spyOn(texture, 'dispose'),
    materialDispose: vi.spyOn(material, 'dispose'),
    anotherDispose: vi.spyOn(another, 'dispose'),
  };
}
const decodedResponse = () =>
  new Response(new Uint8Array([1, 2, 3]), {
    headers: { 'content-encoding': 'gzip' },
  });

describe('cancelable city model loading', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('does not fetch or parse a selection already cancelled', async () => {
    const fetcher = vi.fn();
    const loader = { parseAsync: vi.fn() };
    const request = new AbortController();
    request.abort();
    vi.stubGlobal('fetch', fetcher);
    await expect(loadCityModel('/model.gz', loader, request.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(fetcher).not.toHaveBeenCalled();
    expect(loader.parseAsync).not.toHaveBeenCalled();
  });

  it('forwards the signal and cancels a delayed download before decoding', async () => {
    const request = new AbortController();
    const fetcher = vi.fn((_path: string, options: RequestInit) => {
      expect(options.signal).toBe(request.signal);
      return new Promise<Response>((_resolve, reject) => {
        options.signal!.addEventListener('abort', () => reject(options.signal!.reason), {
          once: true,
        });
      });
    });
    const loader = { parseAsync: vi.fn() };
    vi.stubGlobal('fetch', fetcher);
    const result = loadCityModel('/model.gz', loader, request.signal);
    const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
    request.abort();
    await rejected;
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(loader.parseAsync).not.toHaveBeenCalled();
  });

  it('cancels an in-progress gzip stream before parsing', async () => {
    const request = new AbortController();
    const cancel = vi.fn();
    // A valid gzip header followed by a deliberately stalled body.
    const input = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 3]));
      },
      cancel,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(input)),
    );
    const loader = { parseAsync: vi.fn() };
    const result = loadCityModel('/model.gz', loader, request.signal);
    const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
    await vi.waitFor(() => expect(input.locked).toBe(true));
    request.abort();
    await rejected;
    await vi.waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    expect(loader.parseAsync).not.toHaveBeenCalled();
  });

  it('disposes shared geometry, arrays of materials and textures after an abandoned delayed parse', async () => {
    const request = new AbortController();
    const parsed = model();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => decodedResponse()),
    );
    let finish!: (file: GLTF) => void;
    const loader = {
      parseAsync: vi.fn(
        () =>
          new Promise<GLTF>((resolve) => {
            finish = resolve;
          }),
      ),
    };
    const result = loadCityModel('/model.gz', loader, request.signal);
    const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
    await vi.waitFor(() => expect(loader.parseAsync).toHaveBeenCalledTimes(1));
    request.abort();
    finish(parsed.file);
    await rejected;
    expect(parsed.geometryDispose).toHaveBeenCalledTimes(1);
    expect(parsed.materialDispose).toHaveBeenCalledTimes(1);
    expect(parsed.anotherDispose).toHaveBeenCalledTimes(1);
    expect(parsed.textureDispose).toHaveBeenCalledTimes(1);
  });

  it('decompresses a normal gzip body and leaves an active parse for the renderer', async () => {
    const bytes = new Uint8Array([7, 8, 9]);
    const compressed = new Response(bytes).body!.pipeThrough(new CompressionStream('gzip'));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(compressed)),
    );
    const parsed = model();
    const loader = { parseAsync: vi.fn(async () => parsed.file) };
    const request = new AbortController();
    await expect(loadCityModel('/model.gz', loader, request.signal)).resolves.toBe(parsed.file);
    const [buffer] = loader.parseAsync.mock.calls[0] as unknown as [ArrayBuffer];
    expect(new Uint8Array(buffer)).toEqual(bytes);
    expect(parsed.geometryDispose).not.toHaveBeenCalled();
    expect(parsed.materialDispose).not.toHaveBeenCalled();
    expect(parsed.textureDispose).not.toHaveBeenCalled();
  });
});
