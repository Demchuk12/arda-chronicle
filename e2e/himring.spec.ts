import { expect, test } from '@playwright/test';

test('Himring has an original 3D reconstruction and four camera stops', async ({ page }) => {
  await page.goto('/mistsia/himring');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Гімрінґ');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/himring.webp');
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((poster: HTMLImageElement) => poster.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(viewer.getByText(/План фортеці й розміри ландшафту вигадані/)).toBeVisible();

  const mesh = page.waitForResponse((r) => r.url().endsWith('/models/himring.glb.gz'));
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  expect((await mesh).ok()).toBe(true);
  await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(viewer.getByRole('img', { name: /модель Гімрінґу/ })).toBeVisible();

  for (const name of ['Твердиня Маедроса', 'Брама й двір', 'Східний рубіж']) {
    const stop = viewer.getByRole('button', { name, exact: true });
    await stop.click();
    await expect(stop).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(
    viewer.getByText(/Далекі географічні об’єкти не вміщено в цю локальну модель/),
  ).toBeVisible();
});

test('Himring is also discoverable through the First Age atlas', async ({ page }) => {
  // The action must be present even when the map renders through its SVG fallback.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-450&place=himring');
  const panel = page.getByRole('complementary', { name: 'Гімрінґ' });
  await expect(panel.getByRole('button', { name: 'Спуститися сюди в 3D' })).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/\/mistsia\/himring$/);
  await expect(page.locator('ac-model-viewer img.poster')).toBeVisible();
});
