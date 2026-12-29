import {
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import {
  LAMP_SITE_ORIGINS,
  lampSiteAftermathHeight,
  lampSiteHeightAt,
  type LampSite,
} from './environment';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const random = (id: number, salt: number) => {
  let n = Math.imul(id + 11, 374761393) + Math.imul(salt, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export interface FaultContact {
  x: number;
  z: number;
  endX: number;
  endZ: number;
  birth: number;
  lift: number;
  flight: number;
  size: number;
  seed: number;
}

/** Samples the actual three terrain fractures. A shard begins on a fault lip,
 * travels down the displaced slope, and settles where that slope ends.
 * The front's analytic arrival time drives both talus and the trailing ash.
 * Local units are a visual reconstruction, not a claimed canonical scale.
 */
export function lampFaultContacts(site: LampSite, count: number): FaultContact[] {
  const contacts: FaultContact[] = [];
  const direction = site === 0 ? 1 : -1;
  for (let id = 0; id < count * 4 && contacts.length < count; id++) {
    const branch = id % 3;
    const u = mix(-780, 780, random(id, 3));
    let dx = u,
      dz: number;
    let nx: number,
      nz = 1;
    if (branch === 0) {
      dz = 0.24 * dx + 32 * Math.sin(dx / 110) + 13 * Math.sin(dx / 27 + 0.7 * Math.sin(dx / 14));
      nx = -0.24;
    } else if (branch === 1) {
      dz = u;
      dx = -0.43 * dz - 46 * Math.sin(dz / 94);
      nx = 1;
      nz = 0.43;
    } else {
      dz = -0.65 * dx - 58 * Math.sin(dx / 131 + 1);
      nx = 0.65;
    }
    const normal = Math.hypot(nx, nz);
    nx /= normal;
    nz /= normal;
    const cx = direction * (492 + dx),
      cz = 9 * direction + dz;
    if (Math.hypot(cx, cz) < 200 || Math.hypot(dx / 1050, dz / 1240) > 0.83) continue;
    const offset = branch === 0 ? 55 : branch === 1 ? 43 : 37;
    const aX = cx + nx * offset * direction,
      aZ = cz + nz * offset;
    const bX = cx - nx * offset * direction,
      bZ = cz - nz * offset;
    const higherA = lampSiteAftermathHeight(site, aX, aZ) > lampSiteAftermathHeight(site, bX, bZ);
    const side = higherA ? 1 : -1;
    const fuzz = mix(0.62, 1.27, random(id, 12));
    const x = cx + side * nx * offset * fuzz * direction,
      z = cz + side * nz * offset * fuzz;
    const length = mix(0.82, 1.92, random(id, 19));
    const endX = cx - side * nx * offset * (length - 0.62) * direction,
      endZ = cz - side * nz * offset * (length - 0.62);
    if (lampSiteAftermathHeight(site, x, z) <= lampSiteAftermathHeight(site, endX, endZ) + 4)
      continue;
    const distance = Math.hypot(x - 492 * direction, z - 9 * direction);
    const birth =
      (site === 0 ? 0.41 : 0.68) +
      (site === 0 ? 0.045 : 0.12) * clamp(distance / 1800) ** (1 / 0.78) +
      mix(0, 0.004, random(id, 37));
    const seed = random(id, 41);
    contacts.push({
      x,
      z,
      endX,
      endZ,
      birth,
      lift: mix(4, 65, random(id, 27) ** 1.8),
      flight: mix(0.014, 0.032, random(id, 33)) * (site === 0 ? 1 : 1.24),
      size: mix(1.1, 22, seed ** 3.1),
      seed,
    });
  }
  return contacts;
}

/** Analytic, seekable fall with a short rebound; the centre cannot penetrate
 * the live deformed terrain, and the scale never changes once exposed. */
export function lampRockAt(site: LampSite, contact: FaultContact, phase: number) {
  if (phase < contact.birth) return null;
  const age = (phase - contact.birth) / contact.flight;
  const t = clamp(age);
  const travel = smooth(0, 1, t);
  const x = mix(contact.x, contact.endX, travel),
    z = mix(contact.z, contact.endZ, travel);
  const arc =
    contact.lift * 4 * t * (1 - t) +
    contact.lift * 0.09 * Math.sin(Math.PI * clamp((age - 1) / 0.26));
  const base = lampSiteHeightAt(site, x, z, phase);
  return {
    x,
    z,
    y: base + contact.size * 0.82 + arc,
    turn: Math.min(age, 1.26) * (2.1 + 3.3 * contact.seed),
    exposure: smooth(0, 0.13, age),
  };
}

/** Small and large fragments pick out the enormous moving scar, rather than
 * a stationary pile of monument pieces or arbitrary floating particles. */
export function createLampsLandfall(compact: boolean) {
  const root = new Group();
  root.name = 'Terrain-contact talus from the opening regional rifts';
  const geo = new IcosahedronGeometry(1, 0);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const form = 0.84 + 0.19 * Math.sin(x * 17 + y * 8.3 - z * 13.1);
    p.setXYZ(i, x * form, y * form, z * form);
  }
  geo.computeVertexNormals();
  const mat = new MeshStandardMaterial({ flatShading: true, roughness: 0.96 });
  const sites = ([0, 1] as const).map((site) => {
    const contacts = lampFaultContacts(site, compact ? 102 : 260);
    const mesh = new InstancedMesh(geo, mat, contacts.length);
    mesh.name = site === 0 ? 'Illuin rolling open-rift rock' : 'Ormal rolling open-rift rock';
    mesh.position.x = LAMP_SITE_ORIGINS[site];
    mesh.frustumCulled = false;
    mesh.count = 0;
    root.add(mesh);
    return { contacts, mesh };
  });
  const obj = new Object3D();
  const shade = new Color();
  const dark = [new Color('#58565a'), new Color('#655446')] as const;
  const light = [new Color('#9a9b91'), new Color('#bb9b77')] as const;
  let lastPhase = -1;
  return {
    root,
    update(phase: number) {
      if (lastPhase === phase) return;
      lastPhase = phase;
      const site = phase < 0.47 ? 0 : 1;
      sites[1 - site].mesh.visible = false;
      const { contacts, mesh } = sites[site];
      mesh.visible = true;
      let n = 0;
      for (const contact of contacts) {
        const pose = lampRockAt(site, contact, phase);
        if (!pose) continue;
        const size = contact.size * pose.exposure;
        obj.position.set(pose.x, pose.y, pose.z);
        obj.rotation.set(
          contact.seed * 2.9 + pose.turn,
          contact.seed * 5.2 + pose.turn * 0.31,
          pose.turn * 0.66 + contact.seed * 1.9,
        );
        obj.scale.set(size, size * 0.63, size * 0.86);
        obj.updateMatrix();
        mesh.setMatrixAt(n, obj.matrix);
        shade.copy(dark[site]).lerp(light[site], 0.28 + contact.seed * 0.53);
        mesh.setColorAt(n, shade);
        n++;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      sites.forEach(({ mesh }) => mesh.dispose());
      geo.dispose();
      mat.dispose();
      root.clear();
    },
  };
}
