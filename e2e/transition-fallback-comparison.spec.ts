import { expect, test, type Page } from '@playwright/test';

async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return /webgl/i.test(type) ? null : Reflect.apply(getContext, this, [type, ...args]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
}

for (const viewport of [
  { width: 1100, height: 690 },
  { width: 390, height: 844 },
]) {
  test(
    'static atlas compares the exact catastrophe and returns to selected year at width ' +
      viewport.width,
    async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await disableWebGL(page);
      await page.goto('/?t=SA-3300');
      await page.getByRole('button', { name: 'Третя епоха', exact: true }).click();
      await expect(page).toHaveURL(/t=TA-3019/);
      const open = page.getByRole('button', { name: 'Порівняти до і після: Загибель Нуменору' });
      await expect(open).toBeVisible();
      expect((await open.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await open.focus();
      await open.press('Enter');
      await expect(page).toHaveURL(/snapshot=downfall-numenor/);
      await expect(page).toHaveURL(/t=SA-3319/);
      const layer = page.locator('svg.map > g[transform]');
      const before = await layer.getAttribute('transform');
      expect(before).toBeTruthy();
      await page.getByRole('button', { name: 'Після ДЕ 3320' }).click();
      await expect(page).toHaveURL(/t=SA-3320/);
      await expect(layer).toHaveAttribute('transform', before!);
      await page.keyboard.press('Escape');
      await expect(page).toHaveURL(/t=TA-3019/);
      expect(new URL(page.url()).searchParams.get('snapshot')).toBeNull();
      await expect(page.getByRole('button', { name: 'Історичні зрізи' })).toBeFocused();
      await page.reload();
      await expect(page.locator('.notice')).toHaveCount(0);
    },
  );
}

test('reduced-motion passage offers all global transitions in travel order', async ({ page }) => {
  await disableWebGL(page);
  await page.goto('/?t=FA-587');
  await page.getByRole('button', { name: 'Друга епоха', exact: true }).click();
  await page.locator('.notice summary').click();
  await expect(page.locator('.notice li button')).toHaveCount(2);
  await expect(page.locator('.notice li button').first()).toContainText('Затоплення Белеріанду');
  await expect(page.locator('.notice li button').last()).toContainText('Нуменор');
});

test('healthy relief view with reduced motion can use the same comparison action', async ({
  page,
}) => {
  await page.goto('/?t=SA-3300');
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: 'Третя епоха', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Порівняти до і після: Загибель Нуменору' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Історична сцена' })).toHaveCount(0);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 45_000 });
});
