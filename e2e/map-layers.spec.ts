import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe.configure({ timeout: 120_000 });

const controls = (page: Page) => page.locator('.layers-menu summary');
const fallback = async (page: Page) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
};

test('map overlays can be independently switched off and restored without losing places', async ({
  page,
}) => {
  await fallback(page);
  await page.goto('/?t=TA-3019');
  await controls(page).click();
  const panel = page.locator('.layer-panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('radio', { name: 'Рельєф' })).toBeDisabled();
  await expect(panel.getByRole('radio', { name: 'Гравюра' })).toBeChecked();
  const layers = [
    ['Кордони держав', 'svg.map .realm:not(.gone)'],
    ['Дороги', 'svg.map [data-road]'],
    ['Битви', 'svg.map .feature:not(.gone) > .battle'],
    ['Географічні підписи', 'svg.map .label:not(.gone)'],
  ] as const;
  for (const [name, selector] of layers) {
    const checkbox = panel.getByRole('checkbox', { name });
    await expect(checkbox).toBeChecked();
    await expect(page.locator(selector).first()).toBeAttached();
    await checkbox.uncheck();
    await expect(page.locator(selector)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Едорас', exact: true })).toBeVisible();
    await checkbox.check();
    await expect(page.locator(selector).first()).toBeAttached();
  }
  await panel.getByRole('checkbox', { name: 'Дороги' }).focus();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(controls(page)).toBeFocused();
});

test('engraving is a genuine alternate view and relief can resume at the chosen date', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  const relief = page.locator('.sheet.relief');
  await expect(relief).toBeVisible({ timeout: 45_000 });
  await controls(page).click();
  const panel = page.locator('.layer-panel');
  await panel.getByRole('radio', { name: 'Гравюра' }).check();
  await expect(relief).toHaveCount(0);
  await expect(page.locator('.sheet > canvas')).toHaveCSS('visibility', 'hidden');
  await expect(page.locator('.map path.land').first()).toHaveCSS('display', 'inline');
  await controls(page).click();
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await expect(page).toHaveURL(/t=FA-472/);
  await expect(page.locator('.sheet.cinema')).toHaveCount(0);
  await expect(relief).toHaveCount(0);
  await controls(page).click();
  await panel.getByRole('radio', { name: 'Рельєф' }).check();
  await expect(relief).toBeVisible({ timeout: 45_000 });
  await expect(page).toHaveURL(/t=FA-472/);
  await expect(page.locator('.sheet.cinema')).toHaveCount(0);
});

test('reset restores the fitted era view and schematic scale at the same date', async ({
  page,
}) => {
  await fallback(page);
  await page.goto('/?t=FA-472');
  const reference = page.locator('.map-reference');
  const layer = page.locator('svg.map > g');
  await expect(reference).toBeVisible({ timeout: 30_000 });
  await expect(reference).toContainText('×1');
  const initial = await layer.getAttribute('transform');
  const initialUnits = await reference.locator('.reference-caption span').first().textContent();
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect(reference).toContainText('×1,6');
  expect(await layer.getAttribute('transform')).not.toBe(initial);
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect(reference.locator('.reference-caption span').first()).not.toHaveText(initialUnits!);
  await page.getByRole('button', { name: 'Огляд епохи' }).click();
  await expect(reference.locator('.reference-caption span').last()).toHaveText('×1');
  await expect(reference.locator('.reference-caption span').first()).toHaveText(initialUnits!);
  await expect(page).toHaveURL(/t=FA-472/);

  await page.goto('/?t=FA-472&place=gondolin');
  await expect(page.locator('.panel')).toContainText('Ґондолін');
  await page.getByRole('button', { name: 'Огляд епохи' }).click();
  await expect(page).toHaveURL(/t=FA-472$/);
  await expect(page.locator('.panel')).toHaveCount(0);
});

test('mobile map controls fit and their expanded panel does not obscure placed labels', async ({
  page,
}) => {
  await fallback(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=FA-454');
  await expect(page.locator('.legend summary')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.map-reference')).toBeVisible();
  const labels = () =>
    page.locator('svg.map').evaluate((svg) =>
      Array.from(svg.querySelectorAll('text'))
        .filter(
          (label) =>
            !label.closest('.gone') &&
            getComputedStyle(label).visibility !== 'hidden' &&
            getComputedStyle(label).display !== 'none',
        )
        .map((label) => label.textContent),
    );
  await expect.poll(async () => (await labels()).length).toBeGreaterThan(5);
  await controls(page).click();
  const panel = page.locator('.layer-panel');
  await expect(panel).toBeVisible();
  const boxes = async () =>
    page.locator('.frame > .sheet').evaluate((sheet) => {
      const frame = sheet.getBoundingClientRect();
      const panel = sheet.querySelector('.layer-panel')!.getBoundingClientRect();
      return [
        panel.left >= frame.left,
        panel.right <= frame.right,
        panel.top >= frame.top,
        panel.bottom <= frame.bottom,
      ];
    });
  await expect.poll(boxes).toEqual([true, true, true, true]);
  const overlap = () =>
    page.locator('svg.map').evaluate((svg) => {
      const panel = document.querySelector('.layer-panel')!.getBoundingClientRect();
      return Array.from(svg.querySelectorAll('text'))
        .filter((label) => {
          if (label.closest('.gone') || getComputedStyle(label).visibility === 'hidden')
            return false;
          const box = label.getBoundingClientRect();
          return (
            box.width &&
            box.height &&
            box.left < panel.right &&
            box.right > panel.left &&
            box.top < panel.bottom &&
            box.bottom > panel.top
          );
        })
        .map((label) => label.textContent);
    });
  await expect.poll(overlap).toEqual([]);
  await panel.getByRole('checkbox', { name: 'Битви' }).uncheck();
  await expect(page.locator('.feature:not(.gone) > .battle')).toHaveCount(0);
  const audit = await new AxeBuilder({ page })
    .include('.zoom')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
  await controls(page).click();
  await expect.poll(async () => (await labels()).length).toBeGreaterThan(5);
});

test('a small phone scrolls to the timeline rather than overlapping the map', async ({ page }) => {
  await fallback(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?t=FA-454');
  const atlas = page.locator('ac-atlas-page');
  await expect(atlas.locator('.map-reference')).toBeVisible({ timeout: 30_000 });
  const fits = () =>
    atlas.evaluate((element) => {
      const rect = (selector: string) => element.querySelector(selector)!.getBoundingClientRect();
      return {
        timelineBelowMap: rect('ac-time-scale').top >= rect('.area').bottom,
        titleClearOfToolbar: rect('.cartouche').right <= rect('.zoom').left,
      };
    });
  await expect.poll(fits).toEqual({ timelineBelowMap: true, titleClearOfToolbar: true });
  await controls(page).click();
  const panel = page.locator('.layer-panel');
  await expect(panel).toBeVisible();
  await panel.getByRole('checkbox', { name: 'Географічні підписи' }).uncheck();
  await expect(page.locator('svg.map .label:not(.gone)')).toHaveCount(0);
});
