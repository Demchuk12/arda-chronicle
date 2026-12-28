import { expect, test } from '@playwright/test';

test('dated Fornost opens its ruined historical reconstruction, and scale changes with zoom', async ({
  page,
}) => {
  await page.goto('/mistsia/fornost?t=TA-3019');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Рів Мерців');
  await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/fornost.dike.webp');
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  const ruins = viewer.getByRole('button', { name: 'Рів Мерців', exact: true });
  await expect(ruins).toHaveAttribute('aria-pressed', 'true', { timeout: 60_000 });
  const scale = viewer.locator('.model-scale');
  await expect(scale).toBeVisible();
  const before = await scale
    .locator('.scale-bar')
    .evaluate((bar) => (bar as HTMLElement).style.inlineSize);
  const beforeText = await scale.innerText();
  await viewer.getByRole('button', { name: 'Наблизити', exact: true }).click();
  await expect
    .poll(async () => {
      const width = await scale
        .locator('.scale-bar')
        .evaluate((bar) => (bar as HTMLElement).style.inlineSize);
      return width !== before || (await scale.innerText()) !== beforeText;
    })
    .toBe(true);
  await viewer.getByRole('button', { name: 'Уся фортеця', exact: true }).click();
  await expect(ruins).toHaveAttribute('aria-pressed', 'false');
  await expect(viewer.getByRole('button', { name: 'Уся фортеця', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('dated atlas arrival opens the historical tower before its fall', async ({ page }) => {
  await page.goto('/?t=TA-1200&place=weathertop&view=3d');
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.historical-state')).toContainText('Амон Сул до руйнування');
  await expect(dialog.getByRole('button', { name: 'Вежа Амон Сул', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
    { timeout: 60_000 },
  );
  await dialog.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/weathertop\?t=TA-1200/);
});

test('a city remains visible when WebGL is not available', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/mistsia/fornost');
  const viewer = page.locator('ac-model-viewer');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  await expect(viewer.locator('img.poster')).toBeVisible();
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
});

test('Gondolin uses its portrait reconstruction illustration on a narrow phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia/gondolin');
  const poster = page.locator('ac-model-viewer img.poster');
  await expect(poster).toBeVisible();
  await expect
    .poll(() => poster.evaluate((img) => (img as HTMLImageElement).currentSrc))
    .toContain('gondolin.portrait.webp');
  await expect
    .poll(() => poster.evaluate((img) => (img as HTMLImageElement).naturalHeight))
    .toBe(800);
});
