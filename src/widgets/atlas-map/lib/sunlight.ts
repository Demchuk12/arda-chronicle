// The map is lit from the west-northwest, as in the diffuse term of landscape.ts.
const RISE = 1.5;
const WEST = 0.667;

/**
 * Cast shadows and valley shade for one elevation field, two bytes per cell:
 * red is direct sun, green is height relative to the surroundings (128 on level ground).
 */
export function bakeLight(surface: Float32Array, width: number, height: number, scale: number) {
  const light = new Uint8Array(width * height * 2);
  const drop = (RISE * Math.hypot(1, WEST)) / scale;
  const penumbra = 3 + 2 / scale;
  // Carry the edge of the shadow down the light, blending two upwind cells.
  const shade = new Float32Array(width * height);
  for (let y = 1; y < height; y++) {
    for (let x = 1; x < width; x++) {
      const i = y * width + x;
      const near = i - 1;
      const far = near - width;
      const edge =
        Math.max(shade[near], surface[near]) * (1 - WEST) +
        Math.max(shade[far], surface[far]) * WEST -
        drop;
      shade[i] = Math.max(0, edge);
      const depth = Math.min(1, Math.max(0, (shade[i] - surface[i]) / penumbra));
      light[2 * i] = 255 * (1 - depth);
    }
  }
  for (let x = 0; x < width; x++) light[2 * x] = 255;
  for (let y = 0; y < height; y++) light[2 * y * width] = 255;
  const near = blur(surface, width, height, Math.max(1, Math.round(5 * scale)));
  const wide = blur(near, width, height, Math.max(1, Math.round(15 * scale)));
  for (let i = 0; i < surface.length; i++) {
    const rise = 0.6 * (surface[i] - near[i]) + 0.7 * (surface[i] - wide[i]);
    light[2 * i + 1] = Math.min(255, Math.max(0, 128 + 6 * rise));
  }
  return light;
}

function blur(source: Float32Array, width: number, height: number, radius: number) {
  const result = new Float32Array(source);
  const line = new Float32Array(Math.max(width, height));
  const pass = (lines: number, length: number, step: number, stride: number) => {
    for (let n = 0; n < lines; n++) {
      const start = n * stride;
      for (let k = 0; k < length; k++) line[k] = result[start + k * step];
      let sum = 0;
      for (let k = 0; k < Math.min(radius, length); k++) sum += line[k];
      for (let k = 0; k < length; k++) {
        if (k + radius < length) sum += line[k + radius];
        if (k > radius) sum -= line[k - radius - 1];
        const count = Math.min(length - 1, k + radius) - Math.max(0, k - radius) + 1;
        result[start + k * step] = sum / count;
      }
    }
  };
  pass(height, width, 1, width);
  pass(width, height, width, 1);
  return result;
}
