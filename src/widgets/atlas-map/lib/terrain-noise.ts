export const terrainNoiseSize = 512;

/** Deterministic periodic detail channels; green is exactly red sampled with transposed axes. */
export function terrainNoise(): Uint8Array {
  const side = terrainNoiseSize;
  const data = new Uint8Array(side * side * 4);
  let seed = 1349;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const grid = Float32Array.from({ length: side * side }, random);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t);
  function noise(x: number, y: number, size: number) {
    const col = Math.floor(x),
      row = Math.floor(y);
    const sample = (i: number, j: number) => grid[(j % size) * side + (i % size)];
    return mix(
      mix(sample(col, row), sample(col + 1, row), x - col),
      mix(sample(col, row + 1), sample(col + 1, row + 1), x - col),
      y - row,
    );
  }
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const i = 4 * (y * side + x);
      let a = 0,
        ridge = 0;
      for (let octave = 0; octave < 7; octave++) {
        const size = 8 << octave;
        const weight = 0.43 * Math.pow(0.58, octave);
        const v = noise((x * size) / side, (y * size) / side, size);
        a += v * weight;
        ridge += (1 - Math.abs(2 * v - 1)) * weight;
      }
      data[i] = 255 * a;
      data[i + 2] = 255 * ridge;
      data[i + 3] = 255 * random();
    }
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) data[4 * (y * side + x) + 1] = data[4 * (x * side + y)];
  return data;
}
