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

// Share one byte between dry valley slopes (0–102) and river coverage
// (102–255). A partially covered pixel is always on the bank.
export function packRiver(distance: number, coverage: number): number {
  return coverage > 0
    ? 102 + Math.round(coverage * 0.6)
    : Math.max(0, Math.round(102 * (1 - distance / 36)));
}
