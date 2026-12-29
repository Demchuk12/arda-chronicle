import { writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { audit, canvas, openAtlas, restore, scene, twoPaints } from './support/local-stage';

test.describe.configure({ timeout: 180_000 });

type Theme = 'parchment' | 'night';
const themeName: Record<Theme, string> = { parchment: 'Пергамент', night: 'Нічний атлас' };
const themeControl = (page: Page) => page.locator('summary[aria-label="Стиль оформлення"]');
const option = (page: Page, theme: Theme) =>
  page.getByRole('button', { name: themeName[theme], exact: true });
const layer = (page: Page) => page.locator('svg.map > g');
const root = (page: Page) => page.locator('html');
const search = (page: Page) => page.getByRole('combobox', { name: 'Пошук місця' });
const date = (page: Page) => page.getByRole('button', { name: /· Рік$/ });
const layers = (page: Page) => page.locator('.layers-menu summary');

async function expectTheme(page: Page, theme: Theme) {
  await expect(root(page)).toHaveAttribute('data-ac-theme', theme);
  await expect(root(page)).toHaveAttribute('data-theme', theme === 'night' ? 'dark' : 'light');
}

async function choose(page: Page, theme: Theme) {
  const control = themeControl(page);
  await control.focus();
  await control.press('Enter');
  await expect(option(page, theme)).toBeVisible();
  await option(page, theme).focus();
  await option(page, theme).press('Enter');
  await expectTheme(page, theme);
  await expect(option(page, theme)).toBeHidden();
  await expect(control).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('arda-theme'))).toBe(theme);
}

async function screenshot(page: Page, name: string) {
  const path = test.info().outputPath(name + '.png');
  try {
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  } catch (error) {
    if (!String(error).includes('Unable to capture screenshot')) throw error;
    await twoPaints(page);
    await page.screenshot({ path, animations: 'disabled', timeout: 60_000 });
  }
  await test.info().attach(name, { path, contentType: 'image/png' });
}

async function palette(page: Page) {
  return page.evaluate(() => ({
    scheme: getComputedStyle(document.documentElement).colorScheme,
    header: getComputedStyle(document.querySelector('.header')!).backgroundColor,
    search: getComputedStyle(document.querySelector('#atlas-place-search')!).backgroundColor,
    panel: getComputedStyle(document.querySelector('.panel')!).backgroundColor,
    text: getComputedStyle(document.querySelector('.panel .summary')!).color,
  }));
}

// Read the actual computed image on each painted chrome surface, never
// infer texture from a theme token alone.  Decode the CSS-requested asset and
// inspect browser resource timing to ensure the production file really loads.
const stoneSurfaces = [
  '.header',
  '#atlas-place-search',
  '.cartouche',
  'ac-map-zoom',
  'ac-time-scale',
  'ac-place-panel .panel',
  'ac-place-panel .head',
];

async function material(page: Page, theme: Theme, extra: string[] = []) {
  const result = await page.evaluate(
    async (selectors) => {
      const surfaces = selectors.map((selector) => {
        const element = document.querySelector(selector)!;
        const style = getComputedStyle(element);
        return { selector, image: style.backgroundImage, repeat: style.backgroundRepeat };
      });
      const terrain = ['.sheet', '.sheet canvas', 'svg.map'].map((selector) => ({
        selector,
        image: getComputedStyle(document.querySelector(selector)!).backgroundImage,
      }));
      const urls = [
        ...new Set(
          surfaces.flatMap(({ image }) =>
            [...image.matchAll(/url\(["']?(.*?)["']?\)/g)].map((match) => match[1]),
          ),
        ),
      ];
      const resources = await Promise.all(
        urls.map(async (url) => {
          const image = new Image();
          image.src = url;
          await image.decode();
          return {
            url: new URL(url).pathname,
            width: image.naturalWidth,
            height: image.naturalHeight,
            loaded: performance.getEntriesByName(image.src).length > 0,
          };
        }),
      );
      // Axe marks image-backed text as needing manual review. For simple
      // repeated transparent tiles, independently composite the loaded texture
      // over each element's actual opaque base, and measure the worst pixel
      // against the actual foreground (WCAG relative luminance). No averaging
      // away a high-contrast vein or highlight.
      const contrastSamples = [];
      const pairs = [
        ['.header', '.header .brand'],
        ['#atlas-place-search', '#atlas-place-search'],
        ['.cartouche', '.cartouche .when'],
        ['ac-time-scale', 'ac-time-scale .caption'],
        ['ac-place-panel .panel', 'ac-place-panel .summary'],
        ['ac-place-panel .head', 'ac-place-panel .original'],
      ];
      const surfaceCanvas = document.createElement('canvas');
      const context = surfaceCanvas.getContext('2d', { willReadFrequently: true })!;
      const light = (v: number) => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (r: number, g: number, b: number) =>
        0.2126 * light(r) + 0.7152 * light(g) + 0.0722 * light(b);
      for (const [surface, text] of pairs) {
        const bg = getComputedStyle(document.querySelector(surface)!);
        const fg = getComputedStyle(document.querySelector(text)!);
        const match = /^url\(["']?(.*?)["']?\)$/.exec(bg.backgroundImage);
        if (!match || bg.backgroundBlendMode !== 'normal') continue;
        const tile = new Image();
        tile.src = match[1];
        await tile.decode();
        surfaceCanvas.width = tile.naturalWidth;
        surfaceCanvas.height = tile.naturalHeight;
        context.fillStyle = fg.color;
        context.fillRect(0, 0, 1, 1);
        const foreground = context.getImageData(0, 0, 1, 1).data;
        context.clearRect(0, 0, surfaceCanvas.width, surfaceCanvas.height);
        context.fillStyle = bg.backgroundColor;
        context.fillRect(0, 0, surfaceCanvas.width, surfaceCanvas.height);
        context.drawImage(tile, 0, 0);
        const pixels = context.getImageData(0, 0, surfaceCanvas.width, surfaceCanvas.height).data;
        const fontLuminance = luminance(foreground[0], foreground[1], foreground[2]);
        let minimum = Infinity;
        for (let i = 0; i < pixels.length; i += 4) {
          const pixelLuminance = luminance(pixels[i], pixels[i + 1], pixels[i + 2]);
          minimum = Math.min(
            minimum,
            (Math.max(fontLuminance, pixelLuminance) + 0.05) /
              (Math.min(fontLuminance, pixelLuminance) + 0.05),
          );
        }
        contrastSamples.push({ surface, text, minimum });
      }
      return { surfaces, terrain, resources, contrastSamples };
    },
    [...stoneSurfaces, ...extra],
  );
  const expected =
    theme === 'night' ? '/textures/orthanc-stone.webp' : '/textures/white-tower.webp';
  for (const surface of result.surfaces) {
    expect(surface.image, surface.selector).toContain(expected);
    expect(surface.repeat, surface.selector).toContain('repeat');
  }
  for (const surface of result.terrain)
    expect(surface.image, surface.selector).not.toContain('/textures/');
  expect(result.resources).toHaveLength(1);
  expect(result.resources[0]).toMatchObject({ url: expected, loaded: true });
  expect(result.resources[0].width).toBeGreaterThan(0);
  expect(result.resources[0].height).toBeGreaterThan(0);
  expect(result.contrastSamples).toHaveLength(6);
  for (const sample of result.contrastSamples)
    expect(sample.minimum, sample.text).toBeGreaterThanOrEqual(4.5);
  return result;
}

async function contrast(page: Page) {
  // WCAG contrast is evaluated on the actual opaque controls, not on a
  // hypothetical token value nor on the decorative terrain image.
  const report = await new AxeBuilder({ page })
    .include('.header')
    .include('ac-place-search')
    .include('ac-place-panel')
    .include('ac-map-zoom')
    .include('ac-time-scale')
    .withRules(['color-contrast'])
    .analyze();
  expect(report.violations).toEqual([]);
}

for (const [device, viewport, system, initialTheme, chosenTheme] of [
  ['desktop', { width: 1440, height: 900 }, 'light', 'parchment', 'night'],
  ['phone', { width: 390, height: 844 }, 'dark', 'night', 'parchment'],
] as const) {
  test(
    'explicit atlas style overrides the system, preserves the map and survives reload on ' + device,
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.emulateMedia({ colorScheme: system, reducedMotion: 'reduce' });
      await openAtlas(page, 'theme-audit', 'TA-3019&place=minas-tirith', viewport);
      await page.emulateMedia({ colorScheme: system, reducedMotion: 'reduce' });
      expect(
        await page.evaluate(
          (scheme) => matchMedia('(prefers-color-scheme: ' + scheme + ')').matches,
          system,
        ),
      ).toBe(true);
      await expectTheme(page, initialTheme);
      const panel = page.getByRole('complementary', { name: 'Мінас-Тіріт' });
      await expect(panel).toBeVisible();
      await twoPaints(page);
      const stableUrl = page.url();
      const camera = await layer(page).getAttribute('transform');
      const original = (await canvas(page).elementHandle())!;
      const initial = await audit(page);
      expect(initial.contexts).toBeGreaterThan(0);

      const initialPalette = await palette(page);
      const initialMaterial = await material(page, initialTheme);
      await screenshot(page, device + '-' + initialTheme);
      await themeControl(page).focus();
      await themeControl(page).press('Enter');
      await expect(option(page, initialTheme)).toHaveAttribute('aria-pressed', 'true');
      await expect(option(page, chosenTheme)).toHaveAttribute('aria-pressed', 'false');
      await contrast(page);
      await material(page, initialTheme, ['.theme-options']);
      await page.keyboard.press('Escape');
      await expect(option(page, initialTheme)).toBeHidden();
      await expect(themeControl(page)).toBeFocused();

      await choose(page, chosenTheme);
      await expect(page).toHaveURL(stableUrl);
      await expect(layer(page)).toHaveAttribute('transform', camera!);
      await expect(panel).toBeVisible();
      await expect(scene(page)).toHaveCount(0);
      const explicitPalette = await palette(page);
      const explicitMaterial = await material(page, chosenTheme);
      await writeFile(
        test.info().outputPath('chrome-texture-samples.json'),
        JSON.stringify({ initialMaterial, explicitMaterial }, null, 2),
      );
      expect(explicitPalette.scheme).not.toBe(initialPalette.scheme);
      expect(explicitPalette.header).not.toBe(initialPalette.header);
      expect(explicitPalette.search).not.toBe(initialPalette.search);
      expect(explicitPalette.panel).not.toBe(initialPalette.panel);
      expect(explicitPalette.text).not.toBe(initialPalette.text);
      expect(
        await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
      ).toBe(true);
      expect((await audit(page)).contexts).toBe(initial.contexts);
      expect((await audit(page)).lost).toBe(initial.lost);
      await screenshot(page, device + '-' + chosenTheme);
      await themeControl(page).focus();
      await themeControl(page).press('Enter');
      await expect(option(page, chosenTheme)).toHaveAttribute('aria-pressed', 'true');
      await contrast(page);
      await material(page, chosenTheme, ['.theme-options']);
      await page.keyboard.press('Escape');

      // A reload creates a fresh renderer, but the explicitly selected style
      // must win over an opposite operating-system preference.
      await page.reload();
      await expect(page).toHaveURL(stableUrl);
      await expectTheme(page, chosenTheme);
      await expect(panel).toBeVisible();
      await expect(page.locator('.sheet.relief')).toBeVisible({ timeout: 60_000 });
      expect(await page.evaluate(() => localStorage.getItem('arda-theme'))).toBe(chosenTheme);
      await themeControl(page).focus();
      await themeControl(page).press('Enter');
      await expect(option(page, chosenTheme)).toHaveAttribute('aria-pressed', 'true');
      await expect(option(page, initialTheme)).toHaveAttribute('aria-pressed', 'false');
      await page.keyboard.press('Escape');
      await expect(themeControl(page)).toBeFocused();
      expect(errors).toEqual([]);
    },
  );
}

interface MotionSample {
  name: string;
  duration: number;
  state: string;
  opacity: string[];
}

async function observeEntry(page: Page, selector: string) {
  // Observe the browser's actual CSS animations on a real inserted/opened
  // widget. Do not seek, speed up, replace the clock or manufacture animation.
  await page.evaluate((selector) => {
    const entries: MotionSample[] = [];
    let active = true;
    let frame = 0;
    const collect = () => {
      const node = document.querySelector(selector);
      if (!node) return;
      for (const animation of node.getAnimations()) {
        if (
          !(animation instanceof CSSAnimation) ||
          !animation.animationName.startsWith('ac-motion-')
        )
          continue;
        const effect = animation.effect;
        if (!(effect instanceof KeyframeEffect) || effect.target !== node) continue;
        const duration = Number(effect.getTiming().duration);
        if (!(duration > 0)) continue;
        const sample = {
          name: animation.animationName,
          duration,
          state: animation.playState,
          opacity: effect
            .getKeyframes()
            .flatMap((key) => (key.opacity === undefined ? [] : [String(key.opacity)])),
        };
        if (!entries.some((entry) => entry.name === sample.name && entry.state === sample.state))
          entries.push(sample);
      }
    };
    const observer = new MutationObserver(collect);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    const next = () => {
      if (!active) return;
      collect();
      frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
    Object.assign(window, {
      __atlasMotionSamples: entries,
      __stopAtlasMotion: () => {
        active = false;
        cancelAnimationFrame(frame);
        observer.disconnect();
      },
    });
  }, selector);
}

async function finishEntry(page: Page, reduced: boolean): Promise<MotionSample[]> {
  const read = () =>
    page.evaluate(
      () => (window as unknown as { __atlasMotionSamples: MotionSample[] }).__atlasMotionSamples,
    );
  if (reduced) {
    // Allow even the normal animation's full opening interval; none should
    // run under the actual prefers-reduced-motion media setting.
    await page.waitForTimeout(350);
    expect(await read()).toEqual([]);
  } else {
    await expect
      .poll(async () => (await read()).some((entry) => entry.state === 'running'), {
        timeout: 5_000,
      })
      .toBe(true);
    const entries = await read();
    expect(
      entries.some(
        (entry) =>
          entry.duration >= 100 && entry.duration <= 350 && new Set(entry.opacity).size > 1,
      ),
    ).toBe(true);
  }
  await page.evaluate(() =>
    (window as unknown as { __stopAtlasMotion: () => void }).__stopAtlasMotion(),
  );
  return read();
}

test('real search, date, layers and place-sheet entry motion runs in both styles and respects reduced motion', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await openAtlas(page, 'motion-audit', 'TA-3019');
  const initial = await audit(page);
  const original = (await canvas(page).elementHandle())!;
  const evidence: { theme: Theme; reduced: boolean; element: string; samples: MotionSample[] }[] =
    [];

  for (const [theme, reduced] of [
    ['parchment', false],
    ['night', false],
    ['night', true],
  ] as const) {
    await page.emulateMedia({
      colorScheme: 'light',
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    if ((await root(page).getAttribute('data-ac-theme')) !== theme) await choose(page, theme);
    const record = async (element: string, selector: string, action: () => Promise<unknown>) => {
      await observeEntry(page, selector);
      await action();
      await expect(page.locator(selector)).toBeVisible();
      const samples = await finishEntry(page, reduced);
      evidence.push({ theme, reduced, element, samples });
    };

    await record('theme-menu', 'details.theme-menu[open] > .theme-options', () =>
      themeControl(page).click(),
    );
    await themeControl(page).focus();
    await page.keyboard.press('Escape');
    await expect(option(page, theme)).toBeHidden();

    const nav = page.locator('summary[aria-label="Розділи"]');
    await record('mobile-nav', 'details.mobile-nav[open] > nav', () => nav.click());
    await nav.focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('details.mobile-nav > nav')).toBeHidden();

    await search(page).fill('');
    await record('search', 'ac-place-search .popover', () => search(page).fill('Minas Tirith'));
    await search(page).press('Escape');
    await expect(page.locator('ac-place-search .popover')).toBeHidden();

    await record('date', 'ac-place-search .date-form', () => date(page).click());
    await date(page).click();
    await expect(page.locator('ac-place-search .date-form')).toBeHidden();

    await record('layers', 'ac-map-zoom .layers-menu[open] .layer-panel', () =>
      layers(page).click(),
    );
    await layers(page).focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('.layer-panel')).toBeHidden();
    await expect(layers(page)).toBeFocused();

    await search(page).fill('');
    await search(page).fill('Minas Tirith');
    const result = page.getByRole('option', { name: /Мінас-Тіріт/ });
    await record('place', 'ac-place-panel .panel', () => result.click());
    await expect(page).toHaveURL(/place=minas-tirith/);
    await page.getByRole('button', { name: 'Закрити панель місця' }).click();
    await expect(page.locator('ac-place-panel .panel')).toHaveCount(0);
  }

  const path = info.outputPath('actual-ui-animation-samples.json');
  await writeFile(path, JSON.stringify(evidence, null, 2));
  await info.attach('actual-ui-animation-samples', { path, contentType: 'application/json' });
  await expect(page).toHaveURL(/t=TA-3019/);
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect((await audit(page)).contexts).toBe(initial.contexts);
  expect((await audit(page)).lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});

test('explicit night atlas style survives a real local cinematic and restores the same renderer', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await openAtlas(page, 'smaug-local', 'TA-2941&place=esgaroth');
  await choose(page, 'night');
  const original = (await canvas(page).elementHandle())!;
  const initial = await audit(page);
  await page.getByRole('button', { name: 'Переглянути загибель Озерного міста' }).click();
  await expect(scene(page).getByText('Загибель Озерного міста', { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(themeControl(page)).toBeHidden();
  await expectTheme(page, 'night');
  await scene(page).getByRole('button', { name: 'Пропустити' }).click();
  await restore(page, 'TA-2942', 90_000);
  await expect(page).toHaveURL(/place=esgaroth/);
  await expectTheme(page, 'night');
  await expect(themeControl(page)).toBeVisible();
  await themeControl(page).focus();
  await themeControl(page).press('Enter');
  await expect(option(page, 'night')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  expect(
    await original.evaluate((element) => element === document.querySelector('.sheet canvas')),
  ).toBe(true);
  expect((await audit(page)).contexts).toBe(initial.contexts);
  expect((await audit(page)).lost).toBe(initial.lost);
  expect(errors).toEqual([]);
});
