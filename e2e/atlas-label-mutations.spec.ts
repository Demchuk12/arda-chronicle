import { expect, test } from '@playwright/test';

for (const width of [1280, 390]) {
  test(`panning preserves stable label placements without redundant writes at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.addInitScript(() => {
      const old = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(old, this, [type, ...args]);
      } as typeof old;
    });
    await page.goto('/?t=TA-3019&cam=1330,930,800,0,0');
    const layer = page.locator('svg.map > g[transform]').first();
    await expect(layer).toBeVisible();
    // Wait for label layout, including font arrival, before measuring the pan.
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(async () => layer.locator('text[transform]').count()).toBeGreaterThan(50);
    await page.evaluate(() => {
      const metrics = { total: 0, redundant: 0, boxes: 0 };
      Object.assign(window, { __labels: metrics });
      const write = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (name, value) {
        if (this instanceof SVGTextElement && name === 'transform') {
          metrics.total++;
          if (this.getAttribute(name) === value) metrics.redundant++;
        }
        return write.call(this, name, value);
      };
      const bbox = SVGGraphicsElement.prototype.getBBox;
      SVGGraphicsElement.prototype.getBBox = function () {
        if (this instanceof SVGTextElement) metrics.boxes++;
        return bbox.call(this);
      };
    });
    const initial = await layer.getAttribute('transform');
    const x = width === 390 ? 190 : 740;
    const y = width === 390 ? 480 : 500;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let step = 1; step <= 24; step++) {
      await page.mouse.move(x + step * 2, y + step);
    }
    await page.mouse.up();
    await expect(layer).not.toHaveAttribute('transform', initial!);
    const metrics = await page.evaluate(() => {
      return (
        window as unknown as { __labels: { total: number; redundant: number; boxes: number } }
      ).__labels;
    });
    // Actual collision/layout work still happens, but unchanged labels aren't
    // mutated even though hundreds are considered per pan frame.
    expect(metrics.boxes).toBeGreaterThan(100);
    expect(metrics.redundant).toBe(0);
    expect(metrics.total).toBeLessThan(metrics.boxes);
    const place = page.locator('.place[data-place-slug="osgiliath"]');
    await expect(place).toHaveCount(1);
  });
}
