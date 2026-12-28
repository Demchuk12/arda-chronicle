import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
});

test('keyboard search jumps to the historical alias and preserves URL history', async ({
  page,
}) => {
  await page.goto('/?t=TA-3018&keep=example');
  const search = page.getByRole('combobox', { name: 'Пошук місця' });
  await search.fill('Tol-in-Gaurhoth');
  await expect(page.getByRole('option')).toContainText('Тол-Сіріон');
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/t=FA-464/);
  await expect(page).toHaveURL(/place=tol-sirion/);
  await expect(page).toHaveURL(/keep=example/);
  await expect(page.getByRole('complementary', { name: 'Тол-Сіріон' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Тол-ін-Ґаурхот', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/t=TA-3018/);
  await expect(page).not.toHaveURL(/place=/);
});

test('exact date selection retains a valid place but removes an unavailable place', async ({
  page,
}) => {
  await page.goto('/?t=FA-450&place=himring&keep=example');
  await page.getByRole('button', { name: /ПЕ 450 · Рік/ }).click();
  await expect(page.getByRole('combobox', { name: 'Епоха', exact: true })).toHaveValue('FA');
  await page.getByLabel('Рік', { exact: true }).fill('451');
  await page.getByRole('button', { name: 'Перейти', exact: true }).click();
  await expect(page).toHaveURL(/t=FA-451/);
  await expect(page).toHaveURL(/place=himring/);

  await page.getByRole('button', { name: /ПЕ 451 · Рік/ }).click();
  await page.getByRole('combobox', { name: 'Епоха', exact: true }).selectOption('SA');
  await page.getByLabel('Рік', { exact: true }).fill('3300');
  await page.getByRole('button', { name: 'Перейти', exact: true }).click();
  await expect(page).toHaveURL(/t=SA-3300/);
  await expect(page).not.toHaveURL(/place=/);
  await expect(page).toHaveURL(/keep=example/);
});

test('catalog includes selected-only locations and supports narrow mobile screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=TA-3019');
  await page.getByRole('link', { name: 'Каталог' }).click();
  await expect(page.getByRole('heading', { name: 'Місця Арди' })).toBeVisible();
  const input = page.getByRole('searchbox', { name: 'Пошук місця в каталозі' });
  await input.fill('Doriath');
  await expect(page).toHaveURL(/q=Doriath/);
  await expect(page.getByRole('link', { name: 'Доріат', exact: true })).toHaveCount(1);
  await page.getByRole('link', { name: /На карті: Доріат/ }).click();
  await expect(page).toHaveURL(/t=FA-506/);
  await expect(page).toHaveURL(/place=doriath/);
  await expect(page.getByRole('complementary', { name: 'Доріат' })).toBeVisible();
  const marker = page.getByRole('button', { name: 'Доріат', exact: true });
  await expect(marker).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Закрити панель місця' }).click();
  await expect(marker).toHaveCount(0);

  const search = page.getByRole('combobox', { name: 'Пошук місця' });
  await search.fill('Khazad Dum');
  await page.getByRole('option', { name: /Морія/ }).click();
  await expect(page).toHaveURL(/place=moria/);
  await expect(page).toHaveURL(/t=FA-506/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
