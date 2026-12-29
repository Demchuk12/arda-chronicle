import type { River } from '@entities/atlas';

const channels = new WeakMap<River, Channel>();
export interface Channel extends River {
  filled: boolean;
}

// Preserve the original centreline for GIS edits. Each independent reach has
// its own banks so the underground part of Sirion stays dry on the map.
function banks(path: SVGPathElement, width: number, start: number, end: number, sway = 0) {
  const length = path.getTotalLength();
  if (!length) return '';
  const count = Math.ceil(length / 1.6);
  const centre = Array.from({ length: count + 1 }, (_, i) =>
    path.getPointAtLength((length * i) / count),
  );
  // Small meanders fade out at both ends so springs and confluences stay in place.
  const samples = centre.map((point, i) => {
    const s = (i / count) * length;
    const free = Math.min(1, Math.max(0, Math.min(s, length - s) / 16 - 0.6));
    if (!sway || !free) return point;
    const a = centre[i - 1];
    const b = centre[i + 1];
    const norm = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const phase = centre[0].x + centre[0].y;
    const shift =
      sway * free * (0.62 * Math.sin(s * 0.23 + phase) + 0.38 * Math.sin(s * 0.41 + phase * 1.7));
    return {
      x: point.x - ((b.y - a.y) * shift) / norm,
      y: point.y + ((b.x - a.x) * shift) / norm,
    };
  });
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
    const radius = width * 0.46 * breadth * (1 + bars);
    const bend = 0.17 * Math.sin(s * 0.34);
    const side = (r: number) =>
      [(point.x - (dy * r) / norm).toFixed(2), (point.y + (dx * r) / norm).toFixed(2)].join(' ');
    left.push(side(radius * (1 + bend)));
    right.push(side(-radius * (1 - bend)));
  }
  return 'M' + left.concat(right.reverse()).join('L') + 'Z';
}

// Distributaries split from a full river. Rivers that receive drawn tributaries keep their course,
// as does the Snowbourn with its bridge at Edoras.
const branching = /delta|mouth|meres/;
const fixed =
  /^(adurant|anduin|aros|baranduin|bruinen|celduin|celebrant|entwash|gelion|glanduin|greyflood|hoarwell|lhun$|narog|running|sirion|snowbourn|morthond|ringlo|gilrain|serni|sirith|forest-river|enchanted-river|long-marshes-backwaters|nimrodel|wellinghall-stream)/;

export function riverChannel(river: River): Channel {
  const cached = channels.get(river);
  if (cached) return cached;
  const plain = { ...river, filled: false };
  if ((river.width < 2 && branching.test(river.id)) || typeof document === 'undefined')
    return plain;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  if (!path.getTotalLength) return plain;
  const outlines = river.d.split(/(?=M)/).map((reach, i) => {
    path.setAttribute('d', reach);
    if (river.id === 'sirion' && i === 0) return banks(path, river.width, 0.32, 0.75);
    if (river.id === 'sirion' && i === 1) return banks(path, river.width, 0.75, 1);
    if (river.id === 'gelion' && i > 0) return banks(path, river.width, 0.25, 0.48);
    if (river.id === 'greyflood') return banks(path, river.width, 0.7, 1);
    // Maintain a broad lower reach after Nen Hithoel instead of treating its outlet as a spring.
    if (river.id === 'anduin' && i === 0) return banks(path, river.width, 0.32, 0.8);
    if (river.id === 'anduin' && i === 1) return banks(path, river.width, 0.8, 0.94);
    if (river.id === 'anduin-mouth') return banks(path, river.width, 0.7, 1.1);
    const sway = fixed.test(river.id) ? 0 : 1.5;
    return banks(path, river.width, river.width < 2 ? 0.12 : 0.32, 0.94, sway);
  });
  const result = outlines.every(Boolean)
    ? { ...river, d: outlines.join(''), width: river.width * 0.2, filled: true }
    : plain;
  channels.set(river, result);
  return result;
}
