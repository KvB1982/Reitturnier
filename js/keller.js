// ============================================================
//  KELLER  -  der große Vorratskeller unter dem Bauernhaus (seit 29.12.2026)
//  Kristian: „In Lottes Familienhaus gibt es auch einen großen Keller mit Regalen zum Einräumen von Vorräten.“
//
//  In der Küche ist eine Luke im Boden, dort geht es hinunter (js/haeuser.js: TREPPE.bauer.keller, Stockwerk 2).
//  An der langen Wand steht das Vorratsregal mit 15 Fächern. Jede Sorte hat ihr Fach mit einem Schild (js/vorrat.js: REGAL).
//  Einräumen: Auf dem Tisch liegt, was im Korb ist. Antippen und dann das Fach antippen, oder mit dem Finger hinziehen.
//  Tippt man auf ein Fach, ohne etwas in der Hand zu haben, holt man ein Stück heraus (zum Beispiel für Mamas Zettel).
//  Dazu Kleinigkeiten zum Entdecken: Saftfass, Opas Truhe, das Mäuschen.
// ============================================================
var KELLER = (function () {
  'use strict';
  var C = null, A = null, V = VORRAT;

  // ---------- Zum Einstellen ----------
  var RX = 44, RZ = -25.44, BREIT = 1.16, TIEFE = 0.46;             // Mitte vom Regal, ein Fach ist BREIT Meter breit
  var BRETT = [1.62, 0.98, 0.3];                                    // Höhe der drei Bretter (oben, Mitte, unten)
  var TISCH_X = 44, TISCH_Z = -23.05, TISCH_H = 0.74, REIHE = 8, REIHEN = 2;      // auf dem Tisch liegen bis zu 16 Sachen nebeneinander
  var HOLZ = 0x9a6b3f, HOLZ_D = 0x6b4426, HOLZ_H = 0xc79a5e, EISEN = 0x4a4a4c, STEIN = [0xb5aa98, 0xa89d8b, 0xc0b6a4, 0x9d9484, 0xb0a08a];

  var GROSS = { kuerbis: 1.2, brot: 1.25, kaese: 1.25, honig: 1.35, salat: 1.25, erdbeere: 1.7, eier: 1.6 };      // so viel größer als in echt liegen die Sachen im Regal, sonst erkennt man sie nicht

  // ================= Der Raum =================
  // W = Werkzeug aus js/haeuser.js: R (Raum im Bau), H (Maße vom Haus), M (Möbel), kasten, hindernis, block, mauern, g (Gruppe vom Stockwerk)
  var decke = null, gruppe = null, inhalt = null, schild = null, schildBild = null, gemalt = '', maus = null, mausT = 0;
  function baue(W) {
    var R = W.R, H = W.H, M = W.M, S = R.S, i, j, k, z = FORMEN.zufall(23); gruppe = W.g; decke = null; inhalt = null; schild = null; gemalt = ''; maus = null;
    W.mauern(R, H, { n: 2.5, s: 1.1, w: 2.5, o: 2.5, tuer: false, farbe: 0x8f8676, balken: HOLZ_D, sockel: null });
    W.hindernis(H.tuer - 0.9, H.z1 - 0.2, H.tuer + 0.9, H.z1 + 0.2);
    boden(W.g, H);
    // Feldsteine an den drei hohen Wänden, jeder ein bisschen anders groß und anders grau
    function mauer(lang, setze) { for (var y = 0, r = 0; y < 2.45; r++) { var h = 0.24 + (r % 3) * 0.03; for (var a = -0.2 * (r % 2); a < lang;) { var b = 0.38 + z() * 0.38, von = Math.max(0.02, a), bis = Math.min(lang - 0.02, a + b); if (bis - von > 0.08) setze((von + bis) / 2, Math.min(2.48, y + h) / 2 + y / 2, bis - von - 0.035, Math.min(2.48, y + h) - y - 0.035, STEIN[Math.floor(z() * 5)], 0.05 + z() * 0.05); a += b; } y += h; } }
    mauer(H.x1 - H.x0 - 0.4, function (a, y, b, h, f, d) { S.K(b, h, d, f, H.x0 + 0.2 + a, y, H.z0 + 0.2 + d / 2 - 0.01); });
    mauer(H.z1 - H.z0 - 0.4, function (a, y, b, h, f, d) { S.K(d, h, b, f, H.x0 + 0.2 + d / 2 - 0.01, y, H.z0 + 0.2 + a); });
    mauer(H.z1 - H.z0 - 0.4, function (a, y, b, h, f, d) { S.K(d, h, b, f, H.x1 - 0.2 - d / 2 + 0.01, y, H.z0 + 0.2 + a); });
    // kleine Kellerfenster ganz oben, davor ein Lichtschacht
    [39.3, 48.9].forEach(function (x) { S.K(0.92, 0.5, 0.14, HOLZ_D, x, 2.15, H.z0 + 0.27); R.F.K(0.78, 0.36, 0.02, 0xbfe3f7, x, 2.15, H.z0 + 0.35); S.K(0.03, 0.38, 0.04, HOLZ_D, x, 2.15, H.z0 + 0.36).K(0.8, 0.03, 0.04, HOLZ_D, x, 2.15, H.z0 + 0.36); });

    // die Treppe herunter (Luke in der Küche genau darüber): Sie kommt im Osten unten an
    var T = W.luke, n = 9, lauf = (T[2] - T[0]) / n;
    for (i = 0; i < n; i++) { var hh = 2.45 * (n - i) / n; S.K(lauf + 0.05, 0.05, 0.8, HOLZ_H, T[0] + (i + 0.5) * lauf, hh - 0.03, (T[1] + T[3]) / 2); if (i % 2 === 0) S.K(0.05, hh, 0.05, HOLZ_D, T[0] + (i + 0.5) * lauf, hh / 2, T[1] + 0.06).K(0.05, hh, 0.05, HOLZ_D, T[0] + (i + 0.5) * lauf, hh / 2, T[3] - 0.06).K(0.05, 0.8, 0.05, HOLZ_D, T[0] + (i + 0.5) * lauf, hh + 0.4, T[1] + 0.06); }
    var schr = Math.atan2(2.45, T[2] - T[0]), sl = Math.hypot(2.45, T[2] - T[0]);
    [T[1] + 0.06, T[3] - 0.06].forEach(function (zz) { S.K(sl, 0.16, 0.05, HOLZ, (T[0] + T[2]) / 2, 1.1, zz, { rz: -schr }); }); S.K(sl, 0.06, 0.06, HOLZ_D, (T[0] + T[2]) / 2, 2.02, T[1] + 0.06, { rz: -schr });
    W.hindernis(T[0], T[1], T[2], T[3]);

    // ----- das große Vorratsregal -----
    var b = BREIT * 5, oben = BRETT[0] + 0.62;
    for (i = 0; i <= 5; i++) S.K(0.07, oben, TIEFE, HOLZ, RX - b / 2 + i * BREIT, oben / 2, RZ).K(0.09, 0.05, TIEFE + 0.03, HOLZ_D, RX - b / 2 + i * BREIT, 0.025, RZ);
    BRETT.forEach(function (y) { S.K(b + 0.1, 0.05, TIEFE + 0.03, HOLZ_H, RX, y - 0.025, RZ).K(b + 0.1, 0.1, 0.035, HOLZ, RX, y - 0.02, RZ + TIEFE / 2 + 0.015); });
    S.K(b + 0.2, 0.07, TIEFE + 0.1, HOLZ_D, RX, oben + 0.02, RZ).K(b, oben, 0.03, 0xa67c52, RX, oben / 2, RZ - TIEFE / 2 + 0.035);
    // oben auf dem Regal: alte Körbe, Krüge, eine Laterne
    V.korb(S, RX - 2.3, oben + 0.05, RZ, 1.2); V.korb(S, RX + 1.0, oben + 0.05, RZ, 1.0);
    [[-1.5, 0x8a5a3a], [-1.15, 0x5d7f9a], [1.8, 0xa56a42]].forEach(function (q) { S.W(0.1, 0.13, 0.26, q[1], RX + q[0], oben + 0.18, RZ, null, 14).W(0.06, 0.1, 0.07, q[1], RX + q[0], oben + 0.34, RZ, null, 14).R(0.06, 0.014, q[1], RX + q[0] + 0.13, oben + 0.22, RZ); });
    W.hindernis(RX - b / 2 - 0.1, H.z0, RX + b / 2 + 0.1, RZ + TIEFE / 2 + 0.06);
    // der Tisch zum Auspacken
    S.K(2.7, 0.06, 0.9, HOLZ_H, TISCH_X, TISCH_H - 0.03, TISCH_Z).K(2.5, 0.12, 0.7, HOLZ, TISCH_X, TISCH_H - 0.11, TISCH_Z); [[-1.2, -0.35], [1.2, -0.35], [-1.2, 0.35], [1.2, 0.35]].forEach(function (q) { S.K(0.09, TISCH_H - 0.05, 0.09, HOLZ_D, TISCH_X + q[0], TISCH_H / 2 - 0.02, TISCH_Z + q[1]); });
    S.K(2.2, 0.05, 0.6, HOLZ, TISCH_X, 0.2, TISCH_Z); S.K(0.42, 0.24, 0.34, 0xb98a55, TISCH_X - 0.6, 0.35, TISCH_Z).K(0.36, 0.02, 0.28, 0x6b4426, TISCH_X - 0.6, 0.465, TISCH_Z).K(0.5, 0.2, 0.36, 0xa9763f, TISCH_X + 0.5, 0.33, TISCH_Z).K(0.44, 0.02, 0.3, 0x6b4426, TISCH_X + 0.5, 0.425, TISCH_Z);
    W.block(TISCH_X, TISCH_Z, 2.7, 0.9);
    R.A.flach(1, 44, -21.2, 4.6, 1.5, 0.056);

    // ----- Saftfässer an der Westwand -----
    for (i = 0; i < 3; i++) fass(S, 37.95, 0.62, -24.75 + i * 1.12, 0.46, 0.92);
    for (i = 0; i < 2; i++) fass(S, 37.95, 1.42, -24.19 + i * 1.12, 0.42, 0.88);
    S.K(1.0, 0.16, 3.4, HOLZ_D, 37.9, 0.08, -23.63); [-25.3, -21.96].forEach(function (q) { S.K(0.9, 0.3, 0.12, HOLZ, 37.9, 0.3, q); });
    S.W(0.02, 0.02, 0.16, 0xd9b44a, 38.5, 0.42, -23.63, { rz: Math.PI / 2 }, 8).K(0.03, 0.09, 0.03, 0xd9b44a, 38.5, 0.47, -23.63).W(0.13, 0.1, 0.2, 0x9aa4ac, 38.62, 0.1, -23.63, null, 14).W(0.12, 0.12, 0.01, 0xe0a832, 38.62, 0.17, -23.63, null, 14);
    W.hindernis(H.x0, -25.8, 38.72, -21.9);
    // Winterschlaf: Schlitten, Skier und Schlittschuhe lehnen an der Wand
    R.an(37.5, -20.9, Math.PI / 2, function (q) { [-0.2, 0.2].forEach(function (v) { q.K(0.05, 1.25, 0.05, 0xb5793f, v, 0.68, -0.1, { rx: -0.16 }).R(0.13, 0.024, 0xb5793f, v, 1.33, -0.08, { ry: Math.PI / 2 }); }); for (var s = 0; s < 6; s++) q.K(0.52, 0.09, 0.03, s % 2 ? 0xc0392b : 0xd9a86a, 0, 0.3 + s * 0.17, -0.03 - s * 0.027, { rx: -0.16 }); });
    R.an(37.45, -20.0, Math.PI / 2, function (q) { [[-0.16, 0x2e86c1], [0.02, 0x2e86c1], [0.24, 0xe84393], [0.4, 0xe84393]].forEach(function (v, s) { var l = s < 2 ? 1.75 : 1.4; q.K(0.085, l, 0.025, v[1], v[0], l / 2 + 0.02, -0.08, { rx: -0.08 }).K(0.085, 0.16, 0.025, v[1], v[0], l + 0.08, -0.11, { rx: 0.4 }).K(0.09, 0.1, 0.06, 0x2b2b2b, v[0], l * 0.45, -0.05); }); });
    W.hindernis(H.x0, -21.3, 37.85, -19.6);
    // Brennholz, ordentlich gestapelt, in der Ecke vorn links
    for (j = 0; j < 5; j++) for (i = 0; i < 9 - (j % 2); i++) S.W(0.095, 0.095, 0.6, 0x7a5230, 37.95 + (j % 2) * 0.1 + i * 0.2, 0.1 + j * 0.172, -18.5, { rx: Math.PI / 2 }, 9).W(0.08, 0.08, 0.605, (i + j) % 3 ? 0xd9b583 : 0xc99f6a, 37.95 + (j % 2) * 0.1 + i * 0.2, 0.1 + j * 0.172, -18.5, { rx: Math.PI / 2 }, 9);
    W.hindernis(37.2, -18.9, 39.9, -18.05);
    // ----- Omas Einmachgläser an der Ostwand -----
    R.an(50.42, -24.0, -Math.PI / 2, function (q) {
      q.K(2.9, 0.05, 0.36, HOLZ_D, 0, 2.02, 0).K(2.9, 2.0, 0.03, 0x7a5230, 0, 1.0, -0.17); [-1.43, 0, 1.43].forEach(function (v) { q.K(0.06, 2.0, 0.36, HOLZ, v, 1.0, 0); });
      for (var y = 0; y < 4; y++) { q.K(2.86, 0.045, 0.36, HOLZ_H, 0, 0.12 + y * 0.48, 0); for (var g = 0; g < 14; g++) { if (g === 7 - (y % 2)) continue; glas(q, -1.3 + g * 0.2, 0.145 + y * 0.48, 0.02 + (g % 2) * 0.02, [[0xa8242c, 0xf4a93a, 0x7a2f6b, 0xd8593a], [0x6f9a3a, 0xf0d36a, 0xc0392b, 0xe8862e], [0xf4a93a, 0x7a2f6b, 0x6f9a3a, 0xa8242c], [0xd8593a, 0xf0d36a, 0x6f9a3a, 0x7a2f6b]][y][Math.floor(g / 2) % 4], g); } }
    });
    W.hindernis(50.1, -25.5, 50.8, -22.5);
    // ----- Opas Werkbank an der Nordwand -----
    R.an(48.6, -25.35, 0, function (q) {
      q.K(1.9, 0.09, 0.62, 0xb98552, 0, 0.86, 0).K(1.7, 0.04, 0.5, HOLZ_D, 0, 0.3, 0); [[-0.85, -0.22], [0.85, -0.22], [-0.85, 0.24], [0.85, 0.24]].forEach(function (v) { q.K(0.1, 0.82, 0.1, HOLZ_D, v[0], 0.41, v[1]); });
      q.K(1.7, 0.75, 0.03, 0x8a6236, 0, 1.45, -0.21);                                                                                                           // Lochbrett mit Werkzeug
      q.K(0.05, 0.34, 0.03, 0xc9a06a, -0.65, 1.42, -0.18).K(0.2, 0.07, 0.05, EISEN, -0.65, 1.6, -0.18).K(0.36, 0.1, 0.012, 0xc4ccd2, -0.22, 1.5, -0.18, { rz: 0.1 }).K(0.12, 0.1, 0.03, 0xc0392b, -0.45, 1.48, -0.18).W(0.014, 0.014, 0.24, 0xc4ccd2, 0.14, 1.42, -0.18, null, 6).W(0.024, 0.024, 0.12, 0xf1a32e, 0.14, 1.6, -0.18, null, 8).W(0.014, 0.014, 0.2, 0xc4ccd2, 0.26, 1.44, -0.18, null, 6).W(0.024, 0.024, 0.12, 0x2e86c1, 0.26, 1.6, -0.18, null, 8).R(0.09, 0.016, 0xd9b44a, 0.55, 1.5, -0.18);
      q.K(0.3, 0.18, 0.22, 0x2e6fa3, 0.62, 0.99, 0.05).K(0.12, 0.03, 0.03, 0xc4ccd2, 0.62, 1.1, 0.05).K(0.34, 0.03, 0.12, 0xe0bb82, -0.3, 0.92, 0.1, { ry: 0.3 }).K(0.03, 0.14, 0.14, 0xe0bb82, -0.62, 0.97, 0.05).K(0.2, 0.09, 0.03, 0xe0bb82, -0.55, 0.96, 0.15);          // ein halbes Vogelhaus
      for (var v = 0; v < 7; v++) q.K(0.05, 0.006, 0.03, 0xe9cf9c, -0.1 + v * 0.07, 0.908, 0.2 - (v % 3) * 0.06, { ry: v });
    });
    W.hindernis(47.6, -25.8, 49.6, -25.0);
    // Zwiebelzöpfe, Kräuter und Maiskolben hängen an einer Stange über der Werkbank
    S.W(0.025, 0.025, 2.2, HOLZ_D, 40.0, 2.3, -25.25, { rz: Math.PI / 2 }, 8);
    [39.2, 39.62, 40.04, 40.46, 40.84].forEach(function (x, q) { for (var y = 0; y < 5; y++) { if (q % 2) S.nimm(new THREE.SphereGeometry(0.052, 10, 7), q === 1 ? 0xd99a4a : 0xf3ece0, x + (y % 2 ? 0.035 : -0.035), 2.16 - y * 0.1, -25.24); else S.K(0.03, 0.34, 0.02, [0x6f9a4a, 0x8fae5a, 0x9a7fc0][q / 2], x + (y - 2) * 0.022, 2.08, -25.24, { rz: (y - 2) * 0.13 }); } if (!(q % 2)) S.W(0.024, 0.024, 0.04, 0xb5342a, x, 2.22, -25.24, null, 8); });
    // Kartoffelkiste mit schrägem Deckel unter der Stange
    S.K(1.6, 0.6, 0.6, 0xa9763f, 39.9, 0.3, -25.4).K(1.66, 0.05, 0.4, HOLZ_D, 39.9, 0.68, -25.56, { rx: 0.5 }).K(1.5, 0.02, 0.5, 0x5a3e26, 39.9, 0.6, -25.38); for (i = 0; i < 16; i++) V.WAREN.kartoffel.bau(S, 39.25 + (i % 8) * 0.185, 0.6, -25.2 - Math.floor(i / 8) * 0.13, i); [-0.4, 0.4].forEach(function (v) { S.K(0.02, 0.56, 0.62, HOLZ_D, 39.9 + v, 0.3, -25.4); });
    W.hindernis(39.0, -25.8, 40.8, -25.05);
    // ----- Opas Truhe, Weihnachtskiste und ein altes Schaukelpferdchen im Osten -----
    M.truhe(R, 50.2, -21.4, -Math.PI / 2, 0x4f6f8f); W.block(50.2, -21.4, 0.55, 0.95);
    R.an(50.25, -19.9, -Math.PI / 2, function (q, L) { q.K(0.8, 0.44, 0.56, 0xc9a26a, 0, 0.22, 0).K(0.82, 0.05, 0.58, 0xb5894f, 0, 0.3, 0); [[-0.26, 0xc0392b], [-0.06, 0xd9b44a], [0.14, 0x2e86c1], [0.3, 0xc0392b]].forEach(function (v, s) { q.nimm(new THREE.SphereGeometry(0.085, 12, 9), v[1], v[0], 0.48, (s % 2) * 0.16 - 0.08); }); for (var s = 0; s < 5; s++) { q.K(0.02, 0.24, 0.05, 0xe9c04a, 0.08, 0.68, -0.18, { rz: s * Math.PI / 5 }); } for (s = 0; s < 8; s++) q.nimm(new THREE.SphereGeometry(0.05, 8, 6), 0x3f7a3a, -0.4 + s * 0.11, 0.46, 0.26); });
    W.block(50.25, -19.9, 0.6, 0.85);
    // Mauseloch mit rundem Bogen in der Nordwand
    S.W(0.12, 0.12, 0.02, 0x1c1510, 41.0 - 0.02, 0.1, -25.47, { rx: Math.PI / 2 }, 16).K(0.24, 0.1, 0.02, 0x1c1510, 40.98, 0.05, -25.47);
    // Lampen: zwei Glühbirnen mit Blechschirm und eine Laterne auf dem Tisch
    [[41.2, -22.2], [47.2, -22.2]].forEach(function (q) { S.W(0.01, 0.01, 0.5, 0x2b2b2b, q[0], 2.62, q[1], null, 5).nimm(new THREE.CylinderGeometry(0.05, 0.24, 0.16, 16, 1, true), 0x2f6b5a, q[0], 2.32, q[1]); R.L.nimm(new THREE.SphereGeometry(0.07, 10, 8), 0xffe3a0, q[0], 2.23, q[1]); });
    R.an(TISCH_X + 1.17, TISCH_Z - 0.28, 0, function (q, L) { q.W(0.07, 0.08, 0.03, EISEN, 0, TISCH_H + 0.015, 0, null, 12).W(0.02, 0.075, 0.05, EISEN, 0, TISCH_H + 0.2, 0, null, 12).R(0.045, 0.007, EISEN, 0, TISCH_H + 0.25, 0); [0, 1, 2, 3].forEach(function (s) { q.K(0.009, 0.15, 0.009, EISEN, Math.cos(s * 1.571) * 0.06, TISCH_H + 0.1, Math.sin(s * 1.571) * 0.06); }); L.W(0.035, 0.04, 0.09, 0xffc65a, 0, TISCH_H + 0.09, 0, null, 10); });
    // ein paar Spinnweben in den Ecken, ein Besen
    S.W(0.016, 0.016, 1.4, 0xc9a06a, 41.0, 0.78, -18.35, { rx: 0.16 }, 7).K(0.34, 0.2, 0.09, 0xd9b45a, 41.0, 0.12, -18.24, { rx: 0.16 });
  }
  // Die Balkendecke: Sie ist nur zu sehen, wenn man vor dem Regal steht (sonst schaut man von oben in den Raum)
  function baueDecke() {
    decke = new THREE.Group(); var S = new STUBEN.Sammler(), x; S.ort(0, 0, 0); S.K(13.6, 0.04, 4.5, 0x8a6a48, 44, 2.8, -23.55).K(13.6, 0.35, 0.2, 0x8f8676, 44, 2.65, -25.85).K(40, 7, 0.1, 0x4a4238, 44, 5.9, -26.3).K(40, 3.2, 0.1, 0x4a4238, 24.3, 1.5, -26.1).K(26, 3.2, 0.1, 0x4a4238, 64.4, 1.5, -26.1).K(40, 0.02, 14, 0x3a2f26, 44, 0.05, -10.8);       /* hochkant steht die Kamera weit weg: rundherum ist es dann dunkel statt Wiese und Himmel */ for (x = 37.4; x < 50.8; x += 1.2) S.K(0.15, 0.14, 4.4, 0x5f3f26, x, 2.71, -23.6);
    var m = S.fertig(decke, V.stoff()); m.castShadow = false; decke.visible = false; gruppe.add(decke);
  }
  function boden(g, H) {
    var t = STUBEN.bild(256, 256, function (c) {                    // alte Ziegel im Fischgrät
      c.fillStyle = '#6a4a38'; c.fillRect(0, 0, 256, 256); var f = ['#a8664a', '#9c5c42', '#b57254', '#96583f', '#ad6e52'];
      for (var y = 0; y < 8; y++) for (var x = -1; x < 5; x++) { c.fillStyle = f[(x * 3 + y * 2 + 10) % 5]; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 5); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((H.x1 - H.x0) / 1.1, (H.z1 - H.z0) / 1.1);
    var n = new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0, H.z1 - H.z0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    n.rotation.x = -Math.PI / 2; n.position.set((H.x0 + H.x1) / 2, 0.04, (H.z0 + H.z1) / 2); n.receiveShadow = true; g.add(n);
  }
  function fass(S, x, y, z, r, l) {      // liegt, der Deckel schaut in den Raum (nach Osten)
    S.nimm(new THREE.CylinderGeometry(r * 0.86, r, l / 2, 18, 1), 0xa8703c, x + l / 4, y, z, { rz: -Math.PI / 2 }).nimm(new THREE.CylinderGeometry(r, r * 0.86, l / 2, 18, 1), 0x9a6434, x - l / 4, y, z, { rz: -Math.PI / 2 }).W(r * 0.78, r * 0.78, 0.012, 0xc08a4e, x + l / 2 + 0.003, y, z, { rz: -Math.PI / 2 }, 18);
    [-0.4, -0.14, 0.14, 0.4].forEach(function (q) { S.nimm(new THREE.TorusGeometry(r * (Math.abs(q) > 0.3 ? 0.9 : 0.97), 0.016, 5, 20), EISEN, x + q * l, y, z, { ry: Math.PI / 2 }); });
    [-0.3, 0, 0.3].forEach(function (q) { S.K(0.008, r * 1.5 * Math.sqrt(1 - q * q * 1.6), 0.012, 0x8a5a30, x + l / 2 + 0.01, y, z + q * r * 1.2); });
  }
  function glas(S, x, y, z, f, i) { S.W(0.066, 0.066, 0.15, f, x, y + 0.078, z, null, 11).W(0.06, 0.066, 0.02, 0xe9eef0, x, y + 0.163, z, null, 11).W(0.066, 0.066, 0.025, i % 3 === 0 ? 0xfff6e0 : i % 3 === 1 ? 0xc0392b : 0xd9b44a, x, y + 0.183, z, null, 11).K(0.07, 0.05, 0.004, 0xfffaf0, x, y + 0.075, z + 0.066); }

  // ================= Was im Regal liegt =================
  function fachOrt(id) { for (var r = 0; r < 3; r++) { var s = V.REGAL[r].indexOf(id); if (s >= 0) return [RX + (s - 2) * BREIT, BRETT[r], RZ, r, s]; } return null; }
  function maleRegal() {
    if (!gruppe) return; var l = V.stand().regal, name = V.ALLE.map(function (id) { return l[id] || 0; }).join(); if (name === gemalt) return; gemalt = name;
    if (inhalt) { gruppe.remove(inhalt); inhalt.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); }
    inhalt = new THREE.Group(); var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    V.ALLE.forEach(function (id) {
      var F = fachOrt(id), n = l[id] || 0, y = F[1], x = F[0], kiste = F[3] > 0 || id === 'erdbeere' || id === 'eier';
      if (kiste) { S.K(0.98, 0.025, 0.36, 0xb58a56, x, y + 0.014, RZ); [-1, 1].forEach(function (s) { S.K(0.98, 0.07 + (s < 0 ? 0.08 : 0), 0.02, 0xc79a62, x, y + 0.04 + (s < 0 ? 0.04 : 0), RZ + s * 0.175).K(0.02, 0.1, 0.36, 0xa87c48, x + s * 0.485, y + 0.05, RZ); }); y += 0.05; }
      if (n) V.packe(S, id, n, x, y, RZ, 0.94, 0.33, 0.44, GROSS[id] || 1.4, kiste ? 0.06 : 0);
    });
    var m = S.fertig(inhalt, V.stoff()); m.castShadow = false; gruppe.add(inhalt); maleSchilder();
  }
  // Die Schilder an den Brettern: ein gemaltes Bild für alle 15 (Bildchen, Name, Zahl)
  function maleSchilder(blink) {
    var c, g, P = 1024 / 5, Q = 384 / 3, l = V.stand().regal;
    if (!schildBild) { c = document.createElement('canvas'); c.width = 1024; c.height = 384; schildBild = new THREE.CanvasTexture(c); schildBild.colorSpace = THREE.SRGBColorSpace; schildBild.anisotropy = 4; }
    c = schildBild.image; g = c.getContext('2d'); g.clearRect(0, 0, 1024, 384); g.textBaseline = 'middle';
    V.ALLE.forEach(function (id, i) {
      var x = (i % 5) * P, y = Math.floor(i / 5) * Q, n = l[id] || 0; g.fillStyle = blink === id ? '#ffe066' : n ? '#fffaf0' : '#e9ddc6'; g.strokeStyle = blink === id ? '#e84393' : '#8a5a33'; g.lineWidth = blink === id ? 12 : 7;
      g.beginPath(); g.rect(x + 6, y + 8, P - 12, Q - 16); g.fill(); g.stroke();
      g.textAlign = 'left'; g.font = '62px sans-serif'; g.fillStyle = '#3a2a1c'; g.fillText(V.WAREN[id].bild, x + 18, y + Q / 2 + 4);
      g.textAlign = 'center'; g.font = 'bold ' + (n > 9 ? 58 : 66) + 'px sans-serif'; g.fillStyle = n ? '#27853f' : '#b7a688'; g.fillText(String(n), x + P - 56, y + Q / 2 + 4);
    });
    schildBild.needsUpdate = true;
    if (!schild) {
      var pos = [], uv = [], nor = [], E = 0.002;
      V.ALLE.forEach(function (id, i) { var F = fachOrt(id), b = 0.24, h = 0.075, z = RZ + TIEFE / 2 + 0.04, y = F[1] - 0.03, u0 = (i % 5) / 5 + E, u1 = (i % 5 + 1) / 5 - E, v1 = 1 - Math.floor(i / 5) / 3 - E, v0 = 1 - (Math.floor(i / 5) + 1) / 3 + E; [[-1, 1, u0, v1], [-1, -1, u0, v0], [1, -1, u1, v0], [-1, 1, u0, v1], [1, -1, u1, v0], [1, 1, u1, v1]].forEach(function (q) { pos.push(F[0] + q[0] * b, y + q[1] * h, z); uv.push(q[2], q[3]); nor.push(0, 0, 1); }); });
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      schild = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: schildBild, transparent: true })); gruppe.add(schild);
    }
  }

  // ================= Einräumen =================
  function starte() {
    var n = V.korbZahl(); A = { H: V.hofAnfang(C, API, 42.1, -23.3, Math.PI / 2 + 0.5), B: V.Buehne(C.szene, C.kamera), da: [], wahl: null, geraeumt: 0, muenzen: d().muenzen, blinkT: 0, satz: 0, poseT: 0 };
    A.korb = A.B.form(function (S) { V.korb(S, 0, 0, 0, 1.15); }); A.B.dazu(A.korb, TISCH_X - 1.02, TISCH_H, TISCH_Z - 0.12);
    A.ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 28), new THREE.MeshBasicMaterial({ color: 0xe84393 })); A.ring.rotation.x = Math.PI / 2; A.ring.visible = false; A.B.g.add(A.ring);
    if (!decke) baueDecke(); decke.visible = true; kamera(); lege(); knoepfe(); meldung(n ? 'Tippe eine Sache auf dem Tisch an und dann ihr Fach im Regal.' : 'Dein Korb ist leer. Tippe auf ein Fach, wenn du etwas herausholen möchtest.', 6);
  }
  function d() { return STAND.daten; }
  function kamera() { A.bw = window.innerWidth; A.bh = window.innerHeight; var hoch = A.bh > A.bw; C.setzeKamera(V.schau(C, RX, hoch ? 1.12 : 1.16, RZ + 0.55, 4.6, 1.15, hoch ? 6.1 : 6.2), true); }
  function meldung(t, sek) { A.text = t; A.textT = sek || 4; }
  // Legt Sachen aus dem Korb auf den Tisch, bis er voll ist. Gleiche Sachen liegen nebeneinander
  function lege() {
    var k = V.stand().korb, liegt = {}, frei = [], i;
    A.da.forEach(function (T) { liegt[T.id] = (liegt[T.id] || 0) + 1; });
    for (i = 0; i < REIHE * REIHEN; i++) if (!A.da.some(function (T) { return T.nr === i; })) frei.push(i);
    var warte = []; V.ALLE.forEach(function (id) { for (var n = (k[id] || 0) - (liegt[id] || 0); n > 0; n--) warte.push(id); });
    frei.slice(0, warte.length).forEach(function (nr, j) {
      var id = warte[j], o = A.B.stueck(id, nr), p = tischOrt(nr); o.scale.setScalar(id === 'kuerbis' ? 0.8 : id === 'brot' || id === 'kaese' ? 0.95 : 1.15); A.B.dazu(o, TISCH_X - 1.02, TISCH_H + 0.15, TISCH_Z - 0.12); var T = { id: id, o: o, nr: nr, da: false }; o.rotation.y = id === 'moehre' || id === 'gurke' || id === 'mais' ? 0.75 : 0; A.da.push(T);
      A.B.fliege(o, p[0], p[1], p[2], 0.45, function () { T.da = true; KERN.ton(420 + nr * 18, 0.05, 'triangle', 0.06); }, 0.3, j * 0.07);
    });
    A.korb.visible = k && V.korbZahl() > 0; A.rest = warte.length - Math.min(frei.length, warte.length);
  }
  function tischOrt(nr) { return [TISCH_X - 0.62 + (nr % REIHE) * 0.235, TISCH_H, TISCH_Z - 0.16 + Math.floor(nr / REIHE) * 0.33]; }
  function waehle(T) { A.wahl = T; A.falsch = 0; if (T) { KERN.ton(660, 0.07, 'triangle', 0.12); meldung('In welches Fach ' + (V.WAREN[T.id].name === 'Ei' ? 'kommt das Ei' : 'gehört das hier') + '? Such das Schild mit ' + V.WAREN[T.id].bild + '.', 5); } knoepfe(); }
  // Ein Stück von seinem Platz ins Fach fliegen lassen
  function rein(T, spaeter) {
    if (!T.da || T.fliegt) return; T.fliegt = true; if (A.wahl === T) A.wahl = null;
    var F = fachOrt(T.id); setzePose('arm', 0.5);
    A.B.fliege(T.o, F[0] + (Math.random() - 0.5) * 0.3, F[1] + 0.12, RZ + 0.1, 0.5, function () {
      A.B.weg(T.o); A.da.splice(A.da.indexOf(T), 1); var was = V.einraeumen(T.id); A.geraeumt++; maleRegal(); A.blink = T.id; A.blinkT = 0.5; maleSchilder(T.id);
      if (was === 'neu') { KERN.klang('perfekt'); KERN.meldung('⭐ Neu im Regal: ' + V.WAREN[T.id].mehr + '! +' + V.LOHN.neu + ' 🪙', 'perfekt'); }
      else if (was === 'alle') { KERN.klang('perfekt'); KERN.meldung('🏆 In jedem Fach liegt etwas! Das Vorratsregal ist komplett. +' + V.LOHN.alle + ' 🪙', 'perfekt'); STAND.tagebuch('vorrat'); }
      else if (was === 'markt') { KERN.ton(980, 0.1, 'triangle', 0.12); KERN.meldung('Das Fach ist voll. Papa nimmt den Rest mit auf den Markt: +1 🪙', 'gut'); }
      else KERN.ton(300 + Math.random() * 60, 0.07, 'triangle', 0.16);
      lege(); knoepfe(); if (!V.korbZahl() && !A.da.length) fertig();
    }, 0.45, spaeter);
  }
  function fertig() { KERN.klang('gut'); meldung('Alles eingeräumt! ' + (A.geraeumt > 5 ? 'Das sieht ja aus wie im Laden.' : 'So ordentlich!'), 6); }
  function knoepfe() {
    var L = [], T = A.wahl;
    if (T) { var n = A.da.filter(function (q) { return q.id === T.id && !q.fliegt; }).length; if (n > 1) L.push({ bild: V.WAREN[T.id].bild, text: 'Alle ' + n + ' einräumen', klasse: 'los', tun: function () { alle(T.id); } }); }
    L.push({ bild: '✔️', text: 'Fertig', klasse: V.korbZahl() ? '' : 'los', tun: abbruch }); C.zeigeWerkzeug(L);
  }
  function alle(id) { A.wahl = null; A.da.filter(function (q) { return q.id === id && !q.fliegt; }).forEach(function (q, i) { rein(q, i * 0.12); }); knoepfe(); }
  function fachUnter(e) { return A.B.naechstes(e, V.ALLE.map(function (id) { var F = fachOrt(id); return [F[0], F[1] + 0.2, RZ + TIEFE / 2, id]; }), Math.max(70, window.innerHeight * 0.13)); }
  function sacheUnter(e) { return A.B.naechstes(e, A.da.filter(function (T) { return T.da && !T.fliegt; }).map(function (T) { var p = tischOrt(T.nr); return [p[0], p[1] + 0.05, p[2], T]; }), Math.max(40, window.innerHeight * 0.055)); }
  function insFach(T, id) {
    if (T.id === id) { rein(T); return true; }
    KERN.ton(200, 0.12, 'sine', 0.14); A.blink = T.id; A.blinkT = 1.4; maleSchilder(T.id); var W = V.WAREN[id]; meldung('Hier wohnen die ' + W.mehr + ' ' + W.bild + '. Schau, das richtige Schild leuchtet!', 4); return false;
  }
  function heraus(id) {
    var l = V.stand().regal; if (!l[id]) { meldung('Im Fach für ' + V.WAREN[id].mehr + ' ' + V.WAREN[id].bild + ' liegt noch nichts.', 3); KERN.ton(240, 0.08, 'sine', 0.1); return; }
    if (A.da.length >= REIHE * REIHEN) { meldung('Der Tisch ist voll. Räum erst etwas ein.', 3); return; }
    if (!V.herausnehmen(id)) return; maleRegal(); KERN.ton(520, 0.07, 'triangle', 0.12); setzePose('arm', 0.5);
    var nr = 0; while (A.da.some(function (T) { return T.nr === nr; })) nr++;
    var F = fachOrt(id), o = A.B.stueck(id, nr), p = tischOrt(nr), T = { id: id, o: o, nr: nr, da: false }; o.scale.setScalar(id === 'kuerbis' ? 0.8 : id === 'brot' || id === 'kaese' ? 0.95 : 1.15); o.rotation.y = id === 'moehre' || id === 'gurke' || id === 'mais' ? 0.75 : 0; A.B.dazu(o, F[0], F[1] + 0.15, RZ + 0.2); A.da.push(T); A.B.fliege(o, p[0], p[1], p[2], 0.5, function () { T.da = true; }, 0.35);
    A.korb.visible = true; meldung('Ein Stück mehr in deinem Korb: ' + V.menge(id, 1) + '.', 3); knoepfe();
  }
  function tipp(e) {
    if (!A || A.zog) return;
    var T = sacheUnter(e); if (T) { waehle(A.wahl === T ? null : T); return; }
    var id = fachUnter(e); if (!id) return;
    if (A.wahl) insFach(A.wahl, id); else heraus(id);
  }
  // Mit dem Finger ziehen: Die Sache hängt am Finger, Loslassen über dem Fach legt sie hinein
  function zeiger(typ, e) {
    if (!A) return;
    if (typ === 'start') { A.zog = false; A.zug = sacheUnter(e); A.von = [e.clientX, e.clientY]; }
    else if (typ === 'zug' && A.zug) {
      if (!A.zog && Math.hypot(e.clientX - A.von[0], e.clientY - A.von[1]) < 14) return;
      if (!A.zog) { A.zog = true; A.wahl = null; KERN.ton(660, 0.06, 'triangle', 0.1); }
      var p = A.B.trifft(e, 0, 0, 1, RZ + 0.62); if (p) A.zug.o.position.set(p[0], Math.max(0.1, p[1] - 0.05), p[2]);
    } else if (typ === 'ende' && A.zug) {
      var T = A.zug; A.zug = null; if (!A.zog) return;
      var id = fachUnter(e); if (!id || !insFach(T, id)) { var q = tischOrt(T.nr); A.B.fliege(T.o, q[0], q[1], q[2], 0.35, null, 0.1); }
    }
  }
  function setzePose(p, sek) { A.poseT = sek; }
  function hinweis() { return A && A.textT > 0 ? A.text : A && A.da.length ? 'Noch ' + V.korbZahl() + (V.korbZahl() === 1 ? ' Sache' : ' Sachen') + ' zum Einräumen.' : ''; }
  function abbruch() { if (!A) return; var n = A.geraeumt; A.B.ende(); decke.visible = false; V.hofEnde(C, A.H); A = null; C.setzeModus('frei'); if (n) KERN.meldung('🧺 ' + n + (n === 1 ? ' Sache' : ' Sachen') + ' eingeräumt', 'gut'); STAND.speichere(); }

  // ================= Jedes Bild =================
  function schritt(dt) {
    if (!C) return;
    var hier = HAEUSER.offen('bauer') && HAEUSER.stock() === 2; if (hier) { maleRegal(); mausSchritt(dt); }
    if (!A) return;
    d().stunde = Math.min(d().stunde, A.H.stunde + 0.02); A.B.schritt(dt); A.textT -= dt; A.poseT -= dt; if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) kamera();
    if (A.blinkT > 0) { A.blinkT -= dt; if (A.blinkT <= 0) maleSchilder(); }
    C.S.figur.setzePose(A.poseT > 0 ? { armR: [-1.35, 0, -0.15], ellR: [-0.25, 0, 0], armL: [-0.4, 0, 0.1], ellL: [-0.8, 0, 0], rumpf: [0.08, 0, 0], hoch: 0.8 } : 'steh');
    A.ring.visible = !!A.wahl && A.wahl.da && !A.zog; if (A.wahl) { var p = A.wahl.o.position, q = tischOrt(A.wahl.nr); A.ring.position.set(q[0], q[1] + 0.012, q[2]); if (!A.wahl.fliegt && A.zug !== A.wahl) p.y = q[1] + 0.05 + Math.sin(A.B.t * 6) * 0.02; }
    A.da.forEach(function (T) { if (T !== A.wahl && T.da && !T.fliegt && T !== A.zug && !A.B.flug.some(function (F) { return F.o === T.o; })) T.o.position.y = TISCH_H; });
  }
  // Das Mäuschen schaut ab und zu aus seinem Loch
  function mausSchritt(dt) {
    if (!maus) { maus = new THREE.Group(); var S = new STUBEN.Sammler(); S.ort(0, 0, 0); S.nimm(new THREE.SphereGeometry(0.05, 12, 9), 0x9a8f86, 0, 0.05, 0, { sz: 1.5 }).nimm(new THREE.SphereGeometry(0.036, 12, 9), 0xa89d94, 0, 0.07, 0.075, { sz: 1.2 }).nimm(new THREE.SphereGeometry(0.008, 8, 6), 0xe08a9a, 0, 0.068, 0.122); [-1, 1].forEach(function (s) { S.nimm(new THREE.SphereGeometry(0.024, 10, 8), 0xd9a8a4, s * 0.03, 0.108, 0.06, { sz: 0.35 }).nimm(new THREE.SphereGeometry(0.006, 6, 5), 0x1a1210, s * 0.017, 0.082, 0.109); }); S.W(0.004, 0.006, 0.16, 0xd9a8a4, 0, 0.03, -0.14, { rx: 1.4 }, 5); S.fertig(maus, V.stoff()); gruppe.add(maus); }
    mausT += dt; var S2 = C.S, nah = Math.hypot(S2.x - 40.98, S2.z + 24.6) < 1.5 && S2.tempo > 1.2, k = nah ? 0 : Math.max(0, Math.min(1, Math.sin(mausT * 0.5) * 2)); if (maus.userData.krume > 0) { maus.userData.krume -= dt; k = 1; }
    maus.userData.k = (maus.userData.k || 0) + (k - (maus.userData.k || 0)) * Math.min(1, dt * 5); maus.position.set(40.98, 0.04, -25.5 + maus.userData.k * 0.42); maus.rotation.z = Math.sin(mausT * 9) * 0.03; maus.visible = maus.userData.k > 0.08;
  }

  // ---------- Knöpfe (aus js/haeuser.js, nur wenn man im Keller ist) ----------
  var saftTag = 0, truheNr = 0, TRUHE = [
    'Ganz oben liegt ein altes Foto: Ein Junge mit Zahnlücke sitzt auf einem riesigen Kaltblut. Hinten steht mit Bleistift: „Ich und Bruno, 1951“. Das ist Opa!',
    'Du findest ein Hufeisen, um das ein rotes Band gewickelt ist. „Glück für die Hochzeit“ steht auf dem Zettel. Das war das Hochzeitspferd von Oma Rosa.',
    'Unter einer Wolldecke steckt ein Holzpferd mit nur drei Beinen. Papa sagt, er sucht das vierte Bein seit dreißig Jahren.',
    'Ein Heft mit Pferdenamen, ordentlich untereinander: Bruno, Liesel, Mond, Kasper. Hinter jedem Namen ist ein Hufabdruck gemalt.'
  ];
  function zettel(kopf, text, knopf) { C.karte('<h2>' + kopf + '</h2><div class="text">' + text + '</div>', [{ text: knopf || 'Schön!', aktion: function () { C.frei(); } }], true); }
  function aktionen(vor) {
    var n = V.korbZahl();
    vor(TISCH_X, -22.4, 2.3, n ? '🧺 Vorräte einräumen (' + n + ')' : '🧺 Am Vorratsregal', starte);
    vor(39.1, -23.6, 1.3, '🧃 Apfelsaft aus dem Fass probieren', function () {
      if (saftTag === KALENDER.tag()) { zettel('🧃 Der Apfelsaft', 'Ein Becher am Tag, hat Papa gesagt. Sonst ist das Fass bis zum Herbst leer!', 'Na gut'); return; }
      saftTag = KALENDER.tag(); KERN.ton(330, 0.3, 'sine', 0.08); zettel('🧃 Der Apfelsaft', 'Du drehst vorsichtig am Hahn, und goldgelber Saft plätschert in den Becher. Der ist aus den Äpfeln vom Hof gepresst. Süß und ein kleines bisschen sauer!', 'Lecker!');
    });
    vor(49.5, -21.4, 1.1, '📦 In Opas alte Truhe schauen', function () { KERN.ton(150, 0.25, 'triangle', 0.1); zettel('📦 Opas Truhe', TRUHE[truheNr++ % TRUHE.length], 'Spannend!'); });
    if (V.stand().korb.kaese || V.stand().korb.brot) vor(40.98, -24.75, 0.9, '🐭 Dem Mäuschen einen Krümel geben', function () { maus.userData.krume = 5; KERN.ton(1900, 0.06, 'sine', 0.06); KERN.ton(2200, 0.06, 'sine', 0.05, 0.12); KERN.meldung('🐭 Piep! Das Mäuschen schnappt sich den Krümel. Mama verrätst du das lieber nicht.', 'gut'); });
  }

  var API = { baue: baue, start: function (ctx) { C = ctx; A = null; }, schritt: schritt, aktionen: aktionen, tipp: tipp, zeiger: zeiger, hinweis: hinweis, abbruch: abbruch, offen: function () { return !!A; },
    test: { stand: function () { return A; }, starte: starte, waehle: waehle, rein: rein, alle: alle, heraus: heraus, insFach: insFach, fachOrt: fachOrt } };
  return API;
})();
