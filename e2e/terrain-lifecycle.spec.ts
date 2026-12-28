import { expect, test } from '@playwright/test';

interface TerrainAudit {
  posted: number;
  outstanding: number;
  peak: number;
  injected: number;
}

async function monitorTerrain(page: import('@playwright/test').Page, failFirstOverview = false) {
  await page.addInitScript((injectFailure) => {
    const audit: TerrainAudit = { posted: 0, outstanding: 0, peak: 0, injected: 0 };
    Object.assign(window, { __terrainAudit: audit });
    const send = Worker.prototype.postMessage;
    const registered = new WeakSet<Worker>();
    Worker.prototype.postMessage = function (this: Worker, message: unknown, ...rest: unknown[]) {
      if (!registered.has(this)) {
        registered.add(this);
        this.addEventListener('message', (event: MessageEvent<{ id?: number }>) => {
          if (event.data.id !== undefined) audit.outstanding--;
        });
      }
      const request = message as {
        kind?: string;
        id?: number;
        request?: { region?: unknown };
      };
      if (request.kind === 'bake') {
        audit.posted++;
        audit.outstanding++;
        audit.peak = Math.max(audit.peak, audit.outstanding);
        if (injectFailure && !request.request?.region && !audit.injected) {
          audit.injected++;
          queueMicrotask(() =>
            this.dispatchEvent(
              new MessageEvent('message', {
                data: { id: request.id, error: 'Test: terrain bake failed' },
              }),
            ),
          );
          return;
        }
      }
      Reflect.apply(send, this, [message, ...rest]);
    } as typeof Worker.prototype.postMessage;
  }, failFirstOverview);
}

test('skipping and replacing a cinematic chapter preserves one-worker-at-a-time terrain', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await monitorTerrain(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?t=SA-3300');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Третя епоха' }).click();
  await expect(page.getByRole('button', { name: 'Пропустити' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/TA-3019/);
  await expect(page.getByRole('button', { name: 'Пропустити' })).toHaveCount(0);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Перша епоха' }).click();
  await page.getByRole('button', { name: 'Пропустити' }).click();
  await expect(page).toHaveURL(/FA-472/);
  await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
  const audit = await page.evaluate(
    () => (window as unknown as { __terrainAudit: TerrainAudit }).__terrainAudit,
  );
  expect(audit.posted).toBeGreaterThan(1);
  expect(audit.peak).toBe(1);
  expect(errors).toEqual([]);
});

test('a failed overview leaves the engraved atlas navigable without a rejected-promise error', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await monitorTerrain(page, true);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?t=TA-3019');
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
    'WebGL2 unavailable',
  );
  await page.waitForFunction(
    () => (window as unknown as { __terrainAudit: TerrainAudit }).__terrainAudit.injected > 0,
    undefined,
    { timeout: 30_000 },
  );
  await expect(page.locator('.sheet.relief')).toHaveCount(0);
  await page.getByRole('button', { name: 'Мінас-Тіріт' }).click();
  await expect(page).toHaveURL(/place=minas-tirith/);
  await expect(page.getByRole('complementary', { name: 'Мінас-Тіріт' })).toBeVisible();
  expect(errors).toEqual([]);
});
