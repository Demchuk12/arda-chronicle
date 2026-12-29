import { expect, test } from '@playwright/test';
import { canvas, openAtlas, twoPaints } from './support/local-stage';

test('Tuor’s route follows the actual pre-inundation coast, dry lake bank and Sirion ford', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/postati/tuor');
  await page.getByRole('link', { name: /Подорож на карті: Туор і Воронве/ }).click();
  await expect(page).toHaveURL(/journey=tuor-gondolin/);
  await expect(page.locator('.guided-stop')).toHaveCount(8);
  await expect(page.locator('.guided-route-line')).toHaveCount(7);
  const geometry = await page.locator('svg.map').evaluate((map) => {
    const land = Array.from(map.querySelectorAll<SVGPathElement>('.feature:not(.gone) > .land'));
    const dry = (p: DOMPoint) => land.some((path) => path.isPointInFill(p));
    const paths = Array.from(map.querySelectorAll<SVGPathElement>('.guided-route-line'));
    const coastFailures = paths.flatMap((path, index) => {
      const steps = Math.ceil(path.getTotalLength() * 2);
      return Array.from({ length: steps + 1 }, (_, i) =>
        path.getPointAtLength((path.getTotalLength() * i) / steps),
      )
        .filter((p) => !dry(p))
        .map((p) => ({ index, x: p.x, y: p.y }));
    });
    const river = map.querySelector<SVGPathElement>('[data-river="sirion"]')!;
    const ford = new DOMPoint(27.64, 407.96);
    return {
      coastFailures,
      bankDry: dry(new DOMPoint(-149, 402)),
      lakeWet: !dry(new DOMPoint(-149, 419)),
      fordWet: river.isPointInFill(ford) || river.isPointInStroke(ford),
      firthWet: !dry(new DOMPoint(-375, 323)),
    };
  });
  expect(geometry).toEqual({
    coastFailures: [],
    bankDry: true,
    lakeWet: true,
    fordWet: true,
    firthWet: true,
  });
  await page.getByRole('button', { name: 'Наступна зупинка' }).click();
  await expect(page).toHaveURL(/stop=tuor-annon/);
  expect(new URL(page.url()).searchParams.get('t')).toBe('FA-495');
  for (const stop of ['vinyamar', 'nuath', 'ivrin', 'south-road', 'brithiach']) {
    await page.getByRole('button', { name: 'Наступна зупинка' }).click();
    await expect(page).toHaveURL(new RegExp('stop=tuor-' + stop));
  }
  await page.getByRole('button', { name: 'Наступна зупинка' }).click();
  await expect(page).toHaveURL(/stop=tuor-gondolin/);
  await expect(page.locator('.guided-segment.completed')).toHaveCount(7);
  await expect(page.locator('.sheet.cinema')).toHaveCount(0);
  expect(errors).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath('tuor-gondolin-engraving.png'),
    animations: 'disabled',
  });
});

test('Tuor’s deep link displays genuine Beleriand relief on a portrait viewport', async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'tuor-journey-audit', 'FA-495&journey=tuor-gondolin&stop=tuor-vinyamar', {
    width: 390,
    height: 844,
  });
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'tuor-vinyamar',
  );
  await twoPaints(page);
  const capture = await canvas(page).screenshot({
    path: info.outputPath('tuor-vinyamar-relief.png'),
    timeout: 60000,
  });
  expect(capture.byteLength).toBeGreaterThan(10000);
  await page.screenshot({ path: info.outputPath('tuor-vinyamar-portrait.png'), timeout: 60000 });
  await page.reload();
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'tuor-vinyamar',
  );
  expect(new URL(page.url()).searchParams.get('t')).toBe('FA-495');
  expect(errors).toEqual([]);
});
