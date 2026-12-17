import { expect, test, type Page } from '@playwright/test';

const label = (page: Page, text: string) => page.locator('svg text', { hasText: text });
const opacity = (page: Page, text: string) =>
  label(page, text).evaluate((el) => getComputedStyle(el).opacity);

test('opens on the Third Age, year 3019', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('в рік 3019 Третьої епохи')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Третя епоха' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(() => opacity(page, 'НУМЕНОР')).toBe('0');
  await expect.poll(() => opacity(page, 'РОГАН')).toBe('1');
});

test('a deep link shows that year: Númenor in the Second Age', async ({ page }) => {
  await page.goto('/?t=SA-3300');
  await expect(page.getByText('в рік 3300 Другої епохи')).toBeVisible();
  await expect.poll(() => opacity(page, 'НУМЕНОР')).toBe('1');
  await expect.poll(() => opacity(page, 'РОГАН')).toBe('0');
});

test('a broken date falls back to the default', async ({ page }) => {
  await page.goto('/?t=XX-1');
  await expect(page.getByText('в рік 3019 Третьої епохи')).toBeVisible();
});

test('picking an era moves the scale and the URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await expect(page).toHaveURL(/t=FA-472/);
  await expect.poll(() => opacity(page, 'БЕЛЕРІАНД')).toBe('1');
});

test('the keyboard moves the scale', async ({ page }) => {
  await page.goto('/?t=TA-3019');
  const slider = page.getByRole('slider', { name: 'Лік років' });
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(page).toHaveURL(/t=YL-1/);
  await expect(slider).toHaveAttribute('aria-valuetext', 'близько рік 1 Років Світильників');
});

test('a place is chosen by click and by keyboard, and goes into the URL', async ({ page }) => {
  await page.goto('/');
  const minasTirith = page.getByRole('button', { name: 'Мінас-Тіріт' });
  await minasTirith.click();
  await expect(page).toHaveURL(/place=minas-tirith/);
  await expect(minasTirith).toHaveAttribute('aria-pressed', 'true');
  await minasTirith.press('Enter');
  await expect(page).not.toHaveURL(/place=/);
});

test('zoom buttons scale the map', async ({ page }) => {
  await page.goto('/');
  const layer = page.locator('svg.map > g').first();
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect(layer).toHaveAttribute('transform', /scale\(1\.6/);
});
