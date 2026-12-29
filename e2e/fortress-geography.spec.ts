import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('Helm’s Deep has an actual mapped approach, stream, and pre-Fourth-Age caves', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019&place=helms-dike');
  const panel = page.getByRole('complementary', { name: 'Гельмів вал' });
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('svg.map [data-road="deeping-road"]')).toBeAttached();
  await expect(page.locator('svg.map [data-river="deeping-stream"]')).toBeAttached();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/helms-dike/);
  await page.getByRole('link', { name: 'Горнбурга', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/helms-deep/);
  await page.getByRole('link', { name: 'Сяючі печери', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/aglarond/);
  await page.goto('/?t=TA-3019&place=aglarond');
  await expect(page.getByRole('button', { name: 'Сяючі печери', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.goto('/?t=TA-2509');
  await expect(page.locator('svg.map [data-road="deeping-road"]')).toHaveCount(0);
});

test('Erebor Front Gate is the river source and its secret door is a separate linked site', async ({
  page,
}) => {
  await page.goto('/?t=TA-2941&place=erebor-front-gate');
  const panel = page.getByRole('complementary', { name: 'Головна брама Еребору' });
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('svg.map [data-road="ravenhill-road"]')).toBeAttached();
  const joined = await page.locator('svg.map').evaluate((svg) => {
    const road = svg.querySelector<SVGPathElement>('[data-road="erebor-road"]')!;
    const p = road.getPointAtLength(0);
    const stream = svg.querySelector<SVGPathElement>('[data-river="running-river"]')!;
    // The SVG channel is drawn as a finite-width fill; check actual contact
    // just down from the first spring edge.
    for (let x = p.x - 0.6; x <= p.x + 0.6; x += 0.15)
      for (let y = p.y - 0.6; y <= p.y + 0.6; y += 0.15)
        if (stream.isPointInFill(new DOMPoint(x, y))) return true;
    return false;
  });
  expect(joined).toBe(true);
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/erebor-front-gate/);
  await page.getByRole('link', { name: 'потаємний вхід', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/erebor-secret-door/);
  await expect(page.locator('.ac-note')).toContainText('підземний прохід');
});

test('Moria has separate entrances and the flooded west gate is dated conservatively', async ({
  page,
}) => {
  await page.goto('/?t=TA-3019&place=doors-of-durin');
  const panel = page.getByRole('complementary', { name: 'Брама Дюріна' });
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('svg.map [data-river="sirannon"]')).toBeAttached();
  await expect(page.locator('svg.map [data-road="moria-west-road"]')).toBeAttached();
  await expect(page.locator('svg.map [data-road="bridge-of-khazad-dum"]')).toHaveCount(0);
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/doors-of-durin/);
  await page.getByRole('link', { name: 'темне озеро', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/watcher-pool/);
  await expect(page.locator('.ac-note')).toContainText('2994');
  await page.goto('/?t=TA-3019&place=great-gates-moria');
  await expect(page.getByRole('complementary', { name: 'Велика брама Морії' })).toBeVisible();
});
