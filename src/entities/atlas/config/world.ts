import type { Coast, Existence, MapLabel, MountainRange } from '../model/atlas.types';
import { NAMES } from '@shared/config';

export const WORLD = { x: -1800, y: -600, width: 4800, height: 3200 };
export const LAMPS: Existence = [{ from: { era: 'YL', year: 1 }, to: { era: 'YL', year: 1000 } }];
const drowned: Existence = [{ from: { era: 'FA', year: 588 } }];

export const ANCIENT_LAND: Coast = {
  id: 'almaren-sea',
  exists: LAMPS,
  d:
    'M-1380 667 Q-1332 568 -1369 499 L-1344 442 -1355 286 Q-1294 220 -1201 183 ' +
    'L-1164 98 -1000 97 -975 76 -865 45 Q-730 29 -698 -117 L-613 -104 -570 -158 ' +
    'Q-382 -132 -230 -239 L-132 -243 -58 -202 33 -234 180 -213 347 -301 389 -276 ' +
    'Q457 -349 502 -355 L581 -317 689 -292 760 -334 834 -306 976 -323 1095 -264 ' +
    'Q1227 -280 1304 -191 L1397 -179 1553 -202 1602 -136 1729 -117 1878 14 ' +
    'Q2045 14 2089 121 L2168 134 2221 250 2200 303 2234 339 2120 474 ' +
    'Q2157 566 2314 640 L2297 735 2329 787 2274 878 Q2138 894 2059 1001 ' +
    'L2086 1064 2017 1128 1987 1279 1862 1355 1806 1335 1654 1386 ' +
    'Q1596 1457 1615 1553 L1538 1672 1473 1658 1404 1721 1229 1701 ' +
    'Q1102 1765 1042 1930 L926 1902 893 1954 728 1953 628 2003 467 1904 ' +
    'Q344 1923 262 1991 L148 2013 99 1961 -33 1956 -85 1881 -283 1844 -407 1877 ' +
    'Q-500 1835 -541 1708 L-610 1642 -712 1660 -754 1615 -883 1571 -874 1473 ' +
    'Q-961 1396 -947 1260 L-1095 1248 -1200 1170 -1163 1008 -1186 908 -1317 823Z ' +
    'M54 741 Q56 932 244 962 L330 942 374 958 402 939 Q537 1023 700 878 ' +
    'L685 831 732 809 767 750 724 695 667 696 Q614 551 390 601 L296 573 206 559 160 644 Z ' +
    'M326 742 L378 712 427 742 472 753 493 820 425 852 383 828 340 835 297 795 Z',
};

export const FAR_SHORE =
  'L345 -194 Q397 -210 449 -184 L476 -190 491 -236 530 -230 552 -266 607 -254 ' +
  'Q672 -292 746 -274 L761 -243 809 -250 826 -216 Q851 -250 885 -248 L916 -290 ' +
  'Q979 -305 1047 -239 L1090 -251 1119 -224 1200 -219 1251 -259 1308 -234 1321 -194 ' +
  'Q1364 -166 1413 -219 L1477 -244 1506 -214 1552 -227 1581 -186 1645 -194 ' +
  'Q1706 -272 1787 -259 L1843 -222 1910 -221 1955 -171 1959 -123 1995 -89 ' +
  'L2051 -112 2093 -101 2114 -141 2180 -96 2250 -114 2283 -70 2332 -64 ' +
  'Q2422 -41 2438 62 L2410 102 2437 143 2481 164 2498 208 2440 196 ' +
  'Q2397 221 2408 287 L2384 317 2409 347 2398 382 2444 422 2422 461 ' +
  'L2391 463 2350 510 Q2293 517 2273 575 L2318 568 2355 599 2421 561 ' +
  'L2458 570 2492 526 2520 582 2501 627 2519 690 2484 747 2446 734 ' +
  'Q2407 747 2415 801 L2383 843 2399 902 2371 934 2346 929 2316 976 ' +
  'L2342 1000 2281 1044 2222 1038 Q2140 1098 2158 1195 L2124 1243 ' +
  'L2120 1320 2095 1361 2051 1364 2015 1431 1994 1505 1967 1556 ' +
  'Q1978 1624 1934 1667 L1925 1744 1883 1785 1871 1841 1823 1856 ' +
  'Q1769 1917 1793 1988 L1751 2058 1764 2107 1712 2128 1707 2191 ' +
  'Q1678 2252 1628 2245 L1582 2201 1568 2138 1508 2122 1476 2058 ' +
  'Q1431 2045 1416 1977 L1399 1920 1336 1914 1312 1860 1266 1847 ' +
  'Q1227 1814 1239 1782 L1265 1749 1256 1707 1300 1660 1308 1619 ' +
  'Q1340 1611 1348 1579 L1322 1567 1269 1577 1302 1546 1354 1543 ' +
  'Q1396 1532 1405 1512 L1365 1520 1318 1513 1297 1497 1335 1483 ' +
  'Q1429 1508 1422 1426 L1394 1382 ';

const early: Existence = [{ from: { era: 'YT', year: 1 }, to: { era: 'SA', year: 3319 } }];

export const OUTER_LANDS: Coast[] = [
  {
    id: 'lands-of-sun',
    exists: early,
    d:
      'M2612 -104 Q2681 -87 2741 41 L2796 70 2831 197 2821 265 2896 446 2877 555 ' +
      'Q2945 735 2888 915 L2904 1029 2864 1125 2868 1262 2803 1349 2765 1496 ' +
      'L2711 1534 2674 1649 2554 1756 2502 1768 Q2562 1668 2548 1580 L2597 1501 ' +
      'L2572 1410 2626 1314 Q2642 1194 2603 1149 L2661 1093 2651 991 2695 887 ' +
      'L2638 790 2699 752 2681 650 2705 552 Q2655 469 2672 401 L2629 339 2652 241 ' +
      'L2620 160 2640 78 2590 -9Z',
  },
  {
    id: 'dark-land',
    exists: early,
    d:
      'M-515 2250 Q-409 2233 -334 2155 L-242 2132 -193 2081 -101 2097 -34 2030 ' +
      'Q86 2032 174 1958 L237 1951 345 1881 398 1896 477 1843 535 1865 589 1824 ' +
      'Q707 1823 741 1751 L862 1736 972 1669 1007 1709 959 1794 977 1853 921 1907 ' +
      'L928 1961 855 2032 809 2026 Q789 2129 658 2175 L594 2256 522 2254 441 2321 ' +
      'L318 2330 272 2378 169 2369 Q99 2422 -12 2396 L-95 2426 -248 2394 -364 2396Z',
  },
];

export const ISLANDS: Coast[] = [
  {
    id: 'ice',
    d: 'M-428 45l31 -23 25 6 10 29 -40 13Z M-355 43l28 -29 31 13 -8 28 -27 11Z M-312 3l31 -13 12 21 -33 6Z',
    exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'FA', year: 587 } }],
  },
  { id: 'himling', d: 'M238 330l18 -10 15 17 -24 19Z', exists: drowned },
  { id: 'tol-fuin', d: 'M112 269l37 -22 23 13 36 -7 12 28 -21 24 -42 -8 -31 8Z', exists: drowned },
  { id: 'tol-morwen', d: 'M-10 514l12 -20 16 8 -2 23Z', exists: drowned },
];

export const LAKES =
  'M1744 547 Q1757 532 1752 512 L1791 528 1817 516 1824 506 1856 523 ' +
  'L1872 513 1888 532 Q1860 546 1869 576 L1893 593 1901 618 1863 611 ' +
  'Q1844 657 1809 639 L1817 622 1790 614 1800 592 1779 579 1787 562 Z ' +
  'M1538 210 Q1569 185 1555 226 L1548 251 1537 230Z M570 337 Q565 306 594 299 L607 319 588 350Z ' +
  'M1580 993 Q1607 1005 1634 988 L1664 995 1689 974 1728 989 1763 978 ' +
  'Q1750 1006 1719 1009 L1704 1024 1677 1017 1651 1027 1631 1012 1598 1014Z';

export const WORLD_RANGES: MountainRange[] = [
  {
    id: 'walls-of-sun',
    exists: early,
    size: 25,
    points: [
      [2692, 91],
      [2745, 328],
      [2739, 463],
      [2791, 670],
      [2742, 822],
      [2769, 952],
      [2700, 1169],
      [2708, 1272],
      [2631, 1510],
    ],
  },
  {
    id: 'mountains-of-the-moon',
    size: 16,
    points: [
      [2359, 770],
      [2299, 845],
      [2336, 913],
      [2320, 1020],
    ],
  },
  {
    id: 'near-harad',
    size: 13,
    points: [
      [1780, 1303],
      [1731, 1346],
      [1662, 1368],
      [1611, 1413],
    ],
  },
  {
    id: 'forodwaith',
    size: 16,
    points: [
      [635, -109],
      [733, -99],
      [798, -156],
      [865, -120],
      [960, -143],
    ],
  },
  {
    id: 'eastern',
    size: 22,
    points: [
      [2187, 34],
      [2136, 141],
      [2163, 256],
      [2102, 370],
      [2164, 478],
      [2132, 620],
      [2236, 748],
      [2190, 907],
    ],
  },
  {
    id: 'harad',
    size: 17,
    points: [
      [1547, 1576],
      [1609, 1642],
      [1625, 1753],
      [1577, 1861],
      [1649, 2018],
    ],
  },
  { id: 'erebor', size: 28, points: [[1544, 140]] },
  { id: 'orodruin', size: 27, points: [[1580, 944]] },
  {
    id: 'iron-hills',
    size: 12,
    points: [
      [1670, 161],
      [1720, 148],
      [1776, 176],
    ],
  },
];

export const WORLD_LABELS: MapLabel[] = [
  {
    id: 'dark-land',
    text: NAMES['dark-land'].uk.toUpperCase(),
    x: 340,
    y: 2140,
    kind: 'region',
    exists: early,
  },
  {
    id: 'lands-of-sun',
    text: NAMES['lands-of-sun'].uk,
    x: 2733,
    y: 1080,
    kind: 'feature',
    exists: early,
  },
  { id: 'himling', text: NAMES.himling.uk, x: 221, y: 359, kind: 'detail', exists: drowned },
  { id: 'tol-fuin', text: NAMES['tol-fuin'].uk, x: 158, y: 224, kind: 'detail', exists: drowned },
  { id: 'tol-morwen', text: NAMES['tol-morwen'].uk, x: 5, y: 548, kind: 'detail', exists: drowned },
  { id: 'forochel', text: NAMES.forochel.uk, x: 422, y: 60, kind: 'detail', exists: drowned },
  { id: 'illuin', text: NAMES.illuin.uk, x: 400, y: 128, kind: 'feature', exists: LAMPS },
  { id: 'ormal', text: NAMES.ormal.uk, x: 400, y: 1502, kind: 'feature', exists: LAMPS },
  { id: 'almaren', text: NAMES.almaren.uk, x: 399, y: 788, kind: 'feature', exists: LAMPS },
  { id: 'rhun', text: NAMES.rhun.uk.toUpperCase(), x: 1935, y: 441, kind: 'region' },
  { id: 'harad', text: NAMES.harad.uk.toUpperCase(), x: 1610, y: 1448, kind: 'region' },
  { id: 'umbar', text: NAMES.umbar.uk, x: 1373, y: 1558, kind: 'detail' },
  { id: 'lindon', text: NAMES.lindon.uk, x: 324, y: 407, kind: 'detail', exists: drowned },
  {
    id: 'alqualonde',
    text: NAMES.alqualonde.uk,
    x: -928,
    y: 701,
    kind: 'detail',
    exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'SA', year: 3319 } }],
  },
  {
    id: 'tirion',
    text: NAMES.tirion.uk,
    x: -1035,
    y: 776,
    kind: 'detail',
    exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'SA', year: 3319 } }],
  },
  {
    id: 'gondolin',
    text: NAMES.gondolin.uk,
    x: 80,
    y: 340,
    kind: 'detail',
    exists: [{ from: { era: 'FA', year: 116 }, to: { era: 'FA', year: 510 } }],
  },
  {
    id: 'nargothrond',
    text: NAMES.nargothrond.uk,
    x: -62,
    y: 677,
    kind: 'detail',
    exists: [{ from: { era: 'FA', year: 102 }, to: { era: 'FA', year: 495 } }],
  },
  {
    id: 'angband',
    text: NAMES.angband.uk,
    x: 61,
    y: 147,
    kind: 'detail',
    exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'FA', year: 587 } }],
  },
  {
    id: 'helcaraxe',
    text: NAMES.helcaraxe.uk,
    x: -372,
    y: 9,
    kind: 'detail',
    exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'FA', year: 587 } }],
  },
];
