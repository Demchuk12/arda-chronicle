// RG stores broadleaf light and density threshold, BA stores the conifer pair.
// Thresholds belong to trees, so a thinning stand leaves distinct silhouettes.
export const canopySize = 512;
export function canopyLight() {
  const size = canopySize;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 4812;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const index = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);

  function stand(channel: number, conifer: boolean) {
    const height = new Float32Array(size * size);
    const count = conifer ? 9800 : 5600;
    for (let i = 0; i < count; i++) {
      const x = Math.floor(random() * size);
      const y = Math.floor(random() * size);
      const radius = conifer ? 2 + random() * 3 : 3 + random() * 4;
      const peak = radius * ((conifer ? 1.3 : 0.65) + 0.5 * random());
      const rank = 24 + Math.floor(202 * random());
      const angle = random() * Math.PI * 2;
      const a = Math.cos(angle) / radius;
      const b = Math.sin(angle) / radius;
      const extent = Math.ceil(radius * 1.2);
      for (let dy = -extent; dy <= extent; dy++) {
        for (let dx = -extent; dx <= extent; dx++) {
          const u = dx * a + dy * b;
          const v = dy * a - dx * b;
          // Taper spruce tips and break up deciduous crowns into lobes.
          const r = conifer
            ? Math.max(Math.abs(u), Math.abs(v), 0.78 * (Math.abs(u) + Math.abs(v)))
            : u * u + v * v + 0.22 * u * (u * u - 3 * v * v);
          if (r >= 1) continue;
          const cell = index(x + dx, y + dy);
          const top = peak * (conifer ? 1 - r : Math.sqrt(1 - r));
          if (top <= height[cell]) continue;
          height[cell] = top;
          pixels[4 * cell + channel + 1] = rank;
        }
      }
    }
    for (let i = 0; i < height.length; i++) {
      const x = i % size;
      const y = Math.floor(i / size);
      const slope = height[index(x + 1, y + 1)] - height[index(x - 1, y - 1)];
      const shadow = Math.max(0, height[index(x - 3, y - 3)] - height[i]);
      pixels[4 * i + channel] = Math.min(
        255,
        Math.max(0, 98 + 11 * height[i] + 23 * slope - 13 * shadow),
      );
    }
  }
  stand(0, false);
  stand(2, true);
  return pixels;
}
