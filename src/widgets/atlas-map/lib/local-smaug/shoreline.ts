function lattice(x: number, z: number) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
export function noise(x: number, z: number, scale: number) {
  x /= scale;
  z /= scale;
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  const lerp = (x: number, y: number, t: number) => x + (y - x) * t;
  return lerp(
    lerp(lattice(i, j), lattice(i + 1, j), a),
    lerp(lattice(i, j + 1), lattice(i + 1, j + 1), a),
    b,
  );
}
/** Rocky cape north-west of the old town shields the bay from the current.
 * Exact contours are interpretive, but the bridge lands on the western shore. */
export function shoreline(z: number) {
  const cape = 48 * Math.exp(-Math.pow((z + 166) / 39, 2));
  return (
    -267 +
    15 * Math.exp(-Math.pow(z / 35, 2)) +
    27 * (noise(900, z, 120) - 0.5) +
    15 * (noise(91, z, 44) - 0.5) +
    7 * (noise(19, z, 16) - 0.5) +
    cape
  );
}
