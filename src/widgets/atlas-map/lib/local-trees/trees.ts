import {
  BufferGeometry,
  Color,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three';
import { chance } from '@shared/lib';
import { growTree, LAURELIN, TELPERION, type CrownLeaf } from '../two-trees';

type Height = (x: number, z: number) => number;

export const TELPERION_POSITION = [-100, 0] as const;
export const LAURELIN_POSITION = [100, 0] as const;
export const TELPERION_HEIGHT = 185;
export const LAURELIN_HEIGHT = 160;

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Same silver/gold drain windows as local Valinor atmosphere. */
export function treeVitality(phase: number, golden: boolean) {
  return 1 - (golden ? smooth(0.44, 0.69, phase) : smooth(0.39, 0.64, phase));
}

const sagCode = `
uniform float treePhase, treeClock, treeHeight, treeGolden;
float vigour(float p){
  return 1.-mix(smoothstep(.39,.64,p),smoothstep(.44,.69,p),treeGolden);
}
vec3 boughSag(vec3 a,float p){
  float wither=1.-vigour(p);
  float level=smoothstep(treeHeight*.19,treeHeight*.96,a.y);
  float distance=smoothstep(treeHeight*.035,treeHeight*.38,length(a.xz));
  // Roots and main stem stay intact. The long exposed branches bow under
  // their own weight as sap drains; this is not whole-tree scaling.
  float sag=wither*level*(.20+.80*distance)*treeHeight*mix(.100,.148,treeGolden);
  return a+vec3(-a.x*.035*wither*level,-sag,-a.z*.035*wither*level);
}
`;

interface TreeUniforms {
  phase: { value: number };
  clock: { value: number };
  height: { value: number };
  golden: { value: number };
}

function wireUniforms(shader: { uniforms: Record<string, unknown> }, u: TreeUniforms) {
  shader.uniforms['treePhase'] = u.phase;
  shader.uniforms['treeClock'] = u.clock;
  shader.uniforms['treeHeight'] = u.height;
  shader.uniforms['treeGolden'] = u.golden;
}

function barkMaterial(golden: boolean, uniforms: TreeUniforms) {
  const material = new MeshStandardMaterial({
    color: new Color().setRGB(golden ? 0.27 : 0.22, golden ? 0.22 : 0.25, golden ? 0.13 : 0.25),
    roughness: 0.91,
    metalness: 0.015,
  });
  material.onBeforeCompile = (shader) => {
    wireUniforms(shader, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBark;
        varying vec2 vBarkGrain;
        ${sagCode}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBark=position;
        vBarkGrain=uv;
        transformed=boughSag(position,treePhase);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBark;
        varying vec2 vBarkGrain;
        ${sagCode}
        float grain(vec2 p){return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5453);}
        float barkNoise(vec2 p){
          vec2 q=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          float n=mix(mix(grain(q),grain(q+vec2(1.,0.)),f.x),
            mix(grain(q+vec2(0.,1.)),grain(q+vec2(1.)),f.x),f.y);
          return mix(n,.5,smoothstep(.3,1.2,max(fwidth(p.x),fwidth(p.y))));
        }
        // Derivative-based relief follows the deformed branch but stays
        // indexed to its original bark, including through the withering.
        vec3 barkNormal(vec3 p,vec3 n,float h){
          vec3 px=dFdx(p),py=dFdy(p),r1=cross(py,n),r2=cross(n,px);
          float det=dot(px,r1);
          vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)/max(abs(det),.00001);
          return normalize(n-g/max(1.,length(g)*5.6));
        }
        float wounded(vec3 p){
          // The source describes spear wounds, not their exact location or
          // shape. Irregular bark split on the near-facing low trunk.
          float target=treeHeight*.16;
          float drift=sin(p.y*.78)*.48+sin(p.y*1.9)*.15;
          float slit=1.-smoothstep(.40,1.20,abs(p.x+drift));
          float taper=1.-smoothstep(3.8,10.0,abs(p.y-target));
          float face=smoothstep(3.0,6.0,p.z);
          float woundAmount=smoothstep(.33,.40,treePhase);
          return slit*taper*face*woundAmount;
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float coarse=barkNoise(vec2(vBarkGrain.x*28.,vBark.y*.11));
        float fine=barkNoise(vec2(vBarkGrain.x*110.,vBark.y*.26));
        float ridge=vBarkGrain.x*24.+.24*coarse+.045*sin(vBark.y*.43);
        float dist=abs(fract(ridge-.5)-.5);
        float aa=max(.015,.7*fwidth(ridge));
        float fissure=(1.-smoothstep(.045,.14+aa,dist))*(1.-smoothstep(.40,1.2,fwidth(ridge)));
        float grainShade=.78+.30*coarse+.16*fine-.32*fissure;
        float barkHeight=.12*(coarse-.5)+.035*(fine-.5)-.085*fissure-.10*wounded(vBark);
        diffuseColor.rgb*=grainShade;
        diffuseColor.rgb*=mix(.60,1.,vigour(treePhase));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.013,.012),wounded(vBark)*.93);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor=clamp(.76+.18*fissure+.10*coarse+.10*(1.-vigour(treePhase)),.7,1.);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal=barkNormal(-vViewPosition,normal,barkHeight);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 sap=mix(vec3(.24,.32,.35),vec3(.55,.31,.058),treeGolden);
        totalEmissiveRadiance+=sap*wounded(vBark)*vigour(treePhase)*.37;`,
      );
  };
  material.customProgramCacheKey = () => 'arda-valinor-bark-sag-v2';
  return material;
}

/** Six bent facets rather than textured spheres: each leaf has a spine and
 * a distinct upper/under surface. Laurelin has the longer pendant form. */
function leafGeometry(golden: boolean) {
  const width = golden ? 0.43 : 0.62;
  const vertices = [
    [0, -1.0, 0],
    [width, -0.31, 0.03],
    [width * 0.74, 0.43, 0.01],
    [0, 1.0, -0.09],
    [-width * 0.74, 0.43, 0.01],
    [-width, -0.31, 0.03],
    [0, 0, 0.19],
  ];
  const indices = [];
  for (let i = 0; i < 6; i++) indices.push(i, (i + 1) % 6, 6);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices.flat(), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function blossomGeometry(golden: boolean) {
  // Silver blossoms spread in an open corona; Laurelin wears small hanging
  // golden, bell-like clusters, distinct from its long pointed leaves.
  const vertices: number[] = [];
  const faces: number[] = [];
  const n = 6;
  for (let k = 0; k < n; k++) {
    const a = (k * Math.PI * 2) / n;
    const b = a + (Math.PI * 2) / n;
    const i = vertices.length / 3;
    if (golden) {
      vertices.push(
        0,
        0.65,
        0,
        Math.cos(a) * 0.28,
        0.08,
        Math.sin(a) * 0.28,
        Math.cos(b) * 0.28,
        0.08,
        Math.sin(b) * 0.28,
        Math.cos(a) * 0.5,
        -0.58,
        Math.sin(a) * 0.5,
        Math.cos(b) * 0.5,
        -0.58,
        Math.sin(b) * 0.5,
      );
      faces.push(i, i + 2, i + 1, i + 1, i + 2, i + 4, i + 1, i + 4, i + 3);
    } else {
      const m = a + Math.PI / n;
      vertices.push(
        0,
        0,
        0,
        Math.cos(a) * 0.44,
        0.1,
        Math.sin(a) * 0.44,
        Math.cos(m) * 0.92,
        0.17,
        Math.sin(m) * 0.92,
        Math.cos(b) * 0.44,
        0.1,
        Math.sin(b) * 0.44,
      );
      faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function foliageMaterial(uniforms: TreeUniforms, flowers: boolean) {
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: flowers ? 0.76 : 0.88,
    metalness: 0.01,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    wireUniforms(shader, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 leafState;
        attribute vec3 leafMotion;
        varying float vLeafLife;
        varying float vLeafFall;
        varying float vLeafShade;
        varying vec2 vLeafLocal;
        ${sagCode}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float elapsed=clamp((treePhase-leafState.x)/leafState.y,0.,1.);
        float flutter=sin(treeClock*(1.7+leafMotion.y)+leafMotion.x);
        float angle=flutter*.18*(1.-elapsed)+elapsed*(2.3+leafMotion.x*.72);
        transformed.yz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*transformed.yz;
        vLeafLocal=position.xy;
        vLeafFall=elapsed;
        vLeafShade=leafMotion.z;
        vLeafLife=vigour(treePhase)*(1.-smoothstep(0.,.43,elapsed));`,
      )
      .replace(
        '#include <project_vertex>',
        `
        vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          vec3 anchor=instanceMatrix[3].xyz;
          mvPosition=instanceMatrix*mvPosition;
          vec3 attached=boughSag(anchor,treePhase);
          vec3 broken=boughSag(anchor,leafState.x);
          float elapsed2=clamp((treePhase-leafState.x)/leafState.y,0.,1.);
          float release=step(leafState.x,treePhase);
          // Airborne leaves flutter about a falling ballistic path. Each
          // has an individually sampled ground elevation at its landing.
          vec3 fall=broken+vec3(leafState.z*elapsed2,
            0.,leafState.z*.38*elapsed2);
          fall.y=mix(broken.y,leafState.w,elapsed2*elapsed2);
          fall.x+=sin(elapsed2*9.+leafMotion.x)*1.25*sin(elapsed2*3.14159);
          fall.z+=cos(elapsed2*7.+leafMotion.x)*1.7*sin(elapsed2*3.14159);
          mvPosition.xyz+=mix(attached,fall,release)-anchor;
        #endif
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;
      `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vLeafLife;
        varying float vLeafFall;
        varying float vLeafShade;
        varying vec2 vLeafLocal;
        uniform float treeGolden;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float back=gl_FrontFacing?0.:1.;
        vec3 underside=mix(vec3(.58,.66,.69),vec3(.69,.41,.065),treeGolden);
        underside*=.72+.37*vLeafShade;
        vec3 live=mix(diffuseColor.rgb,underside,back*${flowers ? '0.22' : '0.73'});
        ${
          flowers
            ? ''
            : `
        // Gentle variation across the blade and faint curved secondary veins
        // keep the enlarged portrait foliage from reading as flat paper.
        float x=abs(vLeafLocal.x),y=vLeafLocal.y;
        float spine=1.-smoothstep(.014,.037,x);
        float secondary=1.-smoothstep(.025,.075,abs(sin((y+x*(.70+.22*y))*16.)));
        float edge=smoothstep(.10,.48,x);
        live*=.83+.17*(1.-edge)+.12*spine+.07*secondary*(1.-edge);
        `
        }
        vec3 dry=mix(vec3(.055,.061,.047),vec3(.085,.065,.034),treeGolden);
        dry*=mix(1.,.68,smoothstep(.38,1.,vLeafFall));
        diffuseColor.rgb=mix(dry,live,vLeafLife);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 gleam=mix(vec3(.30,.40,.44),vec3(.63,.31,.052),treeGolden);
        totalEmissiveRadiance+=gleam*vLeafLife*(.66+.53*vLeafShade)*(${flowers ? '0.70' : '0.27'}+.43*(gl_FrontFacing?0.:1.));`,
      );
  };
  material.customProgramCacheKey = () => 'arda-valinor-foliage-' + (flowers ? 'blossom' : 'leaf');
  return material;
}

interface Crown {
  root: Group;
  wood: Mesh;
  leaves: InstancedMesh;
  blossoms: InstancedMesh;
  last: Group;
  uniforms: TreeUniforms;
  materials: MeshStandardMaterial[];
}

/** Place foliage at the real terminal branches of the project's grown trees.
 * Each instanced leaf has independent orientation, release, gravity duration,
 * drift and terrain-aware landing. Vertex animation avoids 16k CPU transforms
 * and repeated matrix uploads per frame. */
function populate(
  points: CrownLeaf[],
  root: Group,
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  uniforms: TreeUniforms,
  heightAt: Height,
  golden: boolean,
  flowers: boolean,
  seed: number,
  compact: boolean,
) {
  const rng = chance(seed);
  const count = points.length;
  const instances = new InstancedMesh(geometry, material, count);
  instances.name = golden
    ? flowers
      ? 'Laurelin pendant golden blossoms'
      : 'Laurelin living leaves'
    : flowers
      ? 'Telperion silver-white blossoms'
      : 'Telperion silver-underleaf crown';
  instances.frustumCulled = false; // falling leaves can leave the intact crown
  const cursor = new Object3D();
  const state = new Float32Array(count * 4);
  const motion = new Float32Array(count * 3);
  const shade = new Color();
  const scale = uniforms.height.value;
  for (const [i, p] of points.entries()) {
    const at = new Vector3(...p.at).multiplyScalar(scale);
    const azimuth = rng() * Math.PI * 2;
    const tilt = golden ? 0.38 + rng() * 0.8 : Math.PI / 2 + (rng() - 0.5) * 1.05;
    cursor.position.copy(at);
    cursor.rotation.copy(
      new Euler(flowers && golden ? 0.25 * (rng() - 0.5) : tilt, azimuth, rng() * 6.28),
    );
    const size = flowers
      ? 1.28 + rng() * 1.22
      : ((compact ? (golden ? 1.32 : 1.25) : golden ? 1.9 : 1.65) + rng() * (compact ? 1.7 : 2.1)) *
        (1.04 + rng() * 0.1);
    cursor.scale.set(size * (0.73 + rng() * 0.58), size * (0.91 + rng() * 0.23), size);
    cursor.updateMatrix();
    instances.setMatrixAt(i, cursor.matrix);
    const light = 0.66 + p.shade * 0.4 + rng() * 0.19;
    if (flowers)
      shade.setRGB(
        golden ? 0.74 * light : 0.84 * light,
        golden ? 0.46 * light : 0.87 * light,
        golden ? 0.077 * light : 0.81 * light,
      );
    else
      shade.setRGB(
        golden ? 0.28 * light : 0.15 * light,
        golden ? 0.34 * light : 0.27 * light,
        golden ? 0.07 * light : 0.16 * light,
      );
    instances.setColorAt(i, shade);
    // A few dried leaves remain attached; the others fall in several waves.
    const sent = rng();
    const release =
      sent < (flowers ? 0.07 : 0.14)
        ? 2
        : (golden ? 0.455 : 0.41) + rng() * (golden ? 0.19 : 0.2) + 0.025 * (1 - p.shade);
    const duration = 0.085 + Math.sqrt(Math.max(0, at.y / scale)) * 0.115 + rng() * 0.045;
    const wind = (3 + rng() * 23) * (rng() < 0.15 ? -0.55 : 1);
    const ground =
      heightAt(root.position.x + at.x + wind, root.position.z + at.z + wind * 0.38) -
      root.position.y +
      0.8;
    state.set([release, duration, wind, ground], i * 4);
    motion.set([rng() * Math.PI * 2, rng() * 2.3, p.shade], i * 3);
  }
  geometry.setAttribute('leafState', new InstancedBufferAttribute(state, 4));
  geometry.setAttribute('leafMotion', new InstancedBufferAttribute(motion, 3));
  root.add(instances);
  return instances;
}

function finalGift(root: Group, golden: boolean, at: Vector3) {
  const gift = new Group();
  gift.name = golden ? 'Last golden fruit of Laurelin' : 'Last silver flower of Telperion';
  gift.position.copy(at);
  const material = new MeshStandardMaterial({
    color: golden ? 0xa97111 : 0xb8cbd1,
    emissive: golden ? 0x9a4d09 : 0x738b93,
    emissiveIntensity: 0.9,
    roughness: 0.75,
  });
  if (golden) {
    const fruit = new Mesh(new SphereGeometry(1.7, 10, 8), material);
    fruit.scale.set(0.82, 1.14, 0.82);
    gift.add(fruit);
  } else {
    const flower = new Mesh(blossomGeometry(false), material);
    flower.scale.setScalar(2.5);
    gift.add(flower);
  }
  gift.visible = false;
  root.add(gift);
  return gift;
}

function createCrown(compact: boolean, heightAt: Height, golden: boolean): Crown {
  const position = golden ? LAURELIN_POSITION : TELPERION_POSITION;
  const height = golden ? LAURELIN_HEIGHT : TELPERION_HEIGHT;
  const habit = golden ? LAURELIN : TELPERION;
  const root = new Group();
  root.name = golden ? 'Laurelin' : 'Telperion';
  root.position.set(position[0], heightAt(position[0], position[1]), position[1]);
  const uniforms: TreeUniforms = {
    phase: { value: 0 },
    clock: { value: 0 },
    height: { value: height },
    golden: { value: +golden },
  };
  const leafCount = compact ? (golden ? 8900 : 9500) : golden ? 15400 : 16700;
  const grown = growTree(habit, leafCount, golden ? 1.24 : 1.3);
  grown.wood.scale(height, height, height);
  // Conform fluted root tips to the actual hill, without moving the stem.
  const vertices = grown.wood.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const y = vertices.getY(i);
    const z = vertices.getZ(i);
    const rootShare =
      smooth(7, 38, Math.hypot(x, z)) * (1 - smooth(height * 0.045, height * 0.11, y));
    if (rootShare > 0) {
      vertices.setY(
        i,
        y + (heightAt(root.position.x + x, root.position.z + z) - root.position.y) * rootShare,
      );
    }
  }
  vertices.needsUpdate = true;
  grown.wood.computeBoundingSphere();
  const bark = barkMaterial(golden, uniforms);
  const wood = new Mesh(grown.wood, bark);
  wood.name = golden ? 'Laurelin fluted roots and boughs' : 'Telperion fluted roots and boughs';
  wood.castShadow = true;
  wood.receiveShadow = true;
  root.add(wood);
  const leafMaterial = foliageMaterial(uniforms, false);
  const leaves = populate(
    grown.leaves,
    root,
    leafGeometry(golden),
    leafMaterial,
    uniforms,
    heightAt,
    golden,
    false,
    habit.seed + 88,
    compact,
  );
  // Blossoms belong to real branch clusters, not floating spheres.
  const flowerCount = compact ? (golden ? 210 : 240) : golden ? 420 : 460;
  const blooms = grown.leaves
    .filter((_, i) => i % Math.floor(leafCount / flowerCount) === 0)
    .slice(0, flowerCount);
  const flowerMaterial = foliageMaterial(uniforms, true);
  const blossoms = populate(
    blooms,
    root,
    blossomGeometry(golden),
    flowerMaterial,
    uniforms,
    heightAt,
    golden,
    true,
    habit.seed + 77,
    compact,
  );
  // A single small gift after the long darkness. Source describes the last
  // flower and fruit; these remain botanical, never sky lights or instant suns.
  const candidate = grown.leaves.reduce((best, p) => {
    const score = (v: CrownLeaf) =>
      Math.abs(v.at[1] - 0.6) + Math.abs(v.at[0]) * 0.4 - v.at[2] * 0.13;
    return score(p) < score(best) ? p : best;
  });
  const lastPosition = new Vector3(...candidate.at).multiplyScalar(height);
  const sag =
    height *
    (golden ? 0.148 : 0.1) *
    smooth(0.19, 0.96, candidate.at[1]) *
    (0.2 + 0.8 * smooth(0.035, 0.38, Math.hypot(candidate.at[0], candidate.at[2])));
  lastPosition.y -= sag;
  const last = finalGift(root, golden, lastPosition);
  return {
    root,
    wood,
    leaves,
    blossoms,
    last,
    uniforms,
    materials: [bark, leafMaterial, flowerMaterial],
  };
}

/**
 * The Two Trees on Ezellohar: original reconstruction from the project's
 * branching algorithm and the Silmarillion's descriptions of silver
 * Telperion, pendant golden Laurelin, wounds and the last flower/fruit.
 * Dimensions, branch habit, exact wounded bark and choreography are devised.
 * Both trees stay rooted; no uprooting, uniform shrink or invented creature.
 */
export function createValinorTrees(
  compact: boolean,
  height: Height,
): {
  root: Group;
  update(phase: number, time: number): void;
  dispose(): void;
} {
  const root = new Group();
  root.name = 'The Two Trees of Valinor';
  const crowns = [createCrown(compact, height, false), createCrown(compact, height, true)];
  for (const crown of crowns) root.add(crown.root);
  return {
    root,
    update(phase, time) {
      for (const crown of crowns) {
        crown.uniforms.phase.value = Math.min(1, Math.max(0, phase));
        crown.uniforms.clock.value = time;
        crown.last.visible = phase >= 0.76;
      }
    },
    dispose() {
      for (const crown of crowns) {
        for (const material of crown.materials) material.dispose();
        crown.root.traverse((obj) => {
          if (obj instanceof Mesh) {
            obj.geometry.dispose();
            if (obj.parent === crown.last) (obj.material as MeshStandardMaterial).dispose();
            if (obj instanceof InstancedMesh) obj.dispose();
          }
        });
        crown.root.clear();
      }
      root.clear();
    },
  };
}
