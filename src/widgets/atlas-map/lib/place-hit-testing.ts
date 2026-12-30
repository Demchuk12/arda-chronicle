/**
 * SVG paint order is not geographic proximity: the generous touch targets of
 * neighboring sites can overlap. Resolve pointer clicks against the actual
 * rendered marker centers, without reducing any touch target or changing
 * the keyboard/assistive-technology activation path.
 */
export function nearestPlaceAtPointer(layer: SVGGElement, event: MouseEvent, fallback: string) {
  if (!event.detail) return fallback;
  const target = event.target;
  const explicitArtOrLabel = target instanceof Element && target.matches('.place-label, image');
  let nearest: { slug: string; distance: number; dotRadius: number } | undefined;
  for (const group of layer.querySelectorAll<SVGGElement>('.place:not(.gone)')) {
    const slug = group.dataset['placeSlug'];
    const hit = group.querySelector<SVGCircleElement>('.hit')?.getBoundingClientRect();
    if (!slug || !hit || !hit.width || !hit.height) continue;
    const distance = Math.hypot(
      event.clientX - hit.x - hit.width / 2,
      event.clientY - hit.y - hit.height / 2,
    );
    if (distance > Math.min(hit.width, hit.height) / 2) continue;
    if (!nearest || distance < nearest.distance) {
      const dot = group.querySelector<SVGCircleElement>('.dot')?.getBoundingClientRect();
      nearest = { slug, distance, dotRadius: dot ? Math.min(dot.width, dot.height) / 2 : 0 };
    }
  }
  if (!nearest) return fallback;
  // Clicking a named label or settlement illustration still selects it,
  // unless the pointer actually lands on a different visible marker center.
  if (explicitArtOrLabel && nearest.distance > nearest.dotRadius) return fallback;
  return nearest.slug;
}
