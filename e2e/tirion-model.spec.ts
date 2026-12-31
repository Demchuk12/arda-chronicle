import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Tirion ${phone ? 'phone' : 'desktop'} model keeps the hill, terraces and landmarks interactive`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(160_000);
    await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    await page.goto('/mistsia/tirion');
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
    await expect(poster).toHaveAttribute('src', /models\/tirion\.webp$/);
    const modelFile = phone ? 'tirion.phone.glb.gz' : 'tirion.glb.gz';
    const loaded = page.waitForResponse(
      (response) => response.url().endsWith('/models/' + modelFile),
      { timeout: 60_000 },
    );
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await loaded).ok()).toBe(true);
    const model = viewer.getByRole('img', { name: /модель Тіріона/ });
    await expect(model).toBeVisible({ timeout: 60_000 });
    await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();
    const initial = await model.elementHandle();
    const renders: Buffer[] = [];
    for (const [id, label] of [
      ['whole', 'Місто на Туні'],
      ['stairs', 'Сходи й водоспади'],
      ['mindon', 'Міндон Ельдаліева'],
      ['square', 'Площа під Міндоном'],
      ['gate', 'Брама до моря'],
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
