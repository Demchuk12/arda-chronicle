import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import { ease, mix, random } from './timing';
import { shoreline } from './shoreline';

interface Boat {
  x: number;
  z: number;
  size: number;
  north: boolean;
  delay: number;
}
const rng = random(294114);
const BOATS: readonly Boat[] = Array.from({ length: 16 }, (_, i) => ({
  x: -84 + rng() * 211,
  z: (i % 2 === 0 ? -1 : 1) * (135 + rng() * 35),
  size: 6.2 + rng() * 5.2,
  north: i % 2 === 0,
  delay: rng() * 0.085,
}));

/** Minimum centre x for the whole rotated hull to remain east of the
 * western bank, including a small clearance for the moving water edge. */
export function minimumWetBoatX(z: number, size: number, angle: number) {
  let bound = -Infinity;
  for (let u = -4; u <= 4; u++)
    for (let v = -4; v <= 4; v++) {
      // For a given z the most landward x is on the rectangle perimeter.
      if (Math.abs(u) !== 4 && Math.abs(v) !== 4) continue;
      const localX = (u / 4) * size * 0.215;
      const localZ = (v / 4) * size * 0.5;
      const dx = Math.cos(angle) * localX + Math.sin(angle) * localZ;
      const dz = -Math.sin(angle) * localX + Math.cos(angle) * localZ;
      bound = Math.max(bound, shoreline(z + dz) - dx + 2.5);
    }
  return bound;
}

export function retreatingBoat(index: number, phase: number) {
  const b = BOATS[index],
    t = ease(0.205 + b.delay, 0.72 + b.delay * 0.4, phase);
  // Stay outside the piles; follow the southern/northern shoreward routes.
  const side = b.north ? -1 : 1;
  const z = mix(b.z, side * (185 + (index % 6) * 11), t) + side * Math.sin(t * Math.PI) * 19;
  const angle = -Math.PI / 2 + (b.north ? -0.14 : 0.14) * Math.sin(t * Math.PI);
  const intendedX = mix(b.x, -244 + 10 * Math.sin(index), t);
  // Keep the existing evacuation choreography, correcting only where it
  // would place the hull into the headland as it approaches the shore.
  const x = intendedX < -190 ? Math.max(intendedX, minimumWetBoatX(z, b.size, angle)) : intendedX;
  return { x, z, t, size: b.size, angle };
}

function hull() {
  const positions: number[] = [],
    index: number[] = [];
  const outline = [
    [-0.5, 0],
    [-0.3, -0.43],
    [0.27, -0.46],
    [0.5, 0],
    [0.27, 0.46],
    [-0.3, 0.43],
  ];
  for (const [z, x] of outline) positions.push(x * 0.43, 0.075, z, x * 0.25, -0.065, z * 0.77);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    index.push(i * 2, j * 2, i * 2 + 1, j * 2, j * 2 + 1, i * 2 + 1);
  }
  // The interior has an open deck and distinct benches.
  const base = positions.length / 3;
  positions.push(0, -0.06, 0);
  for (let i = 0; i < 6; i++) index.push(base, i * 2 + 1, ((i + 1) % 6) * 2 + 1);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function createSmaugBoats(compact: boolean) {
  const root = new Group(),
    g = hull(),
    box = new BoxGeometry(1, 1, 1),
    wood = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const count = compact ? 12 : BOATS.length,
    hulls = new InstancedMesh(g, wood, count),
    benches = new InstancedMesh(box, wood, count * 2),
    folk = new InstancedMesh(box, wood, count * 2),
    o = new Object3D();
  root.name = 'retreating wooden boats at the cut bridge, people aboard';
  root.add(hulls, benches, folk);
  for (const p of [hulls, benches, folk]) p.frustumCulled = false;
  for (let i = 0; i < count; i++) {
    hulls.setColorAt(i, new Color(0x97714e));
    for (let j = 0; j < 2; j++) {
      benches.setColorAt(i * 2 + j, new Color(0xb29366));
      folk.setColorAt(i * 2 + j, new Color(j ? 0x886c52 : 0x977d6a));
    }
  }
  function transform(
    mesh: InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    a: number,
    roll: number,
  ) {
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.rotation.set(0, a, roll);
    o.updateMatrix();
    mesh.setMatrixAt(index, o.matrix);
  }
  function update(phase: number, time: number) {
    for (let i = 0; i < count; i++) {
      const b = retreatingBoat(i, phase),
        bob = 0.22 * Math.sin(time * 1.3 + i),
        roll = 0.04 * Math.sin(time * 0.8 + i);
      transform(hulls, i, b.x, 0.4 + bob, b.z, b.size, b.size, b.size, b.angle, roll);
      for (let j = 0; j < 2; j++) {
        const along = (j - 0.5) * b.size * 0.37,
          x = b.x + Math.sin(b.angle) * along,
          z = b.z + Math.cos(b.angle) * along;
        transform(benches, i * 2 + j, x, 0.73 + bob, z, b.size * 0.26, 0.18, 0.32, b.angle, roll);
        transform(folk, i * 2 + j, x, 0.97 + bob, z, 0.48, 0.9, 0.48, b.angle, roll);
      }
    }
    for (const m of [hulls, benches, folk]) m.instanceMatrix.needsUpdate = true;
  }
  update(0.18, 0);
  return {
    root,
    update,
    dispose() {
      g.dispose();
      box.dispose();
      wood.dispose();
      for (const m of [hulls, benches, folk]) m.dispose();
      root.clear();
    },
  };
}
