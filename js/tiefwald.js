// =====================================================================
//  Der Tiefe Wald am Lindensee (seit 02.12.2026)
//  Kristian: „ich brauche auch wirklich einen großen Wald mit Waldwegen, mit sehr hohen Bäumen und kleinen,
//  so dass man sich wirklich wie tief im Wald fühlt, mit Lichtungen, Forstwegen, Aussichtspunkten, Hütte,
//  Platz zum Zelten am See mit Lagerfeuerplatz und allem.“
//  Hier stehen die Daten und das Bauen. js/land.js setzt den Wald ins Land (Bäume, Wege, Häuschen),
//  js/ausritt.js macht die Dinge darin benutzbar (Lagerfeuer, Zelt, Turm, Hochsitz) und macht es im Wald dämmrig.
//  Alle Orte in Land-Metern (= Ausritt-Metern; auf dem Hof um LAND.DZ verschoben).
// =====================================================================
var TIEFWALD = (function () {
  var NAME = '🌲 Der Tiefe Wald';
  // so weit reicht der Wald: vom Ausrittquadrat im Westen bis zur Oststraße, von der Landstraße im Norden weit nach Süden
  var R = { x0: 330, x1: 680, z0: -196, z1: 300 };
  var RAND = 28;                                   // so breit ist der lichte Waldrand
  var SEE = { x: 440, z: -108, rx: 62, rz: 46 };   // der Lindensee (wie LAND.SEE)

  // Lichtungen und Plätze: dort stehen keine Bäume
  var PLAETZE = {
    zelt: { x: 522, z: -110, r: 17, name: '⛺ Der Zeltplatz am Lindensee' },
    turm: { x: 636, z: -44, r: 12, name: '🗼 Der Aussichtsturm' },
    huette: { x: 559, z: -46, r: 10, name: '🛖 Die Schutzhütte' },
    hirsch: { x: 608, z: 46, r: 26, name: '🦌 Die Hirschlichtung' },
    farn: { x: 392, z: 32, r: 15, name: '🌿 Die Farnlichtung' },
    pilz: { x: 482, z: 236, r: 16, name: '🍄 Die Pilzlichtung' },
    seeblick: { x: 440, z: -172, r: 7, name: '🪑 Seeblick' }
  };
  // die Dinge auf den Plätzen
  var FEUER = { x: 516, z: -108 };                                    // die Feuerstelle am Zeltplatz
  // die Zelte stehen im Halbkreis ums Feuer: x, z, Drehung (wird unten ausgerechnet: Eingang zum Feuer), Farbe, Art
  var ZELTE = [[524.5, -115.5, 0, 0xe8742c, 'zelt', 0xfff0d0], [527, -106.5, 0, 0xf4ead2, 'tipi', 0xc8402c], [523, -98, 0, 0x2d7fc0, 'zelt', 0xffe27a]];
  ZELTE.forEach(function (Z) { Z[2] = Math.atan2(Z[1] - FEUER.z, -(Z[0] - FEUER.x)); });
  // Baumstämme ums Feuer: x, z, Blickrichtung (zum Feuer hin)
  var BAENKE = [0.3, 2.4, 4.5].map(function (a) { return [FEUER.x + Math.sin(a) * 2.6, FEUER.z + Math.cos(a) * 2.6, a + Math.PI]; });
  var SCHILD = { x: 534, z: -109 };                                    // das Schild am Zeltplatz (Schrift: js/ausritt.js)
  var TURM = { x: 636, z: -44, hoch: 21 };                            // Aussichtsturm: Plattform in 21 m Höhe
  var HOCHSITZ = { x: 586, z: 61, blick: Math.atan2(608 - 586, 46 - 61), hoch: 4.2 };
  var HUETTE = { x: 559, z: -46, dreh: -2.3 };                       // Schutzhütte (offen zum Weg)

  // die Wege (kommen in js/land.js zu den Straßen): 'forst' = breiter Schotterweg, 'pfad' = schmaler Waldweg
  function seeRunde() {        // ein Waldweg rund um den See, im Osten weiter außen (dort liegt der Zeltplatz zwischen Weg und Ufer)
    var p = [];
    for (var i = 0; i <= 24; i++) {
      var a = i / 24 * Math.PI * 2, f = 1 + 0.32 * Math.pow(Math.max(0, Math.cos(a)), 4);
      p.push([SEE.x + 76 * f * Math.cos(a), SEE.z + 60 * f * Math.sin(a)]);
    }
    return p;
  }
  var WEGE = [
    ['Forstweg', [[470, 103], [472, 60], [476, 24], [478, -8], [500, -22], [530, -36], [556, -66], [580, -100], [606, -140], [630, -176], [642, -208]], 4, 'forst'],
    ['Forstweg', [[321, -12], [352, -14], [392, -22], [440, -16], [478, -8]], 4, 'forst'],
    ['Seerunde', seeRunde(), 1.9, 'pfad'],
    ['Seepfad', [[440, -16], [440, -32], [440, -48]], 1.9, 'pfad'],
    ['Zeltweg', [[540, -108], [562, -104], [580, -100]], 1.9, 'pfad'],
    ['Turmweg', [[556, -66], [574, -64], [592, -58], [612, -50], [627, -46]], 1.9, 'pfad'],
    ['Hirschpfad', [[530, -36], [546, -14], [560, 6], [574, 26], [586, 38]], 1.9, 'pfad'],
    ['Farnpfad', [[392, -22], [388, -4], [390, 12], [392, 22]], 1.9, 'pfad'],
    ['Moospfad', [[413, 214], [446, 228], [482, 236], [524, 226], [565, 214]], 1.9, 'pfad']
  ];
  var KREUZUNG = [478, -8];                                          // dort steht der Wegweiser
  var WEISER = [[0.3, 2.2, '🍄 Pilzlichtung'], [-0.9, 1.8, '🏠 Zum Hof'], [2.0, 1.4, '⛺ Zeltplatz · 🗼 Turm']];   // Richtung, Höhe, Schrift
  // Schrift auf den Schildern: x, z, Höhe über dem Boden, Drehung, Text, Schrifthöhe, größte Breite (js/ausritt.js malt sie)
  function schilder() {
    var L = [[SCHILD.x + 0.07, SCHILD.z, 1.95, Math.PI / 2, '⛺ Zeltplatz am Lindensee', 0.5, 2.1], [TURM.x, TURM.z + 1.9 + 1.45, 1.5, 0, '🗼 Aussichtsturm', 0.42, 1.5, TURM.x, TURM.z]];
    WEISER.forEach(function (b) {
      [1, -1].forEach(function (seite) {
        var r = b[0] + Math.PI / 2 + (seite < 0 ? Math.PI : 0);
        L.push([KREUZUNG[0] - 4 + Math.sin(b[0]) * 0.85 + Math.sin(r) * 0.03, KREUZUNG[1] - 4 + Math.cos(b[0]) * 0.85 + Math.cos(r) * 0.03, b[1], r, b[2], 0.24, 1.4]);
      });
    });
    return L;
  }

  function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function drin(x, z, rand) { rand = rand || 0; return x > R.x0 - rand && x < R.x1 + rand && z > R.z0 - rand && z < R.z1 + rand; }
  function randAbstand(x, z) { return Math.min(x - R.x0, R.x1 - x, z - R.z0, R.z1 - z) + 7 * Math.sin(x * 0.051 + z * 0.013) + 6 * Math.sin(z * 0.043 - 1); }
  function platzBei(x, z, mehr) {
    for (var k in PLAETZE) { var P = PLAETZE[k]; if (Math.hypot(x - P.x, z - P.z) < P.r + (mehr || 0)) return P; }
    return null;
  }
  // wie dicht stehen hier Bäume? 0 = keine, 1 = dichter Wald
  function dichte(x, z) {
    if (!drin(x, z)) return 0;
    var d = glatt(0, RAND, randAbstand(x, z));
    for (var k in PLAETZE) { var P = PLAETZE[k]; d *= glatt(P.r, P.r + 8, Math.hypot(x - P.x, z - P.z)); }
    return d;
  }
  // wie tief drin ist man? 0 = am Waldrand, auf einer Lichtung oder am See, 1 = mitten im dunklen Wald
  function tiefe(x, z) {
    if (!drin(x, z, 10)) return 0;
    var t = glatt(5, 70, randAbstand(x, z));
    for (var k in PLAETZE) { var P = PLAETZE[k]; t *= glatt(P.r * 0.6, P.r + 30, Math.hypot(x - P.x, z - P.z)); }
    t *= glatt(1.1, 1.9, Math.hypot((x - SEE.x) / SEE.rx, (z - SEE.z) / SEE.rz));
    return t;
  }

  // die Bäume: hohe Buchen und Fichten (15 bis 24 m), dazwischen junge Bäume. setze(x, z, größe, art) kommt von js/land.js.
  function baeume(setze, zuf) {
    var schritt = 6.4;
    for (var x = R.x0; x < R.x1; x += schritt) for (var z = R.z0; z < R.z1; z += schritt) {
      var px = x + zuf() * schritt, pz = z + zuf() * schritt, d = dichte(px, pz);
      if (d < 0.02 || zuf() > d * 0.92) continue;
      var hoch = zuf() < 0.6, tanne = zuf() < (pz < 40 ? 0.55 : 0.38);
      setze(px, pz, hoch ? 1.0 + zuf() * 0.6 : 0.32 + zuf() * 0.36, tanne ? 3 : 2);
    }
  }

  // Turm, Hütte, Zeltplatz, Hochsitz, Wegweiser und Bänke: alles in eine Form (K = Kleber aus js/land.js)
  // h(x, z) = Bodenhöhe, sperre(x, z, r) = da kann man nicht durch
  function baue(K, h, sperre, formen) {
    var kasten = formen.kasten, walze = formen.walze, kegel = formen.kegel, kugel = formen.kugel, dach = formen.dach;
    var HOLZ = 0x7a5232, DUNKEL = 0x5a3a22, HELL = 0xa57a4c;
    function k(b, hh, t, farbe, lx, ly, lz, gx, gy, gz, gr, ry) { K.kasten(b, hh, t, farbe, lx, ly, lz, gx, gy, gz, gr, ry); }
    // ----- Aussichtsturm: vier hohe Pfosten, Kreuzstreben, Treppe im Zickzack, Plattform mit Geländer und Dach -----
    var T = TURM, ty = h(T.x, T.z) - 0.2, H = T.hoch, s = 1.9, i;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { K.form(walze, DUNKEL, T.x + e[0] * s, ty + (H + 3) / 2, T.z + e[1] * s, 0, 0, 0, 0.24, H + 3, 0.24); });
    for (i = 0; i < 5; i++) {
      var y0 = ty + 1 + i * (H - 1) / 5, y1 = y0 + (H - 1) / 5, mitte = (y0 + y1) / 2, schraeg = Math.atan2(y1 - y0, 2 * s);
      [0, 1, 2, 3].forEach(function (seite) {
        var w = seite * Math.PI / 2, cx = T.x + Math.sin(w) * s, cz = T.z + Math.cos(w) * s;
        K.form(kasten, HOLZ, cx, mitte, cz, w, 0, (i % 2 ? 1 : -1) * schraeg, Math.hypot(2 * s, y1 - y0), 0.14, 0.12);
      });
      k(2 * s + 0.3, 0.12, 0.16, HOLZ, 0, y1 - ty, s, T.x, ty, T.z, 0); k(2 * s + 0.3, 0.12, 0.16, HOLZ, 0, y1 - ty, -s, T.x, ty, T.z, 0);
      // Treppe: in jedem Stockwerk ein Lauf, abwechselnd hin und her
      var lauf = Math.hypot(2 * s - 0.6, y1 - y0);
      K.form(kasten, HELL, T.x + (i % 2 ? 0.4 : -0.4), mitte, T.z, 0, (i % 2 ? 1 : -1) * Math.atan2(y1 - y0, 2 * s - 0.6), 0, 0.9, 0.1, lauf);
      k(1.0, 0.1, 1.0, HELL, 0, y1 - ty, (i % 2 ? -1 : 1) * (s - 0.5), T.x, ty, T.z, 0);
    }
    k(2 * s + 1.0, 0.25, 2 * s + 1.0, HELL, 0, H, 0, T.x, ty, T.z, 0);                                           // Plattform
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (e) {                                                // Geländer
      k(e[0] ? 0.1 : 2 * s + 1, 1.0, e[0] ? 2 * s + 1 : 0.1, HOLZ, e[0] * (s + 0.5), H + 0.6, e[1] * (s + 0.5), T.x, ty, T.z, 0);
      k(e[0] ? 0.08 : 2 * s + 1, 0.08, e[0] ? 2 * s + 1 : 0.08, HELL, e[0] * (s + 0.5), H + 1.12, e[1] * (s + 0.5), T.x, ty, T.z, 0);
    });
    K.form(kegel, 0x6b3a26, T.x, ty + H + 4.0, T.z, Math.PI / 4, 0, 0, 3.9, 2.2, 3.9);                           // Dach
    sperre(T.x, T.z, s + 0.6);
    k(1.6, 0.9, 0.08, 0xf2e6c8, 0, 1.7, s + 1.4, T.x, ty, T.z, 0); K.form(walze, DUNKEL, T.x, ty + 0.65, T.z + s + 1.45, 0, 0, 0, 0.07, 1.3, 0.07);  // Schild

    // ----- Schutzhütte: drei Wände aus Rundholz, Satteldach, Tisch und zwei Bänke, offen zum Weg -----
    var U = HUETTE, uy = h(U.x, U.z) - 0.1, g = U.dreh;
    k(5.4, 0.12, 4.0, 0x8a6a46, 0, 0.06, 0, U.x, uy, U.z, g);                                                   // Boden
    for (i = 0; i < 7; i++) {
      var yy = 0.2 + i * 0.36;
      k(5.4, 0.34, 0.3, i % 2 ? HOLZ : DUNKEL, 0, yy, -1.9, U.x, uy, U.z, g);                                    // Rückwand
      k(0.3, 0.34, 3.8, i % 2 ? DUNKEL : HOLZ, -2.6, yy, 0, U.x, uy, U.z, g);                                     // Seitenwände
      k(0.3, 0.34, 3.8, i % 2 ? DUNKEL : HOLZ, 2.6, yy, 0, U.x, uy, U.z, g);
    }
    [-1, 1].forEach(function (e) { k(0.24, 2.6, 0.24, DUNKEL, e * 2.6, 1.3, 1.9, U.x, uy, U.z, g); });           // Pfosten vorn
    var cs = Math.cos(g), sn = Math.sin(g);
    K.form(dach, 0x5b4a44, U.x, uy + 2.6, U.z, g, 0, 0, 6.2, 1.6, 5.0);                                           // Dach (First längs der Rückwand)
    k(2.4, 0.08, 1.0, HELL, 0, 0.78, -0.4, U.x, uy, U.z, g); k(0.12, 0.74, 0.7, DUNKEL, 0, 0.38, -0.4, U.x, uy, U.z, g);   // Tisch
    k(2.4, 0.07, 0.36, HELL, 0, 0.45, -1.35, U.x, uy, U.z, g); k(2.4, 0.07, 0.36, HELL, 0, 0.45, 0.55, U.x, uy, U.z, g);    // Bänke
    // nur die drei Wände sperren, vorn ist offen
    for (i = -2; i <= 2; i++) sperre(U.x + (i * 1.2) * cs + (-1.9) * sn, U.z - (i * 1.2) * sn + (-1.9) * cs, 0.5);
    [-2.6, 2.6].forEach(function (lx) { for (var j = -1; j <= 1; j++) sperre(U.x + lx * cs + (j * 1.2) * sn, U.z - lx * sn + (j * 1.2) * cs, 0.45); });

    // ----- Zeltplatz: zwei bunte Zelte und ein großes Tipi im Halbkreis ums Feuer, dazu alles, was zum Zelten gehört -----
    // Helfer: eine Form in einer gedrehten Gruppe (wie k für Kästen) und ein Stab von Punkt zu Punkt (für Stangen und Leinen)
    function f(geo, farbe, lx, ly, lz, gx, gy, gz, gr, ry, rx, rz, sx, sy, sz) {
      var c = Math.cos(gr), n = Math.sin(gr);
      K.form(geo, farbe, gx + lx * c + lz * n, gy + ly, gz - lx * n + lz * c, gr + (ry || 0), rx || 0, rz || 0, sx, sy, sz);
    }
    function ort(lx, lz, gx, gz, gr) { var c = Math.cos(gr), n = Math.sin(gr); return [gx + lx * c + lz * n, gz - lx * n + lz * c]; }
    function stab(x0, y0, z0, x1, y1, z1, farbe, dick) {
      var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, flach = Math.hypot(dx, dz);
      K.form(kasten, farbe, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(-dz, dx), 0, Math.atan2(dy, flach), Math.hypot(flach, dy), dick, dick);
    }
    var fy = h(FEUER.x, FEUER.z), ERDE = 0x9a8054, SEIL = 0xf2e6c8, GRAU = 0x8d9299;
    // Feuerstelle: festgetretene Erde, ein Ring aus Steinen, Asche und Holzscheite, darüber ein Dreibein mit Kessel
    K.form(walze, ERDE, FEUER.x, fy + 0.02, FEUER.z, 0, 0, 0, 2.3, 0.05, 2.3);
    for (i = 0; i < 12; i++) { var wi = i / 12 * Math.PI * 2; K.form(kugel, i % 3 ? GRAU : 0xa7abb0, FEUER.x + Math.sin(wi) * 0.95, fy + 0.1, FEUER.z + Math.cos(wi) * 0.95, wi, 0, 0, 0.25 + (i % 2) * 0.05, 0.2, 0.22); }
    K.form(walze, 0x3a3430, FEUER.x, fy + 0.06, FEUER.z, 0, 0, 0, 0.75, 0.04, 0.75);                             // Asche
    for (i = 0; i < 4; i++) { var ws = i * Math.PI / 4; stab(FEUER.x - Math.cos(ws) * 0.5, fy + 0.12, FEUER.z - Math.sin(ws) * 0.5, FEUER.x + Math.cos(ws) * 0.5, fy + 0.3, FEUER.z + Math.sin(ws) * 0.5, i % 2 ? 0x5a3a22 : 0x2e2622, 0.13); }
    for (i = 0; i < 3; i++) { var wd = i * Math.PI * 2 / 3 + 0.5; stab(FEUER.x + Math.sin(wd) * 1.25, fy, FEUER.z + Math.cos(wd) * 1.25, FEUER.x - Math.sin(wd) * 0.12, fy + 2.3, FEUER.z - Math.cos(wd) * 0.12, DUNKEL, 0.07); }
    stab(FEUER.x, fy + 2.2, FEUER.z, FEUER.x, fy + 1.55, FEUER.z, 0x333333, 0.03);                                // Kette
    K.form(walze, 0x2b2b2b, FEUER.x, fy + 1.4, FEUER.z, 0, 0, 0, 0.26, 0.32, 0.26);                               // Kessel
    K.form(walze, 0x555555, FEUER.x, fy + 1.57, FEUER.z, 0, 0, 0, 0.29, 0.04, 0.29);
    BAENKE.forEach(function (b) {
      var by = h(b[0], b[1]);
      K.form(walze, 0x6b4a2a, b[0], by + 0.26, b[1], b[2], 0, Math.PI / 2, 0.28, 2.0, 0.28);
      [-1, 1].forEach(function (e) { K.form(walze, 0xd9b98a, b[0] + Math.cos(b[2]) * e * 1.0, by + 0.24, b[1] - Math.sin(b[2]) * e * 1.0, b[2], 0, Math.PI / 2, 0.2, 0.03, 0.2); });   // helle Schnittflächen
    });
    ZELTE.forEach(function (Z, nr) {
      var zx = Z[0], zz = Z[1], zr = Z[2], zy = h(zx, zz), farbe = Z[3], zier = Z[5], j, a, o, o2;
      if (Z[4] === 'tipi') {
        // das große Tipi: heller Kegel, roter Saum, bunte Zacken, Stangen oben heraus, dunkler Eingang mit aufgeschlagener Plane
        K.form(walze, ERDE, zx, zy + 0.02, zz, 0, 0, 0, 3.0, 0.05, 3.0);
        K.form(kegel, zier, zx, zy + 1.17, zz, 0, 0, 0, 2.6, 2.35, 2.6);                                              // Saum (schaut unten heraus)
        K.form(kegel, farbe, zx, zy + 1.9, zz, 0.26, 0, 0, 2.3, 3.8, 2.3);
        K.form(kegel, 0x3f8f3a, zx, zy + 3.42, zz, 0, 0, 0, 0.5, 0.8, 0.5);                                           // grüne Spitze
        for (j = 0; j < 12; j++) {                                                                                 // Zacken-Band auf halber Höhe
          a = j / 12 * Math.PI * 2;
          f(dach, j % 2 ? 0x2d7fc0 : zier, 1.62, 1.25, 0, zx, zy, zz, a, 0, 0, 0.56, 0.03, 0.55, 0.5);
        }
        for (j = 0; j < 5; j++) { a = j * 1.26 + 0.3; stab(zx - Math.sin(a) * 0.25, zy + 3.3, zz - Math.cos(a) * 0.25, zx + Math.sin(a) * 0.55, zy + 4.7, zz + Math.cos(a) * 0.55, DUNKEL, 0.06); }
        f(dach, 0x241c18, 1.5, 0, 0, zx, zy, zz, zr, 0, 0, 0.54, 0.05, 2.0, 1.5);                                    // Eingang (lehnt an der Zeltwand)
        f(dach, zier, 1.56, 0.05, 0.62, zx, zy, zz, zr, 0.5, 0, 0.54, 0.05, 1.75, 0.5);                                // aufgeschlagene Plane
        f(dach, zier, 1.56, 0.05, -0.62, zx, zy, zz, zr, -0.5, 0, 0.54, 0.05, 1.75, 0.5);
        o = ort(3.1, 1.2, zx, zz, zr); K.form(walze, 0xb0854f, o[0], zy + 0.3, o[1], 0, 0, 0, 0.3, 0.6, 0.3); K.form(walze, 0xe8d8b8, o[0], zy + 0.61, o[1], 0, 0, 0, 0.31, 0.04, 0.31);   // Trommel
        sperre(zx, zz, 2.3);
        return;
      }
      // ein Hauszelt: 3,6 m lang, 2,9 m breit, 2 m hoch. Der First läuft von hinten nach vorn, der Eingang zeigt zum Feuer.
      var L = 3.6, B = 2.9, HH = 2.0;
      k(L + 0.5, 0.05, B + 0.4, 0x4a5a48, 0, 0.03, 0, zx, zy, zz, zr);                                              // Zeltboden
      f(dach, farbe, 0, 0.04, 0, zx, zy, zz, zr, 0, 0, 0, L, HH, B);                                                // Zeltplane
      f(dach, zier, 0, 0.07, 0, zx, zy, zz, zr, 0, 0, 0, 0.5, HH + 0.02, B + 0.04);                                 // heller Streifen quer über das Zelt
      k(L + 0.3, 0.07, 0.1, zier, 0, HH + 0.05, 0, zx, zy, zz, zr);                                                 // Firstnaht
      f(dach, 0x241c18, L / 2 + 0.02, 0.04, 0, zx, zy, zz, zr, 0, 0, 0, 0.04, 1.65, 1.7);                            // offener Eingang
      f(dach, zier, L / 2 + 0.06, 0.04, 0.74, zx, zy, zz, zr, 0.45, 0, 0, 0.04, 1.6, 0.55);                          // zurückgeschlagene Türen
      f(dach, zier, L / 2 + 0.06, 0.04, -0.74, zx, zy, zz, zr, -0.45, 0, 0, 0.04, 1.6, 0.55);
      [-1, 1].forEach(function (e) {                                                                               // Zeltstangen, Abspannleinen und Heringe
        o = ort(e * (L / 2 + 0.05), 0, zx, zz, zr); stab(o[0], zy, o[1], o[0], zy + HH + 0.3, o[1], 0xcfcfcf, 0.06);
        o2 = ort(e * (L / 2 + 1.5), 0, zx, zz, zr); stab(o[0], zy + HH + 0.1, o[1], o2[0], zy + 0.05, o2[1], SEIL, 0.025);
        K.form(kasten, 0x555555, o2[0], zy + 0.1, o2[1], 0, 0, 0.5, 0.05, 0.3, 0.05);
        [-1, 1].forEach(function (s2) {
          o = ort(e * L * 0.42, s2 * B * 0.3, zx, zz, zr); o2 = ort(e * L * 0.42, s2 * (B / 2 + 0.9), zx, zz, zr);
          stab(o[0], zy + HH * 0.42, o[1], o2[0], zy + 0.05, o2[1], SEIL, 0.025);
          K.form(kasten, 0x555555, o2[0], zy + 0.1, o2[1], 0, 0, 0, 0.05, 0.3, 0.05);
        });
      });
      k(1.9, 0.09, 0.62, nr ? 0xd94f6a : 0x3f8f3a, L / 2 - 0.5, 0.1, 0.3, zx, zy, zz, zr);                            // Schlafsack schaut heraus
      k(0.4, 0.14, 0.5, 0xf4f0e6, L / 2 - 1.2, 0.17, 0.3, zx, zy, zz, zr);                                           // Kissen
      k(0.5, 0.6, 0.36, nr ? 0x7a4fb0 : 0xd0a020, L / 2 + 0.7, 0.3, -1.25, zx, zy, zz, zr, 0.4);                      // Rucksack
      k(0.4, 0.2, 0.3, nr ? 0x5f3b8a : 0xa87e10, L / 2 + 0.7, 0.68, -1.25, zx, zy, zz, zr, 0.4);
      k(0.13, 0.26, 0.28, 0x7a4a26, L / 2 + 0.75, 0.13, 1.0, zx, zy, zz, zr, 0.2); k(0.13, 0.26, 0.28, 0x7a4a26, L / 2 + 0.72, 0.13, 1.22, zx, zy, zz, zr, -0.15);   // Stiefel vor dem Zelt
      o = ort(L / 2 + 0.2, B / 2 + 0.5, zx, zz, zr); stab(o[0], zy, o[1], o[0], zy + 1.5, o[1], DUNKEL, 0.06);      // Laterne am Stock
      K.form(kasten, 0x333333, o[0] + 0.14, zy + 1.34, o[1], 0, 0, 0, 0.16, 0.26, 0.16); K.form(kasten, 0xffd75a, o[0] + 0.14, zy + 1.33, o[1], 0, 0, 0, 0.12, 0.16, 0.18);
      stab(o[0], zy + 1.48, o[1], o[0] + 0.2, zy + 1.48, o[1], DUNKEL, 0.04);
      sperre(zx, zz, 1.7);
    });
    // Wimpelkette zwischen zwei Stangen über dem Platz
    var WIMPEL = [0xd94f6a, 0xffd75a, 0x2d7fc0, 0x3f8f3a, 0xe8742c], w0 = [FEUER.x + 3.4, FEUER.z - 5.2], w1 = [FEUER.x + 3.4, FEUER.z + 6.6];
    [w0, w1].forEach(function (w) { var wy0 = h(w[0], w[1]); stab(w[0], wy0, w[1], w[0], wy0 + 3.3, w[1], DUNKEL, 0.09); sperre(w[0], w[1], 0.25); });
    var wya = h(w0[0], w0[1]) + 3.2, wyb = h(w1[0], w1[1]) + 3.2;
    for (i = 0; i < 16; i++) {
      var t0 = i / 16, t1 = (i + 1) / 16, tm = (t0 + t1) / 2, haeng = function (t) { return wya + (wyb - wya) * t - 0.7 * Math.sin(t * Math.PI); };
      stab(w0[0], haeng(t0), w0[1] + (w1[1] - w0[1]) * t0, w0[0], haeng(t1), w0[1] + (w1[1] - w0[1]) * t1, SEIL, 0.03);
      K.form(dach, WIMPEL[i % 5], w0[0], haeng(tm) - 0.02, w0[1] + (w1[1] - w0[1]) * tm, 0, Math.PI, 0, 0.03, 0.5, 0.42);   // Dreieck mit der Spitze nach unten
    }
    // Holzstapel unter einem kleinen Dach, Hackklotz mit Axt
    var hx = FEUER.x - 1.5, hz = FEUER.z - 9.5, hy = h(hx, hz);
    for (i = 0; i < 15; i++) {
      var reihe = Math.floor(i / 5);
      K.form(walze, i % 2 ? 0x8a6a46 : 0x7a5a3a, hx, hy + 0.16 + reihe * 0.29, hz + (i % 5 - 2) * 0.3 + (reihe % 2) * 0.14, 0, 0, Math.PI / 2, 0.15, 1.5, 0.15);
      K.form(walze, 0xd9b98a, hx + 0.76, hy + 0.16 + reihe * 0.29, hz + (i % 5 - 2) * 0.3 + (reihe % 2) * 0.14, 0, 0, Math.PI / 2, 0.12, 0.02, 0.12);
    }
    [[-0.7, -0.85], [0.7, -0.85], [0.7, 0.85], [-0.7, 0.85]].forEach(function (e) { stab(hx + e[0], hy, hz + e[1], hx + e[0], hy + 1.35, hz + e[1], DUNKEL, 0.1); });
    K.form(dach, 0x5b4a44, hx, hy + 1.3, hz, Math.PI / 2, 0, 0, 2.1, 0.45, 1.9);
    sperre(hx, hz, 1.2);
    var ax = hx + 2.6, az = hz + 0.8, ay = h(ax, az);
    K.form(walze, 0x7a5a3a, ax, ay + 0.25, az, 0, 0, 0, 0.36, 0.5, 0.36); K.form(walze, 0xd9b98a, ax, ay + 0.51, az, 0, 0, 0, 0.33, 0.02, 0.33);
    stab(ax - 0.05, ay + 0.52, az, ax + 0.45, ay + 1.05, az + 0.1, 0xa57a4c, 0.05); K.form(kasten, 0x9aa0a6, ax - 0.02, ay + 0.6, az, 0, 0, 0.8, 0.26, 0.14, 0.04);
    sperre(ax, az, 0.5);
    // Picknicktisch mit Tellern und Bechern, eine Kiste Äpfel
    var px = FEUER.x - 0.5, pz = FEUER.z + 8.2, py = h(px, pz), pr = 0.35;
    k(2.2, 0.08, 0.95, HELL, 0, 0.78, 0, px, py, pz, pr);
    [-1, 1].forEach(function (e) {
      k(2.2, 0.07, 0.34, HELL, 0, 0.45, e * 0.85, px, py, pz, pr);
      [-0.8, 0.8].forEach(function (lx) { k(0.1, 0.78, 0.1, DUNKEL, lx, 0.39, e * 0.3, px, py, pz, pr); k(0.1, 0.45, 0.1, DUNKEL, lx, 0.22, e * 0.85, px, py, pz, pr); k(0.08, 0.08, 1.9, DUNKEL, lx, 0.4, 0, px, py, pz, pr); });
    });
    [[-0.6, 0.2, 0xd94f6a], [0.1, -0.2, 0x2d7fc0], [0.7, 0.15, 0xffd75a]].forEach(function (e) {
      f(walze, 0xf4f0e6, e[0], 0.83, e[1], px, py, pz, pr, 0, 0, 0, 0.17, 0.02, 0.17); f(walze, e[2], e[0] + 0.25, 0.88, e[1] + 0.1, px, py, pz, pr, 0, 0, 0, 0.05, 0.12, 0.05);
    });
    f(walze, 0x2f6f8f, -0.15, 0.94, 0.25, px, py, pz, pr, 0, 0, 0, 0.09, 0.24, 0.09);                                  // Kanne
    sperre(px, pz, 1.3);
    o = ort(1.9, 0.9, px, pz, pr); var ky = h(o[0], o[1]);
    K.form(kasten, 0xb0854f, o[0], ky + 0.18, o[1], 0.5, 0, 0, 0.7, 0.36, 0.5);
    for (i = 0; i < 6; i++) K.form(kugel, i % 2 ? 0xd0021b : 0x9bc53d, o[0] + (i % 3 - 1) * 0.17, ky + 0.4, o[1] + (i < 3 ? -0.1 : 0.1), 0, 0, 0, 0.09, 0.09, 0.09);
    // Wäscheleine mit Handtüchern
    var l0 = [FEUER.x + 9.5, FEUER.z - 2.5], l1 = [FEUER.x + 10.5, FEUER.z + 2.2], ly0 = h(l0[0], l0[1]), ly1 = h(l1[0], l1[1]);
    stab(l0[0], ly0, l0[1], l0[0], ly0 + 1.9, l0[1], DUNKEL, 0.08); stab(l1[0], ly1, l1[1], l1[0], ly1 + 1.9, l1[1], DUNKEL, 0.08);
    stab(l0[0], ly0 + 1.8, l0[1], l1[0], ly1 + 1.8, l1[1], SEIL, 0.025);
    var lr = Math.atan2(-(l1[1] - l0[1]), l1[0] - l0[0]);
    [[0.22, 0xd94f6a, 0.8], [0.5, 0xf4f0e6, 0.6], [0.76, 0x2d7fc0, 0.9]].forEach(function (e) {
      K.form(kasten, e[1], l0[0] + (l1[0] - l0[0]) * e[0], (ly0 + ly1) / 2 + 1.8 - e[2] / 2, l0[1] + (l1[1] - l0[1]) * e[0], lr, 0, 0, 0.7, e[2], 0.03);
    });
    // ein Kanu am Seeufer, kieloben auf zwei Böcken, mit Paddel
    var cx = FEUER.x - 8.5, cz = FEUER.z + 3.5, cy = h(cx, cz), cr = 1.25;
    f(kugel, 0xc8402c, 0, 0.62, 0, cx, cy, cz, cr, 0, 0, 0, 2.3, 0.3, 0.45);
    k(3.6, 0.05, 0.1, 0xf4f0e6, 0, 0.92, 0, cx, cy, cz, cr);
    [-1.2, 1.2].forEach(function (lx) { k(0.1, 0.5, 0.9, DUNKEL, lx, 0.25, 0, cx, cy, cz, cr); });
    o = ort(0, 0.9, cx, cz, cr); stab(o[0] - 0.9, cy + 0.08, o[1] - 0.3, o[0] + 0.8, cy + 0.08, o[1] + 0.3, 0xa57a4c, 0.05); K.form(kasten, 0xa57a4c, o[0] + 0.95, cy + 0.08, o[1] + 0.35, -0.33, 0, 0, 0.5, 0.03, 0.2);
    sperre(cx, cz, 1.5);
    // Schild am Zeltweg (die Schrift malt js/ausritt.js darauf)
    var schx = SCHILD.x, schz = SCHILD.z, schy = h(schx, schz);
    [-0.75, 0.75].forEach(function (e) { K.form(walze, DUNKEL, schx, schy + 1.2, schz + e, 0, 0, 0, 0.08, 2.4, 0.08); });
    K.form(kasten, HOLZ, schx, schy + 1.95, schz, Math.PI / 2, 0, 0, 2.3, 1.0, 0.1);
    K.form(dach, 0x5b4a44, schx, schy + 2.48, schz, Math.PI / 2, 0, 0, 2.7, 0.3, 0.5);
    sperre(schx, schz, 0.5);

    // ----- Hochsitz an der Hirschlichtung: vier Beine, Leiter, Kanzel mit Dach -----
    var Hs = HOCHSITZ, hsy = h(Hs.x, Hs.z), hb = Hs.blick;
    [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]].forEach(function (e) { k(0.16, Hs.hoch + 0.2, 0.16, DUNKEL, e[0], Hs.hoch / 2, e[1], Hs.x, hsy, Hs.z, hb); });
    k(1.9, 0.12, 1.9, HELL, 0, Hs.hoch, 0, Hs.x, hsy, Hs.z, hb);
    k(1.9, 0.9, 0.08, HOLZ, 0, Hs.hoch + 0.5, -0.95, Hs.x, hsy, Hs.z, hb); k(0.08, 0.9, 1.9, HOLZ, -0.95, Hs.hoch + 0.5, 0, Hs.x, hsy, Hs.z, hb); k(0.08, 0.9, 1.9, HOLZ, 0.95, Hs.hoch + 0.5, 0, Hs.x, hsy, Hs.z, hb);
    k(1.9, 0.45, 0.08, HOLZ, 0, Hs.hoch + 0.25, 0.95, Hs.x, hsy, Hs.z, hb);
    [-0.8, 0.8].forEach(function (lx) { [-0.8, 0.8].forEach(function (lz) { k(0.1, 1.5, 0.1, DUNKEL, lx, Hs.hoch + 1.0, lz, Hs.x, hsy, Hs.z, hb); }); });
    K.form(dach, 0x4f5966, Hs.x, hsy + Hs.hoch + 1.75, Hs.z, hb, 0, 0, 2.3, 0.6, 2.3);
    var lcs = Math.cos(hb), lsn = Math.sin(hb);
    K.form(kasten, HOLZ, Hs.x - lsn * 1.5, hsy + Hs.hoch / 2, Hs.z - lcs * 1.5, hb - Math.PI / 2, 0, -0.33, 0.08, Hs.hoch + 0.6, 0.6);   // Leiter
    sperre(Hs.x, Hs.z, 1.2);

    // ----- Wegweiser an der Kreuzung und Bank am Seeblick -----
    var wx = KREUZUNG[0] - 4, wz = KREUZUNG[1] - 4, wy = h(wx, wz);
    K.form(walze, DUNKEL, wx, wy + 1.2, wz, 0, 0, 0, 0.08, 2.4, 0.08);
    WEISER.forEach(function (b) {                                                                                // drei Bretter mit Spitze, die Schrift malt js/ausritt.js darauf
      K.form(kasten, 0xf2e6c8, wx + Math.sin(b[0]) * 0.85, wy + b[1], wz + Math.cos(b[0]) * 0.85, b[0] + Math.PI / 2, 0, 0, 1.5, 0.32, 0.05);
      K.form(kasten, 0xf2e6c8, wx + Math.sin(b[0]) * 1.6, wy + b[1], wz + Math.cos(b[0]) * 1.6, b[0] + Math.PI / 2, 0, Math.PI / 4, 0.226, 0.226, 0.05);
    });
    sperre(wx, wz, 0.3);
    var sb = PLAETZE.seeblick, sby = h(sb.x, sb.z);
    k(2.0, 0.1, 0.5, HELL, 0, 0.5, 0, sb.x, sby, sb.z, 0); k(0.1, 0.5, 0.4, DUNKEL, -0.8, 0.25, 0, sb.x, sby, sb.z, 0); k(0.1, 0.5, 0.4, DUNKEL, 0.8, 0.25, 0, sb.x, sby, sb.z, 0);
    k(2.0, 0.4, 0.08, HELL, 0, 0.85, -0.25, sb.x, sby, sb.z, 0);

    // ----- Unterholz: Farne, bemooste Steine, Baumstümpfe, liegende Stämme, Pilze und Beerenbüsche -----
    // Ein echter Wald ist unten nicht leer. Alles wird nach einem festen Zufall verteilt (jedes Mal gleich), nicht auf
    // Wegen und Plätzen, und in dieselbe Form geklebt wie der Rest (kostet keinen Zeichenaufruf).
    var uz = 4711, hn = function (x, z) { return typeof LAND !== 'undefined' && LAND.netzHoehe ? LAND.netzHoehe(x, z) : h(x, z); };
    function uzuf() { uz = (uz * 16807) % 2147483647; return uz / 2147483647; }
    function amWeg(x, z) {
      for (var w = 0; w < WEGE.length; w++) { var P = WEGE[w].p || WEGE[w][1] || []; for (var q = 0; q < P.length - 1; q++) {
        var ax = P[q][0], az = P[q][1], bx = P[q + 1][0] - ax, bz = P[q + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
        if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 4.5) return true; } }
      return false;
    }
    var GRUEN = [0x3f8a3a, 0x4c9a40, 0x357a34, 0x5aa646], gesetzt = 0;
    for (var u = 0; u < 4000 && gesetzt < 620; u++) {
      var ux = R.x0 + uzuf() * (R.x1 - R.x0), uzz = R.z0 + uzuf() * (R.z1 - R.z0), art = uzuf(), dreh = uzuf() * 6.283, gr = 0.75 + uzuf() * 0.6;
      if (dichte(ux, uzz) < 0.25 || platzBei(ux, uzz, 3) || amWeg(ux, uzz)) continue;
      if (Math.pow((ux - SEE.x) / (SEE.rx + 4), 2) + Math.pow((uzz - SEE.z) / (SEE.rz + 4), 2) < 1) continue;
      var uy = hn(ux, uzz); gesetzt++;
      if (art < 0.5) {                                                           // Farn: zwei flache, breite Wedel-Büschel
        K.form(kegel, GRUEN[gesetzt % 4], ux, uy + 0.3 * gr, uzz, dreh, Math.PI, 0, 0.75 * gr, 0.6 * gr, 0.75 * gr);
        K.form(kegel, GRUEN[(gesetzt + 1) % 4], ux + 0.25, uy + 0.2 * gr, uzz + 0.2, dreh + 1, Math.PI, 0.25, 0.5 * gr, 0.4 * gr, 0.5 * gr);
      } else if (art < 0.63) {                                                   // Stein mit Mooskappe
        K.form(kugel, 0x80867c, ux, uy + 0.12 * gr, uzz, dreh, 0, 0, 0.55 * gr, 0.36 * gr, 0.45 * gr);
        K.form(kegel, 0x5d8f3c, ux, uy + 0.44 * gr, uzz, dreh, 0, 0, 0.42 * gr, 0.12 * gr, 0.34 * gr);
      } else if (art < 0.73) {                                                   // Baumstumpf mit hellem Schnitt
        K.form(walze, 0x5a3a22, ux, uy + 0.2 * gr, uzz, dreh, 0, 0, 0.34 * gr, 0.45 * gr, 0.34 * gr);
        K.form(kasten, 0xc9a26a, ux, uy + 0.43 * gr, uzz, dreh, 0, 0, 0.4 * gr, 0.02, 0.4 * gr);
        sperre(ux, uzz, 0.3 * gr);
      } else if (art < 0.80) {                                                   // liegender Stamm, oben bemoost
        var sl = 2.6 + uzuf() * 2.2, cs = Math.cos(dreh), sn = Math.sin(dreh);
        K.form(walze, 0x6a4a2c, ux, uy + 0.24, uzz, dreh, 0, Math.PI / 2, 0.27, sl, 0.27);
        K.form(kasten, 0x5d8f3c, ux, uy + 0.47, uzz, dreh, 0, 0, sl * 0.7, 0.06, 0.26);
        for (var sq = -1; sq <= 1; sq++) sperre(ux + cs * sq * sl * 0.33, uzz - sn * sq * sl * 0.33, 0.32);
      } else if (art < 0.91) {                                                   // drei Pilze: roter oder brauner Hut
        var hut = uzuf() < 0.5 ? 0xc8402c : 0x9a6a3c;
        for (var pz2 = 0; pz2 < 3; pz2++) {
          var mx2 = ux + Math.sin(dreh + pz2 * 2.1) * 0.22, mz2 = uzz + Math.cos(dreh + pz2 * 2.1) * 0.22, mh = (0.13 + 0.06 * pz2) * gr;
          K.form(kasten, 0xf3ead6, mx2, uy + mh / 2, mz2, 0, 0, 0, 0.035, mh, 0.035);
          K.form(kegel, hut, mx2, uy + mh + 0.03, mz2, 0, 0, 0, 0.09 * gr, 0.07 * gr, 0.09 * gr);
        }
      } else {                                                                   // Heidelbeerbusch
        K.form(kugel, 0x2f6a35, ux, uy + 0.22 * gr, uzz, dreh, 0, 0, 0.6 * gr, 0.36 * gr, 0.55 * gr);
      }
    }
  }

  // Sitzplätze für js/ausritt.js (wie SITZE dort): Baumstämme am Feuer, Bänke in der Hütte, Bank am Seeblick
  function sitze() {
    var L = BAENKE.map(function (b) { return { x: b[0] - Math.sin(b[2]) * 0.06, z: b[1] - Math.cos(b[2]) * 0.06, pose: 'stamm', kurs: b[2], fx: 1.0, fz: 0, text: '🪵 Auf den Baumstamm setzen', feuer: true }; });      // oben auf dem Stamm, nicht darin
    var cs = Math.cos(HUETTE.dreh), sn = Math.sin(HUETTE.dreh), lx = -0.4, lz = -1.15;
    L.push({ x: HUETTE.x + lx * cs + lz * sn, z: HUETTE.z - lx * sn + lz * cs, pose: 'bank', kurs: HUETTE.dreh, fx: 0.9, fz: 0, text: '🪑 In der Schutzhütte ausruhen', huette: true });
    L.push({ x: PLAETZE.seeblick.x, z: PLAETZE.seeblick.z + 0.05, pose: 'bank', kurs: Math.PI, fx: 0.75, fz: 0, text: '🪑 Auf die Bank am Seeblick setzen' });
    return L;
  }

  return {
    NAME: NAME, R: R, PLAETZE: PLAETZE, FEUER: FEUER, ZELTE: ZELTE, SCHILD: SCHILD, schilder: schilder, TURM: TURM, HOCHSITZ: HOCHSITZ, HUETTE: HUETTE, WEGE: WEGE,
    drin: drin, dichte: dichte, tiefe: tiefe, platzBei: platzBei, baeume: baeume, baue: baue, sitze: sitze
  };
})();
