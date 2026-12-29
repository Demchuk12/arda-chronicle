import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Helm’s Deep ${phone ? 'phone' : 'desktop'} model shows the connected valley, fortress, culvert and caves`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(160_000);
    await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    await page.goto('/mistsia/helms-deep');
    test.skip(
      !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
      'WebGL2 unavailable',
    );
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const viewer = page.locator('ac-model-viewer');
    const poster = viewer.locator('img.poster');
    await expect(poster).toBeVisible();
    await expect
      .poll(() => poster.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(poster).toHaveAttribute('src', /models\/helms-deep\.webp$/);
    const modelFile = phone ? 'helms-deep.phone.glb.gz' : 'helms-deep.glb.gz';
    const loaded = page.waitForResponse(
      (response) => response.url().endsWith('/models/' + modelFile),
      { timeout: 60_000 },
    );
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await loaded).ok()).toBe(true);
    const model = viewer.getByRole('img', { name: /модель Гельмового Яру/ });
    await expect(model).toBeVisible({ timeout: 60_000 });
    await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();
    const initial = await model.elementHandle();
    const renders: Buffer[] = [];
    for (const [id, label] of [
      ['whole', 'Уся ущелина'],
      ['hornburg', 'Горнбург'],
      ['wall', 'Мур'],
      ['ram', 'Таран під брамою'],
      ['dike', 'Гельмів вал'],
      ['caves', 'Печери'],
      ['aglarond', 'Аґларонд'],
    ]) {
      const stop = viewer.getByRole('button', { name: label, exact: true });
      await stop.click();
      await expect(stop).toHaveAttribute('aria-pressed', 'true');
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      renders.push(await model.screenshot({ path: testInfo.outputPath(id + '.png') }));
    }
    for (let i = 1; i < renders.length; i++) expect(renders[i].equals(renders[i - 1])).toBe(false);
    expect(
      await initial?.evaluate(
        (canvas) => canvas === document.querySelector('ac-model-viewer canvas'),
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('Helm’s Deep retains the rebuilt illustration if WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2' || type === 'webgl') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/mistsia/helms-deep');
  const viewer = page.locator('ac-model-viewer');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  const poster = viewer.locator('img.poster');
  await expect(poster).toBeVisible();
  await expect
    .poll(() => poster.evaluate((image) => (image as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
});
