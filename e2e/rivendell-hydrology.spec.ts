import { expect, test } from '@playwright/test';

for (const compact of [false, true]) {
  test(`Rivendell ${compact ? 'compact' : 'desktop'} valley model preserves bridge and waterfall views`, async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize(
      compact ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/mistsia/rivendell?t=TA-3018');
    const viewer = page.locator('ac-model-viewer');
    await expect(viewer.locator('img.poster')).toBeVisible();
    const asset = compact ? '/models/rivendell.phone.glb.gz' : '/models/rivendell.glb.gz';
    const response = page.waitForResponse((res) => res.url().endsWith(asset), { timeout: 60_000 });
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await response).ok()).toBe(true);
    const model = viewer.locator('canvas[role="img"]');
    await expect(model).toBeVisible({ timeout: 60_000 });
    await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
      timeout: 60_000,
    });
    for (const [name, frame] of [
      ['Уся долина', 'valley'],
      ['Міст', 'bridge'],
      ['Водоспади', 'falls'],
      ['Бруїненський брід', 'ford'],
    ]) {
      const control = viewer.getByRole('button', { name, exact: true });
      await control.click();
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await model.screenshot({ path: info.outputPath(frame + '.png'), timeout: 60_000 });
    }
    expect(errors).toEqual([]);
  });
}

test('Rivendell retains its updated illustration when WebGL cannot start', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (/^webgl2?$|^experimental-webgl$/.test(type)) return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/mistsia/rivendell?t=TA-3018');
  const viewer = page.locator('ac-model-viewer');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  const poster = viewer.locator('img.poster');
  await expect(poster).toBeVisible();
  await expect
    .poll(() => poster.evaluate((img) => (img as HTMLImageElement).currentSrc))
    .toMatch(/rivendell\.webp$/);
  await expect
    .poll(() => poster.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
});
