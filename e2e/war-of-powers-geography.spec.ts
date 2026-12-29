import { expect, test, type Page } from '@playwright/test';
import { audit, canvas, openAtlas, restore, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

const BEFORE = 'YT-1098';
const AFTER = 'YT-1099';
const RINGIL = 'sea-of-ringil';
const POINTS = [
  [1100, 1590], // north land connection before the war
  [1150, 2200], // south land connection before the war
  [1140, 1920], // the inland Ringil basin remains water
] as const;
const BEFORE_FILL = [true, true, false];
const AFTER_FILL = [false, false, false];

const layer = (page: Page) => page.locator('svg.map > g');
const sheet = (page: Page) => page.locator('.sheet:has(> svg.map)');
const slider = (page: Page) => page.getByRole('slider', { name: 'Лік років' });

async function dateJump(page: Page, year: number) {
  await page.getByRole('button', { name: /· Рік$/ }).click();
  await expect(page.getByRole('combobox', { name: 'Епоха' })).toHaveValue('YT');
  await page.getByLabel('Рік', { exact: true }).fill(String(year));
  await page.getByRole('button', { name: 'Перейти', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('t=YT-' + year + '(?:&|$)'));
}

/** Probe the actual date-selected SVG land mask, not imported shape data or labels.
 * Relief mode hides the SVG land paths via display:none, so its DOM geometry
 * is probed with the same even-odd fill rule in a 2D path instead. The relief
 * itself is independently checked using actual composited screen pixels. */
async function visibleLand(page: Page) {
  return page.locator('svg.map').evaluate((svg, points) => {
    const paths = [...svg.querySelectorAll<SVGPathElement>('.feature:not(.gone) > path.land')];
    const ctx = document.createElement('canvas').getContext('2d')!;
    return points.map(([x, y]) =>
      paths.some((path) =>
        getComputedStyle(path).display === 'none'
          ? ctx.isPointInPath(new Path2D(path.getAttribute('d')!), x, y, 'evenodd')
          : path.isPointInFill(new DOMPoint(x, y)),
      ),
    );
  }, POINTS);
}

async function focusRingil(page: Page) {
  // Ringil is not always an ordinary map label; its deep link gives both
  // endpoints the same genuine camera. Removing the panel preserves that pan.
  await expect(page.getByRole('complementary', { name: 'Море Рінґіль' })).toBeVisible();
  await page.getByRole('button', { name: 'Закрити панель місця' }).click();
  await expect(page).not.toHaveURL(/place=/);
  await twoPaints(page);
}

async function pointPositions(page: Page) {
  return layer(page).evaluate((group, points) => {
    const matrix = group.getScreenCTM()!;
    const canvas = document.querySelector('.sheet canvas')!.getBoundingClientRect();
    return points.map(([x, y]) => {
      const point = new DOMPoint(x, y).matrixTransform(matrix);
      return { x: point.x - canvas.left, y: point.y - canvas.top };
    });
  }, POINTS);
}

/** Sample actual composited screenshot pixels, averaged over a small area
 * to ignore flecks of engraved texture, animated water, and antialiasing. */
async function sampleRelief(page: Page, png: Buffer) {
  const positions = await pointPositions(page);
  return page.evaluate(
    async ({ encoded, positions }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + encoded;
      await image.decode();
      const source = document.querySelector('.sheet canvas')!.getBoundingClientRect();
      const target = document.createElement('canvas');
      target.width = image.naturalWidth;
      target.height = image.naturalHeight;
      const ctx = target.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0);
      return positions.map(({ x, y }) => {
        const px = Math.round((x * target.width) / source.width);
        const py = Math.round((y * target.height) / source.height);
        const radius = 3;
        if (
          px < radius ||
          py < radius ||
          px >= target.width - radius ||
          py >= target.height - radius
        ) {
          throw new Error('A Ringil sample is outside the actual camera.');
        }
        const data = ctx.getImageData(
          px - radius,
          py - radius,
          2 * radius + 1,
          2 * radius + 1,
        ).data;
        let r = 0,
          g = 0,
          b = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        return {
          x,
          y,
          r: r / (data.length / 4),
          g: g / (data.length / 4),
          b: b / (data.length / 4),
        };
      });
    },
    { encoded: png.toString('base64'), positions },
  );
}

function waterBlue(sample: { r: number; g: number; b: number }) {
  return sample.b - (sample.r + sample.g) / 2;
}

test('engraved atlas really encloses Ringil before 1099 and opens both flanks afterward; exact-date Back and Forward restore it', async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/mistsia/sea-of-ringil?t=YT-1089');
  const sourceLink = page.getByRole('link', { name: 'Карта до Війни Сил · РД 1089' });
  await expect(sourceLink).toHaveAttribute('href', /t=YT-1089.*place=sea-of-ringil/);
  await sourceLink.click();
  await expect(page).toHaveURL(/t=YT-1089.*place=sea-of-ringil/);
  await focusRingil(page);
  await expect.poll(() => visibleLand(page)).toEqual(BEFORE_FILL);
  await dateJump(page, 1098);
  await expect.poll(() => visibleLand(page)).toEqual(BEFORE_FILL);
  const camera = await layer(page).getAttribute('transform');
  const before = info.outputPath('engraving-before.png');
  await sheet(page).screenshot({ path: before, animations: 'disabled' });
  await info.attach('engraving-before', { path: before, contentType: 'image/png' });

  await dateJump(page, 1099);
  await expect.poll(() => visibleLand(page)).toEqual(AFTER_FILL);
  await expect(layer(page)).toHaveAttribute('transform', camera!);
  await expect(scene(page)).toHaveCount(0);
  const after = info.outputPath('engraving-after.png');
  await sheet(page).screenshot({ path: after, animations: 'disabled' });
  await info.attach('engraving-after', { path: after, contentType: 'image/png' });

  await page.goBack();
  await expect(page).toHaveURL(/t=YT-1098(?:&|$)/);
  await expect.poll(() => visibleLand(page)).toEqual(BEFORE_FILL);
  await expect(layer(page)).toHaveAttribute('transform', camera!);
  await page.goForward();
  await expect(page).toHaveURL(/t=YT-1099(?:&|$)/);
  await expect.poll(() => visibleLand(page)).toEqual(AFTER_FILL);
  await expect(layer(page)).toHaveAttribute('transform', camera!);

  await page.goto('/mistsia/sea-of-ringil?t=YT-1089');
  const schema = page.getByRole('region', { name: 'Як відокремилася Темна Земля' });
  await schema.getByRole('button', { name: /Після Війни Сил/ }).click();
  const postLink = schema.getByRole('link', { name: 'Карта після Війни Сил · РД 1099' });
  await expect(postLink).toHaveAttribute('href', /t=YT-1099.*place=sea-of-ringil/);
  await postLink.click();
  await expect(page).toHaveURL(/t=YT-1099.*place=sea-of-ringil/);
  await expect.poll(() => visibleLand(page)).toEqual(AFTER_FILL);
});

test('actual relief changes both Ringil flanks from solid land to sea on the annual timeline, without a fictitious cinematic', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'war-of-powers', BEFORE + '&place=' + RINGIL, { width: 1280, height: 800 });
  await focusRingil(page);
  const original = (await canvas(page).elementHandle())!;
  const initial = await audit(page);
  await expect.poll(() => visibleLand(page)).toEqual(BEFORE_FILL);
  const camera = await layer(page).getAttribute('transform');
  const beforePath = info.outputPath('relief-before.png');
  const beforeImage = await canvas(page).screenshot({
    path: beforePath,
    animations: 'disabled',
    timeout: 60_000,
  });
  const before = await sampleRelief(page, beforeImage);
  // In the actual relief the central enclosed basin is bluer than both land flanks.
  expect(waterBlue(before[2]) - waterBlue(before[0])).toBeGreaterThan(8);
  expect(waterBlue(before[2]) - waterBlue(before[1])).toBeGreaterThan(8);

  // Years of the Trees occupy 14% of the 20,000-step annual ruler.
  const range = await slider(page).evaluate((input: HTMLInputElement) => ({
    value: Number(input.value),
    max: Number(input.max),
  }));
  const boundary = Math.ceil(range.max * (0.08 + (0.14 * 1098) / 1500));
  expect(boundary - range.value).toBeGreaterThan(0);
  expect(boundary - range.value).toBeLessThanOrEqual(4);
  for (let n = range.value; n < boundary; n++) await slider(page).press('ArrowRight');
  await expect(page).toHaveURL(/t=YT-1099(?:&|$)/);
  await restore(page, AFTER, 90_000);
  await expect.poll(() => visibleLand(page)).toEqual(AFTER_FILL);
  await expect(layer(page)).toHaveAttribute('transform', camera!);

  // Wait until the newly prepared terrain is genuinely painted, not just a
  // changed date label. The screenshot is from the same world transform.
  let after = before;
  await expect
    .poll(
      async () => {
        after = await sampleRelief(
          page,
          await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 }),
        );
        return Math.min(
          waterBlue(after[0]) - waterBlue(before[0]),
          waterBlue(after[1]) - waterBlue(before[1]),
        );
      },
      { timeout: 90_000 },
    )
    .toBeGreaterThan(8);
  const afterPath = info.outputPath('relief-after.png');
  const afterImage = await canvas(page).screenshot({
    path: afterPath,
    animations: 'disabled',
    timeout: 60_000,
  });
  after = await sampleRelief(page, afterImage);
  for (let i = 0; i < POINTS.length; i++) {
    expect(after[i].x).toBeCloseTo(before[i].x, 2);
    expect(after[i].y).toBeCloseTo(before[i].y, 2);
  }
  expect(waterBlue(after[0])).toBeGreaterThan(waterBlue(before[0]) + 8);
  expect(waterBlue(after[1])).toBeGreaterThan(waterBlue(before[1]) + 8);
  await info.attach('relief-before', { path: beforePath, contentType: 'image/png' });
  await info.attach('relief-after', { path: afterPath, contentType: 'image/png' });
  await info.attach('ringil-sampled-colours', {
    body: JSON.stringify({ points: POINTS, before, after }, null, 2),
    contentType: 'application/json',
  });

  await slider(page).press('ArrowLeft');
  await expect(page).toHaveURL(/t=YT-1098(?:&|$)/);
  await restore(page, BEFORE, 90_000);
  await expect.poll(() => visibleLand(page)).toEqual(BEFORE_FILL);
  await expect
    .poll(
      async () => {
        const again = await sampleRelief(
          page,
          await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 }),
        );
        return Math.min(
          waterBlue(again[2]) - waterBlue(again[0]),
          waterBlue(again[2]) - waterBlue(again[1]),
        );
      },
      { timeout: 90_000 },
    )
    .toBeGreaterThan(8);
  expect(await original.evaluate((el) => el === document.querySelector('.sheet canvas'))).toBe(
    true,
  );
  const final = await audit(page);
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(final.markers).toEqual([]);
  expect(final.localFrames).toEqual([]);
  expect(errors).toEqual([]);
});

test('the Ringil split does not replace the established Lamps and Two Trees historical chapters', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'war-of-powers', 'YL-900');
  await page.getByRole('button', { name: 'Дерева', exact: true }).click();
  await expect(scene(page).getByText('Падіння Світильників', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'YT-1', 90_000);
  await expect.poll(() => visibleLand(page)).toEqual(BEFORE_FILL);

  // Direct ordinary date selection, followed by an era transition. The
  // existing cinematic is still the death of the Trees, not a second
  // artificial War of Powers event.
  await dateJump(page, 1099);
  await restore(page, AFTER, 90_000);
  await expect.poll(() => visibleLand(page)).toEqual(AFTER_FILL);
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await expect(scene(page).getByText('Згасання Двох Дерев', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'FA-472', 90_000);
  await expect.poll(() => visibleLand(page)).toEqual(AFTER_FILL);
  expect(errors).toEqual([]);
});
