import { expect, test, type Page } from '@playwright/test';
import { audit, canvas, openAtlas, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 240_000 });

interface AtlasDraw {
  hasLens: boolean;
  resting: boolean;
  constantEventZero: boolean;
  flightLens?: number[];
  flightAzimuth?: number[];
  flightDepth?: number[];
  centre: number[];
  night: number[];
  eventId?: number[];
  phase?: number[];
  count: number;
  triangles: number;
}

interface FlightDraw extends AtlasDraw {
  hasLens: true;
  eventId: number[];
  flightLens: number[];
  flightAzimuth: number[];
}

// Observe uniforms of actual submitted atlas draws, keyed by active program.
// Merely seeing an HTML class or a CSS transform would not establish perspective.
async function observeFlight(page: Page) {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const locations = new WeakMap<WebGLUniformLocation, { program: WebGLProgram; name: string }>();
    const values = new WeakMap<WebGLProgram, Record<string, number[]>>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
    // The real RESTING land program uses compile-time eventId=0 and has
    // no perspective uniforms at all. Identify the actual attached ground
    // vertex source rather than invent uniform values for optimized fields.
    const sources = new WeakMap<WebGLShader, string>();
    const ground = new WeakMap<WebGLProgram, { resting: boolean; constantEventZero: boolean }>();
    const shaderSource = gl.shaderSource;
    gl.shaderSource = function (shader, source) {
      shaderSource.call(this, shader, source);
      sources.set(shader, source);
    };
    const attachShader = gl.attachShader;
    gl.attachShader = function (program, shader) {
      attachShader.call(this, program, shader);
      const source = sources.get(shader);
      if (
        !source ||
        !/varying\s+float\s+horizonFade\s*;/.test(source) ||
        !/uniform\s+vec4\s+flightLens\s*;/.test(source) ||
        !/coord\s*=\s*centre\s*\+\s*vec2\(position\.x,\s*-position\.y\)/.test(source)
      )
        return;
      const resting = /^\s*#define\s+RESTING(?:\s|$)/m.test(source);
      const constantEventZero =
        resting && /#ifdef\s+RESTING\s+const\s+int\s+eventId\s*=\s*0\s*;/.test(source);
      ground.set(program, { resting, constantEventZero });
    };
    const locate = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name);
      if (location) locations.set(location, { program, name });
      return location;
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      use.call(this, program);
      active.set(this, program);
    };
    const record = (location: WebGLUniformLocation | null, data: number[]) => {
      const entry = location && locations.get(location);
      if (
        !entry ||
        ![
          'flightLens',
          'flightAzimuth',
          'flightDepth',
          'centre',
          'night',
          'eventId',
          'phase',
        ].includes(entry.name)
      )
        return;
      let state = values.get(entry.program);
      if (!state) values.set(entry.program, (state = {}));
      state[entry.name] = data;
    };
    const scalar = gl.uniform1f;
    gl.uniform1f = function (location, x) {
      scalar.call(this, location, x);
      record(location, [x]);
    };
    const integer = gl.uniform1i;
    gl.uniform1i = function (location, x) {
      integer.call(this, location, x);
      record(location, [x]);
    };
    const v2 = gl.uniform2f;
    gl.uniform2f = function (location, x, y) {
      v2.call(this, location, x, y);
      record(location, [x, y]);
    };
    const v3 = gl.uniform3f;
    gl.uniform3f = function (location, x, y, z) {
      v3.call(this, location, x, y, z);
      record(location, [x, y, z]);
    };
    const v4 = gl.uniform4f;
    gl.uniform4f = function (location, x, y, z, w) {
      v4.call(this, location, x, y, z, w);
      record(location, [x, y, z, w]);
    };
    const a2 = gl.uniform2fv;
    gl.uniform2fv = function (location, value, ...args) {
      Reflect.apply(a2, this, [location, value, ...args]);
      record(location, Array.from(value).slice(0, 2));
    };
    const a3 = gl.uniform3fv;
    gl.uniform3fv = function (location, value, ...args) {
      Reflect.apply(a3, this, [location, value, ...args]);
      record(location, Array.from(value).slice(0, 3));
    };
    const a4 = gl.uniform4fv;
    gl.uniform4fv = function (location, value, ...args) {
      Reflect.apply(a4, this, [location, value, ...args]);
      record(location, Array.from(value).slice(0, 4));
    };
    let count = 0;
    const submitted = (context: WebGL2RenderingContext, mode: number, vertices: number) => {
      const program = active.get(context);
      const state = program && values.get(program);
      const c = context.canvas;
      if (!(c instanceof HTMLCanvasElement) || !c.matches('.sheet > canvas')) return;
      const classification = program && ground.get(program);
      if (classification && state?.['centre'] && state['night']) {
        const sample = {
          ...state,
          ...classification,
          hasLens: !!state['flightLens'],
          count: ++count,
          triangles: mode === context.TRIANGLES ? vertices / 3 : 0,
        };
        Object.assign(window, { __atlasDraw: sample });
        if (
          !classification.resting &&
          state['eventId'] &&
          state['flightLens'] &&
          state['flightAzimuth'] &&
          state['flightLens'][2] > 0
        )
          Object.assign(window, { __flightDraw: sample });
      }
    };
    const indexed = gl.drawElements;
    gl.drawElements = function (...args) {
      indexed.call(this, ...args);
      submitted(this, args[0], args[1]);
    };
    const linear = gl.drawArrays;
    gl.drawArrays = function (...args) {
      linear.call(this, ...args);
      submitted(this, args[0], args[2]);
    };
  });
}

const draw = (page: Page) =>
  page.evaluate(() => (window as unknown as { __flightDraw?: FlightDraw }).__flightDraw);
const atlasDraw = (page: Page) =>
  page.evaluate(() => (window as unknown as { __atlasDraw?: AtlasDraw }).__atlasDraw);
const launch = (page: Page) => page.locator('.flight-launch');
const surface = (page: Page) => page.locator('.flight-surface[tabindex="0"]');
const hud = (page: Page) => page.locator('ac-free-flight-controls');
const layer = (page: Page) => page.locator('svg.map > g[transform]');
const reading = (page: Page, title: string) => hud(page).locator('[title="' + title + '"]');
const separation = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

async function perspective(page: Page) {
  await expect(page.locator('.sheet.exploration[data-exploring="true"]')).toBeVisible({
    timeout: 60_000,
  });
  await expect(hud(page)).toBeVisible();
  await expect(surface(page)).toBeVisible();
  await expect
    .poll(async () => (await draw(page))?.flightLens[2] ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(0);
  const state = (await draw(page))!;
  expect(state.hasLens).toBe(true);
  expect(state.resting).toBe(false);
  // The actual perspective draw needs the displaced terrain grid.
  expect(state.triangles).toBeGreaterThan(1000);
  expect(state.constantEventZero).toBe(false);
  expect(state.flightLens.every(Number.isFinite)).toBe(true);
  expect(state.flightAzimuth.every(Number.isFinite)).toBe(true);
  expect(state.flightLens[3]).toBeGreaterThan(0);
  expect(state.eventId[0]).toBe(0);
  if (state.phase) expect(state.phase[0]).toBe(0);
  await expect(scene(page)).toHaveCount(0);
  await expect(
    page.locator(
      'canvas[data-cinematic-stage],canvas[data-cinematic-stage-state],canvas[data-geography-phase]',
    ),
  ).toHaveCount(0);
  return state;
}
async function changed(
  page: Page,
  previous: FlightDraw,
  field: 'centre' | 'flightLens' | 'flightAzimuth' | 'flightDepth',
) {
  await expect
    .poll(
      async () => {
        const value = await draw(page);
        return value && value.count > previous.count && value[field] && previous[field]
          ? separation(value[field]!, previous[field]!)
          : 0;
      },
      { timeout: 15_000 },
    )
    .toBeGreaterThan(0.0001);
  return perspective(page);
}
async function screenshot(page: Page, name: string) {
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
async function flat(page: Page) {
  await expect
    .poll(
      async () => {
        const current = await atlasDraw(page);
        const lastFlight = await draw(page);
        return (
          !!current &&
          current.resting &&
          current.constantEventZero &&
          current.triangles === 2 &&
          (!current.hasLens || current.flightLens?.[2] === 0) &&
          (!lastFlight || current.count > lastFlight.count)
        );
      },
      { timeout: 20_000 },
    )
    .toBe(true);
}

async function normal(page: Page, transform?: string | null) {
  await expect(hud(page)).toHaveCount(0);
  await expect(surface(page)).toHaveCount(0);
  await expect(page.locator('.sheet.relief')).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('view')).toBeNull();
  await flat(page);
  if (transform) await expect(layer(page)).toHaveAttribute('transform', transform);
  await expect(page.getByRole('combobox', { name: 'Пошук місця' })).toBeVisible();
}

test('real relief flight responds to pan, rotate, pitch and zoom and restores the exact atlas camera', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await observeFlight(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await openAtlas(page, 'free-flight-audit', 'TA-3019', { width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  // Explicit night overrides a light OS; the actual terrain uniform must agree.
  await page.locator('summary[aria-label="Стиль оформлення"]').click();
  await page.getByRole('button', { name: 'Нічний атлас', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ac-theme', 'night');
  await page.getByRole('button', { name: 'Наблизити', exact: true }).click();
  await twoPaints(page);
  const original = (await canvas(page).elementHandle())!,
    before = await audit(page),
    transform = await layer(page).getAttribute('transform'),
    prior = page.url();
  await flat(page);
  await launch(page).click();
  await expect.poll(() => new URL(page.url()).searchParams.get('view')).toBe('flight');
  const initial = await perspective(page);
  expect(initial.night[0]).toBe(1);
  await expect(surface(page)).toBeFocused();
  await expect(page.locator('svg.map')).toHaveCSS('visibility', 'hidden');
  await expect(page.locator('ac-time-scale')).toBeHidden();
  await screenshot(page, 'flight-initial-desktop');
  let state = initial;
  for (const key of ['w', 'a', 'd']) {
    await surface(page).press(key);
    state = await changed(page, state, 'centre');
  }
  const bearing = await reading(page, 'Напрямок камери').innerText();
  for (const key of ['q', 'e']) {
    await surface(page).press(key);
    state = await changed(page, state, 'flightAzimuth');
  }
  await surface(page).press('e');
  state = await changed(page, state, 'flightAzimuth');
  await expect(reading(page, 'Напрямок камери')).not.toHaveText(bearing);
  const pitch = await reading(page, 'Нахил камери від вертикалі').innerText();
  await surface(page).press('r');
  state = await changed(page, state, 'flightLens');
  await expect(reading(page, 'Нахил камери від вертикалі')).not.toHaveText(pitch);
  await surface(page).press('f');
  state = await changed(page, state, 'flightLens');
  // Drag over actual uncovered flight viewport, not the HUD.
  const box = (await surface(page).boundingBox())!;
  const x = box.x + box.width * 0.65,
    y = box.y + box.height * 0.38;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 110, y + 45, { steps: 5 });
  await page.mouse.up();
  state = await changed(page, state, 'centre');
  const zoom = await reading(page, 'Відносний масштаб карти').innerText();
  await page.mouse.wheel(0, -280);
  state = await changed(page, state, 'flightLens');
  await expect(reading(page, 'Відносний масштаб карти')).not.toHaveText(zoom);
  await hud(page).getByRole('button', { name: 'Віддалити', exact: true }).click();
  await changed(page, state, 'flightLens');
  // Several turns and pitch changes give independently inspectable real pixels.
  for (let i = 0; i < 5; i++)
    await hud(page).getByRole('button', { name: 'Повернути праворуч' }).click();
  for (let i = 0; i < 3; i++)
    await hud(page).getByRole('button', { name: 'Підняти погляд' }).click();
  for (let i = 0; i < 3; i++)
    await hud(page).getByRole('button', { name: 'Наблизити', exact: true }).click();
  await perspective(page);
  await screenshot(page, 'flight-rotated-closer-desktop');
  expect(await original.evaluate((node) => node === document.querySelector('.sheet canvas'))).toBe(
    true,
  );
  expect((await audit(page)).contexts).toBe(before.contexts);
  expect((await audit(page)).lost).toBe(before.lost);
  expect((await audit(page)).markers).toEqual([]);
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  // Keyboard navigation is active in flight controls, not in the share sheet.
  await page.getByRole('button', { name: 'Поділитися видом польоту' }).click();
  const closeShare = page.getByRole('button', { name: 'Закрити посилання' });
  await closeShare.focus();
  const frozen = await perspective(page);
  await closeShare.press('w');
  await closeShare.press('ArrowLeft');
  await twoPaints(page);
  expect(separation((await perspective(page)).centre, frozen.centre)).toBeLessThan(0.0001);
  await closeShare.click();
  await surface(page).focus();
  await surface(page).press('w');
  await changed(page, frozen, 'centre');
  await page.keyboard.press('Escape');
  await normal(page, transform);
  await expect(page).toHaveURL(prior);
  await expect(launch(page)).toBeFocused();
  await screenshot(page, 'flight-returned-map');
  await launch(page).click();
  await perspective(page);
  await page.goBack();
  await normal(page, transform);
  await expect(page).toHaveURL(prior);
  expect(await original.evaluate((node) => node === document.querySelector('.sheet canvas'))).toBe(
    true,
  );
  expect((await audit(page)).contexts).toBe(before.contexts);
  expect(errors).toEqual([]);
});

async function compact(page: Page) {
  const data = await hud(page).evaluate((root) => {
    const bounds = (element: Element) => {
      const b = element.getBoundingClientRect();
      return {
        left: b.left,
        right: b.right,
        top: b.top,
        bottom: b.bottom,
        width: b.width,
        height: b.height,
      };
    };
    return {
      hud: bounds(root),
      controls: [...root.querySelectorAll('button,summary')]
        .filter((e) => e.getClientRects().length > 0)
        .map(bounds),
      overflow: root.scrollWidth - root.clientWidth,
      rootOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  const viewport = page.viewportSize()!;
  expect(data.overflow).toBeLessThanOrEqual(1);
  expect(data.rootOverflow).toBeLessThanOrEqual(1);
  expect(data.hud.left).toBeGreaterThanOrEqual(0);
  expect(data.hud.right).toBeLessThanOrEqual(viewport.width + 1);
  expect(data.hud.top).toBeGreaterThanOrEqual(0);
  expect(data.hud.bottom).toBeLessThanOrEqual(viewport.height + 1);
  for (const b of data.controls) {
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.right).toBeLessThanOrEqual(viewport.width + 1);
    expect(b.bottom).toBeLessThanOrEqual(viewport.height + 1);
  }
}

test('mobile free flight uses real perspective and touch-sized overlay controls at 390 and 320', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await observeFlight(page);
  await openAtlas(page, 'flight-audit', 'TA-3019&view=flight', { width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const original = (await canvas(page).elementHandle())!,
    before = await audit(page);
  let state = await perspective(page);
  await compact(page);
  await screenshot(page, 'flight-phone-390');
  await hud(page).getByRole('button', { name: 'Рух уперед' }).click();
  state = await changed(page, state, 'centre');
  await hud(page).getByRole('button', { name: 'Повернути праворуч' }).click();
  state = await changed(page, state, 'flightAzimuth');
  await hud(page).getByRole('button', { name: 'Наблизити', exact: true }).click();
  await changed(page, state, 'flightLens');
  await page.setViewportSize({ width: 320, height: 568 });
  await perspective(page);
  await compact(page);
  const compactExit = hud(page).getByRole('button', { name: 'Повернутися до карти' });
  await expect(compactExit.locator('.label-short')).toBeVisible();
  await expect(compactExit.locator('.label-long')).toBeHidden();
  const header = await hud(page).locator('.flight-head').boundingBox();
  expect(header!.height).toBeLessThan(50);
  await screenshot(page, 'flight-phone-320');
  expect(await original.evaluate((node) => node === document.querySelector('.sheet canvas'))).toBe(
    true,
  );
  expect((await audit(page)).contexts).toBe(before.contexts);
  await hud(page).getByRole('button', { name: 'Повернутися до карти' }).click();
  await normal(page);
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  expect(errors).toEqual([]);
});

test('selected historical landmark can open the existing 3D city viewer and return without a date change', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await observeFlight(page);
  await openAtlas(page, 'flight-audit', 'TA-3019&place=minas-tirith&view=flight', {
    width: 1440,
    height: 900,
  });
  await perspective(page);
  await expect(hud(page).locator('.landmark')).toContainText('Мінас-Тіріт');
  await page.setViewportSize({ width: 320, height: 568 });
  await perspective(page);
  await compact(page);
  const cityButton = hud(page).getByRole('button', { name: 'Відкрити 3D-модель місця' });
  await expect(cityButton.locator('.label-short')).toBeVisible();
  await expect(cityButton.locator('.label-long')).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await cityButton.click();
  await expect.poll(() => new URL(page.url()).searchParams.get('view')).toBe('3d');
  await expect(page.getByRole('dialog', { name: 'Мінас-Тіріт' })).toBeVisible();
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('canvas')).toBeVisible({ timeout: 90_000 });
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  await page.getByRole('button', { name: 'Назад на карту' }).click();
  await normal(page);
  await expect(page.getByRole('complementary', { name: 'Мінас-Тіріт' })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  expect(errors).toEqual([]);
});

test('nearby guidance follows the actual atlas target and heading without claiming distance in kilometres', async ({
  page,
}) => {
  await observeFlight(page);
  await openAtlas(page, 'flight-audit', 'TA-3019&view=flight&cam=1230,940,180,0.66,0', {
    width: 390,
    height: 844,
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let state = await perspective(page);
  const guide = hud(page).locator('.landmark-guide');
  await expect(hud(page).locator('.landmark')).toContainText('Мінас-Тіріт');
  await expect(guide).toHaveText('≈ 5 од. карти · праворуч');
  await compact(page);
  await screenshot(page, 'flight-landmark-east-phone');
  for (let i = 0; i < 6; i++) {
    await hud(page).getByRole('button', { name: 'Повернути праворуч' }).click();
    state = await changed(page, state, 'flightAzimuth');
  }
  await expect(hud(page).locator('.landmark')).toContainText('Мінас-Тіріт');
  await expect(guide).toHaveText('≈ 5 од. карти · попереду');
  await page.setViewportSize({ width: 320, height: 568 });
  await compact(page);
  await screenshot(page, 'flight-landmark-forward-compact');
  await hud(page).getByRole('button', { name: 'Повернутися до карти' }).click();
  await normal(page);
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
});

test('an unavailable WebGL context gracefully canonicalizes direct flight to ordinary engraving', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (/^webgl2?$|^experimental-webgl$/.test(type)) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto('/?t=TA-3019&place=minas-tirith&view=flight');
  await expect
    .poll(() => new URL(page.url()).searchParams.get('view'), { timeout: 30_000 })
    .toBeNull();
  await expect(page.getByRole('status').filter({ hasText: '3D-політ недоступний' })).toBeVisible();
  await expect(hud(page)).toHaveCount(0);
  await expect(page.locator('svg.map')).toBeVisible();
  await expect(launch(page)).toBeDisabled();
  await expect(page.getByRole('complementary', { name: 'Мінас-Тіріт' })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  expect(errors).toEqual([]);
});

test('flat early atlas retains depth for its actual monuments and plumes', async ({ page }) => {
  await observeFlight(page);
  for (const date of ['YL-900', 'YT-1497']) {
    await page.goto('/?t=' + date + '&cam=400,400,1400,0,0');
    await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
    await expect
      .poll(async () => (await atlasDraw(page))?.triangles, { timeout: 20_000 })
      .toBeGreaterThan(1000);
    const sample = (await atlasDraw(page))!;
    expect(sample.resting).toBe(true);
    expect(sample.constantEventZero).toBe(true);
  }
});

test('world chapter uses displaced terrain and restores the two-triangle atlas after skip', async ({
  page,
}) => {
  await observeFlight(page);
  await openAtlas(page, 'world-grid-audit', 'SA-3300', { width: 390, height: 844 });
  await flat(page);
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(scene(page)).toBeVisible();
  // Read actual submitted geography, not local-scene geometry or caption state.
  await expect.poll(async () => (await draw(page))?.eventId[0], { timeout: 90_000 }).toBe(5);
  expect((await draw(page))!.triangles).toBeGreaterThan(1000);
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await expect(scene(page)).toHaveCount(0);
  await flat(page);
});
