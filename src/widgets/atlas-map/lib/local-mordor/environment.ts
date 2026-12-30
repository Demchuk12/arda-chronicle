import { cinematicGroundGLSL } from '../cinematic-ground';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';

/** Coordinates in local metres, Y up; independent of the atlas relief exaggeration. */
export const ORODRUIN = { x: -560, z: -420 } as const;
const LIMIT = 2130;
const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(x: number, z: number) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, z: number) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const tx = smooth(0, 1, x - ix);
  const tz = smooth(0, 1, z - iz);
  return lerp(
    lerp(hash(ix, iz), hash(ix + 1, iz), tx),
    lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), tx),
    tz,
  );
}

function fractal(x: number, z: number) {
  return (
    noise(x, z) * 0.57 +
    noise(x * 2.17 + 37, z * 2.17) * 0.29 +
    noise(x * 4.83, z * 4.83 - 71) * 0.14
  );
}

function ellipse(
  x: number,
  z: number,
  cx: number,
  cz: number,
  long: number,
  short: number,
  rad: number,
) {
  const dx = x - cx;
  const dz = z - cz;
  const u = dx * Math.cos(rad) + dz * Math.sin(rad);
  const v = -dx * Math.sin(rad) + dz * Math.cos(rad);
  return Math.exp(-((u / long) ** 2 + (v / short) ** 2));
}

/** Continuous folded ash plains, fortress basalt promontory, crater and distant ranges. */
export function mordorHeight(x: number, z: number): number {
  const bed =
    -108 +
    36 * (fractal(x / 285, z / 285) - 0.5) +
    10 * (fractal(x / 95, z / 78) - 0.5) +
    3 * (fractal(x / 26, z / 22) - 0.5) +
    24 * ellipse(x, z, 130, -460, 640, 260, 0.32);
  // Old dry drainage around the volcanic basin, winding from the west and
  // north into the plain. Broad silted beds with narrower channel bottoms.
  // Do not extend beneath the fortress or through the road abutment.
  const washX = 275 + 0.28 * z + 54 * Math.sin(z / 175) + 11 * Math.sin(z / 44);
  const wash =
    -16 * Math.exp(-(((x - washX) / 47) ** 2)) -
    6 * Math.exp(-(((x - washX + 10 * Math.sin(z / 57)) / 14) ** 2));
  const westWash = -13 * Math.exp(-(((z - 85 - 0.39 * x - 45 * Math.sin(x / 150)) / 42) ** 2));
  const drainage = (wash + westWash) * smooth(245, 520, Math.hypot(x, z));
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const lip =
    108 +
    9 * Math.sin(theta * 3 + 0.6) +
    7 * Math.cos(theta * 7 - 1.4) +
    6 * (fractal(x / 51, z / 51) - 0.5);
  // Asymmetric basalt flow layers and radial gullies cut the cliff below
  // the protected summit. Cliff scale is much coarser than the ash grains.
  const angular = fractal(Math.cos(theta) * 8.2 + 4, Math.sin(theta) * 8.2 - 2);
  // Unequal, overlapping basalt flow ribs. The sharp scarps do not extend
  // onto the protected building platform or through the western bridge cut.
  const fractures = smooth(103, 132, r) * (1 - smooth(274, 380, r));
  const joints =
    0.55 * Math.cos(theta * 11 + r * 0.021 + 2.2 * angular) +
    0.27 * Math.sin(theta * 19 - r * 0.031) +
    0.18 * Math.sin(theta * 27 + 0.7 * noise(x / 31, z / 31));
  const flowStrata = Math.sin((r + 11 * Math.sin(theta * 5) + 15 * angular) / 8.5);
  const columnar = fractures * (13 * joints + 4.8 * flowStrata * (1 - smooth(180, 250, r)));
  const gullies =
    -19 * (1 - smooth(0.18, 0.46, angular)) * smooth(119, 155, r) * (1 - smooth(220, 306, r));
  const talus =
    9 * (fractal(x / 44, z / 37) - 0.38) * smooth(137, 192, r) * (1 - smooth(254, 378, r));
  const rugged =
    16 * (fractal(x / 38, z / 38) - 0.5) +
    4 * (noise(x / 12 + theta, z / 18) - 0.5) +
    gullies +
    talus +
    columnar;
  const ridge =
    65 * ellipse(x, z, 108, 65, 259, 87, 0.64) +
    34 * ellipse(x, z, -115, 116, 216, 78, -0.76) +
    26 * ellipse(x, z, 99, -154, 148, 61, -0.84) +
    21 * ellipse(x, z, -32, 207, 112, 65, 0.26);
  // Two imperfectly aligned lava-flow benches grade into a broad apron,
  // rather than a uniform round pedestal or repeated small toy rocks.
  const flowLip = lip + 39 + 14 * Math.sin(theta * 2 - 0.4) + 19 * (angular - 0.5);
  const drop =
    0.6 * smooth(lip, lip + 38, r) +
    0.19 * smooth(flowLip + 8, flowLip + 44, r) +
    0.21 * smooth(flowLip + 40, flowLip + 139, r);
  const promontory = lerp(0, bed + ridge + rugged, drop);
  const rock = lerp(promontory, bed + ridge + drainage, smooth(220, 330, r));
  const ravineAxis = -150 + 13 * Math.sin(z / 72);
  const ravine =
    45 *
    Math.exp(-(((x - ravineAxis) / 27) ** 2)) *
    (1 - smooth(92, 165, Math.abs(z))) *
    smooth(96, 116, -x);

  const dx = x - ORODRUIN.x;
  const dz = (z - ORODRUIN.z) * 1.09;
  const a = Math.atan2(dz, dx);
  const radius = Math.hypot(dx, dz) / (1 + 0.08 * Math.sin(a * 5 + 1) + 0.04 * Math.cos(a * 9));
  // A broad shield apron beneath a steep, asymmetric cinder cone, not a perfect cylinder.
  const lobe =
    1 +
    0.105 * Math.cos(a * 3 + 0.7 * Math.sin(radius / 80)) +
    0.05 * Math.sin(a * 7 + radius / 115);
  const cone = 281 * Math.pow(clamp(1 - radius / (310 * lobe)), 1.47);
  const crater = 77 * (1 - smooth(8, 52, radius));
  const rim =
    23 *
    Math.exp(-(((radius - 50) / 20) ** 2)) *
    (0.66 + 0.24 * Math.sin(a + 1.5) + 0.1 * Math.sin(a * 6 + 0.3));
  const volcanicRibs =
    (9 * Math.cos(a * 7 + radius * 0.012 + 1.2 * noise(dx / 63, dz / 71)) +
      4.5 * Math.cos(a * 12 - radius * 0.014) +
      3.5 * Math.sin((dx * 0.8 + dz * 0.44) / 19 + 0.8 * noise(dx / 44, dz / 49))) *
    smooth(40, 77, radius) *
    (1 - smooth(240, 340, radius));
  const gully =
    -20 *
    (0.5 + 0.5 * Math.sin(a * 9 + radius * 0.015 + noise(dx / 63, dz / 63) * 2.0)) ** 3 *
    smooth(45, 89, radius) *
    (1 - smooth(190, 335, radius));
  const lowerFan =
    11 *
      (fractal(Math.cos(a) * 7.1 + radius / 130, Math.sin(a) * 7.1) - 0.22) *
      smooth(140, 240, radius) *
      (1 - smooth(340, 570, radius)) -
    8 *
      (0.5 + 0.5 * Math.sin(a * 6 - radius * 0.009)) ** 5 *
      smooth(180, 270, radius) *
      (1 - smooth(390, 550, radius));
  const volcanic =
    35 * Math.exp(-((radius / 360) ** 2)) +
    cone -
    crater +
    rim +
    gully +
    lowerFan +
    volcanicRibs +
    8 * (fractal(dx / 31, dz / 31) - 0.5) * (1 - smooth(270, 450, radius));

  // Ephel Dúath runs along the west and Ered Lithui along the northern edge;
  // overlapping spurs and passes give a continuous silhouette without a circular wall.
  const west =
    385 *
    Math.exp(-(((x + 1670 + 112 * Math.sin(z / 340)) / 330) ** 2)) *
    (0.42 + 0.58 * fractal(z / 130, x / 210)) *
    (0.8 + 0.2 * Math.cos(z / 280));
  const north =
    440 *
    Math.exp(-(((z + 1680 + 155 * Math.sin(x / 440 + 0.4)) / 310) ** 2)) *
    (0.43 + 0.67 * fractal(x / 155, z / 220));
  const spurs =
    150 * ellipse(x, z, -1220, -920, 460, 175, -0.63) +
    110 * ellipse(x, z, -1320, 620, 390, 115, 0.51) +
    180 * ellipse(x, z, 540, -1320, 450, 180, 0.56);
  const mountainMass = west + north + spurs;
  const mountainDetail =
    mountainMass *
    (0.28 * (fractal(x / 53, z / 49) - 0.5) +
      0.12 * Math.sin((x * 0.8 + z * 0.63) / 27 + 3.4 * noise(x / 110, z / 110)));
  const natural = rock - ravine + volcanic * smooth(105, 350, r) + mountainMass + mountainDetail;
  // Rocky shoulder supporting the western iron bridge's distant abutment.
  const shoulder =
    smooth(181, 220, -x) *
    (1 - smooth(247, 425, -x)) *
    Math.exp(-(((z - 9 * Math.sin((x + 220) / 65)) / 54) ** 2));
  return lerp(
    natural,
    -25 + 0.15 * (x + 220) + 6 * (fractal(x / 20, z / 21) - fractal(-220 / 20, 0)),
    shoulder,
  );
}

function rockTexture() {
  const size = 192;
  const bytes = new Uint8Array(size * size * 4);
  // Periodic noise at exact octave periods for a seamless procedural stone tile.
  const tile = (x: number, z: number, period: number) => {
    const u = (x * period) / size;
    const v = (z * period) / size;
    const ix = Math.floor(u);
    const iz = Math.floor(v);
    const a = smooth(0, 1, u - ix);
    const b = smooth(0, 1, v - iz);
    const h = (i: number, j: number) => hash((i + period) % period, (j + period) % period);
    return lerp(lerp(h(ix, iz), h(ix + 1, iz), a), lerp(h(ix, iz + 1), h(ix + 1, iz + 1), a), b);
  };
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const broad = tile(x, z, 4);
      const coarse = tile(x, z, 12);
      const grain = tile(x, z, 32);
      const fine = tile(x, z, 64);
      const strata = 0.5 + 0.5 * Math.sin(TAU * ((5 * z) / size + broad * 0.8 + coarse * 0.38));
      const fracture = smooth(0.03, 0.15, Math.abs(tile(x, z, 7) - tile(x + 13, z + 41, 7)));
      const gray = clamp(
        0.26 +
          broad * 0.26 +
          coarse * 0.1 +
          grain * 0.15 +
          fine * 0.12 +
          strata * 0.09 +
          fracture * 0.11,
      );
      const i = (z * size + x) * 4;
      bytes[i] = Math.round(gray * 255);
      bytes[i + 1] = bytes[i];
      bytes[i + 2] = bytes[i];
      bytes[i + 3] = 255;
    }
  }
  const t = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType);
  t.colorSpace = NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

function terrainGeometry(compact: boolean) {
  const n = compact ? 208 : 324;
  const vertices = new Float32Array((n + 1) ** 2 * 3);
  const colors = new Float32Array(vertices.length);
  const uv = new Float32Array((n + 1) ** 2 * 2);
  const indices: number[] = [];
  const ash = new Color('#69615b');
  const basalt = new Color('#4c4f56');
  const oxidized = new Color('#795747');
  const dust = new Color('#817369');
  const scoria = new Color('#38383a');
  const color = new Color();
  const axis = (i: number) => {
    const u = (i * 2) / n - 1;
    return LIMIT * (0.36 * u + 0.64 * u ** 3);
  };
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = axis(i);
      const z = axis(j);
      const index = j * (n + 1) + i;
      const y = mordorHeight(x, z);
      vertices.set([x, y, z], index * 3);
      uv.set([x / 19, z / 19], index * 2);
      const slope = Math.hypot(
        (mordorHeight(x + 5, z) - mordorHeight(x - 5, z)) / 10,
        (mordorHeight(x, z + 5) - mordorHeight(x, z - 5)) / 10,
      );
      const broad = fractal(x / 170, z / 143);
      const field = fractal(x / 315 + 2.5, z / 280) + 0.18 * fractal(x / 72, z / 96);
      const crag = 1 - smooth(180, 340, Math.hypot(x, z));
      const lavaZone = 1 - smooth(120, 530, Math.hypot(x - ORODRUIN.x, z - ORODRUIN.z));
      // The flat ash basin is warmer; lava fans and the exposed cliff retain
      // darker, bluer volcanic stone. Weathered iron-brown seams separate
      // strata instead of uniform gray color noise.
      color.copy(ash).lerp(scoria, smooth(0.41, 0.69, field) * 0.91);
      color.lerp(basalt, clamp(smooth(0.13, 0.65, slope) * 0.84 + crag * 0.36));
      color.lerp(oxidized, lavaZone * (0.11 + 0.38 * fractal(x / 79, z / 58)));
      const band = 1 - smooth(0.1, 0.2, Math.abs(Math.sin((y + broad * 16) * 0.102)));
      color.lerp(
        oxidized,
        band * smooth(0.22, 0.87, slope) * Math.max(crag, lavaZone * 0.76) * 0.3,
      );
      color.lerp(dust, (1 - smooth(0.065, 0.4, slope)) * 0.34 * (1 - smooth(0.3, 0.62, field)));
      color.multiplyScalar(0.75 + 0.45 * broad);
      colors.set([color.r, color.g, color.b], index * 3);
      if (j < n && i < n) {
        const next = index + n + 1;
        indices.push(index, next, index + 1, index + 1, next, next + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function terrainMaterial(texture: DataTexture) {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  });
  // Tri-planar rock coloration keeps the steep plateau faces detailed without stretching a top-down map.
  material.onBeforeCompile = (shader) => {
    shader.uniforms['rockDetail'] = { value: texture };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 mordorPoint; varying vec3 mordorNormal;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nmordorPoint=position; mordorNormal=normal;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D rockDetail; varying vec3 mordorPoint; varying vec3 mordorNormal;
${cinematicGroundGLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 weights = pow(abs(normalize(mordorNormal)), vec3(3.0));
        weights /= max(dot(weights,vec3(1.0)),0.001);
        vec3 p = mordorPoint / 21.0;
        float rock = texture2D(rockDetail,p.yz).r*weights.x
          + texture2D(rockDetail,p.xz).r*weights.y
          + texture2D(rockDetail,p.xy).r*weights.z;
        float sediment = texture2D(rockDetail,mordorPoint.xz / 96.0).r;
        float steep=1.-smoothstep(.30,.85,abs(normalize(mordorNormal).y));
        float nearCrag=1.-smoothstep(180.,410.,length(mordorPoint.xz));
        // Broken, gently warped basalt laminae only occur on exposed rock,
        // not striped across the flat ash. Triplanar granular relief follows
        // the real rock faces.
        float strata=sin((mordorPoint.y + 25.0*(sediment-.5))*.31 + rock*4.5);
        float seams=(1.-smoothstep(.055,.19,abs(strata)))*smoothstep(.28,.62,rock);
        float cleft=1.-smoothstep(.018,.095,abs(sin((mordorPoint.x+mordorPoint.z*.47)/12.4+sediment*4.2)));
        float volcano=1.-smoothstep(180.,470.,length(mordorPoint.xz-vec2(-560.,-420.)));
        float fan=texture2D(rockDetail,mordorPoint.xz/310.).r;
        float fineAsh=texture2D(rockDetail,mordorPoint.xz/33.).r;
        float crust=(.59+rock*.77)*(.74+sediment*.43);
        float exposed=max(nearCrag,volcano*.8)*steep;
        float bedding=sin((mordorPoint.y+10.*sediment)*.19+sin(mordorPoint.xz.x*.023)*.54);
        float beddingEdge=(1.-smoothstep(.055,.22,abs(bedding)))*exposed;
        diffuseColor.rgb *= crust*(.82+.34*fan)*(.65+.70*fineAsh)*(1.-seams*exposed*.27)*(1.-cleft*exposed*.16)*(1.-beddingEdge*.14);
        // Finer dust follows the creases, while the exposed stone edges retain
        // cooler basalt rather than being covered in uniformly pale sand.
        diffuseColor.rgb *= mix(vec3(1.02,.99,.96),vec3(.90,.97,1.06),exposed*.8);
        // The western bridge recedes into a narrow compacted-ash approach.
        // Keep this interpretive scale cue on the terrain, at the existing
        // bridge abutment, rather than a painted line floating above it.
        float d=max(0.,-mordorPoint.x-220.);
        float route=9.*sin((mordorPoint.x+220.)/65.)+
          .42*max(0.,d-72.)*smoothstep(72.,225.,d);
        float track=(1.-smoothstep(2.8,6.4,abs(mordorPoint.z-route)))*
          smoothstep(216.,228.,-mordorPoint.x)*(1.-smoothstep(900.,1120.,-mordorPoint.x));
        diffuseColor.rgb *= 1.-.23*track*(1.-steep*.62);
        float terrainRelief=mix((fineAsh-.5)*1.5+(sediment-.5)*1.1,
          (rock-.5)*2.9-seams*.7-beddingEdge*.5,steep)*(1.-track*.34);
        float terrainRoughness=mix(.88+.11*fineAsh,.73+.23*rock,steep);
`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=terrainRoughness;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=cinematicGroundNormal(-vViewPosition,normal,terrainRelief);',
      );
  };
  material.customProgramCacheKey = () => 'mordor-triplanar-rock-v4-relief';
  return material;
}

function rockDebris(compact: boolean) {
  const geometry = new IcosahedronGeometry(1, 0);
  const p = geometry.attributes['position'];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const deform = 0.75 + Math.abs(Math.sin(x * 31 + y * 19 + z * 7)) * 0.28;
    p.setXYZ(i, x * deform, y * deform, z * deform);
  }
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({ roughness: 0.98, flatShading: true });
  const amount = compact ? 665 : 1650;
  const mesh = new InstancedMesh(geometry, material, amount);
  const object = new Object3D();
  const color = new Color();
  const dull = new Color('#80756e');
  const dark = new Color('#34373b');
  for (let i = 0; i < amount; i++) {
    const near = i % 10 < 6;
    const volcano = i % 10 >= 8;
    // Concentrate most of the scree on the gully fans rather than
    // a perfect evenly spaced ring around the fortress.
    const baseAngle = ((i % 7) * TAU) / 7;
    const a = near && i % 3 !== 0 ? baseAngle + (hash(i, 36) - 0.5) * 0.7 : hash(i, 36) * TAU;
    const r = near
      ? 137 + 205 * hash(i, 4) ** 0.85
      : volcano
        ? 160 + 435 * hash(i, 59) ** 1.55
        : 290 + 790 * hash(i, 4) ** 1.2;
    const x = Math.cos(a) * r + (volcano ? ORODRUIN.x : 0);
    const z = Math.sin(a) * r + (volcano ? ORODRUIN.z : 0);
    const cluster = fractal(x / 61, z / 57);
    const slope =
      Math.hypot(
        mordorHeight(x + 3, z) - mordorHeight(x - 3, z),
        mordorHeight(x, z + 3) - mordorHeight(x, z - 3),
      ) / 6;
    // Talus accumulates in fractured gullies and on the apron; most material
    // is gravel with occasional larger boulders. Scoria away from the cliff
    // remains much finer, lending the building a meaningful relative scale.
    const size =
      (0.38 + (near ? 7.4 : 5.3) * hash(i, 6) ** 3.2) *
        (near && cluster > 0.55 ? 1.32 + slope * 0.3 : 0.75) +
      (near && i % 19 === 0 && r > 153 ? 4.2 + 6.1 * hash(i, 72) : 0);
    object.position.set(x, mordorHeight(x, z) - size * (0.23 + Math.min(0.32, slope * 0.19)), z);
    object.rotation.set(hash(i, 5) * 2, hash(i, 8) * TAU, hash(i, 11) * 1.2);
    object.scale.set(size * (0.8 + hash(i, 9)), size * (0.31 + hash(i, 15) * 0.7), size);
    object.updateMatrix();
    mesh.setMatrixAt(i, object.matrix);
    color.copy(dark).lerp(dull, hash(i, 51));
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = !compact;
  return mesh;
}

function makeLava(compact: boolean) {
  const root = new Group();
  const lavaClock = { value: 0 };
  const lavaCooling = { value: 0 };
  const molten = new MeshStandardMaterial({
    color: '#8f2812',
    emissive: '#e73d0b',
    emissiveIntensity: 1.3,
    roughness: 0.64,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -3,
  });
  // Separate irregular ribbons on Orodruin's apron, each following the continuous terrain.
  // The black crust borders remain when the glow cools, so no giant map-wide neon lines.
  const ribbon = (angle: number, end: number, wide: number, seed: number) => {
    const count = compact ? 54 : 82;
    const points: number[] = [];
    const colors: number[] = [];
    const travel: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const r = lerp(48, end, t);
      const a = angle + 0.14 * Math.sin(t * 7.4 + seed) + 0.12 * Math.sin(t * 15.5 + seed * 2);
      const w = wide * (0.56 + 0.61 * Math.sin(t * Math.PI)) * (0.82 + 0.18 * hash(i, seed));
      for (let j = -2; j <= 2; j++) {
        const u = j / 2;
        const theta = a + (u * w) / r;
        const x = ORODRUIN.x + Math.cos(theta) * r;
        const z = ORODRUIN.z + Math.sin(theta) * r;
        points.push(x, mordorHeight(x, z) + 1.1, z);
        const edge = 1 - smooth(0.22, 1, Math.abs(u));
        const crust = 0.58 + 0.42 * smooth(0.2, 0.69, noise(t * 17 + seed, seed));
        const heat = (0.09 + 0.91 * edge * crust) * (1 - 0.6 * smooth(0.76, 1, t));
        colors.push(heat, heat, heat);
        travel.push(r, u);
      }
      if (i < count) {
        for (let j = 0; j < 4; j++) {
          const k = i * 5 + j;
          indices.push(k, k + 5, k + 1, k + 1, k + 5, k + 6);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(points, 3));
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.setAttribute('heatFlow', new Float32BufferAttribute(travel, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const lava = new Mesh(g, molten);
    root.add(lava);
  };
  molten.vertexColors = true;
  molten.onBeforeCompile = (shader) => {
    shader.uniforms['lavaClock'] = lavaClock;
    shader.uniforms['lavaCooling'] = lavaCooling;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 heatFlow; varying vec2 vHeatFlow;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeatFlow=heatFlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float lavaClock,lavaCooling;
        varying vec2 vHeatFlow;
        float lavaHash(vec2 p){return fract(sin(dot(p,vec2(139.37,71.29)))*36537.71);}
        float lavaNoise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(lavaHash(i),lavaHash(i+vec2(1.,0.)),f.x),
          mix(lavaHash(i+vec2(0.,1.)),lavaHash(i+vec2(1.,1.)),f.x),f.y);
        }
        float opening(){
          vec2 p=vec2(vHeatFlow.x*.13-lavaClock*.58,vHeatFlow.y*3.7);
          float warp=lavaNoise(p*.52+vec2(18.,4.));
          p.y+=.44*(warp-.5);
          float n=.55*lavaNoise(p)+.28*lavaNoise(p*2.37+12.)+.17*lavaNoise(p*5.1-9.);
          return smoothstep(.27+.28*lavaCooling,.66+.21*lavaCooling,n);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float open=opening()*smoothstep(.20,.70,vColor.r);
        float crustGrain=lavaNoise(vec2(vHeatFlow.x*.49,vHeatFlow.y*9.2));
        diffuseColor.rgb=mix(vec3(.018,.015,.014)*(0.78+.45*crustGrain),diffuseColor.rgb,open);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Coherent, outward-moving molten gaps under a dark scoriaceous skin.
        float core=opening()*smoothstep(.22,.80,vColor.r);
        totalEmissiveRadiance*=vColor.r*vColor.r*(.045+.955*core);
        totalEmissiveRadiance+=vec3(.85,.23,.025)*smoothstep(.72,1.,core)*(1.-lavaCooling)*.42;`,
      );
  };
  molten.customProgramCacheKey = () => 'mordor-lava-flow-v3';
  ribbon(0.2, 250, 5.4, 7);
  ribbon(1.57, 240, 6.4, 14);
  ribbon(2.8, 185, 3.7, 19);
  // Small irregular lava pool on SUB-rim floor; remains occluded by the crater from low angles.
  const floor: number[] = [ORODRUIN.x, mordorHeight(ORODRUIN.x, ORODRUIN.z) + 1.3, ORODRUIN.z];
  const col: number[] = [1, 1, 1];
  const flow: number[] = [0, 0];
  const tris: number[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (TAU * i) / 32;
    const r = 23 + 5 * Math.sin(a * 3 + 0.4);
    const x = ORODRUIN.x + Math.cos(a) * r;
    const z = ORODRUIN.z + Math.sin(a) * r;
    floor.push(x, mordorHeight(x, z) + 1.3, z);
    col.push(0.58, 0.58, 0.58);
    flow.push(r * Math.cos(a), Math.sin(a));
    if (i < 32) tris.push(0, i + 2, i + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(floor, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setAttribute('heatFlow', new Float32BufferAttribute(flow, 2));
  g.setIndex(tris);
  g.computeVertexNormals();
  root.add(new Mesh(g, molten));
  return { root, molten, lavaClock, lavaCooling };
}

export function createMordorEnvironment(compact: boolean): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Mordor volcanic terrain';
  const texture = rockTexture();
  const groundGeometry = terrainGeometry(compact);
  const groundMaterial = terrainMaterial(texture);
  const ground = new Mesh(groundGeometry, groundMaterial);
  ground.name = 'Basalt plateau, ash plains and distant ranges';
  ground.receiveShadow = true;
  root.add(ground);
  const debris = rockDebris(compact);
  root.add(debris);
  const lava = makeLava(compact);
  root.add(lava.root);
  return {
    root,
    update(phase, time) {
      const unrest = smooth(0.24, 0.58, phase);
      const cooling = smooth(0.63, 0.82, phase);
      const heat =
        (1 + 0.3 * unrest + 0.12 * Math.sin(time * 1.7) + 0.08 * Math.sin(time * 3.1)) *
        (1 - 0.89 * cooling);
      lava.lavaClock.value = time;
      lava.lavaCooling.value = cooling;
      lava.molten.emissiveIntensity = heat;
      lava.molten.color.setRGB(lerp(0.2, 0.045, cooling), lerp(0.035, 0.025, cooling), 0.013);
    },
    dispose() {
      groundGeometry.dispose();
      groundMaterial.dispose();
      texture.dispose();
      debris.geometry.dispose();
      debris.material.dispose();
      lava.root.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose();
      });
      lava.molten.dispose();
      root.clear();
    },
  };
}
