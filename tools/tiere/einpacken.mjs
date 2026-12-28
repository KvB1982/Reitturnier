// Packt eine GLB-Datei aus Blender als Text ein: node tools/tiere/einpacken.mjs hirsch.glb …  ->  modelle/umwelt/hirsch.js
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ziel = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../modelle/umwelt');
for (const d of process.argv.slice(2)) {
  const n = path.basename(d, '.glb'), t = fs.readFileSync(d).toString('base64');
  fs.writeFileSync(path.join(ziel, n + '.js'), `// ${n}: Modell, Skelett und Bewegungen von Meshy, aufbereitet in Blender (tools/tiere/)\nMODELLE3D.daten['${n}'] = '${t}';\n`);
  console.log(n, Math.round(t.length / 1024) + ' KB');
}
