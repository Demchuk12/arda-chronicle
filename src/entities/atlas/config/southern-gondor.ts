import { NAMES } from '@shared/config';
import type { GeographicPath, MapLabel, MountainRange, River } from '../model/atlas.types';

/**
 * Original schematic reconstruction of the southern drainage basins.
 * Junctions are shared exactly between river paths; names follow the later
 * Gondorian account (Serni continues below the Gilrain confluence).
 */
export const GONDOR_JUNCTIONS = {
  cirilRinglo: '1036 1100',
  ringloMorthond: '1016 1151',
  gilrainSerni: '1132 1188',
  celosSirith: '1180 1045',
  sirithAnduin: '1219 1163',
  eruiAnduin: '1251 1095',
  porosAnduin: '1200.125 1203.25',
} as const;

const j = GONDOR_JUNCTIONS;

export const GONDOR_RIVERS: readonly River[] = [
  {
    id: 'lefnui',
    width: 2.1,
    d: 'M813 968 Q802 984 808 997 T793 1043 Q779 1067 786 1083 T774 1100',
  },
  {
    id: 'morthond',
    width: 2.6,
    d:
      'M983 948 Q975 965 956 977 T939 1006 Q919 1017 922 1040 Q926 1060 949 1080 T979 1114 Q991 1140 ' +
      j.ringloMorthond +
      ' Q1018 1158 1005 1169',
  },
  {
    id: 'ciril',
    width: 1.8,
    d: 'M1019 979 Q1006 994 1009 1017 T1016 1053 Q1028 1070 ' + j.cirilRinglo,
  },
  {
    id: 'ringlo',
    width: 2.25,
    d:
      'M1058 943 Q1071 966 1074 980 T1090 1001 Q1096 1025 1074 1041 Q1060 1064 1056 1081 T' +
      j.cirilRinglo +
      ' Q1032 1120 1022 1128 T' +
      j.ringloMorthond,
  },
  {
    id: 'gilrain',
    width: 2.25,
    d:
      'M1098 946 Q1103 966 1115 980 T1121 1012 Q1113 1029 1124 1043 T1128 1082 Q1134 1122 1121 1144 T' +
      j.gilrainSerni +
      ' M1126 950 Q1120 964 1115 980',
  },
  {
    id: 'serni',
    width: 2.4,
    d:
      'M1164 1051 Q1148 1071 1156 1092 T1150 1131 Q1145 1161 ' +
      j.gilrainSerni +
      ' Q1133 1212 1122 1230 T1104 1279',
  },
  {
    id: 'celos',
    width: 1.65,
    d: 'M1139 953 Q1158 971 1159 993 T1167 1020 Q1173 1034 ' + j.celosSirith,
  },
  {
    id: 'sirith',
    width: 2.3,
    d:
      'M1171 945 Q1183 968 1177 984 T1183 1019 Q1186 1031 ' +
      j.celosSirith +
      ' Q1193 1062 1193 1090 T1206 1126 Q1210 1147 ' +
      j.sirithAnduin,
  },
  {
    id: 'erui',
    width: 1.95,
    d: 'M1206 950 Q1196 972 1210 986 T1224 1011 Q1238 1023 1248 1040 Q1257 1065 ' + j.eruiAnduin,
  },
];

export const GONDOR_RANGES: readonly MountainRange[] = [
  // Ciril rises in an isolated height south of the main White Mountains.
  { id: 'ciril-source', points: [[1019, 979]], size: 6 },
  // Green Hills, bounded by Lefnui in the west and Morthond in the east.
  {
    id: 'pinnath-gelin',
    points: [
      [827, 1032],
      [850, 1042],
      [871, 1036],
      [898, 1027],
    ],
    size: 7,
  },
  // The mountainous Belfalas promontory south of the two western tributaries.
  {
    id: 'belfalas-hills',
    points: [
      [1068, 1126],
      [1071, 1149],
      [1064, 1171],
      [1053, 1191],
      [1041, 1203],
    ],
    size: 8,
  },
];

/** Major eastbound journey corridor from the Stone of Erech to Pelargir. */
export const GONDOR_CROSSINGS_ROAD: GeographicPath = {
  id: 'erech-pelargir-road',
  exists: [{ from: { era: 'SA', year: 3320 } }],
  d: 'M953 985 Q982 1003 1009 1017 Q1040 1018 1074 1041 Q1088 1089 1104 1124 T1132 1188 Q1181 1170 1219 1163',
};

export const GONDOR_RIVER_LABELS: readonly MapLabel[] = [
  { id: 'lefnui-label', text: NAMES.lefnui.uk, x: 781, y: 1031, kind: 'near' },
  { id: 'morthond-label', text: NAMES.morthond.uk, x: 946, y: 1046, kind: 'local' },
  { id: 'ciril-label', text: NAMES.ciril.uk, x: 997, y: 1062, kind: 'near' },
  { id: 'ringlo-label', text: NAMES.ringlo.uk, x: 1064, y: 1086, kind: 'near' },
  { id: 'gilrain-label', text: NAMES.gilrain.uk, x: 1115, y: 1066, kind: 'local' },
  { id: 'serni-label', text: NAMES.serni.uk, x: 1153, y: 1159, kind: 'near' },
  { id: 'celos-label', text: NAMES.celos.uk, x: 1138, y: 1011, kind: 'near' },
  { id: 'sirith-label', text: NAMES.sirith.uk, x: 1213, y: 1086, kind: 'near' },
  { id: 'erui-label', text: NAMES.erui.uk, x: 1228, y: 1018, kind: 'near' },
  { id: 'cobas-haven-label', text: NAMES['cobas-haven'].uk, x: 1015, y: 1191, kind: 'near' },
  {
    id: 'erech-label',
    text: NAMES.erech.uk,
    x: 953,
    y: 985,
    kind: 'local',
    exists: [{ from: { era: 'SA', year: 3320 } }],
  },
  {
    id: 'linhir-label',
    text: NAMES.linhir.uk,
    x: 1139,
    y: 1190,
    kind: 'local',
    exists: [{ from: { era: 'TA', year: 1 } }],
  },
  {
    id: 'edhellond-label',
    text: NAMES.edhellond.uk,
    x: 1007,
    y: 1159,
    kind: 'local',
    exists: [{ from: { era: 'SA', year: 1 } }],
  },
];
