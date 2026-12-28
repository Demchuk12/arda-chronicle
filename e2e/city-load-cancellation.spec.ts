import { expect, test } from '@playwright/test';

test('leaving a loading city cancels its old request and reopening uses a new stage', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const realFetch = window.fetch.bind(window);
    const probe = { started: false, cancelled: false };
    Object.assign(window, { cityLoadProbe: probe });
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!probe.started && /(?:^|\/)models\/edoras(?:\.phone)?\.glb\.gz$/.test(url)) {
        probe.started = true;
        const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
        return new Promise<Response>((_resolve, reject) => {
          signal?.addEventListener(
            'abort',
            () => {
              probe.cancelled = true;
              reject(signal.reason);
            },
            { once: true },
          );
        });
      }
      return realFetch(input, init);
    };
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('AbortError'))
      errors.push(message.text());
  });

  await page.goto('/mistsia/edoras');
  const viewer = page.locator('ac-model-viewer');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Модель завантажується');
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { cityLoadProbe: { started: boolean } }).cityLoadProbe.started,
      ),
    )
    .toBe(true);

  // Angular router navigation, not a reload that would abort a fetch anyway.
  await page.getByRole('link', { name: /До каталогу місць/ }).click();
  await expect(page).toHaveURL(/\/mistsia$/);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { cityLoadProbe: { cancelled: boolean } }).cityLoadProbe.cancelled,
      ),
    )
    .toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/mistsia\/edoras$/);
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible({
    timeout: 60_000,
  });
  expect(errors).toEqual([]);
});
