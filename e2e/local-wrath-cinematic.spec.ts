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

test.describe.configure({ timeout: 180_000 });

const STAGE = 'wrath-local';
const MODULE = 'arda-local-war-of-wrath-stage';
const before = 'FA-587';
const after = 'FA-588';
const progress = (page: Page) => scene(page).getByRole('progressbar');
const pause = (page: Page) => scene(page).getByRole('button', { name: 'Призупинити' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });

const timeline = (page: Page) => page.getByRole('slider', { name: 'Лік років' });

/** First Age starts at 22% of the atlas ruler and spans 16%, over 590 years.
 * On the actual 20,000-step accessible range, FA587→FA588 needs five ticks.
 * Keyboard steps stay within that one geography boundary, not the next
 * Second Age chapter. The actual input/change/commit path is exercised. */
async function stepForward(page: Page) {
  const slider = timeline(page);
  const range = await slider.evaluate((element: HTMLInputElement) => ({
    value: Number(element.value),
    max: Number(element.max),
  }));
  const boundary = Math.ceil(range.max * (0.22 + (0.16 * 587) / 590));
  expect(boundary - range.value).toBeGreaterThan(0);
  expect(boundary - range.value).toBeLessThanOrEqual(8);
  for (let step = range.value; step < boundary; step++) await slider.press('ArrowRight');
  await expect(page).toHaveURL(/t=FA-588(?:&|$)/);
}

/** Caption progress is a floored integer; consider the corresponding interval
 * of the authored local action. A slow software GPU can legitimately stop
 * one beat later than the initial RAF observation. */
function captionsAtProgress(progress: number): readonly string[] {
  const low = ((progress * 18020) / 100 - 1300) / 13000;
  const high = (((progress + 1) * 18020) / 100 - 1300) / 13000;
  const ranges = [
    [0.24, 0.255, 'Анґбанд і вершини Танґородріму'],
    [0.255, 0.4, 'Падіння Анкалаґона'],
    [0.4, 0.5, 'Обвал Танґородріму'],
    [0.5, 0.6, 'Руїни Анґбанда'],
  ] as const;
  return ranges.filter(([start, end]) => high >= start && low <= end).map(([, , label]) => label);
}

async function forward(page: Page) {
  await stepForward(page);
  await expect(scene(page).getByText('Затоплення Белеріанду', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(scene(page).getByText('Обрана дата: ПЕ 588')).toBeVisible();
}

async function pauseFirstRevealedFrame(page: Page) {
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
  // One browser-frame observation is important on software GPUs: an independent
  // Playwright actionability wait can run after the entire visible local window.
  // This clicks the genuine pause control, without changing the application clock.
  await page.waitForFunction(
    (stage) => {
      const canvas = document.querySelector('.sheet canvas');
      const dialog = document.querySelector('ac-scene-caption');
      const progress = dialog?.querySelector('progress');
      if (
        canvas?.getAttribute('data-cinematic-stage') !== stage ||
        !progress ||
        progress.value < 30 ||
        !dialog?.querySelector('.active-beat')?.textContent?.trim()
      )
        return false;
      const button = [...dialog!.querySelectorAll('button')].find(
        (candidate) => candidate.textContent?.trim() === 'Призупинити',
      );
      if (!button || button.disabled) return false;
      button.click();
      return true;
    },
    STAGE,
    { timeout: 60_000, polling: 'raf' },
  );
}

for (const [device, viewport] of [
  ['mobile', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test(
    'The War of Wrath scene is loaded on demand, pauses and resumes in the same renderer on ' +
      device,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const lazy = observeStageModule(page, MODULE);
      const mordor = observeStageModule(page, 'arda-local-mordor-stage');
      const numenor = observeStageModule(page, 'arda-local-numenor-stage');
      const trees = observeStageModule(page, 'arda-local-two-trees-stage');
      await openAtlas(page, STAGE, before, viewport);
      expect(await lazy()).toEqual([]);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      expect(await trees()).toEqual([]);
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      expect(initial.contexts).toBeGreaterThan(0);

      await forward(page);
      await pauseFirstRevealedFrame(page);
      expect((await lazy()).length).toBeGreaterThan(0);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      expect(await trees()).toEqual([]);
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
      const picture = test.info().outputPath('war-of-wrath' + device + '-paused.png');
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
        .attach('paused-war-of-wrath-' + device, { path: picture, contentType: 'image/png' });

      await resume(page).click();
      await expect
        .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
        .toBeGreaterThan(Number(frozenProgress));
      const beforeRestore = await audit(page);
      if (device === 'mobile') {
        await skip(page).click();
      } else {
        // The local dragon/siege view intentionally ends around .64 action phase.
        // At the later global flooding beat, observe the actual map rendering
        // before natural completion; pause the real control within that frame.
        await page.waitForFunction(
          () => {
            const canvas = document.querySelector('.sheet canvas');
            const dialog = document.querySelector('ac-scene-caption');
            const progress = dialog?.querySelector('progress');
            if (
              canvas?.hasAttribute('data-cinematic-stage') ||
              canvas?.hasAttribute('data-cinematic-stage-state') ||
              !progress ||
              progress.value < 73 ||
              !canvas?.hasAttribute('data-geography-phase') ||
              dialog?.querySelector('.eyebrow span')?.textContent?.trim() !==
                'Море поглинає Белеріанд'
            )
              return false;
            const button = [...dialog!.querySelectorAll('button')].find(
              (candidate) => candidate.textContent?.trim() === 'Призупинити',
            );
            if (!button || button.disabled) return false;
            button.click();
            return true;
          },
          undefined,
          { timeout: 60_000, polling: 'raf' },
        );
        await expect(resume(page)).toBeVisible();
        await twoPaints(page);
        await expect(
          scene(page).getByText('Море поглинає Белеріанд', { exact: true }),
        ).toBeVisible();
        await expect(scene(page).locator('.active-beat')).toHaveCount(0);
        const globalPicture = test.info().outputPath('wrath-global-flood.png');
        const global = await canvas(page).screenshot({
          path: globalPicture,
          animations: 'disabled',
          timeout: 60_000,
        });
        expect(global.equals(frozen)).toBe(false);
        await test
          .info()
          .attach('wrath-global-flood', { path: globalPicture, contentType: 'image/png' });
        await resume(page).click();
      }
      await restore(page, after, device === 'desktop' ? 70_000 : 30_000);
      expect(
        await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
      ).toBe(true);
      const restored = await audit(page);
      expect(restored.contexts).toBe(initial.contexts);
      expect(restored.lost).toBe(initial.lost);
      const profile = test.info().outputPath('war-of-wrath-' + device + '-gl-profile' + '.json');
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
          },
          null,
          2,
        ),
      );
      await test.info().attach('war-of-wrath-' + device + '-gl-profile', {
        path: profile,
        contentType: 'application/json',
      });

      expect(errors).toEqual([]);
    },
  );
}

test('a late War of Wrath scene import cannot replace the already-latched fallback chapter or revive it after skip', async ({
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

test('a failed War of Wrath scene import falls back; archival and reduced-motion travel never arm the scene', async ({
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
  await timeline(page).press('ArrowLeft');
  await expect(page).toHaveURL(/t=FA-587(?:&|$)/);
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible();
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await skip(page).click();
  await restore(page, 'FA-587');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await stepForward(page);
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
