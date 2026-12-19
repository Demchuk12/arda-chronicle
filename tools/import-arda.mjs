// Run from the repository root. Read geometry via GDAL, never execute project files.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { isDeepStrictEqual as same } from 'node:util';
import { format, resolveConfig } from 'prettier';
import ts from 'typescript';

const [base, edited, mode, ...rest] = process.argv.slice(2);
if (
  !base ||
  !edited ||
  (mode && mode !== '--write') ||
  rest.length ||
  realpathSync(base) === realpathSync(edited)
) {
  throw Error('Usage: node tools/import-arda.mjs original.gpkg edited.gpkg [--write]');
}
function read(file, layer) {
  const data = JSON.parse(
    execFileSync('ogr2ogr', ['-f', 'GeoJSON', '/vsistdout/', realpathSync(file), layer], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    }),
  );
  const rows = new Map();
  for (const f of data.features) {
    const id = f.properties.id;
    if (!id || rows.has(id) || !f.geometry) throw Error(`Invalid feature in ${layer}: ${id}`);
    rows.set(id, f);
  }
  return rows;
}
function point([x, y]) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < -1800 || x > 3000 || y < -2600 || y > 600)
    throw Error('Point outside Arda');
  return [+x.toFixed(3), -y.toFixed(3)];
}
function path(g) {
  if (g.type !== 'MultiLineString' || !g.coordinates.length)
    throw Error('Expected a multiline feature');
  return g.coordinates
    .map((line) => {
      if (line.length < 2) throw Error('Incomplete line');
      return 'M' + line.map((p) => point(p).join(' ')).join(' L');
    })
    .join(' ');
}
const edits = new Map();
for (const era of ['FA', 'SA', 'TA']) {
  for (const kind of ['rivers', 'roads', 'labels', 'forests', 'coasts', 'ranges', 'realms']) {
    const layer = era + '_' + kind;
    const before = read(base, layer),
      after = read(edited, layer);
    if (before.size !== after.size) throw Error('Addition or deletion in ' + layer);
    for (const [id, old] of before) {
      const key = kind + '/' + id,
        cur = after.get(id);
      if (!cur || !same(old.properties, cur.properties))
        throw Error('Changed ID or attributes: ' + key);
      if (same(old.geometry, cur.geometry)) continue;
      if (!['rivers', 'roads', 'labels'].includes(kind))
        throw Error('Unsupported geometry: ' + key);
      if (
        kind === 'labels' &&
        ['eriador', 'rohan', 'gondor', 'mordor', 'rhun', 'beleriand'].includes(id)
      )
        throw Error('Curved label needs a path: ' + key);
      const edit =
        kind === 'labels'
          ? { from: point(old.geometry.coordinates), to: point(cur.geometry.coordinates) }
          : { from: old.properties.svg, to: path(cur.geometry) };
      if (edits.has(key) && !same(edits.get(key), edit))
        throw Error('Conflicting era edits: ' + key);
      edits.set(key, edit);
    }
  }
}
const pending = new Map();
const found = new Set();
function literal(n) {
  if (ts.isStringLiteral(n)) return n.text;
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken)
    return literal(n.left) + literal(n.right);
  throw Error('Only literal SVG paths are supported');
}
for (const file of ['atlas-geography', 'world', 'west', 'beleriand']) {
  const filename = 'src/entities/atlas/config/' + file + '.ts';
  let source = readFileSync(filename, 'utf8');
  const tree = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const replacements = [];
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const fields = new Map(
        node.properties
          .filter(ts.isPropertyAssignment)
          .map((p) => [p.name.getText(tree), p.initializer]),
      );
      const id = fields.get('id')?.text;
      const kind = fields.has('text') ? 'labels' : fields.has('width') ? 'rivers' : 'roads';
      const key = kind + '/' + id;
      const edit = edits.get(key);
      if (edit) {
        if (found.has(key)) throw Error('Ambiguous source: ' + key);
        found.add(key);
        const replace = (n, value) => replacements.push([n.getStart(tree), n.end, String(value)]);
        if (kind === 'labels') {
          for (const [i, name] of ['x', 'y'].entries()) {
            const field = fields.get(name);
            if (Number(field.getText(tree)) !== edit.from[i]) throw Error('Source moved: ' + key);
            replace(field, edit.to[i]);
          }
        } else {
          const field = fields.get('d');
          if (literal(field) !== edit.from) throw Error('Source changed: ' + key);
          replace(field, JSON.stringify(edit.to));
        }
        console.log(key, '→', filename);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  if (!replacements.length) continue;
  for (const [start, end, value] of replacements.sort((a, b) => b[0] - a[0]))
    source = source.slice(0, start) + value + source.slice(end);
  pending.set(
    filename,
    await format(source, { ...(await resolveConfig(filename)), filepath: filename }),
  );
}
for (const key of edits.keys()) if (!found.has(key)) throw Error('Unknown feature: ' + key);
if (mode === '--write') for (const [file, text] of pending) writeFileSync(file, text);
console.log(mode ? 'Applied' : 'Preview', edits.size, 'shared features');
