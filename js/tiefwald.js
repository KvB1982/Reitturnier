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
    var ZELTE = [[527, -121, 0.5, 0xe8742c], [529, -107, -0.3, 0x3f8f3a], [525, -95, 0.9, 0x2d7fc0]];   // x, z, Drehung, Farbe
  // Baumstämme ums Feuer: x, z, Blickrichtung (zum Feuer hin)
  var BAENKE = [0.3, 2.4, 4.5].map(function (a) { return [FEUER.x + Math.sin(a) * 2.6, FEUER.z + Math.cos(a) * 2.6, a + Math.PI]; });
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

    // ----- Zeltplatz: drei Zelte, Feuerstelle mit Steinen, Baumstämme zum Sitzen, Holzstapel, Schild -----
    var fy = h(FEUER.x, FEUER.z);
    for (i = 0; i < 10; i++) { var wi = i / 10 * Math.PI * 2; K.form(kugel, 0x8d9299, FEUER.x + Math.sin(wi) * 0.95, fy + 0.08, FEUER.z + Math.cos(wi) * 0.95, wi, 0, 0, 0.26, 0.2, 0.22); }
    K.form(kasten, 0x3a3430, FEUER.x, fy + 0.02, FEUER.z, 0, 0, 0, 1.5, 0.04, 1.5);                              // Asche
    BAENKE.forEach(function (b) {
      var by = h(b[0], b[1]);
      K.form(walze, 0x6b4a2a, b[0], by + 0.24, b[1], b[2], 0, Math.PI / 2, 0.26, 2.0, 0.26);
    });
    ZELTE.forEach(function (Z) {
      var zy = h(Z[0], Z[1]);
      K.form(dach, Z[3], Z[0], zy, Z[1], Z[2], 0, 0, 2.6, 1.45, 2.3);                                              // Zeltplane (First längs)
      K.form(kasten, 0x2b2b2b, Z[0] + Math.sin(Z[2] + Math.PI / 2) * 1.31, zy + 0.45, Z[1] + Math.cos(Z[2] + Math.PI / 2) * 1.31, Z[2], 0, 0, 0.06, 0.9, 0.7);   // Eingang
      sperre(Z[0], Z[1], 1.3);
    });
    var hx = FEUER.x + 6, hz = FEUER.z - 8, hy = h(hx, hz);                                                         // Holzstapel
    for (i = 0; i < 9; i++) K.form(walze, i % 2 ? 0x8a6a46 : 0x7a5a3a, hx, hy + 0.16 + Math.floor(i / 3) * 0.28, hz + (i % 3 - 1) * 0.3 + (Math.floor(i / 3) % 2) * 0.14, 0, 0, Math.PI / 2, 0.15, 1.6, 0.15);
    sperre(hx, hz, 0.9);
    var schx = 538, schz = -112, schy = h(schx, schz);
    K.form(walze, DUNKEL, schx, schy + 0.9, schz, 0, 0, 0, 0.07, 1.8, 0.07);
    K.form(kasten, 0xf2e6c8, schx, schy + 1.8, schz, Math.PI / 2, 0, 0, 1.6, 0.8, 0.08);
    sperre(schx, schz, 0.3);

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
    [[0.3, 0xf2e6c8, 2.1], [-0.9, 0xf2e6c8, 1.7], [2.0, 0xf2e6c8, 1.3]].forEach(function (b) { K.form(kasten, b[1], wx + Math.sin(b[0]) * 0.5, wy + b[2], wz + Math.cos(b[0]) * 0.5, b[0] + Math.PI / 2, 0, 0, 1.1, 0.22, 0.05); });
    sperre(wx, wz, 0.3);
    var sb = PLAETZE.seeblick, sby = h(sb.x, sb.z);
    k(2.0, 0.1, 0.5, HELL, 0, 0.5, 0, sb.x, sby, sb.z, 0); k(0.1, 0.5, 0.4, DUNKEL, -0.8, 0.25, 0, sb.x, sby, sb.z, 0); k(0.1, 0.5, 0.4, DUNKEL, 0.8, 0.25, 0, sb.x, sby, sb.z, 0);
    k(2.0, 0.4, 0.08, HELL, 0, 0.85, -0.25, sb.x, sby, sb.z, 0);
  }

  // Sitzplätze für js/ausritt.js (wie SITZE dort): Baumstämme am Feuer, Bänke in der Hütte, Bank am Seeblick
  function sitze() {
    var L = BAENKE.map(function (b) { return { x: b[0] + Math.sin(b[2]) * 0.1, z: b[1] + Math.cos(b[2]) * 0.1, pose: 'sitzen', kurs: b[2], fx: 1.0, fz: 0, text: '🪵 Auf den Baumstamm setzen', feuer: true }; });
    var cs = Math.cos(HUETTE.dreh), sn = Math.sin(HUETTE.dreh), lx = -0.4, lz = -1.15;
    L.push({ x: HUETTE.x + lx * cs + lz * sn, z: HUETTE.z - lx * sn + lz * cs, pose: 'bank', kurs: HUETTE.dreh, fx: 0.9, fz: 0, text: '🪑 In der Schutzhütte ausruhen', huette: true });
    L.push({ x: PLAETZE.seeblick.x, z: PLAETZE.seeblick.z + 0.05, pose: 'bank', kurs: Math.PI, fx: 0.75, fz: 0, text: '🪑 Auf die Bank am Seeblick setzen' });
    return L;
  }

  return {
    NAME: NAME, R: R, PLAETZE: PLAETZE, FEUER: FEUER, ZELTE: ZELTE, TURM: TURM, HOCHSITZ: HOCHSITZ, HUETTE: HUETTE, WEGE: WEGE,
    drin: drin, dichte: dichte, tiefe: tiefe, platzBei: platzBei, baeume: baeume, baue: baue, sitze: sitze
  };
})();
