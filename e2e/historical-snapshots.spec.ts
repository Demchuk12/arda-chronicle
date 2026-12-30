import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { audit, canvas, openAtlas, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 240_000 });

const map = (page: Page) => page.locator('svg.map');
const layer = (page: Page) => page.locator('svg.map > g[transform]');
const panel = (page: Page) => page.locator('#historical-snapshot-panel aside');
const launcher = (page: Page) => page.getByRole('button', { name: 'Історичні зрізи' });
const choices = (page: Page) => panel(page).locator('.snapshot-choice');
const sides = (page: Page) => panel(page).locator('.snapshot-side');
const share = (page: Page) => page.locator('.share-url');

type Pose = [number, number, number];

/** Read the real rendered SVG transform in map-space units, independently of the URL. */
async function pose(page: Page): Promise<Pose> {
  return layer(page).evaluate((group: SVGGElement) => {
    const svg = group.ownerSVGElement!;
    const rect = svg.getBoundingClientRect();
    const inverse = group.getScreenCTM()!.inverse();
    const centre = new DOMPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    ).matrixTransform(inverse);
    const left = new DOMPoint(rect.left, rect.top + rect.height / 2).matrixTransform(inverse);
    const right = new DOMPoint(rect.right, rect.top + rect.height / 2).matrixTransform(inverse);
    return [centre.x, centre.y, right.x - left.x] as Pose;
  });
}

const distance = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((value, index) => Math.abs(value - b[index])));

function params(page: Page): URLSearchParams {
  return new URL(page.url()).searchParams;
}

function requestedPose(page: Page): Pose {
  const values = params(page).get('cam')!.split(',').map(Number);
  expect(values).toHaveLength(3);
  expect(values.every(Number.isFinite)).toBe(true);
  return values as Pose;
}

async function waitPose(page: Page, expected: Pose, tolerance = 0.035) {
  // cam is quantized to 0.01 atlas units; browser layout arithmetic introduces
  // a small independent floating-point rounding error.
  await expect
    .poll(async () => distance(await pose(page), expected), { timeout: 30_000 })
    .toBeLessThan(tolerance);
  await twoPaints(page);
}

async function selected(page: Page, id: string, side: 'before' | 'after', date: string) {
  await expect
    .poll(() => [params(page).get('snapshot'), params(page).get('side'), params(page).get('t')])
    .toEqual([id, side, date]);
  await expect(panel(page)).toBeVisible();
  await expect(sides(page)).toHaveCount(2);
  await expect(sides(page).nth(side === 'before' ? 0 : 1)).toHaveAttribute('aria-pressed', 'true');
  await expect(sides(page).nth(side === 'before' ? 1 : 0)).toHaveAttribute('aria-pressed', 'false');
  await expect(panel(page).locator('.same-view')).toHaveText('Той самий ракурс');
  await expect(panel(page).locator('.uncertainty')).toBeVisible();
  await expect(panel(page).locator('.sources li').first()).toBeAttached();
  await expect(scene(page)).toHaveCount(0);
  await expect(
    page.locator('canvas[data-cinematic-stage], canvas[data-cinematic-stage-state], .sheet.cinema'),
  ).toHaveCount(0);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
}

async function capture(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(name + '.png');
  await twoPaints(page);
  try {
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  } catch (error) {
    if (!String(error).includes('Unable to capture screenshot')) throw error;
    await twoPaints(page);
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  }
  await info.attach(name, { path, contentType: 'image/png' });
}

interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function westernClip(page: Page): Promise<Clip> {
  // The historic panel is on the right on desktop. Sample the unobstructed
  // map area only so a changed date/title/control cannot satisfy image checks.
  const box = (await canvas(page).boundingBox())!;
  return {
    x: Math.round(box.x + box.width * 0.14),
    y: Math.round(box.y + box.height * 0.25),
    width: Math.round(box.width * 0.43),
    height: Math.round(box.height * 0.37),
  };
}

async function islandClip(page: Page): Promise<Clip> {
  // Centre on Meneltarma's known geographic anchor, away from the panel.
  const anchor = await layer(page).evaluate((group: SVGGElement) => {
    const point = new DOMPoint(-475, 765).matrixTransform(group.getScreenCTM()!);
    return { x: point.x, y: point.y };
  });
  const box = (await canvas(page).boundingBox())!;
  const obstruction = (await panel(page).boundingBox())!;
  const left = Math.max(box.x + 4, anchor.x - 44);
  const right = Math.min(box.x + box.width - 4, obstruction.x - 4, anchor.x + 44);
  const top = Math.max(box.y + 4, anchor.y - 44);
  const bottom = Math.min(box.y + box.height - 4, anchor.y + 44);
  expect(right - left).toBeGreaterThan(40);
  expect(bottom - top).toBeGreaterThan(40);
  return {
    x: Math.ceil(left),
    y: Math.ceil(top),
    width: Math.floor(right - left) - 2,
    height: Math.floor(bottom - top) - 2,
  };
}

const image = (page: Page, clip: Clip) =>
  page.screenshot({ clip, animations: 'disabled', timeout: 60_000 });

/** Compare actual screenshot pixels, never a UI label or synthetic image. */
async function changedPixels(page: Page, before: Buffer, after: Buffer): Promise<number> {
  return page.evaluate(
    async ({ old, next }) => {
      const pixels = async (data: string) => {
        const bitmap = await createImageBitmap(
          new Blob([Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0))], {
            type: 'image/png',
          }),
        );
        const sample = document.createElement('canvas');
        sample.width = bitmap.width;
        sample.height = bitmap.height;
        const context = sample.getContext('2d')!;
        context.drawImage(bitmap, 0, 0);
        bitmap.close();
        return context.getImageData(0, 0, sample.width, sample.height).data;
      };
      const [a, b] = await Promise.all([pixels(old), pixels(next)]);
      if (a.length !== b.length) throw new Error('Camera comparison clip size changed');
      let changed = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (
          Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          ) > 24
        )
          changed++;
      }
      return changed / (a.length / 4);
    },
    { old: before.toString('base64'), next: after.toString('base64') },
  );
}

async function waitImageChange(page: Page, before: Buffer, clip: Clip, min = 0.025) {
  await expect
    .poll(async () => changedPixels(page, before, await image(page, clip)), {
      timeout: 90_000,
      intervals: [500, 1000, 2000],
    })
    .toBeGreaterThan(min);
}

async function panZoom(page: Page) {
  const prior = await pose(page);
  const box = (await map(page).boundingBox())!;
  // This point is clear of the cartouche, map controls and right panel.
  const x = box.x + box.width * 0.42;
  const y = box.y + box.height * 0.51;
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -420);
  await expect.poll(async () => (await pose(page))[2]).toBeLessThan(prior[2] * 0.9);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 80, y + 35, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => distance(await pose(page), prior)).toBeGreaterThan(5);
  await twoPaints(page);
  return pose(page);
}

async function getShare(page: Page): Promise<URL> {
  await expect(share(page)).toBeVisible();
  await expect(share(page)).toHaveAttribute('readonly', '');
  const url = new URL(await share(page).inputValue());
  expect(url.protocol).toMatch(/^https?:$/);
  expect(url.origin).toBe(new URL(page.url()).origin);
  return url;
}

test('six historical presets compare genuine terrain at one camera and retain manual movement', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'snapshot-audit', 'TA-3019&keep=snapshots', { width: 1440, height: 900 });
  const original = (await canvas(page).elementHandle())!;
  const beforeAudit = await audit(page);
  const ordinaryUrl = page.url();

  await launcher(page).click();
  await expect.poll(() => params(page).get('snapshot')).toBe('list');
  await expect(panel(page)).toBeVisible();
  await expect(choices(page)).toHaveCount(6);
  for (const title of [
    'Падіння Світильників',
    'Згасання Двох Дерев',
    'Затоплення Белеріанду',
    'Постання Нуменору',
    'Загибель Нуменору',
    'Падіння Барад-дура',
  ])
    await expect(choices(page).filter({ hasText: title })).toHaveCount(1);
  await expect(panel(page).locator('.footnote')).toContainText('не точну мить');

  await choices(page).filter({ hasText: 'Падіння Світильників' }).click();
  await selected(page, 'fall-of-lamps', 'before', 'YL-1000');
  // The broad preset may be clamped slightly at the western map boundary.
  // From this actual first frame onward, both sides must match exactly.
  await waitPose(page, requestedPose(page), 90);
  const initial = await pose(page);
  const clip = await westernClip(page);
  const before = await image(page, clip);
  await capture(page, info, 'lamps-before');

  await sides(page).nth(1).click();
  await selected(page, 'fall-of-lamps', 'after', 'YT-1');
  await waitPose(page, initial);
  await waitImageChange(page, before, clip);
  await capture(page, info, 'lamps-after');
  expect(params(page).get('keep')).toBe('snapshots');

  const moved = await panZoom(page);
  expect(distance(moved, initial)).toBeGreaterThan(5);
  await sides(page).nth(0).click();
  await selected(page, 'fall-of-lamps', 'before', 'YL-1000');
  await waitPose(page, moved);
  await waitPose(page, requestedPose(page));
  await panel(page).getByRole('button', { name: 'Поділитися видом' }).click();
  const link = await getShare(page);
  expect(link.searchParams.get('snapshot')).toBe('fall-of-lamps');
  expect(link.searchParams.get('side')).toBe('before');
  expect(link.searchParams.get('t')).toBe('YL-1000');
  expect(distance(link.searchParams.get('cam')!.split(',').map(Number), moved)).toBeLessThan(0.035);
  await page.getByRole('button', { name: 'Закрити посилання' }).click();
  expect(await original.evaluate((node) => node === document.querySelector('.sheet canvas'))).toBe(
    true,
  );
  expect((await audit(page)).contexts).toBe(beforeAudit.contexts);
  expect((await audit(page)).lost).toBe(beforeAudit.lost);
  expect((await audit(page)).markers).toEqual([]);
  await page.goBack();
  await expect(page).toHaveURL(ordinaryUrl);
  await expect(panel(page)).toHaveCount(0);
  await expect(scene(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Númenor comparison preserves its western frame after the island is submerged', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'snapshot-audit', 'TA-3019&snapshot=downfall-numenor&side=before', {
    width: 1440,
    height: 900,
  });
  await selected(page, 'downfall-numenor', 'before', 'SA-3319');
  await waitPose(page, requestedPose(page));
  const original = (await canvas(page).elementHandle())!;
  const beforeAudit = await audit(page);
  const initial = await pose(page);
  const viewBox = await map(page).getAttribute('viewBox');
  const clip = await islandClip(page);
  const before = await image(page, clip);
  await capture(page, info, 'numenor-before');

  await sides(page).nth(1).click();
  await selected(page, 'downfall-numenor', 'after', 'SA-3320');
  await waitPose(page, initial);
  await expect(map(page)).toHaveAttribute('viewBox', viewBox!);
  await waitImageChange(page, before, clip, 0.015);
  await capture(page, info, 'numenor-after');
  expect(await original.evaluate((node) => node === document.querySelector('.sheet canvas'))).toBe(
    true,
  );
  expect((await audit(page)).contexts).toBe(beforeAudit.contexts);
  expect((await audit(page)).lost).toBe(beforeAudit.lost);
  expect((await audit(page)).markers).toEqual([]);

  await panel(page).getByRole('button', { name: 'Поділитися видом' }).click();
  const link = await getShare(page);
  await page.goto(link.href);
  await selected(page, 'downfall-numenor', 'after', 'SA-3320');
  await waitPose(page, initial);
  await expect(map(page)).toHaveAttribute('viewBox', viewBox!);
  expect(errors).toEqual([]);
});

test('ordinary map links restore actual pan and zoom, while invalid cam is safely ignored', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'snapshot-audit', 'TA-3019&keep=ordinary', { width: 1280, height: 800 });
  const baseline = await pose(page);
  const moved = await panZoom(page);
  expect(distance(baseline, moved)).toBeGreaterThan(5);
  await page.getByRole('button', { name: 'Поділитися видом карти' }).click();
  const link = await getShare(page);
  expect(link.searchParams.get('t')).toBe('TA-3019');
  expect(link.searchParams.get('keep')).toBe('ordinary');
  expect(link.searchParams.get('view')).toBeNull();
  expect(link.searchParams.get('cam')!.split(',')).toHaveLength(3);

  await page.goto(link.href);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await waitPose(page, moved);
  await capture(page, info, 'shared-map-restored');
  await expect(scene(page)).toHaveCount(0);

  await page.goto('/?t=TA-3019&cam=Infinity,0,-10');
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await waitPose(page, baseline);
  await expect(page.getByRole('button', { name: 'Історичні зрізи' })).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('flight links retain live orientation and mobile comparison controls remain usable', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, 'snapshot-audit', 'TA-3019&view=flight&cam=1240,940,700,0.65,0.2', {
    width: 390,
    height: 844,
  });
  const hud = page.locator('ac-free-flight-controls');
  await expect(hud).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.sheet.exploration[data-exploring="true"]')).toBeVisible();
  for (const title of ['Повернути праворуч', 'Підняти погляд', 'Наблизити']) {
    const button = hud.getByRole('button', { name: title, exact: true });
    await button.click();
  }
  await twoPaints(page);
  const reading = await hud.locator('.flight-state').innerText();
  expect(reading).toContain('Курс');
  expect(reading).toContain('Нахил');
  expect(reading).toContain('Масштаб');
  await page.getByRole('button', { name: 'Поділитися видом польоту' }).click();
  const link = await getShare(page);
  expect(link.searchParams.get('view')).toBe('flight');
  expect(link.searchParams.get('t')).toBe('TA-3019');
  const flightCam = link.searchParams.get('cam')!.split(',').map(Number);
  expect(flightCam).toHaveLength(5);
  expect(flightCam.every(Number.isFinite)).toBe(true);
  expect(distance(flightCam, [1240, 940, 700, 0.65, 0.2])).toBeGreaterThan(0.001);
  await page.goto(link.href);
  await expect(hud).toBeVisible({ timeout: 60_000 });
  // Camera damping may continue between reading the HUD and selecting Share.
  // Verify the actual captured pose by sharing the restored view again.
  await page.getByRole('button', { name: 'Поділитися видом польоту' }).click();
  const restored = await getShare(page);
  const restoredCam = restored.searchParams.get('cam')!.split(',').map(Number);
  expect(restoredCam).toHaveLength(5);
  expect(distance(restoredCam, flightCam)).toBeLessThan(0.035);
  await page.getByRole('button', { name: 'Закрити посилання' }).click();
  await capture(page, info, 'shared-flight-restored-mobile');
  await hud.getByRole('button', { name: 'Повернутися до карти' }).click();
  await expect(hud).toHaveCount(0);
  await expect(launcher(page)).toBeVisible();

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await launcher(page).click();
    await expect(choices(page)).toHaveCount(6);
    await choices(page).filter({ hasText: 'Затоплення Белеріанду' }).click();
    await selected(page, 'flooding-beleriand', 'before', 'FA-587');
    const bounds = await panel(page).evaluate((root) => {
      const viewport = document.documentElement;
      return {
        overflow:
          viewport.scrollWidth > viewport.clientWidth || root.scrollWidth > root.clientWidth,
        controls: Array.from(
          root.querySelectorAll<HTMLButtonElement>('.snapshot-side, .icon-button'),
        ).map((button) => {
          const rect = button.getBoundingClientRect();
          return [rect.width, rect.height, rect.left, rect.right];
        }),
      };
    });
    expect(bounds.overflow).toBe(false);
    for (const [w, h, left, right] of bounds.controls) {
      expect(w).toBeGreaterThanOrEqual(43.5);
      expect(h).toBeGreaterThanOrEqual(43.5);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width + 0.5);
    }
    await sides(page).nth(1).click();
    await selected(page, 'flooding-beleriand', 'after', 'FA-588');
    await capture(page, info, 'comparison-mobile-' + width);
    await panel(page).getByRole('button', { name: 'Закрити порівняння' }).click();
    await expect(panel(page)).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('short 320×568 comparison sheet scrolls through all six presets and restores each share opener', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?t=TA-3019&snapshot=list');
  await expect(choices(page)).toHaveCount(6);

  for (let index = 0; index < 6; index++) {
    await choices(page).nth(index).click();
    await expect(sides(page)).toHaveCount(2);
    await expect(sides(page).first()).toHaveAttribute('aria-pressed', 'true');
    await sides(page).nth(1).click();
    await expect(sides(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
    const sheet = panel(page);
    const summary = sheet.locator('.summary');
    const lastSource = sheet.locator('.sources li').last();
    for (const target of [summary, lastSource]) {
      await target.scrollIntoViewIfNeeded();
      const visible = await target.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const panelRect = element.closest('.snapshot-panel')!.getBoundingClientRect();
        return Math.min(rect.bottom, panelRect.bottom) - Math.max(rect.top, panelRect.top);
      });
      expect(visible).toBeGreaterThan(10);
    }
    expect(await sheet.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
      true,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );

    const panelShare = sheet.getByRole('button', { name: 'Поділитися видом' });
    await panelShare.click();
    await expect(share(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(share(page)).toHaveCount(0);
    await expect(panelShare).toBeFocused();

    // This separate entry point must restore focus to itself, not the button
    // inside the already-open historical snapshot sheet.
    if (index === 0) {
      const globalShare = page.getByRole('button', { name: 'Поділитися видом карти' });
      await globalShare.click();
      await expect(share(page)).toBeFocused();
      await page.getByRole('button', { name: 'Закрити посилання' }).click();
      await expect(globalShare).toBeFocused();
    }
    await sheet.getByRole('button', { name: 'До списку порівнянь' }).click();
    await expect(choices(page)).toHaveCount(6);
  }
});

test('comparison reset repeatedly restores one shared framing without changing the selected side', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/?snapshot=downfall-numenor&side=after&t=SA-3320');
  const reset = page.getByRole('button', { name: 'Початковий ракурс порівняння' });
  await expect(reset).toBeVisible();
  await expect.poll(() => params(page).get('cam')).toBe('100,745,3450');
  await twoPaints(page);
  const initial = await pose(page);

  for (let i = 0; i < 2; i++) {
    const moved = await panZoom(page);
    expect(distance(moved, initial)).toBeGreaterThan(5);
    await reset.click();
    await waitPose(page, initial);
    expect(params(page).get('cam')).toBe('100,745,3450');
    expect(params(page).get('side')).toBe('after');
    expect(params(page).get('t')).toBe('SA-3320');
  }
  await sides(page).first().click();
  await expect.poll(() => params(page).get('side')).toBe('before');
  await waitPose(page, initial);
  await panel(page).getByRole('button', { name: 'Поділитися видом' }).click();
  const link = await getShare(page);
  expect(link.searchParams.get('side')).toBe('before');
  expect(distance(link.searchParams.get('cam')!.split(',').map(Number), initial)).toBeLessThan(
    0.035,
  );
  await page.getByRole('button', { name: 'Закрити посилання' }).click();
  await panel(page).getByRole('button', { name: 'Закрити порівняння' }).click();
  await expect(page.getByRole('button', { name: 'Огляд епохи' })).toBeVisible();
});
