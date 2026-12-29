// ============================================================
//  Das Heuhotel: der Heuboden über dem großen Stall
//  (Wunsch von Kristian, 29.12.2026: „Im Spiel ist bei den Ferienkindern die Rede vom
//  Übernachten im Heuhotel, das gibt es auf dem Hof aber gar nicht – bitte einbauen,
//  evtl. über dem großen Stall“)
//
//  In der Stallgasse steht eine Leiter. Oben kann man ins Heu springen, aus der Luke
//  schauen und abends mit Lotte im Heu übernachten: Nest bauen, Nachtgeräusche raten,
//  durch das Dachfenster Sterne verbinden. Am zweiten Besuchstag schlafen auch die
//  Ferienkinder hier oben.
//
//  So geht es: Figuren stehen auf dem Hof sonst immer auf Höhe 0. Hier oben bekommt die
//  Spielerin die Höhe Y dazu, und statt der Wände vom Stall gilt grenze().
//  Der Boden verdeckt den Stall darunter; gemalt wird der Heuboden nur, wenn man oben ist.
//
//  Alle Maße: x und z wie auf dem Hof, y = Höhe über dem Heuboden.
// ============================================================
var HEUHOTEL = (function () {
  'use strict';
  var d = STAND.daten, C = null, S = null;
  var Y = 3.06;                                   // so hoch liegt der Heuboden
  var AB = 19.4, BIS = 23.4, LOHN = 4;            // von wann bis wann man übernachten kann, Münzen dafür
  var FIRST = 3.27, STEIL = 0.494;                // First (über dem Heuboden) und wie steil das Dach ist
  var LEITER = [6.9, -1.0], OBEN = [5.5, -1.0];   // Leiter im Stall, und wo man oben ankommt
  var HAUFEN = [-8.9, 0.1], ABSPRUNG = [-5.6, 0.1];   // der große Heuhaufen und die Stelle zum Loslaufen
  var LUKE = [7.0, 1.6];                          // hier steht man an der Luke
  // Die Schlafplätze: drei für die Ferienkinder, dann Lotte, dann du. Der Kopf liegt im Norden.
  var BETT_Z = -2.45, BETTEN = [-4.3, -3.15, -2.0, -0.55, 0.65];
  var FARBEN = [0x5b8fd6, 0xe58a4e, 0x6fae6a, 0x4fb3a8, 0x8a7ad0];
  var SAECKE = [['💙', 'Blau', 0x4f86d9], ['💜', 'Lila', 0x8a6fd0], ['💗', 'Rosa', 0xe486b4], ['💛', 'Gelb', 0xe8b83c]];
  // Hier läuft man gegen etwas: [x0, z0, x1, z1]
  var FEST = [[6.2, -1.9, 8, -0.3], [-5.0, -3.6, 1.35, -1.35], [2.6, -3.6, 4.6, -2.55], [-3.1, 2.75, -0.6, 3.6]];

  var raum = null, dach = [], lichter = null, voll = [], leer = [], leiter = null, halme = null, meinSack = null;
  var oben = false, steigt = null, sprung = null, A = null, luke = null, uhr = 0;

  function merk() { if (!d.heuhotel) d.heuhotel = { mal: 0, tag: 0, farbe: 1 }; return d.heuhotel; }

  // ================= Bauen =================
  function heuFarbe(w) { return [0xdcc062, 0xd2b252, 0xe6cd78, 0xc9a94c][Math.floor(w * 4)]; }
  function heuhaufen(K, x, z, r, h, w, dicht) {
    K.farbe(0xd4b657); K.an({ x: x, z: z, sx: r, sy: h, sz: r }, function () { K.knubbel(1, 0, 0, 0, 0.16, 2, 1, 5 + Math.round(r * 10)); });
    for (var i = 0; i < dicht; i++) {             // einzelne Halme, die herausschauen
      var a = w() * 6.283, q = Math.sqrt(w()), hy = h * Math.sqrt(Math.max(0, 1 - q * q)) * 0.98, px = x + Math.cos(a) * q * r, pz = z + Math.sin(a) * q * r, b = w() * 6.283, l = 0.16 + w() * 0.2;
      K.farbe(heuFarbe(w())).stab([px, hy, pz], [px + Math.cos(b) * l, hy + 0.03 + w() * 0.12, pz + Math.sin(b) * l], 0.007, 3);
    }
  }
  function ballen(K, x, y, z, dreh, w) {
    K.an({ x: x, y: y, z: z, dy: dreh }, function () {
      K.farbe(heuFarbe(w())).kasten(0.98, 0.44, 0.52, 0, 0.23, 0, 0.05);
      K.farbe(0xa5452f); [-0.26, 0.26].forEach(function (v) { K.kasten(0.02, 0.455, 0.535, v, 0.23, 0, 0); });
      for (var i = 0; i < 7; i++) { var hx = (w() - 0.5) * 0.9, hz = (w() - 0.5) * 0.45; K.farbe(heuFarbe(w())).stab([hx, 0.44, hz], [hx + (w() - 0.5) * 0.25, 0.5, hz + (w() - 0.5) * 0.2], 0.007, 3); }
    });
  }
  // Ein Schlafsack: leer liegt er flach da, voll ist er rund (dann steckt jemand darin)
  function schlafsack(K, x, farbe, istVoll) {
    K.an({ x: x, z: BETT_Z }, function () {
      var h = istVoll ? 0.34 : 0.1, y = 0.17 + h / 2;
      if (istVoll) {                                 // fünf weiche Polster hintereinander, zu den Füßen hin schmaler
        for (var i = 0; i < 6; i++) K.farbe(farbe, i % 2 ? 0.93 : 1).kugel(1, 0, y - i * 0.008, -0.22 + i * 0.25, 0.4 - i * 0.014, h * 0.62 - i * 0.01, 0.235, 18, 12);
        K.farbe(0xfff4dc).kugel(1, 0, y - 0.03, -0.42, 0.385, h * 0.5, 0.12, 18, 10);                               // umgeschlagener Rand
      } else {
        K.farbe(farbe).kasten(0.72, h, 1.42, 0, y, 0.33, 0.045);
        K.farbe(farbe, 0.82); for (i = 0; i < 4; i++) K.kasten(0.735, h + 0.012, 0.03, 0, y, 0.0 + i * 0.27, 0.01);
        K.farbe(0xfff4dc).kasten(0.74, 0.12, 0.17, 0, y + 0.004, -0.36, 0.05);
      }
      if (!istVoll) K.farbe(0xfff4dc).kasten(0.7, 0.05, 0.42, 0, 0.19, -0.6, 0.02);
      K.farbe(0xfffdf6).kasten(0.56, 0.13, 0.32, 0, 0.23, -0.86, 0.06);
    });
  }
  function baueRaum() {
    var w = FORMEN.zufall(91), K = FORMEN.Kleber(true), i, z, x, HOLZ = [0xb98a58, 0xad7e4d, 0xc49763, 0xb48350];
    // Dielen, mit einem Loch für die Leiter
    for (i = 0; i < 33; i++) {
      z = -6.4 + i * 0.4;
      var teile = z > -1.65 && z < -0.35 ? [[-12.1, -4], [-3.97, 6.35], [7.5, 8.1]] : i % 2 ? [[-12.1, -5.2], [-5.17, 2.4], [2.43, 8.1]] : [[-12.1, -8.4], [-8.37, -1.3], [-1.27, 5.1], [5.13, 8.1]];
      teile.forEach(function (t) { K.farbe(HOLZ[Math.floor(w() * 4)], 0.92 + w() * 0.12).kasten(t[1] - t[0], 0.07, 0.385, (t[0] + t[1]) / 2, -0.035, z, 0); });
    }
    // loses Heu überall auf dem Boden
    for (i = 0; i < 520; i++) {
      x = -11.6 + w() * 19; z = -3.9 + w() * 7.8; if (x > 6 && z < 0) continue;
      var a = w() * 6.283, l = 0.1 + w() * 0.2; K.farbe(heuFarbe(w())).stab([x, 0.012, z], [x + Math.cos(a) * l, 0.02 + w() * 0.02, z + Math.sin(a) * l], 0.007, 3);
    }
    // Geländer um das Loch
    [[6.25, -0.32], [7.6, -0.32], [6.25, -1.75]].forEach(function (p) { K.farbe(0x8a5a34).kasten(0.09, 0.95, 0.09, p[0], 0.475, p[1], 0); });
    K.farbe(0x9c6a3f).kasten(1.45, 0.08, 0.06, 6.92, 0.9, -0.32, 0).kasten(1.45, 0.06, 0.05, 6.92, 0.5, -0.32, 0).kasten(0.06, 0.05, 1.2, 6.92, 0.02, -0.32, 0);
    // Pfosten und Balken, die das Dach tragen
    [-7, -0.0001, 5].forEach(function (px) {
      [-3.75, 3.75].forEach(function (pz) { K.farbe(0x7d5231).kasten(0.18, FIRST - STEIL * 3.75, 0.18, px, (FIRST - STEIL * 3.75) / 2, pz, 0); });
    });
    var rund = FORMEN.Kleber(false);
    // Heuballen unter den Dachschrägen
    for (x = -11.2; x < 6; x += 1.03) {
      if (x < 5.4) ballen(rund, x, 0, -4.35, (w() - 0.5) * 0.08, w); ballen(rund, x + 0.2, 0, 4.35, (w() - 0.5) * 0.08, w);
      if (w() > 0.45) ballen(rund, x + 0.4, 0.45, -4.5, (w() - 0.5) * 0.14, w);
      if (w() > 0.5) ballen(rund, x + 0.5, 0.45, 4.5, (w() - 0.5) * 0.14, w);
    }
    // eine Sitzbank aus Ballen mit Decke, eine Kiste mit Büchern, Laterne und Apfelkorb
    ballen(rund, -2.4, 0, 3.15, 0, w); ballen(rund, -1.36, 0, 3.15, 0, w);
    rund.farbe(0xc8553d).kasten(1.5, 0.035, 0.6, -1.88, 0.475, 3.15, 0.015).kasten(1.5, 0.3, 0.03, -1.88, 0.33, 2.87, 0.012);
    rund.farbe(0xf6e3b4); [-0.5, -0.17, 0.17, 0.5].forEach(function (v) { rund.kasten(0.09, 0.04, 0.61, -1.88 + v, 0.477, 3.15, 0.01).kasten(0.09, 0.3, 0.036, -1.88 + v, 0.33, 2.87, 0.01); });
    rund.an({ x: 3.6, z: -3.05 }, function (R) {
      R.farbe(0xa97445).kasten(1.7, 0.06, 0.62, 0, 0.56, 0, 0.015).kasten(1.6, 0.5, 0.05, 0, 0.29, 0.27, 0.01).kasten(1.6, 0.5, 0.05, 0, 0.29, -0.27, 0.01).kasten(0.05, 0.5, 0.56, -0.78, 0.29, 0, 0.01).kasten(0.05, 0.5, 0.56, 0.78, 0.29, 0, 0.01);
      [[0x3f77b5, 0.2], [0xd05a4a, 0.24], [0x5b9a58, 0.19], [0xe3b23c, 0.22]].forEach(function (b, n) { R.farbe(b[0]).kasten(0.055, b[1], 0.17, -0.62 + n * 0.062, 0.59 + b[1] / 2, -0.06, 0.008); });
      R.farbe(0xb98a4e).walze(0.17, 0.13, 0.13, 0.52, 0.59, 0, 14); R.farbe(0xd2402f).kugel(0.07, 0.46, 0.76, 0.03).kugel(0.07, 0.58, 0.76, -0.04); R.farbe(0x9cc04a).kugel(0.07, 0.52, 0.78, 0.09);
      R.farbe(0x3d4a52).walze(0.11, 0.11, 0.03, 0, 0.59, 0.05, 12).walze(0.1, 0.05, 0.07, 0, 0.83, 0.05, 12);
      [0, 1, 2, 3].forEach(function (n) { var q = n * 1.571 + 0.785; R.stab([Math.cos(q) * 0.09, 0.61, 0.05 + Math.sin(q) * 0.09], [Math.cos(q) * 0.09, 0.84, 0.05 + Math.sin(q) * 0.09], 0.008, 5); });
    });
    // Heu zum Hineinspringen und unter jedem Schlafplatz ein Polster
    heuhaufen(rund, HAUFEN[0], HAUFEN[1], 2.25, 0.95, w, 420); heuhaufen(rund, HAUFEN[0] - 1.6, HAUFEN[1] - 1.9, 1.3, 0.75, w, 120); heuhaufen(rund, HAUFEN[0] - 1.5, HAUFEN[1] + 2.0, 1.25, 0.7, w, 120);
    BETTEN.forEach(function (bx) {
      rund.farbe(0xd9bd60).kasten(0.98, 0.17, 2.1, bx, 0.085, BETT_Z + 0.05, 0.07);
      for (var n = 0; n < 46; n++) { var r2 = w() * 6.283, hx = bx + (w() - 0.5) * 1.05, hz = BETT_Z + 0.05 + (w() - 0.5) * 2.2; rund.farbe(heuFarbe(w())).stab([hx, 0.12 + w() * 0.05, hz], [hx + Math.cos(r2) * 0.2, 0.1 + w() * 0.1, hz + Math.sin(r2) * 0.2], 0.007, 3); }
    });
    // ein Teddy auf dem Ballen, Wagenrad und Heugabeln am Giebel
    rund.an({ x: -2.3, y: 0.49, z: 3.2, dy: Math.PI - 0.3 }, function (R) { R.farbe(0xb07a48).kugel(0.12, 0, 0.12, 0).kugel(0.09, 0, 0.3, 0).kugel(0.035, -0.07, 0.38, 0).kugel(0.035, 0.07, 0.38, 0).kugel(0.05, -0.07, 0.04, 0.12).kugel(0.05, 0.07, 0.04, 0.12).kugel(0.04, -0.13, 0.17, 0.04).kugel(0.04, 0.13, 0.17, 0.04).farbe(0xe8cfa6).kugel(0.04, 0, 0.28, 0.07); });
    var n1 = K.netz(FORMEN.material(), false), n2 = rund.netz(FORMEN.material(), false); n1.receiveShadow = n2.receiveShadow = true; raum.add(n1, n2);
    // die Schlafsäcke: je Platz einmal leer und einmal voll
    BETTEN.forEach(function (bx, nr) {
      [false, true].forEach(function (v) { if (nr === 4) return; var Q = FORMEN.Kleber(false); schlafsack(Q, bx, FARBEN[nr], v); var m = Q.netz(FORMEN.material(), false); m.visible = !v; raum.add(m); (v ? voll : leer)[nr] = m; });
    });
    farbeMein(SAECKE[merk().farbe][2]);
    baueDach(w); baueLichter();
    var schild = BAU.tafel('🌾 Heuhotel', 0.62, { grund: '#7a4a26', farbe: '#fff3cf', schrift: 60 }); schild.position.set(-1.9, 1.72, -3.62); schild.material.fog = false; raum.add(schild);
  }
  function farbeMein(farbe) {
    [voll, leer].forEach(function (l) { if (l[4]) { raum.remove(l[4]); l[4].geometry.dispose(); } });
    [false, true].forEach(function (v) { var Q = FORMEN.Kleber(false); schlafsack(Q, BETTEN[4], farbe, v); var m = Q.netz(FORMEN.material(), false); m.visible = !v; raum.add(m); (v ? voll : leer)[4] = m; });
  }
  // Das Dach von innen: Bretter und Sparren. Vier Teile, denn das Teil, durch das die Kamera schaut, wird ausgeblendet.
  function baueDach(w) {
    var LANG = 7.15, FARBE = [0x8f623a, 0x9a6b40, 0x855a34];
    [-1, 1].forEach(function (v) {
      var K = FORMEN.Kleber(true);
      K.an({ y: FIRST, dx: v * Math.atan(STEIL) }, function () {
        for (var i = 0; i < 20; i++) {
          var s = (i + 0.5) * LANG / 20, fenster = v > 0 && s > 1.25 && s < 3.5;      // im Süden ist das Dachfenster
          (fenster ? [[-12.1, -1.75], [1.95, 8.1]] : [[-12.1, 8.1]]).forEach(function (t) { K.farbe(FARBE[Math.floor(w() * 3)], 0.9 + w() * 0.15).kasten(t[1] - t[0], 0.04, LANG / 20 - 0.012, (t[0] + t[1]) / 2, 0.03, v * s, 0); });
        }
        for (var x = -11.4; x < 8; x += 1.27) {
          if (v > 0 && x > -1.7 && x < 1.9) { K.farbe(0x74492a).kasten(0.12, 0.17, 1.2, x, -0.07, 0.6, 0).kasten(0.12, 0.17, LANG - 3.6, x, -0.07, 3.6 + (LANG - 3.6) / 2, 0); continue; }
          K.farbe(0x74492a).kasten(0.12, 0.17, LANG, x, -0.07, v * LANG / 2, 0);
        }
        if (v > 0) { K.farbe(0xc99a62).kasten(3.86, 0.2, 0.12, 0.1, -0.03, 1.22, 0).kasten(3.86, 0.2, 0.12, 0.1, -0.03, 3.53, 0).kasten(0.12, 0.2, 2.4, -1.8, -0.03, 2.38, 0).kasten(0.12, 0.2, 2.4, 2.0, -0.03, 2.38, 0).kasten(0.05, 0.07, 2.3, 0.1, 0.0, 2.38, 0); }
      });
      K.farbe(0x74492a).kasten(20.2, 0.2, 0.1, -2, FIRST - 0.12, v * 0.05, 0);
      teil(K, function (p) { return p.y - Y < FIRST - STEIL * v * p.z; });
    });
    [-11.95, 7.95].forEach(function (x, nr) {
      var K = FORMEN.Kleber(true);
      for (var i = -15; i <= 15; i++) {
        var z = i * 0.4, h = FIRST - STEIL * Math.abs(z) - 0.02;
        K.farbe([0x9d6f44, 0xa8794c, 0x936539][Math.floor(w() * 3)]).kasten(0.05, h, 0.39, x, h / 2, z, 0);
      }
      if (nr) {      // die Luke: zwei Türen mit Balken
        K.an({ x: x - 0.05 }, function () {
          K.farbe(0x6f452a).kasten(0.1, 0.12, 2.0, 0, 0.34, 0, 0).kasten(0.1, 0.12, 2.0, 0, 1.98, 0, 0).kasten(0.1, 1.7, 0.1, 0, 1.15, -0.95, 0).kasten(0.1, 1.7, 0.1, 0, 1.15, 0.95, 0);
          K.farbe(0xc99a62).kasten(0.05, 1.5, 0.86, 0, 1.15, -0.44, 0).kasten(0.05, 1.5, 0.86, 0, 1.15, 0.44, 0).farbe(0x3a3a3a).kasten(0.08, 0.06, 0.5, -0.03, 1.2, 0, 0);
        });
      } else {
        K.farbe(0x8a5a34); for (var q = 0; q < 12; q++) { var c = q / 12 * 6.283, e = (q + 1) / 12 * 6.283; K.stab([x + 0.12, 1.75 + Math.sin(c) * 0.62, Math.cos(c) * 0.62], [x + 0.12, 1.75 + Math.sin(e) * 0.62, Math.cos(e) * 0.62], 0.05, 6); if (q % 2) K.stab([x + 0.12, 1.75, 0], [x + 0.12, 1.75 + Math.sin(c) * 0.6, Math.cos(c) * 0.6], 0.03, 5); }
        K.stab([x + 0.05, 1.75, 0], [x + 0.2, 1.75, 0], 0.1, 10);
      }
      teil(K, function (p) { return nr ? p.x < 7.9 : p.x > -11.9; });
    });
  }
  function teil(K, innen) { var m = K.netz(FORMEN.material(), false); m.receiveShadow = true; m.userData.innen = innen; raum.add(m); dach.push(m); }
  function baueLichter() {
    var K = FORMEN.Kleber(true), n, x, q;
    // zwei Lichterketten von Pfosten zu Pfosten
    [-1, 1].forEach(function (v) {
      [[-7, 0], [0, 5]].forEach(function (s) {
        var vor = null;
        for (n = 0; n <= 12; n++) {
          q = n / 12; x = s[0] + (s[1] - s[0]) * q; var y = 1.42 - Math.sin(q * Math.PI) * 0.28, p = [x, y, v * 3.6];
          if (vor) K.farbe(0x4a3a2a).stab(vor, p, 0.008, 3); vor = p;
          if (n % 12) K.farbe(0xffe2a0).kugel(0.038, x, y - 0.05, v * 3.6, 1, 1.25, 1, 8, 6);
        }
      });
    });
    K.farbe(0xffd98a).walze(0.06, 0.07, 0.17, 3.6, 0.63, -3.0, 10);
    lichter = K.netz(new THREE.MeshBasicMaterial({ vertexColors: true }), false); raum.add(lichter);
  }
  function baueLeiter() {
    var K = FORMEN.Kleber(true), fuss = [6.92, 0.02, -0.72], kopf = [6.92, Y + 0.95, -1.42], i;
    [-0.24, 0.24].forEach(function (v) { K.farbe(0xb58450).stab([fuss[0] + v, fuss[1], fuss[2]], [kopf[0] + v, kopf[1], kopf[2]], 0.035, 7); });
    for (i = 1; i < 12; i++) { var q = i / 12, y = fuss[1] + (kopf[1] - fuss[1]) * q, z = fuss[2] + (kopf[2] - fuss[2]) * q; K.farbe(0xc99a62).stab([fuss[0] - 0.25, y, z], [fuss[0] + 0.25, y, z], 0.024, 6); }
    leiter = K.netz(FORMEN.material(), false); C.szene.add(leiter);
  }
  // Halme, die beim Springen und Aufschütteln durch die Luft fliegen
  var N = 60, flug = [];
  function baueHalme() {
    halme = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.012, 0.014), new THREE.MeshStandardMaterial({ color: 0xe6cd78 }), N); halme.frustumCulled = false; halme.visible = false; C.szene.add(halme); flug = [];
    for (var i = 0; i < N; i++) flug.push({ t: 9, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0 });
  }
  function wirbel(x, y, z, zahl, kraft) {
    for (var i = 0, n = 0; i < N && n < zahl; i++) { var h = flug[i]; if (h.t < 1.6) continue; n++; var a = Math.random() * 6.283, s = (0.4 + Math.random()) * kraft; h.t = 0; h.x = x; h.y = y; h.z = z; h.vx = Math.cos(a) * s; h.vz = Math.sin(a) * s; h.vy = 1.6 + Math.random() * 2 * kraft; h.a = Math.random() * 6; h.b = Math.random() * 6; }
  }
  var hm = new THREE.Object3D();
  function halmeSchritt(dt) {
    var an = false;
    flug.forEach(function (h, i) {
      h.t += dt; if (h.t < 1.6) { an = true; h.vy -= 5 * dt; h.vx *= 1 - dt * 1.4; h.vz *= 1 - dt * 1.4; h.x += h.vx * dt; h.y = Math.max(Y + 0.03, h.y + h.vy * dt); h.z += h.vz * dt; h.a += dt * 5; h.b += dt * 3; } else h.y = -9;
      hm.position.set(h.x, h.y, h.z); hm.rotation.set(h.a, h.b, h.a * 0.5); hm.updateMatrix(); halme.setMatrixAt(i, hm.matrix);
    });
    halme.visible = an; halme.instanceMatrix.needsUpdate = true;
  }
  function baue(ctx) {
    C = ctx; S = ctx.S; oben = false; steigt = sprung = A = luke = null; dach = []; voll = []; leer = [];
    raum = new THREE.Group(); raum.position.y = Y; raum.visible = false; C.szene.add(raum);
    baueRaum(); baueLeiter(); baueHalme();
  }

  // ================= Hinauf und hinunter =================
  function steige(an) { oben = !!an; steigt = sprung = null; if (!an && raum) raum.visible = false; }
  function klettere(hoch) {
    if (steigt) return;
    if (GASSI.mit()) GASSI.laufHeim('🐶 Bello kann nicht klettern. Er wartet lieber vor dem Haus.');
    C.haltFinger(true); steigt = { t: 0, hoch: hoch, von: [S.x, S.z] }; KERN.ton(300, 0.06, 'triangle', 0.08);
  }
  function kletterSchritt(dt) {
    var T = steigt; T.t += dt; var q, k = T.hoch ? T.t : 2.5 - T.t, unten = [6.92, -0.45];
    if (k < 0.4) { q = Math.max(0, k / 0.4); if (T.hoch) { S.x = T.von[0] + (unten[0] - T.von[0]) * q; S.z = T.von[1] + (unten[1] - T.von[1]) * q; } else { S.x = unten[0]; S.z = unten[1]; } T.y = 0; }
    else if (k < 2.0) { q = (k - 0.4) / 1.6; S.x = unten[0]; S.z = unten[1] - 0.62 * q; T.y = Y * q; }
    else { q = Math.min(1, (k - 2) / 0.5); S.x = 6.92 + (OBEN[0] - 6.92) * q; S.z = -1.07 + (OBEN[1] + 1.07) * q; T.y = Y; }
    S.kurs = k < 2 ? Math.PI : T.hoch ? -Math.PI / 2 : Math.PI / 2; S.tempo = 0;
    var takt = Math.floor(T.t * 4); if (takt !== T.takt && k > 0.4 && k < 2) { T.takt = takt; KERN.ton(230 + takt % 2 * 40, 0.05, 'triangle', 0.06); }
    if (k > 1.0 && k < 2) oben = true; else if (k <= 1.0) oben = false;
    if (T.t >= 2.5) { oben = T.hoch; steigt = null; C.haltFinger(false); if (oben && !merk().war) { merk().war = 1; KERN.meldung('🌾 Willkommen im Heuhotel!', 'gut'); STAND.speichere(); } }
  }
  function springe() {
    if (sprung) return; C.haltFinger(true); sprung = { t: 0, von: [S.x, S.z] };
  }
  function sprungSchritt(dt) {
    var P = sprung; P.t += dt; S.tempo = 0; var t = P.t, q;
    if (t < 0.5) { q = t / 0.5; S.x = P.von[0] + (ABSPRUNG[0] - P.von[0]) * q; S.z = P.von[1] + (ABSPRUNG[1] - P.von[1]) * q; S.kurs = -Math.PI / 2; P.y = 0; }
    else if (t < 1.35) { q = (t - 0.5) / 0.85; S.x = ABSPRUNG[0] + (HAUFEN[0] + 0.45 - ABSPRUNG[0]) * q; S.z = ABSPRUNG[1]; P.y = Math.sin(q * Math.PI) * 1.05 + 0.62 * q; if (!P.los) { P.los = 1; KERN.klang('gut'); } }
    else if (t < 3.3) { if (!P.da) { P.da = 1; wirbel(S.x, Y + 0.9, S.z, 44, 1.3); SOUND.spiel('landung', 0.35); SOUND.spiel('gabel1', 0.6); KERN.meldung(['Juhu!', 'Plumps! Ist das weich!', 'Hihi, Heu im Haar!'][Math.floor(Math.random() * 3)], 'gut'); } P.y = 0.62; S.kurs = Math.PI / 2; }
    else { q = Math.min(1, (t - 3.3) / 0.7); S.x = HAUFEN[0] + 0.45 + (ABSPRUNG[0] - HAUFEN[0] - 0.45) * q; P.y = 0.62 * (1 - q); if (q >= 1) { sprung = null; C.haltFinger(false); } }
  }
  function schauRaus() {
    var spaet = d.stunde >= 20 || d.stunde < 6; S.tempo = 0; luke = { abbruch: function () { lukeZu(); C.setzeModus('frei'); } };
    C.setzeModus('tisch', { tipp: function () {}, zeiger: function () {}, abbruch: function () { lukeZu(); }, hinweis: function () { return spaet ? 'Der Hof ist ganz still. In den Fenstern brennt noch Licht.' : 'Von hier oben siehst du den ganzen Hof!'; } });
    var hoch = window.innerWidth < window.innerHeight; C.haltFinger(true);
    C.setzeKamera({ pos: new THREE.Vector3(9.2, 4.9, 0), blick: new THREE.Vector3(hoch ? 26 : 24, 1.2, hoch ? 5 : 3.5) }, false);
    C.zeigeWerkzeug([{ bild: '🔙', text: 'Zurück', klasse: 'los', tun: function () { luke.abbruch(); } }]);
    if (spaet) SOUND.spiel('eule', 0.5);
  }
  function lukeZu() { luke = null; C.zeigeWerkzeug(null); C.setzeKamera(null, false); C.haltFinger(false); }

  // Hier oben gelten andere Wände als unten im Stall
  function grenze(o) {
    var r = 0.32; o.x = Math.max(-11.2, Math.min(7.6, o.x)); o.z = Math.max(-3.5, Math.min(3.5, o.z));
    FEST.forEach(function (k) {
      var l = o.x - (k[0] - r), re = k[2] + r - o.x, ob = o.z - (k[1] - r), un = k[3] + r - o.z; if (l <= 0 || re <= 0 || ob <= 0 || un <= 0) return;
      var m = Math.min(l, re, ob, un); if (m === l) o.x -= l; else if (m === re) o.x += re; else if (m === ob) o.z -= ob; else o.z += un;
    });
    var dx = o.x - HAUFEN[0], dz = o.z - HAUFEN[1], a = Math.hypot(dx, dz); if (a < 2.3) { a = a || 1; o.x = HAUFEN[0] + dx / a * 2.3; o.z = HAUFEN[1] + dz / a * 2.3; }
    o.x = Math.max(-11.2, o.x);
  }
  function hoehe() { return steigt ? steigt.y || 0 : !oben ? 0 : Y + (sprung ? sprung.y || 0 : 0); }
  var SPRINGT = { armR: [0, 0, -2.5], armL: [0, 0, 2.5], beinL: [-0.9, 0, 0.15], beinR: [-0.5, 0, -0.15], knieL: [0.9, 0, 0], knieR: [0.7, 0, 0], hoch: 0.8 };
  function pose() {
    if (steigt) {
      var k = steigt.hoch ? steigt.t : 2.5 - steigt.t; if (k < 0.4 || k > 2) return 'steh';
      var s = Math.sin(steigt.t * 12) * 0.45;
      return { armR: [-2.2 - s, 0, -0.1], armL: [-2.2 + s, 0, 0.1], ellR: [-0.6 + s * 0.6, 0, 0], ellL: [-0.6 - s * 0.6, 0, 0], beinR: [-0.6 + s, 0, 0], beinL: [-0.6 - s, 0, 0], knieR: [0.8 - s, 0, 0], knieL: [0.8 + s, 0, 0], hoch: 0.8 };
    }
    if (sprung) return sprung.t < 0.5 ? 'steh' : sprung.t < 1.35 ? SPRINGT : sprung.t < 3.3 ? 'sitzen' : 'steh';
    return null;
  }
  // Was man sieht: der Heuboden nur, wenn man oben ist (true = das Stalldach bleibt weg)
  function sicht(kamera) {
    raum.visible = oben && !luke; leiter.visible = !luke; if (!raum.visible) return oben && !luke;
    dach.forEach(function (m) { m.visible = m.userData.innen(kamera.position); });
    var kinder = FERIEN.imHeu(), dunkel = d.stunde >= 18 || d.stunde < 7;
    for (var i = 0; i < 5; i++) { var v = i < 3 ? kinder[i] : !!(A && A.voll[i]); voll[i].visible = v; leer[i].visible = !v; }
    lichter.material.color.setScalar(A && A.licht === 0 ? 0.12 : dunkel ? 1 : 0.8);
    return true;
  }
  function lampe() {
    if (!oben || luke) return null; if (A) return A.licht === 0 ? [1.5, Y + 2.2, 1.5, 0.12] : [1.9, Y + 1.9, -0.4, 1.0 + Math.sin(uhr * 7) * 0.03];
    return d.stunde >= 18.5 || d.stunde < 6.5 ? [0, Y + 2.4, 0.4, 1.5] : null;
  }

  // ================= Die Nacht im Heu =================
  var SITZ = { beinL: [-1.45, 0, 0.06], beinR: [-1.45, 0, -0.06], knieL: [0.05, 0, 0], knieR: [0.05, 0, 0], armL: [-0.45, 0, 0.12], armR: [-0.45, 0, -0.12], ellL: [-0.5, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.06, 0, 0], hoch: 0.12 };
  var LAUSCHT = { beinL: SITZ.beinL, beinR: SITZ.beinR, knieL: SITZ.knieL, knieR: SITZ.knieR, armL: SITZ.armL, ellL: SITZ.ellL, armR: [-1.0, 0, -0.5], ellR: [-2.1, 0, 0], rumpf: [0.06, 0, 0], kopf: [0, 0, -0.2], hoch: 0.12 };
  var KNIET = { beinL: [-0.25, 0, 0.1], beinR: [-0.25, 0, -0.1], knieL: [1.75, 0, 0], knieR: [1.75, 0, 0], armL: [-1.1, 0, 0.1], armR: [-1.1, 0, -0.1], rumpf: [0.5, 0, 0], hoch: 0.46 };
  var LIEG = { ganz: [-1.5, 0, 0], armL: [0, 0, 0.12], armR: [0, 0, -0.12], hoch: 0.8 };
  // Nachtgeräusche: [Ton, Lautstärke, Bild, Name, das sagt Lotte dazu]
  var TOENE = [['eule', 0.8, '🦉', 'Eine Eule', 'Eine Eule! Die wohnt in der alten Eiche hinter dem Hof.'], ['schnauben1', 0.8, '🐴', 'Ein Pferd', 'Das ist ein Pferd, direkt unter uns. Es schnaubt, weil es zufrieden ist.'],
    ['hund2', 0.6, '🐶', 'Bello', 'Bello! Er passt vor dem Haus auf, dass keiner unser Heu klaut.'], ['katze', 0.7, '🐱', 'Minka', 'Minka! Sie sucht bestimmt nach Mäusen. Oder nach einem warmen Schlafsack.'],
    ['schaf1', 0.5, '🐑', 'Ein Schaf', 'Ein Schaf von der Wiese draußen. Das träumt wohl gerade.'], ['fressen', 0.9, '🌾', 'Jemand kaut Heu', 'Da kaut jemand Heu! Das machen Pferde die halbe Nacht.'], ['ente', 0.6, '🦆', 'Eine Ente', 'Eine Ente! Die ist drüben am Bach noch wach.']];
  // Das Sternbild: Stelle am Himmel und der Stern, mit dem er verbunden wird
  var STERNE = [[-3.7, 0.35, -1], [-3.05, 1.55, 0], [-1.5, 0.75, 1], [0.35, 0.6, 2], [1.75, 0.95, 3], [3.3, 0.0, 4], [2.1, -0.95, 4], [-1.55, -0.3, 2], [-2.3, -0.95, 7]];

  function sperre() {
    var tag = KALENDER.tag(), n = NACHT.termin(tag), z = ZUCHT.zustand();
    if (n && n.zugesagt) return 'Heute Abend ist doch die Nachtwanderung! Im Heu übernachten könnt ihr ein andermal.';
    if (z.phase === 'traechtig' && z.geburtsTag === tag) return 'Heute Nacht kommt das Fohlen! Da wollt ihr beide unten bei der Box sein.';
    return null;
  }
  function kamera(pos, blick, fern) {
    var s = window.innerWidth / window.innerHeight, w = s < 1.2 ? Math.min(fern || 1.5, 1.35 / s) : 1; A.kam = [pos, blick, fern]; A.schirmMass = s;
    C.setzeKamera({ pos: new THREE.Vector3(blick[0] + (pos[0] - blick[0]) * w, Y + blick[1] + (pos[1] - blick[1]) * w, blick[2] + (pos[2] - blick[2]) * w), blick: new THREE.Vector3(blick[0], Y + blick[1], blick[2]) }, !!A.gestellt); A.gestellt = true;
  }
  function stelle(x, z, kurs, p, y) { S.x = x; S.z = z; S.kurs = kurs; A.pose = p; A.y = y || 0; A.neu = true; }
  function lotte(x, z, kurs, p, y) { var L = A.fest.lotte; L.x = x; L.z = z; L.kurs = kurs; L.pose = p; L.y = Y + (y || 0); L.neu = true; }
  function spaeter(sek, tun) { A.dann.push([A.t + sek, tun]); }
  function sage(text, sek) { FAMILIE.sage('lotte', text, sek || 4); }
  function knoepfe(l) { C.zeigeWerkzeug(l); }

  function starte() {
    var M0 = C.maedchen[0]; if (GASSI.mit()) GASSI.laufHeim();
    A = { t: 0, dann: [], woher: [S.x, S.z, S.kurs], echt: M0.figur.wurzel.visible, stunde: Math.max(d.stunde, 20.2), pose: 'steh', y: 0, voll: {}, licht: 1, teil: 'nest', schuettel: 0 };
    A.fest = { ohneDazu: true, lotte: { x: BETTEN[3], z: -0.75, kurs: Math.PI, y: Y } };
    S.tempo = 0; S.figur.gehe(0, 0); REDEN.ende(); C.setzeModus('tisch', API); document.body.classList.add('am-tisch'); C.haltFinger(true); FAMILIE.halteFest(A.fest); KERN.klang('gut');
    // 1: das Nest bauen
    stelle(BETTEN[4], -0.95, Math.PI, KNIET); lotte(BETTEN[3], -0.95, Math.PI, KNIET);
    kamera([2.9, 1.75, 1.1], [0.0, 0.45, -2.0]); sage('Zuerst bauen wir uns ein richtig weiches Nest!'); nestKnopf();
  }
  function nestKnopf() { knoepfe([{ bild: '🌾', text: 'Heu aufschütteln', klasse: 'los', tun: schuettle }]); }
  function schuettle() {
    if (A.teil !== 'nest') return; A.schuettel++; wirbel(BETTEN[4], Y + 0.35, -2.1, 14, 0.8); wirbel(BETTEN[3], Y + 0.35, -2.1, 10, 0.8); SOUND.spiel(A.schuettel % 2 ? 'gabel1' : 'gabel2', 0.6); KERN.ton(420 + A.schuettel * 60, 0.09, 'triangle', 0.08);
    if (A.schuettel === 3) sage('Noch ein bisschen! Hihi, das kitzelt.', 2.5);
    if (A.schuettel >= 5) {
      A.teil = 'sack'; sage('Weich wie eine Wolke! Welchen Schlafsack möchtest du?');
      knoepfe(SAECKE.map(function (q, i) { return { bild: q[0], text: q[1], tun: function () { merk().farbe = i; farbeMein(q[2]); KERN.ton(660, 0.1, 'triangle', 0.1); knoepfe([{ bild: '✅', text: 'Den nehme ich', klasse: 'los', tun: horchAn }].concat(SAECKE.map(function (r, n) { return { bild: r[0], text: r[1], klasse: n === i ? 'aktiv' : '', tun: function () { merk().farbe = n; farbeMein(r[2]); KERN.ton(660, 0.1, 'triangle', 0.1); } }; }))); } }; }));
    }
  }
  // 2: Was war das für ein Geräusch?
  function horchAn() {
    A.teil = 'horch'; A.stunde = Math.max(d.stunde, 21.0); knoepfe(null); A.runde = 0; A.liste = TOENE.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4);
    stelle(BETTEN[4], BETT_Z - 0.45, 0, SITZ, 0.27); lotte(BETTEN[3], BETT_Z - 0.45, 0, SITZ, 0.27);
    kamera([0.35, 1.25, 1.35], [0.05, 0.62, -2.6]); sage(FERIEN.imHeu()[0] || FERIEN.imHeu()[1] ? 'Psst, die anderen schlafen schon! Hörst du das? Wer war das?' : 'Jetzt ganz still! Nachts hört man hier oben alles. Wer ist das?', 3.4);
    spaeter(3.2, frage);
  }
  function spiele() { var g = A.liste[A.runde]; if (g) SOUND.spiel(g[0], g[1]); A.ohr = A.t + 1.6; A.fest.lotte.pose = LAUSCHT; A.pose = LAUSCHT; A.fest.lotte.neu = false; }
  function frage() {
    var g = A.liste[A.runde], andere = TOENE.filter(function (q) { return q !== g; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2), wahl = andere.concat([g]).sort(function () { return Math.random() - 0.5; });
    A.frage = true; spiele();
    knoepfe(wahl.map(function (q) { return { bild: q[2], text: q[3], tun: function () { antworte(q === g, q); } }; }).concat([{ bild: '👂', text: 'Nochmal hören', klasse: 'aktiv', tun: spiele }]));
  }
  function antworte(richtig, q) {
    if (!A.frage) return;
    if (!richtig) { sage('Hm, ich glaube nicht. Hör noch einmal hin!', 2.4); KERN.ton(260, 0.12, 'triangle', 0.08); spaeter(1.4, function () { if (A.frage) spiele(); }); return; }
    A.frage = false; knoepfe(null); KERN.klang('gut'); sage(q[4], 4); A.fest.lotte.pose = A.pose = SITZ; A.runde++;
    spaeter(4.2, A.runde < 4 ? frage : function () { sage('Wir haben alles erraten! Komm, wir legen uns hin.', 3); spaeter(3, sterneAn); });
  }
  // 3: Sterne schauen durch das Dachfenster
  function sterneAn() {
    A.teil = 'sterne'; A.stunde = Math.max(d.stunde, 21.8); A.licht = 0; legen(true);
    var nass = d.wetter === 'regen' || d.wetter === 'gewitter';
    himmel(nass); kamera([0.35, 0.55, -3.0], [0.1, 2.12, 2.1], 1.0);
    if (nass) { sage('Hörst du, wie der Regen aufs Dach trommelt? Das ist das gemütlichste Geräusch der Welt.', 5); spaeter(6, function () { knoepfe([{ bild: '😴', text: 'Die Augen zumachen', klasse: 'los', tun: schluss }]); }); return; }
    sage('Oh, schau mal durch das Dachfenster! So viele Sterne. Da ist ein Bild versteckt. Verbinde die hellen Sterne!', 5); A.stern = 1;
    knoepfe([{ bild: '✨', text: 'Nächster Stern', tun: naechsterStern }]);
  }
  function legen(an) { A.voll[3] = A.voll[4] = an; stelle(BETTEN[4], BETT_Z + 0.72, 0, LIEG, 0.27); lotte(BETTEN[3], BETT_Z + 0.72, 0, LIEG, 0.27); }
  function himmel(nass) {
    var c = document.createElement('canvas'), g, i, w = FORMEN.zufall(33); c.width = 1024; c.height = 768; g = c.getContext('2d');
    var v = g.createLinearGradient(0, 0, 0, 768); v.addColorStop(0, nass ? '#1d2430' : '#070d26'); v.addColorStop(1, nass ? '#2a323e' : '#1b2a55'); g.fillStyle = v; g.fillRect(0, 0, 1024, 768);
    if (!nass) {
      for (i = 0; i < 90; i++) { var q = w(), mx = q * 1024, my = 640 - q * 520 + (w() - 0.5) * 130, r = 40 + w() * 70, m = g.createRadialGradient(mx, my, 0, mx, my, r); m.addColorStop(0, 'rgba(190,200,255,0.07)'); m.addColorStop(1, 'rgba(190,200,255,0)'); g.fillStyle = m; g.fillRect(mx - r, my - r, 2 * r, 2 * r); }
      for (i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (w() > 0.8 ? '255,226,190,' : '225,235,255,') + (0.25 + w() * 0.6) + ')'; var s = w() > 0.94 ? 1.9 : 0.6 + w() * 0.7; g.beginPath(); g.arc(w() * 1024, w() * 768, s, 0, 7); g.fill(); }
    } else for (i = 0; i < 70; i++) { var x = w() * 1024, y = w() * 768, rr = 60 + w() * 110, o = g.createRadialGradient(x, y, 0, x, y, rr); o.addColorStop(0, 'rgba(90,100,118,0.25)'); o.addColorStop(1, 'rgba(90,100,118,0)'); g.fillStyle = o; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    A.himmel = new THREE.Group(); A.himmel.position.set(-0.45, Y + 5.45, 13.2); A.himmel.lookAt(0.35, Y + 0.55, -3.0);
    A.himmel.add(new THREE.Mesh(new THREE.PlaneGeometry(27, 20), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })));
    A.punkte = nass ? [] : STERNE.map(function (q) { var m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false, toneMapped: false })); m.position.set(q[0], q[1], 0.1); A.himmel.add(m); return m; });
    C.szene.add(A.himmel);
  }
  function linie(a, b) { var l = Math.hypot(a[0] - b[0], a[1] - b[1]), m = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.035), new THREE.MeshBasicMaterial({ color: 0xbcd4ff, fog: false, toneMapped: false })); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.06); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); A.himmel.add(m); }
  function naechsterStern() {
    if (A.teil !== 'sterne' || !A.stern) return; var n = A.stern, q = STERNE[n]; linie(STERNE[q[2]], q); KERN.ton([392, 440, 494, 523, 587, 659, 698, 784, 880][n], 0.35, 'sine', 0.12); A.stern++;
    if (A.stern >= STERNE.length) {
      A.stern = 0; knoepfe(null); KERN.klang('gut'); sage('Ein Pferd! Das ist bestimmt das Sternenpferd. Es galoppiert jede Nacht über unseren Stall.', 5);
      spaeter(5, function () {
        A.schnuppe = 0.001; KERN.ton(1200, 0.5, 'sine', 0.08); sage('Eine Sternschnuppe! Schnell, wünsch dir was! Aber nicht verraten.', 5);
        spaeter(1.6, function () { knoepfe([{ bild: '🌠', text: 'Ich wünsche mir etwas', klasse: 'los', tun: function () { knoepfe(null); KERN.klang('gut'); sage('Ich habe mir auch etwas gewünscht. Gute Nacht, du.', 3); spaeter(2.8, schluss); } }]); });
      });
    }
  }
  // 4: Licht aus
  function schluss() {
    if (A.teil === 'schluss') return; A.teil = 'schluss'; knoepfe(null); A.stunde = Math.max(d.stunde, 22.3); himmelWeg(); A.licht = 0; kamera([1.7, 1.75, -1.3], [-0.35, 0.3, -3.0]);
    SOUND.spiel('brummeln', 0.4, 1, 1.0); spaeter(1.4, function () { sage('Chrrr … püüüh …', 3); }); spaeter(4.6, nacht);
  }
  function himmelWeg() { if (!A.himmel) return; C.szene.remove(A.himmel); A.himmel.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); A.himmel = null; }
  function nacht() {
    var H = merk(); H.mal++; H.tag = KALENDER.tag(); d.muenzen += LOHN; STAND.tagebuch('heuhotel'); TERMINE.erlebt('heuhotel'); PERSONEN.freund('lotte', 2); aufraeumen(); HOFTAG.schlafe('heu');
  }
  // Am Morgen liegt man noch oben im Heu (gerufen aus js/hoftag.js)
  function wache() { steige(true); S.x = 2.1; S.z = -1.1; S.kurs = 0; }
  function aufraeumen() {
    if (!A) return; himmelWeg(); S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true); C.maedchen[0].figur.wurzel.visible = A.echt; S.x = A.woher[0]; S.z = A.woher[1]; S.kurs = A.woher[2]; grenze(S);
    document.body.classList.remove('am-tisch'); C.zeigeWerkzeug(null); C.setzeKamera(null, true); C.haltFinger(false); FAMILIE.halteFest(null); A = null;
  }
  function abbruch() { if (!A) return; aufraeumen(); C.setzeModus('frei'); }
  function nachtSchritt(dt) {
    A.t += dt; d.stunde = d.stunde < A.stunde ? Math.min(A.stunde, d.stunde + dt * 0.25) : Math.min(d.stunde, A.stunde + 0.05); C.maedchen[0].figur.wurzel.visible = false;
    if (Math.abs(window.innerWidth / window.innerHeight - A.schirmMass) > 0.02) kamera(A.kam[0], A.kam[1], A.kam[2]);
    for (var i = A.dann.length - 1; i >= 0; i--) if (A && A.t >= A.dann[i][0]) { var t = A.dann.splice(i, 1)[0][1]; t(); if (!A) return; }
    if (A.ohr && A.t > A.ohr) { A.ohr = 0; A.pose = A.fest.lotte.pose = SITZ; }
    if (A.himmel && A.punkte.length) A.punkte.forEach(function (m, n) { m.scale.setScalar(n === A.stern ? 1.5 + Math.sin(A.t * 6) * 0.5 : n === 0 || !A.stern || n < A.stern ? 1.15 : 0.6); m.material.color.setHex(n === A.stern ? 0xffe27a : 0xfff6d8); });
    if (A.schnuppe && A.himmel) {
      if (!A.schweif) { A.schweif = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false, transparent: true })); A.schweif.rotation.z = -0.4; A.himmel.add(A.schweif); }
      A.schnuppe += dt * 0.6; A.schweif.position.set(-4.5 + A.schnuppe * 9, 3.2 - A.schnuppe * 3.8, 0.12); A.schweif.material.opacity = Math.max(0, Math.sin(Math.min(1, A.schnuppe) * Math.PI));
    }
    var f = S.figur; f.setzePose(A.pose, A.neu); A.neu = false; f.bewege(dt); f.wurzel.position.set(S.x, Y + A.y, S.z); f.wurzel.rotation.y = S.kurs;
  }
  function tipp(e) {
    if (!A) return; if (A.teil === 'nest') return schuettle(); if (A.teil !== 'sterne' || !A.stern) return;
    var v = A.punkte[A.stern].getWorldPosition(new THREE.Vector3()).project(C.kamera()), x = (v.x + 1) / 2 * window.innerWidth, y = (1 - v.y) / 2 * window.innerHeight;
    if (Math.hypot(e.clientX - x, e.clientY - y) < Math.max(60, window.innerHeight * 0.1)) naechsterStern();
  }

  // ================= Jedes Bild =================
  function schritt(dt) {
    uhr += dt; if (steigt) kletterSchritt(dt); else if (sprung) sprungSchritt(dt); if (A) nachtSchritt(dt); halmeSchritt(dt);
    // wer woanders hingestellt wird (Bett, Ausritt …), ist nicht mehr oben
    if (oben && !steigt && (S.x < -12.2 || S.x > 8.2 || Math.abs(S.z) > 5 || S.reitet)) steige(false);
  }
  // Knöpfe: unten an der Leiter, und alles, was man oben tun kann
  function aktionen(vor) {
    if (steigt || sprung || A) return;
    if (!oben) { if (!S.reitet && !S.fuehrt && !S.traegt && !HOFLEBEN.fuehrtFohlen()) vor(6.92, -0.6, 1.25, '🪜 Auf den Heuboden klettern', function () { klettere(true); }, null, 0.6); return; }
    vor(LEITER[0], LEITER[1], 2.0, '🪜 Wieder hinunterklettern', function () { klettere(false); });
    vor(HAUFEN[0], HAUFEN[1], 4.4, '🤸 Ins Heu springen!', springe); vor(LUKE[0] + 0.6, LUKE[1] - 0.6, 1.9, '👀 Aus der Luke schauen', schauRaus);
    vor(-1.88, 3.0, 1.7, null, null, 'Eine Bank aus Heuballen. Der Teddy sitzt hier und passt auf.');
    if (d.stunde >= AB && d.stunde < BIS) { var s = sperre(); vor(BETTEN[4], -1.2, 2.6, s ? null : '🌾 Mit Lotte im Heu übernachten', s ? null : starte, s || undefined); }
    else vor(BETTEN[4], -1.2, 2.2, null, null, 'Die Schlafsäcke liegen schon bereit. Ab halb acht am Abend könnt ihr hier oben übernachten.');
  }
  function hinweis() {
    if (!A || FAMILIE.spricht()) return '';
    return { nest: 'Schüttelt das Heu auf, bis es schön weich ist.', sack: 'Suche dir einen Schlafsack aus.', horch: A.frage ? 'Wer macht dieses Geräusch?' : '', sterne: A.stern ? 'Tippe den hellsten Stern an oder drücke auf „Nächster Stern“.' : '' }[A.teil] || '';
  }
  // Schlafen die Ferienkinder an diesem Tag hier oben? (am zweiten Besuchstag)
  function kinderNacht(tag) { return FERIEN.besuchsTag(tag) === 2; }

  var API = {
    baue: baue, schritt: schritt, steige: steige, oben: function () { return oben || !!steigt; }, istOben: function () { return oben; }, hoehe: hoehe, grenze: grenze, pose: pose, sicht: sicht, lampe: lampe, luke: function () { return !!luke; }, aktionen: aktionen, wache: wache,
    tipp: tipp, zeiger: function () {}, hinweis: hinweis, abbruch: abbruch, offen: function () { return !!A; }, fest: function () { return steigt || sprung; }, kinderNacht: kinderNacht,
    LIEG: LIEG, Y: Y, BETTEN: BETTEN, BETT_Z: BETT_Z, LEITER: LEITER, LOHN: LOHN,
    test: { starte: starte, A: function () { return A; }, springe: springe, klettere: klettere, schauRaus: schauRaus, horch: horchAn, sterne: sterneAn, schluss: schluss, stern: naechsterStern, schuettle: schuettle }
  };
  TERMINE.neu({ id: 'heuhotel', bild: '🌾', name: 'Im Heuhotel übernachten', text: 'Mit Lotte im Heu übernachten', ort: 'Heuboden über dem großen Stall', hof: [6.9, -0.5],
    weg: 'Im großen Stall steht am rechten Ende der Stallgasse eine Leiter.', start: 'Klettere die Leiter hinauf, geh zu den Schlafsäcken und drücke „🌾 Mit Lotte im Heu übernachten“.',
    geht: function (tag) { return { uhr: 19.5, bis: 23.3, fertig: merk().tag === tag }; }, waehle: function (tag) { ['nacht', 'party', 'zelt'].forEach(function (id) { TERMINE.streiche(id, tag); }); } });
  return API;
})();
