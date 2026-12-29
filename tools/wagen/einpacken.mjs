// Packt die beiden Dateien aus Blender klein und als Text ein:
//   PAKETE=<Ordner mit @gltf-transform/core, extensions, functions> node tools/wagen/einpacken.mjs auto.glb anhaenger.glb
//   ->  modelle/umwelt/gelaendewagen.js und modelle/umwelt/anhaenger.js
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const hole = createRequire(path.resolve(process.env.PAKETE || '.') + '/');
const { NodeIO } = hole('@gltf-transform/core'), { ALL_EXTENSIONS } = hole('@gltf-transform/extensions'), { quantize, weld } = hole('@gltf-transform/functions');
const ziel = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../modelle/umwelt');
for (const [i, name] of ['gelaendewagen', 'anhaenger'].entries()) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2 + i]);
  await d.transform(weld(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }));
  const t = Buffer.from(await io.writeBinary(d)).toString('base64');
  fs.writeFileSync(path.join(ziel, name + '.js'), `// ${name}: in Blender gebaut (tools/wagen/wagen.py)\nMODELLE3D.daten['${name}'] = '${t}';\n`);
  console.log(name, Math.round(t.length / 1024) + ' KB');
}
