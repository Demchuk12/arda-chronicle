import { expect, test } from '@playwright/test';
import { ARDA_ICON_PATHS } from '../src/shared/ui/arda-icon/icon-paths';

const categories = {
  city: 'Місто',
  fortress: 'Твердиня',
  settlement: 'Поселення',
  region: 'Край',
  mountain: 'Гора',
  forest: 'Ліс',
  'river-crossing': 'Переправа',
  ruin: 'Руїни',
} as const;

test('catalog distinguishes all eight mapped location classes with legible decorative vectors', async ({
  page,
}) => {
  await page.goto('/mistsia?t=TA-3019');
  await expect.poll(() => page.locator('.places li').count()).toBeGreaterThan(100);
  for (const [kind, label] of Object.entries(categories)) {
    const item = page.locator('.places .kind-label').filter({ hasText: label }).first();
    await expect(item).toHaveText(label);
    const icon = item.locator('ac-icon');
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    const svg = icon.locator('svg');
    await expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    await expect(svg).toHaveAttribute('focusable', 'false');
    const actual = await svg
      .locator('path')
      .evaluateAll((paths) => paths.map((p) => p.getAttribute('d')));
    expect(actual).toEqual(ARDA_ICON_PATHS[kind as keyof typeof categories]);
    const bounds = await svg.evaluate((el: SVGSVGElement) => {
      const box = el.getBBox();
      const size = el.getBoundingClientRect();
      return [box.x, box.y, box.x + box.width, box.y + box.height, size.width, size.height];
    });
    expect(bounds[0]).toBeGreaterThanOrEqual(1.9);
    expect(bounds[1]).toBeGreaterThanOrEqual(1.9);
    expect(bounds[2]).toBeLessThanOrEqual(22.1);
    expect(bounds[3]).toBeLessThanOrEqual(22.1);
    expect(bounds[4]).toBeGreaterThanOrEqual(16);
    expect(bounds[5]).toBeCloseTo(bounds[4], 0);
  }
  await expect(page.getByRole('button', { name: /Список/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: /3D-галерея/ })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('catalog-desktop.png') });
});

test('same vector glyph follows a catalog entry into the mobile gallery without affecting labels or URL', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia?t=FA-450&q=Gondolin&kind=city');
  const list = page.locator('.places .kind-label');
  await expect(list).toHaveText('Місто');
  const vector = await list
    .locator('svg path')
    .evaluateAll((paths) => paths.map((p) => p.getAttribute('d')));
  await page.getByRole('button', { name: /3D-галерея/ }).click();
  await expect(page).toHaveURL(/mode=gallery/);
  await expect(page).toHaveURL(/kind=city/);
  const gallery = page.locator('.gallery .kind-label');
  await expect(gallery).toHaveText('Місто');
  expect(
    await gallery.locator('svg path').evaluateAll((paths) => paths.map((p) => p.getAttribute('d'))),
  ).toEqual(vector);
  await expect(page.getByRole('link', { name: /На карті: Ґондолін/ })).toBeVisible();
  await page.locator('.gallery img').evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: test.info().outputPath('catalog-mobile.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
