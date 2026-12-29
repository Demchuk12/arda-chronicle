import type { GeographicPath, River, MapLabel } from '../model/atlas.types';

/** The Gate-stream's historic channel before the late damming. The text
 * does not establish the final confluence, so the mapped stream tapers
 * off without an invented join to Glanduin. */
export const SIRANNON: River = {
  id: 'sirannon',
  width: 1.25,
  d: 'M944 566 Q942 564 936 563 Q932 560 929 561 Q925 563 923 565 T915 567 Q909 570 903 570 T890 574',
};

export const DURIN_APPROACH: GeographicPath = {
  id: 'moria-west-road',
  exists: [{ from: { era: 'SA', year: 750 } }],
  d: 'M844 596 Q862 587 869 578 Q875 565 881 557 Q896 558 907 561 Q918 559 929 558 T938 560',
};

export const SIRANNON_LABEL: MapLabel = {
  id: 'sirannon-label',
  text: 'Сіраннон',
  x: 910,
  y: 574,
  kind: 'local',
};
