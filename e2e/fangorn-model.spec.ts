import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Fangorn ${phone ? 'phone' : 'desktop'} visits a real forest and Wellinghall ground station`, async ({
    page,
  }) => {
    if (phone) await page.setViewportSize({ width: 390, height: 844 });
    const meshes: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      if (/\/models\/fangorn(?:\.phone)?\.glb\.gz$/.test(request.url())) {
        meshes.push(new URL(request.url()).pathname);
      }
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/mistsia/fangorn?t=TA-3019');
    const viewer = page.locator('ac-model-viewer');
    await expect(viewer.locator('img.poster')).toBeVisible();
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    expect(meshes).toEqual([]);
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    const canvas = viewer.locator('canvas');
    await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
      timeout: 90_000,
    });
    const original = await canvas.elementHandle();
    const hall = viewer.getByRole('button', { name: 'У домі Деревоборода', exact: true });
    await hall.click();
    await expect(hall).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas).toHaveAttribute('data-ground-view', 'active');
    for (const label of ['Веллінґголл', 'Джерело й кам’яна зала', 'Ентава']) {
      const stop = viewer.getByRole('button', { name: label, exact: true });
      await stop.click();
      await expect(stop).toHaveAttribute('aria-pressed', 'true');
      await expect(canvas).toBeVisible();
      await expect(canvas).not.toHaveAttribute('data-ground-view', 'active');
    }
    expect(
      await original?.evaluate((node) => node === document.querySelector('ac-model-viewer canvas')),
    ).toBe(true);
    expect(meshes).toEqual(['/models/fangorn' + (phone ? '.phone' : '') + '.glb.gz']);
    expect(errors).toEqual([]);
  });
}
