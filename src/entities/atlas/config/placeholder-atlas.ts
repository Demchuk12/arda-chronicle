import { ArdaDate, EraId } from '@shared/lib';
import { Atlas, Interval } from '../model/atlas.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to?: ArdaDate): Interval[] => [{ from, to }];
const START = at('YL', 1);

/**
 * Rough contours and dates to build the map engine on. Land runs past the sheet so that a window
 * wider or taller than the map shows more country, not the edge of the drawing. Contours are replaced by drawn ones in
 * M5; dates and places come from the sourced data model in M2.
 */
export const PLACEHOLDER_ATLAS: Atlas = {
  width: 2000,
  height: 1400,
  coasts: [
    {
      id: 'beleriand',
      d: 'M-1000 -1000 L3000 -1000 L3000 2400 L1500 2400 L1400 1400 L1280 1320 L1170 1296 L1040 1304 L940 1256 L840 1300 L744 1336 L600 1300 L420 1330 L200 1290 L0 1310 L-1000 1310 Z',
      exists: span(START, at('FA', 587)),
    },
    {
      id: 'middle-earth',
      d: 'M236 -1000 L3000 -1000 L3000 2400 L1500 2400 L1400 1400 L1280 1320 L1170 1296 L1040 1304 L940 1256 L840 1300 L744 1336 L704 1256 L636 1180 L564 1096 L480 1000 L428 904 L392 792 L352 680 L336 600 L240 568 L192 516 L280 476 L316 428 L268 336 L252 220 L224 104 L236 0 Z',
      exists: span(at('FA', 588)),
    },
    {
      id: 'numenor',
      d: 'M190 940 L221 1018 L304 1023 L239 1076 L261 1157 L190 1112 L119 1157 L141 1076 L76 1023 L159 1018 Z',
      exists: span(at('SA', 32), at('SA', 3319)),
    },
  ],
  realms: [
    {
      id: 'rohan',
      d: 'M840 764 L1040 744 L1192 808 L1224 904 L1060 916 L840 948 Z',
      exists: span(at('TA', 2510)),
    },
    {
      id: 'gondor',
      d: 'M760 960 L1080 920 L1256 904 L1304 1040 L1280 1280 L1080 1300 L840 1280 Z',
      exists: span(at('SA', 3320)),
    },
    {
      id: 'mordor',
      d: 'M1400 768 L1824 768 L1824 1132 L1400 1132 Z',
      exists: span(at('SA', 1000), at('TA', 3019)),
    },
  ],
  rivers: [
    {
      id: 'anduin',
      d: 'M1120 80 C1140 300 1172 520 1184 660 S1260 860 1272 940 S1224 1200 1180 1300',
      width: 4.8,
    },
    { id: 'baranduin', d: 'M600 320 C636 460 672 600 644 760 S552 940 524 1024', width: 3.6 },
    { id: 'isen', d: 'M904 784 C892 860 860 940 808 1040', width: 2.8 },
    { id: 'entwash', d: 'M996 760 C1040 800 1120 840 1180 820', width: 2.4 },
  ],
  ranges: [
    {
      id: 'misty',
      points: [
        [956, 100],
        [972, 260],
        [960, 420],
        [988, 580],
        [1008, 744],
      ],
      size: 18,
    },
    {
      id: 'white',
      points: [
        [820, 948],
        [940, 924],
        [1060, 912],
        [1200, 904],
      ],
      size: 16,
    },
    {
      id: 'ash',
      points: [
        [1404, 768],
        [1600, 756],
        [1824, 768],
      ],
      size: 16,
    },
    {
      id: 'shadow',
      points: [
        [1400, 792],
        [1412, 960],
        [1400, 1120],
        [1600, 1132],
        [1800, 1120],
      ],
      size: 16,
    },
    {
      id: 'grey',
      points: [
        [1240, 100],
        [1400, 92],
        [1560, 104],
      ],
      size: 14,
    },
    {
      id: 'blue',
      points: [
        [384, 170],
        [404, 330],
        [404, 470],
      ],
      size: 16,
    },
  ],
  forests: [
    { id: 'greenwood', cx: 1368, cy: 380, rx: 132, ry: 220 },
    { id: 'fangorn', cx: 924, cy: 808, rx: 44, ry: 32 },
    { id: 'lorien', cx: 1060, cy: 600, rx: 28, ry: 24 },
    { id: 'old-forest', cx: 624, cy: 600, rx: 36, ry: 24 },
  ],
  places: [
    { slug: 'shire', name: 'Гобітанія', x: 524, y: 524, side: 'end', exists: span(at('TA', 1601)) },
    { slug: 'bree', name: 'Брі', x: 660, y: 496, side: 'start', exists: span(at('TA', 1)) },
    {
      slug: 'fornost',
      name: 'Форност',
      x: 532,
      y: 336,
      side: 'end',
      exists: span(at('SA', 3320), at('TA', 1975)),
    },
    {
      slug: 'rivendell',
      name: 'Рівендел',
      x: 864,
      y: 444,
      side: 'end',
      exists: span(at('SA', 1697)),
    },
    { slug: 'lorien', name: 'Лотлорієн', x: 1092, y: 592, side: 'start' },
    {
      slug: 'isengard',
      name: 'Ізенґард',
      x: 892,
      y: 796,
      side: 'end',
      exists: span(at('SA', 3320)),
    },
    { slug: 'edoras', name: 'Едорас', x: 968, y: 888, side: 'start', exists: span(at('TA', 2569)) },
    {
      slug: 'minas-tirith',
      name: 'Мінас-Тіріт',
      x: 1236,
      y: 940,
      side: 'end',
      exists: span(at('SA', 3320)),
    },
    { slug: 'orodruin', name: 'Ородруїн', x: 1580, y: 944, side: 'start' },
    {
      slug: 'barad-dur',
      name: 'Барад-дур',
      x: 1700,
      y: 864,
      side: 'start',
      exists: [
        { from: at('SA', 1000), to: at('SA', 3441) },
        { from: at('TA', 2951), to: at('TA', 3019) },
      ],
    },
    {
      slug: 'erebor',
      name: 'Еребор',
      x: 1544,
      y: 140,
      side: 'start',
      exists: span(at('TA', 1999)),
    },
  ],
  battles: [
    {
      slug: 'nirnaeth-arnoediad',
      name: 'Нірнает Арноедіад',
      x: 220,
      y: 300,
      side: 'start',
      date: at('FA', 472),
    },
    { slug: 'dagorlad', name: 'Даґорлад', x: 1380, y: 690, side: 'end', date: at('SA', 3434) },
    {
      slug: 'gladden-fields',
      name: 'Ірисні поля',
      x: 1150,
      y: 400,
      side: 'start',
      date: at('TA', 2),
    },
    { slug: 'fornost', name: 'Форност', x: 556, y: 312, side: 'start', date: at('TA', 1975) },
    {
      slug: 'celebrant',
      name: 'Поле Келебрант',
      x: 1140,
      y: 660,
      side: 'start',
      date: at('TA', 2510),
    },
    {
      slug: 'azanulbizar',
      name: 'Азанулбізар',
      x: 1000,
      y: 560,
      side: 'end',
      date: at('TA', 2799),
    },
    {
      slug: 'five-armies',
      name: 'П\u2019ять воїнств',
      x: 1520,
      y: 184,
      side: 'start',
      date: at('TA', 2941),
    },
    { slug: 'hornburg', name: 'Горнбург', x: 876, y: 892, side: 'end', date: at('TA', 3019) },
    { slug: 'pelennor', name: 'Пеленнор', x: 1280, y: 976, side: 'start', date: at('TA', 3019) },
    { slug: 'morannon', name: 'Мораннон', x: 1432, y: 744, side: 'end', date: at('TA', 3019) },
  ],
  labels: [
    {
      id: 'beleriand',
      text: 'БЕЛЕРІАНД',
      x: 260,
      y: 700,
      kind: 'region',
      exists: span(START, at('FA', 587)),
    },
    { id: 'eriador', text: 'ЕРІАДОР', x: 600, y: 760, kind: 'region' },
    { id: 'rohan', text: 'РОГАН', x: 1040, y: 850, kind: 'region', exists: span(at('TA', 2510)) },
    {
      id: 'gondor',
      text: 'ҐОНДОР',
      x: 1090,
      y: 1120,
      kind: 'region',
      exists: span(at('SA', 3320)),
    },
    {
      id: 'mordor',
      text: 'МОРДОР',
      x: 1612,
      y: 1040,
      kind: 'region',
      exists: span(at('SA', 1000), at('TA', 3019)),
    },
    {
      id: 'numenor',
      text: 'НУМЕНОР',
      x: 190,
      y: 915,
      kind: 'region',
      exists: span(at('SA', 32), at('SA', 3319)),
    },
    {
      id: 'greenwood',
      text: 'Зеленолісся',
      x: 1368,
      y: 640,
      kind: 'feature',
      exists: span(START, at('TA', 1049)),
    },
    {
      id: 'mirkwood',
      text: 'Лихолісся',
      x: 1368,
      y: 640,
      kind: 'feature',
      exists: span(at('TA', 1050)),
    },
    { id: 'misty', text: 'Мглисті гори', x: 864, y: 240, kind: 'feature' },
    { id: 'belegaer', text: 'Белегаер', x: 200, y: 780, kind: 'sea', exists: span(at('FA', 588)) },
    { id: 'belfalas', text: 'Белфаласька затока', x: 1080, y: 1372, kind: 'sea' },
  ],
};
