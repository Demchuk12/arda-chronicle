import { expect, test, type Page } from '@playwright/test';

const search = (page: Page) => page.getByRole('combobox', { name: 'Пошук місця' });
const dateToggle = (page: Page) => page.locator('.date-toggle');
const dateForm = (page: Page) => page.locator('.date-form');
const snapshot = (page: Page) => page.locator('.snapshot-panel');
const eras = (page: Page) => page.locator('ac-time-scale .era');

async function engraving(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
}

async function withinWidth(page: Page, selectors: string[]) {
  const result = await page.evaluate((items) => {
    const main = document.querySelector('.main')!;
    const overflow = {
      document: document.documentElement.scrollWidth - innerWidth,
      main: main.scrollWidth - main.clientWidth,
    };
    const boxes = items.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)).map((element) => {
        const rect = element.getBoundingClientRect();
        return [rect.left, rect.right, rect.width];
      }),
    );
    return { overflow, boxes, width: innerWidth };
  }, selectors);
  expect(result.overflow.document).toBeLessThanOrEqual(1);
  expect(result.overflow.main).toBeLessThanOrEqual(1);
  for (const [left, right, width] of result.boxes) {
    expect(left).toBeGreaterThanOrEqual(-1);
    expect(right).toBeLessThanOrEqual(result.width + 1);
    expect(width).toBeGreaterThan(0);
  }
}

test('nested search and exact-date Escape dismiss their own overlay before historical mode', async ({
  page,
}) => {
  await engraving(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=FA-587&snapshot=flooding-beleriand&side=before');
  await expect(snapshot(page)).toBeVisible();
  const original = page.url();

  await search(page).fill('Мінас');
  await expect(page.locator('.popover')).toBeVisible();
  await search(page).press('Escape');
  await expect(page.locator('.popover')).toHaveCount(0);
  await expect(snapshot(page)).toBeVisible();
  await expect(search(page)).toBeFocused();
  await expect(page).toHaveURL(original);

  await search(page).fill('Нуменор');
  await expect(page.locator('.popover')).toBeVisible();
  await page.locator('.popover a').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('.popover')).toHaveCount(0);
  await expect(search(page)).toBeFocused();
  await expect(snapshot(page)).toBeVisible();

  await dateToggle(page).click();
  await expect(dateForm(page)).toBeVisible();
  await dateForm(page).locator('input[type=number]').focus();
  await page.keyboard.press('Escape');
  await expect(dateForm(page)).toHaveCount(0);
  await expect(dateToggle(page)).toBeFocused();
  await expect(snapshot(page)).toBeVisible();
  await expect(page).toHaveURL(original);

  await dateToggle(page).click();
  await dateToggle(page).press('Escape');
  await expect(dateForm(page)).toHaveCount(0);
  await expect(snapshot(page)).toBeVisible();
  await dateToggle(page).press('Escape');
  await expect(snapshot(page)).toHaveCount(0);
});

test('390px phone with 200% root text still reaches timeline, search, date and map layers', async ({
  page,
}) => {
  await engraving(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=TA-3019');
  await expect(eras(page)).toHaveCount(6);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await page.locator('html').evaluate((element) => getComputedStyle(element).fontSize)).toBe(
    '32px',
  );

  await withinWidth(page, [
    '.header',
    '.area',
    'ac-time-scale',
    'ac-time-scale .era',
    'ac-time-scale input[type=range]',
    'ac-map-zoom',
  ]);
  const rows = await eras(page).evaluateAll(
    (buttons) =>
      new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top))).size,
  );
  expect(rows).toBeGreaterThan(1);
  for (const button of await eras(page).all()) {
    await button.scrollIntoViewIfNeeded();
    const box = (await button.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  }
  await eras(page).last().click();
  await expect.poll(() => new URL(page.url()).searchParams.get('t')).toBe('FO-1');
  await expect(eras(page).last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('ac-time-scale input[type=range]')).toBeEnabled();

  await search(page).scrollIntoViewIfNeeded();
  expect((await search(page).boundingBox())!.width).toBeGreaterThan(180);
  await search(page).fill('Мінас');
  await expect(page.locator('.popover')).toBeVisible();
  await withinWidth(page, ['.popover', '.popover li']);
  await search(page).press('Escape');

  await dateToggle(page).click();
  await expect(dateForm(page)).toBeVisible();
  await dateForm(page).getByRole('combobox', { name: 'Епоха' }).selectOption('TA');
  await dateForm(page).locator('input[type=number]').fill('3019');
  await dateForm(page).getByRole('button', { name: 'Перейти' }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get('t')).toBe('TA-3019');

  const layer = page.locator('.layers-menu summary[aria-label="Шари карти"]');
  await layer.click();
  const panel = page.locator('.layer-panel');
  await expect(panel).toBeVisible();
  await withinWidth(page, ['.layer-panel']);
  const labels = panel.getByRole('checkbox', { name: 'Географічні підписи' });
  await labels.uncheck();
  await expect(labels).not.toBeChecked();
  await labels.check();
  await expect(labels).toBeChecked();
});

test('ordinary phone, desktop and 640×360 zoom-equivalent layouts retain their normal timeline row', async ({
  page,
}) => {
  await engraving(page);
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 640, height: 360 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/?t=TA-3019');
    await expect(eras(page)).toHaveCount(6);
    await withinWidth(page, ['.header', '.area', 'ac-time-scale', 'ac-time-scale .era']);
    const rows = await eras(page).evaluateAll(
      (buttons) =>
        new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top))).size,
    );
    expect(rows).toBe(1);
    await dateToggle(page).click();
    await expect(dateForm(page)).toBeVisible();
    await dateForm(page).locator('input[type=number]').fill('3018');
    await dateForm(page).getByRole('button', { name: 'Перейти' }).click();
    await expect.poll(() => new URL(page.url()).searchParams.get('t')).toBe('TA-3018');
  }
});

test('focused 2D map pans and zooms with the keyboard without stealing text or stop navigation', async ({
  page,
}) => {
  await engraving(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/?t=TA-3019&cam=1200,880,480');
  const map = page.getByRole('group', { name: 'Карта Арди', exact: true });
  const layer = page.locator('svg.map > g[transform]');
  const pose = () =>
    layer.evaluate((g: SVGGElement) => {
      const rect = g.ownerSVGElement!.getBoundingClientRect();
      const inverse = g.getScreenCTM()!.inverse();
      const centre = new DOMPoint(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
      ).matrixTransform(inverse);
      const edge = new DOMPoint(rect.x, rect.y + rect.height / 2).matrixTransform(inverse);
      return { x: centre.x, y: centre.y, span: (centre.x - edge.x) * 2 };
    });
  await expect(map).toHaveAttribute('tabindex', '0');
  await expect.poll(async () => (await pose()).span).toBeCloseTo(480, 1);
  await map.focus();
  await expect(map).toBeFocused();
  const before = await pose();
  await page.keyboard.press('ArrowRight');
  const right = await pose();
  expect(right.x - before.x).toBeCloseTo(before.span * 0.15, 1);
  expect(right.y).toBeCloseTo(before.y, 1);
  await page.keyboard.press('ArrowDown');
  expect((await pose()).y).toBeGreaterThan(right.y);
  await page.keyboard.press('+');
  const zoomed = await pose();
  expect(zoomed.span).toBeCloseTo(before.span / 1.6, 1);
  await page.keyboard.press('-');
  expect((await pose()).span).toBeCloseTo(before.span, 1);
  const current = await pose();
  await page.keyboard.press('Control+ArrowRight');
  expect(await pose()).toEqual(current);
  await search(page).fill('Мінас');
  await search(page).press('ArrowDown');
  expect(await pose()).toEqual(current);
  await search(page).press('Escape');
  await expect(page).toHaveURL(/t=TA-3019/);

  await page.goto('/?journey=three-hunters&t=TA-3019&stop=hunters-parth-galen');
  await page.getByRole('button', { name: 'Зупинка 1: Розпад Братства' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/stop=hunters-fangorn/);
});
