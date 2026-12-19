import type { River } from '@entities/atlas';

const channels = new WeakMap<River, Channel>();
export interface Channel extends River {
  filled: boolean;
}

// Preserve the original centreline for GIS edits. Each independent reach has
// its own banks so the underground part of Sirion stays dry on the map.
function banks(path: SVGPathElement, width: number, start: number, end: number) {
  const length = path.getTotalLength();
  if (!length) return '';
  const count = Math.ceil(length / 1.6);
  const samples = Array.from({ length: count + 1 }, (_, i) =>
    path.getPointAtLength((length * i) / count),
  );
  const left = [],
    right = [];
  for (const [i, point] of samples.entries()) {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(count, i + 1)];
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const norm = Math.hypot(dx, dy) || 1;
    const t = i / count;
    const s = t * length;
    const breadth = start + (end - start) * t;
    const bars = 0.21 * Math.sin(s * 0.22) + 0.13 * Math.sin(s * 0.47) + 0.09 * Math.sin(s * 0.93);
    const radius = width * 0.31 * breadth * (1 + bars);
    const bend = 0.17 * Math.sin(s * 0.34);
    const side = (r: number) =>
      [(point.x - (dy * r) / norm).toFixed(2), (point.y + (dx * r) / norm).toFixed(2)].join(' ');
    left.push(side(radius * (1 + bend)));
    right.push(side(-radius * (1 - bend)));
  }
  return 'M' + left.concat(right.reverse()).join('L') + 'Z';
}

export function riverChannel(river: River): Channel {
  const cached = channels.get(river);
  if (cached) return cached;
  const plain = { ...river, filled: false };
  if (river.width < 2 || typeof document === 'undefined') return plain;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  if (!path.getTotalLength) return plain;
  const outlines = river.d.split(/(?=M)/).map((reach, i) => {
    path.setAttribute('d', reach);
    if (river.id === 'sirion' && i === 0) return banks(path, river.width, 0.32, 0.75);
    if (river.id === 'sirion' && i === 1) return banks(path, river.width, 0.75, 1);
    if (river.id === 'gelion' && i > 0) return banks(path, river.width, 0.25, 0.48);
    if (river.id === 'anduin-mouth') return banks(path, river.width, 0.7, 1.1);
    return banks(path, river.width, 0.32, 0.94);
  });
  const result = outlines.every(Boolean)
    ? { ...river, d: outlines.join(''), width: river.width * 0.46, filled: true }
    : plain;
  channels.set(river, result);
  return result;
}
