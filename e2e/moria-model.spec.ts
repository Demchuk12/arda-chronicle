import { expect, test } from '@playwright/test';

for (const device of ['desktop', 'phone'] as const) {
  test(`Moria renders the rebuilt ${device} mesh and opens the Silverlode spring view`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(240_000);
    await page.setViewportSize(
      device === 'desktop' ? { width: 1280, height: 800 } : { width: 390, height: 844 },
    );
    await page.goto('/mistsia/moria');
    test.skip(
      !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))),
      'WebGL2 unavailable',
    );
    const file = device === 'phone' ? '/models/moria.phone.glb.gz' : '/models/moria.glb.gz';
    const requestedModels: string[] = [];
    page.on('request', (request) => {
      if (/\/models\/moria(?:\.phone)?\.glb\.gz$/.test(request.url()))
        requestedModels.push(request.url());
    });
    const loaded = page.waitForResponse((response) => response.url().endsWith(file), {
      timeout: 60_000,
    });
    await page.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    expect((await loaded).ok()).toBe(true);
    const model = page.getByRole('img', { name: /модель Морії/ });
    await expect(model).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: 'Повернути праворуч' })).toBeVisible();

    // These are authored stations checked against both decoded meshes. The
    // same original renderer supports standing views, optical zoom, reset,
    // and ordinary aerial inspection; none of these choices reload a GLB.
    const originalCanvas = (await model.elementHandle())!;
    const viewer = page.locator('ac-model-viewer');
    const scale = viewer.locator('.model-scale');
    const scaleValue = async () => ({
      text: await scale.innerText(),
      pixels: await scale
        .locator('.scale-bar')
        .evaluate((bar) => (bar as HTMLElement).style.inlineSize),
    });
    for (const label of ['Серед стовпів', 'Біля безодні']) {
      const station = viewer.getByRole('button', { name: label, exact: true });
      await station.click();
      await expect(station).toHaveAttribute('aria-pressed', 'true');
      await expect(model).toHaveAttribute('data-ground-view', 'active');
      await expect(model).toHaveAttribute('tabindex', '0');
      await expect(scale).toBeVisible();
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      const before = await scaleValue();
      await viewer.getByRole('button', { name: 'Наблизити', exact: true }).click();
      await expect.poll(scaleValue).not.toEqual(before);
      await viewer.getByRole('button', { name: 'Відновити початковий ракурс' }).click();
      await expect.poll(scaleValue).toEqual(before);
      expect(
        await originalCanvas.evaluate(
          (el) => el === document.querySelector('ac-model-viewer canvas'),
        ),
      ).toBe(true);
    }

    const second = viewer.getByRole('button', { name: 'Друга зала', exact: true });
    await second.click();
    await expect(second).toHaveAttribute('aria-pressed', 'true');
    await expect(model).not.toHaveAttribute('data-ground-view', 'active');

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
    expect(requestedModels).toHaveLength(1);
  });
}
