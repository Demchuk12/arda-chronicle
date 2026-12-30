import { expect, test, type Page } from '@playwright/test';
import {
  audit,
  canvas,
  controlStageModule,
  observeStageModule,
  openAtlas,
  restore,
  scene,
  twoPaints,
} from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

const STAGE = 'lamps-local';
const MODULE = 'arda-local-fall-of-lamps-stage';
const before = 'YL-900';
const after = 'YT-1';
const progress = (page: Page) => scene(page).getByRole('progressbar');
const pause = (page: Page) => scene(page).getByRole('button', { name: 'Призупинити' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });

async function stepForward(page: Page) {
  await page.getByRole('button', { name: 'Дерева', exact: true }).click();
  await expect(page).toHaveURL(/t=YT-1(?:&|$)/);
}

async function forward(page: Page) {
  await stepForward(page);
  await expect(scene(page).getByText('Падіння Світильників', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
}

interface CapturedLampFrame {
  radius: number;
  png: string;
}

interface LampFrameTrace {
  directions: number[];
  covers: number[];
  shockRadii: number[];
  progress: number | null;
}

/**
 * Read actual shader state on submitted draws. The terrain's lampsDirection
 * is +1 at Illuin and -1 at Ormal; the optical cut shader's cover=1 is
 * completely opaque. Read cached values at draw time, not just uploads:
 * Three can skip a uniform write when an already-set value is reused.
 */
async function installLampsEditAudit(page: Page, capture = false) {
  await page.addInitScript((capture) => {
    const trace: LampFrameTrace[] = [];
    const pictures: Record<string, CapturedLampFrame> = {};
    Object.assign(window, { __lampEditFrames: trace, __lampPictures: pictures });
    if (capture) {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: unknown[]
      ) {
        if (type === 'webgl2')
          args[0] = { ...(args[0] as object | undefined), preserveDrawingBuffer: true };
        return Reflect.apply(getContext, this, [type, ...args]);
      } as typeof HTMLCanvasElement.prototype.getContext;
    }
    const locations = new WeakMap<
      WebGLUniformLocation,
      { program: WebGLProgram; name: 'lampsDirection' | 'lampsShockRadius' | 'cover' }
    >();
    interface Draw {
      lampsDirection?: number;
      lampsShockRadius?: number;
      cover?: number;
    }
    const values = new WeakMap<WebGLProgram, Draw>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
    const draws: Draw[] = [];
    const gl = WebGL2RenderingContext.prototype;

    const getLocation = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (
        location &&
        (name === 'lampsDirection' || name === 'lampsShockRadius' || name === 'cover')
      )
        locations.set(location, { program, name });
      return location;
    };
    const useProgram = gl.useProgram;
    gl.useProgram = function (program) {
      useProgram.call(this, program);
      active.set(this, program);
    };
    const uniform = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      const field = location && locations.get(location);
      if (field) {
        const state = values.get(field.program) ?? {};
        state[field.name] = value;
        values.set(field.program, state);
      }
      return uniform.call(this, location, value);
    };
    const methods = gl as unknown as Record<string, (...args: unknown[]) => unknown>;
    for (const name of [
      'drawElements',
      'drawArrays',
      'drawElementsInstanced',
      'drawArraysInstanced',
    ]) {
      const actual = methods[name];
      methods[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        const result = Reflect.apply(actual, this, args);
        const program = active.get(this);
        const state = program && values.get(program);
        if (state) draws.push({ ...state });
        return result;
      };
    }

    const frame = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) =>
      frame.call(window, (now) => {
        const first = draws.length;
        callback(now);
        const surface = document.querySelector<HTMLCanvasElement>(
          'canvas[data-cinematic-stage="lamps-local"]',
        );
        if (!surface) return;
        const current = draws.slice(first);
        const directions = current.flatMap((draw) =>
          draw.lampsDirection === undefined ? [] : [draw.lampsDirection],
        );
        const covers = current.flatMap((draw) => (draw.cover === undefined ? [] : [draw.cover]));
        const shockRadii = current.flatMap((draw) =>
          draw.lampsShockRadius === undefined ? [] : [draw.lampsShockRadius],
        );
        // Record the exact images actually submitted for the required South
        // phases, never synthetic frames or a screenshot taken a beat later.
        if (
          capture &&
          directions.some((direction) => direction < -0.9) &&
          covers.every((cover) => cover < 0.001)
        ) {
          for (const [name, target] of [
            ['ormal-early', 610.471947],
            ['ormal-middle', 979.476523],
            ['ormal-regional', 1247.552752],
          ] as const) {
            const renderedRadius = shockRadii.find((radius) => Math.abs(radius - target) < 0.02);
            if (!pictures[name] && renderedRadius !== undefined)
              pictures[name] = { radius: renderedRadius, png: surface.toDataURL('image/png') };
          }
        }
        if (directions.length || covers.length)
          trace.push({
            directions,
            covers,
            shockRadii,
            progress: document.querySelector('ac-scene-caption progress')?.value ?? null,
          });
      });
  }, capture);
}

async function renderedLampsEdit(page: Page) {
  return page.evaluate(
    () => (window as unknown as { __lampEditFrames: LampFrameTrace[] }).__lampEditFrames,
  );
}

async function prepareLocalPicture(page: Page) {
  // If the optional scene is still compiling when the first map picture is
  // painted, pause with the genuine UI before its intentional deadline.
  const prepared = await page.waitForFunction(
    () => {
      const dialog = document.querySelector('ac-scene-caption');
      const button = [...(dialog?.querySelectorAll('button') ?? [])].find(
        (candidate) => candidate.textContent?.trim() === 'Призупинити',
      );
      if (!button || button.disabled) return false;
      const stageState = document
        .querySelector('.sheet canvas')
        ?.getAttribute('data-cinematic-stage-state');
      if (stageState !== 'loading') return 'already-prepared';
      button.click();
      return 'paused';
    },
    undefined,
    { timeout: 60_000, polling: 'raf' },
  );
  if ((await prepared.jsonValue()) === 'paused') {
    await expect(resume(page)).toBeVisible();
    await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'ready', {
      timeout: 45_000,
    });
    await resume(page).click();
  }
}

async function pauseAtBeat(page: Page, expectedCaptions: readonly string[]) {
  // One browser-frame observation is important on software GPUs: an independent
  // Playwright actionability wait can run after the entire visible local window.
  // This clicks the genuine pause control, without changing the application clock.
  await page.waitForFunction(
    ({ stage, expectedCaptions }) => {
      const canvas = document.querySelector('.sheet canvas');
      const dialog = document.querySelector('ac-scene-caption');
      const progress = dialog?.querySelector('progress');
      if (!progress) return false;
      if (
        canvas?.getAttribute('data-cinematic-stage') !== stage ||
        !expectedCaptions.includes(dialog?.querySelector('.active-beat')?.textContent?.trim() ?? '')
      )
        return false;
      const button = [...dialog!.querySelectorAll('button')].find(
        (candidate) => candidate.textContent?.trim() === 'Призупинити',
      );
      if (!button || button.disabled) return false;
      button.click();
      return true;
    },
    { stage: STAGE, expectedCaptions },
    { timeout: 60_000, polling: 'raf' },
  );
}

for (const [device, viewport] of [
  ['mobile', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test(
    'The Fall of the Lamps scene is loaded on demand, pauses and resumes in the same renderer on ' +
      device,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const lazy = observeStageModule(page, MODULE);
      const mordor = observeStageModule(page, 'arda-local-mordor-stage');
      const numenor = observeStageModule(page, 'arda-local-numenor-stage');
      const trees = observeStageModule(page, 'arda-local-two-trees-stage');
      const wrath = observeStageModule(page, 'arda-local-war-of-wrath-stage');
      const rise = observeStageModule(page, 'arda-local-numenor-rise-stage');
      if (device === 'desktop') await installLampsEditAudit(page);
      await openAtlas(page, STAGE, before, viewport);
      expect(await lazy()).toEqual([]);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      expect(await trees()).toEqual([]);
      expect(await wrath()).toEqual([]);
      expect(await rise()).toEqual([]);
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      expect(initial.contexts).toBeGreaterThan(0);

      await forward(page);
      await prepareLocalPicture(page);
      const north = ['Іллуїн · північний Світильник', 'Падіння Іллуїна'] as const;
      await pauseAtBeat(page, north);
      const story = scene(page).locator('.active-beat');
      expect((await lazy()).length).toBeGreaterThan(0);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      expect(await trees()).toEqual([]);
      expect(await wrath()).toEqual([]);
      expect(await rise()).toEqual([]);
      expect((await audit(page)).contexts).toBe(initial.contexts);

      await expect(resume(page)).toBeVisible();
      await twoPaints(page);
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
      const frozenProgress = await progress(page).getAttribute('value');
      const frozenCaption = (await story.textContent())?.trim() ?? '';
      expect(north).toContain(frozenCaption);
      const frozen = await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 });
      await page.waitForTimeout(750);
      await expect(progress(page)).toHaveAttribute('value', frozenProgress!);
      await expect(story).toHaveText(frozenCaption);
      expect(
        (await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 })).equals(frozen),
      ).toBe(true);
      await test
        .info()
        .attach('paused-lamps-' + device, { body: frozen, contentType: 'image/png' });

      const beforeRestore = await audit(page);
      await resume(page).click();
      if (device === 'desktop') {
        // The new story label must belong to the actual southern shot after
        // its opaque edit, not merely name Ormal during the inter-site cut.
        const south = ['Ормал · південний Світильник', 'Падіння Ормала'] as const;
        await pauseAtBeat(page, south);
        await expect(resume(page)).toBeVisible();
        await twoPaints(page);
        expect(south).toContain((await story.textContent())?.trim() ?? '');
        await test.info().attach('paused-lamps-south-desktop', {
          body: await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 }),
          contentType: 'image/png',
        });
        await resume(page).click();
      }
      if (device === 'mobile') {
        await expect
          .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
          .toBeGreaterThan(Number(frozenProgress));
        await skip(page).click();
      }
      await restore(page, after, device === 'desktop' ? 70_000 : 30_000);
      expect(
        await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
      ).toBe(true);
      const restored = await audit(page);
      expect(restored.contexts).toBe(initial.contexts);
      expect(restored.lost).toBe(initial.lost);
      const rendered = device === 'desktop' ? await renderedLampsEdit(page) : [];
      if (device === 'desktop') {
        const isNorth = (frame: LampFrameTrace) =>
          frame.directions.some((direction) => direction > 0.9);
        const isSouth = (frame: LampFrameTrace) =>
          frame.directions.some((direction) => direction < -0.9);
        const fullyCovered = (frame: LampFrameTrace) =>
          frame.covers.some((cover) => Math.abs(cover - 1) < 0.0001);
        const firstSouth = rendered.findIndex(isSouth);
        expect(firstSouth).toBeGreaterThan(0);
        expect(rendered.slice(0, firstSouth).some(isNorth)).toBe(true);
        // The first southern landscape draw is covered by real opaque dust,
        // not an uncovered coordinate jump. The southern shot then clears.
        expect(fullyCovered(rendered[firstSouth])).toBe(true);
        expect(
          rendered.slice(firstSouth + 1).some((frame) => isSouth(frame) && !frame.covers.length),
        ).toBe(true);
        expect(rendered.slice(firstSouth).some(isNorth)).toBe(false);
        // Each site starts with an intact field, then the real terrain
        // program receives a growing front radius before the site ends.
        for (const siteFrames of [
          rendered.slice(0, firstSouth).filter(isNorth),
          rendered.slice(firstSouth).filter(isSouth),
        ]) {
          const radii = siteFrames.flatMap((frame) => frame.shockRadii);
          expect(radii[0]).toBe(0);
          expect(radii.some((radius) => radius > 0)).toBe(true);
          expect(radii.every((radius) => radius >= 0 && radius <= 1800)).toBe(true);
          expect(radii.every((radius, i) => i === 0 || radius >= radii[i - 1])).toBe(true);
        }
      }
      await test.info().attach('lamps-' + device + '-gl-profile', {
        body: JSON.stringify({
          pausedProgress: Number(frozenProgress),
          initial: initial.gpu,
          beforeRestore: beforeRestore.gpu,
          restored: restored.gpu,
          submittedLocalFrames: restored.localFrames,
          renderedLocalLampEdit: rendered,
        }),
        contentType: 'application/json',
      });

      expect(errors).toEqual([]);
    },
  );
}

for (const [device, viewport] of [
  ['desktop', { width: 1100, height: 690 }],
  ['portrait', { width: 390, height: 844 }],
] as const) {
  test(
    'South Lamp regional shock is visibly submitted before the continental act on ' + device,
    async ({ page }) => {
      await installLampsEditAudit(page, true);
      await openAtlas(page, STAGE, before, viewport);
      await forward(page);
      await prepareLocalPicture(page);
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE, {
        timeout: 45_000,
      });
      await expect(scene(page).getByText('Нові обриси материків', { exact: true })).toBeVisible({
        timeout: 90_000,
      });
      // Read captures while the global chapter is still visible: its later
      // shader work must not obscure which southern drawings were submitted.
      const frames = await renderedLampsEdit(page);
      const pictures = await page.evaluate(
        () =>
          (window as unknown as { __lampPictures: Record<string, CapturedLampFrame> })
            .__lampPictures,
      );
      const south = frames.filter(
        (frame) =>
          frame.directions.some((value) => value < -0.9) &&
          frame.covers.every((value) => value < 0.001),
      );
      const radii = south.flatMap((frame) => frame.shockRadii);
      for (const [name, radius] of [
        ['ormal-early', 610.471947],
        ['ormal-middle', 979.476523],
        ['ormal-regional', 1247.552752],
      ] as const) {
        expect(
          radii.some((value) => Math.abs(value - radius) < 0.02),
          'missing uncovered shock frame: ' + name,
        ).toBe(true);
        expect(pictures[name], 'missing genuine terrain picture: ' + name).toBeDefined();
        const body = Buffer.from(pictures[name].png.split(',')[1], 'base64');
        const path = test.info().outputPath(name + '.png');
        await test.info().attach(name, { body, contentType: 'image/png' });
        await import('node:fs/promises').then(({ writeFile }) => writeFile(path, body));
      }
      expect(pictures['ormal-early'].png).not.toBe(pictures['ormal-regional'].png);
      await restore(page, after, 90_000);
    },
  );
}

test('a late Fall of the Lamps scene import cannot replace the already-latched fallback chapter or revive it after skip', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, STAGE, before);
  const initial = await audit(page);
  const gate = await controlStageModule(page, MODULE, 'hold');
  try {
    await forward(page);
    await expect.poll(gate.requests, { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'fallback', {
      timeout: 60_000,
    });
    await expect(scene(page).locator('.active-beat')).toHaveCount(0);
    // Held lazy import misses the approach deadline. Even a successful late
    // response cannot cut from the map into an already-running chapter.
    gate.release();
    await expect.poll(gate.delivered, { timeout: 30_000 }).toBeGreaterThan(0);
    await twoPaints(page);
    await expect(canvas(page)).not.toHaveAttribute('data-cinematic-stage', STAGE);
    await skip(page).click();
    await restore(page, after);
    await page.waitForLoadState('networkidle', { timeout: 30_000 });
    await twoPaints(page);
    await restore(page, after);
    const final = await audit(page);
    expect(final.markers.some((entry) => entry.before === STAGE || entry.after === STAGE)).toBe(
      false,
    );
    expect(final.contexts).toBe(initial.contexts);
    expect(final.lost).toBe(initial.lost);
    expect(errors).toEqual([]);
  } finally {
    gate.release();
  }
});

test('a failed Fall of the Lamps scene import falls back; archival and reduced-motion travel never arm the scene', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, STAGE, before);
  const initial = await audit(page);
  const gate = await controlStageModule(page, MODULE, 'reject');
  await forward(page);
  await expect.poll(gate.delivered, { timeout: 30_000 }).toBeGreaterThan(0);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'fallback', {
    timeout: 45_000,
  });
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await expect
    .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
    .toBeGreaterThan(0);
  await skip(page).click();
  await restore(page, after);

  const markerCount = (await audit(page)).markers.length;
  const requests = gate.requests();
  await page.getByRole('button', { name: 'Світильники', exact: true }).click();
  await expect(page).toHaveURL(/t=YL-1(?:&|$)/);
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible();
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await skip(page).click();
  await restore(page, 'YL-1');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await stepForward(page);
  await restore(page, after);
  const final = await audit(page);
  expect(gate.requests()).toBe(requests);
  expect(final.markers.slice(markerCount).some((entry) => entry.after !== null)).toBe(false);
  expect(final.markers.some((entry) => entry.before === STAGE || entry.after === STAGE)).toBe(
    false,
  );
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});
