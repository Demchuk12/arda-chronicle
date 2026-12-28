import { expect, test, type Page } from '@playwright/test';

const label = (page: Page, text: string) =>
  page.locator('svg text', { hasText: new RegExp(`^\\s*${text}\\s*$`) });
const opacity = (page: Page, text: string) =>
  label(page, text).evaluate((el) => getComputedStyle(el).opacity);

test('opens on the Third Age, year 3019', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('в рік 3019 Третьої епохи')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Третя епоха' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(() => opacity(page, 'НУМЕНОР')).toBe('0');
  await expect.poll(() => opacity(page, 'РОГАН')).toBe('1');
});

test('a deep link shows that year: Númenor in the Second Age', async ({ page }) => {
  await page.goto('/?t=SA-3300');
  await expect(page.getByText('в рік 3300 Другої епохи')).toBeVisible();
  await expect.poll(() => opacity(page, 'НУМЕНОР')).toBe('1');
  await expect.poll(() => opacity(page, 'РОГАН')).toBe('0');
});

test('a broken date falls back to the default', async ({ page }) => {
  await page.goto('/?t=XX-1');
  await expect(page.getByText('в рік 3019 Третьої епохи')).toBeVisible();
});

test('picking an era moves the scale and the URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await expect(page).toHaveURL(/t=FA-472/);
  await expect.poll(() => opacity(page, 'БЕЛЕРІАНД')).toBe('1');
});

test('the keyboard moves the scale', async ({ page }) => {
  await page.goto('/?t=TA-3019');
  const slider = page.getByRole('slider', { name: 'Лік років' });
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(page).toHaveURL(/t=YL-1/);
  await expect(slider).toHaveAttribute('aria-valuetext', 'близько рік 1 Років Світильників');
});

test('a place is chosen by click and by keyboard, and goes into the URL', async ({ page }) => {
  await page.goto('/');
  const minasTirith = page.getByRole('button', { name: 'Мінас-Тіріт' });
  await minasTirith.click();
  await expect(page).toHaveURL(/place=minas-tirith/);
  await expect(minasTirith).toHaveAttribute('aria-pressed', 'true');
  await minasTirith.press('Enter');
  await expect(page).not.toHaveURL(/place=/);
});

test('zoom buttons scale the map', async ({ page }) => {
  await page.goto('/');
  const layer = page.locator('svg.map > g').first();
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect(layer).toHaveAttribute('transform', /scale\(1\.6/);
});

test('river ink fades over detailed water and returns on zoom out', async ({ page }) => {
  await page.goto('/?t=TA-3019');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  const river = page.locator('.relief [data-river="anduin"]');
  await expect(river).toHaveCSS('opacity', '0.88', { timeout: 30000 });
  for (const name of ['Наблизити', 'Віддалити']) {
    await page.getByRole('button', { name }).evaluate((button) => {
      for (let i = 0; i < 5; i++) (button as HTMLButtonElement).click();
    });
    await expect(river).toHaveCSS('opacity', name === 'Наблизити' ? '0' : '0.88');
  }
});

test('the compass opens the key and symbols remain small at regional zoom', async ({ page }) => {
  await page.goto('/?t=TA-3019');
  const compass = page.locator('.legend summary');
  await compass.click();
  await expect(page.locator('.legend dl')).toBeVisible();
  await compass.click();
  await expect(page.locator('.legend dl')).toBeHidden();
  await expect(page.locator('textPath[href="#arc-rohan"]')).toHaveText('РОГАН');
  const dot = page.locator('svg.map .place:not(.gone) .dot').first();
  const diameter = () => dot.evaluate((el) => el.getBoundingClientRect().width);
  const initial = await diameter();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect.poll(diameter).toBeGreaterThan(initial);
  expect(await diameter()).toBeLessThan(14);
  await expect(label(page, 'Андуїн')).toBeInViewport();
});

test('expanding and collapsing the key reflows the map labels', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  // The SVG labels must remain legible even without relief rendering.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-454');
  const compass = page.locator('.legend summary');
  const overlaps = () =>
    page.locator('svg.map').evaluate((svg) => {
      const legend = document.querySelector('.legend')!.getBoundingClientRect();
      return Array.from(svg.querySelectorAll('text'))
        .filter((text) => {
          const css = getComputedStyle(text);
          if (text.closest('.gone') || css.visibility === 'hidden' || css.display === 'none')
            return false;
          const r = text.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            r.left < legend.right &&
            r.right > legend.left &&
            r.top < legend.bottom &&
            r.bottom > legend.top
          );
        })
        .map((text) => text.textContent);
    });
  await expect.poll(overlaps).toEqual([]);
  await compass.click();
  await expect(page.locator('.legend dl')).toBeVisible();
  await expect.poll(overlaps).toEqual([]);
  await compass.click();
  await expect(page.locator('.legend dl')).toBeHidden();
  await expect.poll(overlaps).toEqual([]);
});

test('settlement details appear at close zoom and retain keyboard selection', async ({ page }) => {
  await page.goto('/?t=TA-3019');
  const town = page.getByRole('button', { name: 'Едорас', exact: true });
  await expect(town).toBeVisible();
  const art = town.locator('image');
  await expect(art).toHaveCount(0);
  await page.getByRole('button', { name: 'Наблизити' }).evaluate((button) => {
    for (let i = 0; i < 5; i++) (button as HTMLButtonElement).click();
  });
  await expect(art).toHaveAttribute('href', 'settlements/edoras.webp');
  await expect(art).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect(art).toHaveAttribute('href', 'settlements/edoras-plan.webp');
  await town.press('Enter');
  await expect(page).toHaveURL(/place=edoras/);
  await expect(town).toHaveAttribute('aria-pressed', 'true');
});

test('Edoras farms follow the city date while the Snowbourn joins the Entwash in both years', async ({
  page,
}) => {
  const farms = page.locator('image[href="settlements/rohan.webp"]');
  for (const year of [2568, 2569]) {
    await page.goto('/?t=TA-' + year);
    await expect(farms).toHaveCount(0);
    await page.getByRole('button', { name: 'Наблизити' }).evaluate((button) => {
      for (let i = 0; i < 5; i++) (button as HTMLButtonElement).click();
    });
    await expect(page.locator('svg.map > g')).toHaveAttribute('transform', /scale\(10/);
    await expect(farms).toHaveCount(year === 2569 ? 1 : 0);
    const joins = await page.locator('[data-river="snowbourn"]').evaluate((el) => {
      const river = el as SVGPathElement;
      // The banks run down one side and back up the other, so the mouth is the middle of the outline.
      const points = river
        .getAttribute('d')!
        .slice(1, -1)
        .split('L')
        .map((pair) => pair.split(' ').map(Number));
      const [left, right] = [points[points.length / 2 - 1], points[points.length / 2]];
      const mouth = new DOMPoint((left[0] + right[0]) / 2, (left[1] + right[1]) / 2);
      return document.querySelector<SVGPathElement>('[data-river="entwash"]')?.isPointInFill(mouth);
    });
    expect(joins).toBe(true);
  }
});

test('opening a city plan keeps the place selected and restores the map', async ({ page }) => {
  await page.goto('/?t=TA-3019&place=minas-tirith');
  const layer = page.locator('svg.map > g').first();
  const open = page.getByRole('button', { name: 'Роздивитися план' });
  await expect(open).toBeVisible();
  const original = await layer.getAttribute('transform');
  await open.click();
  const plan = page.locator('svg.map .selected image');
  await expect(plan).toHaveAttribute('href', 'settlements/minas-tirith-plan.webp');
  await expect(plan).toBeInViewport();
  const box = await plan.boundingBox();
  expect(box!.width).toBeGreaterThan(300);
  await page.getByRole('button', { name: 'Повернутися до карти' }).click();
  await expect(layer).toHaveAttribute('transform', original!);
  await expect(plan).toHaveCount(0);
  await expect(page).toHaveURL(/place=minas-tirith/);
});

test('Osgiliath keeps its plan through the sack and loses the crossing later', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });
  const plan = page.getByRole('button', { name: 'Роздивитися план' });
  const asset = (name: string) => page.locator(`svg.map image[href="settlements/${name}.webp"]`);
  await page.goto('/?t=SA-3319&place=osgiliath');
  await expect(page.locator('.place.selected')).toHaveClass(/gone/);
  await expect(plan).toHaveCount(0);
  for (const [date, ruins, bridge, wall] of [
    ['SA-3320', false, true, false],
    ['TA-2474', false, true, true],
    ['TA-2475', true, true, true],
    ['TA-3017', true, true, true],
    ['TA-3018', true, false, true],
    ['FO-1', false, true, true],
  ] as const) {
    await page.goto('/?t=' + date + '&place=osgiliath');
    await plan.click();
    await expect(asset(ruins ? 'osgiliath-ruins' : 'osgiliath')).toBeInViewport();
    await expect(asset('stone-bridge')).toHaveCount(bridge ? 1 : 0);
    await expect(asset('pelennor')).toHaveCount(1);
    await expect(asset('rammas')).toHaveCount(wall ? 1 : 0);
    await page.getByRole('button', { name: 'Повернутися до карти' }).click();
    await expect(plan).toBeVisible();
  }
});

test('Mordor plans show the two falls of the tower and the breach of the gate', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });
  const open = page.getByRole('button', { name: 'Роздивитися план' });
  await page.goto('/?t=SA-999&place=barad-dur');
  await expect(page.locator('.place.selected')).toHaveClass(/gone/);
  await expect(open).toHaveCount(0);
  for (const [date, tower, gate] of [
    ['SA-1000', true, true],
    ['TA-1', false, true],
    ['TA-2950', false, true],
    ['TA-2951', true, true],
    ['TA-3019', true, true],
    ['TA-3020', false, false],
    ['FO-1', false, false],
  ] as const) {
    const selected = gate ? 'barad-dur' : 'black-gate';
    await page.goto('/?t=' + date + '&place=' + selected);
    await open.click();
    for (const [slug, intact] of [
      ['barad-dur', tower],
      ['black-gate', gate],
    ] as const) {
      const image = page.locator('svg.map .place image[href^="settlements/' + slug + '"]');
      await expect(image).toHaveAttribute(
        'href',
        'settlements/' + slug + (intact ? '.webp' : '-ruins.webp'),
      );
      if (slug === selected) await expect(image).toBeInViewport();
    }
  }
});

test('Rivendell gets a plan only from its founding year', async ({ page }) => {
  const open = page.getByRole('button', { name: 'Роздивитися план' });
  await page.goto('/?t=SA-1696&place=rivendell');
  await expect(page.locator('svg.map .selected')).toHaveClass(/gone/);
  await expect(open).toHaveCount(0);
  await page.goto('/?t=SA-1697&place=rivendell');
  await open.click();
  await expect(page.locator('.selected image')).toHaveAttribute(
    'href',
    'settlements/rivendell-plan.webp',
  );
});

test('the Eriador town plans are available in the mobile SVG fallback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });
  for (const slug of ['bree', 'grey-havens', 'rivendell']) {
    await page.goto('/?t=TA-3019&place=' + slug);
    await page.getByRole('button', { name: 'Роздивитися план' }).click();
    const plan = page.locator('svg.map .selected image');
    await expect(plan).toHaveAttribute('href', 'settlements/' + slug + '-plan.webp');
    await expect(plan).toBeInViewport({ ratio: 1 });
    await plan.evaluate(async (el) => {
      const art = new Image();
      art.src = el.getAttribute('href')!;
      await art.decode();
    });
    await page.getByRole('button', { name: 'Повернутися до карти' }).click();
    await expect(plan).toHaveCount(0);
  }
});

test('the underground plan fits above the mobile card and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=TA-3019&place=moria');
  await page.getByRole('button', { name: 'Роздивитися план' }).click();
  const image = page.locator('svg.map .selected image');
  await expect(image).toHaveAttribute('href', 'settlements/moria-plan.webp');
  const box = await image.boundingBox();
  const card = await page.locator('.panel').boundingBox();
  expect(box!.y + box!.height).toBeLessThan(card!.y);
  await page.keyboard.press('Escape');
  await expect(page.locator('.panel')).toHaveCount(0);
  await expect(page.locator('.cartouche')).toBeVisible();
});

test('the western lands and river systems follow their historical coastlines', async ({ page }) => {
  await page.goto('/?t=FA-472');
  await expect(page.locator('.regional')).toBeVisible();
  await expect(label(page, 'БЕЛЕРІАНД')).toBeInViewport();
  await expect(page.getByText('Сіріон', { exact: true })).toBeInViewport();
  await page.getByRole('button', { name: 'Друга епоха' }).click();
  await expect(label(page, 'ВАЛІНОР')).toBeInViewport();
  await expect.poll(() => opacity(page, 'БЕЛЕРІАНД')).toBe('0');
  await page.goto('/?t=SA-3320');
  await expect.poll(() => opacity(page, 'ВАЛІНОР')).toBe('0');
  await expect.poll(() => opacity(page, 'НУМЕНОР')).toBe('0');
});

test('the First Age has places that rise, fall and lead to their pages', async ({ page }) => {
  await page.goto('/?t=FA-505');
  await expect(page.getByRole('button', { name: 'Ґондолін' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Нарґотронд' })).toHaveCount(0);
  await page.goto('/?t=FA-300&place=nargothrond');
  await expect(page.locator('.panel')).toContainText('ПЕ 102 — ПЕ 495');
  await page.getByRole('link', { name: /Сторінка місця/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Нарґотронд' })).toBeVisible();
  await page.goto('/epokhy/first-age');
  const fall = page.locator('.timeline-entry').filter({ hasText: 'Падіння Ґондоліна' });
  await expect(fall).toBeVisible();
  await expect(fall).toContainText('ПЕ 510');
});

test('river banks widen downstream and preserve tributaries and underground gaps', async ({
  page,
}) => {
  // This is a geometric SVG regression, independent of the shaded relief and GPU.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-472');
  const anduin = page.locator('[data-river="anduin"]');
  const widths = await anduin.evaluate((el) => {
    const path = el as SVGPathElement;
    const widths = path
      .getAttribute('d')!
      .split(/(?=M)/)
      .flatMap((reach) => {
        const points = reach
          .slice(1, -1)
          .split('L')
          .map((pair) => pair.split(' ').map(Number));
        return points.slice(0, points.length / 2).map(([x, y], i) => {
          const [u, v] = points[points.length - 1 - i];
          return Math.hypot(x - u, y - v);
        });
      });
    const mean = (values: number[]) => values.reduce((sum, x) => sum + x, 0) / values.length;
    return {
      upper: mean(widths.slice(0, 100)),
      lower: mean(widths.slice(-100)),
      mouths: [
        [1141, 296],
        [1166, 410],
        [1180, 535],
        [1179, 615],
        [1184, 702],
        [1210, 840],
      ].map(([x, y]) => path.isPointInFill(new DOMPoint(x, y))),
    };
  });
  expect(widths.lower).toBeGreaterThan(widths.upper * 1.5);
  expect(widths.mouths).toEqual([true, true, true, true, true, true]);
  const connections = await page.locator('[data-river="anduin-delta"]').evaluate((el) => {
    const banks = Array.from(
      document.querySelectorAll<SVGPathElement>(
        '[data-river="anduin"], [data-river="anduin-mouth"]',
      ),
    );
    return el
      .getAttribute('d')!
      .split(/(?=M)/)
      .map((reach) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', reach);
        const origin = path.getPointAtLength(0);
        return banks.some((bank) => bank.isPointInFill(origin));
      });
  });
  expect(connections).toEqual([true, true, true]);
  const sirion = page.locator('[data-river="sirion"]');
  await expect(sirion).toHaveAttribute('d', /ZM/);
  expect(
    await sirion.evaluate((el) => (el as SVGPathElement).isPointInFill(new DOMPoint(63, 675))),
  ).toBe(false);
});

test('cinematic transitions can be interrupted in either direction', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?t=SA-3300');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(page.locator('.scene').getByText('Загибель Нуменору')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page).toHaveURL(/TA-3019/);
  await page.getByRole('button', { name: 'Друга епоха' }).click();
  await page.getByRole('button', { name: 'Пропустити' }).click();
  await expect(page).toHaveURL(/SA-3300/);
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page.locator('.sheet.relief')).toBeVisible();
});

test('SVG remains navigable when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });
  });
  await page.goto('/?t=SA-3300');
  await expect(label(page, 'ВАЛІНОР')).toBeInViewport();
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(page.locator('svg.map .land').last()).toBeAttached();
  await page.getByRole('button', { name: 'Мінас-Тіріт' }).click();
  await expect(page).toHaveURL(/place=minas-tirith/);
  await page.getByRole('button', { name: 'Наблизити' }).evaluate((button) => {
    for (let i = 0; i < 5; i++) (button as HTMLButtonElement).click();
  });
  await expect(page.locator('[data-river="anduin"]')).toHaveCSS('opacity', '1');
});

test('coasts separate the western islands, ice bay and eastern sea', async ({ page }) => {
  await page.goto('/?t=SA-3300');
  const shores = page.locator('svg.map .feature:not(.gone) path.land');
  await expect(label(page, 'НУМЕНОР')).toBeVisible();
  const sample = (points: number[][]) =>
    shores.evaluateAll((paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    }, points);
  expect(
    await sample([
      [-1174, 741],
      [-850, 728],
      [-710, 750],
      [-474, 765],
      [-200, 780],
    ]),
  ).toEqual([true, true, false, true, false]);
  expect(
    await sample([
      [208, 47],
      [422, 60],
      [545, 209],
      [1827, 566],
    ]),
  ).toEqual([true, false, true, false]);
  expect(
    await sample([
      [2220, 687],
      [2580, 687],
      [2790, 687],
      [340, 2140],
    ]),
  ).toEqual([true, false, true, true]);
  const sirilDelta = page.locator('[data-river="siril-mouth"]');
  const numenorRoad = page.locator('svg.map [data-road="numenor-roads"]');
  const calaciryaStream = page.locator('[data-river="calacirya-stream"]');
  const eldamarRoad = page.locator('svg.map [data-road="eldamar-road"]');
  await expect(sirilDelta).toHaveCount(1);
  await expect(numenorRoad).toHaveCount(1);
  await expect(calaciryaStream).toHaveCount(1);
  await expect(eldamarRoad).toHaveCount(1);
  // Alqualondë's haven, Calacirya cove, the Eldamar strait and Avallónë's harbour.
  expect(
    await sample([
      [-927, 705],
      [-975, 777],
      [-907, 728],
      [-816, 726],
    ]),
  ).toEqual([false, false, false, false]);
  // Eldanna, the Siril floodplain, the eastern firth and Hyarrostar.
  expect(
    await sample([
      [-582, 805],
      [-473, 841],
      [-367, 761],
      [-271, 833],
    ]),
  ).toEqual([false, true, false, true]);
  // Eastern inlet, southern peninsula, Dark Land bay and the western inlet of Aman.
  expect(
    await sample([
      [2300, 360],
      [2160, 1430],
      [425, 1960],
      [-1510, 775],
    ]),
  ).toEqual([false, true, false, false]);
  // The Gulf of Lune opens through the mountains after the inundation.
  const west = [
    [390, 514],
    [433, 511],
    [20, 934],
    [-454, 317],
    [251, 336],
  ];
  expect(await sample(west)).toEqual([false, true, false, false, true]);
  expect(
    await sample([
      [170, 275], // Tol Fuin
      [226, 308], // water between Tol Fuin and Himling
      [4, 509], // Tol Morwen
      [320, 480], // Forlindon
      [320, 511], // Gulf of Lune
      [320, 550], // Harlindon
    ]),
  ).toEqual([true, false, true, true, false, true]);
  await expect(page.locator('[data-river="lhun"]')).toHaveCount(1);
  await page.goto('/?t=FA-472');
  await expect(label(page, 'БЕЛЕРІАНД')).toBeVisible();
  await expect(page.locator('svg.map [data-road="beleriand-roads"]')).toHaveCount(1);
  await expect(page.locator('svg.map [data-road="beleriand-dwarf-road"]')).toHaveCount(1);
  expect(await sample(west)).toEqual([true, true, true, true, true]);
  await expect(page.locator('[data-river="lhun"]')).toHaveCount(0);
  await page.goto('/?t=SA-3320');
  await expect(sirilDelta).toHaveCount(0);
  await expect(numenorRoad).toHaveCount(0);
  await expect(page.locator('svg.map [data-road="beleriand-dwarf-road"]')).toHaveCount(0);
  await expect(calaciryaStream).toHaveCount(0);
  await expect(eldamarRoad).toHaveCount(0);
  await expect(page.locator('[data-river="celduin-delta"]')).toHaveCount(1);
  await expect(page.locator('[data-river="the-water"]')).toHaveCount(1);
  await expect(page.locator('[data-river="harnen-mouth"]')).toHaveCount(1);
  await expect.poll(() => opacity(page, 'НУМЕНОР')).toBe('0');
  expect(
    await sample([
      [-1174, 741],
      [-850, 728],
      [-474, 765],
      [545, 209],
      [1548, 224],
      [1827, 566],
      [588, 322],
      [1158, 1354],
      [1375, 1528],
    ]),
  ).toEqual([false, false, false, true, false, false, false, true, false]);
});

test('Erebor opens its cutaway mountain plan and restores the map view', async ({ page }) => {
  await page.goto('/?t=TA-3019&place=erebor');
  const button = page.getByRole('button', { name: 'Роздивитися план' });
  await expect(button).toBeVisible();
  await button.click();
  await expect(page.locator('svg.map image[href="settlements/erebor-plan.webp"]')).toBeVisible();
  await page.getByRole('button', { name: 'Повернутися до карти' }).click();
  await expect(button).toBeVisible();
});

test('Dale is marked only in a close view or when opened from a link', async ({ page }) => {
  const dale = page.locator('svg.map .place[aria-label="Дол"]');
  await page.goto('/?t=TA-3019');
  await expect(dale).toHaveClass(/gone/);
  await page.goto('/?t=TA-3019&place=dale');
  await expect(dale).not.toHaveClass(/gone/);
  await page.getByRole('button', { name: 'Роздивитися план' }).click();
  await expect(page.locator('svg.map image[href="settlements/dale-plan.webp"]')).toBeVisible();
  await expect(page.locator('svg.map image[href^="settlements/esgaroth"]')).toHaveCount(1);
});

test('Minas Ithil becomes Minas Morgul when the Nazgûl take it', async ({ page }) => {
  for (const [year, name, art] of [
    [2001, 'Мінас Ітіль', 'minas-ithil'],
    [2002, 'Мінас-Морґул', 'minas-morgul'],
  ] as const) {
    await page.goto('/?t=TA-' + year + '&place=minas-morgul');
    await expect(page.locator('svg.map .place.selected')).toHaveAttribute('aria-label', name);
    await page.getByRole('button', { name: 'Роздивитися план' }).click();
    await expect(page.locator(`svg.map image[href="settlements/${art}-plan.webp"]`)).toBeVisible();
  }
});

test('Weathertop and Fornost turn into ruins and stay on the map', async ({ page }) => {
  for (const [date, slug, art] of [
    ['TA-1300', 'weathertop', 'weathertop'],
    ['TA-3018', 'weathertop', 'weathertop-ruins'],
    ['TA-1500', 'fornost', 'fornost'],
    ['TA-3018', 'fornost', 'fornost-ruins'],
  ]) {
    await page.goto(`/?t=${date}&place=${slug}`);
    await page.getByRole('button', { name: 'Роздивитися план' }).click();
    await expect(page.locator(`svg.map image[href="settlements/${art}-plan.webp"]`)).toBeVisible();
  }
});

test('the island and era controls fit a phone, with no labels under the frame', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?t=SA-3300');
  await expect(label(page, 'НУМЕНОР')).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      page
        .locator('.era')
        .evaluateAll((eras) => eras.filter((x) => x.scrollWidth > x.clientWidth + 1).length),
    )
    .toBe(0);
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await expect(label(page, 'БЕЛЕРІАНД')).toBeVisible();
  await expect(page.getByText('Сіріон', { exact: true })).toBeVisible();
  await expect
    .poll(() =>
      page.locator('svg.map').evaluate((svg) => {
        const frame = svg.getBoundingClientRect();
        const title = document.querySelector('.cartouche')!.getBoundingClientRect();
        return Array.from(svg.querySelectorAll('text'))
          .filter((t) => {
            if (t.closest('.gone') || getComputedStyle(t).visibility === 'hidden') return false;
            const r = t.getBoundingClientRect();
            return (
              r.width > 0 &&
              (r.left < frame.left ||
                r.right > frame.right ||
                r.top < frame.top ||
                r.bottom > frame.bottom ||
                (r.left < title.right &&
                  r.top < title.bottom &&
                  r.bottom > title.top &&
                  r.right > title.left))
            );
          })
          .map((t) => t.textContent);
      }),
    )
    .toEqual([]);
});

test('Eriador rivers meet below the two road crossings and flow to Tharbad', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=TA-3018&place=last-bridge');
  const sample = (river: string, points: number[][]) =>
    page
      .locator('[data-river="' + river + '"]')
      .evaluate(
        (path, coords) =>
          coords.map(([x, y]) => (path as SVGPathElement).isPointInFill(new DOMPoint(x, y))),
        points,
      );
  expect(
    await sample('hoarwell', [
      [806, 480],
      [844, 552],
      [731, 677],
    ]),
  ).toEqual([true, true, true]);
  expect(await sample('bruinen', [[850, 451]])).toEqual([true]);
  expect(await sample('greyflood', [[712, 693]])).toEqual([true]);

  // Rounded banks may put the exact mathematical end on either side of the cap.
  // Require actual overlapping water in a small neighbourhood of each confluence.
  const joins = await page.locator('svg.map').evaluate((svg) => {
    const cases = [
      ['hoarwell', 'bruinen', 844, 552],
      ['hoarwell', 'greyflood', 731, 677],
      ['glanduin', 'greyflood', 731, 677],
    ] as const;
    return cases.map(([a, b, x, y]) => {
      const first = svg.querySelector<SVGPathElement>('[data-river="' + a + '"]')!;
      const second = svg.querySelector<SVGPathElement>('[data-river="' + b + '"]')!;
      for (let dx = -1; dx <= 1.001; dx += 0.1) {
        for (let dy = -1; dy <= 1.001; dy += 0.1) {
          const p = new DOMPoint(x + dx, y + dy);
          if (first.isPointInFill(p) && second.isPointInFill(p)) return true;
        }
      }
      return false;
    });
  });
  expect(joins).toEqual([true, true, true]);
  const paths = await page
    .locator('svg.map path.road')
    .evaluateAll((roads) => roads.map((road) => road.getAttribute('d')));
  expect(paths.some((d) => d?.includes('806 480') && d.includes('850 451'))).toBe(true);
  await page
    .getByRole('complementary', { name: 'Останній міст' })
    .getByRole('link', { name: /Сторінка місця/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Останній міст');
});

test('the three remnants of drowned Beleriand have linked location pages', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  for (const [slug, name] of [
    ['himling', 'Гімлінґ'],
    ['tol-fuin', 'Тол-Фуїн'],
    ['tol-morwen', 'Тол-Морвен'],
  ]) {
    await page.goto('/?t=SA-3300&place=' + slug);
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page
      .getByRole('complementary', { name })
      .getByRole('link', { name: /Сторінка місця/ })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(page.getByRole('heading', { name: 'Джерела' })).toBeVisible();
  }
});

test('Beleriand lakes and rivers follow the First Age geography', async ({ page }) => {
  // Exercise the SVG geography independently of GPU availability.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=FA-454&place=lake-mithrim');
  const lands = page.locator('svg.map .feature:not(.gone) path.land');
  await expect(lands.first()).toBeAttached();
  const sampleLand = (points: number[][]) =>
    lands.evaluateAll((paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    }, points);

  // Original inland shapes: Mithrim, Ivrin, Aeluin, and the land next to them.
  expect(
    await sampleLand([
      [-126, 274],
      [-149, 418],
      [196, 309],
      [-126, 287],
      [-134, 418],
      [208, 311],
    ]),
  ).toEqual([false, false, false, true, true, true]);
  for (const name of [
    'rivil',
    'ringwil',
    'ascar',
    'thalos',
    'legolin',
    'brilthor',
    'duilwen',
    'adurant',
  ]) {
    await expect(page.locator('[data-river="' + name + '"]')).toBeAttached();
  }
  const adurant = page.locator('[data-river="adurant"]');
  expect(
    await adurant.evaluate((path) => {
      const river = path as SVGPathElement;
      // Both river polygons meet at both ends, while Tol Galen's centre stays dry.
      const context = document.createElement('canvas').getContext('2d')!;
      const arms = river
        .getAttribute('d')!
        .match(/M[^Z]+Z/g)!
        .map((d) => new Path2D(d));
      return {
        upstream: arms.every((arm) => context.isPointInPath(arm, 325, 696)),
        downstream: arms.every((arm) => context.isPointInPath(arm, 282, 735)),
        islandIsWet: river.isPointInFill(new DOMPoint(303, 711)),
      };
    }),
  ).toEqual({ upstream: true, downstream: true, islandIsWet: false });

  await page
    .getByRole('complementary', { name: 'Озеро Мітрім' })
    .getByRole('link', { name: /Сторінка місця/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Озеро Мітрім');
  await expect(page.getByText(/Контур озера/)).toBeVisible();

  await page.goto('/?t=SA-3300');
  await expect(page.locator('[data-river="rivil"]')).toHaveCount(0);
  await expect(page.locator('[data-river="adurant"]')).toHaveCount(0);
});

test('Númenor has Nísinen, Tol Uinen and a continuous dry road before the Downfall', async ({
  page,
}) => {
  // Exercise the same source geography and clipping without depending on WebGL.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/?t=SA-3300&place=nisinen');
  const lands = page.locator('svg.map .feature:not(.gone) path.land');
  await expect(lands.first()).toBeAttached();
  const sampleLand = (points: number[][]) =>
    lands.evaluateAll((paths, positions) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shapes = paths.map((path) => new Path2D(path.getAttribute('d')!));
      return positions.map(([x, y]) =>
        shapes.some((shape) => context.isPointInPath(shape, x, y, 'evenodd')),
      );
    }, points);
  expect(
    await sampleLand([
      [-514, 780], // Nísinen
      [-514, 786], // its southern bank
      [-334, 760], // Tol Uinen
      [-334, 750], // water north of the islet
      [-334, 770], // water south of the islet
      [-474, 616], // Sorontil
      [-474, 782], // Noirinan
    ]),
  ).toEqual([false, true, true, false, false, true, true]);

  await expect(page.locator('[data-river="nunduin"]')).toBeAttached();
  const clipping = page.locator('svg.map #outside-lakes path');
  await expect(clipping).toHaveCount(1);
  expect(
    await clipping.evaluate((path) => {
      const context = document.createElement('canvas').getContext('2d')!;
      const shape = new Path2D(path.getAttribute('d')!);
      return [
        context.isPointInPath(shape, -514, 780, 'evenodd'),
        context.isPointInPath(shape, -514, 786, 'evenodd'),
      ];
    }),
  ).toEqual([false, true]);
  const road = page.locator('svg.map [data-road="numenor-roads"]');
  await expect(road).toHaveCount(1);
  const roadPoints = await road.evaluate((path) => {
    const route = path as SVGPathElement;
    const length = route.getTotalLength();
    return Array.from({ length: Math.ceil(length) + 1 }, (_, i) => {
      const point = route.getPointAtLength(Math.min(i, length));
      return [point.x, point.y];
    });
  });
  expect((await sampleLand(roadPoints)).every(Boolean)).toBe(true);

  await page
    .getByRole('complementary', { name: 'Нісінен' })
    .getByRole('link', { name: /Сторінка місця/ })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Нісінен');
  await expect(page.getByText(/Обриси й масштаб озера/)).toBeVisible();

  await page.goto('/?t=SA-1');
  await expect(road).toHaveCount(0);
  await page.goto('/?t=SA-3320');
  await expect(page.locator('[data-river="nunduin"]')).toHaveCount(0);
  expect(
    await sampleLand([
      [-514, 786],
      [-334, 760],
      [-474, 616],
    ]),
  ).toEqual([false, false, false]);
});

test('the map leads down into a 3D city and back', async ({ page }) => {
  await page.goto('/?t=TA-3019&place=edoras');
  await page.getByRole('button', { name: 'Спуститися сюди в 3D' }).click();
  const city = page.getByRole('dialog', { name: 'Едорас' });
  await expect(city.getByRole('img', { name: /модель Едораса/ })).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/place=edoras&view=3d/);
  await page.goBack();
  await expect(city).toHaveCount(0);
  await expect(page.locator('.panel')).toContainText('Едорас');

  // A shared link opens the city at once, and Escape leaves it for the map.
  await page.goto('/?t=TA-3019&place=edoras&view=3d');
  await expect(city).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(city).toHaveCount(0);
  await expect(page).not.toHaveURL(/view=/);
  await expect(page.locator('.panel')).toContainText('Едорас');
});
