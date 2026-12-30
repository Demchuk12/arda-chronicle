import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  applyCinematicSurface,
  createCinematicSurfaceTexture,
  surfaceKind,
} from '../cinematic-surface';

type Ground = (x: number, z: number) => number;
type Palette = 'stone' | 'metal';
const MARBLE = 0xd4cfc0;
const IVORY = 0xece6d5;
const SHADE = 0x8d8a81;
const RECESS = 0x4e554f;
const GOLD = 0xb39758;
const PALE_GOLD = 0xd4be85;

// Authored reconstruction: the book describes Valimar on the plain, the western
// gate, bells and the neighbouring Ring of Doom (Quenta Silmarillion, ch. 1).
// These silhouettes, dimensions and architectural details are interpretation,
// deliberately subordinate to the Trees rather than a literal city plan.
class Masonry {
  private batches: Record<Palette, BufferGeometry[]> = { stone: [], metal: [] };

  add(original: BufferGeometry, tint: number, palette: Palette = 'stone') {
    const geometry = original.index ? original.toNonIndexed() : original;
    if (geometry !== original) original.dispose();
    geometry.deleteAttribute('uv');
    const count = geometry.getAttribute('position').count;
    const color = new Color(tint);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    this.batches[palette].push(geometry);
  }

  finish(root: Group, title: string, materials: Record<Palette, MeshStandardMaterial>) {
    for (const palette of ['stone', 'metal'] as const) {
      const parts = this.batches[palette];
      if (!parts.length) continue;
      const merged = mergeGeometries(parts);
      for (const part of parts) part.dispose();
      this.batches[palette] = [];
      if (!merged) throw new Error('Valimar geometry could not be merged.');
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mesh = new Mesh(merged, materials[palette]);
      mesh.name = title + '-' + palette;
      // Far architecture lives in the same light as the scene, but does not
      // burden the close foreground's shadow map with thousands of details.
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  discard() {
    for (const parts of Object.values(this.batches)) for (const part of parts) part.dispose();
    this.batches = { stone: [], metal: [] };
  }
}

function box(x: number, y: number, z: number, width: number, h: number, depth: number, turn = 0) {
  return new BoxGeometry(width, h, depth).rotateY(turn).translate(x, y + h / 2, z);
}

function cylindrical(
  x: number,
  y: number,
  z: number,
  h: number,
  radius: number,
  top = radius,
  sides = 10,
) {
  return new CylinderGeometry(top, radius, h, sides).translate(x, y + h / 2, z);
}

function pillar(m: Masonry, x: number, y: number, z: number, h: number, r: number, sides: number) {
  m.add(cylindrical(x, y, z, 1.15, r * 1.45, r * 1.3, sides), SHADE);
  m.add(cylindrical(x, y + 1.15, z, h - 2.4, r, r * 0.81, sides), IVORY);
  m.add(cylindrical(x, y + h - 1.25, z, 1.25, r * 1.35, r * 1.46, sides), MARBLE);
}

function dome(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  compact: boolean,
  gilded = true,
) {
  const sides = compact ? 12 : 18;
  m.add(cylindrical(x, y, z, 1.4, r * 1.04, r, sides), MARBLE);
  // A rounded dome with a true curved silhouette, not a cone or flat disk.
  m.add(
    new SphereGeometry(1, sides, compact ? 6 : 8, 0, Math.PI * 2, 0, Math.PI / 2)
      .scale(r, h, r)
      .translate(x, y + 1.4, z),
    gilded ? PALE_GOLD : IVORY,
    gilded ? 'metal' : 'stone',
  );
  m.add(cylindrical(x, y + h + 1, z, 2.2, r * 0.1, r * 0.065, sides), GOLD, 'metal');
}

function foundation(
  m: Masonry,
  height: Ground,
  x: number,
  z: number,
  width: number,
  depth: number,
  raise = 1,
) {
  const heights = [
    height(x, z),
    ...[-1, 1].flatMap((dx) =>
      [-1, 1].map((dz) => height(x + (dx * width) / 2, z + (dz * depth) / 2)),
    ),
  ];
  const top = Math.max(...heights) + raise;
  const bottom = Math.min(...heights) - 1.2;
  m.add(box(x, bottom, z, width, top - bottom, depth), SHADE);
  return top;
}

// The central avenue is a collection of ground-following, short paving
// courses rather than a raised ungrounded platform across the plain.
function road(m: Masonry, height: Ground) {
  for (let x = 450; x <= 750; x += 30) {
    const y = foundation(m, height, x, 0, 30.2, 21, 0.2);
    m.add(box(x, y, 0, 30, 0.4, 19.2), MARBLE);
    for (const z of [-10.4, 10.4]) m.add(box(x, y, z, 30, 0.5, 0.8), PALE_GOLD);
  }
}

function bellTower(m: Masonry, height: Ground, x: number, z: number, h: number, compact: boolean) {
  const sides = compact ? 8 : 12;
  const y = foundation(m, height, x, z, 22, 22, 0.8);
  m.add(box(x, y, z, 20, 3, 20), MARBLE);
  m.add(cylindrical(x, y + 3, z, h * 0.53, 8.6, 7.5, sides), IVORY);
  for (let i = 0; i < 3; i++) {
    m.add(
      cylindrical(x, y + 9 + i * h * 0.13, z, 0.8, 8.5 - i * 0.28, 8.5 - i * 0.28, sides),
      MARBLE,
    );
  }
  const deck = y + 3 + h * 0.53;
  m.add(cylindrical(x, deck, z, 2.1, 10.1, 10.6, sides), MARBLE);
  const open = h * 0.23;
  for (let n = 0; n < sides; n++) {
    const a = (n * 2 * Math.PI) / sides;
    pillar(m, x + Math.cos(a) * 8.3, deck + 2.1, z + Math.sin(a) * 8.3, open, 1.15, sides);
  }
  // A flared bell suspended in a genuinely open belfry. No bell ringing or
  // reconstructed mechanism is asserted by this silent background model.
  const bell = new LatheGeometry(
    [
      new Vector2(4.4, 0),
      new Vector2(4.3, 0.5),
      new Vector2(2.8, 1.7),
      new Vector2(2.0, 3.8),
      new Vector2(1.35, 5.2),
      new Vector2(0.7, 5.8),
      new Vector2(0, 5.8),
    ],
    sides,
  );
  m.add(bell.translate(x, deck + 3.4, z), GOLD, 'metal');
  m.add(cylindrical(x, deck + open + 2.1, z, 2, 11, 10, sides), IVORY);
  dome(m, x, deck + open + 4.1, z, 10, h * 0.15, compact);
}

function arch(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  radius: number,
  tube: number,
  compact: boolean,
) {
  // Torus is an open semicircular ring in XY; rotate so the gate faces west.
  m.add(
    new TorusGeometry(radius, tube, compact ? 5 : 7, compact ? 12 : 20, Math.PI)
      .rotateY(Math.PI / 2)
      .translate(x, y, z),
    IVORY,
  );
}

function westernGate(m: Masonry, height: Ground, compact: boolean) {
  const sides = compact ? 8 : 12;
  const x = 430;
  const y = foundation(m, height, x, 0, 25, 72, 0.6);
  for (const z of [-20, 20]) {
    m.add(box(x, y, z, 13, 13, 10), MARBLE);
    pillar(m, x - 7.4, y, z, 20, 2.5, sides);
    pillar(m, x + 7.4, y, z, 20, 2.5, sides);
  }
  // Passage aligned east/west with an open arched span, not a solid doorway.
  for (const offset of [-5, 5]) arch(m, x + offset, y + 20, 0, 20, 2.7, compact);
  m.add(box(x, y + 43, 0, 17, 2, 49), MARBLE);
  m.add(box(x, y + 45, 0, 18, 1.1, 50), PALE_GOLD, 'metal');
  bellTower(m, height, 444, -49, 64, compact);
  bellTower(m, height, 444, 49, 64, compact);
}

function hall(
  m: Masonry,
  height: Ground,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  compact: boolean,
  gilded: boolean,
) {
  const sides = compact ? 8 : 12;
  const y = foundation(m, height, x, z, w + 8, d + 8, 1.1);
  m.add(box(x, y, z, w + 4, 1.5, d + 4), MARBLE);
  m.add(box(x, y + 1.5, z, w * 0.83, h * 0.61, d * 0.68), IVORY);
  const colHeight = h * 0.62;
  // Long open side colonnades give a reading of space and human-like scale.
  for (const sign of [-1, 1]) {
    const count = compact ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const px = x + (i / (count - 1) - 0.5) * (w - 3);
      pillar(m, px, y + 1.5, z + sign * (d / 2 - 1.6), colHeight, 1.25, sides);
      // Slender recessed openings, restrained rather than every facade glowing.
      if (i < count - 1)
        m.add(
          box(px + ((w - 3) / (count - 1)) * 0.5, y + 5, z + sign * d * 0.343, 2.3, h * 0.33, 0.4),
          RECESS,
        );
    }
    for (const dx of [-1, 1]) {
      pillar(m, x + dx * (w / 2 - 1.6), y + 1.5, z + sign * d * 0.17, colHeight, 1.25, sides);
    }
  }
  const roof = y + 1.5 + colHeight;
  m.add(box(x, roof, z, w + 3, 2.2, d + 3), MARBLE);
  m.add(box(x, roof + 2.2, z, w * 0.82, 2, d * 0.82), IVORY);
  const r = Math.min(w, d) * 0.29;
  m.add(cylindrical(x, roof + 4.2, z, h * 0.17, r, r, sides), IVORY);
  dome(m, x, roof + 4.2 + h * 0.17, z, r, h * 0.28, compact, gilded);
}

function ringOfDoom(m: Masonry, height: Ground, compact: boolean) {
  const x = 280;
  const z = -140;
  const r = 30;
  const sides = compact ? 28 : 44;
  const heights = [height(x, z)];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    heights.push(height(x + r * Math.sin(a), z + r * Math.cos(a)));
  }
  const y = Math.max(...heights) + 0.55;
  const bottom = Math.min(...heights) - 1.2;
  m.add(cylindrical(x, bottom, z, y - bottom, r + 1.4, r + 1.4, sides), SHADE);
  m.add(cylindrical(x, y, z, 1.2, r + 1.5, r, sides), MARBLE);
  m.add(cylindrical(x, y + 1.2, z, 0.35, r - 4, r - 4, sides), IVORY);
  // Open circle of separate stylised seats; no divine figures or invented
  // individual names, exact seating order, or roof over Máhanaxar.
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count;
    const sx = x + Math.sin(a) * 24;
    const sz = z + Math.cos(a) * 24;
    m.add(box(sx, y + 1.2, sz, 4.8, 1.4, 4.2, a), MARBLE);
    m.add(box(sx + Math.sin(a) * 1.6, y + 2.6, sz + Math.cos(a) * 1.6, 4.8, 4, 1.25, a), IVORY);
  }
}

export function createValinorCity(compact: boolean, height: Ground) {
  const root = new Group();
  root.name = 'valimar-and-ring-of-doom';
  const materials = {
    stone: new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.01 }),
    metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.38 }),
  };
  const grain = createCinematicSurfaceTexture();
  // Pale worked stone retains the original ivory palette, while fine joints
  // and mineral marks respond to the silver and gold light from the Trees.
  applyCinematicSurface(materials.stone, grain, {
    period: 16,
    kind: surfaceKind.stone,
    course: 4.2,
    vein: true,
  });
  applyCinematicSurface(materials.metal, grain, {
    period: 8,
    kind: surfaceKind.metal,
  });
  const city = new Masonry();
  const ring = new Masonry();
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    city.discard();
    ring.discard();
    root.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    for (const material of Object.values(materials)) material.dispose();
    grain.dispose();
    root.clear();
  };
  try {
    road(city, height);
    westernGate(city, height, compact);
    // Spacious precincts and a long avenue allow the city to read as halls of
    // Valimar, with distant belfries rather than a dense fortified castle.
    for (const sign of [-1, 1]) {
      hall(city, height, 525, sign * 65, 74, 60, 31, compact, sign < 0);
      hall(city, height, 622, sign * 125, 77, 68, 38, compact, true);
      hall(city, height, 661, sign * 43, 68, 50, 29, compact, false);
      hall(city, height, 756, sign * 120, 75, 68, 39, compact, sign > 0);
      hall(city, height, 850, sign * 65, 84, 71, 36, compact, true);
      hall(city, height, 905, sign * 145, 67, 51, 27, compact, false);
      bellTower(city, height, 720, sign * 74, 72, compact);
      bellTower(city, height, 887, sign * 17, 79, compact);
    }
    // A deliberately modest rear ensemble, not a single oversized palace.
    hall(city, height, 790, 0, 71, 37, 33, compact, true);
    city.finish(root, 'valimar-halls', materials);
    ringOfDoom(ring, height, compact);
    ring.finish(root, 'mahanaxar-ring', materials);
    return {
      root,
      update(phase: number, time: number) {
        // The destruction extinguishes the Trees, not Valimar. This architecture
        // remains static; shared stage lighting reveals the change in illumination.
        void phase;
        void time;
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
