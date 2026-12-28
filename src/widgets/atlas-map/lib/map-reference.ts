/** A readable graduated reference, expressed in the atlas's own schematic units. */
export function mapReference(unitsPerPixel: number): { units: number; pixels: number } {
  if (!Number.isFinite(unitsPerPixel) || unitsPerPixel <= 0) return { units: 0, pixels: 0 };
  const target = unitsPerPixel * 112;
  const power = 10 ** Math.floor(Math.log10(target));
  const step = target / power;
  const units = +(power * (step >= 5 ? 5 : step >= 2 ? 2 : 1)).toPrecision(6);
  return { units, pixels: units / unitsPerPixel };
}
