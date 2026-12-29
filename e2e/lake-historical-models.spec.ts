import { expect, test } from '@playwright/test';

const cases = [
  {
    slug: 'dale',
    date: 'TA-2771',
    groups: [
      ['Дол · руїни після Смоґа', 'dale-ruins', 'dale.ruins.webp'],
      ['Дол · відбудоване місто', 'dale', 'dale.webp'],
    ],
  },
  {
    slug: 'esgaroth',
    date: 'TA-2941',
    groups: [
      ['Старий Есґарот', 'esgaroth', 'esgaroth.old-lake.webp'],
      ['Спалене місто', 'esgaroth-ruins', 'esgaroth.ruins.webp'],
      ['Новий Есґарот', 'esgaroth-rebuilt', 'esgaroth.rebuilt.webp'],
    ],
  },
] as const;

for (const item of cases) {
  for (const phone of [false, true]) {
    test(`${item.slug} ${phone ? 'phone' : 'desktop'} swaps real historical meshes and posters only on demand`, async ({
      page,
    }) => {
      const meshes: string[] = [];
      const errors: string[] = [];
      page.on('request', (req) => {
        const path = new URL(req.url()).pathname;
        if (/\/models\/(dale|esgaroth)(?:-ruins|-rebuilt)?(?:\.phone)?\.glb\.gz$/.test(path))
          meshes.push(path);
      });
      page.on('pageerror', (error) => errors.push(error.message));
      if (phone) await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/mistsia/${item.slug}?t=${item.date}`);
      const viewer = page.locator('ac-model-viewer');
      const group = (label: string) => viewer.getByRole('button', { name: label, exact: true });
      expect(meshes).toEqual([]);
      await expect(viewer.locator('img.poster')).toHaveAttribute(
        'src',
        'models/' + item.groups[0][2],
      );
      for (const [label, , poster] of item.groups) {
        await group(label).click();
        await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/' + poster);
        await expect
          .poll(() =>
            viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
          )
          .toBeGreaterThan(0);
        expect(meshes).toEqual([]);
      }
      await group(item.groups[0][0]).click();
      await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
      const expected: string[] = [];
      const frames: Buffer[] = [];
      for (const [i, [label, asset]] of item.groups.entries()) {
        if (i) await group(label).click();
        expected.push(
          `/models/${asset}${phone && asset !== 'esgaroth-ruins' ? '.phone' : ''}.glb.gz`,
        );
        await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
          timeout: 90_000,
        });
        await expect(group(label)).toHaveAttribute('aria-pressed', 'true');
        expect(meshes).toEqual(expected);
        const canvas = viewer.locator('canvas');
        await canvas.scrollIntoViewIfNeeded({ timeout: 60_000 });
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
        const frame = await canvas.screenshot({ timeout: 60_000 });
        for (const earlier of frames) expect(frame.equals(earlier)).toBe(false);
        frames.push(frame);
        const detailLabel =
          asset === 'dale-ruins'
            ? 'Руїни площі'
            : asset === 'dale'
              ? 'Долина під Самотньою горою'
              : asset === 'esgaroth-ruins'
                ? 'Спалені палі'
                : asset === 'esgaroth-rebuilt'
                  ? 'Причали нового міста'
                  : 'Міст';
        const detail = viewer.getByRole('button', { name: detailLabel, exact: true });
        await detail.click();
        await expect(detail).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas).toBeVisible();
        expect(meshes).toEqual(expected);
      }
      expect(errors).toEqual([]);
    });
  }
}

test('a dated atlas entry launches the ruined Dale model; later Lake-town loads only the rebuilt site', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (/\/models\/(dale|esgaroth)(?:-ruins|-rebuilt)?(?:\.phone)?\.glb\.gz$/.test(path))
      requests.push(path);
  });
  await page.goto('/?t=TA-2800&place=dale&view=3d');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
    timeout: 90_000,
  });
  await expect(viewer.locator('.historical-state')).toContainText('Руїни Долу');
  expect(requests).toEqual(['/models/dale-ruins.glb.gz']);
  await page.goto('/?t=TA-3019&place=esgaroth&view=3d');
  await expect(viewer.getByRole('button', { name: 'Наблизити', exact: true })).toBeVisible({
    timeout: 90_000,
  });
  await expect(viewer.locator('.historical-state')).toContainText('Новий Есґарот');
  expect(requests).toEqual(['/models/dale-ruins.glb.gz', '/models/esgaroth-rebuilt.glb.gz']);
});

test('historical Lake-town posters remain comparable when WebGL is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/mistsia/esgaroth?t=TA-2941');
  const viewer = page.locator('ac-model-viewer');
  await expect(viewer.locator('.historical-state')).toContainText('Рік нападу');
  await viewer.getByRole('button', { name: 'Роздивитися у 3D' }).click();
  await expect(viewer.getByRole('status')).toContainText('Залишено ілюстрацію');
  for (const [label, , poster] of cases[1].groups) {
    await viewer.getByRole('button', { name: label, exact: true }).click();
    await expect(viewer.locator('img.poster')).toHaveAttribute('src', 'models/' + poster);
    await expect
      .poll(() =>
        viewer.locator('img.poster').evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
});

test('gallery dates pick actual ruin and rebuilt posters without loading meshes', async ({
  page,
}) => {
  const meshes: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('.glb')) meshes.push(req.url());
  });
  for (const [query, date, poster] of [
    ['Dale', 'TA-2800', 'dale.ruins.webp'],
    ['Esgaroth', 'TA-2941', 'esgaroth.old-lake.webp'],
    ['Esgaroth', 'TA-3019', 'esgaroth.rebuilt.webp'],
  ]) {
    await page.goto(`/mistsia?mode=gallery&t=${date}&q=${query}`);
    const card = page.locator('.gallery li');
    await expect(card).toHaveCount(1);
    await expect(card.locator('img')).toHaveAttribute('src', 'models/' + poster);
    await expect
      .poll(() => card.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  expect(meshes).toEqual([]);
});
