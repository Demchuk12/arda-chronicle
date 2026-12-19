import { describe, it, expect } from 'vitest';
import { tilesFor } from './regional-heights';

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
});
