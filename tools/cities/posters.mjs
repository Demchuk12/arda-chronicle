// Opening pictures of the city models: node tools/cities/posters.mjs [slug…]
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, '../../public');
const asked = process.argv.slice(2);
const all = readFileSync(
  join(HERE, '../../src/widgets/model-viewer/config/modelled-places.ts'),
  'utf8',
)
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
  const page = await browser.newPage({ viewport: { width: 1200, height: 640 } });
  page.on('pageerror', (error) => console.error(slug, error.message));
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
  const url = await page.evaluate((name) => window.poster(name, 1200, 640), slug);
  writeFileSync(join(PUBLIC, 'models', `${slug}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  await page.close();
  console.log(slug);
}
await browser.close();
