import { expect, test } from '@playwright/test';

test('Ithilien atlas paths share real junctions and the two new stops are navigable', async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=TA-3019&journey=frodo-sam&stop=frodo-henneth-annun');
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'frodo-henneth-annun',
  );
  await expect(page.locator('.guided-stop')).toHaveCount(24);
  const result = await page.locator('svg.map').evaluate((svg) => {
    const has = (kind: 'road' | 'river', id: string, x: number, y: number) => {
      const path = svg.querySelector<SVGPathElement>(`[data-${kind}="${id}"]`)!;
      const point = new DOMPoint(x, y);
      return path.isPointInFill(point) || path.isPointInStroke(point);
    };
    return {
      confluence: has('river', 'morgulduin', 1288, 968) && has('river', 'anduin', 1288, 968),
      cross: ['gondor-road', 'harad-road', 'ithilien-north-road'].every((id) =>
        has('road', id, 1335, 945),
      ),
      bridge: has('river', 'morgulduin', 1364, 951) && has('road', 'gondor-road', 1364, 951),
      refuge: has('river', 'henneth-stream', 1327, 872),
    };
  });
  expect(result).toEqual({ confluence: true, cross: true, bridge: true, refuge: true });
  await page.getByRole('button', { name: 'Наступна зупинка' }).click();
  await expect(page).toHaveURL(/stop=frodo-ithilien-crossroads/);
  await page.getByRole('button', { name: 'Наступна зупинка' }).click();
  await expect(page).toHaveURL(/stop=frodo-morgul/);
  await page.goto('/mistsia/ithilien-crossroads?t=TA-3019');
  await expect(
    page.getByRole('heading', { name: 'Перехрестя Ітілієну', exact: true }),
  ).toBeVisible();
  await page.goto('/mistsia/henneth-annun?t=TA-3019');
  await expect(page.getByRole('heading', { name: 'Геннет-Аннун', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Перехрестя', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Перехрестя Ітілієну', exact: true }),
  ).toBeVisible();
});
