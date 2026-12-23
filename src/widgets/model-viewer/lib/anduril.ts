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
 * Andúril in decimetres, root of the blade at zero, point up. The book describes only the signs
 * on the blade. The hilt and the proportions of a war sword are our own.
 */
const BLADE = 9.2;
/** Length of the engraved part, and the share of the blade it takes. */
const SIGNS = 6;
const HALF = 0.275;

/** Half of the width along the blade. The last fifth draws in to the point. */
function halfWidth(t: number) {
  const point = Math.max(0, (t - 0.8) / 0.2);
  return HALF * (1 - 0.26 * t) * (1 - point ** 2.1);
}
/** Share of the width taken by the flat field in the middle. It closes into a ridge. */
function field(t: number) {
  const close = Math.min(1, Math.max(0, (t - 0.58) / 0.2));
  return 0.012 + 0.56 * (1 - close * close * (3 - 2 * close));
}
const thickness = (t: number) => 0.052 * (1 - 0.45 * t) * (1 - Math.max(0, (t - 0.9) / 0.1) ** 2);

/** Rows gather towards the point, where the outline turns fastest. */
const along = (row: number) => (row < 0.7 ? (row / 0.7) * 0.88 : 0.88 + ((row - 0.7) / 0.3) * 0.12);

function bladeParts() {
  const field3d = (side: number) =>
    sheet(140, 10, (row, column) => {
      const t = along(row);
      const across = (column * 2 - 1) * side;
      const width = halfWidth(t) * field(t);
      // The field is hollowed a little, like a shallow fuller.
      const hollow = 0.3 * (1 - across * across) * Math.min(1, field(t) * 2);
      return [across * width, t * BLADE, side * thickness(t) * (1 - hollow)];
    });
  const bevel = (side: number, hand: number) =>
    sheet(140, 6, (row, column) => {
      const t = along(row);
      const out = side * hand > 0 ? column : 1 - column;
      const inner = field(t);
      const share = inner + (1 - inner) * out;
      // Hollow ground towards a fine edge.
      const height = (1 - out) ** 1.25 * 0.94 + 0.06;
      return [hand * halfWidth(t) * share, t * BLADE, side * thickness(t) * height];
    });
  const fields = [field3d(1), field3d(-1)];
  for (const geometry of fields) {
    const uv = geometry.attributes['uv'];
    const position = geometry.attributes['position'];
    // The picture lies along the blade.
    for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getY(i) / SIGNS, uv.getX(i));
  }
  return { fields, bevels: [bevel(1, 1), bevel(1, -1), bevel(-1, 1), bevel(-1, -1)] };
}

const LONG = 4096;
const HIGH = 192;

interface Inks {
  gold: string;
  silver: string;
  line: string;
}

/** Sun, seven stars, crescent Moon and the runes around them, from the hilt to the point. */
function drawSigns(pen: CanvasRenderingContext2D, inks: Inks) {
  const middle = HIGH / 2;
  const star = (x: number, size: number) => {
    pen.beginPath();
    for (let i = 0; i < 16; i++) {
      const reach = i % 2 ? size * 0.22 : i % 4 ? size * 0.55 : size;
      const angle = (i / 16) * Math.PI * 2;
      pen.lineTo(x + Math.cos(angle) * reach, middle + Math.sin(angle) * reach);
    }
    pen.closePath();
    pen.fillStyle = inks.silver;
    pen.fill();
    pen.stroke();
  };
  pen.lineJoin = pen.lineCap = 'round';
  pen.lineWidth = 2.5;
  pen.strokeStyle = inks.line;

  // The rayed Sun: straight and waving rays by turns.
  const sun = 560;
  pen.fillStyle = inks.gold;
  for (let i = 0; i < 16; i++) {
    pen.save();
    pen.translate(sun, middle);
    pen.rotate((i / 16) * Math.PI * 2);
    pen.beginPath();
    pen.moveTo(27, -5);
    if (i % 2) {
      pen.quadraticCurveTo(42, -11, 50, -1);
      pen.quadraticCurveTo(42, 1, 27, 5);
    } else {
      pen.lineTo(63, 0);
      pen.lineTo(27, 5);
    }
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.restore();
  }
  pen.beginPath();
  pen.arc(sun, middle, 23, 0, 7);
  pen.fill();
  pen.stroke();
  pen.beginPath();
  pen.arc(sun, middle, 15, 0, 7);
  pen.stroke();

  for (let i = 0; i < 7; i++) star(860 + i * 330, i === 3 ? 58 : 46);

  // The crescent opens towards the stars.
  const moon = 3180;
  pen.beginPath();
  pen.arc(moon, middle, 54, -2.125, 2.125);
  pen.arc(moon - 26, middle, 46, 1.623, -1.623, true);
  pen.closePath();
  pen.fillStyle = inks.silver;
  pen.fill();
  pen.stroke();

  // Angular signs in the manner of runes. They spell nothing.
  const random = chance(3018);
  pen.lineWidth = 3;
  for (const line of [22, HIGH - 22])
    for (let x = 420; x < 3420; x += 26) {
      if (random() < 0.13) {
        pen.beginPath();
        pen.arc(x, line, 2, 0, 7);
        pen.stroke();
        continue;
      }
      const tall = 11;
      pen.beginPath();
      pen.moveTo(x, line - tall);
      pen.lineTo(x, line + tall);
      const twigs = 1 + Math.floor(random() * 2.6);
      for (let i = 0; i < twigs; i++) {
        const hand = random() < 0.72 ? 1 : -1;
        const from = line - tall + (i * tall * 1.4) / twigs;
        pen.moveTo(x, from);
        pen.lineTo(x + hand * 8, from + 7);
        if (random() < 0.4) pen.lineTo(x, from + 13);
      }
      pen.stroke();
    }
  // A knot closes the band of signs towards the point.
  pen.beginPath();
  for (const side of [-1, 1]) {
    pen.moveTo(3440, middle + side * 74);
    pen.bezierCurveTo(3560, middle + side * 74, 3560, middle, 3660, middle);
    pen.moveTo(3330, middle);
    pen.bezierCurveTo(3420, middle + side * 40, 3500, middle + side * 40, 3560, middle);
  }
  pen.stroke();
}

function paper(width: number, height: number, fill: string) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = fill;
  pen.fillRect(0, 0, width, height);
  return { canvas, pen };
}

function engraving(anisotropy: number) {
  const colour = paper(LONG, HIGH, '#ffffff');
  drawSigns(colour.pen, { gold: '#e6b24d', silver: '#f6fbff', line: '#343a45' });
  const relief = paper(LONG, HIGH, '#ffffff');
  relief.pen.filter = 'blur(1px)';
  drawSigns(relief.pen, { gold: '#b4b4b4', silver: '#b4b4b4', line: '#000000' });
  const map = new CanvasTexture(colour.canvas);
  map.colorSpace = SRGBColorSpace;
  const bump = new CanvasTexture(relief.canvas);
  for (const texture of [map, bump]) texture.anisotropy = anisotropy;
  // The inlay keeps a faint light of its own, or it would vanish wherever the steel turns dark.
  const inlay = paper(LONG, HIGH, '#000000');
  drawSigns(inlay.pen, { gold: '#ffb636', silver: '#dfeaff', line: '#5d646f' });
  const glow = new CanvasTexture(inlay.canvas);
  glow.colorSpace = SRGBColorSpace;
  glow.anisotropy = anisotropy;
  return { map, bump, glow };
}

/** Fine lengthwise marks of polishing, or the grain of leather. */
function grain(kind: 'steel' | 'leather') {
  const size = 256;
  const { canvas, pen } = paper(size, size, '#808080');
  const random = chance(kind === 'steel' ? 77 : 78);
  if (kind === 'steel')
    for (let i = 0; i < 900; i++) {
      pen.strokeStyle = random() < 0.5 ? 'rgb(255 255 255 / 0.10)' : 'rgb(0 0 0 / 0.10)';
      const x = random() * size;
      const y = random() * size;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + (random() - 0.5) * 2, y + 30 + random() * 90);
      pen.stroke();
    }
  else
    for (let i = 0; i < 2600; i++) {
      pen.fillStyle = random() < 0.55 ? 'rgb(0 0 0 / 0.22)' : 'rgb(255 255 255 / 0.16)';
      pen.beginPath();
      pen.ellipse(
        random() * size,
        random() * size,
        1 + 3 * random(),
        1 + 2 * random(),
        3 * random(),
        0,
        7,
      );
      pen.fill();
    }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

const GRIP = { top: -0.3, foot: -2.12, turns: 11 };
/** Oval section of the grip: wide, then deep. */
function gripRadius(t: number) {
  const belly = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.024;
  return [0.142 + belly - 0.02 * t, 0.108 + belly * 0.7 - 0.012 * t] as const;
}

export function buildAnduril(anisotropy: number): Group {
  const sword = new Group();
  const put = (material: Material, ...shapes: BufferGeometry[]) => {
    for (const shape of shapes) sword.add(new Mesh(shape, material));
  };

  const signs = engraving(anisotropy);
  const brushed = grain('steel');
  const steel = new MeshStandardMaterial({
    color: 0xccd3dc,
    metalness: 1,
    roughness: 0.25,
    bumpMap: brushed,
    bumpScale: 0.12,
    side: DoubleSide,
  });
  const engraved = new MeshStandardMaterial({
    color: 0xc4ccd6,
    map: signs.map,
    metalness: 1,
    roughness: 0.27,
    bumpMap: signs.bump,
    bumpScale: 0.7,
    emissive: new Color(0xffffff),
    emissiveMap: signs.glow,
    emissiveIntensity: 0.3,
    side: DoubleSide,
  });
  const silver = new MeshStandardMaterial({ color: 0xd5d9de, metalness: 1, roughness: 0.28 });
  const gold = new MeshStandardMaterial({ color: 0xd9a648, metalness: 1, roughness: 0.27 });
  const faceted = new MeshStandardMaterial({
    color: 0xccd1d8,
    metalness: 1,
    roughness: 0.2,
    flatShading: true,
  });
  const leather = new MeshStandardMaterial({
    color: 0x1d2a44,
    roughness: 0.62,
    bumpMap: grain('leather'),
    bumpScale: 1.4,
  });
  const gem = new MeshPhysicalMaterial({
    color: 0x3d7cc9,
    roughness: 0.03,
    metalness: 0,
    clearcoat: 1,
    emissive: new Color(0x2f6fb5),
    emissiveIntensity: 0.55,
  });

  const { fields, bevels } = bladeParts();
  put(engraved, ...fields);
  put(steel, ...bevels);

  // Two arms rise towards the blade and end in pointed leaves.
  for (const hand of [-1, 1]) {
    const arm = (t: number) => [hand * 1.24 * t, -0.13 + 0.27 * t ** 2.2] as const;
    const leaf = (t: number) => Math.max(0, Math.min((t - 0.7) / 0.14, (1 - t) / 0.16, 1));
    put(
      silver,
      bar(
        arm,
        (t) =>
          hand * (t > 0.84 ? 0 : 0.125 - 0.075 * Math.min(1, t / 0.72)) * (t > 0.84 ? 0 : 1) +
          hand * 0.135 * Math.sin((leaf(t) * Math.PI) / 2),
        (t) => (0.13 - 0.06 * t) * Math.min(1, (1 - t) / 0.12 + 0.02),
        { rows: 80, square: 1.25 },
      ),
    );
    const bead = new SphereGeometry(0.052, 24, 16);
    bead.translate(hand * 1.27, 0.155, 0);
    put(gold, bead);
    // A gold thread along the middle of each arm, on both faces.
    for (const face of [-1, 1])
      put(
        gold,
        new TubeGeometry(
          new CatmullRomCurve3(
            Array.from({ length: 12 }, (_, i) => {
              const t = 0.16 + (i / 11) * 0.74;
              const [x, y] = arm(t);
              return new Vector3(x, y, face * (0.13 - 0.06 * t + 0.002));
            }),
          ),
          40,
          0.0095,
          8,
        ),
      );
  }
  // The heart of the guard, with a tongue that runs up the blade.
  const heart = new SphereGeometry(1, 40, 28);
  heart.scale(0.3, 0.215, 0.185);
  heart.translate(0, -0.12, 0);
  put(silver, heart);
  put(
    silver,
    bar(
      (t) => [0, -0.05 + 0.72 * t],
      (t) => 0.2 * (1 - t) ** 0.75 * (1 - 0.32 * Math.sin(Math.PI * Math.min(1, t * 1.3))),
      (t) => 0.115 * (1 - t) ** 0.35 * (1 - 0.4 * t),
      { rows: 40, square: 1.2 },
    ),
  );
  for (const face of [-1, 1]) {
    const setting = new LatheGeometry(
      [
        [0.088, 0],
        [0.118, 0.004],
        [0.122, 0.022],
        [0.104, 0.036],
        [0.09, 0.03],
      ].map(([r, y]) => new Vector2(r, y)),
      40,
    );
    setting.rotateX((face * Math.PI) / 2);
    setting.translate(0, -0.12, face * 0.168);
    put(gold, setting);
    const stone = new SphereGeometry(0.092, 32, 20);
    stone.scale(1, 1, 0.62);
    stone.translate(0, -0.12, face * 0.172);
    put(gem, stone);
  }

  // Leather wound round the grip, with a silver cord in the groove.
  const grip = sheet(260, 40, (row, column) => {
    const angle = -column * Math.PI * 2;
    const [wide, deep] = gripRadius(row);
    const wrap = Math.abs(Math.sin(Math.PI * (row * GRIP.turns + column))) ** 0.45;
    const swell = 0.9 + 0.1 * wrap;
    return [
      Math.cos(angle) * wide * swell,
      GRIP.foot + (GRIP.top - GRIP.foot) * (1 - row),
      -Math.sin(angle) * deep * swell,
    ];
  });
  leather.bumpMap!.repeat.set(3, 9);
  leather.side = DoubleSide;
  put(leather, grip);
  const cord = (phase: number) =>
    new TubeGeometry(
      new CatmullRomCurve3(
        Array.from({ length: GRIP.turns * 20 }, (_, i) => {
          const row = i / (GRIP.turns * 20 - 1);
          const angle = row * GRIP.turns * Math.PI * 2;
          const [wide, deep] = gripRadius(row);
          // Two strands twist about each other.
          const twist = row * GRIP.turns * 60 + phase;
          const lift = 0.955 + 0.035 * Math.cos(twist);
          return new Vector3(
            Math.cos(angle) * wide * lift,
            GRIP.foot + (GRIP.top - GRIP.foot) * (1 - row) + 0.007 * Math.sin(twist),
            -Math.sin(angle) * deep * lift,
          );
        }),
      ),
      GRIP.turns * 90,
      0.0085,
      5,
    );
  put(silver, cord(0), cord(Math.PI));

  const collar = (y: number, radius: number, height: number, deep = 0.8) => {
    const ring = new LatheGeometry(
      [
        [radius * 0.86, -0.5],
        [radius, -0.42],
        [radius * 1.02, -0.22],
        [radius * 0.94, -0.12],
        [radius * 1.08, 0],
        [radius * 0.94, 0.12],
        [radius * 1.02, 0.22],
        [radius, 0.42],
        [radius * 0.86, 0.5],
      ].map(([r, h]) => new Vector2(r, h * height)),
      48,
    );
    ring.scale(1, 1, deep);
    ring.translate(0, y, 0);
    return ring;
  };
  put(
    gold,
    collar(-0.33, 0.165, 0.13),
    collar(-1.19, 0.172, 0.07),
    collar(-2.13, 0.148, 0.13, 0.86),
  );

  // Pommel: an eight-sided drop, cut flat.
  const pommel = new LatheGeometry(
    [
      [0, -2.78],
      [0.06, -2.775],
      [0.135, -2.71],
      [0.235, -2.53],
      [0.225, -2.42],
      [0.135, -2.24],
      [0.12, -2.18],
    ].map(([r, y]) => new Vector2(r, y)),
    8,
  );
  pommel.rotateY(Math.PI / 8);
  pommel.scale(1, 1, 0.8);
  put(faceted, pommel);
  const button = new SphereGeometry(0.052, 24, 16);
  button.scale(1, 0.7, 1);
  button.translate(0, -2.79, 0);
  put(gold, button);
  return sword;
}
