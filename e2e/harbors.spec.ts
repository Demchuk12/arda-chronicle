import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Exercise the same authoritative SVG geography on systems without WebGL.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('Lindon and Umbar havens keep open water access and dry port markers', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/?t=TA-3019');
  const shores = page.locator('svg.map .feature:not(.gone) path.land');
  await expect(shores.first()).toBeAttached({ timeout: 30_000 });
  const sample = (points: number[][]) =>
    shores.evaluateAll((paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    }, points);
  expect(
    await sample([
      [282, 483], // Forlond dry
      [279, 491], // its river mouth cove
      [318, 532], // Harlond dry
      [318, 523], // its inlet
      [413, 495], // north shore of Mithlond
      [416, 530], // south shore
      [421, 510], // gulf between them
      [1293, 1529], // Umbar's cape
      [1295, 1540], // navigable entrance, not closed by land
      [1350, 1533], // sheltered bay
      [1413, 1515], // eastern dry city marker
    ]),
  ).toEqual([true, false, true, false, true, true, false, true, false, false, true]);

  const junction = await page.locator('svg.map').evaluate((svg) => {
    const anduin = svg.querySelector<SVGPathElement>('[data-river="anduin"]')!;
    const poros = svg.querySelector<SVGPathElement>('[data-river="poros"]')!;
    const point = new DOMPoint(1200.125, 1203.25);
    for (let x = -0.6; x <= 0.6; x += 0.2)
      for (let y = -0.6; y <= 0.6; y += 0.2) {
        const p = new DOMPoint(point.x + x, point.y + y);
        if (anduin.isPointInFill(p) && poros.isPointInFill(p)) return true;
      }
    return false;
  });
  expect(junction).toBe(true);
  const dryApproach = await page.locator('svg.map').evaluate((svg) => {
    const road = svg.querySelector<SVGPathElement>('[data-road="harad-road"]')!;
    const shores = Array.from(svg.querySelectorAll('.feature:not(.gone) path.land')).map(
      (path) => new Path2D(path.getAttribute('d')!),
    );
    const context = document.createElement('canvas').getContext('2d')!;
    const length = road.getTotalLength();
    return Array.from({ length: 21 }, (_, i) => road.getPointAtLength(length - i)).every((point) =>
      shores.some((shore) => context.isPointInPath(shore, point.x, point.y, 'evenodd')),
    );
  });
  expect(dryApproach).toBe(true);
});

test('the port encyclopedia distinguishes both Harlonds and links the dated geography', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/mistsia/grey-havens?t=TA-1975');
  await expect(page.getByRole('heading', { name: 'Сірі Гавані', exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole('link', { name: 'Форлонді', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Форлонд', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Гарлонді', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Гарлонд (Ліндон)', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Гарлонду на Андуїні', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Гарлонд (Ґондор)', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Пеларґірі', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Пеларґір', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'дельта Андуїну', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Етір-Андуїн', exact: true })).toBeVisible();
  await expect(page.locator('.ac-note')).toContainText('докатастрофічна форма');
});
