import { describe, expect, it, vi } from 'vitest';
import {
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
} from 'three';
import {
  applyCinematicSurface,
  cinematicSurfacePixels,
  cinematicSurfaceSize,
  createCinematicSurfaceTexture,
  surfaceKind,
} from './cinematic-surface';

describe('local-stage material surface', () => {
  it('packs independent deterministic material channels in a small periodic mipmapped data tile', () => {
    const data = cinematicSurfacePixels();
    expect(data).toEqual(cinematicSurfacePixels());
    expect(data.length).toBe(cinematicSurfaceSize ** 2 * 4);
    for (let channel = 0; channel < 4; channel++) {
      const values = Array.from(data).filter((_, i) => i % 4 === channel);
      expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(90);
      // Texture repeats at the tile seam with the same scale of variation as
      // adjacent interior texels, not a discontinuous strip of random noise.
      let edge = 0;
      let interior = 0;
      for (let y = 0; y < cinematicSurfaceSize; y++) {
        const at = (x: number) => data[(y * cinematicSurfaceSize + x) * 4 + channel];
        edge += Math.abs(at(0) - at(cinematicSurfaceSize - 1));
        interior += Math.abs(at(30) - at(31));
      }
      expect(edge).toBeLessThan(interior * 2.5 + 130);
    }
    const texture = createCinematicSurfaceTexture();
    expect(texture.image.width).toBe(128);
    expect(texture.image.height).toBe(128);
    expect(texture.image.data).toEqual(data);
    expect(texture.wrapS).toBe(RepeatWrapping);
    expect(texture.wrapT).toBe(RepeatWrapping);
    expect(texture.minFilter).toBe(LinearMipmapLinearFilter);
    expect(texture.generateMipmaps).toBe(true);
    expect(texture.colorSpace).toBe(NoColorSpace);
    texture.dispose();
  });

  it('retains existing shader hooks and binds a shared tile, normal and roughness treatment', () => {
    const material = new MeshStandardMaterial();
    const texture = createCinematicSurfaceTexture();
    const original = vi.fn();
    material.onBeforeCompile = original;
    material.customProgramCacheKey = () => 'existing-emissive';
    applyCinematicSurface(material, texture, {
      kind: surfaceKind.stone,
      period: 32,
      course: 4.8,
      mask: '1.-step(.01,vFurnace.x)',
    });
    const shader = {
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: [
        '#include <common>',
        '#include <color_fragment>',
        '#include <roughnessmap_fragment>',
        '#include <metalnessmap_fragment>',
        '#include <normal_fragment_maps>',
      ].join('\n'),
      uniforms: {},
    } as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader, undefined as never);
    expect(original).toHaveBeenCalledOnce();
    expect(shader.uniforms['cinematicMaterialMap'].value).toBe(texture);
    expect(shader.fragmentShader).toContain('normal=surfaceNormal');
    expect(shader.fragmentShader).toContain('roughnessFactor=mix');
    expect(shader.fragmentShader).toContain('float surfaceMask=1.-step(.01,vFurnace.x)');
    expect(material.customProgramCacheKey()).toContain('existing-emissive');
    const second = new MeshStandardMaterial();
    applyCinematicSurface(second, texture, { kind: surfaceKind.metal, period: 32 });
    expect(second.customProgramCacheKey()).not.toBe(material.customProgramCacheKey());
    material.dispose();
    second.dispose();
    texture.dispose();
  });
});
