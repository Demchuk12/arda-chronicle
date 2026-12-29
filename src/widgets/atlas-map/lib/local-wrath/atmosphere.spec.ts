import { InstancedBufferGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createWrathAtmosphere, wrathDust, wrathGateDust } from './atmosphere';
import { wrathHeight, wrathHeightAt } from './environment';

describe('Local Angband atmospheric timing', () => {
  it('schedules individual slope dust in the terrain collapse order and keeps the intact view clear', () => {
    expect(wrathDust(0.24, 0)).toBe(0);
    expect(wrathDust(0.24, 1)).toBe(0);
    expect(wrathDust(0.24, 2)).toBe(0);
    expect(wrathDust(0.34, 1)).toBeGreaterThan(0);
    expect(wrathDust(0.34, 0)).toBe(0);
    expect(wrathDust(0.34, 2)).toBe(0);
    expect(wrathDust(0.38, 0)).toBeGreaterThan(0);
    expect(wrathDust(0.38, 2)).toBe(0);
    expect(wrathDust(0.47, 2)).toBeGreaterThan(0);
    for (let i = 0; i < 3; i++) expect(wrathDust(0.62, i)).toBe(0);
  });

  it('keeps the gate approach readable before fracture and clears dust before the atlas cut', () => {
    expect(wrathGateDust(0.39)).toBe(0);
    expect(wrathGateDust(0.44)).toBeGreaterThan(0);
    expect(wrathGateDust(0.5)).toBe(1);
    expect(wrathGateDust(0.59)).toBeLessThan(0.4);
    expect(wrathGateDust(0.62)).toBe(0);
  });

  it('brings rising ash off the collapsing peaks and into the distant gate apron', () => {
    const atmosphere = createWrathAtmosphere(true, wrathHeight);
    const dust = atmosphere.root.getObjectByName(
      'Three independent slope avalanches and gate dust',
    ) as Mesh<InstancedBufferGeometry>;
    const body = dust.geometry.getAttribute('body');
    atmosphere.update(0.48, 6);
    const raised = Array.from(
      { length: dust.geometry.instanceCount },
      (_, i) => body.getY(i) - wrathHeightAt(body.getX(i), body.getZ(i), 0.48),
    );
    expect(Math.max(...raised)).toBeGreaterThan(90);
    atmosphere.update(0.55, 7);
    expect(
      Array.from({ length: dust.geometry.instanceCount }, (_, i) => body.getZ(i)).some(
        (z) => z > 150,
      ),
    ).toBe(true);
    atmosphere.dispose();
  });

  it('anchors visible billows to the actual moving slopes, limits compact count and restores deterministic seeks', () => {
    const atmosphere = createWrathAtmosphere(true, wrathHeight);
    const dust = atmosphere.root.getObjectByName(
      'Three independent slope avalanches and gate dust',
    ) as Mesh<InstancedBufferGeometry>;
    const camera = new PerspectiveCamera();
    camera.position.set(220, 210, 850);
    atmosphere.update(0.24, 3.6, camera);
    expect(dust.geometry.instanceCount).toBe(0);
    const sky = atmosphere.root.getObjectByName('Brooding cold-silver sky');
    expect(sky?.position.distanceTo(new Vector3(220, 210, 850))).toBeCloseTo(0);
    atmosphere.update(0.48, 7.2, camera);
    expect(dust.geometry.instanceCount).toBeGreaterThan(0);
    expect(dust.geometry.instanceCount).toBeLessThanOrEqual(49);
    const body = dust.geometry.getAttribute('body');
    for (let i = 0; i < dust.geometry.instanceCount; i++) {
      const x = body.getX(i);
      const y = body.getY(i);
      const z = body.getZ(i);
      expect([x, y, z, body.getW(i)].every(Number.isFinite)).toBe(true);
      expect(y).toBeGreaterThan(wrathHeightAt(x, z, 0.48));
    }
    const before = Array.from(body.array).slice(0, dust.geometry.instanceCount * 4);
    atmosphere.update(0.62, 9.3, camera);
    expect(dust.geometry.instanceCount).toBe(0);
    atmosphere.update(0.48, 7.2, camera);
    expect(Array.from(body.array).slice(0, dust.geometry.instanceCount * 4)).toEqual(before);
    atmosphere.dispose();
    expect(atmosphere.root.children).toHaveLength(0);
  });
});
