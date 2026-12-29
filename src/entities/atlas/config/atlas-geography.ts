import { NAMES } from '@shared/config';
import {
  ANCIENT_LAND,
  OUTER_LANDS,
  HELCAR,
  LAKES,
  FAR_SHORE,
  ISLANDS,
  WORLD_RANGES,
  WORLD_LABELS,
} from './world';
import {
  BELERIAND,
  BELERIAND_FORESTS,
  BELERIAND_LAKES,
  BELERIAND_LABELS,
  BELERIAND_RANGES,
  BELERIAND_RIVERS,
  BELERIAND_SHORE,
} from './beleriand';
import { LAND_LABELS } from './lands';
import { NORTHERN_LABELS, NORTHERN_REALMS } from './northern-realms';
import {
  GONDOR_CROSSINGS_ROAD,
  GONDOR_JUNCTIONS,
  GONDOR_RANGES,
  GONDOR_RIVER_LABELS,
  GONDOR_RIVERS,
} from './southern-gondor';
import { SPRING_FORESTS, SPRING_RIVERS } from './spring';
import { HARROWDALE_ROADS } from './rohan-highlands';
import { DEEPING_APPROACH, DEEPING_STREAM, DEEPING_LABEL } from './helm-highlands';
import { DURIN_APPROACH, SIRANNON, SIRANNON_LABEL } from './moria-passages';
import {
  ADORN,
  ADORN_LABEL,
  ISEN,
  ISEN_TO_ADORN,
  ISEN_BRIDGE,
  ISEN_EAST_FORD,
  ISENGARD_ROAD,
  ISENGARD_WOODLAND,
} from './isengard-valley';
import { ArdaDate, EraId } from '@shared/lib';
import { Atlas, Interval } from '../model/atlas.types';

import {
  AMAN,
  ERESSEA,
  NUMENOR,
  WEST_FORESTS,
  WEST_LABELS,
  WEST_RANGES,
  WEST_RIVERS,
} from './west';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to?: ArdaDate): Interval[] => [{ from, to }];
const START = at('YT', 1);

const EASTERN_SHORE =
  FAR_SHORE +
  'L1385 1367 1378 1351 Q1352 1318 1320 1330 L1308 1330 1298 1332 1292 1320 ' +
  'Q1282 1307 1271 1313 T1257 1314 C1246 1313 1255 1301 1243 1298 ' +
  'Q1238 1295 1235 1304 L1226 1311 Q1221 1315 1218 1309 ' +
  'C1213 1298 1221 1296 1209 1288 Q1203 1289 1206 1299 L1201 1303 ' +
  'C1194 1300 1198 1291 1188 1289 C1183 1291 1185 1303 1177 1305 ' +
  'L1172 1298 Q1176 1292 1169 1289 Q1161 1289 1163 1280 ' +
  'C1154 1281 1162 1293 1152 1294 Q1153 1288 1147 1286 L1138 1284 ' +
  'C1130 1280 1136 1264 1127 1263 Q1116 1260 1112 1274 L1104 1279 ' +
  'Q1090 1277 1085 1266 L1089 1263 Q1071 1257 1064 1232 ' +
  // Dol Amroth headland and Cobas Haven on the Bay of Belfalas.
  'Q1053 1229 1044 1219 Q1036 1213 1030 1203 Q1038 1196 1034 1186 ' +
  'Q1036 1179 1031 1174 Q1022 1159 1005 1169 ' +
  'L1006 1177 1004 1192 1011 1204 1002 1218 1008 1236 998 1246 988 1261 980 1257 ' +
  '968 1250 958 1244 965 1226 Q929 1213 926 1188 L908 1184 916 1158 897 1148 ' +
  '899 1129 879 1126 867 1116 855 1112 Q822 1090 793 1109 L784 1108 774 1100 ' +
  '770 1111 752 1119 738 1108 723 1116 711 1109 692 1136 681 1128 665 1125 652 1131 ' +
  'L635 1145 618 1152 610 1137 594 1142 586 1142 563 1154 549 1146 524 1148 514 1152 ' +
  '508 1151 493 1164 ';

export const ATLAS_GEOGRAPHY: Omit<Atlas, 'places' | 'battles'> = {
  width: 2000,
  height: 1400,
  coasts: [
    ANCIENT_LAND,
    ...ISLANDS,
    ...OUTER_LANDS,
    {
      id: 'beleriand',
      d:
        'M-279 -58 L-261 -65 -251 -80 -244 -98 -238 -112 -236 -129 -230 -141 -222 -142 ' +
        '-210 -147 -196 -170 -167 -172 -154 -167 -145 -166 -121 -170 -107 -171 -97 -177 ' +
        '-85 -193 -72 -183 -60 -182 -43 -172 -25 -159 -12 -159 -2 -156 22 -155 31 -153 ' +
        '41 -139 55 -138 72 -147 88 -154 102 -153 115 -148 ' +
        EASTERN_SHORE +
        BELERIAND_SHORE +
        BELERIAND_LAKES +
        LAKES +
        HELCAR,
      exists: BELERIAND,
    },
    {
      id: 'middle-earth',
      d:
        'M192 129 Q156 88 179 20 L163 -8 165 -19 173 -31 177 -45 184 -56 192 -60 201 -70 ' +
        '207 -85 216 -91 220 -103 215 -114 234 -132 242 -152 ' +
        EASTERN_SHORE +
        'Q512 1138 555 1120 L556 1109 567 1102 575 1093 591 1093 Q618 1070 630 1035 ' +
        'L623 1029 609 1019 596 1030 584 1028 569 1016 L566 1001 552 997 540 979 523 968 ' +
        '535 962 541 960 541 952 540 941 524 930 528 922 533 911 527 908 514 905 506 899 ' +
        '498 883 485 877 476 852 L457 857 450 843 432 841 431 832 423 815 402 809 416 794 ' +
        '410 786 401 777 409 758 408 746 393 729 381 727 370 714 Q371 683 358 667 L348 668 ' +
        '335 663 343 648 338 632 331 620 314 618 305 611 305 593 313 584 297 589 280 579 ' +
        // The gulf crosses the gap between the surviving Blue Mountains.
        'Q274 568 267 563 L261 560 Q254 562 245 557 L235 554 Q229 545 223 546 ' +
        'L215 551 Q208 550 202 544 L195 533 207 535 Q213 534 220 529 ' +
        'L228 526 Q233 519 239 521 L249 526 Q258 528 266 523 L275 519 ' +
        'Q287 514 296 518 L307 518 Q311 518 312 522 Q315 529 321 526 Q325 522 326 515 L337 521 Q341 528 347 529 ' +
        'L357 524 Q362 522 369 527 L382 536 Q388 540 391 537 L395 540 403 544 ' +
        'Q401 537 396 532 L397 528 Q402 524 412 521 L425 516 Q431 512 432 507 ' +
        'Q431 502 424 499 L416 500 Q411 505 407 503 L397 501 Q395 495 391 495 ' +
        'L380 499 Q375 504 370 502 L355 498 Q350 495 346 496 ' +
        'Q325 506 306 497 L294 497 Q290 503 285 499 Q283 494 279 488 Q276 487 274 492 Q274 496 269 493 L263 483 ' +
        'L252 484 Q249 489 245 489 L235 484 226 489 213 487 ' +
        'Q220 481 222 475 L229 473 233 467 Q239 464 241 460 L249 454 ' +
        'Q253 459 262 463 L267 452 Q265 445 269 439 L274 436 282 423 ' +
        'L293 414 302 400 Q294 378 277 372 L279 353 280 344 Q257 314 261 281 L253 267 ' +
        '248 259 255 254 261 242 263 222 L284 227 301 221 315 208 334 214 345 225 365 208 ' +
        '392 214 400 201 419 190 436 194 451 197 Q503 186 509 157 L521 162 534 159 551 149 ' +
        '564 131 566 111 589 92 595 82 601 76 587 64 585 54 594 33 577 36 571 35 562 29 ' +
        'L563 5 574 -7 559 -22 548 -29 532 -39 525 -34 512 -25 503 -34 486 -50 Q419 -70 ' +
        '373 -34 L358 -36 348 -44 343 -50 333 -32 321 -18 308 -15 Q273 -8 278 35 L262 45 ' +
        '253 60 254 74 244 96 222 90 225 102 219 119 204 126 192 129Z ' +
        LAKES,
      exists: span(at('FA', 588)),
    },
    AMAN,
    ERESSEA,
    NUMENOR,
  ],
  roads: [
    {
      id: 'beleriand-roads',
      exists: BELERIAND,
      d:
        'M256 565 Q176 594 114 606 T32 618 Q-14 646 -62 677 T-172 676 ' +
        'M-4 329 Q14 388 30 448 Q56 498 126 492',
    },
    {
      id: 'beleriand-dwarf-road',
      // The road follows the northern bank of Ascar; the stony ford is on Gelion
      // just upstream of the confluence. Both eastern branch approaches are reconstructed.
      exists: [{ from: at('YT', 1250), to: at('FA', 587) }],
      d:
        'M414 319 Q418 337 402 349 M425 391 Q427 365 402 349 ' +
        'Q395 347 388 350 Q367 378 343 388 Q336 391 328 390 Q301 387 271.7 434.2 ' +
        'Q246 433 226 447 Q195 464 168 478 Q149 488 128 491',
    },
    {
      id: 'eldamar-road',
      exists: AMAN.exists,
      d: 'M-1126 756 Q-1082 763 -1035 774 ' + 'Q-1008 763 -983 746 Q-958 729 -938 708',
    },
    {
      id: 'numenor-roads',
      exists: span(at('SA', 32), at('SA', 3319)),
      d:
        // Main road through Ondosto on the southern edge of Forostar, past
        // Meneltarma to Armenelos, then the south shore of the firth.
        'M-628 716 Q-592 709 -557 724 Q-530 735 -505 707 Q-492 699 -485 705 ' +
        'Q-452 717 -450 743 Q-438 771 -430 795 Q-424 786 -412 779 ' +
        'M-557 724 Q-537 742 -518 765 Q-521 769 -525 777 ' +
        'M-430 795 Q-448 811 -446 832 Q-449 846 -436 858',
    },

    {
      id: 'erebor-road',
      exists: [{ from: { era: 'TA', year: 1999 } }],
      // The ancient approach follows the eastern bank and branches across
      // the Running River to Dale, then toward the lake on the west bank.
      d: 'M1544.1 145.6 Q1556 149 1559 159 Q1557 166 1555 172 Q1549 172 1540 176 M1540 176 Q1535 198 1538 212 T1542.2 224.2',
    },
    {
      id: 'ravenhill-road',
      exists: [{ from: { era: 'TA', year: 1999 } }],
      d: 'M1540 176 Q1536 173 1532 169',
    },
    {
      id: 'iron-hills-road',
      exists: [{ from: { era: 'TA', year: 2590 } }],
      d: 'M1555 172 Q1602 177 1654 165 T1718 150',
    },
    {
      id: 'belfalas-road',
      exists: [{ from: { era: 'SA', year: 3320 } }],
      d:
        'M1266 982 Q1256 1038 1245 1094 Q1237 1131 1219 1163 ' +
        'M1132 1188 Q1090 1178 1076 1196 T1040 1206',
    },
    GONDOR_CROSSINGS_ROAD,
    ...HARROWDALE_ROADS,
    DEEPING_APPROACH,
    DURIN_APPROACH,
    ISENGARD_ROAD,
    ISEN_BRIDGE,
    {
      id: 'harad-road',
      exists: [{ from: { era: 'SA', year: 3320 } }],
      d: 'M1318 1106 Q1358 1188 1386 1274 T1422 1384 Q1444 1446 1422 1498 Q1416 1506 1413 1515',
    },
    {
      id: 'east-road',
      // The Last Bridge crosses Mitheithel before the road reaches the Ford of Bruinen.
      d: 'M433 511 Q447 505 461 511 L524 524 548 532 Q621 497 660 496 L736 480 Q775 490 806 480 Q835 474 850 451 Q854 447 864 444',
      exists: span(at('TA', 1)),
    },
    {
      id: 'greenway',
      d:
        'M648 398 Q664 448 660 496 Q701 582 711 692 L770 762 Q827 791 869 840 ' +
        'L876 840 884 840 C892 843 891 853 907 855 S935 875 950 877 Q960 878 968 888 ' +
        'C981 878 998 886 1018 881 S1056 879 1074 878 Q1100 876 1124 884 ' +
        'C1135 887 1140 892 1147 890 S1163 879 1177 884 Q1195 888 1205 901 T1236 940',
      exists: span(at('SA', 3320)),
    },
    {
      id: 'mordor-road',
      d: 'M1432 744 Q1435 770 1452 794 C1474 825 1515 814 1538 835 S1584 842 1610 857 Q1646 877 1700 864 M1700 864 C1667 885 1669 901 1641 910 Q1612 916 1601 936 C1598 941 1593 941 1596 938 L1600 930 Q1601 927 1598 929 L1591 937 Q1589 939 1592 939 L1594 939 1588 942',
      exists: span(at('SA', 1000), at('TA', 3019)),
    },
    // A book-described route: the pass and the path beside the torrent, then the old road from Moria.
    {
      id: 'redhorn-path',
      exists: span(at('YT', 1250)),
      d: 'M950 530 Q963 528 980 532 Q989 536 995 542 Q1001 548 1003 555 M999 560 Q1001 569 1002 576 Q1004 580 1007 586 Q1017 599 1027 608 T1058 629',
    },
    {
      id: 'gondor-road',
      d: 'M1236 940 C1250 939 1268 958 1280 950 L1286 945.5 M1290 942.5 L1296 938 Q1304 932 1324 944 T1372 956',
      exists: span(at('SA', 3320)),
    },
  ],
  realms: [
    ...NORTHERN_REALMS,
    {
      id: 'rohan',
      d:
        'M750 986 C766 972 778 964 796 960 Q812 955 826 963 L843 949 879 930 912 939 ' +
        'L953 919 1007 925 1043 909 1082 914 1126 898 1164 905 1202 895 ' +
        'Q1190 874 1175 848 L1162 819 1110 801 Q1074 778 1031 758 L994 751 ' +
        'Q957 751 931 777 Q919 792 898 808 Q890 823 884 829 ' +
        'Q884 833 881 840 Q879 845 872 852 ' +
        // Follow the shared river reach down to the Adorn confluence; this is
        // territorial extent, not a claim of uninterrupted control.
        ISEN_TO_ADORN +
        ' Z',
      exists: span(at('TA', 2510)),
    },
    {
      id: 'gondor',
      d:
        'M755 984 Q775 962 825 956 L879 930 912 939 953 919 1007 925 1043 909 ' +
        'L1082 914 1145 913 1202 895 1229 870 Q1256 863 1274 895 L1330 918 ' +
        'L1360 953 1341 997 Q1352 1034 1328 1084 L1314 1144 1292 1186 1304 1251 L1279 1310 ' +
        'L1218 1291 1188 1274 1138 1261 1104 1261 1076 1217 1033 1161 992 1158 981 1237 ' +
        'L968 1237 937 1179 906 1115 856 1096 793 1091 752 1105 692 1119 652 1116 618 1131 ' +
        'L563 1154 493 1164 556 1109 Q685 1053 755 984Z',
      exists: span(at('SA', 3320)),
    },
    {
      id: 'mordor',
      d:
        'M1384 801 1411 769 1453 769 1482 754 1531 765 1583 747 1643 758 1690 750 ' +
        '1745 768 1782 761 1838 775 Q1851 826 1840 872 L1856 920 1844 957 1851 1011 ' +
        '1829 1054 1841 1113 1801 1124 1760 1116 1714 1133 1672 1122 1629 1138 1588 1130 ' +
        '1533 1141 1494 1127 1442 1139 1391 1115 1404 1074 1394 1035 1404 992 ' +
        '1393 950 1402 911 1390 877 1400 840 Z',
      exists: span(at('SA', 1000), at('TA', 3019)),
    },
  ],
  rivers: [
    {
      id: 'lhun',
      exists: span(at('FA', 588)),
      width: 3,
      d:
        'M396 293 Q410 288 418 298 T438 316 Q446 323 449 332 T466 350 ' +
        'C470 357 491 361 483 375 S472 391 478 400 Q486 414 481 429 ' +
        'C476 442 480 447 470 452 S462 466 449 473 Q442 477 440 486 T424 501',
    },
    {
      id: 'lhun-tributaries',
      exists: span(at('FA', 588)),
      width: 1.9,
      d: 'M406 369 Q421 355 436 364 T466 350 M549 351 Q517 365 512 393 T481 429',
    },
    {
      id: 'anduin-west-bank',
      width: 2,
      d:
        'M961 162 Q985 177 1002 165 T1048 181 Q1083 190 1117 168 ' +
        'M965 306 Q1003 284 1026 312 T1086 315 Q1114 300 1141 296 ' +
        'M957 404 Q982 427 1012 410 T1072 408 Q1115 433 1166 410 ' +
        'M978 546 Q991 530 1000 538 T1027 544 Q1042 539 1058 552 T1101 554 Q1116 557 1136 542 Q1146 532 1153 535 C1164 540 1162 526 1171 532 L1180 535',
    },
    {
      id: 'forest-river',
      width: 2.4,
      d:
        'M1360 73 Q1344 112 1377 140 T1409 208 Q1440 224 1454 208 T1516 216 L1548 224 ' +
        'M1304 215 Q1341 192 1359 211 T1409 208',
    },
    ...GONDOR_RIVERS,
    // Unnamed Forlindon stream shown on Tolkien’s map at Forlond.
    {
      id: 'forlond-stream',
      width: 1.65,
      exists: span(at('FA', 588)),
      d: 'M348 422 Q333 439 316 443 T297 459 Q281 465 285 474 T279 488',
    },
    {
      id: 'carnen',
      width: 2.3,
      d: 'M1720 148 Q1696 196 1702 246 Q1712 276 1731 298 C1744 332 1716 376 1677 423',
    },
    {
      id: 'celduin-mouth',
      width: 2.7,
      d: 'M1677 423 C1696 442 1705 462 1698 485 Q1694 507 1715 524 T1748 546',
    },
    {
      id: 'celduin-delta',
      width: 1.4,
      d: 'M1728 531 Q1741 530 1752 537 ' + 'M1733 537 Q1742 548 1758 553',
    },
    {
      id: 'poros',
      width: 2,
      d:
        'M1388 1106 Q1366 1128 1342 1122 T1296 1146 Q1264 1150 1248 1176 T' +
        GONDOR_JUNCTIONS.porosAnduin,
    },
    { id: 'harnen', width: 2.8, d: 'M1461 1129 Q1410 1216 1458 1269 T1394 1382' },
    {
      id: 'harnen-mouth',
      width: 1.4,
      d: 'M1414 1369 Q1403 1368 1393 1374 M1414 1369 Q1406 1378 1398 1387',
    },
    // Mitheithel from the Ettenmoors to the Last Bridge, and on to Tharbad.
    {
      id: 'hoarwell',
      width: 2.5,
      d: 'M900 313 Q874 335 855 358 T813 408 Q801 441 806 480 Q820 501 825 523 T844 552 Q824 570 783 595 Q773 631 758 650 T731 677',
    },
    {
      id: 'bruinen',
      width: 2.1,
      // The northern stream passes west of Imladris; a smaller stream comes out of its valley.
      d: 'M947 388 Q900 389 873 420 Q850 433 850 451 Q851 478 864 497 Q870 522 844 552 M930 443 Q904 454 880 449 T850 451',
    },
    {
      id: 'glanduin',
      width: 1.9,
      d: 'M941 607 Q918 615 899 624 T856 631 Q831 650 806 652 T770 660 Q750 658 731 677 L730.4 677.6',
    },
    {
      id: 'glanduin-delta',
      width: 1.15,
      d: 'M770 660 Q758 650 749 661 T731 677 M806 652 Q789 667 778 669 Q759 667 745.58 665.59',
    },
    {
      // The name Gwathló is used below the meeting of Glanduin and Mitheithel.
      id: 'greyflood',
      width: 3.2,
      d: 'M731 677 Q724 684 712 693 Q659 715 683 827 Q664 878 619 889 T523 968',
    },
    {
      id: 'harad-south',
      width: 3,
      d: 'M1609 1642 Q1562 1692 1511 1671 T1435 1745 Q1392 1801 1343 1785 T1239 1782',
    },

    ...BELERIAND_RIVERS,
    ...WEST_RIVERS,
    ...SPRING_RIVERS,
    {
      id: 'anduin',
      d:
        'M1085 -30 C1067 52 1129 94 1117 168 S1131 242 1141 296 ' +
        'C1155 333 1141 378 1166 410 Q1177 420 1171 431 T1174 450 ' +
        'C1183 459 1164 472 1171 483 S1163 499 1172 511 Q1184 518 1178 525 T1180 535 ' +
        'C1185 545 1173 550 1183 558 S1189 574 1181 579 Q1174 584 1180 591 ' +
        'C1188 602 1175 605 1179 615 S1173 626 1178 634 Q1186 643 1183 652 ' +
        'Q1189 662 1181 677 T1184 702 Q1177 712 1187 723 T1192 750 ' +
        // The upper Anduin opens into Nen Hithoel. The separate lower reach starts
        // in its southern outlet; no centreline crosses the island of Tol Brandir.
        'Q1182 760 1190 767 M1187 802 L1187 805 Q1184 818 1210 840 T1230 877 Q1233 900 1261 918 ' +
        'Q1274 926 1288 944 Q1299 957 1288 968 T1280 985 Q1265 1000 1274 1023 T1265 1051 C1250 1062 1268 1070 1257 1078 Q1250 1085 1251 1095 ' +
        'C1254 1130 1213 1137 1219 1163 C1222 1176 1211.25 1189.75 ' +
        GONDOR_JUNCTIONS.porosAnduin +
        ' C1189 1216.75 1177.5 1230 1179 1242 C1181 1259 1194 1257 1187 1272 Q1184 1277 1188 1289',
      width: 4.8,
    },
    {
      id: 'anduin-mouth',
      d: 'M1179 1242 C1171 1258 1158 1251 1150 1260 S1144 1271 1138 1284 M1179 1242 C1186 1252 1205 1247 1207 1262 S1227 1275 1218 1309',
      width: 2.2,
    },
    {
      id: 'anduin-delta',
      d: 'M1150 1260 C1159 1255 1156 1268 1161 1270 Q1166 1276 1161 1281 M1187 1272 C1197 1263 1200 1287 1210 1291 M1207 1262 C1206 1279 1216 1270 1220 1287',
      width: 1.15,
    },
    {
      id: 'baranduin',
      d:
        'M600 328 C625 376 600 413 626 459 Q649 493 609 533 ' +
        'C589 553 613 592 603 625 S570 676 555 703 Q543 736 493 743 T416 794',
      width: 3.6,
    },
    {
      id: 'the-water',
      width: 1.4,
      d: 'M486 513 Q508 518 525 521 T568 519 Q592 515 616 518',
    },
    ISEN,
    ISEN_EAST_FORD,
    ADORN,
    {
      id: 'limlight',
      width: 1.85,
      d: 'M948 707 Q961 713 974 701 T1015 706 Q1028 717 1048 705 T1087 699 Q1103 688 1120 697 T1154 696 Q1165 692 1184 702',
    },
    {
      id: 'nimrodel',
      width: 1.35,
      d: 'M971 599 Q995 604 1014 613 T1060 625',
    },
    {
      id: 'entwash',
      d: 'M964 784 C980 776 1002 808 1028 817 S1074 851 1101 838 Q1138 822 1155 841 T1210 840',
      width: 2.4,
    },
    DEEPING_STREAM,
    SIRANNON,
    {
      id: 'snowbourn',
      width: 1.45,
      d:
        'M971 912 Q975 906 973 903 C969 896 981 896 978 888 S986 879 990 874 ' +
        'C995 867 1001 874 1008 869 S1021 869 1028 863 Q1032 858 1039 858 ' +
        'C1050 857 1042 850 1053 848 Q1062 846 1064.125 835.75',
    },
    {
      // The torrent descends from the Redhorn Gate into the northern tip of Mirrormere.
      id: 'dimrill-torrent',
      width: 1.3,
      d: 'M984 533 Q994 538 998 545 T1007 560',
    },
    {
      id: 'celebrant',
      // Its spring is below Mirrormere; keep a dry interval between lake and river.
      d: 'M1010 583 Q1010 592 1020 604 Q1037 603 1045 615 T1060 625 Q1072 623 1085 626 T1115 615 Q1139 604 1152 612 T1179 615',
      width: 2.2,
    },
    {
      id: 'running-river',
      d: 'M1544.1 145.6 Q1556 156 1549 166 Q1543 176 1548 187 Q1555 204 1548 224 Q1541 246 1567 265 T1582 311 Q1591 353 1631 369 T1677 423',
      width: 2.6,
    },
    {
      id: 'early-mouths',
      exists: BELERIAND,
      width: 2.8,
      d: 'M416 794 Q371 843 363 916 T271 1117 M523 968 Q482 1029 449 1031 T379 1182',
    },
  ],
  ranges: [
    ...WORLD_RANGES,
    ...BELERIAND_RANGES,
    ...WEST_RANGES,
    ...GONDOR_RANGES,
    {
      id: 'angmar',
      size: 13,
      points: [
        [948, 65],
        [914, 84],
        [899, 115],
        [865, 130],
        [838, 164],
      ],
    },
    {
      id: 'northern-spur',
      size: 10,
      points: [
        [960, 303],
        [931, 292],
        [902, 264],
        [865, 259],
      ],
    },
    {
      id: 'southern-spur',
      size: 12,
      points: [
        [958, 588],
        [981, 610],
        [1012, 624],
        [1023, 651],
      ],
    },
    {
      id: 'emyn-muil',
      size: 8,
      points: [
        [1113, 794],
        [1144, 775],
        [1161, 766],
        [1167, 791],
        [1169, 800],
      ],
    },
    {
      id: 'emyn-muil-east',
      size: 8,
      points: [
        [1208, 798],
        [1217, 767],
        [1238, 768],
        [1257, 798],
      ],
    },
    { id: 'tol-brandir', size: 2.5, points: [[1191, 794]] },
    {
      id: 'emyn-uial',
      size: 9,
      points: [
        [517, 266],
        [541, 286],
        [524, 313],
        [549, 351],
      ],
    },
    {
      id: 'misty',
      points: [
        [948, 65],
        [966, 117],
        [950, 165],
        [955, 210],
        [973, 253],
        [960, 303],
        [967, 344],
        [944, 387],
        [952, 430],
        [977, 474],
        [958, 513],
        [977, 547],
        [958, 588],
        [969, 637],
        [942, 686],
        [947, 724],
        [925, 755],
      ],
      size: 19,
    },
    {
      id: 'white',
      points: [
        [813, 968],
        [857, 939],
        [901, 951],
        [941, 928],
        [987, 930],
        [1022, 945],
        [1070, 925],
        [1111, 938],
        [1152, 915],
        [1192, 929],
        [1216, 916],
      ],
      size: 16,
    },
    {
      id: 'ash',
      points: [
        [1396, 778],
        [1421, 766],
        [1482, 754],
        [1531, 765],
        [1583, 747],
        [1643, 758],
        [1690, 750],
        [1745, 768],
        [1782, 761],
        [1838, 775],
      ],
      size: 16,
    },
    {
      id: 'shadow',
      points: [
        [1396, 778],
        [1384, 801],
        [1400, 840],
        [1390, 877],
        [1402, 911],
        [1393, 950],
        [1404, 992],
        [1394, 1035],
        [1404, 1074],
        [1391, 1115],
        [1442, 1139],
        [1494, 1127],
        [1533, 1141],
        [1588, 1130],
        [1629, 1138],
        [1672, 1122],
        [1714, 1133],
        [1760, 1116],
        [1801, 1124],
      ],
      size: 16,
    },
    {
      id: 'grey',
      points: [
        [1131, 88],
        [1174, 73],
        [1210, 79],
        [1266, 64],
        [1311, 85],
        [1360, 73],
        [1404, 93],
        [1453, 86],
        [1500, 109],
        [1546, 105],
      ],
      size: 15,
    },
    {
      id: 'blue-north',
      exists: BELERIAND,
      points: [
        [362, 133],
        [382, 170],
        [369, 209],
        [387, 246],
      ],
      size: 16,
    },
    {
      id: 'tol-fuin-ridge',
      points: [
        [140, 277],
        [170, 269],
        [198, 275],
      ],
      size: 9,
      exists: span(at('FA', 588)),
    },
    {
      id: 'himling-summit',
      points: [[251, 336]],
      size: 8,
      exists: span(at('FA', 588)),
    },
    {
      id: 'tol-morwen-summit',
      points: [[4, 509]],
      size: 4,
      exists: span(at('FA', 588)),
    },
    {
      id: 'blue',
      points: [
        [387, 246],
        [396, 293],
        [381, 331],
        [406, 369],
        [396, 410],
        [409, 450],
        [392, 477],
      ],
      size: 16,
    },
    {
      id: 'blue-south',
      points: [
        [393, 553],
        [417, 582],
        [409, 629],
        [431, 661],
        [423, 703],
      ],
      size: 14,
    },
  ],
  forests: [
    ...BELERIAND_FORESTS,
    // Groves on the slopes of Nen Hithoel, with exposed ridgelines and the clearing at Parth Galen.
    {
      id: 'nen-hithoel-slopes',
      reach: 5,
      points: [
        [1174, 770],
        [1173, 779],
        [1172, 785],
        [1177, 801],
        [1207, 774],
        [1207, 782],
        [1204, 790],
      ],
    },
    {
      id: 'dorwinion-woods',
      points: [
        [1734, 569],
        [1756, 581],
        [1742, 601],
        [1768, 604],
      ],
    },
    ...WEST_FORESTS,
    ...SPRING_FORESTS,
    ...ISENGARD_WOODLAND,
    {
      id: 'hildorien-woods',
      points: [
        [2332, 868],
        [2341, 848],
        [2350, 862],
        [2344, 906],
        [2356, 912],
      ],
    },
    {
      id: 'ithilien',
      points: [
        [1326, 893],
        [1310, 923],
        [1338, 940],
        [1325, 966],
        [1344, 997],
        [1311, 1003],
        [1323, 1032],
        [1302, 1058],
        [1336, 1072],
        [1293, 1092],
      ],
    },
    {
      id: 'gondor-foothills',
      points: [
        [892, 995],
        [913, 1022],
        [885, 1035],
        [955, 1014],
        [978, 991],
        [1027, 1028],
        [1055, 1046],
        [1110, 992],
        [1127, 1017],
        [1160, 989],
      ],
    },
    {
      id: 'wild-wood',
      exists: span(START, at('FA', 587)),
      points: [
        [2052, 178],
        [2017, 202],
        [2069, 218],
        [2047, 244],
        [2014, 258],
        [1991, 294],
        [2022, 302],
        [2034, 338],
        [1982, 340],
        [2005, 371],
        [1971, 402],
        [2016, 415],
        [2040, 452],
        [2008, 480],
        [2059, 492],
      ],
    },
    {
      id: 'greenwood',
      points: [
        [1370, 165],
        [1399, 170],
        [1355, 191],
        [1382, 194],
        [1411, 200],
        [1438, 212],
        [1334, 216],
        [1360, 222],
        [1392, 220],
        [1421, 228],
        [1452, 235],
        [1320, 241],
        [1349, 249],
        [1378, 249],
        [1425, 251],
        [1461, 261],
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
        [1295, 351],
        [1331, 361],
        [1364, 362],
        [1394, 360],
        [1424, 367],
        [1455, 369],
        [1480, 385],
        [1287, 380],
        [1316, 388],
        [1349, 391],
        [1381, 386],
        [1409, 393],
        [1443, 397],
        [1465, 416],
        [1291, 409],
        [1324, 419],
        [1360, 420],
        [1390, 420],
        [1422, 427],
        [1450, 443],
        [1280, 435],
        [1305, 446],
        [1340, 448],
        [1370, 451],
        [1404, 450],
        [1428, 468],
        [1279, 467],
        [1319, 474],
        [1352, 478],
        [1381, 483],
        [1407, 490],
        [1260, 492],
        [1291, 503],
        [1323, 503],
        [1361, 508],
        [1387, 519],
        [1297, 530],
        [1334, 529],
        [1359, 541],
        [1310, 550],
        [1337, 563],
      ],
    },
    {
      // Its eaves stop short of Isengard and the Fords of Isen.
      id: 'fangorn',
      reach: 9,
      points: [
        [926, 773],
        [949, 768],
        [970, 776],
        [909, 795],
        [936, 794],
        [961, 804],
        [983, 797],
        [918, 818],
        [947, 821],
        [973, 827],
        [1000, 821],
      ],
    },
    {
      id: 'lorien',
      points: [
        [1045, 566],
        [1070, 558],
        [1095, 567],
        [1033, 589],
        [1059, 590],
        [1080, 612],
        [1104, 615],
        [1127, 601],
      ],
    },
    {
      // Between the Brandywine and the Barrow-downs, south of the East Road.
      id: 'old-forest',
      reach: 6,
      points: [
        [619, 546],
        [630, 551],
        [617, 559],
        [629, 565],
        [620, 573],
        [628, 581],
      ],
    },
  ],
  labels: [
    ...WORLD_LABELS,
    ...BELERIAND_LABELS,
    ...LAND_LABELS,
    ...NORTHERN_LABELS,
    ...GONDOR_RIVER_LABELS,
    DEEPING_LABEL,
    SIRANNON_LABEL,
    ADORN_LABEL,
    { id: 'eriador', text: 'ЕРІАДОР', x: 600, y: 760, kind: 'region' },
    { id: 'rohan', text: 'РОГАН', x: 1040, y: 850, kind: 'region', exists: span(at('TA', 2510)) },
    {
      id: 'snowbourn-label',
      text: 'Сноуборн',
      x: 1018,
      y: 857,
      kind: 'local',
      exists: span(at('TA', 2510)),
    },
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
      x: 1575,
      y: 1091,
      kind: 'region',
      exists: span(at('SA', 1000), at('TA', 3019)),
    },
    {
      id: 'dale-label',
      text: NAMES.dale.uk,
      x: 1528,
      y: 176,
      kind: 'local',
      exists: [
        { from: { era: 'TA', year: 2590 }, to: { era: 'TA', year: 2770 } },
        { from: { era: 'TA', year: 2941 } },
      ],
    },
    {
      id: 'esgaroth-label',
      text: NAMES.esgaroth.uk,
      x: 1564,
      y: 221,
      kind: 'local',
      exists: [{ from: { era: 'TA', year: 2590 } }],
    },
    { id: 'long-lake', text: 'Довге озеро', x: 1568, y: 241, kind: 'local' },
    { id: 'iron-hills-label', text: NAMES['iron-hills'].uk, x: 1720, y: 132, kind: 'detail' },
    { id: 'celduin-label', text: 'Келдуїн', x: 1621, y: 356, kind: 'local' },
    { id: 'carnen-label', text: 'Карнен', x: 1732, y: 288, kind: 'local' },
    { id: 'sea-of-rhun', text: 'Море Рун', x: 1831, y: 576, kind: 'detail' },
    { id: 'dorwinion', text: 'Дорвініон', x: 1742, y: 604, kind: 'local' },
    { id: 'evendim-label', text: 'Озеро Евендім', x: 588, y: 292, kind: 'local' },
    { id: 'weathertop-label', text: 'Амон-Сул', x: 756, y: 472, kind: 'local' },
    { id: 'baranduin-label', text: 'Барандуїн', x: 633, y: 454, kind: 'local' },
    {
      id: 'dol-amroth-label',
      text: NAMES['dol-amroth'].uk,
      x: 1040,
      y: 1206,
      kind: 'detail',
      exists: [{ from: { era: 'TA', year: 1981 } }],
    },
    {
      id: 'pelargir-label',
      text: 'Пеларґір',
      x: 1244,
      y: 1161,
      kind: 'detail',
      exists: [{ from: { era: 'SA', year: 2350 } }],
    },
    { id: 'poros-label', text: 'Порос', x: 1291, y: 1166, kind: 'local' },
    { id: 'harnen-label', text: 'Гарнен', x: 1468, y: 1272, kind: 'local' },
    ...WEST_LABELS,
    {
      id: 'greenwood',
      text: 'Зеленолісся',
      x: 1360,
      y: 385,
      kind: 'feature',
      exists: span(START, at('TA', 1049)),
    },
    {
      id: 'mirkwood',
      text: 'Лихолісся',
      x: 1360,
      y: 385,
      kind: 'feature',
      exists: span(at('TA', 1050)),
    },
    { id: 'anduin', text: 'Андуїн', x: 1217, y: 721, kind: 'detail' },
    { id: 'celebrant', text: 'Келебрант', x: 1106, y: 640, kind: 'local' },
    { id: 'limlight', text: 'Лімлайт', x: 1066, y: 719, kind: 'local' },
    { id: 'emyn-muil', text: 'Емін-Муїл', x: 1241, y: 783, kind: 'detail' },
    { id: 'fanwood', text: 'Фанґорн', x: 1009, y: 750, kind: 'detail' },
    { id: 'misty', text: 'Мглисті гори', x: 819, y: 240, kind: 'feature' },
    { id: 'belegaer', text: 'Белегаер', x: 200, y: 780, kind: 'sea', exists: span(at('SA', 3320)) },
    { id: 'belfalas', text: 'Белфаласька затока', x: 1080, y: 1372, kind: 'sea' },
  ],
};
