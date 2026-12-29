import { expect, test, type Page } from '@playwright/test';
import { audit, canvas, openAtlas, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 240_000 });

interface LocalBake {
  id: number;
  state: string;
  width: number;
  region: { x: number; y: number; width: number; height: number };
}

interface LocalAudit {
  posted: LocalBake[];
  held: number[];
  outstanding: number;
  peak: number;
  uploads: number;
}

/** Hold genuine worker responses before the renderer's own onmessage callback.
 * No field is synthesized; the actual worker computes each tile normally. */
async function holdLocalTerrain(page: Page) {
  await page.addInitScript(() => {
    const stats: LocalAudit = { posted: [], held: [], outstanding: 0, peak: 0, uploads: 0 };
    const registered = new WeakSet<Worker>();
    const localIds = new Set<number>();
    const dimensions = new Set<number>();
    const releaseIds = new Set<number>();
    const responses = new Map<number, { worker: Worker; event: MessageEvent }>();
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, data: unknown, ...args: unknown[]) {
      if (!registered.has(this)) {
        registered.add(this);
        this.addEventListener('message', (event: MessageEvent<{ id?: number }>) => {
          const id = event.data.id;
          if (id === undefined) return;
          if (localIds.has(id) && !releaseIds.has(id)) {
            event.stopImmediatePropagation();
            responses.set(id, { worker: this, event });
            stats.held.push(id);
            return;
          }
          stats.outstanding--;
        });
      }
      const request = data as {
        kind?: string;
        id?: number;
        request?: {
          state: string;
          width: number;
          region?: LocalBake['region'];
          stage?: string;
        };
      };
      if (request.kind === 'bake' && request.id !== undefined) {
        stats.outstanding++;
        stats.peak = Math.max(stats.peak, stats.outstanding);
        const detail = request.request;
        if (detail?.region && !detail.stage) {
          stats.posted.push({
            id: request.id,
            state: detail.state,
            width: detail.width,
            region: detail.region,
          });
          dimensions.add(detail.width);
          localIds.add(request.id);
        }
      }
      Reflect.apply(post, this, [data, ...args]);
    } as typeof Worker.prototype.postMessage;
    // Track real local-resolution texture storage/upload calls. Overview fields
    // are rectangular; local tiles are square at the configured 896/1344 size.
    const gl = WebGL2RenderingContext.prototype as unknown as Record<
      string,
      (...args: unknown[]) => unknown
    >;
    for (const [name, x, y] of [
      ['texStorage2D', 3, 4],
      ['texImage2D', 3, 4],
      ['texSubImage2D', 4, 5],
    ] as const) {
      const method = gl[name];
      gl[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        if (typeof args[x] === 'number' && args[x] === args[y] && dimensions.has(args[x] as number))
          stats.uploads++;
        return Reflect.apply(method, this, args);
      };
    }
    Object.assign(window, {
      __localReliefAudit: stats,
      __releaseLocalRelief: (id: number) => {
        const held = responses.get(id);
        if (!held) throw new Error('No genuine held field for ' + id);
        responses.delete(id);
        releaseIds.add(id);
        held.worker.dispatchEvent(new MessageEvent('message', { data: held.event.data }));
        // Return in this same JS turn: a replacement was already queued
        // only if finishing the old response synchronously posts it.
        return stats.posted.length;
      },
    });
  });
}

const localAudit = (page: Page) =>
  page.evaluate(() => (window as unknown as { __localReliefAudit: LocalAudit }).__localReliefAudit);

async function release(page: Page, id: number) {
  return page.evaluate(
    (id) =>
      (window as unknown as { __releaseLocalRelief: (id: number) => number }).__releaseLocalRelief(
        id,
      ),
    id,
  );
}

async function waitHeld(page: Page, count: number) {
  await expect
    .poll(async () => (await localAudit(page)).held.length, { timeout: 90_000 })
    .toBe(count);
  return (await localAudit(page)).posted[count - 1];
}

async function settleReplacement(page: Page) {
  // The renderer deliberately waits 320 ms after the final camera movement.
  // Let that real debounce callback run while the old response is still held.
  await page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve, 480)));
  expect((await localAudit(page)).posted).toHaveLength(1);
}

async function verifyReplacement(page: Page, first: LocalBake, originalUploads: number) {
  expect(await release(page, first.id)).toBe(2);
  const next = await waitHeld(page, 2);
  expect(next.id).not.toBe(first.id);
  expect(next.state).toBe(first.state);
  await twoPaints(page);
  expect((await localAudit(page)).uploads).toBe(originalUploads);
  expect((await localAudit(page)).peak).toBe(1);
  // The accepted new region really is displayed by the unchanged renderer.
  expect(await release(page, next.id)).toBe(2);
  await expect
    .poll(async () => (await localAudit(page)).uploads, { timeout: 60_000 })
    .toBeGreaterThan(originalUploads);
  expect((await localAudit(page)).peak).toBe(1);
  await expect(scene(page)).toHaveCount(0);
  return next;
}

test('a distant same-age pan discards the held local tile and immediately posts the newest one', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await holdLocalTerrain(page);
  await openAtlas(page, 'local-terrain-audit', 'TA-3019&cam=1200,600,200', {
    width: 1280,
    height: 800,
  });
  const original = (await canvas(page).elementHandle())!;
  const before = await audit(page);
  const first = await waitHeld(page, 1);
  const originalUploads = (await localAudit(page)).uploads;

  const map = page.locator('svg.map');
  const box = (await map.boundingBox())!;
  const centre = async () =>
    page.locator('svg.map > g[transform]').evaluate((group: SVGGElement) => {
      const rect = group.ownerSVGElement!.getBoundingClientRect();
      const point = new DOMPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      ).matrixTransform(group.getScreenCTM()!.inverse());
      return [point.x, point.y];
    });
  for (let i = 0; i < 2; i++) {
    const x = box.x + box.width * 0.71;
    const y = box.y + box.height * 0.53;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - box.width * 0.5, y, { steps: 5 });
    await page.mouse.up();
  }
  const oldX = first.region.x + first.region.width / 2;
  await expect.poll(async () => Math.abs((await centre())[0] - oldX)).toBeGreaterThan(120);
  await settleReplacement(page);
  const next = await verifyReplacement(page, first, originalUploads);
  expect(Math.abs(next.region.x + next.region.width / 2 - oldX)).toBeGreaterThan(120);
  expect(Math.abs(next.region.x + next.region.width / 2 - (await centre())[0])).toBeLessThan(2);
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect((await audit(page)).contexts).toBe(before.contexts);
  expect((await audit(page)).lost).toBe(before.lost);
  expect(new URL(page.url()).searchParams.get('t')).toBe('TA-3019');
  expect(errors).toEqual([]);
});

test('stationary flight resize invalidates the held desktop footprint without moving its camera', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await holdLocalTerrain(page);
  await openAtlas(page, 'local-terrain-resize', 'TA-3019&view=flight&cam=1200,600,400,0.66,0', {
    width: 1280,
    height: 800,
  });
  const hud = page.locator('ac-free-flight-controls');
  await expect(hud).toBeVisible({ timeout: 60_000 });
  const original = (await canvas(page).elementHandle())!;
  const before = await audit(page);
  const first = await waitHeld(page, 1);
  const originalUploads = (await localAudit(page)).uploads;
  const readings = hud.locator('.flight-state .reading');
  const readout = await readings.allTextContents();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => {
      const box = await canvas(page).boundingBox();
      return box ? box.width / box.height : 0;
    })
    .toBeLessThan(0.65);
  await expect(readings).toHaveText(readout);
  await settleReplacement(page);
  const next = await verifyReplacement(page, first, originalUploads);
  expect(next.region.width).toBeGreaterThan(first.region.width);
  expect(next.region.x + next.region.width / 2).toBeCloseTo(
    first.region.x + first.region.width / 2,
    3,
  );
  expect(next.region.y + next.region.height / 2).toBeCloseTo(
    first.region.y + first.region.height / 2,
    3,
  );
  await expect(readings).toHaveText(readout);
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect((await audit(page)).contexts).toBe(before.contexts);
  expect((await audit(page)).lost).toBe(before.lost);
  expect(errors).toEqual([]);
});
