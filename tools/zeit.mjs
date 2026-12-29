// ============================================================
//  ZEIT  -  Prüft die Uhr auf dem Hof (js/zeit.js) im Test-Browser
//  Aufruf:   node tools/zeit.mjs            (oder: node tools/zeit.mjs <Ordner>  legt dort Bildschirmfotos ab)
//  Geprüft wird: normale, gemütliche und schnelle Uhr, dass „Zeit vergehen lassen“ vor jedem Termin anhält,
//  und dass Bus, Abendbrot, Bettzeit und Abreise der Ferienkinder dabei wirklich stattfinden.
//  Braucht Playwright wie tools/rauch.mjs.
// ============================================================
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const seite = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;
const ordner = process.argv[2];
let schlecht = 0;
function pruefe(name, ok, mehr) { if (!ok) schlecht++; console.log((ok ? '✅ ' : '❌ ') + name + (mehr !== undefined ? '   (' + mehr + ')' : '')); }
const nah = (a, b, e = 0.02) => Math.abs(a - b) <= e;

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
const fehler = [];
p.on('pageerror', e => fehler.push(String(e.stack || e).slice(0, 400)));
await p.addInitScript(() => localStorage.setItem('reitturnier_hof', JSON.stringify({ begruesst: true, neuigkeiten6: true, neuigkeiten7: true, neuigkeiten8: true, neuigkeiten9: true, neues: { garten: true, heuhotel: true, geburtstag: true }, tag: 1, stunde: 7.5, wetter: 'sonne', wetterRest: 9999 })));
await p.goto(seite);
await p.waitForFunction(() => window.SPIEL && window.TECHNIK && document.getElementById('laden').style.display === 'none', null, { timeout: 120000 });
await p.evaluate(() => { [...document.querySelectorAll('#modusWahl button')].find(b => b.textContent.includes('Pferdehof')).click(); });
await p.click('#modusStart');
await p.waitForTimeout(9000);
// Das Spiel selbst anhalten und von Hand weiterdrehen: vor(Sekunden) rechnet Hof und Uhr, liefert die vergangenen Spielstunden
await p.evaluate(() => {
  const W = KERN.welt(), echt = W.schritt; let frei = false, z = 1000;
  W.schritt = (dt, t) => { if (frei) echt(dt, t); };
  const uhr = WETTER.schritt; WETTER.schritt = (dt, w) => { if (frei) uhr(dt, w); };
  window.vor = (sek, bis) => {
    const a = STAND.daten.stunde; frei = true;
    for (let t = 0; t < sek; t += 0.04) { z += 0.04; W.schritt(0.04, z); WETTER.schritt(0.04, W); if (bis && bis()) break; }
    frei = false; return STAND.daten.stunde - a;
  };
  window.S = WELTEN.hof.spielerin();
  window.weg = () => { S.x = 0; S.z = 30; };
  window.schnellBisHalt = () => { vor(120, () => !ZEIT.schnell()); return STAND.daten.stunde; };
  window.karte = () => document.getElementById('karte').classList.contains('offen') ? document.getElementById('karte').innerText : '';
  window.knopf = t => { const b = [...document.querySelectorAll('#karte button')].find(x => x.textContent.includes(t)); if (!b) throw new Error('Knopf fehlt: ' + t + ' in ' + karte()); b.click(); };
  // kein Zufall: keine Ausreißer und Krimis während des Tests
  STAND.daten.wetterRest = 9999; weg();
});
const ev = (f, a) => p.evaluate(f, a);

let n = await ev(() => vor(12));
pruefe('normal: 12 Sekunden = 0,1 Stunden', nah(n, 0.1, 0.002), n.toFixed(4));
n = await ev(() => { S.traegt = 'hafer'; const r = vor(12); S.traegt = null; return r; });
pruefe('Futter tragen: Uhr fast still', nah(n, 0.008, 0.001), n.toFixed(4));
n = await ev(() => { PFLEGE.start(WELTEN.hof, WELTEN.hof.pferde()[0]); const r = vor(12); PFLEGE.ende(); vor(0.1); return [r, WELTEN.hof.modus()]; });
pruefe('Pflege: Uhr fast still', nah(n[0], 0.008, 0.001) && n[1] === 'frei', n);
await ev(() => weg());
await p.click('#kamKnoepfe button[title="Zeit vergehen lassen"]');
n = await ev(() => vor(12));
pruefe('Karte offen: Uhr fast still', nah(n, 0.008, 0.001), n.toFixed(4));
console.log('   Karte: ' + (await ev(() => karte())).replace(/\s*\n\s*/g, ' | '));
if (ordner) await p.screenshot({ path: join(ordner, 'karte.png') });

// Ankunftstag: bis kurz vor den Bus
await ev(() => knopf('Eine Stunde'));
n = await ev(() => { const a = STAND.daten.stunde; return [a, schnellBisHalt()]; });
pruefe('eine Stunde vorstellen', nah(n[1] - n[0], 1), n);
await ev(() => { ZEIT.zeige(); knopf('🚌'); });
n = await ev(() => schnellBisHalt());
pruefe('hält vor dem Bus an', nah(n, 8.75), n);
n = await ev(() => { vor(60, () => FERIEN.bus().zustand !== 'weg'); return [STAND.daten.stunde, FERIEN.bus().zustand, ZEIT.geradeNicht()]; });
pruefe('der Bus kommt, solange ist der Knopf gesperrt', n[1] !== 'weg' && !!n[2], n);
n = await ev(() => { vor(150, () => FERIEN.kinder().every(G => G.plan[0] && G.plan[0][0] === 'zimmer')); return [STAND.daten.stunde, FERIEN.kinder().map(G => G.plan[0] && G.plan[0][0]).join()]; });
pruefe('alle Kinder warten auf der Veranda, bevor Lotte das Zimmer zeigt', n[1] === 'zimmer,zimmer,zimmer' && n[0] < 9.95, n);
n = await ev(() => { const G = FERIEN.kinder()[0]; S.x = G.x + 1; S.z = G.z + 1; const r = vor(12); return [r, ZEIT.zeichen()]; });
pruefe('bei den Ferienkindern: Uhr fast still', n[0] < 0.03 && n[1] === '☕ ', n);
if (ordner) { await ev(() => vor(1)); await p.waitForTimeout(1500); await p.screenshot({ path: join(ordner, 'kinder.png') }); }

// Knopf „Uhr anhalten“ rechts unten (die Reitstunde um 10:30 Uhr ist schon vorbei, sonst wäre der nächste Termin zu nah für „Eine Stunde“)
await ev(() => { STAND.daten.stunde = 11; weg(); ZEIT.zeige(); knopf('Eine Stunde'); vor(0.5); });
await p.getByText('Uhr anhalten').first().click();
pruefe('der Knopf „Uhr anhalten“ hält an', !(await ev(() => ZEIT.schnell())));
// Loslaufen hält die schnelle Uhr an
n = await ev(() => { weg(); ZEIT.zeige(); knopf('Eine Stunde'); vor(1); const a = ZEIT.schnell(); S.x += 3; vor(0.2); return [a, ZEIT.schnell()]; });
pruefe('Loslaufen hält die Uhr an', n[0] && !n[1], n);
// Termine des Tages der Reihe nach
n = await ev(() => { weg(); const l = []; for (let i = 0; i < 12 && STAND.daten.stunde < 20.99; i++) { if (WETTER.regnet()) WETTER.setze(null, 'sonne'); STAND.daten.wetterRest = 9999; const h = ZEIT.naechster(); ZEIT.starte(h.ab, h.text); const s = schnellBisHalt(); l.push([h.bild, h.ab, +s.toFixed(2)]); vor(0.1); } return l; });
console.log('   Halte: ' + n.map(e => e[0] + ' ' + e[2]).join(' · '));
pruefe('erreicht jeden Halt bis 21 Uhr', n.at(-1)[2] > 20.98 && n.filter(e => Math.abs(e[1] - e[2]) < 0.02).length >= n.length - 2);
pruefe('nachts geht der Knopf nicht', !!(await ev(() => ZEIT.geradeNicht())));
await ev(() => { ZEIT.zeige(); });
console.log('   Karte nachts: ' + (await ev(() => karte())).replace(/\s*\n\s*/g, ' | '));
await ev(() => knopf('Doch nicht'));

// Zweiter Tag: vom Nachmittag zum Abendbrot und ins Bett
n = await ev(() => { HOFTAG.neuerTag(); WETTER.setze(14, 'sonne'); STAND.daten.wetterRest = 9999; vor(3); weg(); for (let i = 0; i < 4 && STAND.daten.stunde < 18.49; i++) { ZEIT.starte(18.5, ''); schnellBisHalt(); }      /* eine Geschichte darf dazwischenkommen */ vor(90, () => FERIEN.kinder().filter(G => G.sitzt).length === 3); return [FERIEN.kinder().filter(G => G.sitzt).length, +STAND.daten.stunde.toFixed(2)]; });
pruefe('nach dem Vorstellen sitzen alle beim Abendbrot', n[0] === 3 && n[1] < 19.3, n);
if (ordner) { await ev(() => { S.x = HAEUSER.HOFTISCH.x + 1.5 || S.x; S.z = HAEUSER.HOFTISCH.z + 2 || S.z; vor(3); }); await p.waitForTimeout(1500); await p.screenshot({ path: join(ordner, 'abendbrot.png') }); await ev(() => weg()); }
n = await ev(() => { ZEIT.starte(19.75, ''); schnellBisHalt(); vor(120, () => FERIEN.kinder().filter(G => G.liegt).length === 3); return [FERIEN.kinder().filter(G => G.liegt).length, +STAND.daten.stunde.toFixed(2)]; });
pruefe('zur Gute-Nacht-Geschichte liegen alle im Bett', n[0] === 3 && n[1] < 20.6, n);

// Dritter Tag: Abreise
n = await ev(() => { HOFTAG.neuerTag(); WETTER.setze(13, 'sonne'); STAND.daten.wetterRest = 9999; vor(3); weg(); let h; for (let i = 0; i < 3 && (!h || h.bild !== '🚌'); i++) { h = ZEIT.naechster(); ZEIT.starte(h.ab, h.text); schnellBisHalt(); weg(); }      /* an diesem Tag beginnt um 14 Uhr auch das Sommerfest (js/feste.js), dort hält die Uhr zuerst */ const halt = +STAND.daten.stunde.toFixed(2); vor(400, () => FERIEN.lage() === 'fort'); return [h.bild, halt, FERIEN.lage(), +STAND.daten.stunde.toFixed(2)]; });
pruefe('hält vor der Abreise, danach fährt der Bus ab', n[0] === '🚌' && n[1] < 15.3 && n[2] === 'fort', n);
// Gewitter
n = await ev(() => { WETTER.setze(null, 'gewitter'); const g = ZEIT.geradeNicht(); STAND.daten.wetterRest = 2; STAND.daten.stunde = 17; S.traegt = 'hafer'; vor(4); S.traegt = null; return [g, WETTER.gewitter()]; });
pruefe('Gewitter sperrt den Knopf und zieht auch bei gemütlicher Uhr vorbei', !!n[0] && !n[1], n);

const proto = await ev(() => TECHNIK.protokoll().map(e => e.was));
pruefe('keine Fehler', !fehler.length && !proto.length, [...fehler, ...proto].join(' | ') || 'keine');
await browser.close();
console.log(schlecht ? '❌ ' + schlecht + ' Problem(e)' : '✅ Alles in Ordnung');
process.exit(schlecht ? 1 : 0);
