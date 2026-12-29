import { expect, test } from '@playwright/test';

const green = 'Анґреност · до перетворень';
const works = 'Ізенґард · кузні Сарумана';
const restored = 'Сад Ортанка · після падіння';

for (const phone of [false, true]) {
  test(`Isengard ${phone ? 'phone' : 'desktop'} opens the correct date variant, switches meshes, and keeps camera changes local`, async ({
    page,
  }) => {
    const requests: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (/\/models\/isengard(?:-green|-flooded)?(?:\.phone)?\.glb\.gz$/.test(path)) {
        requests.push(path);
      }
    });
    page.on('pageerror', (error) => errors.push(error.message));
    if (phone) await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/mistsia/isengard?t=TA-2758');
    const viewer = page.locator('ac-model-viewer');
    const file = (asset: string) => '/models/' + asset + (phone ? '.phone' : '') + '.glb.gz';
    const group = (name: string) => viewer.getByRole('button', { name, exact: true });
    const ready = async (name: string) => {
      await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({
        timeout: 60_000,
      });
      await expect(group(name)).toHaveAttribute('aria-pressed', 'true');
      await expect(viewer.locator('.model-scale')).toBeVisible();
    };
    await expect(viewer.locator('.historical-state')).toContainText('Зелений Анґреност');
    await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/isengard.green.webp');
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    expect(requests).toEqual([]);
    await group(restored).click();
    await expect(viewer.locator('img.poster')).toHaveAttribute(
      'src',
      'models/isengard.flooded.webp',
    );
    await expect(group(restored)).toHaveAttribute('aria-pressed', 'true');
    expect(requests).toEqual([]);
    await group(green).click();
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    await ready(green);
    expect(requests).toEqual([file('isengard-green')]);
    const early = await viewer.locator('canvas').screenshot();
    await group(works).click();
    await ready(works);
    expect(requests).toEqual([file('isengard-green'), file('isengard')]);
    const industrial = await viewer.locator('canvas').screenshot();
    expect(industrial.equals(early)).toBeFalsy();
    await viewer.getByRole('button', { name: 'Шахти й кузні', exact: true }).click();
    await expect(
      viewer.getByRole('button', { name: 'Шахти й кузні', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await ready(works);
    expect(requests).toHaveLength(2);
    await group(restored).click();
    await ready(restored);
    expect(requests).toEqual([file('isengard-green'), file('isengard'), file('isengard-flooded')]);
    const after = await viewer.locator('canvas').screenshot();
    expect(after.equals(industrial)).toBeFalsy();
    expect(after.equals(early)).toBeFalsy();
    expect(errors).toEqual([]);
  });
}

test('dated atlas arrival after the Ents requests only the restored Isengard', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (/\/models\/isengard(?:-green|-flooded)?(?:\.phone)?\.glb\.gz$/.test(path)) {
      requests.push(path);
    }
  });
  await page.goto('/?t=TA-3020&place=isengard&view=3d');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Сад Ортанка', {
    timeout: 60_000,
  });
  await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({ timeout: 60_000 });
  await expect(viewer.getByRole('button', { name: restored })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(requests).toEqual(['/models/isengard-flooded.glb.gz']);
});

test('the annual 3019 boundary is explicit and historical posters survive WebGL failure', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/mistsia/isengard?t=TA-3019');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Рік падіння Ізенґарда');
  await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/isengard.webp');
  for (const [date, poster] of [
    ['TA-2758', 'isengard.green.webp'],
    ['TA-3020', 'isengard.flooded.webp'],
  ]) {
    await page.goto('/mistsia/isengard?t=' + date);
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
    await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/' + poster);
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    // A browser without WebGL can still compare every period's actual poster.
    await viewer.getByRole('button', { name: works }).click();
    await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/isengard.webp');
    await viewer.getByRole('button', { name: restored }).click();
    await expect(viewer.locator('img.poster')).toHaveAttribute(
      'src',
      'models/isengard.flooded.webp',
    );
    await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  }
});

test('the Isengard gallery chooses the correct period poster without allocating a mesh', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('.glb')) requests.push(request.url());
  });
  for (const [date, poster] of [
    ['TA-2500', 'isengard.green.webp'],
    ['TA-3019', 'isengard.webp'],
    ['TA-3020', 'isengard.flooded.webp'],
  ]) {
    await page.goto('/mistsia?mode=gallery&q=Isengard&t=' + date);
    const card = page.locator('.gallery li');
    await expect(card).toHaveCount(1);
    await expect(card.locator('img')).toHaveAttribute('src', 'models/' + poster);
    await expect
      .poll(() => card.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(requests).toEqual([]);
  }
});
