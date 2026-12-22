import type { GeographyState } from '@entities/atlas';
import type { TerrainWindow } from './terrain-field';

interface Tile extends TerrainWindow {
  name: string;
  states?: GeographyState[];
}

// Web atlas units, matching the GeoPackage windows in tools/bake-regions.py.
const west: GeographyState[] = ['trees', 'beleriand', 'remnants', 'numenor'];
const tiles: Tile[] = [
  { name: 'beleriand', x: -448, y: -64, width: 768, height: 864, states: ['trees', 'beleriand'] },
  { name: 'aman', x: -1248, y: 0, width: 800, height: 1728, states: west },
  { name: 'numenor', x: -688, y: 544, width: 480, height: 448, states: ['numenor'] },
  { name: 'gondor', x: 672, y: 808, width: 608, height: 320 },
  { name: 'mordor', x: 1280, y: 608, width: 688, height: 672 },
  { name: 'north', x: 1024, y: -96, width: 896, height: 416 },
  { name: 'lindon', x: 288, y: 128, width: 384, height: 688 },
  { name: 'harad', x: 1376, y: 1280, width: 544, height: 864 },
  { name: 'east', x: 1968, y: -96, width: 528, height: 1248 },
  { name: 'sun', x: 2496, y: -32, width: 448, height: 1696, states: west },
];

export function tilesFor(state: GeographyState, area: TerrainWindow) {
  if (state === 'lamps') return [];
  return tiles.filter(
    (t) =>
      (!t.states || t.states.includes(state)) &&
      t.x < area.x + area.width &&
      area.x < t.x + t.width &&
      t.y < area.y + area.height &&
      area.y < t.y + t.height,
  );
}

// Share overview requests between transition endpoints. Keep detailed bitmaps
// only for the duration of one bake, relying on the browser's HTTP cache.
const overviews = new Map<string, Promise<ImageBitmap | undefined>>();
async function load(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (response.ok)
      return await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  } catch {
    // Missing tiles fall back to procedural ridges.
  }
  overviews.delete(url);
  return undefined;
}

const MISTY = { x: 768, y: 16, width: 384, height: 768 };

// Matches the blend of mistyMap in landscape.ts.
export function mistyWeight(x: number, y: number) {
  const u = (x - MISTY.x) / MISTY.width;
  const v = (y - MISTY.y) / MISTY.height;
  const fade = (t: number) => t * t * (3 - 2 * t);
  const clamp = (t: number) => Math.min(1, Math.max(0, t));
  return fade(clamp(Math.min(u, 1 - u) / 0.18)) * fade(clamp(Math.min(v, 1 - v) / 0.13));
}

export async function mistyHeights(
  state: GeographyState,
  area: TerrainWindow,
  width: number,
  height: number,
  base: string,
) {
  const apart =
    MISTY.x > area.x + area.width ||
    area.x > MISTY.x + MISTY.width ||
    MISTY.y > area.y + area.height ||
    area.y > MISTY.y + MISTY.height;
  if (state === 'lamps' || apart) return;
  const image = await load(base + 'misty.png');
  if (!image) return;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const scale = width / area.width;
  ctx.scale(scale, scale);
  ctx.translate(-area.x, -area.y);
  ctx.drawImage(image, MISTY.x, MISTY.y, MISTY.width, MISTY.height);
  image.close();
  return ctx.getImageData(0, 0, width, height).data;
}

export async function regionalHeights(
  state: GeographyState,
  area: TerrainWindow,
  width: number,
  height: number,
  base: string,
) {
  const regions = tilesFor(state, area);
  if (!regions.length) return;
  const scale = width / area.width;
  const detailed = scale > 0.85;
  const images = await Promise.all(
    regions.map((t) => {
      const url = base + t.name + (detailed ? '.png' : '-overview.png');
      if (detailed) return load(url);
      const request = overviews.get(url) ?? load(url);
      overviews.set(url, request);
      return request;
    }),
  );
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(scale, scale);
  ctx.translate(-area.x, -area.y);
  for (const [i, t] of regions.entries()) {
    const image = images[i];
    if (!image) continue;
    ctx.drawImage(image, t.x, t.y, t.width, t.height);
    if (detailed) image.close();
  }
  return ctx.getImageData(0, 0, width, height).data;
}
