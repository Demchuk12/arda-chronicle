import { expect, test, type Page } from '@playwright/test';

interface AmbientAudit {
  callbacks: number;
  empty: number;
  painted: number;
  draws: number;
  time: number;
}

const audit = (page: Page) =>
  page.evaluate(() => (window as unknown as { __ambientAudit: AmbientAudit }).__ambientAudit);

test('resting relief schedules painted frames without polling idle RAFs, and still reacts to map controls', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    // Exercise the actual ambient path even on SwiftShader, which normally
    // disables ambient motion. This observes submitted draws, not hardware FPS.
    const gl = WebGL2RenderingContext.prototype;
    const extension = gl.getExtension;
    gl.getExtension = function (name: string) {
      return name === 'WEBGL_debug_renderer_info' ? null : extension.call(this, name);
    } as typeof extension;
    const stats: AmbientAudit = { callbacks: 0, empty: 0, painted: 0, draws: 0, time: -1 };
    const locs = new WeakMap<WebGLUniformLocation, WebGLProgram>();
    const times = new WeakMap<WebGLProgram, number>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram>();
    const locate = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const loc = locate.call(this, program, name);
      if (loc && name === 'time') locs.set(loc, program);
      return loc;
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      use.call(this, program);
      if (program) active.set(this, program);
    };
    const scalar = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      scalar.call(this, location, value);
      const program = location && locs.get(location);
      if (program) times.set(program, value);
    };
    Object.assign(window, { __ambientAudit: stats });
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback: FrameRequestCallback) =>
      raf.call(window, (now) => {
        const before = stats.draws;
        callback(now);
        stats.callbacks++;
        if (stats.draws > before) stats.painted++;
        else stats.empty++;
      });
    const draw = gl.drawElements;
    gl.drawElements = function (mode, count, ...args) {
      draw.call(this, mode, count, ...args);
      if (
        mode === this.TRIANGLES &&
        count === 6 &&
        this.canvas instanceof HTMLCanvasElement &&
        this.canvas.matches('.sheet canvas')
      ) {
        stats.draws++;
        const program = active.get(this);
        if (program) stats.time = times.get(program) ?? -1;
      }
    };
  });
  // A wide overview needs no delayed local tile, so measure a settled map.
  await page.goto('/?t=TA-3019&cam=1330,930,1300,0,0');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  const relief = page.locator('.sheet.relief');
  await expect(relief).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(async () => (await audit(page)).draws, { timeout: 30_000 }).toBeGreaterThan(5);
  await page.evaluate(() =>
    Object.assign((window as unknown as { __ambientAudit: AmbientAudit }).__ambientAudit, {
      callbacks: 0,
      empty: 0,
      painted: 0,
      draws: 0,
    }),
  );
  await expect.poll(async () => (await audit(page)).draws, { timeout: 30_000 }).toBeGreaterThan(12);
  const idle = await audit(page);
  expect(idle.painted).toBeGreaterThan(10);
  // A few unrelated UI RAFs are fine; the renderer must not spend the
  // majority of its callbacks polling a 65 ms threshold between paints.
  expect(idle.empty).toBeLessThan(idle.painted / 2);

  // Headless Chromium keeps both tabs 'visible'; drive the real document
  // visibility listener with a controlled value while observing actual GL.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(400);
  const hidden = (await audit(page)).draws;
  await page.waitForTimeout(400);
  expect((await audit(page)).draws).toBe(hidden);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect
    .poll(async () => (await audit(page)).draws, { timeout: 30_000 })
    .toBeGreaterThan(hidden + 2);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Wait for the actual frozen shader time, not an arbitrary delay: on a
  // contended software GPU the media-change repaint may take over 500 ms.
  await expect.poll(async () => (await audit(page)).time, { timeout: 30_000 }).toBe(0);
  await expect
    .poll(
      async () => {
        const before = (await audit(page)).draws;
        await page.waitForTimeout(500);
        return (await audit(page)).draws - before;
      },
      { timeout: 5_000 },
    )
    .toBe(0);
  const frozen = (await audit(page)).draws;

  // A real user control must repaint even with no ambient loop.
  await page.getByRole('button', { name: 'Наблизити' }).click();
  await expect.poll(async () => (await audit(page)).draws).toBeGreaterThan(frozen);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const resumed = (await audit(page)).draws;
  await expect
    .poll(async () => (await audit(page)).draws, { timeout: 30_000 })
    .toBeGreaterThan(resumed + 2);

  const controls = page.locator('.layers-menu summary');
  await controls.click();
  const panel = page.locator('.layer-panel');
  await panel.getByRole('radio', { name: 'Гравюра' }).check();
  await expect(relief).toHaveCount(0);
  await page.waitForTimeout(400);
  const engraved = (await audit(page)).draws;
  await page.waitForTimeout(400);
  expect((await audit(page)).draws).toBe(engraved);
  await panel.getByRole('radio', { name: 'Рельєф' }).check();
  if (await panel.isVisible()) await controls.click();
  await expect(relief).toBeVisible({ timeout: 60_000 });
  await expect
    .poll(async () => (await audit(page)).draws, { timeout: 30_000 })
    .toBeGreaterThan(engraved + 2);
  expect(errors).toEqual([]);
});

test('software relief repaints every explicit theme change even inside the former 65 ms gate', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await page.addInitScript(() => {
    localStorage.setItem('arda-theme', 'parchment');
    const gl = WebGL2RenderingContext.prototype;
    // Keep actual WebGL draws, but exercise the no-ambient software branch
    // even on hardware runners that report a different renderer name.
    const extension = gl.getExtension;
    gl.getExtension = function (name: string) {
      const result = extension.call(this, name);
      return name === 'WEBGL_debug_renderer_info'
        ? (result ?? { UNMASKED_RENDERER_WEBGL: 0x9246 })
        : result;
    } as typeof extension;
    const parameter = gl.getParameter;
    gl.getParameter = function (name: number) {
      return name === 0x9246 ? 'SwiftShader test path' : parameter.call(this, name);
    };
    const locs = new WeakMap<WebGLUniformLocation, WebGLProgram>();
    const grades = new WeakMap<WebGLProgram, number>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram>();
    const locate = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const loc = locate.call(this, program, name);
      if (loc && name === 'night') locs.set(loc, program);
      return loc;
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      use.call(this, program);
      if (program) active.set(this, program);
    };
    const scalar = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      scalar.call(this, location, value);
      const program = location && locs.get(location);
      if (program) grades.set(program, value);
    };
    const stats = { count: 0, grade: -1 };
    Object.assign(window, { __softwareDraw: stats });
    const draw = gl.drawElements;
    gl.drawElements = function (mode, count, ...args) {
      draw.call(this, mode, count, ...args);
      const program = active.get(this);
      if (
        program &&
        grades.has(program) &&
        count === 6 &&
        this.canvas instanceof HTMLCanvasElement &&
        this.canvas.matches('.sheet canvas')
      ) {
        stats.count++;
        stats.grade = grades.get(program)!;
      }
    };
  });
  await page.goto('/?t=TA-3019&cam=1330,930,1300,0,0');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  const paint = () =>
    page.evaluate(
      () =>
        (window as unknown as { __softwareDraw: { count: number; grade: number } }).__softwareDraw,
    );
  await expect.poll(async () => (await paint()).grade).toBe(0);
  // Let any optional texture uploads finish before deliberately holding the
  // app clock. The browser still paints real frames, but two explicit theme
  // changes now provably occur within the old 65 ms gate.
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const fixed = performance.now() + 1000;
    Object.defineProperty(performance, 'now', { value: () => fixed, configurable: true });
  });
  try {
    const control = page.locator('summary[aria-label="Стиль оформлення"]');
    await control.click();
    await page.getByRole('button', { name: 'Нічний атлас', exact: true }).click();
    await expect.poll(async () => (await paint()).grade).toBe(1);
    const night = (await paint()).count;
    await control.click();
    await page.getByRole('button', { name: 'Пергамент', exact: true }).click();
    await expect.poll(async () => (await paint()).grade).toBe(0);
    expect((await paint()).count).toBeGreaterThan(night);
  } finally {
    await page.evaluate(() => Reflect.deleteProperty(performance, 'now'));
  }
});
