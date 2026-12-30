import { cinematicGroundGLSL } from '../cinematic-ground';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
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
import { numenorHeight, numenorShoreDistance } from '../local-numenor/island';
import { numenorHydrologyGLSL } from '../local-numenor/hydrology';

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Reuse the same five promontories, Meneltarma and shore as the late island. */
export function riseHeight(x: number, z: number): number {
  return numenorHeight(x, z);
}

/** Upward land motion; the overlapping eases avoid stops between emergence beats. */
export function islandRiseOffset(phase: number): number {
  return (
    -185 +
    58 * smooth(0.24, 0.39, phase) +
    70 * smooth(0.35, 0.535, phase) +
    47 * smooth(0.485, 0.655, phase) +
    10 * smooth(0.61, 0.7, phase)
  );
}

function hash(x: number, z: number) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, z: number) {
  const ix = Math.floor(x),
    iz = Math.floor(z);
  const u = smooth(0, 1, x - ix),
    v = smooth(0, 1, z - iz);
  return lerp(
    lerp(hash(ix, iz), hash(ix + 1, iz), u),
    lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u),
    v,
  );
}
function fractal(x: number, z: number) {
  return (
    noise(x, z) * 0.55 +
    noise(x * 2.13 + 31, z * 2.13) * 0.29 +
    noise(x * 4.71, z * 4.71 - 17) * 0.16
  );
}

// Natural woodland concentrations, with open grassland and no surveyed fields
// or late capital/harbour developments. Meneltarma's summit remains unbuilt.
const WOODLANDS = [
  [-150, 45, 34],
  [-250, -130, 51],
  [-360, -183, 42],
  [-448, -218, 33],
  [-220, 275, 45],
  [-318, 360, 42],
  [-335, 425, 36],
  [-111, 193, 28],
  [107, 190, 36],
  [206, 232, 42],
  [329, 267, 49],
  [424, 290, 34],
  [488, 335, 24],
  [-30, -243, 54],
  [13, -348, 45],
  [20, -445, 25],
  [243, -151, 44],
  [356, -203, 53],
  [440, -265, 29],
] as const;

function woodlandDensity(x: number, z: number) {
  let density = 0;
  for (const [cx, cz, r] of WOODLANDS) {
    const q = ((x - cx) / r) ** 2 + ((z - cz) / r) ** 2;
    if (q < 4.5) density = Math.max(density, Math.exp(-q));
  }
  return clamp(density * (0.62 + 0.46 * fractal(x / 38, z / 38)));
}

function surfaceTexture() {
  const size = 128;
  const bytes = new Uint8Array(size * size * 4);
  const tile = (x: number, z: number, period: number) => {
    const u = (x * period) / size,
      v = (z * period) / size,
      ix = Math.floor(u),
      iz = Math.floor(v);
    const a = smooth(0, 1, u - ix),
      b = smooth(0, 1, v - iz);
    const h = (i: number, j: number) => hash((i + period) % period, (j + period) % period);
    return lerp(lerp(h(ix, iz), h(ix + 1, iz), a), lerp(h(ix, iz + 1), h(ix + 1, iz + 1), a), b);
  };
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const broad = tile(x, z, 7),
        coarse = tile(x, z, 16),
        grain = tile(x, z, 37),
        fine = tile(x, z, 64);
      const strata =
        0.5 +
        0.26 * Math.sin(TAU * ((z * 5) / size + broad * 1.2)) +
        0.24 * Math.sin(TAU * ((z * 11) / size - coarse * 0.66));
      const fissure = smooth(0.025, 0.17, Math.abs(tile(x, z, 9) - tile(x + 17, z + 39, 9)));
      const stone = clamp(
        0.22 + 0.25 * broad + 0.17 * grain + 0.12 * fine + 0.13 * strata + 0.11 * fissure,
      );
      const turf = clamp(0.25 + 0.26 * coarse + 0.27 * grain + 0.22 * fine);
      const i = (z * size + x) * 4;
      bytes[i] = Math.round(stone * 255);
      bytes[i + 1] = Math.round(turf * 255);
      bytes[i + 2] = Math.round(broad * 255);
      bytes[i + 3] = 255;
    }
  const tex = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType);
  tex.colorSpace = NoColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Same continuous heightfield, separately coloured before habitation. */
function riseGeometry(compact: boolean) {
  const n = compact ? 228 : 338;
  const count = (n + 1) ** 2,
    grid = new Float32Array(count);
  const positions = new Float32Array(count * 3),
    colors = new Float32Array(count * 3),
    uv = new Float32Array(count * 2);
  const indices: number[] = [];
  const limit = 770,
    step = (2 * limit) / n;
  const axis = (i: number) => i * step - limit;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) grid[j * (n + 1) + i] = riseHeight(axis(i), axis(j));
  const sample = (i: number, j: number) => grid[clamp(j, 0, n) * (n + 1) + clamp(i, 0, n)];
  const meadow = new Color('#708350'),
    grass = new Color('#96a06a'),
    wood = new Color('#354f38');
  const stone = new Color('#aaa99b'),
    stoneDark = new Color('#686c64');
  const beach = new Color('#c5ba94'),
    shelf = new Color('#6b8580');
  const color = new Color(),
    exposedRock = new Color();
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        x = axis(i),
        z = axis(j),
        y = grid[k],
        d = numenorShoreDistance(x, z);
      const slope = Math.hypot(
        (sample(i + 1, j) - sample(i - 1, j)) / (step * (i === 0 || i === n ? 1 : 2)),
        (sample(i, j + 1) - sample(i, j - 1)) / (step * (j === 0 || j === n ? 1 : 2)),
      );
      const patchwork = fractal(x / 45, z / 45);
      const vegetation =
        woodlandDensity(x, z) *
        smooth(9, 32, d) *
        (1 - smooth(0.29, 0.82, slope)) *
        (1 - smooth(82, 120, y));
      color
        .copy(meadow)
        .lerp(grass, 0.16 + 0.57 * patchwork)
        .lerp(wood, vegetation * 0.89);
      exposedRock.copy(stoneDark).lerp(stone, 0.24 + 0.76 * fractal(x / 37, z / 31));
      const rockWeight = clamp(smooth(0.23, 1.05, slope) * 0.76 + smooth(104, 151, y) * 0.3);
      color.lerp(exposedRock, rockWeight);
      color.lerp(beach, (1 - smooth(0, 18, d)) * (1 - smooth(0.16, 0.65, slope)));
      if (d <= 0) color.copy(shelf).lerp(beach, (1 - smooth(-42, 0, d)) * 0.36);
      color.multiplyScalar(0.83 + 0.26 * patchwork);
      positions.set([x, y, z], k * 3);
      colors.set([color.r, color.g, color.b], k * 3);
      uv.set([x / 13, z / 13], k * 2);
      if (i < n && j < n) {
        const p = k + n + 1;
        indices.push(k, p, k + 1, k + 1, p, p + 1);
      }
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function riseMaterial(texture: DataTexture) {
  const riseOffset = { value: -185 },
    risePhase = { value: 0.24 };
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms['riseDetail'] = { value: texture };
    shader.uniforms['riseOffset'] = riseOffset;
    shader.uniforms['risePhase'] = risePhase;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 risePoint; varying vec3 riseNormal;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrisePoint=position; riseNormal=normal;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D riseDetail; uniform float riseOffset; uniform float risePhase; varying vec3 risePoint; varying vec3 riseNormal;
${cinematicGroundGLSL}
${numenorHydrologyGLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 weights=pow(abs(normalize(riseNormal)),vec3(3.0));weights/=max(dot(weights,vec3(1.0)),.001);
        vec3 rockP=risePoint/vec3(17.3,10.5,19.1);
        vec3 p=risePoint/13.;
        float stone=texture2D(riseDetail,rockP.yz).r*weights.x+texture2D(riseDetail,p.xz).r*weights.y+texture2D(riseDetail,rockP.xy).r*weights.z;
        vec4 meadowDetail=texture2D(riseDetail,p.xz);
        float turf=meadowDetail.g;
        float broad=texture2D(riseDetail,risePoint.xz/74.7+vec2(.31,.18)).b;
        float detailField=texture2D(riseDetail,risePoint.xz/33.1+vec2(.13,.69)).r;
        float slope=1.-abs(normalize(riseNormal).y);
        float side=smoothstep(.07,.38,slope);
        float strata=.5+.27*sin(risePoint.y*.47+broad*5.7+risePoint.z*.021)+.23*sin(risePoint.y*.84-detailField*8.+risePoint.x*.018);
        float fissure=texture2D(riseDetail,vec2(risePoint.z/15.7+detailField*.5,risePoint.y/39.3)).r*weights.x
          +texture2D(riseDetail,vec2(risePoint.x/14.1-broad*.45,risePoint.y/35.4)).r*weights.z+broad*weights.y;
        float rockShade=(.52+.72*stone)*(.84+.18*strata+.25*smoothstep(.42,.64,fissure))*(.76+.40*broad);
        float grassShade=(.55+.80*turf)*(.76+.40*meadowDetail.b)*(.81+.29*broad);
        float terrainRelief=mix((turf-.5)*.85+(meadowDetail.r-.5)*.45,
          (stone-.5)*1.55+(fissure-.5)*1.8+(broad-.5)*2.4,side);
        diffuseColor.rgb *= mix(grassShade,rockShade,side);

        // Newly exposed strata remain slick and dark while water drains. A ridge
        // that has emerged earlier dries before the next lower terrace; this
        // shading follows the island's actual elevation, not a screen wipe.
        float clearAboveSea=risePoint.y+riseOffset;
        float drainage=smoothstep(1.5,37.+12.*detailField,clearAboveSea)
          *smoothstep(.34,.64,risePhase);
        float dryAtEnd=smoothstep(.60,.73,risePhase)*smoothstep(5.,34.,clearAboveSea);
        drainage=max(drainage,dryAtEnd*.92);
        float islandWet=clamp(1.-drainage*.96,0.,1.);
        vec3 original=diffuseColor.rgb;
        vec3 soaked=original*vec3(.49,.64,.66);
        vec3 wetStone=vec3(.070,.103,.108)*(0.66+.58*stone+.22*broad);
        soaked=mix(soaked,wetStone,(1.-side)*.50);
        diffuseColor.rgb=mix(original,soaked,islandWet*.82);
        terrainRelief*=1.-islandWet*.34;
        float terrainRoughness=mix(mix(.84+.14*turf,.70+.25*stone,side),.30,islandWet*.78);
        // Let draining seawater and moving runoff remain the sole water picture
        // until the low valleys have emerged. The same inland water as in the
        // later island then remains after the temporary runoff disappears.
        float rivers=numenorInlandWater(risePoint,clearAboveSea)*smoothstep(.62,.73,risePhase);
        numenorWaterFinish(diffuseColor.rgb,terrainRelief,terrainRoughness,rivers);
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
  mat.customProgramCacheKey = () => 'numenor-rise-wetland-v3-hydrology';
  return {
    mat,
    update(phase: number, offset: number) {
      risePhase.value = phase;
      riseOffset.value = offset;
    },
  };
}

/** Small broad-leaf crowns with bark stems; no settlement-related planting. */
function treeGeometry() {
  const crown = new IcosahedronGeometry(1, 0),
    p = crown.attributes['position'];
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      ripple = 1 + 0.13 * Math.sin(x * 9 + y * 7 + z * 13);
    positions.push(x * 0.57 * ripple, 0.66 + y * 0.38 * ripple, z * 0.52 * ripple);
    normals.push(x, y, z);
    const tone = 0.78 + 0.22 * (y * 0.5 + 0.5);
    colors.push(tone, tone, tone);
  }
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3,
      b = (TAU * (i + 1)) / 3;
    const p0 = [Math.cos(a) * 0.072, 0, Math.sin(a) * 0.072],
      p1 = [Math.cos(b) * 0.072, 0, Math.sin(b) * 0.072];
    const p2 = [Math.cos(a) * 0.033, 0.61, Math.sin(a) * 0.033],
      p3 = [Math.cos(b) * 0.033, 0.61, Math.sin(b) * 0.033];
    for (const point of [p0, p2, p1, p1, p2, p3]) {
      positions.push(...point);
      normals.push(Math.cos((a + b) * 0.5), 0, Math.sin((a + b) * 0.5));
      colors.push(0.36, 0.27, 0.2);
    }
  }
  crown.dispose();
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  return geo;
}

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  h: number;
  yaw: number;
  wide: number;
  deep: number;
  visible: number;
}
function woodland(compact: boolean) {
  const count = compact ? 430 : 980,
    geo = treeGeometry();
  const mat = new MeshStandardMaterial({ roughness: 0.98, vertexColors: true });
  const mesh = new InstancedMesh(geo, mat, count);
  const obj = new Object3D(),
    c = new Color();
  const dark = new Color('#3b593b'),
    leaf = new Color('#84935e');
  const trees: TreePlacement[] = [];
  for (let i = 0; i < count * 6 && trees.length < count; i++) {
    const [cx, cz, r] = WOODLANDS[i % WOODLANDS.length];
    const a = hash(i, 12) * TAU,
      d = Math.sqrt(hash(i, 7)) * r;
    const x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d;
    const y = riseHeight(x, z);
    if (y < 12 || y > 105 || numenorShoreDistance(x, z) < 16 || Math.hypot(x, z) < 126) continue;
    const slope =
      Math.hypot(
        riseHeight(x + 2, z) - riseHeight(x - 2, z),
        riseHeight(x, z + 2) - riseHeight(x, z - 2),
      ) / 4;
    if (slope > 0.43) continue;
    const h = 3.1 + 4.8 * hash(i, 27);
    trees.push({
      x,
      y,
      z,
      h,
      yaw: hash(i, 45) * TAU,
      wide: 0.76 + 0.28 * hash(i, 51),
      deep: 0.76 + 0.27 * hash(i, 53),
      visible: -1,
    });
    c.copy(dark).lerp(leaf, hash(i, 61));
    mesh.setColorAt(trees.length - 1, c);
  }
  mesh.count = trees.length;
  mesh.frustumCulled = false;
  mesh.name = 'Uncultivated woodland clusters';
  return {
    mesh,
    update(offset: number, phase: number) {
      let changed = false;
      for (let i = 0; i < trees.length; i++) {
        const tree = trees[i];
        // Prevent detached tree silhouettes breaking above the waves before
        // their ground appears. Smooth emergence is tied to the local shore.
        const visible = Math.max(0.0001, smooth(-1, 7, tree.y + offset) * smooth(0.42, 0.6, phase));
        if (Math.abs(visible - tree.visible) < 0.00001) continue;
        tree.visible = visible;
        changed = true;
        obj.position.set(tree.x, tree.y - 0.18, tree.z);
        obj.rotation.set(0, tree.yaw, 0);
        obj.scale.set(tree.h * tree.wide * visible, tree.h * visible, tree.h * tree.deep * visible);
        obj.updateMatrix();
        mesh.setMatrixAt(i, obj.matrix);
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

/** Founding vignette: natural geography rising as a continuous body, uninhabited. */
export function createRiseIsland(compact: boolean): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Uninhabited Númenor, raised star island';
  const texture = surfaceTexture(),
    geometry = riseGeometry(compact),
    surface = riseMaterial(texture);
  const terrain = new Mesh(geometry, surface.mat);
  terrain.name = 'Wet coastal cliffs, Meneltarma and natural meadow';
  terrain.receiveShadow = true;
  root.add(terrain);
  const trees = woodland(compact);
  root.add(trees.mesh);
  const update = (phase: number) => {
    const offset = islandRiseOffset(phase);
    root.position.y = offset;
    surface.update(phase, offset);
    trees.update(offset, phase);
  };
  update(0.24);
  return {
    root,
    update(phase) {
      update(phase);
    },
    dispose() {
      geometry.dispose();
      surface.mat.dispose();
      texture.dispose();
      trees.dispose();
      root.clear();
    },
  };
}
