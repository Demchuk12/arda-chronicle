import { expect, test, type Page } from '@playwright/test';

export const canvas = (page: Page) => page.locator('.sheet canvas');
export const scene = (page: Page) => page.getByRole('dialog', { name: 'Історична сцена' });

export interface StageAudit {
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

async function installContextAudit(page: Page, stage: string) {
  await page.addInitScript((stage) => {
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
          document.querySelector('canvas[data-cinematic-stage="' + stage + '"]')
        )
          audit.localFrames.push({
            wall: now,
            draws: draws - before,
            triangles: triangles - geometry,
          });
      });
  }, stage);
}

export async function audit(page: Page): Promise<StageAudit> {
  return page.evaluate(() => (window as unknown as { __stageAudit: StageAudit }).__stageAudit);
}

export async function openAtlas(
  page: Page,
  stage: string,
  date: string,
  viewport = { width: 390, height: 844 },
) {
  await installContextAudit(page, stage);
  await page.setViewportSize(viewport);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?t=' + date);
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
export function observeStageModule(
  page: Page,
  moduleName: string,
): () => Promise<readonly string[]> {
  const urls = new Set<string>();
  const reads: Promise<void>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() !== 'script') return;
    reads.push(
      response
        .text()
        .then((text) => {
          if (text.includes(moduleName)) urls.add(response.url());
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
export async function controlStageModule(page: Page, moduleName: string, mode: 'hold' | 'reject') {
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
    if (!text.includes(moduleName)) {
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

export async function restore(page: Page, date: string, timeout = 30_000) {
  await expect(page).toHaveURL(new RegExp('t=' + date + '(?:&|$)'));
  await expect(scene(page)).toHaveCount(0, { timeout });
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await expect(
    page.locator('canvas[data-cinematic-stage], canvas[data-cinematic-stage-state]'),
  ).toHaveCount(0);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.locator('ac-time-scale')).toBeVisible();
  await expect(page.locator('ac-map-zoom')).toBeVisible();
}

export async function twoPaints(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
