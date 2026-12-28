import { expect, test, type Page } from '@playwright/test';

const ids = ['arnor', 'arthedain', 'cardolan', 'rhudaur', 'angmar'];

// Realm boundaries belong to the SVG overlay, not the optional 3D terrain.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});
const shownRealms = (page: Page) =>
  page
    .locator('.realm:not(.gone)')
    .and(page.locator(ids.map((id) => `[data-realm="${id}"]`).join(', ')));

const periods = [
  {
    title: 'the united northern kingdom precedes the division of Arnor',
    cases: [
      ['SA-3319', []],
      ['SA-3320', ['arnor']],
      ['TA-860', ['arnor']],
    ],
  },
  {
    title: 'the successor kingdoms and the rise of Angmar have their own eras',
    cases: [
      ['TA-861', ['arthedain', 'cardolan', 'rhudaur']],
      ['TA-1300', ['arthedain', 'cardolan', 'rhudaur', 'angmar']],
      ['TA-1410', ['arthedain', 'angmar']],
    ],
  },
  {
    title: 'Angmar falls and the northern realm is later restored',
    cases: [
      ['TA-1975', ['angmar']],
      ['TA-1976', []],
      ['FO-1', ['arnor']],
    ],
  },
] as const;

for (const period of periods) {
  test(period.title, async ({ page }) => {
    test.setTimeout(90_000);
    const shown = shownRealms(page);
    for (const [date, expected] of period.cases) {
      await page.goto('/?t=' + date);
      await expect(page.locator('svg.map')).toBeAttached({ timeout: 30_000 });
      await expect(page.locator('[data-realm="arnor"]')).toBeAttached({ timeout: 30_000 });
      await expect
        .poll(
          () => shown.evaluateAll((paths) => paths.map((path) => path.getAttribute('data-realm'))),
          { timeout: 15_000 },
        )
        .toEqual([...expected]);
    }
  });
}

test('the successor kingdoms partition the western lands without swallowing Lindon or Imladris', async ({
  page,
}) => {
  const shown = shownRealms(page);
  await page.goto('/?t=TA-1300');
  await expect(shown).toHaveCount(4);
  const membership = await page.locator('[data-realm]').evaluateAll((paths) => {
    const points = [
      [560, 430], // Arthedain
      [640, 650], // Cardolan
      [815, 395], // Rhudaur
      [842, 523], // The Angle between Mitheithel and Bruinen also belongs to Rhudaur
      [896, 96], // Carn Dum
      [864, 444], // Imladris is not in any of these kingdoms
      [433, 511], // Grey Havens remain in Lindon
    ];
    return points.map(([x, y]) =>
      paths
        .filter(
          (path) =>
            !path.classList.contains('gone') &&
            (path as SVGGeometryElement).isPointInFill(new DOMPoint(x, y)),
        )
        .map((path) => path.getAttribute('data-realm')),
    );
  });
  expect(membership).toEqual([
    ['arthedain'],
    ['cardolan'],
    ['rhudaur'],
    ['rhudaur'],
    ['angmar'],
    [],
    [],
  ]);
});

test('Carn Dum is a linked historical location, and the division is in the chronicle', async ({
  page,
}) => {
  await page.goto('/?t=TA-1400&place=carn-dum');
  const panel = page.getByRole('complementary', { name: 'Карн-Дум' });
  await expect(panel.getByRole('heading', { name: 'Карн-Дум' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Карн-Дум' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // At close zoom the place marker replaces the label instead of duplicating it.
  await expect(page.locator('text.label').filter({ hasText: /^\s*Карн-Дум\s*$/ })).toHaveClass(
    /gone/,
  );
  await panel.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page).toHaveURL(/mistsia\/carn-dum/);
  await expect(page.getByRole('heading', { name: 'Карн-Дум' })).toBeVisible();
  await expect(page.locator('.ac-note')).toContainText('приблизне місце');
  await page.getByRole('link', { name: 'Анґмара', exact: true }).click();
  await expect(page).toHaveURL(/mistsia\/angmar/);
  await expect(page.getByRole('heading', { name: 'Анґмар' })).toBeVisible();

  await page.goto('/epokhy/third-age');
  await expect(page.locator('.timeline-entry').filter({ hasText: 'Поділ Арнору' })).toContainText(
    '861',
  );
  await expect(
    page.locator('.timeline-entry').filter({ hasText: 'Падіння Амон-Сула' }),
  ).toContainText('1409');
});
