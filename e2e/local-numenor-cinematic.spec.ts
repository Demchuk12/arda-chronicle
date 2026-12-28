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

const STAGE = 'numenor-local';
const MODULE = 'arda-local-numenor-stage';
const before = 'SA-3300';
const after = 'TA-3019';
const progress = (page: Page) => scene(page).getByRole('progressbar');
const pause = (page: Page) => scene(page).getByRole('button', { name: 'Призупинити' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });

async function forward(page: Page) {
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(scene(page).getByText('Загибель Нуменору', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
}

async function waitForLocalPicture(page: Page, stage = STAGE, freeze = false) {
  await expect(pause(page)).toBeEnabled({ timeout: 60_000 });
  if ((await canvas(page).getAttribute('data-cinematic-stage-state')) === 'loading') {
    // Slow software GPUs may need additional real-time preparation. Wait while paused
    // near the first picture, before the intentional approach deadline.
    await pause(page).click();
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
    ({ stage, freeze }) => {
      const canvas = document.querySelector('.sheet canvas');
      const dialog = document.querySelector('ac-scene-caption');
      const progress = dialog?.querySelector('progress');
      if (
        canvas?.getAttribute('data-cinematic-stage') !== stage ||
        !progress ||
        progress.value < 30
      )
        return false;
      if (freeze) {
        const button = [...dialog!.querySelectorAll('button')].find(
          (candidate) => candidate.textContent?.trim() === 'Призупинити',
        );
        if (!button || button.disabled) return false;
        button.click();
      }
      return true;
    },
    { stage, freeze },
    { timeout: 60_000, polling: 'raf' },
  );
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
      await openAtlas(page, STAGE, before, viewport);
      expect(await lazy()).toEqual([]);
      expect(await mordor()).toEqual([]);
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      expect(initial.contexts).toBeGreaterThan(0);

      await forward(page);
      await waitForLocalPicture(page, STAGE, true);
      expect((await lazy()).length).toBeGreaterThan(0);
      expect(await mordor()).toEqual([]);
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
        .attach('paused-numenor-' + device, { body: frozen, contentType: 'image/png' });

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
      await test.info().attach('numenor-' + device + '-gl-profile', {
        body: JSON.stringify({
          pausedProgress: Number(frozenProgress),
          initial: initial.gpu,
          beforeRestore: beforeRestore.gpu,
          restored: restored.gpu,
          submittedLocalFrames: restored.localFrames,
        }),
        contentType: 'application/json',
      });

      if (device === 'desktop') {
        // The new optional stage must not prefetch or displace the original Mordor scene.
        await page.getByRole('button', { name: 'Четверта епоха' }).click();
        await expect(scene(page).getByText('Падіння Барад-дура', { exact: true })).toBeVisible();
        await waitForLocalPicture(page, 'barad-dur-local');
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
  await expect(pause(page)).toBeEnabled({ timeout: 45_000 });
  await skip(page).click();
  await restore(page, before);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Третя епоха' }).click();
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
