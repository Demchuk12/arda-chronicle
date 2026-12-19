// A seamless height field of overlapping domes, lit from the northwest.
// Generate once so zooming never changes the pattern or adds per-tree geometry.
export const canopySize = 512;
export function canopyLight() {
  const size = canopySize;
  let seed = 4812;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const index = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);
  const height = new Float32Array(size * size);
  for (let i = 0; i < 6200; i++) {
    const x = Math.floor(random() * size);
    const y = Math.floor(random() * size);
    const radius = 2 + random() * 5;
    const peak = radius * (0.65 + 0.5 * random());
    for (let dy = -7; dy <= 7; dy++) {
      for (let dx = -7; dx <= 7; dx++) {
        const r = (dx * dx + dy * dy) / (radius * radius);
        if (r >= 1) continue;
        const cell = index(x + dx, y + dy);
        height[cell] = Math.max(height[cell], peak * Math.sqrt(1 - r));
      }
    }
  }
  return Uint8Array.from(height, (h, i) => {
    const x = i % size;
    const y = Math.floor(i / size);
    const slope = height[index(x + 1, y + 1)] - height[index(x - 1, y - 1)];
    const shadow = Math.max(0, height[index(x - 3, y - 3)] - h);
    return Math.min(255, Math.max(0, 98 + 11 * h + 23 * slope - 13 * shadow));
  });
}
