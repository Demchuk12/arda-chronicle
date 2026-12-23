import { BufferGeometry, Float32BufferAttribute } from 'three';

/** Repeatable randomness from a seed. */
export function chance(seed: number) {
  let state = seed;
  return () => {
    // Plain congruential steps would line neighbouring seeds up in arcs.
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** East, up, south. */
type Point = [number, number, number];

export interface TreeHabit {
  seed: number;
  /** How far the great limbs lean out of the trunk, 0 for upright and 1 for level. */
  spread: number;
  /** How strongly the outer twigs hang. */
  droop: number;
}

export interface CrownLeaf {
  at: Point;
  /** How much light the place gets, from 0 deep inside to 1 on the lit side. */
  shade: number;
}

export interface TreeShape {
  wood: BufferGeometry;
  leaves: CrownLeaf[];
}

/** Telperion stands taller and closer, Laurelin spreads wide and lets its gold hang down. */
export const TELPERION: TreeHabit = { seed: 4211, spread: 0.62, droop: 0.02 };
export const LAURELIN: TreeHabit = { seed: 5188, spread: 0.78, droop: 0.07 };

const add = (a: Point, b: Point, scale = 1): Point => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
];
const unit = (a: Point): Point => {
  const size = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

interface LimbRank {
  steps: number;
  sides: number;
  /** Width at the tip as a share of the width at the foot. */
  taper: number;
  /** How far the way wanders at every step. */
  wander: number;
  children: number;
  /** Where along the limb the first child starts. */
  from: number;
}
const RANKS: readonly LimbRank[] = [
  { steps: 9, sides: 14, taper: 0.42, wander: 0.07, children: 8, from: 0.5 },
  { steps: 6, sides: 8, taper: 0.34, wander: 0.2, children: 6, from: 0.3 },
  { steps: 4, sides: 5, taper: 0.35, wander: 0.26, children: 4, from: 0.3 },
  { steps: 2, sides: 3, taper: 0.4, wander: 0.24, children: 0, from: 0 },
];

/** A tree of unit height: roots, a fluted trunk, great limbs, boughs and twigs with leaves. */
export function growTree(habit: TreeHabit, leafCount: number): TreeShape {
  const random = chance(habit.seed);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const tips: Point[] = [];

  /** A tapering tube along a path. */
  function tube(path: Point[], widthAt: (t: number, angle: number) => number, sides: number) {
    // Any start will do that does not point along the path.
    let across: Point = Math.abs(path[1][0] - path[0][0]) < 0.02 ? [1, 0, 0] : [0, 0, 1];
    let length = 0;
    for (const [step, at] of path.entries()) {
      const way = unit(
        add(path[Math.min(step + 1, path.length - 1)], path[Math.max(step - 1, 0)], -1),
      );
      // Carry the frame along the path, so that the tube never twists.
      const over = unit(cross(way, across));
      across = cross(over, way);
      if (step) length += Math.hypot(...add(at, path[step - 1], -1));
      const base = positions.length / 3;
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const normal = add(
          [across[0] * Math.cos(angle), across[1] * Math.cos(angle), across[2] * Math.cos(angle)],
          over,
          Math.sin(angle),
        );
        normals.push(...normal);
        positions.push(...add(at, normal, widthAt(step / (path.length - 1), angle)));
        uvs.push(i / sides, length);
        if (step && i < sides) {
          const below = base - sides - 1;
          index.push(below + i, below + i + 1, base + i);
          index.push(below + i + 1, base + i + 1, base + i);
        }
      }
    }
  }

  function limb(from: Point, heading: Point, length: number, girth: number, depth: number) {
    const rank = RANKS[depth];
    const path: Point[] = [from];
    let way = heading;
    for (let step = 0; step < rank.steps; step++) {
      path.push(add(path[step], way, length / rank.steps));
      const wander = () => (random() - 0.5) * rank.wander;
      // Limbs turn up towards the light, the twigs of a hanging tree turn down again.
      const lift = depth === 1 ? 0.1 : depth > 1 ? 0.03 - habit.droop : 0;
      way = unit(add(way, [wander(), wander() + lift, wander()]));
    }
    tube(
      path,
      (t, angle) => {
        const width = girth * (1 - (1 - rank.taper) * t);
        if (depth) return width;
        // The foot swells into the roots, and flutes run up from them.
        const foot = Math.exp(-t * 9);
        return width * (1 + 0.95 * foot + (0.07 + 0.26 * foot) * Math.cos(angle * 6 + t * 3.2));
      },
      rank.sides,
    );
    if (depth > 1) tips.push(path[rank.steps]);
    if (depth === 2) tips.push(path[rank.steps - 1]);
    const turn = random() * 6.28;
    for (let i = 0; i < rank.children; i++) {
      const last = i === rank.children - 1;
      const t = rank.from + ((1 - rank.from) * i) / (rank.children - 1);
      const place = t * rank.steps;
      const step = Math.min(rank.steps - 1, Math.floor(place));
      const start = add(path[step], add(path[step + 1], path[step], -1), place - step);
      const along = unit(add(path[step + 1], path[step], -1));
      // A golden turn keeps neighbours apart.
      const angle = turn + i * 2.4 + (random() - 0.5) * 0.5;
      const lean =
        (depth === 0 ? habit.spread * (1.1 - 0.5 * ((t - 0.5) / 0.5)) : 0.72) * (last ? 0.55 : 1);
      const side = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const out = add(
        [side[0] * Math.cos(angle), side[1] * Math.cos(angle), side[2] * Math.cos(angle)],
        cross(along, side),
        Math.sin(angle),
      );
      const width = girth * (1 - (1 - rank.taper) * t);
      limb(
        start,
        unit(add([along[0] * (1 - lean), along[1] * (1 - lean), along[2] * (1 - lean)], out, lean)),
        depth === 0 ? 0.4 - 0.1 * t + 0.05 * random() : length * (0.4 + 0.16 * random()),
        width * (depth === 0 ? 0.55 : 0.56),
        depth + 1,
      );
    }
  }
  limb([0, -0.01, 0], [0.015, 1, 0.01], 0.56, 0.043, 0);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.4 * random();
    const reach = 0.13 + 0.09 * random();
    const path = [0, 0.3, 0.6, 1].map((t): Point => {
      const bend = angle + 0.9 * t * (random() - 0.5);
      const distance = 0.03 + reach * t;
      return [
        Math.cos(bend) * distance,
        0.062 * (1 - t) ** 2 - 0.008 * t,
        Math.sin(bend) * distance,
      ];
    });
    tube(path, (t) => 0.026 * (1 - 0.86 * Math.sqrt(t)), 7);
  }

  const wood = new BufferGeometry();
  // Grown limbs overshoot a little. The top of the crown stands at one unit.
  const top = Math.max(...tips.map((tip) => tip[1])) + 0.03;
  wood.setAttribute(
    'position',
    new Float32BufferAttribute(
      positions.map((v) => v / top),
      3,
    ),
  );
  wood.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  wood.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  wood.setIndex(index);

  const leaves = Array.from({ length: leafCount }, (_, i): CrownLeaf => {
    const tip = tips[i % tips.length];
    const radius = 0.05 * Math.cbrt(random());
    const angle = random() * 6.283;
    const rise = random() * 2 - 1;
    const flat = Math.sqrt(1 - rise * rise);
    const offset: Point = [
      Math.cos(angle) * flat * radius,
      (rise * 0.7 - habit.droop) * radius,
      Math.sin(angle) * flat * radius,
    ];
    const at = add([tip[0] / top, tip[1] / top, tip[2] / top], offset);
    const out: Point = [at[0] / 0.46, (at[1] - 0.62) / 0.38, at[2] / 0.46];
    const lit = (v: Point) => -0.4 * v[0] + 0.8 * v[1] - 0.2 * v[2];
    const shade = 0.42 + 0.34 * lit(out) + 0.26 * lit(offset) * 20 + 0.16 * (random() - 0.5);
    return { at, shade: Math.min(1, Math.max(0, shade)) };
  });
  return { wood, leaves };
}

/** Side of one of the four pictures. */
const CELL = 256;

/**
 * Four sprays of foliage. Above Telperion: leaves dark over shining silver, and white blossom.
 * Below Laurelin: young green edged with gold, and clusters of golden flowers.
 */
export function paintFoliage() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = CELL * 2;
  const pen = canvas.getContext('2d')!;
  const random = chance(1307);

  function leaf(length: number, width: number, blade: string, rim: string, vein: string) {
    const outline = new Path2D();
    outline.moveTo(0, 0);
    outline.bezierCurveTo(width, -length * 0.25, width * 0.8, -length * 0.75, 0, -length);
    outline.bezierCurveTo(-width * 0.8, -length * 0.75, -width, -length * 0.25, 0, 0);
    pen.fillStyle = blade;
    pen.fill(outline);
    pen.lineWidth = 1.8;
    pen.strokeStyle = rim;
    pen.stroke(outline);
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(0, -length * 0.9);
    pen.lineWidth = 1.1;
    pen.strokeStyle = vein;
    pen.stroke();
  }
  function blossom(size: number, petal: string, shadow: string, heart: string) {
    for (let i = 0; i < 5; i++) {
      pen.rotate((Math.PI * 2) / 5);
      pen.beginPath();
      pen.ellipse(0, -size * 0.55, size * 0.36, size * 0.52, 0, 0, 7);
      pen.fillStyle = i % 2 ? petal : shadow;
      pen.fill();
    }
    pen.beginPath();
    pen.arc(0, 0, size * 0.2, 0, 7);
    pen.fillStyle = heart;
    pen.fill();
  }
  function scatter(column: number, row: number, count: number, reach: number, draw: () => void) {
    for (let i = 0; i < count; i++) {
      // Rim first, so that the middle of a spray lies on top.
      const radius = reach * Math.sqrt(1 - i / count);
      const angle = i * 2.4 + random();
      pen.save();
      pen.translate((column + 0.5) * CELL, (row + 0.5) * CELL);
      pen.rotate(angle);
      pen.translate(0, -radius);
      pen.rotate((random() - 0.5) * 3.6);
      draw();
      pen.restore();
    }
  }
  const pick = (...from: string[]) => from[Math.floor(random() * from.length)];

  scatter(0, 0, 84, 88, () => {
    // Every third leaf shows its silver side.
    if (random() < 0.42) leaf(34, 9, pick('#d3e2e6', '#b9ced6', '#e6f0f2'), '#f4fbff', '#8ea9b2');
    else leaf(34, 9, pick('#3c6157', '#2d4f49', '#4f776b'), '#9dbdb9', '#7fa39d');
  });
  scatter(1, 0, 14, 72, () => leaf(40, 11, pick('#58807a', '#41675f'), '#a9c6c4', '#89aaa6'));
  scatter(1, 0, 52, 94, () => blossom(17, '#ffffff', '#d5e4f2', '#b4c9e6'));
  scatter(0, 1, 84, 88, () =>
    leaf(32, 11, pick('#93a83a', '#7a9430', '#adb845', '#c4b849'), '#ffdf7a', '#e6cb62'),
  );
  // Golden flowers hang in swaying clusters, each like a small glowing horn.
  scatter(1, 1, 10, 60, () => leaf(38, 13, pick('#a3ac3e', '#8b9c35'), '#ffdf7a', '#e6cb62'));
  for (let i = 0; i < 74; i++) {
    const t = i / 74;
    const width = 54 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.8 * t)) + 5;
    pen.save();
    pen.translate((1.5 + ((random() - 0.5) * 2 * width) / CELL) * CELL, (1.17 + 0.7 * t) * CELL);
    pen.rotate(Math.PI + (random() - 0.5) * 0.8);
    leaf(24, 9, pick('#ffc93c', '#ffdb68', '#f5ab26', '#fff0a6'), '#ffedb0', '#e79a1c');
    pen.restore();
  }
  return canvas;
}
