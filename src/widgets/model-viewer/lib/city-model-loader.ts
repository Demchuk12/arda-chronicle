import {
  Line,
  Mesh,
  Points,
  SkinnedMesh,
  Texture,
  type BufferGeometry,
  type Material,
  type Skeleton,
} from 'three';
import type { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Fetch the model once; the host may already have decompressed it. */
async function fetchModel(path: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  signal?.throwIfAborted();
  const response = await fetch(path, { signal });
  signal?.throwIfAborted();
  if (!response.ok || !response.body) throw new Error(`No model at ${path}: ${response.status}`);
  // Some static hosts set Content-Encoding, while others serve the gzip bytes.
  const data = await (response.headers.get('content-encoding')
    ? response.arrayBuffer()
    : new Response(
        response.body.pipeThrough(new DecompressionStream('gzip'), { signal }),
      ).arrayBuffer());
  signal?.throwIfAborted();
  return data;
}

function modelResources(file: Pick<GLTF, 'scene' | 'scenes'>) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  const skeletons = new Set<Skeleton>();

  for (const root of new Set([file.scene, ...file.scenes])) {
    root.traverse((object) => {
      if (!(object instanceof Mesh || object instanceof Line || object instanceof Points)) return;
      geometries.add(object.geometry);
      if (object instanceof SkinnedMesh) skeletons.add(object.skeleton);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
        for (const property of Object.values(material)) {
          if (property instanceof Texture) textures.add(property);
        }
      }
    });
  }
  return { geometries, materials, textures, skeletons };
}

function disposeMaterials({ materials, textures }: ReturnType<typeof modelResources>) {
  const images = new Set<ImageBitmap>();
  for (const material of materials) material.dispose();
  for (const texture of textures) {
    // GLTFLoader may use ImageBitmapLoader. Texture.dispose() alone does not close
    // those native resources, and several textures can reference the same image.
    const image: unknown = texture.source.data;
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) images.add(image);
    texture.dispose();
  }
  for (const image of images) image.close();
}

/** The parsed model never reached a renderer. Releases shared resources exactly once. */
export function disposeParsedCityModel(file: Pick<GLTF, 'scene' | 'scenes'>): void {
  const resources = modelResources(file);
  for (const geometry of resources.geometries) geometry.dispose();
  for (const skeleton of resources.skeletons) skeleton.dispose();
  disposeMaterials(resources);
}

/**
 * GLTFLoader cannot interrupt a parse already in progress. Check cancellation
 * both before parsing and afterwards, when its decoded resources can be safely
 * released without ever constructing the city renderer.
 */
export async function loadCityModel(
  path: string,
  loader: Pick<GLTFLoader, 'parseAsync'>,
  signal?: AbortSignal,
): Promise<GLTF> {
  const bytes = await fetchModel(path, signal);
  signal?.throwIfAborted();
  const file = await loader.parseAsync(bytes, '');
  if (signal?.aborted) {
    disposeParsedCityModel(file);
    signal.throwIfAborted();
  }
  return file;
}
