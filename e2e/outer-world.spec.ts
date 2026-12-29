import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('search navigates to the independent Dark Land when historically appropriate', async ({
  page,
}) => {
  await page.goto('/?t=YT-1000');
  const label = page.locator('svg text', { hasText: /^\s*ТЕМНА ЗЕМЛЯ\s*$/ });
  await expect(label).toHaveAttribute('aria-hidden', 'true', { timeout: 30_000 });
  const search = page.getByRole('combobox', { name: 'Пошук місця' });
  await search.fill('South Land');
  await page.getByRole('option', { name: /Темна Земля/ }).click();
  await expect(page).toHaveURL(/t=YT-1099/);
  await expect(page).toHaveURL(/place=dark-land/);
  const panel = page.getByRole('complementary', { name: 'Темна Земля' });
  await expect(panel).toBeVisible();
  await expect(panel.getByText('Період реконструкції', { exact: true })).toBeVisible();
  await expect(
    panel.getByText('Межі показу на карті, не дати виникнення чи зникнення.'),
  ).toBeVisible();
  await expect(panel.getByText('Існування', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Темна Земля', exact: true })).toHaveCount(1);
  const panelDate = await panel.locator('dl dd').innerText();
  await panel.getByRole('link', { name: 'Сторінка місця' }).click();
  const facts = page.locator('.ac-facts');
  await expect(facts.getByText('Період реконструкції', { exact: true })).toBeVisible();
  await expect(facts.locator('dd').last()).toHaveText(panelDate.replace(/\s+/g, ' '));
  await expect(facts.getByText('Існування', { exact: true })).toHaveCount(0);
});

test('the catalog links the early drafts and uncertainty rather than invented inhabitants', async ({
  page,
}) => {
  await page.goto('/mistsia/dark-land?t=YT-1099');
  await expect(page.getByRole('heading', { name: 'Темна Земля', exact: true })).toBeVisible();
  await expect(page.getByText(/це не означає, що материк був безлюдним/)).toBeVisible();
  await expect(page.getByText(/Перстень Морґота.*Аннали Аману/)).toBeVisible();
  await page.getByRole('link', { name: 'море Рінґіль', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Море Рінґіль', exact: true })).toBeVisible();
  await expect(
    page.getByText(/спільна позначка допомагає порівняти давнє внутрішнє море/),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Східним морем', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Східне море', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Землі Сонця', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Землі Сонця', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Стінам Сонця', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Стіни Сонця', exact: true })).toBeVisible();
});
