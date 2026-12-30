import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { fiveArmiesShot } from '../src/widgets/atlas-map/lib/local-five-armies/camera';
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

test.describe.configure({ timeout: 240_000 });

const STAGE = 'five-armies-local';
const MODULE = 'arda-local-five-armies-stage';
const battleTitle = 'Битва П’яти воїнств';
const replay = (page: Page) =>
  page.getByRole('button', { name: 'Переглянути Битву П’яти воїнств' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });
const progress = (page: Page) => scene(page).getByRole('progressbar');

async function start(page: Page) {
  const url = page.url();
  await replay(page).click();
  await expect(page).toHaveURL(url);
  await expect(scene(page).getByText(battleTitle, { exact: true })).toBeVisible({
    timeout: 30_000,
  });
}

/** Warm the optional scene before its approach deadline without changing time.
 * The real pause button is clicked from one browser frame, as in the other
 * local-stage regressions; shader compilation itself is not story time. */
async function prepare(page: Page) {
  const prepared = await page.waitForFunction(
    () => {
      const button = [
        ...document.querySelectorAll<HTMLButtonElement>('ac-scene-caption button'),
      ].find((candidate) => candidate.textContent?.trim() === 'Призупинити');
      if (!button || button.disabled) return false;
      if (
        document.querySelector('.sheet canvas')?.getAttribute('data-cinematic-stage-state') !==
        'loading'
      )
        return 'ready';
      button.click();
      return 'paused';
    },
    undefined,
    { polling: 'raf', timeout: 60_000 },
  );
  if ((await prepared.jsonValue()) === 'paused') {
    await expect(resume(page)).toBeVisible();
    await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'ready', {
      timeout: 60_000,
    });
    await resume(page).click();
  }
}

/** Approximate phase ranges from the actual authored 20s action, 1.3s lead,
 * .7s hold and 1.2s restoration. The caption reports floored elapsed percent.
 * Never seek or replace the application's clock. */
function percent(phase: number) {
  return Math.floor(((1300 + 20_000 * phase) / 23_200) * 100);
}

async function pauseAtBeat(page: Page, minimum: number, maximum: number, expected: string) {
  // On software WebGL the next frame can arrive before Playwright completes a
  // separate actionability check. Observe phase and click real UI in one RAF.
  await page.waitForFunction(
    ({ stage, minimum, expected }) => {
      const dialog = document.querySelector('ac-scene-caption');
      const value = dialog?.querySelector('progress')?.value;
      if (
        document.querySelector('.sheet canvas')?.getAttribute('data-cinematic-stage') !== stage ||
        value === undefined ||
        value < minimum ||
        dialog?.querySelector('.active-beat')?.textContent?.trim() !== expected
      )
        return false;
      const button = [...dialog!.querySelectorAll('button')].find(
        (candidate) => candidate.textContent?.trim() === 'Призупинити',
      );
      if (!button || button.disabled) return false;
      button.click();
      return true;
    },
    { stage: STAGE, minimum, expected },
    { timeout: 60_000, polling: 'raf' },
  );
  await expect(resume(page)).toBeVisible();
  await twoPaints(page);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
  const frozen = Number(await progress(page).getAttribute('value'));
  expect(frozen).toBeGreaterThanOrEqual(minimum);
  expect(frozen).toBeLessThanOrEqual(maximum);
  return frozen;
}

for (const [device, viewport, date] of [
  ['desktop', { width: 1280, height: 800 }, 'TA-3019'],
  ['mobile', { width: 390, height: 844 }, 'TA-2941'],
] as const) {
  test('Five Armies paints arrival, assault and retreat on ' + device, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        /shader error|VALIDATE_STATUS|WebGL.*error/i.test(message.text())
      )
        errors.push(message.text());
    });
    const lazy = observeStageModule(page, MODULE);
    const smaug = observeStageModule(page, 'arda-local-smaug-stage');
    await openAtlas(page, STAGE, date + '&place=erebor', viewport);
    const url = page.url();
    expect(await lazy()).toEqual([]);
    expect(await smaug()).toEqual([]);
    const initial = await audit(page);
    expect(initial.contexts).toBeGreaterThan(0);
    const original = (await canvas(page).elementHandle())!;

    await start(page);
    await prepare(page);
    const frames: Buffer[] = [];
    const storyCaptions = new Set<string>();
    const evidence = [];
    let submitted = initial.localFrames.length;
    for (const beat of [
      { name: 'arrival', min: 0.19, max: 0.28, caption: 'Долина перед битвою' },
      // The assault caption is authored for .28–.43. Seeking .40–.52
      // leaves only .03 to reach the genuine pause control on a slow GPU.
      { name: 'assault', min: 0.3, max: 0.43, caption: 'Битва біля відрогів гори' },
      { name: 'aftermath', min: 0.76, max: 0.799, caption: 'Завершення битви' },
    ]) {
      const frozen = await pauseAtBeat(page, percent(beat.min), percent(beat.max), beat.caption);
      const story = scene(page).locator('.active-beat');
      await expect(story).toBeVisible();
      await expect(story).toHaveText(beat.caption);
      const label = (await story.textContent())?.trim() ?? '';
      expect(label).not.toBe('');
      const geometry = await story.evaluate((element) => {
        const label = element.getBoundingClientRect();
        const controls = element
          .closest('ac-scene-caption')
          ?.querySelector('.actions')
          ?.getBoundingClientRect();
        return {
          visible:
            label.width > 0 &&
            label.height > 0 &&
            label.top >= 0 &&
            label.left >= 0 &&
            label.right <= innerWidth &&
            label.bottom <= innerHeight,
          separated: !!controls && (label.right <= controls.left || label.bottom <= controls.top),
        };
      });
      expect(geometry).toEqual({ visible: true, separated: true });
      expect(storyCaptions.has(label)).toBe(false);
      storyCaptions.add(label);

      expect((await lazy()).length).toBeGreaterThan(0);
      const current = await audit(page);
      const draws = current.localFrames.slice(submitted);
      expect(draws.some((frame) => frame.draws > 5 && frame.triangles > 1000)).toBe(true);
      submitted = current.localFrames.length;
      expect(current.contexts).toBe(initial.contexts);
      const path = info.outputPath(device + '-' + beat.name + '.png');
      const picture = await canvas(page).screenshot({
        path,
        animations: 'disabled',
        timeout: 60_000,
      });
      for (const earlier of frames) expect(picture.equals(earlier)).toBe(false);
      frames.push(picture);
      await info.attach(beat.name + '-' + device, { path, contentType: 'image/png' });
      // A rendered chapter must remain completely motionless when paused, not
      // merely keep the same caption while a separate animation continues.
      if (beat.name === 'arrival') {
        await page.waitForTimeout(750);
        await expect(progress(page)).toHaveAttribute('value', String(frozen));
        await expect(story).toHaveText(beat.caption);
        expect(
          (await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 })).equals(
            picture,
          ),
        ).toBe(true);
      }
      evidence.push({ beat: beat.name, caption: label, progress: frozen, draws });
      if (beat.name !== 'aftermath' || device === 'desktop') await resume(page).click();
    }

    if (device === 'mobile') await skip(page).click();
    await restore(page, date, 90_000);
    await expect(page).toHaveURL(url);
    await expect(replay(page)).toBeVisible({ timeout: 30_000 });
    expect(
      await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
    ).toBe(true);
    const final = await audit(page);
    expect(final.contexts).toBe(initial.contexts);
    expect(final.lost).toBe(initial.lost);
    expect(await smaug()).toEqual([]);
    const profile = info.outputPath(device + '-five-armies-gl-profile.json');
    await writeFile(
      profile,
      JSON.stringify(
        {
          evidence,
          initial: initial.gpu,
          final: final.gpu,
          localFrames: final.localFrames,
        },
        null,
        2,
      ),
    );
    await info.attach('five-armies-gl-profile', { path: profile, contentType: 'application/json' });

    if (device === 'mobile') {
      // Same URL, new explicit chapter: the disposed first stage must not
      // consume a repeat action or reuse its terminal picture.
      await start(page);
      await prepare(page);
      await pauseAtBeat(page, percent(0.19), percent(0.28), 'Долина перед битвою');
      expect((await audit(page)).localFrames.length).toBeGreaterThan(final.localFrames.length);
      await skip(page).click();
      await restore(page, date, 90_000);
      await expect(page).toHaveURL(url);
      const beforeReduced = await audit(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await replay(page).click();
      await twoPaints(page);
      await restore(page, date);
      await expect(page).toHaveURL(url);
      const reduced = await audit(page);
      expect(reduced.markers).toEqual(beforeReduced.markers);
      expect(reduced.localFrames).toEqual(beforeReduced.localFrames);
      expect(reduced.contexts).toBe(initial.contexts);
      expect(reduced.lost).toBe(initial.lost);
    }
    expect(errors).toEqual([]);
  });
}

interface BattlePicture {
  camera: number[];
  png: string;
}

/** Exact authored camera stations, read from actual submitted WebGL draws.
 * Pause using the real control only after paint so the caption can settle. */
async function observeBattlePictures(page: Page, aspect: number) {
  const targets = [0.56, 0.63, 0.7].map((phase) => ({
    phase,
    camera: fiveArmiesShot(phase, aspect).position,
  }));
  await page.addInitScript((targets) => {
    const images: Record<string, BattlePicture> = {};
    Object.assign(window, { __battlePictures: images });
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === 'webgl2')
        args[0] = { ...(args[0] as object | undefined), preserveDrawingBuffer: true };
      return Reflect.apply(context, this, [type, ...args]);
    } as typeof HTMLCanvasElement.prototype.getContext;
    const gl = WebGL2RenderingContext.prototype;
    const locations = new WeakMap<WebGLUniformLocation, WebGLProgram>();
    const positions = new WeakMap<WebGLProgram, number[]>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
    const draws: number[][] = [];
    const location = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const address = location.call(this, program, name);
      if (address && name === 'cameraPosition') locations.set(address, program);
      return address;
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      use.call(this, program);
      active.set(this, program);
    };
    const uniform = gl.uniform3f;
    gl.uniform3f = function (address, x, y, z) {
      const program = address && locations.get(address);
      if (program) positions.set(program, [x, y, z]);
      return uniform.call(this, address, x, y, z);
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
        const position = program && positions.get(program);
        if (position) draws.push(position);
        return result;
      };
    }
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) =>
      raf.call(window, (now) => {
        draws.length = 0;
        callback(now);
        const surface = document.querySelector<HTMLCanvasElement>(
          'canvas[data-cinematic-stage="five-armies-local"]',
        );
        if (!surface) return;
        for (const { phase, camera } of targets) {
          if (images[phase]) continue;
          const actual = draws.find((position) =>
            position.every((value, i) => Math.abs(value - camera[i]) < 0.0001),
          );
          if (!actual) continue;
          const button = [
            ...document.querySelectorAll<HTMLButtonElement>('ac-scene-caption button'),
          ].find((candidate) => candidate.textContent?.trim() === 'Призупинити');
          if (!button || button.disabled) continue;
          images[phase] = { camera: actual, png: surface.toDataURL('image/png') };
          button.click();
        }
      });
  }, targets);
}

for (const [device, viewport] of [
  ['desktop', { width: 1280, height: 800 }],
  ['portrait', { width: 390, height: 844 }],
] as const) {
  test('Five Armies frames Eagles before Beorn on ' + device, async ({ page }, info) => {
    await observeBattlePictures(page, viewport.width / viewport.height);
    await openAtlas(page, STAGE, 'TA-2941&place=erebor', viewport);
    const url = page.url();
    await start(page);
    await prepare(page);
    const results: { phase: number; camera: number[]; caption: string; progress: number }[] = [];
    for (const phase of [0.56, 0.63, 0.7]) {
      await page.waitForFunction(
        (phase) =>
          !!(window as unknown as { __battlePictures: Record<string, BattlePicture> })
            .__battlePictures[phase],
        phase,
        { timeout: 60_000, polling: 'raf' },
      );
      await expect(resume(page)).toBeVisible();
      await twoPaints(page);
      const picture = await page.evaluate(
        (phase) =>
          (window as unknown as { __battlePictures: Record<string, BattlePicture> })
            .__battlePictures[phase],
        phase,
      );
      const body = Buffer.from(picture.png.split(',')[1], 'base64');
      await writeFile(info.outputPath('phase-' + phase + '.png'), body);
      await info.attach('phase-' + phase, { body, contentType: 'image/png' });
      results.push({
        phase,
        camera: picture.camera,
        caption: (await scene(page).locator('.active-beat').textContent())?.trim() ?? '',
        progress: Number(await progress(page).getAttribute('value')),
      });
      await resume(page).click();
    }
    await writeFile(info.outputPath('cue-trace.json'), JSON.stringify(results, null, 2));
    expect(results.map(({ caption }) => caption)).toEqual([
      'Над Еребором з’являються Орли',
      'Над Еребором з’являються Орли',
      'Беорн вступає в битву',
    ]);
    await restore(page, 'TA-2941', 90_000);
    await expect(page).toHaveURL(url);
  });
}

test('an explicitly replayed Five Armies chapter falls open when the real lazy stage module fails', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const date = 'TA-2941';
  await openAtlas(page, STAGE, date + '&place=erebor');
  const url = page.url();
  const initial = await audit(page);
  const original = (await canvas(page).elementHandle())!;
  await original.evaluate((element) => {
    const trace: (string | null)[] = [];
    Object.assign(window, { __battleGeographyMarkers: trace });
    new MutationObserver((records) => {
      for (const entry of records)
        trace.push(entry.oldValue, element.getAttribute('data-geography-phase'));
    }).observe(element, {
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['data-geography-phase'],
    });
  });
  expect(await original.getAttribute('data-geography-phase')).toBeNull();
  const gate = await controlStageModule(page, MODULE, 'reject');
  await start(page);
  await expect.poll(gate.delivered, { timeout: 45_000 }).toBeGreaterThan(0);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'fallback', {
    timeout: 60_000,
  });
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await expect
    .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
    .toBeGreaterThan(0);
  await skip(page).click();
  await restore(page, date);
  await expect(page).toHaveURL(url);
  await twoPaints(page);
  const final = await audit(page);
  expect(final.localFrames).toEqual([]);
  expect(final.markers.some((entry) => entry.before === STAGE || entry.after === STAGE)).toBe(
    false,
  );
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __battleGeographyMarkers: (string | null)[] })
          .__battleGeographyMarkers,
    ),
  ).toEqual([]);
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});

test('the exact annual timeline crossing still selects only Smaug, never Five Armies', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const battleModule = observeStageModule(page, MODULE);
  await openAtlas(page, STAGE, 'TA-2941&place=erebor');
  const initial = await audit(page);
  const gate = await controlStageModule(page, 'arda-local-smaug-stage', 'reject');
  const slider = page.getByRole('slider', { name: 'Лік років' });
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(page).toHaveURL(/t=TA-2941(?:&|$)/);
  await slider.press('ArrowRight');
  await expect(page).toHaveURL(/t=TA-2942(?:&|$)/);
  await expect(scene(page).getByText('Загибель Озерного міста', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect.poll(gate.delivered, { timeout: 45_000 }).toBeGreaterThan(0);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'fallback', {
    timeout: 60_000,
  });
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await skip(page).click();
  await restore(page, 'TA-2942');
  await twoPaints(page);
  expect(await battleModule()).toEqual([]);
  const final = await audit(page);
  expect(final.localFrames).toEqual([]);
  expect(final.markers.some((entry) => entry.before === STAGE || entry.after === STAGE)).toBe(
    false,
  );
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});
