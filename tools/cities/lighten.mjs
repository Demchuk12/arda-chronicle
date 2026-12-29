// Lighter copies of the city models for phones: node tools/cities/lighten.mjs [slug…]
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

// The packages are not dependencies of the site. TOOLS names the folder they are installed in.
const from = createRequire(join(process.env.TOOLS ?? process.cwd(), 'package.json'));
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const { NodeIO } = await load('@gltf-transform/core');
const { EXTMeshoptCompression, KHRMeshQuantization } = await load('@gltf-transform/extensions');
const { compactPrimitive } = await load('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptSimplifier } = await load('meshoptimizer');

const HERE = dirname(fileURLToPath(import.meta.url));
const MODELS = join(HERE, '../../public/models');
/** A smaller model serves phones as it is: a copy would save too little. */
const HEAVY = 175_000;
/** Triangles of the copy, as far as the look allows. */
const BUDGET = 150_000;
/** Share of the size of the model by which a surface may move. */
const TOLERANCE = 0.004;
// Kinds follow kit.py. Windows are single quads that the shader draws from their corners. Paving and
// water lie a hand above grass and fields, so neither may move. The corners of white water hold its edge. Lamps are tiny but seen from afar.
const KEPT = new Set([6, 7, 9, 10, 12, 14, 15]);
/** The last byte of _KIND on loose small faces that stay, see kit.py. */
const WHOLE = 64;
/** Marks in the same byte: open ground that may turn coarser, and details that phones do without. */
const LOOSE = 32;
const SPARE = 128;
/** Rock and leaves lose their corners before any building does. */
const LAND = new Set([5, 8]);
/** Share of the open ground that stays. */
const OPEN = 0.3;
/** Least share of the land and of the buildings that stays. */
const LEAST_LAND = 0.5;
const LEAST_BUILT = 0.7;
/** The dark hearts of crowns hide behind their leaves, so a few corners are enough. */
const HEARTS = 0.3;
const LEAVES = 8;
/** Phones get every second spray of leaves, or fewer if that leaves more than this many. */
const SPRAYS = 24_000;
/** The sprays that stay grow to cover this share of what the dropped ones did. */
const COVER = 0.72;

await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const scratch = mkdtempSync(join(tmpdir(), 'cities-'));
const asked = process.argv.slice(2);
const all = readdirSync(MODELS)
  .filter((name) => name.endsWith('.glb.gz') && !name.endsWith('.phone.glb.gz'))
  .map((name) => name.slice(0, -7));

for (const slug of asked.length ? asked : all) {
  const document = await io.readBinary(
    new Uint8Array(gunzipSync(readFileSync(join(MODELS, `${slug}.glb.gz`)))),
  );
  const [mesh] = document.getRoot().listMeshes();
  const [primitive] = mesh.listPrimitives();
  const indices = new Uint32Array(primitive.getIndices().getArray());
  if (indices.length / 3 <= HEAVY) continue;

  const read = (name) => primitive.getAttribute(name);
  const count = read('POSITION').getCount();
  const places = new Float32Array(count * 3);
  const traits = new Float32Array(count * 7);
  for (let i = 0; i < count; i++) {
    places.set(read('POSITION').getElement(i, []), i * 3);
    traits.set(read('NORMAL').getElement(i, []), i * 7);
    traits.set(read('_TINT').getElement(i, []), i * 7 + 3);
  }
  const kinds = read('_KIND');
  const halves = read('_UV');
  const isSpray = (kind) => kind[0] === LEAVES && kind[1] > 0;
  let sprayed = 0;
  for (let i = 0; i < count; i++) if (isSpray(kinds.getElement(i, []))) sprayed++;
  const every = Math.max(2, Math.ceil(sprayed / 4 / SPRAYS));
  const wider = Math.sqrt(every * COVER);
  /** The corners of one spray share their place, so they are kept or dropped together. */
  const thinned = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const kind = kinds.getElement(i, []);
    if (!isSpray(kind)) continue;
    const [x, y, z] = read('POSITION').getElement(i, []);
    thinned[i] = (x * 7 + y * 13 + z * 5 + (kind[2] >> 3)) % every;
    if (thinned[i]) continue;
    const half = Math.min(255, Math.round(kind[1] * wider));
    const open = halves.getElement(i, []).map((v) => Math.round((v * half) / kind[1]));
    halves.setElement(i, open);
    kinds.setElement(i, [kind[0], half, kind[2], kind[3]]);
  }
  // Dale's disconnected, roofless masonry shells disappear under Prune. Keep their stonework.
  const parts = { kept: [], open: [], hearts: [], land: [], built: [] };
  for (let i = 0; i < indices.length; i += 3) {
    const corners = [0, 1, 2].map((k) => kinds.getElement(indices[i + k], []));
    const [kind, , , mark] = corners[0];
    if (mark & SPARE || thinned[indices[i]]) continue;
    const part =
      kind !== 10 && corners.every((corner) => corner[3] === LOOSE)
        ? 'open'
        : KEPT.has(kind) ||
            (slug === 'dale-ruins' && kind === 1) ||
            (kind !== 10 && (mark & WHOLE) > 0)
          ? 'kept'
          : LAND.has(kind)
            ? kind === LEAVES && corners[0][2] === 1
              ? 'hearts'
              : 'land'
            : 'built';
    parts[part].push(indices[i], indices[i + 1], indices[i + 2]);
  }
  const lighten = (part, room, least, flags = ['Prune']) =>
    MeshoptSimplifier.simplifyWithAttributes(
      new Uint32Array(part),
      places,
      3,
      traits,
      7,
      [0.4, 0.4, 0.4, 0.5, 0.5, 0.5, 0.3],
      null,
      Math.ceil(Math.max(room, part.length * least) / 3) * 3,
      TOLERANCE,
      flags,
    )[0];
  // Its edge keeps every corner, for roads and streets begin there.
  const open = lighten(parts.open, 0, OPEN, ['LockBorder']);
  const hearts = lighten(parts.hearts, 0, HEARTS, []);
  const room = BUDGET * 3 - parts.kept.length - open.length - hearts.length;
  const land = lighten(parts.land, room - parts.built.length, LEAST_LAND);
  const built =
    land.length + parts.built.length > room
      ? lighten(parts.built, room - land.length, LEAST_BUILT)
      : parts.built;
  const light = new Uint32Array([...parts.kept, ...open, ...hearts, ...land, ...built]);
  primitive.getIndices().setArray(light);
  compactPrimitive(primitive);
  document
    .getRoot()
    .listExtensionsUsed()
    .find((e) => e.extensionName === 'EXT_meshopt_compression')
    ?.dispose();
  const raw = join(scratch, `${slug}.glb`);
  const small = join(scratch, `${slug}.min.glb`);
  await io.write(raw, document);
  execFileSync('node', [join(HERE, 'pack.mjs'), raw, small]);
  const packed = gzipSync(readFileSync(small), { level: 9 });
  writeFileSync(join(MODELS, `${slug}.phone.glb.gz`), packed);
  console.log(
    `${slug}: ${indices.length / 3} to ${light.length / 3} triangles, ${packed.length >> 10} kB`,
  );
}
