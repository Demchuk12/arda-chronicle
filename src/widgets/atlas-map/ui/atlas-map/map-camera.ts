import { zoomIdentity, type ZoomTransform } from 'd3-zoom';
import type { CameraLink } from '@features/historical-snapshots';

type Extent = [[number, number], [number, number]];

/** Camera links describe world coordinates at the actual viewport centre and
 * horizontal span, rather than viewport pixels or a device-dependent scale. */
export function transformForCamera(
  camera: CameraLink,
  extent: Extent,
  scales: [number, number],
): ZoomTransform {
  const [[left, top], [right, bottom]] = extent;
  const scale = Math.max(scales[0], Math.min(scales[1], (right - left) / camera.span));
  return zoomIdentity
    .translate((left + right) / 2, (top + bottom) / 2)
    .scale(scale)
    .translate(-camera.x, -camera.y);
}

export function mapCameraFromTransform(transform: ZoomTransform, extent: Extent): CameraLink {
  const [[left, top], [right, bottom]] = extent;
  return {
    x: transform.invertX((left + right) / 2),
    y: transform.invertY((top + bottom) / 2),
    span: (right - left) / transform.k,
  };
}

/** Writing a share link rounds the coordinates; publishing that same link
 * must not snap an already positioned camera or restart its animation. */
export function sameCameraPosition(a: CameraLink, b: CameraLink): boolean {
  return (
    Math.abs(a.x - b.x) <= 0.01 && Math.abs(a.y - b.y) <= 0.01 && Math.abs(a.span - b.span) <= 0.01
  );
}

type MapKeyboardAction = { kind: 'pan'; x: number; y: number } | { kind: 'zoom'; factor: number };

/** Keyboard directions move the camera by a fixed fraction of the visible
 * viewport, independent of its aspect ratio and current D3 scale. */
export function mapKeyboardAction(key: string): MapKeyboardAction | undefined {
  switch (key) {
    case 'ArrowLeft':
      return { kind: 'pan', x: -0.15, y: 0 };
    case 'ArrowRight':
      return { kind: 'pan', x: 0.15, y: 0 };
    case 'ArrowUp':
      return { kind: 'pan', x: 0, y: -0.15 };
    case 'ArrowDown':
      return { kind: 'pan', x: 0, y: 0.15 };
    case '+':
    case '=':
      return { kind: 'zoom', factor: 1.6 };
    case '-':
    case '−':
      return { kind: 'zoom', factor: 1 / 1.6 };
    default:
      return undefined;
  }
}
