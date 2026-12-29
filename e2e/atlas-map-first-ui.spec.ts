import { expect, test, type Locator, type Page } from '@playwright/test';
import { audit, canvas, openAtlas, restore, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

const SHEET = '.sheet:has(> svg.map)';
const search = (page: Page) => page.getByRole('combobox', { name: 'Пошук місця' });
const date = (page: Page) => page.getByRole('button', { name: /· Рік$/ });
const layers = (page: Page) => page.locator('.layers-menu summary');
const layer = (page: Page) => page.locator('svg.map > g');
const mapSheet = (page: Page) => page.locator(SHEET);
const closePlace = (page: Page) => page.getByRole('button', { name: 'Закрити панель місця' });

async function withinViewport(locator: Locator, page: Page, touchTarget = false) {
  await expect(locator).toBeVisible();
  const box = (await locator.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.y).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  if (touchTarget) {
    // 44 CSS px is the design target; allow small border-box differences.
    expect(box.width).toBeGreaterThanOrEqual(40);
    expect(box.height).toBeGreaterThanOrEqual(40);
  }
  return box;
}

async function screenshot(page: Page, name: string) {
  const path = test.info().outputPath(name + '.png');
  try {
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  } catch (error) {
    // Concurrent software WebGL can transiently decline a compositor
    // screenshot even while the page and all semantic assertions are valid.
    // Retry the same real view once, never synthesize an image.
    if (!String(error).includes('Unable to capture screenshot')) throw error;
    await twoPaints(page);
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  }
  await test.info().attach(name, { path, contentType: 'image/png' });
}

for (const [device, viewport] of [
  ['desktop', { width: 1440, height: 900 }],
  ['phone', { width: 390, height: 844 }],
] as const) {
  test('map-first layout and core controls remain usable on ' + device, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openAtlas(page, 'map-ui-audit', 'TA-3019', viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await twoPaints(page);
    const initial = await audit(page);
    const phone = device === 'phone';
    const map = await withinViewport(mapSheet(page), page);
    expect(map.y).toBeLessThanOrEqual(phone ? 150 : 110);
    expect(map.height).toBeGreaterThanOrEqual(phone ? 560 : 720);
    const fullWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(map.width).toBeGreaterThanOrEqual(fullWidth * 0.92);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );

    const zoomIn = page.getByRole('button', { name: 'Наблизити', exact: true });
    const zoomOut = page.getByRole('button', { name: 'Віддалити', exact: true });
    const overview = page.getByRole('button', { name: 'Огляд епохи', exact: true });
    for (const control of [search(page), date(page), zoomIn, zoomOut, overview, layers(page)])
      await withinViewport(control, page, true);
    await withinViewport(page.getByRole('slider', { name: 'Лік років' }), page);
    const unobscured = await page.evaluate(() => {
      const title = document.querySelector('.cartouche')?.getBoundingClientRect();
      const toolbar = document.querySelector('ac-map-zoom')?.getBoundingClientRect();
      const input = document.querySelector('#atlas-place-search')?.getBoundingClientRect();
      const date = document.querySelector('.date-toggle')?.getBoundingClientRect();
      const clear = (a?: DOMRect, b?: DOMRect) =>
        !a ||
        !b ||
        !a.width ||
        !b.width ||
        a.right <= b.left + 1 ||
        b.right <= a.left + 1 ||
        a.bottom <= b.top + 1 ||
        b.bottom <= a.top + 1;
      return clear(title, toolbar) && clear(input, toolbar) && clear(date, toolbar);
    });
    expect(unobscured).toBe(true);
    await screenshot(page, device + '-overview');
    if (phone) {
      const navigation = page.locator('summary[aria-label="Розділи"]');
      await withinViewport(navigation, page, true);
      await navigation.click();
      await expect(page.getByRole('link', { name: 'Місця', exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Епохи', exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('link', { name: 'Епохи', exact: true })).toBeHidden();
      await expect(navigation).toBeFocused();
    }

    const initialTransform = await layer(page).getAttribute('transform');
    await zoomIn.click();
    await expect.poll(() => layer(page).getAttribute('transform')).not.toBe(initialTransform);
    await zoomOut.click();
    await overview.click();
    await expect.poll(() => layer(page).getAttribute('transform')).toBe(initialTransform);
    await expect(page).toHaveURL(/t=TA-3019/);

    // An actual keyboard search must retain its result focus and open the
    // correct place sheet without obscuring all geography on portrait.
    await search(page).fill('Minas Tirith');
    const result = page.getByRole('option', { name: /Мінас-Тіріт/ });
    await expect(result).toBeVisible();
    await expect(search(page)).toHaveAttribute('aria-expanded', 'true');
    await withinViewport(page.getByRole('listbox', { name: 'Знайдені місця' }), page);
    await screenshot(page, device + '-search');
    await search(page).press('Enter');
    await expect(page).toHaveURL(/place=minas-tirith/);
    await expect(search(page)).toHaveAttribute('aria-expanded', 'false');
    const panel = page.getByRole('complementary', { name: 'Мінас-Тіріт' });
    const panelBox = await withinViewport(panel, page);
    const mapBox = (await mapSheet(page).boundingBox())!;
    await withinViewport(closePlace(page), page, true);
    const action = panel.getByRole('button', { name: 'Спуститися сюди в 3D' });
    await withinViewport(action, page, true);
    if (phone) {
      const overlap = Math.max(
        0,
        Math.min(mapBox.y + mapBox.height, panelBox.y + panelBox.height) -
          Math.max(mapBox.y, panelBox.y),
      );
      expect(mapBox.height - overlap).toBeGreaterThanOrEqual(250);
      await zoomIn.click({ trial: true, timeout: 8_000 });
    }
    await screenshot(page, device + '-panel');
    // Place's full article remains available even if the mobile sheet scrolls.
    const article = panel.getByRole('link', { name: /Сторінка місця/ });
    await article.scrollIntoViewIfNeeded();
    await expect(article).toBeVisible();
    await closePlace(page).click();
    await expect(panel).toHaveCount(0);
    await expect(page).not.toHaveURL(/place=/);

    // Exact date selection remains usable without a second giant toolbar,
    // preserves the ordinary atlas, and still permits keyboard input.
    await date(page).click();
    const era = page.getByRole('combobox', { name: 'Епоха', exact: true });
    const year = page.getByLabel('Рік', { exact: true });
    const go = page.getByRole('button', { name: 'Перейти', exact: true });
    await withinViewport(era, page, true);
    await withinViewport(year, page, true);
    await withinViewport(go, page, true);
    await expect(era).toHaveValue('TA');
    await expect(year).toHaveValue('3019');
    await screenshot(page, device + '-date');
    await year.fill('3018');
    await go.click();
    await expect(page).toHaveURL(/t=TA-3018/);
    await expect(scene(page)).toHaveCount(0);
    await expect(date(page)).toHaveAttribute('aria-expanded', 'false');

    // Layer interaction actually changes the rendered overlay, and Escape
    // returns focus to the button for keyboard/screen-reader navigation.
    await layers(page).click();
    const menu = page.locator('.layer-panel');
    await withinViewport(menu, page);
    const roads = menu.getByRole('checkbox', { name: 'Дороги' });
    await expect(roads).toBeChecked();
    await expect(page.locator('svg.map [data-road]').first()).toBeAttached();
    await roads.uncheck();
    await expect(page.locator('svg.map [data-road]')).toHaveCount(0);
    await roads.check();
    await expect(page.locator('svg.map [data-road]').first()).toBeAttached();
    await screenshot(page, device + '-layers');
    await roads.focus();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(layers(page)).toBeFocused();
    await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
    expect((await audit(page)).contexts).toBe(initial.contexts);
    expect((await audit(page)).lost).toBe(initial.lost);
    expect(errors).toEqual([]);
  });
}

test('the small phone can reach every map tool without a horizontal scrollbar', async ({
  page,
}) => {
  // The actual engraving fallback keeps the same controls and viewport layout.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/?t=TA-3019');
  await expect(mapSheet(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await search(page).fill('Erebor');
  const result = page.getByRole('option', { name: /Еребор/ });
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/place=erebor/);
  await expect(page.getByRole('complementary', { name: 'Еребор' })).toBeVisible();
  await closePlace(page).click();
  await expect(page.getByRole('complementary', { name: 'Еребор' })).toHaveCount(0);
  const time = page.getByRole('slider', { name: 'Лік років' });
  await time.scrollIntoViewIfNeeded();
  await expect(time).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await layers(page).scrollIntoViewIfNeeded();
  await layers(page).click();
  await expect(
    page.locator('.layer-panel').getByRole('checkbox', { name: 'Дороги' }),
  ).toBeVisible();
  await screenshot(page, '320px-layer-panel');
});

test('the map-first chrome yields to a real cinematic and restores the atlas controls', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'smaug-local', 'TA-2941&place=esgaroth');
  const original = (await canvas(page).elementHandle())!;
  const initial = await audit(page);
  await page.getByRole('button', { name: 'Переглянути загибель Озерного міста' }).click();
  await expect(scene(page).getByText('Загибель Озерного міста', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.locator('.sheet.cinema')).toBeVisible();
  const cinematic = (await mapSheet(page).boundingBox())!;
  expect(cinematic.height).toBeGreaterThanOrEqual(page.viewportSize()!.height * 0.9);
  expect(cinematic.y).toBeLessThanOrEqual(5);
  await expect(search(page)).toBeHidden();
  await expect(page.getByRole('slider', { name: 'Лік років' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Наблизити', exact: true })).toBeHidden();

  const skip = scene(page).getByRole('button', { name: 'Пропустити' });
  await skip.focus();
  await page.keyboard.press('Tab');
  expect(await scene(page).evaluate((element) => element.contains(document.activeElement))).toBe(
    true,
  );
  await screenshot(page, 'mobile-cinematic');
  await skip.click();
  await restore(page, 'TA-2942', 90_000);
  await expect(page).toHaveURL(/place=esgaroth/);
  await expect(search(page)).toBeVisible();
  await expect(date(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Лік років' })).toBeVisible();
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect((await audit(page)).contexts).toBe(initial.contexts);
  expect((await audit(page)).lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});
