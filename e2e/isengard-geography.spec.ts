import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('the Isen actually passes under the eastern bridge and splits around a dry ford eyot', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019&place=bridge-of-isen');
  await expect(page.getByRole('complementary', { name: 'Міст через Ізен' })).toBeVisible({
    timeout: 30_000,
  });
  const svg = page.locator('svg.map');
  await expect(svg.locator('[data-road="isengard-road"]')).toBeAttached();
  await expect(svg.locator('[data-river="adorn"]')).toBeAttached();
  const geography = await svg.evaluate((map) => {
    const path = (selector: string) => map.querySelector<SVGPathElement>(selector)!;
    const main = path('[data-river="isen"]');
    const east = path('[data-river="isen-east-ford"]');
    const bridge = path('[data-road="isen-bridge-road"]');
    const isWater = (r: SVGPathElement, x: number, y: number) =>
      r.isPointInFill(new DOMPoint(x, y)) || r.isPointInStroke(new DOMPoint(x, y));
    // Sample both channel banks rather than rely on whether a particular
    // tessellator output rounds exactly at a shared endpoint.
    const wet = (r: SVGPathElement, x: number, y: number) => {
      for (let dx = -0.6; dx <= 0.6; dx += 0.15)
        for (let dy = -0.6; dy <= 0.6; dy += 0.15) if (isWater(r, x + dx, y + dy)) return true;
      return false;
    };
    const bridgeTouchesWater = Array.from({ length: 100 }, (_, i) =>
      bridge.getPointAtLength((i * bridge.getTotalLength()) / 99),
    ).some((p) => isWater(main, p.x, p.y));
    return {
      bridgeTouchesWater,
      westWet: wet(main, 872, 840),
      eastWet: wet(east, 881, 840),
      eyotDry: !isWater(main, 876, 840) && !isWater(east, 876, 840),
      joinedAdorn: wet(main, 750, 986) && wet(path('[data-river="adorn"]'), 750, 986),
    };
  });
  expect(geography).toEqual({
    bridgeTouchesWater: true,
    westWet: true,
    eastWet: true,
    eyotDry: true,
    joinedAdorn: true,
  });
  await page.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/bridge-of-isen/);
  await page.getByRole('link', { name: 'Броди Ізену', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/fords-of-isen/);
  await page.getByRole('link', { name: 'острівець', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/isen-fords-eyot/);
});

test('the named valley, bridge, Ring and Treegarth respect the chosen year and link back to the main reconstruction', async ({
  page,
}) => {
  await page.goto('/?t=TA-2758&place=isengard');
  await expect(page.getByRole('complementary', { name: 'Ізенґард' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.locator('svg.map [data-road="isen-bridge-road"]')).toHaveCount(0);
  await expect(page.locator('svg.map [data-road="isengard-road"]')).toBeAttached();
  await page.goto('/?t=TA-2759&place=nan-curunir');
  await expect(page.getByRole('complementary', { name: 'Нан-Курунір' })).toBeVisible();
  await page.goto('/?t=TA-3019&place=treegarth-of-orthanc');
  const garden = page.getByRole('complementary', { name: 'Деревний сад Ортанка' });
  await expect(garden).toBeVisible();
  await garden.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/treegarth-of-orthanc/);
  await expect(page.locator('.ac-note')).toContainText('серпні 3019');
  await page.getByRole('link', { name: 'Ортанк', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/orthanc/);
  // Angular updates the URL before the reused route's content has rendered.
  // Wait for the actual destination page, not a same-named link in the old one.
  await expect(page.getByRole('heading', { level: 1, name: 'Ортанк' })).toBeVisible();
  const modelLink = page.getByRole('link', { name: 'Ізенґарда', exact: true });
  await expect(modelLink).toHaveAttribute('href', '/mistsia/isengard');
  await modelLink.click();
  await expect(page).toHaveURL(/mistsia\/isengard/);
  await page.goto('/?t=FO-1&place=orthanc');
  await expect(page.getByRole('complementary', { name: 'Ортанк' })).toBeVisible();
});
