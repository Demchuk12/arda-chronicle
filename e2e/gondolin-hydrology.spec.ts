import { expect, test } from '@playwright/test';

for (const mobile of [false, true]) {
  test(`Gondolin updated ${mobile ? 'compact' : 'desktop'} mesh preserves official cameras`, async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    await page.goto('/mistsia/gondolin?t=FA-450');
    const viewer = page.locator('ac-model-viewer');
    const poster = viewer.locator('img.poster');
    await expect(poster).toBeVisible();
    await expect
      .poll(() => poster.evaluate((img) => (img as HTMLImageElement).currentSrc))
      .toMatch(mobile ? /gondolin\.portrait\.webp$/ : /gondolin\.webp$/);
    const asset = mobile ? '/models/gondolin.phone.glb.gz' : '/models/gondolin.glb.gz';
    const response = page.waitForResponse((res) => res.url().endsWith(asset), { timeout: 60_000 });
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await response).ok()).toBe(true);
    const model = viewer.locator('canvas[role="img"]');
    await expect(model).toBeVisible({ timeout: 60_000 });
    for (const view of ['Місто й рівнина', 'Західна брама']) {
      const control = viewer.getByRole('button', { name: view, exact: true });
      await control.click();
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();
    }
    await model.screenshot({ path: info.outputPath('gondolin-stair.png'), timeout: 60_000 });
    expect(errors).toEqual([]);
  });
}
