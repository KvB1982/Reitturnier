// ============================================================
//  Aufnahmen für das Vorlesen
//
//  node tools/sprache.mjs          zeigt, welche Sätze noch keine Aufnahme haben,
//                                  und schreibt sprache/sprache.js neu
//  node tools/sprache.mjs json     gibt die fehlenden Sätze als Liste aus
//
//  Jede Person mit einer Stimme (STIMMEN) bekommt für jeden ihrer Sätze
//  eine Datei sprache/<person>/<name>.mp3. Sätze mit {ich}, {meins} oder
//  {fohlen} werden ohne den Namen aufgenommen (Name mit _ohne am Ende, siehe ohneNamen);
//  die Namen sucht ja das Kind aus. Die Stimme des Geräts spricht nie.
//  Dazu kommen die Gespräche vom Diebstahl (js/diebstahl.js, jede Möglichkeit
//  wird einmal durchgespielt) und von der Nachtwanderung (js/nachtwanderung.js),
//  und die Antworten, die du selbst gibst: ICH_STIMMEN (Mädchen und Junge),
//  Dateien sprache/ich_m/<name>.mp3 und sprache/ich_j/<name>.mp3, Name aus ichName.
//  Die Aufnahmen selbst kommen aus der Sprachausgabe von 3D AI Studio
//  (Sprache Deutsch). Ändert man einen Satz, muss seine Aufnahme neu gemacht werden.
// ============================================================
import { readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Wer spricht mit welcher Stimme? (von Kristian am 27.11.2026 ausgesucht)
export const STIMMEN = { emma: 'Laura', jonas: 'Will', lotte: 'Lily', hanna: 'Sarah', lina: 'Jessica', mia: 'Matilda', ben: 'Liam', paul: 'Chris',
  // die Ferienkinder (am 27.11.2026 ausgesucht)
  frieda: 'Aria', nele: 'Rachel', carla: 'Alice', jule: 'Charlotte', tom: 'Charlie', oskar: 'River',
  // Frau Hollmann im Gestüt teilt sich die Stimme mit Lotte (Kristian am 30.11.2026)
  hollmann: 'Lily',
  // Tierärztin Dr. Sommer teilt sich die Stimme mit Mia (30.11.2026, alle Stimmen waren vergeben)
  tieraerztin: 'Matilda',
  // die Leute in den Dörfern (05.12.2026, js/dorfleben.js): Sie teilen sich Stimmen mit den Leuten vom Hof, weil alle vergeben sind
  baeckerin: 'Sarah', bauer: 'Chris', blumenfrau: 'Rachel', sattlerin: 'Alice', imker: 'Will', dorf_frau: 'Matilda', dorf_mann: 'Liam', dorf_kind: 'Aria' };
// Deine eigene Stimme (Kristian am 02.12.2026: „mädchen jessica, junge charlie“)
export const ICH_STIMMEN = { ich_m: 'Jessica', ich_j: 'Charlie' };
// Leute ohne Hof-Gespräche: Sie haben nur feste Sätze (REDEN.SAETZE in js/reden.js)
const NUR_SAETZE = ['hollmann', 'tieraerztin', 'baeckerin', 'bauer', 'blumenfrau', 'sattlerin', 'imker', 'dorf_frau', 'dorf_mann', 'dorf_kind'];
// Ferienkinder haben eine eigene gemeinsame Liste (gast) und bekommen die Gespräche für alle (*) nicht
const GAESTE = ['frieda', 'tom', 'nele', 'carla', 'oskar', 'jule'];
// Das Pflegepferd jeder Person, so wie es am Anfang heißt
const PFLEGEPFERD = { emma: 'Blitz', jonas: 'Sternchen', hanna: 'Donner', ben: 'Karamell', lina: 'Flocke', paul: 'Krümel' };

// Die Gespräche und Geschichten aus dem Spiel holen (ohne Browser)
// THREE ist nur eine Attrappe: Die Dateien bauen beim Laden nichts, sie legen höchstens Hilfs-Vektoren an.
const THREE = new Proxy({}, { get: () => function () { return new Proxy({}, { get: () => () => {} }); } });
const welt = { STAND: { daten: {}, speichere() {} }, THREE, PERSONEN: { kennung: x => x }, window: { addEventListener() {} }, localStorage: { getItem() { return null; } } };
vm.createContext(welt);
for (const f of ['js/reden.js', 'js/ereignisse.js', 'js/diebstahl.js', 'js/nachtwanderung.js']) vm.runInContext(readFileSync(join(root, f), 'utf8'), welt);

// Wer kein Pflegepferd hat, erzählt vom Schulpony (OHNE_PFERD in js/reden.js)
const OHNE_PFERD = 'Mücke';
const saetze = [];                       // { wer, name, text }
// Sätze mit {ich}, {meins} oder {fohlen} bekommen eine Aufnahme ohne den Namen (Name mit _ohne am Ende):
// „Danke, {ich}!“ wird „Danke!“, {meins} wird „dein Pferd“, {fohlen} wird „das Fohlen“ (seit 02.12.2026).
export function ohneNamen(t) {
  return t.replace(/Ist \{meins\}/g, 'Ist das').replace(/es \{meins\}/g, 'es deinem Pferd')
    .replace(/,\s*\{ich\}/g, '').replace(/^\{ich\}[!,.?]\s*/, '').replace(/\s*\{ich\}/g, '')
    .replace(/(^|[.!?]\s+)\{meins\}/g, '$1Dein Pferd').replace(/\{meins\}/g, 'dein Pferd')
    .replace(/(^|[.!?]\s+)\{fohlen\}/g, '$1Das Fohlen').replace(/\{fohlen\}/g, 'das Fohlen')
    .replace(/^./, c => c.toUpperCase());
}
const schonDa = new Set();
function nimm(wer, name, text) {
  if (!text) return;
  // Diebstahl: Derselbe Satz kommt in vielen Durchgängen vor, und unter einem Namen manchmal verschiedene Sätze
  if (schonDa.has(wer + '|' + text)) return;
  schonDa.add(wer + '|' + text);
  let n = 1; const basis = name;
  while (saetze.some(s => s.wer === wer && s.name === name)) name = basis + '_' + (++n);
  if (/\{(ich|meins|fohlen)\}/.test(text)) { name += '_ohne'; text = ohneNamen(text); }
  if (!/\{pferd\}/.test(text)) { saetze.push({ wer, name, text }); return; }
  // Sätze mit Pferdenamen gibt es zweimal: mit dem Pflegepferd und (Name mit ~) mit dem Schulpony,
  // falls das Pflegepferd inzwischen dem Kind gehört, das spielt
  if (PFLEGEPFERD[wer]) saetze.push({ wer, name, text: text.replace(/\{pferd\}/g, PFLEGEPFERD[wer]) });
  saetze.push({ wer, name: name + '~', text: text.replace(/\{pferd\}/g, OHNE_PFERD) });
}
for (const wer of Object.keys(STIMMEN)) {
  for (const [name, text] of Object.entries((welt.REDEN.SAETZE || {})[wer] || {})) nimm(wer, name, text);
  if (NUR_SAETZE.includes(wer)) continue;
  for (const g of [...(welt.REDEN.GESPRAECHE[wer] || []), ...welt.REDEN.GESPRAECHE[GAESTE.includes(wer) ? 'gast' : '*']]) {
    nimm(wer, g.id, g.text);
    (g.antworten || []).forEach((a, i) => nimm(wer, g.id + '_' + i, a.dann));
  }
  for (const g of welt.EREIGNISSE.GESCHICHTEN) g.schritte.forEach((s, nr) => {
    if (s.art !== 'rede' || s.wer !== wer) return;
    nimm(wer, g.id + '_' + nr, s.text);
    (s.antworten || []).forEach((a, i) => nimm(wer, g.id + '_' + nr + '_' + i, a.dann));
  });
}

// ---------- Diebstahl: jeden Fall mit jedem möglichen Täter einmal durchspielen ----------
const DB = welt.DIEBSTAHL, A = welt.STAND.daten.diebstahl;
for (const F of DB.FAELLE) for (const T of F.leute.filter(p => p.spuren)) {
  const L = A.laeuft = { fall: F.id, taeter: T.id, tag: 0, phase: 'start', hinweise: {}, falsch: [] };
  const rede = (wer) => {
    const g = DB.redeFuer(wer); if (!g) return;
    // Lottes Ruf ist pro Fall ein Satz (mit {ich}): Name ohne Täter, damit das Spiel ihn über den Namen findet
    nimm(wer, g.id, g.text);
    (g.antworten || []).forEach((a, i) => nimm(wer, g.id + '_' + i, a.dann));
  };
  rede('lotte');
  L.phase = 'fund'; rede('lotte');
  L.phase = 'suche'; rede('lotte');
  // die Aussagen der Leute (Alibis)
  const alle = DB.liste();
  for (const h of alle) if (h.wer) { L.hinweise = {}; alle.forEach(x => { if (x.wer && x.id !== h.id) L.hinweise[x.id] = true; }); rede(h.wer); }
  // „Du hast … Hinweise gesammelt“ mit jeder möglichen Zahl
  for (let n = 1; n <= alle.length; n++) { L.hinweise = {}; alle.slice(0, n).forEach(x => { L.hinweise[x.id] = true; }); rede('lotte'); }
}
A.laeuft = null;
// ---------- Nachtwanderung: Lottes Einladung (die Sätze sind fest) ----------
{
  const N = welt.STAND.daten.nacht;
  welt.KALENDER = { tag: () => 1 }; welt.d = welt.STAND.daten;
  // angebot() und bereit() hängen an Uhrzeit und Ferienkindern; hier fragen wir die Gespräche direkt ab
  const quelle = readFileSync(join(root, 'js/nachtwanderung.js'), 'utf8');
  for (const m of quelle.matchAll(/\{ id: '(nacht_[a-z]+)', text: '((?:[^'\\]|\\.)*)'/g)) nimm('lotte', m[1], m[2]);
  const frage = quelle.slice(quelle.indexOf("id: 'nacht_frage'"));
  [...frage.slice(0, frage.indexOf('] };')).matchAll(/dann: '((?:[^'\\]|\\.)*)'/g)].forEach((m, i) => nimm('lotte', 'nacht_frage_' + i, m[1]));
  void N;
}

// ---------- Deine eigenen Antworten ----------
// Der Name der Datei kommt aus dem Text der Antwort (ohne Bildchen), so findet ihn das Spiel ohne Liste:
// dieselbe Rechnung steht in js/reden.js (ichName).
export function ohneBild(t) { return String(t).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim(); }
export function ichName(t) {
  t = ohneBild(t);
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  const kurz = t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28);
  return (kurz || 'a') + '_' + (h % 46656).toString(36);
}
// So spricht man selbst Sätze mit Namen: {meins} = mein Pferd, {pferd} = das Pferd der anderen
function ichOhneNamen(t) { return t.replace(/von \{meins\}/g, 'von meinem Pferd').replace(/\{meins\}/g, 'mein Pferd').replace(/es \{pferd\}/g, 'es deinem Pferd').replace(/\{pferd\}/g, 'dein Pferd').replace(/,?\s*\{ich\}/g, ''); }
const antworten = new Set(['Tschüs!', 'Und dann?', 'Bis später!', 'Gut!']);
const nimmA = a => { if (a && a.text) antworten.add(a.text); if (a && a.weiterText) antworten.add(a.weiterText); };
for (const k of Object.keys(welt.REDEN.GESPRAECHE)) for (const g of welt.REDEN.GESPRAECHE[k]) (g.antworten || []).forEach(nimmA);
for (const g of welt.EREIGNISSE.GESCHICHTEN) g.schritte.forEach(s => (s.antworten || []).forEach(nimmA));
for (const F of DB.FAELLE) {
  A.laeuft = { fall: F.id, taeter: F.leute.find(p => p.spuren).id, tag: 0, phase: 'start', hinweise: {}, falsch: [] };
  for (const ph of ['start', 'fund', 'suche']) { A.laeuft.phase = ph; ((DB.redeFuer('lotte') || {}).antworten || []).forEach(nimmA); }
  A.laeuft.hinweise = {}; DB.liste().forEach(x => { A.laeuft.hinweise[x.id] = true; }); ((DB.redeFuer('lotte') || {}).antworten || []).forEach(nimmA);
  A.laeuft.hinweise = {}; const w = DB.liste().find(x => x.wer); if (w) ((DB.redeFuer(w.wer) || {}).antworten || []).forEach(nimmA);
}
A.laeuft = null;
for (const m of readFileSync(join(root, 'js/nachtwanderung.js'), 'utf8').matchAll(/\{ text: '((?:[^'\\]|\\.)*)'(?:, herz|, dann| \})/g)) antworten.add(m[1]);
for (const t of antworten) {
  let gesagt = ichOhneNamen(ohneBild(t));
  if (gesagt && !/[.!?]$/.test(gesagt)) gesagt += '!';           // „Die Elster“ → „Die Elster!“
  if (!gesagt) continue;
  for (const wer of Object.keys(ICH_STIMMEN)) {
    // Als Junge sagst du „Reiter“ und „Tierarzt“
    const text = wer === 'ich_j' ? gesagt.replace(/Reiterin/g, 'Reiter').replace(/Tierärztin/g, 'Tierarzt') : gesagt;
    saetze.push({ wer, name: ichName(t), text });
  }
}

// Was gibt es schon? Der Text der alten Liste zeigt, ob eine Aufnahme noch zum Satz passt.
let alt = {};
const listeDatei = join(root, 'sprache/sprache.js');
if (existsSync(listeDatei)) { const w = {}; vm.createContext(w); vm.runInContext(readFileSync(listeDatei, 'utf8'), w); alt = w.SPRACHE || {}; }
const neuDa = process.argv.includes('neu');   // "neu" = alle vorhandenen Dateien gelten als frisch aufgenommen
const liste = {}, fehlt = [];
for (const s of saetze) {
  const name = s.wer + '/' + s.name, da = existsSync(join(root, 'sprache', name + '.mp3'));
  if (da && (neuDa || alt[name] === s.text)) liste[name] = s.text;
  else fehlt.push({ ...s, stimme: STIMMEN[s.wer] || ICH_STIMMEN[s.wer], veraltet: da });
}
// Dateien, die zu keinem Satz mehr gehören
const uebrig = [];
for (const wer of [...Object.keys(STIMMEN), ...Object.keys(ICH_STIMMEN)]) {
  const ordner = join(root, 'sprache', wer);
  if (!existsSync(ordner)) continue;
  for (const f of readdirSync(ordner)) if (f.endsWith('.mp3') && !saetze.some(s => s.wer === wer && s.name + '.mp3' === f)) uebrig.push(join(ordner, f));
}
if (process.argv.includes('aufraeumen')) uebrig.forEach(f => unlinkSync(f));

writeFileSync(listeDatei, '// Aufnahmen für das Vorlesen. Nicht von Hand ändern: node tools/sprache.mjs schreibt diese Liste.\n// "person/name": der Satz, der in sprache/person/name.mp3 gesprochen wird\nvar SPRACHE = ' + JSON.stringify(liste, null, 1) + ';\n');

if (process.argv.includes('json')) console.log(JSON.stringify(fehlt));
else {
  console.log(saetze.length + ' Sätze, ' + Object.keys(liste).length + ' mit Aufnahme, ' + fehlt.length + ' fehlen' + (uebrig.length ? ', ' + uebrig.length + ' Dateien übrig (weg mit „aufraeumen“)' : '') + '.');
  for (const f of fehlt) console.log('  ' + (f.veraltet ? '↻' : '○') + ' ' + f.wer + '/' + f.name + ' (' + f.stimme + '): ' + f.text);
}
