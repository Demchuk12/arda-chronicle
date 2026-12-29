import { DataTexture, LinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType } from 'three';

/**
 * Height and signed seabed gradient at the same texel centres. The gradient lets
 * the local ocean refract a wave around changing shoals without an extra
 * texture or per-frame CPU geometry upload. All distances are scene units.
 */
const MIN = -800;
const SPAN = 1600;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function createBathymetry(compact: boolean, height: (x: number, z: number) => number) {
  const side = compact ? 128 : 256;
  const step = SPAN / side;
  const raw = new Float32Array(side * side);
  const bytes = new Uint8Array(raw.length * 4);
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++)
      raw[row * side + col] = height(MIN + (col + 0.5) * step, MIN + (row + 0.5) * step);
  const sample = (col: number, row: number) =>
    raw[Math.max(0, Math.min(side - 1, row)) * side + Math.max(0, Math.min(side - 1, col))];
  const slope = (n: number) => Math.round(clamp(0.5 + n / 4) * 255);
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++) {
      const i = (row * side + col) * 4;
      bytes[i] = Math.round(clamp((sample(col, row) + 85) / 260) * 255);
      bytes[i + 1] = slope((sample(col + 1, row) - sample(col - 1, row)) / (2 * step));
      bytes[i + 2] = slope((sample(col, row + 1) - sample(col, row - 1)) / (2 * step));
      bytes[i + 3] = 255;
    }
  const texture = new DataTexture(bytes, side, side, RGBAFormat, UnsignedByteType);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;

  // Vessel and spray positioning sample the exact quantised bilinear raster
  // read by the vertex shader, rather than a different idealised shoreline.
  const texel = (col: number, row: number) =>
    bytes[(Math.max(0, Math.min(side - 1, row)) * side + Math.max(0, Math.min(side - 1, col))) * 4];
  function heightAt(x: number, z: number) {
    const u = ((x - MIN) / SPAN) * side - 0.5;
    const v = ((z - MIN) / SPAN) * side - 0.5;
    const col = Math.floor(u);
    const row = Math.floor(v);
    const a = u - col;
    const b = v - row;
    const lerp = (x0: number, x1: number, t: number) => x0 + (x1 - x0) * t;
    return (
      (lerp(
        lerp(texel(col, row), texel(col + 1, row), a),
        lerp(texel(col, row + 1), texel(col + 1, row + 1), a),
        b,
      ) /
        255) *
        260 -
      85
    );
  }
  return {
    texture,
    heightAt,
    groundAt(x: number, z: number, offset: number, abyss = -180) {
      const within = 1 - smooth(720, 800, Math.max(Math.abs(x), Math.abs(z)));
      return abyss + (heightAt(x, z) + offset - abyss) * within;
    },
  };
}

// Shoaling increases over a shallow shelf, but dies away on dry high ground.
// The wave's propagation is delayed there and energy piles up at the edge.
export function shoalCoupling(ground: number) {
  return smooth(-68, -7, ground) * (1 - smooth(12, 58, ground));
}

// The GLSL expression is used by both the geometry and its foam shading.
export const bathymetryGLSL = /* glsl */ `
  float slopeEase(float a,float b,float x){
    float t=clamp((x-a)/(b-a),0.,1.);
    return 6.*t*(1.-t)/(b-a);
  }
  vec3 bedAt(vec2 p,float offset,float abyss){
    float inside=1.-smoothstep(720.,800.,max(abs(p.x),abs(p.y)));
    vec3 bed=texture2D(shoreMap,clamp((p+800.)/1600.,0.,1.)).rgb;
    return vec3(mix(abyss,bed.r*260.-85.+offset,inside),(bed.gb-.5)*4.*inside);
  }
  float shoalCoupling(float y){
    return smoothstep(-68.,-7.,y)*(1.-smoothstep(12.,58.,y));
  }
  float shoalDerivative(float y){
    return slopeEase(-68.,-7.,y)*(1.-smoothstep(12.,58.,y))-
      smoothstep(-68.,-7.,y)*slopeEase(12.,58.,y);
  }
`;
