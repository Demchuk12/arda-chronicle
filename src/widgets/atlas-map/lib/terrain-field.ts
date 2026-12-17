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
}
