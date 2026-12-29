/**
 * Audit emitted production imports, not source-level @defer promises.
 *
 * node tools/check-model-lazy.mjs dist/arda-chronicle/browser
 * node tools/check-model-lazy.mjs <after/browser> <before/browser>
 *
 * No network, browser, or source-map dependency. Static closure includes main;
 * atlas-ready also includes the eagerly started relief module and terrain worker.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

const markerViewer = /selectors:\s*\[\[\s*[`"']ac-model-viewer[`"']/;
const markerCityData = 'Двоє кам’яних сторожів, Ісілдур і Аноріон, стоять обличчям до півночі';
const selector = (name) => new RegExp('selectors:\\s*\\[\\[\\s*[`"\']' + name + '[`"\']');

function describeBuild(directory) {
  const root = resolve(directory);
  const files = new Map();
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  const main = index.match(/<script[^>]*\bsrc="([^"]*main-[^"]+\.js)"/)?.[1];
  assert(main, 'No hashed main script in ' + root);

  function inspect(file) {
    if (files.has(file)) return files.get(file);
    const bytes = readFileSync(join(root, file));
    const source = bytes.toString('utf8');
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.ESNext, false, ts.ScriptKind.JS);
    const statics = new Set();
    const dynamics = new Set();
    const dependency = (target, set) => {
      if (target && ts.isStringLiteralLike(target) && target.text.startsWith('.')) {
        const path = join(dirname(file), target.text).replaceAll('\\', '/');
        set.add(path);
      }
    };
    const visit = (node) => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
        dependency(node.moduleSpecifier, statics);
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
        dependency(node.arguments[0], dynamics);
      ts.forEachChild(node, visit);
    };
    visit(ast);
    const item = {
      file,
      source,
      statics,
      dynamics,
      raw: bytes.length,
      gzip: gzipSync(bytes, { level: 9 }).length,
    };
    files.set(file, item);
    return item;
  }

  function staticClosure(entries) {
    const closure = new Set();
    const visit = (file) => {
      if (closure.has(file)) return;
      closure.add(file);
      for (const dependency of inspect(file).statics) visit(dependency);
    };
    entries.forEach(visit);
    return closure;
  }

  const initial = staticClosure([main]);
  const importsFrom = (closure) =>
    new Set([...closure].flatMap((file) => [...inspect(file).dynamics]));
  const has = (closure, pattern) =>
    [...closure].some((file) =>
      typeof pattern === 'string'
        ? inspect(file).source.includes(pattern)
        : pattern.test(inspect(file).source),
    );
  const routes = [...importsFrom(initial)].map((file) => ({
    file,
    closure: staticClosure([...initial, file]),
  }));
  function route(name) {
    const candidates = routes.filter(({ closure }) => has(closure, selector(name)));
    assert(candidates.length === 1, `Expected one route for ${name}, got ${candidates.length}`);
    return candidates[0];
  }

  const atlas = route('ac-atlas-page');
  const catalog = route('ac-places-list-page');
  const detail = route('ac-place-detail-page');
  const atlasLazy = [...importsFrom(atlas.closure)]
    .filter((file) => !routes.some((route) => route.file === file))
    .map((file) => ({ file, closure: staticClosure([file]) }));
  const relief = atlasLazy.find(({ closure }) => has(closure, 'terrain/misty.png'));
  assert(relief, 'Missing atlas relief lazy entry');
  const city = atlasLazy.find(({ closure }) => has(closure, selector('ac-city-flight')));
  assert(city, 'Missing deferred city flight entry');
  const workers = readdirSync(root).filter((file) => /^worker-.+\.js$/.test(file));
  const atlasReady = staticClosure([...atlas.closure, ...relief.closure, ...workers]);

  function summary(closure) {
    const chunks = [...closure].sort();
    const sizes = chunks.map(inspect);
    return {
      raw: sizes.reduce((sum, item) => sum + item.raw, 0),
      gzip: sizes.reduce((sum, item) => sum + item.gzip, 0),
      hasViewer: has(closure, markerViewer),
      hasCityData: has(closure, markerCityData),
      chunks,
    };
  }
  return {
    main: basename(main),
    initial: summary(initial),
    atlas: summary(atlas.closure),
    atlasReady: summary(atlasReady),
    catalog: summary(catalog.closure),
    detail: summary(detail.closure),
    deferredCity: summary(city.closure),
  };
}

const [afterPath, beforePath] = process.argv.slice(2);
assert(afterPath, 'Usage: node tools/check-model-lazy.mjs <after/browser> [<before/browser>]');
const after = describeBuild(afterPath);
for (const route of ['atlas', 'atlasReady', 'catalog']) {
  assert(!after[route].hasViewer, `Model viewer is in the static ${route} import closure`);
  assert(!after[route].hasCityData, `Full city data is in the static ${route} import closure`);
}
for (const route of ['detail', 'deferredCity']) {
  assert(after[route].hasViewer, `Model viewer was lost from the ${route} entry`);
  assert(after[route].hasCityData, `Full city data was lost from the ${route} entry`);
}

const report = { after };
if (beforePath) {
  const before = describeBuild(beforePath);
  const delta = {};
  for (const route of ['initial', 'atlas', 'atlasReady', 'catalog', 'detail']) {
    delta[route] = {
      raw: after[route].raw - before[route].raw,
      gzip: after[route].gzip - before[route].gzip,
    };
  }
  assert(delta.atlas.gzip < 0, 'Atlas gzip closure did not shrink');
  assert(delta.catalog.gzip < 0, 'Catalog gzip closure did not shrink');
  report.before = before;
  report.delta = delta;
}
console.log(JSON.stringify(report, null, 2));
