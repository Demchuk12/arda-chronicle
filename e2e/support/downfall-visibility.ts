import type { Page } from '@playwright/test';

import { NUMENOR_DOWNFALL_CHECKPOINTS } from '../../src/widgets/atlas-map/lib/local-numenor/timing';

export interface DownfallPicture {
  phase: number;
  subsidence: number;
  terrainY: number;
}
interface WorldPicture {
  phase: number;
  curvature: number;
}
export interface DownfallAudit {
  local: DownfallPicture[];
  world: WorldPicture[];
  frames: Record<string, DownfallPicture & { png: string }>;
}

/** Read the actual GL uniforms and submitted indexed terrain/ocean draws in one
 * RAF. Capture the rendered canvas after that frame, never drive the clock. */
export async function installDownfallAudit(page: Page) {
  await page.addInitScript((checkpoints) => {
    const audit: DownfallAudit = { local: [], world: [], frames: {} };
    Object.assign(window, { __downfallAudit: audit });

    const gl = WebGL2RenderingContext.prototype;
    interface Program {
      names: Set<string>;
      phase?: number;
      subsidence?: number;
      terrainY?: number;
      event?: number;
      curvature?: number;
    }
    const programs = new WeakMap<WebGLProgram, Program>();
    const uniforms = new WeakMap<WebGLUniformLocation, { state: Program; name: string }>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
    const localOcean: { phase: number; subsidence: number }[] = [];
    const localTerrain: number[] = [];
    const world: WorldPicture[] = [];

    const locate = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name);
      if (location) {
        let state = programs.get(program);
        if (!state) programs.set(program, (state = { names: new Set() }));
        state.names.add(name);
        uniforms.set(location, { state, name });
      }
      return location;
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      active.set(this, program);
      return use.call(this, program);
    };
    const float = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      const info = location && uniforms.get(location);
      if (info?.name === 'phase') info.state.phase = value;
      if (info?.name === 'subsidence') info.state.subsidence = value;
      return float.call(this, location, value);
    };
    const integer = gl.uniform1i;
    gl.uniform1i = function (location, value) {
      const info = location && uniforms.get(location);
      if (info?.name === 'eventId') info.state.event = value;
      return integer.call(this, location, value);
    };
    const vector = gl.uniform3f;
    gl.uniform3f = function (location, x, y, z) {
      const info = location && uniforms.get(location);
      if (info?.name === 'globe') info.state.curvature = z;
      return vector.call(this, location, x, y, z);
    };
    const vectorArray = gl.uniform3fv;
    gl.uniform3fv = function (location, values, ...rest) {
      const info = location && uniforms.get(location);
      if (info?.name === 'globe') info.state.curvature = values[(rest[0] ?? 0) + 2];
      return Reflect.apply(vectorArray, this, [location, values, ...rest]);
    };
    const matrix = gl.uniformMatrix4fv;
    gl.uniformMatrix4fv = function (location, transpose, values, ...rest) {
      const info = location && uniforms.get(location);
      if (info?.name === 'modelMatrix') info.state.terrainY = values[(rest[0] ?? 0) + 13];
      return Reflect.apply(matrix, this, [location, transpose, values, ...rest]);
    };
    const indexed = gl.drawElements;
    gl.drawElements = function (...args) {
      indexed.call(this, ...args);
      const program = active.get(this);
      const state = program && programs.get(program);
      if (!state) return;
      if (state.names.has('numenorDetail') && state.terrainY !== undefined && args[1] > 10000)
        localTerrain.push(state.terrainY);
      if (
        state.names.has('shoreMap') &&
        state.phase !== undefined &&
        state.subsidence !== undefined &&
        args[1] > 10000
      )
        localOcean.push({ phase: state.phase, subsidence: state.subsidence });
      if (
        state.names.has('previousMap') &&
        state.names.has('nextMap') &&
        state.event === 5 &&
        state.phase !== undefined &&
        state.curvature !== undefined
      )
        world.push({ phase: state.phase, curvature: state.curvature });
    };

    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      raf((now) => {
        const beforeOcean = localOcean.length;
        const beforeTerrain = localTerrain.length;
        const beforeWorld = world.length;
        callback(now);
        const canvas = document.querySelector<HTMLCanvasElement>('.sheet canvas');
        if (!canvas) return;
        if (canvas.dataset.cinematicStage === 'numenor-local') {
          const ocean = localOcean.slice(beforeOcean).at(-1);
          const terrainY = localTerrain.slice(beforeTerrain).at(-1);
          if (!ocean || terrainY === undefined) return;
          const picture = { ...ocean, terrainY };
          audit.local.push(picture);
          // Take the actual first rendered pose at/after each intended beat.
          // On the old timeline it may be late or absent, which is recorded.
          const due = checkpoints.filter(
            (phase) => !audit.frames[String(phase)] && picture.phase >= phase - 1e-7,
          );
          if (due.length) {
            const png = canvas.toDataURL('image/png');
            for (const phase of due) audit.frames[String(phase)] = { ...picture, png };
          }
        } else if (Number.isFinite(Number(canvas.dataset.geographyPhase))) {
          const submitted = world.slice(beforeWorld).at(-1);
          if (submitted) audit.world.push(submitted);
        }
      });
  }, NUMENOR_DOWNFALL_CHECKPOINTS);
}

export async function readDownfallAudit(page: Page): Promise<DownfallAudit> {
  return page.evaluate(
    () => (window as unknown as { __downfallAudit: DownfallAudit }).__downfallAudit,
  );
}
