import { NAMES } from '@shared/config';
import type { Forest, MapLabel, River } from '../model/atlas.types';

/** Local landmarks are an original schematic reconstruction from FOTR I.4–8.
 * The old Baranduin curve is split exactly, not shifted, at the new mouth. */
export const SHIRE_JUNCTIONS = {
  bridge: [631.6, 500.1],
  ferry: [609, 533],
  withywindleMouth: [602.25, 574.125],
  willow: [626, 558],
} as const;

const xy = (v: readonly [number, number]) => v.join(' ');

export const BARANDUIN: River = {
  id: 'baranduin',
  width: 3.6,
  d:
    'M600 328 C625 376 600 413 626 459 Q649 493 ' +
    xy(SHIRE_JUNCTIONS.ferry) +
    // De Casteljau at t=.5 in the previous cubic
    // C589 553 613 592 603 625; all old river points are preserved.
    ' C599 543 600 557.75 ' +
    xy(SHIRE_JUNCTIONS.withywindleMouth) +
    ' C604.5 590.5 608 608.5 603 625 S570 676 555 703 Q543 736 493 743 T416 794',
};

export const WITHYWINDLE: River = {
  id: 'withywindle',
  width: 1.25,
  // Headwaters in the downs; wind southwest through the forest into the river.
  // This course and every local depth are interpretive, not surveyed distances.
  d:
    'M656 529 Q653 538 645 545 Q641 551 635 550 Q629 550 ' +
    xy(SHIRE_JUNCTIONS.willow) +
    ' Q622 567 613 567 Q609 568 ' +
    xy(SHIRE_JUNCTIONS.withywindleMouth),
};

export const OLD_FOREST: Forest = {
  id: 'old-forest',
  reach: 5,
  // East of Buckland and river, west of the Downs; leave the meadow by Tom's house open.
  points: [
    [622, 541],
    [630, 539],
    [637, 540],
    [622, 549],
    [631, 547],
    [637, 552],
    [617, 557],
    [625, 555],
    [632, 559],
    [616, 566],
    [623, 567],
    [632, 566],
    [639, 563],
    [614, 575],
    [623, 576],
    [630, 574],
    [637, 574],
    [620, 582],
    [628, 582],
  ],
};

export const SHIRE_EAST_LABELS: MapLabel[] = [
  {
    id: 'withywindle-label',
    text: NAMES.withywindle.uk,
    x: 625,
    y: 563,
    kind: 'near',
    exists: [{ from: { era: 'SA', year: 1 } }],
  },
];
