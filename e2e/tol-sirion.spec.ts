import { expect, test } from '@playwright/test';

test('Tol Sirion has an original 3D reconstruction and four camera stops', async ({ page }) => {
  await page.goto('/mistsia/tol-sirion');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Тол-Сіріон');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/tol-sirion.webp');
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((poster: HTMLImageElement) => poster.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(viewer.getByText(/Обриси й розміри вигадані/)).toBeVisible();

  const mesh = page.waitForResponse((r) => r.url().endsWith('/models/tol-sirion.glb.gz'));
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  expect((await mesh).ok()).toBe(true);
  await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(viewer.getByRole('img', { name: /модель Тол-Сіріону/ })).toBeVisible();

  for (const name of ['Мінас-Тіріт', 'Міст на острів', 'Дорога вздовж Сіріону']) {
    const stop = viewer.getByRole('button', { name, exact: true });
    await stop.click();
    await expect(stop).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(viewer.getByText(/розташування соснових гаїв змодельовано умовно/)).toBeVisible();
});

test('Tol Sirion is also discoverable through the First Age atlas', async ({ page }) => {
  // The action must be present even when the map renders through its SVG fallback.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-450&place=tol-sirion');
  const panel = page.getByRole('complementary', { name: 'Тол-Сіріон' });
  await expect(panel.getByRole('button', { name: 'Спуститися сюди в 3D' })).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/\/mistsia\/tol-sirion$/);
  await expect(page.locator('ac-model-viewer img.poster')).toBeVisible();
});

test('Tol Sirion bears its darker name only during Sauron’s occupation', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  for (const [year, name] of [
    [456, 'Тол-Сіріон'],
    [457, 'Тол-ін-Ґаурхот'],
    [465, 'Тол-Сіріон'],
  ] as const) {
    await page.goto('/?t=FA-' + year);
    await expect(page.locator('svg.map').getByRole('button', { name, exact: true })).toBeAttached();
  }
});
