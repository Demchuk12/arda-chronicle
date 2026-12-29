import type { GeographicPath, River, MapLabel } from '../model/atlas.types';

/** The book gives the relative valley and road, not the stream's final
 * destination. The short mapped lower course stops in the Westfold Vale. */
export const DEEPING_STREAM: River = {
  id: 'deeping-stream',
  exists: [{ from: { era: 'TA', year: 1 } }],
  width: 1.1,
  d: 'M871 907 Q873 902 877 899 Q876 896 879 893 Q881 891 883 888 Q885 883 888 880 T893 872 Q895 869 896 865',
};

export const DEEPING_APPROACH: GeographicPath = {
  id: 'deeping-road',
  exists: [{ from: { era: 'TA', year: 2510 } }],
  // Meet the existing Great West Road at its intermediate endpoint.
  d: 'M907 855 Q903 864 897 870 T889 879 Q886 883 884 888 T881 894 L880 896',
};

export const DEEPING_LABEL: MapLabel = {
  id: 'deeping-stream-label',
  text: 'Потік Яру',
  x: 889,
  y: 868,
  kind: 'local',
  exists: DEEPING_STREAM.exists,
};
