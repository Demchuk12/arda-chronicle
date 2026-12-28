import { expect, test } from '@playwright/test';

test('the Dwarf-road crosses Gelion at Sarn Athrad and Helevorn has its own water', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-450&place=sarn-athrad');
  const ford = [271.7, 434.2];
  const gelion = page.locator('[data-river="gelion"]');
  expect(
    await gelion.evaluate(
      (path, point) => (path as SVGPathElement).isPointInFill(new DOMPoint(...point)),
      ford,
    ),
  ).toBe(true);
  const dwarfRoad = page.locator('svg.map path.road');
  const paths = await dwarfRoad.evaluateAll((roads) =>
    roads.map((road) => road.getAttribute('d')).filter((d) => d?.includes('271.7 434.2')),
  );
  expect(paths.length).toBeGreaterThan(0);
  expect(paths[0]).toContain('388 350');
  expect(paths[0]).toContain('414 319');
  expect(paths[0]).toContain('425 391');
  // Not a dashed visual guess: sample the actual road centreline against the
  // actual filled river. Ascar lies south of the road until the Gelion crossing.
  expect(
    await page.locator('svg.map path.road').evaluateAll((roads) => {
      const road = roads.find((node) =>
        node.getAttribute('d')?.includes('271.7 434.2'),
      ) as SVGPathElement;
      const ascar = document.querySelector('[data-river="ascar"]') as SVGPathElement;
      const points = Array.from({ length: Math.ceil(road.getTotalLength()) }, (_, i) =>
        road.getPointAtLength(i),
      ).filter((point) => point.x <= 388 && point.x >= 274 && point.y < 439);
      return points.length > 50 && points.every((point) => !ascar.isPointInFill(point));
    }),
  ).toBe(true);

  const lands = page.locator('svg.map .feature:not(.gone) path.land');
  const land = await lands.evaluateAll(
    (paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    },
    [
      [356, 319], // Helevorn
      [370, 291], // Rerir
      [225, 326], // Aglon
      [309, 303], // Maglor's Gap
      [218, 680], // Amon Ereb
    ],
  );
  expect(land).toEqual([false, true, true, true, true]);
  const tiles = await page.evaluate(async () => {
    const image = await createImageBitmap(await (await fetch('/terrain/beleriand.png')).blob(), {
      colorSpaceConversion: 'none',
    });
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.canvas.width = image.width;
    ctx.canvas.height = image.height;
    ctx.drawImage(image, 0, 0);
    const elevation = (x: number, y: number) => {
      const pixel = ctx.getImageData((x + 448) * 2, (y + 64) * 2, 1, 1).data;
      return pixel[0] + pixel[1] / 256;
    };
    return {
      aglon: elevation(225, 326),
      west: elevation(210, 326),
      east: elevation(240, 326),
      maglor: elevation(309, 303),
      ereb: elevation(218, 680),
      saddle: elevation(203, 678),
    };
  });
  expect(tiles.aglon).toBeLessThan(Math.min(tiles.west, tiles.east) / 2);
  expect(tiles.maglor).toBeLessThan(tiles.aglon);
  expect(tiles.ereb).toBeGreaterThan(tiles.saddle * 2);
  // The lake's short outlet and larger tributary connect on the same rendered water polygon.
  expect(
    await gelion.evaluate((path) =>
      [
        [335, 320],
        [343.6, 323.8],
      ].map(([x, y]) => (path as SVGPathElement).isPointInFill(new DOMPoint(x, y))),
    ),
  ).toEqual([true, true]);
  await page
    .getByRole('complementary', { name: 'Сарн-Атрад' })
    .getByRole('link', { name: /Сторінка місця/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Сарн-Атрад');

  await page.goto('/?t=FA-455&place=helevorn');
  await page
    .getByRole('complementary', { name: 'Озеро Гелеворн' })
    .getByRole('link', { name: /Сторінка місця/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Озеро Гелеворн');
  await expect(page.getByText(/орки осквернили його води/)).toBeVisible();

  await page.goto('/?t=SA-3300');
  await expect(page.locator('[data-river="gelion"]')).toHaveCount(0);
  expect(
    await page
      .locator('svg.map path.road')
      .evaluateAll((roads) =>
        roads.some((road) => road.getAttribute('d')?.includes('271.7 434.2')),
      ),
  ).toBe(false);
});
