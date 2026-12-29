import { expect, test, type Page } from '@playwright/test';
import { canvas, openAtlas, scene } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

const cases = [
  {
    stage: 'lamps-local',
    date: 'YL-900',
    button: 'Дерева',
    event: 1,
    start: 0.35,
    caption: 'Нові обриси материків',
  },
  {
    stage: 'wrath-local',
    date: 'FA-587',
    boundary: 7584,
    event: 3,
    start: 0.2,
    caption: 'Море поглинає Белеріанд',
  },
  {
    stage: 'numenor-rise-local',
    date: 'FA-590',
    boundary: 7600,
    event: 4,
    start: 0.2,
    caption: 'Острів здіймається з моря',
  },
  {
    stage: 'numenor-local',
    date: 'SA-3300',
    button: 'Третя епоха',
    event: 5,
    start: 0.3,
    caption: 'Зникнення острова · новий світ',
  },
] as const;

async function installGeographyAudit(page: Page, start: number, event: number) {
  await page.addInitScript(
    ({ start, event }) => {
      const trace: { phase: number; event: number; marker: number }[] = [];
      const frames: Record<string, { phase: number; png: string }> = {};
      Object.assign(window, { __geographyTrace: trace, __geographyFrames: frames });
      // Capture the actual submitted image immediately after the app's own RAF
      // draw, without pausing or mutating its clock. A second Playwright action
      // after a screenshot can consume the entire remaining beat on a slow GPU.
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: unknown[]
      ) {
        if (type === 'webgl2' || type === 'webgl')
          args[0] = { ...(args[0] as object | undefined), preserveDrawingBuffer: true };
        return Reflect.apply(getContext, this, [type, ...args]);
      } as typeof HTMLCanvasElement.prototype.getContext;
      const checkpoints = [
        ['early-geography', start],
        ['mid-geography', start + (1 - start) * 0.5],
        ['late-geography', start + (1 - start) * 0.8],
      ] as const;
      const gl = WebGL2RenderingContext.prototype;
      const uniforms = new WeakMap<WebGLUniformLocation, { program: WebGLProgram; name: string }>();
      const programs = new WeakMap<
        WebGLProgram,
        { names: Set<string>; phase?: number; event?: number }
      >();
      const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
      const locate = gl.getUniformLocation;
      gl.getUniformLocation = function (program, name) {
        const location = locate.call(this, program, name);
        if (location) {
          uniforms.set(location, { program, name });
          let state = programs.get(program);
          if (!state) programs.set(program, (state = { names: new Set() }));
          state.names.add(name);
        }
        return location;
      };
      const use = gl.useProgram;
      gl.useProgram = function (program) {
        use.call(this, program);
        active.set(this, program);
      };
      const float = gl.uniform1f;
      gl.uniform1f = function (location, value) {
        float.call(this, location, value);
        const info = location && uniforms.get(location);
        if (info?.name === 'phase') programs.get(info.program)!.phase = value;
      };
      const integer = gl.uniform1i;
      gl.uniform1i = function (location, value) {
        integer.call(this, location, value);
        const info = location && uniforms.get(location);
        if (info?.name === 'eventId') programs.get(info.program)!.event = value;
      };
      const submitted = (context: WebGL2RenderingContext) => {
        const program = active.get(context);
        const state = program && programs.get(program);
        const canvas = context.canvas;
        if (!(canvas instanceof HTMLCanvasElement) || canvas.dataset.cinematicStage) return;
        const marker = Number(canvas.dataset.geographyPhase);
        if (
          state?.names.has('previousMap') &&
          state.names.has('nextMap') &&
          Number.isFinite(marker) &&
          state.phase !== undefined &&
          state.event !== undefined
        )
          trace.push({ phase: state.phase, event: state.event, marker });
      };
      const indexed = gl.drawElements;
      gl.drawElements = function (...args) {
        indexed.call(this, ...args);
        submitted(this);
      };
      const arrays = gl.drawArrays;
      gl.drawArrays = function (...args) {
        arrays.call(this, ...args);
        submitted(this);
      };
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) =>
        raf((now) => {
          const first = trace.length;
          callback(now);
          const canvas = document.querySelector<HTMLCanvasElement>('.sheet canvas');
          const marker = Number(canvas?.dataset.geographyPhase);
          if (!canvas || canvas.dataset.cinematicStage || !Number.isFinite(marker)) return;
          if (
            !trace
              .slice(first)
              .some((draw) => draw.event === event && Math.abs(draw.phase - marker) < 0.001)
          )
            return;
          for (const [label, phase] of checkpoints) {
            if (Math.abs(marker - phase) > 0.001) continue;
            // The early phase is held across the optical exit. Keep its last
            // painted frame, when the cloud cut has cleared.
            if (label !== 'early-geography' && frames[label]) continue;
            frames[label] = { phase: marker, png: canvas.toDataURL('image/png') };
          }
        });
    },
    { start, event },
  );
}

for (const item of cases) {
  test(
    'paints the actual wide atlas terrain at multiple geographic phases: ' + item.stage,
    async ({ page }) => {
      await installGeographyAudit(page, item.start, item.event);
      await openAtlas(page, item.stage, item.date, { width: 1100, height: 690 });
      if ('button' in item)
        await page.getByRole('button', { name: item.button, exact: true }).click();
      else
        await page
          .getByRole('slider', { name: 'Лік років' })
          .evaluate((el: HTMLInputElement, value) => {
            el.value = String(value);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }, item.boundary);
      const prepared = await page.waitForFunction(
        () => {
          const button = [...document.querySelectorAll('ac-scene-caption button')].find(
            (button) => button.textContent?.trim() === 'Призупинити',
          ) as HTMLButtonElement | undefined;
          if (!button || button.disabled) return false;
          const stageState =
            document.querySelector<HTMLCanvasElement>('.sheet canvas')?.dataset.cinematicStageState;
          if (stageState === 'loading') {
            button.click();
            return 'paused';
          }
          return 'ready';
        },
        undefined,
        { polling: 'raf', timeout: 60_000 },
      );
      if ((await prepared.jsonValue()) === 'paused') {
        await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'ready', {
          timeout: 45_000,
        });
        await scene(page).getByRole('button', { name: 'Продовжити' }).click();
      }
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', item.stage, {
        timeout: 45_000,
      });
      await expect(scene(page).getByText(item.caption, { exact: true })).toBeVisible({
        timeout: 90_000,
      });
      await expect(scene(page)).toBeHidden({ timeout: 90_000 });
      const frames = await page.evaluate(
        () =>
          (
            window as unknown as {
              __geographyFrames: Record<string, { phase: number; png: string }>;
            }
          ).__geographyFrames,
      );
      const names = ['early-geography', 'mid-geography', 'late-geography'];
      for (const name of names) {
        const frame = frames[name];
        expect(frame, 'missing rendered frame: ' + name).toBeDefined();
        const path = test.info().outputPath(name + '.png');
        const body = Buffer.from(frame.png.split(',')[1], 'base64');
        await test.info().attach(name, { body, contentType: 'image/png' });
        await import('node:fs/promises').then(({ writeFile }) => writeFile(path, body));
      }
      expect(frames[names[1]].phase - frames[names[0]].phase).toBeGreaterThan(0.1);
      expect(frames[names[2]].phase - frames[names[1]].phase).toBeGreaterThan(0.1);
      expect(frames[names[1]].png).not.toBe(frames[names[0]].png);
      expect(frames[names[2]].png).not.toBe(frames[names[1]].png);
      const trace = await page.evaluate(
        () =>
          (
            window as unknown as {
              __geographyTrace: { phase: number; event: number; marker: number }[];
            }
          ).__geographyTrace,
      );
      const draws = trace.filter((draw) => draw.event === item.event);
      expect(draws.length).toBeGreaterThan(4);
      for (const fraction of [0, 0.5, 0.8, 1]) {
        const expected = item.start + (1 - item.start) * fraction;
        expect(
          draws.some(
            ({ phase, marker }) =>
              Math.abs(phase - expected) < 0.001 && Math.abs(marker - phase) < 0.001,
          ),
        ).toBe(true);
      }
    },
  );
}
