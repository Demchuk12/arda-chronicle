import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
  type MeshStandardMaterial,
} from 'three';

/** One small periodic tile per local stage: porous stone, longitudinal fibres,
 * weathered clay/metal, and mineral veins. Linear data, not baked lighting. */
export const cinematicSurfaceSize = 128;
export const surfaceKind = {
  plain: 0,
  stone: 1,
  tile: 2,
  timber: 3,
  metal: 4,
  canvas: 5,
  foliage: 6,
} as const;
type SurfaceKind = (typeof surfaceKind)[keyof typeof surfaceKind];
export function cinematicSurfacePixels() {
  const size = cinematicSurfaceSize;
  const data = new Uint8Array(size * size * 4);
  const hash = (x: number, y: number, seed: number) => {
    let n = Math.imul(x + 1, 198491317) ^ Math.imul(y + 1, 6542989) ^ Math.imul(seed, 357239);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  function noise(x: number, y: number, nx: number, ny: number, seed: number) {
    const ix = Math.floor(x * nx),
      iy = Math.floor(y * ny);
    const s = smooth(x * nx - ix),
      t = smooth(y * ny - iy);
    const h = (i: number, j: number) => hash((i + nx) % nx, (j + ny) % ny, seed);
    return lerp(lerp(h(ix, iy), h(ix + 1, iy), s), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), s), t);
  }
  const byte = (v: number) => Math.round(255 * Math.max(0, Math.min(1, v)));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const i = (y * size + x) * 4;
      const broad = noise(u, v, 4, 4, 11);
      const grains = noise(u, v, 16, 16, 31);
      const grit = noise(u, v, 64, 64, 42);
      const pores = Math.max(0, (0.28 - grit) * 1.32);
      data[i] = byte(0.32 + 0.36 * broad + 0.36 * grains + 0.14 * grit - pores);
      const fibres = noise(u, v, 32, 4, 59);
      const knots = noise(u, v, 6, 3, 21);
      data[i + 1] = byte(
        0.42 + 0.28 * fibres + 0.2 * knots + 0.15 * Math.sin(2 * Math.PI * (u * 24 + knots * 0.55)),
      );
      data[i + 2] = byte(0.18 + 0.44 * noise(u, v, 9, 7, 73) + 0.26 * grains + 0.14 * grit);
      const vein = Math.abs(Math.sin(2 * Math.PI * (u * 2 + v + broad * 0.52 + 0.16 * grains)));
      data[i + 3] = byte(1 - Math.pow(1 - vein, 6));
    }
  }
  return data;
}

export function createCinematicSurfaceTexture() {
  const texture = new DataTexture(
    cinematicSurfacePixels(),
    cinematicSurfaceSize,
    cinematicSurfaceSize,
    RGBAFormat,
    UnsignedByteType,
  );
  texture.name = 'Cinematic material microrelief';
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

interface SurfaceOptions {
  /** Authored local units across the texture tile, not a real-world dimension. */
  period: number;
  kind: SurfaceKind | 'attribute';
  /** Cut courses only where an authored building has masonry. */
  course?: number;
  /** Monolithic shaped rock or decorative stone instead of masonry courses. */
  vein?: boolean;
  /** Preserve authored emissive apertures rather than roughening them. */
  mask?: string;
}

const functions = /* glsl */ `
  vec4 surfaceSample(vec3 p,vec3 n){
    vec3 w=pow(abs(normalize(n)),vec3(5.)); w/=max(.001,w.x+w.y+w.z);
    return texture2D(cinematicMaterialMap,p.zy)*w.x+
      texture2D(cinematicMaterialMap,p.xz)*w.y+
      texture2D(cinematicMaterialMap,p.xy)*w.z;
  }
  float surfaceJoint(float v,float halfWidth){
    float x=abs(fract(v-.5)-.5);
    float aa=max(.014,fwidth(v)*.58);
    return (1.-smoothstep(max(0.,halfWidth-aa),halfWidth+aa,x))*
      (1.-smoothstep(.45,1.25,fwidth(v)));
  }
  // View-space surface gradient from the same scalar used for relief. An
  // actual normal perturbation respects the object's animated orientation.
  vec3 surfaceNormal(vec3 p,vec3 n,float h){
    vec3 px=dFdx(p),py=dFdy(p);
    vec3 r1=cross(py,n),r2=cross(n,px);
    float det=dot(px,r1);
    vec3 gradient=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)/max(abs(det),.00001);
    gradient/=max(1.,length(gradient)*4.0);
    return normalize(n-gradient);
  }
`;

/** One map and one material per existing merged mesh: no extra render pass,
 * geometry or lights. Object-local coordinates move with each fracture. */
export function applyCinematicSurface(
  material: MeshStandardMaterial,
  texture: DataTexture,
  options: SurfaceOptions,
) {
  const { period, kind, course = 0, vein = false, mask = '1.' } = options;
  const baseCompile = material.onBeforeCompile;
  const baseKey = material.customProgramCacheKey();
  const attribute = kind === 'attribute';
  // Tiny leaves already have normal/roughness from the mesh, and a single
  // colour sample can break up broad crowns. Avoid compiling the architecture
  // shader and six projected reads across entire groves.
  if (kind === surfaceKind.foliage) {
    material.onBeforeCompile = (shader, renderer) => {
      baseCompile.call(material, shader, renderer);
      shader.uniforms['cinematicMaterialMap'] = { value: texture };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLeafPoint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeafPoint=position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D cinematicMaterialMap; varying vec3 vLeafPoint;',
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 leafUV=(vLeafPoint.xz+vLeafPoint.y*vec2(.31,.47))/${period.toFixed(3)};
          vec4 detail=texture2D(cinematicMaterialMap,leafUV);
          float leaves=smoothstep(.24,.77,detail.g);
          diffuseColor.rgb*=mix(vec3(.59,.67,.54),vec3(1.29,1.25,1.08),leaves)*(.80+.39*detail.b);`,
        );
    };
    material.customProgramCacheKey = () => baseKey + ':cinematic-foliage-v2:' + period;
    return;
  }
  material.onBeforeCompile = (shader, renderer) => {
    baseCompile.call(material, shader, renderer);
    shader.uniforms['cinematicMaterialMap'] = { value: texture };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSurfacePoint,vSurfaceNormal;
        ${attribute ? 'attribute float surfaceKind; varying float vSurfaceKind;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSurfacePoint=position; vSurfaceNormal=normal;
        ${attribute ? 'vSurfaceKind=surfaceKind;' : ''}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D cinematicMaterialMap;
        varying vec3 vSurfacePoint,vSurfaceNormal;
        ${attribute ? 'varying float vSurfaceKind;' : ''}
        ${functions}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float materialKind=${attribute ? 'floor(vSurfaceKind+.5)' : kind.toFixed(1)};
        float surfaceMask=${mask};
        vec3 materialN=normalize(vSurfaceNormal);
        vec3 materialP=vSurfacePoint/${period.toFixed(3)};
        vec4 materialGrain=surfaceSample(materialP,materialN);
        vec2 coarseUV=(materialP.xz+materialP.y*vec2(.39,.27))*.32+vec2(.17,.71);
        vec4 materialCoarse=texture2D(cinematicMaterialMap,coarseUV);
        float wall=1.-smoothstep(.22,.68,abs(materialN.y));
        // Staggered joints, anti-aliased in screen space. They disappear on
        // distant shots rather than shimmering against the moving camera.
        float along=abs(materialN.x)>abs(materialN.z)?vSurfacePoint.z:vSurfacePoint.x;
        float row=vSurfacePoint.y/${(course || period).toFixed(3)};
        float mortar=0.;
        ${
          course > 0
            ? `float stagger=mod(floor(row),2.)*.5;
          mortar=max(surfaceJoint(row,.055),surfaceJoint(along/${(2.1 * course).toFixed(3)}+stagger,.03))*wall;
          float pavement=max(surfaceJoint(vSurfacePoint.x/${(2.6 * course).toFixed(3)},.026),
            surfaceJoint(vSurfacePoint.z/${(2.6 * course).toFixed(3)},.026));
          mortar=max(mortar,pavement*(1.-wall)*.8);`
            : ''
        }
        float stoneHeight=(materialGrain.r-.5)*.7+(materialCoarse.r-.5)*.85;
        float colourGrain=(.70+.55*materialCoarse.r)*(.75+.45*materialGrain.r);
        ${
          vein
            ? `float mineral=(1.-materialGrain.a)*.55+(1.-materialCoarse.a)*.35;
          stoneHeight-=mineral*.19; colourGrain*=1.-mineral*.20;`
            : ''
        }
        float textureHeight=0.,textureRoughness=roughness,textureMetalness=metalness;
        vec3 textureTint=vec3(1.);
        if(materialKind==1.){
          textureTint=vec3(colourGrain*(1.-.20*mortar));
          textureTint*=mix(vec3(.86,.92,1.02),vec3(1.12,1.04,.89),materialCoarse.b);
          textureHeight=(stoneHeight-.32*mortar)*${(period * 0.012).toFixed(3)};
          textureRoughness=clamp(.68+.31*materialGrain.r+.12*mortar,.60,.99);
          textureMetalness=.015;
        }else if(materialKind==2.){
          float tileRows=surfaceJoint((vSurfacePoint.y+(vSurfacePoint.x+vSurfacePoint.z)*.18)*1.24,.065);
          float tileColumns=surfaceJoint(along*1.18+mod(floor(vSurfacePoint.y*1.24),2.)*.5,.038);
          float tileSeams=max(tileRows,tileColumns*.8);
          textureTint=vec3((.65+.64*materialCoarse.b)*(.83+.30*materialGrain.r)*(1.-.30*tileSeams));
          textureHeight=((materialGrain.b-.5)*.5-.38*tileSeams)*${(period * 0.012).toFixed(3)};
          textureRoughness=.49+.30*materialGrain.b; textureMetalness=.025;
        }else if(materialKind==3.){
          float fibre=materialGrain.g;
          textureTint=vec3((.65+.65*fibre)*(.78+.40*materialCoarse.g));
          textureHeight=(fibre-.5)*${(period * 0.015).toFixed(3)};
          textureRoughness=.72+.20*materialGrain.g; textureMetalness=.0;
        }else if(materialKind==4.){
          // Weathered metallic ornaments with restrained oxide, not golden paint.
          float worn=materialGrain.b*.64+materialCoarse.b*.36;
          textureTint=mix(vec3(.64,.70,.73),vec3(1.13,1.07,.97),smoothstep(.29,.72,worn));
          textureHeight=(materialGrain.r-.5)*${(period * 0.0045).toFixed(3)};
          textureRoughness=.34+.43*(1.-worn); textureMetalness=.24+.25*worn;
        }else if(materialKind==5.){
          textureTint=vec3(.86+.20*materialGrain.g+.10*materialGrain.r);
          textureHeight=(materialGrain.g-.5)*${(period * 0.008).toFixed(3)};
          textureRoughness=.91+.07*materialGrain.g; textureMetalness=0.;
        }
        diffuseColor.rgb*=mix(vec3(1.),textureTint,surfaceMask);
        textureHeight*=surfaceMask;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,textureRoughness,surfaceMask);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor=mix(metalnessFactor,textureMetalness,surfaceMask);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal=surfaceNormal(-vViewPosition,normal,textureHeight);`,
      );
  };
  material.customProgramCacheKey = () =>
    baseKey + ':cinematic-surface-v2:' + [period, kind, course, vein, mask].join(':');
}
