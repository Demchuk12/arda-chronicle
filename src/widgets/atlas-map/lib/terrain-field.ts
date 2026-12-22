import type { GeographyState } from '@entities/atlas';

export interface TerrainWindow {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Field {
  state: GeographyState;
  pixels: Uint8Array;
  width: number;
  height: number;
  region?: TerrainWindow;
  arrival?: Uint8Array;
  light: Uint8Array;
}

/**
 * Share one byte between the distance to a river (0–102, finest at the bank) and its water
 * (102–255). Overviews store coverage, so that channels thinner than a pixel survive.
 */
export function packRiver(distance: number, coverage: number): number {
  return coverage > 0
    ? 102 + Math.round(coverage * 0.6)
    : Math.max(0, Math.round(102 * (1 - Math.sqrt(distance / 36))));
}

/** Detailed tiles store the distance from the bank instead of coverage, full at three map units. */
export function packChannel(shore: number): number {
  return shore > 0 ? 102 + Math.round(51 * Math.min(3, shore)) : packRiver(-shore, 0);
}
