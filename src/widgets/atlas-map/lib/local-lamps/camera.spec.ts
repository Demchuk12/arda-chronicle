import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { lampsShot } from './camera';
import { lampMonumentPose } from './monuments';
import { lampSiteHeightAt } from './environment';
import { LAMP_SITE_X, LAMPS_INTERNAL_CUT, lampSiteAt, lampsInternalVeil } from './timing';

function projection(phase: number, aspect: number) {
  const shot = lampsShot(phase, aspect);
  const camera = new PerspectiveCamera(shot.fov, aspect, 1.5, 9000);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return (point: Vector3) => point.clone().project(camera);
}

const aspects = [390 / 844, 0.65, 1, 1.3, 1.6, 2.05];

describe('Two distant local Lamps', () => {
  it.each(aspects)(
    'shows the full pillar, moving bowl, and the length of its impact at aspect %s',
    (aspect) => {
      for (const phase of [
        0.24, 0.29, 0.33, 0.36, 0.39, 0.41, 0.45, 0.51, 0.53, 0.57, 0.61, 0.65, 0.68, 0.72, 0.76,
      ]) {
        const site = lampSiteAt(phase);
        const x = LAMP_SITE_X[site];
        const pose = lampMonumentPose(site, phase, (site, x, z) =>
          lampSiteHeightAt(site, x, z, phase),
        );
        const screen = projection(phase, aspect);
        // Sample the moving bowl and the independently rotating crown above it.
        // The enclosing radius allows for the cage and a small debris spread.
        const tip = new Vector3(0, site === 0 ? 77 : 50, 0)
          .applyAxisAngle(new Vector3(0, 0, 1), pose.sections[2].angle)
          .add(pose.core);
        const points = [
          new Vector3(x - 60, 0, 0),
          new Vector3(x + 60, 0, 0),
          new Vector3(x, 0, 60),
          pose.core,
          tip,
        ];
        for (const dx of [-40, 40]) {
          for (const dz of [-40, 40]) points.push(pose.core.clone().add(new Vector3(dx, 0, dz)));
        }
        for (const section of pose.sections) {
          points.push(section.position.clone().add(new Vector3(x, 0, 0)));
        }
        for (const point of points) {
          const p = screen(point);
          expect(Math.abs(p.x), JSON.stringify({ phase, aspect, x: p.x })).toBeLessThan(0.98);
          expect(p.y).toBeGreaterThan(aspect < 0.9 ? -0.54 : -0.76);
          expect(p.y).toBeLessThan(0.95);
          expect(Math.abs(p.z)).toBeLessThan(1);
        }
      }
    },
  );

  it('establishes each living lamp low and large, then follows the bowl and raises the eye for impact', () => {
    for (const [opening, impact] of [
      [0.29, 0.41],
      [0.53, 0.68],
    ]) {
      const site = lampSiteAt(opening);
      const x = LAMP_SITE_X[site];
      const first = projection(opening, 1.6);
      const bottom = first(new Vector3(x, 0, 0));
      const top = first(new Vector3(x, site === 0 ? 517 : 486, 0));
      expect(top.y - bottom.y).toBeGreaterThan(1.1);
      const shot = lampsShot(opening, 1.6);
      expect(shot.target[1]).toBeGreaterThan(shot.position[1]);
      const last = lampsShot(impact, 1.6);
      expect(last.position[1]).toBeGreaterThan(shot.position[1] + 100);
      expect(Math.sign(last.target[0] - x)).toBe(site === 0 ? 1 : -1);
      expect(Math.abs(last.target[0] - x)).toBeGreaterThan(225);
      expect(last.target[1]).toBeLessThan(shot.target[1] - 150);
    }
  });

  it('cranes upward after each impact to show the regional fracture field', () => {
    const north = lampsShot(0.445, 1.6);
    const south = lampsShot(0.8, 1.6);
    expect(north.position[1]).toBeGreaterThan(350);
    expect(north.position[2]).toBeGreaterThan(1100);
    expect(south.position[1]).toBeGreaterThan(500);
    expect(south.position[2]).toBeGreaterThan(1400);
    expect(south.target[2]).toBeLessThan(-100);
    // Tall displays get their own overview rather than cropping the rift field.
    expect(lampsShot(0.8, 390 / 844).position[2]).toBeGreaterThan(1700);
  });
  it('edits only under the exact opaque ash cut and never flies between sites', () => {
    const left = lampsShot(LAMPS_INTERNAL_CUT - 0.000001, 1.6);
    const right = lampsShot(LAMPS_INTERNAL_CUT, 1.6);
    expect(left.position[0]).toBeLessThan(-3000);
    expect(right.position[0]).toBeGreaterThan(3000);
    expect(right.position[0] - left.position[0]).toBeGreaterThan(6900);
    expect(lampsInternalVeil(LAMPS_INTERNAL_CUT)).toBe(1);
    for (const aspect of [390 / 844, 1, 1.6]) {
      let previous: Vector3 | undefined;
      let velocity: Vector3 | undefined;
      let previousFov: number | undefined;
      let previousSite: number | undefined;
      for (let phase = 0.18; phase <= 0.8; phase += 1 / 600) {
        const site = lampSiteAt(phase);
        const s = lampsShot(phase, aspect);
        const position = new Vector3(...s.position);
        expect(Math.abs(position.x - LAMP_SITE_X[site])).toBeLessThan(250);
        expect(position.z).toBeGreaterThan(800);
        expect(
          position.y - lampSiteHeightAt(site, position.x - LAMP_SITE_X[site], position.z, phase),
        ).toBeGreaterThan(80);
        if (previous && previousSite === site) {
          const movement = position.clone().sub(previous);
          expect(movement.length()).toBeLessThan(11.4);
          if (velocity) expect(movement.clone().sub(velocity).length()).toBeLessThan(2.0);
          velocity = movement;
          if (previousFov !== undefined) expect(Math.abs(s.fov - previousFov)).toBeLessThan(0.65);
        } else {
          velocity = undefined;
        }
        previous = position;
        previousFov = s.fov;
        previousSite = site;
      }
    }
  });
});
