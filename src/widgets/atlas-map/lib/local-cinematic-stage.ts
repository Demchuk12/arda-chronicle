import {
  ACESFilmicToneMapping,
  Color,
  FogExp2,
  Mesh,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector4,
  type WebGLRenderer,
} from 'three';
import type { Group } from 'three';

interface Shot {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  roll?: number;
}
interface Part {
  root: Group;
  dispose(): void;
}
type Own = <T extends Part>(part: T) => T;

export interface LocalStageOptions {
  name: string;
  compact: boolean;
  fogColor: number;
  fogDensity: number;
  far?: number;
  veilColor?: number;
  /** Same shared optical cut for an authored change of local camera/site. */
  internalVeil?: (phase: number) => number;
  spray?: boolean;
  shadow?: boolean;
  exposure?: number;
  shot: (phase: number, aspect: number) => Shot;
  fogAt?: (phase: number, fog: FogExp2, background: Color) => void;
  build: (own: Own) => (phase: number, time: number, camera: PerspectiveCamera) => void;
}

/** An optical cut in screen space. The same cloud over both coordinate systems
 * makes their switch invisible at full opacity; the atlas itself stays intact. */
function cloudCut(air: number, spray = false) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 1;
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    uniforms: { cover: { value: 0 }, time: { value: 0 }, air: { value: new Color(air) } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 uvScreen;
      void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform float time,cover;
      uniform vec3 air;
      varying vec2 uvScreen;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=uvScreen*${spray ? 'vec2(3.1,7.4)+vec2(time*.13,-time*.024)' : 'vec2(5.,3.)+vec2(time*.06,-time*.016)'};
        float n=.58*noise(p)+.28*noise(p*2.2+2.)+.14*noise(p*5.1);
        ${spray ? 'n=mix(n,noise(p*vec2(.7,3.4)+vec2(time*.25,4.)),.17);' : ''}
        float density=smoothstep(1.-cover-.26,1.-cover+.22,n);
        float alpha=max(density*cover,smoothstep(.61,1.,cover));
        gl_FragColor=vec4(air*mix(.76,1.34,n),alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    draw(renderer: WebGLRenderer, cover: number, time: number) {
      if (cover <= 0) return;
      material.uniforms['cover'].value = cover;
      material.uniforms['time'].value = time;
      const autoClear = renderer.autoClear;
      try {
        renderer.autoClear = false;
        renderer.render(scene, camera);
      } finally {
        renderer.autoClear = autoClear;
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      scene.clear();
    },
  };
}

export function createLocalCinematicStage(options: LocalStageOptions) {
  const scene = new Scene();
  scene.name = options.name;
  const background = new Color(options.fogColor);
  const fog = new FogExp2(options.fogColor, options.fogDensity);
  scene.background = background;
  scene.fog = fog;
  const camera = new PerspectiveCamera(42, 1, 1.5, options.far ?? 9000);
  const shadowsOn = !options.compact && options.shadow !== false;
  const disposed: (() => void)[] = [];
  // Dispose already-created pieces if a later optional constructor fails.
  function add<T extends Part>(part: T): T {
    disposed.push(() => part.dispose());
    scene.add(part.root);
    return part;
  }
  const cut = cloudCut(options.veilColor ?? options.fogColor, options.spray);
  disposed.push(() => cut.dispose());
  const dispose = () => {
    for (const release of disposed.splice(0).reverse()) {
      try {
        release();
      } catch {
        /* Release the remaining optional assets. */
      }
    }
    scene.clear();
  };
  try {
    const update = options.build(add);
    const viewport = new Vector4();
    const scissor = new Vector4();
    const clearColor = new Color();

    function pose(phase: number, time: number, aspect: number) {
      const shot = options.shot(phase, aspect);
      camera.position.set(...shot.position);
      camera.lookAt(...shot.target);
      if (shot.roll) camera.rotateZ(shot.roll);
      camera.aspect = aspect;
      camera.fov = shot.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      options.fogAt?.(phase, fog, background);
      update(phase, time, camera);
    }

    // This renderer is owned by the atlas. Never leave local grade, shadows,
    // clear state or scissor behind if an optional material fails.
    function withLocalRenderer<T>(renderer: WebGLRenderer, draw: () => T): T {
      const toneMapping = renderer.toneMapping;
      const exposure = renderer.toneMappingExposure;
      const autoClear = renderer.autoClear;
      const shadows = renderer.shadowMap.enabled;
      const shadowType = renderer.shadowMap.type;
      const shadowAutoUpdate = renderer.shadowMap.autoUpdate;
      const shadowNeedsUpdate = renderer.shadowMap.needsUpdate;
      const target = renderer.getRenderTarget();
      const face = renderer.getActiveCubeFace();
      const level = renderer.getActiveMipmapLevel();
      const scissorTest = renderer.getScissorTest();
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(clearColor);
      renderer.getViewport(viewport);
      renderer.getScissor(scissor);
      const shaderError = renderer.debug.onShaderError;
      let invalidShader = false;
      try {
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = options.exposure ?? 1.05;
        // A single bounded directional map adds contact/terrain shadow on real
        // desktop GPUs. Compact and software scenes keep their baked relief.
        renderer.shadowMap.enabled = shadowsOn;
        renderer.shadowMap.type = PCFShadowMap;
        renderer.shadowMap.autoUpdate = shadowsOn;
        renderer.autoClear = true;
        renderer.debug.onShaderError = () => {
          invalidShader = true;
        };
        const result = draw();
        if (invalidShader) throw new Error('Optional local scene shader could not link.');
        return result;
      } finally {
        renderer.debug.onShaderError = shaderError;
        renderer.toneMapping = toneMapping;
        renderer.toneMappingExposure = exposure;
        renderer.shadowMap.enabled = shadows;
        renderer.shadowMap.type = shadowType;
        renderer.shadowMap.autoUpdate = shadowAutoUpdate;
        renderer.shadowMap.needsUpdate = shadowNeedsUpdate;
        renderer.autoClear = autoClear;
        renderer.setRenderTarget(target, face, level);
        renderer.setViewport(viewport);
        renderer.setScissor(scissor);
        renderer.setScissorTest(scissorTest);
        renderer.setClearColor(clearColor, alpha);
      }
    }

    return {
      /** Compiling during endpoint terrain loading avoids a first-shot hitch. */
      warm(renderer: WebGLRenderer, aspect: number) {
        pose(0.3, 0, aspect);
        return withLocalRenderer(renderer, () => renderer.compileAsync(scene, camera));
      },
      draw(renderer: WebGLRenderer, phase: number, time: number, aspect: number) {
        pose(phase, time, aspect);
        withLocalRenderer(renderer, () => {
          renderer.render(scene, camera);
          const cover = options.internalVeil?.(phase) ?? 0;
          if (cover > 0) cut.draw(renderer, Math.min(1, cover), time);
        });
      },
      veil(renderer: WebGLRenderer, opacity: number, time: number) {
        if (opacity > 0) withLocalRenderer(renderer, () => cut.draw(renderer, opacity, time));
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

export type LocalStage = ReturnType<typeof createLocalCinematicStage>;
