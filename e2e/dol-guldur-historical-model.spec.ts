import { expect, test } from '@playwright/test';

const early = 'Амон Ланк · до тіні';
const active = 'Дол Ґулдур · твердиня';
const ruins = 'Після падіння · руїни';

for (const phone of [false, true]) {
  test(`Dol Guldur ${phone ? 'phone' : 'desktop'} compares three distinct historical reconstructions`, async ({
    page,
  }) => {
    const requests: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (/\/models\/dol-guldur(?:-amon-lanc|-ruins)?(?:\.phone)?\.glb\.gz$/.test(path))
        requests.push(path);
    });
    page.on('pageerror', (error) => errors.push(error.message));
    if (phone) await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/mistsia/dol-guldur?t=TA-1049');
    const viewer = page.locator('ac-model-viewer');
    const group = (label: string) => viewer.getByRole('button', { name: label, exact: true });
    const file = (asset: string) => '/models/' + asset + (phone ? '.phone' : '') + '.glb.gz';
    const ready = async (label: string) => {
      await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
        timeout: 90_000,
      });
      await expect(group(label)).toHaveAttribute('aria-pressed', 'true');
      await expect(viewer.locator('.model-scale')).toBeVisible();
    };
    await expect(viewer.locator('.historical-state')).toContainText('Амон Ланк');
    await expect(viewer.locator('img.poster')).toHaveAttribute(
      'src',
      'models/dol-guldur.amon-lanc.webp',
    );
    if (phone) {
      await expect(viewer.locator('picture source')).toHaveAttribute(
        'srcset',
        'models/dol-guldur.amon-lanc.portrait.webp',
      );
    }
    await group(ruins).click();
    if (phone) {
      await expect(viewer.locator('picture source')).toHaveAttribute(
        'srcset',
        'models/dol-guldur.ruins.portrait.webp',
      );
    }
    await expect(viewer.locator('img.poster')).toHaveAttribute(
      'src',
      'models/dol-guldur.ruins.webp',
    );
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    expect(requests).toEqual([]);
    await group(early).click();
    await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
    await ready(early);
    expect(requests).toEqual([file('dol-guldur-amon-lanc')]);
    const hill = await viewer.locator('canvas').screenshot();
    await group(active).click();
    await ready(active);
    expect(requests).toEqual([file('dol-guldur-amon-lanc'), file('dol-guldur')]);
    const fort = await viewer.locator('canvas').screenshot();
    expect(fort.equals(hill)).toBe(false);
    await group(ruins).click();
    await ready(ruins);
    expect(requests).toEqual([
      file('dol-guldur-amon-lanc'),
      file('dol-guldur'),
      file('dol-guldur-ruins'),
    ]);
    const destroyed = await viewer.locator('canvas').screenshot();
    expect(destroyed.equals(fort)).toBe(false);
    expect(destroyed.equals(hill)).toBe(false);
    expect(errors).toEqual([]);
  });
}

test('the year of destruction is ambiguous and a non-WebGL browser can still compare all state posters', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/mistsia/dol-guldur?t=TA-3019');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Рік падіння');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  for (const [label, img] of [
    [early, 'dol-guldur.amon-lanc.webp'],
    [ruins, 'dol-guldur.ruins.webp'],
    [active, 'dol-guldur.webp'],
  ]) {
    await viewer.getByRole('button', { name: label, exact: true }).click();
    await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/' + img);
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
});

test('arrival from dated atlas after the destruction loads only the ruins', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (/\/models\/dol-guldur(?:-amon-lanc|-ruins)?(?:\.phone)?\.glb\.gz$/.test(request.url()))
      requests.push(new URL(request.url()).pathname);
  });
  await page.goto('/?t=TA-3020&place=dol-guldur&view=3d');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Руїни Дол Ґулдура', {
    timeout: 90_000,
  });
  await expect(viewer.getByRole('button', { name: 'Наблизити' })).toBeVisible({ timeout: 90_000 });
  expect(requests).toEqual(['/models/dol-guldur-ruins.glb.gz']);
});
