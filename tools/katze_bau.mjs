// Baut die Katze mit Gelenken: modelle/umwelt/katze_lebt.js
//
// Die Katze kommt von Meshy (Kristians Konto, 11.12.2026): erst das Modell aus einem Text,
// dann auf 8000 Dreiecke verkleinert, dann ein Skelett für Vierbeiner (43 Knochen) und sechs
// Katzen-Bewegungen aus der Meshy-Bibliothek. Jede Bewegung kommt als eigene Datei mit dem
// ganzen Modell (je 48 MB). Dieses Werkzeug macht daraus EINE kleine Datei:
//   - das Modell nur einmal, alle Bewegungen daran gehängt
//   - nur das Farbbild, verkleinert auf 512 Bildpunkte
//   - als Text verpackt, damit das Spiel auch per Doppelklick läuft
//
// Aufruf:  PAKETE=/tmp/gt node tools/katze_bau.mjs <Ordner mit anim_idle, anim_walk, ...>
// Braucht @gltf-transform/core, /functions, /extensions und sharp im Ordner PAKETE (nicht im Repository).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const PAKETE = process.env.PAKETE || '/tmp/gt';
const hol = createRequire(path.join(PAKETE, 'x.js'));
const lade = (n) => import(pathToFileURL(hol.resolve(n)).href);
const { NodeIO } = await lade('@gltf-transform/core');
const { ALL_EXTENSIONS } = await lade('@gltf-transform/extensions');
const { prune, dedup, resample } = await lade('@gltf-transform/functions');
const sharp = (await lade('sharp')).default;

// Name im Spiel -> Ordner der Meshy-Datei
const BEWEGUNGEN = { steh: 'anim_idle', geh: 'anim_walk', renn: 'anim_run', schmus: 'anim_cute', schlaf: 'anim_sleep', schnupper: 'anim_sniff' };
const BILD = 512;

const quelle = process.argv[2];
if (!quelle) { console.log('Aufruf: node tools/katze_bau.mjs <Ordner mit anim_idle, anim_walk, ...>'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

let basis = null;
for (const [name, ordner] of Object.entries(BEWEGUNGEN)) {
  const doc = await io.read(path.join(quelle, ordner, 'animation.glb'));
  const alt = doc.getRoot().listAnimations()[0];
  if (!basis) { basis = doc; alt.setName(name); continue; }
  // die Bewegung in die erste Datei übertragen: Knochen haben überall dieselben Namen
  const knochen = {};
  basis.getRoot().listNodes().forEach((n) => { knochen[n.getName()] = n; });
  const puffer = basis.getRoot().listBuffers()[0];
  const neu = basis.createAnimation(name);
  for (const k of alt.listChannels()) {
    const ziel = knochen[k.getTargetNode().getName()];
    if (!ziel) continue;
    const s = k.getSampler();
    const ein = basis.createAccessor().setType('SCALAR').setArray(s.getInput().getArray().slice()).setBuffer(puffer);
    const aus = basis.createAccessor().setType(s.getOutput().getType()).setArray(s.getOutput().getArray().slice()).setBuffer(puffer);
    const ns = basis.createAnimationSampler().setInput(ein).setOutput(aus).setInterpolation(s.getInterpolation());
    neu.addSampler(ns);
    neu.addChannel(basis.createAnimationChannel().setTargetNode(ziel).setTargetPath(k.getTargetPath()).setSampler(ns));
  }
}

// nur das Farbbild behalten und verkleinern
for (const m of basis.getRoot().listMaterials()) {
  m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  m.setMetallicFactor(0).setRoughnessFactor(0.9);
  const t = m.getBaseColorTexture();
  if (t) { t.setImage(new Uint8Array(await sharp(t.getImage()).resize(BILD, BILD).jpeg({ quality: 86 }).toBuffer())).setMimeType('image/jpeg'); }
}
await basis.transform(resample(), dedup(), prune());

const glb = await io.writeBinary(basis);
const ziel = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'modelle', 'umwelt', 'katze_lebt.js');
fs.writeFileSync(ziel, '// 3D-Modell "katze_lebt": Katze mit Gelenken und sechs Bewegungen, erzeugt mit Meshy, als Text verpackt (tools/katze_bau.mjs)\n' +
  'MODELLE3D.daten["katze_lebt"]="' + Buffer.from(glb).toString('base64') + '";\n');
const r = basis.getRoot();
console.log('geschrieben:', ziel, Math.round(glb.length / 1024) + ' KB');
console.log('Dreiecke:', r.listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3, '· Knochen:', r.listSkins()[0].listJoints().length);
for (const a of r.listAnimations()) {
  let dauer = 0; a.listSamplers().forEach((s) => { dauer = Math.max(dauer, s.getInput().getMax([])[0]); });
  console.log('  ' + a.getName(), dauer.toFixed(2) + ' s,', a.listChannels().length, 'Spuren');
}
