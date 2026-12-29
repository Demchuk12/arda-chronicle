import { NAMES } from '@shared/config';
import type { Forest, GeographicPath, MapLabel, MountainRange, River } from '../model/atlas.types';

const thirdAge = [{ from: { era: 'TA' as const, year: 1 } }];
const at2941 = [{ from: { era: 'TA' as const, year: 2941 } }];
// The annual atlas cannot distinguish January 3019 from the April division.
const afterWar = [{ from: { era: 'TA' as const, year: 3020 } }];

// The main and tributary share their exact endpoint; the crossing at the
// king's halls and the abandoned ferry bridge are distinct sites.
export const MIRKWOOD_JUNCTIONS = {
  tributary: '1409 208',
  enchantedFerry: '1366 250',
  kingBridge: '1478 216',
  forestGate: '1310 250',
  runningBridge: '1631 369',
  anduinBridge: '1149.375 354.875',
} as const;

export const MIRKWOOD_RIVERS: River[] = [
  {
    id: 'forest-river',
    width: 2.4,
    d:
      'M1360 73 Q1344 112 1377 140 T' +
      MIRKWOOD_JUNCTIONS.tributary +
      ' Q1428 219 1454 208 Q1468 205 ' +
      MIRKWOOD_JUNCTIONS.kingBridge +
      ' C1491 221 1501 208 1516 216 Q1530 220 1538 220 L1548 224',
  },
  {
    id: 'enchanted-river',
    width: 1.6,
    d:
      'M1360 306 Q1344 287 1350 272 Q1356 259 ' +
      MIRKWOOD_JUNCTIONS.enchantedFerry +
      ' Q1378 239 1371 230 C1363 215 1384 200 ' +
      MIRKWOOD_JUNCTIONS.tributary,
  },
  {
    // The eastern marshes are represented by connected backwaters, not a
    // claim that Tolkien surveyed each meander. These rejoin the navigable river.
    id: 'long-marshes-backwaters',
    width: 1.1,
    d: 'M1516 216 Q1520 208 1530 211 Q1535 214 1538 220 M1516 216 Q1520 229 1531 229 Q1537 227 1538 220',
  },
];

export const MIRKWOOD_ROADS: GeographicPath[] = [
  {
    id: 'old-forest-road',
    exists: thirdAge,
    // The Dwarf-road ran east from the Vale across Mirkwood south of the
    // mountains to the Running River. It still exists as an overgrown trace;
    // its depiction does not imply passage was safe in 2941.
    d:
      'M1030 430 Q1060 390 1090 371 T' +
      MIRKWOOD_JUNCTIONS.anduinBridge +
      ' Q1220 358 1290 373 Q1342 369 1388 369 T1480 373 Q1535 371 ' +
      MIRKWOOD_JUNCTIONS.runningBridge +
      ' Q1660 313 1673 259 T1718 150',
  },
  {
    id: 'elf-path',
    exists: at2941,
    // The 2941 journey is the secure dated witness, not the construction date.
    // Leave the broken bridge's water gap rather than painting a dry crossing.
    d:
      'M' +
      MIRKWOOD_JUNCTIONS.forestGate +
      ' Q1334 239 1363 250 M1369 250 Q1398 262 1420 249 Q1450 238 1478 220 L' +
      MIRKWOOD_JUNCTIONS.kingBridge +
      ' L1478 205 M1478 220 Q1491 231 1506 227',
  },
];

export const MIRKWOOD_RANGES: MountainRange[] = [
  {
    id: 'emyn-duir',
    size: 11,
    points: [
      [1352, 292],
      [1398, 314],
      [1434, 346],
    ],
  },
  { id: 'amon-lanc-height', size: 5, points: [[1268, 528]] },
];

/** Dense groves form a connected north-south belt with a narrow waist. The
 * local arable clearing is the East Bight; its matching west indentation is
 * natural. Spacing/outline are original map approximation, not a traced map. */
export const MIRKWOOD_FORESTS: Forest[] = [
  {
    id: 'greenwood-north',
    points: [
      [1370, 165],
      [1399, 170],
      [1355, 191],
      [1382, 194],
      [1411, 200],
      [1438, 212],
      [1463, 208],
      [1485, 213],
      [1334, 216],
      [1360, 222],
      [1392, 220],
      [1421, 228],
      [1452, 235],
      [1478, 238],
      [1320, 241],
      [1349, 249],
      [1378, 249],
      [1425, 251],
      [1461, 261],
      [1482, 260],
      [1311, 266],
      [1337, 274],
      [1370, 275],
      [1402, 269],
      [1430, 279],
      [1453, 287],
      [1482, 287],
      [1301, 294],
      [1330, 303],
      [1363, 302],
      [1390, 295],
      [1421, 306],
      [1459, 317],
      [1487, 315],
      [1290, 324],
      [1317, 329],
      [1349, 333],
      [1380, 325],
      [1409, 334],
      [1441, 342],
      [1474, 349],
      [1496, 359],
    ],
  },
  {
    id: 'greenwood-narrows',
    points: [
      [1295, 351],
      [1331, 361],
      [1364, 362],
      [1394, 360],
      [1424, 367],
      [1455, 369],
      [1480, 385],
      [1302, 380],
      [1330, 385],
      [1355, 388],
      [1381, 386],
      [1409, 389],
      [1445, 387],
      [1330, 410],
      [1355, 413],
      [1380, 410],
      [1402, 413],
      [1332, 434],
      [1358, 437],
      [1384, 433],
      [1402, 438],
      [1305, 446],
      [1340, 450],
      [1370, 456],
      [1404, 455],
      [1428, 468],
    ],
  },
  {
    id: 'greenwood-south',
    points: [
      [1279, 468],
      [1319, 474],
      [1352, 478],
      [1381, 483],
      [1407, 490],
      [1260, 492],
      [1291, 503],
      [1323, 503],
      [1361, 508],
      [1387, 519],
      // Omit the bare summit of Amon Lanc itself.
      [1259, 513],
      [1297, 530],
      [1334, 529],
      [1359, 541],
      [1310, 550],
      [1337, 563],
    ],
  },
];

/** Territorial division recorded in April 3019. These adjacent outlines are
 * original schematic reconstructions bounded by the mountains and Narrows.
 * They are not a precise survey or claims of later political continuity. */
const northBorder = 'M1300 326 Q1350 318 1400 326 T1495 350';
const southBorder = 'M1315 454 Q1340 449 1366 450 T1425 454';
export const MIRKWOOD_REALMS: GeographicPath[] = [
  {
    id: 'woodland-realm-after-war',
    exists: afterWar,
    d: 'M1300 326 Q1350 318 1400 326 T1495 350 L1510 278 Q1505 221 1460 189 L1400 157 Q1335 169 1308 221 L1280 292 Z',
  },
  {
    id: 'beornings-woodmen-after-war',
    exists: afterWar,
    d:
      northBorder +
      ' L1460 385 L1410 409 L1425 454 Q1392 451 1366 450 Q1340 449 1315 454 L1324 420 L1293 390 Z',
  },
  {
    id: 'east-lorien-after-war',
    exists: afterWar,
    d: southBorder + ' L1444 480 Q1414 531 1360 568 L1325 580 Q1280 551 1248 520 L1252 478 Z',
  },
];

export const MIRKWOOD_LABELS: MapLabel[] = [
  {
    id: 'east-lorien-label',
    text: NAMES['east-lorien'].uk,
    x: 1350,
    y: 504,
    kind: 'detail',
    exists: afterWar,
  },
  {
    id: 'woodmen-lands-label',
    text: 'Беорнінґи й лісовики',
    x: 1362,
    y: 401,
    kind: 'local',
    exists: afterWar,
  },
  {
    id: 'woodland-after-war-label',
    text: NAMES['woodland-realm'].uk,
    x: 1370,
    y: 183,
    kind: 'detail',
    exists: afterWar,
  },
  { id: 'forest-river-label', text: NAMES['forest-river'].uk, x: 1435, y: 193, kind: 'local' },
  {
    id: 'enchanted-river-label',
    text: NAMES['enchanted-river'].uk,
    x: 1328,
    y: 285,
    kind: 'near',
    exists: at2941,
  },
  {
    id: 'old-forest-road-label',
    text: NAMES['old-forest-road'].uk,
    x: 1431,
    y: 362,
    kind: 'local',
    exists: thirdAge,
  },
  {
    id: 'elf-path-label',
    text: NAMES['elf-path'].uk,
    x: 1408,
    y: 257,
    kind: 'near',
    exists: at2941,
  },
  {
    id: 'long-marshes-label',
    text: NAMES['long-marshes'].uk,
    x: 1520,
    y: 248,
    kind: 'near',
    exists: thirdAge,
  },
  {
    id: 'east-bight-label',
    text: NAMES['east-bight'].uk,
    x: 1454,
    y: 420,
    kind: 'local',
    exists: thirdAge,
  },
  {
    id: 'forest-narrows-label',
    text: NAMES['forest-narrows'].uk,
    x: 1360,
    y: 423,
    kind: 'near',
    exists: thirdAge,
  },
  {
    id: 'emyn-duir-early-label',
    text: 'Емін-Дуїр',
    x: 1392,
    y: 298,
    kind: 'near',
    exists: [{ from: { era: 'SA', year: 1 }, to: { era: 'TA', year: 1049 } }],
  },
];
