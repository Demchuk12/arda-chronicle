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
    19 * (fractal(x / 64, z / 64) - 0.5) +
    7 * (fractal(x / 21, z / 21) - 0.5) +
    24 * ellipse(x, z, 130, -460, 640, 260, 0.32);
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const lip =
    108 +
    9 * Math.sin(theta * 3 + 0.6) +
    7 * Math.cos(theta * 7 - 1.4) +
    6 * (fractal(x / 51, z / 51) - 0.5);
  const rugged = 25 * (fractal(x / 24, z / 24) - 0.5) + 14 * (noise(x / 9 + theta, z / 14) - 0.5);
  const ridge =
    65 * ellipse(x, z, 108, 65, 259, 87, 0.64) + 34 * ellipse(x, z, -115, 116, 216, 78, -0.76);
  const drop = 0.66 * smooth(lip, lip + 47, r) + 0.34 * smooth(lip + 15, lip + 167, r);
  const promontory = lerp(0, bed + ridge + rugged, drop);
  const rock = lerp(promontory, bed + ridge, smooth(220, 330, r));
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
  const cone = 283 * Math.pow(clamp(1 - radius / 310), 1.56);
  const crater = 77 * (1 - smooth(8, 52, radius));
  const rim = 20 * Math.exp(-(((radius - 50) / 20) ** 2)) * (0.6 + 0.4 * Math.sin(a + 1.5));
  const gully =
    -25 *
    (0.5 + 0.5 * Math.sin(a * 11 + radius * 0.021 + noise(dx / 63, dz / 63) * 2.7)) ** 3 *
    smooth(45, 89, radius) *
    (1 - smooth(190, 335, radius));
  const volcanic =
    35 * Math.exp(-((radius / 360) ** 2)) +
    cone -
    crater +
    rim +
    gully +
    12 * (fractal(dx / 31, dz / 31) - 0.5) * (1 - smooth(270, 450, radius));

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
  const mountainDetail = mountainMass * 0.26 * (fractal(x / 49, z / 49) - 0.5);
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
  const size = 128;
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
        0.33 + broad * 0.22 + grain * 0.14 + fine * 0.1 + strata * 0.09 + fracture * 0.1,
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
  const ash = new Color('#595653');
  const basalt = new Color('#302f35');
  const oxidized = new Color('#80534d');
  const dust = new Color('#81766e');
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
      const broad = fractal(x / 115, z / 115);
      const lavaZone = 1 - smooth(120, 400, Math.hypot(x - ORODRUIN.x, z - ORODRUIN.z));
      color.copy(ash).lerp(basalt, smooth(0.14, 0.64, slope) * 0.88 + broad * 0.1);
      color.lerp(oxidized, lavaZone * (0.1 + 0.45 * fractal(x / 52, z / 52)));
      color.lerp(dust, (1 - smooth(0.06, 0.48, slope)) * 0.25 * fractal(x / 93 + 8, z / 93));
      color.multiplyScalar(0.75 + 0.49 * broad);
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
    bumpMap: texture,
    bumpScale: 1.5,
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
        '#include <common>\nuniform sampler2D rockDetail; varying vec3 mordorPoint; varying vec3 mordorNormal;',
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
        float sediment = texture2D(rockDetail,mordorPoint.xz / 78.0).r;
        diffuseColor.rgb *= (0.37 + rock*1.14) * (0.60+sediment*0.68);
`,
      );
  };
  material.customProgramCacheKey = () => 'mordor-triplanar-rock-v1';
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
  const amount = compact ? 600 : 1450;
  const mesh = new InstancedMesh(geometry, material, amount);
  const object = new Object3D();
  const color = new Color();
  const dull = new Color('#69605a');
  const dark = new Color('#434044');
  for (let i = 0; i < amount; i++) {
    const local = i % 3 !== 0;
    const a = hash(i, 36) * TAU;
    const r = local ? 135 + 780 * hash(i, 4) ** 1.4 : 145 + 490 * hash(i, 59) ** 1.5;
    const x = Math.cos(a) * r + (local ? 0 : ORODRUIN.x);
    const z = Math.sin(a) * r + (local ? 0 : ORODRUIN.z);
    const cluster = fractal(x / 73, z / 73);
    const size = (0.3 + 6.3 * hash(i, 6) ** 3) * (cluster > 0.59 && i % 6 === 0 ? 1.8 : 0.85);
    object.position.set(x, mordorHeight(x, z) - size * 0.1, z);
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
  const molten = new MeshStandardMaterial({
    color: '#8f2812',
    emissive: '#ff4e0b',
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
    const indices: number[] = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const r = lerp(48, end, t);
      const a = angle + 0.14 * Math.sin(t * 7.4 + seed) + 0.12 * Math.sin(t * 15.5 + seed * 2);
      const w = wide * (0.48 + 0.52 * Math.sin(t * Math.PI)) * (0.75 + 0.25 * hash(i, seed));
      for (let j = -1; j <= 1; j++) {
        const theta = a + (j * w) / r;
        const x = ORODRUIN.x + Math.cos(theta) * r;
        const z = ORODRUIN.z + Math.sin(theta) * r;
        points.push(x, mordorHeight(x, z) + 1.1, z);
        const crust = 0.42 + 0.58 * smooth(0.2, 0.69, noise(t * 17 + seed, seed));
        const heat = (j === 0 ? crust : 0.18) * (1 - 0.6 * smooth(0.76, 1, t));
        colors.push(heat, heat, heat);
      }
      if (i < count) {
        const k = i * 3;
        indices.push(
          k,
          k + 3,
          k + 1,
          k + 1,
          k + 3,
          k + 4,
          k + 1,
          k + 4,
          k + 2,
          k + 2,
          k + 4,
          k + 5,
        );
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(points, 3));
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const lava = new Mesh(g, molten);
    root.add(lava);
  };
  molten.vertexColors = true;
  molten.onBeforeCompile = (shader) => {
    // Multiply emissive by the ribbon's centre heat; retain nearly black cooled banks.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.r*vColor.r;',
    );
  };
  molten.customProgramCacheKey = () => 'mordor-lava-heat-v1';
  ribbon(0.2, 250, 5.4, 7);
  ribbon(1.57, 240, 6.4, 14);
  ribbon(2.8, 185, 3.7, 19);
  // Small irregular lava pool on SUB-rim floor; remains occluded by the crater from low angles.
  const floor: number[] = [ORODRUIN.x, mordorHeight(ORODRUIN.x, ORODRUIN.z) + 1.3, ORODRUIN.z];
  const col: number[] = [1, 1, 1];
  const tris: number[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (TAU * i) / 32;
    const r = 23 + 5 * Math.sin(a * 3 + 0.4);
    const x = ORODRUIN.x + Math.cos(a) * r;
    const z = ORODRUIN.z + Math.sin(a) * r;
    floor.push(x, mordorHeight(x, z) + 1.3, z);
    col.push(0.58, 0.58, 0.58);
    if (i < 32) tris.push(0, i + 2, i + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(floor, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(tris);
  g.computeVertexNormals();
  root.add(new Mesh(g, molten));
  return { root, molten };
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
