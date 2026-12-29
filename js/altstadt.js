// =====================================================================
//  ALTSTADT  -  Lindenau ist ein kleines Städtchen (seit 29.12.2026)
//  Kristian: „Dorf soll noch gemütlicher werden, wie eine Altstadt, mit engen Gassen, Marktplatz, Kirche, usw.“
//
//  Hier steht der Stadtplan und hier werden die Häuser gebaut. Alles aus einfachen Formen, die js/land.js zu
//  wenigen großen Formen zusammenklebt (K = der Kleber aus js/land.js). So bleiben die vielen Häuser billig.
//
//  Gerechnet wird in Stadt-Metern: Die Kirchgasse ist die Achse (z = 0), x zeigt nach Osten zum Stadttor,
//  z nach Süden. welt(x, z) macht daraus Land-Meter. Der Marktplatz liegt nördlich der Kirchgasse.
//
//  Eine neue Häuserzeile ist eine Zeile in ZEILEN. Kein neuer Code.
// =====================================================================
var ALTSTADT = (function () {
  'use strict';

  // ---------- Der Stadtplan ----------
  var O = [113, -289.5], DREH = -0.19, CS = Math.cos(DREH), SN = Math.sin(DREH);      // Mitte und Drehung der Stadt im Land
  var MITTE = [3, -19];                          // Mitte des Marktplatzes (Brunnen, Maibaum, Marktstände, js/dorfleben.js)
  var S = 0, N = Math.PI, W = -Math.PI / 2, OST = Math.PI / 2;      // wohin die Haustür schaut
  // blick = wohin die Türen schauen, front = die Linie der Hauswände, von … bis = Anfang und Ende der Zeile, tief = Tiefe der Häuser
  // haeuser = feste Häuser der Reihe nach (b = Breite), sonst werden Häuser ausgewürfelt. offen = [Anfang, Ende]: dort steht kein Nachbar
  var ZEILEN = [
    { name: 'Markt West', blick: OST, front: -22, von: -34, bis: -4, tief: 8, haeuser: [{ b: 12.5, art: 'rathaus' }, { b: 8.2 }, { b: 9.3, art: 'eis' }] },
    { name: 'Markt Ost', blick: W, front: 18, von: -34, bis: -4, tief: 8, haeuser: [{ b: 10.5, art: 'baeckerei' }, { b: 9 }, { b: 10.5, art: 'cafe' }] },
    { name: 'Kirchgasse', blick: N, front: 4.2, von: -38, bis: -9.7, tief: 8.4 },
    { name: 'Kirchgasse', blick: N, front: 4.2, von: -6.5, bis: 17.8, tief: 8.4 },
    { name: 'Kirchgasse', blick: N, front: 4.2, von: 21, bis: 30, tief: 8.4 },
    { name: 'Brunnengasse', blick: N, front: 16.2, von: -38, bis: -9.7, tief: 7.6 },
    { name: 'Brunnengasse', blick: N, front: 16.2, von: -6.5, bis: 17.8, tief: 7.6 },
    { name: 'Brunnengasse', blick: N, front: 16.2, von: 21, bis: 43, tief: 7.6 },
    { name: 'Hutmachergasse', blick: OST, front: -33.2, von: -34, bis: -4, tief: 7.6 },
    { name: 'Hutmachergasse', blick: OST, front: -33.2, von: -62, bis: -38, tief: 7.6 },
    { name: 'Hutmachergasse', blick: W, front: -30, von: -62, bis: -38, tief: 7.8 },
    { name: 'Am Kirchplatz', blick: OST, front: -12, von: -62, bis: -38, tief: 8 },
    { name: 'Am Kirchplatz', blick: W, front: 8.2, von: -62, bis: -38, tief: 8 },
    { name: 'Rosengasse', blick: S, front: -66, von: -40, bis: 14, tief: 7.6 }
  ];
  var KIRCHE = [-2, -49];                        // Mitte des Kirchenschiffs, der Turm schaut zum Markt
  var TOR = 36;                                  // das Stadttor steht hier über der Kirchgasse
  // die Gassen, auf denen die Leute gehen (js/dorfleben.js)
  var GASSEN = [
    [[-31.6, 0], [-31.6, -36], [-31.6, -64]], [[-31.6, -64], [15, -64]], [[-9.6, -36], [-9.6, -64]], [[5.8, -36], [5.8, -64]], [[-31.6, -36], [16, -36]],
    [[-8.1, 0], [-8.1, 14.4]], [[19.4, 0], [19.4, 14.4]], [[-37, 14.4], [42, 14.4]], [[-4, 0], [-4, -36]], [[-19, 0], [-19, -36]], [[15.6, 0], [15.6, -36]], [[-19, -19], [-4, -19]]
  ];
  // Pflaster: x0, z0, x1, z1
  var PFLASTER = [[-33.4, -66.2, 18.2, -2.7], [18, -14, 32, -2.7], [-38.4, 2.7, 32, 4.4], [-9.9, 4.3, -6.3, 24.5], [17.6, 4.3, 21.2, 24.5], [-38.4, 12.4, 43, 16.4]];
  // freistehende Laternen: am Markt und an den Ecken der Gassen
  var LATERNEN = [[-14, -6.4], [15.4, -5.2], [-19.6, -33], [15.6, -33], [-2, -5], [-29.4, -5], [-11, -35], [7.4, -35], [-31, -63], [0, -64.8], [-7, 15.8], [20.2, 15.8], [30, 3.4], [-36, 3.4]];

  // Läden mit Schaufenster, Markise und Schild. art = in dieses Haus kann man hineingehen (js/stadtleben.js), die anderen sind nur zum Anschauen.
  // Ein neuer Laden ist eine Zeile hier: bild und text stehen auf dem Schild, tuch = Farben der Markise.
  var LAEDEN_LISTE = [
    { id: 'baeckerei', bild: '🥨', text: 'Bäckerei Korn', tuch: [0xc98a3c, 0xfff6e0], grund: '#7a4a1e' },
    { id: 'cafe', bild: '☕', text: 'Café Himbeere', tuch: [0xb0345a, 0xfff6e0], grund: '#8a2648' },
    { id: 'eis', bild: '🍦', text: 'Eisdiele Schleck', tuch: [0x4fb6b2, 0xfff6e0], grund: '#1f7a78' },
    { id: 'buch', bild: '📚', text: 'Bücherwurm', tuch: [0x35678f, 0xf2ead6], grund: '#274c6b' },
    { id: 'spiel', bild: '🧸', text: 'Spielzeugkiste', tuch: [0xd8443a, 0xf5d34a], grund: '#b03028' },
    { id: 'hut', bild: '🎩', text: 'Hutmacherei', tuch: [0x5a4a7a, 0xf2ead6], grund: '#44365f' },
    { id: 'uhr', bild: '🕰️', text: 'Uhrmacher Tick', tuch: [0x6b5a3a, 0xf2ead6], grund: '#4d3f27' },
    { id: 'blume', bild: '🌷', text: 'Blumenstübchen', tuch: [0x4a8a4a, 0xffe3ee], grund: '#2f6b35' },
    { id: 'schuh', bild: '👢', text: 'Schusterei', tuch: [0x8a5a33, 0xf2ead6], grund: '#5f3c20' },
    { id: 'gast', bild: '🍲', text: 'Zum goldenen Ross', tuch: [0x9a7a2a, 0xf2ead6], grund: '#6b5216' },
    { id: 'rathaus', bild: '🏛️', text: 'Rathaus', tuch: null, grund: '#3a3f4a' }
  ];
  function laden(id) { for (var i = 0; i < LAEDEN_LISTE.length; i++) if (LAEDEN_LISTE[i].id === id) return LAEDEN_LISTE[i]; return null; }

  function welt(x, z) { return [O[0] + x * CS + z * SN, O[1] - x * SN + z * CS]; }
  function lokal(x, z) { x -= O[0]; z -= O[1]; return [x * CS - z * SN, x * SN + z * CS]; }
  // gehört dieser Punkt zur Altstadt? (dann baut js/land.js hier kein Dorfhaus)
  function gebiet(x, z) { var q = lokal(x, z); return q[1] > -84 && q[1] < 34 && q[0] > -47 && q[0] < 58 - Math.max(0, -q[1]) * 0.42; }

  // Der Grundriss: Häuser, Kirche, Laternen in Land-Metern. wurf = der Würfel des Dorfs (js/land.js)
  function plan(P, wurf) {
    var m = welt(MITTE[0], MITTE[1]), k = welt(KIRCHE[0], KIRCHE[1]), kd = DREH + Math.PI;
    P.platz = { x: m[0], z: m[1], dreh: 0, b: 23, t: 23 };
    P.kirche = { x: k[0], z: k[1], dreh: kd, R: { x: k[0] - Math.sin(kd) * 2.9, z: k[1] - Math.cos(kd) * 2.9, dreh: kd, b: 11, t: 26.4 } };
    P.raeume = {}; P.wandlampen = []; P.gassen = GASSEN.map(function (g) { return g.map(function (q) { return welt(q[0], q[1]); }); });
    ZEILEN.forEach(function (Z) {
      var liste = Z.haeuser, lang = Z.bis - Z.von, n, i, sum = 0;
      if (!liste) {                              // Breiten auswürfeln, bis die Zeile genau voll ist
        n = Math.max(1, Math.round(lang / 7)); liste = [];
        for (i = 0; i < n; i++) { var b = 0.8 + wurf() * 0.45; liste.push({ b: b }); sum += b; }
        liste.forEach(function (h) { h.b *= lang / sum; });
      }
      var auf = Z.von, laengsX = Z.blick === N || Z.blick === S;
      liste.forEach(function (h, nr) {
        var mi = auf + h.b / 2, tief = Z.tief, zurueck = tief / 2, vx = Math.sin(Z.blick), vz = Math.cos(Z.blick);
        var lx = laengsX ? mi : Z.front - vx * zurueck, lz = laengsX ? Z.front - vz * zurueck : mi, q = welt(lx, lz);
        // links und rechts vom Haus (von der Tür aus gesehen): steht dort ein Nachbar?
        var erstes = nr === 0, letztes = nr === liste.length - 1, plus = Z.blick === S || Z.blick === W;       // plus: die Hausachse x läuft wie die Zeile
        var H = { x: q[0], z: q[1], dreh: DREH + Z.blick, b: h.b, t: tief, strasse: Z.name, art: h.art || null,
          freiL: plus ? erstes : letztes, freiR: plus ? letztes : erstes, stadt: true, vor: 1.1,
          stock: h.art === 'rathaus' ? 3 : h.art ? 2 : wurf() < 0.4 ? 3 : 2, stil: Math.floor(wurf() * 100), farbe: Math.floor(wurf() * 100), dach: Math.floor(wurf() * 100), saat: 1 + Math.floor(wurf() * 1e6) };
        H.R = { x: H.x, z: H.z, dreh: H.dreh, b: H.b, t: H.t };
        P.haeuser.push(H); P.belegt.push(H.R);
        if (h.art && h.art !== 'rathaus') P.raeume[h.art] = H;
        if (h.art) H.laden = h.art;
        auf += h.b;
      });
    });
    // Laternen: Eine, die in einem Haus stünde, lassen wir weg (dort hängt eine an der Wand)
    P.laternen = LATERNEN.map(function (q) { return welt(q[0], q[1]); }).filter(function (q) {
      return !P.haeuser.some(function (H) { var dx = q[0] - H.x, dz = q[1] - H.z, c = Math.cos(H.dreh), s = Math.sin(H.dreh); return Math.abs(dx * c - dz * s) < H.b / 2 + 0.3 && Math.abs(dx * s + dz * c) < H.t / 2 + 0.3; });
    });
    // die übrigen Läden: verteilt auf die breiten Häuser an der Kirchgasse, der Hutmachergasse und am Kirchplatz
    var frei = LAEDEN_LISTE.slice(3, -1), wo = P.haeuser.filter(function (H) { return !H.art && H.b > 6.3 && H.strasse !== 'Brunnengasse' && H.strasse !== 'Rosengasse'; }), jeder = Math.max(1, wo.length / frei.length);
    frei.forEach(function (L, i) { var H = wo[Math.floor(i * jeder)]; if (H) H.laden = L.id; });
    // Wandlaternen an jedem dritten Haus
    P.haeuser.forEach(function (H, i) { if (i % 3 === 1 || H.art) { H.lampe = true; var v = H.t / 2 + 0.9; P.wandlampen.push([H.x + Math.sin(H.dreh) * v, H.z + Math.cos(H.dreh) * v, 4.2]); } });
    kistenMerken(P);
    return P;
  }

  // ---------- Kamera in engen Gassen (js/ausritt.js) ----------
  // Alle Häuser stehen gerade im Stadtplan. Deshalb reicht je Haus ein Rechteck [x0, z0, x1, z1] in Stadt-Metern.
  var kisten = [];
  function kistenMerken(P) {
    kisten = P.haeuser.filter(function (H) { return H.stadt; }).concat([P.kirche.R]).map(function (H) {
      var q = lokal(H.x, H.z), quer = Math.abs(Math.sin(H.dreh - DREH)) > 0.7, b = (quer ? H.t : H.b) / 2 + 0.25, t = (quer ? H.b : H.t) / 2 + 0.25;
      return [q[0] - b, q[1] - t, q[0] + b, q[1] + t];
    });
  }
  // Wie weit ist es von hier in Richtung w bis zur nächsten Hauswand? (höchstens bis)
  function freiWeit(x, z, w, bis) {
    var q = lokal(x, z), rx = Math.sin(w - DREH), rz = Math.cos(w - DREH), best = bis;
    for (var i = 0; i < kisten.length; i++) {
      var k = kisten[i], a = rx ? (k[0] - q[0]) / rx : -1e9, b = rx ? (k[2] - q[0]) / rx : 1e9, c = rz ? (k[1] - q[1]) / rz : -1e9, d = rz ? (k[3] - q[1]) / rz : 1e9;
      if (!rx && (q[0] < k[0] || q[0] > k[2]) || !rz && (q[1] < k[1] || q[1] > k[3])) continue;
      var rein = Math.max(Math.min(a, b), Math.min(c, d)), raus = Math.min(Math.max(a, b), Math.max(c, d));
      if (raus > Math.max(rein, 0) && rein < best) best = Math.max(0, rein);
    }
    return best;
  }
  // Wie eng ist es hier? 0 = Platz, 1 = schmale Gasse. laengs = die Richtungen, in die die Gasse läuft
  function enge(x, z) {
    var L = [], breit = 99;
    for (var i = 0; i < 2; i++) {
      var w = DREH + i * Math.PI / 2, a = freiWeit(x, z, w, 9), b = freiWeit(x, z, w + Math.PI, 9); breit = Math.min(breit, a + b);
      if (a > 5) L.push(w); if (b > 5) L.push(w + Math.PI);
    }
    return { eng: Math.max(0, Math.min(1, (9.5 - breit) / 2.5)), laengs: L };
  }

  // ---------- Farben ----------
  var WAENDE = [0xf6e3b8, 0xf3c9a0, 0xe9b9a0, 0xf7efd9, 0xcfdcc4, 0xc8d8e4, 0xf1d27e, 0xe7c4b4, 0xe8e0cf, 0xf4d9c8];
  var DAECHER = [0xa9432f, 0x9a3f2c, 0xb4553a, 0x8a3324, 0xa24a35, 0x7a4a3c];
  var LAEDEN = [0x3f7a4a, 0x35678f, 0x8a3a2c, 0x6b4a2a, 0x4a7f86];
  var BLUETEN = [0xe8413c, 0xe84393, 0xf5c518, 0xffffff, 0xb46fd0];
  var BALKEN = 0x5a3a22, STEIN = 0xb7ae9e, FENSTER_AN = 0x2f4a66, FENSTER_AUS = 0x27405a, LAMPE = 0xfff2b0, EISEN = 0x2a2a2a;

  // ---------- Ein Stadthaus ----------
  // K = Kleber für das ganze Haus, form = die einfachen Formen aus js/land.js, H = der Eintrag aus dem Stadtplan
  function stadthaus(K, H, y, form) {
    var saat = H.saat;
    function w() { saat = (saat * 16807 + 12345) % 2147483647; return saat / 2147483647; }
    var x = H.x, z = H.z, dr = H.dreh, b = H.b, t = H.t, sh = 2.75, unten = 3.1, stock = H.stock;
    var rathaus = H.art === 'rathaus', L = H.laden && !rathaus ? laden(H.laden) : null, stil = rathaus ? 'fach' : H.art ? (H.art === 'eis' ? 'putz' : 'fach') : H.stil < 45 ? 'fach' : H.stil < 70 ? 'putz' : H.stil < 84 ? 'treppe' : 'traufe';
    var wand = rathaus ? 0xf7efd9 : H.art === 'cafe' ? 0xf7e6cf : H.art === 'eis' ? 0xf4d9c8 : H.art === 'baeckerei' ? 0xf6e3b8 : WAENDE[H.farbe % WAENDE.length], dach = DAECHER[H.dach % DAECHER.length], fl = LAEDEN[(H.farbe * 7 + H.dach) % LAEDEN.length];
    var fach = stil === 'fach', kragt = fach ? 0.24 : 0, wandUnten = fach && w() < 0.7 || rathaus ? STEIN : wand, i, f, u;
    function k(br, ho, ti, farbe, lx, ly, lz) { K.kasten(br, ho, ti, farbe, lx, ly, lz, x, y, z, dr); }
    function kreis(geo, farbe, lx, ly, lz, sx, sy, sz, rx, ry, rz) { K.form(geo, farbe, x + lx * Math.cos(dr) + lz * Math.sin(dr), y + ly, z - lx * Math.sin(dr) + lz * Math.cos(dr), dr + (ry || 0), rx || 0, rz || 0, sx, sy, sz, 'YXZ'); }
    function vorne(f) { return t / 2 + kragt * f; }
    function hoch(f) { return f === 0 ? 0.25 : 0.25 + unten + (f - 1) * sh; }       // Unterkante des Stockwerks
    var oben = hoch(stock);
    // Wände: Sockel und Stockwerke, die oberen ragen beim Fachwerk ein Stück über die Gasse
    k(b - 0.02, 0.45, t + 0.12, 0x9a9184, 0, 0.225, 0);
    k(b - 0.02, unten, t, wandUnten, 0, hoch(0) + unten / 2, 0);
    for (f = 1; f < stock; f++) k(b - 0.02 - (f % 2) * 0.01, sh, t + kragt * f, wand, 0, hoch(f) + sh / 2, kragt * f / 2);
    if (fach) for (f = 1; f < stock; f++) { k(b, 0.26, 0.2, BALKEN, 0, hoch(f) + 0.05, vorne(f) - 0.02); for (i = 0; i < Math.round(b / 0.9); i++) k(0.16, 0.18, 0.3, 0x4a2f1b, -b / 2 + 0.45 + i * (b - 0.9) / (Math.round(b / 0.9) - 1), hoch(f) - 0.16, vorne(f) - 0.05); }       // Balkenköpfe unter dem Vorsprung
    // Was im Schaufenster steht, passt zum Laden: Brote, Torten, Eisbecher, Bücher, Hüte, Uhren, Blumen, Stiefel, Bälle, Krüge
    function auslage(id, nr, lx, ly, lz) {
      var B = [0xc0392b, 0x2f7a4d, 0x2a5fa0, 0xe0a92e, 0x8a4a8a, 0xe8705a], f1 = B[nr % 6], f2 = B[(nr + 3) % 6], KU = form.kugel, WA = form.walze;
      if (id === 'baeckerei') { if (nr % 2) kreis(KU, 0xc98a3c, lx, ly + 0.09, lz, 0.16, 0.09, 0.1); else { kreis(WA, 0xf2e6cf, lx, ly + 0.02, lz, 0.13, 0.03, 0.12); kreis(KU, 0xb5702e, lx, ly + 0.09, lz, 0.1, 0.08, 0.09); } }
      else if (id === 'cafe') { kreis(WA, 0xffffff, lx, ly + 0.05, lz, 0.05, 0.1, 0.05); kreis(WA, 0xffffff, lx, ly + 0.11, lz, 0.15, 0.02, 0.13); kreis(WA, [0xf28a9c, 0x6b3f22, 0xf6e3a0][nr % 3], lx, ly + 0.19, lz, 0.12, 0.14, 0.11); kreis(WA, 0xfff6f0, lx, ly + 0.27, lz, 0.125, 0.03, 0.115); }
      else if (id === 'eis') { kreis(WA, 0xffffff, lx, ly + 0.08, lz, 0.07, 0.16, 0.07); kreis(KU, [0xf28a9c, 0x9fe0c0, 0xf6e3a0, 0x6fbdf0][nr % 4], lx - 0.03, ly + 0.2, lz, 0.075); kreis(KU, [0x6b3f22, 0xf7ec5a, 0xf28a9c][nr % 3], lx + 0.05, ly + 0.24, lz, 0.07); }
      else if (id === 'buch') { [0, 1, 2].forEach(function (m) { k(0.05, 0.26 + (m + nr) % 3 * 0.04, 0.18, B[(nr + m) % 6], lx - 0.07 + m * 0.065, ly + 0.15, lz); }); }
      else if (id === 'hut') { kreis(WA, f1, lx, ly + 0.09, lz, 0.17, 0.02, 0.15); kreis(WA, f1, lx, ly + 0.18, lz, 0.1, nr % 2 ? 0.2 : 0.13, 0.1); kreis(WA, 0xf2ead6, lx, ly + 0.12, lz, 0.105, 0.04, 0.105); k(0.05, 0.1, 0.05, 0x6b4a2a, lx, ly + 0.05, lz); }
      else if (id === 'uhr') { k(0.24, 0.3, 0.12, 0x8a5a33, lx, ly + 0.16, lz); kreis(WA, 0xfffaf0, lx, ly + 0.2, lz + 0.07, 0.085, 0.02, 0.085, Math.PI / 2); k(0.012, 0.07, 0.01, 0x222222, lx, ly + 0.225, lz + 0.085); k(0.05, 0.012, 0.01, 0x222222, lx + 0.022, ly + 0.2, lz + 0.085); }
      else if (id === 'blume') { kreis(WA, 0xb5651d, lx, ly + 0.07, lz, 0.08, 0.14, 0.08); kreis(KU, 0x3f8f3a, lx, ly + 0.2, lz, 0.12, 0.1, 0.11); [0, 1, 2].forEach(function (m) { kreis(KU, nr % 2 ? 0xe84393 : 0xf5c518, lx - 0.07 + m * 0.07, ly + 0.28 + (m % 2) * 0.03, lz + 0.03, 0.045); }); }
      else if (id === 'schuh') { [-0.06, 0.06].forEach(function (m) { k(0.08, 0.26, 0.09, nr % 2 ? 0x5a3a22 : 0x2a1c12, lx + m, ly + 0.15, lz - 0.03); k(0.08, 0.07, 0.18, nr % 2 ? 0x5a3a22 : 0x2a1c12, lx + m, ly + 0.05, lz + 0.02); }); }
      else if (id === 'spiel') { if (nr % 3 === 0) { kreis(KU, f1, lx, ly + 0.12, lz, 0.12); kreis(WA, 0xffffff, lx, ly + 0.12, lz, 0.122, 0.03, 0.122); } else if (nr % 3 === 1) { kreis(KU, 0xa8713f, lx, ly + 0.11, lz, 0.1, 0.11, 0.08); kreis(KU, 0xa8713f, lx, ly + 0.27, lz, 0.075); [-0.06, 0.06].forEach(function (m) { kreis(KU, 0x8a5a33, lx + m, ly + 0.33, lz, 0.03); }); } else { k(0.13, 0.13, 0.13, f1, lx - 0.04, ly + 0.07, lz); k(0.13, 0.13, 0.13, f2, lx + 0.02, ly + 0.2, lz); } }
      else { kreis(WA, 0xb9c0c8, lx, ly + 0.11, lz, 0.075, 0.2, 0.075); kreis(WA, 0xfff6e0, lx, ly + 0.22, lz, 0.078, 0.03, 0.078); }
    }
    // Fenster
    var n = Math.max(2, Math.round(b / 2.5)), tuer = rathaus ? 2 : Math.floor(w() * n), blumen = w() < 0.65, klapp = !fach || w() < 0.4;
    H.tuerX = L ? 0 : -b / 2 + (tuer + 0.5) * b / n;                 // wo die Haustür ist (an Halloween klingelt man dort, js/feste.js)
    function fenster(lx, ly, vorn, seite, gross) {
      var lz = vorn ? vorn : -t / 2, s = vorn ? 1 : -1, br = gross ? 1.3 : 0.92, ho = 1.35;
      k(br + 0.24, ho + 0.24, 0.08, fach ? BALKEN : 0xffffff, lx, ly, lz + s * 0.03);
      k(br, ho, 0.1, w() < 0.7 ? FENSTER_AN : FENSTER_AUS, lx, ly, lz + s * 0.04);
      k(0.06, ho, 0.12, 0xffffff, lx, ly, lz + s * 0.045); k(br, 0.06, 0.12, 0xffffff, lx, ly + 0.2, lz + s * 0.045);
      if (!vorn) return;
      k(br + 0.34, 0.08, 0.24, 0xe2dacb, lx, ly - ho / 2 - 0.12, lz + 0.1);
      if (klapp && !gross && b / n > 2) [-1, 1].forEach(function (q) { k(0.4, ho + 0.1, 0.07, fl, lx + q * (br / 2 + 0.31), ly, lz + 0.05); });
      if (blumen && ly > 3 && w() < 0.75) blumenkasten(lx, ly - ho / 2 - 0.05, lz + 0.2, br);
    }
    function blumenkasten(lx, ly, lz, br) {
      k(br + 0.1, 0.2, 0.24, 0x7a4a2a, lx, ly, lz); k(br, 0.14, 0.26, 0x4d8a3c, lx, ly + 0.14, lz);
      var bf = BLUETEN[Math.floor(w() * BLUETEN.length)]; for (var q = 0; q < 5; q++) k(0.15, 0.15, 0.15, q % 2 ? bf : 0xffffff === bf ? 0xe8413c : bf, lx - br / 2 + 0.1 + q * (br - 0.2) / 4, ly + 0.23 + (q % 2) * 0.06, lz + 0.06 + (q % 2) * 0.03);
    }
    for (f = 1; f < stock; f++) for (i = 0; i < n; i++) fenster(-b / 2 + (i + 0.5) * b / n, hoch(f) + 1.45, vorne(f), 0, false);
    for (f = 0; f < stock; f++) for (i = 0; i < Math.max(1, n - 1); i++) fenster(-b / 2 + (i + 0.5) * b / Math.max(1, n - 1), hoch(f) + 1.6, 0, 0, false);
    [[H.freiL, -1], [H.freiR, 1]].forEach(function (e) {
      if (!e[0]) return;
      for (f = 0; f < stock; f++) [-0.25, 0.25].forEach(function (q) { var lx = e[1] * b / 2, ly = hoch(f) + 1.55, lz = q * t; k(0.08, 1.5, 1.1, fach ? BALKEN : 0xffffff, lx + e[1] * 0.02, ly, lz); k(0.1, 1.26, 0.86, w() < 0.6 ? FENSTER_AN : FENSTER_AUS, lx + e[1] * 0.03, ly, lz); k(0.12, 1.26, 0.06, 0xffffff, lx + e[1] * 0.035, ly, lz); });
      if (fach) for (f = 1; f < stock; f++) { k(0.07, 0.2, t, BALKEN, e[1] * (b / 2 + 0.01), hoch(f) + 0.08, 0); [-0.48, 0, 0.48].forEach(function (q) { k(0.07, sh, 0.18, BALKEN, e[1] * (b / 2 + 0.01), hoch(f) + sh / 2, q * t); }); }
    });
    // Fachwerk vorn: Pfosten, Riegel und schräge Streben
    if (fach) for (f = 1; f < stock; f++) {
      var vz = vorne(f) + 0.015;
      for (i = 0; i <= n; i++) k(0.2, sh, 0.07, BALKEN, Math.max(-b / 2 + 0.1, Math.min(b / 2 - 0.1, -b / 2 + i * b / n)), hoch(f) + sh / 2, vz);
      k(b, 0.16, 0.07, BALKEN, 0, hoch(f) + 0.62, vz); k(b, 0.2, 0.07, BALKEN, 0, hoch(f) + sh - 0.1, vz);
      for (i = 0; i < n; i++) if ((i + f) % 2 === 0 || n < 3) { var mx = -b / 2 + (i + 0.5) * b / n; if (b / n > 2) { [-1, 1].forEach(function (q) { var lx = mx + q * (b / n / 2 - 0.3); kreis(form.kasten, BALKEN, lx, hoch(f) + 0.36, vz, 0.13, 0.62, 0.07, 0, 0, q * 0.75); }); } }
    }
    // Erdgeschoss: Tür und Fenster – oder ein Laden mit Schaufenster und Markise
    if (rathaus) {
      // Laubengang: vier runde Bögen, darunter die große Tür
      for (i = 0; i < 4; i++) { var ax = -b / 2 + (i + 0.5) * b / 4; k(2.2, 2.0, 0.1, 0x5f5648, ax, 1.25, t / 2 + 0.02); kreis(form.walze, 0x5f5648, ax, 2.25, t / 2 + 0.02, 1.1, 0.1, 1.1, Math.PI / 2, 0, 0); }
      for (i = 0; i <= 4; i++) k(0.62, 2.3, 0.4, 0xc9c0ae, Math.max(-b / 2 + 0.32, Math.min(b / 2 - 0.32, -b / 2 + i * b / 4)), 1.4, t / 2 + 0.12);
      [0, 1, 2, 3].forEach(function (q) { var ax2 = -b / 2 + (q + 0.5) * b / 4; if (q === 2) { k(1.5, 2.4, 0.14, 0x6b3f22, ax2, 1.45, t / 2 + 0.05); k(0.06, 2.4, 0.16, 0x4a2a18, ax2, 1.45, t / 2 + 0.06); } else { k(1.1, 1.5, 0.12, FENSTER_AN, ax2, 1.7, t / 2 + 0.05); k(0.07, 1.5, 0.14, 0xffffff, ax2, 1.7, t / 2 + 0.06); } });
    } else if (L) {
      // Ladentür in der Mitte (dort geht man hinein), links und rechts Schaufenster, darüber die Markise
      var br2 = b / 2 - 1.35, hz = L.id === 'cafe' ? 0x7a2f3f : L.id === 'eis' ? 0xffffff : 0x5a3a22, c2 = 0;
      k(1.6, 2.6, 0.1, hz, 0, 1.5, t / 2 + 0.03); k(1.25, 2.35, 0.12, hz === 0xffffff ? 0x4fb6b2 : 0x3f2a1a, 0, 1.42, t / 2 + 0.05); k(0.9, 1.45, 0.14, FENSTER_AN, 0, 1.8, t / 2 + 0.05); k(0.07, 0.3, 0.22, 0xd4af37, 0.5, 1.3, t / 2 + 0.06); k(1.9, 0.12, 0.7, 0xaaa294, 0, 0.12, t / 2 + 0.35);
      [-1, 1].forEach(function (q) {
        var mx2 = q * (b / 4 + 0.32), j;
        k(br2, 2.1, 0.1, hz, mx2, 1.6, t / 2 + 0.03); k(br2 - 0.24, 1.72, 0.12, FENSTER_AN, mx2, 1.62, t / 2 + 0.05);
        for (j = 1; j < 3; j++) k(0.06, 1.72, 0.14, hz, mx2 - br2 / 2 + j * br2 / 3, 1.62, t / 2 + 0.055);
        k(br2, 0.1, 0.36, hz, mx2, 0.72, t / 2 + 0.16);
        for (j = 0; j < 6; j++) auslage(L.id, j + H.saat, mx2 - br2 / 2 + 0.25 + j * (br2 - 0.5) / 5, 0.77, t / 2 + 0.2);
        var streifen = Math.max(4, Math.round(br2 / 0.42));
        for (j = 0; j < streifen; j++) { var sx2 = mx2 - br2 / 2 + (j + 0.5) * br2 / streifen; kreis(form.kasten, L.tuch[j % 2], sx2, 2.92, t / 2 + 0.6, br2 / streifen, 0.05, 1.25, 0.3); k(br2 / streifen, 0.2, 0.04, L.tuch[(j + 1) % 2], sx2, 2.66, t / 2 + 1.2); }
      });
    } else {
      var mitLaden = false;
      for (i = 0; i < n; i++) {
        var fx = -b / 2 + (i + 0.5) * b / n;
        if (i === tuer) {
          k(1.35, 2.5, 0.1, fach ? BALKEN : 0xd8cfbd, fx, 1.5, t / 2 + 0.03); k(1.05, 2.25, 0.12, [0x6b3f22, 0x2f5a4a, 0x7a2f2a, 0x34567a][Math.floor(w() * 4)], fx, 1.42, t / 2 + 0.05);
          k(0.7, 0.45, 0.14, LAMPE, fx, 2.2, t / 2 + 0.05); k(0.07, 0.07, 0.2, 0xd4af37, fx + 0.38, 1.35, t / 2 + 0.06);
          k(1.5, 0.22, 0.6, 0xaaa294, fx, 0.11, t / 2 + 0.3);
        } else fenster(fx, 1.85, t / 2, 0, mitLaden);
      }
      // ein Blumentopf neben der Tür
      if (w() < 0.6) { H.topf = tuer ? -1 : 1; var tx = -b / 2 + (tuer + 0.5) * b / n + (tuer ? -0.95 : 0.95); kreis(form.walze, 0xb5651d, tx, 0.24, t / 2 + 0.42, 0.24, 0.46, 0.24); kreis(form.kugel, 0x4d8a3c, tx, 0.68, t / 2 + 0.42, 0.34, 0.36, 0.34); [0, 2.1, 4.2].forEach(function (q) { kreis(form.kugel, BLUETEN[(H.farbe + 1) % 5], tx + Math.cos(q) * 0.2, 0.86, t / 2 + 0.42 + Math.sin(q) * 0.2, 0.1, 0.1, 0.1); }); }
    }
    // Dach
    var dh, vx = kragt * (stock - 1), mz = vx / 2, tt = t + vx;
    if (stil === 'traufe') {
      dh = t * 0.62;
      form.dach(K, x + Math.sin(dr) * mz, y + oben, z + Math.cos(dr) * mz, dr, b, dh, tt, dach, wand, 0.75);
      for (i = 0; i < Math.max(1, Math.round(b / 3.6)); i++) {        // Gauben
        var gx = -b / 2 + (i + 0.5) * b / Math.max(1, Math.round(b / 3.6)), gz = tt / 2 + mz - 1.15;
        k(1.35, 1.35, 1.7, wand, gx, oben + 1.0, gz); form.dach(K, x + gx * Math.cos(dr) + gz * Math.sin(dr), y + oben + 1.67, z - gx * Math.sin(dr) + gz * Math.cos(dr), dr + Math.PI / 2, 1.8, 0.75, 1.35, dach, wand, 0.35);
        k(0.95, 0.95, 0.08, 0xffffff, gx, oben + 1.05, gz + 0.87); k(0.72, 0.74, 0.1, FENSTER_AN, gx, oben + 1.05, gz + 0.88); k(0.05, 0.74, 0.12, 0xffffff, gx, oben + 1.05, gz + 0.885);
      }
    } else {
      dh = b * (rathaus ? 0.52 : 0.66) + 0.4;
      form.dach(K, x + Math.sin(dr) * mz, y + oben, z + Math.cos(dr) * mz, dr + Math.PI / 2, tt, dh, b, dach, wand, stil === 'treppe' ? 0.06 : 0.3);
      var gv = tt / 2 + mz + 0.02, reihen = Math.floor((dh - 1.2) / 2.1);
      if (stil === 'treppe') {
        for (i = 0; i < 5; i++) { var sb = b * (1 - i / 5) + 0.1; k(sb, dh / 5 + 0.36, 0.34, wand, 0, oben + dh / 5 * i + dh / 10 + 0.18, gv - 0.12); k(sb + 0.12, 0.1, 0.46, 0xd8cfbd, 0, oben + dh / 5 * (i + 1) + 0.38, gv - 0.12); }
        gv += 0.06;
      }
      for (f = 0; f <= reihen; f++) {                                     // Fenster im Giebel, nach oben immer weniger
        var gy = oben + 1.05 + f * 2.0, platz = b * (1 - (gy + 0.9 - oben) / dh), wie = Math.max(0, Math.floor(platz / 1.7)); if (!wie && f === 0) wie = 1; if (wie > 3) wie = 3;
        for (i = 0; i < wie; i++) { var wx = (i - (wie - 1) / 2) * 1.75; k(1.0, 1.15, 0.08, fach ? BALKEN : 0xffffff, wx, gy, gv); k(0.76, 0.92, 0.1, w() < 0.6 ? FENSTER_AN : FENSTER_AUS, wx, gy, gv + 0.01); k(0.05, 0.92, 0.12, 0xffffff, wx, gy, gv + 0.015); }
        if (fach) k(b * (1 - (f * 2.0) / dh) - 0.1, 0.2, 0.08, BALKEN, 0, oben + 0.08 + f * 2.0, gv);
      }
      if (fach) [-1, 1].forEach(function (q) { var l = Math.hypot(b / 2, dh) * 0.93, a = Math.atan2(dh, b / 2); kreis(form.kasten, BALKEN, q * b / 4 * 0.98, oben + dh / 2 - 0.14, gv, l, 0.17, 0.08, 0, 0, -q * a); });
    }
    // Schornstein
    var cx = b * (w() < 0.5 ? 0.22 : -0.22), cy = oben + dh * (stil === 'traufe' ? 0.7 : 0.62); k(0.62, 1.7, 0.62, 0x9a4a35, cx, cy, -t * 0.2); k(0.78, 0.14, 0.78, 0x8a847a, cx, cy + 0.88, -t * 0.2);
    // Rathaus: Uhr im Giebel, Türmchen auf dem First, Balkon mit Blumen und Fahnen
    if (rathaus) {
      kreis(form.walze, 0xffffff, 0, oben + dh * 0.62, tt / 2 + mz + 0.12, 0.85, 0.1, 0.85, Math.PI / 2, 0, 0); kreis(form.walze, 0x1f2a44, 0, oben + dh * 0.62, tt / 2 + mz + 0.16, 0.72, 0.1, 0.72, Math.PI / 2, 0, 0); k(0.07, 0.55, 0.06, 0xe9c65a, 0, oben + dh * 0.62 + 0.2, tt / 2 + mz + 0.24); k(0.4, 0.07, 0.06, 0xe9c65a, 0.17, oben + dh * 0.62, tt / 2 + mz + 0.24);
      k(1.7, 2.2, 1.7, 0xf7efd9, 0, oben + dh + 0.5, 0); [-1, 1].forEach(function (q) { k(0.9, 1.1, 1.74, 0x3a3f4a, 0, oben + dh + 0.8, 0); k(1.74, 1.1, 0.9, 0x3a3f4a, 0, oben + dh + 0.8, 0); });
      kreis(new THREE.ConeGeometry(1.5, 2.6, 4), 0x4f7f70, 0, oben + dh + 2.9, 0, 1, 1, 1, 0, Math.PI / 4, 0); kreis(form.kugel, 0xd4af37, 0, oben + dh + 4.3, 0, 0.16, 0.16, 0.16);
      var by = hoch(1) + 0.12, bz = vorne(1) + 0.55; k(5.2, 0.16, 1.1, 0xc9c0ae, 0, by, bz); k(5.2, 0.08, 0.08, 0x4a2f1b, 0, by + 0.95, bz + 0.5); for (i = 0; i <= 12; i++) k(0.07, 0.9, 0.07, 0x4a2f1b, -2.56 + i * 5.12 / 12, by + 0.5, bz + 0.5);
      blumenkasten(-1.4, by + 0.7, bz + 0.7, 2.2); blumenkasten(1.4, by + 0.7, bz + 0.7, 2.2);
      [[-1, 0xe8413c, 0xffffff], [1, 0x2a6fd6, 0xf5c518]].forEach(function (e) { kreis(form.walze, 0xf4f1e8, e[0] * 4.4, hoch(1) + 2.4, vorne(1) + 0.75, 0.045, 2.0, 0.045, 0.9, 0, 0); k(0.05, 1.5, 0.62, e[1], e[0] * 4.4, hoch(1) + 2.0, vorne(1) + 0.95); k(0.05, 1.5, 0.62, e[2], e[0] * 4.4, hoch(1) + 2.0, vorne(1) + 1.57); });
    }
    // der eiserne Arm für das Ladenschild
    if (L) { k(0.05, 0.05, 1.5, EISEN, -b / 2 + 0.5, 4.22, t / 2 + 0.75); k(0.05, 0.1, 0.05, EISEN, -b / 2 + 0.5, 4.19, t / 2 + 0.72); k(0.05, 0.1, 0.05, EISEN, -b / 2 + 0.5, 4.19, t / 2 + 1.36); }
    // Wandlaterne
    if (H.lampe) { var lx3 = b / 2 - 0.35, ly3 = 2.85; k(0.06, 0.06, 0.7, EISEN, lx3, ly3 + 0.3, t / 2 + 0.35); k(0.3, 0.08, 0.3, EISEN, lx3, ly3 + 0.2, t / 2 + 0.62); k(0.22, 0.34, 0.22, LAMPE, lx3, ly3, t / 2 + 0.62); k(0.28, 0.06, 0.28, EISEN, lx3, ly3 - 0.2, t / 2 + 0.62); }
    return { oben: oben, dh: dh };
  }

  // ---------- Das Stadttor über der Kirchgasse ----------
  function stadttor(K, y, form, sperreKasten) {
    var m = welt(TOR, 0), dr = DREH + OST, st = 0xb9ad98, i;
    function k(br, ho, ti, farbe, lx, ly, lz) { K.kasten(br, ho, ti, farbe, lx, ly, lz, m[0], y, m[1], dr); }
    [-1, 1].forEach(function (s) {
      k(1.9, 5.4, 5, st, s * 4.35, 2.7, 0); k(2.1, 0.7, 5.2, 0x9a9184, s * 4.35, 0.35, 0);
      for (i = 0; i < 6; i++) k(0.5 + (i % 2) * 0.35, 0.42, 5.12, 0xcbbfa9, s * (5.3 - 0.25 - (i % 2) * 0.17), 1.0 + i * 0.78, 0);          // Ecksteine
      var q = welt(TOR, 0 - s * 4.35); if (sperreKasten) sperreKasten(q[0], q[1], dr, 1.9, 5);
    });
    // der Bogen: schräge Stücke in den oberen Ecken, darüber der Turm mit Fachwerk
    [-1, 1].forEach(function (s) { K.form(form.kasten, st, m[0] - Math.sin(dr) * 0 + Math.cos(dr) * s * 2.95, y + 5.0, m[1] - Math.sin(dr) * s * 2.95, dr, 0, s * -0.75, 1.9, 1.0, 4.96); });
    k(10.6, 1.0, 5, st, 0, 5.9, 0); k(10.9, 0.28, 5.3, 0xcbbfa9, 0, 6.5, 0);
    k(10.2, 3.2, 4.7, 0xf3e3c0, 0, 8.2, 0);
    [-1, 1].forEach(function (s) {
      var zz = s * 2.37; [-5, -2.5, 0, 2.5, 5].forEach(function (lx) { k(0.22, 3.2, 0.07, BALKEN, lx, 8.2, zz); }); [6.75, 7.5, 9.7].forEach(function (ly) { k(10.2, 0.2, 0.07, BALKEN, 0, ly, zz); });
      [-3.75, -1.25, 1.25, 3.75].forEach(function (lx) { k(1.05, 1.35, 0.08, BALKEN, lx, 8.55, zz + s * 0.01); k(0.82, 1.12, 0.1, FENSTER_AN, lx, 8.55, zz + s * 0.02); k(0.05, 1.12, 0.12, 0xffffff, lx, 8.55, zz + s * 0.025); });
      k(0.07, 3.2, 0.2, BALKEN, s * 5.11, 8.2, 0); k(0.07, 0.2, 4.7, BALKEN, s * 5.11, 7.5, 0);
      k(1.5, 1.5, 0.1, 0xffffff, 0, 5.75, s * 2.52); k(1.2, 1.2, 0.12, 0xc0392b, 0, 5.75, s * 2.52); k(0.3, 0.9, 0.14, 0xe9c65a, 0, 5.75, s * 2.52); k(0.8, 0.28, 0.14, 0xe9c65a, 0, 5.9, s * 2.52);       // Wappen
      k(0.24, 0.36, 0.24, LAMPE, s * 3.15, 3.6, 2.75); k(0.32, 0.08, 0.32, EISEN, s * 3.15, 3.82, 2.75); k(0.24, 0.36, 0.24, LAMPE, s * 3.15, 3.6, -2.75); k(0.32, 0.08, 0.32, EISEN, s * 3.15, 3.82, -2.75);
    });
    form.dach(K, m[0], y + 9.8, m[1], dr, 10.2, 4.2, 4.7, 0x9a3f2c, 0xf3e3c0, 0.9);
    k(1.5, 1.8, 1.5, 0xf7efd9, 0, 14.3, 0); k(0.8, 0.9, 1.54, 0x3a3f4a, 0, 14.5, 0); k(1.54, 0.9, 0.8, 0x3a3f4a, 0, 14.5, 0); K.form(new THREE.ConeGeometry(1.4, 2.8, 4), 0x4f7f70, m[0], y + 16.6, m[1], dr + Math.PI / 4); K.form(form.kugel, 0xd4af37, m[0], y + 18.1, m[1], 0, 0, 0, 0.17);
    // Stadtmauer links und rechts vom Tor
    [[TOR, -7.2, 3.9], [TOR, 6.6, 2.6]].forEach(function (e) { var q = welt(e[0], e[1]); K.kasten(e[2], 3.4, 1.1, st, 0, 1.7, 0, q[0], y, q[1], dr); K.kasten(e[2], 0.24, 1.4, 0x9a3f2c, 0, 3.5, 0, q[0], y, q[1], dr); if (sperreKasten) sperreKasten(q[0], q[1], dr, e[2], 1.1); });
  }

  // ---------- Der große Marktbrunnen: Becken, Säule und oben ein Pferd ----------
  function brunnen(K, bx, y, bz, form) {
    var st = 0xc4baa6, i;
    K.form(form.walze, 0x9a9184, bx, y + 0.12, bz, 0, 0, 0, 2.5, 0.24, 2.5);
    for (i = 0; i < 8; i++) { var w = i * Math.PI / 4; K.form(form.kasten, st, bx + Math.sin(w) * 1.75, y + 0.62, bz + Math.cos(w) * 1.75, w, 0, 0, 1.5, 0.8, 0.26); K.form(form.kasten, 0xd8cfbd, bx + Math.sin(w) * 1.76, y + 1.05, bz + Math.cos(w) * 1.76, w, 0, 0, 1.6, 0.1, 0.38); }
    K.form(form.walze, 0x4aa3d8, bx, y + 0.84, bz, 0, 0, 0, 1.68, 0.1, 1.68);
    K.form(form.walze, st, bx, y + 1.5, bz, 0, 0, 0, 0.34, 2.0, 0.34); K.form(form.walze, st, bx, y + 1.95, bz, 0, 0, 0, 0.85, 0.16, 0.85); K.form(form.walze, 0x7cc4ea, bx, y + 2.05, bz, 0, 0, 0, 0.74, 0.06, 0.74); K.form(form.walze, 0xd8cfbd, bx, y + 2.6, bz, 0, 0, 0, 0.42, 0.18, 0.42);
    [0, 1, 2, 3].forEach(function (q) { var w2 = q * Math.PI / 2 + 0.4; K.form(form.walze, 0xbfe6fa, bx + Math.sin(w2) * 1.0, y + 1.42, bz + Math.cos(w2) * 1.0, w2, 0.22, 0, 0.035, 1.05, 0.035); });       // vier Wasserstrahlen
    // das steigende Pferd aus Bronze
    var br = 0x6f8f78; function p(lx, ly, lz, sx, sy, sz, rx) { K.form(form.kugel, br, bx + lx, y + 2.7 + ly, bz + lz, 0, rx || 0, 0, sx, sy, sz); }
    p(0, 0.72, -0.02, 0.2, 0.44, 0.24, 0.5); p(0, 0.4, -0.16, 0.2, 0.24, 0.26); p(0, 1.18, 0.24, 0.12, 0.34, 0.15, 0.35); p(0, 1.46, 0.44, 0.1, 0.12, 0.25, 0.5); p(0, 1.22, 0.12, 0.05, 0.32, 0.12, 0.35);
    [-1, 1].forEach(function (s) { p(s * 0.12, 0.18, -0.14, 0.07, 0.3, 0.08, -0.2); p(s * 0.1, 0.86, 0.34, 0.06, 0.08, 0.26, -0.3); p(s * 0.1, 0.72, 0.52, 0.05, 0.17, 0.05, 0.3); p(s * 0.05, 1.62, 0.34, 0.03, 0.08, 0.03); }); p(0, 0.35, -0.42, 0.06, 0.34, 0.08, -0.4);
  }

  // ---------- Alles bauen (js/land.js ruft das auf) ----------
  // form = { kasten, walze, kugel, dach } aus js/land.js, meld = { sperre, kasten, huelle } = Hindernisse melden.
  // huelle(art) gibt einen eigenen Kleber für ein Haus, in das man hineingehen kann: Drinnen wird es unsichtbar (js/stadtleben.js).
  function baue(K, P, y, form, meld) {
    // Pflaster in den Gassen und auf dem Markt
    PFLASTER.forEach(function (R, n) { var q = welt((R[0] + R[2]) / 2, (R[1] + R[3]) / 2); K.kasten(R[2] - R[0], 0.3, R[3] - R[1], 0xb9b2a4, 0, -0.04 - n * 0.004, 0, q[0], y, q[1], DREH); });
    var kg = welt(-3.3, 0); K.kasten(75.5, 0.3, 5.5, 0xb9b2a4, 0, 0.0, 0, kg[0], y, kg[1], DREH);        // die Kirchgasse, mit einer Reihe dunkler Randsteine
    [-2.72, 2.72].forEach(function (z) { var r = welt(-3.3, z); K.kasten(75.5, 0.32, 0.2, 0x8f8878, 0, 0, 0, r[0], y, r[1], DREH); });
    // Rinnen: eine Reihe flacher Steine in der Mitte der engen Gassen
    [[-31.6, -66, -31.6, -2.8], [-31, -64, 14, -64], [-8.1, 4.4, -8.1, 16], [19.4, 4.4, 19.4, 16], [-38, 14.4, 42, 14.4]].forEach(function (e) { var q = welt((e[0] + e[2]) / 2, (e[1] + e[3]) / 2); K.kasten(Math.abs(e[2] - e[0]) + 0.35, 0.02, Math.abs(e[3] - e[1]) + 0.35, 0x8f8878, 0, 0.115, 0, q[0], y, q[1], DREH); });
    P.haeuser.forEach(function (H) {
      if (!H.stadt) return;
      var KH = H.art && H.art !== 'rathaus' && meld.huelle ? meld.huelle(H.art) : null;
      stadthaus(KH || K, H, y, form);
      if (KH) return;                                        // um diese Wände kümmert sich js/stadtleben.js
      if (meld.kasten) meld.kasten(H.x, H.z, H.dreh, H.b, H.t); else meld.sperre(H.x, H.z, Math.min(H.b, H.t) / 2);
    });
    stadttor(K, y, form, meld.kasten);
  }

  // So viel höher als der Boden liegt das Pflaster (sonst stünden alle bis zu den Knöcheln in den Steinen)
  function bodenY(x, z) {
    var dx = x - O[0], dz = z - O[1]; if (dx * dx + dz * dz > 6400) return 0;
    var q = lokal(x, z);
    if (Math.abs(q[1]) < 2.75 && q[0] > -41 && q[0] < 34.4) return 0.15;
    for (var i = 0; i < PFLASTER.length; i++) { var R = PFLASTER[i]; if (q[0] > R[0] && q[0] < R[2] && q[1] > R[1] && q[1] < R[3]) return 0.11; }
    return 0;
  }

  // ---------- Die Schilder: alle auf einem Bild, damit sie zusammen nur einen Zeichenaufruf kosten ----------
  // nur = nur das Schild von diesem Laden (die begehbaren Häuser haben ihr eigenes: Es verschwindet mit, wenn man hineingeht)
  var schildStoff = null;
  function schilder(P, y, nur) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), pos = [], uv = [], idx = [], n = 0;
    c.width = 1024; c.height = 1024; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!schildStoff) LAEDEN_LISTE.forEach(function (L, i) {
      var y0 = i * 84;                                       // links das breite Schild, rechts das runde zum Aushängen
      g.fillStyle = L.grund; g.fillRect(0, y0, 760, 84); g.strokeStyle = '#e9c65a'; g.lineWidth = 5; g.strokeRect(7, y0 + 7, 746, 70);
      g.fillStyle = '#fff3cf'; g.font = 'bold 50px Georgia, serif'; g.fillText(L.bild + '  ' + L.text, 380, y0 + 45);
      g.fillStyle = '#fff6dd'; g.fillRect(770, y0, 84, 84); g.strokeStyle = L.grund; g.lineWidth = 6; g.strokeRect(774, y0 + 4, 76, 76); g.font = '54px sans-serif'; g.fillStyle = '#000'; g.fillText(L.bild, 812, y0 + 46);
    });
    function tafel(x, yy, z, dr, b, h, u0, v0, u1, v1) {
      var cx = Math.cos(dr) * b / 2, cz = -Math.sin(dr) * b / 2;
      pos.push(x - cx, yy - h / 2, z - cz, x + cx, yy - h / 2, z + cz, x + cx, yy + h / 2, z + cz, x - cx, yy + h / 2, z - cz);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    }
    P.haeuser.forEach(function (H) {
      if (!H.laden || (nur ? H.art !== nur : P.raeume[H.art])) return;
      var i = LAEDEN_LISTE.indexOf(laden(H.laden)), v1 = 1 - i * 84 / 1024, v0 = 1 - (i + 1) * 84 / 1024 + 0.001, s = Math.sin(H.dreh), k = Math.cos(H.dreh), vor = H.t / 2 + (H.art === 'rathaus' ? 0.36 : 0.3), b = 3.9;
      tafel(H.x + s * vor, y + (H.art === 'rathaus' ? 2.75 : 3.36), H.z + k * vor, H.dreh, b, b * 84 / 760, 0, v0, 760 / 1024, v1);
      if (H.art === 'rathaus') return;
      var lx = -H.b / 2 + 0.5, av = H.t / 2 + 1.05, ax = H.x + lx * k + av * s, az = H.z - lx * s + av * k;      // das Schild am eisernen Arm, von beiden Seiten zu lesen
      [1, -1].forEach(function (q) { tafel(ax + k * q * 0.04, y + 3.75, az - s * q * 0.04, H.dreh + q * Math.PI / 2, 0.85, 0.85, 770 / 1024, v0, 854 / 1024, v1); });
    });
    var f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); f.setIndex(idx); f.computeVertexNormals();
    if (!schildStoff) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; schildStoff = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 }); }
    return new THREE.Mesh(f, schildStoff);
  }

  return { freiWeit: freiWeit, enge: enge, bodenY: bodenY, schilder: schilder, LAEDEN: LAEDEN_LISTE, laden: laden, plan: plan, baue: baue, brunnen: brunnen, welt: welt, lokal: lokal, gebiet: gebiet, DREH: DREH, MITTE: MITTE };
})();
