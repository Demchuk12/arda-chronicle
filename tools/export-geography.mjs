// Write the atlas geography of one date as JSON for the Python terrain tools.
// node tools/export-geography.mjs TA-3019 > TA-3019.json
import { build } from 'esbuild';

const [era, year] = (process.argv[2] ?? 'TA-3019').split('-');
const { outputFiles } = await build({
  entryPoints: ['src/entities/atlas/index.ts'],
  bundle: true,
  format: 'esm',
  write: false,
});
const { ATLAS_GEOGRAPHY, existsAt } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
);
const date = { era, year: Number(year) };
const present = (features) => features.filter((feature) => existsAt(feature.exists, date));
const { coasts, ranges, rivers } = ATLAS_GEOGRAPHY;
console.log(
  JSON.stringify({ coasts: present(coasts), ranges: present(ranges), rivers: present(rivers) }),
);
