import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('the Lórien streams meet and the two Fellowship crossings remain distinct', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019');
  const svg = page.locator('svg.map');
  await expect(svg.locator('[data-river="wellinghall-stream"]')).toBeAttached({ timeout: 30_000 });
  const geometry = await svg.evaluate((map) => {
    const river = (id: string) => map.querySelector<SVGPathElement>(`[data-river="${id}"]`)!;
    const road = (id: string) => map.querySelector<SVGPathElement>(`[data-road="${id}"]`)!;
    const meet = (a: string, b: string, x: number, y: number) => {
      for (let dx = -1; dx <= 1; dx += 0.1)
        for (let dy = -1; dy <= 1; dy += 0.1) {
          const point = new DOMPoint(x + dx, y + dy);
          if (river(a).isPointInFill(point) && river(b).isPointInFill(point)) return true;
        }
      return false;
    };
    const pathAt = (id: string, x: number, y: number) => {
      const p = road(id);
      for (let i = 0; i <= p.getTotalLength(); i += 0.1) {
        const q = p.getPointAtLength(i);
        if (Math.hypot(q.x - x, q.y - y) < 0.3) return true;
      }
      return false;
    };
    return {
      nimrodel: meet('nimrodel', 'celebrant', 1060, 625),
      silverlode: meet('celebrant', 'anduin', 1179, 615),
      brokenBridgeWater: river('nimrodel').isPointInFill(new DOMPoint(1047, 623.125)),
      brokenBridgeDryGap: !pathAt('lorien-fellowship-approach', 1047, 623.125),
      ropeBridge:
        river('celebrant').isPointInFill(new DOMPoint(1085, 626)) &&
        pathAt('lorien-rope-crossing', 1085, 626),
      northernHeadwaters: meet('entwash-north-spring', 'entwash', 964, 784),
      wellinghall: meet('wellinghall-stream', 'entwash', 950, 781),
      wold: map
        .querySelector<SVGPathElement>('[data-realm="rohan"]')!
        .isPointInFill(new DOMPoint(1073, 749)),
      fieldOffRohan: !map
        .querySelector<SVGPathElement>('[data-realm="rohan"]')!
        .isPointInFill(new DOMPoint(1140, 660)),
      oldRoadNoBridge: !pathAt('redhorn-path', 1047, 623.125),
    };
  });
  expect(geometry).toEqual({
    nimrodel: true,
    silverlode: true,
    brokenBridgeWater: true,
    brokenBridgeDryGap: true,
    ropeBridge: true,
    northernHeadwaters: true,
    wellinghall: true,
    wold: true,
    fieldOffRohan: true,
    oldRoadNoBridge: true,
  });
});

test('the forest catalog keeps its stable route while linking individual landmarks', async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const [slug, title] of [
    ['caras-galadhon', 'Карас-Ґаладон'],
    ['cerin-amroth', 'Керін-Амрот'],
    ['wellinghall', 'Веллінґголл'],
    ['derndingle', 'Дерндінґл'],
  ] as const) {
    await page.goto(`/mistsia/${slug}?t=TA-3019`);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  await page.goto('/?t=TA-3019&place=fangorn');
  const marker = page.getByRole('button', { name: 'Фанґорн', exact: true });
  await expect(marker).toHaveCount(1);
  await expect(marker).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('complementary', { name: 'Фанґорн' })).toBeVisible({
    timeout: 30_000,
  });
  await page.goto('/?t=TA-3019&place=lorien');
  await expect(page.getByRole('button', { name: 'Лотлорієн', exact: true })).toHaveCount(1);
  await expect(page.getByRole('complementary', { name: 'Лотлорієн' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole('button', { name: 'Спуститися сюди в 3D' })).toBeVisible();
});
