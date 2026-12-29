import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Grey Havens ${phone ? 'phone' : 'desktop'} loads its harbour, estuary, farewell and separate Tower Hills from one mesh`, async ({
    page,
  }) => {
    if (phone) await page.setViewportSize({ width: 390, height: 844 });
    const meshes: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (/\/models\/grey-havens(?:\.phone)?\.glb\.gz$/.test(path)) meshes.push(path);
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/mistsia/grey-havens?t=TA-3021');
    const viewer = page.locator('ac-model-viewer');
    await expect(viewer.locator('img.poster')).toBeVisible();
    expect(meshes).toEqual([]);
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({
      timeout: 60_000,
    });
    await expect(viewer.locator('canvas')).toBeVisible();
    await expect(viewer.locator('.model-scale')).toBeVisible();
    const labels = ['Гирло Лун', 'Прощання', 'Білі вежі', 'Уся гавань'];
    for (const label of labels) {
      const button = viewer.getByRole('button', { name: label, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(viewer.locator('canvas')).toBeVisible();
    }
    expect(meshes).toEqual(['/models/grey-havens' + (phone ? '.phone' : '') + '.glb.gz']);
    expect(errors).toEqual([]);
  });
}
