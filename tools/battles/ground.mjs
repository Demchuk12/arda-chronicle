// Ground under the tactical maps: node tools/battles/ground.mjs [slug…]
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../public/battles');
const bundle = await build({
  entryPoints: [join(HERE, 'ground.ts')],
  bundle: true,
  write: false,
  logLevel: 'error',
});
// CHROMIUM names a browser other than Playwright's own.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
mkdirSync(OUT, { recursive: true });
const asked = process.argv.slice(2);
const fresh = async () => {
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error.message));
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  return page;
};
const pages = await Promise.all([fresh(), fresh(), fresh()]);
const queue = asked.length ? asked : await pages[0].evaluate(() => window.slugs);
await Promise.all(
  pages.map(async (page) => {
    for (let slug = queue.shift(); slug; slug = queue.shift()) {
      const url = await page.evaluate((name) => window.paint(name), slug);
      const file = Buffer.from(url.split(',')[1], 'base64');
      writeFileSync(join(OUT, `${slug}.webp`), file);
      console.log(slug, Math.round(file.length / 1024) + ' KB');
    }
  }),
);
await browser.close();
