import { expect, test, type Page } from '@playwright/test';
import { audit, canvas, openAtlas, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

const launch = (p: Page) => p.getByRole('button', { name: 'Історичні подорожі', exact: true });
const panel = (p: Page) => p.locator('#guided-journey-panel aside');
const marker = (p: Page) => p.locator('.guided-stop[aria-current="step"]');
const layer = (p: Page) => p.locator('svg.map > g[transform]');
const next = (p: Page) => panel(p).getByRole('button', { name: 'Наступна зупинка' });
const prev = (p: Page) => panel(p).getByRole('button', { name: 'Попередня зупинка' });
const play = (p: Page) => panel(p).getByRole('button', { name: 'Відтворити подорож', exact: true });
const pause = (p: Page) =>
  panel(p).getByRole('button', { name: 'Призупинити подорож', exact: true });
const close = (p: Page) => panel(p).getByRole('button', { name: 'Закрити подорожі' });
const itinerary = (p: Page) => panel(p).locator('details.itinerary');

async function selected(
  page: Page,
  route: string,
  stop: string,
  date: string,
  index: number,
  count: number,
) {
  await expect
    .poll(() => {
      const url = new URL(page.url());
      return [
        url.searchParams.get('journey'),
        url.searchParams.get('stop'),
        url.searchParams.get('t'),
        url.searchParams.get('place'),
        url.searchParams.get('view'),
      ];
    })
    .toEqual([route, stop, date, null, null]);
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator('.counter')).toContainText(
    'Зупинка ' + (index + 1) + ' з ' + count,
  );
  await expect(panel(page).locator('.sources li').first()).toBeVisible();
  await expect(marker(page)).toHaveCount(1);
  await expect(marker(page)).toHaveAttribute('data-guided-stop-slug', stop);
  await expect(marker(page)).toHaveAttribute('data-guided-stop-index', String(index));
  await expect(marker(page)).toHaveAttribute('tabindex', '0');
  await expect(page.locator('.guided-stop')).toHaveCount(count);
  await expect(page.locator('.guided-route-line')).toHaveCount(count - 1);
  await expect(page.locator('.guided-segment.completed')).toHaveCount(index);
  await expect(itinerary(page).locator('[aria-current="step"]')).toHaveCount(1);
  await expect(itinerary(page).locator('ol button')).toHaveCount(count);
  await expect(scene(page)).toHaveCount(0);
  await expect(
    page.locator(
      'canvas[data-cinematic-stage], canvas[data-cinematic-stage-state], canvas[data-geography-phase]',
    ),
  ).toHaveCount(0);
}

async function selectItinerary(page: Page, index: number) {
  if (!(await itinerary(page).evaluate((d: HTMLDetailsElement) => d.open))) {
    await itinerary(page).locator('summary').click();
  }
  await itinerary(page).locator('ol button').nth(index).click();
}

async function capture(page: Page, name: string) {
  const path = test.info().outputPath(name + '.png');
  try {
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  } catch (error) {
    if (!String(error).includes('Unable to capture screenshot')) throw error;
    await twoPaints(page);
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  }
  await test.info().attach(name, { path, contentType: 'image/png' });
}

async function visibleMarker(page: Page) {
  // Let authored camera motion settle, then inspect the actual map hit target
  // rather than simply checking a marker that exists outside the viewport.
  await expect
    .poll(
      async () =>
        marker(page)
          .locator('.guided-hit')
          .evaluate((element) => {
            const box = element.getBoundingClientRect();
            const map = document.querySelector('svg.map')!.getBoundingClientRect();
            const overlay = document
              .querySelector('#guided-journey-panel')!
              .getBoundingClientRect();
            const x = (box.left + box.right) / 2,
              y = (box.top + box.bottom) / 2;
            return (
              box.width >= 40 &&
              box.height >= 40 &&
              x > map.left &&
              x < map.right &&
              y > map.top &&
              y < map.bottom &&
              !(x >= overlay.left && x <= overlay.right && y >= overlay.top && y <= overlay.bottom)
            );
          }),
      { timeout: 15_000 },
    )
    .toBe(true);
  await twoPaints(page);
}

async function sameRenderer(
  page: Page,
  before: Awaited<ReturnType<typeof audit>>,
  original: Awaited<ReturnType<ReturnType<typeof canvas>['elementHandle']>>,
) {
  expect(await original!.evaluate((e) => e === document.querySelector('.sheet canvas'))).toBe(true);
  const after = await audit(page);
  expect(after.contexts).toBe(before.contexts);
  expect(after.lost).toBe(before.lost);
  expect(after.markers).toEqual([]);
  await expect(page.locator('.sheet.relief')).toBeVisible();
}

async function layout(page: Page) {
  const viewport = page.viewportSize()!;
  const result = await panel(page).evaluate((root) => {
    const rect = (node: Element) => {
      const b = node.getBoundingClientRect();
      return {
        left: b.left,
        top: b.top,
        right: b.right,
        bottom: b.bottom,
        width: b.width,
        height: b.height,
      };
    };
    const controls = [...root.querySelectorAll('.head button,.playback button')].map(rect);
    const scroller = root.querySelector('.scroll-area')!;
    return {
      box: rect(root),
      controls,
      overflow: root.scrollWidth - root.clientWidth,
      scroller: rect(scroller),
      bodyOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  expect(result.box.left).toBeGreaterThanOrEqual(0);
  expect(result.box.right).toBeLessThanOrEqual(viewport.width + 1);
  expect(result.box.top).toBeGreaterThanOrEqual(0);
  expect(result.box.bottom).toBeLessThanOrEqual(viewport.height + 1);
  expect(result.overflow).toBeLessThanOrEqual(1);
  expect(result.bodyOverflow).toBeLessThanOrEqual(1);
  expect(result.scroller.height).toBeGreaterThan(0);
  for (const b of result.controls) {
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.left).toBeGreaterThanOrEqual(result.box.left);
    expect(b.right).toBeLessThanOrEqual(result.box.right + 1);
  }
}

test('Frodo route opens from atlas, follows real camera and dated route, and restores browser history', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'journey-audit', 'TA-3019&place=minas-tirith', {
    width: 1440,
    height: 900,
  });
  const before = await audit(page);
  expect(before.contexts).toBeGreaterThan(0);
  const original = await canvas(page).elementHandle();
  const initialUrl = page.url();
  await launch(page).click();
  await expect(page).toHaveURL(/journey=list/);
  await expect(panel(page).locator('.journey-choice')).toHaveCount(9);
  await panel(page)
    .getByRole('button', { name: /Шлях Фродо і Сема/ })
    .click();
  await selected(page, 'frodo-sam', 'frodo-shire', 'TA-3018', 0, 24);
  await expect(panel(page).locator('.date')).toContainText('Гобітанія');
  await expect(prev(page)).toBeDisabled();
  await visibleMarker(page);
  await layout(page);
  await capture(page, 'frodo-shire-desktop');
  // The homeward leg returns via the documented western corridor and
  // Brandywine Bridge, rather than connecting Minas Tirith directly to Bywater.
  const homeward = await page.locator('.guided-route-line').last().getAttribute('d');
  expect(homeward).toContain('L631.6 500.1');
  expect((homeward?.match(/L/g) ?? []).length).toBeGreaterThan(10);
  const firstView = await layer(page).getAttribute('transform');
  await marker(page).focus();
  await marker(page).press('ArrowRight');
  await selected(page, 'frodo-sam', 'frodo-bucklebury-ferry', 'TA-3018', 1, 24);
  await expect(marker(page)).toBeFocused();
  await selectItinerary(page, 4);
  await selected(page, 'frodo-sam', 'frodo-bombadil', 'TA-3018', 4, 24);
  await visibleMarker(page);
  await capture(page, 'frodo-bombadil-desktop');
  await selectItinerary(page, 9);
  await selected(page, 'frodo-sam', 'frodo-rivendell', 'TA-3018', 9, 24);
  await next(page).click();
  await selected(page, 'frodo-sam', 'frodo-redhorn', 'TA-3019', 10, 24);
  await expect.poll(() => layer(page).getAttribute('transform')).not.toBe(firstView);
  await visibleMarker(page);
  await capture(page, 'frodo-redhorn-desktop');
  await sameRenderer(page, before, original);
  await page.goBack();
  await expect(page).toHaveURL(initialUrl);
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator('.guided-route')).toHaveCount(0);
  await page.goForward();
  await selected(page, 'frodo-sam', 'frodo-redhorn', 'TA-3019', 10, 24);
  await expect(play(page)).toBeVisible();
  await sameRenderer(page, before, original);
  await page.reload();
  await selected(page, 'frodo-sam', 'frodo-redhorn', 'TA-3019', 10, 24);
  await expect(play(page)).toBeVisible();
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await close(page).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(launch(page)).toBeFocused();
  expect(new URL(page.url()).searchParams.get('journey')).toBeNull();
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  expect(errors).toEqual([]);
});

test('Bilbo chronology stays guided, real autoplay advances, manual pan pauses and close cancels timers', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'journey-audit', 'TA-2941&journey=bilbo&stop=bilbo-ravenhill', {
    width: 1440,
    height: 900,
  });
  const before = await audit(page),
    original = await canvas(page).elementHandle();
  await selected(page, 'bilbo', 'bilbo-ravenhill', 'TA-2941', 8, 11);
  await next(page).click();
  await selected(page, 'bilbo', 'bilbo-return-rivendell', 'TA-2942', 9, 11);
  await visibleMarker(page);
  await capture(page, 'bilbo-return');
  await prev(page).click();
  await selected(page, 'bilbo', 'bilbo-ravenhill', 'TA-2941', 8, 11);
  // Start the elapsed-time test near the beginning. On a slow software
  // renderer a screenshot or assertion at the penultimate stop could consume
  // another whole reading interval and quite correctly finish the itinerary.
  await selectItinerary(page, 0);
  await selected(page, 'bilbo', 'bilbo-shire', 'TA-2941', 0, 11);
  await play(page).click();
  await expect(pause(page)).toBeVisible();
  // This is actual elapsed reading time, not a mutated application clock.
  await expect(marker(page)).toHaveAttribute('data-guided-stop-slug', 'bilbo-rivendell', {
    timeout: 20_000,
  });
  const box = (await page.locator('svg.map').boundingBox())!;
  const startX = box.x + box.width * 0.4,
    startY = box.y + box.height * 0.5;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX - 75, startY + 40, { steps: 5 });
  await page.mouse.up();
  await expect(play(page)).toBeVisible();
  const stopped = page.url();
  await page.waitForTimeout(16500);
  await expect(page).toHaveURL(stopped);
  await selectItinerary(page, 10);
  await selected(page, 'bilbo', 'bilbo-home', 'TA-2942', 10, 11);
  await expect(next(page)).toBeDisabled();
  await panel(page).getByRole('button', { name: 'Почати подорож спочатку' }).click();
  await selected(page, 'bilbo', 'bilbo-shire', 'TA-2941', 0, 11);
  await expect(pause(page)).toBeVisible();
  await pause(page).click();
  await expect(play(page)).toBeVisible();
  await selectItinerary(page, 1);
  await selected(page, 'bilbo', 'bilbo-rivendell', 'TA-2941', 1, 11);
  await next(page).click();
  await selected(page, 'bilbo', 'bilbo-forest-gate', 'TA-2941', 2, 11);
  await play(page).click();
  await close(page).click();
  await expect(panel(page)).toHaveCount(0);
  const closed = page.url();
  await page.waitForTimeout(16500);
  await expect(page).toHaveURL(closed);
  await expect(page.locator('.guided-route')).toHaveCount(0);
  await sameRenderer(page, before, original);
  expect(errors).toEqual([]);
});

test('Great Journey deep link canonicalizes ancient date and remains usable on phone and 320px', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'journey-audit', 'TA-3019&journey=great-journey&stop=elves-cuivienen', {
    width: 390,
    height: 844,
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const before = await audit(page),
    original = await canvas(page).elementHandle();
  await selected(page, 'great-journey', 'elves-cuivienen', 'YT-1105', 0, 5);
  await expect(panel(page).locator('.date')).toContainText(/Куівіенен/i);
  await visibleMarker(page);
  await layout(page);
  await capture(page, 'elves-cuivienen-phone');
  await next(page).click();
  await selected(page, 'great-journey', 'elves-anduin', 'YT-1115', 1, 5);
  await selectItinerary(page, 4);
  await selected(page, 'great-journey', 'elves-tirion', 'YT-1140', 4, 5);
  await visibleMarker(page);
  await layout(page);
  await capture(page, 'elves-tirion-phone');
  await page.setViewportSize({ width: 320, height: 700 });
  await twoPaints(page);
  await layout(page);
  await visibleMarker(page);
  await capture(page, 'elves-tirion-320');
  const themeControl = page.locator('summary[aria-label="Стиль оформлення"]');
  await themeControl.click();
  await page.getByRole('button', { name: 'Нічний атлас', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ac-theme', 'night');
  await selected(page, 'great-journey', 'elves-tirion', 'YT-1140', 4, 5);
  await sameRenderer(page, before, original);
  await close(page).click();
  await expect(launch(page)).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-ac-theme', 'night');
  await expect(page.locator('.guided-route')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('invalid route is ignored, invalid stop canonicalizes, and keyboard escape clears guide', async ({
  page,
}) => {
  await openAtlas(page, 'journey-audit', 'TA-3019&journey=not-a-route&stop=unknown');
  await expect(panel(page)).toHaveCount(0);
  await expect(launch(page)).toBeVisible();
  await expect(page.locator('.guided-route')).toHaveCount(0);
  await page.goto('/?t=TA-3019&journey=bilbo&stop=unknown&place=minas-tirith');
  await selected(page, 'bilbo', 'bilbo-shire', 'TA-2941', 0, 11);
  await expect(play(page)).toBeVisible();
  await close(page).focus();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(launch(page)).toBeFocused();
  expect(new URL(page.url()).searchParams.get('journey')).toBeNull();
  expect(new URL(page.url()).searchParams.get('stop')).toBeNull();

  await page.goto('/postati/bilbo');
  const contextual = page.getByRole('link', { name: /Подорож на карті: Подорож Більбо/ });
  await expect(contextual).toBeVisible();
  await contextual.click();
  await selected(page, 'bilbo', 'bilbo-shire', 'TA-2941', 0, 11);
  await expect(play(page)).toBeVisible();
});

test('Beren and Lúthien follows canonical First Age stops and opens from either figure', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'journey-audit', 'TA-3019&journey=beren-luthien&stop=beren-doriath', {
    width: 390,
    height: 844,
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const before = await audit(page),
    original = await canvas(page).elementHandle();
  await selected(page, 'beren-luthien', 'beren-doriath', 'FA-464', 1, 8);
  await expect(panel(page).locator('.date')).toContainText('Доріат');
  await expect(panel(page).locator('.source-note')).toContainText('не конкретну галявину');
  await expect(page.locator('.guided-route-line').first()).toHaveAttribute(
    'd',
    'M196 309L172 364L134 474',
  );
  await visibleMarker(page);
  await layout(page);
  await selectItinerary(page, 4);
  await selected(page, 'beren-luthien', 'beren-tol-in-gaurhoth', 'FA-465', 4, 8);
  await expect(panel(page).locator('.stop-title')).toContainText('Тол-ін-Ґаурхот');
  await expect(panel(page).locator('.date')).toContainText('Тол-Сіріон');
  await expect(panel(page).locator('.sources')).toContainText('Сірі аннали');
  await visibleMarker(page);
  await selectItinerary(page, 7);
  await selected(page, 'beren-luthien', 'beren-tol-galen', 'FA-470', 7, 8);
  await expect(panel(page).locator('.date')).toContainText('Тол-Ґален');
  await expect(panel(page).locator('.source-note')).toContainText('народженням Діора');
  await expect(next(page)).toBeDisabled();
  await sameRenderer(page, before, original);
  await visibleMarker(page);
  await layout(page);
  await capture(page, 'beren-tol-galen-phone');

  for (const slug of ['luthien', 'beren']) {
    await page.goto('/postati/' + slug);
    const link = page.getByRole('link', { name: /Подорож на карті: Берен і Лутієн/ });
    await expect(link).toBeVisible();
    const target = new URL((await link.getAttribute('href'))!, page.url());
    expect(target.searchParams.get('journey')).toBe('beren-luthien');
    expect(target.searchParams.get('stop')).toBe(
      slug === 'beren' ? 'beren-aeluin' : 'beren-doriath',
    );
    expect(target.searchParams.get('t')).toBe(slug === 'beren' ? 'FA-460' : 'FA-464');
    if (slug === 'beren') await link.click();
  }
  await selected(page, 'beren-luthien', 'beren-aeluin', 'FA-460', 0, 8);
  await expect(prev(page)).toBeDisabled();
  expect(errors).toEqual([]);
});

test('Noldor ship voyage and grinding-ice passage are distinct, with the last Trees year advancing to the first Sun year without cinema', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openAtlas(page, 'noldor-exile-audit', 'YT-1497&journey=feanor-exile&stop=feanor-losgar', {
    width: 1120,
    height: 760,
  });
  const before = await audit(page),
    original = await canvas(page).elementHandle();
  await selected(page, 'feanor-exile', 'feanor-losgar', 'YT-1497', 3, 5);
  await expect(
    page.locator('.guided-stop[data-guided-stop-slug="fingolfin-helcaraxe"]'),
  ).toHaveCount(0);
  const seaPath = page.locator('.guided-segment[data-guided-segment-index="2"] .guided-route-line');
  await expect(seaPath).toHaveAttribute('d', /L-550 300/);
  await visibleMarker(page);
  // Actual coast masks at the new route anchors: dry Losgar/Lammoth/Araman,
  // Drengist water, floes present, and Mithrim camp clear of lake centre.
  const geography = await page.locator('svg.map').evaluate((map) => {
    const source = Array.from(
      map.querySelectorAll<SVGPathElement>('.feature:not(.gone) path.land'),
    );
    // Relief mode deliberately hides the SVG land shapes with display:none,
    // which makes isPointInFill false. Measure copies of the actual active
    // path data in an inert, rendered SVG without changing the map or camera.
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;left:-2000px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    const paths = source.map((path) => {
      const copy = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      copy.setAttribute('d', path.getAttribute('d')!);
      copy.setAttribute('fill-rule', path.getAttribute('fill-rule') ?? 'nonzero');
      probe.append(copy);
      return copy;
    });
    document.body.append(probe);
    const isLand = (x: number, y: number) =>
      paths.some((path) => path.isPointInFill(new DOMPoint(x, y)));
    const result = {
      araman: isLand(-800, 237),
      losgar: isLand(-421, 294),
      lammoth: isLand(-389, 255),
      drengist: isLand(-375, 323),
      ice: isLand(-333, 42),
      northMithrim: isLand(-126, 264),
      mithrimLake: isLand(-126, 274),
    };
    probe.remove();
    return result;
  });
  expect(geography).toEqual({
    araman: true,
    losgar: true,
    lammoth: true,
    drengist: false,
    ice: true,
    northMithrim: true,
    mithrimLake: false,
  });
  await capture(page, 'feanor-losgar');
  await next(page).click();
  await selected(page, 'feanor-exile', 'feanor-mithrim', 'YT-1497', 4, 5);
  await panel(page).getByRole('button', { name: 'До списку подорожей' }).click();
  await panel(page)
    .getByRole('button', { name: /Фінґолфін через Гелкараксе/ })
    .click();
  await selected(page, 'fingolfin-ice', 'fingolfin-alqualonde', 'YT-1495', 0, 5);
  await selectItinerary(page, 2);
  await selected(page, 'fingolfin-ice', 'fingolfin-helcaraxe', 'YT-1497', 2, 5);
  await expect(page.locator('.guided-stop[data-guided-stop-slug="feanor-losgar"]')).toHaveCount(0);
  await expect(
    page.locator('.guided-segment[data-guided-segment-index="1"] .guided-route-line'),
  ).toHaveAttribute('d', /L-399 43L-333 42/);
  await visibleMarker(page);
  await capture(page, 'fingolfin-ice');
  await next(page).click();
  await selected(page, 'fingolfin-ice', 'fingolfin-lammoth', 'YT-1500', 3, 5);
  await next(page).click();
  await selected(page, 'fingolfin-ice', 'fingolfin-mithrim', 'FA-1', 4, 5);
  await visibleMarker(page);
  await capture(page, 'fingolfin-mithrim');
  await sameRenderer(page, before, original);
  expect(errors).toEqual([]);
});

test('Grey Company route opens from Aragorn and preserves the dated river journey deep link on phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/postati/aragorn');
  await page.getByRole('link', { name: /Подорож на карті: Араґорн і Сіра дружина/ }).click();
  await selected(page, 'aragorn-grey-company', 'aragorn-hornburg', 'TA-3019', 0, 9);
  await selectItinerary(page, 3);
  await selected(page, 'aragorn-grey-company', 'aragorn-erech', 'TA-3019', 3, 9);
  await expect(panel(page)).toContainText('підземну трасу не реконструйовано');
  await selectItinerary(page, 7);
  await selected(page, 'aragorn-grey-company', 'aragorn-pelargir', 'TA-3019', 7, 9);
  await next(page).click();
  await selected(page, 'aragorn-grey-company', 'aragorn-harlond', 'TA-3019', 8, 9);
  await expect(page.locator('.guided-route-line').last()).toHaveAttribute(
    'd',
    /L1219 1163.*L1274 1023L1266 1017$/,
  );
  await expect(next(page)).toBeDisabled();
  await layout(page);
  await page.reload();
  await selected(page, 'aragorn-grey-company', 'aragorn-harlond', 'TA-3019', 8, 9);
  expect(errors).toEqual([]);
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(
    'route overview retains the current visit and restores its camera at ' + viewport.width,
    async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
          return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
        } as typeof original;
      });
      await page.goto('/?t=TA-3019&journey=frodo-sam&stop=frodo-bywater');
      await selected(page, 'frodo-sam', 'frodo-bywater', 'TA-3019', 23, 24);
      const original = await layer(page).getAttribute('transform');
      const url = page.url();
      const whole = panel(page).getByRole('button', { name: 'Увесь маршрут', exact: true });
      await whole.focus();
      await whole.press('Enter');
      const back = panel(page).getByRole('button', { name: 'До поточної зупинки', exact: true });
      await expect(back).toBeFocused();
      await expect.poll(() => layer(page).getAttribute('transform')).not.toBe(original);
      expect(page.url()).toBe(url);
      await layout(page);
      await back.click();
      await expect.poll(() => layer(page).getAttribute('transform')).toBe(original);
      expect(page.url()).toBe(url);
      await whole.click();
      await prev(page).click();
      await selected(page, 'frodo-sam', 'frodo-minas-tirith', 'TA-3019', 22, 24);
      await expect(whole).toBeVisible();
    },
  );
}

test('figure pages link to documented episodes in each applicable journey', async ({ page }) => {
  await page.goto('/postati/aragorn');
  const region = page.getByRole('region', { name: 'Історичні подорожі' });
  await expect(region.getByRole('link')).toHaveCount(3);
  await expect(region).toContainText('Від зустрічі в Брі');
  await region.getByRole('link', { name: /Шлях Фродо і Сема/ }).click();
  await selected(page, 'frodo-sam', 'frodo-bree', 'TA-3018', 6, 24);
  await page.goBack();
  await region.getByRole('link', { name: /Араґорн і Сіра дружина/ }).click();
  await selected(page, 'aragorn-grey-company', 'aragorn-hornburg', 'TA-3019', 0, 9);
  await page.goto('/postati/elrond');
  await expect(region).toHaveCount(0);
});

test('Three Hunters catalog route follows the western pursuit and reaches Isengard on phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/?journey=list&t=TA-3019');
  await panel(page).getByRole('searchbox', { name: 'Знайти подорож' }).fill('Трьох Мисливців');
  await panel(page)
    .getByRole('button', { name: /Похід Трьох Мисливців/ })
    .click();
  await selected(page, 'three-hunters', 'hunters-parth-galen', 'TA-3019', 0, 5);
  await next(page).click();
  await selected(page, 'three-hunters', 'hunters-fangorn', 'TA-3019', 1, 5);
  await expect(panel(page)).toContainText('30 лютого');
  await expect(panel(page)).toContainText('не точне місце');
  await panel(page).locator('.incoming-leg summary').click();
  await expect(panel(page).getByRole('link', { name: /Східна стіна Рогану/ })).toHaveAttribute(
    'href',
    '/mistsia/east-wall-rohan?t=TA-3019',
  );
  await expect(panel(page).getByRole('link', { name: /Пагорби Істемнету/ })).toHaveAttribute(
    'href',
    '/mistsia/eastemnet-downs?t=TA-3019',
  );
  await selectItinerary(page, 3);
  await selected(page, 'three-hunters', 'hunters-hornburg', 'TA-3019', 3, 5);
  await expect(panel(page).locator('.related-battles a')).toHaveAttribute(
    'href',
    '/bytvy/hornburg',
  );
  await next(page).click();
  await selected(page, 'three-hunters', 'hunters-isengard', 'TA-3019', 4, 5);
  await expect(page.locator('.guided-route-line').last()).toHaveAttribute('d', /L876 840L892 796$/);
  await layout(page);
  await page.reload();
  await selected(page, 'three-hunters', 'hunters-isengard', 'TA-3019', 4, 5);
});
