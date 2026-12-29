import { expect, test } from '@playwright/test';

for (const slug of ['lorien', 'fangorn']) {
  for (const phone of [false, true]) {
    test(`${slug} ${phone ? 'phone' : 'desktop'} presents a dated forest reconstruction and only loads the selected mesh`, async ({
      page,
    }) => {
      const requests: string[] = [];
      const errors: string[] = [];
      page.on('request', (request) => {
        const path = new URL(request.url()).pathname;
        if (path.includes('/models/') && path.endsWith('.glb.gz')) requests.push(path);
      });
      page.on('pageerror', (error) => errors.push(error.message));
      if (phone) await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/mistsia/${slug}?t=TA-3019`);
      const viewer = page.locator('ac-model-viewer');
      await expect(viewer.locator('.historical-state')).toContainText('3019');
      await expect(viewer.locator('img.poster')).toHaveAttribute('src', `models/${slug}.webp`);
      await expect
        .poll(() =>
          viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
      expect(requests).toEqual([]);
      await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
      await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
        timeout: 90_000,
      });
      await expect(viewer.locator('canvas')).toBeVisible();
      await expect(viewer.locator('.model-scale')).toBeVisible();
      const mesh = `/models/${slug}${phone ? '.phone' : ''}.glb.gz`;
      const canvas = viewer.locator('canvas');
      const original = await canvas.elementHandle();
      const painted = async () => {
        await canvas.scrollIntoViewIfNeeded({ timeout: 60_000 });
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
        return canvas.screenshot({ timeout: 60_000 });
      };
      const overview = await painted();
      const stops =
        slug === 'fangorn'
          ? ['Веллінґголл', 'У домі Деревоборода', 'Джерело й кам’яна зала', 'Ентава']
          : [
              'Брама',
              'Чертог Келеборна',
              'Мости між малорнами',
              'Під кронами',
              'Кут між річками',
              'Керін Амрот',
            ];
      for (const label of stops) {
        const stop = viewer.getByRole('button', { name: label, exact: true });
        await stop.click();
        await expect(stop).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas).toBeVisible();
        if (label === 'У домі Деревоборода' || label === 'Під кронами') {
          await expect(canvas).toHaveAttribute('data-ground-view', 'active');
        } else {
          await expect(canvas).not.toHaveAttribute('data-ground-view', 'active');
        }
      }
      const final = await painted();
      expect(final.equals(overview)).toBe(false);
      expect(
        await original?.evaluate(
          (node) => node === document.querySelector('ac-model-viewer canvas'),
        ),
      ).toBe(true);
      expect(requests).toEqual([mesh]);
      expect(errors).toEqual([]);
    });
  }
}

test('Fangorn appears in the model gallery without a mesh download', async ({ page }) => {
  const models: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) models.push(request.url());
  });
  await page.goto('/mistsia?mode=gallery&t=TA-3019&q=Fangorn');
  const card = page.locator('.gallery li');
  await expect(card).toHaveCount(1);
  await expect(card.locator('img')).toHaveAttribute('src', 'models/fangorn.webp');
  await expect(card.locator('.model-period')).toContainText('3019');
  await expect(card.getByRole('link', { name: /Фанґорн.*Сторінка та 3D/ })).toHaveAttribute(
    'href',
    /mistsia\/fangorn\?t=TA-3019/,
  );
  expect(models).toEqual([]);
});

test('the existing Fangorn atlas location launches its new forest model', async ({ page }) => {
  const models: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) models.push(new URL(request.url()).pathname);
  });
  await page.goto('/?t=TA-3019&place=fangorn&view=3d');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
    timeout: 90_000,
  });
  await expect(viewer.locator('.historical-state')).toContainText('Фанґорн');
  expect(models).toEqual(['/models/fangorn.glb.gz']);
});
