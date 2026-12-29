import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('the Forest River and Enchanted tributary meet, and the distinct crossings lie on the mapped roads', async ({
  page,
}) => {
  await page.goto('/?t=TA-2941');
  const svg = page.locator('svg.map');
  await expect(svg.locator('[data-river="forest-river"]')).toBeAttached({ timeout: 30_000 });
  const geometry = await svg.evaluate((map) => {
    const river = (id: string) => map.querySelector<SVGPathElement>(`[data-river="${id}"]`)!;
    const road = (id: string) => map.querySelector<SVGPathElement>(`[data-road="${id}"]`)!;
    const overlap = (() => {
      for (let x = -0.6; x <= 0.6; x += 0.2)
        for (let y = -0.6; y <= 0.6; y += 0.2) {
          const point = new DOMPoint(1409 + x, 208 + y);
          if (
            river('forest-river').isPointInFill(point) &&
            river('enchanted-river').isPointInFill(point)
          )
            return true;
        }
      return false;
    })();
    const bridge = new DOMPoint(1478, 216);
    const pointInRoad = (id: string, p: DOMPoint) => {
      const path = road(id);
      const length = path.getTotalLength();
      for (let i = 0; i <= length; i += 0.25) {
        const q = path.getPointAtLength(i);
        if (Math.hypot(q.x - p.x, q.y - p.y) < 0.4) return true;
      }
      return false;
    };
    return {
      overlap,
      kingBridge: river('forest-river').isPointInFill(bridge) && pointInRoad('elf-path', bridge),
      ferryWater: river('enchanted-river').isPointInFill(new DOMPoint(1366, 250)),
      ferryGap: !pointInRoad('elf-path', new DOMPoint(1366, 250)),
      anduinBridge: pointInRoad('old-forest-road', new DOMPoint(1149.375, 354.875)),
      runningBridge: pointInRoad('old-forest-road', new DOMPoint(1631, 369)),
    };
  });
  expect(geometry).toEqual({
    overlap: true,
    kingBridge: true,
    ferryWater: true,
    ferryGap: true,
    anduinBridge: true,
    runningBridge: true,
  });
});

test('Amon Lanc retains the same site through the shadow and fall, with no missing ruins artwork', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const bad: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('settlements/dol-guldur-ruins')) bad.push(req.url());
  });
  for (const [year, aria, heading] of [
    [1049, 'Амон-Ланк', 'Амон-Ланк'],
    [3019, 'Дол Ґулдур', 'Дол Ґулдур'],
    [3020, 'Амон-Ланк · руїни', 'Амон-Ланк'],
  ] as const) {
    await page.goto(`/?t=TA-${year}&place=dol-guldur`);
    await expect(page.getByRole('button', { name: aria, exact: true })).toHaveCount(1);
    await expect(page.getByRole('button', { name: aria, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('complementary', { name: heading })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole('button', { name: 'Спуститися сюди в 3D' })).toBeVisible();
    await page.goto(`/mistsia/dol-guldur?t=TA-${year}`);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Роздивитися у 3D' })).toBeVisible();
  }
  expect(bad).toEqual([]);
});

test('source-dated forest names, the April division, and historical alias search use the same forest', async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const [year, name] of [
    [1049, 'Зеленолісся'],
    [3019, 'Лихолісся'],
    [3020, 'Ерін-Ласґален'],
  ] as const) {
    await page.goto(`/?t=TA-${year}`);
    const svg = page.locator('svg.map');
    await expect(
      svg.locator('text.label-feature:not(.gone)').filter({ hasText: name }),
    ).toHaveCount(1, { timeout: 30_000 });
    const borders = svg.locator('[data-realm$="after-war"]:not(.gone)');
    await expect(borders).toHaveCount(year === 3020 ? 3 : 0);
  }
  await page.goto('/?t=TA-3018');
  const search = page.getByRole('combobox', { name: 'Пошук місця' });
  await search.fill('Eryn Lasgalen');
  await expect(page.getByRole('option')).toHaveCount(1);
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/t=TA-3020/);
  await expect(page).toHaveURL(/place=mirkwood/);
  await expect(page.getByRole('complementary', { name: 'Ерін-Ласґален' })).toBeVisible();
});
