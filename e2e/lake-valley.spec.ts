import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('Long Lake has two inlets, a southern outflow and downstream tributary junctions', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019&place=long-lake');
  const svg = page.locator('svg.map');
  await expect(svg.locator('[data-river="celduin-outflow"]')).toBeAttached();
  const geometry = await svg.evaluate((map) => {
    const river = (id: string) => map.querySelector<SVGPathElement>(`[data-river="${id}"]`)!;
    const land = [...map.querySelectorAll<SVGPathElement>('.feature:not(.gone) > .land')].find(
      (path) => path.isPointInFill(new DOMPoint(1530, 200)),
    )!;
    const point = (x: number, y: number) => new DOMPoint(x, y);
    const water = (x: number, y: number) => !land.isPointInFill(point(x, y));
    function contact(a: string, b: string, x: number, y: number) {
      for (let dx = -0.5; dx <= 0.5; dx += 0.1)
        for (let dy = -0.5; dy <= 0.5; dy += 0.1)
          if (
            (river(a).isPointInFill(point(x + dx, y + dy)) ||
              river(a).isPointInStroke(point(x + dx, y + dy))) &&
            (river(b).isPointInFill(point(x + dx, y + dy)) ||
              river(b).isPointInStroke(point(x + dx, y + dy)))
          )
            return true;
      return false;
    }
    return {
      northInlet: water(1550, 199) && river('running-river').isPointInFill(point(1549.9, 198)),
      westInlet: water(1548, 224) && river('forest-river').isPointInFill(point(1545, 222.8)),
      southOutlet: water(1549, 253) && river('celduin-outflow').isPointInFill(point(1550, 255)),
      lakeMiddle: water(1548, 239),
      noRiverThroughLake: !river('running-river').isPointInFill(point(1548, 239)),
      tributaryJoin: contact('celduin-mirkwood-tributary', 'celduin-outflow', 1598.25, 346.5),
      carnenJoin: contact('carnen', 'celduin-outflow', 1677, 423),
      lowerJoin: contact('celduin-mouth', 'celduin-outflow', 1677, 423),
      daleDry: !water(1540, 176) && !river('running-river').isPointInFill(point(1540, 176)),
    };
  });
  expect(geometry).toEqual({
    northInlet: true,
    westInlet: true,
    southOutlet: true,
    lakeMiddle: true,
    noRiverThroughLake: true,
    tributaryJoin: true,
    carnenJoin: true,
    lowerJoin: true,
    daleDry: true,
  });
});

test('Dale remains a single stable site during the ruins interval and after reconstruction', async ({
  page,
}) => {
  for (const [year, ruins] of [
    [2770, false],
    [2850, true],
    [2941, true],
    [2944, false],
  ] as const) {
    await page.goto(`/?t=TA-${year}&place=dale`);
    const marker = page.locator('svg.map .place.selected');
    await expect(marker).toHaveAttribute('aria-label', ruins ? 'Дол · руїни' : 'Дол');
    await expect(marker).not.toHaveClass(/gone/);
    await expect(
      page.locator('svg.map .place[aria-label^="Дол"][aria-label$="руїни"]'),
    ).toHaveCount(ruins ? 1 : 0);
    if (ruins) {
      await expect(marker.locator('image')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Роздивитися план' })).toHaveCount(0);
    }
  }
});

test('Lake-town keeps one representative marker and explains the location uncertainty', async ({
  page,
}) => {
  for (const year of [2940, 2941, 2942]) {
    await page.goto(`/?t=TA-${year}&place=esgaroth`);
    await expect(page.locator('svg.map .place.selected')).toHaveAttribute(
      'aria-label',
      'Озерне місто',
    );
    await expect(page.locator('svg.map .place[aria-label="Озерне місто"]')).toHaveCount(1);
  }
  await page.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page.locator('.ac-note')).toContainText('Єдиний маркер');
  await page.getByRole('link', { name: 'захищеній затоці', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/lake-town-bay/);
});
