import { NAMES } from '@shared/config';
import type { Forest, GeographicPath, MapLabel, River } from '../model/atlas.types';

const ancientRoad = [{ from: { era: 'SA' as const, year: 3320 } }];
const witness = [{ from: { era: 'TA' as const, year: 3019 } }];

/** Keep shared junctions exact: the Isen threads the valley east of Orthanc;
 * both channels separate and reunite around the Fords' eyot. The ordinary
 * river course is mapped, not its temporary wartime diversion. */
export const ISEN_HEAD =
  'M905 766 Q910 780 907 788 Q906 795 901 803 Q899 813 893 819 Q889 823 884 829';
export const ISEN_WEST_FORD = 'Q872 831 872 840 Q871 847 872 852';
export const ISEN_TO_ADORN = 'C866 880 831 868 829 915 C828 940 786 941 750 986';
export const ISEN_BELOW_FORDS = ISEN_TO_ADORN + ' Q714 1047 589 1102 L556 1109';

export const ISEN: River = {
  id: 'isen',
  d: ISEN_HEAD + ' ' + ISEN_WEST_FORD + ' ' + ISEN_BELOW_FORDS,
  width: 2.8,
};
export const ISEN_EAST_FORD: River = {
  id: 'isen-east-ford',
  d: 'M884 829 Q884 833 881 840 Q879 845 872 852',
  width: 1.65,
};
export const ADORN: River = {
  id: 'adorn',
  width: 1.9,
  // The White Mountains source is southeast of the Isen confluence.
  d: 'M826 963 Q812 955 796 960 C778 964 766 972 750 986',
};
export const ADORN_LABEL: MapLabel = {
  id: 'adorn-label',
  text: NAMES.adorn.uk,
  x: 784,
  y: 969,
  kind: 'local',
};

/** From the western shore of the Fords north beside the river, then away
 * from it to the sole south gate. The bridge is attested in 3019 but its
 * approach beyond the far bank is unspecified, so the short spur ends there. */
export const ISENGARD_ROAD: GeographicPath = {
  id: 'isengard-road',
  exists: ancientRoad,
  d: 'M869 840 Q868 827 876 819 Q881 814 888 808 Q890 804 892 802',
};
export const ISEN_BRIDGE: GeographicPath = {
  id: 'isen-bridge-road',
  exists: witness,
  d: 'M888 808 Q895 806 898 804 L901 803 905 802',
};

/** Historically the valley was wooded. The documented regrowth is not a
 * dated cartographic extent: sparse points reconstruct the environs of the
 * fortress. 2953 is the known fortification milestone, not a precise date
 * for every felled tree. At yearly resolution prefer the attested late-3019 garden. */
export const ISENGARD_WOODLAND: Forest[] = [
  {
    id: 'old-isengard-groves',
    exists: [{ from: { era: 'SA', year: 3320 }, to: { era: 'TA', year: 2952 } }],
    reach: 2.4,
    points: [
      [887, 788],
      [896, 791],
      [886, 799],
      [893, 802],
      [896, 808],
      [882, 811],
    ],
  },
  {
    id: 'treegarth-groves',
    exists: witness,
    reach: 2.4,
    points: [
      [887, 788],
      [896, 791],
      [886, 799],
      [893, 802],
      [896, 808],
      [882, 811],
    ],
  },
];
