import { describe, it, expect } from 'vitest';
import { layTile, tilesFor } from './regional-heights';

describe('regional relief', () => {
  const world = { x: -1500, y: -200, width: 5000, height: 3000 };

  it('removes submerged ranges and excludes the previous world', () => {
    expect(tilesFor('lamps', world)).toEqual([]);
    expect(tilesFor('beleriand', world).map((t) => t.name)).toContain('beleriand');
    expect(tilesFor('remnants', world).map((t) => t.name)).not.toContain('beleriand');
    const west = { x: -1200, y: 200, width: 1200, height: 900 };
    expect(tilesFor('exile', west)).toEqual([]);
    expect(tilesFor('numenor', west).map((t) => t.name)).toEqual(['aman', 'numenor']);
  });

  it('uses procedural eastern Beleriand before the flood instead of later Lindon coast', () => {
    const rerir = { x: 370, y: 291, width: 1, height: 1 };
    expect(tilesFor('beleriand', rerir)).toEqual([]);
    expect(tilesFor('trees', rerir)).toEqual([]);
    expect(tilesFor('remnants', rerir).map((t) => t.name)).toEqual(['lindon']);
  });

  it('draws Meneltarma over the eastern margin of Aman', () => {
    const summit = { x: -474, y: 765, width: 1, height: 1 };
    expect(tilesFor('numenor', summit).at(-1)?.name).toBe('numenor');
  });

  it('skips adjoining tiles until the viewport crosses their edge', () => {
    const area = { x: 1000, y: 900, width: 280, height: 100 };
    expect(tilesFor('exile', area).map((t) => t.name)).toEqual(['gondor']);
    expect(tilesFor('exile', { ...area, width: 281 }).map((t) => t.name)).toEqual([
      'gondor',
      'mordor',
    ]);
  });

  it('includes the southern Gondor river mouths and coast in the expanded relief window', () => {
    const delta = { x: 1188, y: 1289, width: 1, height: 1 };
    const tile = tilesFor('exile', delta).find((t) => t.name === 'gondor');
    expect(tile).toMatchObject({ x: 672, y: 808, width: 608, height: 544 });
    expect(tilesFor('exile', { ...delta, y: 1352 }).some((t) => t.name === 'gondor')).toBe(false);
  });

  it('interpolates decoded heights and keeps the lower tile under a faded margin', () => {
    const area = { x: 0, y: 0, width: 4, height: 2 };
    const tile = (cells: number[][]) => ({
      data: new Uint8ClampedArray([...cells, ...cells].flat()),
      width: cells.length,
      height: 2,
    });
    const relief = { elevation: new Float32Array(8), weight: new Float32Array(8) };
    layTile(
      relief,
      tile([
        [5, 128, 255, 255],
        [6, 128, 255, 255],
      ]),
      area,
      area,
      4,
      2,
    );
    expect(relief.elevation[2]).toBeCloseTo(6);
    layTile(
      relief,
      tile([
        [90, 0, 0, 255],
        [90, 0, 0, 255],
      ]),
      area,
      area,
      4,
      2,
    );
    expect(relief.elevation[2]).toBeCloseTo(6);
    layTile(
      relief,
      tile([
        [90, 0, 255, 255],
        [90, 0, 255, 255],
      ]),
      area,
      area,
      4,
      2,
    );
    expect(relief.elevation[2]).toBeCloseTo(90);
  });
});
