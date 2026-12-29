import { expect, test } from '@playwright/test';
import { canvas, openAtlas, twoPaints } from './support/local-stage';

test('the eastern Shire river joins the old main channel, with distinct bridge and ferry', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/?t=TA-3018&place=old-forest');
  const svg = page.locator('svg.map');
  await expect(svg.locator('[data-river="withywindle"]')).toBeAttached({ timeout: 30000 });
  const actual = await svg.evaluate((map) => {
    const river = (id: string) => map.querySelector<SVGPathElement>('[data-river="' + id + '"]')!;
    const mouth = [602.25, 574.125];
    const tributary = river('withywindle'),
      main = river('baranduin');
    let junction = false;
    for (let dx = -1; dx <= 1; dx += 0.1)
      for (let dy = -1; dy <= 1; dy += 0.1) {
        const p = new DOMPoint(mouth[0] + dx, mouth[1] + dy);
        if (tributary.isPointInFill(p) && main.isPointInFill(p)) junction = true;
      }
    return {
      junction,
      ferryWater: main.isPointInFill(new DOMPoint(609, 533)),
      bridgeWater: main.isPointInFill(new DOMPoint(631.6, 500.1)),
    };
  });
  expect(actual).toEqual({ junction: true, ferryWater: true, bridgeWater: true });
  await expect(page.getByRole('complementary', { name: 'Старий Ліс' })).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('old-forest-engraving.png'),
    animations: 'disabled',
  });
  for (const [slug, title] of [
    ['bucklebury-ferry', 'Цапоградська переправа'],
    ['crickhollow', 'Крикголлоу'],
    ['bombadil-house', 'Оселя Тома Бомбадила'],
    ['barrow-downs', 'Могильники'],
  ] as const) {
    await page.goto('/mistsia/' + slug + '?t=TA-3018');
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
});

test('relief worker renders the forest valley and the dated landmark selection', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'shire-east-audit', 'TA-3018&place=old-man-willow', {
    width: 1120,
    height: 760,
  });
  await expect(page.getByRole('complementary', { name: 'Старий Вербодід' })).toBeVisible();
  await expect(page.locator('[data-river="withywindle"]')).toBeAttached();
  await twoPaints(page);
  const image = await canvas(page).screenshot({
    timeout: 60000,
    path: test.info().outputPath('withywindle-relief.png'),
  });
  expect(image.byteLength).toBeGreaterThan(10000);
  await page.screenshot({
    path: test.info().outputPath('withywindle-context.png'),
    animations: 'disabled',
    timeout: 60000,
  });
  expect(errors).toEqual([]);
});
