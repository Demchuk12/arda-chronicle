import { expect, test } from '@playwright/test';
import { audit, canvas, openAtlas, restore, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

for (const item of [
  { stage: 'lamps-local', before: 'YL-900', after: 'YT-1', button: 'Дерева' },
  { stage: 'numenor-local', before: 'SA-3300', after: 'TA-3019', button: 'Третя епоха' },
  { stage: 'wrath-local', before: 'FA-587', after: 'FA-588', boundary: 7584 },
] as const) {
  test(
    'actual textured material draws and releases with the local chapter: ' + item.stage,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript(() => {
        const profile = { draws: 0 };
        Object.assign(window, { __cinematicMaterials: profile });
        const gl = WebGL2RenderingContext.prototype;
        const programs = new WeakSet<WebGLProgram>();
        const locations = gl.getUniformLocation;
        gl.getUniformLocation = function (program, name) {
          const location = locations.call(this, program, name);
          if (name === 'cinematicMaterialMap' && location) programs.add(program);
          return location;
        };
        const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
        const use = gl.useProgram;
        gl.useProgram = function (program) {
          use.call(this, program);
          active.set(this, program);
        };
        // Observe actual draw calls with a linked program carrying the sampler,
        // rather than asserting a material name or a shader source string.
        const methods = gl as unknown as Record<string, (...args: unknown[]) => unknown>;
        for (const name of [
          'drawElements',
          'drawArrays',
          'drawElementsInstanced',
          'drawArraysInstanced',
        ]) {
          const draw = methods[name];
          methods[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
            const result = Reflect.apply(draw, this, args);
            const program = active.get(this);
            if (program && programs.has(program)) profile.draws++;
            return result;
          };
        }
      });
      await openAtlas(page, item.stage, item.before);
      const original = (await canvas(page).elementHandle())!;
      const baseline = await audit(page);
      const waitForPaint = page.waitForFunction(
        (stage) => {
          const profile = (window as unknown as { __cinematicMaterials: { draws: number } })
            .__cinematicMaterials;
          const map = document.querySelector('.sheet canvas');
          if (!profile.draws || map?.getAttribute('data-cinematic-stage') !== stage) return false;
          const dialog = document.querySelector('ac-scene-caption');
          const button = [...(dialog?.querySelectorAll('button') ?? [])].find(
            (candidate) => candidate.textContent?.trim() === 'Призупинити',
          );
          if (!button || button.disabled) return false;
          button.click();
          return true;
        },
        item.stage,
        { timeout: 90_000, polling: 'raf' },
      );
      if ('button' in item)
        await page.getByRole('button', { name: item.button, exact: true }).click();
      else {
        const slider = page.getByRole('slider', { name: 'Лік років' });
        const value = await slider.evaluate((e: HTMLInputElement) => Number(e.value));
        for (let step = value; step < item.boundary; step++) await slider.press('ArrowRight');
      }
      await waitForPaint;
      await expect(scene(page).getByRole('button', { name: 'Продовжити' })).toBeVisible();
      await twoPaints(page);
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', item.stage);
      expect((await audit(page)).contexts).toBe(baseline.contexts);
      const frozen = await canvas(page).screenshot();
      await page.waitForTimeout(300);
      expect((await canvas(page).screenshot()).equals(frozen)).toBe(true);
      const beforeSkip = await audit(page);
      await scene(page).getByRole('button', { name: 'Пропустити' }).click();
      await restore(page, item.after);
      expect(await original.evaluate((e) => e === document.querySelector('.sheet canvas'))).toBe(
        true,
      );
      const afterSkip = await audit(page);
      expect(afterSkip.gpu.deletedTextures).toBeGreaterThan(beforeSkip.gpu.deletedTextures);
      expect(afterSkip.lost).toBe(baseline.lost);
      expect(errors).toEqual([]);
    },
  );
}
