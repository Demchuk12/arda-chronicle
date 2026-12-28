/** A local stage opens full-cinema. Before Angular expands the sheet, use the
 * current viewport width; once expanded, use its actual drawing surface.
 * Select this budget at construction, never rebuild a live cinematic. */
export function compactLocalStage(canvas: HTMLCanvasElement, software: boolean): boolean {
  if (software) return true;
  const viewport = canvas.ownerDocument.documentElement.clientWidth;
  const currentWidth = canvas.clientWidth;
  const width =
    canvas.closest('.sheet.cinema') && currentWidth > 0
      ? currentWidth
      : viewport > 0
        ? viewport
        : currentWidth;
  return width < 720;
}
