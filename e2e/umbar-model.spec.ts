import { expect, test } from '@playwright/test';

for (const phone of [false, true]) {
  test(`Umbar ${phone ? 'phone' : 'desktop'} downloads one mesh and explores the working harbour`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(240_000);
    await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    const requests: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      if (/\/models\/umbar(?:\.phone)?\.glb\.gz$/.test(request.url()))
        requests.push(new URL(request.url()).pathname);
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/mistsia/umbar?t=TA-3018');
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
    const file = phone ? 'umbar.phone.glb.gz' : 'umbar.glb.gz';
    const response = page.waitForResponse((r) => r.url().endsWith('/models/' + file), {
      timeout: 90_000,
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
      ['whole', 'Уся гавань', false],
      ['firth', 'Ферт і мис', false],
      ['quay-eye', 'На причалі', true],
      ['fleet', 'Кораблі корсарів', false],
      ['citadel', 'Цитадель на мисі', false],
      ['pillar', 'Повалений стовп', false],
      ['streets', 'Вулиці', false],
      ['market', 'Базар', false],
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
      if (['whole', 'firth', 'quay-eye', 'fleet'].includes(id))
        pictures.push(
          await canvas.screenshot({ path: testInfo.outputPath(id + '.png'), timeout: 60_000 }),
        );
    }
    for (const [index, picture] of pictures.entries())
      if (index) expect(picture.equals(pictures[index - 1])).toBe(false);
    expect(
      await original?.evaluate((node) => node === document.querySelector('ac-model-viewer canvas')),
    ).toBe(true);
    expect(requests).toEqual(['/models/' + file]);
    expect(errors).toEqual([]);
  });
}
