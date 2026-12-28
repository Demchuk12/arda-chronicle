import { expect, test } from '@playwright/test';

test('Vinyamar has an original 3D reconstruction and six camera stops', async ({ page }) => {
  await page.goto('/mistsia/vinyamar');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Віньямар');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/vinyamar.webp');
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((poster: HTMLImageElement) => poster.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(
    viewer.getByText(/План, масштаб і архітектурні деталі є авторською реконструкцією/),
  ).toBeVisible();

  const mesh = page.waitForResponse((r) => r.url().endsWith('/models/vinyamar.glb.gz'));
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  expect((await mesh).ok()).toBe(true);
  await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(viewer.getByRole('img', { name: /модель Віньямара/ })).toBeVisible();

  for (const name of [
    'Гора Тарас',
    'Тераси й західні двері',
    'Північні сходи й берег',
    'Велика зала (розріз)',
    'Обладунки для Туора',
  ]) {
    const stop = viewer.getByRole('button', { name, exact: true });
    await stop.click();
    await expect(stop).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(viewer.getByText(/довгастий синій щит із білим лебединим крилом/)).toBeVisible();
});

test('Vinyamar remains discoverable in the atlas at Tuor’s visit, after the abandonment', async ({
  page,
}) => {
  // The action must be present even when the map renders through its SVG fallback.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-495&place=vinyamar');
  const panel = page.getByRole('complementary', { name: 'Віньямар' });
  await expect(panel.getByRole('button', { name: 'Спуститися сюди в 3D' })).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/\/mistsia\/vinyamar$/);
  await expect(page.locator('ac-model-viewer img.poster')).toBeVisible();
});
