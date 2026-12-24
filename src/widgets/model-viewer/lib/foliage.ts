import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshDepthMaterial,
  RGBADepthPacking,
  type IUniform,
} from 'three';

/** Side of one picture in pixels. */
const SIDE = 256;
/** What a square shows, from left to right on the sheet. Keep in step with tools/cities/kit.py. */
const [BROAD, NEEDLES, BLADES, FLAME, SMOKE, SORTS] = [0, 1, 2, 3, 4, 5];
/** Whether a square of `kind` is a cloud of smoke, which needs the see-through material. */
export const isSmoke = (sort: number) => sort % 8 === SMOKE;

/** Leaves on the far side of a crown shrink to a point: the near side hides them, and each layer costs time. */
const HIDDEN = /* glsl */ `
  vec3 eyeward=-normalize((modelViewMatrix*vec4(position,1.)).xyz);
  if(sort<1.5&&dot(normalize(normalMatrix*normal),eyeward)<-.3)corner=vec2(0.);`;

/**
 * Turns a square of leaves towards the eye or the sun and moves it closer by a share of its size.
 * Its corners share one place, see `sprays` in kit.py.
 */
export const openSpray = (closer: number, hand = 1) => /* glsl */ `
bool spray=_kind.x>7.5&&_kind.x<8.5&&_kind.y>.5;
if(spray){
  float around=floor(_kind.z/8.)*.2026834;
  float sort=mod(_kind.z,8.);
  vec2 corner=mat2(cos(around),sin(around),-sin(around),cos(around))*_uv*.02;
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 above=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  ${closer > 0 ? HIDDEN : ''}
  transformed+=(right*corner.x*${hand.toFixed(1)}+above*corner.y+back*(sort>3.5?0.:_kind.y*${(closer * 0.05).toFixed(4)}))/length(modelMatrix[0].xyz);
}`;

/** One spot of a square: shade, two tilts and cover. */
export const LEAF_AT = /* glsl */ `
uniform sampler2D leaves;
float sortOf(vec4 kind){return mod(floor(kind.z+.5),8.);}
float halfOf(vec4 kind){return sortOf(kind)>3.5?.01*kind.y*kind.y:.05*kind.y;}
vec4 leafAt(vec2 metres,vec4 kind){
  vec2 p=clamp(metres/halfOf(kind),-1.,1.)*.49+.5;
  return texture2D(leaves,vec2((p.x+sortOf(kind))/${SORTS}.,p.y));
}`;

/** Repeatable numbers between 0 and 1. */
function numbers(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function paint() {
  const data = new Uint8Array(SIDE * SIDE * SORTS * 4);
  for (let i = 0; i < data.length; i += 4) data.set([120, 128, 128, 0], i);
  const random = numbers(7);
  const between = (low: number, high: number) => low + (high - low) * random();

  /** One leaf from its stalk, in a square from -1 to 1. */
  function leaf(
    [x, y]: readonly [number, number],
    turn: number,
    [long, wide]: readonly [number, number],
    shade: number,
    sheet: number,
  ) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [tiltX, tiltY] = [between(-1, 1), between(-1, 1)];
    const toPixel = (v: number) => Math.round((v * 0.5 + 0.5) * SIDE);
    const reach = long + wide;
    for (let j = Math.max(1, toPixel(y - reach)); j < Math.min(SIDE - 1, toPixel(y + reach)); j++) {
      for (
        let i = Math.max(1, toPixel(x - reach));
        i < Math.min(SIDE - 1, toPixel(x + reach));
        i++
      ) {
        const u = ((i + 0.5) / SIDE) * 2 - 1 - x;
        const v = ((j + 0.5) / SIDE) * 2 - 1 - y;
        const along = (u * c + v * s) / long;
        const across = (v * c - u * s) / wide;
        if (along < 0 || along > 1) continue;
        if (Math.abs(across) > Math.sin(Math.PI * along ** 0.8)) continue;
        // The halves of a leaf fold up from the rib.
        const fold = across > 0 ? 0.45 : -0.45;
        const light = shade * (0.86 + 0.14 * along) * (Math.abs(across) < 0.12 ? 1.12 : 1);
        data.set(
          [
            Math.min(255, light * 255),
            128 + 110 * Math.max(-1, Math.min(1, tiltX * 0.7 - s * fold)),
            128 + 110 * Math.max(-1, Math.min(1, tiltY * 0.7 + c * fold)),
            255,
          ],
          (j * SIDE * SORTS + i + sheet * SIDE) * 4,
        );
      }
    }
  }

  const broad = 380;
  for (let k = 0; k < broad; k++) {
    // Leaves drawn later lie nearer to the eye and catch more light.
    const near = k / broad;
    const a = between(0, 2 * Math.PI);
    const r = 0.8 * Math.sqrt(random()) * (1 - 0.25 * near) * (0.8 + 0.2 * Math.sin(5 * a + 1));
    const long = between(0.12, 0.19);
    leaf(
      [r * Math.cos(a), r * Math.sin(a)],
      a + between(-1.1, 1.1),
      [long, long * between(0.24, 0.34)],
      0.22 + 0.46 * near + between(0, 0.18),
      BROAD,
    );
  }
  const twigs = 15;
  for (let k = 0; k < twigs; k++) {
    // Twigs hang from the middle to both sides like the end of a bough.
    const near = k / twigs;
    const side = k % 2 ? 1 : -1;
    const sag = between(-0.95, 0.35);
    const long = between(0.6, 0.92);
    for (let n = 0; n < 34; n++) {
      const t = (n / 34) ** 0.9;
      const x = side * long * t * Math.cos(sag);
      const y = 0.2 + long * t * Math.sin(sag) - 0.22 * t * t;
      const way = Math.atan2(Math.sin(sag) - 0.4 * t, side * Math.cos(sag));
      for (const hand of [-1, 1]) {
        leaf(
          [x, y],
          way + hand * between(0.5, 1),
          [between(0.13, 0.2) * (1.1 - 0.5 * t), 0.017],
          0.32 + 0.36 * near + between(0, 0.2),
          NEEDLES,
        );
      }
    }
  }
  for (let k = 0; k < 60; k++) {
    // Blades fan out from one foot, short ones in front.
    const near = k / 60;
    const x = between(-0.42, 0.42);
    const lean = Math.PI / 2 - x * 0.9 + between(-0.32, 0.32);
    const long = between(0.75, 1.75) * (1 - 0.45 * near);
    const shade = 0.34 + 0.3 * near + between(0, 0.2);
    leaf([x, -0.94], lean, [long, between(0.022, 0.042)], shade, BLADES);
  }
  const rise = numbers(21);
  const bumps = Array.from({ length: 34 }, () => {
    const a = rise() * 2 * Math.PI;
    const r = 0.56 * Math.sqrt(rise());
    return [r * Math.cos(a), r * Math.sin(a), 0.2 + 0.24 * rise()] as const;
  });
  for (let j = 1; j < SIDE - 1; j++) {
    for (let i = 1; i < SIDE - 1; i++) {
      const x = ((i + 0.5) / SIDE) * 2 - 1;
      const y = ((j + 0.5) / SIDE) * 2 - 1;
      const at = (sheet: number) => (j * SIDE * SORTS + i + sheet * SIDE) * 4;
      // A tongue of fire: round below, drawn out and swaying above.
      const t = (y + 0.94) / 1.86;
      if (t > 0 && t < 1) {
        const sway = 0.12 * Math.sin(5.2 * t + 0.4) * t;
        const wide = 0.62 * Math.sin(Math.PI * t ** 0.52) ** 0.85 * (1 - 0.35 * t);
        const lick = 0.055 * Math.sin(19 * t + 5 * x) * t;
        const inner = 1 - Math.abs(x - sway + lick) / Math.max(wide, 0.001);
        if (inner > 0) {
          const heat = Math.min(1, inner * 1.5) * (1 - 0.72 * t);
          data.set([255 * Math.min(1, 0.12 + 1.05 * heat), 128, 128, 255], at(FLAME));
        }
      }
      // A puff is a heap of soft balls, lit from above.
      let cover = 0;
      let light = 0;
      for (const [u, v, r] of bumps) {
        const d = Math.hypot(x - u, y - v) / r;
        if (d >= 1) continue;
        const part = (1 - d * d) ** 2;
        cover += part;
        light += part * (0.5 + (0.42 * (y - v)) / r + 0.16 * v);
      }
      if (cover <= 0) continue;
      const edge = Math.max(0, 1 - Math.hypot(x, y) ** 3);
      const shade = Math.max(0, Math.min(1, light / cover));
      data.set([shade * 255, 128, 128, 255 * edge * (1 - Math.exp(-0.8 * cover))], at(SMOKE));
    }
  }
  return data;
}

/** Leaves, needles, grass, fire and smoke of every model, drawn once by the site itself. */
export function leafSheet(): DataTexture {
  const sheet = new DataTexture(paint(), SIDE * SORTS, SIDE);
  sheet.magFilter = LinearFilter;
  sheet.minFilter = LinearMipmapLinearFilter;
  sheet.generateMipmaps = true;
  sheet.needsUpdate = true;
  return sheet;
}

/** Lets the sun through between the leaves. The shadow map draws back faces, so the squares are mirrored. */
export function leafShadow(leaves: IUniform<DataTexture>): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  material.onBeforeCompile = (shader) => {
    shader.uniforms['leaves'] = leaves;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 _uv;
attribute vec4 _kind;
varying vec2 vMetres;
varying vec4 vKind;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vMetres=_uv*.02;
vKind=_kind;
${openSpray(-0.2, -1)}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vMetres;
varying vec4 vKind;
${LEAF_AT}`,
      )
      .replace(
        '#include <alphatest_fragment>',
        'if(int(vKind.x+.5)==8&&vKind.y>.5&&(sortOf(vKind)>1.5||leafAt(vMetres,vKind).a<.45))discard;',
      );
  };
  return material;
}
