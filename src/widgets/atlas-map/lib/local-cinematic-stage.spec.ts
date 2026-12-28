import {
  ACESFilmicToneMapping,
  BasicShadowMap,
  Color,
  Group,
  Mesh,
  ShaderMaterial,
  NoToneMapping,
  PCFShadowMap,
  Vector4,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createLocalCinematicStage, type LocalStageOptions } from './local-cinematic-stage';

const options = (compact = false): LocalStageOptions => ({
  name: 'test-local',
  compact,
  fogColor: 0x758695,
  fogDensity: 0.00019,
  shot: () => ({ position: [0, 20, 10], target: [0, 0, 0], fov: 40 }),
  build: () => () => undefined,
});

function renderer() {
  const raw = {
    toneMapping: NoToneMapping,
    toneMappingExposure: 0.8,
    autoClear: true,
    shadowMap: { enabled: false, type: BasicShadowMap, autoUpdate: false, needsUpdate: true },
    debug: { onShaderError: vi.fn() },
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getScissorTest: () => false,
    getClearAlpha: () => 0.75,
    getClearColor: (value: Color) => value.setHex(0xffffff),
    getViewport: (value: Vector4) => value.set(0, 0, 480, 320),
    getScissor: (value: Vector4) => value.set(0, 0, 420, 240),
    setRenderTarget: vi.fn(),
    setViewport: vi.fn(),
    setScissor: vi.fn(),
    setScissorTest: vi.fn(),
    setClearColor: vi.fn(),
    render: vi.fn(),
    compileAsync: vi.fn(async () => undefined),
  };
  return { raw, shared: raw as unknown as WebGLRenderer };
}

describe('shared local cinematic renderer', () => {
  it('uses local light/fog and returns every renderer setting before the atlas redraws', async () => {
    const { raw, shared } = renderer();
    const originalShaderHandler = raw.debug.onShaderError;
    const update = vi.fn();
    const stage = createLocalCinematicStage({
      ...options(),
      fogAt: (_phase, fog, background) => {
        fog.color.setHex(0x526677);
        fog.density = 0.00028;
        background.copy(fog.color);
      },
      build: () => update,
    });
    raw.render.mockImplementation((scene: Scene) => {
      expect(scene.name).toBe('test-local');
      expect(raw.toneMapping).toBe(ACESFilmicToneMapping);
      expect(raw.shadowMap).toMatchObject({ enabled: true, type: PCFShadowMap, autoUpdate: true });
      expect(scene.fog?.color.getHex()).toBe(0x526677);
      expect(scene.fog).toHaveProperty('density', 0.00028);
    });
    await stage.warm(shared, 1.2);
    stage.draw(shared, 0.4, 2.8, 1.2);
    expect(update).toHaveBeenLastCalledWith(0.4, 2.8, expect.objectContaining({ aspect: 1.2 }));
    expect(raw.toneMapping).toBe(NoToneMapping);
    expect(raw.toneMappingExposure).toBe(0.8);
    expect(raw.shadowMap).toEqual({
      enabled: false,
      type: BasicShadowMap,
      autoUpdate: false,
      needsUpdate: true,
    });
    expect(raw.debug.onShaderError).toBe(originalShaderHandler);
    expect(raw.setClearColor).toHaveBeenLastCalledWith(expect.any(Color), 0.75);
    stage.dispose();
  });

  it('draws an authored internal optical cut on the same context without clearing its local picture', () => {
    const { raw, shared } = renderer();
    const stage = createLocalCinematicStage({
      ...options(),
      internalVeil: (phase) => (phase === 0.47 ? 1 : 0),
    });
    let overlays = 0;
    raw.render.mockImplementation((scene: Scene) => {
      if (scene.name === 'test-local') {
        expect(raw.autoClear).toBe(true);
      } else {
        expect(raw.autoClear).toBe(false);
        const mesh = scene.children[0] as Mesh;
        expect(mesh.material).toBeInstanceOf(ShaderMaterial);
        expect((mesh.material as ShaderMaterial).uniforms['cover'].value).toBe(1);
        overlays++;
      }
    });
    stage.draw(shared, 0.41, 4, 1);
    expect(raw.render).toHaveBeenCalledTimes(1);
    stage.draw(shared, 0.47, 5, 1);
    expect(raw.render).toHaveBeenCalledTimes(3);
    expect(overlays).toBe(1);
    expect(raw.autoClear).toBe(true);
    expect(raw.toneMapping).toBe(NoToneMapping);
    stage.dispose();
  });

  it('restores shared state even if a compact scene draw throws', () => {
    const { raw, shared } = renderer();
    const originalShaderHandler = raw.debug.onShaderError;
    const stage = createLocalCinematicStage(options(true));
    raw.render.mockImplementation(() => {
      expect(raw.shadowMap.enabled).toBe(false);
      throw Error('optional draw failed');
    });
    expect(() => stage.draw(shared, 0.4, 4, 1)).toThrow('optional draw failed');
    expect(raw.toneMapping).toBe(NoToneMapping);
    expect(raw.autoClear).toBe(true);
    expect(raw.debug.onShaderError).toBe(originalShaderHandler);
    stage.dispose();
  });

  it('disposes each previously constructed group once if a later asset fails', () => {
    const release = vi.fn();
    expect(() =>
      createLocalCinematicStage({
        ...options(),
        build(own) {
          own({ root: new Group(), dispose: release });
          throw Error('construction failed');
        },
      }),
    ).toThrow('construction failed');
    expect(release).toHaveBeenCalledOnce();
  });
});
