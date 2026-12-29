import { expect, test } from '@playwright/test';

for (const slug of ['pelargir', 'umbar', 'grey-havens']) {
  for (const phone of [false, true]) {
    test(`${slug} ${phone ? 'phone' : 'desktop'} loads a dated representative reconstruction lazily`, async ({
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
      await page.goto(`/mistsia/${slug}?t=SA-2500`);
      const viewer = page.locator('ac-model-viewer');
      await expect(viewer.locator('.historical-state')).toContainText('Ілюстрований період');
      await expect(viewer.locator('.historical-state')).toContainText('Третьої епохи');
      await expect
        .poll(() =>
          viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
      expect(requests).toEqual([]);
      await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
      await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({
        timeout: 90_000,
      });
      await expect(viewer.locator('.model-scale')).toBeVisible();
      const modelPath = `/models/${slug}${phone ? '.phone' : ''}.glb.gz`;
      expect(requests).toEqual([modelPath]);
      const first = await viewer.locator('canvas').screenshot();
      const secondView = viewer.getByRole('button', {
        name: slug === 'pelargir' ? 'Доки' : slug === 'umbar' ? 'Кораблі корсарів' : 'Причали',
        exact: true,
      });
      await secondView.click();
      await expect(secondView).toHaveAttribute('aria-pressed', 'true');
      await expect
        .poll(async () => (await viewer.locator('canvas').screenshot()).equals(first))
        .toBe(false);
      if (slug === 'pelargir') {
        for (const label of ['Гирло Сіріту', 'Робочі причали', 'Зовнішній причал']) {
          const button = viewer.getByRole('button', { name: label, exact: true });
          await button.click();
          await expect(button).toHaveAttribute('aria-pressed', 'true');
          await expect(viewer.locator('canvas')).toBeVisible();
        }
      }
      expect(requests).toEqual([modelPath]);
      expect(errors).toEqual([]);
    });
  }
}

test('the dated gallery names the harbor illustration period without downloading any meshes', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) requests.push(request.url());
  });
  for (const query of ['Pelargir', 'Umbar', 'Mithlond']) {
    await page.goto('/mistsia?mode=gallery&t=SA-2500&q=' + query);
    const card = page.locator('.gallery li');
    await expect(card).toHaveCount(1);
    await expect(card.locator('.model-period')).toContainText('Третьої епохи');
  }
  expect(requests).toEqual([]);
});
