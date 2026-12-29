import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('chronicle timeline points to a selected place and exact era/year', async ({ page }) => {
  await page.goto('/epokhy/first-age');
  const event = page.locator('#event-gondolin-hidden');
  await expect(event.getByRole('heading')).toBeVisible();
  await event.getByText('Джерела події').click();
  await expect(event.getByText(/Сильмариліон/)).toBeVisible();
  await event.getByRole('link', { name: /На карті: Ґондолін/ }).click();
  await expect(page).toHaveURL(/t=FA-116.*place=gondolin/);
  await expect(page.getByRole('complementary', { name: 'Ґондолін' })).toBeVisible();
});

test('cataclysms without a location open the right date, not a fictitious pin', async ({
  page,
}) => {
  await page.goto('/epokhy/second-age');
  await page
    .locator('#event-downfall')
    .getByRole('link', { name: /До року на карті/ })
    .click();
  await expect(page).toHaveURL(/t=SA-3319$/);
});

test('genealogy links between figures and marks omitted generations on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/postati/elendil');
  await page.getByRole('link', { name: 'Нуменор і дім Еленділа →' }).click();
  await expect(page).toHaveURL(/\/postati\/rodovody\?rod=numenor&osoba=elendil/);
  await expect(page.getByRole('heading', { name: 'Родоводи Арди' })).toBeVisible();
  const highlighted = page
    .locator('.highlighted')
    .getByRole('link', { name: 'Еленділ', exact: true });
  await expect(highlighted).toBeVisible();
  await page.getByRole('button', { name: /Знайти: Еленділ/ }).click();
  await expect(highlighted).toBeFocused();
  await expect(highlighted).toBeInViewport();
  await expect(page.getByText('Проміжні покоління', { exact: true })).toHaveCount(3);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
  const report = await new AxeBuilder({ page }).analyze();
  expect(report.violations).toEqual([]);
  await page.getByRole('link', { name: 'Ісілдур', exact: true }).click();
  await expect(page).toHaveURL(/\/postati\/isildur$/);
});

test('the figure index selects a family and opens a historical figure', async ({ page }) => {
  await page.goto('/postati');
  await page.getByRole('link', { name: /Дослідити родоводи/ }).click();
  await expect(page.getByRole('heading', { name: 'Дім Фінве' })).toBeVisible();
  await page.getByRole('link', { name: 'Дім Напівельфів', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Дім Напівельфів' })).toBeVisible();
  await page.getByRole('link', { name: 'Лутієн', exact: true }).click();
  await expect(page).toHaveURL(/\/postati\/luthien$/);
});

test('historical chronology and genealogy have readable dark-mode links', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const path of ['/epokhy/first-age', '/postati/rodovody?rod=finwe']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const report = await new AxeBuilder({ page }).analyze();
    expect(report.violations, path).toEqual([]);
  }
});

test('Isengard events distinguish the decades of change and the two events of 3019', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/epokhy/third-age');
  const events = [
    ['event-saruman-isengard', '2759'],
    ['event-isengard-fortified', '2953'],
    ['event-ent-march-isengard', '3019'],
    ['event-treegarth-of-orthanc', '3019'],
  ];
  for (const [slug, year] of events) {
    const event = page.locator('#' + slug);
    await expect(event.locator('.timeline-date')).toContainText(year);
    await expect(event.getByRole('link', { name: /На карті: Ізенґард/ })).toHaveAttribute(
      'href',
      new RegExp('t=TA-' + year + '.*place=isengard'),
    );
    await event.getByText('Джерела події').click();
    await expect(event.locator('.ac-sources')).toBeVisible();
  }
  await expect(page.locator('#event-ent-march-isengard')).toContainText('березня');
  await expect(page.locator('#event-treegarth-of-orthanc')).toContainText('22 серпня');
  await page
    .locator('#event-treegarth-of-orthanc')
    .getByRole('link', { name: /На карті: Ізенґард/ })
    .click();
  await expect(page).toHaveURL(/t=TA-3019.*place=isengard/);
  await expect(page.getByRole('complementary', { name: 'Ізенґард' })).toBeVisible();
});
