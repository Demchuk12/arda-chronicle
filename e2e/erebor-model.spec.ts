import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Erebor ${phone ? 'phone' : 'desktop'} uses the proper mesh and explores both outside and inside`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(240_000);
    await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    const requests: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      if (/\/models\/erebor(?:\.phone)?\.glb\.gz$/.test(request.url()))
        requests.push(new URL(request.url()).pathname);
    });
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto('/mistsia/erebor');
    test.skip(
      !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
      'WebGL2 unavailable',
    );
    const viewer = page.locator('ac-model-viewer');
    const poster = viewer.locator('img.poster');
    await expect(poster).toBeVisible();
    await expect
      .poll(() => poster.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(requests).toEqual([]);
    const file = phone ? 'erebor.phone.glb.gz' : 'erebor.glb.gz';
    const response = page.waitForResponse((r) => r.url().endsWith('/models/' + file), {
      timeout: 60_000,
    });
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await response).ok()).toBe(true);
    const canvas = viewer.locator('canvas');
    await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
      timeout: 90_000,
    });
    const original = await canvas.elementHandle();
    const pictures: Buffer[] = [];
    for (const [id, label, ground] of [
      ['whole', 'Самотня гора', false],
      ['gate', 'Головна брама', false],
      ['gate-eye', 'Біля підніжжя брами', true],
      ['ravenhill', 'Воронова висота', false],
      ['hidden-door', 'Потаємні двері', true],
      ['hall', 'Зала Трора', false],
      ['hall-eye', 'Всередині зали Трора', true],
      ['river-source', 'Витік Келдуїну', false],
      ['hoard', 'Скарбниця', false],
    ] as const) {
      const button = viewer.getByRole('button', { name: label, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      if (ground) await expect(canvas).toHaveAttribute('data-ground-view', 'active');
      else await expect(canvas).not.toHaveAttribute('data-ground-view', 'active');
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      if (['whole', 'gate-eye', 'hidden-door', 'hall-eye', 'river-source'].includes(id)) {
        pictures.push(
          await canvas.screenshot({ path: testInfo.outputPath(id + '.png'), timeout: 45_000 }),
        );
      }
    }
    for (const [index, picture] of pictures.entries()) {
      if (index) expect(picture.equals(pictures[index - 1])).toBe(false);
    }
    expect(
      await original?.evaluate((node) => node === document.querySelector('ac-model-viewer canvas')),
    ).toBe(true);
    expect(requests).toEqual(['/models/' + file]);
    expect(errors).toEqual([]);
  });
}

test('Erebor keeps the revised illustration without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl' || type === 'webgl2') return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/mistsia/erebor');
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
