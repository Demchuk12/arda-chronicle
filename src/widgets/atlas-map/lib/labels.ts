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
  const occupied = [cartouche, ...svg.parentElement!.querySelectorAll('.zoom, .legend')].map(
    (element) => element.getBoundingClientRect(),
  );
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
    const flip = anchor ? (anchor === 'end' ? 1 : -1) * (w + 32 * matrix.a) : 0;
    const offsets = [
      [0, 0],
      [flip, 0],
      [0, -h - 2],
      [0, h + 2],
      [flip, -h - 2],
      [flip, h + 2],
    ];
    for (const [dx, dy] of offsets) {
      const rect = new DOMRect(x + dx - 2, y + dy - 1, w + 4, h + 2);
      if (
        rect.left < frame.left ||
        rect.right > frame.right ||
        rect.top < frame.top ||
        rect.bottom > frame.bottom
      )
        continue;
      if (
        occupied.some(
          (r) =>
            rect.left < r.right &&
            rect.right > r.left &&
            rect.top < r.bottom &&
            rect.bottom > r.top,
        )
      )
        continue;
      occupied.push(rect);
      return 'translate(' + dx / matrix.a + ' ' + dy / matrix.d + ')';
    }
    return;
  });
  labels.forEach((label, i) => {
    label.style.visibility = placements[i] ? '' : 'hidden';
    label.setAttribute('transform', placements[i] ?? '');
  });
}
