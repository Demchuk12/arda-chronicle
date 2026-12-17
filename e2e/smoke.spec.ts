import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ROUTES = [
  ['/', "Середзем'я"],
  ['/bytvy', 'Битви'],
  ['/bytvy/pelennor', 'Битва: pelennor'],
  ['/postati', 'Постаті'],
  ['/postati/aragorn', 'Постать: aragorn'],
  ['/artefakty', 'Артефакти'],
  ['/artefakty/one-ring', 'Артефакт: one-ring'],
  ['/mistsia/minas-tirith', 'Місце: minas-tirith'],
  ['/epokhy/third-age', 'Епоха: third-age'],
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
