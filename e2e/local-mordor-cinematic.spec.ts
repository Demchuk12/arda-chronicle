import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 180_000 });

const STAGE = 'barad-dur-local';
const STAGE_MODULE = 'arda-local-mordor-stage';
const canvas = (page: Page) => page.locator('.sheet canvas');
const scene = (page: Page) => page.getByRole('dialog', { name: 'Історична сцена' });

interface StageAudit {
  contexts: number;
  lost: number;
  probing: boolean;
  gpu: {
    createdBuffers: number;
    deletedBuffers: number;
    createdTextures: number;
    deletedTextures: number;
  };
  localFrames: { wall: number; draws: number; triangles: number }[];
  markers: { name: string; before: string | null; after: string | null }[];
}

async function installContextAudit(page: Page) {
  await page.addInitScript(() => {
    const audit: StageAudit = {
      contexts: 0,
      lost: 0,
      probing: false,
      gpu: { createdBuffers: 0, deletedBuffers: 0, createdTextures: 0, deletedTextures: 0 },
      localFrames: [],
      markers: [],
    };
    Object.assign(window, { __stageAudit: audit });
    const seen = new WeakSet<object>();
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      const context = Reflect.apply(original, this, [type, ...args]);
      if (
        context &&
        /^(webgl2?|experimental-webgl)$/.test(type) &&
        !audit.probing &&
        !seen.has(context)
      ) {
        seen.add(context);
        audit.contexts++;
        this.addEventListener('webglcontextlost', () => audit.lost++);
      }
      return context;
    } as typeof HTMLCanvasElement.prototype.getContext;
    // Diagnostic submitted GL work, not hardware GPU time or an FPS estimate. Count
    // the frames that actually render the local stage, and resource releases at skip.
    const gl = WebGL2RenderingContext.prototype as unknown as Record<
      string,
      (...args: unknown[]) => unknown
    >;
    for (const [method, counter] of [
      ['createBuffer', 'createdBuffers'],
      ['deleteBuffer', 'deletedBuffers'],
      ['createTexture', 'createdTextures'],
      ['deleteTexture', 'deletedTextures'],
    ] as const) {
      const call = gl[method];
      gl[method] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        audit.gpu[counter]++;
        return Reflect.apply(call, this, args);
      };
    }
    let draws = 0;
    let triangles = 0;
    for (const [method, countIndex, instanceIndex] of [
      ['drawElements', 1, -1],
      ['drawArrays', 2, -1],
      ['drawElementsInstanced', 1, 4],
      ['drawArraysInstanced', 2, 3],
    ] as const) {
      const call = gl[method];
      gl[method] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        draws++;
        if (args[0] === this.TRIANGLES)
          triangles +=
            Math.floor(Number(args[countIndex]) / 3) *
            (instanceIndex < 0 ? 1 : Number(args[instanceIndex]));
        return Reflect.apply(call, this, args);
      };
    }
    const requestFrame = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback: FrameRequestCallback) =>
      requestFrame.call(window, (now) => {
        const before = draws;
        const geometry = triangles;
        callback(now);
        if (
          draws > before &&
          document.querySelector('canvas[data-cinematic-stage="barad-dur-local"]')
        )
          audit.localFrames.push({
            wall: now,
            draws: draws - before,
            triangles: triangles - geometry,
          });
      });
  });
}

async function audit(page: Page): Promise<StageAudit> {
  return page.evaluate(() => (window as unknown as { __stageAudit: StageAudit }).__stageAudit);
}

async function openAtlas(page: Page) {
  await installContextAudit(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?t=TA-3019');
  const webgl = await page.evaluate(() => {
    const audit = (window as unknown as { __stageAudit: StageAudit }).__stageAudit;
    audit.probing = true;
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } finally {
      audit.probing = false;
    }
  });
  test.skip(!webgl, 'WebGL2 unavailable');
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await canvas(page).evaluate((element) => {
    const audit = (window as unknown as { __stageAudit: StageAudit }).__stageAudit;
    const observer = new MutationObserver((changes) => {
      for (const change of changes) {
        const name = change.attributeName!;
        audit.markers.push({ name, before: change.oldValue, after: element.getAttribute(name) });
      }
    });
    observer.observe(element, {
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['data-cinematic-stage', 'data-cinematic-stage-state'],
    });
  });
  await expect(
    page.locator('canvas[data-cinematic-stage], canvas[data-cinematic-stage-state]'),
  ).toHaveCount(0);
}

/** The hashed lazy module is identified by its actual scene-name literal, not an unstable
 * bundle filename. The positive test observes real network responses without modifying them. */
function observeStageModule(page: Page): () => Promise<readonly string[]> {
  const urls = new Set<string>();
  const reads: Promise<void>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() !== 'script') return;
    reads.push(
      response
        .text()
        .then((text) => {
          if (text.includes(STAGE_MODULE)) urls.add(response.url());
        })
        .catch(() => undefined),
    );
  });
  return async () => {
    await Promise.all([...reads]);
    return [...urls];
  };
}

/** Only intercept scripts requested after the already-rendered atlas. Download the actual
 * response to identify the lazy stage by its stable scene name, then hold or abort delivery.
 * Other imports are fulfilled unchanged, so neither test exercises a fake scene. */
async function controlStageModule(page: Page, mode: 'hold' | 'reject') {
  let requests = 0;
  let delivered = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'script') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const text = await response.text();
    if (!text.includes(STAGE_MODULE)) {
      await route.fulfill({ response });
      return;
    }
    requests++;
    if (mode === 'hold') {
      await gate;
      await route.fulfill({ response });
    } else {
      await route.abort('failed');
    }
    delivered++;
  });
  return { requests: () => requests, delivered: () => delivered, release };
}

async function forward(page: Page) {
  await page.getByRole('button', { name: 'Четверта епоха' }).click();
  await expect(scene(page)).toBeVisible({ timeout: 30_000 });
  await expect(scene(page).getByText('Падіння Барад-дура', { exact: true })).toBeVisible();
}

async function restore(page: Page, date: 'FO-1' | 'TA-3019') {
  await expect(page).toHaveURL(new RegExp('t=' + date + '(?:&|$)'));
  await expect(scene(page)).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await expect(
    page.locator('canvas[data-cinematic-stage], canvas[data-cinematic-stage-state]'),
  ).toHaveCount(0);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.locator('ac-time-scale')).toBeVisible();
  await expect(page.locator('ac-map-zoom')).toBeVisible();
}

async function twoPaints(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

test('Barad-dûr is loaded on demand and the actual mobile local scene freezes and resumes in the same atlas renderer', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const lazyUrls = observeStageModule(page);
  await openAtlas(page);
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
  await openAtlas(page);
  const initial = await audit(page);
  const gate = await controlStageModule(page, 'hold');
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
  await openAtlas(page);
  const initial = await audit(page);
  const gate = await controlStageModule(page, 'reject');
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
