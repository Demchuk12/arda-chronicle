import { describe, expect, it } from 'vitest';
import { DataTexture, MeshStandardMaterial, ShaderLib, WebGLRenderer } from 'three';
import { applyCinematicGroundMap, cinematicGroundGLSL } from './cinematic-ground';

describe('cinematic terrain surface relief', () => {
  it('reuses the existing land map and installs world-space pigment, roughness and normal stages', () => {
    const map = new DataTexture();
    const material = new MeshStandardMaterial({ map });
    applyCinematicGroundMap(material, 36);
    const shader = {
      vertexShader: ShaderLib.standard.vertexShader,
      fragmentShader: ShaderLib.standard.fragmentShader,
      uniforms: {},
    };
    material.onBeforeCompile(
      shader as Parameters<typeof material.onBeforeCompile>[0],
      {} as WebGLRenderer,
    );
    expect(material.map).toBe(map);
    expect(material.bumpMap).toBeNull();
    expect(material.normalMap).toBeNull();
    expect(shader.vertexShader).toContain('groundPoint=position; groundN=normal;');
    expect(shader.fragmentShader).toContain(cinematicGroundGLSL);
    expect(shader.fragmentShader).toContain('groundPoint/36.0');
    expect(shader.fragmentShader).toContain('texture2D(map,gp.zy');
    expect(shader.fragmentShader).toContain('roughnessFactor=groundRoughness');
    expect(shader.fragmentShader).toContain('normal=cinematicGroundNormal');
    expect(shader.fragmentShader).not.toContain('#include <map_fragment>');
    expect(Object.keys(shader.uniforms)).toEqual([]);
    const sameMapDifferentScale = new MeshStandardMaterial({ map });
    applyCinematicGroundMap(sameMapDifferentScale, 54);
    expect(material.customProgramCacheKey()).not.toBe(
      sameMapDifferentScale.customProgramCacheKey(),
    );
    sameMapDifferentScale.dispose();
    material.dispose();
    map.dispose();
  });
});
