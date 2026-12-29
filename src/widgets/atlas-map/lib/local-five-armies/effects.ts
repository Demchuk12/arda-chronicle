import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Points,
  ShaderMaterial,
  DoubleSide,
  SphereGeometry,
  DodecahedronGeometry,
  BoxGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { battleState, ease, mix, random, TAU, GATE } from './timing';
import { formationAt } from './armies';

const dustVertex = `attribute float seed;uniform float time;varying float v;void main(){v=seed;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(3700./-mv.z,2.,28.);gl_Position=projectionMatrix*mv;}`;
const dustFragment =
  `varying float v;uniform vec3 tone;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tone,smoothstep(1.,.05,d)*(.04+v*.14));#include <colorspace_fragment>
}`.replace(';#include', ';\n#include');
function fan(side: number) {
  const g = new BufferGeometry();
  const p = [
    0,
    0,
    0,
    side * 2.8,
    0.1,
    0.2,
    side * 5.2,
    -0.15,
    -1.0,
    side * 4.4,
    -0.36,
    -2.4,
    side * 2.0,
    -0.19,
    -2.5,
    side * 0.3,
    -0.12,
    -1.1,
  ];
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex([0, 1, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5]);
  g.computeVertexNormals();
  return g;
}
/** The Eagles arrive from the west at dusk; Beorn is physically separate. */
export function createBattleEffects(compact: boolean, h: (x: number, z: number) => number) {
  const root = new Group();
  root.name = 'Dust, dark bats, arriving Eagles and Beorn';
  const rng = random(1511),
    o = new Object3D(),
    count = compact ? 170 : 430;
  const gp = new BufferGeometry(),
    positions = new Float32Array(count * 3),
    seeds = new Float32Array(count);
  const dust = Array.from({ length: count }, (_, i) => {
    seeds[i] = rng();
    return { a: rng() * TAU, r: 10 + rng() * 76, s: rng() * 2.5, dr: rng() * 4 };
  });
  gp.setAttribute('position', new Float32BufferAttribute(positions, 3));
  gp.setAttribute('seed', new Float32BufferAttribute(seeds, 1));
  const dm = new ShaderMaterial({
    uniforms: { time: { value: 0 }, tone: { value: new Color(0x9d8a70) } },
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    transparent: true,
    depthWrite: false,
  });
  const plume = new Points(gp, dm);
  plume.frustumCulled = false;
  root.add(plume);
  const mat = new MeshStandardMaterial({ color: 0x554735, roughness: 0.9, side: DoubleSide }),
    batMat = new MeshStandardMaterial({ color: 0x24212a, roughness: 1, side: DoubleSide });
  const left = fan(-1),
    right = fan(1),
    body = new SphereGeometry(1, 8, 6).scale(0.63, 0.43, 1.58),
    tail = new BoxGeometry(0.68, 0.12, 1).translate(0, 0, -1.4),
    head = new DodecahedronGeometry(0.55, 0).translate(0, 0.1, 1.51);
  const birdParts = [body, tail, head].map((g) => (g.index ? g.toNonIndexed() : g));
  const bird = mergeGeometries(birdParts)!;
  birdParts.forEach((g) => g.dispose());
  body.dispose();
  tail.dispose();
  head.dispose();
  const ecount = compact ? 12 : 22,
    ec = new Group(),
    el = new InstancedMesh(left, mat, ecount),
    er = new InstancedMesh(right, mat, ecount),
    eb = new InstancedMesh(bird, mat, ecount);
  ec.name = 'Eagles arriving from west';
  ec.add(el, er, eb);
  root.add(ec);
  const eagles = Array.from({ length: ecount }, (_, i) => ({
    row: Math.floor(i / 5),
    col: i % 5,
    off: rng() * TAU,
    scale: 0.76 + rng() * 0.5,
  }));
  const batCount = compact ? 54 : 120,
    bl = new InstancedMesh(left, batMat, batCount),
    br = new InstancedMesh(right, batMat, batCount),
    bats = new Group();
  bats.add(bl, br);
  bats.name = 'Bats above goblin host';
  root.add(bats);
  const batSeeds = Array.from({ length: batCount }, () => ({
    x: rng() * 300 - 150,
    z: rng() * 250 - 125,
    off: rng() * TAU,
    size: 0.15 + rng() * 0.16,
    h: 44 + rng() * 80,
  }));
  [el, er, eb, bl, br].forEach((m) => (m.frustumCulled = false));
  const parts = [
    new SphereGeometry(1, 12, 8).scale(2.0, 1.85, 3.25).translate(0, 2.6, 0),
    new SphereGeometry(1, 10, 8).scale(1.14, 1.22, 1.48).translate(0, 2.87, 2.73),
    new SphereGeometry(1, 8, 6).scale(0.82, 0.59, 0.93).translate(0, 2.43, 3.62),
  ];
  for (const x of [-1.17, 1.17])
    for (const z of [-1.62, 1.56])
      parts.push(new SphereGeometry(1, 7, 5).scale(0.62, 1.43, 0.77).translate(x, 1.23, z));
  for (const x of [-0.71, 0.71]) parts.push(new SphereGeometry(0.4, 6, 6).translate(x, 3.9, 2.76));
  const bearParts = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const bearG = mergeGeometries(bearParts)!;
  bearParts.forEach((g) => g.dispose());
  parts.forEach((p) => p.dispose());
  const bearM = new MeshStandardMaterial({ color: 0x5d3c26, roughness: 1 }),
    bear = new Mesh(bearG, bearM);
  bear.name = 'Beorn, separate bear silhouette';
  root.add(bear);
  function setBird(
    mesh: InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    scale: number,
    yaw: number,
    flap: number,
  ) {
    o.position.set(x, y, z);
    o.scale.setScalar(scale);
    o.rotation.set(0, yaw, flap);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  function update(p: number, time: number) {
    const state = battleState(p);
    dm.uniforms['time'].value = time;
    for (let i = 0; i < dust.length; i++) {
      const t = dust[i],
        f = i % 3 === 0 ? 3 : i % 3 === 1 ? 4 : 2,
        [x, z] = formationAt(f, p);
      const q = (time * t.s + t.a) % TAU;
      positions[i * 3] = x + Math.cos(t.a) * t.r + q * t.dr;
      positions[i * 3 + 2] = z + Math.sin(t.a) * t.r + Math.sin(q) * 14;
      if (i > dust.length * 0.85 && p > 0.44 && p < 0.56) {
        const opening = ease(0.44, 0.52, p);
        positions[i * 3] = GATE[0] + Math.cos(t.a) * t.r * 0.2;
        positions[i * 3 + 2] = GATE[1] + 15 + opening * 23 + Math.sin(t.a) * t.r * 0.13;
      }
      positions[i * 3 + 1] =
        h(positions[i * 3], positions[i * 3 + 2]) + 3 + state.advance * 9 + Math.sin(q) * 2;
    }
    gp.getAttribute('position').needsUpdate = true;
    plume.visible = p > 0.24 && p < 0.79;
    ec.visible = p > 0.55;
    const flight = ease(0.55, 0.73, p);
    if (ec.visible)
      for (let i = 0; i < ecount; i++) {
        const e = eagles[i],
          x = mix(-850, 295, flight) + e.col * 35 - e.row * 22,
          z = mix(-410, -170, flight) + e.row * 43 + Math.sin(e.off) * 15,
          y = mix(255, 92, flight) + e.row * 20 + Math.sin(time * 1.3 + e.off) * 8,
          flap = Math.sin(time * 4.5 + e.off) * 0.56;
        setBird(eb, i, x, y, z, e.scale * 1.6, Math.PI / 2, 0);
        setBird(el, i, x, y, z, e.scale * 1.6, Math.PI / 2, -flap);
        setBird(er, i, x, y, z, e.scale * 1.6, Math.PI / 2, flap);
      }
    [el, er, eb].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    bats.visible = p > 0.19 && p < 0.69;
    for (let i = 0; i < batCount; i++) {
      const b = batSeeds[i],
        x = b.x + Math.sin(time * 0.6 + b.off) * 38,
        z = mix(470, -50, state.advance) + b.z + Math.cos(time * 0.5 + b.off) * 34,
        y = b.h + Math.sin(time * 2 + b.off) * 8,
        flap = Math.sin(time * 11 + b.off) * 0.9;
      setBird(bl, i, x, y, z, b.size, Math.PI, -flap);
      setBird(br, i, x, y, z, b.size, Math.PI, flap);
    }
    [bl, br].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    bear.visible = p > 0.62 && p < 0.79;
    const u = ease(0.62, 0.7, p),
      rescue = ease(0.7, 0.75, p),
      x = mix(mix(203, 118, u), 87, rescue),
      z = mix(mix(265, 15, u), -104, rescue);
    bear.position.set(x, h(x, z) + 0.15 + Math.sin(time * 11) * 0.2, z);
    bear.rotation.y = Math.PI - 0.2;
    bear.scale.setScalar(1.7);
    bear.rotation.x = Math.sin(time * 11) * 0.025;
  }
  update(0.19, 0);
  return {
    root,
    update,
    dispose() {
      gp.dispose();
      dm.dispose();
      left.dispose();
      right.dispose();
      bird.dispose();
      mat.dispose();
      batMat.dispose();
      bearG.dispose();
      bearM.dispose();
      root.clear();
    },
  };
}
