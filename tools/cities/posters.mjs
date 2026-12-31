// Opening pictures of the city models: node tools/cities/posters.mjs [--portrait] [slug…]
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, '../../public');
const portrait = process.argv.includes('--portrait');
const viewId = process.argv.find((arg) => arg.startsWith('--view='))?.slice(7);
const asked = process.argv
  .slice(2)
  .filter((arg) => arg !== '--portrait' && !arg.startsWith('--view='));
if (viewId && (!asked.length || !/^[a-z0-9-]+$/.test(viewId)))
  throw new Error('Pass a slug and a valid --view=ID');
const size = portrait ? { width: 480, height: 800 } : { width: 1200, height: 640 };
const all = readFileSync(
  join(HERE, '../../src/entities/model-catalog/config/modelled-places.ts'),
  'utf8',
)
  .split('] as const;')[0]
  .match(/'[\w-]+',/g)
  .map((slug) => slug.slice(1, -2));

const bundle = await build({
  entryPoints: [join(HERE, 'poster.ts')],
  bundle: true,
  write: false,
  logLevel: 'error',
});
const browser = await chromium.launch({
  // A browser other than Playwright's own.
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const slug of asked.length ? asked : all) {
  const page = await browser.newPage({ viewport: size });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route('http://site/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<body>' });
    const file = join(PUBLIC, path);
    return existsSync(file)
      ? route.fulfill({ body: readFileSync(file) })
      : route.fulfill({ status: 404 });
  });
  await page.goto('http://site/');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const url = await page.evaluate(
    ({ name, width, height, viewId }) => window.poster(name, width, height, viewId),
    {
      name: slug,
      ...size,
      viewId,
    },
  );
  if (errors.length) throw new Error(`${slug}: ${errors.join('\n')}`);
  const suffix = (viewId ? `.${viewId}` : '') + (portrait ? '.portrait' : '');
  writeFileSync(
    join(PUBLIC, 'models', `${slug}${suffix}.webp`),
    Buffer.from(url.split(',')[1], 'base64'),
  );
  await page.close();
  console.log(slug);
}
await browser.close();
