import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { chance } from '@shared/lib';
import { bar, sheet } from './shapes';

/**
 * Gurthang in decimetres, root of the blade at zero, point up. The book gives the black iron that
 * fell from heaven and the pale fire on the edges. The outline and the hilt are our own.
 */
const BLADE = 9.4;

/** The blade narrows, swells before the point and runs out into a long tip. */
function halfWidth(t: number) {
  const swell = Math.exp(-(((t - 0.66) / 0.2) ** 2));
  const point = Math.max(0, (t - 0.7) / 0.3);
  return (0.285 - 0.085 * Math.min(1, t / 0.42) + 0.06 * swell) * (1 - point ** 2.3);
}
const thickness = (t: number) => 0.062 * (1 - 0.4 * t) * (1 - Math.max(0, (t - 0.88) / 0.12) ** 2);
/** Share of the half width where the sharpened edge begins. */
const EDGE = 0.84;
const along = (row: number) => (row < 0.7 ? (row / 0.7) * 0.86 : 0.86 + ((row - 0.7) / 0.3) * 0.14);

function faces() {
  const plain: BufferGeometry[] = [];
  const edges: BufferGeometry[] = [];
  for (const side of [1, -1])
    for (const hand of [1, -1]) {
      const strip = (from: number, to: number, columns: number) =>
        sheet(150, columns, (row, column) => {
          const t = along(row);
          const share = from + (to - from) * (side * hand > 0 ? column : 1 - column);
          // A ridge in the middle, a hollow beside it, then the ground edge.
          const hollow = 0.2 * Math.sin(Math.PI * Math.min(1, share / EDGE)) ** 2;
          const height =
            share < EDGE ? 1 - 0.62 * (share / EDGE) - hollow : ((1 - share) / (1 - EDGE)) * 0.38;
          return [hand * halfWidth(t) * share, t * BLADE, side * thickness(t) * height];
        });
      plain.push(strip(0, EDGE, 10));
      edges.push(strip(EDGE, 1, 4));
    }
  for (const geometry of plain) {
    const uv = geometry.attributes['uv'];
    const spot = geometry.attributes['position'];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) * 0.9, spot.getY(i) * 0.9);
  }
  // The fire is brightest on the very edge, so its picture runs across the ground strip.
  for (const geometry of edges) {
    const uv = geometry.attributes['uv'];
    const spot = geometry.attributes['position'];
    for (let i = 0; i < uv.count; i++) {
      const wide = halfWidth(spot.getY(i) / BLADE);
      const share = wide > 0.002 ? Math.abs(spot.getX(i)) / wide : 1;
      uv.setXY(i, (share - EDGE) / (1 - EDGE), 0.5);
    }
  }
  return { plain, edges };
}

/** Iron from the sky shows crossing bands when it is polished and etched. */
function skyIron(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#7a7a7a';
  pen.fillRect(0, 0, size, size);
  const random = chance(486);
  for (let i = 0; i < 520; i++) {
    const angle = (Math.floor(random() * 3) * Math.PI) / 3 + 0.35;
    const x = random() * size;
    const y = random() * size;
    const long = 40 + random() * 150;
    const shade = random() < 0.5 ? 255 : 0;
    pen.strokeStyle = `rgb(${shade} ${shade} ${shade} / ${0.1 + random() * 0.22})`;
    pen.lineWidth = 1 + random() * 5;
    // The picture repeats, so a band that leaves on one side comes back on the other.
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        pen.beginPath();
        pen.moveTo(x + dx, y + dy);
        pen.lineTo(x + dx + Math.cos(angle) * long, y + dy + Math.sin(angle) * long);
        pen.stroke();
      }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

function edgeFire(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 1;
  const pen = canvas.getContext('2d')!;
  const fade = pen.createLinearGradient(0, 0, 64, 0);
  fade.addColorStop(0, '#05080d');
  fade.addColorStop(0.45, '#22394d');
  fade.addColorStop(0.8, '#7fb0d2');
  fade.addColorStop(1, '#f2fbff');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const GRIP = { top: -0.34, foot: -2.2, turns: 9 };
const gripRadius = (t: number) => 0.128 + 0.026 * Math.sin(Math.PI * Math.min(1, t * 1.1));

export function buildGurthang(anisotropy: number): Group {
  const sword = new Group();
  const put = (material: Material, ...shapes: BufferGeometry[]) => {
    for (const shape of shapes) sword.add(new Mesh(shape, material));
  };
  const bands = skyIron();
  bands.anisotropy = anisotropy;
  const black = new MeshStandardMaterial({
    color: 0x777d8a,
    map: bands,
    metalness: 1,
    roughness: 0.5,
    roughnessMap: bands,
    bumpMap: bands,
    bumpScale: 0.2,
    side: DoubleSide,
  });
  const pale = new MeshStandardMaterial({
    color: 0x5d6874,
    metalness: 1,
    roughness: 0.22,
    emissive: new Color(0xffffff),
    emissiveMap: edgeFire(),
    emissiveIntensity: 1.1,
    side: DoubleSide,
  });
  const iron = new MeshStandardMaterial({ color: 0x7a808c, metalness: 1, roughness: 0.34 });
  const silver = new MeshStandardMaterial({ color: 0xb9c0ca, metalness: 1, roughness: 0.3 });
  const leather = new MeshStandardMaterial({ color: 0x17141a, roughness: 0.66, side: DoubleSide });
  const gem = new MeshPhysicalMaterial({
    color: 0x5a0f18,
    roughness: 0.04,
    clearcoat: 1,
    emissive: new Color(0x8a1420),
    emissiveIntensity: 0.45,
  });

  const { plain, edges } = faces();
  put(black, ...plain);
  put(pale, ...edges);

  // Two wings sweep from the guard towards the point, each with a thorn below.
  for (const hand of [-1, 1]) {
    put(
      iron,
      bar(
        (t) => [hand * (1.16 * t ** 0.9), -0.16 + 0.62 * t ** 2.6],
        (t) => hand * (0.15 * (1 - t) ** 0.7 + 0.012),
        (t) => 0.125 * (1 - t) ** 0.6 + 0.008,
        { rows: 60, square: 1.3 },
      ),
      bar(
        (t) => [hand * (0.36 + 0.36 * t), -0.2 - 0.34 * t ** 1.6],
        (t) => hand * (0.075 * (1 - t) + 0.004),
        (t) => 0.07 * (1 - t) + 0.004,
        { rows: 30, square: 1.3 },
      ),
    );
    for (const face of [-1, 1])
      put(
        silver,
        new TubeGeometry(
          new CatmullRomCurve3(
            Array.from({ length: 12 }, (_, i) => {
              const t = 0.14 + (i / 11) * 0.72;
              return new Vector3(
                hand * 1.16 * t ** 0.9,
                -0.16 + 0.62 * t ** 2.6,
                face * (0.125 * (1 - t) ** 0.6 + 0.008),
              );
            }),
          ),
          40,
          0.011,
          8,
        ),
      );
  }
  const heart = new SphereGeometry(1, 40, 28);
  heart.scale(0.27, 0.24, 0.17);
  heart.translate(0, -0.15, 0);
  put(iron, heart);
  put(
    iron,
    bar(
      (t) => [0, -0.05 + 0.95 * t],
      (t) => 0.17 * (1 - t) ** 0.8,
      (t) => 0.105 * (1 - t) ** 0.4 * (1 - 0.35 * t) + 0.002,
      { rows: 40, square: 1.3 },
    ),
  );
  for (const face of [-1, 1]) {
    const stone = new SphereGeometry(0.08, 32, 20);
    stone.scale(1, 1.35, 0.6);
    stone.translate(0, -0.15, face * 0.155);
    put(gem, stone);
    const rim = new TubeGeometry(
      new CatmullRomCurve3(
        Array.from({ length: 24 }, (_, i) => {
          const angle = (i / 24) * Math.PI * 2;
          return new Vector3(
            Math.cos(angle) * 0.088,
            -0.15 + Math.sin(angle) * 0.118,
            face * 0.155,
          );
        }),
        true,
      ),
      64,
      0.013,
      8,
      true,
    );
    put(silver, rim);
  }

  const grip = sheet(220, 36, (row, column) => {
    const angle = -column * Math.PI * 2;
    const wrap = Math.abs(Math.sin(Math.PI * (row * GRIP.turns * 2 + column))) ** 0.5;
    const size = gripRadius(row) * (0.9 + 0.1 * wrap);
    return [
      Math.cos(angle) * size,
      GRIP.top + (GRIP.foot - GRIP.top) * row,
      -Math.sin(angle) * size * 0.8,
    ];
  });
  put(leather, grip);
  // Silver wire crosses over the leather.
  for (const hand of [-1, 1])
    put(
      silver,
      new TubeGeometry(
        new CatmullRomCurve3(
          Array.from({ length: GRIP.turns * 14 }, (_, i) => {
            const row = i / (GRIP.turns * 14 - 1);
            const angle = hand * row * GRIP.turns * Math.PI;
            const size = gripRadius(row) * (1.005 + (hand > 0 ? 0.03 : 0));
            return new Vector3(
              Math.cos(angle) * size,
              GRIP.top + (GRIP.foot - GRIP.top) * row,
              Math.sin(angle) * size * 0.8,
            );
          }),
        ),
        GRIP.turns * 60,
        0.0095,
        6,
      ),
    );
  const turned = (points: readonly (readonly [number, number])[], sides: number) => {
    const shape = new LatheGeometry(
      points.map(([r, y]) => new Vector2(r, y)),
      sides,
    );
    shape.scale(1, 1, 0.82);
    return shape;
  };
  const collar = (y: number, r: number) =>
    turned(
      [
        [r * 0.8, y - 0.06],
        [r, y - 0.05],
        [r * 1.08, y],
        [r, y + 0.05],
        [r * 0.8, y + 0.06],
      ],
      48,
    );
  put(silver, collar(-0.37, 0.158), collar(-2.2, 0.142));
  // The pommel is a closed bud of black iron.
  const facets = new MeshStandardMaterial({
    color: 0x555a66,
    metalness: 1,
    roughness: 0.28,
    flatShading: true,
  });
  put(
    facets,
    turned(
      [
        [0, -2.98],
        [0.05, -2.9],
        [0.15, -2.72],
        [0.21, -2.52],
        [0.17, -2.36],
        [0.11, -2.25],
      ],
      6,
    ),
  );
  return sword;
}
