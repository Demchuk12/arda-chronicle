import { expect, test } from '@playwright/test';
test('place encyclopedia links named waypoints to their owning journey episode', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia/tarlangs-neck?t=TA-3019');
  const region = page.getByRole('region', { name: 'Історичні подорожі' });
  await expect(region).toContainText('Проміжний орієнтир');
  await expect(region).toContainText('9 березня 3019');
  await region.getByRole('link', { name: /Араґорн і Сіра дружина · Шия Тарланґа/ }).click();
  await expect(page).toHaveURL(/journey=aragorn-grey-company/);
  await expect(page).toHaveURL(/stop=aragorn-calembel/);
  await expect(page).toHaveURL(/t=TA-3019/);
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'aragorn-calembel',
  );
  const incoming = page.locator('.incoming-leg');
  await incoming.locator('summary').click();
  await expect(incoming).toContainText('Шия Тарланґа');
  await page.goBack();
  await expect(region).toBeVisible();
  await page.goto('/mistsia/ringlo-vale?t=TA-3019');
  await expect(page.getByRole('region', { name: 'Історичні подорожі' })).toHaveCount(0);
});
