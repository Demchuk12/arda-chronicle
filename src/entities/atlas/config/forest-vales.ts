import { NAMES } from '@shared/config';
import type { Forest, GeographicPath, MapLabel, River } from '../model/atlas.types';

const witnessed = [{ from: { era: 'TA' as const, year: 3019 } }];

/** The original lower rivers and surviving junctions remain unchanged. Exact
 * branch/crossing points are shared by the SVG banks and the route overlays.
 * Shapes are schematic: Tolkien did not survey the forest headwaters. */
export const FOREST_JUNCTIONS = {
  nimrodelMouth: '1060 625',
  nimrodelFord: '1047 623.125',
  silverlodeBridge: '1085 626',
  silverlodeMouth: '1179 615',
  entwashHead: '964 784',
  wellinghallStream: '950 781',
  limlightMouth: '1184 702',
} as const;

export const NIMRODEL: River = {
  id: 'nimrodel',
  width: 1.35,
  // Exact de Casteljau split of the existing second quadratic at t=.75.
  d:
    'M971 599 Q995 604 1014 613 Q1028.25 619.75 ' +
    FOREST_JUNCTIONS.nimrodelFord +
    ' Q1053.25 624.25 ' +
    FOREST_JUNCTIONS.nimrodelMouth,
};

export const SILVERLODE: River = {
  id: 'celebrant',
  width: 2.2,
  // The spring is below Mirrormere; keep the dry interval.
  d:
    'M1010 583 Q1010 592 1020 604 Q1037 603 1045 615 T' +
    FOREST_JUNCTIONS.nimrodelMouth +
    ' Q1072 623 ' +
    FOREST_JUNCTIONS.silverlodeBridge +
    ' Q1098 629 1115 615 Q1139 604 1152 612 T' +
    FOREST_JUNCTIONS.silverlodeMouth,
};

export const ENTWASH: River = {
  id: 'entwash',
  width: 2.4,
  // Preserve the original course from the head of the old map path, including
  // the Snowbourn junction. Numerous mountain springs feed the forest valley.
  d:
    'M936 761 Q942 770 946 771 Q952 777 ' +
    FOREST_JUNCTIONS.wellinghallStream +
    ' Q954 785 ' +
    FOREST_JUNCTIONS.entwashHead +
    ' C980 776 1002 808 1028 817 S1074 851 1101 838 Q1138 822 1155 841 T1210 840',
};
export const ENTWASH_HEADWATERS: River[] = [
  {
    id: 'entwash-north-spring',
    width: 1.1,
    d: 'M950 753 Q950 762 955 768 Q960 777 ' + FOREST_JUNCTIONS.entwashHead,
  },
  {
    id: 'wellinghall-stream',
    width: 1,
    d: 'M939 778 Q942 775 945 778 T' + FOREST_JUNCTIONS.wellinghallStream,
  },
];
// The northern edge of Rohan includes the Wold up to the Limlight.
// Follow the eastern river north from the former lower boundary, then the
// reversed main river course and Limlight quadratics back to the forest.
export const ROHAN_WOLD_BOUNDARY =
  'Q1190 843 1210 840 Q1184 818 1187 805 L1187 802 L1190 767 ' +
  'Q1182 760 1192 750 Q1197 734 1187 723 Q1177 712 ' +
  FOREST_JUNCTIONS.limlightMouth +
  ' Q1165 692 1154 696 Q1137 706 1120 697 Q1103 688 1087 699 ' +
  'Q1068 693 1048 705 Q1028 717 1015 706 Q1017 735 994 751';

export const FOREST_WITNESS_PATHS: GeographicPath[] = [
  {
    id: 'lorien-fellowship-approach',
    exists: witnessed,
    // Follow the lower dale; the broken Nimrodel bridge was not usable.
    // Leave a visible gap at the stream, which the travellers waded.
    d: 'M1027 608 Q1033 611 1045 622 M1049 625 Q1061 634 1075 630 L1082 628',
  },
  {
    id: 'lorien-rope-crossing',
    exists: witnessed,
    d: 'M1082 628 L' + FOREST_JUNCTIONS.silverlodeBridge + ' L1089 623',
  },
  {
    id: 'lorien-inner-path',
    exists: witnessed,
    d: 'M1089 623 Q1103 606 1121 585 Q1137 585 1156 598 L1170 607',
  },
  {
    id: 'fangorn-witness-path',
    exists: witnessed,
    // The hobbits reached the hill from the eastern eaves, then travelled
    // westwards to Treebeard’s hall and the assembly; not a built highway.
    d: 'M1006 803 Q993 798 980 793 Q971 786 957 779 L945 774 M945 774 Q943 791 954 811',
  },
];

/** Map glyphs occupy both banks of the silver river, with the Naith extending
 * towards the Anduin. No invented year-by-year changes of ancient woodland.
 * Entwood is deliberately rooted against the southern mountain slopes;
 * the open Wold remains to the east and the valley of Isengard west of it. */
export const FOREST_VALES: Forest[] = [
  {
    id: 'fangorn',
    reach: 10,
    points: [
      [950, 704],
      [966, 708],
      [943, 723],
      [961, 728],
      [981, 729],
      [939, 742],
      [954, 748],
      [975, 751],
      [989, 750],
      [944, 768],
      [965, 767],
      [983, 772],
      [1000, 774],
      [934, 784],
      [949, 786],
      [970, 787],
      [990, 789],
      [926, 802],
      [944, 804],
      [961, 805],
      [980, 808],
      [999, 804],
      [930, 819],
      [948, 822],
      [969, 826],
      [988, 826],
      [1006, 820],
    ],
  },
  {
    id: 'lorien-westerly',
    reach: 10,
    points: [
      [1030, 575],
      [1047, 567],
      [1064, 560],
      [1083, 563],
      [1027, 591],
      [1045, 586],
      [1064, 581],
      [1082, 580],
      [1046, 604],
      [1065, 602],
      [1080, 599],
      [1051, 632],
      [1066, 637],
      [1081, 640],
      [1099, 636],
    ],
  },
  {
    id: 'lorien-naith',
    reach: 10,
    points: [
      [1102, 570],
      [1121, 569],
      [1140, 574],
      [1157, 576],
      [1102, 586],
      [1120, 586],
      [1139, 588],
      [1158, 591],
      [1164, 606],
      [1105, 602],
      [1122, 599],
      [1142, 604],
    ],
  },
];

export const FOREST_VALE_LABELS: MapLabel[] = [
  { id: 'entwash-label', text: NAMES.entwash.uk, x: 1045, y: 834, kind: 'local' },
  { id: 'wold-label', text: NAMES.wold.uk, x: 1073, y: 749, kind: 'local' },
  {
    id: 'naith-label',
    text: NAMES['lorien-naith'].uk,
    x: 1124,
    y: 578,
    kind: 'near',
    exists: witnessed,
  },
  {
    id: 'egladil-label',
    text: NAMES['lorien-egladil'].uk,
    x: 1162,
    y: 586,
    kind: 'near',
    exists: witnessed,
  },
];
