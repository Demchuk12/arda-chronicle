import { expect, test } from '@playwright/test';

test('route waypoints and legend remain accessible on a short phone', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?t=TA-3019&journey=frodo-sam&stop=frodo-bywater');
  const panel = page.locator('#guided-journey-panel');
  const shell = panel.locator('.journey-panel');
  await expect(shell).toBeVisible();
  expect(
    await shell.evaluate(
      (node) => node.scrollHeight > node.clientHeight && node.clientHeight >= 180,
    ),
  ).toBe(true);
  const detail = panel.locator('details.incoming-leg');
  await expect(detail).toBeAttached();
  await detail.locator('summary').scrollIntoViewIfNeeded();
  await detail.locator('summary').click();
  await expect(detail).toHaveAttribute('open', '');
  await expect(detail.locator('[data-certainty="attested"]')).toHaveCount(7);
  await expect(detail.locator('[data-certainty="approximate"]').first()).toBeVisible();
  await expect(detail.locator('.waypoint-sources').first()).toContainText('Додаток Б');
  await expect(detail.locator('[data-certainty="attested"]').last()).toContainText(
    'Брендівайнський міст',
  );
  const legend = panel.getByRole('region', { name: 'Умовні позначення маршруту' });
  await legend.scrollIntoViewIfNeeded();
  await expect(legend).toContainText('а не достовірність');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('journey-route-legend-short-phone.png') });
});
