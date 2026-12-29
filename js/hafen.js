// ============================================================
//  DER FÄHRHAFEN AN DER SILBERACH  (Paket 5, 29.12.2026)
//  Vom Feldweg westlich der Silberach führt ein kleiner Weg zum Holzkai. Dort liegt Hinnerks Fähre.
//  Sie fährt den Fluss hinunter bis zum Meer und hinüber zur Insel der Wildpferde (js/insel.js).
//  Hier stehen: der Kai, die Fischbude, die Leute vom Hafen und die Fähre selbst (HAFEN.faehre,
//  dasselbe Schiff fährt auch auf der Insel). Wo der Kai liegt, steht in js/land.js (LAND.KAI),
//  damit Hufe und Schuhe genau auf den Brettern stehen.
//  Gemalt wird das alles nur, wenn man in der Nähe ist.
// ============================================================
var HAFEN = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var PREIS = 5;                     // Münzen für eine Fahrkarte (die Rückfahrt ist schon dabei)
  var ERSTE = 6, LETZTE = 20;        // von wann bis wann die Fähre fährt (Uhrzeit)
  var SICHT = 260;                   // so weit weg (Meter) sieht man den Hafen
  var FAEHRMANN = 'Hinnerk';
  var DECK = 0.97;                   // so hoch liegt das Deck der Fähre über dem Wasser

  var C = null, G = null, boot = null, leute = null, esc = function (t) { return KERN.esc(t); };
  function kai() { return LAND.KAI; }
  function daten() { return INSEL.daten(); }
  function pferdDa() { var P = C.pferd(); return P.da && (P.reitet || Math.hypot(P.x - kai().x, P.z - kai().z) < 32) ? P : null; }

  // ---------- Die Fähre: 15 m lang, der Bug zeigt nach +z, y = 0 ist die Wasserlinie ----------
  // z, halbe Breite, Höhe der Bordwand
  var SPANTEN = [[-7.5, 1.75, 1.75], [-6.7, 2.35, 1.72], [-4.8, 2.6, 1.7], [-1.7, 2.62, 1.7], [1.7, 2.6, 1.7], [4.4, 2.3, 1.85], [6.3, 1.45, 2.05], [7.9, 0.2, 2.35]];
  function faehre() {
    var K = FORMEN.Kleber(), n = SPANTEN.length, i, s;
    function pt(k, s, y) { var S = SPANTEN[k], f = y >= 0.5 ? 1 : 0.76 + 0.24 * Math.max(0, (y + 0.7) / 1.2); return [S[1] * f * s, y, S[0] - (y < 0.5 && k === n - 1 ? (0.5 - y) * 0.7 : 0)]; }
    function wand(farbe, k, s, y0, y1, y2, innen) {          // ein Stück Bordwand von Spant k bis k + 1; y1, y2 = Oberkante vorn und hinten
      var a = pt(k, s, y0), b = pt(k + 1, s, y0), c = pt(k + 1, s, y2), d = pt(k, s, y1);
      if (innen) [a, b, c, d].forEach(function (p) { p[0] -= s * 0.1; });
      K.farbe(farbe).flaeche((s > 0) !== !!innen ? [b, a, d, c] : [a, b, c, d]);
    }
    for (i = 0; i < n - 1; i++) for (s = -1; s <= 1; s += 2) {
      wand(0xa8362a, i, s, -0.7, 0, 0); wand(0xf6f4ec, i, s, 0, 0.55, 0.55); wand(0x2d6da8, i, s, 0.55, 0.8, 0.8); wand(0xf6f4ec, i, s, 0.8, DECK, DECK);
      if (i === 3) continue;                                  // in der Mitte ist die Bordwand offen: Hier geht man an Bord
      var h1 = SPANTEN[i][2], h2 = SPANTEN[i + 1][2];
      wand(0xf6f4ec, i, s, DECK, h1, h2); wand(0xdfe6ea, i, s, DECK, h1, h2, true);
      var a = pt(i, s, h1), b = pt(i + 1, s, h2);
      K.farbe(0x8a5a32).stab([a[0] - s * 0.05, a[1] + 0.03, a[2]], [b[0] - s * 0.05, b[1] + 0.03, b[2]], 0.075, 6);
    }
    // Heck zu, Deck aus Brettern
    K.farbe(0xf6f4ec).flaeche([[1.75, DECK, -7.5], [-1.75, DECK, -7.5], [-1.75, 1.75, -7.5], [1.75, 1.75, -7.5]]).flaeche([[-1.65, DECK, -7.42], [1.65, DECK, -7.42], [1.65, 1.75, -7.42], [-1.65, 1.75, -7.42]]);
    K.farbe(0x2d6da8).flaeche([[1.6, 0, -7.5], [-1.6, 0, -7.5], [-1.75, DECK, -7.5], [1.75, DECK, -7.5]]);
    K.farbe(0x8a5a32).stab([-1.75, 1.78, -7.46], [1.75, 1.78, -7.46], 0.075, 6);
    for (var z = -7.4; z < 7.4; z += 0.32) {
      var hb = 0.2; for (i = 0; i < n - 1; i++) if (z >= SPANTEN[i][0] && z <= SPANTEN[i + 1][0]) { var t = (z - SPANTEN[i][0]) / (SPANTEN[i + 1][0] - SPANTEN[i][0]); hb = SPANTEN[i][1] + (SPANTEN[i + 1][1] - SPANTEN[i][1]) * t; }
      var hc = hb; for (i = 0; i < n - 1; i++) if (z + 0.3 >= SPANTEN[i][0] && z + 0.3 <= SPANTEN[i + 1][0]) { t = (z + 0.3 - SPANTEN[i][0]) / (SPANTEN[i + 1][0] - SPANTEN[i][0]); hc = SPANTEN[i][1] + (SPANTEN[i + 1][1] - SPANTEN[i][1]) * t; }
      K.farbe(0xb98a58, 0.9 + 0.14 * Math.abs(Math.sin(z * 9.7))).flaeche([[-hb, DECK, z], [-hc, DECK, z + 0.3], [hc, DECK, z + 0.3], [hb, DECK, z]]);
      K.farbe(0x5d4128).flaeche([[-hc, DECK - 0.01, z + 0.3], [-hc, DECK - 0.01, z + 0.33], [hc, DECK - 0.01, z + 0.33], [hc, DECK - 0.01, z + 0.3]]);
    }
    // Steuerhaus hinten
    K.farbe(0xfaf7ee).kasten(2.5, 1.15, 2.1, 0, DECK + 0.575, -5.3);
    [[-1.19, -6.29], [1.19, -6.29], [-1.19, -4.31], [1.19, -4.31]].forEach(function (p) { K.farbe(0xfaf7ee).kasten(0.12, 1.0, 0.12, p[0], DECK + 1.6, p[1]); });
    K.farbe(0x3d5a70).kasten(2.36, 0.86, 1.96, 0, DECK + 1.6, -5.3);
    K.farbe(0xfaf7ee).kasten(2.5, 0.12, 2.1, 0, DECK + 2.08, -5.3);
    K.farbe(0x2d6da8).kasten(2.9, 0.12, 2.6, 0, DECK + 2.2, -5.2);
    K.farbe(0x8a5a32).kasten(0.72, 1.7, 0.05, 0.55, DECK + 0.86, -4.23); K.farbe(0x9fd0e6).kasten(0.42, 0.5, 0.03, 0.55, DECK + 1.35, -4.2); K.farbe(0xe0b040).kugel(0.04, 0.82, DECK + 0.85, -4.18);
    K.farbe(0xa8362a).walze(0.22, 0.2, 1.0, -0.6, DECK + 2.2, -5.8, 12); K.farbe(0xf6f4ec).walze(0.225, 0.225, 0.18, -0.6, DECK + 2.7, -5.8, 12); K.farbe(0x23282c).walze(0.24, 0.24, 0.08, -0.6, DECK + 3.15, -5.8, 12);
    // Mast mit Flagge und Lampe
    K.farbe(0x8a5a32).walze(0.06, 0.04, 3.4, 0.7, DECK + 2.2, -5.9, 8);
    K.farbe(0x2d6da8).an({ x: 0.74, y: DECK + 5.1, z: -5.9, dy: Math.PI }, function () { K.platte([[0, 0], [-1.1, 0.06], [-1.1, 0.56], [0, 0.6]], 0.02, 0); });
    K.farbe(0xffffff).an({ x: 1.28, y: DECK + 5.39, z: -5.9 }, function () { K.kugel(0.14, 0, 0, 0, 1.1, 0.9, 0.12); });
    // Rettungsringe, Bänke, Taue, Heu für die Pferde
    var ring = [[0.2, 0], [0.24, -0.05], [0.31, -0.05], [0.35, 0], [0.31, 0.05], [0.24, 0.05], [0.2, 0]];
    [[-1.31, -5.3, Math.PI / 2], [1.31, -5.3, -Math.PI / 2]].forEach(function (r) {
      K.an({ x: r[0], y: DECK + 0.65, z: r[1], dz: r[2] }, function () { K.farbe(0xf2f2f2).dreh(ring, 18, 0, 0, 0); for (var q = 0; q < 4; q++) K.farbe(0xd8362c).kasten(0.18, 0.115, 0.12, Math.cos(q * 1.571) * 0.275, 0, Math.sin(q * 1.571) * 0.275); });
    });
    for (s = -1; s <= 1; s += 2) { K.farbe(0xa06a3a).kasten(0.42, 0.07, 1.9, s * 1.98, DECK + 0.45, 3.0); [2.25, 3.75].forEach(function (z2) { K.farbe(0x5d4128).kasten(0.36, 0.42, 0.08, s * 1.98, DECK + 0.21, z2); }); }
    K.farbe(0xc9b184).dreh([[0.12, 0], [0.34, 0], [0.36, 0.06], [0.3, 0.12], [0.33, 0.18], [0.26, 0.23], [0.12, 0.2]], 14, 0.2, DECK, 5.6);
    K.farbe(0xd9b95a).kasten(0.95, 0.42, 0.5, -1.55, DECK + 0.21, -3.4, 0.05); K.farbe(0x8a5a32).kasten(0.97, 0.05, 0.06, -1.55, DECK + 0.3, -3.14);
    // Fender: alte Autoreifen an der Bordwand
    for (s = -1; s <= 1; s += 2) [-4.6, -2.4, 2.4, 4.2].forEach(function (z3) { K.farbe(0x26292c).an({ x: s * (z3 > 4 ? 2.4 : 2.68), y: 0.42, z: z3, dz: Math.PI / 2 }, function () { K.dreh([[0.14, 0.06], [0.18, -0.07], [0.3, -0.07], [0.34, 0], [0.3, 0.07], [0.18, 0.07], [0.14, 0.06]], 14, 0, 0, 0); }); });
    var g = new THREE.Group(); g.add(K.netz());
    var name = BAU.tafel('Seepferdchen', 0.42, { grund: 'rgba(0,0,0,0)', farbe: '#1f4f7d', schrift: 48 }); name.position.set(0, 1.42, -7.53); name.rotation.y = Math.PI; g.add(name);
    return g;
  }

  // eine kleine sitzende Möwe
  function moewe(K, x, y, z, dreh) {
    K.an({ x: x, y: y, z: z, dy: dreh }, function () {
      K.farbe(0xfafafa).kugel(0.1, 0, 0.17, 0, 0.85, 0.8, 1.7).kugel(0.062, 0, 0.29, 0.13);
      K.farbe(0xa9b4bd).kugel(0.095, 0, 0.195, -0.035, 0.95, 0.62, 1.7); K.farbe(0x2b2f33).kasten(0.05, 0.025, 0.12, 0, 0.19, -0.22);
      K.farbe(0xf0a020).kasten(0.022, 0.022, 0.09, 0, 0.28, 0.21).kasten(0.012, 0.1, 0.012, -0.03, 0.05, 0).kasten(0.012, 0.1, 0.012, 0.03, 0.05, 0);
      K.farbe(0x1b1b1b).kugel(0.012, 0.05, 0.305, 0.16).kugel(0.012, -0.05, 0.305, 0.16);
    });
  }

  // ---------- Der Hafen ----------
  var BUDE = { x: -404.4, z: 239.6 }, HIN = { x: -394.6, z: 249.6 }, GESA = { x: -404.9, z: 239.6 };
  function schiffOrt() { var k = kai(); return { x: k.x + k.lang / 2 + 2.85, z: k.z, y: LAND.wasserStand(k.x + k.lang / 2 + 2.85, k.z) || -0.35 }; }
  function baue(o) {
    if (G) return;
    var k = kai(), K = FORMEN.Kleber(), x0 = k.x - k.lang / 2, x1 = k.x + k.lang / 2, z0 = k.z - k.breit / 2, z1 = k.z + k.breit / 2, y = k.y, x, z, i;
    G = new THREE.Group(); G.visible = false;
    // Bretter und die Pfähle darunter
    for (x = x0, i = 0; x < x1 - 0.05; x += 0.38, i++) K.farbe(0xa88458, 0.86 + 0.2 * Math.abs(Math.sin(i * 7.31))).kasten(0.36, 0.09, k.breit, x + 0.19, y - 0.045, k.z);
    K.farbe(0x6e5034); [z0 + 0.12, z1 - 0.12].forEach(function (zz) { K.kasten(k.lang, 0.22, 0.2, k.x, y - 0.2, zz); }); K.kasten(0.2, 0.22, k.breit, x1 - 0.1, y - 0.2, k.z);
    for (x = x1 - 0.5; x > x0 + 6; x -= 4.2) [z0 + 0.3, k.z - 3.4, k.z + 3.4, z1 - 0.3].forEach(function (zz) { K.farbe(0x5a4330).walze(0.17, 0.15, 2.6, x, y - 2.7, zz, 9); });
    // Geländer an den Seiten und am Wasser, offen vor der Fähre
    function gelaender(ax, az, bx, bz) {
      var l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 1.9));
      for (var j = 0; j <= m; j++) { var px = ax + (bx - ax) * j / m, pz = az + (bz - az) * j / m; K.farbe(0x7a5a3a).kasten(0.12, 1.12, 0.12, px, y + 0.56, pz); K.farbe(0xf2efe6).kasten(0.16, 0.06, 0.16, px, y + 1.14, pz); }
      K.farbe(0xd8b98a); [0.55, 1.0].forEach(function (h) { K.stab([ax, y + h, az], [bx, y + h, bz], 0.035, 6); });
    }
    waende().forEach(function (w) { gelaender(w[0], w[1], w[2], w[3]); });
    // Poller mit Tau
    [k.z - 6.2, k.z + 6.2].forEach(function (zz) { K.farbe(0x2e3438).walze(0.16, 0.14, 0.42, x1 - 0.55, y, zz, 12).walze(0.21, 0.21, 0.08, x1 - 0.55, y + 0.4, zz, 12); K.farbe(0xc9b184).stab([x1 - 0.55, y + 0.25, zz], [x1 + 0.35, y + 0.55, zz + (zz > k.z ? -1.1 : 1.1)], 0.035, 6); });
    fischbude(K, BUDE.x, y, BUDE.z);
    // Kisten, Fässer, Netz, Reuse, Bank, Laterne
    [[-396.4, 238.0, 0.2], [-397.4, 237.7, -0.1], [-396.9, 237.85, 0.4, 0.42]].forEach(function (q) { kiste(K, q[0], y + (q[3] || 0), q[1], q[2]); });
    [[-393.2, 238.3], [-394.1, 237.6]].forEach(function (q) { fass(K, q[0], y, q[1]); });
    K.farbe(0x3f7f74).knubbel(0.5, -400.4, y + 0.12, 238.0, 0.35, 1, 0.45, 5); K.farbe(0xe08a30); [[-400.7, 238.2], [-400.1, 237.8], [-400.35, 238.4]].forEach(function (q) { K.kugel(0.09, q[0], y + 0.33, q[1]); });
    bank(K, -400.5, y, 254.4, Math.PI); bank(K, -404.6, y, 254.4, Math.PI);
    [[-395.4, 255.3], [-408.6, 255.3]].forEach(function (q) {
      K.farbe(0x2e4a3e).walze(0.07, 0.05, 2.7, q[0], y, q[1], 9).walze(0.13, 0.1, 0.16, q[0], y, q[1], 9).kasten(0.34, 0.06, 0.34, q[0], y + 3.12, q[1]).walze(0.2, 0.02, 0.2, q[0], y + 3.14, q[1], 4);
      K.farbe(0xffe9b0).kasten(0.24, 0.34, 0.24, q[0], y + 2.9, q[1]);
    });
    moewe(K, x1 - 0.55, y + 0.48, k.z - 6.2, 2.2); moewe(K, -396.9, y + 0.83, 237.85, -0.6); moewe(K, BUDE.x + 0.5, y + 3.18, BUDE.z - 0.2, 1.1); moewe(K, x1 - 0.06, y + 1.17, z1 - 2.1, -1.4);
    var m = K.netz(); m.name = 'hafen'; G.add(m);
    boot = faehre(); var S = schiffOrt(); boot.position.set(S.x, S.y, S.z); G.add(boot);
    // die Gangway: ein Brett vom Kai aufs Deck
    var KG = FORMEN.Kleber(), dy = S.y + DECK - y; KG.farbe(0x8f6a40).an({ x: x1 + 0.1, y: y + dy / 2 + 0.05, z: k.z, dz: Math.atan2(dy, 1.3) }, function () { KG.kasten(1.5, 0.07, 1.9, 0, 0, 0); for (var q = -0.5; q <= 0.5; q += 0.33) KG.farbe(0x6e5034).kasten(0.06, 0.04, 1.8, q, 0.05, 0); });
    G.add(KG.netz());
    var sch = BAU.wegweiser('⛴️ Fähre zur Insel der Wildpferde', { hoehe: 0.62, fuss: 1.7 }); sch.position.set(-411.5, o.hoehe(-411.5, 251.6), 251.6); sch.rotation.y = -Math.PI / 2; G.add(sch);
    G.add(schild(-416, o.hoehe(-416, 112.5), 112.5, [-420, 135])); G.add(schild(-431, o.hoehe(-431, 238), 238, [-420, 238]));      // am Abzweig von der Landstraße und am Feldweg
    o.szene.add(G); INSELGAESTE.hafen.baue(o);
  }
  function waende() {                  // die Geländer: [x, z, x, z]
    var k = kai(), x0 = k.x - k.lang / 2 + 3.6, x1 = k.x + k.lang / 2 - 0.08, z0 = k.z - k.breit / 2 + 0.08, z1 = k.z + k.breit / 2 - 0.08;
    return [[x0, z0, x1, z0], [x0, z1, x1, z1], [x1, z0, x1, k.z - 1.4], [x1, k.z + 1.4, x1, z1]];
  }
  function kiste(K, x, y, z, dreh) { K.an({ x: x, y: y, z: z, dy: dreh }, function () { K.farbe(0xb98a55).kasten(0.8, 0.4, 0.5, 0, 0.2, 0); K.farbe(0x8f6a40); [0.1, 0.3].forEach(function (h) { K.kasten(0.83, 0.09, 0.53, 0, h, 0); }); K.farbe(0x6d9fbd).kasten(0.7, 0.02, 0.4, 0, 0.405, 0); }); }
  function fass(K, x, y, z) { K.farbe(0x9a6a3c).dreh([[0, 0], [0.27, 0], [0.33, 0.4], [0.27, 0.8], [0, 0.8]], 14, x, y, z); K.farbe(0x3a3f44); [0.16, 0.6].forEach(function (h) { K.walze(0.315, 0.32, 0.05, x, y + h, z, 14); }); }
  function bank(K, x, y, z, dreh) { K.an({ x: x, y: y, z: z, dy: dreh }, function () { K.farbe(0x8f6a40); [-0.16, 0, 0.16].forEach(function (t) { K.kasten(1.8, 0.05, 0.13, 0, 0.46, t); }); [0.66, 0.84].forEach(function (h) { K.kasten(1.8, 0.12, 0.04, 0, h, -0.27); }); K.farbe(0x4a5560); [-0.7, 0.7].forEach(function (t) { K.kasten(0.07, 0.45, 0.4, t, 0.225, 0).kasten(0.07, 0.5, 0.05, t, 0.7, -0.24); }); }); }
  function fischbude(K, x, y, z) {
    var i;                                   // offen nach Süden (+z)
    K.farbe(0x3d86b8).kasten(3.4, 2.3, 0.1, x, y + 1.15, z - 1.0).kasten(0.1, 2.3, 2.0, x - 1.65, y + 1.15, z).kasten(0.1, 2.3, 2.0, x + 1.65, y + 1.15, z);
    K.farbe(0xf4f1e6); for (i = 0; i < 7; i++) K.kasten(0.14, 2.3, 0.03, x - 1.44 + i * 0.48, y + 1.15, z - 1.06);
    K.farbe(0x3d86b8).kasten(3.4, 1.0, 0.1, x, y + 0.5, z + 1.0); K.farbe(0xf4f1e6); for (i = 0; i < 7; i++) K.kasten(0.14, 0.98, 0.03, x - 1.44 + i * 0.48, y + 0.5, z + 1.06);
    K.farbe(0x9a6a3c).kasten(3.7, 0.08, 0.62, x, y + 1.04, z + 1.02);
    [-1.65, 1.65].forEach(function (s) { K.farbe(0xf4f1e6).kasten(0.13, 2.3, 0.13, x + s, y + 1.15, z + 1.0); });
    for (i = 0; i < 8; i++) K.farbe(i % 2 ? 0xffffff : 0xd8453a).an({ x: x - 1.61 + i * 0.46, y: y + 2.42, z: z + 1.35, dx: 0.42 }, function () { K.kasten(0.46, 0.04, 1.0, 0, 0, 0); });
    K.farbe(0x5b6b74).an({ x: x, y: y + 2.66, z: z - 0.1, dx: 0.12 }, function () { K.kasten(3.9, 0.09, 2.4, 0, 0, 0); });
    // auf der Theke: Kiste mit Eis und Fischen, Zitronen, Brötchen
    K.farbe(0xb98a55).kasten(1.1, 0.12, 0.44, x - 0.8, y + 1.14, z + 1.02); K.farbe(0xe8f4fa).kasten(1.02, 0.05, 0.38, x - 0.8, y + 1.2, z + 1.02);
    for (i = 0; i < 4; i++) K.farbe(i % 2 ? 0x8fa9b8 : 0xc2856a).an({ x: x - 1.15 + i * 0.24, y: y + 1.26, z: z + 1.02, dy: 0.2 }, function () { K.kugel(0.05, 0, 0, 0, 0.8, 0.7, 2.6); K.platte([[-0.05, 0], [0.05, 0], [0, 0.06]], 0.05, -0.15); });
    K.farbe(0xd9a45a); for (i = 0; i < 4; i++) K.kugel(0.075, x + 0.3 + i * 0.17, y + 1.13, z + 1.05, 1, 0.75, 1.3);
    K.farbe(0xf6d83a); [0, 0.1, 0.05].forEach(function (d, j) { K.kugel(0.045, x + 1.15 + d, y + 1.12 + (j === 2 ? 0.07 : 0), z + 1.0); });
  }
  // Hinnerk und Gesa kommen erst, wenn man wirklich da ist
  function baueLeute() {
    leute = [];
    [['hinnerk', HIN, { jacke: '#24507a', hose: '#3a3f4a', stiefel: '#e0b020', haare: '#d8d8d8', frisur: 'kurz', art: 'mann' }, FAEHRMANN, Math.PI * 1.35],
     ['gesa', GESA, { jacke: '#e2574c', hose: '#4a5560', stiefel: '#2a1c12', haare: '#b5651d', frisur: 'dutt', art: 'frau' }, 'Gesa', 0]].forEach(function (L) {
      var f = baueFigur(L[2], { helm: false }); f.setzeHoehe(0.8, true); f.wurzel.position.set(L[1].x, kai().y, L[1].z); f.wurzel.rotation.y = L[4];
      var s = BAU.schwebeText(L[3], 0.3, { schrift: 40 }); s.position.y = 1.95; f.wurzel.add(s); G.add(f.wurzel); leute.push({ id: L[0], f: f, ort: L[1], kurs: L[4] });
    });
  }

  // ---------- Leben: gerufen vom Ausritt in jedem Bild ----------
  function schritt(dt, zeit, x, z) {
    if (!G) return;
    INSELGAESTE.hafen.schritt(dt, x, z);
    var k = kai(), d = Math.hypot(x - k.x, z - k.z); G.visible = d < SICHT;
    if (!G.visible) return;
    var S = schiffOrt(); boot.position.y = S.y + Math.sin(zeit * 0.9) * 0.025; boot.rotation.z = Math.sin(zeit * 0.7) * 0.008;
    if (d < 75 && !leute) baueLeute();
    if (leute) leute.forEach(function (L) {
      L.f.wurzel.visible = d < 80; if (!L.f.wurzel.visible) return;
      var nah = Math.hypot(x - L.ort.x, z - L.ort.z) < 7, ziel = nah ? Math.atan2(x - L.ort.x, z - L.ort.z) : L.kurs, w = Math.atan2(Math.sin(ziel - L.f.wurzel.rotation.y), Math.cos(ziel - L.f.wurzel.rotation.y));
      if (L.id === 'gesa') w = Math.max(-0.7, Math.min(0.7, ziel)) - L.f.wurzel.rotation.y;       // Gesa bleibt hinter ihrer Theke
      L.f.wurzel.rotation.y += w * Math.min(1, dt * 4); L.f.gehe(0, 0); L.f.bewege(dt);
    });
    if (d < 40) SOUND.schleife('wasser', 0.22 * (1 - d / 40));
  }
  // Geländer, Bude und Kisten: Da geht man nicht hindurch. Alles nur in der Nähe rechnen
  function grenze(r, rad) {
    var k = kai(); if (Math.abs(r.x - k.x) > 18 || Math.abs(r.z - k.z) > 16) return;
    waende().forEach(function (w) { kasten(r, rad, Math.min(w[0], w[2]) - 0.06, Math.min(w[1], w[3]) - 0.06, Math.max(w[0], w[2]) + 0.06, Math.max(w[1], w[3]) + 0.06); });
    kasten(r, rad, BUDE.x - 1.75, BUDE.z - 1.1, BUDE.x + 1.75, BUDE.z + 1.35);
    kasten(r, rad, -401.0, 237.2, -399.8, 238.6); kasten(r, rad, -397.9, 237.2, -392.7, 238.8); kasten(r, rad, -405.6, 254.0, -399.5, 255.0);
    var x1 = k.x + k.lang / 2 - 0.25 - rad; if (Math.abs(r.z - k.z) < 1.6 && r.x > x1 && r.x < x1 + 4) r.x = x1;          // auf die Fähre geht es nur mit Fahrkarte
    var dx = r.x - HIN.x, dz = r.z - HIN.z, e = Math.hypot(dx, dz), min = 0.35 + rad; if (e < min && e > 0.001) { r.x = HIN.x + dx / e * min; r.z = HIN.z + dz / e * min; }
  }
  function kasten(r, rad, x0, z0, x1, z1) {
    x0 -= rad; z0 -= rad; x1 += rad; z1 += rad;
    if (r.x <= x0 || r.x >= x1 || r.z <= z0 || r.z >= z1) return;
    var a = r.x - x0, b = x1 - r.x, c = r.z - z0, d = z1 - r.z, m = Math.min(a, b, c, d);
    if (m === a) r.x = x0; else if (m === b) r.x = x1; else if (m === c) r.z = z0; else r.z = z1;
  }

  // ---------- Was man hier tun kann ----------
  function aktion(x, z, zuFuss) {
    if (!G || !G.visible || !C) return null;
    var IA = INSELGAESTE.hafen.aktion(x, z, zuFuss); if (IA) return IA;          // das verirrte Fohlen (js/inselgaeste.js)
    if (Math.hypot(x - HIN.x, z - HIN.z) < (zuFuss ? 3.4 : 5) || Math.hypot(x + 391.8, z - 246) < 3.4) return { text: '⛴️ Zur Insel fahren', tun: karte };
    if (zuFuss && Math.hypot(x - BUDE.x, z - BUDE.z - 1.9) < 2.2) return { text: '🐟 Fischbrötchen kaufen (2 🪙)', tun: fisch };
    return null;
  }
  function rede(wer, text) { return '<div class="klein">' + wer + '</div><div class="details" style="font-size:1.05em">„' + text + '“</div>'; }
  function fisch() {
    if (!STAND.zahle(2)) { KERN.meldung('Dafür reichen deine Münzen nicht.', 'knapp'); return; }
    C.pose('essen', 2.2); [0, 0.5, 1.0].forEach(function (t) { KERN.ton(190, 0.06, 'square', 0.05, t); });
    KERN.meldung(['🐟 Mmh, mit ganz viel Zwiebeln!', '🐟 Frisch aus dem Rauch!', '🐟 Eine Möwe guckt neidisch.'][Math.floor(Math.random() * 3)], 'gut');
  }
  function stunde() { return STAND.daten.stunde === undefined ? 12 : STAND.daten.stunde; }
  function karte() {
    var P = pferdDa(), alles = C.pferd(), D = daten(), html, k = [], st = stunde();
    if (st >= LETZTE || st < ERSTE) { C.karte(rede(FAEHRMANN, 'Feierabend! Bei Dunkelheit bleibt die Seepferdchen im Hafen. Die erste Fähre geht morgen früh um ' + ERSTE + ' Uhr.'), [{ text: 'Bis morgen!', aktion: C.zu }]); return; }
    if (alles.da && !P) { C.karte(rede(FAEHRMANN, 'Willst du wirklich ohne ' + esc(alles.name) + ' an Bord? Hol dein Pferd lieber her, hier wartet es sonst ganz allein.'), [{ text: 'Ich hole ' + esc(alles.name), aktion: C.zu }]); return; }
    html = rede(FAEHRMANN, !D.besuche ? 'Moin! Die Seepferdchen fährt den Fluss runter und übers Meer zur <b>Insel der Wildpferde</b>. Da drüben lebt eine ganze Herde, die gehört niemandem. Mit viel Geduld werden sie vielleicht deine Freunde.'
      : D.vertrauen >= 100 ? 'Moin! Die Wildpferde stehen bestimmt schon am Strand und warten auf dich.' : 'Moin! Zurück zu den Wildpferden? Denk dran: leise und langsam, dann haben sie keine Angst.');
    html += '<div class="details" style="margin-top:8px">🎫 Hin und zurück: <b>' + PREIS + ' 🪙</b>' + (P ? ' · ' + esc(P.name) + ' fährt mit' : ' · du fährst ohne Pferd') + (C.mitLotte() ? '<br><small>Lotte wird auf Schiffen immer schlecht. Sie winkt euch und reitet schon mal nach Hause.</small>' : '') + '</div>';
    k.push({ text: '⛴️ Los geht’s (' + PREIS + ' 🪙)', aktion: function () { if (!STAND.zahle(PREIS)) { C.zu(); KERN.meldung('Für die Fahrkarte brauchst du ' + PREIS + ' 🪙.', 'knapp'); return; } ab(P); } });
    html += INSELGAESTE.hafen.text(); k = k.concat(INSELGAESTE.hafen.knoepfe(C));
    k.push({ text: 'Noch nicht', klasse: 'zweit', aktion: C.zu });
    C.karte(html, k);
  }
  function ab(P) {
    var o = C.reise();                       // räumt den Ausritt auf und sagt, wie er gestartet war
    WELTEN.insel.start({ pferd: P ? P.def : null, mitPferd: !!P, zurueck: o });
  }
  // Wieder zurück am Kai: Der Ausritt geht dort weiter, zu Fuß und mit dem Pferd am Strick
  function heim(o, mitPferd, pferd) {
    var z = Object.assign({}, o, { hof: true, vomHof: true, zuFuss: true, reitet: false, ohnePferd: !mitPferd, fest: null, gestuet: null, nacht: false, durch: { x: -393.8, z: 244.4, kurs: -Math.PI / 2, w: Math.PI / 2, tempo: 0 } });
    if (pferd) z.pferd = pferd;
    WELTEN.ausritt.start(z);
    KERN.meldung('⛴️ Zurück am Fährhafen', 'gut');
  }
  // für die Landkarte
  // ---------- Wie kommt man hierher? (Landkarte, Schild am Südtor, Lotte) ----------
  var WEG = 'Aus dem Südtor hinaus bis zur Landstraße, dort nach rechts über die Flussbrücke. Dahinter den ersten Feldweg links, bis zum Schild am Wasser.';
  // Der Wegweiser (js/wegweiser.js) zeigt den Weg mit Pfeil und Metern. Ohne ihn bleibt es bei der Erklärung.
  function kannFuehren() { return typeof WEGWEISER !== 'undefined'; }
  function fuehre() { if (kannFuehren()) WEGWEISER.los({ bild: '⛴️', name: 'Zum Hafen', karte: [-407, 246], start: WEG }); }
  // Karte mit der Erklärung. zeig(html, knoepfe) öffnet sie, zu() schließt sie.
  function erklaere(zeig, zu) {
    var k = [{ text: kannFuehren() ? 'Jetzt nicht' : 'Alles klar', klasse: kannFuehren() ? 'zweit' : 'gross', aktion: zu }];
    if (kannFuehren()) k.unshift({ text: '⛴️ Zeig mir den Weg!', aktion: function () { zu(); fuehre(); } });
    zeig('<h2>⛴️ Zum Hafen</h2><div class="details">Im Südwesten, am Fluss Silberach, legt die Fähre zur <b>Insel der Wildpferde</b> ab.</div>' +
      '<div class="details"><b>So kommst du hin:</b> ' + WEG + '</div>' +
      '<div class="details">Die Fähre fährt von ' + ERSTE + ' bis ' + LETZTE + ' Uhr und kostet ' + PREIS + ' 🪙. Dein Pferd darf mit an Bord. Zu Pferd oder mit dem Fahrrad geht es schneller als zu Fuß.</div>', k);
  }
  // Ein Schild mit Pfeil: steht bei x, z (Boden y) und zeigt zum Punkt nach = [x, z]. Man kann es von beiden Seiten lesen.
  function schild(x, y, z, nach) {
    var g = BAU.wegweiser('⛴️ Zum Hafen', { hoehe: 0.6, fuss: 1.7 }), dx = nach[0] - x, dz = nach[1] - z, K = FORMEN.Kleber();
    // die Pfeilspitze am Ende vom Brett: zwei Dreiecke (vorn und hinten) und ein schmaler Rand
    var a = g.children[0].userData.breite / 2 + 0.24, b = a + 0.5, m = 2.0, h = 0.42, t = 0.06;
    K.farbe(0xe8a52a).flaeche([[a, m - h, t], [b, m, t], [a, m + h, t], [a, m + h, t]]).flaeche([[a, m + h, -t], [b, m, -t], [a, m - h, -t], [a, m - h, -t]]);
    K.farbe(0x7a4a2a).flaeche([[a, m + h, t], [b, m, t], [b, m, -t], [a, m + h, -t]]).flaeche([[a, m - h, -t], [b, m, -t], [b, m, t], [a, m - h, t]]).flaeche([[a, m - h, -t], [a, m - h, t], [a, m + h, t], [a, m + h, -t]]);
    g.add(K.netz()); g.position.set(x, y, z); g.rotation.y = Math.atan2(-dz, dx);
    return g;
  }
  function pins() { return [{ x: kai().x, z: kai().z, bild: '⛴️', text: 'Fähre zur Insel' }]; }

  return { PREIS: PREIS, DECK: DECK, FAEHRMANN: FAEHRMANN, faehre: faehre, baue: baue, start: function (c) { C = c; INSELGAESTE.hafen.start(c); }, ende: function () {}, schritt: schritt, grenze: grenze, aktion: aktion, heim: heim, pins: pins, WEG: WEG, fuehre: fuehre, kannFuehren: kannFuehren, erklaere: erklaere, schild: schild, rede: rede, moewe: moewe, bank: bank, kiste: kiste, fass: fass, karte: karte };
})();
