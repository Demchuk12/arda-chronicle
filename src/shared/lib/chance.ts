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
