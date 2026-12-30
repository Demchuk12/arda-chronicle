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
import { hydrologyDraws, installHydrologyDrawAudit } from './support/numenor-hydrology';

test.describe.configure({ timeout: 180_000 });

const STAGE = 'numenor-rise-local';
const MODULE = 'arda-local-numenor-rise-stage';
const before = 'FA-590';
const after = 'SA-1';
const progress = (page: Page) => scene(page).getByRole('progressbar');
const pause = (page: Page) => scene(page).getByRole('button', { name: 'Призупинити' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });

const timeline = (page: Page) => page.getByRole('slider', { name: 'Лік років' });

/** The First Age ends at 38% of the actual 20,000-step accessible ruler.
 * FA590→SA1 needs five ticks, crossing only Númenor's founding boundary,
 * neither the War of Wrath nor the later downfall. Real input/change/commit. */
async function stepForward(page: Page) {
  const slider = timeline(page);
  const range = await slider.evaluate((element: HTMLInputElement) => ({
    value: Number(element.value),
    max: Number(element.max),
  }));
  const boundary = Math.ceil(range.max * 0.38);
  expect(boundary - range.value).toBeGreaterThan(0);
  expect(boundary - range.value).toBeLessThanOrEqual(8);
  for (let step = range.value; step < boundary; step++) await slider.press('ArrowRight');
  await expect(page).toHaveURL(/t=SA-1(?:&|$)/);
}

async function forward(page: Page) {
  await stepForward(page);
  await expect(scene(page).getByText('Постання Нуменору', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(scene(page).getByText('Обрана дата: ДЕ 1')).toBeVisible();
}

/**
 * Read the actual local ocean's GLSL phase values submitted to WebGL. The
 * stage marker is checked after the RAF draws; global atlas/compile activity
 * is excluded. No clock override, simulated scene or extra rendering.
 */
async function installRisePhaseAudit(page: Page) {
  await page.addInitScript(() => {
    const values: number[] = [];
    const rendered: number[] = [];
    const upliftValues: number[] = [];
    const renderedUplift: number[] = [];
    Object.assign(window, { __riseOceanPhases: rendered, __riseOceanUplift: renderedUplift });
    const locations = new WeakMap<WebGLUniformLocation, string>();
    const gl = WebGL2RenderingContext.prototype;
    const getLocation = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (location && (name === 'phase' || name === 'uplift')) locations.set(location, name);
      return location;
    };
    const uniform = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      if (location && locations.get(location) === 'phase') values.push(value);
      if (location && locations.get(location) === 'uplift') upliftValues.push(value);
      return uniform.call(this, location, value);
    };
    const frame = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) =>
      frame.call(window, (now) => {
        const first = values.length;
        const firstUplift = upliftValues.length;
        callback(now);
        if (document.querySelector('canvas[data-cinematic-stage="numenor-rise-local"]')) {
          rendered.push(...values.slice(first));
          renderedUplift.push(...upliftValues.slice(firstUplift));
        }
      });
  });
}

async function renderedRisePhases(page: Page) {
  return page.evaluate(
    () => (window as unknown as { __riseOceanPhases: number[] }).__riseOceanPhases,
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

async function pauseAtBeat(page: Page, minimum: number) {
  // One browser-frame observation is important on software GPUs: an independent
  // Playwright actionability wait can run after the entire visible local window.
  // This clicks the genuine pause control, without changing the application clock.
  await page.waitForFunction(
    ({ stage, minimum }) => {
      const canvas = document.querySelector('.sheet canvas');
      const dialog = document.querySelector('ac-scene-caption');
      const progress = dialog?.querySelector('progress');
      if (!progress) return false;
      if (canvas?.getAttribute('data-cinematic-stage') !== stage || progress.value < minimum)
        return false;
      const button = [...dialog!.querySelectorAll('button')].find(
        (candidate) => candidate.textContent?.trim() === 'Призупинити',
      );
      if (!button || button.disabled) return false;
      button.click();
      return true;
    },
    { stage: STAGE, minimum },
    { timeout: 60_000, polling: 'raf' },
  );
}

for (const [device, viewport] of [
  ['mobile', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test(
    'The Rising Númenor scene is loaded on demand, pauses and resumes in the same renderer on ' +
      device,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const lazy = observeStageModule(page, MODULE);
      const mordor = observeStageModule(page, 'arda-local-mordor-stage');
      const numenor = observeStageModule(page, 'arda-local-numenor-stage');
      const trees = observeStageModule(page, 'arda-local-two-trees-stage');
      const wrath = observeStageModule(page, 'arda-local-war-of-wrath-stage');
      if (device === 'desktop') await installRisePhaseAudit(page);
      await installHydrologyDrawAudit(page);
      await openAtlas(page, STAGE, before, viewport);
      expect(await lazy()).toEqual([]);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      expect(await trees()).toEqual([]);
      expect(await wrath()).toEqual([]);
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      expect(initial.contexts).toBeGreaterThan(0);

      await forward(page);
      await prepareLocalPicture(page);
      await pauseAtBeat(page, device === 'desktop' ? 28 : 30);
      expect((await lazy()).length).toBeGreaterThan(0);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      expect(await trees()).toEqual([]);
      expect(await wrath()).toEqual([]);
      expect((await audit(page)).contexts).toBe(initial.contexts);

      await expect(resume(page)).toBeVisible();
      await twoPaints(page);
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
      const frozenProgress = await progress(page).getAttribute('value');
      const frozen = await canvas(page).screenshot({ animations: 'disabled' });
      await page.waitForTimeout(750);
      await expect(progress(page)).toHaveAttribute('value', frozenProgress!);
      expect((await canvas(page).screenshot({ animations: 'disabled' })).equals(frozen)).toBe(true);
      await test
        .info()
        .attach('paused-numenor-rise-' + device, { body: frozen, contentType: 'image/png' });

      const beforeRestore = await audit(page);
      await resume(page).click();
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
      const waterDraws = await hydrologyDraws(page);
      expect(waterDraws.some(({ phase }) => phase !== null && phase < 0.62)).toBe(true);
      if (device === 'desktop') {
        expect(
          waterDraws.some(
            ({ phase, offset }) =>
              phase !== null && phase >= 0.72 && offset !== null && Math.abs(offset) < 0.001,
          ),
        ).toBe(true);
      }
      const rendered = device === 'desktop' ? await renderedRisePhases(page) : [];
      if (device === 'desktop') {
        // Assert each mandatory action phase actually reached the local ocean
        // shader, even when the UI counter or automation polls miss a frame.
        for (const beat of [0.24, 0.48, 0.72])
          expect(rendered.some((phase) => Math.abs(phase - beat) < 0.0001)).toBe(true);
        // The new coupled ocean is active during actual local WebGL draws
        // and has settled again by the end of the local stage.
        const uplift = await page.evaluate(
          () => (window as unknown as { __riseOceanUplift: number[] }).__riseOceanUplift,
        );
        expect(uplift.some((value) => value > 0.4)).toBe(true);
        expect(uplift.at(-1)).toBeCloseTo(0, 5);
      }
      await test.info().attach('numenor-rise-' + device + '-gl-profile', {
        body: JSON.stringify({
          pausedProgress: Number(frozenProgress),
          initial: initial.gpu,
          beforeRestore: beforeRestore.gpu,
          restored: restored.gpu,
          submittedLocalFrames: restored.localFrames,
          renderedLocalOceanPhases: rendered,
        }),
        contentType: 'application/json',
      });

      expect(errors).toEqual([]);
    },
  );
}

test('a late Rising Númenor scene import cannot replace the already-latched fallback chapter or revive it after skip', async ({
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

test('a failed Rising Númenor scene import falls back; archival and reduced-motion travel never arm the scene', async ({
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
  await timeline(page).press('ArrowLeft');
  await expect(page).toHaveURL(/t=FA-590(?:&|$)/);
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible();
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await skip(page).click();
  await restore(page, 'FA-590');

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
