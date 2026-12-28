import { expect, test } from '@playwright/test';

for (const device of ['desktop', 'phone'] as const) {
  test(`Argonath ${device} model loads and opens the statues, gorge and lake views`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(160_000);
    await page.setViewportSize(
      device === 'desktop' ? { width: 1280, height: 800 } : { width: 390, height: 844 },
    );
    await page.goto('/mistsia/argonath');
    test.skip(
      !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
      'WebGL2 unavailable',
    );
    const poster = page.locator('ac-model-viewer img.poster');
    await expect(poster).toBeVisible();
    await expect
      .poll(() => poster.evaluate((img) => (img as HTMLImageElement).currentSrc))
      .toMatch(device === 'phone' ? /argonath\.portrait\.webp$/ : /argonath\.webp$/);
    await expect
      .poll(() => poster.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await poster.screenshot({ path: testInfo.outputPath('poster.png') });
    const loaded = page.waitForResponse(
      (response) => response.url().endsWith('/models/argonath.glb.gz'),
      { timeout: 60_000 },
    );
    await page.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await loaded).ok()).toBe(true);
    const model = page.getByRole('img', { name: /модель Арґонату|реконструкція Арґонату/ });
    await expect(model).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();

    for (const [id, name] of [
      ['whole', 'Брама королів'],
      ['carving', 'Кам’яна постать'],
      ['other-king', 'Друга постать'],
      ['gorge', 'Ущелина Андуїну'],
      ['lake', 'Вихід до Нен-Гітоелю'],
    ]) {
      const stop = page.getByRole('button', { name });
      await stop.click();
      await expect(stop).toHaveAttribute('aria-pressed', 'true');
      // Reduced-motion contexts select immediately; wait for rendered pixels.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await model.screenshot({ path: testInfo.outputPath(id + '.png'), timeout: 45_000 });
    }
    await expect(page.getByText(/показано лише його північну частину/)).toBeVisible();
  });
}

test('Argonath is shown on the atlas after its construction and offers its model', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=TA-1000&place=argonath');
  const marker = page.locator('svg.map .place[aria-label="Арґонат"]');
  await expect(marker).toHaveClass(/gone/);
  await page.goto('/?t=TA-3019&place=argonath');
  await expect(marker).not.toHaveClass(/gone/);
  const panel = page.getByRole('complementary', { name: 'Арґонат' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Спуститися сюди в 3D' })).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Арґонат');
  await expect(page.getByRole('button', { name: 'Роздивитися у 3D' })).toBeVisible();
});
