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

/** The falling island can temporarily shelter a lee valley from the westward-facing
 * incoming bore. A running high-ground envelope loses height with distance,
 * standing in for lateral bypass/diffraction. It is not a fluid simulation;
 * all distances and slopes belong to the local artistic reconstruction.
 */
const LEE_DECAY = 0.28;
export function createBathymetry(
  compact: boolean,
  height: (x: number, z: number) => number,
  traceRidges = false,
) {
  const side = compact ? 128 : 256;
  const step = SPAN / side;
  const raw = new Float32Array(side * side);
  const bytes = new Uint8Array(raw.length * 4);
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++)
      raw[row * side + col] = height(MIN + (col + 0.5) * step, MIN + (row + 0.5) * step);
  const sample = (col: number, row: number) =>
    raw[Math.max(0, Math.min(side - 1, row)) * side + Math.max(0, Math.min(side - 1, col))];
  const encodeHeight = (n: number) => Math.round(clamp((n + 85) / 260) * 255);
  const slope = (n: number) => Math.round(clamp(0.5 + n / 4) * 255);
  for (let row = 0; row < side; row++) {
    let upstream = -85;
    for (let col = 0; col < side; col++) {
      const i = (row * side + col) * 4;
      const ground = sample(col, row);
      bytes[i] = encodeHeight(ground);
      bytes[i + 1] = slope((sample(col + 1, row) - sample(col - 1, row)) / (2 * step));
      bytes[i + 2] = slope((sample(col, row + 1) - sample(col, row - 1)) / (2 * step));
      // Alpha was unused. Existing rising-island stage keeps its old bytes,
      // while the downfall reads the directional upstream envelope.
      if (traceRidges) upstream = Math.max(ground, upstream - LEE_DECAY * step);
      bytes[i + 3] = traceRidges ? encodeHeight(upstream) : 255;
    }
  }
  const texture = new DataTexture(bytes, side, side, RGBAFormat, UnsignedByteType);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;

  // Vessel and spray positioning sample the exact quantised bilinear raster
  // read by the vertex shader, rather than a different idealised shoreline.
  const texel = (col: number, row: number, channel: number) =>
    bytes[
      (Math.max(0, Math.min(side - 1, row)) * side + Math.max(0, Math.min(side - 1, col))) * 4 +
        channel
    ];
  function sampleHeight(x: number, z: number, channel: number) {
    const u = ((x - MIN) / SPAN) * side - 0.5;
    const v = ((z - MIN) / SPAN) * side - 0.5;
    const col = Math.floor(u);
    const row = Math.floor(v);
    const a = u - col;
    const b = v - row;
    const lerp = (x0: number, x1: number, t: number) => x0 + (x1 - x0) * t;
    return (
      (lerp(
        lerp(texel(col, row, channel), texel(col + 1, row, channel), a),
        lerp(texel(col, row + 1, channel), texel(col + 1, row + 1, channel), a),
        b,
      ) /
        255) *
        260 -
      85
    );
  }
  function liveHeight(x: number, z: number, offset: number, abyss: number, channel: number) {
    const within = 1 - smooth(720, 800, Math.max(Math.abs(x), Math.abs(z)));
    return abyss + (sampleHeight(x, z, channel) + offset - abyss) * within;
  }
  return {
    texture,
    heightAt(x: number, z: number) {
      return sampleHeight(x, z, 0);
    },
    groundAt(x: number, z: number, offset: number, abyss = -180) {
      return liveHeight(x, z, offset, abyss, 0);
    },
    upstreamAt(x: number, z: number, offset: number, abyss = -180) {
      return liveHeight(x, z, offset, abyss, traceRidges ? 3 : 0);
    },
  };
}

/** Only a higher, emergent upstream ridge can shelter the water behind it.
 * As the island sinks this effect dies naturally, restoring open ocean. */
export function ridgeShelter(ground: number, upstream: number) {
  return smooth(22, 70, upstream) * smooth(5, 40, upstream - ground);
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

// Downfall vertex only; the rising island and ocean fragments do not compile unused shelter helpers.
export const ridgeBathymetryGLSL = /* glsl */ `
  vec4 bedWithRidge(vec2 p,float offset,float abyss){
    float inside=1.-smoothstep(720.,800.,max(abs(p.x),abs(p.y)));
    vec4 bed=texture2D(shoreMap,clamp((p+800.)/1600.,0.,1.));
    return vec4(mix(abyss,bed.r*260.-85.+offset,inside),(bed.gb-.5)*4.*inside,
      mix(abyss,bed.a*260.-85.+offset,inside));
  }
  float ridgeShelter(float ground,float upstream){
    return smoothstep(22.,70.,upstream)*smoothstep(5.,40.,upstream-ground);
  }
  vec2 ridgeShelterSlope(vec2 p,vec4 bed,float offset) {
    // The same quantised, bilinear ridge map as the CPU. Two extra taps
    // only for partially sheltered vertices (the two flat endpoints have zero slope).
    float cell=1600./float(textureSize(shoreMap,0).x);
    float bX=bedWithRidge(p+vec2(cell,0.),offset,-180.).w;
    float bZ=bedWithRidge(p+vec2(0.,cell),offset,-180.).w;
    vec2 ridgeGradient=(vec2(bX,bZ)-bed.w)/cell;
    float gap=bed.w-bed.x;
    return ridgeGradient*slopeEase(22.,70.,bed.w)*smoothstep(5.,40.,gap)+
      (ridgeGradient-bed.yz)*smoothstep(22.,70.,bed.w)*slopeEase(5.,40.,gap);
  }
`;
