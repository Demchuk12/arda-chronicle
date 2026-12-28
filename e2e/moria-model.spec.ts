import { expect, test } from '@playwright/test';

for (const device of ['desktop', 'phone'] as const) {
  test(`Moria renders the rebuilt ${device} mesh and opens the Silverlode spring view`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000);
    await page.setViewportSize(
      device === 'desktop' ? { width: 1280, height: 800 } : { width: 390, height: 844 },
    );
    await page.goto('/mistsia/moria');
    test.skip(
      !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
      'WebGL2 unavailable',
    );
    const file = device === 'phone' ? '/models/moria.phone.glb.gz' : '/models/moria.glb.gz';
    const loaded = page.waitForResponse((response) => response.url().endsWith(file), {
      timeout: 60_000,
    });
    await page.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await loaded).ok()).toBe(true);
    const model = page.getByRole('img', { name: /модель Морії/ });
    await expect(model).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();

    const spring = page.getByRole('button', { name: 'Джерело Срібложилки' });
    await spring.click();
    await expect(spring).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByText(/Нижче Дзеркального озера лежить окреме глибоке джерело/),
    ).toBeVisible();
    // Reviewable pixels of the actual model, not just the textual caption.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await model.screenshot({ path: testInfo.outputPath('spring.png'), timeout: 45_000 });
  });
}
