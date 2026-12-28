// ============================================================
//  STALLHAUS  -  so sieht der große Pferdestall aus (seit 28.12.2026)
//
//  Hier steht nur das AUSSEHEN. Wo Wände im Weg stehen, wo Trog und Heuraufe sind und wer in welcher
//  Box wohnt, weiß weiter js/hof.js (baueStall).
//
//  Alles ist aus kleinen Formen gebaut (js/formen.js) und wird zu wenigen großen zusammengeklebt:
//    innen  = Wände, Boden, Boxen, Tröge (immer da)
//    sued   = der obere Teil der Südwand und die Balken über der Gasse (weg, wenn man im Stall ist – sonst könnte man nicht hineinschauen)
//    dach   = Dach, Fachwerk und alles, was außen dran ist (auch weg, wenn man drin ist)
//    fronten[0…5] = die Vorderseite jeder Box (weg beim Putzen)
// ============================================================
var STALLHAUS = (function () {
  'use strict';
  var HOLZ = 0xa8713f, HOLZ_D = 0x6f452a, HOLZ_H = 0xc99a62, PUTZ = 0xf3e8d0, STAHL = 0x2f5d4a, GITTER = 0x454b50, MESSING = 0xe0b03a,
    KLINKER = 0xb0644a, ZIEGEL = 0xb8472f, GRAU = 0x8f959b, STEIN = 0xb9b0a0;
  var WANDHOCH = 2.9;
  var FARBEN = [0xd6455d, 0x3f8fd6, 0x3aa35c, 0xf0a030, 0x8e5bc0, 0x2fb0a8];      // jede Box hat ihre Farbe: Halfter, Decke, Eimer

  // Eine Wand aus Brettern. Sie läuft von x0 bis x1, schaut nach +z, die Vorderseite liegt bei z.
  function bretter(K, x0, x1, y0, y1, z, dick, breit, farbe, zf, quer) {
    var lang = quer ? y1 - y0 : x1 - x0, n = Math.max(1, Math.round(lang / breit)), w = lang / n;
    for (var i = 0; i < n; i++) {
      K.farbe(farbe, 0.86 + zf() * 0.26);
      if (quer) K.kasten(x1 - x0, w - 0.012, dick, (x0 + x1) / 2, y0 + (i + 0.5) * w, z - dick / 2, 0.01);
      else K.kasten(w - 0.012, y1 - y0, dick, x0 + (i + 0.5) * w, (y0 + y1) / 2, z - dick / 2, 0.01);
    }
  }
  // Verputzte Fläche nach +z: oben und unten ein bisschen dunkler, dann sieht sie nicht aus wie Pappe
  function putz(K, x0, x1, y0, y1, z, farbe) {
    var n = Math.max(1, Math.round((x1 - x0) / 2)), m = y0 + (y1 - y0) * 0.45;
    for (var i = 0; i < n; i++) {
      var a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
      K.farbe(farbe).flaeche([[a, y0, z], [b, y0, z], [b, m, z], [a, m, z]], [0.84, 0.84, 1, 1]).flaeche([[a, m, z], [b, m, z], [b, y1, z], [a, y1, z]], [1, 1, 0.92, 0.92]);
    }
  }
  // Fenster in einer Wand: Rahmen, Kreuz und Glas, schaut nach +z
  function fenster(K, x, y, z, b, h, rahmen, glas) {
    K.farbe(glas).flaeche([[x - b / 2, y - h / 2, z + 0.012], [x + b / 2, y - h / 2, z + 0.012], [x + b / 2, y + h / 2, z + 0.012], [x - b / 2, y + h / 2, z + 0.012]], [1.15, 1, 0.8, 0.95]);
    K.farbe(rahmen);
    [-1, 1].forEach(function (s) { K.kasten(0.08, h + 0.16, 0.08, x + s * (b / 2 + 0.04), y, z + 0.03).kasten(b + 0.16, 0.08, 0.08, x, y + s * (h / 2 + 0.04), z + 0.03); });
    K.kasten(0.04, h, 0.04, x, y, z + 0.03, 0).kasten(b, 0.04, 0.04, x, y, z + 0.03, 0);
  }
  function hufeisen(K, x, y, z, r, farbe) {
    K.farbe(farbe);
    for (var i = 0; i < 8; i++) { var a = -0.95 + i * 0.63, c = a + 0.63; K.stab([x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(c) * r, y + Math.sin(c) * r, z], r * 0.17, 5); }
  }
  // Halfter mit Strick an einem Haken
  function halfter(K, x, y, z, farbe) {
    K.farbe(MESSING).stab([x, y, z], [x, y, z + 0.09], 0.014, 5).farbe(farbe);
    var P = [[0, 0], [-0.1, -0.12], [-0.12, -0.3], [-0.05, -0.42], [0.05, -0.42], [0.12, -0.3], [0.1, -0.12], [0, 0]];
    for (var i = 0; i < 7; i++) K.stab([x + P[i][0], y + P[i][1], z + 0.05], [x + P[i + 1][0], y + P[i + 1][1], z + 0.05], 0.014, 4);
    K.stab([x - 0.12, y - 0.29, z + 0.05], [x + 0.12, y - 0.29, z + 0.05], 0.013, 4);
    K.farbe(farbe, 0.8).stab([x + 0.02, y, z + 0.06], [x + 0.17, y - 0.3, z + 0.06], 0.012, 4).stab([x + 0.17, y - 0.3, z + 0.06], [x + 0.15, y - 0.66, z + 0.05], 0.012, 4);
  }
  // Stalllaterne, hängt an einem Haken bei y
  function laterne(K, x, y, z) {
    K.farbe(0x3a3a3a).stab([x, y, z], [x, y - 0.14, z], 0.01, 4).dreh([[0.02, y - 0.1], [0.1, y - 0.18], [0.1, y - 0.2]], 8, x, 0, z).walze(0.09, 0.09, 0.04, x, y - 0.44, z, 8);
    K.farbe(0xffe39a).walze(0.065, 0.065, 0.2, x, y - 0.4, z, 8);
  }

  // ---------- Vorderseite einer Box (zum Ausblenden eine eigene Form). Gebaut mit Blick auf die Stallgasse = +z ----------
  function baueFront(nr) {
    var K = FORMEN.Kleber(), zf = FORMEN.zufall(31 + nr), farbe = FARBEN[nr], s, k;
    [-1, 1].forEach(function (s) {
      var a = s < 0 ? -2 : 0.8, b = a + 1.2, k;
      bretter(K, a + 0.05, b - 0.05, 0.1, 1.32, 0.045, 0.09, 0.2, HOLZ, zf);
      // Rahmen aus grünem Stahl
      K.farbe(STAHL).kasten(1.2, 0.1, 0.13, (a + b) / 2, 0.06, 0).kasten(1.2, 0.09, 0.14, (a + b) / 2, 1.36, 0);
      K.kasten(0.1, s < 0 ? 2.2 : 2.2, 0.13, s * 0.85, 1.1, 0).kasten(0.09, 2.2, 0.13, s * 1.96, 1.1, 0);
      K.farbe(MESSING).kugel(0.075, s * 0.85, 2.27, 0, 1, 1, 1, 10, 7);
      // Gitter mit geschwungener Oberkante: zur Tür hin wird es niedriger
      var vor = null;
      for (k = 0; k <= 9; k++) {
        var t = k / 9, x = s * (1.96 - t * 1.11), y = 2.2 - Math.sin(t * Math.PI) * 0.17;
        if (k && k < 9) K.farbe(GITTER).stab([x, 1.38, 0], [x, y, 0], 0.014, 5);
        if (vor) K.farbe(STAHL).stab(vor, [x, y, 0], 0.03, 6);
        vor = [x, y, 0];
      }
    });
    // Die Schiebetür steht offen: Sie hängt an einer Schiene vor der rechten Seite
    K.farbe(GRAU).stab([-0.85, 2.36, 0.12], [2.0, 2.36, 0.12], 0.022, 6);
    K.an({ x: 1.44, z: 0.125 }, function () {
      bretter(K, -0.5, 0.5, 0.16, 1.2, 0.02, 0.04, 0.17, HOLZ_H, zf);
      K.farbe(STAHL).kasten(1.12, 0.09, 0.07, 0, 0.13, 0).kasten(1.12, 0.08, 0.07, 0, 1.24, 0).kasten(1.12, 0.07, 0.07, 0, 2.1, 0);
      [-1, 1].forEach(function (s) { K.farbe(STAHL).kasten(0.08, 2.0, 0.07, s * 0.53, 1.12, 0).farbe(GRAU).stab([s * 0.4, 2.12, 0], [s * 0.4, 2.36, 0], 0.018, 5).walze(0.05, 0.05, 0.03, s * 0.4, 2.33, 0.0, 8); });
      K.farbe(STAHL, 1.15).stab([-0.48, 0.2, 0.03], [0.48, 1.18, 0.03], 0.024, 5).stab([0.48, 0.2, 0.03], [-0.48, 1.18, 0.03], 0.024, 5);
      for (k = 0; k < 7; k++) K.farbe(GITTER).stab([-0.4 + k * 0.133, 1.28, 0], [-0.4 + k * 0.133, 2.08, 0], 0.013, 5);
      K.farbe(MESSING).kasten(0.05, 0.2, 0.05, -0.53, 1.05, 0.06);
    });
    // links: Tafel mit Hufeisen, Halfter und die gefaltete Decke auf ihrer Stange
    K.farbe(HOLZ_D).kasten(0.44, 0.3, 0.03, -1.62, 1.12, 0.065).farbe(0xfbf4e2).kasten(0.36, 0.22, 0.02, -1.62, 1.12, 0.08, 0);
    hufeisen(K, -1.62, 1.13, 0.1, 0.075, farbe);
    halfter(K, -1.12, 1.3, 0.05, farbe);
    K.farbe(GRAU).stab([-1.86, 0.78, 0.14], [-1.36, 0.78, 0.14], 0.014, 5).stab([-1.86, 0.78, 0.03], [-1.86, 0.78, 0.14], 0.012, 4).stab([-1.36, 0.78, 0.03], [-1.36, 0.78, 0.14], 0.012, 4);
    K.farbe(farbe).kasten(0.42, 0.4, 0.05, -1.61, 0.6, 0.165, 0.02).farbe(farbe, 1.05).kasten(0.42, 0.05, 0.11, -1.61, 0.8, 0.135, 0.02);
    K.farbe(0xfdf6e6).kasten(0.424, 0.035, 0.054, -1.61, 0.47, 0.166, 0).kasten(0.424, 0.035, 0.054, -1.61, 0.54, 0.166, 0);
    var g = new THREE.Group(); g.add(K.netz()); return g;
  }

  // ---------- Innen: Boden der Gasse, Wände, Trennwände, Tröge ----------
  function baueInnen(S) {
    var K = FORMEN.Kleber(), zf = FORMEN.zufall(11), g = S.gang, i, k, x, z;
    // Klinkerboden im Läuferverband, an den Seiten eine Rinne
    K.farbe(0x8d7a68).flaeche([[S.x0 - 0.3, 0.036, g], [S.x1 + 0.3, 0.036, g], [S.x1 + 0.3, 0.036, -g], [S.x0 - 0.3, 0.036, -g]]);
    var R = 11, T = (2 * g - 0.5) / R, B = 0.5;
    for (k = 0; k < R; k++) for (x = S.x0 - 0.3 - (k % 2 ? B / 2 : 0); x < S.x1 + 0.3; x += B) {
      var a = Math.max(S.x0 - 0.3, x) + 0.012, b = Math.min(S.x1 + 0.3, x + B) - 0.012; z = -g + 0.25 + k * T;
      if (b - a < 0.05) continue;
      K.farbe(zf() < 0.14 ? 0xa67a63 : 0xc08a6e, 0.86 + zf() * 0.24).flaeche([[a, 0.042, z + T - 0.012], [b, 0.042, z + T - 0.012], [b, 0.042, z + 0.012], [a, 0.042, z + 0.012]]);
    }
    [-1, 1].forEach(function (v) { K.farbe(0xb5aea2).flaeche([[S.x0 - 0.3, 0.043, v * (g - 0.14) + 0.09], [S.x1 + 0.3, 0.043, v * (g - 0.14) + 0.09], [S.x1 + 0.3, 0.043, v * (g - 0.14) - 0.09], [S.x0 - 0.3, 0.043, v * (g - 0.14) - 0.09]], [0.9, 0.9, 0.75, 0.75]); });

    // Außenwände (die Südwand nur bis 1,2 m, der Rest ist „sued“)
    var mx = (S.x0 + S.x1) / 2, lx = S.x1 - S.x0, lz = S.z1 - S.z0;
    function mauer(b, h, t, mx, y, mz) { K.farbe(PUTZ).kasten(b, h, t, mx, y + h / 2, mz, 0); }
    mauer(lx + 0.18, WANDHOCH, 0.18, mx, 0, S.z0); mauer(lx + 0.18, 1.2, 0.18, mx, 0, S.z1);
    K.farbe(HOLZ_D).kasten(lx + 0.4, 0.1, 0.3, mx, WANDHOCH + 0.05, S.z0).kasten(lx + 0.3, 0.07, 0.26, mx, 1.225, S.z1);
    [S.x0, S.x1].forEach(function (x) {
      [-1, 1].forEach(function (v) {
        mauer(0.18, WANDHOCH, S.z1 - g, x, 0, v * (S.z1 + g) / 2);
        K.farbe(HOLZ_D).kasten(0.3, 0.1, S.z1 - g + 0.1, x, WANDHOCH + 0.05, v * (S.z1 + g) / 2);
        K.farbe(HOLZ_D).kasten(0.3, WANDHOCH, 0.2, x, WANDHOCH / 2, v * (g + 0.06), 0.03);      // Torpfosten
        K.farbe(HOLZ_D).stab([x, 2.2, v * (g + 0.04)], [x, WANDHOCH - 0.05, v * (g - 0.6)], 0.07, 6);
      });
      K.farbe(HOLZ_D).kasten(0.32, 0.3, 2 * g + 0.5, x, WANDHOCH - 0.05, 0, 0.03);
    });

    // Boxen
    for (i = 0; i < 6; i++) (function (nr) {
      var nord = nr < 3, xc = -10 + 4 * (nr % 3), farbe = FARBEN[nr];
      // In der Box gebaut: hinten = -z, vorn (Gasse) = +z, Mitte der Rückwand = Nullpunkt
      K.an({ x: xc, z: nord ? S.z0 : S.z1, dy: nord ? 0 : Math.PI }, function () {
        var l = S.z1 - g;
        bretter(K, -1.95, 1.95, 0.1, nord ? 1.34 : 1.16, 0.125, 0.035, 0.24, HOLZ, zf);
        K.farbe(HOLZ_D).kasten(3.9, 0.07, 0.07, 0, nord ? 1.36 : 1.17, 0.12);
        if (nord) { fenster(K, 0, 2.1, 0.09, 1.1, 0.75, 0xfaf6ea, 0xa9d8f0); for (var q = 0; q < 5; q++) K.farbe(GITTER).stab([-0.44 + q * 0.22, 1.7, 0.17], [-0.44 + q * 0.22, 2.5, 0.17], 0.011, 4); }
        // Trog links hinten (von der Gasse aus gesehen): Eichenkasten mit Edelstahl-Schale, daneben die Selbsttränke
        var tx = nord ? -1.4 : 1.4;
        K.farbe(HOLZ_D).kasten(0.96, 0.08, 0.56, tx, 0.95, 0.55, 0.03).farbe(HOLZ).kasten(0.86, 0.36, 0.46, tx, 0.74, 0.55, 0.02);
        K.farbe(0xc9ced3).kasten(0.8, 0.02, 0.42, tx, 0.985, 0.55, 0).farbe(0x7d848b).kasten(0.7, 0.02, 0.33, tx, 0.99, 0.55, 0);
        K.farbe(HOLZ_D).stab([tx - 0.3, 0.6, 0.6], [tx - 0.3, 0.2, 0.12], 0.035, 5).stab([tx + 0.3, 0.6, 0.6], [tx + 0.3, 0.2, 0.12], 0.035, 5);
        var wx = tx * 0.44;
        K.farbe(0x3f6fa5).dreh([[0.03, 0.72], [0.14, 0.8], [0.16, 0.95], [0.14, 0.95], [0.11, 0.86]], 10, wx, 0, 0.3).farbe(0x9bd3ee).walze(0.125, 0.125, 0.01, wx, 0.89, 0.3, 10).farbe(GRAU).stab([wx, 0.95, 0.13], [wx, nord ? 1.6 : 1.15, 0.13], 0.018, 5);
        // Heuraufe rechts hinten: Rahmen mit schrägen Stäben
        var hx = -tx, k;
        K.farbe(STAHL).stab([hx - 0.5, 1.98, 0.62], [hx + 0.5, 1.98, 0.62], 0.024, 6).stab([hx - 0.44, 1.12, 0.17], [hx + 0.44, 1.12, 0.17], 0.024, 6);
        [-1, 1].forEach(function (s) { K.stab([hx + s * 0.5, 1.98, 0.62], [hx + s * 0.44, 1.12, 0.17], 0.024, 6).stab([hx + s * 0.5, 1.98, 0.62], [hx + s * 0.5, 1.98, 0.12], 0.02, 5); });
        for (k = 1; k < 8; k++) K.farbe(GITTER).stab([hx - 0.5 + k * 0.125, 1.98, 0.62], [hx - 0.44 + k * 0.11, 1.12, 0.17], 0.012, 4);
        // Salzleckstein
        K.farbe(0xf0b9a8).kasten(0.13, 0.18, 0.09, hx * 0.42, 1.0, 0.16, 0.03);
        // Trennwand zur nächsten Box: unten Bohlen, oben Gitter
        if (nr % 3 < 2) K.an({ x: nord ? 2 : -2, z: l / 2, dy: Math.PI / 2 }, function () {
          bretter(K, -l / 2 + 0.05, l / 2 - 0.05, 0.08, 1.34, 0.045, 0.09, 0.21, HOLZ, zf, true);
          K.farbe(STAHL).kasten(l - 0.05, 0.08, 0.13, 0, 1.38, 0).kasten(l - 0.05, 0.07, 0.09, 0, 1.96, 0).kasten(0.1, 1.98, 0.13, 0, 0.99, 0);
          for (k = 1; k < 28; k++) if (k !== 14) K.farbe(GITTER).stab([-l / 2 + k * l / 28, 1.4, 0], [-l / 2 + k * l / 28, 1.94, 0], 0.012, 4);
        });
      });
    })(i);

    // Wände der beiden Räume (Vorratsraum im Norden, Reitladen im Süden)
    [-1, 1].forEach(function (v) {
      mauer(0.18, WANDHOCH, S.z1 - g, 0, 0, v * (S.z1 + g) / 2); K.farbe(HOLZ_D).kasten(0.26, 0.1, S.z1 - g, 0, WANDHOCH + 0.05, v * (S.z1 + g) / 2);
      mauer(3.1, WANDHOCH, 0.18, 1.55, 0, v * g); mauer(S.x1 - 4.9, WANDHOCH, 0.18, (4.9 + S.x1) / 2, 0, v * g); mauer(1.8, 0.5, 0.18, 4, 2.4, v * g);
      K.farbe(HOLZ_D).kasten(S.x1 + 0.1, 0.1, 0.28, S.x1 / 2, WANDHOCH + 0.05, v * g);
      K.an({ x: 4, z: v * g, dy: v < 0 ? 0 : Math.PI }, function () {      // zur Gasse hin: Holz bis Hüfthöhe und ein Türrahmen
        bretter(K, -4 * 1 + 0.12, -0.98, 0.06, 1.12, 0.125, 0.035, 0.22, HOLZ, zf); bretter(K, 0.98, 3.85, 0.06, 1.12, 0.125, 0.035, 0.22, HOLZ, zf);
        K.farbe(HOLZ_D).kasten(2.9, 0.07, 0.08, -2.43, 1.15, 0.12).kasten(2.88, 0.07, 0.08, 2.42, 1.15, 0.12);
        [-1, 1].forEach(function (s) { K.farbe(HOLZ_D).kasten(0.14, 2.45, 0.28, s * 0.96, 1.22, 0, 0.02); });
        K.farbe(HOLZ_D).kasten(2.1, 0.14, 0.28, 0, 2.46, 0, 0.02);
        if (v < 0) {
          // Nordseite: zwei Sättel auf ihren Haltern mit Trensen, rechts Besen, Gabel und Schaufel
          [[-3.1, 0xd6455d], [-1.75, 0x3f8fd6]].forEach(function (e) {
            K.an({ x: e[0], y: 1.55, z: 0.27 }, function () {
              K.farbe(HOLZ_D).kasten(0.1, 0.08, 0.36, 0, -0.06, -0.02);
              K.farbe(e[1]).kasten(0.5, 0.03, 0.3, 0, 0.02, 0, 0.01).kasten(0.03, 0.34, 0.3, -0.25, -0.14, 0, 0.01).kasten(0.03, 0.34, 0.3, 0.25, -0.14, 0, 0.01);
              K.farbe(0x7a4526).kugel(0.2, 0, 0.09, 0, 1.25, 0.45, 0.8, 10, 6).kugel(0.09, -0.21, 0.19, 0, 0.7, 0.9, 1.5, 8, 5).kasten(0.36, 0.26, 0.02, 0, -0.03, 0.165, 0.01).farbe(GRAU).stab([0.02, -0.12, 0.18], [0.02, -0.3, 0.18], 0.01, 4).stab([-0.05, -0.36, 0.18], [0.09, -0.36, 0.18], 0.012, 4).stab([0.02, -0.3, 0.18], [-0.05, -0.36, 0.18], 0.009, 4).stab([0.02, -0.3, 0.18], [0.09, -0.36, 0.18], 0.009, 4);
            });
            halfter(K, e[0] + 0.62, 2.3, 0.09, 0x5b3820);
          });
          [[1.5, 0xc9a25e], [1.95, 0x9aa0a6], [2.4, 0x9aa0a6]].forEach(function (e, n) {
            K.farbe(HOLZ_D).kasten(0.16, 0.05, 0.1, e[0], 2.02, 0.12).farbe(HOLZ_H).stab([e[0], 0.55, 0.16], [e[0], 2.2, 0.16], 0.017, 6);
            if (n === 0) K.farbe(e[1]).dreh([[0.05, 0.6], [0.09, 0.45], [0.17, 0.12], [0, 0.12]], 8, e[0], 0, 0.2).farbe(0xd6455d).kasten(0.16, 0.04, 0.12, e[0], 0.52, 0.2);
            else if (n === 1) [-0.1, -0.035, 0.035, 0.1].forEach(function (d) { K.farbe(e[1]).stab([e[0], 0.58, 0.16], [e[0] + d, 0.45, 0.17], 0.011, 4).stab([e[0] + d, 0.45, 0.17], [e[0] + d, 0.14, 0.2], 0.01, 4); });
            else K.farbe(e[1]).kasten(0.26, 0.34, 0.025, e[0], 0.38, 0.17, 0.01);
          });
        } else {
          // Südseite (im Spiegel): ein Bord mit Reithelmen, daneben Hufeisen als Glücksbringer
          K.farbe(HOLZ_D).kasten(1.5, 0.05, 0.26, -2.4, 1.62, 0.22);
          [0x2b3350, 0xd6455d, 0x3a3a3a].forEach(function (f, n) { K.farbe(f).kugel(0.125, -2.88 + n * 0.48, 1.68, 0.24, 1, 0.95, 1.15, 10, 7).kasten(0.18, 0.02, 0.1, -2.88 + n * 0.48, 1.68, 0.39, 0.01); });
          hufeisen(K, -2.4, 2.25, 0.11, 0.14, MESSING);
          for (var e = 0; e < 4; e++) halfter(K, -3.1 + e * 0.46, 1.5, 0.09, FARBEN[e + 1]);
        }
      });
    });
    return K;
  }

  // ---------- der obere Teil der Südwand mit Fenstern nach innen ----------
  function baueSued(S) {
    var K = FORMEN.Kleber(), lx = S.x1 - S.x0;
    K.farbe(PUTZ).kasten(lx + 0.18, WANDHOCH - 1.2, 0.18, (S.x0 + S.x1) / 2, 1.2 + (WANDHOCH - 1.2) / 2, S.z1, 0).farbe(HOLZ_D).kasten(lx + 0.4, 0.1, 0.3, (S.x0 + S.x1) / 2, WANDHOCH + 0.05, S.z1);
    K.an({ z: S.z1, dy: Math.PI }, function () { [10, 6, 2].forEach(function (x) { fenster(K, x, 2.1, 0.09, 1.1, 0.75, 0xfaf6ea, 0xa9d8f0); }); });
    // Balken über der Gasse, auf Pfosten zwischen den Boxen; in der Mitte hängt eine Laterne.
    // Sie gehören hierher und nicht nach „innen“: Die Kamera schaut im Stall von oben, da wären sie im Weg.
    [-8, -4].forEach(function (x) {
      [-1, 1].forEach(function (v) { K.farbe(HOLZ_D).kasten(0.16, WANDHOCH, 0.16, x, WANDHOCH / 2, v * S.gang, 0.02).stab([x, 2.3, v * S.gang], [x, WANDHOCH - 0.05, v * (S.gang - 0.55)], 0.05, 6); });
      K.farbe(HOLZ_D).kasten(0.16, 0.18, 2 * S.gang + 0.2, x, WANDHOCH - 0.05, 0, 0.02);
      laterne(K, x, WANDHOCH - 0.12, 0);
    });

    return K;
  }

  // ---------- Dach und Außenseite ----------
  // Eine Dachhälfte aus Biberschwanz-Ziegeln (unten rund). b = Länge, l = Schräge, Mitte = Nullpunkt, +z = zur Traufe
  function ziegel(K, b, l, farbe, saat) {
    var zf = FORMEN.zufall(saat), n = Math.round(b / 0.4), w = b / n, R = Math.round(l / 0.4), t = l / R, i, k, x, z, o;
    K.farbe(farbe, 0.55).flaeche([[-b / 2, 0, l / 2], [b / 2, 0, l / 2], [b / 2, 0, -l / 2], [-b / 2, 0, -l / 2]]);
    for (i = 0; i < R; i++) for (k = i % 2 ? -1 : 0; k < n; k++) {
      x = -b / 2 + (k + (i % 2 ? 0.5 : 0)) * w; var x0 = Math.max(-b / 2, x) + 0.008, x1 = Math.min(b / 2, x + w) - 0.008; z = -l / 2 + i * t;
      o = 0.03 + 0.055; var e = z + t * 1.12, m = (x0 + x1) / 2, r = (x1 - x0) * 0.24;
      var hell = 0.8 + zf() * 0.32; if (zf() < 0.06) hell *= 0.78;
      K.farbe(farbe, hell).flaeche([[x0, 0.012, z], [x0, o, e - 0.1], [x1, o, e - 0.1], [x1, 0.012, z]], [0.78, 1, 1, 0.78]).flaeche([[x0, o, e - 0.1], [m - r, o + 0.004, e], [m + r, o + 0.004, e], [x1, o, e - 0.1]], [1, 1.08, 1.08, 1]);
      K.farbe(farbe, hell * 0.55).flaeche([[m - r, o + 0.004, e], [m - r, o - 0.05, e - 0.01], [m + r, o - 0.05, e - 0.01], [m + r, o + 0.004, e]]);
    }
  }
  function baueDach(S) {
    var K = FORMEN.Kleber(), Z = FORMEN.Kleber(), zf = FORMEN.zufall(23), mx = (S.x0 + S.x1) / 2, lx = S.x1 - S.x0, g = S.gang, i;
    var UX = 0.95, TZ = 7.75, TY = 2.72, FY = 6.55, l = Math.hypot(TZ, FY - TY), w = Math.atan2(FY - TY, TZ);
    [0, Math.PI].forEach(function (dy, i) {
      K.an({ x: mx, dy: dy }, function () { K.an({ y: (TY + FY) / 2 + 0.1, z: TZ / 2, dx: w }, function () {
        K.farbe(HOLZ_H).kasten(lx + 2 * UX, 0.05, l, 0, -0.05, 0, 0);                                                                  // Schalung (von unten zu sehen)
        [-1, 1].forEach(function (s) { K.farbe(0xf7f1e2).kasten(0.07, 0.26, l + 0.05, s * (lx / 2 + UX + 0.02), -0.06, 0.02); });      // weißes Windbrett am Giebel
        for (var q = 0; q < 21; q++) K.farbe(HOLZ_D).kasten(0.1, 0.12, 1.25, -lx / 2 + q * lx / 20, -0.13, l / 2 - 0.66, 0);           // Sparrenköpfe
      });
      // Dachrinne mit Haltern
      K.farbe(0x8c9a93).stab([-lx / 2 - UX, TY - 0.0, TZ + 0.06], [lx / 2 + UX, TY - 0.0, TZ + 0.06], 0.075, 7);
      [-1, 1].forEach(function (s) { K.stab([s * (lx / 2 + 0.2), TY, TZ + 0.05], [s * (lx / 2 + 0.2), TY - 0.45, S.z1 + 0.25], 0.045, 6).stab([s * (lx / 2 + 0.2), TY - 0.45, S.z1 + 0.25], [s * (lx / 2 + 0.2), 0.1, S.z1 + 0.25], 0.045, 6); });
      });
    });
    // Die Ziegel sind eine eigene Form ohne Schatten: Den Schatten wirft schon die Schalung darunter, das spart viel Arbeit
    [0, Math.PI].forEach(function (dy, i) { Z.an({ x: mx, dy: dy }, function () { Z.an({ y: (TY + FY) / 2 + 0.1, z: TZ / 2, dx: w }, function () { ziegel(Z, lx + 2 * UX, l, ZIEGEL, 41 + i); }); }); });
    // Firstziegel
    for (i = 0; i < 46; i++) { var fx = mx - lx / 2 - UX + (i + 0.5) * (lx + 2 * UX) / 46; K.farbe(ZIEGEL, 0.8 + zf() * 0.25).an({ x: fx, y: FY + 0.1, dz: -Math.PI / 2 + 0.05 }, function () { K.dreh([[0.15, -0.25], [0.17, 0.25]], 8); }); }

    // Dachreiter mit Lamellen, spitzem Dach und Wetterpferd
    K.an({ x: mx, y: FY - 0.25 }, function () {
      K.farbe(0xf7f1e2).kasten(1.5, 1.35, 1.5, 0, 0.55, 0);
      [0, 1, 2, 3].forEach(function (s) { K.an({ dy: s * Math.PI / 2 }, function () {
        K.farbe(HOLZ_D).kasten(0.12, 1.4, 0.12, 0.72, 0.56, 0.72).farbe(0x4c6b5c, 0.6).flaeche([[-0.5, 0.42, 0.757], [0.5, 0.42, 0.757], [0.5, 1.08, 0.757], [-0.5, 1.08, 0.757]]);
        for (var q = 0; q < 5; q++) K.farbe(0x4c7a63).an({ y: 0.49 + q * 0.13, z: 0.78, dx: 0.6 }, function () { K.kasten(1.0, 0.02, 0.12, 0, 0, 0, 0); });
        for (q = 0; q < 5; q++) { var a = q / 5, b = (q + 1) / 5, ra = 1.02 * (1 - a), rb = 1.02 * (1 - b), ya = 1.25 + a * 1.05, yb = 1.25 + b * 1.05; K.farbe(ZIEGEL, 0.86 + (q % 2) * 0.16).flaeche([[-ra, ya, ra], [ra, ya, ra], [rb, yb + 0.03, rb], [-rb, yb + 0.03, rb]]); }
        K.farbe(HOLZ_H).flaeche([[-1.02, 1.24, 1.02], [0, 1.3, 0], [1.02, 1.24, 1.02]]);
      }); });
      K.farbe(0x3a3a3a).stab([0, 2.2, 0], [0, 3.15, 0], 0.025, 6).stab([-0.4, 2.65, 0], [0.4, 2.65, 0], 0.016, 5).stab([0, 2.65, -0.4], [0, 2.65, 0.4], 0.016, 5).farbe(MESSING).kugel(0.09, 0, 2.42, 0, 1, 1, 1, 10, 7).kugel(0.05, 0, 2.95, 0, 1, 1, 1, 8, 5);
      K.farbe(MESSING).an({ y: 3.0, dy: 0.5, s: 0.62 }, function () {      // galoppierendes Pferd, aus Blech gesägt
        K.platte([[-0.95, 0.55], [-0.6, 0.72], [-0.1, 0.62], [0.3, 0.72], [0.5, 1.08], [0.62, 1.2], [0.7, 1.08], [0.98, 0.86], [0.92, 0.76], [0.68, 0.84], [0.55, 0.5], [0.95, 0.36], [1.02, 0.14], [0.9, 0.12], [0.84, 0.28], [0.4, 0.34], [0.55, 0.05], [0.42, 0.03], [0.22, 0.34], [-0.3, 0.34], [-0.62, 0.3], [-0.9, 0.02], [-1.0, 0.1], [-0.76, 0.42], [-0.98, 0.42], [-1.2, 0.3], [-1.12, 0.5]], 0.05);
      });
    });

    // Längsseiten: Klinkersockel, Fachwerk, Fenster mit Läden und Blumen. Nördlich kann der Stallflügel stehen, dort bleibt es schlicht.
    [1, -1].forEach(function (v) {
      K.an({ x: mx, z: v * (S.z1 + 0.09), dy: v > 0 ? 0 : Math.PI }, function () {
        putz(K, -lx / 2 - 0.1, lx / 2 + 0.1, 0.5, 2.95, 0.02, 0xfaf0da);
        sockel(K, -lx / 2 - 0.12, lx / 2 + 0.12, 0.02, zf);
        balken(K, -lx / 2 - 0.1, 0.62, lx / 2 + 0.1, 0.62, 0.17); balken(K, -lx / 2 - 0.1, 2.72, lx / 2 + 0.1, 2.72, 0.2);
        for (i = 0; i <= 10; i++) balken(K, -lx / 2 + i * 2 * 1.0, 0.62, -lx / 2 + i * 2, 2.72, i % 5 ? 0.13 : 0.2);
        [-1, 1].forEach(function (s) { balken(K, s * (lx / 2 - 0.1), 0.7, s * (lx / 2 - 1.9), 2.65, 0.11); });
        // Fenster: über jeder Box eins, dazu zwei für den Raum dahinter
        [-10, -6, -2, 2, 6].forEach(function (wx, n) {
          var x = (wx - mx) * v; if (n > 2) x = (wx - mx) * v;
          if (v < 0 && n < 3) return;      // dort lehnt der neue Stallflügel (js/stallbau.js)
          K.farbe(HOLZ_D).kasten(1.5, 1.12, 0.06, x, 1.75, 0.05, 0.02);
          fenster(K, x, 1.75, 0.08, 1.1, 0.8, 0xfaf6ea, 0x86bcd8);
          [-1, 1].forEach(function (s) { K.farbe(0x3f7a5c).an({ x: x + s * 0.93, y: 1.75, z: 0.1, dy: s * -0.12 }, function () { K.kasten(0.5, 1.02, 0.05, 0, 0, 0, 0.01); for (var q = 0; q < 6; q++) K.farbe(0x356a4f).kasten(0.36, 0.05, 0.03, 0, -0.38 + q * 0.15, 0.03, 0); K.farbe(0x3f7a5c); }); });
          FORMEN.blumenkasten(K, 1.25, x, 1.1, 0.24, 0x9a6b3f, [0xe5412d, 0xffd23a, 0xf48fb1, 0xffffff], FORMEN.zufall(n + 9), 0.24);
        });
      });
    });

    // Giebelseiten
    [1, -1].forEach(function (s) {
      K.an({ x: s > 0 ? S.x1 + 0.09 : S.x0 - 0.09, dy: s * Math.PI / 2 }, function () {
        var hb = S.z1 + 0.1, oben = TY + (FY - TY) * (1 - hb / TZ);
        [-1, 1].forEach(function (v) { putz(K, Math.min(v * hb, v * (g + 0.1)), Math.max(v * hb, v * (g + 0.1)), 0.5, 2.95, 0.02, 0xfaf0da); sockel(K, Math.min(v * (hb + 0.02), v * (g + 0.15)), Math.max(v * (hb + 0.02), v * (g + 0.15)), 0.02, zf); });
        K.farbe(0xfaf0da).flaeche([[-hb, 2.9, 0.02], [hb, 2.9, 0.02], [hb, oben, 0.02], [-hb, oben, 0.02]], [0.95, 0.95, 0.9, 0.9]).flaeche([[-hb, oben, 0.02], [hb, oben, 0.02], [0, FY - 0.02, 0.02]], [0.9, 0.9, 0.8]);
        K.farbe(PUTZ, 0.8).flaeche([[hb, 2.9, -0.1], [-hb, 2.9, -0.1], [0, FY - 0.02, -0.1]]);      // Rückseite
        function hoeheBei(z) { return TY + (FY - TY) * (1 - Math.abs(z) / TZ) - 0.16; }
        balken(K, -hb, 3.02, hb, 3.02, 0.26); balken(K, -4.4, hoeheBei(4.4) - 0.0, 4.4, hoeheBei(4.4), 0.17);
        [-1, 1].forEach(function (v) {
          balken(K, v * (hb - 0.02), 0.62, v * (hb - 0.02), 2.95, 0.2); balken(K, v * (g + 0.14), 0.5, v * (g + 0.14), 2.95, 0.22); balken(K, v * hb, 0.62, v * (g + 0.2), 0.62, 0.17);
          balken(K, v * 5.2, 3.05, v * 5.2, hoeheBei(5.2), 0.13); balken(K, v * 3.2, 3.05, v * 3.2, hoeheBei(3.2), 0.13); balken(K, v * 1.15, 3.05, v * 1.15, hoeheBei(1.15), 0.15);
          balken(K, v * 5.1, 3.1, v * 3.3, 4.05, 0.11); balken(K, v * 3.1, 4.2, v * 1.25, 5.4, 0.11);
        });
        // Heuboden-Luke mit Kranbalken und einem Ballen Heu
        K.farbe(0x3b2a1c).flaeche([[-0.85, 3.5, 0.05], [0.85, 3.5, 0.05], [0.85, 5.0, 0.05], [-0.85, 5.0, 0.05]]);
        K.farbe(0xe3c364).kasten(0.95, 0.55, 0.4, -0.25, 3.8, 0.12, 0.05).farbe(0xd8b552).kasten(0.7, 0.45, 0.35, 0.4, 3.74, 0.14, 0.05).farbe(0xeed27a).kasten(0.8, 0.5, 0.3, -0.1, 4.32, 0.1, 0.05);
        balken(K, -0.95, 3.45, 0.95, 3.45, 0.15); balken(K, -0.95, 5.08, 0.95, 5.08, 0.15);
        [-1, 1].forEach(function (v) { K.an({ x: v * 1.42, y: 4.25, z: 0.13 }, function () { tuer(K, 0.8, 1.5, zf); }); });
        K.farbe(HOLZ_D).kasten(0.18, 0.2, 1.3, 0, 5.32, 0.6, 0.02).farbe(0x3a3a3a).walze(0.09, 0.09, 0.05, 0, 5.12, 1.08, 10).farbe(0xd9c08a).stab([0, 5.15, 1.08], [0, 4.2, 1.08], 0.016, 5).farbe(GRAU).stab([0, 4.2, 1.08], [0.06, 4.08, 1.08], 0.02, 5);
        // zwei große Schiebetore, weit offen, an einer Schiene
        K.farbe(0x3a3a3a).kasten(hb * 2 - 0.4, 0.07, 0.07, 0, 2.86, 0.24, 0);
        [-1, 1].forEach(function (v) { K.an({ x: v * (g + 1.12), y: 1.42, z: 0.2 }, function () { tuer(K, 1.9, 2.62, zf); K.farbe(0x3a3a3a); [-0.6, 0.6].forEach(function (q) { K.kasten(0.06, 0.3, 0.03, q, 1.38, 0.06, 0).kugel(0.07, q, 1.46, 0.05, 1, 1, 0.6, 8, 5); }); }); });
        // Stalllampen rechts und links vom Tor, Hufeisen überm Eingang
        [-1, 1].forEach(function (v) { K.farbe(0x3a3a3a).stab([v * (hb - 1.1), 2.55, 0.1], [v * (hb - 1.1), 2.62, 0.45], 0.022, 5); laterne(K, v * (hb - 1.1), 2.62, 0.45); });
      });
    });
    return [K.netz(), Z.netz(null, false)];
  }
  // Fachwerkbalken von (x0, y0) nach (x1, y1) auf der Wand, br = wie breit
  function balken(K, x0, y0, x1, y1, br) {
    var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    K.farbe(HOLZ_D, 0.92 + (Math.abs(x0 * 7 + y0 * 3) % 1) * 0.16).an({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0.05, dz: Math.atan2(dy, dx) }, function () { K.kasten(l, br, 0.09 + (Math.abs(dx * dy) > 0.01 ? -0.012 : dy ? 0.006 : 0), 0, 0, 0, 0.015); });
  }
  // Sockel aus drei Reihen Klinker
  function sockel(K, x0, x1, z, zf) {
    K.farbe(0xa89c8c).kasten(x1 - x0, 0.56, 0.1, (x0 + x1) / 2, 0.28, z + 0.03, 0);
    for (var r = 0; r < 4; r++) { var n = Math.round((x1 - x0) / 0.42), w = (x1 - x0) / n;
      for (var k = r % 2 ? -1 : 0; k < n; k++) { var a = Math.max(x0, x0 + (k + (r % 2 ? 0.5 : 0)) * w) + 0.01, b = Math.min(x1, x0 + (k + (r % 2 ? 1.5 : 1)) * w) - 0.01, y = 0.01 + r * 0.137; K.farbe(KLINKER, 0.78 + zf() * 0.4).flaeche([[a, y, z + 0.09], [b, y, z + 0.09], [b, y + 0.12, z + 0.09], [a, y + 0.12, z + 0.09]]); } }
    K.farbe(STEIN).kasten(x1 - x0 + 0.04, 0.06, 0.16, (x0 + x1) / 2, 0.58, z + 0.04);
  }
  // Brettertor mit Rahmen und Kreuz, Mitte = Nullpunkt
  function tuer(K, b, h, zf) {
    bretter(K, -b / 2, b / 2, -h / 2, h / 2, 0.02, 0.05, 0.24, 0x4c8a68, zf);
    K.farbe(0xf7f1e2);
    [-1, 1].forEach(function (s) { K.kasten(0.12, h, 0.05, s * (b / 2 - 0.06), 0, 0.045).kasten(b - 0.2, 0.12, 0.05, 0, s * (h / 2 - 0.06), 0.045); });
    K.kasten(b - 0.2, 0.1, 0.05, 0, 0, 0.045);
    [-1, 1].forEach(function (s) { var hh = h / 2 - 0.12, bb = b - 0.24, l = Math.hypot(hh, bb); K.an({ y: s * h / 4, z: 0.04, dz: s * Math.atan2(hh, bb) }, function () { K.kasten(l, 0.09, 0.045, 0, 0, 0, 0); }); });
  }

  // Baut alles auf und gibt zurück, was sich ein- und ausblenden lässt
  function baue(szene, S) {
    var innen = baueInnen(S).netz(), sued = baueSued(S).netz(), dach = new THREE.Group(), fronten = [];
    baueDach(S).forEach(function (n) { dach.add(n); }); szene.add(innen, sued, dach);
    for (var i = 0; i < 6; i++) { var f = baueFront(i); f.position.set(-10 + 4 * (i % 3), 0, i < 3 ? -S.gang : S.gang); f.rotation.y = i < 3 ? 0 : Math.PI; szene.add(f); fronten.push(f); }
    return { innen: innen, sued: sued, dach: dach, fronten: fronten };
  }
  return { baue: baue, HOCH: WANDHOCH };
})();
