import type { Existence } from '../model/atlas.types';

/**
 * Ambarkanta maps IV–V describe topology, not surveyed coastlines. The
 * Annals of Aman place the Battle of the Powers in YT1090–1099; 1099 is
 * chosen as the inclusive post-war boundary, not an exact flooding date.
 */
export const BEFORE_RINGIL: Existence = [
  { from: { era: 'YT', year: 1 }, to: { era: 'YT', year: 1098 } },
];
export const AFTER_RINGIL: Existence = [
  { from: { era: 'YT', year: 1099 }, to: { era: 'FA', year: 587 } },
];

/** Return the exact existing vertex, preserving every unchanged curve. */
function endOf(path: string, point: string): number {
  const match = new RegExp('(?<![\\d.-])' + point + '(?![\\d.])').exec(path);
  if (!match) throw new Error('The inherited Ringil coastal vertex changed: ' + point);
  return match.index + point.length;
}

/** The original path may continue an implicit L command after a splice. */
function continuePath(path: string): string {
  const content = path.trimStart();
  return /^[\d.-]/.test(content) ? ' L' + content : ' ' + content;
}

/**
 * Original interpretive geography: connect the inherited mainland and
 * southern land on both sides of an inland basin. The later coastlines
 * stay unchanged. Use ONE exterior and an enclosed lake contour, so
 * relief, SVG outlines and coastline masks have no overlapping seams.
 * Only the two new isthmuses and inner lake banks are reconstructed.
 */
export function inlandRingilCoast(main: string, south: string): string {
  const mainClose = main.indexOf('Z');
  const southClose = south.indexOf('Z');
  const mainland = main.slice(0, mainClose);
  const southern = south.slice(0, southClose);

  // The mainland west shore runs from south to north; the Dark Land's
  // east shore runs from north to south. Interior endpoints sit inside
  // the exterior isthmus endpoints so the lake never touches open water.
  const mainSouthOuter = endOf(mainland, '1572 2188');
  const mainSouthInner = endOf(mainland, '1476 2058');
  const mainNorthInner = endOf(mainland, '1300 1660');
  const mainNorthOuter = endOf(mainland, '1348 1579');
  const darkNorthOuter = endOf(southern, '939 1713');
  const darkNorthInner = endOf(southern, '1044 1684');
  const darkSouthInner = endOf(southern, '888 2003');
  const darkSouthOuter = endOf(southern, '744 2098');
  if (!(
    mainSouthOuter < mainSouthInner &&
    mainSouthInner < mainNorthInner &&
    mainNorthInner < mainNorthOuter &&
    darkNorthOuter < darkNorthInner &&
    darkNorthInner < darkSouthInner &&
    darkSouthInner < darkSouthOuter
  )) {
    throw new Error('Inherited Ringil shore orientation changed.');
  }

  const joined =
    mainland.slice(0, mainSouthOuter) +
    ' Q1510 2237 1431 2266 L1402 2271 1388 2286 Q1322 2309 1260 2292 L1234 2301 Q1197 2299 1170 2290 Q1035 2288 984 2245 L975 2230 958 2227 Q851 2161 744 2098' +
    continuePath(southern.slice(darkSouthOuter)) +
    ' L-624 2216' +
    continuePath(southern.slice(endOf(southern, '-624 2216'), darkNorthOuter)) +
    ' Q970 1622 1024 1578 L1052 1569 1063 1554 Q1120 1524 1180 1519 L1212 1526 1238 1519 Q1300 1536 1348 1579' +
    continuePath(mainland.slice(mainNorthOuter)) +
    ' Z';

  const lake =
    ' M1476 2058' +
    continuePath(mainland.slice(mainSouthInner, mainNorthInner)) +
    ' Q1255 1644 1220 1654 L1205 1643 Q1160 1648 1134 1662 Q1084 1669 1044 1684' +
    continuePath(southern.slice(darkNorthInner, darkSouthInner)) +
    ' Q968 2092 1087 2130 L1121 2141 1152 2134 Q1230 2168 1312 2126 L1338 2133 Q1418 2102 1476 2058 Z';

  // All other continental lake holes and islands are exactly preserved.
  return joined + lake + ' ' + main.slice(mainClose + 1);
}
