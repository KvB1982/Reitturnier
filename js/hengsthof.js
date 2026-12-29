// ============================================================
//  LEBEN AUF DEM GESTÜT SONNENWIESE  (Paket 3, seit 29.12.2026)
//
//  Das Gestüt liegt draußen im Land (js/land.js, östlich vom Hof). Man kann zu Fuß, mit dem Rad, zu Pferd oder
//  mit dem Pferdewagen hin und läuft dort ohne Pause weiter. Gespielt wird es in der Welt „Ausritt“ (js/ausritt.js).
//
//    BAUEN    Zaun, Torbogen, drei Hengst-Koppeln mit Toren, Reitplatz, Gästekoppel, Hengststall mit Boxen,
//             Stallgasse, Sattelkammer und Futterkammer. Weit weg reicht ein einfaches Stall-Modell.
//    LEBEN    Tagsüber stehen die Hengste auf ihren Koppeln, abends bringt Frau Hollmann sie in den Stall.
//    HENGSTE  putzen (js/pflege.js), führen, longieren, reiten. Reiten darf man einen Hengst erst, wenn er einem vertraut.
//    JOB      Jeden Tag drei Aufgaben bei Frau Hollmann: füttern, misten, longieren, Gäste herumführen. Dafür gibt es Münzen.
//
//  Alle Orte sind Land-Orte (x nach Osten, z nach Süden, in Metern).
// ============================================================
var HENGSTHOF = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var LEITERIN = 'Frau Hollmann';
  var ABEND = 18, MORGEN = 7;              // dazwischen (nachts) stehen die Hengste im Stall
  var FEIERABEND = 20.5;                   // so spät läuft die Uhr im Gestüt höchstens
  var REITEN_AB = 50;                      // so viel Vertrauen (von 100) braucht ein Hengst, bis man ihn reiten darf
  var MAG = { putzen: 12, fuehren: 10, longe: 8, moehre: 6, box: 4, ritt: 8 };       // so viel Vertrauen gibt es, jedes einmal am Tag
  var LOHN = 5, BONUS = 5;                 // Münzen je Aufgabe, und wenn alle drei geschafft sind
  var NAH = 130;                           // bis hierhin sieht man den Hengststall mit allen Einzelheiten
  var TEMPO = [0, 1.5, 3.6, 6.2], GANG = ['Halt', 'Schritt', 'Trab', 'Galopp'], ART = ['steh', 'schritt', 'trab', 'galopp'];

  // ---------- Lageplan ----------
  var ZAUN = { x0: 714, x1: 812, z0: 236.6, z1: 308 }, TOR = [760, 236];
  var KOPPEL = [[720, 240, 734, 252], [720, 255, 734, 267], [720, 270, 734, 282]];
  var PLATZ = [738, 242, 755, 276], PLATZTOR = [746.5, 276], MITTE = [746.5, 257];
  var GAST = [786, 242, 800, 256], GASTTOR = [786, 249], GASTPLATZ = [793, 249];
  var CX = 762, CZ = 296;                  // Mitte vom Hengststall. Er ist gebaut wie der Stall auf dem Hof (js/stall.js)
  var S = { x0: -12, x1: 8, z0: -6.5, z1: 6.5, gang: 1.5 };
  var BOXX = [752, 756, 760], BOXZ = 292;  // die Boxen der drei Hengste
  // Beete wie auf dem Hof: Mitte x, z, Länge in x und in z, zwei Blumenfarben. RUND: Mitte x, z, Halbmesser, Farben
  var BEET = [[743, 239.3, 5, 1.4, [0xe5392f, 0xffffff]], [750.5, 239.3, 5, 1.4, [0xffcf33, 0x9a6fe0]], [793, 239.3, 6, 1.4, [0xf47fb0, 0xffffff]],
    [798, 271.3, 6, 1.4, [0xe5392f, 0xffcf33]], [798, 285, 6, 1.4, [0x9a6fe0, 0xffffff]], [805.5, 249, 1.5, 5, [0xff8b2e, 0xffcf33]], [805.5, 260, 1.5, 5, [0xffffff, 0x5a86e8]]];
  var RUND = [[790, 263.5, 2.3, [0xffffff, 0xe5392f, 0xffcf33]], [784, 298, 2.4, [0xffcf33, 0xf47fb0, 0x9a6fe0]]];
  var STALLR = [CX + S.x0, CZ + S.z0, CX + S.x1, CZ + S.z1];
  var HEU = [727, 290], MIST = [741, 301], WAGEN = [760, 262], STAND_L = [766, 255];

  // ---------- Kleine Helfer ----------
  function winkel(w) { return Math.atan2(Math.sin(w), Math.cos(w)); }
  function drin(r, x, z, m) { m = m || 0; return x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m; }
  function weit(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function esc(t) { return KERN.esc(t); }
  function daten() {
    var d = STAND.daten;
    if (!d.gestuet) d.gestuet = { besuche: 0, verladen: 0, hengste: {}, lohnHin: 0, lohnHeim: 0, lohnHengste: false };
    var g = d.gestuet, tag = KALENDER.tag();
    g.vertrauen = g.vertrauen || {}; g.st = g.st || {};
    if (!g.heute || g.heute.tag !== tag) {                            // ein neuer Tag: alles darf wieder einmal gemacht werden, und die Hengste haben sich gewälzt
      g.heute = { tag: tag, mag: {}, job: {}, bonus: false };
      FAHRT.HENGSTE.forEach(function (h, i) { var s = g.st[h.id] = g.st[h.id] || {}; s.schmutz = Math.max(s.schmutz || 0, 0.45 + (tag * 7 + i * 3) % 5 * 0.1); s.hufe = 0.9; s.mist = 0; s.stroh = 1; s.ausruestung = {}; });
    }
    return g;
  }
  function vertrauen(id) { return daten().vertrauen[id] || 0; }
  // Tafel, die man von beiden Seiten richtig herum lesen kann
  function doppelt(text, hoch, opt, hinten) {
    var g = new THREE.Group();
    [0, 1].forEach(function (k) { var t = BAU.tafel(k && hinten ? hinten : text, hoch, { farbe: '#7a3b12', grund: opt && opt.grund, schrift: opt && opt.schrift }); t.material.side = THREE.FrontSide; t.position.z = k ? -0.03 : 0.03; t.rotation.y = k * Math.PI; g.add(t); });
    return g;
  }
  function herzen(id) { var n = Math.floor(vertrauen(id) / 20 + 0.001); return '❤️❤️❤️❤️❤️'.slice(0, n * 2) + '🤍🤍🤍🤍🤍'.slice(0, (5 - n) * 2); }
  // Der Hengst mag, was man für ihn tut. Jedes zählt einmal am Tag.
  function mag(H, was) {
    var g = daten(), k = H.def.id + '.' + was, alt = vertrauen(H.def.id);
    if (g.heute.mag[k]) return false;
    g.heute.mag[k] = true; g.vertrauen[H.def.id] = Math.min(100, alt + MAG[was]); STAND.speichere();
    if (alt < REITEN_AB && g.vertrauen[H.def.id] >= REITEN_AB) { KERN.klang('perfekt'); KERN.meldung('💞 ' + H.def.name + ' vertraut dir! Du darfst ihn jetzt reiten.', 'perfekt'); }
    else KERN.meldung('❤️ ' + H.def.name + ' vertraut dir mehr.', 'gut');
    return true;
  }

  // ============================================================
  //  BAUEN
  // ============================================================
  // Ein Koppeltor: zwei Pfosten und ein weißer Flügel, der aufschwingt, wenn man davorsteht. laengs = der Zaun läuft in z-Richtung
  function baueTor(g, x, z, laengs, innen) {
    var K = FORMEN.Kleber(), i;
    K.farbe(0xf4f1e8);
    [0.32, 0.62, 0.92, 1.22].forEach(function (y) { K.kasten(3.0, 0.1, 0.05, 1.5, y, 0, 0.01); });
    for (i = 0; i < 2; i++) K.kasten(0.09, 1.1, 0.06, 0.06 + i * 2.88, 0.75, 0, 0.01);
    K.stab([0.1, 0.32, 0.03], [2.9, 1.2, 0.03], 0.03, 5);
    K.farbe(0x454b50).kasten(0.1, 0.16, 0.08, 2.94, 0.95, 0, 0.01);
    var f = new THREE.Group(); f.add(K.netz()); g.add(f);
    f.position.set(laengs ? x : x - 1.5, 0, laengs ? z - 1.5 : z);
    var zu = laengs ? -Math.PI / 2 : 0;
    f.rotation.y = zu;
    var P = FORMEN.Kleber().farbe(0xf4f1e8);
    [-1.62, 1.62].forEach(function (d) { P.kasten(0.16, 1.5, 0.16, laengs ? x : x + d, 0.75, laengs ? z + d : z, 0.03); });
    g.add(P.netz());
    return { x: x, z: z, laengs: laengs, f: f, zu: zu, nach: innen, auf: 0, ziel: 0, r: laengs ? [x - 0.1, z - 1.6, x + 0.1, z + 1.6] : [x - 1.6, z - 0.1, x + 1.6, z + 0.1] };
  }
  function linien(r, tor) {              // der Zaun um ein Rechteck, mit einer Lücke von 3,2 m für das Tor
    var a = [r[0], r[1]], b = [r[2], r[1]], c = [r[2], r[3]], d = [r[0], r[3]], x = tor[0], z = tor[1];
    if (Math.abs(x - r[2]) < 0.1) return [[[x, z - 1.6], b, a, d, c, [x, z + 1.6]]];
    if (Math.abs(x - r[0]) < 0.1) return [[[x, z - 1.6], a, b, c, d, [x, z + 1.6]]];
    return [[[x - 1.6, z], d, a, b, c, [x + 1.6, z]]];
  }

  // G = das Land aus js/land.js, y = Höhe des Bodens. Gibt zurück, was sich später bewegt.
  function baue(G, y) {
    var g = new THREE.Group(), nah = new THREE.Group(), fern = new THREE.Group(), waende = [], i;
    g.position.set(0, y, 0); G.add(g); g.add(nah, fern);
    var W = { g: g, G: G, y: y, nah: nah, fern: fern, waende: waende, tore: [], hengste: [], boxen: [], x: 0, z: 0, da: false, gespann: null };
    function wand(x0, z0, x1, z1, d) { d = d === undefined ? 0.1 : d; waende.push([Math.min(x0, x1) - d, Math.min(z0, z1) - d, Math.max(x0, x1) + d, Math.max(z0, z1) + d]); }
    function zug(L, opt, ziel) { (ziel || g).add(BAU.zaun(L.length === 1 ? L[0] : L, opt)); L.forEach(function (p) { for (var k = 1; k < p.length; k++) wand(p[k - 1][0], p[k - 1][1], p[k][0], p[k][1]); }); }

    // ----- Torbogen, Schild und der Zaun außen herum -----
    var Z = ZAUN, t = TOR;
    zug([[[t[0] - 3.6, Z.z0], [Z.x0, Z.z0], [Z.x0, Z.z1], [Z.x1, Z.z1], [Z.x1, Z.z0], [t[0] + 3.6, Z.z0]]], { hoehe: 1.2, farbe: 0xf4f1e8 });
    wand(t[0] - 3.4, t[1], t[0] - 3.4, t[1] + 0.6, 0.3); wand(t[0] + 3.4, t[1], t[0] + 3.4, t[1] + 0.6, 0.3);
    var bogenAlt = [BAU.kasten(0.4, 4.4, 0.4, 0x7a4a2a, g, t[0] - 3.4, 2.2, t[1]), BAU.kasten(0.4, 4.4, 0.4, 0x7a4a2a, g, t[0] + 3.4, 2.2, t[1]), BAU.kasten(7.2, 0.5, 0.4, 0x7a4a2a, g, t[0], 4.3, t[1])];
    MODELLE3D.setze('torbogen', g, { x: t[0], z: t[1], vordreh: Math.PI / 2, masse: [7.6, 4.8, 0.7], statt: bogenAlt });
    var schild = doppelt('Gute Heimreise!', 0.62, { grund: '#fff5dc', schrift: 60 }, '🐴 ' + LAND.GESTUET.name); schild.position.set(t[0], 5.35, t[1]); g.add(schild);
    var hausAlt = [BAU.kasten(9, 6, 10, 0xe9dcc3, g, 798, 3, 278)];
    MODELLE3D.setze('wohnhaus', g, { x: 798, z: 278, dreh: -Math.PI / 2, masse: [9.9, 6.6, 10.2], statt: hausAlt });
    wand(793, 273.2, 803, 282.8);

    // ----- Boden: Sand auf Hofplatz, Wegen und Reitplatz -----
    var SAND = 0xd9c9a3;
    NATUR.saum(nah, 757.5, 237, 783, 287, SAND, 0.02, { weit: 1.6 });
    NATUR.saum(nah, 735.4, 239, 737.2, 288, SAND, 0.024, { weit: 0.9 });
    NATUR.saum(nah, 737, 279.6, 776, 288.4, SAND, 0.028, { weit: 1.4 });
    NATUR.saum(nah, 741, 289, 749.4, 298.6, SAND, 0.022, { weit: 1.4 });
    NATUR.saum(nah, 770.6, 286, 775.5, 299, SAND, 0.026, { weit: 1.2 });
    NATUR.saum(nah, PLATZ[0], PLATZ[1], PLATZ[2], PLATZ[3], 0xe3cf9c, 0.032, { weit: 0.7, staerke: 1.3 });

    // ----- Koppeln, Reitplatz, Gästekoppel -----
    KOPPEL.forEach(function (r, n) {
      var z = r[1] + 6; zug(linien(r, [r[2], z]), { hoehe: 1.35, farbe: 0xf4f1e8 });
      W.tore.push(baueTor(g, r[2], z, true, -1));
      var s = BAU.wegweiser(FAHRT.HENGSTE[n].name, { hoehe: 0.5, fuss: 1.1 }); s.position.set(r[2] + 0.5, 0, r[1] + 1.6); s.rotation.y = Math.PI / 2; g.add(s);
    });
    zug(linien(PLATZ, PLATZTOR), { hoehe: 1.25, farbe: 0xf4f1e8 }); W.tore.push(baueTor(g, PLATZTOR[0], PLATZTOR[1], false, 1));
    zug(linien(GAST, GASTTOR), { hoehe: 1.35, farbe: 0xf4f1e8 }); W.tore.push(baueTor(g, GASTTOR[0], GASTTOR[1], true, 1));
    var sg = BAU.wegweiser('Gästekoppel', { hoehe: 0.5, fuss: 1.1 }); sg.position.set(GAST[0] - 0.6, 0, GAST[1] + 2); sg.rotation.y = -Math.PI / 2; nah.add(sg);
    var sp = BAU.wegweiser('Reitplatz', { hoehe: 0.5, fuss: 1.1 }); sp.position.set(PLATZTOR[0] + 2.6, 0, PLATZTOR[1] + 0.5); nah.add(sp);
    // Kegel auf dem Reitplatz: Beim Reiten geht es durch die Tore
    W.kegel = [[743.2, 248], [750, 253.5], [743.2, 262], [750, 269]].map(function (p, n) {
      var K = FORMEN.Kleber(), f = [0xe8413c, 0x2a6fd6, 0xf0a030, 0x8e5bc0][n];
      [-1.35, 1.35].forEach(function (d) { K.farbe(0x333333).kasten(0.36, 0.04, 0.36, d, 0.02, 0, 0.01).farbe(f).walze(0.15, 0.03, 0.55, d, 0.04, 0, 12).farbe(0xffffff).walze(0.105, 0.075, 0.12, d, 0.24, 0, 12); });
      var o = new THREE.Group(); o.add(K.netz()); o.position.set(p[0], 0, p[1]); nah.add(o);
      return { x: p[0], z: p[1], g: o };
    });
    W.pfeil = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0xff4fa3 })); W.pfeil.rotation.x = Math.PI; W.pfeil.visible = false; nah.add(W.pfeil);

    // ----- Heulager, Misthaufen, Wassertrog -----
    MODELLE3D.setze('heurund', nah, { x: 725.4, z: 291.6, hoehe: 1.45 }); MODELLE3D.setze('heurund', nah, { x: 727.6, z: 293, hoehe: 1.45 }); MODELLE3D.setze('heurund', nah, { x: 723.4, z: 293.4, hoehe: 1.45 });
    wand(723, 291.4, 728.2, 293.8, 0.6);
    var sh = BAU.wegweiser('🌾 Heu', { hoehe: 0.45, fuss: 1.0 }); sh.position.set(729.6, 0, 291.6); sh.rotation.y = Math.PI; nah.add(sh);
    W.mist = STREU.misthaufen(nah, MIST[0], MIST[1], 0.4); wand(MIST[0] - 1, MIST[1] - 1, MIST[0] + 1, MIST[1] + 1, 0.2);
    MODELLE3D.setze('wassertrog', nah, { x: 780.5, z: 283.5, dreh: Math.PI / 2, masse: [1.0, 0.75, 2.3] }); wand(779.8, 282.2, 781.2, 284.8);
    KOPPEL.forEach(function (r) { MODELLE3D.setze('wassertrog', nah, { x: r[0] + 1, z: r[1] + 2.4, masse: [0.7, 0.6, 1.6] }); });

    // ----- innen gepflegt wie auf unserem Hof: Rasen in Mähstreifen, Beete (js/beete.js) und eine geschnittene Hecke am Zaun -----
    var aufKoppel = function (x, z, rad) { return KOPPEL.concat([PLATZ, GAST]).some(function (r) { return drin(r, x, z, rad || 0); }) || drin([793, 273, 803, 283], x, z, rad || 0) || drin(STALLR, x, z, rad || 0); };
    var beetKreise = [];
    BEETE.baue(nah, { x0: Z.x0 + 1.2, x1: Z.x1 - 1.2, z0: Z.z0 + 0.6, z1: Z.z1 - 0.4, platz: function () { return true; }, koppel: aufKoppel, bach: function () { return 99; }, baeume: [], kreise: beetKreise, beete: BEET, rund: RUND });
    beetKreise.forEach(function (k) { waende.push([k[0] - k[2] * 0.75, k[1] - k[2] * 0.75, k[0] + k[2] * 0.75, k[1] + k[2] * 0.75]); });
    var B = NATUR.bewuchs(47), bf = [0xffffff, 0xffd93b, 0xf28ab8, 0x7fb2ef], bn = 0;
    function hecke(x0, z0, x1, z1) { for (var l = Math.hypot(x1 - x0, z1 - z0), k = Math.round(l / 1.15), j = 0; j <= k; j++) B.busch(x0 + (x1 - x0) * j / k, z0 + (z1 - z0) * j / k, 0.82); }
    hecke(716, 306.9, 810.4, 306.9); hecke(810.6, 240, 810.6, 305.6); hecke(715.2, 240, 715.2, 305.6);
    // draußen vor dem Zaun darf es wachsen
    function wild(x0, z0, x1, z1) {
      for (var l = Math.hypot(x1 - x0, z1 - z0), k = Math.round(l / 1.3), j = 0; j <= k; j++) {
        var u = j / k, x = x0 + (x1 - x0) * u + Math.sin(j * 7.3) * 0.25, z = z0 + (z1 - z0) * u + Math.cos(j * 5.1) * 0.25; bn++;
        B.halme(x, z, 0.9 + (j % 3) * 0.2); if (j % 3 === 0) B.blume(x + 0.2, z - 0.2, bf[bn % 4], 1.4);
      }
    }
    wild(Z.x0, Z.z0 - 0.8, 754, Z.z0 - 0.8); wild(766, Z.z0 - 0.8, Z.x1, Z.z0 - 0.8); wild(Z.x0 - 0.8, Z.z0, Z.x0 - 0.8, Z.z1); wild(Z.x1 + 0.8, Z.z0, Z.x1 + 0.8, Z.z1); wild(Z.x0, Z.z1 + 0.8, Z.x1, Z.z1 + 0.8);
    B.fertig(nah);

    // ----- der Hengststall -----
    var stallAlt = [BAU.kasten(20, 5, 12, 0xb5533c, fern, CX - 2, 2.5, CZ)];
    MODELLE3D.setze('stall', fern, { x: CX - 2, z: CZ, dreh: Math.PI, masse: [21.8, 6.8, 16.4], statt: stallAlt });
    var h = new THREE.Group(); h.position.set(CX, 0, CZ); nah.add(h);
    W.stall = STALLHAUS.baue(h, S);
    var q = S.gang;
    function swand(x0, z0, x1, z1) { wand(CX + x0, CZ + z0, CX + x1, CZ + z1, 0.09); }      // vom Stall-Ort in den Land-Ort umrechnen
    swand(S.x0, S.z0, S.x1, S.z0); swand(S.x0, S.z1, S.x1, S.z1);
    [S.x0, S.x1].forEach(function (x) { swand(x, S.z0, x, -q); swand(x, q, x, S.z1); });
    for (i = 0; i < 6; i++) {
      var hinten = i < 3, xc = -10 + 4 * (i % 3), v = hinten ? -1 : 1, zV = v * q, zH = hinten ? S.z0 : S.z1;
      swand(xc - 2, zV, xc - 0.8, zV); swand(xc + 0.8, zV, xc + 2, zV); if (i % 3 < 2) swand(xc + 2, zV, xc + 2, zH);
      W.boxen.push({ nr: i, xc: CX + xc, zc: CZ + (zV + zH) / 2, front: W.stall.fronten[i], stroh: STREU.einstreu(h, xc, (zV + zH) / 2, 3.7, 4.7), aepfel: [] });
      if (hinten) { var nt = doppelt(FAHRT.HENGSTE[i].name, 0.34); nt.position.set(xc, 2.62, -q + 0.12); h.add(nt); }
    }
    swand(0, S.z0, 0, -q); swand(0, q, 0, S.z1);
    [-1, 1].forEach(function (v2) { swand(0, v2 * q, 3.1, v2 * q); swand(4.9, v2 * q, S.x1, v2 * q); });
    var t1 = doppelt('Futterkammer', 0.38); t1.position.set(4, 2.68, -q + 0.16); h.add(t1);
    var t2 = doppelt('Sattelkammer', 0.38); t2.position.set(4, 2.68, q - 0.16); h.add(t2);
    STUBEN.gestuet(h).forEach(function (w) { swand(w[0], w[1], w[2], w[3]); });
    [[S.x1 + 0.35, Math.PI / 2], [S.x0 - 0.35, -Math.PI / 2]].forEach(function (e) { var s = BAU.tafel('🐴 Hengststall', 0.62, { farbe: '#7a3b12' }); s.position.set(e[0], 3.12, 0); s.rotation.y = e[1]; W.stall.dach.add(s); });

    // ----- die drei Hengste -----
    FAHRT.HENGSTE.forEach(function (d, n) {
      var tier = HERDE.bauePferd({ fell: d.fell, saat: 40 + n }), r = KOPPEL[n];
      tier.setzeZaum(false); tier.setzeSattel(false); tier.wurzel.scale.setScalar(1.06);       // Hengste sind etwas größer
      g.add(tier.wurzel);
      W.hengste.push({ nr: n, def: d, tier: tier, r: { x0: r[0], z0: r[1], x1: r[2], z1: r[3] }, ort: 'koppel', x: (r[0] + r[2]) / 2, z: r[1] + 6, kurs: n, ziel: null, warte: 1 + n * 2, phase: 0, gang: 0, tempo: 0, weg: null });
    });
    // ----- Frau Hollmann -----
    var fig = baueFigur({ jacke: '#2e6b4f', hose: '#d9c9a3', stiefel: '#2a1c12', haare: '#a8a8a8', frisur: 'dutt', art: 'frau' }, { helm: false });
    fig.setzeHoehe(0.8, true); g.add(fig.wurzel);
    var sl = BAU.schwebeText(LEITERIN, 0.3, { schrift: 40 }); sl.position.y = 1.95; fig.wurzel.add(sl);
    W.L = { fig: fig, x: STAND_L[0], z: STAND_L[1], kurs: Math.PI, phase: 0, weg: null, fuehrt: null };
    W.strick = ANBINDEN.strick(g); W.strickL = ANBINDEN.strick(g);
    G.userData.hengsthof = W; G.userData.hengste = W.hengste;
    G.userData.stuecke.push({ g: g, R: { x0: LAND.GESTUET.x0, x1: LAND.GESTUET.x1, z0: LAND.GESTUET.z0, z1: LAND.GESTUET.z1 } });
    fern.visible = false;
    return W;
  }
  // Nah am Gestüt gibt es den Stall mit allen Einzelheiten, weit weg das einfache Modell (x, z = Kamera im Land)
  function sicht(G, x, z) {
    var W = G.userData.hengsthof; if (!W) return;
    var d = Math.hypot(Math.max(730 - x, 0, x - 790), Math.max(245 - z, 0, z - 302)), n = d < NAH;
    W.nah.visible = n; W.fern.visible = !n;
  }

  // ============================================================
  //  WEGE: ein kleines Netz aus Punkten, damit Frau Hollmann und die Hengste durch Tore und Türen gehen
  // ============================================================
  var P = {
    hof: STAND_L, sued: [768, 284], mitte: [757, 284], platz: [746.5, 283.5], west: [736.2, 283.5], tuer: [746.5, 296], gasse: [749, 296],
    w0: [736.2, 246], w1: [736.2, 261], w2: [736.2, 276], k0: [728, 246], k1: [728, 261], k2: [728, 276],
    b0: [752, 296], b1: [756, 296], b2: [760, 296], s0: [752, BOXZ], s1: [756, BOXZ], s2: [760, BOXZ]
  };
  var NETZ = [['hof', 'sued'], ['sued', 'mitte'], ['mitte', 'platz'], ['platz', 'west'], ['platz', 'tuer'], ['tuer', 'gasse'], ['west', 'w2'], ['w2', 'w1'], ['w1', 'w0'], ['w0', 'k0'], ['w1', 'k1'], ['w2', 'k2'],
    ['gasse', 'b0'], ['b0', 'b1'], ['b1', 'b2'], ['b0', 's0'], ['b1', 's1'], ['b2', 's2']];
  function route(x, z, nach) {
    var best = null, bd = 1e9, k, D = {}, vor = {}, offen = Object.keys(P);
    for (k in P) { var d = weit(P[k][0], P[k][1], x, z); if (d < bd) { bd = d; best = k; } }
    offen.forEach(function (n) { D[n] = n === best ? 0 : 1e9; });
    while (offen.length) {
      offen.sort(function (a, b) { return D[a] - D[b]; });
      var n = offen.shift(); if (n === nach) break;
      NETZ.forEach(function (e) { var m = e[0] === n ? e[1] : e[1] === n ? e[0] : null; if (!m) return; var w = D[n] + weit(P[n][0], P[n][1], P[m][0], P[m][1]); if (w < D[m]) { D[m] = w; vor[m] = n; } });
    }
    var L = [], c = nach; while (c) { L.unshift(P[c].slice()); if (c === best) break; c = vor[c]; }
    return L;
  }
  // o ein Stück weiter auf seinem Weg; gibt true, wenn es angekommen ist
  function geh(o, tempo, dt, dreh) {
    if (!o.weg || !o.weg.length) { o.tempo = 0; return true; }
    var p = o.weg[0], dx = p[0] - o.x, dz = p[1] - o.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { o.weg.shift(); return !o.weg.length; }
    var df = winkel(Math.atan2(dx, dz) - o.kurs); o.kurs += df * Math.min(1, dt * (dreh || 5));
    var v = tempo * (Math.abs(df) > 0.9 ? 0.35 : 1); o.x += dx / d * v * dt; o.z += dz / d * v * dt; o.tempo = v;
    return false;
  }

  // ============================================================
  //  LEBEN (jedes Bild, aus LAND.schritt; x, z = wo die Spielerin im Land ist)
  // ============================================================
  function abends() { var s = STAND.daten.stunde; return s >= ABEND || s < MORGEN; }
  function istFort(H) { var f = PAPA.fort(H.def.id); H.tier.wurzel.visible = !f; if (f) { H.ort = 'fort'; H.x = -9999; H.weg = null; H.tempo = 0; } return f; }      // zu Besuch bei uns auf dem Hof (js/papa.js)
  function inBox(H) { if (istFort(H)) return; H.ort = 'box'; H.x = BOXX[H.nr]; H.z = BOXZ - 0.2; H.kurs = 0; H.weg = null; H.tempo = 0; zaum(H, false); }
  function aufKoppel(H) { if (istFort(H)) return; H.ort = 'koppel'; H.x = P['k' + H.nr][0] - 2; H.z = P['k' + H.nr][1]; H.weg = null; H.ziel = null; H.warte = 2 + H.nr; zaum(H, false); }
  function zaum(H, an) { H.tier.setzeZaum(!!an, false); H.tier.setzeSattel(false); }
  function leben(G, dt, x, z) {
    var W = G.userData.hengsthof; if (!W) return;
    var d = Math.hypot(Math.max(ZAUN.x0 - x, 0, x - ZAUN.x1), Math.max(ZAUN.z0 - z, 0, z - ZAUN.z1)), nah = d < 60 && W.war;
    if (d > 300) { W.war = false; return; }
    W.war = true; W.zeit = (W.zeit || 0) + dt;
    var ab = abends(), L = W.L;
    // Wer noch nicht da steht, wo er um diese Zeit hingehört: weit weg geht das sofort, sonst holt Frau Hollmann ihn
    W.hengste.forEach(function (H) {
      if ((H.ort === 'fort') !== PAPA.fort(H.def.id) && H.ort !== 'hand' && H.ort !== 'geritten') (ab ? inBox : aufKoppel)(H);
      if (H.ort !== (ab ? 'koppel' : 'box')) return;
      if (!nah) (ab ? inBox : aufKoppel)(H);
    });
    leiterinSchritt(W, dt, ab, nah, x, z);
    W.hengste.forEach(function (H) {
      if (H.ort === 'koppel') {
        var r = H.r; H.tempo = 0;
        if (H.halt > 0) H.halt -= dt;                                 // jemand steht bei ihm: Er bleibt stehen
        else if (H.warte > 0) { H.warte -= dt; if (H.warte <= 0) H.ziel = [r.x0 + 1.8 + Math.random() * (r.x1 - r.x0 - 3.6), r.z0 + 1.8 + Math.random() * (r.z1 - r.z0 - 3.6)]; }
        else if (H.ziel) {
          var dx = H.ziel[0] - H.x, dz = H.ziel[1] - H.z;
          if (Math.hypot(dx, dz) < 0.3) { H.ziel = null; H.warte = 4 + Math.random() * 7; }
          else { H.kurs += winkel(Math.atan2(dx, dz) - H.kurs) * Math.min(1, dt * 2.5); H.tempo = 1.1; H.x += Math.sin(H.kurs) * 1.1 * dt; H.z += Math.cos(H.kurs) * 1.1 * dt; }
        } else H.warte = 1;
      }
      if (H.ort === 'geritten' || H.ort === 'fort') return;                               // dann rechnet js/reiten.js
      zeigeHengst(H, dt, W);
    });
    W.tore.forEach(function (T, n) {
      var q = W === aktiv ? ctx.ort() : null, PF = q ? ctx.pferd() : null, auf = q && !sp.rad && !(PF.reitet && n < 3) && weit(q[0], q[1], T.x, T.z) < (PF.reitet ? 3.2 : 2.5);
      W.hengste.forEach(function (H) { if ((H.ort === 'geht' || H.ort === 'hand') && weit(H.x, H.z, T.x, T.z) < 3) auf = true; });
      if (weit(L.x, L.z, T.x, T.z) < 2.6) auf = true;
      T.auf += ((auf ? 1 : 0) - T.auf) * Math.min(1, dt * 5);
      T.f.rotation.y = T.zu + T.auf * 1.65 * (T.laengs ? T.nach : -T.nach);
    });
    // Dach und Vorderwand verschwinden, wenn man im Stall steht
    var o = W === aktiv ? ctx.ort() : null, imStall = o && drin(STALLR, o[0], o[1], 0.3);
    W.stall.dach.visible = !imStall; W.stall.sued.visible = !imStall;
  }
  function zeigeHengst(H, dt, W) {
    var v = H.tempo, art = v < 0.15 ? 'steh' : v < 2.4 ? 'schritt' : v < 5 ? 'trab' : 'galopp', lang = { steh: 1.9, schritt: 1.9, trab: 2.6, galopp: 3.8 }[art];
    H.phase += v * dt * Math.PI * 2 / lang;
    H.tier.bewege(art, H.phase, art === 'steh' ? 0 : 1, -1, dt);
    H.tier.setzeKopfTief(H.ort === 'koppel' && v < 0.1 && !(H.halt > 0) ? 0.9 : H.ort === 'box' ? ANBINDEN.kopfTief(W.zeit * 0.7, H.nr) * 0.5 : 0);
    H.tier.wurzel.position.set(H.x, bodenY(H.x, H.z), H.z); H.tier.wurzel.rotation.y = H.kurs;
  }
  // Tagsüber steht Frau Hollmann auf dem Hofplatz, abends bringt sie einen Hengst nach dem anderen in den Stall, morgens wieder hinaus
  function leiterinSchritt(W, dt, ab, nah, x, z) {
    var L = W.L, std = STAND.daten.stunde, H = L.fuehrt, soll;
    L.fig.wurzel.visible = std > 6 && std < 21.5;
    L.tempo = 0;
    if (H && H.ort !== 'geht') H = L.fuehrt = null;
    if (H) {                                    // sie führt gerade einen Hengst: Er läuft auf dem Weg, sie geht vorn an seinem Kopf
      var da = geh(H, 1.35, dt, 3);
      var zx = H.x + Math.sin(H.kurs) * 1.5 + Math.cos(H.kurs) * 0.75, zz = H.z + Math.cos(H.kurs) * 1.5 - Math.sin(H.kurs) * 0.75, e = weit(zx, zz, L.x, L.z), s = Math.min(e, 2.6 * dt);
      if (e > 0.01) { L.x += (zx - L.x) / e * s; L.z += (zz - L.z) / e * s; } L.kurs += winkel(H.kurs - L.kurs) * Math.min(1, dt * 5); L.tempo = H.tempo;
      L.fig.setzePose('fuehren');
      W.strickL.zeige(L.x, -0.25, L.z, 0.2, H.tier, true);
      if (da) { (ab ? inBox : aufKoppel)(H); L.fuehrt = null; L.weg = null; L.ruhe = 1.5; W.strickL.weg(); if (nah && W === aktiv) SOUND.spiel('schnauben', 0.3); }
    } else {
      W.strickL.weg();
      if (L.ruhe > 0) L.ruhe -= dt;
      else if (nah && L.fig.wurzel.visible && !(W === aktiv && job && job.art === 'gaeste')) {
        // holt sie als Nächstes jemanden?
        soll = W.hengste.filter(function (h) { return h.ort === (ab ? 'koppel' : 'box') && !(h.halt > 0); })[0];
        if (soll) {
          if (L.holt !== soll) { L.holt = soll; L.weg = route(L.x, L.z, (ab ? 'w' : 'b') + soll.nr); }
          if (geh(L, 2.3, dt)) {
            if (ab) soll.halt = 1;
            soll.ort = 'geht'; zaum(soll, true); soll.weg = route(soll.x, soll.z, (ab ? 's' : 'k') + soll.nr); L.fuehrt = soll; L.holt = null;
          }
        } else {
          L.holt = null;
          var platz = ab ? [754.2, 296.7] : STAND_L;
          if (weit(L.x, L.z, platz[0], platz[1]) > 0.6) { if (!L.weg || !L.weg.length) { L.weg = route(L.x, L.z, ab ? 'gasse' : 'hof'); if (weit(L.x, L.z, L.weg[L.weg.length - 1][0], L.weg[L.weg.length - 1][1]) < 1) L.weg = [platz.slice()]; } geh(L, 1.6, dt); } else L.weg = null;
        }
      } else if (!nah) { L.weg = null; L.holt = null; L.x = ab ? 754.2 : STAND_L[0]; L.z = ab ? 296.7 : STAND_L[1]; }
      if (!L.tempo && weit(L.x, L.z, x, z) < 9) L.kurs += winkel(Math.atan2(x - L.x, z - L.z) - L.kurs) * Math.min(1, dt * 3);
      L.fig.setzePose(L.winkt > 0 ? 'winken' : 'steh');
    }
    if (L.winkt > 0) L.winkt -= dt;
    L.phase += L.tempo * dt * 4.2; L.fig.gehe(L.phase, Math.min(1, L.tempo / 3.5)); L.fig.bewege(dt);
    L.fig.wurzel.position.set(L.x, bodenY(L.x, L.z), L.z); L.fig.wurzel.rotation.y = L.kurs;
  }

  // ============================================================
  //  GRENZEN: Wände, Zäune, geschlossene Tore (r = Spielerin oder Pferd aus js/ausritt.js; Pferde haben kein „radius“)
  // ============================================================
  function raus(o, r, rad) {
    var nx = Math.max(r[0], Math.min(r[2], o.x)), nz = Math.max(r[1], Math.min(r[3], o.z)), dx = o.x - nx, dz = o.z - nz, d = Math.hypot(dx, dz);
    if (d >= rad) return;
    if (d > 1e-4) { o.x = nx + dx / d * rad; o.z = nz + dz / d * rad; return; }
    var a = o.x - r[0], b = r[2] - o.x, c = o.z - r[1], e = r[3] - o.z, m = Math.min(a, b, c, e);       // mitten drin: zur nächsten Seite hinaus
    if (m === a) o.x = r[0] - rad; else if (m === b) o.x = r[2] + rad; else if (m === c) o.z = r[1] - rad; else o.z = r[3] + rad;
  }
  function grenze(r, rad) {
    var W = aktiv; if (!W || r.x < ZAUN.x0 - 3 || r.x > ZAUN.x1 + 3 || r.z < 232 || r.z > ZAUN.z1 + 3) return;
    var fuss = !!r.radius, PF = ctx.pferd(), mit = PF.fuehrt || PF.reitet, i;
    for (i = 0; i < W.waende.length; i++) raus(r, W.waende[i], rad);
    W.tore.forEach(function (T, n) { if (T.auf < 0.35 || (!fuss && (n < 3 || !mit))) raus(r, T.r, rad); });      // mit dem eigenen Pferd darf man auf den Reitplatz und die Gästekoppel, nicht zu den Hengsten
    if (W.gespann) { raus(r, W.gespann.r, rad); }
    if (fuss) W.hengste.forEach(function (H) {
      if (H.ort === 'geritten' || H.ort === 'hand') return;
      var dx = r.x - H.x, dz = r.z - H.z, d = Math.hypot(dx, dz); if (d < 0.75 && d > 0.001) { r.x = H.x + dx / d * 0.75; r.z = H.z + dz / d * 0.75; }
    });
    if (fuss && hand && r.z < ZAUN.z0 + 2.4) { r.z = ZAUN.z0 + 2.4; ctx.tipp('🐴 ' + hand.def.name + ' muss im Gestüt bleiben. Stell ihn erst auf seine Koppel oder in seine Box.', 5); }
  }

  // ============================================================
  //  SPIELEN: Was die Spielerin im Gestüt tut (ctx kommt aus js/ausritt.js)
  // ============================================================
  var ctx = null, aktiv = null, sp = null;          // sp = die Spielerin { x, z, kurs, … }
  var hand = null, spur = [], gefuehrt = 0;         // der Hengst am Strick, die Spur, auf der er hinterherläuft, und wie weit man schon ging
  var ritt = null, longe = null, pflegt = null, job = null, kamFest = null, trag = null, begruesst = false, spaet = false, hinweis = null, gespann = null;

  function start(c) {
    ctx = c; aktiv = c.landG.userData.hengsthof; sp = c.I;
    beende(); hand = null; job = null; begruesst = false; spaet = false; hinweis = null; gespann = null; stelleGespann(null);
    aktiv.hengste.forEach(function (H) { (abends() ? inBox : aufKoppel)(H); H.tier.setzeSchmutz(daten().st[H.def.id].schmutz); H.st = daten().st[H.def.id]; });
    aktiv.war = false; aktiv.strick.weg();
    aktiv.boxen.forEach(function (b) { b.aepfel.forEach(function (a) { b.front.parent.remove(a.g); }); b.aepfel = []; b.stroh.setze(1); });
    if (aktiv.gaeste) aktiv.gaeste.forEach(function (f) { f.fig.wurzel.visible = false; });
  }
  function ende() {                                 // die Welt „Ausritt“ wird verlassen
    if (!ctx) return;
    beende(); if (hand) { (abends() ? inBox : aufKoppel)(hand); hand = null; }
    traegt(null); aktiv.strick.weg(); job = null; stelleGespann(null); gespann = null; FAHRT.zeigeHofGespann(true); sp = null; ctx = null; aktiv = null;
  }
  // Reiten, Longieren oder Putzen beenden. Gibt true, wenn es etwas zu beenden gab (für die Zurück-Taste)
  function beende() {
    if (pflegt) { PFLEGE.ende(); return true; }
    if (ritt) { absteigen(); return true; }
    if (longe) { longeEnde(false); return true; }
    return false;
  }
  // Der Boden im Stall und auf den Sandwegen liegt ein paar Zentimeter höher als die Wiese: So versinken keine Füße
  function bodenY(x, z) {
    if (drin(STALLR, x, z)) return z < CZ - 1.6 && x < 762 || z > CZ + 1.6 && x < 762 ? 0.09 : Math.abs(z - CZ) > 1.6 ? 0.07 : 0.045;
    return drin([757, 236.5, 783.5, 288.6], x, z) || drin([735, 238, 776, 288.8], x, z) || drin([740.6, 288, 750, 299], x, z) || drin([770, 285, 776, 300], x, z) ? 0.03 : 0;
  }
  function besetzt() { return !!(ritt || longe || pflegt); }
  function hier() { if (!ctx) return false; var o = ctx.ort(); return drin([ZAUN.x0, ZAUN.z0, ZAUN.x1, ZAUN.z1], o[0], o[1]); }
  function zwei(text, tun) { return { text: text, tun: tun }; }

  // Jedes Bild zu Fuß. Gibt { aktion, zweit: [], fest } zurück; fest = nichts anderes anbieten
  function fuss(dt, I) {
    sp = I;
    var out = { aktion: null, zweit: [] }; hinweis = null;
    if (!hier()) { if (hand) lasse(hand); if (job && job.art === 'gaeste') { job = null; aktiv.gaeste.forEach(function (f) { f.fig.wurzel.visible = false; }); } return out; }
    var W = aktiv, x = I.x, z = I.z, L = W.L, H, i;
    if (!begruesst) { begruesst = true; L.winkt = 2.5; ctx.tipp('🐴 Willkommen im ' + LAND.GESTUET.name + '! ' + (abends() ? LEITERIN + ' bringt die Hengste gerade in den Stall.' : LEITERIN + ' steht auf dem Hofplatz. Sie hat immer etwas zu tun für dich.'), 6); }
    if (hand) handSchritt(dt, I);
    if (!spaet && STAND.daten.stunde >= FEIERABEND - 0.1) { spaet = true; ctx.tipp('🌙 Es wird dunkel. ' + LEITERIN + ' macht Feierabend. Zeit, nach Hause zu gehen!', 7); }
    if (job) jobSchritt(dt, I, out);
    if (I.rad) return out;
    var amL = L.fig.wurzel.visible && !L.fuehrt && weit(x, z, L.x, L.z) < 2.4;
    if (hand) {
      H = hand; var n = H.nr, name = H.def.name;
      if (PAPA.wunsch() === H.def.id && gespann && !gespann.opt.pferd) {
        if (weit(x, z, WAGEN[0], WAGEN[1] - 7) < 3.4) { out.aktion = zwei('🚚 ' + name + ' einladen und heimfahren', nimmPapaMit); return out; }
        hinweis = '💙 Führ ' + name + ' zum Anhänger auf dem Hofplatz und lade ihn hinten ein.';
      }
      if (drin(KOPPEL[n], x, z, 0) && drin(KOPPEL[n], H.x, H.z, 0)) out.aktion = zwei('🌿 ' + name + ' auf der Koppel lassen', function () { lasse(H); });
      else if (drin([BOXX[n] - 2, 289.4, BOXX[n] + 2, 294.6], x, z)) out.aktion = zwei('🏠 ' + name + ' in die Box stellen', function () { inBox(H); lasse(H); });
      else if (drin(PLATZ, x, z) && drin(PLATZ, H.x, H.z)) {
        if (vertrauen(H.def.id) >= REITEN_AB) { out.aktion = zwei('🐎 Auf ' + name + ' steigen', aufsteigen); out.zweit.push(zwei('⭕ Longieren', longeStart)); }
        else { out.aktion = zwei('⭕ ' + name + ' longieren', longeStart); hinweis = 'Reiten darfst du ' + name + ' erst, wenn er dir vertraut (' + herzen(H.def.id) + '). Putzen, führen, longieren und Möhren helfen.'; }
      } else if (amL) out.aktion = zwei('💬 Mit ' + LEITERIN + ' reden', rede);
      else {
        for (i = 0; i < 3; i++) if (i !== n && drin(KOPPEL[i], x, z)) hinweis = 'Hier wohnt ' + FAHRT.HENGSTE[i].name + '. Zwei Hengste auf einer Koppel würden sich streiten.';
        if (!hinweis) hinweis = '🐴 ' + name + ' geht am Strick mit: zum Reitplatz, auf seine Koppel oder in seine Box im Stall.';
      }
      if (!drin(STALLR, x, z, 1)) out.zweit.push(zwei('🧽 Putzen', function () { putze(H); }));
      out.zweit.push(zwei('🥕 Möhre', function () { moehre(H); }));
      return out;
    }
    if (out.aktion || out.fest) return out;
    if (amL) { out.aktion = zwei('💬 Mit ' + LEITERIN + ' reden', rede); return out; }
    // ein Hengst ganz nah? (auf seiner Koppel oder in seiner Box)
    for (i = 0; i < 3; i++) {
      H = W.hengste[i];
      var bei = weit(x, z, H.x, H.z), innen = H.ort === 'koppel' ? drin(KOPPEL[i], x, z) : H.ort === 'box' ? z < 294.7 && z > 289 && Math.abs(x - BOXX[i]) < 2 : false;
      if (innen && bei < 6 && H.ort === 'koppel') { H.halt = 0.6; H.ziel = null; H.warte = 2; H.kurs += winkel(Math.atan2(x - H.x, z - H.z) - H.kurs) * Math.min(1, dt * (bei > 2 ? 1.2 : 0)); }
      if (innen && bei < 2.9) { nahBei(H, out); return out; }
    }
    if (gespann && weit(x, z, WAGEN[0], WAGEN[1] - 7) < 3.4) { out.aktion = zwei('🚚 ' + (gespann.opt.pferd ? esc(gespann.opt.pferd.name) + ' einladen und heimfahren' : 'Heimfahren'), heimfahren); return out; }
    var M = ctx.pferd();
    if (M.da && !M.fuehrt && drin(GAST, M.x, M.z) && weit(x, z, M.x, M.z) < 9 && drin(GAST, x, z, 2)) { out.zweit.push(zwei('🐴 ' + M.name + ' holen', function () { ctx.fuehre(true); })); return out; }
    // vor dem Koppeltor: Man kann einfach hinein
    for (i = 0; i < 3; i++) if (W.hengste[i].ort === 'koppel' && drin(KOPPEL[i], x, z, 3)) { H = W.hengste[i]; out.aktion = zwei('🔎 ' + H.def.name + ' ansehen', function () { ansehen(H); }); if (!drin(KOPPEL[i], x, z)) hinweis = 'Geh durch das Tor zu ' + H.def.name + ' hinein. Langsam, und nicht von hinten!'; return out; }
    if (!hinweis && gespann && drin([755, 238, 785, 290], x, z) && !daten().hollmann) hinweis = LEITERIN + ' wartet auf dem Hofplatz. Geh zu ihr und sag Hallo!';
    return out;
  }
  function nahBei(H, out) {
    out.aktion = zwei('🐴 ' + H.def.name + ' führen', function () { nimm(H); });
    out.zweit.push(zwei('🧽 Putzen', function () { putze(H); }), zwei('🥕 Möhre', function () { moehre(H); }), zwei('🔎 Ansehen', function () { ansehen(H); }));
    hinweis = H.def.name + ' ' + herzen(H.def.id) + (vertrauen(H.def.id) >= REITEN_AB ? ' Er vertraut dir. Führ ihn zum Reitplatz, dort darfst du aufsteigen.' : ' Lernt euch kennen: putzen, führen, eine Möhre geben.');
  }
  function ansehen(H) {
    sp.kurs = Math.atan2(H.x - sp.x, H.z - sp.z);
    ctx.karte(FAHRT.hengstKarte(H.def) + '<div class="details">Vertrauen: ' + herzen(H.def.id) + '</div>', [{ text: 'Schön!', aktion: ctx.zu }]);
  }
  function moehre(H) {
    sp.kurs = Math.atan2(H.x - sp.x, H.z - sp.z); ctx.pose('streicheln', 1.4);
    SOUND.spiel('apfel', 0.6); if (H.ort === 'koppel') H.halt = 3;
    if (!mag(H, 'moehre')) KERN.meldung('🥕 ' + H.def.name + ' knabbert zufrieden. Eine Möhre am Tag reicht ihm.', 'gut');
  }

  // ---------- Führen: Der Hengst läuft genau auf der Spur hinterher, die man gegangen ist – so kommt er durch jede Tür ----------
  function nimm(H) {
    if (ctx.pferd().fuehrt) { KERN.meldung('Du führst schon ' + ctx.pferd().name + '. Lass dein Pferd erst grasen oder stell es auf die Gästekoppel.', 'knapp'); return; }
    hand = H; H.ort = 'hand'; H.weg = null; zaum(H, true); gefuehrt = 0; traegt(null);
    spur = [[H.x, H.z], [sp.x, sp.z]];
    KERN.ton(600, 0.08, 'triangle', 0.12); KERN.meldung('🐴 ' + H.def.name + ' kommt am Strick mit.', 'gut');
  }
  function lasse(H) {
    hand = null; aktiv.strick.weg();
    if (H.ort === 'hand') {
      if (drin(KOPPEL[H.nr], H.x, H.z)) { H.ort = 'koppel'; H.ziel = null; H.warte = 3; H.halt = 0; zaum(H, false); } else (abends() ? inBox : aufKoppel)(H);
    }
    KERN.ton(440, 0.08, 'triangle', 0.12); KERN.meldung(H.ort === 'box' ? '🏠 ' + H.def.name + ' steht in seiner Box.' : '🌿 ' + H.def.name + ' darf grasen.', 'gut');
    if (H.ort === 'koppel' && abends()) ctx.tipp('Abends holt ' + LEITERIN + ' die Hengste in den Stall. Du kannst ihr helfen und ' + H.def.name + ' selbst in seine Box führen.', 6);
  }
  function handSchritt(dt, I) {
    var H = hand, e = spur[spur.length - 1], d = weit(I.x, I.z, e[0], e[1]);
    if (d > 0.25) { spur.push([I.x, I.z]); gefuehrt += d; if (gefuehrt > 25) mag(H, 'fuehren'); }
    var ab = weit(I.x, I.z, H.x, H.z), v = ab > 2.1 ? Math.min(4.6, (ab - 2.0) * 3) : 0;
    H.tempo += (v - H.tempo) * Math.min(1, dt * 6);
    var s = H.tempo * dt;
    while (s > 0 && spur.length > 1) {
      var p = spur[0], dx = p[0] - H.x, dz = p[1] - H.z, l = Math.hypot(dx, dz);
      if (l < 0.12) { spur.shift(); continue; }
      var w = Math.min(s, l); H.x += dx / l * w; H.z += dz / l * w; s -= w;
      H.kurs += winkel(Math.atan2(dx, dz) - H.kurs) * Math.min(1, dt * 5);
    }
    if (ab > 12) { H.x = I.x - Math.sin(I.kurs) * 2; H.z = I.z - Math.cos(I.kurs) * 2; spur = [[I.x, I.z]]; }
    aktiv.strick.zeige(I.x + Math.sin(I.kurs + 0.9) * -0.25, -0.25, I.z + Math.cos(I.kurs + 0.9) * -0.25, 0.05, H.tier, true);
  }

  // ---------- Putzen (js/pflege.js, derselbe Ablauf wie am Putzplatz auf dem Hof) ----------
  function putze(H) {
    var vorher = H.ort, inB = H.ort === 'box', b = inB ? aktiv.boxen[H.nr] : null;
    if (vorher === 'hand') { H.ort = 'platz'; aktiv.strick.weg(); }
    H.tempo = 0; H.halt = 99; H.kurs = inB ? H.kurs : Math.PI / 2; if (inB) { H.kurs = Math.PI / 2; H.z = BOXZ; }
    zaum(H, true); pflegt = H;
    var platz = inB ? { xc: BOXX[H.nr], v: -1, zVorn: 294.5, zHinten: 289.5, mist: [], front: b.front } : { xc: H.x, v: -1, zVorn: H.z + 3.4, zHinten: H.z - 1.4, mist: [] };
    platz.aussen = true;
    platz.fertig = function () {
      pflegt = null; kamFest = null; H.halt = 0; H.ort = vorher;
      if (vorher === 'hand') { spur = [[sp.x, sp.z]]; } else zaum(H, false);
      if (inB) { H.kurs = 0; H.z = BOXZ - 0.2; }
      if (H.st.schmutz < 0.1) mag(H, 'putzen'); else KERN.meldung(H.def.name + ' ist noch nicht ganz sauber.', 'knapp');
      ctx.frei();
    };
    PFLEGE.start(PH, H, platz);
  }
  var PH = {      // das, was js/pflege.js sonst vom Hof bekommt
    get szene() { return ctx.szene; }, get kamera() { return ctx.kamera; }, get bodenY() { return aktiv.y + (pflegt ? bodenY(pflegt.x, pflegt.z) : 0); },
    setzeModus: function (m) { ctx.putzt(m === 'pflege'); }, spielerin: function () { return { get x() { return sp.x; }, set x(v) { sp.x = v; }, get z() { return sp.z; }, set z(v) { sp.z = v; }, get kurs() { return sp.kurs; }, set kurs(v) { sp.kurs = v; }, get tempo() { return sp.tempo; }, set tempo(v) { sp.tempo = v; }, get phase() { return sp.phase; }, set phase(v) { sp.phase = v; }, figur: ctx.ich }; },
    setzeKamera: function (k) { kamFest = k; }, zeigeWerkzeug: function (l) { WELTEN.hof.zeigeWerkzeug(l); }, setzeHinweis: function (t) { hinweis = t; ctx.hinweis(t); },
    zeigeZustand: function () {}, zeigeSchmuck: function () {}, nimm: function () {}, ohneSchmuck: true
  };

  // ---------- Reiten auf dem Reitplatz ----------
  function platzGrenze(R) { var a = PLATZ, m = 0.9; R.x = Math.max(a[0] + m, Math.min(a[2] - m, R.x)); R.z = Math.max(a[1] + m, Math.min(a[3] - m, R.z)); }
  function aufsteigen() {
    var H = hand; hand = null; aktiv.strick.weg();
    H.ort = 'geritten'; H.tier.setzeSattel(true, '#2e6b4f'); H.tier.setzeZaum(true, true); H.tier.setzeKopfTief(0);
    if (!H.R) H.R = REITEN.neu(H.tier, { herde: true, grenze: platzGrenze, hoehe: function () { return 0.03; } });
    H.R.setze(H.x, H.z, H.kurs); ctx.ich.setzeHelm(true); ctx.setzAuf(ctx.ich, H.tier);
    ritt = { H: H, gang: 1, tor: 0, n: 0 }; sp.tempo = 0;
    KERN.ton(660, 0.1, 'triangle', 0.14); ctx.tipp('🐎 Reite durch die bunten Kegel, immer dorthin, wo der rosa Pfeil steht. Im Trab macht es mehr Spaß!', 6);
  }
  function absteigen() {
    var H = ritt.H, R = H.R; ritt = null; aktiv.pfeil.visible = false;
    ctx.setzAb(ctx.ich, sp, R); ctx.ich.huefte.position.y = 0; ctx.ich.setzeHelm(ctx.pferd().da);
    H.x = R.x; H.z = R.z; H.kurs = R.kurs; H.tempo = 0; H.tier.koerper.rotation.set(0, 0, 0); H.tier.koerper.position.y = 0; H.tier.setzeSattel(false); H.tier.setzeZaum(true, false);
    var m = 0.5; sp.x = Math.max(PLATZ[0] + m, Math.min(PLATZ[2] - m, sp.x)); sp.z = Math.max(PLATZ[1] + m, Math.min(PLATZ[3] - m, sp.z)); sp.tempo = 0;
    H.ort = 'hand'; hand = H; spur = [[sp.x, sp.z]];
  }
  function reitSchritt(dt, ex, ez, st, zeit) {
    var H = ritt.H, R = H.R, lenk = 0;
    if (st > 0.05) { lenk = Math.max(-1, Math.min(1, winkel(Math.atan2(ex, ez) - R.kurs) * 2)); if (R.tempo < 1.5) R.kurs += lenk * 1.6 * dt * (1 - R.tempo / 1.5); }
    R.wunsch = st * TEMPO[ritt.gang]; R.festerGang = R.tempo < 2.4 ? 'schritt' : R.tempo < 5 ? 'trab' : 'galopp';
    R.schritt(dt, lenk, zeit);
    H.x = R.x; H.z = R.z; H.kurs = R.kurs; H.tempo = R.tempo; sp.x = R.x; sp.z = R.z; sp.kurs = R.kurs; sp.tempo = R.tempo;
    ctx.ich.huefte.position.y = R.gang === 'trab' ? Math.abs(Math.sin(R.phase)) * 0.06 : 0;
    var K = aktiv.kegel[ritt.tor], pf = aktiv.pfeil; pf.visible = true; pf.position.set(K.x, 2.6 + Math.sin(zeit * 5) * 0.2, K.z); pf.rotation.y = zeit * 2;
    if (weit(R.x, R.z, K.x, K.z) < 1.3) {
      ritt.n++; ritt.tor = (ritt.tor + 1) % 4; KERN.ton(660 + ritt.n * 40, 0.1, 'triangle', 0.14);
      if (ritt.n === 8) { var g = daten(); mag(H, 'ritt'); if (!g.heute.ritt) { g.heute.ritt = true; ctx.lohn(4, '🐎 Acht Kegeltore auf ' + H.def.name + '!'); } else KERN.meldung('🐎 Acht Kegeltore! Prima geritten.', 'perfekt'); ritt.n = 0; }
    }
    var out = { aktion: null, zweit: [zwei('🥾 Absteigen', absteigen)] };
    if (ritt.gang < 3) out.zweit.push(zwei('⏫ ' + GANG[ritt.gang + 1], function () { ritt.gang++; KERN.meldung(GANG[ritt.gang], 'gut'); }));
    if (ritt.gang > 1) out.zweit.push(zwei('⏬ ' + GANG[ritt.gang - 1], function () { ritt.gang--; KERN.meldung(GANG[ritt.gang], 'gut'); }));
    return out;
  }

  // ---------- Longieren: Sag dem Hengst, welche Gangart er laufen soll ----------
  var KREIS = 5.4;
  function longeStart() {
    var H = hand; hand = null; H.ort = 'longe'; H.w = Math.atan2(H.x - MITTE[0], H.z - MITTE[1]); H.stufe = 1; H.tempo = 0;
    sp.x = MITTE[0]; sp.z = MITTE[1]; sp.tempo = 0;
    longe = { H: H, n: 0, soll: 1, halten: 0, zeit: 0, fertig: false }; ctx.ich.setzePose('longe');
    ctx.tipp('⭕ ' + H.def.name + ' läuft an der langen Leine um dich herum. Oben steht, welche Gangart dran ist. Mit den Knöpfen sagst du sie ihm.', 7);
  }
  function longeSchritt(dt) {
    var H = longe.H; longe.zeit += dt;
    H.tempo += (TEMPO[H.stufe] * 0.9 - H.tempo) * Math.min(1, dt * 1.6);
    H.w += H.tempo * dt / KREIS;
    var zx = MITTE[0] + Math.sin(H.w) * KREIS, zz = MITTE[1] + Math.cos(H.w) * KREIS, k = Math.min(1, longe.zeit * 0.8);
    H.x += (zx - H.x) * k; H.z += (zz - H.z) * k; H.kurs = H.w + Math.PI / 2;
    sp.kurs = H.w; var f = ctx.ich; f.setzePose('longe'); f.gehe(0, 0); f.bewege(dt); f.wurzel.position.set(sp.x, aktiv.y + 0.03, sp.z); f.wurzel.rotation.y = sp.kurs;
    aktiv.strick.zeige(sp.x + Math.sin(sp.kurs) * 0.4, -0.1, sp.z + Math.cos(sp.kurs) * 0.4, 0.05, H.tier, true);
    if (H.stufe === longe.soll) longe.halten += dt; else longe.halten = Math.max(0, longe.halten - dt * 0.5);
    if (longe.halten > 4 && !longe.fertig) {
      longe.n++; longe.halten = 0; KERN.ton(700 + longe.n * 60, 0.12, 'triangle', 0.14);
      if (longe.n >= 6) { longe.fertig = true; KERN.klang('gut'); KERN.meldung('⭕ Sehr schön longiert!', 'perfekt'); mag(H, 'longe'); if (job && job.art === 'longe') jobFertig(); }
      else { var alt = longe.soll; while (longe.soll === alt) longe.soll = 1 + Math.floor(Math.random() * 3); KERN.meldung('Jetzt: ' + GANG[longe.soll] + '!', 'gut'); }
    }
    hinweis = longe.fertig ? 'Geschafft! Du kannst weiter longieren oder aufhören.' : 'Jetzt ist ' + GANG[longe.soll] + ' dran. ' + H.def.name + ' läuft gerade: ' + GANG[H.stufe] + '.';
    var out = { aktion: zwei('✔️ Aufhören', function () { longeEnde(true); }), zweit: [] };
    if (H.stufe < 3) out.zweit.push(zwei('⏫ ' + GANG[H.stufe + 1], function () { H.stufe++; KERN.ton(520, 0.08, 'triangle', 0.12); }));
    if (H.stufe > 1) out.zweit.push(zwei('⏬ ' + GANG[H.stufe - 1], function () { H.stufe--; KERN.ton(400, 0.08, 'triangle', 0.12); }));
    return out;
  }
  function longeEnde() {
    var H = longe.H; longe = null; H.ort = 'hand'; H.tempo = 0; hand = H; ctx.ich.setzePose('steh');
    spur = [[sp.x, sp.z]];
  }

  // Beim Reiten, Longieren und Putzen übernimmt das Gestüt die Spielerin ganz (gerufen statt des normalen Laufens)
  function spiel(dt, ex, ez, st, zeit) {
    if (pflegt) {
      PFLEGE.schritt(dt, zeit);
      if (pflegt) { pflegt.tier.wurzel.rotation.y = pflegt.kurs; }
      return { aktion: null, zweit: [] };
    }
    if (ritt) return reitSchritt(dt, ex, ez, st, zeit);
    return longeSchritt(dt);
  }

  // ============================================================
  //  JOB BEI FRAU HOLLMANN
  // ============================================================
  var JOBS = {
    fuettern: { bild: '🌾', name: 'Hengste füttern', text: 'Hol Heu vom Heulager im Westen und bring jedem Hengst eine Portion.' },
    misten: { bild: '🧹', name: 'Boxen misten', text: 'Sammle in den drei Boxen die Pferdeäpfel ein, bring sie zum Misthaufen und streu frisches Stroh ein.' },
    longe: { bild: '⭕', name: 'Hengst longieren', text: 'Hol einen Hengst von der Koppel, führ ihn auf den Reitplatz und lass ihn an der Longe laufen.' },
    gaeste: { bild: '👨‍👩‍👧', name: 'Gäste herumführen', text: 'Eine Familie wartet am Torbogen. Zeig ihr Koppeln, Reitplatz, Stall und Gästekoppel.' }
  };
  function heute() {            // drei von vier Aufgaben, jeden Tag andere. Die Gäste kommen nur am Tag.
    var alle = Object.keys(JOBS), n = daten().heute.tag % 4; alle.splice((n + 1) % 4, 1);
    return alle;
  }
  function jobStart(art) {
    ctx.zu(); traegt(null); job = { art: art, n: 0, da: {} };
    var W = aktiv;
    if (art === 'fuettern') W.hengste.forEach(function (H) { if (H.ort === 'fort') { job.da[H.nr] = true; job.n++; } });
    if (art === 'misten') W.boxen.slice(0, 3).forEach(function (b, i) {
      b.stroh.setze(0.35);
      for (var k = 0; k < 2; k++) { var h = b.front.parent, lx = b.xc - CX + (k ? 0.95 : -0.9), lz = b.zc - CZ + (k ? 0.7 : -0.6), a = STREU.pferdeapfel(h, lx, lz, i * 2 + k); b.aepfel.push({ g: a.g || a, x: CX + lx, z: CZ + lz }); }
    });
    if (art === 'gaeste') { baueGaeste(W); W.gaeste.forEach(function (f, i) { f.x = 758.4 + i * 1.5; f.z = 239.6; f.kurs = 0; f.fig.wurzel.visible = true; }); job.spur = []; }
    KERN.klang('gut'); ctx.tipp(JOBS[art].bild + ' ' + JOBS[art].text, 7);
  }
  function jobFertig() {
    var g = daten(), art = job.art; job = null; traegt(null);
    g.heute.job[art] = true; TERMINE.erlebt('gestuet');
    ctx.lohn(LOHN, JOBS[art].bild + ' ' + JOBS[art].name + ': fertig!');
    if (!g.heute.bonus && heute().every(function (a) { return g.heute.job[a]; })) { g.heute.bonus = true; setTimeout(function () { if (ctx) ctx.lohn(BONUS, '🌟 Alle Aufgaben im Gestüt geschafft!'); }, 1800); }
  }
  // Etwas vor sich hertragen (Heu oder Mist)
  function traegt(was) {
    if (trag) { trag.g.parent.remove(trag.g); trag = null; }
    if (!was) return;
    var K = FORMEN.Kleber(), z = FORMEN.zufall(5);
    if (was === 'heu' || was === 'stroh') { K.farbe(was === 'heu' ? 0xb9b45c : 0xe6d27c).knubbel(0.26, 0, 0, 0, 0.35, 1, 0.8, 3); for (var i = 0; i < 26; i++) { var w = z() * 6.28, h = z() * 0.3 - 0.15; K.farbe(i % 2 ? 0xe6d27c : 0xc4ae55).stab([Math.cos(w) * 0.2, h, Math.sin(w) * 0.16], [Math.cos(w) * 0.36, h + 0.06, Math.sin(w) * 0.26], 0.007, 3); } }
    else K.farbe(0x4a8a5a).walze(0.17, 0.22, 0.3, 0, -0.18, 0, 14).farbe(0x5a4a2a).knubbel(0.17, 0, 0.12, 0, 0.3, 1, 0.8, 2);
    var g = K.netz(); g.position.set(0, 0.92, 0.4); ctx.ich.wurzel.add(g); trag = { g: g, was: was };
  }
  function jobSchritt(dt, I, out) {
    var x = I.x, z = I.z, W = aktiv, i;
    if (job.art === 'fuettern') {
      if (!trag) { hinweis = '🌾 Hol Heu: Das Lager ist im Westen hinter den Koppeln (' + job.n + ' von 3 gefüttert).'; if (weit(x, z, HEU[0], HEU[1]) < 3.6) out.aktion = zwei('🌾 Heu nehmen', function () { traegt('heu'); KERN.ton(420, 0.08, 'triangle', 0.12); }); return; }
      var offen = W.hengste.filter(function (H) { return !job.da[H.nr]; });
      hinweis = 'Bring das Heu zu ' + offen.map(function (H) { return H.def.name; }).join(', ') + '. ' + (offen[0].ort === 'box' ? 'Die Hengste stehen im Stall.' : 'Geh dazu ans Koppeltor.');
      offen.forEach(function (H) {
        var nah = H.ort === 'box' ? weit(x, z, BOXX[H.nr], 295.4) < 1.5 || (z < 294.7 && z > 289 && Math.abs(x - BOXX[H.nr]) < 2) : H.ort === 'hand' ? false : drin(KOPPEL[H.nr], x, z, 1.9);
        if (nah) out.aktion = zwei('🌾 ' + H.def.name + ' füttern', function () {
          var bx = H.ort === 'box' ? BOXX[H.nr] + 1.2 : Math.min(KOPPEL[H.nr][2] - 1.6, x - 1.2), bz = H.ort === 'box' ? 290.4 : Math.max(KOPPEL[H.nr][1] + 1.6, Math.min(KOPPEL[H.nr][3] - 1.6, z));
          for (var k = 0; k < 4; k++) haufen(STREU.buendel(W.nah, bx + (k % 2) * 0.3, bz + (k > 1 ? 0.3 : 0), 0.05));
          if (H.ort === 'koppel') { H.ziel = [bx - 0.9, bz]; H.warte = 0; H.halt = 0; }
          traegt(null); job.da[H.nr] = true; job.n++; mag(H, 'box'); SOUND.spiel('brummeln', 0.5);
          if (job.n >= 3) jobFertig();
        });
      });
    } else if (job.art === 'misten') {
      var rest = 0; W.boxen.forEach(function (b) { rest += b.aepfel.length; });
      if (!job.voll) {
        hinweis = '🧹 Im Hengststall liegen noch ' + rest + ' Haufen. Geh in die Boxen von ' + FAHRT.HENGSTE.map(function (h) { return h.name; }).join(', ') + '.';
        W.boxen.forEach(function (b) { b.aepfel.forEach(function (a) { if (!out.aktion && weit(x, z, a.x, a.z) < 1.3) out.aktion = zwei('🧹 Aufsammeln', function () {
          ctx.pose('schaufeln', 0.9); a.g.parent.remove(a.g); b.aepfel.splice(b.aepfel.indexOf(a), 1); KERN.ton(200, 0.1, 'square', 0.05);
          if (rest <= 1) { job.voll = 1; setTimeout(function () { if (job && job.art === 'misten') traegt('mist'); }, 900); }
        }); }); });
      } else if (job.voll === 1) {
        hinweis = '🧹 Der Eimer ist voll. Bring ihn zum Misthaufen, westlich vom Stall.';
        if (weit(x, z, MIST[0], MIST[1]) < 5.6) out.aktion = zwei('🪣 Ausleeren', function () { traegt('stroh'); job.voll = 2; KERN.ton(180, 0.15, 'square', 0.06); KERN.meldung('Jetzt noch frisches Stroh in die Boxen!', 'gut'); });
      } else {
        hinweis = '🌾 Streu in den drei Boxen frisches Stroh ein (' + job.n + ' von 3).';
        W.boxen.slice(0, 3).forEach(function (b, k) { if (!job.da[k] && z < 294.7 && z > 289 && Math.abs(x - b.xc) < 2) out.aktion = zwei('🌾 Einstreuen', function () { b.stroh.setze(1); job.da[k] = true; job.n++; ctx.pose('schaufeln', 0.8); KERN.ton(300, 0.12, 'triangle', 0.08); mag(W.hengste[k], 'box'); if (job && job.n >= 3) jobFertig(); }); });
      }
    } else if (job.art === 'longe') { if (!hand) hinweis = '⭕ Hol einen Hengst ' + (abends() ? 'aus seiner Box' : 'von der Koppel') + ' und führ ihn auf den Reitplatz.'; }
    else if (job.art === 'gaeste') gaesteSchritt(dt, I, out);
  }
  var heuList = [];
  function haufen(h) { heuList.push(h); while (heuList.length > 16) { var a = heuList.shift(); (a.g || a).parent.remove(a.g || a); } }

  // ---------- Gäste: eine Familie läuft hinter einem her ----------
  var FAMILIE = [{ jacke: '#c0563b', hose: '#3a4a6a', stiefel: '#4a3020', haare: '#5a3a1e', art: 'frau', frisur: 'zopf' }, { jacke: '#3f7f9a', hose: '#5a4a3a', stiefel: '#2a1c12', haare: '#3a2a1c', art: 'mann', frisur: 'kurz' }, { jacke: '#f0b030', hose: '#4a6fb0', stiefel: '#c0392b', haare: '#c98a3a', frisur: 'zopf' }];
  var STATIONEN = [
    { x: 737, z: 253.5, name: 'Koppeln', wo: 'zu den Koppeln im Westen', text: 'Das sind unsere drei Hengste! Jeder hat seine eigene Koppel, sonst gibt es Streit.' },
    { x: 746.5, z: 279.5, name: 'Reitplatz', wo: 'zum Reitplatz', text: 'Hier werden die Hengste longiert und geritten. Der Sand ist weich, das schont ihre Beine.' },
    { x: 762, z: 296, name: 'Hengststall', wo: 'in die Stallgasse', text: 'Abends schlafen die Hengste hier in ihren Boxen. Manche Pferde dösen sogar im Stehen!' },
    { x: 784.6, z: 260, name: 'Gästekoppel', wo: 'zur Gästekoppel im Osten', text: 'Und hier ruhen sich Pferde aus, die uns besuchen. Zum Beispiel, wenn eine Stute ein Fohlen bekommen soll.' }];
  function baueGaeste(W) {
    if (W.gaeste) return;
    W.gaeste = FAMILIE.map(function (o, i) { var f = baueFigur(o, { helm: false }); f.setzeHoehe(0.8, true); if (i === 2) f.wurzel.scale.setScalar(0.78); W.g.add(f.wurzel); return { fig: f, x: 0, z: 0, kurs: 0, phase: i }; });
  }
  function gaesteSchritt(dt, I, out) {
    var F = aktiv.gaeste, s = job.spur, e = s[s.length - 1];
    if (!job.los) { hinweis = '👨‍👩‍👧 Die Gäste warten vorn am Torbogen. Geh zu ihnen.'; if (weit(I.x, I.z, F[1].x, F[1].z) < 3.2) out.aktion = zwei('👋 Gäste begrüßen', function () { job.los = true; job.spur = [[F[1].x, F[1].z], [I.x, I.z]]; ctx.pose('winken', 1.4); ctx.tipp('„Hallo! Wir sind Familie Berger. Zeigst du uns das Gestüt?“', 5); }); }
    else {
      if (!e || weit(e[0], e[1], I.x, I.z) > 0.3) s.push([I.x, I.z]); if (s.length > 60) s.shift();
      var S0 = STATIONEN[job.n];
      hinweis = '👨‍👩‍👧 Führ die Gäste ' + S0.wo + ' (' + (job.n + 1) + ' von 4).';
      if (weit(I.x, I.z, S0.x, S0.z) < 3.2) out.aktion = zwei('💬 ' + S0.name + ' erklären', function () {
        ctx.pose('winken', 1.6); ctx.tipp('Du: „' + S0.text + '“', 7); job.n++; KERN.ton(600 + job.n * 60, 0.1, 'triangle', 0.12);
        if (job.n >= 4) { F.forEach(function (f) { f.fig.setzePose('jubel'); }); setTimeout(function () { F.forEach(function (f) { f.fig.wurzel.visible = false; }); }, 9000); jobFertig(); }
      });
    }
    F.forEach(function (f, i) {
      var ziel = null, v = 0;
      if (job && job.los) { var nr = s.length - 1 - (4 + i * 4); ziel = s[Math.max(0, nr)]; }
      if (ziel) { var dx = ziel[0] - f.x, dz = ziel[1] - f.z, d = Math.hypot(dx, dz); if (d > 0.5) { v = Math.min(4.6, 1 + d * 1.6); f.kurs += winkel(Math.atan2(dx, dz) - f.kurs) * Math.min(1, dt * 7); f.x += dx / d * v * dt; f.z += dz / d * v * dt; } }
      if (v === 0) f.kurs += winkel(Math.atan2(I.x - f.x, I.z - f.z) - f.kurs) * Math.min(1, dt * 3);
      f.phase += v * dt * 4.2; f.fig.gehe(f.phase, Math.min(1, v / 3.5)); f.fig.bewege(dt); f.fig.wurzel.position.set(f.x, bodenY(f.x, f.z), f.z); f.fig.wurzel.rotation.y = f.kurs;
    });
  }

  // ============================================================
  //  REDEN MIT FRAU HOLLMANN (Sätze in REDEN.SAETZE.hollmann)
  // ============================================================
  var FRAGEN = [{ frage: 'Was ist ein Gestüt?', name: 'gestuet' }, { frage: 'Wer sind die drei Hengste?', name: 'hengste_nah' }, { frage: 'Kann es bei uns auch ein Fohlen geben?', name: 'fohlen' }];
  function satz(name) { var t = REDEN.SAETZE.hollmann[name]; REDEN.liesVor(t, name, 'hollmann'); return '<div class="klein">' + LEITERIN + '</div><div class="details" style="font-size:1.05em">„' + esc(t) + '“</div>'; }
  function tschuess() { REDEN.liesVor('', '', 'hollmann'); ctx.zu(); }
  function stute() { var p = gespann ? gespann.opt.pferd : ctx.pferd().da ? ctx.pferd() : null; return p && ZUCHT.imGestuet(p.id) ? p : null; }
  function rede() {
    var g = daten(), erst = !g.hollmann, ruhe = gespann ? gespann.ruhe : 1; g.hollmann = true; STAND.speichere();
    aktiv.L.winkt = 1.2;
    zeigeRede(!erst ? 'wieder' : ruhe >= 0.55 ? 'hallo_ruhig' : 'hallo_aufgeregt');
  }
  function zeigeRede(name) {
    var k = [{ text: '💼 Gibt es etwas zu tun?', aktion: zeigeJobs }], p = stute();
    if (p) k.unshift({ text: '🍼 Einen Hengst für ' + p.name + ' aussuchen', aktion: function () { waehleHengst(p); } });
    var PF = PAPA.darfMit();
    if (PF) k.unshift({ text: '💙 Darf ' + PF.hengst.name + ' ' + PF.name + ' besuchen?', aktion: function () { papaFrage(PF); } });
    FRAGEN.forEach(function (f) { k.push({ text: f.frage, klasse: 'zweit', aktion: function () { zeigeRede(f.name); } }); });
    k.push({ text: 'Tschüss!', klasse: 'zweit', aktion: tschuess });
    ctx.karte(satz(name), k);
  }
  function zeigeJobs() {
    var g = daten(), L = heute(), k = [];
    L.forEach(function (a) { var J = JOBS[a]; if (!g.heute.job[a] && !(a === 'gaeste' && abends())) k.push({ text: J.bild + ' ' + J.name, aktion: function () { REDEN.liesVor('', '', 'hollmann'); jobStart(a); } }); });
    var alles = L.every(function (a) { return g.heute.job[a]; });
    k.push({ text: alles ? 'Bis morgen!' : 'Später', klasse: 'zweit', aktion: tschuess });
    ctx.karte(satz(alles ? 'job_fertig' : 'job') + '<div class="details" style="text-align:left">' + L.map(function (a) { var J = JOBS[a]; return (g.heute.job[a] ? '✅ ' : '⬜ ') + '<b>' + J.name + '</b>' + (g.heute.job[a] ? '' : ' · ' + LOHN + ' 🪙<br><small>' + (a === 'gaeste' && abends() ? 'Gäste kommen erst morgen wieder.' : J.text) + '</small>'); }).join('<br>') + (alles ? '' : '<br><br>Alle drei geschafft: noch ' + BONUS + ' 🪙 dazu') + '</div>', k);
  }
  function sterne(n) { return '★★★★★'.slice(0, n) + '<span style="color:#d9cbb0">' + '★★★★★'.slice(n) + '</span>'; }
  function waehleHengst(p) {
    var HS = FAHRT.HENGSTE;
    ctx.karte(satz('hengst_wahl') + '<div class="details">' + HS.map(function (h) { return '<b>' + h.name + '</b> (' + h.farbe + '): Tempo ' + sterne(h.tempo) + ' · Springen ' + sterne(h.sprung) + ' · Ausdauer ' + sterne(h.ausdauer) + '<br><small>' + esc(h.erbe) + '</small>'; }).join('<br>') + '</div>',
      HS.map(function (h) { return { text: '🐴 ' + h.name, aktion: function () {
        ZUCHT.decke(h.id); KERN.klang('perfekt');
        ctx.karte(satz('hengst_gewaehlt') + '<h2>🍼 ' + h.name + ' und ' + esc(p.name) + '</h2><div class="details"><small>Auf dem Hof hängt ab jetzt ein Kalender in der Stallgasse. Dort steht, was du bis zur Geburt tun kannst.</small></div>', [{ text: 'Toll!', aktion: tschuess }]);
      } }; }).concat([{ text: 'Ich überlege noch', klasse: 'zweit', aktion: tschuess }]));
  }

  // ============================================================
  //  MIT DEM PFERDEWAGEN DA (js/fahrt.js): Das Gespann parkt auf dem Hofplatz
  // ============================================================
  function stelleGespann(G) {
    var W = aktiv; if (!W) return;
    if (G && !W.wagen) {
      W.wagen = new THREE.Group(); W.wagen.position.set(WAGEN[0], 0, WAGEN[1]); W.nah.add(W.wagen);
      MODELLE3D.setze('gelaendewagen', W.wagen, { vordreh: -Math.PI / 2, masse: [2.0, 2.2, 4.4], statt: [BAU.kasten(1.9, 1.6, 4.3, 0x2f5a3a, W.wagen, 0, 1.0, 0)] });
      var a = new THREE.Group(); a.position.set(0, 0, -4.55); W.wagen.add(a);
      MODELLE3D.setze('anhaenger', a, { vordreh: -Math.PI / 2, masse: [1.9, 2.5, 4.6], statt: [BAU.kasten(1.8, 2.1, 3.4, 0xe9e4d8, a, 0, 1.45, -0.5)] });
      BAU.kasten(1.56, 1.6, 0.07, 0x8a8f96, a, 0, 1.25, -2.33);
    }
    if (W.wagen) W.wagen.visible = !!G;
    W.gespann = G ? { r: [WAGEN[0] - 1.05, WAGEN[1] - 6.9, WAGEN[0] + 1.05, WAGEN[1] + 2.25] } : null;
  }
  // ausgestiegen: G = { opt (von js/fahrt.js), ruhe, heim(opt) }
  function mitWagen(G) {
    gespann = G; stelleGespann(G); FAHRT.zeigeHofGespann(false);
    if (G.opt.pferd) { ctx.stellePferd(GASTPLATZ[0], GASTPLATZ[1], -0.6); KERN.meldung(G.opt.pferd.name + ' darf sich auf der Gästekoppel ausruhen.', 'gut'); }
  }
  // Der Papa vom Fohlen darf für ein paar Tage mit (js/papa.js)
  function papaFrage(F) {
    var leer = gespann && !gespann.opt.pferd, h = F.hengst;
    if (leer) PAPA.wuensche(h.id);
    ctx.karte(satz(leer ? 'papa_ja' : 'papa_wagen') + '<h2>💙 ' + h.name + ' und ' + esc(F.name) + '</h2><div class="details">' + (leer ? 'Hol ' + h.name + ' ' + (abends() ? 'aus seiner Box' : 'von seiner Koppel') + ', führ ihn zum Anhänger und lade ihn ein. Er bleibt ' + PAPA.TAGE + ' Tage.' : gespann ? 'In deinem Anhänger fährt schon ' + esc(gespann.opt.pferd.name) + ' mit. Komm noch einmal <b>allein</b> mit dem Pferdewagen.' : 'Komm noch einmal mit dem Pferdewagen, und lass den Anhänger leer.') + '</div>', [{ text: leer ? 'Au ja!' : 'Mach ich!', aktion: tschuess }]);
  }
  function nimmPapaMit() {
    var h = hand.def, G = gespann, o = {}; for (var k in G.opt) o[k] = G.opt[k];
    var P = hand; hand = null; aktiv.strick.weg(); (abends() ? inBox : aufKoppel)(P);
    o.pferd = { id: h.id, name: h.name, fell: h.fell, ausruestung: {}, schmutz: 0 }; o.papa = h.id;
    G.heim(o);
  }
  function heimfahren() {
    if (hand) lasse(hand);
    var G = gespann; KERN.meldung(LEITERIN + ' hat den Wagen schon für dich gewendet.', 'gut');
    G.heim(G.opt);
  }

  // ---------- Anzeige und Uhr ----------
  function hud() {
    if (!hier()) return null;
    var H = hand || (ritt && ritt.H) || (longe && longe.H), g = daten(), L = heute(), t = '';
    t += longe ? REITEN.kachel('Gangart', GANG[longe.soll] + ' ' + REITEN.messer(longe.halten / 4)) + REITEN.kachel('Geschafft', longe.n + ' / 6') : ritt ? REITEN.kachel('Kegeltore', ritt.n + ' / 8') + REITEN.kachel(ritt.H.def.name, REITEN.GANG_NAME[ritt.H.R.gang] || '') : '';
    if (!t) t = (H ? REITEN.kachel(H.def.name, herzen(H.def.id)) : '') + REITEN.kachel(job ? JOBS[job.art].name : 'Aufgaben im Gestüt', job ? (job.art === 'longe' ? '…' : job.n + ' / ' + (job.art === 'gaeste' ? 4 : 3)) : L.filter(function (a) { return g.heute.job[a]; }).length + ' / 3');
    return t;
  }
  // Im Gestüt läuft die Uhr weiter wie auf dem Hof (beim Putzen fast gar nicht). Gibt zurück, wie viel (0 = steht)
  function uhr() { return !hier() || STAND.daten.stunde >= FEIERABEND ? 0 : pflegt ? UHR.gemuetlich : 1; }

  return {
    baue: baue, sicht: sicht, leben: leben, grenze: grenze, start: start, ende: ende, beende: beende, besetzt: besetzt, fuss: fuss, spiel: spiel, hud: hud, uhr: uhr, hier: hier,
    anHand: function () { return !!hand; }, traegt: function () { return !!trag && !hand; }, wagenDa: function () { return gespann; }, bodenY: function (x, z) { return ctx ? bodenY(x, z) : 0; }, pflegt: function () { return !!pflegt; }, reitet: function () { return !!ritt; },
    vertraut: function (id, n) { var g = daten(); g.vertrauen[id] = Math.min(100, vertrauen(id) + n); },
    kamera: function () { return kamFest; }, hinweis: function () { return hinweis; }, mitWagen: mitWagen,
    hoch: function () { return aktiv ? aktiv.y : 0; }, ZAUN: ZAUN,
    test: { W: function () { return aktiv; }, daten: daten, nimm: function (n) { nimm(aktiv.hengste[n]); }, putze: function (n) { putze(aktiv.hengste[n]); }, longeStart: longeStart, aufsteigen: aufsteigen, absteigen: absteigen, jobStart: jobStart, heute: heute, rede: rede, zustand: function () { return { hand: hand, ritt: ritt, longe: longe, job: job, pflegt: pflegt, trag: trag }; }, route: route }
  };
})();
