import { writeFile } from 'node:fs/promises';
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

const STAGE = 'numenor-local';
const MODULE = 'arda-local-numenor-stage';
const before = 'SA-3300';
const after = 'TA-3019';
const progress = (page: Page) => scene(page).getByRole('progressbar');
const pause = (page: Page) => scene(page).getByRole('button', { name: 'Призупинити' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });

/** Caption progress is a floored integer; consider the corresponding interval
 * of the authored local action. A slow software GPU can legitimately stop
 * one beat later than the initial RAF observation. */
function captionsAtProgress(progress: number): readonly string[] {
  const low = ((progress * 21700) / 100 - 1300) / 15000;
  const high = (((progress + 1) * 21700) / 100 - 1300) / 15000;
  const ranges = [
    [0.24, 0.3, 'Острів перед катастрофою'],
    [0.3, 0.43, 'Буря над Нуменором'],
    [0.43, 0.58, 'Хвилі затоплюють узбережжя'],
    [0.58, 0.71, 'Міста й земля йдуть під воду'],
    [0.71, 0.76, 'Море поглинає острів'],
  ] as const;
  return ranges.filter(([start, end]) => high >= start && low <= end).map(([, , label]) => label);
}

/** Audit actual indexed ocean draws from the linked ridge-aware vertex
 * program. A source string alone is not evidence that the optional scene
 * successfully compiled or that its live subsidence reached the water. */
async function installRidgeDrawAudit(page: Page) {
  await page.addInitScript(() => {
    const drawnOffsets: number[] = [];
    Object.assign(window, { __numenorRidgeOffsets: drawnOffsets });
    const gl = WebGL2RenderingContext.prototype;
    const ridgeShaders = new WeakSet<WebGLShader>();
    const ridgePrograms = new WeakSet<WebGLProgram>();
    const locations = new WeakMap<WebGLUniformLocation, WebGLProgram>();
    const offsets = new WeakMap<WebGLProgram, number>();
    const active = new WeakMap<WebGL2RenderingContext, WebGLProgram | null>();
    const shaderSource = gl.shaderSource;
    gl.shaderSource = function (shader, source) {
      if (source.includes('ridgeShelterSlope') && source.includes('brokenWake'))
        ridgeShaders.add(shader);
      return shaderSource.call(this, shader, source);
    };
    const attachShader = gl.attachShader;
    gl.attachShader = function (program, shader) {
      if (ridgeShaders.has(shader)) ridgePrograms.add(program);
      return attachShader.call(this, program, shader);
    };
    const getLocation = gl.getUniformLocation;
    gl.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (location && name === 'subsidence' && ridgePrograms.has(program))
        locations.set(location, program);
      return location;
    };
    const uniform = gl.uniform1f;
    gl.uniform1f = function (location, value) {
      const program = location && locations.get(location);
      if (program) offsets.set(program, value);
      return uniform.call(this, location, value);
    };
    const use = gl.useProgram;
    gl.useProgram = function (program) {
      active.set(this, program);
      return use.call(this, program);
    };
    const draw = gl.drawElements;
    gl.drawElements = function (...args) {
      const program = active.get(this);
      const offset = program && offsets.get(program);
      if (offset !== null && offset !== undefined) drawnOffsets.push(offset);
      return draw.apply(this, args);
    };
  });
}

async function ridgeOffsets(page: Page) {
  return page.evaluate(
    () => (window as unknown as { __numenorRidgeOffsets: number[] }).__numenorRidgeOffsets,
  );
}

async function forward(page: Page) {
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(scene(page).getByText('Загибель Нуменору', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
}

async function waitForLocalPicture(page: Page, stage = STAGE, freeze = false) {
  // A single RAF observation handles both an unfinished optional import and
  // the first visible local frame. An independent actionability probe can
  // take several software-GPU frames and miss the whole local chapter.
  // This uses the real pause button, never changes the application clock.
  const watch = (prepare: boolean) =>
    page.waitForFunction(
      ({ stage, freeze, prepare }) => {
        const canvas = document.querySelector('.sheet canvas');
        const dialog = document.querySelector('ac-scene-caption');
        const progress = dialog?.querySelector('progress');
        const button = [...(dialog?.querySelectorAll('button') ?? [])].find(
          (candidate) => candidate.textContent?.trim() === 'Призупинити',
        );
        if (!button || button.disabled || !progress) return false;
        if (prepare && canvas?.getAttribute('data-cinematic-stage-state') === 'loading') {
          button.click();
          return 'loading-paused';
        }
        if (
          canvas?.getAttribute('data-cinematic-stage') !== stage ||
          progress.value < 30 ||
          !dialog?.querySelector('.active-beat')?.textContent?.trim()
        )
          return false;
        if (freeze) button.click();
        return 'local-visible';
      },
      { stage, freeze, prepare },
      { timeout: 60_000, polling: 'raf' },
    );
  const observed = await watch(true);
  if ((await observed.jsonValue()) === 'loading-paused') {
    await expect(resume(page)).toBeVisible();
    await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'ready', {
      timeout: 45_000,
    });
    await resume(page).click();
    await watch(false);
  }
}

for (const [device, viewport] of [
  ['mobile', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test(
    'Númenor is loaded on demand, pauses and resumes in the same renderer on ' + device,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const lazy = observeStageModule(page, MODULE);
      const mordor = observeStageModule(page, 'arda-local-mordor-stage');
      await installRidgeDrawAudit(page);
      await installHydrologyDrawAudit(page);
      await openAtlas(page, STAGE, before, viewport);
      expect(await lazy()).toEqual([]);
      expect(await mordor()).toEqual([]);
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      if (device === 'desktop') {
        await page.evaluate(() => {
          const labels = new Set<string>();
          Object.assign(window, { __numenorGlobalCaptions: labels });
          new MutationObserver(() => {
            const marker = document.querySelector('canvas[data-geography-phase]');
            const dialog = document.querySelector('ac-scene-caption');
            const label = dialog?.querySelector('.eyebrow span')?.textContent?.trim();
            if (marker && label && !dialog?.querySelector('.active-beat')) labels.add(label);
          }).observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
          });
        });
      }
      expect(initial.contexts).toBeGreaterThan(0);

      // Observe the first frame before triggering the real epoch control;
      // even waiting for its caption can consume the local chapter on a
      // busy software GPU.
      await Promise.all([waitForLocalPicture(page, STAGE, true), forward(page)]);
      expect((await lazy()).length).toBeGreaterThan(0);
      expect(await mordor()).toEqual([]);
      expect((await audit(page)).contexts).toBe(initial.contexts);

      await expect(resume(page)).toBeVisible();
      await twoPaints(page);
      await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
      const frozenProgress = await progress(page).getAttribute('value');
      const story = scene(page).locator('.active-beat');
      await expect(story).toBeVisible();
      const frozenCaption = (await story.textContent())?.trim() ?? '';
      expect(captionsAtProgress(Number(frozenProgress))).toContain(frozenCaption);
      expect(
        (await audit(page)).localFrames.some((frame) => frame.draws > 5 && frame.triangles > 1000),
      ).toBe(true);
      const picture = test.info().outputPath('numenor' + device + '-paused.png');
      const frozen = await canvas(page).screenshot({
        path: picture,
        animations: 'disabled',
        timeout: 60_000,
      });
      await page.waitForTimeout(750);
      await expect(progress(page)).toHaveAttribute('value', frozenProgress!);
      await expect(story).toHaveText(frozenCaption);
      expect(
        (await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 })).equals(frozen),
      ).toBe(true);
      await test
        .info()
        .attach('paused-numenor-' + device, { path: picture, contentType: 'image/png' });

      await resume(page).click();
      await expect
        .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
        .toBeGreaterThan(Number(frozenProgress));
      const beforeRestore = await audit(page);
      if (device === 'mobile') await skip(page).click();
      // Desktop exercises natural exit/reveal as well as renderer continuity.
      await restore(page, after);
      expect(
        await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
      ).toBe(true);
      const restored = await audit(page);
      expect(restored.contexts).toBe(initial.contexts);
      expect(restored.lost).toBe(initial.lost);
      expect((await hydrologyDraws(page)).length).toBeGreaterThan(0);
      const offsets = await ridgeOffsets(page);
      expect(offsets.length).toBeGreaterThan(2);
      expect(offsets.some((offset) => offset > -30)).toBe(true);
      expect(offsets.every((offset) => offset >= -204 && offset <= 0)).toBe(true);
      expect(offsets.every((offset, i) => i === 0 || offset <= offsets[i - 1])).toBe(true);
      if (device === 'desktop') {
        // Before the global return, the ridge's actual land offset has
        // crossed the point where even the high summit no longer shelters water.
        expect(Math.min(...offsets)).toBeLessThan(-145);
      }
      const profile = test.info().outputPath('numenor-' + device + '-gl-profile' + '.json');
      await writeFile(
        profile,
        JSON.stringify(
          {
            pausedProgress: Number(frozenProgress),
            pausedCaption: frozenCaption,
            initial: initial.gpu,
            beforeRestore: beforeRestore.gpu,
            restored: restored.gpu,
            submittedLocalFrames: restored.localFrames,
            ridgeAwareOceanDraws: offsets,
          },
          null,
          2,
        ),
      );
      await test.info().attach('numenor-' + device + '-gl-profile', {
        path: profile,
        contentType: 'application/json',
      });

      if (device === 'desktop') {
        expect(
          await page.evaluate(() => [
            ...(window as unknown as { __numenorGlobalCaptions: Set<string> })
              .__numenorGlobalCaptions,
          ]),
        ).toContain('Зникнення острова · новий світ');
        // The new optional stage must not prefetch or displace the original Mordor scene.
        await Promise.all([
          waitForLocalPicture(page, 'barad-dur-local', true),
          (async () => {
            await page.getByRole('button', { name: 'Четверта епоха' }).click();
            await expect(
              scene(page).getByText('Падіння Барад-дура', { exact: true }),
            ).toBeVisible();
          })(),
        ]);
        expect((await mordor()).length).toBeGreaterThan(0);
        await skip(page).click();
        await restore(page, 'FO-1');
        expect((await audit(page)).contexts).toBe(initial.contexts);
        expect((await audit(page)).lost).toBe(initial.lost);
      }
      expect(errors).toEqual([]);
    },
  );
}

test('a late Númenor import cannot replace the already-latched fallback chapter or revive it after skip', async ({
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
    await expect(scene(page).locator('.active-beat')).toHaveCount(0);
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

test('skipping Númenor while loading discards the late stage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, STAGE, before);
  const initial = await audit(page);
  const gate = await controlStageModule(page, MODULE, 'hold');
  try {
    await forward(page);
    await expect.poll(gate.requests, { timeout: 30_000 }).toBeGreaterThan(0);
    await skip(page).click();
    await restore(page, after);
    gate.release();
    await expect.poll(gate.delivered, { timeout: 30_000 }).toBeGreaterThan(0);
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

test('a failed Númenor import falls back; archival and reduced-motion travel never arm the scene', async ({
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
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await expect
    .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
    .toBeGreaterThan(0);
  await skip(page).click();
  await restore(page, after);

  const markerCount = (await audit(page)).markers.length;
  const requests = gate.requests();
  await page.getByRole('button', { name: 'Друга епоха' }).click();
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible();
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await skip(page).click();
  await restore(page, before);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await restore(page, after);
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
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
