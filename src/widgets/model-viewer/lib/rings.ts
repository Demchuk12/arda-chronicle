import { Color, Group, Mesh, SphereGeometry, SRGBColorSpace, Vector3, type Material } from 'three';
import { drawn, gold, into, jewel, metal, mithril, script, silver, type Pen } from './metals';
import { hose, line, sheet, turned, type Spot } from './shapes';
import { cutGem, haloOf } from './silmarils';

/**
 * Rings stand upright with the stone on top. The units are centimetres here, since a ring in the
 * decimetres of the swords would come too close to the eye.
 */
const TURN = Math.PI * 2;

/** A band round the finger. The angle runs from the top, so shoulders may swell there. */
function band(
  radius: number,
  wide: (angle: number) => number,
  thick: (angle: number) => number,
  square = 1,
) {
  const round = (v: number) => Math.sign(v) * Math.abs(v) ** square;
  return sheet(200, 32, (around, across) => {
    const angle = around * TURN;
    const from = Math.min(angle, TURN - angle);
    const section = across * TURN;
    const reach = radius + (thick(from) / 2) * (1 + round(Math.cos(section)));
    return [
      Math.sin(angle) * reach,
      Math.cos(angle) * reach,
      (wide(from) / 2) * round(Math.sin(section)),
    ];
  });
}

export function buildOneRing(anisotropy: number): Group {
  const ring = new Group();
  const letters = (stroke: string, thin: number) => (pen: Pen) => {
    pen.strokeStyle = stroke;
    pen.lineWidth = thin;
    // Two lines run round the outside and two round the inside.
    for (const [i, y] of [58, 126, 314, 382].entries())
      script(pen, { from: 20, to: 4076, y, size: 22, seed: 1600 + i });
  };
  const glow = drawn(4096, 512, '#000000', (pen) => {
    // Build the inscription's glow mask once. Filtering each individual glyph
    // forced hundreds of costly 4096 × 512 blur passes in a software renderer.
    const halo = document.createElement('canvas');
    halo.width = pen.canvas.width;
    halo.height = pen.canvas.height;
    letters('#b03000', 9)(halo.getContext('2d')!);
    pen.save();
    pen.filter = 'blur(9px)';
    pen.drawImage(halo, 0, 0);
    pen.restore();
    letters('#ffb648', 3.4)(pen);
  });
  glow.colorSpace = SRGBColorSpace;
  glow.anisotropy = anisotropy;
  const relief = drawn(4096, 512, '#ffffff', letters('#303030', 3.4));
  const fire = metal(0xe2a93a, 0.13, {
    emissive: new Color(0xffffff),
    emissiveMap: glow,
    emissiveIntensity: 2.6,
    bumpMap: relief,
    bumpScale: 0.5,
  });
  const shape = band(
    1.02,
    () => 0.62,
    () => 0.2,
    0.86,
  );
  // Letters read along the ring: the first half of the picture lies outside, the second inside.
  const spot = shape.attributes['position'];
  const uv = shape.attributes['uv'];
  for (let i = 0; i < uv.count; i++) {
    const outer = Math.hypot(spot.getX(i), spot.getY(i)) > 1.12;
    const across = 0.5 - spot.getZ(i) / 0.62;
    uv.setXY(i, uv.getY(i), 1 - (outer ? 0.02 + 0.32 * across : 0.52 + 0.32 * across));
  }
  into(ring)(fire, shape);
  return ring;
}

interface Stone {
  size: number;
  tones: readonly [Color, Color];
  glow: Color;
}
/** Leaves that climb the shoulders and hold a great stone. */
function elvenRing(body: Material, thread: Material, { size, tones, glow }: Stone, star: boolean) {
  const ring = new Group();
  const put = into(ring);
  const radius = 0.98;
  put(
    body,
    band(
      radius,
      (a) => 0.24 + 0.26 * Math.exp(-((a / 0.62) ** 2)),
      (a) => 0.13 + 0.09 * Math.exp(-((a / 0.5) ** 2)),
      0.9,
    ),
  );
  const top = radius + 0.24;
  const gem = cutGem({ size, tones, turn: 0.2 });
  gem.position.set(0, top + size * 0.72, 0);
  const halo = haloOf(size * 2.3, glow);
  halo.position.copy(gem.position);
  ring.add(gem, halo);
  // The cup under the stone.
  const cup = turned([
    [0.1, -0.1],
    [size * 0.5, 0],
    [size * 0.86, size * 0.42],
    [size * 0.96, size * 0.62],
    [size * 1.02, size * 0.66],
    [size * 1.0, size * 0.56],
  ]);
  cup.translate(0, top - size * 0.12, 0);
  put(thread, cup);
  const claws = star ? 8 : 6;
  for (let i = 0; i < claws; i++) {
    const angle = ((i + 0.5) / claws) * TURN;
    const at = (r: number, y: number): Spot => [
      Math.cos(angle) * r * size,
      top + y * size,
      Math.sin(angle) * r * size,
    ];
    put(
      body,
      hose(
        line(at(0.7, 0.1), at(1.08, 0.5), at(1.09, 0.86), at(0.86, 1.14)),
        (t) => 0.035 * size * 2.2 * (1 - 0.75 * t),
        {
          rows: 24,
          sides: 10,
          flat: 0.7,
        },
      ),
    );
  }
  // Two stems wind along each shoulder and end in a leaf.
  for (const hand of [-1, 1])
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 14 }, (_, i): Spot => {
        const angle = 0.22 + (i / 13) * 1.25;
        const reach = radius + 0.135 + 0.09 * Math.exp(-((angle / 0.5) ** 2));
        const sway = side * (0.13 - 0.05 * angle) * Math.cos(angle * 5.4);
        return [hand * Math.sin(angle) * reach, Math.cos(angle) * reach, sway];
      });
      put(
        thread,
        hose(
          line(...points),
          (t) => 0.024 * (1 - 0.6 * t) + 0.03 * Math.exp(-(((t - 0.93) / 0.05) ** 2)),
          {
            rows: 60,
            sides: 10,
          },
        ),
      );
    }
  return ring;
}

export const buildNarya = () =>
  elvenRing(
    gold(),
    metal(0xb8452a, 0.3),
    {
      size: 0.46,
      tones: [new Color(1, 0.1, 0.04), new Color(1, 0.42, 0.08)],
      glow: new Color(1, 0.2, 0.05),
    },
    false,
  );
export const buildNenya = () =>
  elvenRing(
    mithril(),
    silver(),
    {
      size: 0.44,
      tones: [new Color(0.86, 0.94, 1), new Color(1, 1, 1)],
      glow: new Color(0.75, 0.87, 1),
    },
    true,
  );
export const buildVilya = () =>
  elvenRing(
    gold(),
    gold(),
    {
      size: 0.5,
      tones: [new Color(0.06, 0.22, 1), new Color(0.2, 0.62, 1)],
      glow: new Color(0.12, 0.35, 1),
    },
    false,
  );

/** Heavy and square, in the taste of the Dwarf-lords. */
function dwarfRing(color: number, tones: readonly [Color, Color], sides: number) {
  const ring = new Group();
  const put = into(ring);
  const body = metal(color, 0.3);
  put(
    body,
    band(
      0.98,
      (a) => 0.44 + 0.3 * Math.max(0, 1 - a / 0.7),
      (a) => 0.18 + 0.14 * Math.max(0, 1 - a / 0.6),
      0.35,
    ),
  );
  const seat = turned(
    [
      [0.5, 0],
      [0.56, 0.1],
      [0.5, 0.26],
      [0.4, 0.3],
      [0.36, 0.2],
    ],
    sides,
  );
  seat.rotateY(Math.PI / sides);
  seat.translate(0, 1.2, 0);
  put(metal(color, 0.3, { flatShading: true }), seat);
  const gem = cutGem({ size: 0.36, tones, turn: 0.3 });
  gem.position.set(0, 1.52, 0);
  ring.add(gem);
  return ring;
}
/** Slender and proud, for kings and sorcerers of Men. */
function kingRing(color: number, tones: readonly [Color, Color]) {
  const ring = new Group();
  const put = into(ring);
  const body = metal(color, 0.28);
  put(
    body,
    band(
      0.98,
      (a) => 0.17 + 0.18 * Math.exp(-((a / 0.4) ** 2)),
      (a) => 0.12 + 0.12 * Math.exp(-((a / 0.4) ** 2)),
    ),
  );
  const seat = turned([
    [0.2, 0],
    [0.34, 0.12],
    [0.39, 0.24],
    [0.36, 0.28],
    [0.3, 0.22],
  ]);
  seat.translate(0, 1.16, 0);
  put(body, seat);
  for (let i = 0; i < 4; i++) {
    const angle = ((i + 0.5) / 4) * TURN;
    const at = (r: number, y: number): Spot => [Math.cos(angle) * r, y, Math.sin(angle) * r];
    put(
      body,
      hose(line(at(0.34, 1.3), at(0.41, 1.5), at(0.26, 1.7)), (t) => 0.045 * (1 - 0.8 * t), {
        rows: 16,
        sides: 8,
      }),
    );
  }
  const gem = cutGem({ size: 0.31, tones, turn: 0.1 });
  gem.position.set(0, 1.47, 0);
  ring.add(gem);
  return ring;
}

type Tones = readonly [Color, Color];
const pair = (a: number, b: number): Tones => [new Color(a), new Color(b)];

export function buildSevenRings(): Group {
  const set = new Group();
  const stones: readonly Tones[] = [
    pair(0xff5a1f, 0xffb347),
    pair(0x39a0ff, 0x9fe0ff),
    pair(0x19c26a, 0xa6ff7a),
    pair(0xb06bff, 0xff8ad6),
    pair(0xffd24a, 0xfff2b0),
    pair(0xff2d4d, 0xff8a5c),
    pair(0xdfeaff, 0xffffff),
  ];
  stones.forEach((tones, i) => {
    const ring = dwarfRing(i % 2 ? 0xc9a24b : 0xb9bcc2, tones, i % 3 ? 4 : 6);
    // Six in a round and the seventh in the middle.
    const angle = (i / 6) * TURN + Math.PI / 6;
    if (i < 6) ring.position.set(Math.cos(angle) * 3.1, Math.sin(angle) * 3.1 - 0.2, 0);
    else ring.position.set(0, -0.2, 0.2);
    ring.rotation.set(0.12, 0.45 * Math.sin(i * 2.3), 0);
    set.add(ring);
  });
  return set;
}

export function buildNineRings(): Group {
  const set = new Group();
  const stones: readonly Tones[] = [
    pair(0x7fe0c0, 0xd8fff0),
    pair(0xa01830, 0xff5040),
    pair(0x3050c0, 0x80b0ff),
    pair(0xc9b26a, 0xfff0b8),
    pair(0x8a93a8, 0xe8f0ff),
    pair(0x6a2aa0, 0xc080ff),
    pair(0x1f8a5a, 0x7dffb0),
    pair(0xd06a20, 0xffc070),
    pair(0x9ad0ff, 0xffffff),
  ];
  stones.forEach((tones, i) => {
    const ring = kingRing([0xb8862f, 0x9aa0aa, 0x6d6a70][i % 3], tones);
    ring.position.set(((i % 3) - 1) * 3, (1 - Math.floor(i / 3)) * 3.1 - 0.2, 0);
    ring.rotation.set(0.12, 0.5 * Math.sin(i * 1.9 + 0.6), 0);
    set.add(ring);
  });
  return set;
}

export function buildBarahirRing(): Group {
  const ring = new Group();
  const put = into(ring);
  const scales = drawn(
    256,
    64,
    '#6e6e6e',
    (pen) => {
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 16; col++) {
          const x = col * 16 + (row % 2) * 8;
          const shine = pen.createRadialGradient(x + 6, row * 16 + 8, 1, x + 8, row * 16 + 8, 10);
          shine.addColorStop(0, '#ffffff');
          shine.addColorStop(1, '#202020');
          pen.fillStyle = shine;
          pen.beginPath();
          pen.ellipse(x + 8, row * 16 + 8, 8.5, 7.5, 0, 0, 7);
          pen.fill();
        }
    },
    [3, 14],
  );
  const skin = [0xc8cdd3, 0xaeb6bf].map((tone) =>
    metal(tone, 0.3, { bumpMap: scales, bumpScale: 2.4 }),
  );
  const plain = metal(0xc8cdd3, 0.24);
  const emerald = jewel(0x16c25a, 0.8);
  const bloom = gold();
  const radius = 1.12;
  for (const hand of [-1, 1]) {
    // Each serpent sets out beside the crown, goes right round and winds about the other.
    const points = Array.from({ length: 72 }, (_, i): Spot => {
      const angle = 0.3 + (i / 71) * (TURN - 0.75);
      const wind = 0.11 * Math.min(1, i / 9);
      const phase = angle * 5 + (hand > 0 ? 0 : Math.PI);
      const reach = radius + wind * Math.cos(phase);
      return [
        hand * Math.sin(angle) * reach,
        Math.cos(angle) * reach,
        hand * wind * Math.sin(phase),
      ];
    });
    put(
      skin[hand > 0 ? 0 : 1],
      hose(
        line(...points),
        (t) => 0.135 * (1 - 0.72 * t ** 1.6) * (0.75 + 0.25 * Math.min(1, t / 0.06)),
        {
          rows: 260,
          sides: 20,
        },
      ),
    );
    // One head bears the crown up, the other bites into it.
    const bite = hand > 0;
    const head = new Group();
    const part = into(head);
    const skull = hose(
      line([0, -0.3, 0], [0, -0.08, 0.01], [0, 0.14, 0.03], [0, 0.34, 0]),
      (t) => 0.115 + 0.085 * Math.sin(Math.PI * Math.min(1, t * 1.25)) - 0.1 * t ** 3,
      { rows: 40, sides: 24, flat: 0.72 },
    );
    part(plain, skull);
    const jaw = hose(
      line([0, -0.04, -0.06], [0, 0.12, bite ? -0.17 : -0.11], [0, 0.3, bite ? -0.24 : -0.1]),
      (t) => 0.105 * (1 - 0.55 * t),
      { rows: 24, sides: 16, flat: 0.5 },
    );
    part(plain, jaw);
    for (const side of [-1, 1]) {
      const eye = new SphereGeometry(0.047, 20, 14);
      eye.translate(side * 0.115, 0.08, 0.1);
      part(emerald, eye);
      part(
        plain,
        hose(
          line([side * 0.06, 0.2, 0.13], [side * 0.13, 0.12, 0.14], [side * 0.15, 0, 0.1]),
          (t) => 0.026 * Math.sin(Math.PI * (0.1 + 0.8 * t)),
          { rows: 16, sides: 8 },
        ),
      );
      if (bite)
        part(
          plain,
          hose(
            line([side * 0.06, 0.28, -0.02], [side * 0.055, 0.27, -0.13]),
            (t) => 0.02 * (1 - 0.9 * t),
            { rows: 8, sides: 8 },
          ),
        );
    }
    head.position.set(hand * 0.41, 1.17, 0);
    head.rotation.z = hand * 0.95;
    ring.add(head);
  }
  // The crown of golden flowers.
  const crown = new Group();
  const wreath = into(crown);
  wreath(
    bloom,
    turned([
      [0.24, -0.05],
      [0.3, -0.02],
      [0.3, 0.05],
      [0.24, 0.07],
      [0.22, 0],
      [0.24, -0.05],
    ]),
  );
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * TURN;
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const flower = new Group();
    const petal = into(flower);
    for (let k = 0; k < 5; k++) {
      const leaf = new SphereGeometry(0.055, 14, 10);
      leaf.scale(0.75, 1.15, 0.3);
      leaf.translate(0, 0.06, 0);
      leaf.rotateX(0.4);
      leaf.rotateZ((k / 5) * TURN);
      petal(bloom, leaf);
    }
    flower.add(new Mesh(new SphereGeometry(0.028, 12, 8), bloom));
    flower.position
      .copy(out)
      .multiplyScalar(0.3)
      .setY(i % 2 ? 0.16 : 0.1);
    flower.lookAt(out.multiplyScalar(4).setY(1.4));
    crown.add(flower);
  }
  crown.position.set(0, 1.46, 0);
  ring.add(crown);
  return ring;
}
