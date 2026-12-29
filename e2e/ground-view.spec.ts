import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 240_000 });
test.use({ hasTouch: true });

interface CameraDraw {
  eye: number[];
  projection: number[];
  view: number[];
  ground: string | null;
}

/** Inspect the uniforms of actual submitted model draws. This also catches a
 * UI which selects the chip but accidentally leaves the old orbit camera. */
async function observeCamera(page: Page) {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const info = new WeakMap<WebGLUniformLocation, { program: WebGLProgram; name: string }>();
    const values = new WeakMap<WebGLProgram, Partial<CameraDraw>>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
    const locate = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name);
      if (location) info.set(location, { program, name });
      return location;
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      use.call(this, program);
      active.set(this, program);
    };
    const record = (location: WebGLUniformLocation | null, data: number[]) => {
      const entry = location && info.get(location);
      if (!entry) return;
      let state = values.get(entry.program);
      if (!state) values.set(entry.program, (state = {}));
      if (entry.name === 'cameraPosition') state.eye = data;
      if (entry.name === 'projectionMatrix') state.projection = data;
      if (entry.name === 'viewMatrix') state.view = data;
    };
    const vec = gl.uniform3f;
    gl.uniform3f = function (location, x, y, z) {
      vec.call(this, location, x, y, z);
      record(location, [x, y, z]);
    };
    const array = gl.uniform3fv;
    gl.uniform3fv = function (location, value, ...rest) {
      Reflect.apply(array, this, [location, value, ...rest]);
      record(location, Array.from(value).slice(0, 3));
    };
    const matrix = gl.uniformMatrix4fv;
    gl.uniformMatrix4fv = function (location, transpose, value, ...rest) {
      Reflect.apply(matrix, this, [location, transpose, value, ...rest]);
      record(location, Array.from(value).slice(0, 16));
    };
    function submitted(context: WebGL2RenderingContext) {
      const canvas = context.canvas;
      const program = active.get(context);
      const state = program && values.get(program);
      if (!(canvas instanceof HTMLCanvasElement) || !canvas.closest('ac-model-viewer')) return;
      if (state?.eye && state.projection && state.view) {
        Object.assign(window, {
          __groundCamera: { ...state, ground: canvas.getAttribute('data-ground-view') },
        });
      }
    }
    const indexed = gl.drawElements;
    gl.drawElements = function (...args) {
      indexed.call(this, ...args);
      submitted(this);
    };
    const sequential = gl.drawArrays;
    gl.drawArrays = function (...args) {
      sequential.call(this, ...args);
      submitted(this);
    };
  });
}

const camera = (page: Page) =>
  page.evaluate(() => (window as unknown as { __groundCamera?: CameraDraw }).__groundCamera);
const separation = (a: number[], b: number[]) =>
  Math.max(...a.map((value, i) => Math.abs(value - b[i])));

for (const item of [
  {
    slug: 'minas-tirith',
    title: 'На підході до брами',
    overview: 'Усе місто',
    eye: [565, 2.43, -15],
    route: '/?t=TA-3019&place=minas-tirith&view=3d',
  },
  {
    slug: 'rivendell',
    title: 'На терасі',
    overview: 'Уся долина',
    eye: [-10, 30.38, -34],
    route: '/mistsia/rivendell',
  },
]) {
  test(`${item.slug}: a mobile standing camera looks and zooms without moving through the model, then restores orbit`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await observeCamera(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(item.route);
    const viewer = page.locator('ac-model-viewer');
    if (item.slug === 'rivendell')
      await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    const canvas = viewer.locator('canvas');
    await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
      timeout: 90_000,
    });
    const original = (await canvas.elementHandle())!;
    const button = viewer.getByRole('button', { name: item.title, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas).toHaveAttribute('data-ground-view', 'active');
    await expect
      .poll(
        async () => {
          const draw = await camera(page);
          return draw?.ground === 'active' ? separation(draw.eye, item.eye) : 999;
        },
        { timeout: 45_000 },
      )
      .toBeLessThan(0.2);
    const before = (await camera(page))!;
    await expect(canvas).toHaveAttribute('tabindex', '0');
    expect(await canvas.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');

    // Keyboard pitch changes the actual rendered direction but not the eye.
    await canvas.focus();
    await canvas.press('ArrowUp');
    await expect
      .poll(async () => separation((await camera(page))!.view, before.view))
      .toBeGreaterThan(0.02);
    expect(separation((await camera(page))!.eye, before.eye)).toBeLessThan(0.002);

    const cdp = await page.context().newCDPSession(page);
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + Math.min(box.height * 0.4, 135);
    // Real mobile drag turns the look from its fixed station.
    const initialLook = (await camera(page))!.view;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + 40, y: y + 12, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect
      .poll(async () => separation((await camera(page))!.view, initialLook))
      .toBeGreaterThan(0.02);
    expect(separation((await camera(page))!.eye, before.eye)).toBeLessThan(0.002);

    const initialProjection = (await camera(page))!.projection[5];
    const touch = (spread: number) => [
      { x: x - spread, y, id: 1 },
      { x: x + spread, y, id: 2 },
    ];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(25) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(45) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect
      .poll(async () => (await camera(page))!.projection[5], { timeout: 35_000 })
      .toBeGreaterThan(initialProjection * 1.15);
    expect(separation((await camera(page))!.eye, before.eye)).toBeLessThan(0.002);

    await viewer.getByRole('button', { name: 'Відновити початковий ракурс' }).click();
    await expect
      .poll(async () => separation((await camera(page))!.projection, before.projection))
      .toBeLessThan(0.002);
    await expect
      .poll(async () => separation((await camera(page))!.view, before.view))
      .toBeLessThan(0.002);
    expect(separation((await camera(page))!.eye, before.eye)).toBeLessThan(0.002);

    await viewer.getByRole('button', { name: item.overview, exact: true }).click();
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(canvas).not.toHaveAttribute('data-ground-view', 'active');
    await expect
      .poll(async () => {
        const draw = await camera(page);
        return draw?.ground === null ? separation(draw.eye, before.eye) : 0;
      })
      .toBeGreaterThan(100);
    expect(
      await original.evaluate((el) => el === document.querySelector('ac-model-viewer canvas')),
    ).toBe(true);
    expect(errors).toEqual([]);
  });
}
