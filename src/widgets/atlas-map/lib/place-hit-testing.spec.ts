import { describe, expect, it } from 'vitest';
import { nearestPlaceAtPointer } from './place-hit-testing';

function fixture() {
  const ns = 'http://www.w3.org/2000/svg';
  const layer = document.createElementNS(ns, 'g');
  const marker = (slug: string, x: number, hidden = false) => {
    const group = document.createElementNS(ns, 'g');
    group.classList.add('place');
    if (hidden) group.classList.add('gone');
    group.setAttribute('data-place-slug', slug);
    const circle = (className: string, radius: number) => {
      const circle = document.createElementNS(ns, 'circle');
      circle.classList.add(className);
      circle.getBoundingClientRect = () =>
        new DOMRect(x - radius, 100 - radius, radius * 2, radius * 2);
      group.append(circle);
      return circle;
    };
    const hit = circle('hit', 22);
    circle('dot', 5.4);
    const label = document.createElementNS(ns, 'text');
    label.classList.add('place-label');
    group.append(label);
    layer.append(group);
    return { hit, label };
  };
  const a = marker('a', 100),
    b = marker('b', 116);
  marker('hidden', 103, true);
  const pointer = (target: SVGElement, x: number, detail = 1) => {
    const event = new MouseEvent('click', { clientX: x, clientY: 100, detail });
    Object.defineProperty(event, 'target', { value: target });
    return event;
  };
  return { layer, a, b, pointer };
}

describe('geographic pointer hits', () => {
  it('prefers the nearest actual center rather than the later SVG sibling', () => {
    const { layer, b, pointer } = fixture();
    expect(nearestPlaceAtPointer(layer, pointer(b.hit, 103), 'b')).toBe('a');
    expect(nearestPlaceAtPointer(layer, pointer(b.hit, 114), 'b')).toBe('b');
  });
  it('preserves deliberate label selection unless another visible dot is actually hit', () => {
    const { layer, b, pointer } = fixture();
    expect(nearestPlaceAtPointer(layer, pointer(b.label, 107), 'b')).toBe('b');
    expect(nearestPlaceAtPointer(layer, pointer(b.label, 102), 'b')).toBe('a');
  });
  it('preserves non-pointer activation and fallback outside all targets', () => {
    const { layer, b, pointer } = fixture();
    expect(nearestPlaceAtPointer(layer, pointer(b.hit, 102, 0), 'b')).toBe('b');
    expect(nearestPlaceAtPointer(layer, pointer(b.hit, 150), 'b')).toBe('b');
  });
});
