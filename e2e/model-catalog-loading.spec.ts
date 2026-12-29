import { expect, test, type Page } from '@playwright/test';

/** Observe real delivered script content rather than guessing the hashed chunk name. */
function observeModelDelivery(page: Page) {
  const fullCityNotes = new Set<string>();
  const reads: Promise<unknown>[] = [];
  const meshes: string[] = [];
  page.on('request', (request) => {
    if (/\.glb(?:\.gz)?(?:\?|$)/.test(request.url())) meshes.push(request.url());
  });
  page.on('response', (response) => {
    if (response.request().resourceType() !== 'script') return;
    reads.push(
      response
        .text()
        .then((source) => {
          // This full 3D camera description lives only in the model viewer's city registry.
          if (
            source.includes('Двоє кам’яних сторожів, Ісілдур і Аноріон, стоять обличчям до півночі')
          )
            fullCityNotes.add(response.url());
        })
        .catch(() => undefined),
    );
  });
  return {
    meshes,
    cityNotes: async () => {
      await Promise.all([...reads]);
      return Array.from(fullCityNotes);
    },
  };
}

test.beforeEach(async ({ page }) => {
  // Exercise the actual progressive fallback and avoid allocating a GPU
  // context merely to verify network boundaries and route behavior.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(get, this, [type, ...args]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
});

test('a normal historical map only loads full city metadata on explicit descent', async ({
  page,
}) => {
  const delivery = observeModelDelivery(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?t=TA-1200&place=minas-morgul');
  const panel = page.getByRole('complementary', { name: 'Мінас Ітіль' });
  await expect(panel).toBeVisible();
  const descend = panel.getByRole('button', { name: 'Спуститися сюди в 3D' });
  await expect(descend).toBeVisible();
  expect(await delivery.cityNotes()).toEqual([]);
  expect(delivery.meshes).toEqual([]);

  await descend.click();
  await expect(page).toHaveURL(/view=3d/);
  const viewer = page.getByRole('dialog', { name: 'Мінас Ітіль' }).locator('ac-model-viewer');
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('img.poster')).toHaveAttribute(
    'src',
    'models/minas-morgul.ithil.webp',
  );
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  await expect.poll(async () => (await delivery.cityNotes()).length).toBeGreaterThan(0);
  expect(delivery.meshes).toEqual([]); // fallback never downloads a 3D mesh
  await page.getByRole('button', { name: 'Назад на карту' }).click();
  await expect(viewer).toHaveCount(0);
  await expect(panel).toBeVisible();
  expect(errors).toEqual([]);
});

test('poster catalog remains metadata-only and detail route loads the correct dated viewer', async ({
  page,
}) => {
  const delivery = observeModelDelivery(page);
  await page.goto('/mistsia?mode=gallery&t=TA-1200&q=Minas%20Ithil');
  const card = page.locator('.gallery li');
  await expect(card).toHaveCount(1);
  await expect(card.getByRole('heading')).toHaveText('Мінас Ітіль');
  await expect(card.locator('img')).toHaveAttribute('src', 'models/minas-morgul.ithil.webp');
  expect(await delivery.cityNotes()).toEqual([]);
  expect(delivery.meshes).toEqual([]);

  await card.getByRole('link', { name: /Мінас Ітіль.*Сторінка та 3D/ }).click();
  await expect(page).toHaveURL(/mistsia\/minas-morgul\?t=TA-1200/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мінас Ітіль');
  await expect(page.locator('ac-model-viewer img.poster')).toHaveAttribute(
    'src',
    'models/minas-morgul.ithil.webp',
  );
  await expect.poll(async () => (await delivery.cityNotes()).length).toBeGreaterThan(0);
  expect(delivery.meshes).toEqual([]);
  await page.goBack();
  await expect(card.getByRole('heading')).toHaveText('Мінас Ітіль');
});
