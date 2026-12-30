import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe.configure({ timeout: 150_000 });

const scene = (page: Page) => page.getByRole('dialog', { name: 'Історична сцена' });
const relief = (page: Page) => page.locator('.sheet.relief');

async function openAtlas(page: Page, date: string, motion = true) {
  await page.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await page.goto('/?t=' + date);
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  await expect(relief(page)).toBeVisible({ timeout: 45_000 });
}

async function expectFullView(page: Page) {
  await expect(scene(page)).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.locator('ac-place-search')).toBeHidden();
  await expect(page.locator('ac-time-scale')).toBeHidden();
  await expect(page.locator('ac-map-zoom')).toBeHidden();
  await expect(page.locator('.cartouche')).toBeHidden();
  const dimensions = () =>
    page.locator('.sheet.cinema canvas').evaluate((canvas) => {
      const rect = canvas.getBoundingClientRect();
      const main = canvas.closest('main')!;
      return {
        full: Math.abs(rect.width - innerWidth) < 3 && Math.abs(rect.height - innerHeight) < 3,
        inApp: document.fullscreenElement === null,
        noScroll:
          document.documentElement.scrollHeight <= innerHeight + 1 &&
          main.scrollTop === 0 &&
          main.scrollHeight <= main.clientHeight + 1,
      };
    });
  await expect.poll(dimensions, { timeout: 15_000 }).toEqual({
    full: true,
    inApp: true,
    noScroll: true,
  });
}

async function expectRestored(page: Page, focus: ReturnType<Page['getByRole']>) {
  await expect(scene(page)).toHaveCount(0, { timeout: 25_000 });
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.locator('ac-place-search')).toBeVisible();
  await expect(page.locator('ac-time-scale')).toBeVisible();
  await expect(page.locator('ac-map-zoom')).toBeVisible();
  await expect(focus).toBeFocused();
  await expect(relief(page)).toBeVisible({ timeout: 45_000 });
}

test('historical scene fills the app, pauses, resumes, skips and restores keyboard focus', async ({
  page,
}) => {
  await openAtlas(page, 'SA-3300');
  const source = page.getByRole('button', { name: 'Третя епоха' });
  await source.click();
  await expectFullView(page);
  const dialog = scene(page);
  await expect(dialog.getByText('Загибель Нуменору', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Подія · ДЕ 3319')).toBeVisible();
  await expect(dialog.getByText('Обрана дата: ТЕ 3019')).toBeVisible();
  const skip = dialog.getByRole('button', { name: 'Пропустити' });
  const pause = dialog.getByRole('button', { name: 'Призупинити' });
  await expect(skip).toBeFocused();
  await expect(pause).toBeEnabled({ timeout: 45_000 });
  await pause.click();
  const resume = dialog.getByRole('button', { name: 'Продовжити' });
  await expect(resume).toBeVisible();
  // The final frozen frame may still be completing when the button label changes.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const progress = dialog.getByRole('progressbar');
  const value = await progress.getAttribute('value');
  await page.waitForTimeout(750);
  await expect(progress).toHaveAttribute('value', value!);
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(resume).toBeFocused();
  const accessibility = await new AxeBuilder({ page })
    // This modal is in one document. Avoid opening an auxiliary tab during a paused scene.
    .setLegacyMode(true)
    .include('ac-scene-caption')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await resume.click();
  await expect
    .poll(async () => Number(await progress.getAttribute('value')), { timeout: 10_000 })
    .toBeGreaterThan(Number(value));
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/t=TA-3019/);
  await expectRestored(page, source);
});

test('mobile reverse passage shows calm archival sides and returns to the selected earlier date', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 420 });
  await openAtlas(page, 'TA-3019');
  const source = page.getByRole('button', { name: 'Друга епоха' });
  // The compact 320×568 layout no longer needs page scrolling. Use a genuinely
  // scrollable shorter viewport and reproduce a user scrolling before opening.
  const main = page.locator('main');
  await main.evaluate((element) => (element.scrollTop = element.scrollHeight));
  await source.scrollIntoViewIfNeeded();
  const previousScroll = await main.evaluate((element) => element.scrollTop);
  expect(previousScroll).toBeGreaterThan(0);
  await source.click();
  await expectFullView(page);
  const dialog = scene(page);
  await expect(dialog.getByText('Архівний погляд назад')).toBeVisible();
  await expect(dialog.getByText('Подія · ДЕ 3319')).toBeVisible();
  await expect(dialog.getByText('Обрана дата: ДЕ 3300')).toBeVisible();
  await expect(dialog.getByText('Після події', { exact: true })).toBeVisible({ timeout: 45_000 });
  await expect(dialog.getByText('До події', { exact: true })).toBeVisible({ timeout: 15_000 });
  const skip = dialog.getByRole('button', { name: 'Пропустити' });
  const bounds = await skip.boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(420);
  await skip.click();
  await expect(page).toHaveURL(/t=SA-3300/);
  await expectRestored(page, source);
  await expect
    .poll(() => page.locator('main').evaluate((main) => main.scrollTop))
    .toBe(previousScroll);
});

test('reduced motion and exact-date jumps remain instant with atlas controls available', async ({
  page,
}) => {
  await openAtlas(page, 'SA-3300', false);
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(page).toHaveURL(/t=TA-3019/);
  await expect(scene(page)).toHaveCount(0);
  await expect(page.getByRole('banner')).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: /ТЕ 3019 · Рік/ }).click();
  await page.getByRole('combobox', { name: 'Епоха', exact: true }).selectOption('SA');
  await page.getByLabel('Рік', { exact: true }).fill('3300');
  await page.getByRole('button', { name: 'Перейти', exact: true }).click();
  await expect(page).toHaveURL(/t=SA-3300/);
  await expect(scene(page)).toHaveCount(0);
  await expect(page.locator('ac-time-scale')).toBeVisible();
});
