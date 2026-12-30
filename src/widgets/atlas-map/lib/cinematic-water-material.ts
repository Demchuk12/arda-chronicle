import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';

export const WATER_DETAIL_SIZE = 256;
const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(x: number, y: number, salt: number) {
  let n = Math.imul(x + 17, 374761393) ^ Math.imul(y + 29, 668265263) ^ Math.imul(salt, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function byte(v: number) {
  return Math.round(clamp(v) * 255);
}

/**
 * Original, periodic directional wind-wave spectrum. RG stores signed height
 * gradients rather than arbitrary RGB colour noise; B stores warped cellular
 * bubble boundaries and A the foam density within their irregular patches.
 * Integer wavevectors and wrapped feature cells make all four channels tile
 * continuously. No assets fetched, no random frame state or camera anchoring.
 */
export function createWaterDetailPixels(): Uint8Array {
  const size = WATER_DETAIL_SIZE;
  const dx = new Float32Array(size * size);
  const dz = new Float32Array(size * size);
  const modes = [
    [2, 1],
    [3, -1],
    [4, 2],
    [5, -3],
    [7, 1],
    [8, 4],
    [9, -2],
    [11, 5],
    [12, -4],
    [13, 7],
    [15, -5],
    [17, 3],
    [19, -8],
    [2, 5],
    [4, -7],
    [7, 10],
    [13, 13],
    [8, -15],
    [20, 11],
    [24, -6],
    [1, 3],
    [3, 5],
    [5, 11],
    [6, -8],
    [10, 13],
    [11, -16],
    [14, 9],
    [18, -13],
  ] as const;
  for (const [i, [kx, kz]] of modes.entries()) {
    const magnitude = Math.hypot(kx, kz);
    const phase = TAU * hash(kx, kz, 41);
    // The wave's derivative, not its displacement. Smaller, cross-wind
    // ripples have less energy, while retaining a natural directional spread.
    const slope = (0.075 + 0.032 * hash(kx, kz, 43)) * (1 - (0.35 * i) / modes.length);
    const ax = (slope * kx) / magnitude,
      az = (slope * kz) / magnitude;
    const xCos = Float32Array.from({ length: size }, (_, x) => Math.cos((TAU * kx * x) / size));
    const xSin = Float32Array.from({ length: size }, (_, x) => Math.sin((TAU * kx * x) / size));
    for (let z = 0; z < size; z++) {
      const a = (TAU * kz * z) / size + phase;
      const c = Math.cos(a),
        s = Math.sin(a);
      for (let x = 0; x < size; x++) {
        const cos = xCos[x] * c - xSin[x] * s;
        const index = z * size + x;
        dx[index] += cos * ax;
        dz[index] += cos * az;
      }
    }
  }

  const cells = 19;
  const wrap = (v: number) => ((v % cells) + cells) % cells;
  const data = new Uint8Array(size * size * 4);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = z / size;
      // Distort the cellular field without introducing a seam. Unequal
      // bubbles touch, split and merge instead of forming a geometric grid.
      const p =
        cells * u + 0.27 * Math.sin(TAU * (3 * v + u)) + 0.17 * Math.sin(TAU * (5 * u - 2 * v));
      const q =
        cells * v + 0.25 * Math.sin(TAU * (2 * u - 3 * v)) + 0.19 * Math.cos(TAU * (4 * v + u));
      const ix = Math.floor(p),
        iz = Math.floor(q);
      let first = Infinity,
        second = Infinity,
        density = 0.5;
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const cx = ix + k,
            cz = iz + j;
          const wx = wrap(cx),
            wz = wrap(cz);
          const fx = cx + 0.09 + 0.82 * hash(wx, wz, 51);
          const fz = cz + 0.09 + 0.82 * hash(wx, wz, 53);
          const d = (fx - p) ** 2 + (fz - q) ** 2;
          if (d < first) {
            second = first;
            first = d;
            density = hash(wx, wz, 59);
          } else if (d < second) second = d;
        }
      }
      const edge = 1 - smooth(0.025, 0.19, Math.sqrt(second) - Math.sqrt(first));
      const foam = edge * (0.67 + 0.33 * density);
      const grain = 0.25 + 0.48 * density + 0.27 * (1 - smooth(0.17, 0.68, Math.sqrt(first)));
      const i = (z * size + x) * 4;
      data[i] = byte(0.5 + dx[z * size + x] * 0.5);
      data[i + 1] = byte(0.5 + dz[z * size + x] * 0.5);
      data[i + 2] = byte(foam);
      data[i + 3] = byte(grain);
    }
  }
  return data;
}

let cachedPixels: Uint8Array | undefined;
/** Each stage owns/disposes one small GPU texture; the immutable CPU tile is shared. */
export function createCinematicWaterTexture() {
  cachedPixels ??= createWaterDetailPixels();
  const texture = new DataTexture(
    cachedPixels,
    WATER_DETAIL_SIZE,
    WATER_DETAIL_SIZE,
    RGBAFormat,
    UnsignedByteType,
  );
  texture.name = 'Original wind-wave slopes and porous foam';
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Fragment-only material helpers; no change to the authored wave geometry. */
export const cinematicWaterGLSL = /* glsl */ `
  uniform sampler2D waterDetailMap;
  // Approximate distance along a steep wave face rather than stretching
  // projected XZ noise from the crest down a vertical sheet of water.
  vec2 waterFaceUV(vec3 position,vec3 normal){
    vec2 uphill=-normal.xz/max(.01,length(normal.xz));
    return position.xz+uphill*position.y*.68*smoothstep(.08,.55,1.-normal.y);
  }
  vec2 waterWindSlope(vec2 p,float time,float wind,float footprint){
    // Large irregular gusts vary direction and strength; the tile itself
    // must not be visible as a repeated corrugated sheet in a wide shot.
    vec2 gust=texture2D(noiseMap,p*.0017+vec2(time*.002,-time*.001)).rg;
    vec2 warped=p+(gust-.44)*83.;
    mat2 crossing=mat2(.819,-.574,.574,.819);
    vec2 broad=texture2D(waterDetailMap,warped*.0087+vec2(-time*.014,time*.004)).rg*2.-1.;
    vec2 fine=texture2D(waterDetailMap,crossing*warped*.032+vec2(time*.031,-time*.018)).rg*2.-1.;
    // Independent wavelengths and velocities, each mip- and footprint-
    // filtered before the fine ruffles approach pixel size.
    float medium=1.-smoothstep(2.1,14.,footprint);
    float sharp=1.-smoothstep(.55,4.2,footprint);
    float localWind=mix(.53,1.13,smoothstep(.27,.69,gust.y));
    float angle=(gust.x-.44)*1.65;
    mat2 localDirection=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
    vec2 slope=broad*medium*mix(.52,.74,wind)+transpose(crossing)*fine*sharp*mix(.28,.42,wind);
    return localDirection*slope*localWind;
  }
  vec3 waterNormalDetail(vec3 n,vec2 slope){
    vec3 t=normalize(vec3(max(n.y,.015),-n.x,0.));
    vec3 b=normalize(cross(t,n));
    return normalize(n-t*slope.x-b*slope.y);
  }
  // Air-to-water IOR 1.333 gives a normal-incidence reflectance of ~2.04%.
  float waterFresnel(vec3 n,vec3 view){
    return .0204+.9796*pow(1.-clamp(dot(n,view),0.,1.),5.);
  }
  float waterSunSpec(vec3 n,vec3 view,vec3 light,float roughness){
    vec3 h=normalize(view+light);
    float nv=max(.001,dot(n,view)),nl=max(0.,dot(n,light));
    float nh=max(0.,dot(n,h)),vh=clamp(dot(view,h),0.,1.);
    float a=roughness*roughness,a2=a*a;
    float d=nh*nh*(a2-1.)+1.;
    float distribution=a2/max(.00001,3.141593*d*d);
    float k=(roughness+1.)*(roughness+1.)*.125;
    float visibility=(nv/(nv*(1.-k)+k))*(nl/(nl*(1.-k)+k));
    float fresnel=.0204+.9796*pow(1.-vh,5.);
    // Bounded direct microfacet radiance avoids pinprick overexposure.
    return min(1.6,distribution*visibility*fresnel/max(.004,4.*nv));
  }
  // Beer-Lambert attenuation is deliberately different by wavelength.
  vec3 waterTransmission(float depth){
    return exp(-max(0.,depth)*vec3(.100,.055,.037));
  }
  // Both channels are averaged by automatic mipmaps at a distance.
  vec2 waterFoamCells(vec2 p){
    vec2 cell=texture2D(waterDetailMap,p).ba;
    return vec2(smoothstep(.12,.76,cell.x),cell.y);
  }
`;
