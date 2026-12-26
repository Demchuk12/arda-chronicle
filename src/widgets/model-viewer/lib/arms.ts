import { Color, Group, Mesh, SphereGeometry, type Material } from 'three';
import { gold, into, jewel, metal, mithril, script, silver, worn, drawn } from './metals';
import { bar, hose, line, sheet, turned, type Spot } from './shapes';
import { cutGem, haloOf, SILVER_LIGHT } from './silmarils';

/** Weapons in decimetres, root of the blade at zero, point up. The books give no hilts. */
interface Blade {
  long: number;
  /** Half of the width along the blade. */
  wide: (t: number) => number;
  deep: number;
  /** Share of the half width where the sharpened edge begins. */
  edge: number;
}
const along = (row: number) => (row < 0.7 ? (row / 0.7) * 0.86 : 0.86 + ((row - 0.7) / 0.3) * 0.14);

function blade({ long, wide, deep, edge }: Blade) {
  const strips = (from: number, to: number) =>
    [1, -1].flatMap((side) =>
      [1, -1].map((hand) => {
        const strip = sheet(130, 6, (row, column) => {
          const t = along(row);
          const share = from + (to - from) * (side * hand > 0 ? column : 1 - column);
          const taper = 1 - 0.4 * t - 0.6 * Math.max(0, (t - 0.9) / 0.1) ** 2;
          const hollow = 0.16 * Math.sin(Math.PI * Math.min(1, share / edge)) ** 2;
          const height =
            share < edge ? 1 - 0.55 * (share / edge) - hollow : ((1 - share) / (1 - edge)) * 0.45;
          return [hand * wide(t) * share, t * long, side * deep * taper * height];
        });
        const uv = strip.attributes['uv'];
        const spot = strip.attributes['position'];
        for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) + 0.5, spot.getY(i) / long);
        return strip;
      }),
    );
  return { faces: strips(0, edge), edges: strips(edge, 1) };
}

/** A wrapped grip with a cord in the groove. */
function grip(
  put: ReturnType<typeof into>,
  [cover, cord]: readonly [Material, Material],
  { top, foot, radius, turns }: { top: number; foot: number; radius: number; turns: number },
) {
  const belly = (t: number) => radius * (0.92 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
  put(
    cover,
    sheet(turns * 16, 32, (row, column) => {
      const angle = column * Math.PI * 2;
      const wrap = Math.abs(Math.sin(Math.PI * (row * turns + column))) ** 0.45;
      const reach = belly(row) * (0.9 + 0.1 * wrap);
      return [Math.cos(angle) * reach, top + (foot - top) * row, Math.sin(angle) * reach * 0.8];
    }),
  );
  const points = Array.from({ length: turns * 14 }, (_, i): Spot => {
    const row = i / (turns * 14 - 1);
    const angle = -row * turns * Math.PI * 2;
    const reach = belly(row) * 0.93;
    return [Math.cos(angle) * reach, top + (foot - top) * row, Math.sin(angle) * reach * 0.8];
  });
  put(
    cord,
    hose(line(...points), () => radius * 0.09, { rows: turns * 40, sides: 6 }),
  );
}
const steel = (color = 0xc9d2dc) =>
  metal(color, 0.24, { bumpMap: worn(77, 60, [1, 5]), bumpScale: 0.25 });
const leather = (color: number) => {
  const cover = metal(color, 0.65, { bumpMap: worn(78, 3, [3, 6]), bumpScale: 1.2 });
  cover.metalness = 0;
  return cover;
};
const ball = (radius: number, y: number, squash = 1) => {
  const shape = new SphereGeometry(radius, 32, 22);
  shape.scale(1, squash, 0.8);
  shape.translate(0, y, 0);
  return shape;
};

/** An Elvish knife from Gondolin, a sword for a hobbit. Its edges shine blue when Orcs are near. */
export function buildSting(): Group {
  const model = new Group();
  const put = into(model);
  const { faces, edges } = blade({
    long: 4.4,
    wide: (t) =>
      (0.21 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2) *
      (1 - Math.max(0, (t - 0.45) / 0.55) ** 2.4),
    deep: 0.05,
    edge: 0.72,
  });
  put(steel(), ...faces);
  put(metal(0xbfdcff, 0.2, { emissive: new Color(0x2f8bff), emissiveIntensity: 1.5 }), ...edges);
  const body = silver();
  // The guard is a pair of leaves that lean to the blade.
  for (const hand of [-1, 1]) {
    put(
      body,
      bar(
        (t) => [hand * 0.72 * t, -0.06 + 0.3 * t ** 2],
        (t) => 0.035 + 0.11 * Math.sin(Math.PI * t ** 0.8) * (1 - 0.3 * t),
        (t) => 0.09 * (1 - 0.75 * t),
        { rows: 40, sides: 16 },
      ),
      hose(
        line([hand * 0.1, 0.02, 0.09], [hand * 0.12, 0.3, 0.06], [hand * 0.03, 0.62, 0.052]),
        (t) => 0.03 * (1 - 0.8 * t),
        { rows: 24, sides: 8 },
      ),
      hose(
        line([hand * 0.1, 0.02, -0.09], [hand * 0.12, 0.3, -0.06], [hand * 0.03, 0.62, -0.052]),
        (t) => 0.03 * (1 - 0.8 * t),
        { rows: 24, sides: 8 },
      ),
    );
  }
  put(body, ball(0.15, -0.06, 0.8));
  grip(put, [leather(0x4a2f1d), body], { top: -0.14, foot: -1.18, radius: 0.12, turns: 8 });
  put(
    body,
    turned(
      [
        [0.1, -1.14],
        [0.14, -1.18],
        [0.12, -1.24],
        [0.2, -1.4],
        [0.15, -1.55],
        [0.001, -1.66],
      ],
      28,
    ),
  );
  // Light in the air along the blade.
  for (let i = 0; i < 18; i++) {
    const glow = haloOf(0.66 - 0.018 * i, new Color(0.012, 0.045, 0.12));
    glow.position.y = 0.35 + i * 0.22;
    model.add(glow);
  }
  return model;
}

/** Fingolfin's sword, which glittered like ice under starlight. */
export function buildRingil(): Group {
  const model = new Group();
  const put = into(model);
  const frost = drawn(256, 1024, '#7c7c7c', (pen) => {
    // Frost grows from the middle outwards in little ferns.
    let seed = 456;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 260; i++) {
      const y = random() * 1024;
      const hand = random() < 0.5 ? -1 : 1;
      const long = 20 + random() * 60;
      pen.strokeStyle = `rgb(255 255 255 / ${0.25 + 0.5 * random()})`;
      pen.lineWidth = 1 + random();
      for (let k = 0; k <= 5; k++) {
        const x = 128 + (hand * long * k) / 5;
        pen.beginPath();
        pen.moveTo(x, y - k * 5);
        pen.lineTo(x + hand * 11, y - k * 5 - 13);
        pen.moveTo(x, y - k * 5);
        pen.lineTo(x + hand * 15, y - k * 5 - 3);
        pen.stroke();
      }
    }
  });
  const { faces, edges } = blade({
    long: 10,
    wide: (t) => 0.255 * (1 - 0.32 * t) * (1 - Math.max(0, (t - 0.82) / 0.18) ** 2),
    deep: 0.06,
    edge: 0.66,
  });
  put(
    metal(0xcfe4f7, 0.16, {
      bumpMap: frost,
      bumpScale: 0.9,
      emissive: new Color(0xbfe0ff),
      emissiveMap: frost,
      emissiveIntensity: 0.13,
    }),
    ...faces,
  );
  put(metal(0xe6f4ff, 0.1, { emissive: new Color(0x9fd0ff), emissiveIntensity: 0.4 }), ...edges);
  const body = mithril();
  const ice = jewel(0xb9e0ff, 0.5);
  ice.flatShading = true;
  // The arms of the guard are splinters of ice on a silver bar.
  for (const hand of [-1, 1]) {
    put(
      body,
      bar(
        (t) => [hand * 1.15 * t, -0.12 + 0.16 * Math.sin(t * 2.6)],
        (t) => 0.1 * (1 - 0.45 * t),
        (t) => 0.11 * (1 - 0.4 * t),
        { rows: 40, sides: 16 },
      ),
    );
    for (let i = 0; i < 5; i++) {
      const long = 0.72 - 0.1 * i;
      const splinter = turned(
        [
          [0.001, 0],
          [0.07 - 0.006 * i, long * 0.25],
          [0.001, long],
        ],
        6,
      );
      splinter.rotateZ(-hand * (0.42 + 0.27 * i));
      splinter.translate(
        hand * (0.32 + 0.2 * i),
        -0.04 + 0.13 * Math.sin((0.3 + 0.17 * i) * 2.6),
        0,
      );
      put(ice, splinter);
    }
  }
  put(body, ball(0.25, -0.12, 0.8));
  grip(put, [leather(0x22365c), body], { top: -0.3, foot: -2.15, radius: 0.13, turns: 11 });
  put(
    body,
    turned(
      [
        [0.12, -2.1],
        [0.17, -2.16],
        [0.13, -2.24],
        [0.2, -2.34],
        [0.13, -2.4],
      ],
      32,
    ),
  );
  const star = cutGem({
    size: 0.23,
    tones: [new Color(0.6, 0.82, 1), new Color(1, 1, 1)],
    turn: 0.2,
  });
  star.position.y = -2.58;
  const cold = haloOf(0.62, SILVER_LIGHT);
  cold.position.y = -2.58;
  model.add(star, cold);
  return model;
}

/** Gil-galad's spear Aeglos, the snow-point. */
export function buildAiglos(): Group {
  const model = new Group();
  const put = into(model);
  const { faces, edges } = blade({
    long: 5.6,
    wide: (t) =>
      Math.min(1, 0.3 + t / 0.06) *
      (0.13 + 0.25 * Math.exp(-(((t - 0.2) / 0.17) ** 2)) + 0.05 * (1 - t)) *
      (1 - Math.max(0, (t - 0.5) / 0.5) ** 1.5),
    deep: 0.09,
    edge: 0.7,
  });
  put(steel(0xdbe8f5), ...faces);
  put(metal(0xf2f9ff, 0.12, { emissive: new Color(0x9cc6ff), emissiveIntensity: 0.35 }), ...edges);
  const wood = metal(0xb9b2a2, 0.5, { bumpMap: worn(601, 120, [2, 6]), bumpScale: 1 });
  wood.metalness = 0;
  put(
    wood,
    turned(
      [
        [0.001, -18.4],
        [0.13, -18.4],
        [0.15, -14],
        [0.165, -8],
        [0.15, -1],
      ],
      28,
    ),
  );
  const body = mithril();
  // The socket opens into two small wings under the blade.
  put(
    body,
    turned(
      [
        [0.17, -1.9],
        [0.21, -1.86],
        [0.18, -1.78],
        [0.19, -0.9],
        [0.23, -0.82],
        [0.19, -0.74],
        [0.14, -0.1],
        [0.08, 0.25],
      ],
      32,
    ),
  );
  for (const hand of [-1, 1])
    put(
      body,
      bar(
        (t) => [hand * (0.12 + 0.62 * t), -0.62 + 0.95 * t ** 1.7],
        (t) => 0.14 * (1 - t) ** 0.8 + 0.01,
        (t) => 0.06 * (1 - 0.7 * t),
        { rows: 36, sides: 14 },
      ),
    );
  // Silver bands and stars of white stone along the shaft.
  for (const y of [-3.2, -7.4, -9.2, -13.6]) {
    put(
      body,
      turned(
        [
          [0.16, y - 0.2],
          [0.2, y - 0.15],
          [0.18, y],
          [0.2, y + 0.15],
          [0.16, y + 0.2],
        ],
        28,
      ),
    );
    for (const face of [-1, 1]) {
      const stone = new SphereGeometry(0.06, 14, 10);
      stone.translate(0, y, face * 0.18);
      put(jewel(0xeaf5ff, 0.7), stone);
    }
  }
  const spiral = Array.from({ length: 90 }, (_, i): Spot => {
    const angle = i * 0.42;
    return [Math.cos(angle) * 0.172, -7.5 - i * 0.0175, Math.sin(angle) * 0.172];
  });
  put(
    body,
    hose(line(...spiral), () => 0.018, { rows: 320, sides: 6 }),
  );
  put(
    body,
    turned(
      [
        [0.001, -19.4],
        [0.09, -18.8],
        [0.17, -18.4],
        [0.19, -17.9],
        [0.15, -17.8],
      ],
      24,
    ),
  );
  return model;
}

/** The knife of Telchar that cut a Silmaril from the Iron Crown. */
export function buildAngrist(): Group {
  const model = new Group();
  const put = into(model);
  const { faces, edges } = blade({
    long: 3.1,
    wide: (t) => (0.25 - 0.03 * t) * (1 - Math.max(0, (t - 0.62) / 0.38) ** 1.7),
    deep: 0.07,
    edge: 0.6,
  });
  const runes = drawn(256, 1024, '#ffffff', (pen) => {
    // Angular signs down the middle. They spell nothing.
    let seed = 466;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    pen.strokeStyle = '#101010';
    pen.lineWidth = 5;
    for (let y = 260; y < 900; y += 46) {
      pen.beginPath();
      pen.moveTo(118, y);
      pen.lineTo(118, y + 34);
      const hand = random() < 0.6 ? 1 : -1;
      pen.moveTo(118, y + 34 * random() * 0.4);
      pen.lineTo(118 + hand * 18, y + 16);
      if (random() < 0.6) pen.lineTo(118, y + 32);
      pen.stroke();
    }
  });
  put(metal(0x8d96a3, 0.3, { bumpMap: runes, bumpScale: 1.6 }), ...faces);
  put(metal(0xe9eef4, 0.12), ...edges);
  const dark = metal(0x4a4e57, 0.34, { flatShading: true });
  const body = gold();
  // Broad angular work of the smiths of Nogrod.
  put(
    dark,
    turned(
      [
        [0.12, -0.24],
        [0.44, -0.2],
        [0.5, -0.08],
        [0.42, 0.04],
        [0.12, 0.08],
      ],
      6,
    ).scale(1, 1, 0.42),
  );
  put(
    body,
    turned(
      [
        [0.4, -0.13],
        [0.52, -0.1],
        [0.52, -0.05],
        [0.4, -0.02],
      ],
      6,
    ).scale(1, 1, 0.42),
  );
  grip(put, [leather(0x2a2320), body], { top: -0.22, foot: -1.4, radius: 0.15, turns: 7 });
  put(
    dark,
    turned(
      [
        [0.13, -1.36],
        [0.25, -1.44],
        [0.3, -1.62],
        [0.2, -1.8],
        [0.001, -1.84],
      ],
      6,
    ).scale(1, 1, 0.75),
  );
  const stone = new Mesh(new SphereGeometry(0.1, 20, 14), jewel(0xc4211f, 0.5));
  stone.position.set(0, -1.62, 0.19);
  model.add(stone);
  return model;
}

/** Letters engraved for a band that runs right round. */
export const lettered = (seed: number) =>
  drawn(2048, 128, '#ffffff', (pen) => {
    pen.strokeStyle = '#1a1a1a';
    pen.lineWidth = 4;
    script(pen, { from: 20, to: 2030, y: 66, size: 26, seed });
  });
