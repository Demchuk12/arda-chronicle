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

const STAGE = 'two-trees-local';
const MODULE = 'arda-local-two-trees-stage';
const before = 'YT-1495';
const after = 'FA-472';
const progress = (page: Page) => scene(page).getByRole('progressbar');
const pause = (page: Page) => scene(page).getByRole('button', { name: 'Призупинити' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });

async function forward(page: Page) {
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await expect(scene(page).getByText('Згасання Двох Дерев', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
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
        progress.value < 30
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
    'The Two Trees scene is loaded on demand, pauses and resumes in the same renderer on ' + device,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const lazy = observeStageModule(page, MODULE);
      const mordor = observeStageModule(page, 'arda-local-mordor-stage');
      const numenor = observeStageModule(page, 'arda-local-numenor-stage');
      await openAtlas(page, STAGE, before, viewport);
      expect(await lazy()).toEqual([]);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      expect(initial.contexts).toBeGreaterThan(0);

      await forward(page);
      await pauseFirstRevealedFrame(page);
      expect((await lazy()).length).toBeGreaterThan(0);
      expect(await mordor()).toEqual([]);
      expect(await numenor()).toEqual([]);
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
        .attach('paused-two-trees-' + device, { body: frozen, contentType: 'image/png' });

      await resume(page).click();
      await expect
        .poll(async () => Number(await progress(page).getAttribute('value')), { timeout: 25_000 })
        .toBeGreaterThan(Number(frozenProgress));
      const beforeRestore = await audit(page);
      if (device === 'mobile') await skip(page).click();
      // Desktop exercises natural exit/reveal as well as renderer continuity.
      await restore(page, after, device === 'desktop' ? 70_000 : 30_000);
      expect(
        await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
      ).toBe(true);
      const restored = await audit(page);
      expect(restored.contexts).toBe(initial.contexts);
      expect(restored.lost).toBe(initial.lost);
      await test.info().attach('two-trees-' + device + '-gl-profile', {
        body: JSON.stringify({
          pausedProgress: Number(frozenProgress),
          initial: initial.gpu,
          beforeRestore: beforeRestore.gpu,
          restored: restored.gpu,
          submittedLocalFrames: restored.localFrames,
        }),
        contentType: 'application/json',
      });

      expect(errors).toEqual([]);
    },
  );
}

test('a late Two Trees scene import cannot replace the already-latched fallback chapter or revive it after skip', async ({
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

test('a failed Two Trees scene import falls back; archival and reduced-motion travel never arm the scene', async ({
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
  await page.getByRole('button', { name: 'Дерева', exact: true }).click();
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible();
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await skip(page).click();
  await restore(page, 'YT-1');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Перша епоха' }).click();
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
