import { BoxGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CITIES, type GroundStation } from '../config/cities';
import {
  EYE_HEIGHT,
  groundField,
  groundLook,
  groundTarget,
  standingEye,
  turnGround,
  zoomGround,
} from './ground-view';

const surface = (x: number, y: number, z: number, kind = 7) => {
  const geometry = new BoxGeometry(3, 1, 3);
  geometry.setAttribute(
    '_kind',
    new Float32BufferAttribute(new Array(geometry.getAttribute('position').count).fill(kind), 1),
  );
  const mesh = new Mesh(geometry, new MeshBasicMaterial());
  mesh.position.set(x, y - 0.5, z);
  mesh.updateMatrixWorld(true);
  return mesh;
};

function dispose(...meshes: Mesh<BoxGeometry, MeshBasicMaterial>[]) {
  for (const mesh of meshes) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}

const station: GroundStation = { point: [5, -7], elevation: 15, field: 55, portraitField: 65 };

describe('ground camera stations', () => {
  it('anchors the eye to the actual highest walkable surface, not an estimated altitude', () => {
    const terrain = surface(5, 14.2, 7, 6);
    const paving = surface(5, 15.15, 7);
    const eye = standingEye(station, [terrain, paving])!;
    expect(eye.x).toBe(5);
    expect(eye.y).toBeCloseTo(15.15 + EYE_HEIGHT, 8);
    expect(eye.z).toBe(7);
    dispose(terrain, paving);
  });

  it('rejects a changed elevation, missing ground, a roof, and a body covering the station', () => {
    const pavement = surface(5, 15, 7);
    const raised = surface(5, 17.1, 7);
    const roof = surface(5, 15.7, 7, 2);
    const figure = surface(5, 16.5, 7, 4);
    const tallRoof = surface(5, 38, 7, 2);
    expect(standingEye(station, [])).toBeUndefined();
    expect(standingEye(station, [pavement, raised])).toBeUndefined();
    expect(standingEye(station, [pavement, roof])).toBeUndefined();
    expect(standingEye(station, [pavement, figure])).toBeUndefined();
    expect(standingEye(station, [pavement, tallRoof])).toBeUndefined();
    dispose(pavement, raised, roof, figure, tallRoof);
  });

  for (const city of CITIES.filter((entry) => entry.views.some((view) => view.ground))) {
    for (const view of city.views.filter((entry) => entry.ground)) {
      it(`${city.slug}/${view.id} keeps a fixed human eye through unlimited look and optical zoom, and resets the authored camera`, () => {
        const config = view.ground!;
        const eye = new Vector3(config.point[0], config.elevation + EYE_HEIGHT, -config.point[1]);
        const look = groundLook(view, eye)!;
        const initial = groundLook(view, eye)!;
        expect(
          groundTarget(look).distanceTo(new Vector3(view.at[0], view.at[2], -view.at[1])),
        ).toBeLessThan(0.00001);
        expect(groundField(look, 0.45)).toBeGreaterThan(groundField(look, 1.6));
        for (let i = 0; i < 50; i++) {
          turnGround(look, 1.7, i < 25 ? 1 : -1);
          zoomGround(look, i < 25 ? 1.4 : 1 / 1.4);
          expect(look.eye.equals(eye)).toBe(true);
          expect(Math.abs(look.pitch)).toBeLessThanOrEqual((Math.PI * 78) / 180);
          expect(groundTarget(look).distanceTo(eye)).toBeCloseTo(look.focusDistance, 8);
          expect(groundField(look, 0.45)).toBeGreaterThanOrEqual(24);
          expect(groundField(look, 0.45)).toBeLessThanOrEqual(82);
        }
        expect(groundTarget(look).equals(groundTarget(initial))).toBe(false);
        expect(groundLook(view, eye)).toEqual(initial);
      });
    }
  }
});
