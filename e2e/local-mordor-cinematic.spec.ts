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

const STAGE = 'barad-dur-local';
const STAGE_MODULE = 'arda-local-mordor-stage';

/** Caption progress is a floored integer; consider the corresponding interval
 * of the authored local action. A slow software GPU can legitimately stop
 * one beat later than the initial RAF observation. */
function captionsAtProgress(progress: number): readonly string[] {
  const low = ((progress * 19300) / 100 - 1300) / 12000;
  const high = (((progress + 1) * 19300) / 100 - 1300) / 12000;
  const ranges = [
    [0.24, 0.35, 'Барад-дур над Мордором'],
    [0.35, 0.5, 'Руйнування верхніх веж'],
    [0.5, 0.65, 'Падають стіни фортеці'],
    [0.65, 0.76, 'Пил над руїнами Барад-дура'],
  ] as const;
  return ranges.filter(([start, end]) => high >= start && low <= end).map(([, , label]) => label);
}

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
  await page.waitForFunction(
    (stage) => {
      const canvas = document.querySelector('.sheet canvas');
      const dialog = document.querySelector('ac-scene-caption');
      if (
        canvas?.getAttribute('data-cinematic-stage') !== stage ||
        (dialog?.querySelector('progress')?.value ?? 0) < 29 ||
        !dialog?.querySelector('.active-beat')?.textContent?.trim()
      )
        return false;
      const button = [...(dialog?.querySelectorAll('button') ?? [])].find(
        (candidate) => candidate.textContent?.trim() === 'Призупинити',
      );
      if (!button || button.disabled) return false;
      button.click();
      return true;
    },
    STAGE,
    { timeout: 60_000, polling: 'raf' },
  );
  await expect(resume).toBeVisible();
  await twoPaints(page);
  await expect(canvas(page)).toHaveAttribute('data-cinematic-stage', STAGE);
  const frozenProgress = Number(await progress.getAttribute('value'));
  const story = scene(page).locator('.active-beat');
  await expect(story).toBeVisible();
  const frozenCaption = (await story.textContent())?.trim() ?? '';
  expect(captionsAtProgress(Number(frozenProgress))).toContain(frozenCaption);
  expect(
    (await audit(page)).localFrames.some((frame) => frame.draws > 5 && frame.triangles > 1000),
  ).toBe(true);
  const picture = test.info().outputPath('mordor-mobile-paused.png');
  const frozen = await canvas(page).screenshot({
    path: picture,
    animations: 'disabled',
    timeout: 60_000,
  });
  await page.waitForTimeout(750);
  await expect(progress).toHaveAttribute('value', String(frozenProgress));
  await expect(story).toHaveText(frozenCaption);
  const frozenAgain = await canvas(page).screenshot({ animations: 'disabled', timeout: 60_000 });
  expect(frozenAgain.equals(frozen)).toBe(true);
  await test.info().attach('paused-mobile-local-stage', {
    path: picture,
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
  const profile = test.info().outputPath('local-stage-webgl-profile' + '.json');
  await writeFile(
    profile,
    JSON.stringify(
      {
        pausedProgress: frozenProgress,
        pausedCaption: frozenCaption,
        initial: initial.gpu,
        beforeSkip: beforeSkip.gpu,
        restored: final.gpu,
        submittedLocalFrames: final.localFrames,
      },
      null,
      2,
    ),
  );
  await test
    .info()
    .attach('local-stage-webgl-profile', { path: profile, contentType: 'application/json' });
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
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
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
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await expect(scene(page).getByRole('button', { name: 'Призупинити' })).toBeEnabled({
    timeout: 45_000,
  });
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'TA-3019');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Четверта епоха' }).click();
  await restore(page, 'FO-1');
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
