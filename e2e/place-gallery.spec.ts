import { expect, test } from '@playwright/test';

test('catalog switches between the full list and poster gallery without losing filters or date', async ({
  page,
}) => {
  const modelRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) modelRequests.push(request.url());
  });
  await page.goto('/mistsia?t=FA-450&q=Gondolin&kind=city');
  await expect(page.getByRole('button', { name: /Список/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.gallery img')).toHaveCount(0);

  await page.getByRole('button', { name: /3D-галерея/ }).click();
  await expect(page).toHaveURL(/mode=gallery/);
  await expect(page).toHaveURL(/q=Gondolin/);
  await expect(page).toHaveURL(/kind=city/);
  await expect(page).toHaveURL(/t=FA-450/);
  await expect(page.getByRole('combobox', { name: 'Вид місця' })).toHaveValue('city');
  const poster = page.locator('.gallery img');
  await expect(poster).toHaveCount(1);
  await expect(poster).toHaveAttribute('src', 'models/gondolin.webp');
  await expect(poster).toHaveAttribute('loading', 'lazy');
  await expect(poster).toHaveAttribute('width', '1200');
  await expect(poster).toHaveAttribute('height', '640');
  await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1200);
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(modelRequests).toEqual([]);

  await expect(page.getByRole('link', { name: /На карті: Ґондолін/ })).toHaveAttribute(
    'href',
    /place=gondolin&t=FA-450/,
  );
  await page.getByRole('link', { name: /Ґондолін.*Сторінка та 3D/ }).click();
  await expect(page).toHaveURL(/\/mistsia\/gondolin\?t=FA-450/);
  await page.goBack();
  await expect(page).toHaveURL(/mode=gallery/);
  await page.getByRole('button', { name: /Список/ }).click();
  await expect(page).not.toHaveURL(/mode=/);
  await expect(page).toHaveURL(/q=Gondolin/);
  await expect(page.locator('.gallery')).toHaveCount(0);
});

test('poster gallery is lazy and presented in a readable single column on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const posters: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/models/') && request.url().endsWith('.webp')) {
      posters.push(request.url());
    }
  });
  await page.goto('/mistsia?mode=gallery&t=TA-3019');
  const gallery = page.locator('.gallery');
  const cards = gallery.locator('li');
  // The route is lazy-loaded; wait for Angular to render the catalog, not just document load.
  await expect.poll(() => cards.count()).toBeGreaterThan(40);
  const count = await cards.count();
  await expect(page.getByRole('button', { name: /3D-галерея/ })).toContainText(String(count));
  await expect(cards.first().locator('img')).toBeVisible();
  await expect
    .poll(() =>
      cards
        .first()
        .locator('img')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(1200);
  expect(posters.length).toBeLessThan(count);
  await expect(page.locator('canvas')).toHaveCount(0);
  const columns = await gallery.evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(columns.trim().split(' ')).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: test.info().outputPath('gallery-phone.png') });
  await cards.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath('gallery-phone-cards.png') });
});

test('the dated gallery chooses an actual historical poster and city name without loading either 3D model', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) requests.push(request.url());
  });
  await page.goto('/mistsia?mode=gallery&t=TA-1200&q=Minas%20Ithil');
  const card = page.locator('.gallery li');
  await expect(card).toHaveCount(1);
  await expect(card.getByRole('heading')).toHaveText('Мінас Ітіль');
  const poster = card.locator('img');
  await expect(poster).toHaveAttribute('src', 'models/minas-morgul.ithil.webp');
  await expect
    .poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  expect(requests).toEqual([]);
  await card.getByRole('link', { name: /Мінас Ітіль.*Сторінка та 3D/ }).click();
  await expect(page).toHaveURL(/mistsia\/minas-morgul\?t=TA-1200/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мінас Ітіль');
  await expect(page.locator('ac-model-viewer img.poster')).toHaveAttribute(
    'src',
    'models/minas-morgul.ithil.webp',
  );
  expect(requests).toEqual([]);

  await page.goto('/mistsia?mode=gallery&t=TA-3019&q=Minas%20Morgul');
  await expect(card.getByRole('heading')).toHaveText('Мінас-Морґул');
  await expect(card.locator('img')).toHaveAttribute('src', 'models/minas-morgul.webp');
  expect(requests).toEqual([]);
});

test('explicit article return restores the catalog date, query, kind and gallery mode after reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia?t=TA-3019&q=Gondolin&kind=city&mode=gallery');
  await expect(page.locator('.gallery li')).toHaveCount(1);
  await page.locator('.gallery-detail').click();
  await expect(page).toHaveURL(/\/mistsia\/gondolin\?t=FA-510/);
  await expect(page).toHaveURL(/catalogT=TA-3019/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ґондолін');
  await expect(page.getByRole('link', { name: 'До карти →' }).first()).toHaveAttribute(
    'href',
    /t=FA-510/,
  );
  await page.getByRole('link', { name: /До каталогу місць/ }).click();
  await expect(page).toHaveURL(/t=TA-3019/);
  await expect(page).not.toHaveURL(/catalogT=/);
  await expect(page.getByRole('searchbox')).toHaveValue('Gondolin');
  await expect(page.getByRole('combobox', { name: 'Вид місця' })).toHaveValue('city');
  await expect(page.getByRole('button', { name: /3D-галерея/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.gallery li')).toHaveCount(1);
});
