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

const STAGE = 'barad-dur-local';
const STAGE_MODULE = 'arda-local-mordor-stage';
async function forward(page: Page) {
  await page.getByRole('button', { name: 'Четверта епоха' }).click();
  await expect(scene(page)).toBeVisible({ timeout: 30_000 });
  await expect(scene(page).getByText('Падіння Барад-дура', { exact: true })).toBeVisible();
}

test('Barad-dûr is loaded on demand and the actual mobile local scene freezes and resumes in the same atlas renderer', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const lazyUrls = observeStageModule(page, STAGE_MODULE);
  await openAtlas(page, STAGE, 'TA-3019');
  expect(await lazyUrls()).toEqual([]);
  const originalCanvas = (await canvas(page).elementHandle())!;
  const initial = await audit(page);
  expect(initial.contexts).toBeGreaterThan(0);

  await forward(page);
  const pause = scene(page).getByRole('button', { name: 'Призупинити' });
  const resume = scene(page).getByRole('button', { name: 'Продовжити' });
  await expect(pause).toBeEnabled({ timeout: 60_000 });
  // On a software renderer allow late shader compilation to finish while the player is
  // deliberately paused near the first picture, instead of assuming a wall-clock FPS.
  const state = await canvas(page).getAttribute('data-cinematic-stage-state');
  if (state === 'loading') {
    await pause.click();
    await expect(resume).toBeVisible();
    await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'ready', {
      timeout: 45_000,
    });
    await resume.click();
  }

  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE, { timeout: 60_000 });
  expect((await lazyUrls()).length).toBeGreaterThan(0);
  expect((await audit(page)).contexts).toBe(initial.contexts);
  const progress = scene(page).getByRole('progressbar');
  // The first local frame is intentionally covered by a cloud cut. Wait past the
  // 24% action-phase reveal (about 28% chapter progress) to test the visible scene.
  await expect
    .poll(async () => Number(await progress.getAttribute('value')), { timeout: 30_000 })
    .toBeGreaterThanOrEqual(29);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
  await pause.click();
  await expect(resume).toBeVisible();
  await twoPaints(page);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
  const frozenProgress = Number(await progress.getAttribute('value'));
  const frozen = await canvas(page).screenshot({ animations: 'disabled' });
  await page.waitForTimeout(750);
  await expect(progress).toHaveAttribute('value', String(frozenProgress));
  const frozenAgain = await canvas(page).screenshot({ animations: 'disabled' });
  expect(frozenAgain.equals(frozen)).toBe(true);
  await test.info().attach('paused-mobile-local-stage', {
    body: frozen,
    contentType: 'image/png',
  });

  await resume.click();
  await expect
    .poll(async () => Number(await progress.getAttribute('value')), { timeout: 25_000 })
    .toBeGreaterThan(frozenProgress);
  const beforeSkip = await audit(page);
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'FO-1');
  expect(
    await originalCanvas.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  const final = await audit(page);
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(errors).toEqual([]);
  await test.info().attach('local-stage-webgl-profile', {
    body: JSON.stringify({
      pausedProgress: frozenProgress,
      initial: initial.gpu,
      beforeSkip: beforeSkip.gpu,
      restored: final.gpu,
      submittedLocalFrames: final.localFrames,
    }),
    contentType: 'application/json',
  });
});

test('skipping while the local scene module is still loading restores the atlas and ignores its late result', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, STAGE, 'TA-3019');
  const initial = await audit(page);
  const gate = await controlStageModule(page, STAGE_MODULE, 'hold');
  try {
    await forward(page);
    await expect.poll(gate.requests, { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(scene(page).getByRole('button', { name: 'Пропустити' })).toBeEnabled();
    await scene(page).getByRole('button', { name: 'Пропустити' }).click();
    await restore(page, 'FO-1');
    // A late successful module response must not reopen a discarded chapter.
    gate.release();
    await expect.poll(gate.delivered, { timeout: 30_000 }).toBeGreaterThan(0);
    await page.waitForLoadState('networkidle', { timeout: 30_000 });
    await twoPaints(page);
    await restore(page, 'FO-1');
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

test('a failed local scene import falls back to the map cinematic; archival and reduced-motion travel never prepare it', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, STAGE, 'TA-3019');
  const initial = await audit(page);
  const gate = await controlStageModule(page, STAGE_MODULE, 'reject');
  await forward(page);
  await expect.poll(gate.delivered, { timeout: 30_000 }).toBeGreaterThan(0);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage-state', 'fallback', {
    timeout: 45_000,
  });
  await expect(scene(page).getByRole('button', { name: 'Призупинити' })).toBeEnabled({
    timeout: 45_000,
  });
  await expect
    .poll(async () => Number(await scene(page).getByRole('progressbar').getAttribute('value')), {
      timeout: 25_000,
    })
    .toBeGreaterThan(0);
  await expect(page.locator('canvas[data-cinematic-stage="barad-dur-local"]')).toHaveCount(0);
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'FO-1');

  const markerCount = (await audit(page)).markers.length;
  const requests = gate.requests();
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible();
  await expect(scene(page).getByRole('button', { name: 'Призупинити' })).toBeEnabled({
    timeout: 45_000,
  });
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'TA-3019');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Четверта епоха' }).click();
  await restore(page, 'FO-1');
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
