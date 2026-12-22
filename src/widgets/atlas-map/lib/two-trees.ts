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

export interface TreeShape {
  wood: BufferGeometry;
  /** Points of the crown in units of the tree height: x, up, depth. */
  leaves: number[];
}

/** A tree of unit height grown from one trunk, forking until the twigs carry leaves. */
export function growTree(seed: number, leafCount: number): TreeShape {
  const random = chance(seed);
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const tips: number[][] = [];
  const sides = 6;

  function limb(from: number[], heading: number[], length: number, girth: number, depth: number) {
    const steps = depth === 0 ? 4 : 2;
    const taper = depth === 0 ? 0.55 : 0.6;
    let at = from;
    let way = heading;
    for (let step = 0; step <= steps; step++) {
      const width = girth * (1 - (1 - taper) * (step / steps)) * (depth || step ? 1 : 1.7);
      const flat = Math.hypot(way[0], way[2]) || 1;
      const across = [way[2] / flat, 0, -way[0] / flat];
      const over = [
        way[1] * across[2] - way[2] * across[1],
        way[2] * across[0] - way[0] * across[2],
        way[0] * across[1] - way[1] * across[0],
      ];
      const base = positions.length / 3;
      for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const normal = across.map((v, k) => v * Math.cos(angle) + over[k] * Math.sin(angle));
        normals.push(...normal);
        positions.push(...at.map((v, k) => v + normal[k] * width));
        if (step) {
          const next = (i + 1) % sides;
          const below = base - sides;
          index.push(below + i, base + i, below + next, below + next, base + i, base + next);
        }
      }
      if (step === steps) break;
      at = at.map((v, k) => v + (way[k] * length) / steps);
      const bent = way.map((v, k) => v + (random() - 0.5) * 0.24 + (k === 1 ? 0.05 : 0));
      const size = Math.hypot(...bent);
      way = bent.map((v) => v / size);
    }
    if (depth === 3) {
      tips.push(at);
      return;
    }
    if (depth) tips.push(at);
    const forks = depth === 0 ? 6 : 3;
    const turn = random() * 6.28;
    for (let i = 0; i < forks; i++) {
      const angle = turn + (i / forks) * Math.PI * 2 + (random() - 0.5) * 0.7;
      const spread = depth === 0 ? 0.75 + 0.5 * random() : 0.6;
      const raw = way.map(
        (v, k) => v * 0.8 + spread * (k === 0 ? Math.cos(angle) : k === 2 ? Math.sin(angle) : 0.12),
      );
      const size = Math.hypot(...raw);
      limb(
        at,
        raw.map((v) => v / size),
        length * (0.52 + random() * 0.2),
        girth * 0.42,
        depth + 1,
      );
    }
  }
  limb([0, 0, 0], [0.02, 1, 0.01], 0.4, 0.034, 0);

  const wood = new BufferGeometry();
  wood.setAttribute('position', new Float32BufferAttribute(positions, 3));
  wood.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  wood.setIndex(index);
  const leaves: number[] = [];
  for (let i = 0; i < leafCount; i++) {
    const tip = tips[Math.floor(random() * tips.length)];
    leaves.push(...tip.map((v) => v + (random() - 0.5) * 0.13));
  }
  return { wood, leaves };
}
