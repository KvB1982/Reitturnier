// ============================================================
//  HINDERNISSE  -  jedes hat ein eigenes Thema
//  Sonnenblume, Welle, Regenbogen, Hufeisen, Schmetterling, Fliegenpilz – und die Mauer mit Burgtürmen.
//
//  Ein neues Thema ist ein Eintrag in THEMEN: Farben für die Stangen und eine Funktion „fang“,
//  die den Seitenteil baut (im Reitsport heißt er „Fang“). Gebaut wird immer nur EINE Seite:
//  x = 0 ist innen an der Stange, +x zeigt nach außen. Die andere Seite wird gespiegelt.
// ============================================================
var STANGEN_LAENGE = 3.0;      // Meter zwischen den Ständern

var THEMEN = (function () {
  'use strict';
  var PI = Math.PI;
  function bogen(mx, my, rx, ry, w0, w1, n) { var p = []; for (var i = 0; i <= n; i++) { var w = w0 + (w1 - w0) * i / n; p.push([mx + Math.cos(w) * rx, my + Math.sin(w) * ry]); } return p; }

  // Lattenzaun, der nach außen niedriger wird: der Grundstock vieler Fänge
  function latten(K, hI, hA, farbe, farbe2, n) {
    n = n || 5;
    K.farbe(farbe2).kasten(0.86, 0.07, 0.05, 0.47, 0.24, 0).kasten(0.86, 0.07, 0.05, 0.47, Math.min(hI, hA) - 0.2, 0);
    for (var i = 0; i < n; i++) {
      var u = 0.12 + (i + 0.5) * 0.74 / n, h = hI + (hA - hI) * Math.pow((i + 0.5) / n, 0.8), b = 0.74 / n * 0.36;
      K.farbe(farbe).platte([[u - b, 0.12], [u + b, 0.12], [u + b, h - b * 1.2], [u, h], [u - b, h - b * 1.2]], 0.03, 0.035);
    }
    K.farbe(farbe2).kasten(0.08, hA + 0.06, 0.08, 0.91, (hA + 0.06) / 2, 0).kugel(0.055, 0.91, hA + 0.1, 0, 1, 1, 1, 8, 5);
  }
  function sonnenblume(K, x, y, r) {
    var i, w;
    [-1, 1].forEach(function (s) {
      for (i = 0; i < 26; i++) {
        if (K.schlank && i % 2) continue;        // von weitem reicht jedes zweite Blütenblatt
        w = i / 13 * PI + (i > 12 ? PI / 13 : 0); var l = i > 12 ? r * 0.86 : r;
        K.farbe(i > 12 ? 0xffd23a : 0xf7a81b).an({ x: x, y: y, z: s * (i > 12 ? 0.045 : 0.028), dz: w }, function () {
          K.flaeche(s > 0 ? [[r * 0.3, -r * 0.1, 0], [l * 0.75, -r * 0.13, 0.03], [l, 0, 0.0], [r * 0.3, r * 0.1, 0]] : [[r * 0.3, r * 0.1, 0], [l, 0, 0.0], [l * 0.75, -r * 0.13, -0.03], [r * 0.3, -r * 0.1, 0]]);
        });
      }
    });
    K.farbe(0x5b3216).kugel(r * 0.42, x, y, 0, 1, 1, 0.42, 14, 6);
    K.farbe(0x8a5424).kugel(r * 0.24, x, y, 0, 1, 1, 0.86, 10, 5);
  }
  function fluegel(K, x, y, s, farben) {      // ein ganzer Schmetterling, von vorn gesehen
    [-1, 1].forEach(function (d) {
      K.an({ x: x, y: y, sx: d * s, sy: s, sz: s }, function () {
        var oben = [[0.02, 0.0], [0.1, 0.24], [0.27, 0.42], [0.43, 0.42], [0.48, 0.28], [0.42, 0.1], [0.24, -0.02]], unten = [[0.02, 0.0], [0.24, -0.02], [0.36, -0.1], [0.36, -0.26], [0.25, -0.38], [0.13, -0.33], [0.05, -0.16]];
        K.farbe(farben[1]).platte(oben, 0.035).platte(unten, 0.035);
        [1, -1].forEach(function (v) {
          K.farbe(farben[0]);
          [oben, unten].forEach(function (L, j) { var mx = j ? 0.21 : 0.26, my = j ? -0.18 : 0.2; K.platte(L.map(function (p) { return [mx + (p[0] - mx) * 0.76, my + (p[1] - my) * 0.76]; }), 0.012, v * 0.024); });
          K.farbe(0xffffff).kugel(0.05, 0.36, 0.31, v * 0.03, 1, 1, 0.3, 8, 4).kugel(0.035, 0.25, -0.24, v * 0.03, 1, 1, 0.3, 8, 4);
          K.farbe(farben[2]).kugel(0.06, 0.22, 0.17, v * 0.03, 1, 1, 0.3, 8, 4);
        });
      });
    });
    K.farbe(0x3a2440).kugel(0.05 * s, x, y, 0, 0.9, 4.6, 0.9, 8, 6).kugel(0.06 * s, x, y + 0.27 * s, 0, 1, 1, 1, 8, 5);
    [-1, 1].forEach(function (d) { K.stab([x, y + 0.3 * s, 0], [x + d * 0.12 * s, y + 0.46 * s, 0], 0.008, 4).kugel(0.02, x + d * 0.12 * s, y + 0.46 * s, 0, 1, 1, 1, 6, 4); });
  }
  function pilz(K, x, z, h, r) {
    K.farbe(0xf6ecd6).dreh([[r * 0.5, 0], [r * 0.42, h * 0.12], [r * 0.3, h * 0.5], [r * 0.28, h * 0.72]], 12, x, 0, z);
    K.farbe(0xf1e2c4).dreh([[r * 0.29, h * 0.52], [r * 0.46, h * 0.46], [r * 0.3, h * 0.56]], 12, x, 0, z);
    K.farbe(0xe9d9b8).dreh([[r * 0.25, h * 0.7], [r * 0.98, h * 0.6]], 16, x, 0, z);
    var hut = [[r * 0.98, h * 0.6], [r * 1.02, h * 0.64]]; for (var i = 1; i <= 6; i++) { var w = i / 6 * PI / 2; hut.push([Math.cos(w) * r, h * 0.64 + Math.sin(w) * h * 0.36]); } hut[hut.length - 1][0] = 0;
    K.farbe(0xd8291f).dreh(hut, 18, x, 0, z);
    [[0, 0.35], [1.1, 0.5], [2.2, 0.32], [3.3, 0.55], [4.4, 0.3], [5.4, 0.52], [0.6, 0.95], [2.8, 1.0], [4.8, 0.95], [0, 1.5]].forEach(function (p, j) {
      var c = Math.cos(p[1]) * r, y = h * 0.64 + Math.sin(p[1]) * h * 0.36, g = r * (j % 3 ? 0.13 : 0.17);
      K.farbe(0xfffaf0).kugel(g, x + Math.cos(p[0]) * c, y, z + Math.sin(p[0]) * c, 1, 0.75, 1, 8, 5);
    });
  }

  var T = {
    sonne: { stange: [0xf6b21b, 0xffffff], zwei: 0x3f9142, kasten: 0xffffff, blumen: [0xffd23a, 0xf7a81b, 0xffffff], fang: function (K) {
      latten(K, 1.3, 0.72, 0xffffff, 0xf4f1e6);
      [[0.62, 1.36, 0.33], [0.3, 0.92, 0.2], [0.8, 0.72, 0.18]].forEach(function (b, i) {
        K.farbe(0x3b8232).stab([b[0] + 0.03, 0.1, 0.09], [b[0], b[1], 0], 0.02, 6);
        [-1, 1].forEach(function (s, k) { K.farbe(0x4b9a3c).kugel(0.13, b[0] + s * 0.12, b[1] * (0.45 + k * 0.14), 0.1, 1, 0.36, 0.3, 7, 4); });
        K.an({ z: 0.1 }, function () { sonnenblume(K, b[0], b[1], b[2]); });
      });
    } },
    welle: { stange: [0x1f6fd0, 0xffffff], zwei: 0x7cc7f0, kasten: 0x1d4f91, blumen: [0xffffff, 0x8fd3ff, 0xffe27a], fang: function (K) {
      // drei Wellen hintereinander, die vorderste ist die hellste
      [[0x174f9c, 1.52, -0.07, 0], [0x2f86d6, 1.22, 0, 0.06], [0x74c4ee, 0.86, 0.07, 0.12]].forEach(function (w) {
        var h = w[1], v = w[3], p = [[0.06, 0.1], [0.06, h * 0.93]].concat(bogen(0.3 + v, h * 0.86, 0.25 + v * 0.4, h * 0.14, PI * 0.95, PI * 0.02, 9), [[0.6 + v, h * 0.74], [0.5 + v, h * 0.66]], bogen(0.44 + v, h * 0.76, 0.09, 0.09, -0.3, -PI * 1.05, 5).slice(1), [[0.36 + v, h * 0.62], [0.5 + v, h * 0.45], [0.7 + v * 0.8, h * 0.33], [0.95, h * 0.27], [0.95, 0.1]]);
        K.farbe(w[0]).platte(p, 0.05, w[2]);
        for (var i = 0; i < 8; i++) { var a = PI * (0.95 - i * 0.13); K.farbe(0xffffff).kugel(0.05 + (i % 3) * 0.012, 0.3 + v + Math.cos(a) * (0.25 + v * 0.4), h * 0.86 + Math.sin(a) * h * 0.14, w[2], 1, 1, 0.8, 7, 5); }
      });
      K.farbe(0x1d4f91).kasten(0.92, 0.12, 0.26, 0.5, 0.14, 0);
      K.farbe(0xffffff).kugel(0.05, 0.8, 0.62, 0.1, 1, 1, 1, 8, 5).kugel(0.035, 0.72, 0.78, 0.1, 1, 1, 1, 8, 5);
    } },
    regenbogen: { stange: [0xe5412d, 0xffffff], zwei: 0x7b4fc9, kasten: 0xffffff, blumen: [0xe5412d, 0xffd23a, 0x4aa3e8, 0xe667b4], fang: function (K) {
      [0xe5412d, 0xf58a1f, 0xffd23a, 0x43b049, 0x2f86d6, 0x7b4fc9].forEach(function (f, i) {
        var r = 0.92 - i * 0.1, ry = 1.62 - i * 0.155, n = K.schlank ? 7 : 14;
        K.farbe(f).platte(bogen(0.06, 0.12, r, ry, 0, PI / 2, n).concat(bogen(0.06, 0.12, r - 0.101, ry - 0.157, PI / 2, 0, n)), 0.07 + (i % 2) * 0.012);
      });
      K.farbe(0xffffff);
      [[0.75, 0.2, 0.2], [0.94, 0.17, 0.16], [0.56, 0.16, 0.15], [0.84, 0.32, 0.16], [0.68, 0.33, 0.13]].forEach(function (b) { K.kugel(b[2], b[0], b[1], 0, 1, 0.9, 0.8, 10, 7); });
    } },
    hufeisen: { stange: [0x1d6b45, 0xffffff], zwei: 0xd9a93a, kasten: 0x1d4a38, blumen: [0xffffff, 0xf2c84b, 0xe5412d], fang: function (K) {
      K.farbe(0x1d5a40).platte([[0.1, 0.16], [0.9, 0.16], [0.9, 1.0], [0.5, 1.5], [0.1, 1.62]], 0.045);
      K.farbe(0xffffff).kasten(0.08, 1.02, 0.09, 0.91, 0.56, 0).kasten(0.86, 0.08, 0.09, 0.49, 0.16, 0);
      K.stab([0.05, 1.66, 0], [0.5, 1.53, 0], 0.045, 8).stab([0.5, 1.53, 0], [0.93, 1.02, 0], 0.045, 8);
      [-1, 1].forEach(function (s) {
        var a = bogen(0.5, 0.82, 0.29, 0.31, PI * 1.3, -PI * 0.3, 20), b = bogen(0.5, 0.84, 0.17, 0.2, -PI * 0.27, PI * 1.27, 20);
        K.farbe(0xe2b23c).platte(a.concat(b), 0.045, s * 0.045);
        for (var i = 0; i < 7; i++) { var w = PI * (1.12 - i * 0.207); K.farbe(0x6b4a12).kasten(0.022, 0.03, 0.01, 0.5 + Math.cos(w) * 0.23, 0.83 + Math.sin(w) * 0.255, s * 0.07, 0); }
      });
    } },
    schmetterling: { stange: [0xe84393, 0xffffff], zwei: 0x8e5bd0, kasten: 0xffffff, blumen: [0xff8fc4, 0xffffff, 0xb58bea], fang: function (K) {
      latten(K, 0.86, 0.6, 0xffffff, 0xf7dcea);
      K.farbe(0xffffff).stab([0.5, 0.5, 0], [0.5, 1.0, 0], 0.025, 6);
      fluegel(K, 0.52, 1.2, 0.92, [0xff7db8, 0x7a3fb0, 0xffd23a]);
    } },
    pilz: { stange: [0xd8291f, 0xffffff], zwei: 0x4b9a3c, kasten: 0x6b4423, blumen: [0xffffff, 0xffd23a, 0xff8fc4], fang: function (K) {
      pilz(K, 0.5, 0, 1.55, 0.44); pilz(K, 0.88, 0.2, 0.62, 0.2); pilz(K, 0.2, 0.26, 0.42, 0.14);
      for (var i = 0; i < 7; i++) K.farbe(i % 2 ? 0x4b9a3c : 0x3f8a34).knubbel(0.12, 0.12 + i * 0.13, 0.05, 0.12 * Math.sin(i * 2.3), 0.4, 0, 0.8, i);
    } },
    burg: { stange: [0xc0392b, 0xffffff], zwei: 0x8d8a84, kasten: 0x7d7a74, blumen: [0xe5412d, 0xffffff, 0xffd23a], fang: function (K) {
      var zf = FORMEN.zufall(31), r = 0.36, x = 0.47, R = 10, i, k;
      for (i = 0; i < R; i++) for (k = 0; k < 12; k++) {       // Stein für Stein, jeder ein wenig anders grau
        var h = 1.3 / R, a = (k + (i % 2) / 2) / 12 * PI * 2, w = 0.245, f = 0.8 + zf() * 0.3;
        K.farbe(0xb9b2a4, f).an({ x: x, y: 0.02 + (i + 0.5) * h, dy: a }, function () {
          var b = r * Math.sin(w), t = h / 2 - 0.006, v = r * Math.cos(w) + 0.025;
          if (K.schlank) K.flaeche([[-b, -t, v], [b, -t, v], [b, t, v], [-b, t, v]]);      // nur die Vorderseite, mehr sieht man von weitem nicht
          else K.kasten(2 * b, h - 0.012, 0.05, 0, 0, r * Math.cos(w), 0.011);
        });
      }
      K.farbe(0x8a847a).walze(r - 0.03, r - 0.03, 1.32, x, 0, 0, 12);
      K.farbe(0xa39c8f).dreh([[r - 0.02, 1.3], [r + 0.07, 1.4], [r + 0.07, 1.47], [r - 0.08, 1.47]], 16, x, 0, 0);
      for (k = 0; k < 8; k++) K.farbe(0xb9b2a4, 0.9 + zf() * 0.2).an({ x: x, y: 1.55, dy: k / 8 * PI * 2 }, function () { K.kasten(0.17, 0.17, 0.09, 0, 0, r + 0.02); });
      K.farbe(0xc0392b).dreh([[r - 0.04, 1.48], [r * 0.42, 1.86], [0.0, 2.2]], 14, x, 0, 0);
      [0, PI].forEach(function (d) { K.farbe(0x2a2622).an({ x: x, dy: d }, function () { K.platte([[-0.05, 0.72], [0.05, 0.72], [0.05, 0.92]].concat(bogen(0, 0.92, 0.05, 0.06, 0, PI, 5)), 0.02, r + 0.02); K.farbe(0x5b3a1e).platte([[-0.12, 0.02], [0.12, 0.02], [0.12, 0.34]].concat(bogen(0, 0.34, 0.12, 0.12, 0, PI, 8)), 0.03, r + 0.02); }); });
    } }
  };
  T.reihe = ['sonne', 'welle', 'hufeisen', 'regenbogen', 'schmetterling', 'pilz'];
  return T;
})();

// Eine Stange mit Streifen, liegt quer (in x-Richtung), Mitte bei 0
function klebeStange(K, farben, laenge) {
  var L = laenge || STANGEN_LAENGE, r = 0.052, n = 9, i;
  K.an({ x: -L / 2, dz: -Math.PI / 2 }, function () {        // stehend gebaut, dann hingelegt
    for (i = 0; i < n; i++) K.farbe(farben[i % 2]).dreh(i === 0 ? [[0, 0], [r * 0.8, 0.004], [r, 0.02], [r, L / n]] : i === n - 1 ? [[r, i * L / n], [r, L - 0.02], [r * 0.8, L - 0.004], [0, L]] : [[r, i * L / n], [r, (i + 1) * L / n]], 10);
  });
  return K;
}

// Baut ein Hindernis. Die Gruppe schaut mit +Z in Reitrichtung (rechts vom Reiter ist also -X).
// Rueckgabe: { gruppe, fallTeile: [...], hoehe, tiefe, blass() }   (schlank: fallTeile ist leer)   blass = halb durchsichtig (nach einer Verweigerung)
// schlank = true: weniger Dreiecke, für den Hof (dort sieht man die Hindernisse meist von weitem und nie beim Springen selbst)
function baueHindernis(art, hoehe, nr, schlank) {
  var name = art === 'mauer' ? 'burg' : THEMEN.reihe[(nr - 1) % THEMEN.reihe.length], T = THEMEN[name];
  var gruppe = new THREE.Group(), netze = [], fallTeile = [], K = FORMEN.Kleber(schlank), zf = FORMEN.zufall(nr * 131 + 7);
  var halb = STANGEN_LAENGE / 2, farbig = T.stange, umgekehrt = [T.stange[1], T.stange[0]];

  function dazu(k) { var m = k.netz(); gruppe.add(m); netze.push(m); return m; }
  // ein Teil, das herunterfallen kann (eigene Form, damit es sich bewegen kann). bau(Kleber) baut es.
  // Auf dem Hof fällt nichts herunter: Dort wird es gleich mit festgeklebt und spart einen Zeichenaufruf.
  function faellt(bau, x, y, z, neigung) {
    if (schlank) { K.an({ x: x, y: y, z: z, dz: neigung || 0 }, bau); return; }
    var k = FORMEN.Kleber(); bau(k); var m = dazu(k); m.position.set(x, y, z); m.rotation.z = neigung || 0; m.userData.ruheZ = 0; fallTeile.push(m);
  }
  function stangeLose(bunt) { return function (k) { klebeStange(k, bunt); }; }
  // Ständer mit Lochschiene, Fuß und Auflagen für die Stangen
  function staender(z, h, hoehen, mitFang) {
    [-1, 1].forEach(function (s) {
      K.an({ x: s * (halb + 0.055), z: z, sx: s }, function () {
        K.farbe(0xfbfaf5).kasten(0.09, h, 0.1, 0.0, h / 2, 0).farbe(0xe9e5da).kasten(0.12, 0.09, 0.8, 0, 0.055, 0);
        K.farbe(T.zwei).kasten(0.105, 0.05, 0.115, 0, h + 0.01, 0);
        K.farbe(0x8f959c).kasten(0.008, h - 0.35, 0.045, -0.048, h / 2 + 0.1, 0, 0);
        hoehen.forEach(function (y) { K.farbe(0x5a6068).kasten(0.055, 0.02, 0.1, -0.06, y - 0.058, 0).kasten(0.055, 0.05, 0.014, -0.06, y - 0.04, 0.052, 0).kasten(0.055, 0.05, 0.014, -0.06, y - 0.04, -0.052, 0); });
        if (mitFang) { T.fang(K); K.farbe(0xe9e5da).kasten(0.12, 0.09, 0.8, 0.88, 0.055, 0); }
      });
    });
  }
  // Fähnchen: rechts rot, links weiß – dazwischen wird gesprungen. So ist es auch beim echten Turnier.
  function faehnchen(z, h) {
    [[-1, 0xd8291f], [1, 0xffffff]].forEach(function (f) {
      var x = f[0] * (halb + 0.055);
      K.farbe(0xf4f1e6).stab([x, h, z], [x, h + 0.55, z], 0.012, 5);
      K.farbe(f[1]).platte([[x, h + 0.55], [x, h + 0.29], [x + f[0] * 0.34, h + 0.42]], 0.012, z);
    });
  }
  // Brett mit gewelltem Unterrand
  function planke(y, z, h) {
    var L = STANGEN_LAENGE - 0.06, p = [[-L / 2, y + h / 2], [L / 2, y + h / 2]], n = 24, i;
    for (i = 0; i <= n; i++) p.push([L / 2 - L * i / n, y - h / 2 + Math.abs(Math.sin(i / n * Math.PI * 6)) * -0.05 + 0.03]);
    K.farbe(farbig[0]).platte(p, 0.035, z);
    K.farbe(0xffffff).kasten(L, 0.035, 0.05, 0, y + h / 2, z);
    for (i = 0; i < 5; i++) [-1, 1].forEach(function (s) { K.farbe(0xffffff).kugel(0.05, -L / 2 + (i + 0.5) * L / 5, y + 0.005, z + s * 0.018, 1, 1, 0.25, 8, 4); });
  }
  function stangeFest(y, z, bunt) { K.an({ y: y, z: z }, function () { klebeStange(K, bunt); }); }
  function steilsprung(z, h, mitFang, kastenZ) {
    var hoehen = [h], y = h - 0.27, p = Math.max(1.55, h + 0.5);
    faellt(stangeLose(farbig), 0, h, z);
    if (y > 0.36) { stangeFest(y, z, umgekehrt); hoehen.push(y); y -= 0.27; }
    if (y > 0.4) planke(y, z, 0.2);
    staender(z, mitFang ? p + 0.15 : Math.max(1.1, h + 0.3), hoehen, mitFang);
    if (kastenZ !== undefined) for (var i = -1; i <= 1; i++) FORMEN.blumenkasten(K, 0.88, i * 0.97, 0, kastenZ, T.kasten, T.blumen, zf);
    return mitFang ? p + 0.18 : 0;
  }

  var tiefe = 0.2, oben;
  if (art === 'kreuz') {
    var n = Math.atan2(hoehe + 0.25 - 0.15, STANGEN_LAENGE), m = (hoehe + 0.4) / 2;
    faellt(stangeLose(farbig), 0, m, -0.056, n);
    faellt(stangeLose(umgekehrt), 0, m, 0.056, -n);
    staender(0, 1.7, [hoehe + 0.2, 0.22], true); oben = 1.73;
    stangeFest(0.055, -0.5, umgekehrt);
    [-1, 1].forEach(function (s) { FORMEN.blumenkasten(K, 0.7, s * 1.08, 0, 0.32, T.kasten, T.blumen, zf); });
  } else if (art === 'oxer') {
    steilsprung(-0.55, hoehe - 0.1, false, -0.2);
    oben = steilsprung(0.55, hoehe, true);
    faehnchen(0.55, oben);
    tiefe = 1.3;
  } else if (art === 'mauer') {
    var reihen = Math.max(3, Math.round((hoehe - 0.1) / 0.16)), rh = (hoehe - 0.1) / reihen, B = STANGEN_LAENGE, sl = B / 8, r, k;
    K.farbe(0xd9ccb4).kasten(B - 0.05, hoehe - 0.12, 0.42, 0, (hoehe - 0.12) / 2, 0, 0);
    for (r = 0; r < reihen; r++) for (k = 0; k <= 8; k++) {
      var x0 = Math.max(-B / 2, -B / 2 + (k - (r % 2) / 2) * sl), x1 = Math.min(B / 2, -B / 2 + (k + 1 - (r % 2) / 2) * sl);
      if (x1 - x0 < 0.05) continue;
      K.farbe([0xb5523a, 0xa84a35, 0xc06245, 0x9c4430][Math.floor(zf() * 4)], 0.9 + zf() * 0.2).kasten(x1 - x0 - 0.018, rh - 0.018, 0.47, (x0 + x1) / 2, rh * (r + 0.5), 0);
    }
    for (k = 0; k < 5; k++) {        // die Decksteine liegen lose obenauf
      var b = B / 5 - 0.02, hell = 0.96 + zf() * 0.06;
      faellt(function (D) { D.farbe(0xf3ead6, hell).kasten(b, 0.07, 0.56, 0, -0.025, 0, 0.018).an({ x: -b / 2 + 0.01, dz: -Math.PI / 2, sx: 0.42 }, function () { D.dreh([[0, 0], [0.2, 0], [0.225, 0.02], [0.225, b - 0.04], [0.2, b - 0.02], [0, b - 0.02]], 14); }); }, -B / 2 + (k + 0.5) * B / 5, hoehe - 0.05, 0);
    }
    staender(0, 1.55, [], true); oben = 1.6;
    [-1, 1].forEach(function (s) { FORMEN.blumenkasten(K, 0.8, s * 1.0, 0, -0.42, T.kasten, T.blumen, zf); });
    tiefe = 0.5;
  } else oben = steilsprung(0, hoehe, true, 0.3);
  if (art !== 'oxer') faehnchen(0, oben);

  // Nummer auf einem Ständer, rechts neben dem Hindernis, von beiden Seiten zu lesen
  K.an({ x: -halb - 1.35, z: -0.1 }, function () {
    K.farbe(0xf4f1e6).walze(0.03, 0.025, 1.4, 0, 0, 0, 8).farbe(0x6b6f76).walze(0.2, 0.16, 0.06, 0, 0, 0, 14);
    K.farbe(0xffffff).an({ y: 1.6, dx: Math.PI / 2 }, function () { K.walze(0.385, 0.385, 0.05, 0, -0.025, 0, 24); });
    K.scheibe('nr' + Math.min(14, nr), 0.38, 0, 1.6, 0.03, 24).an({ y: 1.6, dy: Math.PI }, function () { K.scheibe('nr' + Math.min(14, nr), 0.38, 0, 0, 0.03, 24); });
  });
  dazu(K);

  return {
    gruppe: gruppe, fallTeile: fallTeile, hoehe: hoehe, tiefe: tiefe,
    blass: function () {
      var m = FORMEN.material().clone(); m.transparent = true; m.opacity = 0.28;
      netze.forEach(function (o) { o.material = m; });
    }
  };
}

// Start und Ziel: zwei bunte Pfosten in Blumenkübeln, rechts die rote, links die weiße Fahne
function baueFlaggen(name) {
  var K = FORMEN.Kleber(), zf = FORMEN.zufall(name.length * 17), farbe = name === 'START' ? 0xc8372d : 0x1c8a3c;
  [-1, 1].forEach(function (s) {
    K.an({ x: s * 2.6 }, function () {
      K.farbe(0xf7f3e8).dreh([[0, 0], [0.2, 0], [0.27, 0.34], [0.3, 0.34], [0.3, 0.4], [0.24, 0.4], [0.22, 0.34], [0, 0.34]], 14);
      for (var i = 0; i < 9; i++) K.farbe(i % 2 ? 0x3f8a34 : 0x4f9c3b).knubbel(0.11, Math.cos(i * 0.7) * 0.17, 0.42, Math.sin(i * 0.7) * 0.17, 0.3, 0, 0.8, i);
      for (i = 0; i < 16; i++) FORMEN.bluete(K, Math.cos(i * 2.4) * (0.08 + i * 0.012), 0.5 + zf() * 0.05, Math.sin(i * 2.4) * (0.08 + i * 0.012), 0.05, [farbe, 0xffffff, 0xffd23a][i % 3]);
      for (i = 0; i < 8; i++) K.farbe(i % 2 ? 0xffffff : farbe).dreh([[0.045, 0.34 + i * 0.3], [0.045, 0.64 + i * 0.3]], 10);
      K.farbe(0xe2b23c).kugel(0.075, 0, 2.8, 0, 1, 1, 1, 10, 7);
      K.farbe(0xffffff).kasten(0.9, 0.26, 0.12, 0, 1.55, 0).schild(name, 0.86, 0.22, 0, 1.55, 0.064).an({ dy: Math.PI }, function () { K.schild(name, 0.86, 0.22, 0, 1.55, 0.064); });   // dicker als die Stange, sonst steht sie vor der Schrift
      K.farbe(s < 0 ? 0xd8291f : 0xffffff).platte([[0.04, 2.72], [0.04, 2.24], [0.36, 2.28], [0.72, 2.2], [0.6, 2.46], [0.74, 2.7], [0.38, 2.76]].map(function (p) { return [p[0] * s, p[1]]; }), 0.015);
    });
  });
  return K.netz();
}
