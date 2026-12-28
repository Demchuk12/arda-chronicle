/** Estimate screen length in the plane through the camera's focus, perpendicular to its sightline.
 * A reconstruction is not a surveyed plan: the bar is in model metres, never a claim of lore accuracy.
 */
export interface ModelScale {
  metres: number;
  pixels: number;
}

export function modelScale(
  distance: number,
  verticalFov: number,
  width: number,
  height: number,
): ModelScale | undefined {
  if (![distance, verticalFov, width, height].every(Number.isFinite)) return;
  if (distance <= 0 || verticalFov <= 0 || verticalFov >= 180 || width <= 0 || height <= 0) return;
  const metresPerPixel = (2 * distance * Math.tan((verticalFov * Math.PI) / 360)) / height;
  const desired = Math.min(140, width * 0.38) * metresPerPixel;
  const decade = 10 ** Math.floor(Math.log10(desired));
  const metres = Math.max(...[1, 2, 5].map((n) => n * decade).filter((n) => n <= desired));
  if (!Number.isFinite(metres) || metres <= 0) return;
  return { metres, pixels: Math.max(1, Math.round(metres / metresPerPixel)) };
}

export function formatModelScale(metres: number): string {
  if (metres >= 1000) return `${(metres / 1000).toLocaleString('uk-UA')} км`;
  return `${metres.toLocaleString('uk-UA')} м`;
}
