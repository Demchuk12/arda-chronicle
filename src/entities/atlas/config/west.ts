import { NAMES } from '@shared/config';
import type { Coast, Forest, MapLabel, MountainRange, River } from '../model/atlas.types';

export const AMAN: Coast = {
  id: 'aman',
  exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'SA', year: 3319 } }],
  d:
    'M-1547 340 Q-1500 249 -1518 173 L-1471 110 -1454 42 -1389 1 -1345 -63 -1266 -62 ' +
    'Q-1210 -94 -1105 -46 L-1083 -59 -981 -25 -925 -45 -852 -8 -806 -22 -713 20 ' +
    'Q-657 29 -625 9 L-577 16 -537 6 -505 32 -475 22 -444 41 -412 30 -385 42 -419 54 ' +
    'L-456 78 -483 115 -511 111 -549 146 -605 149 -646 186 ' +
    'Q-742 200 -776 273 L-806 286 -811 320 -854 355 -863 411 ' +
    'L-902 457 -891 485 -926 502 -921 529 -950 555 -922 576 ' +
    'L-945 610 -896 600 -878 566 -853 571 -854 609 -879 658 ' +
    'Q-937 686 -952 727 L-949 756 -979 772 -1006 761 -991 786 ' +
    'Q-967 805 -950 796 L-920 834 -883 850 -865 884 -829 891 ' +
    'L-817 916 -849 953 -824 1000 -831 1030 -799 1065 -803 1104 ' +
    'Q-760 1163 -778 1203 L-749 1256 -757 1310 -717 1371 -684 1390 -667 1445 ' +
    'Q-633 1488 -557 1516 L-513 1564 -463 1579 -421 1616 -363 1640 -395 1660 ' +
    'L-472 1646 -543 1674 -616 1648 -674 1656 -785 1620 -864 1637 -941 1604 ' +
    'Q-1034 1626 -1100 1579 L-1126 1528 -1185 1517 -1201 1475 -1266 1467 -1321 1406 ' +
    'Q-1370 1397 -1364 1335 L-1428 1277 -1407 1246 -1433 1199 -1485 1164 -1462 1094 ' +
    'L-1529 1032 -1512 979 -1546 900 Q-1590 868 -1568 793 L-1612 716 -1572 633 ' +
    'L-1584 564 -1547 500 -1572 471 -1543 413 -1563 380 Z',
};

export const ERESSEA: Coast = {
  id: 'tol-eressea',
  exists: AMAN.exists,
  d: 'M-903 729 L-884 719 -877 698 -859 701 -846 684 -822 699 -827 720 -809 741 -837 748 -853 765 -865 752 -889 758 Z',
};

export const NUMENOR: Coast = {
  id: 'numenor',
  exists: [{ from: { era: 'SA', year: 1 }, to: { era: 'SA', year: 3319 } }],
  d:
    'M-471 593 L-449 607 -453 633 -429 644 -436 668 Q-422 682 -424 700 ' +
    'L-410 719 Q-397 724 -382 702 L-366 706 -346 691 -326 697 -297 675 -265 674 ' +
    'L-279 701 -275 712 -308 726 -330 751 -353 753 -368 769 -387 766 -411 783 ' +
    'Q-388 783 -372 798 L-348 801 -342 827 -316 840 -318 869 -291 886 -303 907 ' +
    'L-349 891 -365 871 -397 866 -409 849 -430 849 -442 834 -463 829 ' +
    'Q-485 834 -507 862 L-516 892 -546 914 -551 930 -587 951 -583 924 -601 914 ' +
    'L-585 885 -598 863 -577 829 -591 820 -564 798 -546 797 -527 778 ' +
    'Q-550 761 -574 773 L-620 769 -652 788 -638 749 -650 736 -633 716 -645 695 ' +
    'L-619 697 -603 673 -576 680 -557 665 -532 686 -519 705 -502 694 ' +
    'L-509 669 -495 648 -509 630 -489 613 -478 623Z',
};

export const WEST_RANGES: MountainRange[] = [
  {
    id: 'pelori-north',
    exists: AMAN.exists,
    size: 22,
    points: [
      [-724, 151],
      [-824, 207],
      [-903, 308],
      [-962, 377],
      [-978, 462],
      [-1016, 511],
      [-1023, 611],
      [-1055, 691],
      [-1043, 725],
    ],
  },
  {
    id: 'pelori-south',
    exists: AMAN.exists,
    size: 23,
    points: [
      [-1040, 813],
      [-1000, 848],
      [-981, 902],
      [-928, 950],
      [-943, 1008],
      [-893, 1093],
      [-864, 1165],
      [-826, 1276],
      [-779, 1378],
      [-688, 1492],
      [-570, 1567],
    ],
  },
  { id: 'meneltarma', exists: NUMENOR.exists, size: 19, points: [[-474, 765]] },
];

export const WEST_FORESTS: Forest[] = [
  {
    id: 'lorien-aman',
    exists: AMAN.exists,
    points: [
      [-1270, 793],
      [-1239, 781],
      [-1215, 758],
      [-1175, 780],
      [-1156, 749],
      [-1194, 733],
      [-1238, 742],
      [-1266, 759],
      [-1250, 821],
      [-1218, 813],
      [-1202, 841],
      [-1182, 804],
      [-1153, 823],
      [-1138, 792],
    ],
  },
  {
    id: 'orome',
    exists: AMAN.exists,
    points: [
      [-1154, 1027],
      [-1121, 1059],
      [-1090, 1040],
      [-1069, 1072],
      [-1044, 1021],
      [-1080, 995],
      [-1123, 1006],
      [-1105, 977],
      [-1060, 953],
      [-1016, 982],
      [-1006, 1034],
      [-1032, 1085],
      [-983, 1108],
      [-955, 1090],
      [-952, 1125],
      [-1014, 1134],
      [-1048, 1113],
      [-1098, 1093],
    ],
  },
  {
    id: 'nisimaldar',
    exists: NUMENOR.exists,
    points: [
      [-603, 746],
      [-589, 753],
      [-567, 748],
      [-544, 737],
    ],
  },
];

export const WEST_RIVERS: River[] = [
  { id: 'nunduin', exists: NUMENOR.exists, width: 2, d: 'M-490 775 Q-502 781 -515 781 T-527 778' },
  { id: 'siril', exists: NUMENOR.exists, width: 2.6, d: 'M-474 779 Q-466 785 -474 793 T-463 829' },
];

export const WEST_LABELS: MapLabel[] = [
  {
    id: 'meneltarma',
    text: NAMES.meneltarma.uk,
    x: -474,
    y: 742,
    kind: 'detail',
    exists: NUMENOR.exists,
  },
  {
    id: 'armenelos',
    text: NAMES.armenelos.uk,
    x: -430,
    y: 795,
    kind: 'detail',
    exists: NUMENOR.exists,
  },
  {
    id: 'taniquetil',
    text: NAMES.taniquetil.uk,
    x: -1048,
    y: 891,
    kind: 'detail',
    exists: AMAN.exists,
  },
  {
    id: 'aman',
    text: NAMES.aman.uk.toUpperCase(),
    x: -1170,
    y: 369,
    kind: 'region',
    exists: AMAN.exists,
  },
  {
    id: 'valinor',
    text: NAMES.valinor.uk.toUpperCase(),
    x: -1215,
    y: 651,
    kind: 'region',
    exists: AMAN.exists,
  },
  { id: 'pelori', text: NAMES.pelori.uk, x: -1100, y: 478, kind: 'feature', exists: AMAN.exists },
  { id: 'eldamar', text: NAMES.eldamar.uk, x: -891, y: 830, kind: 'feature', exists: AMAN.exists },
  {
    id: 'tol-eressea',
    text: NAMES['tol-eressea'].uk,
    x: -770,
    y: 678,
    kind: 'feature',
    exists: ERESSEA.exists,
  },
  {
    id: 'numenor',
    text: NAMES.numenor.uk.toUpperCase(),
    x: -460,
    y: 566,
    kind: 'region',
    exists: NUMENOR.exists,
  },
  { id: 'great-sea', text: 'Белегаер', x: -570, y: 388, kind: 'sea', exists: AMAN.exists },
];
