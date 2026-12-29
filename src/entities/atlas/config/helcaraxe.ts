import type { Coast, Point } from '../model/atlas.types';

/** The three original schematic ice floes, with identical authored geometry.
 * These vertices are also the material mask: no northern land or water outside
 * this small group is reclassified as ice. */
export const HELCARAXE_FLOES = [
  [
    [-428, 45],
    [-397, 22],
    [-372, 28],
    [-362, 57],
    [-402, 70],
  ],
  [
    [-355, 43],
    [-327, 14],
    [-296, 27],
    [-304, 55],
    [-331, 66],
  ],
  [
    [-312, 3],
    [-281, -10],
    [-269, 11],
    [-302, 17],
  ],
] as const satisfies readonly (readonly Point[])[];

const path = (points: readonly Point[]) => {
  const [x, y] = points[0];
  return (
    'M' +
    x +
    ' ' +
    y +
    'l' +
    points
      .slice(1)
      .map(([x1, y1], i) => [x1 - points[i][0], y1 - points[i][1]].join(' '))
      .join(' ') +
    'Z'
  );
};

export const HELCARAXE_ICE: Coast = {
  id: 'ice',
  d: HELCARAXE_FLOES.map(path).join(' '),
  exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'FA', year: 587 } }],
};
