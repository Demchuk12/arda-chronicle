import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
});

test('event timeline opens the narrated episode rather than a same-place episode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/epokhy/third-age');
  const attack = page.locator('#event-smaug-esgaroth');
  await expect(attack).toContainText('сам Більбо був біля Еребору');
  await attack
    .getByRole('link', { name: /Подорож на карті: Подорож Більбо · Скарб і дракон/ })
    .click();
  await expect(page).toHaveURL(/journey=bilbo/);
  await expect(page).toHaveURL(/stop=bilbo-erebor/);
  await expect(page).toHaveURL(/t=TA-2941/);
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'bilbo-erebor',
  );
  await page
    .locator('.related-events')
    .getByRole('link', { name: /У хроніці:.*Смоґ/ })
    .click();
  await expect(page).toHaveURL(/\/epokhy\/third-age#event-smaug-esgaroth$/);
  await expect(attack).toBeFocused();
  await expect(attack.getByRole('heading')).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/journey=bilbo/);
  await expect(page).toHaveURL(/stop=bilbo-erebor/);
  await expect(page).toHaveURL(/t=TA-2941/);
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'bilbo-erebor',
  );
  await page.goto('/epokhy/years-of-the-trees');
  const k = page.locator('#event-kinslaying .event-journeys');
  await expect(k.getByRole('link')).toHaveCount(2);
  await k.getByRole('link', { name: /Фінґолфін через Гелкараксе/ }).click();
  await expect(page).toHaveURL(/stop=fingolfin-alqualonde/);
  await expect(page).toHaveURL(/t=YT-1495/);
  const row = page.locator('#event-kinslaying');
  await page.locator('.related-events a').click();
  await expect(page).toHaveURL(/\/epokhy\/years-of-the-trees#event-kinslaying$/);
  await expect(row).toBeFocused();
  await expect(row.getByRole('heading')).toBeInViewport();
  await k.getByRole('link', { name: /Феанор/ }).click();
  await expect(page).toHaveURL(/stop=feanor-alqualonde/);
  await page.locator('.related-events a').click();
  await expect(row).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/stop=feanor-alqualonde/);
  await expect(page).toHaveURL(/t=YT-1495/);
});

test('battle article and related journey episode link back to each other', async ({ page }) => {
  await page.goto('/bytvy/five-armies');
  const r = page.getByRole('region', { name: 'Історичні подорожі' });
  await expect(r).toContainText('Воронячого пагорба');
  await r.getByRole('link', { name: /Подорож на карті: Подорож Більбо/ }).click();
  await expect(page).toHaveURL(/stop=bilbo-ravenhill/);
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'bilbo-ravenhill',
  );
  await page
    .locator('.related-battles')
    .getByRole('link', { name: /Схема битви/ })
    .click();
  await expect(page).toHaveURL(/\/bytvy\/five-armies/);
  await expect(r).toBeVisible();
  await page.goto('/bytvy/morannon');
  await expect(page.getByRole('region', { name: 'Історичні подорожі' })).toHaveCount(0);
});

test('journey place links carry the visit year and return to the exact stop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const placeLink = page.locator('.stop-place-link');
  for (const [slug, year] of [
    ['bilbo-rivendell', 2941],
    ['bilbo-return-rivendell', 2942],
  ]) {
    await page.goto('/?journey=bilbo&stop=' + slug + '&t=TA-' + year);
    await expect(placeLink).toHaveAttribute('href', '/mistsia/rivendell?t=TA-' + year);
    await placeLink.click();
    await expect(page).toHaveURL('/mistsia/rivendell?t=TA-' + year);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Рівендел');
    await page.goBack();
    await expect(page).toHaveURL(new RegExp('stop=' + slug));
    await expect(page).toHaveURL(new RegExp('t=TA-' + year));
    await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
      'data-guided-stop-slug',
      slug,
    );
  }

  await page.goto('/?journey=aragorn-grey-company&stop=aragorn-calembel&t=TA-3019');
  await page.locator('.incoming-leg summary').click();
  const via = page.locator('.waypoint-place-link');
  await expect(via).toHaveAttribute('href', '/mistsia/tarlangs-neck?t=TA-3019');
  await via.click();
  await expect(page).toHaveURL('/mistsia/tarlangs-neck?t=TA-3019');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Шия Тарланґа');
  await page.goBack();
  await expect(page).toHaveURL(/stop=aragorn-calembel/);
  await expect(page).toHaveURL(/t=TA-3019/);
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'aragorn-calembel',
  );
  await page.goto('/?journey=aragorn-grey-company&stop=aragorn-dunharrow&t=TA-3019');
  await page.locator('.incoming-leg summary').click();
  await expect(page.locator('[data-certainty=approximate]')).not.toHaveCount(0);
  await expect(page.locator('.waypoint-place-link')).toHaveCount(0);
});

test('journey catalog search opens exact repeated visits and named anchors at the correct year', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?journey=list&t=TA-3019');
  const catalog = page.locator('#guided-journey-panel');
  const search = catalog.getByRole('searchbox', { name: 'Знайти подорож' });
  await search.fill('Imladris');
  await expect(catalog.locator('.journey-choice')).toHaveCount(2);
  await expect(catalog.locator('.journey-hit')).toHaveCount(4);
  const secondVisit = catalog.getByRole('button', { name: /Зупинка 10: Рівендел.*2942/ });
  await secondVisit.press('Enter');
  await expect(page).toHaveURL(/journey=bilbo/);
  await expect(page).toHaveURL(/stop=bilbo-return-rivendell/);
  await expect(page).toHaveURL(/t=TA-2942/);
  await expect(page.locator('.guided-stop[aria-current="step"]')).toHaveAttribute(
    'data-guided-stop-slug',
    'bilbo-return-rivendell',
  );
  await catalog.getByRole('button', { name: 'До списку подорожей' }).click();
  await expect(search).toHaveValue('Imladris');
  await search.fill('Tarlang’s Neck');
  await catalog.getByRole('button', { name: /Проміжний орієнтир: Шия Тарланґа/ }).click();
  await expect(page).toHaveURL(/journey=aragorn-grey-company/);
  await expect(page).toHaveURL(/stop=aragorn-calembel/);
  await expect(page).toHaveURL(/t=TA-3019/);
  await catalog.getByRole('button', { name: 'До списку подорожей' }).click();
  await search.fill('Mithrandir');
  await expect(catalog.locator('.journey-hit')).toHaveCount(3);
  await search.fill('no match');
  await expect(catalog.getByRole('status')).toContainText('Нічого не знайдено');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(catalog.locator('.journey-choice')).toHaveCount(9);
});
