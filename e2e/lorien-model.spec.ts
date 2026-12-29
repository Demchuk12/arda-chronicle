import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Caras Galadhon ${phone ? 'phone' : 'desktop'} loads one mesh and opens a genuine fountain eye station`, async ({
    page,
  }) => {
    if (phone) await page.setViewportSize({ width: 390, height: 844 });
    const meshes: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      if (/\/models\/lorien(?:\.phone)?\.glb\.gz$/.test(request.url())) {
        meshes.push(new URL(request.url()).pathname);
      }
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/mistsia/lorien?t=TA-3019');
    const viewer = page.locator('ac-model-viewer');
    await expect(viewer.locator('img.poster')).toBeVisible();
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    expect(meshes).toEqual([]);
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
      timeout: 90_000,
    });
    const canvas = viewer.locator('canvas');
    const original = await canvas.elementHandle();
    const eye = viewer.getByRole('button', { name: 'Під кронами', exact: true });
    await eye.click();
    await expect(eye).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas).toHaveAttribute('data-ground-view', 'active');
    for (const label of [
      'Мости між малорнами',
      'Кут між річками',
      'Сад Ґаладріель',
      'Керін Амрот',
    ]) {
      const button = viewer.getByRole('button', { name: label, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(canvas).not.toHaveAttribute('data-ground-view', 'active');
    }
    expect(
      await original?.evaluate((node) => node === document.querySelector('ac-model-viewer canvas')),
    ).toBe(true);
    expect(meshes).toEqual(['/models/lorien' + (phone ? '.phone' : '') + '.glb.gz']);
    expect(errors).toEqual([]);
  });
}
