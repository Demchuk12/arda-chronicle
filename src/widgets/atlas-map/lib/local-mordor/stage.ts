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
import { createMordorTower } from './tower';
import { createMordorEnvironment, mordorHeight } from './environment';
import { createMordorAtmosphere, MORDOR_FOG_COLOR, MORDOR_FOG_DENSITY } from './atmosphere';
import { mordorShot } from './camera';

const AIR = MORDOR_FOG_COLOR;

/** An optical cut in screen space. The same cloud over both coordinate systems
 * makes their switch invisible at full opacity; the atlas itself stays intact. */
function cloudCut() {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 1;
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    uniforms: { cover: { value: 0 }, time: { value: 0 }, air: { value: new Color(AIR) } },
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
        vec2 p=uvScreen*vec2(5.,3.)+vec2(time*.06,-time*.016);
        float n=.58*noise(p)+.28*noise(p*2.2+2.)+.14*noise(p*5.1);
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

export function createMordorStage(compact: boolean) {
  const scene = new Scene();
  scene.name = 'arda-local-mordor-stage';
  scene.background = new Color(AIR);
  scene.fog = new FogExp2(AIR, MORDOR_FOG_DENSITY);
  const camera = new PerspectiveCamera(42, 1, 1.5, 9000);
  const disposed: (() => void)[] = [];
  // Dispose already-created pieces if a later optional constructor fails.
  function add<T extends { root: import('three').Group; dispose(): void }>(part: T): T {
    disposed.push(() => part.dispose());
    scene.add(part.root);
    return part;
  }
  const cut = cloudCut();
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
    const environment = add(createMordorEnvironment(compact));
    const tower = add(createMordorTower(compact, mordorHeight));
    const atmosphere = add(createMordorAtmosphere(compact));
    const viewport = new Vector4();
    const scissor = new Vector4();
    const clearColor = new Color();

    function pose(phase: number, time: number, aspect: number) {
      const shot = mordorShot(phase, aspect);
      camera.position.set(...shot.position);
      camera.lookAt(...shot.target);
      if (shot.roll) camera.rotateZ(shot.roll);
      camera.aspect = aspect;
      camera.fov = shot.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      environment.update(phase, time);
      tower.update(phase, time);
      atmosphere.update(phase, time, camera);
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
        renderer.toneMappingExposure = 1.05;
        // A single bounded directional map adds contact/terrain shadow on real
        // desktop GPUs. Compact and software scenes keep their baked relief.
        renderer.shadowMap.enabled = !compact;
        renderer.shadowMap.type = PCFShadowMap;
        renderer.shadowMap.autoUpdate = !compact;
        renderer.autoClear = true;
        renderer.debug.onShaderError = () => {
          invalidShader = true;
        };
        const result = draw();
        if (invalidShader) throw new Error('Local Mordor shader could not link.');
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
        withLocalRenderer(renderer, () => renderer.render(scene, camera));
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

export type MordorStage = ReturnType<typeof createMordorStage>;
