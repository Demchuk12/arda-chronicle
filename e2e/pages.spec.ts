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

test('the model of a city opens on a tap and stops at its parts', async ({ page }) => {
  await page.goto('/mistsia/edoras');
  await page.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(page.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole('img', { name: /модель Едораса/ })).toBeVisible();
  const hall = page.getByRole('button', { name: 'Медусельд', exact: true });
  await hall.click();
  await expect(hall).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Золотий палац стоїть/)).toBeVisible();
  // A place without a model shows no viewer.
  await page.goto('/mistsia/dimrill-dale');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('ac-model-viewer')).toHaveCount(0);
});

test('Armenelos has separate views of the sacred mountain and the royal burial valley', async ({
  page,
}) => {
  await page.goto('/mistsia/noirinan');
  await page.getByRole('link', { name: 'Арменелоса', exact: true }).click();
  await expect(page).toHaveURL(/\/mistsia\/armenelos$/);
  await page.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(page.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 60_000,
  });
  const mountain = page.getByRole('button', { name: 'Менельтарма', exact: true });
  const valley = page.getByRole('button', { name: 'Ноірінан — Долина гробниць' });
  await mountain.click();
  await expect(mountain).toHaveAttribute('aria-pressed', 'true');
  await valley.click();
  await expect(valley).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Тут починався Сіріл/)).toBeVisible();
  await expect(mountain).toHaveAttribute('aria-pressed', 'false');
});

test('artifacts list filters by kind', async ({ page }) => {
  await page.goto('/artefakty');
  await page.getByRole('button', { name: 'Перстень' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(6);
});

test('the model of Andúril turns, comes closer and stops at its parts', async ({ page }) => {
  await page.goto('/artefakty/narsil-anduril');
  const model = page.getByRole('img', { name: /модель Андуріла/ });
  await expect(page.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 20_000,
  });
  let before = await model.screenshot();
  const changed = async () => {
    await page.waitForTimeout(150);
    const after = await model.screenshot();
    expect(after.equals(before)).toBe(false);
    before = after;
  };
  await page.getByRole('button', { name: 'Повернути праворуч' }).click();
  await changed();
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await changed();
  await page.getByRole('button', { name: 'Руків’я' }).click();
  await expect(page.getByRole('button', { name: 'Руків’я' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await changed();
  const box = (await model.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await changed();
});

test('following an artifact link creates a fresh canvas, including on back navigation', async ({
  page,
}) => {
  // Route lifecycle is independent of GPU speed. The other viewer tests exercise real rendering.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/artefakty/narsil-anduril');
  const canvas = page.locator('ac-model-viewer canvas');
  await expect(canvas).toHaveAttribute('aria-label', /модель Андуріла/);
  const sword = await canvas.elementHandle();

  await page.getByRole('link', { name: 'Єдиний Перстень', exact: true }).first().click();
  await expect(page).toHaveURL(/\/artefakty\/one-ring$/);
  await expect(canvas).toHaveAttribute('aria-label', /модель Єдиного Персня/);
  expect(await sword!.evaluate((element) => element.isConnected)).toBe(false);
  const ring = await canvas.elementHandle();

  await page.goBack();
  await expect(canvas).toHaveAttribute('aria-label', /модель Андуріла/);
  expect(await ring!.evaluate((element) => element.isConnected)).toBe(false);
});

test('a gem stands upright in its viewer, and a place without a model has none', async ({
  page,
}) => {
  await page.goto('/artefakty/orthanc-palantir');
  await expect(page.getByRole('img', { name: /модель палантира/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Вогонь у серці' })).toBeVisible({
    timeout: 20_000,
  });
  await page.goto('/mistsia/meneltarma');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('ac-model-viewer')).toHaveCount(0);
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

test('the inset of a place page keeps lost lands and far havens in the frame', async ({ page }) => {
  for (const slug of ['vinyamar', 'menegroth', 'angband', 'armenelos', 'umbar']) {
    await page.goto(`/mistsia/${slug}`);
    const frame = (await page.locator('ac-route-map svg').boundingBox())!;
    const dot = (await page.locator('ac-route-map .dot').boundingBox())!;
    expect(dot.x, slug).toBeGreaterThan(frame.x);
    expect(dot.x + dot.width, slug).toBeLessThan(frame.x + frame.width);
    expect(dot.y, slug).toBeGreaterThan(frame.y);
    expect(dot.y + dot.height, slug).toBeLessThan(frame.y + frame.height);
  }
});
