import { NAMES } from '@shared/config';
import type { GeographicPath, MapLabel, River, MountainRange } from '../model/atlas.types';

/**
 * Original schematic geometry based on The Two Towers IV.4–8 and the
 * Map of Rohan, Gondor and Mordor. Positions and widths are interpretive;
 * no digitized Tolkien map or external game geometry is used.
 */
export const ITHILIEN_JUNCTIONS = {
  crossroads: '1335 945',
  morgulduinAnduin: '1288 968',
  morgulBridge: '1364 951',
  southRoadRiver: '1335 952',
} as const;

const j = ITHILIEN_JUNCTIONS;
const gondor = [{ from: { era: 'SA' as const, year: 3320 } }];
const late = [{ from: { era: 'TA' as const, year: 2002 } }];

export const ITHILIEN_RIVERS: readonly River[] = [
  {
    id: 'morgulduin',
    width: 1.9,
    d:
      'M1393 950 Q1380 946 ' +
      j.morgulBridge +
      ' Q1351 949 ' +
      j.southRoadRiver +
      ' Q1322 953 1307 960 Q1297 962 ' +
      j.morgulduinAnduin,
  },
  {
    // The unnamed stream and the waterfall at Henneth Annûn are described;
    // only this short local reach is shown, not a speculative drainage basin.
    id: 'henneth-stream',
    width: 1.15,
    d: 'M1343 858 Q1335 864 1327 872 Q1321 879 1312 882',
  },
];

export const ITHILIEN_NORTH_ROAD: GeographicPath = {
  id: 'ithilien-north-road',
  exists: gondor,
  d:
    'M1432 744 Q1409 756 1384 778 Q1370 794 1360 812 Q1350 830 1351 849 Q1347 875 1352 894 Q1347 924 ' +
    j.crossroads,
};

export const ITHILIEN_RANGES: readonly MountainRange[] = [
  // Low outlying hills in the bend of the Anduin, south of Osgiliath.
  {
    id: 'emyn-arnen',
    points: [
      [1294, 984],
      [1304, 982],
      [1312, 990],
    ],
    size: 5,
  },
];

export const ITHILIEN_LABELS: readonly MapLabel[] = [
  {
    id: 'morgulduin-label',
    text: NAMES.morgulduin.uk,
    x: 1318,
    y: 966,
    kind: 'near',
    exists: late,
  },
];
