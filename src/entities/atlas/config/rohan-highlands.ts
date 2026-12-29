import type { GeographicPath } from '../model/atlas.types';

/** Surface approach along the Snowbourn to the eastern refuge. The crossing,
 * switches and plateau path are schematic; no invented surface line crosses
 * the White Mountains along the underground Paths of the Dead. */
export const HARROWDALE_ROADS: readonly GeographicPath[] = [
  {
    id: 'harrowdale-road',
    exists: [{ from: { era: 'TA', year: 2510 } }],
    d: 'M968 888 Q969 891 970 894 Q966 899 968 903 Q968 905 972 907',
  },
  {
    id: 'dunharrow-ascent',
    exists: [{ from: { era: 'TA', year: 2510 } }],
    d: 'M972 907 L977 907 974 905 979 904 976 902 981 903 982 905',
  },
  {
    id: 'firienfeld-path',
    exists: [{ from: { era: 'TA', year: 2510 } }],
    d: 'M982 905 L986 905 Q990 905 993 907',
  },
];
