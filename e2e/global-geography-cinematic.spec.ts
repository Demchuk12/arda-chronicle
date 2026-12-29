import { expect, test, type Page } from '@playwright/test';
import { canvas, openAtlas, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

const cases = [
  { stage: 'lamps-local', date: 'YL-900', button: 'Дерева', event: 1, start: 0.35 },
  { stage: 'wrath-local', date: 'FA-587', boundary: 7584, event: 3, start: 0.2 },
  { stage: 'numenor-rise-local', date: 'FA-590', boundary: 7600, event: 4, start: 0.2 },
  { stage: 'numenor-local', date: 'SA-3300', button: 'Третя епоха', event: 5, start: 0.3 },
] as const;

async function installGeographyAudit(page: Page) {
  await page.addInitScript(() => {
    const trace: { phase: number; event: number; marker: number }[] = [];
    Object.assign(window, { __geographyTrace: trace });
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
  });
}

for (const item of cases) {
  test(
    'paints the actual wide atlas terrain at multiple geographic phases: ' + item.stage,
    async ({ page }) => {
      await installGeographyAudit(page);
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
      const capture = async (phase: number, label: string) => {
        const observed = await page.waitForFunction(
          (phase) => {
            const canvas = document.querySelector<HTMLCanvasElement>('.sheet canvas');
            const marker = Number(canvas?.dataset.geographyPhase);
            if (
              !Number.isFinite(marker) ||
              marker < phase ||
              canvas?.dataset.cinematicStage ||
              canvas?.dataset.cinematicStageState
            )
              return false;
            const button = [...document.querySelectorAll('ac-scene-caption button')].find(
              (button) => button.textContent?.trim() === 'Призупинити',
            ) as HTMLButtonElement | undefined;
            if (!button || button.disabled) return false;
            button.click();
            return marker;
          },
          phase,
          { polling: 'raf', timeout: 65_000 },
        );
        await twoPaints(page);
        const path = test.info().outputPath(label + '.png');
        const frame = await canvas(page).screenshot({ path });
        await test.info().attach(label, { path, contentType: 'image/png' });
        const value = Number(await observed.jsonValue());
        await scene(page).getByRole('button', { name: 'Продовжити' }).click();
        return { frame, value };
      };
      const first = await capture(item.start + (1 - item.start) * 0.04, 'early-geography');
      const middle = await capture(item.start + (1 - item.start) * 0.48, 'mid-geography');
      const second = await capture(item.start + (1 - item.start) * 0.77, 'late-geography');
      expect(middle.value - first.value).toBeGreaterThan(0.1);
      expect(second.value - middle.value).toBeGreaterThan(0.1);
      expect(middle.frame.equals(first.frame)).toBe(false);
      expect(second.frame.equals(middle.frame)).toBe(false);
      await expect(scene(page)).toBeHidden({ timeout: 60_000 });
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
