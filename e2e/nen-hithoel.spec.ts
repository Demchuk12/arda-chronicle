import { expect, test } from '@playwright/test';

test('Nen Hithoel encloses Tol Brandir and connects both reaches of the Anduin', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=TA-3019&place=nen-hithoel');
  const contours = page.locator('svg.map .feature:not(.gone) path.land');
  await expect(contours.first()).toBeAttached();

  // A true island: open water to north, west and east, land on Tol Brandir and banks.
  const land = await contours.evaluateAll(
    (paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    },
    [
      [1190, 779],
      [1184, 795],
      [1197, 794],
      [1191, 794],
      [1172, 796],
      [1208, 796],
      [1177, 792],
    ],
  );
  expect(land).toEqual([false, false, false, true, true, true, true]);

  const anduin = page.locator('[data-river="anduin"]');
  await expect(anduin).toHaveAttribute('clip-path', 'url(#outside-lakes)');
  await expect(anduin).toHaveAttribute('d', /ZM/);
  const reaches = await anduin.evaluate((path) => {
    const river = path as SVGPathElement;
    return [
      [1190, 766], // upstream reach in the northern inlet
      [1191, 794], // no river polygon crossing Tol Brandir
      [1187, 804], // downstream reach overlapping the lake outlet
      [1210, 840], // existing Entwash confluence
    ].map(([x, y]) => river.isPointInFill(new DOMPoint(x, y)));
  });
  expect(reaches).toEqual([true, false, true, true]);

  // Zoomed fallback must not bury the small island in thick continental etching.
  await page.getByRole('button', { name: 'Наблизити' }).evaluate((button) => {
    for (let i = 0; i < 7; i++) (button as HTMLButtonElement).click();
  });
  await expect(page.locator('svg.map g.local')).toBeAttached();
  await expect(page.locator('svg.map .feature:not(.gone) .ripple').first()).toBeHidden();
  expect(
    await contours.first().evaluate((path) => parseFloat(getComputedStyle(path).strokeWidth)),
  ).toBeLessThan(1);

  const panel = page.getByRole('complementary', { name: 'Нен-Гітоель' });
  await expect(panel).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Нен-Гітоель');
  await page.getByRole('link', { name: 'Парт-Ґалені' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Парт-Ґален');
  await page.goto('/epokhy/third-age');
  const event = page.locator('.timeline-entry').filter({ hasText: 'Розпад Братства' });
  await expect(event).toBeVisible();
  await event.getByRole('link', { name: 'Амон Гену' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Амон Ген');
  await page.goto('/postati/boromir');
  const finalEntry = page.getByRole('row').filter({ hasText: 'Гине 26 лютого' });
  await expect(finalEntry.getByRole('link', { name: 'Амон Гену' })).toHaveAttribute(
    'href',
    '/mistsia/amon-hen',
  );
});
