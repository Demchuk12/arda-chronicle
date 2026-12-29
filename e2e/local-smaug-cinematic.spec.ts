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

test.describe.configure({ timeout: 240_000 });

const STAGE = 'smaug-local';
const MODULE = 'arda-local-smaug-stage';
const before = 'TA-2941';
const after = 'TA-2942';
const replay = (page: Page) =>
  page.getByRole('button', { name: 'Переглянути загибель Озерного міста' });
const resume = (page: Page) => scene(page).getByRole('button', { name: 'Продовжити' });
const skip = (page: Page) => scene(page).getByRole('button', { name: 'Пропустити' });
const progress = (page: Page) => scene(page).getByRole('progressbar');

async function start(page: Page) {
  await replay(page).click();
  await expect(page).toHaveURL(/t=TA-2942(?:&|$)/);
  await expect(scene(page).getByText('Загибель Озерного міста', { exact: true })).toBeVisible({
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

/** Approximate phase ranges from the actual authored 18s action, 1.3s lead,
 * .7s hold and 1.2s restoration. The caption reports floored elapsed percent.
 * Never seek or replace the application's clock. */
function percent(phase: number) {
  return Math.floor(((1300 + 18_000 * phase) / 21_200) * 100);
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

for (const [device, viewport] of [
  ['desktop', { width: 1280, height: 800 }],
  ['mobile', { width: 390, height: 844 }],
] as const) {
  test(
    'Smaug attack paints intact, burning and ruined Lake-town on ' + device,
    async ({ page }, info) => {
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
      await openAtlas(page, STAGE, before + '&place=esgaroth', viewport);
      expect(await lazy()).toEqual([]);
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
        { name: 'intact', min: 0.19, max: 0.292, caption: 'Смоґ наближається' },
        { name: 'burning', min: 0.43, max: 0.56, caption: 'Місто руйнується у вогні' },
        { name: 'aftermath', min: 0.68, max: 0.79, caption: 'Палі й руїни старого міста' },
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
        if (beat.name === 'intact') {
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
      await restore(page, after, 90_000);
      await expect(page).toHaveURL(/place=esgaroth(?:&|$)/);
      await expect(replay(page)).toBeVisible({ timeout: 30_000 });
      expect(
        await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
      ).toBe(true);
      const final = await audit(page);
      expect(final.contexts).toBe(initial.contexts);
      expect(final.lost).toBe(initial.lost);
      await info.attach('smaug-gl-profile', {
        body: JSON.stringify({
          evidence,
          initial: initial.gpu,
          final: final.gpu,
          localFrames: final.localFrames,
        }),
        contentType: 'application/json',
      });
      expect(errors).toEqual([]);
    },
  );
}

test('archival reverse and a reduced-motion replay do not load or arm the Smaug stage', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const lazy = observeStageModule(page, MODULE);
  await openAtlas(page, STAGE, after + '&place=esgaroth');
  const initial = await audit(page);
  const slider = page.getByRole('slider', { name: 'Лік років' });
  await slider.focus();
  await slider.press('ArrowLeft');
  await expect(page).toHaveURL(/t=TA-2941(?:&|$)/);
  await expect(scene(page).getByText('Архівний погляд назад')).toBeVisible({ timeout: 30_000 });
  await expect(scene(page).locator('.active-beat')).toHaveCount(0);
  await skip(page).click();
  await restore(page, before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Timeline navigation clears the selected panel, so find the city again
  // through the real map search before replaying from the archived date.
  await page.getByRole('combobox', { name: 'Пошук місця' }).fill('Esgaroth');
  await page.getByRole('option', { name: /Озерне місто/ }).click();
  await expect(page).toHaveURL(/place=esgaroth(?:&|$)/);
  await replay(page).click();
  await restore(page, after);
  await twoPaints(page);
  expect(await lazy()).toEqual([]);
  const final = await audit(page);
  expect(final.markers.some((entry) => entry.before === STAGE || entry.after === STAGE)).toBe(
    false,
  );
  expect(final.localFrames).toEqual([]);
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});

test('an exact forward timeline crossing falls open when the real lazy Smaug stage request fails', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openAtlas(page, STAGE, before);
  const initial = await audit(page);
  const original = (await canvas(page).elementHandle())!;
  // Track any transient geography marker, including one added and removed
  // between test observations. Smaug is a dated local story, not a continent
  // shape transition, even when its optional stage fails to load.
  await original.evaluate((element) => {
    const trace: (string | null)[] = [];
    Object.assign(window, { __smaugGeographyMarkers: trace });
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
  const slider = page.getByRole('slider', { name: 'Лік років' });
  await slider.focus();
  // The scale allocates more than one integer slider position per Third Age
  // year. The first step stays in 2941; the second crosses precisely to 2942.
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
  await expect
    .poll(async () => Number(await progress(page).getAttribute('value')), {
      timeout: 25_000,
    })
    .toBeGreaterThan(0);
  await expect(canvas(page)).not.toHaveAttribute('data-cinematic-stage', STAGE);
  await skip(page).click();
  await restore(page, after);
  await twoPaints(page);
  const final = await audit(page);
  expect(final.localFrames).toEqual([]);
  expect(final.markers.some((entry) => entry.before === STAGE || entry.after === STAGE)).toBe(
    false,
  );
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __smaugGeographyMarkers: (string | null)[] })
          .__smaugGeographyMarkers,
    ),
  ).toEqual([]);
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect(final.contexts).toBe(initial.contexts);
  expect(final.lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});
