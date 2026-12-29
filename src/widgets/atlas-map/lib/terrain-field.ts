import type { Atlas, GeographyState } from '@entities/atlas';
import type { TerrainState } from './state-dates';

export interface TerrainWindow {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TerrainBakeRequest {
  readonly state: TerrainState;
  readonly width: number;
  readonly region?: TerrainWindow;
  readonly stage?: GeographyState;
}

export type TerrainWorkerRequest =
  | { readonly kind: 'init'; readonly atlas: Atlas; readonly terrainBase: string }
  | { readonly kind: 'bake'; readonly id: number; readonly request: TerrainBakeRequest };

export type TerrainWorkerResponse =
  { readonly id: number; readonly field: Field } | { readonly id: number; readonly error: string };

export interface Field {
  state: TerrainState;
  pixels: Uint8Array;
  width: number;
  height: number;
  region?: TerrainWindow;
  /** Set for the detailed ground of a transition: the state that the scene leads to. */
  stage?: GeographyState;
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

/**
 * Detailed tiles store the distance from the bank instead of coverage, full at three map units.
 * A spring narrower than a pixel has no inside, so half its covered width stands in for the depth.
 */
export function packChannel(shore: number, coveredWidth = 0): number {
  const depth = Math.max(shore, coveredWidth / 2);
  return depth > 0 ? 102 + Math.ceil(51 * Math.min(3, depth)) : packRiver(-shore, 0);
}
