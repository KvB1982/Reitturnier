// =====================================================================
//  DORFLEBEN  -  In den Dörfern ist etwas los (seit 05.12.2026)
//  Kristian: „In den Dörfern rund um den Hof muss auch mehr Leben stattfinden, es muss Einwohner geben
//  und Sachen zu tun, einkaufen, etc.“
//
//  Jedes der drei Dörfer im Land (LAND.DOERFER in js/land.js) hat einen Markt auf dem Dorfplatz:
//  drei Stände mit Verkäuferin oder Verkäufer, Wimpelkette, Blumenkübel, Briefkasten, Hühner und eine Katze.
//  Einwohner kommen aus ihren Häusern, gehen am Straßenrand zum Markt, sitzen auf der Bank, schwatzen
//  und grüßen, wenn man vorbeikommt.
//  Sachen zu tun:  einkaufen (STAENDE → waren),  Botengänge für die Leute (BOTEN: etwas von einem Dorf
//  ins andere oder zu einem Bauernhof bringen, gibt Münzen),  Katze streicheln, Pferd am Brunnen tränken.
//
//  Hier stehen die Daten und das Bauen. js/ausritt.js ruft baue(), schritt() und aktion() auf.
//  Alle Orte in Land-Metern. Gesprochen wird nur mit Aufnahmen (REDEN.SAETZE in js/reden.js).
// =====================================================================
var DORF = (function () {
  'use strict';

  // ---------- Zum Einstellen ----------
  var EINWOHNER = 5;            // so viele Leute sind in einem Dorf unterwegs (dazu drei am Stand)
  var SICHT = 230;              // so nah am Dorf (Meter bis zur Dorfmitte) werden die Leute gezeigt
  var GRUSS_NAH = 4.2;          // so nah muss man sein, damit jemand grüßt
  var GEH_TEMPO = 1.25;         // Meter pro Sekunde

  // ---------- Die Stände ----------
  // wer = Name der Stimme in REDEN.SAETZE; dach = die zwei Farben der Markise; kiste = Farben der Ware auf dem Tisch
  // waren: was = was beim Kauf passiert (siehe kaufe() unten)
  var STAENDE = {
    baecker: { schild: '🥨 Bäckerei', wer: 'baeckerin', person: 'Bäckerin Frau Krüger', dach: [0xd9483b, 0xfff6e0], kiste: [0xc98a3c, 0xe0b060, 0x9a5a2a],
      outfit: { jacke: '#ffffff', hose: '#5a6a8a', stiefel: '#2a1c12', haare: '#8a5a2a', frisur: 'dutt', art: 'frau' },
      waren: [
        { id: 'brezel', bild: '🥨', name: 'Eine frische Brezel', text: 'für dich, gleich zum Essen', preis: 2, was: 'essen' },
        { id: 'kuchen', bild: '🍰', name: 'Ein Blech Streuselkuchen für den Hof', text: 'Alle Hofkinder freuen sich (einmal am Tag)', preis: 8, was: 'kuchen' }] },
    gemuese: { schild: '🥕 Obst und Gemüse', wer: 'bauer', person: 'Bauer Henning', dach: [0x3f8f3a, 0xfff6e0], kiste: [0xe8742c, 0xd6302a, 0x7ab648],
      outfit: { jacke: '#4a7a3a', hose: '#3d4046', stiefel: '#2a1c12', haare: '#7a4a2a', frisur: 'kurz', art: 'mann' },
      waren: [
        { id: 'moehren', bild: '🥕', name: 'Ein Bund Möhren', text: 'für dein Pferd, es wird gleich satt', preis: 3, was: 'moehren' },
        { id: 'korb', bild: '🧺', name: 'Ein großer Futterkorb', text: 'Äpfel und Möhren für alle Pferde im Stall', preis: 10, was: 'korb' }] },
    blumen: { schild: '💐 Blumen', wer: 'blumenfrau', person: 'Blumenfrau Rosi', dach: [0xe84393, 0xfff6e0], kiste: [0xe8413c, 0xf5c518, 0x9b59b6, 0xffffff],
      outfit: { jacke: '#c2185b', hose: '#4a4a5a', stiefel: '#5a3a1e', haare: '#d9a55a', frisur: 'zopf', art: 'frau' },
      waren: [
        { id: 'strauss', bild: '💐', name: 'Ein Blumenstrauß zum Verschenken', text: 'Such aus, wer ihn bekommt. Das gibt Freundschaft!', preis: 5, was: 'strauss' }] },
    sattler: { schild: '🧵 Sattlerei', wer: 'sattlerin', person: 'Sattlerin Frau Wolter', dach: [0x7a4a2a, 0xe9d8b0], kiste: [0x6b3f22, 0x1abc9c, 0xd11f3a],
      outfit: { jacke: '#7a5a3a', hose: '#2f3a4a', stiefel: '#2a1c12', haare: '#3a2a1c', frisur: 'zopf', art: 'frau' },
      waren: [{ laden: 'sattlerei' }] },
    imker: { schild: '🍯 Honig', wer: 'imker', person: 'Imker Herr Baumann', dach: [0xf1c40f, 0xfff6e0], kiste: [0xe0a020, 0xf5c518, 0xc98a3c],
      outfit: { jacke: '#f1e9c9', hose: '#8a8f6a', stiefel: '#2a1c12', haare: '#bdbdbd', frisur: 'kurz', art: 'mann' },
      waren: [
        { id: 'honigbrot', bild: '🍯', name: 'Ein Honigbrot', text: 'für dich, gleich zum Essen', preis: 2, was: 'essen' },
        { id: 'leckerli', bild: '🍬', name: 'Honig-Leckerli fürs Pferd', text: 'Dein Pferd wird satt und richtig fit', preis: 6, was: 'leckerli' }] }
  };
  // welches Dorf welche Stände hat (der dritte ist die Besonderheit des Dorfs)
  var MARKT = { 'Lindenau': ['baecker', 'gemuese', 'blumen'], 'Mühlbach': ['gemuese', 'baecker', 'imker'], 'Eichfelde': ['baecker', 'blumen', 'sattler'] };
  // wo die Stände auf dem Dorfplatz stehen (Meter von der Platzmitte; Brunnen, Maibaum, Linde und Bänke stehen schon dort)
  var STAND_ORT = [[-9.2, 2.6], [-6.4, -7.2], [7.2, -8.2]];
  // die Bänke auf dem Platz (wie in baueDorf in js/land.js): x, z, Blickrichtung
  var BAENKE = [[3, 6, 0], [-3, 6, 0], [7, -3, Math.PI / 2]];

  // ---------- Botengänge ----------
  // von = Stand, an dem man die Sache bekommt; nach = Stand in einem anderen Dorf oder ein Bauernhof (LAND.HOEFE)
  var BOTEN = [
    { id: 'brot', von: ['Lindenau', 'baecker'], nach: { hof: 'Hof Lindner' }, was: '🥖 einen Korb Brot', lohn: 9 },
    { id: 'saat', von: ['Lindenau', 'gemuese'], nach: { dorf: 'Mühlbach', stand: 'gemuese' }, was: '🌱 eine Kiste Setzlinge', lohn: 14 },
    { id: 'kranz', von: ['Lindenau', 'blumen'], nach: { dorf: 'Eichfelde', stand: 'blumen' }, was: '🌼 einen Blumenkranz', lohn: 14 },
    { id: 'honig', von: ['Mühlbach', 'imker'], nach: { dorf: 'Lindenau', stand: 'baecker' }, was: '🍯 drei Gläser Honig', lohn: 14 },
    { id: 'eier', von: ['Mühlbach', 'gemuese'], nach: { hof: 'Hof am Weiher' }, was: '🥚 einen Korb Eier', lohn: 9 },
    { id: 'torte', von: ['Mühlbach', 'baecker'], nach: { hof: 'Hof Brinkmann' }, was: '🎂 eine Geburtstagstorte', lohn: 16 },
    { id: 'gurt', von: ['Eichfelde', 'sattler'], nach: { hof: 'Sonnenhof' }, was: '🧵 einen geflickten Sattelgurt', lohn: 9 },
    { id: 'halfter', von: ['Eichfelde', 'sattler'], nach: { dorf: 'Mühlbach', stand: 'imker' }, was: '🐴 ein neues Halfter', lohn: 16 },
    { id: 'bretzeln', von: ['Eichfelde', 'baecker'], nach: { hof: 'Hof Wiesengrund' }, was: '🥨 eine Tüte Brezeln', lohn: 10 }
  ];

  // ---------- Die Einwohner ----------
  var LEUTE = [
    { name: 'Frau Albers', stimme: 'dorf_frau', outfit: { jacke: '#3a6a8a', hose: '#4a4a5a', stiefel: '#2a1c12', haare: '#bdbdbd', frisur: 'dutt', art: 'frau' } },
    { name: 'Herr Petersen', stimme: 'dorf_mann', outfit: { jacke: '#6a5a4a', hose: '#3d4046', stiefel: '#2a1c12', haare: '#5a3a1e', frisur: 'kurz', art: 'mann' } },
    { name: 'Jette', stimme: 'dorf_kind', outfit: { jacke: '#f5c518', hose: '#2a6fd6', stiefel: '#c0392b', haare: '#d9a55a', frisur: 'zopf', art: 'maedchen' }, kind: true },
    { name: 'Frau Yilmaz', stimme: 'dorf_frau', outfit: { jacke: '#2f7d5a', hose: '#5a4a32', stiefel: '#2a1c12', haare: '#2a1c12', frisur: 'lang', art: 'frau' } },
    { name: 'Opa Wilhelm', stimme: 'dorf_mann', outfit: { jacke: '#8a8f6a', hose: '#5a5a5a', stiefel: '#2a1c12', haare: '#e8e8e8', frisur: 'kurz', art: 'mann' } }
  ];
  var GRUESSE = ['gruss1', 'gruss2', 'gruss3', 'gruss4'];

  // ---------- Hilfen ----------
  function d() { var s = STAND.daten; s.dorf = s.dorf || { bote: null, getan: {}, tag: {} }; s.dorf.tag = s.dorf.tag || {}; s.dorf.getan = s.dorf.getan || {}; return s.dorf; }
  function heute() { return STAND.daten.tag || 1; }
  function satz(wer, name) { return ((typeof REDEN !== 'undefined' && REDEN.SAETZE[wer]) || {})[name] || ''; }
  function sprich(wer, name) { var t = satz(wer, name); if (t && typeof REDEN !== 'undefined') REDEN.liesVor(t, name, wer); return t; }
  function esc(t) { return KERN.esc(t); }
  function dorf(name) { return LAND.DOERFER.filter(function (D) { return D.name === name; })[0]; }
  function drehe(lx, lz, w) { return [lx * Math.cos(w) + lz * Math.sin(w), -lx * Math.sin(w) + lz * Math.cos(w)]; }

  // Wo steht was in einem Dorf? (einmal ausrechnen)
  var plaene = {};
  function plan(D) {
    if (plaene[D.name]) return plaene[D.name];
    var P = LAND.dorfPlan(D), px = P.platz.x, pz = P.platz.z, M = { D: D, px: px, pz: pz, staende: [], tueren: [], knoten: [], kanten: [] };
    (MARKT[D.name] || []).forEach(function (art, n) {
      var o = STAND_ORT[n], x = px + o[0], z = pz + o[1], kurs = Math.atan2(px - x, pz - z);        // der Stand schaut zur Platzmitte
      M.staende.push({ art: art, def: STAENDE[art], x: x, z: z, kurs: kurs, dorf: D.name,
        kunde: [x + Math.sin(kurs) * 1.7, z + Math.cos(kurs) * 1.7], hinten: [x - Math.sin(kurs) * 1.05, z - Math.cos(kurs) * 1.05] });
    });
    // das Wegenetz: die Punkte der Dorfstraßen, jeder kennt seine Nachbarn
    LAND.strassen().forEach(function (S) {
      if (D.strassen.indexOf(S.name) < 0) return;
      var vor = -1;
      for (var i = 0; i < S.p.length; i++) {
        var q = S.p[i];
        if (Math.hypot(q[0] - D.x, q[1] - D.z) > D.r + 12) { vor = -1; continue; }
        var nr = M.knoten.length; M.knoten.push({ x: q[0], z: q[1], breit: S.breit, S: S, nach: [] });
        if (vor >= 0) { M.knoten[vor].nach.push(nr); M.knoten[nr].nach.push(vor); }
        vor = nr;
      }
    });
    // die Gassen der Altstadt (js/altstadt.js): alle paar Meter ein Punkt. Hier geht man in der Mitte
    (P.gassen || []).forEach(function (g) {
      var S = { gasse: true }, vor = -1;
      for (var i = 0; i < g.length - 1; i++) {
        var l = Math.hypot(g[i + 1][0] - g[i][0], g[i + 1][1] - g[i][1]), n = Math.max(1, Math.round(l / 3));
        for (var k = i ? 1 : 0; k <= n; k++) {
          var nr = M.knoten.length; M.knoten.push({ x: g[i][0] + (g[i + 1][0] - g[i][0]) * k / n, z: g[i][1] + (g[i + 1][1] - g[i][1]) * k / n, breit: -1, S: S, nach: [] });
          if (vor >= 0) { M.knoten[vor].nach.push(nr); M.knoten[nr].nach.push(vor); }
          vor = nr;
        }
      }
    });
    M.knoten.forEach(function (a, i) { M.knoten.forEach(function (b, j) { if (j > i && a.S !== b.S && Math.hypot(a.x - b.x, a.z - b.z) < (a.S.gasse && b.S.gasse ? 2.2 : a.S.gasse || b.S.gasse ? 3.2 : 7) && a.nach.indexOf(j) < 0) { a.nach.push(j); b.nach.push(i); } }); });
    function naechster(x, z) { var best = -1, m = 1e9; M.knoten.forEach(function (k, i) { var e = Math.hypot(k.x - x, k.z - z); if (e < m) { m = e; best = i; } }); return best; }
    M.naechster = naechster;
    P.haeuser.forEach(function (H) {
      var vor = H.t / 2 + (H.vor || 3.4), x = H.x + Math.sin(H.dreh) * vor, z = H.z + Math.cos(H.dreh) * vor;
      M.tueren.push({ x: x, z: z, haus: [H.x + Math.sin(H.dreh) * (H.t / 2 + 0.3), H.z + Math.cos(H.dreh) * (H.t / 2 + 0.3)], kurs: H.dreh, knoten: naechster(x, z) });
    });
    M.platzKnoten = naechster(px, pz);
    return (plaene[D.name] = M);
  }
  // der kürzeste Weg im Netz von Knoten a nach b (Liste von Knoten-Nummern)
  function route(M, a, b) {
    if (a < 0 || b < 0) return [];
    var weit = M.knoten.map(function () { return 1e9; }), von = [], offen = [a];
    weit[a] = 0;
    while (offen.length) {
      var i = offen.shift(), k = M.knoten[i];
      for (var n = 0; n < k.nach.length; n++) {
        var j = k.nach[n], e = weit[i] + Math.hypot(k.x - M.knoten[j].x, k.z - M.knoten[j].z);
        if (e < weit[j]) { weit[j] = e; von[j] = i; offen.push(j); }
      }
    }
    if (weit[b] >= 1e9) return [];
    var weg = [b]; while (weg[0] !== a) weg.unshift(von[weg[0]]);
    return weg;
  }
  // Weg aus Punkten: Auf der Straße geht man rechts am Rand (nicht auf der Fahrbahn)
  function wegPunkte(M, vonXZ, knA, knB, nachXZ) {
    var kn = route(M, knA, knB), p = [];
    for (var i = 0; i < kn.length; i++) {
      var a = M.knoten[kn[Math.max(0, i - 1)]], b = M.knoten[kn[Math.min(kn.length - 1, i + 1)]], k = M.knoten[kn[i]];
      var rx = b.x - a.x, rz = b.z - a.z, l = Math.hypot(rx, rz);
      if (l < 0.01) { rx = nachXZ[0] - vonXZ[0]; rz = nachXZ[1] - vonXZ[1]; l = Math.hypot(rx, rz) || 1; }
      var ab = k.breit / 2 + 0.9;
      p.push([k.x - rz / l * ab, k.z + rx / l * ab]);
    }
    p.push(nachXZ);
    return p;
  }

  // ---------- Bauen ----------
  var C = null, doerfer = [], leute = [], tiere = [], zeitJetzt = 0, aktiv = null, paket = null, gebaut = false;
  function stand3d(G, St, hoch) {
    var g = new THREE.Group(), F = St.def, K = BAU.kasten, HOLZ = 0x9a6b3f, n;
    g.position.set(St.x, hoch, St.z); g.rotation.y = St.kurs;
    K(2.8, 0.12, 1.0, 0xc9a26a, g, 0, 0.95, 0); K(2.7, 0.85, 0.06, HOLZ, g, 0, 0.46, 0.46); K(0.06, 0.85, 0.9, HOLZ, g, -1.35, 0.46, 0); K(0.06, 0.85, 0.9, HOLZ, g, 1.35, 0.46, 0);
    [[-1.4, 0.55], [1.4, 0.55], [-1.4, -0.95], [1.4, -0.95]].forEach(function (q) { K(0.09, 2.5, 0.09, HOLZ, g, q[0], 1.25, q[1]); });
    // Markise in Streifen, vorn tiefer, mit Zacken
    for (n = 0; n < 6; n++) {
      var st = K(0.5, 0.05, 2.1, F.dach[n % 2], g, -1.25 + n * 0.5, 2.5, -0.1); st.rotation.x = 0.2;
      K(0.5, 0.22, 0.04, F.dach[(n + 1) % 2], g, -1.25 + n * 0.5, 2.2, 0.93);
    }
    // Kisten mit Ware auf dem Tisch
    for (n = 0; n < 4; n++) {
      var kx = -1.02 + n * 0.68, farbe = F.kiste[n % F.kiste.length];
      var ki = K(0.56, 0.16, 0.6, 0x8a5a33, g, kx, 1.09, 0.02); ki.rotation.x = 0.12;
      for (var w = 0; w < 6; w++) K(0.15, 0.13, 0.15, farbe, g, kx - 0.17 + (w % 3) * 0.17, 1.22 + (w > 2 ? 0.03 : 0), -0.1 + Math.floor(w / 3) * 0.26);
    }
    K(0.7, 0.5, 0.5, 0x8a5a33, g, -1.9, 0.25, -0.3); K(0.6, 0.4, 0.45, 0xb9895a, g, 1.95, 0.2, -0.5);         // Kisten neben dem Stand
    var t = BAU.tafel(F.schild, 0.42, { farbe: '#3a2a1c' }); t.position.set(0, 2.95, 0.95); t.material.side = THREE.FrontSide; g.add(t);
    G.add(g);
    C.sperre(St.x, St.z, 1.5);
    C.sperre(St.x + Math.cos(St.kurs) * 1.1, St.z - Math.sin(St.kurs) * 1.1, 1.0); C.sperre(St.x - Math.cos(St.kurs) * 1.1, St.z + Math.sin(St.kurs) * 1.1, 1.0);
  }
  function kugel(r, farbe, g, x, y, z, platt) { var k = BAU.walze(1, 1, 1, farbe, g, x, y, z, 3); k.geometry.dispose(); k.geometry = new THREE.SphereGeometry(r, 9, 6); k.scale.y = platt || 1; return k; }
  function schmuck(G, M, hoch) {
    var K = BAU.kasten, px = M.px, pz = M.pz, n, FARBEN = [0xe8413c, 0xf5c518, 0x2a6fd6, 0x3f8f3a, 0xe84393, 0xffffff];
    // Wimpelkette vom Maibaum zu vier Masten am Rand
    [[-10.5, 6], [3, 10], [10.5, -2], [-2, -10.5]].forEach(function (q, m) {
      BAU.walze(0.06, 0.07, 4.2, 0x8a5a33, G, px + q[0], hoch + 2.1, pz + q[1], 6);
      var ax = px - 4, az = pz - 2, bx = px + q[0], bz = pz + q[1], l = Math.hypot(bx - ax, bz - az), stueck = Math.floor(l / 0.8);
      for (n = 1; n < stueck; n++) {
        var t = n / stueck, y = hoch + 6.2 + (4.1 - 6.2) * t - Math.sin(t * Math.PI) * 0.7;
        var wi = K(0.3, 0.34, 0.03, FARBEN[(n + m) % FARBEN.length], G, ax + (bx - ax) * t, y, az + (bz - az) * t); wi.rotation.y = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
      }
    });
    // Blumenkübel am Rand des Platzes
    for (n = 0; n < 8; n++) {
      var w = n / 8 * Math.PI * 2 + 0.4, bx2 = px + Math.cos(w) * 10.4, bz2 = pz + Math.sin(w) * 10.4;
      BAU.walze(0.42, 0.32, 0.5, 0xb5651d, G, bx2, hoch + 0.25, bz2, 12); BAU.walze(0.46, 0.46, 0.07, 0xa0561a, G, bx2, hoch + 0.5, bz2, 12);
      kugel(0.4, 0x3f8f3a, G, bx2, hoch + 0.56, bz2, 0.62);
      for (var b = 0; b < 9; b++) { var bw = b * 2.4, br = b ? 0.17 + (b % 3) * 0.08 : 0; kugel(0.095, FARBEN[(n + (b % 2)) % 5], G, bx2 + Math.cos(bw) * br, hoch + 0.84 - br * 0.42, bz2 + Math.sin(bw) * br, 0.8); }
    }
    // Briefkasten und Anschlagtafel
    K(0.12, 1.1, 0.12, 0x555555, G, px - 1.5, hoch + 0.55, pz + 9.6); K(0.5, 0.6, 0.34, 0xf5c518, G, px - 1.5, hoch + 1.35, pz + 9.6);
    K(0.1, 2.0, 0.1, 0x8a5a33, G, px + 9.4, hoch + 1, pz + 4.6); K(0.1, 2.0, 0.1, 0x8a5a33, G, px + 9.4, hoch + 1, pz + 6.2); K(0.08, 1.1, 1.7, 0xe9dcc3, G, px + 9.4, hoch + 1.45, pz + 5.4);
    [0xffffff, 0xf5c518, 0xff8fc0, 0xbfe3ff].forEach(function (f, i) { K(0.02, 0.36, 0.3, f, G, px + 9.35, hoch + 1.25 + (i % 2) * 0.42, pz + 4.95 + Math.floor(i / 2) * 0.8); });
  }
  // ein Huhn oder eine Katze aus ein paar Klötzen
  function huhn(farbe) {
    var g = new THREE.Group(), K = BAU.kasten;
    K(0.22, 0.2, 0.32, farbe, g, 0, 0.24, 0); var kopf = new THREE.Group(); kopf.position.set(0, 0.36, 0.14); g.add(kopf);
    K(0.12, 0.14, 0.12, farbe, kopf, 0, 0.06, 0.02); K(0.05, 0.04, 0.08, 0xf5a623, kopf, 0, 0.05, 0.11); K(0.04, 0.07, 0.08, 0xd6302a, kopf, 0, 0.15, 0.02);
    K(0.06, 0.16, 0.14, farbe, g, 0, 0.36, -0.2); K(0.03, 0.14, 0.03, 0xf5a623, g, -0.05, 0.07, 0); K(0.03, 0.14, 0.03, 0xf5a623, g, 0.05, 0.07, 0);
    g.userData.kopf = kopf;
    return g;
  }
  function katze() {
    var g = new THREE.Group(), K = BAU.kasten, F = 0xe0903a;
    K(0.2, 0.2, 0.46, F, g, 0, 0.2, 0); K(0.2, 0.18, 0.18, F, g, 0, 0.36, 0.26); K(0.06, 0.08, 0.04, F, g, -0.07, 0.48, 0.28); K(0.06, 0.08, 0.04, F, g, 0.07, 0.48, 0.28);
    K(0.21, 0.08, 0.1, 0xffffff, g, 0, 0.3, 0.33);
    var sw = new THREE.Group(); sw.position.set(0, 0.26, -0.22); g.add(sw); K(0.05, 0.05, 0.4, F, sw, 0, 0.1, -0.16).rotation.x = 0.7;
    g.userData.schwanz = sw;
    return g;
  }
  // ein schwebendes Paket über dem Ziel eines Botengangs
  function bauePaket() {
    var g = new THREE.Group();
    BAU.kasten(0.7, 0.55, 0.7, 0xc9a26a, g, 0, 0, 0); BAU.kasten(0.72, 0.1, 0.12, 0xd11f3a, g, 0, 0, 0); BAU.kasten(0.12, 0.1, 0.72, 0xd11f3a, g, 0, 0, 0); BAU.kasten(0.14, 0.57, 0.14, 0xd11f3a, g, 0, 0, 0);
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; } });
    g.visible = false;
    return g;
  }

  // c = { szene, hoehe(x, z), sperre(x, z, r), klebe(gruppe) }
  function baue(c) {
    C = c; doerfer = []; leute = []; tiere = []; gebaut = true;
    LAND.DOERFER.forEach(function (D) {
      var M = plan(D), hoch = c.hoehe(M.px, M.pz) + (D.altstadt ? 0 : 0.1), G = new THREE.Group(), lebt = new THREE.Group();
      M.hoch = hoch;
      M.staende.forEach(function (St) { stand3d(G, St, hoch); });
      schmuck(G, M, hoch);
      c.szene.add(G); c.klebe(G);
      // die Verkäuferinnen und Verkäufer stehen hinter ihrem Stand
      M.staende.forEach(function (St) {
        var f = baueFigur(St.def.outfit, { helm: false });
        f.wurzel.position.set(St.hinten[0], hoch, St.hinten[1]); f.wurzel.rotation.y = St.kurs; f.setzeHoehe(0.8, true);
        lebt.add(f.wurzel); St.figur = f; St.gruss = 0;
      });
      // Hühner picken auf dem Platz, eine Katze sitzt bei der Bank
      for (var n = 0; n < 4; n++) {
        var h = huhn([0xffffff, 0xb5651d, 0x3a2a1c, 0xe9d8b0][n]); lebt.add(h);
        tiere.push({ art: 'huhn', g: h, M: M, x: M.px + 2 + n * 1.3, z: M.pz + 8.2, kurs: n, ziel: null, warte: n, pick: 0 });
      }
      var ka = katze(); ka.position.set(M.px - 3 + 1.5, hoch, M.pz + 6.6); ka.rotation.y = 0.4; lebt.add(ka);
      M.katze = { g: ka, x: M.px - 1.5, z: M.pz + 6.6, schnurrt: 0, alt: ka.children.slice(), ruhe: 'steh', wechsel: 3 };
      M.katze.echt = KATZE.neu(ka, { hoehe: 0.46, schatten: false });        // die Katze mit Gelenken (js/katze.js), sobald sie geladen ist
      lebt.visible = false; c.szene.add(lebt);
      M.G = G; M.lebt = lebt;
      doerfer.push(M);
    });
    // die Einwohner: eine Gruppe von Figuren, die immer im nächsten Dorf unterwegs ist
    LEUTE.slice(0, EINWOHNER).forEach(function (L, n) {
      var f = baueFigur(L.outfit, { helm: false, kind: !!L.kind });
      f.wurzel.visible = false; c.szene.add(f.wurzel);
      leute.push({ L: L, f: f, M: null, x: 0, z: 0, kurs: 0, phase: n * 1.7, lage: 'weg', warte: 0, weg: [], gruss: 0, nr: n });
    });
    paket = bauePaket(); c.szene.add(paket);
  }

  // ---------- Die Einwohner bewegen sich ----------
  function neuesZiel(E) {
    var M = E.M, w = Math.random(), von = [E.x, E.z], knA = M.naechster(E.x, E.z), T;
    if (E.lage === 'drin' || w < 0.6) {
      // zum Markt: an einen Stand, auf eine Bank oder an den Brunnen
      var wahl = Math.random();
      if (wahl < 0.5 && M.staende.length) { var St = M.staende[Math.floor(Math.random() * M.staende.length)]; E.ziel = { art: 'stand', x: St.kunde[0] + (Math.random() - 0.5) * 1.2, z: St.kunde[1] + (Math.random() - 0.5) * 0.6, kurs: St.kurs + Math.PI, dauer: 6 + Math.random() * 8 }; }
      else if (wahl < 0.8) {
        var frei = BAENKE.filter(function (b, i) { return !leute.some(function (o) { return o !== E && o.M === M && o.bank === i; }); });
        if (frei.length) { var B = frei[Math.floor(Math.random() * frei.length)]; E.bankZiel = BAENKE.indexOf(B); E.ziel = { art: 'bank', x: M.px + B[0], z: M.pz + B[1] + (B[2] ? 0 : 0.25), kurs: B[2], dauer: 12 + Math.random() * 14 }; }
        else E.ziel = { art: 'platz', x: M.px + 2.5, z: M.pz + 0.5, kurs: 1.2, dauer: 5 + Math.random() * 6 };
      } else E.ziel = { art: 'platz', x: M.px + 2.2 + Math.random() * 0.6, z: M.pz + 3.4 + Math.random() * 1.2, kurs: 1.6, dauer: 5 + Math.random() * 8 };       // am Brunnen
      E.weg = wegPunkte(M, von, knA, M.platzKnoten, [E.ziel.x, E.ziel.z]);
    } else {
      // nach Hause oder zu Nachbarn: bis zur Haustür, dann ist man eine Weile drinnen
      T = M.tueren[Math.floor(Math.random() * M.tueren.length)];
      if (!T) { E.warte = 5; return; }
      E.ziel = { art: 'tuer', x: T.haus[0], z: T.haus[1], kurs: T.kurs + Math.PI, dauer: 8 + Math.random() * 14 };
      E.weg = wegPunkte(M, von, knA, T.knoten, [T.x, T.z]); E.weg.push([T.haus[0], T.haus[1]]);
    }
    E.bank = -1; E.lage = 'geht';
  }
  function setzeInsDorf(E, M, ix, iz) {
    E.M = M; E.bank = -1; E.gruss = 0;
    // die einen kommen gerade aus einer Haustür, die anderen sind schon auf dem Markt
    var T = M.tueren[(E.nr * 7 + 3) % Math.max(1, M.tueren.length)];
    if (E.nr % 2 && T) { E.x = T.haus[0]; E.z = T.haus[1]; E.kurs = T.kurs; E.lage = 'drin'; E.warte = E.nr * 2.5; E.f.wurzel.visible = false; }
    else { E.x = M.px + (E.nr - 2) * 2.2; E.z = M.pz + 2 + (E.nr % 3); E.kurs = E.nr; E.lage = 'steht'; E.warte = 1 + E.nr * 2; E.ziel = { art: 'platz', kurs: E.nr }; E.f.wurzel.visible = true; }
    E.f.setzePose('steh'); E.f.setzeHoehe(0.8, true);
  }
  function bewegeEinwohner(E, dt, ix, iz) {
    var f = E.f, M = E.M, ex, ez, e;
    E.gruss -= dt;
    var nah = Math.hypot(ix - E.x, iz - E.z);
    if (E.lage === 'drin') { E.warte -= dt; if (E.warte <= 0) { f.wurzel.visible = true; neuesZiel(E); } return; }
    // grüßen: stehen bleiben, herschauen, winken
    if (nah < GRUSS_NAH && !(typeof STADT !== 'undefined' && STADT.drin()) && E.gruss <= 0 && E.lage !== 'gruesst' && !(E.ziel && E.ziel.art === 'bank' && E.lage === 'steht')) {
      E.vorher = E.lage; E.lage = 'gruesst'; E.grussZeit = 2.2; E.gruss = 40 + Math.random() * 30;
      f.setzePose('winken');
      var name = GRUESSE[Math.floor(Math.random() * GRUESSE.length)], t = sprich(E.L.stimme, name);
      if (t && C.tipp) C.tipp(E.L.name + ': „' + t + '“', 3.5);
    }
    if (E.lage === 'gruesst') {
      E.kurs = dreheZu(E.kurs, Math.atan2(ix - E.x, iz - E.z), dt * 6); E.grussZeit -= dt;
      if (E.grussZeit <= 0) { E.lage = E.vorher; f.setzePose(E.lage === 'steht' && E.ziel && E.ziel.art === 'bank' ? 'bank' : 'steh'); }
      f.gehe(E.phase, 0);
    } else if (E.lage === 'geht') {
      var q = E.weg[0];
      if (!q) { ankommen(E); }
      else {
        ex = q[0] - E.x; ez = q[1] - E.z; e = Math.hypot(ex, ez);
        if (e < 0.35) E.weg.shift();
        else {
          var v = GEH_TEMPO * (E.L.kind ? 1.25 : 1) * (0.9 + (E.nr % 3) * 0.08);
          E.x += ex / e * v * dt; E.z += ez / e * v * dt; E.kurs = dreheZu(E.kurs, Math.atan2(ex, ez), dt * 5);
          E.phase += v * dt * 4.2; f.gehe(E.phase, 0.75);
        }
      }
    } else if (E.lage === 'steht') {
      E.warte -= dt; f.gehe(E.phase, 0);
      if (E.ziel) E.kurs = dreheZu(E.kurs, E.ziel.kurs, dt * 4);
      if (E.warte <= 0) { f.setzePose('steh'); f.setzeHoehe(0.8); E.bank = -1; neuesZiel(E); }
    }
    // niemand steht im Brunnen: wer hineingerät, wird an den Rand geschoben
    var bx = E.x - (E.M.px + 5), bz = E.z - (E.M.pz + 3), bw = Math.hypot(bx, bz);
    if (bw < 2.2) { if (bw < 0.01) { bx = -1; bz = 0; bw = 1; } E.x = E.M.px + 5 + bx / bw * 2.2; E.z = E.M.pz + 3 + bz / bw * 2.2; }
    f.wurzel.position.set(E.x, C.hoehe(E.x, E.z), E.z); f.wurzel.rotation.y = E.kurs;
    f.bewege(dt);
  }
  function ankommen(E) {
    var Z = E.ziel;
    if (!Z) { E.lage = 'steht'; E.warte = 3; return; }
    if (Z.art === 'tuer') { E.lage = 'drin'; E.warte = Z.dauer; E.f.wurzel.visible = false; return; }
    E.lage = 'steht'; E.warte = Z.dauer; E.x = Z.x; E.z = Z.z;
    if (Z.art === 'bank') { E.bank = E.bankZiel; E.f.setzePose('bank'); }
  }
  function dreheZu(a, b, k) { var u = b - a; while (u > Math.PI) u -= Math.PI * 2; while (u < -Math.PI) u += Math.PI * 2; return a + u * Math.min(1, k); }
  function bewegeTier(T, dt) {
    var M = T.M;
    if (T.ziel) {
      var ex = T.ziel[0] - T.x, ez = T.ziel[1] - T.z, e = Math.hypot(ex, ez);
      if (e < 0.15) { T.ziel = null; T.warte = 1.5 + Math.random() * 4; }
      else { T.x += ex / e * 0.8 * dt; T.z += ez / e * 0.8 * dt; T.kurs = Math.atan2(ex, ez); }
      T.g.userData.kopf.rotation.x = 0;
    } else {
      T.warte -= dt; T.pick += dt * 9;
      T.g.userData.kopf.rotation.x = Math.max(0, Math.sin(T.pick)) * 1.1;                // picken
      if (T.warte <= 0) T.ziel = [M.px + 0.5 + Math.random() * 7, M.pz + 6.5 + Math.random() * 3.6];
    }
    T.g.position.set(T.x, M.hoch, T.z); T.g.rotation.y = T.kurs;
  }

  // jedes Bild: ix, iz = wo die Spielerin ist
  var glocke = -1;
  function schritt(dt, zeit, ix, iz) {
    if (!gebaut) return;
    zeitJetzt = zeit;
    var best = null, m = SICHT;
    doerfer.forEach(function (M) { var e = Math.hypot(ix - M.D.x, iz - M.D.z); M.lebt.visible = e < SICHT; if (e < m) { m = e; best = M; } });
    if (best !== aktiv) {
      aktiv = best;
      leute.forEach(function (E) { if (best) setzeInsDorf(E, best, ix, iz); else { E.M = null; E.f.wurzel.visible = false; } });
    }
    if (aktiv) {
      leute.forEach(function (E) { bewegeEinwohner(E, dt, ix, iz); });
      tiere.forEach(function (T) { if (T.M === aktiv) bewegeTier(T, dt); });
      aktiv.staende.forEach(function (St) {
        var nah = Math.hypot(ix - St.kunde[0], iz - St.kunde[1]);
        St.gruss -= dt;
        if (nah < 5 && St.gruss <= 0) { St.gruss = 25; St.figur.setzePose('winken'); St.winkt = 1.8; }
        if (St.winkt > 0) { St.winkt -= dt; if (St.winkt <= 0) St.figur.setzePose('steh'); }
        St.figur.wurzel.rotation.y = dreheZu(St.figur.wurzel.rotation.y, nah < 7 ? Math.atan2(ix - St.hinten[0], iz - St.hinten[1]) : St.kurs, dt * 3);
        St.figur.bewege(dt);
      });
      var K = aktiv.katze; K.g.userData.schwanz.rotation.y = Math.sin(zeit * (K.schnurrt > 0 ? 5 : 1.6)) * 0.5; if (K.schnurrt > 0) K.schnurrt -= dt;
      if (K.echt.da) {
        // die Dorfkatze bleibt bei der Bank: Sie schaut sich um, schnuppert, döst und schmust, wenn man sie streichelt
        K.alt.forEach(function (t) { t.visible = false; });
        K.wechsel -= dt;
        if (K.wechsel <= 0) { K.ruhe = ['steh', 'schnupper', 'schlaf', 'steh'][Math.floor(Math.random() * 4)]; K.wechsel = K.ruhe === 'schlaf' ? 18 + Math.random() * 20 : 6 + Math.random() * 8; }
        K.echt.spiel(K.schnurrt > 0 ? 'schmus' : K.ruhe); K.echt.schritt(dt);
      }
      // die Kirchenglocke läutet zur vollen Stunde (wenn das Dorf eine Kirche hat)
      var std = typeof STAND.daten.stunde === 'number' ? Math.floor(STAND.daten.stunde) : -1;
      if (std !== glocke) { if (glocke >= 0 && aktiv.D.kirche && typeof SOUND !== 'undefined') SOUND.spiel('glocke', 0.5, 1, 0.8); glocke = std; }
    }
    // das Paket über dem Ziel des Botengangs
    var B = d().bote, Z = B ? zielVon(B) : null;
    paket.visible = !!Z;
    if (Z) { paket.position.set(Z.x, C.hoehe(Z.x, Z.z) + 3.3 + Math.sin(zeit * 2.2) * 0.2, Z.z); paket.rotation.y = zeit * 1.2; }
  }

  // ---------- Botengänge ----------
  function boteDef(id) { return BOTEN.filter(function (b) { return b.id === id; })[0]; }
  function zielVon(B) {
    var def = boteDef(B.id); if (!def) return null;
    if (def.nach.hof) { var H = LAND.HOEFE.filter(function (h) { return h.name === def.nach.hof; })[0]; return H ? { x: H.x, z: H.z, name: H.name, r: 9, hof: true } : null; }
    var M = plan(dorf(def.nach.dorf)), St = M.staende.filter(function (s) { return s.art === def.nach.stand; })[0];
    return St ? { x: St.kunde[0], z: St.kunde[1], name: St.def.person + ' in ' + def.nach.dorf, r: 3.2, stand: St } : null;
  }
  function boteFuer(St) {
    // der Auftrag, den dieser Stand heute vergibt (jeden Tag höchstens einer je Stand)
    var liste = BOTEN.filter(function (b) { return b.von[0] === St.dorf && b.von[1] === St.art; });
    if (!liste.length) return null;
    var def = liste[heute() % liste.length];
    return d().tag[def.id] === heute() ? null : def;
  }
  function liefereAb(Z) {
    var B = d().bote, def = boteDef(B.id);
    d().bote = null; d().tag[def.id] = heute(); d().getan.boten = (d().getan.boten || 0) + 1; STAND.speichere();
    C.lohn(def.lohn, '📦 Abgegeben: ' + def.was.replace(/^\S+ /, ''));
    if (Z.stand) { var t = sprich(Z.stand.def.wer, 'bote_danke'); if (t && C.tipp) C.tipp(Z.stand.def.person + ': „' + t + '“', 5); }
    else if (C.tipp) C.tipp('Auf dem ' + Z.name + ' freut man sich: „Vielen Dank fürs Bringen!“', 5);
  }

  // ---------- Einkaufen ----------
  function kaufe(St, W, neu) {
    var S = STAND.daten;
    if (W.was === 'kuchen' && d().tag.kuchen === heute()) { KERN.meldung('Heute hast du schon Kuchen mitgebracht.', 'knapp'); return; }
    if (W.was === 'strauss') { waehleBeschenkte(St, W); return; }
    if ((W.was === 'moehren' || W.was === 'leckerli') && !C.pferd()) { KERN.meldung('Das ist für dein Pferd. Komm mit einem Pferd wieder!', 'knapp'); return; }
    if (!STAND.zahle(W.preis)) { KERN.meldung('Das kostet ' + W.preis + ' 🪙. So viele Münzen hast du nicht.', 'knapp'); return; }
    KERN.klang('perfekt'); TERMINE.erlebt('markt');
    if (W.was === 'essen') { C.zu(); C.iss(); KERN.meldung(W.bild + ' Mmmh, lecker!', 'perfekt'); sprich(St.def.wer, 'danke'); return; }
    if (W.was === 'moehren' || W.was === 'leckerli') {
      var p = STAND.pferd(C.pferd().id); p.hunger = Math.max(0, p.hunger - (W.was === 'leckerli' ? 0.45 : 0.3)); if (W.was === 'leckerli') p.fit = Math.min(1, (p.fit || 0) + 0.08);
      STAND.speichere(); C.frisst(); KERN.meldung(W.bild + ' ' + C.pferd().name + ' kaut zufrieden.', 'perfekt');
    }
    if (W.was === 'korb') { PFERDE.mitFluegel().forEach(function (def) { var q = STAND.pferd(def.id); q.hunger = Math.max(0, q.hunger - 0.3); }); STAND.speichere(); KERN.meldung('🧺 Der Korb wird zum Hof gebracht. Alle Pferde bekommen etwas!', 'perfekt'); }
    if (W.was === 'kuchen') {
      d().tag.kuchen = heute();
      PERSONEN.STECKBRIEFE.forEach(function (b) { if (!b.gast) PERSONEN.freund(b.id, 2); });
      KERN.meldung('🍰 Der Kuchen kommt heute Nachmittag auf den Hof. Alle freuen sich!', 'perfekt');
    }
    sprich(St.def.wer, 'danke');
    zeigeStand(St, true);
  }
  function waehleBeschenkte(St, W) {
    var knoepfe = PERSONEN.STECKBRIEFE.filter(function (b) { return !b.gast; }).slice(0, 8).map(function (b) {
      var schon = d().tag['strauss_' + b.id] === heute();
      return { text: (schon ? '✔ ' : '💐 ') + b.name + ' ' + PERSONEN.herzText(b.id), klasse: 'zweit', aktion: function () {
        if (schon) { KERN.meldung(b.name + ' hat heute schon Blumen bekommen.', 'knapp'); return; }
        if (!STAND.zahle(W.preis)) { KERN.meldung('Der Strauß kostet ' + W.preis + ' 🪙.', 'knapp'); return; }
        d().tag['strauss_' + b.id] = heute();
        var neuesHerz = PERSONEN.freund(b.id, 6);
        KERN.klang('perfekt'); KERN.meldung('💐 ' + b.name + ' bekommt die Blumen und freut sich riesig!' + (neuesHerz ? ' Ein neues ❤️!' : ''), 'perfekt');
        sprich(St.def.wer, 'danke'); zeigeStand(St, true);
      } };
    });
    knoepfe.push({ text: 'Zurück', aktion: function () { zeigeStand(St, true); } });
    C.karte('<h2>💐 Für wen ist der Strauß?</h2><div class="details">Blumen machen Freude. Jede Person bekommt höchstens einen Strauß am Tag.</div>', knoepfe);
  }
  function zeigeStand(St, wieder) {
    var F = St.def, S = STAND.daten, dd = d(), erst = !dd.getan['hallo_' + F.wer];
    var gesagt = wieder ? '' : sprich(F.wer, erst ? 'hallo' : 'wieder');
    if (!wieder) { dd.getan['hallo_' + F.wer] = true; }
    var auftrag = dd.bote ? null : boteFuer(St), traegt = dd.bote ? boteDef(dd.bote.id) : null;
    var html = '<div class="klein">' + esc(St.dorf) + ' · Markt</div><h2>' + esc(F.schild) + '</h2><div class="grossPunkte">🪙 ' + S.muenzen + ' Münzen</div>' +
      (gesagt ? '<div class="details" style="font-size:1.05em">' + esc(F.person) + ': „' + esc(gesagt) + '“</div>' : '') + '<div class="liste" id="dorfListe"></div>' +
      (traegt ? '<div class="details"><small>📦 Du bist gerade unterwegs mit: ' + esc(traegt.was) + ' für ' + esc(zielVon(dd.bote).name) + '.</small></div>' : '');
    var knoepfe = [];
    if (auftrag) knoepfe.push({ text: '📦 Botengang: ' + auftrag.was + ' bringen (+' + auftrag.lohn + ' 🪙)', klasse: 'zweit', aktion: function () {
      dd.bote = { id: auftrag.id, tag: heute() }; STAND.speichere(); C.zu();
      var Z = zielVon(dd.bote), t = sprich(F.wer, 'bote_bitte');
      KERN.meldung('📦 Bring ' + auftrag.was + ' zu: ' + Z.name + '. Über dem Ziel schwebt ein Paket, auf der Karte steht 📦.', 'gut');
      if (t && C.tipp) C.tipp(F.person + ': „' + t + '“', 5);
    } });
    knoepfe.push({ text: 'Tschüss!', aktion: function () { if (typeof REDEN !== 'undefined') REDEN.liesVor('', '', F.wer); C.zu(); } });
    C.karte(html, knoepfe);
    var liste = document.getElementById('dorfListe'); if (!liste) return;
    var waren = [];
    F.waren.forEach(function (W) { if (W.laden) LADEN.forEach(function (w) { if (w.ort === W.laden) waren.push({ laden: w }); }); else waren.push(W); });
    waren.forEach(function (W) {
      var z = document.createElement('div'), b = document.createElement('button'), w = W.laden;
      z.className = 'eintrag'; b.type = 'button';
      if (w) {
        z.innerHTML = '<div class="bild">🐴</div><div class="text"><span class="farbtupfer" style="background:' + w.farbe + '"></span>' + esc(w.name) + '<br><small>gibt es nur hier. Anziehen: in der Box unter „Schmücken“</small></div>';
        if (S.besitz[w.id]) { b.textContent = '✔ gekauft'; b.disabled = true; }
        else { b.textContent = w.preis + ' 🪙'; b.className = 'kauf'; b.disabled = S.muenzen < w.preis; b.addEventListener('click', function () { if (!STAND.zahle(w.preis)) return; S.besitz[w.id] = true; STAND.speichere(); KERN.klang('perfekt'); sprich(F.wer, 'danke'); zeigeStand(St, true); }); }
      } else {
        z.innerHTML = '<div class="bild">' + W.bild + '</div><div class="text">' + esc(W.name) + '<br><small>' + esc(W.text) + '</small></div>';
        b.textContent = W.preis + ' 🪙'; b.className = 'kauf'; b.disabled = S.muenzen < W.preis;
        b.addEventListener('click', function () { kaufe(St, W); });
      }
      z.appendChild(b); liste.appendChild(z);
    });
  }

  // Was kann man hier gerade tun? Gibt { text, tun } zurück oder null. fuss = man ist zu Fuß unterwegs.
  function aktion(x, z, fuss) {
    if (!gebaut) return null;
    var B = d().bote, Z = B ? zielVon(B) : null;
    if (Z && Math.hypot(x - Z.x, z - Z.z) < Z.r) return { text: '📦 ' + boteDef(B.id).was.replace(/^\S+ /, '') + ' abgeben', tun: function () { liefereAb(Z); } };
    if (!aktiv) return null;
    for (var i = 0; i < aktiv.staende.length; i++) {
      var St = aktiv.staende[i];
      if (Math.hypot(x - St.kunde[0], z - St.kunde[1]) < (fuss ? 2.6 : 4.2)) return { text: St.def.schild + ': einkaufen', tun: (function (s) { return function () { zeigeStand(s); }; })(St) };
    }
    var K = aktiv.katze;
    if (fuss && Math.hypot(x - K.x, z - K.z) < 1.8) return { text: '🐈 Die Katze streicheln', tun: function () { K.schnurrt = 6.5; C.streichle(); KERN.meldung('🐈 Schnurrrr! Die Katze reibt ihren Kopf an deiner Hand.', 'gut'); KERN.ton(140, 0.5, 'sawtooth', 0.03); } };
    if (!fuss && C.pferd() && Math.hypot(x - (aktiv.px + 5), z - (aktiv.pz + 3)) < 4.6) return { text: '⛲ ' + C.pferd().name + ' am Brunnen trinken lassen', tun: function () { C.frisst(); KERN.meldung('⛲ ' + C.pferd().name + ' trinkt in großen Schlucken.', 'gut'); } };
    return null;
  }
  // für Radar und Landkarte: wohin geht der Botengang gerade?
  function boteZiel() { var B = gebaut || plaene ? d().bote : null; return B ? zielVon(B) : null; }
  // für die Karte: die Märkte
  function maerkte() { return LAND.DOERFER.map(function (D) { var M = plan(D); return { x: M.px, z: M.pz, name: D.name }; }); }

  return { route: route, wegPunkte: wegPunkte, baue: baue, schritt: schritt, aktion: aktion, boteZiel: boteZiel, maerkte: maerkte, plan: plan, STAENDE: STAENDE, BOTEN: BOTEN, LEUTE: LEUTE, MARKT: MARKT,
    zustand: function () { return { leute: leute, doerfer: doerfer, aktiv: aktiv, tiere: tiere }; }, zeigeStand: zeigeStand };
})();
