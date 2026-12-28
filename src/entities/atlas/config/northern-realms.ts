import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { Existence, MapLabel, Realm } from '../model/atlas.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to?: ArdaDate): Existence => [{ from, to }];

// A year is the atlas's smallest time step. Show the division in 861 rather than
// overlapping the unified realm and its heirs. Ruined states vanish after the
// year of their fall, not their surviving settlements.
const ARNOR: Existence = [{ from: at('SA', 3320), to: at('TA', 860) }, { from: at('FO', 1) }];
const ARTHEDAIN = span(at('TA', 861), at('TA', 1974));
const CARDOLAN = span(at('TA', 861), at('TA', 1409));
const RHUDAUR = span(at('TA', 861), at('TA', 1409));
const ANGMAR = span(at('TA', 1300), at('TA', 1975));

// Original boundaries reconstructed from the terrain/road/rivers of this
// atlas, not traced from a published map. Exact northern limits and the
// ownership of Amon Sul / the Weather Hills were never fixed by Tolkien.
// Appendix A, I (iii): the River Lune and the west; Brandywine and the East
// Road; Weather Hills; the Angle and the Greyflood; Angmar beyond Ettenmoors.
const NORTH_WEST = 'M396 293 Q467 261 526 247 Q627 246 695 277 Q738 290 760 310 ';
const NORTH_EAST = 'Q815 310 843 330 Q880 330 914 341 ';

// Keep Imladris outside the Northern Kingdom. The upper Hoarwell/Bruinen
// courses are schematic on this atlas, so the eastern boundary is an
// approximate valley divide, rather than a surveyed river bank.
const EAST = 'L930 378 Q886 399 852 425 Q837 442 842 456 Q841 485 864 510 ';
const WEATHER_HILLS = 'Q750 354 756 395 Q754 441 736 480 ';
const WEATHER_HILLS_REVERSED = 'Q754 441 756 395 Q750 354 760 310Z';

// Intersection of the existing East Road and Brandywine; Last Bridge is
// represented approximately halfway between Amon Sul and Imladris.
const ROAD_TO_BRIDGE = 'L660 496 Q648 496.3 631.6 500.1 ';
const ROAD_FROM_BRIDGE = 'M631.6 500.1 Q648 496.3 660 496 L736 480 ';
const ROAD_TO_LAST_BRIDGE = 'Q782.5 488 814.5 479 ';
const LAST_BRIDGE_TO_AMON_SUL = 'Q782.5 488 736 480 ';
const HOARWELL_APPROX = 'Q839 483 864 510 ';
const HOARWELL_APPROX_REVERSED = 'Q839 483 814.5 479 ';

// The remaining segments follow the original river curves and coast in
// atlas-geography.ts. Shared edges avoid overlapping the successor kingdoms.
const BRANDYWINE_DOWN =
  'Q626 516 609 533 C589 553 613 592 603 625 S570 676 555 703 ' + 'Q543 736 493 743 T416 794 ';
const BRANDYWINE_UP =
  'Q443 750 493 743 Q543 736 555 703 C570 676 593 658 603 625 ' +
  'C613 592 589 553 609 533 Q626 516 631.6 500.1Z';
const GREYFLOOD_DOWN = 'Q813 517 783 595 Q765 671 712 693 T683 827 Q664 878 619 889 T523 968 ';
const SOUTH_COAST =
  'L535 962 541 960 541 952 540 941 524 930 528 922 533 911 527 908 514 905 506 899 ' +
  '498 883 485 877 476 852 457 857 450 843 432 841 431 832 423 815 402 809 416 794 ';

// The Blue Mountains south of the Gulf of Lune separate Arnor's western
// land from Lindon, including the Grey Havens themselves.
const WEST = 'L428 747 Q444 699 438 651 Q446 613 442 567 Q452 536 442 508 L424 501 ';
const LUNE_UP =
  'Q438 495 440 486 Q442 477 449 473 C462 466 460 457 470 452 ' +
  'C480 447 476 442 481 429 Q486 414 478 400 C472 391 475 389 483 375 ' +
  'C491 361 470 357 466 350 Q452 341 449 332 Q446 323 438 316 Q426 308 418 298 Q410 288 396 293Z';

export const NORTHERN_REALMS: readonly Realm[] = [
  {
    id: 'arnor',
    d: NORTH_WEST + NORTH_EAST + EAST + GREYFLOOD_DOWN + SOUTH_COAST + WEST + LUNE_UP,
    exists: ARNOR,
  },
  {
    id: 'arthedain',
    d: NORTH_WEST + WEATHER_HILLS + ROAD_TO_BRIDGE + BRANDYWINE_DOWN + WEST + LUNE_UP,
    exists: ARTHEDAIN,
  },
  {
    id: 'cardolan',
    d:
      ROAD_FROM_BRIDGE +
      ROAD_TO_LAST_BRIDGE +
      HOARWELL_APPROX +
      GREYFLOOD_DOWN +
      SOUTH_COAST +
      BRANDYWINE_UP,
    exists: CARDOLAN,
  },
  {
    id: 'rhudaur',
    d:
      'M760 310 ' +
      NORTH_EAST +
      EAST +
      HOARWELL_APPROX_REVERSED +
      LAST_BRIDGE_TO_AMON_SUL +
      WEATHER_HILLS_REVERSED,
    exists: RHUDAUR,
  },
  {
    id: 'angmar',
    // Angmar extends across the northern Misty Mountains; its outline is
    // especially conjectural, and does not claim the occupied Rhudaur lands.
    d:
      'M760 310 ' +
      NORTH_EAST +
      'Q990 300 1028 260 Q1060 200 1040 151 Q1070 95 1033 46 Q980 28 939 47 ' +
      'Q885 28 859 65 Q801 72 794 124 Q756 163 765 206 Q749 255 760 310Z',
    exists: ANGMAR,
  },
];

export const NORTHERN_LABELS: readonly MapLabel[] = [
  {
    id: 'arnor-label',
    text: NAMES.arnor.uk,
    x: 585,
    y: 440,
    kind: 'detail',
    exists: ARNOR,
  },
  {
    id: 'arthedain-label',
    text: NAMES.arthedain.uk,
    x: 560,
    y: 430,
    kind: 'detail',
    exists: ARTHEDAIN,
  },
  {
    id: 'cardolan-label',
    text: NAMES.cardolan.uk,
    x: 640,
    y: 650,
    kind: 'detail',
    exists: CARDOLAN,
  },
  {
    id: 'rhudaur-label',
    text: NAMES.rhudaur.uk,
    x: 815,
    y: 395,
    kind: 'detail',
    exists: RHUDAUR,
  },
  {
    id: 'angmar-label',
    text: NAMES.angmar.uk,
    x: 874,
    y: 138,
    kind: 'detail',
    exists: ANGMAR,
  },
  {
    id: 'carn-dum-label',
    text: NAMES['carn-dum'].uk,
    x: 896,
    y: 96,
    kind: 'local',
    exists: ANGMAR,
  },
];
