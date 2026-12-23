import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { chance } from '@shared/lib';
import { lettered } from './arms';
import { drawn, gold, into, jewel, metal, mithril, silver, worn } from './metals';
import { hose, line, sheet, turned, type Spot } from './shapes';

const TURN = Math.PI * 2;

/** The great horn of the Stewards' heirs: a horn of the wild kine of Araw, bound with silver. */
export function buildHorn(): Group {
  const model = new Group();
  const put = into(model);
  const curve = line(
    [-3.1, 1.75, 0],
    [-2.6, 0.55, 0.05],
    [-1.5, -0.5, 0.1],
    [0, -0.95, 0.1],
    [1.5, -0.72, 0.05],
    [2.7, 0.15, 0],
  );
  const radius = (t: number) => 0.15 + 0.2 * t + 0.52 * t ** 2.2;
  const grown = drawn(512, 1024, '#cbb894', (pen) => {
    const random = chance(3019);
    // Dark at the tip, pale towards the bell, with streaks along the growth.
    const fade = pen.createLinearGradient(0, 1024, 0, 0);
    fade.addColorStop(0, '#17120e');
    fade.addColorStop(0.3, '#4a3826');
    fade.addColorStop(0.65, '#a78b62');
    fade.addColorStop(1, '#dccba6');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 1300; i++) {
      pen.strokeStyle = random() < 0.6 ? 'rgb(30 18 8 / 0.13)' : 'rgb(255 240 210 / 0.1)';
      pen.lineWidth = 1 + 2 * random();
      const x = random() * 512;
      const y = random() * 1024;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + 8 * (random() - 0.5), y + 60 + 160 * random());
      pen.stroke();
    }
  });
  grown.colorSpace = 'srgb';
  const horn = new MeshStandardMaterial({ map: grown, roughness: 0.33, side: DoubleSide });
  const ridges = drawn(64, 1024, '#808080', (pen) => {
    const random = chance(12);
    for (let y = 0; y < 1024; y += 6 + 14 * random()) {
      pen.fillStyle = `rgb(0 0 0 / ${0.25 * random()})`;
      pen.fillRect(0, y, 64, 3);
    }
  });
  horn.bumpMap = ridges;
  horn.bumpScale = 1.6;
  put(horn, hose(curve, radius, { rows: 200, sides: 56 }));
  const hollow = new MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.8, side: DoubleSide });
  put(
    hollow,
    hose(curve, (t) => radius(t) * 0.88, { rows: 120, sides: 40 }),
  );

  /** A silver binding that follows the horn from one share of its length to another. */
  const binding = (from: number, to: number, seed?: number) => {
    const points = curve
      .getSpacedPoints(400)
      .slice(Math.round(from * 400), Math.round(to * 400) + 1);
    const part = line(...points.filter((_, i) => i % 3 === 0).map((p): Spot => [p.x, p.y, p.z]));
    const lift = (t: number) =>
      0.022 + 0.028 * (Math.exp(-((t / 0.07) ** 2)) + Math.exp(-(((1 - t) / 0.07) ** 2)));
    const body = silver();
    if (seed) {
      const letters = lettered(seed);
      body.bumpMap = letters;
      body.map = letters;
      body.bumpScale = 1.4;
    }
    const shape = hose(part, (t) => radius(from + (to - from) * t) + lift(t), {
      rows: 60,
      sides: 56,
    });
    put(body, shape);
  };
  binding(0.9, 0.998, 2990);
  binding(0.5, 0.57, 2991);
  binding(0.2, 0.25);
  binding(0, 0.075);
  // The rim of the bell closes horn and silver.
  const end = curve.getPointAt(1);
  const way = curve.getTangentAt(1);
  const rim = new Group();
  into(rim)(
    silver(),
    turned(
      [
        [radius(1) * 0.86, -0.02],
        [radius(1) * 0.9, 0.05],
        [radius(1) + 0.05, 0.06],
        [radius(1) + 0.07, -0.02],
        [radius(1) + 0.03, -0.06],
      ],
      72,
    ),
  );
  rim.position.copy(end);
  rim.quaternion.setFromUnitVectors(rim.up.clone(), way);
  model.add(rim);
  const start = curve.getPointAt(0);
  const mouth = new Group();
  into(mouth)(
    silver(),
    turned(
      [
        [0.07, 0.1],
        [0.1, 0.32],
        [0.2, 0.42],
        [0.22, 0.38],
        [0.15, 0.25],
        [0.17, 0],
      ],
      40,
    ),
  );
  mouth.position.copy(start);
  mouth.quaternion.setFromUnitVectors(mouth.up.clone(), curve.getTangentAt(0).negate());
  model.add(mouth);
  // Rings for the baldric, and the strap itself.
  const strap = new MeshStandardMaterial({
    color: 0x3d2517,
    roughness: 0.7,
    bumpMap: worn(9, 4, [2, 20]),
    bumpScale: 1.2,
    side: DoubleSide,
  });
  const at = (t: number): Spot => {
    const p = curve.getPointAt(t);
    return [p.x, p.y + radius(t) + 0.14, p.z];
  };
  const [ax, ay, az] = at(0.225);
  const [bx, by, bz] = at(0.535);
  for (const [x, y, z] of [
    [ax, ay, az],
    [bx, by, bz],
  ]) {
    const loop = Array.from({ length: 25 }, (_, i): Spot => [
      x,
      y + 0.16 * Math.sin((i / 24) * TURN),
      z + 0.16 * Math.cos((i / 24) * TURN),
    ]);
    put(
      silver(),
      hose(line(...loop), () => 0.032, { rows: 48, sides: 10 }),
    );
  }
  const hang = line(
    [ax, ay + 0.1, az],
    [ax - 0.25, ay + 1.3, az - 0.15],
    [-0.9, 2.35, -0.3],
    [0.35, 1.75, -0.25],
    [bx + 0.15, by + 0.9, bz - 0.1],
    [bx, by + 0.1, bz],
  );
  put(
    strap,
    hose(hang, () => 0.15, { rows: 120, sides: 12, flat: 0.2 }),
  );
  return model;
}

/** Rings of mail: every link passes through its neighbours. */
function mail(repeat: readonly [number, number]) {
  const links = (tone: (light: number) => string) =>
    drawn(
      128,
      128,
      tone(0),
      (pen) => {
        for (const [row, lean] of [
          [0, 1],
          [1, -1],
        ] as const)
          for (let col = -1; col < 3; col++)
            for (const wrap of [-128, 0, 128]) {
              const x = col * 64 + (row ? 32 : 0) + 16;
              const y = row * 64 + 32 + wrap;
              for (const [wide, light] of [
                [17, 0.12],
                [12, 0.62],
                [5, 1],
              ] as const) {
                pen.strokeStyle = tone(light);
                pen.lineWidth = wide;
                pen.beginPath();
                pen.ellipse(
                  x - (light === 1 ? 2 : 0),
                  y - (light === 1 ? 2 : 0),
                  25,
                  31,
                  lean * 0.35,
                  0,
                  7,
                );
                pen.stroke();
              }
            }
      },
      repeat,
    );
  const grey = (light: number) => {
    const v = Math.round(255 * light);
    return `rgb(${v} ${v} ${v})`;
  };
  const map = links((light) =>
    light
      ? `rgb(${[232, 240, 250].map((c) => Math.round(c * (0.35 + 0.65 * light))).join(' ')})`
      : '#12161d',
  );
  map.colorSpace = 'srgb';
  const bump = links(grey);
  for (const texture of [map, bump]) texture.anisotropy = 8;
  return metal(0xffffff, 0.28, { map, bumpMap: bump, bumpScale: 2.2 });
}

/** Thorin's gift to Bilbo: a small shirt of mithril with white gems and a belt of pearls. */
export function buildMithrilCoat(): Group {
  const model = new Group();
  const put = into(model);
  // Half width and half depth from the neck down to the hem.
  const outline = [
    [2.62, 0.52, 0.5],
    [2.5, 0.68, 0.56],
    [2.36, 1.12, 0.64],
    [2.16, 1.46, 0.74],
    [1.8, 1.4, 0.86],
    [1.2, 1.3, 0.92],
    [0.4, 1.2, 0.86],
    [-0.3, 1.16, 0.82],
    [-1.2, 1.34, 0.95],
    [-2.2, 1.56, 1.1],
    [-2.7, 1.66, 1.18],
  ] as const;
  const measure = (t: number) => {
    const k = t * (outline.length - 1);
    const i = Math.min(outline.length - 2, Math.floor(k));
    const s = (k - i) ** 2 * (3 - 2 * (k - i)) * 0.4 + (k - i) * 0.6;
    return [0, 1, 2].map((c) => outline[i][c] + (outline[i + 1][c] - outline[i][c]) * s);
  };
  const body = sheet(160, 120, (row, turn) => {
    const [y, wide, deep] = measure(row);
    const angle = turn * TURN;
    // Folds gather under the belt and hang to the hem.
    const fall = Math.max(0, row - 0.62) / 0.38;
    const fold =
      1 +
      0.05 * fall * Math.sin(angle * 9 + 1.3 * Math.sin(row * 7)) +
      0.012 * Math.sin(angle * 5 + row * 21);
    return [
      Math.sin(angle) * wide * fold,
      y - 0.12 * Math.cos(angle) ** 2 * (row < 0.1 ? 1 - row * 10 : 0),
      Math.cos(angle) * deep * fold,
    ];
  });
  put(mail([54, 50]), body);
  const sleeveMail = mail([24, 22]);
  for (const hand of [-1, 1]) {
    const arm = line(
      [hand * 0.95, 1.95, 0],
      [hand * 1.55, 1.72, 0.02],
      [hand * 2.1, 1.0, 0.1],
      [hand * 2.42, 0.2, 0.22],
    );
    put(
      sleeveMail,
      hose(arm, (t) => 0.56 - 0.13 * t + 0.018 * Math.sin(t * 26), {
        rows: 90,
        sides: 48,
        flat: 1,
      }),
    );
    const cuff = hose(line([hand * 2.39, 0.28, 0.205], [hand * 2.44, 0.14, 0.235]), () => 0.455, {
      rows: 6,
      sides: 48,
    });
    put(mithril(), cuff);
  }
  const white = jewel(0xf4f9ff, 0.65);
  const edge = mithril();
  const ringOf = (row: number, swell: number, thick: number) =>
    line(
      ...Array.from({ length: 49 }, (_, i): Spot => {
        const [y, wide, deep] = measure(row);
        const angle = (i / 48) * TURN;
        return [
          Math.sin(angle) * wide * swell,
          y - (row < 0.1 ? 0.12 * Math.cos(angle) ** 2 * (1 - row * 10) : 0),
          Math.cos(angle) * deep * swell + 0 * thick,
        ];
      }),
    );
  put(
    edge,
    hose(ringOf(0.002, 1.02, 0), () => 0.055, { rows: 160, sides: 12 }),
  );
  put(
    edge,
    hose(ringOf(0.998, 1.03, 0), () => 0.045, { rows: 160, sides: 10 }),
  );
  // Gems on the collar, over the breast and along the hem.
  const stud = (x: number, y: number, z: number, size: number) => {
    const gem = new SphereGeometry(size, 14, 10);
    gem.translate(x, y, z);
    put(white, gem);
  };
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * TURN;
    const [y, wide, deep] = measure(0.13);
    stud(Math.sin(angle) * wide * 1.03, y, Math.cos(angle) * deep * 1.03, 0.045);
    const [hy, hw, hd] = measure(0.955);
    stud(Math.sin(angle) * hw * 1.05, hy, Math.cos(angle) * hd * 1.05, 0.05);
  }
  for (let row = 0; row < 4; row++)
    for (let i = -row; i <= row; i += 2) {
      const [y, wide, deep] = measure(0.3 + row * 0.055);
      const x = i * 0.21;
      stud(x, y, deep * Math.sqrt(1 - (x / wide) ** 2) * 1.02 + 0.02, 0.05);
    }
  // The belt of pearls and crystals.
  const [by, bw, bd] = measure(0.665);
  const belt = new MeshStandardMaterial({
    color: 0xcfd6de,
    roughness: 0.4,
    metalness: 0.8,
    side: DoubleSide,
  });
  put(
    belt,
    turned(
      [
        [1, -0.15],
        [1.045, -0.12],
        [1.045, 0.12],
        [1, 0.15],
      ],
      96,
    )
      .scale(bw * 1.02, 1, bd * 1.02)
      .translate(0, by, 0),
  );
  const pearl = new MeshStandardMaterial({
    color: 0xf6efe4,
    roughness: 0.18,
    emissive: new Color(0x4a4238),
    emissiveIntensity: 0.35,
  });
  for (let i = 0; i < 44; i++) {
    const angle = (i / 44) * TURN;
    const round = new SphereGeometry(i % 4 ? 0.062 : 0.088, 14, 10);
    round.translate(Math.sin(angle) * bw * 1.08, by, Math.cos(angle) * bd * 1.09);
    put(i % 4 ? pearl : white, round);
  }
  return model;
}

/** The Helm of Hador: heavy grey steel with gold, a visor and the likeness of Glaurung on the crest. */
export function buildDragonHelm(): Group {
  const model = new Group();
  const put = into(model);
  const steel = metal(0x7f8790, 0.36, { bumpMap: worn(455, 9, [4, 3]), bumpScale: 0.8 });
  const dark = metal(0x4b5058, 0.42, { bumpMap: worn(456, 9, [4, 3]), bumpScale: 0.8 });
  const trim = gold();
  const [wide, high, deep] = [1.32, 1.75, 1.62];
  // The skull with a keel along the middle.
  put(
    steel,
    sheet(70, 120, (row, turn) => {
      const lift = (1 - row) * (Math.PI / 2);
      const angle = turn * TURN;
      const keel = 1 + 0.05 * Math.exp(-((Math.sin(angle) / 0.09) ** 2)) * Math.cos(lift);
      return [
        Math.sin(angle) * Math.cos(lift) * wide,
        Math.sin(lift) * high * keel + 0.35,
        Math.cos(angle) * Math.cos(lift) * deep * keel,
      ];
    }),
  );
  /** A plate that hangs round a part of the head. */
  const plate = (
    from: number,
    to: number,
    top: number,
    foot: (share: number) => number,
    flare: number,
    out = 1,
  ) =>
    sheet(30, 80, (row, column) => {
      const angle = from + (to - from) * column;
      const y = top + (foot(column) - top) * row;
      const reach = out * (1 + flare * row ** 2);
      return [Math.sin(angle) * wide * reach, y, Math.cos(angle) * deep * reach];
    });
  put(
    steel,
    plate(1.25, TURN - 1.25, 0.42, (s) => -1.25 - 0.3 * Math.sin(Math.PI * s), 0.2),
  );
  for (const [i, y] of [-0.35, -0.8].entries())
    put(
      dark,
      plate(
        1.5,
        TURN - 1.5,
        y + 0.05,
        (s) => y - 0.55 - 0.12 * Math.sin(Math.PI * s),
        0.12,
        1.04 + 0.07 * i,
      ),
    );
  // The visor is a stern face, in the manner of the masks of the Dwarves.
  const face = (across: number, y: number): Spot => {
    const angle = across * 1.18;
    const down = (0.45 - y) / 2;
    const nose =
      0.3 *
      Math.exp(-((across / 0.13) ** 2)) *
      Math.max(0, Math.sin(Math.PI * Math.min(1, down * 1.35)));
    const cheek =
      0.1 *
      Math.exp(-(((Math.abs(across) - 0.42) / 0.2) ** 2)) *
      Math.exp(-(((down - 0.62) / 0.2) ** 2));
    const brow = 0.12 * Math.exp(-(((down - 0.13) / 0.07) ** 2)) * (1 - 0.5 * Math.abs(across));
    const socket =
      0.16 * Math.exp(-(((Math.abs(across) - 0.36) / 0.16) ** 2) - ((down - 0.3) / 0.09) ** 2);
    const reach = 1.07 + (nose + cheek + brow - socket) / 1.5 - 0.1 * Math.max(0, down - 0.7);
    return [Math.sin(angle) * wide * reach, y, Math.cos(angle) * deep * reach];
  };
  put(
    dark,
    sheet(110, 140, (row, column) =>
      face(column * 2 - 1, 0.45 - (1.5 + 0.55 * (1 - Math.abs(column * 2 - 1) ** 1.6)) * row),
    ),
  );
  const shadow = new MeshStandardMaterial({ color: 0x050506, roughness: 1, side: DoubleSide });
  const over = ([x, y, z]: Spot, lift: number): Spot => [x * (1 + lift), y, z * (1 + lift)];
  for (const hand of [-1, 1]) {
    // Slanting eyes with a rim of gold.
    const eye = (r: number, angle: number, lift: number) =>
      over(
        face(
          hand * (0.37 + 0.17 * r * Math.cos(angle)),
          -0.15 +
            0.1 * r * Math.sin(angle) * (1.2 - 0.3 * Math.cos(angle)) +
            0.09 * r * Math.cos(angle),
        ),
        lift,
      );
    put(
      shadow,
      sheet(8, 40, (row, turn) => eye(row, turn * TURN, 0.012)),
    );
    put(
      trim,
      hose(
        line(...Array.from({ length: 33 }, (_, i) => eye(1.08, (i / 32) * TURN, 0.012))),
        () => 0.036,
        { rows: 90, sides: 10 },
      ),
    );
    // Brows and moustaches of gold.
    put(
      trim,
      hose(
        line(
          ...[0.05, 0.2, 0.42, 0.66, 0.88].map((a, i) =>
            over(face(hand * a, 0.1 + [0, 0.1, 0.2, 0.22, 0.1][i]), 0.02),
          ),
        ),
        (t) => 0.07 * Math.sin(Math.PI * (0.12 + 0.85 * t)) + 0.012,
        { rows: 60, sides: 12 },
      ),
      hose(
        line(
          ...[0.03, 0.18, 0.36, 0.5, 0.56].map((a, i) =>
            over(face(hand * a, -0.92 - [0, 0.05, 0.12, 0.32, 0.6][i]), 0.02),
          ),
        ),
        (t) => 0.075 * (1 - 0.8 * t),
        { rows: 60, sides: 12 },
      ),
    );
    // Breaths in the cheeks.
    for (let i = 0; i < 4; i++) {
      const slit = Array.from({ length: 5 }, (_, k) =>
        over(face(hand * (0.62 + 0.05 * i), -0.62 - 0.07 * k - 0.04 * i), 0.012),
      );
      put(
        shadow,
        hose(line(...slit), () => 0.022, { rows: 10, sides: 8 }),
      );
    }
    const boss = new SphereGeometry(0.17, 28, 20);
    boss.translate(hand * 1.36, 0.35, 0.28);
    put(trim, boss);
  }
  put(
    shadow,
    hose(
      line(
        ...[-0.2, -0.1, 0, 0.1, 0.2].map((a) => over(face(a, -1.12 - 0.35 * Math.abs(a)), 0.015)),
      ),
      (t) => 0.045 * Math.sin(Math.PI * t) + 0.004,
      { rows: 24, sides: 10 },
    ),
  );
  // Bands of gold with signs of victory round the brow and over the skull.
  const runes = lettered(456);
  runes.wrapS = 1000;
  const band = gold();
  band.map = band.bumpMap = runes;
  band.bumpScale = 1.6;
  put(
    band,
    sheet(8, 160, (row, turn) => {
      const swell = 1.035 + 0.02 * Math.sin(Math.PI * row);
      return [
        Math.sin(turn * TURN) * wide * swell,
        0.62 - 0.3 * row,
        Math.cos(turn * TURN) * deep * swell,
      ];
    }),
  );
  for (const hand of [-1, 1]) {
    const over2 = Array.from({ length: 20 }, (_, i): Spot => {
      const lift = 0.12 + (i / 19) * 1.2;
      return [hand * Math.cos(lift) * wide * 1.02, Math.sin(lift) * high * 1.01 + 0.35, 0.1];
    });
    put(
      trim,
      hose(line(...over2), () => 0.055, { rows: 60, sides: 12, flat: 0.6 }),
    );
  }

  // The dragon lies along the crest and looks out over the brow.
  const scales = drawn(
    256,
    128,
    '#777777',
    (pen) => {
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 8; col++) {
          const x = col * 32 + (row % 2) * 16;
          const shine = pen.createRadialGradient(
            x + 12,
            row * 32 + 14,
            2,
            x + 16,
            row * 32 + 16,
            20,
          );
          shine.addColorStop(0, '#ffffff');
          shine.addColorStop(1, '#181818');
          pen.fillStyle = shine;
          pen.beginPath();
          pen.ellipse(x + 16, row * 32 + 16, 17, 15, 0, 0, 7);
          pen.fill();
        }
    },
    [2, 11],
  );
  const hide = metal(0xd8a038, 0.3, { bumpMap: scales, bumpScale: 2.6 });
  const spine = line(
    [0, -0.35, -1.95],
    [0, 0.55, -1.72],
    [0, 1.5, -1.18],
    [0, 2.22, -0.2],
    [0, 2.32, 0.62],
    [0, 2.62, 1.14],
    [0, 2.86, 1.52],
  );
  const girth = (t: number) =>
    0.05 +
    0.26 * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.02)) * (t > 0.72 ? 1 - (t - 0.72) * 0.9 : 1);
  put(hide, hose(spine, girth, { rows: 200, sides: 28 }));
  for (let i = 2; i < 26; i++) {
    const t = i / 28;
    const at = spine.getPointAt(t);
    const way = spine.getTangentAt(t);
    const long = 0.16 + 0.26 * Math.sin(Math.PI * t);
    const thorn = turned(
      [
        [0.075, 0],
        [0.05, long * 0.45],
        [0.001, long],
      ],
      10,
    );
    thorn.scale(0.45, 1, 1.3);
    const spike = new Mesh(thorn, trim);
    // A thorn stands on the back and leans to the tail.
    spike.rotation.x = Math.atan2(way.z, way.y) - Math.PI / 2 - 0.45;
    spike.position.set(
      0,
      at.y + Math.max(0, way.z) * girth(t) * 0.82,
      at.z - way.y * girth(t) * 0.82,
    );
    model.add(spike);
  }
  const head = new Group();
  const part = into(head);
  part(
    trim,
    hose(
      line([0, 0.02, -0.18], [0, 0.1, 0.12], [0, 0.07, 0.45], [0, 0, 0.8]),
      (t) => 0.25 + 0.05 * Math.sin(t * 5) - 0.16 * t,
      { rows: 50, sides: 28, flat: 0.8 },
    ),
    hose(line([0, -0.1, 0.05], [0, -0.27, 0.35], [0, -0.33, 0.68]), (t) => 0.16 - 0.08 * t, {
      rows: 30,
      sides: 20,
      flat: 0.5,
    }),
  );
  const tongue = new MeshStandardMaterial({ color: 0x8c1f17, roughness: 0.4 });
  part(
    tongue,
    hose(line([0, -0.12, 0.3], [0, -0.17, 0.66], [0, -0.1, 0.98]), (t) => 0.05 * (1 - 0.8 * t), {
      rows: 20,
      sides: 10,
    }),
  );
  const ruby = jewel(0xff3a1a, 1.2);
  for (const hand of [-1, 1]) {
    const eye = new SphereGeometry(0.06, 16, 12);
    eye.translate(hand * 0.19, 0.2, 0.28);
    part(ruby, eye);
    part(
      trim,
      hose(
        line([hand * 0.14, 0.24, 0], [hand * 0.3, 0.42, -0.32], [hand * 0.36, 0.72, -0.62]),
        (t) => 0.075 * (1 - 0.92 * t),
        { rows: 30, sides: 12 },
      ),
      hose(
        line([hand * 0.2, 0.02, 0], [hand * 0.42, 0.02, -0.2], [hand * 0.54, 0.12, -0.42]),
        (t) => 0.06 * (1 - 0.92 * t),
        { rows: 24, sides: 10 },
      ),
    );
    for (let i = 0; i < 4; i++) {
      const [z, long] = [0.74 - i * 0.12, i ? 0.1 : 0.17];
      part(
        silver(),
        hose(
          line(
            [hand * (0.075 + 0.025 * i), -0.05, z],
            [hand * (0.075 + 0.025 * i), -0.05 - long, z + 0.01],
          ),
          (t) => 0.024 * (1 - 0.9 * t),
          { rows: 8, sides: 8 },
        ),
      );
    }
  }
  head.position.set(0, 2.9, 1.6);
  head.rotation.x = 0.22;
  model.add(head);
  return model;
}
