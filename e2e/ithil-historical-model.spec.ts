import { expect, test } from '@playwright/test';

test('the dated city loads only its historical mesh and compares the two states in the real viewer', async ({
  page,
}) => {
  const meshes: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (/\/models\/minas-(?:ithil|morgul)(?:\.phone)?\.glb\.gz$/.test(path)) {
      meshes.push(path);
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia/minas-morgul?t=TA-1900');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Мінас Ітіль');
  await expect(viewer.locator('img.poster')).toHaveAttribute(
    'src',
    'models/minas-morgul.ithil.webp',
  );
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(meshes).toEqual([]);
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({ timeout: 60_000 });
  await expect(viewer.getByRole('button', { name: 'До захоплення · Мінас Ітіль' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(meshes).toEqual(['/models/minas-ithil.glb.gz']);
  await expect(viewer.locator('.model-scale')).toBeVisible();
  const ithil = await viewer.locator('canvas').screenshot();

  await viewer.getByRole('button', { name: 'Після захоплення · Мінас-Морґул' }).click();
  await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({ timeout: 60_000 });
  await expect(
    viewer.getByRole('button', { name: 'Після захоплення · Мінас-Морґул' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(meshes).toEqual(['/models/minas-ithil.glb.gz', '/models/minas-morgul.phone.glb.gz']);
  await expect(viewer.locator('.model-scale')).toBeVisible();
  const morgul = await viewer.locator('canvas').screenshot();
  expect(ithil.equals(morgul)).toBeFalsy();

  // A view in the same historical group is just a camera change.
  await viewer.getByRole('button', { name: 'Міст Морґула', exact: true }).click();
  expect(meshes).toHaveLength(2);
  await expect(viewer.getByRole('button', { name: 'Міст Морґула' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the atlas at the later date directly requests the Morgul reconstruction', async ({
  page,
}) => {
  const meshes: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (/\/models\/minas-(?:ithil|morgul)(?:\.phone)?\.glb\.gz$/.test(path)) meshes.push(path);
  });
  await page.goto('/?t=TA-3018&place=minas-morgul&view=3d');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Мінас-Морґул', {
    timeout: 60_000,
  });
  await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({ timeout: 60_000 });
  await expect(
    viewer.getByRole('button', { name: 'Після захоплення · Мінас-Морґул' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(meshes).toEqual(['/models/minas-morgul.glb.gz']);
});

test('historical illustration remains the correct city if WebGL is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/mistsia/minas-morgul?t=TA-1900');
  const viewer = page.locator('ac-model-viewer');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  await expect(viewer.locator('img.poster')).toHaveAttribute(
    'src',
    'models/minas-morgul.ithil.webp',
  );
  await expect
    .poll(() =>
      viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
});

test('historical poster comparisons remain interactive without transferring a mesh', async ({
  page,
}) => {
  const meshes: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) meshes.push(request.url());
  });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl2') return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mistsia/minas-morgul?t=TA-1900');
  const viewer = page.locator('ac-model-viewer');
  const before = viewer.getByRole('button', { name: 'До захоплення · Мінас Ітіль' });
  const after = viewer.getByRole('button', { name: 'Після захоплення · Мінас-Морґул' });
  await expect(before).toHaveAttribute('aria-pressed', 'true');
  await after.click();
  await expect(after).toHaveAttribute('aria-pressed', 'true');
  await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/minas-morgul.webp');
  expect(meshes).toEqual([]);
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  await before.click();
  await expect(viewer.locator('img.poster')).toHaveAttribute(
    'src',
    'models/minas-morgul.ithil.webp',
  );
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  await expect(before).toHaveAttribute('aria-pressed', 'true');
  expect(meshes).toEqual([]);
});
