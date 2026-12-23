/** What the tactical paths leave out: the kind of ground, and works that stand on it. */
export interface Land {
  /** Tone of the open ground. */
  ground: 'grass' | 'steppe' | 'moor' | 'ash';
  /** Burnt or trampled ground: centre and reach. */
  scorched?: readonly (readonly [x: number, y: number, reach: number])[];
  /** Share of the heights under snow and of the plain under drifts. */
  snow?: number;
  drifts?: number;
  /** Hills with a round grassy back instead of bare crags. */
  downs?: readonly string[];
  /** Marsh outlines that stand for open water. */
  lakes?: readonly string[];
  /** Outlines filled with houses, or with their shells. */
  houses?: readonly string[];
  ruins?: readonly string[];
  /** Streams of fire, brooks, roads and earthworks. */
  fire?: readonly string[];
  brooks?: readonly string[];
  roads?: readonly string[];
  banks?: readonly string[];
  /** Towers that the plan does not outline. */
  keeps?: readonly string[];
  /** Tilled land. */
  fields?: string;
  /** Share of the open ground under loose trees. */
  trees?: number;
}

export const LANDS: Readonly<Record<string, Land>> = {
  'dagor-bragollach': {
    ground: 'steppe',
    scorched: [[350, 150, 250]],
    snow: 0.5,
    downs: ['himring'],
    fire: [
      'M345 88 C340 130 300 150 290 205 S240 270 228 320',
      'M350 88 C362 140 392 160 400 215 S452 290 470 338',
      'M356 86 C420 120 500 130 540 190 S610 270 640 330',
    ],
    trees: 0.1,
  },
  'nirnaeth-arnoediad': {
    ground: 'ash',
    snow: 0.5,
    downs: ['himring'],
    trees: 0.03,
  },
  'fall-of-gondolin': {
    ground: 'grass',
    snow: 0.75,
    downs: ['hill'],
    houses: ['city'],
    roads: ['M400 356 C402 390 380 404 330 420', 'M400 206 V356'],
    trees: 0.15,
  },
  'war-of-wrath': {
    ground: 'ash',
    snow: 0.35,
    fire: ['M400 124 C396 170 430 190 424 240', 'M392 124 C370 160 352 170 340 214'],
  },
  'sack-of-eregion': {
    ground: 'grass',
    snow: 0.6,
    downs: ['valley'],
    houses: ['city'],
    roads: ['M345 250 C440 236 560 280 668 262'],
    trees: 0.32,
  },
  'battle-of-the-gwathlo': {
    ground: 'grass',
    houses: ['tharbad', 'haven'],
    roads: ['M800 372 C730 350 680 320 600 296 S430 214 360 194 T240 0'],
    trees: 0.26,
  },
  'battle-of-dagorlad': {
    ground: 'ash',
    scorched: [[600, 380, 260]],
    downs: ['plain'],
    snow: 0,
    roads: ['M590 370 C580 300 560 200 520 120 S500 40 505 0'],
  },
  'siege-of-barad-dur': {
    keeps: ['M604 170 L632 164 648 186 636 214 606 216 594 192 Z'],
    ground: 'ash',
    scorched: [[400, 240, 700]],
    fire: ['M124 366 C150 400 210 400 250 440', 'M112 372 C96 410 90 440 60 478'],
    roads: ['M519 226 C430 240 360 300 250 300'],
  },
  'gladden-fields': {
    ground: 'grass',
    downs: ['hill'],
    brooks: ['M0 402 C160 380 300 420 480 372 S610 390 650 372'],
    trees: 0.3,
  },
  'battle-of-fornost': {
    ground: 'moor',
    downs: ['hills'],
    lakes: ['nenuial'],
    ruins: ['fornost-wall'],
    roads: ['M650 245 C655 320 640 400 655 480'],
    trees: 0.14,
  },
  celebrant: { ground: 'steppe', snow: 0.6, trees: 0.1 },
  azanulbizar: {
    ground: 'moor',
    drifts: 0.35,
    snow: 0.8,
    lakes: ['mirrormere'],
    brooks: ['M520 400 C600 392 680 420 800 398'],
    roads: ['M130 238 C240 250 330 330 420 338 S640 330 800 350'],
    trees: 0.2,
  },
  'five-armies': {
    ground: 'moor',
    snow: 0.7,
    scorched: [[400, 240, 200]],
    ruins: ['dale'],
    brooks: ['M400 165 C408 210 470 240 486 300 S470 400 500 480'],
    roads: ['M392 170 C380 220 392 270 398 315'],
    trees: 0.06,
  },
  hornburg: {
    ground: 'grass',
    snow: 0.4,
    brooks: ['M0 232 C90 240 180 262 240 262 S420 300 520 270 S700 230 800 250'],
    banks: ['M452 70 C492 160 494 320 452 420'],
    roads: ['M220 205 C330 200 420 230 474 236 S680 210 800 216'],
    trees: 0.08,
  },
  pelennor: {
    ground: 'grass',
    houses: ['minas-tirith'],
    fields: 'M190 120 C360 70 540 110 612 236 L560 400 C420 450 260 440 160 370 Z',
    roads: ['M190 245 C330 250 470 236 640 236', 'M186 262 C300 320 430 380 520 420'],
    trees: 0.18,
  },
  morannon: {
    ground: 'ash',
    scorched: [[400, 200, 420]],
    downs: ['hill-w', 'hill-e'],
    roads: ['M400 105 C402 220 396 340 400 480'],
  },
};

/** Mountains that rise beside a gate or a wall and that the plan names only by the gate. */
export const CRAGS: Readonly<Record<string, readonly string[]>> = {
  morannon: [
    'M0 0 H262 V84 L228 128 170 96 112 140 50 104 0 150 Z M800 0 H538 V84 L574 126 632 92 700 142 752 100 800 146 Z',
  ],
  pelennor: ['M0 40 L60 70 96 128 60 250 92 366 40 440 0 460 Z'],
  azanulbizar: ['M0 0 H150 L112 70 138 130 70 180 V295 L120 350 100 420 130 480 H0 Z'],
};
