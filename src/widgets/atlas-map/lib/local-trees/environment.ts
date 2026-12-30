import { cinematicGroundGLSL } from '../cinematic-ground';
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
  Vector2,
} from 'three';

// Local metres; the city is east of the green hill and the Pelóri farther east.
// The scene is a reconstruction of the textual relationship, not a surveyed map.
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
    noise(x * 2.17 + 31, z * 2.17) * 0.29 +
    noise(x * 4.71, z * 4.71 - 13) * 0.14
  );
}
function ellipse(
  x: number,
  z: number,
  cx: number,
  cz: number,
  long: number,
  short: number,
  a: number,
) {
  const dx = x - cx,
    dz = z - cz;
  const u = dx * Math.cos(a) + dz * Math.sin(a),
    v = -dx * Math.sin(a) + dz * Math.cos(a);
  return Math.exp(-((u / long) ** 2 + (v / short) ** 2));
}

/** Unchanging terrain anchor: the death of the trees does not destroy their hill. */
export function valinorHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const lowland = 2.6 + 6 * (fractal(x / 240, z / 240) - 0.4) + 4 * (fractal(x / 65, z / 65) - 0.5);
  const hill =
    34 * ellipse(x, z, 0, 0, 228, 182, 0.08) + 5 * ellipse(x, z, -55, 16, 270, 124, -0.28);
  // Keep the roots on gently rolling sward, with smaller-scale topography
  // returning only at the foot of the hill.
  const rootGround = 3.5 + hill + (lowland - 3.5) * smooth(115, 270, r);
  const cityBlend =
    smooth(310, 415, x) * (1 - smooth(955, 1100, x)) * (1 - smooth(350, 560, Math.abs(z)));
  const city = 4.2 + 1.5 * (noise(x / 190, z / 180) - 0.5);
  const plain = lerp(rootGround, city, cityBlend);
  // The Pelóri are not a tiny ring around the hill. The irregular principal ridge
  // continues across the eastern horizon, its southeast high massif suggesting
  // Taniquetil beyond Valimar. Heights are illustrative local scene units.
  const ridgeX = 1510 + 112 * Math.sin(z / 480) + 70 * Math.sin(z / 210 + 0.3);
  const ridge =
    490 * Math.exp(-(((x - ridgeX) / 245) ** 2)) * (0.34 + 0.78 * fractal(z / 145, x / 190));
  const peak = 304 * ellipse(x, z, 1685, 650, 200, 145, 0.48);
  const spurs =
    125 * ellipse(x, z, 1250, -1050, 490, 118, -0.72) +
    143 * ellipse(x, z, 1320, 985, 390, 114, 0.64) +
    96 * ellipse(x, z, 1360, -220, 330, 130, -0.55);
  const mountain = ridge + peak + spurs;
  const erosion = mountain * 0.3 * (fractal(x / 40, z / 40) - 0.5);
  const folded =
    15 * ellipse(x, z, -900, -650, 560, 305, -0.38) +
    18 * ellipse(x, z, -1060, 360, 470, 295, 0.58) +
    28 * ellipse(x, z, 450, -1260, 700, 295, 0.26);
  return (
    plain +
    mountain * smooth(1030, 1270, x) +
    erosion * smooth(1030, 1270, x) +
    folded * smooth(370, 850, r) * (1 - cityBlend)
  );
}

/** The restrained reconstructed track between Ezellohar and the western gate. */
function pathDistance(x: number, z: number) {
  const east = Math.hypot(z - 5 * Math.sin((x - 420) / 63), Math.max(0, 146 - x, x - 433));
  const approach = Math.hypot(x - (20 + 9 * Math.sin(z / 48)), Math.max(0, 115 - z, z - 370));
  return Math.min(east, approach);
}

function meadowTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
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
      const coarse = tile(x, z, 7),
        grain = tile(x, z, 29),
        fine = tile(x, z, 64);
      const strata = 0.5 + 0.5 * Math.sin(TAU * ((z * 6) / size + coarse * 1.3 + grain * 0.36));
      const rock = clamp(0.22 + 0.28 * coarse + 0.21 * grain + 0.13 * fine + 0.16 * strata);
      const grass = clamp(0.27 + 0.32 * grain + 0.25 * fine + 0.16 * tile(x, z, 12));
      const i = (z * size + x) * 4;
      data[i] = Math.round(rock * 255);
      data[i + 1] = Math.round(grass * 255);
      data[i + 2] = Math.round(coarse * 255);
      data[i + 3] = 255;
    }
  const t = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  t.colorSpace = NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

const GROVE_CENTERS = [
  [-590, 330, 105],
  [-490, 480, 110],
  [-740, -50, 135],
  [-360, -430, 100],
  [-580, -650, 140],
  [60, -540, 105],
  [350, -670, 145],
  [670, -670, 135],
  [1030, -510, 125],
  [770, 650, 130],
  [1040, 475, 112],
  [145, 740, 95],
  [-330, 790, 125],
] as const;

function groveDensity(x: number, z: number) {
  let d = 0;
  for (const [cx, cz, r] of GROVE_CENTERS) {
    const q = ((x - cx) / r) ** 2 + ((z - cz) / r) ** 2;
    if (q < 4.5) d = Math.max(d, Math.exp(-q));
  }
  return d;
}

function terrainGeometry(compact: boolean) {
  const n = compact ? 230 : 350;
  const count = (n + 1) ** 2;
  const heights = new Float32Array(count),
    pos = new Float32Array(count * 3),
    colors = new Float32Array(count * 3),
    uv = new Float32Array(count * 2);
  const axisX = (i: number) => {
    const u = (2 * i) / n - 1;
    return 2130 * (0.28 * u + 0.72 * u ** 3) + 250 * u * u;
  };
  const axisZ = (i: number) => {
    const u = (2 * i) / n - 1;
    return 2480 * (0.28 * u + 0.72 * u ** 3);
  };
  const xs = Array.from({ length: n + 1 }, (_, i) => axisX(i));
  const zs = Array.from({ length: n + 1 }, (_, i) => axisZ(i));
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) heights[j * (n + 1) + i] = valinorHeight(xs[i], zs[j]);
  const sample = (i: number, j: number) => heights[clamp(j, 0, n) * (n + 1) + clamp(i, 0, n)];
  const indices: number[] = [];
  const sward = new Color('#61754a');
  const lush = new Color('#778e54');
  const woodland = new Color('#344e37');
  const stone = new Color('#929285');
  const darkstone = new Color('#656963');
  const summit = new Color('#d5d7cd');
  const color = new Color();
  const rockColor = new Color();
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i,
        x = xs[i],
        z = zs[j],
        y = heights[k];
      const slope = Math.hypot(
        (sample(i + 1, j) - sample(i - 1, j)) / (xs[Math.min(n, i + 1)] - xs[Math.max(0, i - 1)]),
        (sample(i, j + 1) - sample(i, j - 1)) / (zs[Math.min(n, j + 1)] - zs[Math.max(0, j - 1)]),
      );
      const detail = fractal(x / 49, z / 49);
      pos.set([x, y, z], k * 3);
      uv.set([x / 11, z / 11], k * 2);
      color
        .copy(sward)
        .lerp(lush, detail * 0.83)
        .lerp(woodland, groveDensity(x, z) * 0.65);
      rockColor.copy(darkstone).lerp(stone, 0.32 + 0.68 * fractal(x / 34, z / 34));
      color.lerp(rockColor, smooth(0.21, 0.93, slope) * 0.81 + smooth(85, 210, y) * 0.16);
      color.lerp(
        summit,
        smooth(275, 440, y + 24 * (fractal(x / 43, z / 43) - 0.5)) *
          (0.45 + 0.55 * (1 - smooth(0.48, 1.7, slope))),
      );
      color.multiplyScalar(0.88 + 0.18 * detail);
      colors.set([color.r, color.g, color.b], k * 3);
      if (i < n && j < n) {
        const p = k + n + 1;
        indices.push(k, p, k + 1, k + 1, p, p + 1);
      }
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function terrainMaterial(texture: DataTexture) {
  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms['meadowDetail'] = { value: texture };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 meadowP; varying vec3 meadowNormal;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nmeadowP=position; meadowNormal=normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D meadowDetail; varying vec3 meadowP; varying vec3 meadowNormal;
${cinematicGroundGLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 weights=pow(abs(normalize(meadowNormal)),vec3(3.));weights/=max(dot(weights,vec3(1.)),.001);
        vec3 p=meadowP/11.;vec3 rockP=meadowP/vec3(23.,10.,21.);
        float stone=texture2D(meadowDetail,rockP.yz).r*weights.x+texture2D(meadowDetail,rockP.xz).r*weights.y+texture2D(meadowDetail,rockP.xy).r*weights.z;
        vec4 grassDetail=texture2D(meadowDetail,p.xz);
        float grass=grassDetail.g;
        float macro=texture2D(meadowDetail,meadowP.xz/98.3).b;
        float detailPatch=texture2D(meadowDetail,meadowP.xz/29.7+vec2(.23,.78)).b;
        float slope=1.-abs(normalize(meadowNormal).y);
        float side=smoothstep(.13,.46,slope);
        float bedding=.5+.27*sin(meadowP.y*.49+macro*7.+meadowP.x*.017)+.23*sin(meadowP.y*.86-detailPatch*8.+meadowP.z*.014);
        diffuseColor.rgb*=mix((.58+grass*.74)*(.77+.37*macro+.13*detailPatch)*(.77+.46*grassDetail.r),(.53+stone*.74)*(.80+.24*bedding+.18*macro),side);
        // These are narrow worn sward tracks rather than paved monumental avenues.
        float east=length(vec2(meadowP.z-5.*sin((meadowP.x-420.)/63.),max(max(146.-meadowP.x,meadowP.x-433.),0.)));
        float approach=length(vec2(meadowP.x-(20.+9.*sin(meadowP.z/48.)),max(max(115.-meadowP.z,meadowP.z-370.),0.)));
        float path=1.-smoothstep(2.2+detailPatch*.75,5.0+macro,min(east,approach));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.24,.17)*(.8+grass*.39),path*.73);
        float terrainRelief=mix((grass-.5)*1.2+(grassDetail.r-.5)*.65,
          (stone-.5)*2.3+(detailPatch-.5)*1.5,side)*(1.-path*.44);
        float terrainRoughness=mix(.84+.14*grass,.73+.23*stone,side);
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
  mat.customProgramCacheKey = () => 'valinor-meadow-v2-relief';
  return mat;
}

/** Broad crown with a restrained bark stem, not a cone silhouette. */
function treeGeometry() {
  const ico = new IcosahedronGeometry(1, 0);
  const p = ico.attributes['position'];
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      deform = 1 + 0.12 * Math.sin(x * 8 + y * 11 + z * 13);
    positions.push(x * 0.57 * deform, 0.67 + y * 0.39 * deform, z * 0.49 * deform);
    normals.push(x, y, z);
    const tint = 0.78 + 0.22 * (y * 0.5 + 0.5);
    colors.push(tint, tint, tint);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4,
      b = ((i + 1) * TAU) / 4;
    const p0 = [Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075],
      p1 = [Math.cos(b) * 0.075, 0, Math.sin(b) * 0.075];
    const p2 = [Math.cos(a) * 0.034, 0.66, Math.sin(a) * 0.034],
      p3 = [Math.cos(b) * 0.034, 0.66, Math.sin(b) * 0.034];
    for (const v of [p0, p2, p1, p1, p2, p3]) {
      positions.push(...v);
      normals.push(Math.cos((a + b) * 0.5), 0, Math.sin((a + b) * 0.5));
      colors.push(0.39, 0.28, 0.2);
    }
  }
  ico.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  return g;
}

function woodland(compact: boolean) {
  const total = compact ? 490 : 1150;
  const geo = treeGeometry();
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.98 });
  const mesh = new InstancedMesh(geo, mat, total);
  const obj = new Object3D(),
    c = new Color();
  const leaf = new Color('#7a8b56'),
    deep = new Color('#3d5938');
  let count = 0;
  for (let i = 0; i < total * 4 && count < total; i++) {
    const [cx, cz, r] = GROVE_CENTERS[i % GROVE_CENTERS.length];
    const a = hash(i, 12) * TAU,
      d = Math.sqrt(hash(i, 5)) * r;
    const x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d;
    if (
      Math.hypot(x, z) < 270 ||
      pathDistance(x, z) < 13 ||
      (x > 365 && x < 1090 && Math.abs(z) < 435)
    )
      continue;
    const h = 8 + 11 * hash(i, 19);
    obj.position.set(x, valinorHeight(x, z) - 0.15, z);
    obj.rotation.y = hash(i, 29) * TAU;
    obj.scale.set(h * (0.8 + 0.24 * hash(i, 39)), h, h * (0.79 + 0.25 * hash(i, 49)));
    obj.updateMatrix();
    c.copy(deep).lerp(leaf, hash(i, 57));
    mesh.setMatrixAt(count, obj.matrix);
    mesh.setColorAt(count, c);
    count++;
  }
  mesh.count = count;
  return {
    mesh,
    dispose() {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

function tuftGeometry() {
  const positions: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7 + hash(i, 2) * 0.45,
      d = 0.09 + hash(i, 3) * 0.2;
    const x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      h = 0.36 + 0.62 * hash(i, 5);
    const wx = Math.cos(a + Math.PI / 2) * 0.065,
      wz = Math.sin(a + Math.PI / 2) * 0.065;
    positions.push(
      x - wx,
      0,
      z - wz,
      x + wx,
      0,
      z + wz,
      x + Math.cos(a) * 0.19,
      h,
      z + Math.sin(a) * 0.19,
    );
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.computeVertexNormals();
  return g;
}

function meadows(compact: boolean) {
  const group = new Group();
  const tuft = tuftGeometry();
  const wind = { value: 0 };
  const mat = new MeshStandardMaterial({ roughness: 1, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms['valinorWind'] = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float valinorWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 bladeAnchor=instanceMatrix[3].xyz;
        float windPhase=valinorWind*.85+bladeAnchor.x*.081+bladeAnchor.z*.054;
        transformed.x+=position.y*position.y*.15*sin(windPhase);
        transformed.z+=position.y*position.y*.08*cos(windPhase*.73);
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => 'valinor-tuft-wind-v1';
  const amount = compact ? 1500 : 3800;
  const grass = new InstancedMesh(tuft, mat, amount);
  const flowerGeo = new IcosahedronGeometry(0.14, 0);
  const blossomMat = new MeshStandardMaterial({ roughness: 0.9 });
  const flowers = new InstancedMesh(flowerGeo, blossomMat, compact ? 90 : 230);
  const obj = new Object3D(),
    c = new Color();
  const young = new Color('#94a164'),
    old = new Color('#506e42');
  const ivory = new Color('#d9d5ad'),
    cream = new Color('#c6bb85');
  let count = 0,
    f = 0;
  for (let i = 0; i < amount * 5 && count < amount; i++) {
    const a = hash(i, 8) * TAU;
    const radius = 35 + 410 * Math.sqrt(hash(i, 26));
    const x = Math.cos(a) * radius,
      z = Math.sin(a) * radius;
    if (
      pathDistance(x, z) < 6 ||
      Math.hypot(x + 100, z) < 42 ||
      Math.hypot(x - 100, z) < 42 ||
      (x > 370 && Math.abs(z) < 80) ||
      hash(i, 111) > fractal(x / 32, z / 32) + 0.24
    )
      continue;
    const h = 1.0 + 1.6 * hash(i, 41);
    const y = valinorHeight(x, z);
    obj.position.set(x, y - 0.1, z);
    obj.rotation.y = hash(i, 59) * TAU;
    obj.scale.set(h, h * 0.83, h);
    obj.updateMatrix();
    c.copy(old).lerp(young, hash(i, 16));
    grass.setMatrixAt(count, obj.matrix);
    grass.setColorAt(count, c);
    count++;
    if (f < flowers.count && hash(i, 47) > 0.94 && Math.abs(z) > 42) {
      // A few tiny pale accents in the sward; no emissive flowers in darkness.
      obj.position.set(x + 0.19, y + h * 0.65, z - 0.12);
      obj.scale.setScalar(0.65 + 0.4 * hash(i, 3));
      obj.updateMatrix();
      c.copy(ivory).lerp(cream, hash(i, 12));
      flowers.setMatrixAt(f, obj.matrix);
      flowers.setColorAt(f, c);
      f++;
    }
  }
  grass.count = count;
  flowers.count = f;
  group.add(grass, flowers);
  return {
    group,
    update(time: number) {
      wind.value = time;
    },
    dispose() {
      grass.dispose();
      flowers.dispose();
      tuft.dispose();
      flowerGeo.dispose();
      mat.dispose();
      blossomMat.dispose();
    },
  };
}

/** Shallow vessels suggest the gathered dew; their exact placement is interpretive. */
function dewVessels() {
  const root = new Group();
  root.name = 'Interpretive dew collecting vessels';
  const basinGeometry = new LatheGeometry(
    [
      new Vector2(0, 0.33),
      new Vector2(1.9, 0.33),
      new Vector2(2.15, 0.43),
      new Vector2(2.75, 1.1),
      new Vector2(3.65, 1.67),
      new Vector2(3.7, 1.78),
      new Vector2(3.44, 1.87),
      new Vector2(3.27, 1.7),
      new Vector2(2.55, 0.95),
      new Vector2(0.3, 0.7),
      new Vector2(0, 0.7),
    ],
    24,
  );
  const pedestalGeometry = new CylinderGeometry(0.95, 1.55, 1.35, 12);
  const waterGeometry = new CircleGeometry(3.15, 32);
  const basinMaterial = new MeshStandardMaterial({
    color: '#b8b6a5',
    roughness: 0.42,
    metalness: 0.12,
    side: DoubleSide,
  });
  const pedestalMaterial = new MeshStandardMaterial({ color: '#aaa99b', roughness: 0.84 });
  const waterMaterial = new MeshStandardMaterial({
    color: '#aeb8b3',
    roughness: 0.17,
    metalness: 0.37,
    side: DoubleSide,
  });
  for (const x of [-123, 123]) {
    const z = 65,
      base = valinorHeight(x, z);
    const pedestal = new Mesh(pedestalGeometry, pedestalMaterial);
    pedestal.position.set(x, base + 0.55, z);
    const bowl = new Mesh(basinGeometry, basinMaterial);
    bowl.position.set(x, base + 1.2, z);
    const water = new Mesh(waterGeometry, waterMaterial);
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, base + 2.85, z);
    root.add(pedestal, bowl, water);
  }
  return {
    root,
    dispose() {
      basinGeometry.dispose();
      pedestalGeometry.dispose();
      waterGeometry.dispose();
      basinMaterial.dispose();
      pedestalMaterial.dispose();
      waterMaterial.dispose();
      root.clear();
    },
  };
}

export function createValinorEnvironment(compact: boolean): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'Valinor plain, Ezellohar and the distant Pelóri';
  const texture = meadowTexture();
  const geometry = terrainGeometry(compact);
  const material = terrainMaterial(texture);
  const ground = new Mesh(geometry, material);
  ground.name = 'Unbroken green hill and eastern mountain range';
  ground.receiveShadow = true;
  root.add(ground);
  const woods = woodland(compact);
  root.add(woods.mesh);
  const meadow = meadows(compact);
  root.add(meadow.group);
  const dew = dewVessels();
  root.add(dew.root);
  return {
    root,
    update(_phase, time) {
      void _phase;
      meadow.update(time);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      woods.dispose();
      meadow.dispose();
      dew.dispose();
      root.clear();
    },
  };
}
