import { expect, test } from '@playwright/test';

test('Gondor tributaries join visibly in the atlas as coherent basins', async ({ page }) => {
  test.setTimeout(90_000);
  // The SVG river outlines are authoritative even on a device without WebGL.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/?t=TA-3019');
  await expect(page.locator('svg.map')).toBeAttached({ timeout: 30_000 });
  await expect(page.locator('[data-river="serni"]')).toBeAttached({ timeout: 30_000 });
  await expect(page.locator('[data-river="gondor-rivers"]')).toHaveCount(0);
  const junctions = await page.locator('svg.map').evaluate((svg) => {
    const inRiver = (id: string, x: number, y: number) =>
      svg
        .querySelector<SVGPathElement>('[data-river="' + id + '"]')
        ?.isPointInFill(new DOMPoint(x, y));
    // The rounded polygon end cap may place the mathematical junction on an
    // edge. Require actual shared water within a fraction of a map unit.
    const near = (x: number, y: number, contains: (px: number, py: number) => boolean) => {
      for (let dx = -0.6; dx <= 0.6; dx += 0.2)
        for (let dy = -0.6; dy <= 0.6; dy += 0.2)
          if (Math.hypot(dx, dy) <= 0.65 && contains(x + dx, y + dy)) return true;
      return false;
    };
    const connected = (a: string, b: string, x: number, y: number) =>
      near(x, y, (px, py) => !!inRiver(a, px, py) && !!inRiver(b, px, py));
    return [
      connected('ciril', 'ringlo', 1036, 1100),
      connected('ringlo', 'morthond', 1016, 1151),
      connected('gilrain', 'serni', 1132, 1188),
      connected('celos', 'sirith', 1180, 1045),
      connected('sirith', 'anduin', 1219, 1163),
      connected('erui', 'anduin', 1251, 1095),
      // These now have different outlets; they must not join the Anduin.
      near(1104, 1279, (x, y) => !!inRiver('serni', x, y) && !inRiver('anduin', x, y)),
      near(1005, 1169, (x, y) => !!inRiver('morthond', x, y) && !inRiver('anduin', x, y)),
    ];
  });
  expect(junctions).toEqual(Array(8).fill(true));

  for (const text of [
    'Мортонд',
    'Рінґло',
    'Кіріл',
    'Ґільраїн',
    'Серні',
    'Келос',
    'Сіріт',
    'Еруї',
    'Лефнуї',
  ]) {
    await expect(
      page.locator('svg text.label').filter({ hasText: new RegExp('^\\s*' + text + '\\s*$') }),
    ).toHaveCount(1);
  }
});

test('historical havens and the road crossings open linked place pages', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/?t=TA-3019&place=linhir');
  const panel = page.getByRole('complementary', { name: 'Лінгір' });
  await expect(panel.getByRole('heading', { name: 'Лінгір' })).toBeVisible({ timeout: 30_000 });
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/linhir/);
  await page.getByRole('link', { name: 'Пеларґіра', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/pelargir/);
  await expect(page.getByRole('heading', { name: 'Пеларґір' })).toBeVisible();
  await page.getByRole('link', { name: 'Ереху', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/erech/);

  await page.goto('/?t=TA-1981&place=edhellond');
  await expect(page.getByRole('button', { name: 'Еделлонд' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('text.label').filter({ hasText: /^\s*Еделлонд\s*$/ })).toHaveClass(
    /gone/,
  );
  await page.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/edhellond/);
  await expect(page.locator('.ac-note')).toContainText('історичне місце');
});

test('southern valley names are searchable and their date ranges clearly marked as reconstruction', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=SA-3319');
  const search = page.getByRole('combobox', { name: 'Пошук місця' });
  await search.fill("Tarlang's Neck");
  await page.getByRole('option', { name: /Шия Тарланґа/ }).click();
  await expect(page).toHaveURL(/t=SA-3320/);
  await expect(page).toHaveURL(/place=tarlangs-neck/);
  const panel = page.getByRole('complementary', { name: 'Шия Тарланґа' });
  await expect(panel).toBeVisible();
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/tarlangs-neck/);
  await expect(page.getByText('Період реконструкції', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Ламедону', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/lamedon/);
  await expect(page.getByRole('heading', { name: 'Ламедон', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'долини Мортонду', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/blackroot-vale/);
  await expect(page.getByRole('heading', { name: 'Долина Мортонду', exact: true })).toBeVisible();
});
