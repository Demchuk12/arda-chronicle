import { expect, test } from '@playwright/test';

test('selecting a place on the map opens the side panel and links to its page', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Мінас-Тіріт' }).click();
  const panel = page.getByRole('complementary', { name: 'Мінас-Тіріт' });
  await expect(panel).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/\/mistsia\/minas-tirith$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мінас-Тіріт');
});

test('figures list filters by race and search query', async ({ page }) => {
  await page.goto('/postati');
  await page.getByRole('button', { name: 'Ґном' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await page.getByLabel('Пошук постаті').fill('Thorin');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Торін II Дубощит' })).toBeVisible();
});

test('figure page links back to the map with place query param', async ({ page }) => {
  await page.goto('/postati/aragorn');
  await page.getByRole('link', { name: /Показати на карті/ }).click();
  await expect(page).toHaveURL(/\/\?.*place=rivendell/);
  await expect(page.getByRole('complementary', { name: 'Рівендел' })).toBeVisible();
});

test('artifacts list filters by kind', async ({ page }) => {
  await page.goto('/artefakty');
  await page.getByRole('button', { name: 'Перстень' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(2);
});

test('tactical battle map switches phases by button, keyboard, and autoplay toggle', async ({
  page,
}) => {
  await page.goto('/bytvy/pelennor');
  const mapRegion = page.getByRole('region', { name: /Тактична карта: Пеленнор/ });
  await expect(mapRegion.getByText('Етап 1 / 4')).toBeVisible();
  await mapRegion.getByRole('button', { name: 'Наступний етап' }).click();
  await expect(mapRegion.getByText('Етап 2 / 4')).toBeVisible();
  await mapRegion.focus();
  await page.keyboard.press('ArrowRight');
  await expect(mapRegion.getByText('Етап 3 / 4')).toBeVisible();
  const playBtn = mapRegion.getByRole('button', { name: 'Авто' });
  await playBtn.click();
  await expect(mapRegion.getByRole('button', { name: 'Пауза' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('figure pages display each of the seven heraldic plates alongside its blazon', async ({
  page,
}) => {
  const plates = [
    ['aragorn', 'elendil', 'Біле Дерево у цвіті'],
    ['isildur', 'white-tree', 'під сімома зорями'],
    ['faramir', 'stewards', 'Чисте біле полотнище'],
    ['eowyn', 'eorl', 'Білий кінь на зеленому полі'],
    ['thorin', 'durin', 'Ковадло й молот'],
    ['saruman', 'white-hand', 'Біла долоня на чорному полі'],
    ['sauron', 'red-eye', 'Безвіке червоне Око'],
  ];

  for (const [slug, emblem, blazon] of plates) {
    await page.goto('/postati/' + slug);
    const plate = page.locator('figure').filter({ hasText: blazon });
    await expect(plate.locator('figcaption')).toBeVisible();
    const image = plate.locator('img');
    await expect(image).toHaveAttribute('src', 'heraldry/' + emblem + '.svg');
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
});
