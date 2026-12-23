import {
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  type BufferGeometry,
  type Group,
  type Material,
  type MeshStandardMaterialParameters,
} from 'three';
import { chance } from '@shared/lib';

/** Adds shapes of one material to a model. */
export const into =
  (model: Group) =>
  (material: Material, ...shapes: BufferGeometry[]) => {
    for (const shape of shapes) model.add(new Mesh(shape, material));
  };

export const metal = (color: number, roughness: number, more?: MeshStandardMaterialParameters) =>
  new MeshStandardMaterial({ color, roughness, metalness: 1, side: DoubleSide, ...more });

export const gold = () => metal(0xdba540, 0.24);
export const silver = () => metal(0xd3d8de, 0.26);
/** Silver that never dims, a little cooler and brighter than steel. */
export const mithril = () => metal(0xe4ecf5, 0.17);

/** A small polished stone. */
export const jewel = (color: number, glow = 0.35) =>
  new MeshPhysicalMaterial({
    color,
    roughness: 0.04,
    clearcoat: 1,
    emissive: new Color(color),
    emissiveIntensity: glow,
    side: DoubleSide,
  });

export type Pen = CanvasRenderingContext2D;

/** A picture drawn once, which repeats when asked. */
export function drawn(
  width: number,
  height: number,
  fill: string,
  draw: (pen: Pen) => void,
  repeat?: readonly [number, number],
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = fill;
  pen.fillRect(0, 0, width, height);
  draw(pen);
  const texture = new CanvasTexture(canvas);
  if (repeat) {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

/** Specks and scratches for leather, wood and worn metal. */
export function worn(seed: number, long: number, repeat: readonly [number, number]) {
  return drawn(
    256,
    256,
    '#808080',
    (pen) => {
      const random = chance(seed);
      for (let i = 0; i < 1800; i++) {
        pen.fillStyle = random() < 0.5 ? 'rgb(0 0 0 / 0.2)' : 'rgb(255 255 255 / 0.15)';
        const x = random() * 256;
        const y = random() * 256;
        pen.fillRect(x, y, 1 + 2 * random(), 1 + long * random());
      }
    },
    repeat,
  );
}

/**
 * A line of flowing letters with stems and bows. They follow the manner of Elvish script and
 * spell nothing.
 */
export function script(
  pen: Pen,
  { from, to, y, size, seed }: { from: number; to: number; y: number; size: number; seed: number },
) {
  const random = chance(seed);
  pen.lineCap = pen.lineJoin = 'round';
  for (let x = from; x < to - size * 1.5;) {
    const bows = random() < 0.55 ? 1 : 2;
    const wide = size * 0.62;
    pen.beginPath();
    const stem = random();
    // The stem climbs above the line, falls below it or keeps to the bow.
    pen.moveTo(x, y - (stem < 0.35 ? size * 1.15 : size * 0.45));
    pen.lineTo(x, y + (stem > 0.65 ? size * 1.15 : size * 0.45));
    for (let i = 0; i < bows; i++) {
      const left = x + i * wide;
      pen.moveTo(left, y - size * 0.3);
      pen.bezierCurveTo(
        left + wide * 0.5,
        y - size * 0.75,
        left + wide * 1.15,
        y - size * 0.35,
        left + wide,
        y + size * 0.45,
      );
    }
    pen.stroke();
    if (random() < 0.6) {
      const middle = x + (bows * wide) / 2;
      pen.beginPath();
      if (random() < 0.5) {
        pen.moveTo(middle - size * 0.2, y - size * 0.95);
        pen.lineTo(middle + size * 0.12, y - size * 1.3);
      } else
        for (const dot of [-0.22, 0, 0.22]) {
          pen.moveTo(middle + dot * size, y - size * (dot ? 0.95 : 1.2));
          pen.lineTo(middle + dot * size + 0.5, y - size * (dot ? 0.95 : 1.2));
        }
      pen.stroke();
    }
    x += bows * wide + size * (random() < 0.18 ? 0.95 : 0.42);
  }
}
