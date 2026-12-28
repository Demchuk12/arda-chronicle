import { expect, test } from '@playwright/test';

test('Mirrormere and the separate Silverlode spring are navigable on the atlas', async ({
  page,
}) => {
  // Geography remains testable when the browser cannot create a WebGL context.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=TA-3019&place=mirrormere');
  const contours = page.locator('svg.map .feature:not(.gone) path.land');
  await expect(contours.first()).toBeAttached();

  // The lake has a closed outline, but the ground south of it (including the spring) stays land.
  const waterAndLand = await contours.evaluateAll(
    (paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    },
    [
      [1009, 570],
      [1001, 570],
      [1009, 580],
      [1010, 583],
    ],
  );
  expect(waterAndLand).toEqual([false, true, true, true]);

  const silverlode = page.locator('[data-river="celebrant"]');
  await expect(silverlode).toBeAttached();
  expect(
    await silverlode.evaluate((path) =>
      (path as SVGPathElement).isPointInFill(new DOMPoint(1009, 570)),
    ),
  ).toBe(false);
  await expect(page.locator('[data-river="dimrill-torrent"]')).toBeAttached();
  await expect(page.locator('[data-river="nimrodel"]')).toBeAttached();

  const panel = page.getByRole('complementary', { name: 'Дзеркальне озеро' });
  await expect(panel).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Дзеркальне озеро');
  await page.getByRole('link', { name: 'витоки Срібложилки' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Витоки Срібложилки');
  await expect(page.getByText(/окреме джерело нижче озера/)).toBeVisible();
});
