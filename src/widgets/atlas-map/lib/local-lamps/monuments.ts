import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  applyCinematicSurface,
  createCinematicSurfaceTexture,
  surfaceKind,
} from '../cinematic-surface';

import { raiseLamp } from '../lamps';

export type LampSite = 0 | 1;
type SiteHeight = (site: LampSite, x: number, z: number) => number;

const SCALE = 440;
const FEET = [0.11, 0.38, 0.66].map((value) => value * SCALE);
const LENGTHS = [0.27, 0.28, 0.29].map((value) => value * SCALE);
const SITE_X = [-3500, 3500];
const TIMING = [
  [0.29, 0.41],
  [0.53, 0.68],
] as const;
const flat: SiteHeight = () => 0;
const smooth = (a: number, b: number, t: number) => MathUtils.smoothstep(t, a, b);
const lerp = MathUtils.lerp;

interface SectionPose {
  position: Vector3;
  angle: number;
}

/** Original scale and imagined fracture motion, rather than documented dimensions. */
export function lampMonumentPose(site: LampSite, phase: number, height: SiteHeight = flat) {
  const [start, end] = TIMING[site];
  const p = MathUtils.clamp((phase - start) / (end - start), 0, 1);
  const direction = site === 0 ? 1 : -1;
  const ground = height(site, 0, 0);
  const sections: SectionPose[] = [];
  for (let i = 0; i < 3; i++) {
    // The upper section lags the failing base; the shaft fractures instead of shrinking.
    const turn = smooth(i * 0.09, 0.87 + i * 0.045, p);
    const tilt = direction * (Math.PI / 2) * turn;
    const previous = sections[i - 1];
    const attached = previous
      ? previous.position
          .clone()
          .add(
            new Vector3(
              -Math.sin(previous.angle) * LENGTHS[i - 1],
              Math.cos(previous.angle) * LENGTHS[i - 1],
              0,
            ),
          )
      : new Vector3(0, ground + FEET[i], 0);
    // Once the shaft breaks, heavy sections settle separately along the fall axis.
    const reach = [55, 187, 342][i] * direction;
    const z = [0, -13, 9][i] * direction;
    const length = LENGTHS[i] + (i === 2 ? 94 : 0);
    const startGround = height(site, reach, z);
    const endGround = height(site, reach + direction * length, z);
    const supportStart = [25, 21, 18][i];
    const supportEnd = [21, 17, site === 0 ? 43 : 48][i];
    const slope = Math.atan2(endGround + supportEnd - startGround - supportStart, length);
    const settledAngle = -direction * (Math.PI / 2 - slope);
    const settled = new Vector3(reach, startGround + supportStart, z);
    const fracture = smooth(0.57 + i * 0.085, 0.94 + i * 0.02, p);
    const position = attached.lerp(settled, fracture);
    // A small, short rebound at contact, never a detached floating fragment.
    position.y += Math.sin(Math.PI * smooth(0.85, 1, p)) * fracture * 4;
    sections.push({ position, angle: lerp(-tilt, settledAngle, fracture) });
  }
  const crown = sections[2];
  const core = new Vector3(0, SCALE - FEET[2], 0)
    .applyAxisAngle(new Vector3(0, 0, 1), crown.angle)
    .add(crown.position);
  core.x += SITE_X[site];
  return {
    sections,
    core,
    glow: 1 - smooth(0.77, 1, p),
    progress: p,
  };
}

// Color follows the worked stone volume rather than a flat painted surface.
// Mating seam surfaces use the same irregular profile at each shaft boundary.
function shaftWidth(y: number) {
  return lerp(1.45, 1.37, MathUtils.clamp(y / SCALE, 0, 1));
}

/** Radial profile changes are baked into the rigid pieces; never animate scale. */
function broaden(geometry: BufferGeometry, cold: boolean, foundation = false) {
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const spread = foundation
      ? 1.39
      : lerp(shaftWidth(y), cold ? 1.55 : 1.75, smooth(0.87 * SCALE, 0.96 * SCALE, y));
    positions.setX(i, positions.getX(i) * spread);
    positions.setZ(i, positions.getZ(i) * spread);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function stoneSurface(geometry: BufferGeometry, fracture: boolean) {
  const vertices = geometry.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const y = vertices.getY(i);
    const z = vertices.getZ(i);
    const angle = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    if (fracture && FEET.some((foot) => Math.abs(y - foot) < 0.02)) {
      const irregular = 2.9 * Math.sin(3 * angle + y * 0.07) + 1.7 * Math.cos(7 * angle);
      vertices.setY(i, y + irregular * Math.min(1, r / 8));
    }
    const grain = 0.78 + 0.11 * Math.sin(x * 0.23 + y * 0.19) * Math.cos(z * 0.33 - y * 0.08);
    const weather = 0.1 * Math.sin(x * 0.052 + y * 0.057 + z * 0.077);
    const tone = grain + weather;
    colors.push(tone, tone, tone * 0.98);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  vertices.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function merge(parts: BufferGeometry[]) {
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error('Lamp decorative geometry mismatch');
  return merged;
}

const cylinder = (top: number, bottom: number, h: number, y: number, sides: number) =>
  new CylinderGeometry(top, bottom, h, sides).translate(0, y, 0);

function rings(radius: number, tube: number, y: number, sides: number) {
  return new TorusGeometry(radius, tube, 8, sides).rotateX(Math.PI / 2).translate(0, y, 0);
}

export function createLampsMonuments(compact: boolean, height: SiteHeight) {
  const root = new Group();
  const geometries: BufferGeometry[] = [];
  const materials: MeshStandardMaterial[] = [];
  const sides = compact ? 24 : 48;
  const texture = createCinematicSurfaceTexture();
  const sites = ([0, 1] as const).map((site) => {
    const cold = site === 0;
    const shape = raiseLamp(cold ? 'illuin' : 'ormal');
    const world = new Group();
    world.position.x = SITE_X[site];
    root.add(world);
    const stone = new MeshStandardMaterial({
      color: cold ? 0xb0bfca : 0xc1ab83,
      roughness: 0.88,
      metalness: 0.03,
      vertexColors: true,
    });
    const detailing = new MeshStandardMaterial({
      color: cold ? 0xc2d8de : 0xc6a65e,
      roughness: 0.62,
      metalness: 0.22,
    });
    const dark = new MeshStandardMaterial({
      color: cold ? 0x53646c : 0x6d573b,
      roughness: 0.92,
    });
    const light = new Color(cold ? 0x9ee9ff : 0xffc45e);
    const luminous = new MeshStandardMaterial({
      color: light,
      emissive: light,
      emissiveIntensity: 5.2,
      roughness: 0.34,
    });
    applyCinematicSurface(stone, texture, { kind: surfaceKind.stone, period: 65, vein: true });
    applyCinematicSurface(detailing, texture, { kind: surfaceKind.metal, period: 39 });
    applyCinematicSurface(dark, texture, { kind: surfaceKind.stone, period: 25, vein: true });
    materials.push(stone, detailing, dark, luminous);
    const add = (group: Group, geometry: BufferGeometry, material: MeshStandardMaterial) => {
      const mesh = new Mesh(geometry, material);
      geometries.push(geometry);
      group.add(mesh);
      return mesh;
    };
    const foundation = new Group();
    foundation.position.y = height(site, 0, 0);
    world.add(foundation);
    add(
      foundation,
      stoneSurface(broaden(shape.foundation.scale(SCALE, SCALE, SCALE), cold, true), false),
      stone,
    );
    const plinthDetail: BufferGeometry[] = [];
    // Buttressed basal courses connect the huge plinth to the valley bedrock.
    // Remaining ruins keep their mass rather than dissolving with the shaft.
    add(
      foundation,
      stoneSurface(
        merge([cylinder(67, 77, 5.5, 1.5, sides), cylinder(56, 66, 6, 7.2, sides)]),
        false,
      ),
      stone,
    );
    const paving: BufferGeometry[] = [];
    // Radial piers, dressed rings and shadow joints break up the immense plinth.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const pillar = cylinder(5.1, 8.4, 24, 19, cold ? 4 : 8).translate(
        Math.cos(a) * 44,
        0,
        Math.sin(a) * 44,
      );
      plinthDetail.push(pillar);
      paving.push(
        new CylinderGeometry(8.5, 12.8, 19, 4)
          .rotateY(Math.PI / 4)
          .translate(67, 7, 0)
          .rotateY(a),
      );
      paving.push(
        cylinder(8, 11, 3.4, 9, cold ? 4 : 8).translate(Math.cos(a) * 58, 0, Math.sin(a) * 58),
      );
    }
    plinthDetail.push(rings(52, 1.5, 18.6, sides), rings(40, 1.7, 33, sides));
    add(foundation, merge(plinthDetail), detailing);
    add(foundation, merge(paving), dark);
    const sections = shape.sections.map((geom, i) => {
      const group = new Group();
      const foot = FEET[i];
      world.add(group);
      add(
        group,
        stoneSurface(broaden(geom.scale(SCALE, SCALE, SCALE), cold), true).translate(0, -foot, 0),
        stone,
      );
      const seams: BufferGeometry[] = [];
      const ribs: BufferGeometry[] = [];
      for (let n = 1; n <= 7; n++) {
        const t = (foot + (n / 8) * LENGTHS[i]) / SCALE;
        const radius = lerp(0.0385, 0.0205, (t - 0.11) / 0.79) * SCALE;
        seams.push(rings(radius * shaftWidth(t * SCALE), 0.51, (n / 8) * LENGTHS[i], sides));
      }
      for (const y of [3.5, LENGTHS[i] - 3.5]) {
        const radius = lerp(0.0385, 0.0205, (foot + y - FEET[0]) / (0.79 * SCALE)) * SCALE;
        ribs.push(rings(radius * shaftWidth(foot + y) * 1.12, 1.5, y, sides));
      }
      const flutes = cold ? 8 : 12;
      // Long engaged pilasters give the columns an ancient masonry profile.
      const lowRadius =
        lerp(0.0385, 0.0205, (foot - FEET[0]) / (0.79 * SCALE)) * SCALE * shaftWidth(foot);
      const highRadius =
        lerp(0.0385, 0.0205, (foot + LENGTHS[i] - FEET[0]) / (0.79 * SCALE)) *
        SCALE *
        shaftWidth(foot + LENGTHS[i]);
      for (let n = 0; n < flutes; n++) {
        const angle = (n / flutes) * Math.PI * 2;
        const r = (lowRadius + highRadius) * 0.47;
        const h = i === 2 ? LENGTHS[i] * 0.78 : LENGTHS[i] * 0.9;
        ribs.push(
          new CylinderGeometry(cold ? 1.7 : 1.45, cold ? 3.2 : 2.8, h, cold ? 4 : 8)
            .rotateZ(Math.atan2(lowRadius - highRadius, LENGTHS[i]))
            .translate(r, h / 2 + 4, 0)
            .rotateY(angle),
        );
      }
      if (i === 2) {
        // Deep worked bowl supports the core within the existing ice ribs / golden petals.
        const bowlY = 0.949 * SCALE - foot;
        ribs.push(
          cylinder(cold ? 39 : 48, 21, 7, bowlY - 2.8, cold ? 8 : sides),
          rings(cold ? 36 : 45, 2.5, bowlY + 2.3, cold ? 8 : sides),
          rings(cold ? 37 : 46, 1.2, bowlY + 7, cold ? 8 : sides),
        );
        for (let n = 0; n < flutes; n++) {
          const angle = (n / flutes) * Math.PI * 2;
          if (cold) {
            // Faceted, upswept icy corbels flank the ribbed beacon.
            ribs.push(
              new CylinderGeometry(0, 7, 28, 4)
                .rotateZ(-0.54)
                .translate(37, bowlY + 7, 0)
                .rotateY(angle),
              new CylinderGeometry(7, 0, 26, 4)
                .rotateZ(-0.54)
                .translate(24, bowlY - 17, 0)
                .rotateY(angle),
            );
          } else {
            // Rounded petals cup the warm disk; clearly a different silhouette.
            ribs.push(
              new SphereGeometry(1, compact ? 8 : 12, 6)
                .scale(6, 23, 8)
                .rotateZ(-0.63)
                .translate(34, bowlY + 1, 0)
                .rotateY(angle),
            );
          }
        }
        add(
          group,
          shape.vessel
            .scale(SCALE * (cold ? 1.55 : 1.75), SCALE, SCALE * (cold ? 1.55 : 1.75))
            .translate(0, -foot, 0),
          luminous,
        );
      }
      add(group, merge(seams), dark);
      add(group, merge(ribs), detailing);
      return group;
    });
    const count = compact ? 24 : 48;
    const rubbleGeom = new DodecahedronGeometry(1, 0);
    const rubble = new InstancedMesh(rubbleGeom, dark, count);
    const chip = new Object3D();
    geometries.push(rubbleGeom);
    world.add(rubble);
    return { world, sections, luminous, rubble, chip, count };
  });

  return {
    root,
    update(phase: number, time: number) {
      sites.forEach(({ world, sections, luminous, rubble, chip, count }, index) => {
        const site = index as LampSite;
        const pose = lampMonumentPose(site, phase, height);
        world.visible = site === 0 ? phase < 0.47 : phase >= 0.47;
        sections.forEach((section, i) => {
          section.position.copy(pose.sections[i].position);
          section.rotation.z = pose.sections[i].angle;
        });
        luminous.emissiveIntensity = pose.glow * (5.2 + 0.12 * Math.sin(time * 1.8));
        luminous.color
          .set(site === 0 ? 0x9ee9ff : 0xffc45e)
          .multiplyScalar(0.17 + 0.83 * pose.glow);
        rubble.visible = pose.progress > 0.53;
        if (rubble.visible) {
          const direction = site === 0 ? 1 : -1;
          for (let n = 0; n < count; n++) {
            const t = smooth(0.54 + (n % 5) * 0.045, 1, pose.progress);
            const reach = 62 + ((n * 87) % 390);
            const z = ((n * 23) % 109) - 54;
            const x = direction * lerp(reach * 0.86, reach, t);
            const size = 2.1 + (n % 6) * 1.05;
            const y = height(site, x, z * t) + size + Math.sin(Math.PI * t) * (12 + (n % 7) * 3);
            chip.position.set(x, y, z * t);
            const shown = smooth(0, 0.08, t);
            chip.scale.set(size * shown, size * 0.72 * shown, size * 0.85 * shown);
            chip.rotation.set(n * 2.1 + t * 5, n * 0.8, n + t * 7);
            chip.updateMatrix();
            rubble.setMatrixAt(n, chip.matrix);
          }
          rubble.instanceMatrix.needsUpdate = true;
          rubble.computeBoundingSphere();
        }
      });
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      texture.dispose();
      sites.forEach(({ rubble }) => rubble.dispose());
      root.clear();
    },
  };
}
