import type { Page } from '@playwright/test';

interface WaterDraw {
  phase: number | null;
  offset: number | null;
}

// The shared terrain fragment must compile and submit an indexed terrain draw
// through the real local-stage renderer, not simply occur in a source string.
export async function installHydrologyDrawAudit(page: Page) {
  await page.addInitScript(() => {
    const draws: WaterDraw[] = [];
    Object.assign(window, { __numenorWaterDraws: draws });
    const gl = WebGL2RenderingContext.prototype;
    const shaders = new WeakSet<WebGLShader>();
    const programs = new WeakSet<WebGLProgram>();
    const locations = new WeakMap<
      WebGLUniformLocation,
      { program: WebGLProgram; key: keyof WaterDraw }
    >();
    const values = new WeakMap<WebGLProgram, WaterDraw>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();

    const shaderSource = gl.shaderSource;
    gl.shaderSource = function (shader, source) {
      if (source.includes('numenorInlandWater') && source.includes('numenorWaterFinish'))
        shaders.add(shader);
      return shaderSource.call(this, shader, source);
    };
    const attach = gl.attachShader;
    gl.attachShader = function (program, shader) {
      if (shaders.has(shader)) {
        programs.add(program);
        values.set(program, { phase: null, offset: null });
      }
      return attach.call(this, program, shader);
    };
    const getLocation = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (location && programs.has(program) && (name === 'risePhase' || name === 'riseOffset')) {
        locations.set(location, { program, key: name === 'risePhase' ? 'phase' : 'offset' });
      }
      return location;
    };
    const uniform = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      const entry = location && locations.get(location);
      if (entry) values.get(entry.program)![entry.key] = value;
      return uniform.call(this, location, value);
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      active.set(this, program);
      return use.call(this, program);
    };
    const draw = gl.drawElements;
    gl.drawElements = function (...args) {
      const program = active.get(this);
      const value = program && values.get(program);
      // Terrain index buffers are the only indexed draws of this fragment.
      if (value && args[1] > 10000) draws.push({ ...value });
      return draw.apply(this, args);
    };
  });
}

export async function hydrologyDraws(page: Page): Promise<WaterDraw[]> {
  return page.evaluate(
    () => (window as unknown as { __numenorWaterDraws: WaterDraw[] }).__numenorWaterDraws,
  );
}
