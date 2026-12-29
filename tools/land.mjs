// ============================================================
//  LAND-PRÜFER  -  schaut das ganze Land von oben an, ohne Grafik.
//
//  Aufruf:   node tools/land.mjs            prüft und malt die Karte nach tools/land.svg
//
//  Geprüft wird:
//   - Keine Straße und kein Weg führt durch ein Haus, eine Kirche, einen Stall oder über eine Weide.
//   - Kein Haus steht in einem anderen Haus oder im Wasser.
//   - Keine Straße ist steiler als erlaubt, und der Boden liegt quer zur Fahrbahn flach (nichts hängt schief am Hang).
//   - Der gebaute Boden schaut nirgends durch die Fahrbahn.
//  Die Karte zeigt Straßen (grau), Wege (braun), Wasser (blau), Häuser (rot), Weiden (grün).
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ordner = join(dirname(fileURLToPath(import.meta.url)), '..');
function lade(datei) { vm.runInThisContext(readFileSync(join(ordner, datei), 'utf8'), { filename: datei }); }
globalThis.window = globalThis; globalThis.self = globalThis;
lade('js/three.min.js');
if (!globalThis.THREE && globalThis.module) globalThis.THREE = globalThis.module.exports;
lade('js/tiefwald.js'); lade('js/altstadt.js'); lade('js/land.js');
const LAND = globalThis.LAND;

const strassen = LAND.strassen(), wasser = LAND.wasser(), risse = LAND.grundrisse(), bruecken = LAND.bruecken();
const fehler = [];
function ecken(R, rand = 0) {
  const cs = Math.cos(R.dreh), sn = Math.sin(R.dreh), hb = R.b / 2 + rand, ht = R.t / 2 + rand;
  return [[-hb, -ht], [hb, -ht], [hb, ht], [-hb, ht]].map(e => [R.x + e[0] * cs + e[1] * sn, R.z - e[0] * sn + e[1] * cs]);
}
function innen(R, x, z, rand = 0) { const dx = x - R.x, dz = z - R.z, cs = Math.cos(R.dreh), sn = Math.sin(R.dreh); return Math.abs(dx * cs - dz * sn) < R.b / 2 + rand && Math.abs(dx * sn + dz * cs) < R.t / 2 + rand; }

// 1. Straßen gegen Grundrisse
for (const S of strassen) {
  const gemeldet = new Set();
  for (const q of S.p) for (const g of risse) {
    if (gemeldet.has(g.name) || !innen(g.R, q[0], q[1], S.breit / 2 + (g.art === 'platz' ? -1 : 0.3)) || (g.name.startsWith('Gestüt') && S.name === 'Gestütsweg')) continue;
    gemeldet.add(g.name);
    fehler.push(`${S.name} (${S.art}) führt durch „${g.name}“ bei ${q[0].toFixed(0)}, ${q[1].toFixed(0)}`);
  }
}
// 2. Häuser gegeneinander und im Wasser
function schneiden(A, B) {
  const ea = ecken(A), eb = ecken(B), achsen = [A, B].flatMap(R => [[Math.cos(R.dreh), -Math.sin(R.dreh)], [Math.sin(R.dreh), Math.cos(R.dreh)]]);
  return achsen.every(ax => { const pa = ea.map(e => e[0] * ax[0] + e[1] * ax[1]), pb = eb.map(e => e[0] * ax[0] + e[1] * ax[1]); return !(Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)); });
}
const haeuser = risse.filter(g => g.art === 'haus');
for (let i = 0; i < haeuser.length; i++) {
  for (let k = i + 1; k < haeuser.length; k++) if (schneiden(haeuser[i].R, haeuser[k].R)) fehler.push(`„${haeuser[i].name}“ steht in „${haeuser[k].name}“`);
  for (const e of ecken(haeuser[i].R)) if (LAND.wasserStand(e[0], e[1]) !== null) { fehler.push(`„${haeuser[i].name}“ steht im Wasser`); break; }
}
// 3. Steigung, Querneigung des Bodens, Boden durch die Fahrbahn
const STEIL = { strasse: 0.12, dorf: 0.12, weg: 0.2, forst: 0.22, pfad: 0.3 };
let schlimmSteil = 0, schlimmQuer = 0, schwebt = 0, durch = 0;
for (const S of strassen) {
  let steil = 0, quer = 0, wo = null, woQ = null;
  for (let i = 1; i < S.p.length - 1; i++) {
    const a = S.p[i - 1], q = S.p[i], b = S.p[i + 1];
    if (LAND.aufBruecke(q[0], q[1]) || LAND.wasserStand(q[0], q[1]) !== null) continue;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * S.breit / 2, nz = -(b[0] - a[0]) / l * S.breit / 2;
    const st = Math.abs(S.prof[i + 1] - S.prof[i - 1]) / l;
    if (st > steil) { steil = st; wo = q; }
    // die Fahrbahn selbst: Wie schief liegt sie quer, schwebt ein Rand über dem Boden, schaut der Boden durch?
    const yl = LAND.strassenHoehe(S, i, 1), yr = LAND.strassenHoehe(S, i, -1), halb = q.halb;
    const neig = Math.abs(yl - yr) / (2 * halb);
    const nahWasser = wasser.some(W => W.abstand(q[0], q[1], W.breit / 2 + W.aussen + 8) < W.breit / 2 + W.aussen + 8);
    if (neig > quer && !nahWasser) { quer = neig; woQ = q; }
    for (let k = -4; k <= 4; k++) {
      const luft = LAND.strassenHoehe(S, i, k / 4) - LAND.netzHoehe(q[0] + nx / (S.breit / 2) * halb * k / 4, q[1] + nz / (S.breit / 2) * halb * k / 4);
      if (q.rampe === undefined) { schwebt = Math.max(schwebt, luft); durch = Math.max(durch, -luft); }
    }
  }
  schlimmSteil = Math.max(schlimmSteil, steil); schlimmQuer = Math.max(schlimmQuer, quer);
  if (steil > STEIL[S.art]) fehler.push(`${S.name} (${S.art}) ist zu steil: ${(steil * 100).toFixed(0)} % bei ${wo[0].toFixed(0)}, ${wo[1].toFixed(0)}`);
  if (quer > (S.art === 'strasse' || S.art === 'dorf' ? 0.09 : 0.2)) fehler.push(`${S.name} (${S.art}): Fahrbahn liegt quer ${(quer * 100).toFixed(0)} % schief bei ${woQ[0].toFixed(0)}, ${woQ[1].toFixed(0)}`);
}

// Fuß- und Radwege: nicht durch Häuser, nicht durchs Wasser (außer auf einer Brücke), nicht auf der Fahrbahn, nicht in der Luft
const radwege = LAND.radwege();
let radSchwebt = 0, radLaenge = 0;
for (const L of radwege) {
  let imHaus = new Set(), nass = 0;
  L.p.forEach((q, i) => {
    if (i) radLaenge += Math.hypot(q[0] - L.p[i - 1][0], q[1] - L.p[i - 1][1]);
    const A = LAND.Q; if (q[0] > A.x0 && q[0] < A.x1 && q[1] > A.z0 && q[1] < A.z1) return;
    for (const g of risse) if (g.art !== 'garten' && innen(g.R, q[0], q[1], L.breit / 2 - (g.art === 'platz' ? 1 : 0))) imHaus.add(g.name + ' (' + g.art + ')');
    if (LAND.wasserStand(q[0], q[1]) !== null && !LAND.aufBruecke(q[0], q[1])) nass++;
    if (!i || i === L.p.length - 1 || q.rampe !== undefined || LAND.aufBruecke(q[0], q[1])) return;
    LAND.strassenHoehe(L, i, 0); const a = L.p[i - 1], b = L.p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = -4; k <= 4; k++) { const v = q.halb * k / 4, u = LAND.strassenHoehe(L, i, k / 4) - LAND.netzHoehe(q[0] + (b[1] - a[1]) / l * v, q[1] - (b[0] - a[0]) / l * v); radSchwebt = Math.max(radSchwebt, u); }
  });
  if (imHaus.size) fehler.push(`${L.name} führt durch: ${[...imHaus].join(', ')}`);
  if (nass) fehler.push(`${L.name} führt an ${nass} Stellen durchs Wasser`);
}
if (radSchwebt > 0.3) fehler.push(`Ein Radweg schwebt ${(radSchwebt * 100).toFixed(0)} cm über dem Boden`);

// Karte malen
const B = LAND.B, ma = 0.6, kx = x => ((x - B.x0) * ma).toFixed(1), kz = z => ((z - B.z0) * ma).toFixed(1);
const zug = (p, farbe, breit) => `<polyline fill="none" stroke="${farbe}" stroke-width="${(breit * ma).toFixed(1)}" stroke-linejoin="round" points="${p.map(q => kx(q[0]) + ',' + kz(q[1])).join(' ')}"/>`;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${(B.x1 - B.x0) * ma}" height="${(B.z1 - B.z0) * ma}" style="background:#9fd36a">`;
svg += `<ellipse cx="${kx(LAND.SEE.x)}" cy="${kz(LAND.SEE.z)}" rx="${LAND.SEE.rx * ma}" ry="${LAND.SEE.rz * ma}" fill="#5aa9e0"/>`;
for (const W of wasser) svg += zug(W.p, '#5aa9e0', W.breit);
for (const R of [LAND.Q, LAND.HOFR]) svg += `<rect x="${kx(R.x0)}" y="${kz(R.z0)}" width="${(R.x1 - R.x0) * ma}" height="${(R.z1 - R.z0) * ma}" fill="none" stroke="#555" stroke-dasharray="4 3"/>`;
for (const S of strassen) svg += zug(S.p, S.art === 'strasse' ? '#6d7078' : S.art === 'dorf' ? '#a0a0a0' : S.art === 'pfad' ? '#7a5a3a' : '#c9a86a', S.breit);
for (const L of radwege) svg += zug(L.p, '#c0562f', 2.6);
for (const Z of LAND.zebras()) svg += `<circle cx="${kx(Z.x)}" cy="${kz(Z.z)}" r="4" fill="#fff" stroke="#000"/>`;
for (const g of risse) svg += `<polygon points="${ecken(g.R).map(e => kx(e[0]) + ',' + kz(e[1])).join(' ')}" fill="${g.art === 'haus' ? '#b5482f' : g.art === 'platz' ? '#d9d2c4' : 'none'}" stroke="${g.art === 'weide' ? '#2f7d3a' : '#5a2c0c'}" stroke-width="0.6"/>`;
for (const b of bruecken) svg += `<circle cx="${kx(b.x)}" cy="${kz(b.z)}" r="3" fill="none" stroke="#000"/>`;
svg += '</svg>';
writeFileSync(join(ordner, 'tools', 'land.svg'), svg);

console.log(`${strassen.length} Straßen und Wege, ${bruecken.length} Brücken, ${haeuser.length} Häuser, ${risse.length} Grundrisse`);
console.log(`Fuß- und Radwege: ${(radLaenge / 1000).toFixed(1)} km, ${LAND.zebras().length} Zebrastreifen, höchstens ${(radSchwebt * 100).toFixed(0)} cm über dem Boden`);
LAND.DOERFER.forEach(D => console.log(`  ${D.name}: ${D.plan.haeuser.length} Häuser, Kirche ${D.plan.kirche ? 'bei ' + D.plan.kirche.x.toFixed(0) + ', ' + D.plan.kirche.z.toFixed(0) : 'keine'}, Platz bei ${D.plan.platz.x.toFixed(0)}, ${D.plan.platz.z.toFixed(0)}`));
console.log(`steilste Straße ${(schlimmSteil * 100).toFixed(0)} %, größte Querneigung einer Fahrbahn ${(schlimmQuer * 100).toFixed(0)} %, Fahrbahn höchstens ${(schwebt * 100).toFixed(0)} cm über dem Boden, Boden höchstens ${(durch * 100).toFixed(0)} cm über der Fahrbahn`);
if (schwebt > 0.3) fehler.push(`Eine Fahrbahn schwebt ${(schwebt * 100).toFixed(0)} cm über dem Boden`);
if (durch > 0.02) fehler.push(`Der Boden schaut ${(durch * 100).toFixed(0)} cm durch eine Fahrbahn`);
if (fehler.length) { console.log(`\n❌ ${fehler.length} Fehler:`); fehler.forEach(f => console.log('   ' + f)); process.exit(1); }
console.log('✅ Keine Straße führt durch ein Gebäude, kein Haus steht falsch.');
