import { expect, test } from '@playwright/test';

test('Dunharrow route connects the Rohan map, selected refuge and linked source pages', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/?t=TA-3019&place=dunharrow');
  const panel = page.getByRole('complementary', { name: 'Дунгарроу' });
  await expect(panel.getByRole('heading', { name: 'Дунгарроу' })).toBeVisible({ timeout: 30_000 });
  for (const road of ['harrowdale-road', 'dunharrow-ascent', 'firienfeld-path']) {
    await expect(page.locator('svg.map [data-road="' + road + '"]')).toBeAttached();
  }
  await expect(page.locator('svg.map [data-road="paths-of-the-dead"]')).toHaveCount(0);
  const joined = await page.locator('svg.map').evaluate((svg) => {
    const paths = ['harrowdale-road', 'dunharrow-ascent', 'firienfeld-path'].map((id) =>
      svg.querySelector<SVGPathElement>('[data-road="' + id + '"]')!,
    );
    const endpoints = paths.map((p) => [
      p.getPointAtLength(0),
      p.getPointAtLength(p.getTotalLength()),
    ]);
    return [0, 1].every(
      (i) =>
        Math.hypot(
          endpoints[i][1].x - endpoints[i + 1][0].x,
          endpoints[i][1].y - endpoints[i + 1][0].y,
        ) < 0.01,
    );
  });
  expect(joined).toBe(true);
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/dunharrow/);
  await expect(page.getByRole('heading', { name: 'Дунгарроу' })).toBeVisible();
  await page.getByRole('link', { name: 'Фірієнфельд', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/firienfeld/);
  await page.getByRole('link', { name: 'Дімголту', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/dimholt/);
  await page.getByRole('link', { name: 'Шляхів Мертвих', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/paths-of-the-dead/);
  await page.getByRole('link', { name: 'Ереху', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/erech/);
  await page.goto('/?t=TA-2509');
  await expect(page.locator('svg.map [data-road="harrowdale-road"]')).toHaveCount(0);
});
