// Compresses a model for the site: node tools/cities/pack.mjs raw.glb out.glb
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The packages are not dependencies of the site. TOOLS names the folder they are installed in.
const from = createRequire(join(process.env.TOOLS ?? process.cwd(), 'package.json'));
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const { Logger, NodeIO, Verbosity } = await load('@gltf-transform/core');
const { EXTMeshoptCompression, KHRMeshQuantization } = await load('@gltf-transform/extensions');
const { reorder } = await load('@gltf-transform/functions');
const { MeshoptEncoder } = await load('meshoptimizer');

const [raw, out] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO()
  .setLogger(new Logger(Verbosity.WARN))
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const document = await io.read(raw);
await document.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }));
document
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(out, document);
