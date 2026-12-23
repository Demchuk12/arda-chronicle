import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = [
  ['/', "Середзем'я"],
  ['/bytvy', 'Битви'],
  ['/bytvy/pelennor', 'Пеленнор'],
  ['/postati', 'Постаті'],
  ['/postati/aragorn', 'Араґорн II'],
  ['/artefakty', 'Артефакти'],
  ['/artefakty/one-ring', 'Єдиний Перстень'],
  ['/artefakty/narsil-anduril', 'Нарсіл / Андуріл'],
  ['/mistsia/minas-tirith', 'Мінас-Тіріт'],
  ['/epokhy/third-age', 'Третя епоха'],
] as const;

for (const scheme of ['light', 'dark'] as const) {
  for (const [path, heading] of ROUTES) {
    test(`${path} opens directly and passes axe (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }
}

test('an unknown path leads to the map', async ({ page }) => {
  await page.goto('/nemaie-takoho');
  await expect(page).toHaveURL('/');
});
