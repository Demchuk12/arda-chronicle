import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { TerrainWindow } from './terrain-field';
import { chance } from './two-trees';

type Ring = [height: number, radius: number];

/** A closed surface of uneven rings around a vertical axis. */
function rings(profile: Ring[], sides: number, seed: number, rough: number, centre = [0, 0]) {
  const random = chance(seed);
  const positions: number[] = [];
  const index: number[] = [];
  profile.forEach(([height, radius], ring) => {
    for (let i = 0; i < sides; i++) {
      const angle = ((i + ring * 0.5) / sides) * Math.PI * 2;
      const reach = radius * (1 + rough * (random() - 0.5));
      positions.push(
        centre[0] + Math.cos(angle) * reach,
        height + rough * radius * 0.4 * (random() - 0.5),
        centre[1] + Math.sin(angle) * reach,
      );
      if (!ring) continue;
      const next = (i + 1) % sides;
      const below = (ring - 1) * sides;
      const here = ring * sides;
      index.push(below + i, here + i, below + next, below + next, here + i, here + next);
    }
  });
  return { positions, index };
}

function merge(parts: { positions: number[]; index: number[] }[]) {
  const positions: number[] = [];
  const index: number[] = [];
  for (const part of parts) {
    const offset = positions.length / 3;
    positions.push(...part.positions);
    index.push(...part.index.map((i) => i + offset));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const trunk = (height: number, girth: number) =>
  rings(
    [
      [0, girth],
      [height, girth * 0.7],
    ],
    3,
    1,
    0,
  );

/** An oak or beech of unit size: a broad crown with a second lobe leaning out of it. */
export function broadleaf() {
  return merge([
    trunk(0.5, 0.08),
    rings(
      [
        [0.42, 0.3],
        [0.72, 0.62],
        [1.08, 0.5],
        [1.34, 0.1],
      ],
      6,
      71,
      0.42,
    ),
    rings(
      [
        [0.5, 0.18],
        [0.78, 0.4],
        [1.05, 0.08],
      ],
      5,
      29,
      0.4,
      [0.42, 0.24],
    ),
  ]);
}

/** A pine or fir of unit size: two ragged skirts of branches and a thin top. */
export function conifer() {
  return merge([
    trunk(0.4, 0.06),
    rings(
      [
        [0.24, 0.4],
        [0.95, 0.12],
      ],
      7,
      13,
      0.5,
    ),
    rings(
      [
        [0.76, 0.29],
        [1.75, 0.015],
      ],
      6,
      47,
      0.45,
    ),
  ]);
}

export interface Grove {
  points: readonly (readonly [number, number])[];
}

/** Where the trees of the forests inside a window stand: x, y and size, broadleaf and conifer apart. */
export function plantTrees(
  forests: readonly Grove[],
  perPoint: number,
  area: TerrainWindow,
  size = 1,
) {
  const random = chance(20190);
  const broad: number[] = [];
  const needle: number[] = [];
  for (const forest of forests)
    for (const [x, y] of forest.points) {
      if (x < area.x || y < area.y || x > area.x + area.width || y > area.y + area.height) continue;
      // Firs take over towards the cold north, and grow in stands of their own elsewhere.
      const pines = Math.min(0.92, Math.max(0.08, (620 - y) / 480 + 0.5 * (random() - 0.5)));
      let hub = [x, y];
      for (let i = 0; i < perPoint; i++) {
        // Trees gather in clumps with clearings between them.
        if (i % 7 === 0) {
          const way = random() * Math.PI * 2;
          const far = 17 * Math.sqrt(random());
          hub = [x + Math.cos(way) * far, y + Math.sin(way) * far];
        }
        const angle = random() * Math.PI * 2;
        const reach = 4.4 * size * Math.sqrt(random());
        const height = size * (1.25 + 1.7 * random() * random());
        const kind = random() < pines ? needle : broad;
        kind.push(hub[0] + Math.cos(angle) * reach, hub[1] + Math.sin(angle) * reach, height);
      }
    }
  return { broad, needle };
}
