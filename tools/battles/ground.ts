import { TACTICAL_SPECS } from '../../src/entities/battle/config/tactical-maps';
import type { TerrainFeature } from '../../src/entities/battle/model/battle.types';
import { CRAGS, LANDS } from './lands';

/** Pixels for one unit of the plan. */
const K = 2;
type Tone = readonly [number, number, number];

const GROUND: Record<string, readonly [dark: Tone, middle: Tone, light: Tone]> = {
  grass: [
    [66, 84, 38],
    [104, 118, 56],
    [152, 150, 84],
  ],
  steppe: [
    [112, 112, 58],
    [156, 148, 82],
    [190, 176, 110],
  ],
  moor: [
    [82, 80, 48],
    [118, 108, 68],
    [146, 134, 92],
  ],
  ash: [
    [66, 58, 54],
    [96, 86, 78],
    [130, 118, 104],
  ],
};
const ROCK: readonly [Tone, Tone] = [
  [78, 70, 64],
  [168, 156, 140],
];
const BURNT: readonly [Tone, Tone] = [
  [44, 38, 36],
  [86, 74, 66],
];

function lattice(x: number, y: number) {
  const mixed = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  const spread = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((spread ^ (spread >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, y: number) {
  const col = Math.floor(x);
  const row = Math.floor(y);
  const u = (x - col) ** 2 * (3 - 2 * (x - col));
  const v = (y - row) ** 2 * (3 - 2 * (y - row));
  const north = lattice(col, row) * (1 - u) + lattice(col + 1, row) * u;
  const south = lattice(col, row + 1) * (1 - u) + lattice(col + 1, row + 1) * u;
  return north * (1 - v) + south * v;
}
function rough(x: number, y: number, octaves: number) {
  [x, y] = [0.8 * x - 0.6 * y, 0.6 * x + 0.8 * y];
  let sum = 0;
  let share = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += share * noise(x, y);
    // Every octave turns a little, so that the grid never shows.
    [x, y] = [1.6 * x - 1.2 * y + 13.7, 1.2 * x + 1.6 * y + 5.1];
    share /= 2;
  }
  return sum / (1 - share * 2);
}
/** Sharp crests with gullies between them. */
function crags(x: number, y: number) {
  // Bend the grid, so that ridges fork and wind.
  [x, y] = [
    0.8 * x - 0.6 * y + 0.7 * rough(x * 0.8, y * 0.8, 2),
    0.6 * x + 0.8 * y + 0.7 * rough(x * 0.8 + 31, y * 0.8, 2),
  ];
  let sum = 0;
  let share = 0.55;
  let weight = 1;
  for (let i = 0; i < 6; i++) {
    const crest = (1 - Math.abs(2 * noise(x, y) - 1)) ** 2;
    sum += share * crest * weight;
    weight = Math.min(1, crest * 1.6);
    [x, y] = [1.6 * x - 1.2 * y + 7.3, 1.2 * x + 1.6 * y + 9.1];
    share *= 0.5;
  }
  return sum;
}
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const step = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a: Tone, b: Tone, t: number): Tone => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function paint(slug: string): string {
  const { map } = TACTICAL_SPECS[slug];
  const land = LANDS[slug];
  const width = map.width * K;
  const height = map.height * K;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const byKind = (...kinds: string[]) =>
    map.terrain.filter((f) => kinds.includes(f.kind)) as TerrainFeature[];
  const named = (ids: readonly string[] = []) =>
    map.terrain.filter((f) => ids.includes(f.id)).map((f) => f.d);

  /** Coverage of filled outlines or of lines of a given width. */
  function mask(paths: readonly string[], line = 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = ctx.strokeStyle = 'white';
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    for (const d of paths) {
      if (line) ctx.stroke(new Path2D(d));
      else ctx.fill(new Path2D(d), 'evenodd');
    }
    const { data } = ctx.getImageData(0, 0, width, height);
    return Uint8Array.from({ length: width * height }, (_, i) => (data[i * 4] > 127 ? 1 : 0));
  }
  /** Distance to the nearest point outside of the mask, in units of the plan. */
  function depth(inside: Uint8Array, edge = false) {
    const far = new Float32Array(width * height);
    for (let i = 0; i < far.length; i++) far[i] = inside[i] ? 1e6 : 0;
    const relax = (i: number, x: number, y: number, dx: number, dy: number, cost: number) => {
      if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) {
        if (edge) far[i] = Math.min(far[i], cost);
        return;
      }
      far[i] = Math.min(far[i], far[i + dx + dy * width] + cost);
    };
    const near = [
      [-1, 0, 1],
      [0, -1, 1],
      [-1, -1, 1.414],
      [1, -1, 1.414],
      [2, -1, 2.236],
      [-2, -1, 2.236],
      [1, -2, 2.236],
      [-1, -2, 2.236],
    ];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        for (const [dx, dy, cost] of near) relax(y * width + x, x, y, dx, dy, cost);
    for (let y = height - 1; y >= 0; y--)
      for (let x = width - 1; x >= 0; x--)
        for (const [dx, dy, cost] of near) relax(y * width + x, x, y, -dx, -dy, cost);
    for (let i = 0; i < far.length; i++) far[i] /= K;
    return far;
  }
  const flip = (inside: Uint8Array) => inside.map((v) => 1 - v);
  function channel(paths: readonly string[], reach: number) {
    const course = mask(paths, 1);
    if (!paths.length) return course;
    const away = depth(flip(course));
    return course.map((_, i) => {
      const wander = rough((i % width) / K / 24, Math.floor(i / width) / K / 24, 3) - 0.5;
      return away[i] < reach * (1 + 1.1 * wander) ? 1 : 0;
    });
  }

  const downs = land.downs ?? [];
  const lakes = land.lakes ?? [];
  const steep = depth(
    mask([
      ...byKind('hill')
        .filter((f) => !downs.includes(f.id))
        .map((f) => f.d),
      ...(CRAGS[slug] ?? []),
    ]),
  );
  const gentle = depth(mask(named(downs)));
  const rivers = byKind('river').map((f) => f.d);
  // Banks wander, so a river is wider here and narrower there.
  const water = channel(rivers, 6.2);
  const brook = channel(land.brooks ?? [], 2.2);
  const lake = mask(named(lakes));
  for (let i = 0; i < water.length; i++) water[i] |= brook[i] | lake[i];
  const waterDepth = depth(water);
  const shore = depth(flip(water));
  const marsh = depth(
    mask(
      byKind('marsh')
        .filter((f) => !lakes.includes(f.id))
        .map((f) => f.d),
    ),
  );
  const wood = depth(mask(byKind('forest').map((f) => f.d)));
  const fields = land.fields ? depth(mask([land.fields])) : undefined;
  const road = land.roads ? depth(flip(mask(land.roads, 2.4))) : undefined;
  const flame = land.fire ? depth(flip(mask(land.fire, 3))) : undefined;
  const bank = land.banks ? depth(flip(mask(land.banks, 1))) : undefined;

  const heights = new Float32Array(width * height);
  for (let i = 0; i < heights.length; i++) {
    const x = (i % width) / K;
    const y = Math.floor(i / width) / K;
    const swell = 7 * rough(x / 90, y / 90, 4) + 0.9 * rough(x / 11, y / 11, 3);
    const rise = steep[i] + 9 * (rough(x / 26, y / 26, 3) - 0.5) * step(0, 8, steep[i]);
    const crest = 0.8 * step(0, 46, rise) + 0.5 * clamp(rise / 130);
    const slope = step(
      0,
      40,
      gentle[i] + 9 * (rough(x / 30, y / 30, 3) - 0.5) * step(0, 6, gentle[i]),
    );
    let h =
      swell +
      crest * (16 + 60 * crags(x / 70, y / 70)) +
      slope * (20 + 7 * rough(x / 30, y / 30, 3));
    h -= 5 * (1 - step(0, 14, shore[i]));
    if (marsh[i]) h = swell * 0.2;
    if (bank) h += 7 * Math.exp(-((bank[i] / 5) ** 2)) - 3 * Math.exp(-(((bank[i] - 9) / 4) ** 2));
    heights[i] = h;
  }

  const [dark, middle, light] = GROUND[land.ground];
  const image = ctx.createImageData(width, height);
  const at = (x: number, y: number) =>
    heights[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];
  for (let i = 0; i < heights.length; i++) {
    const px = i % width;
    const py = Math.floor(i / width);
    const x = px / K;
    const y = py / K;
    const broad = rough(x / 70 + 40, y / 70, 4);
    const fine = rough(x / 6, y / 6 + 90, 3);
    const grain = lattice(px + 911, py + 77);
    const dx = (at(px + 1, py) - at(px - 1, py)) * 0.62;
    const dy = (at(px, py + 1) - at(px, py - 1)) * 0.62;
    const tilt = Math.hypot(dx, dy);
    // Light comes from the north-west, as on engraved maps.
    const lit = (0.52 * dx + 0.6 * dy + 0.78) / Math.hypot(dx, dy, 1);
    const patch = clamp(0.62 * broad + 0.55 * fine - 0.08);
    let tone = patch < 0.5 ? mix(dark, middle, patch * 2) : mix(middle, light, patch * 2 - 1);

    if (fields && fields[i] > 0) {
      // Strips of plough, corn and meadow between hedges.
      const u = 0.94 * x + 0.34 * y + 9 * (rough(x / 60, y / 60, 2) - 0.5);
      const v = -0.34 * x + 0.94 * y + 9 * (rough(x / 60 + 9, y / 60, 2) - 0.5);
      const row = Math.floor(v / 19);
      const col = Math.floor((u + 17 * lattice(row, 5)) / 31);
      const kind = lattice(col, row + 300);
      const crop: Tone =
        kind < 0.3
          ? [168, 146, 78]
          : kind < 0.55
            ? [118, 124, 56]
            : kind < 0.75
              ? [124, 96, 64]
              : [92, 110, 50];
      const line = 0.93 + 0.1 * Math.sin((kind < 0.5 ? u : v) * 3.4);
      const fu = (u + 17 * lattice(row, 5)) / 31 - col;
      const fv = v / 19 - row;
      const hedge = Math.min(fu * 31, (1 - fu) * 31, fv * 19, (1 - fv) * 19) < 0.9 ? 0.55 : 1;
      const share = step(0, 7, fields[i] + 8 * (fine - 0.5)) * (kind > 0.93 ? 0.2 : 0.8);
      tone = mix(tone, crop.map((c) => c * line * hedge) as unknown as Tone, share);
    }
    let burnt = 0;
    for (const [cx, cy, reach] of land.scorched ?? [])
      burnt = Math.max(
        burnt,
        1 - step(0.45, 1.05, Math.hypot(x - cx, y - cy) / reach + 0.7 * (broad - 0.5)),
      );
    if (flame) burnt = Math.max(burnt, 1 - step(3, 26, flame[i] + 14 * (fine - 0.5)));
    if (burnt) tone = mix(tone, mix(BURNT[0], BURNT[1], patch), 0.86 * burnt);

    const bare = Math.max(
      step(6, 26, steep[i] + 14 * (fine - 0.5)),
      step(0.9, 1.7, tilt + 0.4 * (fine - 0.5)),
    );
    const stone = mix(ROCK[0], ROCK[1], clamp(0.25 + 0.75 * fine));
    tone = mix(tone, land.ground === 'ash' ? mix(stone, BURNT[1], 0.55) : stone, bare * 0.92);
    const snow = land.snow ?? 0;
    const white = Math.max(
      snow ? step(76 - 34 * snow, 88 - 34 * snow, heights[i] + 10 * (fine - 0.5) - 7 * tilt) : 0,
      (land.drifts ?? 0) *
        step(0.42, 0.6, broad + 0.2 * (fine - 0.5)) *
        (1 - step(0.5, 1.1, tilt)) *
        1.7,
    );
    tone = mix(tone, [226, 230, 236], clamp(white) * 0.92);

    if (marsh[i] > 0) {
      const pool = step(0.5, 0.58, rough(x / 13, y / 9, 4)) * step(0, 6, marsh[i]);
      const reed = mix([92, 96, 52], [134, 126, 74], fine);
      tone = mix(tone, reed, step(0, 9, marsh[i] + 6 * (fine - 0.5)) * 0.85);
      tone = mix(tone, mix([44, 62, 62], [82, 104, 100], fine), pool * 0.94);
    }
    if (road && !water[i]) {
      const track = 1 - step(0.2, 1.7, road[i] + 0.8 * (fine - 0.5));
      tone = mix(tone, mix([150, 128, 92], [184, 162, 122], fine), track * 0.85 * (1 - 0.5 * bare));
    }
    let shade = 0.42 + 0.78 * Math.max(0, lit);
    if (!water[i] && shore[i] < 9) {
      tone = mix(
        tone,
        mix([70, 76, 44], [150, 138, 100], step(3.2, 0.4, shore[i] + 2 * (fine - 0.5))),
        0.7 * (1 - step(1, 8, shore[i])),
      );
    }
    if (water[i]) {
      const deep = step(0, lake[i] ? 26 : 5.5, waterDepth[i] + 1.4 * (fine - 0.5));
      const ripple = rough(x / 3.2, y / 1.7, 2);
      tone = mix(
        mix([112, 128, 112], [74, 104, 108], step(0, 1.6, waterDepth[i])),
        [38, 66, 80],
        deep,
      );
      if (land.ground === 'ash') tone = mix(tone, [48, 50, 48], 0.5);
      tone = mix(tone, [168, 190, 196], 0.32 * step(0.6, 0.86, ripple));
      shade = 1;
    }
    if (flame) {
      const heat = 1 - step(0, 2.4, flame[i] + 2.2 * (fine - 0.5));
      const glow = Math.exp(-flame[i] / 11);
      tone = mix(
        mix(tone, [206, 74, 22], 0.62 * glow),
        mix([232, 96, 22], [255, 214, 116], step(0.4, 0.75, fine)),
        heat,
      );
      shade = shade + (1 - shade) * heat;
    }
    const speck = 0.95 + 0.1 * grain;
    for (let c = 0; c < 3; c++) image.data[4 * i + c] = tone[c] * shade * speck;
    image.data[4 * i + 3] = 255;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(image, 0, 0);
  ctx.setTransform(K, 0, 0, K, 0, 0);

  const random = (() => {
    let seed = 7;
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  })();
  const spot = (x: number, y: number) =>
    Math.min(height - 1, Math.floor(y * K)) * width + Math.min(width - 1, Math.floor(x * K));

  // Trees stand from north to south, so that nearer crowns cover those behind.
  const trees: [x: number, y: number, r: number][] = [];
  const share = land.trees ?? 0;
  for (let n = 0; n < 26000; n++) {
    const x = random() * map.width;
    const y = random() * map.height;
    const i = spot(x, y);
    const near =
      water[i] || shore[i] < 2 || steep[i] > 9 || marsh[i] > 5 || (road && road[i] < 2.5);
    const grown = wood[i] > 0 && wood[i] > 15 * rough(x / 17, y / 17, 2) - 3 + 7 * random() ** 3;
    const loose =
      random() <
      share *
        step(0.5, 0.68, rough(x / 46, y / 46 + 20, 3)) *
        0.55 *
        (gentle[i] ? 0.3 : 1) *
        (fields?.[i] ? 0.12 : 1);
    if (!near && (grown || loose)) trees.push([x, y, 1.7 + 1.9 * random() * (grown ? 1.25 : 1)]);
  }
  trees.sort((a, b) => a[1] - b[1]);
  const wintry = (land.drifts ?? 0) > 0;
  for (const [x, y, r] of trees) {
    ctx.fillStyle = 'rgba(18,20,10,.42)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.7, y + r * 0.6, r * 1.15, r * 0.85, 0.6, 0, 7);
    ctx.fill();
    const g = 0.75 + 0.5 * random();
    const leaf = wintry ? [62, 70, 52] : land.ground === 'ash' ? [70, 62, 48] : [58, 80, 34];
    for (const [ox, oy, size, gain] of [
      [0, 0, 1, 0.62],
      [-0.16, -0.2, 0.78, 0.92],
      [-0.32, -0.38, 0.4, 1.3],
    ]) {
      ctx.fillStyle = `rgb(${leaf.map((c) => Math.round(c * g * gain)).join()})`;
      ctx.beginPath();
      ctx.ellipse(
        x + ox * r,
        y + oy * r,
        r * size,
        r * size * (0.86 + 0.2 * random()),
        random() * 3,
        0,
        7,
      );
      ctx.fill();
    }
  }

  // Houses follow lanes that turn with the town.
  for (const [ids, broken] of [
    [land.houses, false],
    [land.ruins, true],
  ] as const) {
    if (!ids) continue;
    const town = depth(mask2(named(ids)));
    for (let row = 0; row < map.height / 9; row++)
      for (let col = 0; col < map.width / 10; col++) {
        const x = col * 10 + (row % 2) * 5 + 3 * (random() - 0.5) + 4;
        const y = row * 9 + 3 * (random() - 0.5) + 4;
        const i = spot(Math.min(x, map.width - 1), Math.min(y, map.height - 1));
        const chosen = random();
        if (town[i] < 7 || (road && road[i] < 4.5) || chosen < (broken ? 0.45 : 0.1)) continue;
        house(x, y, 3 + 1.6 * random(), 2.4 + 0.8 * random(), (random() - 0.5) * 0.9, broken);
      }
  }
  /** Coverage without losing the picture drawn so far. */
  function mask2(paths: readonly string[]) {
    const kept = ctx.getImageData(0, 0, width, height);
    const inside = mask(paths);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(kept, 0, 0);
    ctx.setTransform(K, 0, 0, K, 0, 0);
    return inside;
  }
  function house(x: number, y: number, a: number, b: number, turn: number, broken: boolean) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(20,16,10,.45)';
    ctx.fillRect(-a + 1.4, -b + 1.6, 2 * a, 2 * b);
    ctx.rotate(turn);
    const pale = slug === 'fall-of-gondolin' || slug === 'pelennor';
    const tones = broken
      ? ['#6d6458', '#4a443c']
      : pale
        ? ['#d9d2c0', '#a29a88']
        : ['#a5603f', '#74402c'];
    ctx.fillStyle = tones[0];
    ctx.fillRect(-a, -b, 2 * a, b);
    ctx.fillStyle = tones[1];
    ctx.fillRect(-a, 0, 2 * a, b);
    if (broken) {
      ctx.fillStyle = '#2f2b26';
      ctx.fillRect(-a + 0.9, -b + 0.9, 2 * a - 1.8, 2 * b - 1.8);
    }
    ctx.restore();
  }

  // Walls with a walk on top and towers at even steps.
  const stone =
    land.ground === 'ash' ? ['#26221f', '#5a5049', '#7c7064'] : ['#4b443a', '#a89c86', '#d8cdb6'];
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  // Only a path within the page knows its bounds.
  document.body
    .appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
    .append(node);
  const wall = (d: string, thick: number, towers: number) => {
    const path = new Path2D(d);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(2.2, 2.6);
    ctx.strokeStyle = 'rgba(16,14,8,.42)';
    ctx.lineWidth = thick + 1;
    ctx.stroke(path);
    ctx.restore();
    for (const [tone, wide] of [
      [stone[0], thick + 1],
      [stone[1], thick],
      [stone[2], thick * 0.36],
    ] as const) {
      ctx.strokeStyle = tone;
      ctx.lineWidth = wide;
      ctx.stroke(path);
    }
    // A path of several pieces would lead towers across the gaps between them.
    for (const piece of d.split(/(?=M)/)) {
      node.setAttribute('d', piece);
      const long = node.getTotalLength();
      const count = Math.max(1, Math.round(long / towers));
      for (let n = 0; n <= count; n++) {
        const { x, y } = node.getPointAtLength((long * n) / count);
        tower(x, y, thick * 0.95);
      }
    }
  };
  function tower(x: number, y: number, r: number) {
    for (const [ox, oy, size, tone] of [
      [1.8, 2.2, 1.12, 'rgba(16,14,8,.42)'],
      [0, 0, 1.12, stone[0]],
      [0, 0, 1, stone[1]],
      [-0.12 * r, -0.12 * r, 0.62, stone[2]],
    ] as const) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r * size, 0, 7);
      ctx.fill();
    }
  }
  for (const f of byKind('wall')) {
    const rammas = f.id === 'rammas';
    wall(f.d, rammas ? 4 : 6, rammas ? 58 : 44);
  }
  for (const f of byKind('gate')) {
    // Fords, passes and havens are no works of stone.
    if (['ford', 'pass', 'haven'].includes(f.id)) continue;
    keep(f.d);
  }
  for (const d of land.keeps ?? []) keep(d);
  /** A block of stone seen from above: a parapet, a sunken roof and a tower on every corner. */
  function keep(d: string) {
    const path = new Path2D(d);
    node.setAttribute('d', d);
    const { x, y, width: wide, height: high } = node.getBBox();
    const small = Math.min(wide, high);
    const scaled = (size: number, tone: string) => {
      ctx.save();
      ctx.translate(x + wide / 2, y + high / 2);
      ctx.scale(size, size);
      ctx.translate(-x - wide / 2, -y - high / 2);
      ctx.fillStyle = tone;
      ctx.fill(path);
      ctx.restore();
    };
    ctx.save();
    ctx.translate(3, 3.8);
    ctx.fillStyle = 'rgba(16,14,8,.5)';
    ctx.fill(path);
    ctx.restore();
    scaled(1, stone[0]);
    scaled(0.96, stone[2]);
    scaled(0.86, stone[1]);
    if (small > 40) {
      // A court with an inner tower.
      scaled(0.72, stone[0]);
      scaled(0.69, land.ground === 'ash' ? '#4a423c' : '#8f8468');
      for (const [ox, oy, size, tone] of [
        [3, 3.6, 0.2, 'rgba(16,14,8,.5)'],
        [0, 0, 0.2, stone[0]],
        [0, 0, 0.18, stone[1]],
        [-1, -1.2, 0.11, stone[2]],
      ] as const) {
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.arc(x + wide * 0.45 + ox, y + high * 0.5 + oy, small * size, 0, 7);
        ctx.fill();
      }
    }
    for (const [, px, py] of d.matchAll(/([\d.]+) ([\d.]+)(?= |$)/g))
      if (small > 24 && /^M[^HV]+Z$/.test(d)) tower(+px, +py, small > 40 ? 6 : 3.6);
  }
  return canvas.toDataURL('image/webp', 0.76);
}
Object.assign(window, { paint, slugs: Object.keys(LANDS) });
