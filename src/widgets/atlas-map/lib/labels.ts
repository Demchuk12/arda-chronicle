function priority(label: SVGTextElement) {
  if (label.closest('.selected')) return 0;
  if (label.matches('.label-region')) return 1;
  if (label.matches('.place-label')) return 2;
  if (label.matches('.battle-label')) return 3;
  return 4;
}

export function arrangeLabels(layer: SVGGElement, cartouche: HTMLElement) {
  const svg = layer.ownerSVGElement!;
  const frame = svg.getBoundingClientRect();
  const matrix = layer.getScreenCTM();
  if (!matrix || !matrix.a) return;
  const occupied = [
    cartouche,
    ...svg.parentElement!.querySelectorAll(
      '.zoom, .layers-menu[open] .layer-panel, .legend, .map-reference',
    ),
    ...(svg
      .closest('.area')
      ?.querySelectorAll(
        '.notice, .guided-panel, .share-sheet, ac-place-panel .panel, ac-place-search .search-wrap, ac-place-search .catalog, ac-place-search .date-toggle, ac-place-search .popover, ac-place-search .date-form',
      ) ?? []),
  ]
    .map((element) => element.getBoundingClientRect())
    .filter((rect) => rect.width && rect.height);
  // Names keep off the marks of other places and battles.
  const marks = Array.from(layer.querySelectorAll<SVGGraphicsElement>('.dot, path.battle'))
    .filter((mark) => !mark.closest('.gone'))
    .map((mark) => ({ owner: mark.parentElement, rect: mark.getBoundingClientRect() }));
  const overlaps = (a: DOMRect, b: DOMRect) =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const labels = Array.from(layer.querySelectorAll<SVGTextElement>('text'))
    .filter((label) => !label.closest('.gone'))
    .sort((a, b) => priority(a) - priority(b));
  const placements = labels.map((label) => {
    const box = label.getBBox();
    if (!box.width) return;
    const x = box.x * matrix.a + matrix.e,
      y = box.y * matrix.d + matrix.f;
    const w = box.width * matrix.a,
      h = box.height * matrix.d;
    const anchor = label.getAttribute('text-anchor');
    const gap = label.matches('.battle-label') ? 18 : 16;
    const flip = anchor ? (anchor === 'end' ? 1 : -1) * (w + 2 * gap * matrix.a) : 0;
    // Pull labels back towards their pins as the map grows under them.
    const shrink = anchor ? Math.max(0, matrix.a - 0.85) : 0;
    const icon = label.closest('.place')?.querySelector('image');
    const clearance = icon ? Math.max(0, (icon.width.baseVal.value / 2) * matrix.a - 9) : 0;
    const inset = (anchor === 'end' ? 1 : -1) * (gap * shrink - clearance);
    const lift = (label.matches('.battle-label') ? 8 : 9) * shrink;
    const offsets = [
      [0, 0],
      [flip, 0],
      [0, -h - 2],
      [0, h + 2],
      [flip, -h - 2],
      [flip, h + 2],
    ];
    for (const [side, rise] of offsets) {
      const dx = side + (side ? -inset : inset);
      const dy = rise - lift;
      const rect = new DOMRect(x + dx - 2, y + dy - 1, w + 4, h + 2);
      if (
        rect.left < frame.left ||
        rect.right > frame.right ||
        rect.top < frame.top ||
        rect.bottom > frame.bottom
      )
        continue;
      if (occupied.some((r) => overlaps(rect, r))) continue;
      // Wide region names are lettered across the land and may cross a mark.
      if (
        !label.matches('.label-region') &&
        marks.some((mark) => mark.owner !== label.parentElement && overlaps(rect, mark.rect))
      )
        continue;
      occupied.push(rect);
      return 'translate(' + dx / matrix.a + ' ' + dy / matrix.d + ')';
    }
    return;
  });
  labels.forEach((label, i) => {
    // Pan frames often keep the same screen-relative offsets. Avoid thousands
    // of redundant SVG attribute/style mutations, which also invalidate the
    // browser's rendering state, while retaining a full collision pass.
    const visibility = placements[i] ? '' : 'hidden';
    const transform = placements[i] ?? '';
    if (label.style.visibility !== visibility) label.style.visibility = visibility;
    if (label.getAttribute('transform') !== transform) label.setAttribute('transform', transform);
  });
}
