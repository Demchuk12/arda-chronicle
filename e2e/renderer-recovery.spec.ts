import { expect, test } from '@playwright/test';

interface RecoveryProbe {
  lost: number;
  restored: number;
  restore(): void;
}

test('the atlas recovers its same canvas after real WebGL context loss', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/?t=SA-3300');
  const supported = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    return !!gl?.getExtension('WEBGL_lose_context');
  });
  test.skip(!supported, 'WEBGL_lose_context unavailable');
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  const canvas = (await page.locator('ac-atlas-map canvas').elementHandle())!;
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('ac-atlas-map canvas')!;
    const gl = canvas.getContext('webgl2')!;
    const extension = gl.getExtension('WEBGL_lose_context')!;
    const probe: RecoveryProbe = {
      lost: 0,
      restored: 0,
      restore: () => extension.restoreContext(),
    };
    Object.assign(window, { rendererRecovery: probe });
    canvas.addEventListener('webglcontextlost', () => probe.lost++);
    canvas.addEventListener('webglcontextrestored', () => probe.restored++);
    extension.loseContext();
  });
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { rendererRecovery: RecoveryProbe }).rendererRecovery.lost,
      ),
    )
    .toBe(1);
  await expect(page.locator('.sheet.relief')).toHaveCount(0);
  // Atlas navigation remains available while the GPU renderer is unavailable.
  await expect(page.getByRole('button', { name: 'Третя епоха' })).toBeEnabled();
  await page.evaluate(() =>
    (window as unknown as { rendererRecovery: RecoveryProbe }).rendererRecovery.restore(),
  );
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (window as unknown as { rendererRecovery: RecoveryProbe }).rendererRecovery.restored,
        ),
      { timeout: 30_000 },
    )
    .toBe(1);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  expect(
    await canvas.evaluate((node) => node === document.querySelector('ac-atlas-map canvas')),
  ).toBe(true);
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(page).toHaveURL(/TA-3019/);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  expect(errors).toEqual([]);
});
