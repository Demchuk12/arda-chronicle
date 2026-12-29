import { expect, test } from '@playwright/test';

test('the source schematic distinguishes enclosed Ringil from connected seas in the actual article', async ({
  page,
}) => {
  await page.goto('/mistsia/sea-of-ringil?t=YT-1089');
  const section = page.getByRole('region', { name: 'Як відокремилася Темна Земля' });
  await expect(section).toBeVisible();
  const svg = section.getByRole('img');
  await expect(svg).toHaveAttribute('data-topology', 'inland');
  const at = (x: number, y: number) =>
    svg.evaluate(
      (node, point) =>
        [...node.querySelectorAll<SVGPathElement>('[data-land]')].some((shape) =>
          shape.isPointInFill(new DOMPoint(point[0], point[1])),
        ),
      [x, y],
    );
  // Both flanks of an inland lake are still land.
  expect(await at(210, 250)).toBe(true);
  expect(await at(510, 205)).toBe(true);
  expect(await at(360, 220)).toBe(false);

  const after = section.getByRole('button', { name: /Після Війни Сил/ });
  await after.focus();
  await page.keyboard.press('Enter');
  await expect(after).toHaveAttribute('aria-pressed', 'true');
  await expect(svg).toHaveAttribute('data-topology', 'connected');
  // The same flanks now form a water passage, while the north and south land remain.
  expect(await at(210, 250)).toBe(false);
  expect(await at(510, 205)).toBe(false);
  expect(await at(350, 116)).toBe(true);
  expect(await at(365, 308)).toBe(true);
  await expect(section.locator('figcaption')).toContainText('Два відокремлені');
  await expect(section.locator('.schema-source')).toContainText('Межа 1099 року умовна');

  await page.goto('/mistsia/dark-land?t=YT-1099');
  const dark = page.getByRole('region', { name: 'Як відокремилася Темна Земля' });
  await expect(dark.getByRole('img')).toHaveAttribute('data-topology', 'connected');
  await expect(dark.locator('.schema-warning')).toContainText('невідомо');
  await page.goto('/mistsia/lands-of-sun?t=SA-3320');
  await expect(page.locator('ac-outer-world-schema .schema-warning')).toContainText('невідома');
});

test('the source schematic remains usable on a narrow screen and independent of the atlas terrain', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia/dark-land?t=YT-1100');
  const schema = page.locator('ac-outer-world-schema');
  await expect(schema).toBeVisible();
  const svg = schema.getByRole('img');
  await expect(svg).toHaveAttribute('data-topology', 'connected');
  expect(await svg.evaluate((el) => el.getBoundingClientRect().right <= innerWidth)).toBe(true);
  await schema.getByRole('button', { name: /До Війни Сил/ }).click();
  await expect(svg).toHaveAttribute('data-topology', 'inland');
  await expect(page).toHaveURL(/t=YT-1100/);
  await expect(page.locator('canvas[data-cinematic-stage]')).toHaveCount(0);
});
