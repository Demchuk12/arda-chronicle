import { expect, test } from '@playwright/test';

test.use({ hasTouch: true });

for (const [width, height, camera, touch] of [
  [1280, 800, '1330,930,800,0,0', false],
  [390, 844, '980,900,500,0,0', true],
] as const) {
  test(`dense Rohan markers select their own geographic point at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
      } as typeof original;
    });
    // Several of these real places are closer together than their circular
    // touch targets. Exact visible centers used to select a later SVG sibling.
    for (const slug of ['edoras', 'dunharrow', 'harrowdale', 'upbourn', 'irensaga']) {
      await page.goto('/?t=TA-3019&cam=' + camera);
      const marker = page.locator(`.place[data-place-slug="${slug}"]:not(.gone)`);
      const dot = marker.locator('.dot');
      await expect(dot).toBeVisible();
      await expect
        .poll(async () => (await marker.locator('.hit').boundingBox())?.width ?? 0)
        .toBeGreaterThan(30);
      const box = (await dot.boundingBox())!;
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(page).toHaveURL(new RegExp('place=' + slug + '(?:&|$)'));
    }
    // Keyboard selection remains direct and independent of pointer overlap.
    await page.goto('/?t=TA-3019&cam=' + camera);
    const keyboard = page.locator('.place[data-place-slug="underharrow"]');
    await keyboard.press('Enter');
    await expect(page).toHaveURL(/place=underharrow/);
  });
}
