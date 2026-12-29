import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('the ambiguous Grey Mountains search keeps the two mountain ranges separate', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019');
  const search = page.getByRole('combobox', { name: 'Пошук місця' });
  await search.fill('Grey Mountains');
  const options = page.getByRole('option');
  await expect(options.first()).toContainText('Сірі гори');
  await expect(options.first()).not.toContainText('Давні');
  await options.first().click();
  await expect(page).toHaveURL(/place=grey-mountains/);
  await expect(page).toHaveURL(/t=TA-3019/);
  await expect(
    page.getByRole('complementary', { name: 'Сірі гори', exact: true }).getByText('Існування'),
  ).toBeVisible();
  await search.fill('Давні Сірі гори');
  await page.getByRole('option', { name: /Давні Сірі гори/ }).click();
  await expect(page).toHaveURL(/place=ancient-grey-mountains/);
  await expect(page).toHaveURL(/t=YT-1098/);
  const ancient = page.getByRole('complementary', { name: 'Давні Сірі гори' });
  await expect(ancient).toBeVisible();
  await expect(ancient.getByText('Період реконструкції', { exact: true })).toBeVisible();
  await expect(
    ancient.getByText('Межі показу на карті, не дати виникнення чи зникнення.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Давні Сірі гори', exact: true })).toHaveCount(1);
});

test('source articles link the early mountain ranges and the awakening places', async ({
  page,
}) => {
  await page.goto('/mistsia/sea-of-ringil?t=YT-1085');
  await page.getByRole('link', { name: 'Жовтими горами', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Жовті гори', exact: true })).toBeVisible();
  await expect(page.getByText(/Відсутність пасма на мапі V/)).toBeVisible();
  await expect(
    page.locator('.ac-facts').getByText('Період реконструкції', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Червоних гір', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Орокарні', exact: true })).toBeVisible();
  await expect(page.getByText(/Аннали Аману.*§ 41/)).toBeVisible();
  await page.getByRole('link', { name: 'Куівіенен', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Куівіенен', exact: true })).toBeVisible();
  await page.goto('/mistsia/hildorien?t=FA-1');
  await page.getByRole('link', { name: 'Гори Вітру', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Гори Вітру', exact: true })).toBeVisible();
  await expect(page.getByText(/це не дата зникнення гір/)).toBeVisible();
});
