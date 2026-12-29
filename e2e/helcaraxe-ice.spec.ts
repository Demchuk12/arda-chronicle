import { expect, test } from '@playwright/test';
import { canvas, openAtlas, twoPaints } from './support/local-stage';

test('authored Helcaraxë floes have distinct snow and ice relief, not vegetation', async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ colorScheme: 'light' });
  await openAtlas(
    page,
    'helcaraxe-ice-audit',
    'YT-1497&journey=fingolfin-ice&stop=fingolfin-helcaraxe',
    { width: 1120, height: 760 },
  );
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'fingolfin-helcaraxe',
  );
  await expect(page.locator('.feature:not(.gone) > .land.ice-floe')).toHaveCount(1);
  // Same authored route/camera/viewport as the baseline evidence. Wait for
  // the genuine settled camera and sample its real canvas, not the SVG fill.
  await expect
    .poll(
      async () => {
        const group = page.locator('svg.map > g[transform]');
        const first = await group.getAttribute('transform');
        await twoPaints(page);
        const second = await group.getAttribute('transform');
        return first === second && !!first;
      },
      { timeout: 15000 },
    )
    .toBe(true);
  const points = [
    [-390, 48],
    [-320, 48], // interior of second floe, away from the golden route pin
    [-290, 3],
    [-358, 29],
  ];
  const samples = async () => {
    const png = await canvas(page).screenshot({ animations: 'disabled', timeout: 60000 });
    const positions = await page.locator('svg.map > g[transform]').evaluate((group, points) => {
      const m = (group as SVGGraphicsElement).getScreenCTM()!;
      const c = document.querySelector('.sheet canvas')!.getBoundingClientRect();
      return points.map(([x, y]) => {
        const p = new DOMPoint(x, y).matrixTransform(m);
        return { x: p.x - c.left, y: p.y - c.top };
      });
    }, points);
    return page.evaluate(
      async ({ encoded, positions }) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + encoded;
        await image.decode();
        const surface = document.querySelector('.sheet canvas')!.getBoundingClientRect();
        const c = document.createElement('canvas');
        c.width = image.naturalWidth;
        c.height = image.naturalHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(image, 0, 0);
        return positions.map(({ x, y }) => {
          const px = Math.round((x * c.width) / surface.width),
            py = Math.round((y * c.height) / surface.height),
            r = 2;
          if (px < r || py < r || px >= c.width - r || py >= c.height - r)
            throw Error('Ice sample outside actual camera');
          const pixels = ctx.getImageData(px - r, py - r, 2 * r + 1, 2 * r + 1).data;
          const rgb = [0, 0, 0];
          for (let i = 0; i < pixels.length; i += 4)
            for (let channel = 0; channel < 3; channel++) rgb[channel] += pixels[i + channel];
          return rgb.map((x) => x / (pixels.length / 4));
        });
      },
      { encoded: png.toString('base64'), positions },
    );
  };
  const mean = (rgb: number[]) => rgb.reduce((a, b) => a + b, 0) / 3;
  let colours: number[][] = [];
  await expect
    .poll(
      async () => {
        colours = await samples();
        return colours
          .slice(0, 3)
          .every((rgb) => rgb[2] >= rgb[0] && mean(rgb) > 100 && mean(rgb) > mean(colours[3]) + 35);
      },
      { timeout: 30000 },
    )
    .toBe(true);
  await canvas(page).screenshot({
    path: info.outputPath('helcaraxe-ice-canvas.png'),
    timeout: 60000,
  });
  await page.screenshot({ path: info.outputPath('helcaraxe-ice-context.png'), timeout: 60000 });
  await info.attach('ice-samples', {
    body: JSON.stringify({ points, colours }),
    contentType: 'application/json',
  });
  expect(errors).toEqual([]);
});

test('engraving uses the ice fill only for the same historical coast mask', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/?t=YT-1497&journey=fingolfin-ice&stop=fingolfin-helcaraxe');
  const ice = page.locator('.feature:not(.gone) > .land.ice-floe');
  await expect(ice).toHaveCount(1);
  expect(await ice.evaluate((el) => getComputedStyle(el).fill)).not.toBe(
    await page
      .locator('.feature:not(.gone) > .land:not(.ice-floe)')
      .first()
      .evaluate((el) => getComputedStyle(el).fill),
  );
  await page.goto('/?t=FA-588');
  await expect(ice).toHaveCount(0);
});
