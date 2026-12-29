// ============================================================
//  LAND  -  die große Landschaft rund um den Pferdehof
//  Ein einziges Land für alle Welten: Der Hof (js/hof.js) zeigt es
//  rund um den Hofplatz, der Ausritt (js/ausritt.js) lässt einen
//  überall darin herumreiten. So gibt es keinen Bruch: Was man vom
//  Hof aus sieht, ist genau das, wo man hinreiten kann.
//
//  Koordinaten wie im Ausritt: Meter, x nach Osten, z nach Süden.
//  Der Pferdehof liegt im Norden des Ausritts (Hof-Koordinate z =
//  Land-Koordinate z + DZ). In der Mitte liegt das "Ausrittquadrat"
//  Q, das der Ausritt selbst mit allen Einzelheiten baut.
//
//  Es gibt: einen großen Fluss, Bäche, einen See, die Landstraße
//  und weitere Straßen mit Kreuzungen, viele Feldwege, bunte
//  Felder, Wälder, Hügel, drei Dörfer mit Straßen und vier
//  Bauernhöfe. Alles ist aus einfachen Formen zusammengeklebt,
//  damit die Grafikkarte wenig zu tun hat.
// ============================================================
var LAND = (function () {
  'use strict';
  var DZ = 177;                                                    // Hof-z = Land-z + DZ
  var Q = { x0: -320, x1: 320, z0: -150, z1: 490 };                // das Ausrittquadrat (baut js/ausritt.js)
  var HOFR = { x0: -130, x1: 100, z0: -230, z1: -126 };            // der Hofplatz (baut js/hof.js)
  var HOFSPERRE = { x0: -118, x1: 100, z0: -204, z1: -126 };       // dort steht der Hof mit Zaun: hinein und hinaus geht es nur durch die Tore
  // Seit 11.12.2026 steht rund um den Hof ein Zaun (Kristian: „im Moment ist der Hof teilweise komplett offen, was wenig Sinn ergibt“).
  // Offene Tore: das Südtor (x = 0), die Tore zu Rennbahn und Geländestrecke im Süden, die Zufahrt im Norden (x = 20,7)
  // und je ein Wiesentor im Westen und Osten. z in Land-Metern, halb = halbe Breite der Lücke. Den Zaun selbst baut js/hof.js.
  var HOFTORE = { west: { z: 28.5 - DZ, halb: 2.6 }, ost: { z: 20.5 - DZ, halb: 2.6 },
    zufahrt: { x0: 18.3, x1: 31.6 } };                            // im Norden zur Landstraße: so breit, dass auch Geländewagen und Anhänger durchpassen
  var B = { x0: -1000, x1: 1000, z0: -1000, z1: 1100 };            // so weit reicht das Land
  // das Gestüt Sonnenwiese (dort hin fährt man mit dem Pferdeanhänger, js/fahrt.js): Rechteck und Torbogen
  var GESTUET = { name: 'Gestüt Sonnenwiese', x0: 708, x1: 818, z0: 224, z1: 316, tor: [760, 236] };
  var ZELLE = 10;                                                  // Gitter des Bodens in Metern

  // ---------- Wasser ----------
  // [Name, Punkte, Breite, Uferbreite außen, Ufer innen]
  var WASSERLAEUFE = [
    ['Silberach', [[-140, -1060], [-170, -820], [-135, -600], [-160, -420], [-150, -300], [-170, -236], [-215, -186], [-300, -172], [-362, -132], [-388, -30], [-380, 80], [-372, 192], [-398, 300], [-455, 430], [-500, 600], [-545, 800], [-562, 1000], [-590, 1160]], 22, 22, 10],
    // der Bach aus dem Ausritt fließt hier weiter, bis er in die Silberach mündet
    ['Wiesenbach', [[-185, 150], [-240, 172], [-330, 186], [-372, 192]], 17, 9.5, 2.5],
    ['Erlenbach', [[930, -1040], [800, -800], [640, -650], [470, -566], [300, -522], [120, -470], [-40, -446], [-155, -428]], 6, 10, 2.5],
    ['Koppelbach', [[-92, -400], [-70, -320], [-82, -262], [-75, -226], [-74, -200]], 4, 8, 2],
    // … und hinter der Koppel fließt er weiter nach Westen in die Silberach (vorher hörte er am Koppelzaun einfach auf)
    ['Koppelabfluss', [[-128, -164], [-150, -167], [-182, -175], [-212, -186]], 4, 8, 2],
    ['Lindenbach', [[1060, 840], [830, 640], [700, 420], [600, 250], [520, 60], [462, -60]], 5, 9, 2.5],
    ['Seeabfluss', [[432, -152], [400, -260], [360, -380], [300, -522]], 4.5, 9, 2.5]
  ];
  var SEE = { x: 440, z: -108, rx: 62, rz: 46, name: 'Lindensee' };

  // ---------- Straßen und Wege ----------
  // [Name, Punkte, Breite, Art] Art: 'strasse' (mit Strichen), 'dorf' (Dorfstraße), 'weg' (Feldweg)
  var STRASSEN = [
    ['Landstraße', [[-1060, -205], [-800, -216], [-600, -209], [-380, -211], [-200, -210.5], [0, -210.5], [200, -210.5], [420, -214], [700, -207], [860, -220], [1060, -212]], 8, 'strasse'],
    ['Lindenauer Straße', [[172, -210.5], [166, -262], [150, -330], [158, -420], [196, -520], [262, -640], [380, -756], [520, -826], [600, -860]], 7.5, 'strasse'],
    ['Westweg', [[-600, -209], [-592, -70], [-572, 60], [-560, 138]], 7, 'strasse'],
    ['Südstraße West', [[-330, 112], [-420, 118], [-520, 132], [-610, 180], [-664, 300], [-640, 420], [-604, 560], [-642, 800], [-700, 1060]], 7.5, 'strasse'],
    ['Südstraße Ost', [[330, 110], [430, 104], [560, 90], [700, 100], [850, 80], [1060, 70]], 7.5, 'strasse'],
    ['Oststraße', [[700, -207], [690, -60], [700, 100], [690, 260], [662, 450], [644, 600], [630, 800], [600, 1060]], 7, 'strasse'],
    ['Gestütsweg', [[697, 150], [718, 158], [740, 172], [755, 194], [760, 218], [760, 240]], 6.6, 'strasse'],
    // Dorfstraßen
    ['Kirchgasse', [[160, -282], [110, -290], [66, -300], [36, -318]], 5.5, 'dorf'],
    ['Mühlbacher Gasse', [[-650, 330], [-720, 340], [-780, 330]], 5.5, 'dorf'],
    ['Eichfelder Ring', [[644, 600], [590, 610], [560, 650], [590, 690], [636, 680]], 5.5, 'dorf'],
    // Feldwege
    ['Weg', [[-300, -210.5], [-312, -320], [-282, -450], [-330, -600], [-360, -626]], 3, 'weg'],
    ['Weg', [[420, -214], [428, -320], [482, -386], [500, -410]], 3, 'weg'],
    ['Weg', [[-592, -70], [-720, -84], [-860, -60], [-960, -90]], 3, 'weg'],
    ['Weg', [[560, 90], [568, 300], [522, 420], [480, 560], [470, 590]], 3, 'weg'],
    ['Weg', [[-520, 132], [-700, 250], [-862, 262]], 3, 'weg'],
    ['Weg', [[-200, -210.5], [-232, -330], [-212, -480], [-246, -560], [-230, -700], [-300, -860]], 3, 'weg'],
    ['Weg', [[690, -60], [820, -92], [900, -96]], 3, 'weg'],
    ['Weg', [[-604, 560], [-760, 600], [-900, 640]], 3, 'weg'],
    ['Weg', [[60, -210.5], [70, -330], [40, -420], [70, -470], [30, -560]], 3, 'weg'],
    ['Weg', [[300, -211], [330, -330], [300, -460]], 3, 'weg'],
    ['Weg', [[-420, 118], [-450, 300], [-560, 420]], 3, 'weg'],
    ['Weg', [[430, 104], [400, 300], [420, 480], [380, 640], [250, 700], [100, 640]], 3, 'weg'],
    ['Weg', [[-640, 420], [-585, 432], [-460, 560], [-380, 700], [-200, 760], [0, 700]], 3, 'weg'],
    ['Weg', [[850, 80], [900, 300], [880, 520]], 3, 'weg'],
    ['Weg', [[-800, -216], [-830, -400], [-760, -560]], 3, 'weg']
  ];

  // Der Weg zum Fährhafen und der Holzkai dort (js/hafen.js). y = Höhe der Bretter. Der Weg kommt ganz hinten in die Liste,
  // damit sich an den anderen Straßen und an den Bäumen nichts verschiebt.
  // Fuß- und Radwege: Neben jeder großen Straße läuft auf EINER Seite ein eigener Weg für alle ohne Auto (zu Fuß, mit dem Rad, zu Pferd).
  // Seite: 1 = links, -1 = rechts, wenn man in Richtung der Punkte oben schaut. vorn = so viele Meter fängt er früher an
  // (dann führt er noch über die Straße hinüber, von der sie abzweigt). Gerechnet wird in radwegeBauen, gemalt in baue.
  var RADWEGE = { 'Landstraße': { seite: 1 }, 'Lindenauer Straße': { seite: -1 }, 'Westweg': { seite: 1, vorn: 7 }, 'Südstraße West': { seite: -1 },
    'Südstraße Ost': { seite: 1 }, 'Oststraße': { seite: 1, vorn: 7 }, 'Gestütsweg': { seite: 1 } };
  var RAD_BREIT = 2.6;
  // Zebrastreifen: am Hof (von der Zufahrt hinüber) und überall, wo ein Radweg eine andere große Straße kreuzt (rechnet radwegeBauen dazu)
  var ZEBRA_HOF = [20.7, -210.5];
  var HAFENWEG = ['Fährweg', [[-436, 252], [-426, 250], [-416, 246.5], [-407, 246]], 3, 'forst'];
  var KAI = { x: -400, z: 246, rx: 1, rz: 0, lang: 19, breit: 20, y: 0.62, art: 'kai' };
  function amHafen(x, z) { return x > -438 && x < -374 && z > 231 && z < 262; }

  // ---------- Dörfer, Bauernhöfe, Wälder ----------
  // Dorf: Mitte, Radius, Straßen, an denen Häuser stehen (Namen aus STRASSEN), Kirche
  var DOERFER = [
    { name: 'Lindenau', altstadt: true, x: 140, z: -300, r: 95, strassen: ['Lindenauer Straße', 'Kirchgasse'], kirche: [104, -318, 0.15], platz: [150, -296] },
    { name: 'Mühlbach', x: -650, z: 320, r: 95, strassen: ['Südstraße West', 'Mühlbacher Gasse'], kirche: [-700, 352, -0.1], platz: [-660, 334] },
    { name: 'Eichfelde', x: 620, z: 640, r: 85, strassen: ['Oststraße', 'Eichfelder Ring'], kirche: null, platz: [610, 640] }
  ];
  var HOEFE = [
    { name: 'Hof Brinkmann', x: -372, z: -640, dreh: 0.3 },
    { name: 'Hof Lindner', x: 512, z: -428, dreh: -0.4 },
    { name: 'Sonnenhof', x: 470, z: 610, dreh: 1.2 },
    { name: 'Hof am Weiher', x: -876, z: 276, dreh: 0.8 },
    { name: 'Hof Wiesengrund', x: 920, z: -97, dreh: 1.5 }
  ];
  // Jeder Bauernhof liegt am Ende eines Feldwegs. Damit der Weg nicht durch den Stall oder über die Weide führt,
  // wird der Hof genau dahinter gesetzt: Der Weg kommt zwischen Wohnhaus und Scheune auf dem Hofplatz an.
  HOEFE.forEach(function (H) {
    var best = null, m = 80;
    STRASSEN.forEach(function (S) {
      if (S[3] !== 'weg') return;
      [[S[1][S[1].length - 1], S[1][S[1].length - 2]], [S[1][0], S[1][1]]].forEach(function (e) { var d = Math.hypot(e[0][0] - H.x, e[0][1] - H.z); if (d < m) { m = d; best = e; } });
    });
    if (!best) return;
    var dx = best[0][0] - best[1][0], dz = best[0][1] - best[1][1], l = Math.hypot(dx, dz) || 1;
    H.dreh = Math.atan2(dx / l, dz / l); H.x = best[0][0] + dx / l * 20; H.z = best[0][1] + dz / l * 20; H.einfahrt = best[0];
  });
  // Wälder als Ellipsen: Mitte, Halbachsen, Dichte
  var WAELDER = [
    [-20, -610, 270, 130, 1], [-700, -660, 250, 230, 1], [770, -620, 210, 170, 1], [-860, -10, 150, 280, 0.9],
    [-800, 720, 210, 300, 1], [20, 820, 420, 210, 1], [910, 400, 110, 260, 0.9], [-470, -880, 160, 120, 0.9],
    [300, -900, 260, 110, 0.9], [-420, 960, 170, 140, 0.8], [500, 900, 130, 140, 0.8]
  ];
  // Kuppen: große Hügel weit weg
  var KUPPEN = [[636, -44, 12, 55],             // der Hügel mit dem Aussichtsturm im Tiefen Wald (js/tiefwald.js)
    [-470, -700, 30, 260], [620, -780, 26, 240], [-780, 470, 22, 220], [300, 860, 28, 260], [870, 240, 18, 200], [-880, -320, 20, 200], [-100, 980, 24, 230]];
  var FRUCHT = [[0xf0d848, 'Raps'], [0xe2c570, 'Weizen'], [0xd9c27a, 'Gerste'], [0x6f9e3f, 'Mais'], [0x9a744a, 'Acker'], [0x86b552, 'Kartoffeln'], [0x9fd36a, 'Wiese'], [0xa7cf62, 'Klee'], [0xdcb33a, 'Sonnenblumen'], [0x8fd060, 'Weide']];

  // ---------- kleine Werkzeuge ----------
  function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function rechteckAbstand(R, x, z) { var dx = Math.max(R.x0 - x, 0, x - R.x1), dz = Math.max(R.z0 - z, 0, z - R.z1); return Math.hypot(dx, dz); }
  function innen(R, x, z) { return x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1; }
  function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  var zf = 4242;
  function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }

  // Eine Linie (Weg, Fluss) wird mit einer weichen Kurve durch die Punkte geglättet
  function linie(punkte) {
    var n = punkte.length, p = [], i, k;
    function pt(j) { return punkte[Math.max(0, Math.min(n - 1, j))]; }
    for (i = 0; i < n - 1; i++) {
      var a = pt(i - 1), b = pt(i), c = pt(i + 1), e = pt(i + 2), m = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
      for (k = 0; k < m; k++) {
        var t = k / m, t2 = t * t, t3 = t2 * t;
        p.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + e[0]) * t3),
          0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + e[1]) * t3)]);
      }
    }
    p.push(punkte[n - 1].slice());
    return linieAus(p);
  }
  // eine Linie aus fertigen Punkten, mit schneller Suche nach dem Abstand
  function linieAus(p) {
    var kisten = [], i, k;
    for (i = 0; i < p.length - 1; i += 8) {
      var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (k = i; k <= Math.min(p.length - 1, i + 8); k++) { x0 = Math.min(x0, p[k][0]); x1 = Math.max(x1, p[k][0]); z0 = Math.min(z0, p[k][1]); z1 = Math.max(z1, p[k][1]); }
      kisten.push([x0, z0, x1, z1, i]);
    }
    var L = { p: p, nr: 0, t: 0 };
    L.abstand = function (x, z, bis) {
      var m = bis || 60, m2 = m * m;
      for (var q = 0; q < kisten.length; q++) {
        var K = kisten[q];
        if (x < K[0] - m || x > K[2] + m || z < K[1] - m || z > K[3] + m) continue;
        for (var j = K[4]; j < Math.min(p.length - 1, K[4] + 8); j++) {
          var a = p[j], b = p[j + 1], dx = b[0] - a[0], dz = b[1] - a[1];
          var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
          var ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, e2 = ex * ex + ez * ez;
          if (e2 < m2) { m2 = e2; m = Math.sqrt(e2); L.nr = j; L.t = t; }
        }
      }
      return m;
    };
    return L;
  }

  // ---------- Vorbereiten (Linien, Wasserstand, Brücken): einmal, ohne Grafik ----------
  var fertig = false, wasser = [], strassen = [], bruecken = [], radwege = [], zebras = [];
  function vorbereiten() {
    if (fertig) return;
    fertig = true;
    WASSERLAEUFE.forEach(function (w) { var L = linie(w[1]); L.name = w[0]; L.breit = w[2]; L.aussen = w[3]; L.innen = w[4]; wasser.push(L); });
    var alle = typeof TIEFWALD !== 'undefined' ? STRASSEN.concat(TIEFWALD.WEGE) : STRASSEN;
    alle = alle.concat([HAFENWEG]);          // dazu die Forst- und Waldwege im Tiefen Wald
    alle.forEach(function (s) { var L = linie(s[1]); L.name = s[0]; L.breit = s[2]; L.art = s[3]; strassen.push(L); });
    strassenProfile();
    // Wasserstand an jedem Punkt: etwas unter dem Boden daneben, weich entlang des Laufs
    wasser.forEach(function (L) {
      var roh = L.p.map(function (q) { return grundRoh(q[0], q[1]) - 0.85; }), lv = [];
      for (var i = 0; i < roh.length; i++) { var s = 0, n = 0; for (var k = -6; k <= 6; k++) { var j = i + k; if (j >= 0 && j < roh.length) { s += roh[j]; n++; } } lv.push(s / n); }
      // der Koppelbach fließt in den Hof hinein: dort liegt sein Wasser so hoch wie der Bach auf der Koppel (js/hof.js)
      if (L.name === 'Koppelbach' || L.name === 'Koppelabfluss') lv = lv.map(function (v, i) { var t = glatt(70, 0, rechteckAbstand(HOFR, L.p[i][0], L.p[i][1])); return v * (1 - t) + (0.534) * t; });
      L.stand = lv;
    });
    SEE.stand = grundRoh(SEE.x, SEE.z) - 0.85;
    // Brücken: wo eine Straße oder ein Weg über Wasser führt
    strassen.forEach(function (S) {
      wasser.forEach(function (W) {
        var drin = false, best = 1e9, bi = -1;
        for (var i = 0; i < S.p.length; i++) {
          var q = S.p[i], d = W.abstand(q[0], q[1], W.breit);
          if (d < W.breit / 2 + 1.5) { drin = true; if (d < best) { best = d; bi = i; } }
          else if (drin) { neueBruecke(S, W, bi); drin = false; best = 1e9; }
        }
        if (drin) neueBruecke(S, W, bi);
      });
    });
    // Rampen: Vor und hinter jeder Brücke steigt die Straße sanft bis auf die Höhe der Brücke an (kein Absatz mehr)
    bruecken.forEach(function (b) {
      var S = b.S;
      for (var i = 0; i < S.p.length; i++) {
        var q = S.p[i], dx = q[0] - b.x, dz = q[1] - b.z, l = Math.abs(dx * b.rx + dz * b.rz), quer = Math.abs(-dx * b.rz + dz * b.rx);
        if (quer > b.breit || l > b.lang / 2 + 30) continue;
        var y = b.y - 0.06 - Math.max(0, l - b.lang / 2) * 0.04;
        if (q.rampe === undefined || y > q.rampe) q.rampe = y;
        if (y > S.prof[i]) S.prof[i] = y;
      }
    });
    radwegeBauen();
    reihe = strassen.slice().sort(function (a, b) { return (RANG[b.art] - RANG[a.art]) || ((b.muendet ? 1 : 0) - (a.muendet ? 1 : 0)); });
    profFertig = true;
  }
  // ---------- Fuß- und Radwege neben den Straßen ----------
  // So weit liegt die Mitte des Wegs neben dem Straßenrand: draußen mit einem Grasstreifen dazwischen, im Dorf dicht an der Straße (dort sind Vorgärten)
  function radVersatz(S, x, z) {
    var t = 0;
    DOERFER.forEach(function (D) { if (!D.altstadt) t = Math.max(t, glatt(D.r + 30, D.r + 6, Math.hypot(x - D.x, z - D.z))); });
    return S.breit / 2 + 3.0 - 0.85 * t;
  }
  function radwegeBauen() {
    strassen.forEach(function (S) {
      var W = RADWEGE[S.name]; if (!W) return;
      var stuecke = [[]], n = S.p.length;
      // In der Altstadt von Lindenau gibt es keinen eigenen Weg: Dort gehen und reiten alle übers Pflaster. Also hört er davor auf und fängt dahinter neu an.
      function dazu(x, z, dx, dz) { var v = radVersatz(S, x, z) * W.seite, wx = x + dz * v, wz = z - dx * v; if (ALTSTADT.gebiet(wx, wz)) { if (stuecke[stuecke.length - 1].length) stuecke.push([]); } else stuecke[stuecke.length - 1].push([wx, wz]); }
      S.p.forEach(function (q, i) {
        var a = S.p[Math.max(0, i - 1)], b = S.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
        if (!i && W.vorn) dazu(q[0] - dx * W.vorn, q[1] - dz * W.vorn, dx, dz);
        if (rechteckAbstand(GESTUET, q[0], q[1]) < 3) return;                                    // am Tor vom Gestüt ist Schluss
        dazu(q[0], q[1], dx, dz);
      });
      var bs = [];
      // eigene Holzbrücke neben jeder Straßenbrücke, genauso hoch
      bruecken.filter(function (b) { return b.S === S; }).forEach(function (b) {
        var v = (S.breit / 2 + 3.0) * W.seite, bx = b.x + b.rz * v, bz = b.z - b.rx * v, bw = 1e9, wo = 0;
        for (var t = -8; t <= 8; t++) wasser.forEach(function (F) { var d = F.abstand(bx + b.rx * t, bz + b.rz * t, 12) + Math.abs(t) * 0.01; if (d < bw && d < 11) { bw = d; wo = t; } });      // fließt der Bach schräg, liegt die Mitte ein Stück weiter
        bx += b.rx * wo; bz += b.rz * wo;
        bs.push({ x: bx, z: bz, rx: b.rx, rz: b.rz, lang: b.lang + 1, breit: RAD_BREIT + 0.9, y: b.y, art: 'holz', strasse: 'Radweg ' + S.name, S: S });
      });
      bs.forEach(function (b) {
        bruecken.push(b);
        stuecke.forEach(function (p) { p.forEach(function (q) {
          var dx = q[0] - b.x, dz = q[1] - b.z, l = Math.abs(dx * b.rx + dz * b.rz); if (Math.abs(-dx * b.rz + dz * b.rx) > b.breit || l > b.lang / 2 + 30) return;
          var y = b.y - 0.06 - Math.max(0, l - b.lang / 2) * 0.04; if (q.rampe === undefined || y > q.rampe) q.rampe = y;
        }); });
      });
      stuecke.forEach(function (p) { if (p.length < 3) return; var L = linieAus(p); L.name = 'Radweg ' + S.name; L.breit = RAD_BREIT; L.art = 'rad'; L.S = S; L.seite = W.seite; radwege.push(L); });
    });
    // Zebrastreifen: wo die Mitte eines Radwegs über eine andere große Straße führt
    zebras.push({ x: ZEBRA_HOF[0], z: ZEBRA_HOF[1], S: strassen[0], hof: true });
    radwege.forEach(function (L) {
      strassen.forEach(function (T) {
        if (T === L.S || T.art !== 'strasse') return;
        var ab = RADWEGE[L.S.name].vorn ? 1 : 3;                                                 // fängt der Weg erst an der Straße an, führt er nicht hinüber
        for (var i = ab; i < L.p.length; i++) {
          var a = L.p[i - 1], b = L.p[i], best = null;
          for (var k = 0; k < 10; k++) { var x = a[0] + (b[0] - a[0]) * k / 10, z = a[1] + (b[1] - a[1]) * k / 10, d = T.abstand(x, z, 6); if (d < 0.5 && (!best || d < best.d)) best = { d: d, x: x, z: z }; }
          if (best && !zebras.some(function (Z) { return Math.hypot(Z.x - best.x, Z.z - best.z) < 9; })) zebras.push({ x: best.x, z: best.z, S: T });
        }
      });
    });
  }
  // wie weit ist es bis zum nächsten Radweg (Rand)? und wo genau liegt er?
  function radAbstand(x, z, bis) { var m = bis; for (var i = 0; i < radwege.length; i++) { var d = radwege[i].abstand(x, z, m + RAD_BREIT / 2) - RAD_BREIT / 2; if (d < m) m = d; } return m; }
  function radwegBei(x, z, bis) {
    vorbereiten();
    var m = bis || 12, b = null;
    radwege.forEach(function (L) { var d = L.abstand(x, z, m); if (d < m) { m = d; var q = L.p[L.nr], w = L.p[L.nr + 1]; b = [q[0] + (w[0] - q[0]) * L.t, q[1] + (w[1] - q[1]) * L.t]; } });
    return b;
  }
  // ---------- das Höhenprofil jeder Straße ----------
  // Eine Straße soll nicht jede Bodenwelle mitmachen und nicht schief am Hang kleben. Deshalb bekommt jede Straße
  // ein eigenes, geglättetes Höhenprofil entlang ihrer Mitte. Der Boden daneben wird später an dieses Profil
  // angeglichen (siehe grund): wie bei einer echten Straße mit Damm und Einschnitt.
  var reihe = [], profFertig = false, RANG = { strasse: 0, dorf: 1, weg: 2, forst: 3, pfad: 4 };
  var STEIGUNG = { strasse: 0.08, dorf: 0.08, weg: 0.13, forst: 0.15, pfad: 0.22 };        // so steil darf eine Straße höchstens sein
  function profilBei(S) { var i = Math.min(S.nr, S.prof.length - 2); return S.prof[i] * (1 - S.t) + S.prof[i + 1] * S.t; }
  function strassenProfile() {
    strassen.forEach(function (S) {
      var roh = S.p.map(function (q) { return grundRoh(q[0], q[1]); }), weit = istWeg(S.art) ? 4 : 7;
      var prof = roh.map(function (v, i) { var s = 0, n = 0; for (var k = -weit; k <= weit; k++) { var j = i + k; if (j >= 0 && j < roh.length) { var g = weit + 1 - Math.abs(k); s += roh[j] * g; n += g; } } return s / n; });
      // nicht steiler als erlaubt: Wo der Hang zu steil ist, schneidet die Straße sich ein oder liegt auf einem Damm
      var steil = STEIGUNG[S.art], unten = prof.slice(), oben = prof.slice(), i, ds;
      for (i = 1; i < prof.length; i++) { ds = Math.hypot(S.p[i][0] - S.p[i - 1][0], S.p[i][1] - S.p[i - 1][1]) * steil; unten[i] = Math.min(unten[i], unten[i - 1] + ds); oben[i] = Math.max(oben[i], oben[i - 1] - ds); }
      for (i = prof.length - 2; i >= 0; i--) { ds = Math.hypot(S.p[i][0] - S.p[i + 1][0], S.p[i][1] - S.p[i + 1][1]) * steil; unten[i] = Math.min(unten[i], unten[i + 1] + ds); oben[i] = Math.max(oben[i], oben[i + 1] - ds); }
      S.prof = prof.map(function (v, j) { return (unten[j] + oben[j]) / 2; });
    });
    // Wo eine Straße an einer anderen endet (Einmündung), gleicht sie ihre Höhe auf den letzten 40 m an die andere an
    strassen.slice().sort(function (a, b) { return RANG[a.art] - RANG[b.art]; }).forEach(function (S) {
      [0, S.p.length - 1].forEach(function (e) {
        var q = S.p[e], ziel = null;
        strassen.forEach(function (T) { if (T !== S && RANG[T.art] <= RANG[S.art] && ziel === null && T.abstand(q[0], q[1], T.breit / 2 + 2) < T.breit / 2 + 2) ziel = profilBei(T); });
        if (ziel === null) return;
        S.muendet = true;
        // von der Einmündung aus darf die Straße höchstens so steil steigen oder fallen, wie für sie erlaubt ist
        var weg2 = 0, steil = STEIGUNG[S.art];
        for (var k = 0; k < S.p.length; k++) {
          var j = e ? e - k : k;
          if (k) weg2 += Math.hypot(S.p[j][0] - S.p[e ? j + 1 : j - 1][0], S.p[j][1] - S.p[e ? j + 1 : j - 1][1]);
          var darf = steil * (weg2 < 80 ? weg2 * weg2 / 160 : weg2 - 40);          // auf den ersten 80 m wird sie nur langsam steiler
          var alt = S.prof[j]; S.prof[j] = Math.max(ziel - darf, Math.min(ziel + darf, alt));
          if (S.prof[j] === alt && k) break;
        }
      });
    });
  }
  // Feldweg, Forstweg und Waldweg: ohne Asphalt, mit Holzbrücken, nicht fürs Auto
  function istWeg(art) { return art === 'weg' || art === 'forst' || art === 'pfad' || art === 'rad'; }
  function neueBruecke(S, W, i) {
    var a = S.p[Math.max(0, i - 1)], b = S.p[Math.min(S.p.length - 1, i + 1)], q = S.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (Q && innen(Q, q[0], q[1])) return;                       // im Ausrittquadrat baut der Ausritt selbst
    W.abstand(q[0], q[1], 60);
    var rx = (b[0] - a[0]) / l, rz = (b[1] - a[1]) / l, lang = W.breit + (istWeg(S.art) ? 6 : 10), stand = W.stand[W.nr];
    var y = Math.max(stand + 1.1, (hoeheOhne(q[0] + rx * lang / 2, q[1] + rz * lang / 2) + hoeheOhne(q[0] - rx * lang / 2, q[1] - rz * lang / 2)) / 2 + 0.15);
    bruecken.push({ x: q[0], z: q[1], rx: rx, rz: rz, lang: lang, breit: S.breit + 1.2, y: y, art: istWeg(S.art) ? 'holz' : 'stein', strasse: S.name, S: S });
  }

  // ---------- Gelände ----------
  function huegel(x, z) {
    var h = 7 * (1 + Math.sin(x * 0.0057 + 1.3) * Math.cos(z * 0.0049 - 0.6)) + 4 * (1 + Math.sin(x * 0.0123 - z * 0.0091 + 2.1)) + 1.8 * (1 + Math.sin(x * 0.027 + z * 0.021));
    for (var i = 0; i < KUPPEN.length; i++) { var k = KUPPEN[i], dx = x - k[0], dz = z - k[1]; h += k[2] * Math.exp(-(dx * dx + dz * dz) / (k[3] * k[3])); }
    return h;
  }
  // Wie stark dürfen hier Hügel sein? Am Hof, am Ausrittquadrat, an Flüssen, Seen und in Dörfern wird es flach.
  function wieHuegelig(x, z) {
    var a = glatt(0, 230, Math.min(rechteckAbstand(Q, x, z), rechteckAbstand(HOFR, x, z)));
    if (a <= 0) return 0;
    for (var i = 0; i < wasser.length && a > 0; i++) { var W = wasser[i], weit = W.breit > 12 ? 170 : 70; a *= glatt(W.breit * 0.5 + 10, weit, W.abstand(x, z, weit)); }
    a *= glatt(1.0, 3.2, Math.hypot((x - SEE.x) / SEE.rx, (z - SEE.z) / SEE.rz));
    for (i = 0; i < DOERFER.length; i++) { var D = DOERFER[i]; a *= glatt(D.r, D.r + 140, Math.hypot(x - D.x, z - D.z)); }
    for (i = 0; i < HOEFE.length; i++) { var H = HOEFE[i]; a *= glatt(45, 140, Math.hypot(x - H.x, z - H.z)); }
    a *= glatt(12, 170, rechteckAbstand(GESTUET, x, z));
    return a;
  }
  function grundRoh(x, z) { return 0.5 + huegel(x, z) * wieHuegelig(x, z); }
  // Der Boden mit Straßen: Neben jeder Straße liegt er so hoch wie die Straße (flach bis ein paar Meter neben dem Rand),
  // dann geht er weich in das Gelände über. So schwebt keine Straße und keine steckt schief im Hang.
  function grund(x, z) {
    var h = grundRoh(x, z);
    if (!profFertig) return h;
    // der Reihe nach: erst Pfade und Wege, zuletzt die großen Straßen. Wo zwei sich treffen, gewinnt die größere.
    for (var i = 0; i < reihe.length; i++) {
      var S = reihe[i], flach = S.breit / 2 + FLACH[S.art], aus = flach + (S.art === 'pfad' ? 8 : istWeg(S.art) ? 11 : 16);
      var d = S.abstand(x, z, aus);
      if (d >= aus) continue;
      var w = glatt(aus, flach, d);
      h = h * (1 - w) + profilBei(S) * w;
    }
    // Dorfplätze sind eben: Sonst steckt ein Marktstand im Hang, und das Pflaster schwebt auf der anderen Seite
    for (i = 0; i < EBEN.length; i++) {
      var E = EBEN[i], e = Math.hypot(x - E[0], z - E[1]); if (e >= EBEN_AUS) continue;
      w = glatt(EBEN_AUS, 12.5, e);
      for (var n = 0; n < strassen.length && w > 0; n++) { var b = strassen[n].breit / 2, sd = strassen[n].abstand(x, z, b + 5); if (sd < b + 5) w *= glatt(b + 1, b + 5, sd); }      // die Straße daneben bleibt, wie sie ist
      h = h * (1 - w) + E[2] * w;
    }
    return h;
  }
  var EBEN = [[622, 640, 4.2], [-633, 334, 0.5]], EBEN_AUS = 24;          // Mitte x, z (Dorfplatz aus dorfPlan) und Höhe: Eichfelde, Mühlbach. Lindenau liegt schon eben
  // Die Höhe genau so, wie der gebaute Boden (Gitter aus Dreiecken, alle 10 m ein Punkt) dort liegt.
  // Straßen und Wege richten sich danach, damit der Boden nirgends durch die Fahrbahn schaut.
  // An Straßen und Wegen ist das Gitter doppelt so fein (alle 5 m), sonst könnte der Boden neben der Fahrbahn nicht flach sein.
  var NX = Math.round((B.x1 - B.x0) / ZELLE), NZ = Math.round((B.z1 - B.z0) / ZELLE), netzH = null, feinZ = null;
  var FLACH = { strasse: 6, dorf: 6, weg: 5, forst: 5, pfad: 4 };          // so viele Meter neben dem Rand ist der Boden noch flach
  // netzPunkt(i2, k2): Höhe eines Gitterpunkts, gezählt in halben Zellen (gerade Zahlen = die Punkte des 10-m-Gitters)
  function netzPunkt(i2, k2) {
    if (!netzH) netzH = new Float32Array((2 * NX + 1) * (2 * NZ + 1)).fill(NaN);
    i2 = Math.max(0, Math.min(2 * NX, i2)); k2 = Math.max(0, Math.min(2 * NZ, k2));
    var j = k2 * (2 * NX + 1) + i2, v = netzH[j];
    if (v === v) return v;
    var ui = i2 & 1, uk = k2 & 1, echt = true;
    // ein Punkt mitten auf einer Kante: Ist die Zelle daneben grob, muss er genau auf deren Kante liegen (sonst gäbe es einen Spalt)
    if (ui && !uk) echt = feineZelle((i2 - 1) / 2, k2 / 2 - 1) && feineZelle((i2 - 1) / 2, k2 / 2);
    else if (!ui && uk) echt = feineZelle(i2 / 2 - 1, (k2 - 1) / 2) && feineZelle(i2 / 2, (k2 - 1) / 2);
    if (echt) v = hoeheOhne(B.x0 + i2 * ZELLE / 2, B.z0 + k2 * ZELLE / 2);
    else v = ui ? (netzPunkt(i2 - 1, k2) + netzPunkt(i2 + 1, k2)) / 2 : (netzPunkt(i2, k2 - 1) + netzPunkt(i2, k2 + 1)) / 2;
    return netzH[j] = v;
  }
  // Ist diese Zelle des 10-m-Gitters fein unterteilt? (ja, wenn eine Straße oder ein Weg in der Nähe ist)
  function feineZelle(i, k) {
    if (i < 0 || k < 0 || i >= NX || k >= NZ) return true;
    if (!feinZ) feinZ = new Uint8Array(NX * NZ);
    var j = k * NX + i;
    if (!feinZ[j]) {
      vorbereiten();
      var x = B.x0 + (i + 0.5) * ZELLE, z = B.z0 + (k + 0.5) * ZELLE, ja = false;
      for (var n = 0; n < strassen.length && !ja; n++) { var S = strassen[n], weit = S.breit / 2 + FLACH[S.art] + 9; if (S.abstand(x, z, weit) < weit) ja = true; }
      for (n = 0; n < EBEN.length && !ja; n++) if (Math.hypot(x - EBEN[n][0], z - EBEN[n][1]) < EBEN_AUS + 7) ja = true;
      feinZ[j] = ja ? 2 : 1;
    }
    return feinZ[j] === 2;
  }
  function netzHoehe(x, z) {
    var u = Math.max(0, Math.min(NX - 1e-6, (x - B.x0) / ZELLE)), v = Math.max(0, Math.min(NZ - 1e-6, (z - B.z0) / ZELLE)), i = Math.floor(u), k = Math.floor(v), fx = u - i, fz = v - k, i2 = i * 2, k2 = k * 2, m = 2;
    if (feineZelle(i, k)) { fx *= 2; fz *= 2; if (fx >= 1) { fx -= 1; i2++; } if (fz >= 1) { fz -= 1; k2++; } m = 1; }
    var a = netzPunkt(i2, k2), b = netzPunkt(i2 + m, k2), c = netzPunkt(i2, k2 + m), d = netzPunkt(i2 + m, k2 + m);
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  // die Höhe des Bodens (ohne Brücken)
  function hoeheOhne(x, z) {
    vorbereiten();
    var h = grund(x, z);
    for (var i = 0; i < wasser.length; i++) {
      var W = wasser[i], d = W.abstand(x, z, W.breit / 2 + W.aussen);
      if (d < W.breit / 2 + W.aussen) {
        var bett = W.stand[W.nr] - (W.breit > 12 ? 0.45 : 0.4), t = glatt(W.breit / 2 + W.aussen, W.breit / 2 - W.innen, d);
        h = h * (1 - t) + Math.min(h, bett) * t;
      }
    }
    var e = Math.hypot((x - SEE.x) / SEE.rx, (z - SEE.z) / SEE.rz);
    if (e < 1.35) { var ts = glatt(1.35, 0.85, e); h = h * (1 - ts) + Math.min(h, SEE.stand - 0.9) * ts; }
    return h;
  }
  function aufBruecke(x, z) {
    for (var i = 0; i < bruecken.length; i++) {
      var b = bruecken[i], dx = x - b.x, dz = z - b.z, l = dx * b.rx + dz * b.rz, q = -dx * b.rz + dz * b.rx;
      if (Math.abs(l) < b.lang / 2 && Math.abs(q) < b.breit / 2) return b;
    }
    if (Math.abs(x - KAI.x) < KAI.lang / 2 && Math.abs(z - KAI.z) < KAI.breit / 2) return KAI;
    return null;
  }
  function hoehe(x, z) { var h = hoeheOhne(x, z), b = aufBruecke(x, z); return b ? Math.max(h, b.y) : h; }
  function wasserStand(x, z) {
    vorbereiten();
    for (var i = 0; i < wasser.length; i++) { var W = wasser[i]; if (W.abstand(x, z, W.breit / 2 + 1) < W.breit / 2 + 1) return W.stand[W.nr]; }
    if (Math.hypot((x - SEE.x) / SEE.rx, (z - SEE.z) / SEE.rz) < 1.05) return SEE.stand;
    return null;
  }
  function waldDichte(x, z) {
    var d = 0;
    for (var i = 0; i < WAELDER.length; i++) {
      var w = WAELDER[i], e = Math.hypot((x - w[0]) / w[2], (z - w[1]) / w[3]) + (hash(Math.floor(x / 40), Math.floor(z / 40)) - 0.5) * 0.25;
      if (e < 1) d = Math.max(d, w[4] * glatt(1, 0.8, e));
    }
    if (typeof TIEFWALD !== 'undefined') d = Math.max(d, TIEFWALD.dichte(x, z));
    return d;
  }
  function imDorf(x, z, rand) { for (var i = 0; i < DOERFER.length; i++) { var D = DOERFER[i]; if (Math.hypot(x - D.x, z - D.z) < D.r + (rand || 0)) return D; } return null; }
  function amHof(x, z, rand) { for (var i = 0; i < HOEFE.length; i++) { var H = HOEFE[i]; if (Math.hypot(x - H.x, z - H.z) < 42 + (rand || 0)) return H; } return null; }
  function strassenAbstand(x, z, bis, nurArt) {
    var m = bis;
    for (var i = 0; i < strassen.length; i++) { var S = strassen[i]; if (nurArt && S.art !== nurArt) continue; var d = S.abstand(x, z, m + S.breit / 2) - S.breit / 2; if (d < m) m = d; }
    return m;
  }
  // Worauf steht man hier? 'stein' = Asphalt oder Dorfstraße, 'weg' = Feldweg, Forstweg, Pfad, sonst nichts (für den Hufschlag)
  function belagBei(x, z) {
    var gefunden = null;
    for (var i = 0; i < strassen.length; i++) {
      var S = strassen[i];
      if (S.abstand(x, z, S.breit / 2 + 0.6) > S.breit / 2 + 0.3) continue;
      if (!istWeg(S.art)) return 'stein';
      gefunden = 'weg';
    }
    if (!gefunden && radAbstand(x, z, 1) < 0.2) gefunden = 'weg';
    return gefunden;
  }
  function wasserAbstand(x, z, bis) {
    var m = bis;
    for (var i = 0; i < wasser.length; i++) { var W = wasser[i]; var d = W.abstand(x, z, m + W.breit / 2) - W.breit / 2; if (d < m) m = d; }
    m = Math.min(m, (Math.hypot((x - SEE.x) / SEE.rx, (z - SEE.z) / SEE.rz) - 1) * SEE.rz);
    return m;
  }
  // Felder: ein leicht gedrehtes, gewelltes Gitter aus Parzellen
  function parzelle(x, z) {
    var u = x * 0.993 + z * 0.118 + 14 * Math.sin(z / 83), v = -x * 0.118 + z * 0.993 + 11 * Math.sin(x / 97);
    var i = Math.floor(u / 118), k = Math.floor(v / 84), fu = u / 118 - i, fv = v / 84 - k;
    var rand = Math.min(fu * 118, (1 - fu) * 118, fv * 84, (1 - fv) * 84);
    return { i: i, k: k, rand: rand, frucht: FRUCHT[Math.floor(hash(i, k) * FRUCHT.length)], leer: hash(k + 7, i - 3) < 0.18 };
  }
  // Welche Farbe hat der Boden hier? (auch für die Karte)
  var f2 = new THREE.Color();
  function farbe(x, z, h, c) {
    vorbereiten();
    var st = wasserStand(x, z);
    if (st !== null && h < st + 0.05) { c.setHex(0xc9b88a).lerp(f2.setHex(0x2c4a3c), Math.max(0, Math.min(1, (st - h) / 1.6))); return 'wasser'; }     // unter Wasser: am Ufer heller Sand, zur Mitte dunkler Grund
    if (st !== null && h < st + 0.45) { c.setHex(0x9c8a62).lerp(f2.setHex(0x8fae5c), (h - st) / 0.45); return 'land'; }       // nasser Uferstreifen
    var wa = wasserAbstand(x, z, 8);
    c.setHex(0x7ac257).lerp(f2.setHex(0x5a9e44), Math.max(0, Math.min(1, (h - 2) / 18)));
    var w = waldDichte(x, z), D = imDorf(x, z, 0), H = amHof(x, z, 0), sa = strassenAbstand(x, z, 9);
    if (w > 0.05) c.lerp(f2.setHex(0x3f7530), 0.75 * w);
    if (w > 0.05 && typeof TIEFWALD !== 'undefined' && TIEFWALD.drin(x, z, 4)) c.lerp(f2.setHex(0x4f5a2c), 0.6 * TIEFWALD.tiefe(x, z));   // Waldboden mit Moos und Nadeln
    else if (D) c.lerp(f2.setHex(0x8cc463), 0.5);
    else if (H) c.lerp(f2.setHex(0xb9a77e), glatt(40, 22, Math.hypot(x - H.x, z - H.z)) * 0.8);
    else if (rechteckAbstand(GESTUET, x, z) < 14) c.lerp(f2.setHex(0x86c45c), 0.5);
    else if (typeof TIEFWALD !== 'undefined' && TIEFWALD.drin(x, z, 6)) c.lerp(f2.setHex(0x6fae4a), 0.45);        // Lichtungen im Tiefen Wald
    else if (wa > 6 && sa > 2 && rechteckAbstand(Q, x, z) > 20 && rechteckAbstand(HOFR, x, z) > 30) {
      var P = parzelle(x, z);
      if (!P.leer && P.rand > 3) { c.setHex(P.frucht[0]); c.multiplyScalar(0.94 + 0.12 * hash(P.i * 3, P.k)); }
      else if (P.rand <= 3) c.lerp(f2.setHex(0x5e9a40), 0.45);     // Feldrain mit Gras und Büschen
    }
    if (wa < 3) c.lerp(f2.setHex(0x9bb866), 0.6);
    c.multiplyScalar(0.93 + 0.14 * hash(Math.floor(x / 9), Math.floor(z / 9)));
    return w > 0.05 ? 'wald' : 'land';
  }

  // ---------- Formen zu einer zusammenkleben ----------
  function Kleber() {
    var pos = [], nor = [], col = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    var K = {
      dreiecke: function () { return pos.length / 9; },
      // geo an Ort (x,y,z) mit Drehung ry (und rx, rz) einkleben
      form: function (geo, farbe, x, y, z, ry, rx, rz, sx, sy, sz, folge) {       // folge 'YXZ' = erst kippen (rx, rz), dann mit dem Haus drehen (ry)
        if (K.fein) {                                        // Kleinkram (Fensterkreuze, Blüten, Türklinken …) kommt in eine eigene Form: Die wird nur aus der Nähe gemalt
          if (!geo.boundingBox) geo.computeBoundingBox();
          var bb = geo.boundingBox, mass = [(bb.max.x - bb.min.x) * (sx || 1), (bb.max.y - bb.min.y) * (sy || sx || 1), (bb.max.z - bb.min.z) * (sz || sx || 1)].sort(function (i1, i2) { return i1 - i2; });
          if (mass[1] < 0.15 || mass[2] < 0.75) return K.fein.form(geo, farbe, x, y, z, ry, rx, rz, sx, sy, sz, folge);
        }
        var g = geo.index ? geo.toNonIndexed() : geo.clone();
        e.set(rx || 0, ry || 0, rz || 0, folge || 'XYZ'); q.setFromEuler(e); s.set(sx || 1, sy || sx || 1, sz || sx || 1); v.set(x, y, z);
        m.compose(v, q, s); g.applyMatrix4(m);
        var p = g.attributes.position, n = g.attributes.normal; c.setHex(farbe);
        for (var i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
        g.dispose();
      },
      // Kasten in einer Gruppe mit Drehung: (lx, ly, lz) sind Maße und Ort im Haus, (gx, gz, gr) Ort und Drehung des Hauses
      kasten: function (b, h, t, farbe, lx, ly, lz, gx, gy, gz, gr, ry) {
        var cs = Math.cos(gr), sn = Math.sin(gr);
        K.form(kastenForm, farbe, gx + lx * cs + lz * sn, gy + ly, gz - lx * sn + lz * cs, gr + (ry || 0), 0, 0, b, h, t);
      },
      netz: function (material) {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeBoundingSphere();
        var me = new THREE.Mesh(g, material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
        me.castShadow = false; me.receiveShadow = true;
        return me;
      }
    };
    return K;
  }
  var kastenForm = new THREE.BoxGeometry(1, 1, 1);
  // ---------- Abends gehen in den Dörfern die Lichter an ----------
  // Häuser und Laternen eines Dorfs sind eine einzige Form mit Farben. Das Malprogramm erkennt die Fensterfarbe und die
  // Farbe der Laternen-Gläser und lässt genau diese Stellen leuchten, sobald es dunkel wird (nachtU: 0 = Tag, 1 = Nacht).
  var FENSTER_AN = 0x2f4a66, FENSTER_AUS = 0x27405a, LAMPE_GLAS = 0xfff2b0, nachtU = { value: 0 }, sichtU = { value: new THREE.Vector4(0, 0, 0, 0) }, dorfMaterial = null, lichtFlecken = [];
  function dorfMat() {
    if (dorfMaterial) return dorfMaterial;
    var fa = new THREE.Color(FENSTER_AN), la = new THREE.Color(LAMPE_GLAS), pf = new THREE.Color(0xb9b2a4);
    dorfMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    dorfMaterial.onBeforeCompile = function (sh) {
      sh.uniforms.nachtAn = nachtU; sh.uniforms.sichtP = sichtU; sh.uniforms.fensterF = { value: new THREE.Vector3(fa.r, fa.g, fa.b) }; sh.uniforms.lampeF = { value: new THREE.Vector3(la.r, la.g, la.b) };
      // Ziegel auf schrägen Flächen, Putz an Wänden, Pflaster auf dem Dorfplatz: alles gerechnet, das kostet keine Dreiecke
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 dfP; varying vec3 dfN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ndfP = (modelMatrix * vec4(transformed, 1.0)).xyz; dfN = mat3(modelMatrix) * objectNormal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ['#include <color_fragment>',
        // Steht ein Haus zwischen Kamera und Spielerin, wird es dort durchsichtig (ein Kegel um die Sichtlinie, am Rand fein gepunktet)
        'if (sichtP.w > 0.5) {',
        '  vec3 zuF = sichtP.xyz - cameraPosition, zuP = dfP - cameraPosition; float weitF = length(zuF); zuF /= weitF; float s = dot(zuP, zuF);',
        '  if (s < weitF - 1.0 && dfP.y > sichtP.y - 0.75) {',
        '    float ab = length(zuP - zuF * s) - (2.3 + (weitF - s) * 0.42), punkt = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));',
        '    if (ab < punkt * 1.3) discard;',
        '  }',
        '}',
        'vec3 dN = normalize(dfN); float dNah = 1.0 - smoothstep(45.0, 130.0, distance(cameraPosition, dfP));',
        'if (dNah > 0.0) {',
        '  float ny = abs(dN.y);',
        '  if (ny > 0.3 && ny < 0.93) {',                                                          // Dach: Reihen aus Ziegeln, unter jeder Kante ein Schatten
        '    vec2 quer = normalize(vec2(-dN.z, dN.x)); float hoch = dfP.y / sqrt(1.0 - ny * ny) / 0.36, reihe = floor(hoch), a = dot(dfP.xz, quer) / 0.3 + mod(reihe, 2.0) * 0.5;',
        '    float zi = dHash(vec2(floor(a), reihe)), f = 0.9 + zi * 0.22 - 0.34 * smoothstep(0.7, 1.0, fract(hoch)) - 0.16 * smoothstep(0.4, 0.5, abs(fract(a) - 0.5));',
        '    diffuseColor.rgb *= mix(1.0, f, dNah);',
        '  } else if (ny < 0.3) {',                                                                // Wand: Putz mit Flecken
        '    vec2 w = vec2(dot(dfP.xz, normalize(vec2(-dN.z, dN.x) + 1e-4)), dfP.y); float f = 0.94 + 0.07 * dRausch(w * 0.9) + 0.05 * dRausch(w * 7.0);',
        '    diffuseColor.rgb *= mix(1.0, f, dNah);',
        '  } else if (distance(vColor.rgb, pflasterF) < 0.02) {',
        '    float re = floor(dfP.z / 0.34), a = dfP.x / 0.46 + mod(re, 2.0) * 0.5; vec2 k = abs(vec2(fract(a), fract(dfP.z / 0.34)) - 0.5);',
        '    diffuseColor.rgb *= mix(1.0, (0.86 + 0.26 * dHash(vec2(floor(a), re))) * (1.0 - 0.3 * smoothstep(0.41, 0.48, max(k.x, k.y))), dNah);',
        '  }',
        '}'].join('\n')).replace('#include <common>', ['#include <common>', 'varying vec3 dfP; varying vec3 dfN; uniform vec3 pflasterF;',
        'float dHash(vec2 p) { return fract(sin(dot(mod(p, 289.0), vec2(12.9898, 78.233))) * 43758.5453); }',
        'float dRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dHash(i), dHash(i + vec2(1.0, 0.0)), f.x), mix(dHash(i + vec2(0.0, 1.0)), dHash(i + vec2(1.0, 1.0)), f.x), f.y); }'].join('\n'));
      sh.uniforms.pflasterF = { value: new THREE.Vector3(pf.r, pf.g, pf.b) };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 sichtP;\nuniform float nachtAn;\nuniform vec3 fensterF;\nuniform vec3 lampeF;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat dFen = 1.0 - smoothstep(0.0, 0.02, distance(vColor.rgb, fensterF));\nfloat dLam = 1.0 - smoothstep(0.0, 0.05, distance(vColor.rgb, lampeF));\ntotalEmissiveRadiance += (vec3(1.0, 0.74, 0.36) * dFen * 1.25 + vec3(1.0, 0.88, 0.55) * dLam * 1.8) * nachtAn;');
    };
    dorfMaterial.customProgramCacheKey = function () { return 'dorfnacht'; };
    return dorfMaterial;
  }
  // Lichtkreise auf dem Boden unter den Laternen: in der Mitte hell, zum Rand hin nichts. Eine Form für alle Laternen eines Dorfs.
  function lichtKreise(punkte) {
    var pos = [], col = [], idx = [], N = 14;
    punkte.forEach(function (q, n) {
      var y = netzHoehe(q[0], q[1]) + 0.22, v0 = n * (N + 1), r = q[2] || 6.5;
      pos.push(q[0], y, q[1]); col.push(1, 0.78, 0.42);
      for (var i = 0; i < N; i++) { var w = i / N * 6.283; pos.push(q[0] + Math.sin(w) * r, y, q[1] + Math.cos(w) * r); col.push(0, 0, 0); idx.push(v0, v0 + 1 + i, v0 + 1 + (i + 1) % N); }
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
    var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
    m.visible = false; m.userData.licht = true;
    return m;
  }
  // Satteldach: First entlang x, Breite b (x), Tiefe t (z), Höhe h
  var dachFormen = {};
  function dachForm() {
    if (dachFormen.d) return dachFormen.d;
    // Jedes Dreieck steht gegen den Uhrzeigersinn, wenn man von außen draufschaut: nur dann malt die Grafikkarte die Außenseite
    var b = 0.5, t = 0.5, h = 1, P = [
      -b, 0, -t, b, h, 0, b, 0, -t, -b, 0, -t, -b, h, 0, b, h, 0,      // Nordseite
      b, 0, t, -b, h, 0, -b, 0, t, b, 0, t, b, h, 0, -b, h, 0,         // Südseite
      -b, 0, t, -b, h, 0, -b, 0, -t, b, 0, -t, b, h, 0, b, 0, t        // Giebel
    ];
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    dachFormen.d = g; return g;
  }

  // Dachhaut mit Dicke (zwei schräge Platten ohne Giebel), gleiche Maße wie dachForm
  function dachHaut() {
    if (dachFormen.h) return dachFormen.h;
    var P = [], d = 0.075, A = [[0.5, 0], [0, 1], [-0.5, 0]], I = [[0.5, -d], [0, 1 - d], [-0.5, -d]], i;
    function vier(a, b, c, e) { [a, b, c, a, c, e].forEach(function (p) { P.push(p[0], p[1], p[2]); }); }
    function q(p, x) { return [x, p[1], p[0]]; }
    for (i = 0; i < 2; i++) {
      vier(q(A[i], -0.5), q(A[i], 0.5), q(A[i + 1], 0.5), q(A[i + 1], -0.5));                 // außen
      vier(q(I[i], 0.5), q(I[i], -0.5), q(I[i + 1], -0.5), q(I[i + 1], 0.5));                 // von unten
      vier(q(I[i], 0.5), q(I[i + 1], 0.5), q(A[i + 1], 0.5), q(A[i], 0.5));                   // Kante am Giebel
      vier(q(I[i + 1], -0.5), q(I[i], -0.5), q(A[i], -0.5), q(A[i + 1], -0.5));
    }
    vier(q(I[0], -0.5), q(I[0], 0.5), q(A[0], 0.5), q(A[0], -0.5)); vier(q(I[2], 0.5), q(I[2], -0.5), q(A[2], -0.5), q(A[2], 0.5));      // Traufe
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    dachFormen.h = g; return g;
  }
  // Satteldach auf ein Haus setzen: Giebel in der Farbe der Wand, darüber die Dachhaut mit Überstand. y = Oberkante der Wand
  function satteldach(K, x, y, z, dreh, b, h, t, farbe, wand, ueber) {
    var breit = t + (ueber || 1.1), fall = h * (1 - t / breit);
    if (wand !== null) K.form(dachForm(), wand, x, y - 0.02, z, dreh, 0, 0, b, h - fall - 0.02, t);
    K.form(dachHaut(), farbe, x, y - fall + h * 0.075, z, dreh, 0, 0, b + (ueber || 1.1) * 0.8, h, breit);
  }

  // ---------- ein Haus ----------
  var WAENDE = [0xfff3d6, 0xf7d9c4, 0xe9e4da, 0xffe9a8, 0xdfeaf5, 0xf3e3c8, 0xe8d0b0, 0xfaf6ee];
  var DAECHER = [0xa9432f, 0x8a3324, 0x5b4a44, 0x6b4a2a, 0xb4553a, 0x4f5966];
  var LAEDEN = [0x2f7d3a, 0x2a5d8f, 0x8a3324, 0x6b4a2a];
  function haus(K, x, y, z, dreh, o) {
    o = o || {};
    var b = o.b || 9 + zuf() * 3, t = o.t || 7.5 + zuf() * 2, stock = o.stock || (zuf() < 0.55 ? 2 : 1), sh = 2.9, h = 0.5 + stock * sh;
    var wand = o.wand || WAENDE[Math.floor(zuf() * WAENDE.length)], dach = o.dach || DAECHER[Math.floor(zuf() * DAECHER.length)], fach = o.fach !== undefined ? o.fach : zuf() < 0.4;
    function welt(lx, lz) { return [x + lx * Math.cos(dreh) + lz * Math.sin(dreh), z - lx * Math.sin(dreh) + lz * Math.cos(dreh)]; }
    var laden = zuf() < 0.55 ? LAEDEN[Math.floor(zuf() * LAEDEN.length)] : 0, blumen = zuf() < 0.6;
    K.kasten(b + 0.2, 0.5, t + 0.2, 0x9a9488, 0, 0.25, 0, x, y, z, dreh);                     // Sockel
    K.kasten(b, h - 0.5, t, wand, 0, 0.5 + (h - 0.5) / 2, 0, x, y, z, dreh);
    var balken = 0x5a3a22, i, s, f;
    if (fach) {
      for (s = -1; s <= 1; s += 2) {
        for (f = 0; f <= stock; f++) K.kasten(b + 0.04, 0.2, 0.06, balken, 0, 0.5 + f * sh - (f === stock ? 0.1 : 0), s * (t / 2 + 0.02), x, y, z, dreh);
        for (i = 0; i <= Math.round(b / 1.6); i++) K.kasten(0.18, h - 0.5, 0.06, balken, -b / 2 + i * b / Math.round(b / 1.6), 0.5 + (h - 0.5) / 2, s * (t / 2 + 0.02), x, y, z, dreh);
        // Giebelseiten: Balken und schräge Streben
        for (f = 0; f <= stock; f++) K.kasten(0.06, 0.2, t + 0.04, balken, s * (b / 2 + 0.02), 0.5 + f * sh - (f === stock ? 0.1 : 0), 0, x, y, z, dreh);
        [-0.5, -0.17, 0.17, 0.5].forEach(function (u) { K.kasten(0.06, h - 0.5, 0.18, balken, s * (b / 2 + 0.02), 0.5 + (h - 0.5) / 2, u * t, x, y, z, dreh); });
        for (f = 0; f < stock; f++) [-1, 1].forEach(function (u) { var q = welt(s * (b / 2 + 0.02), u * t * 0.335); K.form(kastenForm, balken, q[0], y + 0.5 + (f + 0.5) * sh, q[1], dreh + Math.PI / 2, 0, u * 0.5, 0.15, sh * 1.02, 0.06); });
      }
    }
    // Fenster vorn und hinten
    var n = Math.max(2, Math.floor(b / 2.6));
    for (s = -1; s <= 1; s += 2) for (f = 0; f < stock; f++) for (i = 0; i < n; i++) {
      var fx = -b / 2 + (i + 0.5) * b / n, fy = 0.5 + f * sh + 1.55;
      if (s === 1 && f === 0 && i === Math.floor(n / 2)) {                                   // die Haustür
        K.kasten(1.15, 2.15, 0.12, 0x6b3f22, fx, 0.5 + 1.07, t / 2 + 0.04, x, y, z, dreh);
        var vd = welt(fx, t / 2 + 0.5); satteldach(K, vd[0], y + 2.75, vd[1], dreh + Math.PI / 2, 1.0, 0.75, 1.6, dach, wand, 0.4);      // Vordach auf zwei Pfosten
        [-0.72, 0.72].forEach(function (px) { K.kasten(0.12, 2.3, 0.12, 0xf4f1e8, fx + px, 0.5 + 1.1, t / 2 + 0.9, x, y, z, dreh); });
        K.kasten(1.9, 0.36, 1.15, 0xb3aca0, fx, 0.3, t / 2 + 0.55, x, y, z, dreh); K.kasten(1.5, 0.18, 0.4, 0xb3aca0, fx, 0.21, t / 2 + 1.3, x, y, z, dreh);
        K.kasten(0.6, 0.6, 0.13, 0xd9c08a, fx, 0.5 + 1.6, t / 2 + 0.05, x, y, z, dreh); K.kasten(0.07, 0.07, 0.2, 0xd4af37, fx + 0.42, 0.5 + 1.0, t / 2 + 0.05, x, y, z, dreh);
        continue;
      }
      K.kasten(1.15, 1.3, 0.1, 0xffffff, fx, fy, s * (t / 2 + 0.03), x, y, z, dreh);
      K.kasten(0.85, 1.0, 0.12, (((i * 7 + f * 3 + s + Math.floor(x * 1.3 + z * 0.7)) % 10) + 10) % 10 < 7 ? FENSTER_AN : FENSTER_AUS, fx, fy, s * (t / 2 + 0.04), x, y, z, dreh);        // sieben von zehn Fenstern leuchten abends
      K.kasten(0.06, 1.0, 0.14, 0xffffff, fx, fy, s * (t / 2 + 0.05), x, y, z, dreh); K.kasten(0.85, 0.06, 0.14, 0xffffff, fx, fy + 0.18, s * (t / 2 + 0.05), x, y, z, dreh); K.kasten(1.3, 0.08, 0.26, 0xe6e0d2, fx, fy - 0.68, s * (t / 2 + 0.08), x, y, z, dreh);      // Sprossen und Fensterbank
      if (laden) { K.kasten(0.42, 1.3, 0.08, laden, fx - 0.82, fy, s * (t / 2 + 0.05), x, y, z, dreh); K.kasten(0.42, 1.3, 0.08, laden, fx + 0.82, fy, s * (t / 2 + 0.05), x, y, z, dreh); }
      if (blumen && f === 0 && s === 1) { K.kasten(1.1, 0.22, 0.3, 0x8a5a33, fx, fy - 0.75, t / 2 + 0.18, x, y, z, dreh); K.kasten(1.0, 0.18, 0.24, zuf() < 0.5 ? 0xe8413c : 0xe84393, fx, fy - 0.57, t / 2 + 0.18, x, y, z, dreh); }
    }
    // Giebelfenster
    for (s = -1; s <= 1; s += 2) for (f = 0; f < stock; f++) { K.kasten(0.1, 1.2, 1.05, 0xffffff, s * (b / 2 + 0.03), 0.5 + f * sh + 1.55, 0, x, y, z, dreh); K.kasten(0.12, 0.95, 0.8, 0x2f4a66, s * (b / 2 + 0.04), 0.5 + f * sh + 1.55, 0, x, y, z, dreh); K.kasten(0.14, 0.95, 0.06, 0xffffff, s * (b / 2 + 0.05), 0.5 + f * sh + 1.55, 0, x, y, z, dreh); }
    // Dach mit Überstand und Schornstein
    var dh = t * (0.45 + zuf() * 0.2), cs = Math.cos(dreh), sn = Math.sin(dreh);
    satteldach(K, x, y + h, z, dreh, b, dh, t, dach, wand);
    for (s = -1; s <= 1; s += 2) { K.kasten(0.1, 0.9, 0.8, 0xffffff, s * (b / 2 + 0.02), h + dh * 0.3, 0, x, y, z, dreh); K.kasten(0.12, 0.7, 0.6, 0x2f4a66, s * (b / 2 + 0.03), h + dh * 0.3, 0, x, y, z, dreh); }      // Dachfenster im Giebel
    K.kasten(0.86, 0.14, 0.86, 0x8a847a, b * 0.25, h + dh * 0.55 + 0.95, -t * 0.18, x, y, z, dreh);
    K.kasten(0.7, 1.8, 0.7, 0x9a4a35, b * 0.25, h + dh * 0.55, -t * 0.18, x, y, z, dreh);
    if (zuf() < 0.35) {                                                                      // Gaube
      var gq = welt(-b * 0.18, t / 2 - 0.9), gy = h + dh * 0.3; K.kasten(1.6, 1.4, 1.9, wand, -b * 0.18, gy, t / 2 - 0.9, x, y, z, dreh);
      satteldach(K, gq[0], y + gy + 0.7, gq[1], dreh + Math.PI / 2, 2.0, 0.75, 1.6, dach, wand, 0.5);
      K.kasten(0.95, 0.95, 0.1, 0xffffff, -b * 0.18, gy + 0.05, t / 2 + 0.05, x, y, z, dreh); K.kasten(0.72, 0.72, 0.12, FENSTER_AN, -b * 0.18, gy + 0.05, t / 2 + 0.06, x, y, z, dreh);
    }
    return { b: b, t: t, h: h + dh };
  }
  // die Formen, aus denen js/altstadt.js baut
  var STADTFORM = { kasten: kastenForm, dach: satteldach };
  // Scheune: groß, aus Holz, mit Tor
  function scheune(K, x, y, z, dreh, b, t) {
    var holz = zuf() < 0.5 ? 0x8a3a2a : 0x7a5638, h = 6.5;
    K.kasten(b, h, t, holz, 0, h / 2, 0, x, y, z, dreh);
    for (var i = 0; i < Math.round(b / 1.2); i++) K.kasten(0.08, h, 0.05, 0x5a2a1c, -b / 2 + i * 1.2, h / 2, t / 2 + 0.03, x, y, z, dreh);
    K.kasten(4.2, 4.6, 0.12, 0x4a2a18, 0, 2.3, t / 2 + 0.07, x, y, z, dreh);
    K.kasten(4.4, 0.25, 0.14, 0xf4f1e8, 0, 4.7, t / 2 + 0.08, x, y, z, dreh);
    K.kasten(0.2, 4.6, 0.14, 0xf4f1e8, -2.1, 2.3, t / 2 + 0.08, x, y, z, dreh); K.kasten(0.2, 4.6, 0.14, 0xf4f1e8, 2.1, 2.3, t / 2 + 0.08, x, y, z, dreh);
    satteldach(K, x, y + h, z, dreh, b, t * 0.5, t, 0x7a4a3c, holz, 1.4);
    [-1, 1].forEach(function (u) { K.form(kastenForm, 0xf4f1e8, x + u * 1.02 * Math.cos(dreh) + (t / 2 + 0.15) * Math.sin(dreh), y + 2.35, z - u * 1.02 * Math.sin(dreh) + (t / 2 + 0.15) * Math.cos(dreh), dreh, 0, u * 0.42, 0.16, 4.9, 0.06); });      // Kreuz auf dem Tor
    K.kasten(0.12, 4.6, 0.16, 0xf4f1e8, 0, 2.35, t / 2 + 0.09, x, y, z, dreh);
    [-1, 1].forEach(function (u) { K.kasten(0.1, 1.5, 1.5, 0xf4f1e8, u * (b / 2 + 0.02), h - 1, 0, x, y, z, dreh); K.kasten(0.12, 1.25, 1.25, 0x3a2418, u * (b / 2 + 0.03), h - 1, 0, x, y, z, dreh); });
  }
  function silo(K, x, y, z) {
    K.form(walzenForm, 0xc9ccd2, x, y + 6, z, 0, 0, 0, 2.6, 12, 2.6);
    K.form(kegelForm, 0x8f939a, x, y + 12.9, z, 0, 0, 0, 2.8, 1.8, 2.8);
  }
  var walzenForm = new THREE.CylinderGeometry(1, 1, 1, 12), kegelForm = new THREE.ConeGeometry(1, 1, 12), kugelForm = new THREE.IcosahedronGeometry(1, 1);
  STADTFORM.walze = walzenForm; STADTFORM.kugel = kugelForm;

  // ---------- Bänder: Straßen, Wege, Wasser ----------
  // y(q, seite) gibt die Höhe des Bandes an einem Punkt
  var G_sperreKasten = null;        // meldet ein Haus als Kasten (genauer als Kreise): x, z, Drehung, Breite, Tiefe
  function band(L, breit, material, yFn, opt) {
    opt = opt || {};
    var pos = [], idx = [], uv = [], p = L.p, s = 0;
    for (var i = 0; i < p.length; i++) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      var nx = dz / l, nz = -dx / l, h = breit / 2, ver = opt.versatz || 0;
      if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      // yFn bekommt als drittes den Abstand von der Mitte nach links (Meter): So kann ein Band quer geneigt sein
      pos.push(p[i][0] + nx * (h + ver), yFn(p[i], i, h + ver), p[i][1] + nz * (h + ver), p[i][0] - nx * (h - ver), yFn(p[i], i, ver - h), p[i][1] - nz * (h - ver));
      uv.push(0, s / (opt.uvLaenge || 6), 1, s / (opt.uvLaenge || 6));
      if (i && !(opt.aus && (opt.aus(i) || opt.aus(i - 1)))) { var k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }        // so herum zeigt die Fläche nach oben
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = false; m.userData.band = true;
    return m;
  }
  // Höhe einer Straße an einem Punkt: knapp über dem gebauten Boden. Gemessen wird am linken und am rechten Rand;
  // dazwischen ist die Fahrbahn gerade. Fast überall ist sie damit quer waagerecht (der Boden ist dort flach gemacht),
  // nur an Einmündungen folgt sie der größeren Straße. quer: -1 = rechter Rand, 0 = Mitte, 1 = linker Rand.
  function strassenHoehe(L, q, i, extra, quer) {
    if (q.yl === undefined) {
      var a = L.p[Math.max(0, i - 1)], b = L.p[Math.min(L.p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      var halb = L.breit / 2 + (istWeg(L.art) ? 0 : 1.1), nx = dz / l * halb, nz = -dx / l * halb, hoch = 0;
      var yl = netzHoehe(q[0] + nx, q[1] + nz), yr = netzHoehe(q[0] - nx, q[1] - nz);
      for (var k = -3; k <= 3; k++) hoch = Math.max(hoch, netzHoehe(q[0] + nx * k / 4, q[1] + nz * k / 4) - (yl + yr) / 2 - (yl - yr) / 2 * k / 4);
      yl += hoch; yr += hoch;
      if (q.rampe !== undefined) { yl = Math.max(yl, q.rampe); yr = Math.max(yr, q.rampe); }
      q.yl = yl; q.yr = yr; q.halb = halb;
    }
    quer = quer || 0;
    return (q.yl + q.yr) / 2 + (q.yl - q.yr) / 2 * quer + extra;
  }
  // ein Zebrastreifen quer über die Straße Zb.S; beim Hof führt dahinter ein kurzes Stück Pflaster bis zum Radweg
  function zebraBauen(G, Zb, weiss, stoff) {
    var S = Zb.S; S.abstand(Zb.x, Zb.z, 12);
    var i = Math.min(S.nr, S.p.length - 2), a = S.p[i], b = S.p[i + 1], t = S.t, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = (b[0] - a[0]) / l, rz = (b[1] - a[1]) / l;
    var mx = a[0] + (b[0] - a[0]) * t, mz = a[1] + (b[1] - a[1]) * t, pos = [], idx = [], uv = [];
    function platte(q0, q1, lang, P, I, U, hoch) {                                             // q = Meter nach links von der Straßenmitte
      var n = P.length / 3;
      [[q0, -1], [q1, -1], [q0, 1], [q1, 1]].forEach(function (e) {
        var x = mx + rz * e[0] + rx * e[1] * lang / 2, z = mz - rx * e[0] + rz * e[1] * lang / 2, y;
        if (hoch) y = netzHoehe(x, z) + hoch;
        else { S.abstand(x, z, 12); var j = Math.min(S.nr, S.p.length - 2), g = S.t, qu = e[0] / (S.breit / 2 + 1.1); y = strassenHoehe(S, S.p[j], j, 0.13, qu) * (1 - g) + strassenHoehe(S, S.p[j + 1], j + 1, 0.13, qu) * g; }
        P.push(x, y, z); U.push(e[0] / 3, e[1]);
      });
      I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
    function netz(P, I, U, m) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); var n = new THREE.Mesh(g, m); n.receiveShadow = true; n.userData.band = true; G.add(n); }
    var halb = S.breit / 2 - 0.65;
    for (var q = -halb; q < halb - 0.2; q += 1) platte(q, q + 0.5, 3, pos, idx, uv);
    netz(pos, idx, uv, weiss);
    if (Zb.hof) { var P2 = [], I2 = [], U2 = []; platte(S.breit / 2 - 0.1, S.breit / 2 + 1.9, 3, P2, I2, U2, 0.1); netz(P2, I2, U2, stoff); }
  }
  // die runden blauen Schilder „Fuß- und Radweg“ mit Zusatzschild „Pferd frei“ und die Zebra-Schilder: alle zusammen eine Form mit einem gemalten Bild
  function radSchilder() {
    var bild = document.createElement('canvas'); bild.width = 512; bild.height = 256;
    var c = bild.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 96, 92, 0, 6.2832); c.fill(); c.fillStyle = '#1f62b5'; c.beginPath(); c.arc(128, 96, 85, 0, 6.2832); c.fill();
    c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineCap = c.lineJoin = 'round';
    // oben Mutter und Kind, unten ein Fahrrad
    function mensch(x, y, g) { c.beginPath(); c.arc(x, y - 27 * g, 6.5 * g, 0, 6.2832); c.fill(); c.lineWidth = 11 * g; c.beginPath(); c.moveTo(x, y - 14 * g); c.lineTo(x, y + 3 * g); c.stroke(); c.lineWidth = 5.5 * g; c.beginPath(); c.moveTo(x - 7 * g, y + 23 * g); c.lineTo(x, y + 3 * g); c.lineTo(x + 7 * g, y + 23 * g); c.moveTo(x - 11 * g, y + 1 * g); c.lineTo(x, y - 14 * g); c.lineTo(x + 11 * g, y + 1 * g); c.stroke(); }
    mensch(114, 60, 1); mensch(144, 68, 0.72);
    c.lineWidth = 5; c.beginPath(); c.moveTo(52, 98); c.lineTo(204, 98); c.stroke();
    c.beginPath(); c.arc(101, 143, 17, 0, 6.2832); c.stroke(); c.beginPath(); c.arc(155, 143, 17, 0, 6.2832); c.stroke();
    c.beginPath(); c.moveTo(101, 143); c.lineTo(115, 119); c.lineTo(145, 119); c.lineTo(126, 143); c.lineTo(101, 143); c.moveTo(126, 143); c.lineTo(112, 113); c.moveTo(106, 113); c.lineTo(119, 113); c.moveTo(155, 143); c.lineTo(142, 110); c.lineTo(152, 110); c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(34, 200, 188, 52); c.strokeStyle = '#222222'; c.lineWidth = 4; c.strokeRect(37, 203, 182, 46); c.fillStyle = '#222222'; c.font = 'bold 34px sans-serif'; c.fillText('Pferd frei', 128, 228);
    // Zebra-Schild: blaues Quadrat, weißes Dreieck, gehende Person
    c.fillStyle = '#ffffff'; c.fillRect(290, 6, 188, 188); c.fillStyle = '#1f62b5'; c.fillRect(296, 12, 176, 176); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(384, 28); c.lineTo(460, 172); c.lineTo(308, 172); c.fill();
    c.fillStyle = c.strokeStyle = '#222222'; mensch(384, 126, 1.25); c.lineWidth = 6; for (var k = 0; k < 5; k++) { c.beginPath(); c.moveTo(338 + k * 22, 162); c.lineTo(346 + k * 22, 162); c.stroke(); }
    var T = new THREE.CanvasTexture(bild); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4;
    var pos = [], uv = [], idx = [], nor = [];
    function flaeche(ex, ez, nx, nz, x, y, z, b, h, u0, v0, u1, v1) { var n = pos.length / 3; [[-1, 0, u0, v0], [1, 0, u1, v0], [-1, 1, u0, v1], [1, 1, u1, v1]].forEach(function (e) { pos.push(x + ex * e[0] * b / 2, y + e[1] * h, z + ez * e[0] * b / 2); uv.push(e[2], e[3]); nor.push(nx, 0, nz); }); idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    // kurs = Blickrichtung des Schilds (dorthin schaut das Bild)
    function schild(x, z, kurs, zebra) {
      if (innen(Q, x, z)) return;
      var y = netzHoehe(x, z), sx = Math.sin(kurs), cx = Math.cos(kurs), eins = 1 / 512;
      [[cx, -sx, sx, cx], [-cx, sx, -sx, -cx]].forEach(function (e) {                         // vorn und hinten bedruckt
        var o = 0.03, px = x + e[2] * o, pz = z + e[3] * o;
        if (zebra) flaeche(e[0], e[1], e[2], e[3], px, y + 1.9, pz, 0.62, 0.62, 288 * eins, 1 - 196 / 256, 480 * eins, 1 - 4 / 256);
        else flaeche(e[0], e[1], e[2], e[3], px, y + 1.65, pz, 0.72, 0.72, 0, 0, 0.5, 1);
      });
      // der Pfosten nimmt eine weiße Stelle vom Bild
      [[0.03, 0, 0, 1], [-0.03, 0, 0, -1], [0, 0.03, 1, 0], [0, -0.03, -1, 0]].forEach(function (e, n) { var w = n < 2 ? 1 : 0; flaeche(w ? e[3] : 0, w ? 0 : -e[2], e[2], e[3], x + (w ? 0 : e[1]), y, z + (w ? e[0] : 0), 0.05, 1.95, 60 / 512, 1 - 244 / 256, 62 / 512, 1 - 243 / 256); });
    }
    radwege.forEach(function (L) {
      var s = 0, naechst = 14;
      for (var i = 2; i < L.p.length - 2; i++) {
        var a = L.p[i - 1], b = L.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; s += l;
        if (s < naechst || aufBruecke(b[0], b[1]) || zebras.some(function (Z) { return Math.hypot(Z.x - b[0], Z.z - b[1]) < 9; })) continue;
        var rx = (b[0] - a[0]) / l, rz = (b[1] - a[1]) / l, v = (L.breit / 2 + 0.3) * -L.seite, x = b[0] + rz * v, z = b[1] - rx * v;       // im Grasstreifen zwischen Weg und Straße
        if (strassenAbstandAusser(x, z, L.S, 3, true) < 1 || imDorf(x, z, 20)) continue;
        naechst = s + 230; schild(x, z, Math.atan2(rx, rz));
      }
    });
    zebras.forEach(function (Z) {
      Z.S.abstand(Z.x, Z.z, 12); var a = Z.S.p[Z.S.nr], b = Z.S.p[Z.S.nr + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = (b[0] - a[0]) / l, rz = (b[1] - a[1]) / l;
      [-1, 1].forEach(function (s) { var v = s * (Z.S.breit / 2 + 0.75), x = Z.x + rz * v + rx * s * 2.2, z = Z.z - rx * v + rz * s * 2.2; schild(x, z, Math.atan2(rx, rz), true); });
    });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: T, alphaTest: 0.5, roughness: 0.7 })); m.castShadow = false; m.name = 'radschilder';
    return m;
  }
  // Striche auf der Straße (Mittelstriche) als eine Form
  function striche(L, material, gr) {
    var liste = [], s = 0, naechst = 4;
    for (var i = 1; i < L.p.length - 1; i++) {
      s += Math.hypot(L.p[i][0] - L.p[i - 1][0], L.p[i][1] - L.p[i - 1][1]);
      if (s < naechst) continue;
      naechst = s + 12;
      var q = L.p[i], drin = false;
      // an Kreuzungen keine Striche
      for (var k = 0; k < strassen.length && !drin; k++) { var S = strassen[k]; if (S !== L && !istWeg(S.art) && S.abstand(q[0], q[1], 9) < S.breit / 2 + 3) drin = true; }
      if (drin || (Q && innen(Q, q[0], q[1]))) continue;
      liste.push(i);
    }
    var im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 4.2), material, liste.length), d = new THREE.Object3D();
    liste.forEach(function (i, n) {
      var a = L.p[i - 1], b = L.p[i + 1], kurs = Math.atan2(b[0] - a[0], b[1] - a[1]);
      d.position.set(L.p[i][0], strassenHoehe(L, L.p[i], i, 0.14), L.p[i][1]); d.rotation.set(-Math.PI / 2, 0, kurs); d.updateMatrix(); im.setMatrixAt(n, d.matrix);
    });
    im.castShadow = false; im.receiveShadow = false;
    return im;
  }

  // ---------- Bäume (einfach und billig, für die weite Landschaft) ----------
  // Jeder Baum ist EINE Form (Stamm und Krone zusammen, Farben an den Ecken). So braucht ein Waldstück nur zwei Zeichenaufrufe.
  // liste: [x, y, z, groesse, art]  art: 0 (oder false) = Laubbaum, 1 (oder true) = Tanne, 2 = sehr hoher Laubbaum, 3 = sehr hohe Fichte
  function baeume(liste) {
    var g = new THREE.Group(), d = new THREE.Object3D(), c = new THREE.Color();
    function art(b) { return b[4] === true ? 1 : b[4] || 0; }
    ['waldLaub', 'waldTanne', 'waldHochLaub', 'waldHochTanne'].map(function (name, nr) { return [nr, BAEUME.form(name)]; }).map(function (e) { return [liste.filter(function (b) { return art(b) === e[0]; }), e[1]]; }).forEach(function (e) {
      if (!e[0].length) return;
      var im = new THREE.InstancedMesh(e[1], BAEUME.material(), e[0].length);
      e[0].forEach(function (b, i) {
        d.position.set(b[0], b[1], b[2]); d.rotation.set(0, b[0] * 1.7 + b[2], 0);
        d.scale.set(b[3] * (0.95 + hash(b[0], 1) * 0.2), b[3] * (0.9 + hash(b[2], 2) * 0.3), b[3] * (0.95 + hash(b[0], 5) * 0.2));
        d.updateMatrix(); im.setMatrixAt(i, d.matrix);
        var t = 0.82 + hash(b[0], b[2]) * 0.36; im.setColorAt(i, c.setRGB(t * (0.95 + hash(b[2], 7) * 0.1), t, t * (0.9 + hash(b[0], 8) * 0.15)));
      });
      im.castShadow = false; im.receiveShadow = false;
      im.computeBoundingSphere(); im.frustumCulled = true;
      g.add(im);
    });
    return g;
  }

  // ---------- Bauen ----------
  // o.dy, o.dz: Verschiebung (der Hof liegt tiefer und weiter südlich)
  // o.ohne: Rechtecke, in denen kein Boden gebaut wird (dort baut die Welt selbst)
  // o.sperre(x, z, r), o.baum(x, z, r): Hindernisse melden (nur im Ausritt)
  // o.hof: true = es baut der Hof (dann ohne Windmühle, die hat der Hof selbst)
  function baue(szene, o) {
    o = o || {};
    vorbereiten();
    zf = 4242;
    var G = new THREE.Group(); G.position.set(o.dx || 0, o.dy || 0, o.dz || 0); G.name = 'land'; szene.add(G);
    var ohne = o.ohne || [], i, k, c = new THREE.Color();
    function weg(x, z) { for (var j = 0; j < ohne.length; j++) if (innen(ohne[j], x, z)) return true; return false; }
    var sperre = o.sperre || function () {}, baumMelden = o.baum || function () {};
    G_sperreKasten = o.sperreKasten || null;

    // ----- der Boden: in 4 × 4 Stücken (damit nur gemalt wird, was man sieht) -----
    var nx = Math.round((B.x1 - B.x0) / ZELLE), nz = Math.round((B.z1 - B.z0) / ZELLE);
    var H = new Float32Array((nx + 1) * (nz + 1)), F = new Float32Array((nx + 1) * (nz + 1) * 3);
    for (k = 0; k <= nz; k++) for (i = 0; i <= nx; i++) {
      var x = B.x0 + i * ZELLE, z = B.z0 + k * ZELLE, h = netzPunkt(2 * i, 2 * k), j = k * (nx + 1) + i;
      H[j] = h; farbe(x, z, h, c); F[j * 3] = c.r; F[j * 3 + 1] = c.g; F[j * 3 + 2] = c.b;
    }
    var bodenMat = NATUR.koernig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    // Jedes Stück gibt es fein (10 m) und grob (20 m): in der Nähe wird das feine gemalt, weiter weg das grobe.
    // Eine Schürze am Rand jedes Stücks (geht 4 m nach unten) verdeckt kleine Spalten zwischen fein und grob.
    var ST = 8, si, sk, feinDrin = false; G.userData.boden = []; G.userData.stuecke = []; G.userData.dz = o.dz || 0; G.userData.dx = o.dx || 0;
    function stueckBauen(i0, i1, k0, k1, schritt) {
      var spalten = [], zeilen = [], pos = [], col = [], q, r;
      for (q = i0; q < i1; q += schritt) spalten.push(q); spalten.push(i1);
      for (q = k0; q < k1; q += schritt) zeilen.push(q); zeilen.push(k1);
      function ecke(ii, kk, y0) { var j = kk * (nx + 1) + ii; pos.push(B.x0 + ii * ZELLE, y0 === undefined ? H[j] : H[j] - y0, B.z0 + kk * ZELLE); col.push(F[j * 3], F[j * 3 + 1], F[j * 3 + 2]); }
      // ein Punkt des feinen 5-m-Gitters (gezählt in halben Zellen)
      function ecke2(i2, k2) {
        if (!(i2 & 1) && !(k2 & 1)) { ecke(i2 / 2, k2 / 2); return; }
        var x2 = B.x0 + i2 * ZELLE / 2, z2 = B.z0 + k2 * ZELLE / 2, h2 = netzPunkt(i2, k2);
        farbe(x2, z2, h2, c); pos.push(x2, h2, z2); col.push(c.r, c.g, c.b);
      }
      var da = {};
      for (r = 0; r < zeilen.length - 1; r++) for (q = 0; q < spalten.length - 1; q++) {
        var ia = spalten[q], ib = spalten[q + 1], ka = zeilen[r], kb = zeilen[r + 1];
        if (weg(B.x0 + (ia + ib) / 2 * ZELLE, B.z0 + (ka + kb) / 2 * ZELLE)) continue;
        da[q + ',' + r] = true;
        if (schritt === 1 && feineZelle(ia, ka)) {
          feinDrin = true;
          for (var u2 = 0; u2 < 2; u2++) for (var v2 = 0; v2 < 2; v2++) { var a2 = ia * 2 + u2, b2 = ka * 2 + v2; ecke2(a2, b2); ecke2(a2, b2 + 1); ecke2(a2 + 1, b2); ecke2(a2 + 1, b2); ecke2(a2, b2 + 1); ecke2(a2 + 1, b2 + 1); }
          continue;
        }
        ecke(ia, ka); ecke(ia, kb); ecke(ib, ka); ecke(ib, ka); ecke(ia, kb); ecke(ib, kb);
      }
      if (!pos.length) return null;
      // Schürze rundherum (nur dort, wo innen Boden ist)
      function schuerze(i1a, k1a, i2a, k2a) { ecke(i1a, k1a, 0.12); ecke(i2a, k2a, 0.12); ecke(i1a, k1a, 4); ecke(i1a, k1a, 4); ecke(i2a, k2a, 0.12); ecke(i2a, k2a, 4); ecke(i2a, k2a, 0.12); ecke(i1a, k1a, 0.12); ecke(i1a, k1a, 4); ecke(i2a, k2a, 0.12); ecke(i1a, k1a, 4); ecke(i2a, k2a, 4); }      // 12 cm tiefer als der Boden, sonst sieht man sie als dünnen dunklen Strich in der Wiese
      for (q = 0; q < spalten.length - 1; q++) { if (da[q + ',0']) schuerze(spalten[q], k0, spalten[q + 1], k0); if (da[q + ',' + (zeilen.length - 2)]) schuerze(spalten[q], k1, spalten[q + 1], k1); }
      for (r = 0; r < zeilen.length - 1; r++) { if (da['0,' + r]) schuerze(i0, zeilen[r], i0, zeilen[r + 1]); if (da[(spalten.length - 2) + ',' + r]) schuerze(i1, zeilen[r], i1, zeilen[r + 1]); }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      var m = new THREE.Mesh(geo, bodenMat); m.receiveShadow = true; G.add(m);
      return m;
    }
    for (sk = 0; sk < ST; sk++) for (si = 0; si < ST; si++) {
      var i0 = Math.floor(si * nx / ST), i1 = Math.floor((si + 1) * nx / ST), k0 = Math.floor(sk * nz / ST), k1 = Math.floor((sk + 1) * nz / ST);
      var R = { x0: B.x0 + i0 * ZELLE, x1: B.x0 + i1 * ZELLE, z0: B.z0 + k0 * ZELLE, z1: B.z0 + k1 * ZELLE };
      var anGrenze = ohne.some(function (W) { return W.x0 < R.x1 + 1 && W.x1 > R.x0 - 1 && W.z0 < R.z1 + 1 && W.z1 > R.z0 - 1; });
      feinDrin = false;
      var fein = stueckBauen(i0, i1, k0, k1, 1);
      if (!fein) continue;
      // Stücke mit Straßen gibt es nur fein: Im groben Gitter würden Damm und Einschnitt der Straße verschwinden
      G.userData.boden.push({ R: R, fein: fein, grob: anGrenze || feinDrin ? null : stueckBauen(i0, i1, k0, k1, 2) });
    }
    // ganz weit draußen: Wiese bis zum Horizont
    [[0, -1, 9000, 3000], [0, 1, 9000, 3000], [-1, 0, 3000, B.z1 - B.z0], [1, 0, 3000, B.z1 - B.z0]].forEach(function (e) {
      var w = (B.x1 - B.x0) / 2, t = (B.z1 - B.z0) / 2, mx = (B.x0 + B.x1) / 2, mz = (B.z0 + B.z1) / 2;
      var fp = BAU.netz(new THREE.PlaneGeometry(e[2], e[3]), 0x74bd55, G, mx + e[0] * (w + e[2] / 2), 0.45, mz + e[1] * (t + e[3] / 2));
      fp.rotation.x = -Math.PI / 2; fp.castShadow = false;
    });

    // ----- Wasser -----
    var wm = NATUR.wasser('band'), wmSee = NATUR.wasser();        // Wasser mit Wellen und Glitzern (js/natur.js)
    wasser.forEach(function (W) {
      if (W.name === 'Wiesenbach') { var Lw = { p: W.p.filter(function (q) { return q[0] < -300; }) }; if (Lw.p.length > 1) G.add(band(Lw, W.breit, wm, function () { return -0.35; })); return; }
      G.add(band(W, W.breit + 0.6, wm, function (q, i) { return W.stand[i]; }));
    });
    var see = new THREE.Mesh(new THREE.CircleGeometry(1, 40), wmSee); see.rotation.x = -Math.PI / 2; see.scale.set(SEE.rx * 1.08, SEE.rz * 1.08, 1); see.position.set(SEE.x, SEE.stand, SEE.z); G.add(see);
    // Schilf am Ufer, ein Steg und ein Ruderboot am See
    var K = Kleber();
    for (i = 0; i < 70; i++) {
      var w2 = zuf() * 6.283, rr = 1.02 + zuf() * 0.08, sx = SEE.x + Math.cos(w2) * SEE.rx * rr, sz = SEE.z + Math.sin(w2) * SEE.rz * rr;
      for (k = 0; k < 4; k++) K.form(kastenForm, 0x7fa04a, sx + (zuf() - 0.5) * 2, SEE.stand + 0.6, sz + (zuf() - 0.5) * 2, zuf() * 3, (zuf() - 0.5) * 0.3, 0, 0.08, 1.4, 0.08);
    }
    var stegX = SEE.x - SEE.rx * 0.95, stegZ = SEE.z + 6;
    K.kasten(10, 0.2, 2.2, 0x9a6b3f, 4, SEE.stand + 0.55, 0, stegX, 0, stegZ, 0);
    for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { K.kasten(0.2, 1.4, 0.2, 0x6b4a2a, 0.5 + i * 3, SEE.stand, s, stegX, 0, stegZ, 0); });
    K.kasten(3.6, 0.5, 1.4, 0xc0392b, 11, SEE.stand + 0.15, 3, stegX, 0, stegZ, 0.4);

    // ----- Straßen und Wege -----
    // Jede Schicht liegt ein wenig höher als die darunter (Rand, Feldweg, Dorfstraße, Asphalt, weiße Linien) und
    // bekommt beim Malen einen eigenen Vorrang. So flimmert an Kreuzungen nichts, wo zwei Straßen übereinander liegen.
    function belag(farbe, vorrang) { return NATUR.koernig(new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -vorrang, polygonOffsetUnits: -vorrang * 2 }), vorrang >= 4 ? 0.7 : 1.25); }
    var bankett = belag(0xbfae86, 1), feldweg = belag(0xcbb489, 2), forstweg = belag(0xb5a684, 2), waldpfad = belag(0x86684a, 2), dorfweg = belag(0x8b8a86, 3), asphalt = belag(0x74777e, 4);
    var weiss = new THREE.MeshBasicMaterial({ color: 0xf2f2f2, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    // liegt dieser Punkt auf der Fahrbahn einer ANDEREN Straße? (dort enden Randlinien, Striche und Leitpfosten)
    function aufAnderer(S, x, z, rand) {
      for (var n = 0; n < strassen.length; n++) { var T = strassen[n]; if (T === S || istWeg(T.art)) continue; if (T.abstand(x, z, T.breit / 2 + rand) < T.breit / 2 + rand) return true; }
      return false;
    }
    strassen.forEach(function (S) {
      var teil = { p: S.p.filter(function (q) { return !innen(Q, q[0], q[1]); }) };
      if (teil.p.length < 2) return;
      // Straßen, die aus dem Ausrittquadrat kommen, nicht zerstückeln: Punkte im Quadrat fallen weg, der Rest bleibt eine Linie
      teil.breit = S.breit; teil.art = S.art;
      function yF(extra) { return function (q, j, seit) { var y0 = strassenHoehe(teil, q, j, extra); return seit ? strassenHoehe(teil, q, j, extra, seit / q.halb) : y0; }; }
      if (S.art === 'weg') { G.add(band(teil, S.breit, feldweg, yF(0.06))); return; }
      if (S.art === 'forst' || S.art === 'pfad') { G.add(band(teil, S.breit, S.art === 'forst' ? forstweg : waldpfad, yF(0.06))); return; }
      G.add(band(teil, S.breit + 2.2, bankett, yF(0.04)));
      G.add(band(teil, S.breit, S.art === 'dorf' ? dorfweg : asphalt, yF(S.art === 'dorf' ? 0.085 : 0.11)));
      if (S.art === 'strasse') {
        // die weißen Randlinien: an Einmündungen unterbrochen
        [1, -1].forEach(function (seite) {
          var ver = seite * (S.breit / 2 - 0.4), zu = teil.p.map(function (q, j) {
            var a = teil.p[Math.max(0, j - 1)], b = teil.p[Math.min(teil.p.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return aufAnderer(S, q[0] + (b[1] - a[1]) / l * ver, q[1] - (b[0] - a[0]) / l * ver, 0.3);
          });
          G.add(band(teil, 0.16, weiss, yF(0.13), { versatz: ver, aus: function (j) { return zu[j]; } }));
        });
        G.add(striche(S, weiss));
        // Leitpfosten am Rand
        for (i = 6; i < S.p.length - 6; i += 10) {
          var q = S.p[i]; if (innen(Q, q[0], q[1]) || imDorf(q[0], q[1], 10)) continue;
          var a2 = S.p[i - 1], b3 = S.p[i + 1], ll = Math.hypot(b3[0] - a2[0], b3[1] - a2[1]) || 1, nnx = (b3[1] - a2[1]) / ll, nnz = -(b3[0] - a2[0]) / ll;
          [-1, 1].forEach(function (s) {
            var pab = S.breit / 2 + (RADWEGE[S.name] && RADWEGE[S.name].seite === s ? 0.75 : 1.3), px = q[0] + nnx * s * pab, pz = q[1] + nnz * s * pab; if (Math.hypot(px - 20.7, pz + 206) < 6) return;
            if (strassenAbstandAusser(px, pz, S, 3, true) < 1.5) return;                   // nicht mitten in einer Einmündung
            K.form(kastenForm, 0xf4f1e8, px, hoeheOhne(px, pz) + 0.5, pz, 0, 0, 0, 0.12, 1.0, 0.12); K.form(kastenForm, 0x111111, px, hoeheOhne(px, pz) + 0.85, pz, 0, 0, 0, 0.13, 0.15, 0.13);
          });
        }
      }
    });
    // Fuß- und Radwege: rötliches Pflaster. Wo der Weg über eine andere Straße führt, liegt deren Asphalt obenauf, dort sind Zebrastreifen.
    var radstoff = belag(0xb98a72, 3.5);
    radwege.forEach(function (L) {
      var teil = { p: L.p.filter(function (q) { return !innen(Q, q[0], q[1]); }), breit: L.breit, art: 'rad' };
      if (teil.p.length > 1) G.add(band(teil, L.breit, radstoff, function (q, j, seit) { var y0 = strassenHoehe(teil, q, j, 0.095); return seit ? strassenHoehe(teil, q, j, 0.095, seit / q.halb) : y0; }));
    });
    zebras.forEach(function (Zb) { zebraBauen(G, Zb, weiss, radstoff); });
    G.add(radSchilder());
    // Brücken
    bruecken.forEach(function (b) {
      var kurs = Math.atan2(b.rx, b.rz), holz = b.art === 'holz';
      K.form(kastenForm, holz ? 0x9a6b3f : 0x9a9488, b.x, b.y - 0.2, b.z, kurs, 0, 0, b.breit, 0.4, b.lang);
      [-1, 1].forEach(function (s) {
        var ox = Math.cos(kurs) * s * (b.breit / 2 - 0.1), oz = -Math.sin(kurs) * s * (b.breit / 2 - 0.1);
        K.form(kastenForm, holz ? 0x7a4a2a : 0xb9b2a4, b.x + ox, b.y + (holz ? 0.95 : 0.55), b.z + oz, kurs, 0, 0, holz ? 0.14 : 0.45, holz ? 0.12 : 1.0, b.lang);
        if (holz) for (var j = 0; j <= 4; j++) { var t = -b.lang / 2 + j * b.lang / 4; K.form(kastenForm, 0x7a4a2a, b.x + ox + b.rx * t, b.y + 0.45, b.z + oz + b.rz * t, kurs, 0, 0, 0.14, 0.95, 0.14); }
      });
      // Pfeiler im Wasser
      if (!holz && b.lang > 20) K.form(kastenForm, 0x8a857a, b.x, b.y - 2, b.z, kurs, 0, 0, b.breit * 0.8, 3.4, 1.6);
      sperre(b.x - Math.cos(kurs) * (b.breit / 2 + 0.6), b.z + Math.sin(kurs) * (b.breit / 2 + 0.6), 0.01);
    });

    // ----- Dörfer -----
    // Dörfer und Bauernhöfe: jedes für sich (so wird ein Dorf hinter dem Horizont nicht gemalt)
    DOERFER.forEach(function (D) { var KD = Kleber(); KD.gruen = neuesGruen(D.x); KD.huellen = {}; if (D.altstadt) KD.fein = Kleber(); baueDorf(KD, D, sperre); if (D.altstadt) zf = 1468129464; /* so stand der Würfel hier vor dem Umbau: Dann wächst der Wald dahinter wie früher */ var md = KD.netz(dorfMat()); if (D.altstadt) {
      md.castShadow = true; md.name = 'altstadt'; md.add(ALTSTADT.schilder(dorfPlan(D), hoeheOhne(dorfPlan(D).platz.x, dorfPlan(D).platz.z)));
      var kram = KD.fein.netz(dorfMat()); kram.castShadow = true; kram.name = 'altstadt-kleinkram'; G.add(kram); G.userData.stuecke.push({ g: kram, R: { x0: D.x - D.r, x1: D.x + D.r, z0: D.z - D.r, z1: D.z + D.r }, nah: 45 });      // vom Hof aus sieht man das nicht mehr
      G.userData.stadtHuellen = {}; Object.keys(KD.huellen).forEach(function (a) { var hm = KD.huellen[a].netz(dorfMat()); hm.castShadow = true; hm.add(ALTSTADT.schilder(dorfPlan(D), hoeheOhne(dorfPlan(D).platz.x, dorfPlan(D).platz.z), a)); md.add(hm); G.userData.stadtHuellen[a] = hm; });      // Häuser, in die man hineingehen kann (js/stadtleben.js)
    } G.add(md); gruenFertig(KD.gruen, D.x, D.z, D.r + 30); md.userData.licht = lichtKreise(dorfPlan(D).laternen.concat(dorfPlan(D).wandlampen || [])); G.add(md.userData.licht); G.userData.stuecke.push({ g: md, R: { x0: D.x - D.r - 30, x1: D.x + D.r + 30, z0: D.z - D.r - 30, z1: D.z + D.r + 30 } }); });
    // Hecken, Blumen und Bäume eines Dorfs: eigene Formen, die nur aus der Nähe gemalt werden
    function neuesGruen(x) { return { B: NATUR.bewuchs(61 + Math.abs(Math.round(x))), baeume: [] }; }
    function gruenFertig(gr, x, z, r) {
      var g1 = new THREE.Group(), R1 = { x0: x - r, x1: x + r, z0: z - r, z1: z + r }; gr.B.fertig(g1); G.add(g1); G.userData.stuecke.push({ g: g1, R: R1, nah: 70 });
      var g2 = BAEUME.wald(gr.baeume, { fern: true, schatten: false }); G.add(g2); G.userData.stuecke.push({ g: g2, R: R1, nah: 420 });
    }
    // ----- Bauernhöfe -----
    HOEFE.forEach(function (Hf) { var KH = Kleber(); KH.gruen = neuesGruen(Hf.x); baueBauernhof(KH, Hf, sperre, G); var mh2 = KH.netz(dorfMat()); G.add(mh2); G.userData.stuecke.push({ g: mh2, R: { x0: Hf.x - 70, x1: Hf.x + 70, z0: Hf.z - 70, z1: Hf.z + 70 } }); });
    // ----- das Gestüt Sonnenwiese (js/hengsthof.js) -----
    baueGestuet(G, sperre, o.gestuetKreise);
    // ----- Windmühle nördlich vom Hof (im Hof baut sie js/hoftag.js mit drehenden Flügeln) -----
    if (!o.hof) {
      var mu = new THREE.Group(), mh = hoeheOhne(-118, -270); mu.position.set(-118, mh, -270); G.add(mu);
      BAU.walze(3.2, 5, 16, 0xf3ead8, mu, 0, 8, 0, 10); BAU.netz(new THREE.ConeGeometry(4, 4, 10), 0x8a3324, mu, 0, 18, 0);
      MODELLE3D.setze('windmuehle', mu, { dreh: -Math.PI / 4, hoehe: 22, statt: mu.children.slice() });
      sperre(-118, -270, 5.5);
    }

    // ----- Bäume: Wälder, Baumreihen an Straßen, einzelne Bäume auf Wiesen und an Feldrainen -----
    var liste = [], fest = grundrisse().map(function (g) { return g.garten || g.R; });
    function setzeBaum(x, z, gr, tanne) {
      for (var gi = 0; gi < fest.length; gi++) if (Math.abs(x - fest[gi].x) < 40 && Math.abs(z - fest[gi].z) < 40 && rInnen(fest[gi], x, z, 1.5)) return false;
      if (weg(x, z) || rechteckAbstand(HOFR, x, z) < 6 || rechteckAbstand(GESTUET, x, z) < 10 || x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return false;
      if (wasserAbstand(x, z, 4) < 3 || strassenAbstand(x, z, 4) < 2.5 || imDorf(x, z, -8) || amHof(x, z, 4) || aufBruecke(x, z)) return false;
      if (radAbstand(x, z, 3) < 1.1) { liste.push(null); return false; }     // kein Baum auf dem Radweg (auch hier bleibt der Platz leer, damit der Rest vom Wald gleich bleibt)
      if (amHafen(x, z)) { liste.push(null); return false; }                 // am Fährhafen bleibt es frei (js/hafen.js); der leere Platz hält die Zählung gleich
      liste.push([x, hoeheOhne(x, z) - 0.1, z, gr, tanne]);
      baumMelden(x, z, 0.45 * gr, (tanne ? 0.17 : 0.25) * gr, tanne ? 1.8 * gr : 0);
      return true;
    }
    var versuche = 0;
    while (liste.length < 2600 && versuche++ < 40000) {
      var bx = B.x0 + zuf() * (B.x1 - B.x0), bz = B.z0 + zuf() * (B.z1 - B.z0), dw = waldDichte(bx, bz);
      if (dw < 0.05 || zuf() > dw) continue;
      if (typeof TIEFWALD !== 'undefined' && TIEFWALD.drin(bx, bz)) continue;      // dort pflanzt js/tiefwald.js selbst
      setzeBaum(bx, bz, 1.3 + zuf() * 0.9, zuf() < 0.45);
    }
    // Baumreihen (Alleen) an der Landstraße und an Feldwegen
    strassen.forEach(function (S, n) {
      if (S.art === 'dorf' || S.art === 'forst' || S.art === 'pfad') return;
      var abst = S.art === 'weg' ? 22 : 30, seite = S.breit / 2 + (S.art === 'weg' ? 2.2 : 3.6);
      for (i = 3; i < S.p.length - 3; i += Math.round(abst / 5)) {
        if (hash(n, Math.floor(i / 25)) < 0.45) continue;           // nur Stücke, nicht überall
        var q = S.p[i], a3 = S.p[i - 1], b4 = S.p[i + 1], l3 = Math.hypot(b4[0] - a3[0], b4[1] - a3[1]) || 1;
        var px = (b4[1] - a3[1]) / l3, pz = -(b4[0] - a3[0]) / l3;
        [-1, 1].forEach(function (s) { var se = seite + (RADWEGE[S.name] && RADWEGE[S.name].seite === s ? 2.6 : 0); if (zuf() < 0.85) setzeBaum(q[0] + px * s * se, q[1] + pz * s * se, 1.1 + zuf() * 0.5, false); });
      }
    });
    // einzelne Bäume und Büsche auf den Feldrainen
    for (i = 0; i < 4000 && liste.length < 3400; i++) {
      var ex = B.x0 + zuf() * (B.x1 - B.x0), ez = B.z0 + zuf() * (B.z1 - B.z0), P = parzelle(ex, ez);
      if (P.rand > 3 || waldDichte(ex, ez) > 0.05) continue;
      setzeBaum(ex, ez, 0.8 + zuf() * 0.9, zuf() < 0.2);
    }
    // ----- der Tiefe Wald (js/tiefwald.js): sehr hohe und junge Bäume, in Stücken von 100 m, die nur in der Nähe (bis 300 m) gemalt werden -----
    if (typeof TIEFWALD !== 'undefined') {
      var tw = {}, twZahl = 0;
      TIEFWALD.baeume(function (x, z, gr, art) {
        if (weg(x, z) || wasserAbstand(x, z, 4) < 2.5 || strassenAbstand(x, z, 4) < 2.2 || aufBruecke(x, z)) return;
        var key = Math.floor(x / 100) + ',' + Math.floor(z / 100);
        (tw[key] = tw[key] || []).push([x, hoeheOhne(x, z) - 0.15, z, gr, art]); twZahl++;
        baumMelden(x, z, gr > 0.8 ? 0.5 : 0.3, (art === 3 ? 0.35 : 0.42) * gr, 0);
      }, zuf);
      for (k in tw) {
        var twg = baeume(tw[k]), tk = k.split(',').map(Number);
        G.add(twg); G.userData.stuecke.push({ g: twg, R: { x0: tk[0] * 100, x1: tk[0] * 100 + 100, z0: tk[1] * 100, z1: tk[1] * 100 + 100 }, nah: 300 });
      }
      G.userData.tiefwaldBaeume = twZahl;
    }
    // in Stücke von 300 m teilen: gezeichnet wird nur, was vor der Kamera und nicht zu weit weg ist (G.userData.stuecke)
    var teile = {};
    liste = liste.filter(Boolean);
    liste.forEach(function (b) { var key = Math.floor(b[0] / 300) + ',' + Math.floor(b[2] / 300); (teile[key] = teile[key] || []).push(b); });
    for (k in teile) {
      var tg = baeume(teile[k]);
      var kx0 = Math.floor(teile[k][0][0] / 300) * 300, kz0 = Math.floor(teile[k][0][2] / 300) * 300;
      G.add(tg); G.userData.stuecke.push({ g: tg, R: { x0: kx0, x1: kx0 + 300, z0: kz0, z1: kz0 + 300 } });
    }

    // ----- Heuballen und Vogelscheuchen auf manchen Feldern -----
    var ballen = Kleber();
    for (i = 0; i < 900; i++) {
      var hx = B.x0 + zuf() * (B.x1 - B.x0), hz = B.z0 + zuf() * (B.z1 - B.z0), P2 = parzelle(hx, hz);
      if (P2.leer || P2.rand < 8 || (P2.frucht[1] !== 'Wiese' && P2.frucht[1] !== 'Weizen' && P2.frucht[1] !== 'Gerste') || hash(P2.i, P2.k + 9) < 0.5) continue;
      if (weg(hx, hz) || waldDichte(hx, hz) > 0.05 || imDorf(hx, hz, 10) || rechteckAbstand(Q, hx, hz) < 20 || rechteckAbstand(HOFR, hx, hz) < 30 || rechteckAbstand(GESTUET, hx, hz) < 20) continue;
      var hy = hoeheOhne(hx, hz);
      if (P2.frucht[1] === 'Wiese') ballen.form(walzenForm, 0xd9c060, hx, hy + 0.7, hz, zuf() * 3, 0, Math.PI / 2, 0.75, 1.5, 0.75);
      else ballen.form(kastenForm, 0xe2c86a, hx, hy + 0.45, hz, zuf() * 3, 0, 0, 2.2, 0.9, 1.1);
      sperre(hx, hz, 1.0);
    }
    G.add(ballen.netz());
    if (typeof TIEFWALD !== 'undefined') TIEFWALD.baue(K, hoeheOhne, sperre, { kasten: kastenForm, walze: walzenForm, kegel: kegelForm, kugel: kugelForm, dach: dachForm() });
    G.add(K.netz());
    // alle Bänder mit demselben Material zu einer Form zusammenkleben: viel weniger Zeichenaufrufe
    var nachMat = new Map();
    G.children.slice().forEach(function (m) { if (m.userData.band) { if (!nachMat.has(m.material)) nachMat.set(m.material, []); nachMat.get(m.material).push(m); G.remove(m); } });
    nachMat.forEach(function (liste, mat) {
      var P = [], N = [], U = [], I = [], off = 0;
      liste.forEach(function (m) {
        var g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ix = g.index.array;
        for (var j = 0; j < pa.count; j++) { P.push(pa.getX(j), pa.getY(j), pa.getZ(j)); N.push(na.getX(j), na.getY(j), na.getZ(j)); U.push(ua.getX(j), ua.getY(j)); }
        for (j = 0; j < ix.length; j++) I.push(ix[j] + off);
        off += pa.count; g.dispose();
      });
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      gg.setIndex(I);
      var mm = new THREE.Mesh(gg, mat); mm.receiveShadow = true; mm.castShadow = false; G.add(mm);
    });
    // Ortsschilder
    DOERFER.forEach(function (D) {
      strassen.forEach(function (S) {
        if (S.art !== 'strasse') return;
        for (i = 1; i < S.p.length; i++) {
          var d0 = Math.hypot(S.p[i - 1][0] - D.x, S.p[i - 1][1] - D.z), d1 = Math.hypot(S.p[i][0] - D.x, S.p[i][1] - D.z), grenze = D.r + 12;
          if ((d0 - grenze) * (d1 - grenze) > 0) continue;
          var q = S.p[i], a4 = S.p[i - 1], l4 = Math.hypot(q[0] - a4[0], q[1] - a4[1]) || 1, px = (q[1] - a4[1]) / l4, pz = -(q[0] - a4[0]) / l4;
          var schild = new THREE.Group(), sab = (S.breit / 2 + 1.6) * (RADWEGE[S.name] && RADWEGE[S.name].seite > 0 ? -1 : 1), sx2 = q[0] + px * sab, sz2 = q[1] + pz * sab;      // nicht auf dem Radweg
          schild.position.set(sx2, hoeheOhne(sx2, sz2), sz2); schild.rotation.y = Math.atan2(q[0] - a4[0], q[1] - a4[1]) + (d1 < d0 ? Math.PI : 0); G.add(schild);
          var t2 = BAU.tafel(D.name, 0.6, { grund: '#f5c518', farbe: '#111111', schrift: 70 }); t2.position.y = 2.1; schild.add(t2);
          BAU.walze(0.05, 0.05, 2.1, 0x8a8a8a, schild, 0, 1.05, -0.03, 6);
          sperre(sx2, sz2, 0.3);
        }
      });
    });
    return G;
  }

  // Das Gestüt Sonnenwiese mit allem, was dort steht und lebt, baut js/hengsthof.js.
  // Fürs Auto (js/fahrt.js, kreise = true) werden aus Wänden und Zäunen Kreise, an denen es hängen bleibt.
  function baueGestuet(G, sperre, kreise) {
    var W = HENGSTHOF.baue(G, hoeheOhne(GESTUET.tor[0], GESTUET.tor[1] + 20));
    if (kreise) W.waende.forEach(function (w) {
      var b = w[2] - w[0], t = w[3] - w[1], l = Math.max(b, t), n = Math.max(1, Math.round(l / 2.4)), i;
      for (i = 0; i <= n; i++) sperre(b > t ? w[0] + b * i / n : (w[0] + w[2]) / 2, b > t ? (w[1] + w[3]) / 2 : w[1] + t * i / n, 0.4);
    });
  }

  // ---------- im Gestüt wird gelebt (jedes Bild, x, z = Ort in der Welt) ----------
  function schritt(G, dt, x, z) { HENGSTHOF.leben(G, dt, x - (G.userData.dx || 0), z - G.userData.dz); }
  // steht man (oder reitet man) nah an einer Hengstkoppel? Dann diesen Hengst
  function hengstNah(G, x, z, weit) {
    var HS = G && G.userData.hengste;
    if (!HS) return null;
    x -= G.userData.dx || 0; z -= G.userData.dz;
    for (var i = 0; i < HS.length; i++) if (HS[i].ort === 'koppel' && rechteckAbstand(HS[i].r, x, z) < (weit || 7.5)) return HS[i];
    return null;
  }

  // ---------- was gemalt wird: jedes Bild einmal aufrufen (x, z = Kamera in der Welt) ----------
  // weit: so weit reicht der Blick (der Nebel), fein: bis hierhin feiner Boden
  function sicht(G, x, z, weit, fein) {
    z -= G.userData.dz; x -= G.userData.dx || 0; weit = weit || 720; fein = fein || 260;
    G.userData.boden.forEach(function (S) {
      var d = rechteckAbstand(S.R, x, z), nah = d < fein || !S.grob;
      S.fein.visible = nah && d < weit; if (S.grob) S.grob.visible = !nah && d < weit;
    });
    HENGSTHOF.sicht(G, x, z);                 // nah: Hengststall mit allen Einzelheiten, fern: ein einfaches Modell
    // wie dunkel ist es? Ab kurz vor 19 Uhr gehen Fenster und Laternen an, morgens nach halb sechs wieder aus
    var std = typeof WETTER !== 'undefined' && WETTER.stunde ? WETTER.stunde() : 12;
    nachtU.value = Math.max(0, Math.min(1, (std - 18.6) / 1.4), Math.min(1, (6.3 - std) / 0.8));
    G.userData.stuecke.forEach(function (S) {
      S.g.visible = rechteckAbstand(S.R, x, z) < (S.nah ? Math.min(weit, S.nah) : weit);
      var L = S.g.userData.licht; if (L) { L.visible = S.g.visible && nachtU.value > 0.03; L.material.opacity = nachtU.value * 0.3; }
    });
  }

  // ---------- ein Dorf ----------
  // Rechtecke mit Drehung: { x, z, dreh, b (quer), t (tief) }. Die Achse "tief" zeigt in Richtung (sin dreh, cos dreh).
  function rEcken(R, rand) {
    var cs = Math.cos(R.dreh), sn = Math.sin(R.dreh), hb = R.b / 2 + (rand || 0), ht = R.t / 2 + (rand || 0);
    return [[-hb, -ht], [hb, -ht], [hb, ht], [-hb, ht]].map(function (e) { return [R.x + e[0] * cs + e[1] * sn, R.z - e[0] * sn + e[1] * cs]; });
  }
  function rSchneiden(A, Bq, rand) {
    var ea = rEcken(A, rand), eb = rEcken(Bq, 0), achsen = [[Math.cos(A.dreh), -Math.sin(A.dreh)], [Math.sin(A.dreh), Math.cos(A.dreh)], [Math.cos(Bq.dreh), -Math.sin(Bq.dreh)], [Math.sin(Bq.dreh), Math.cos(Bq.dreh)]];
    for (var i = 0; i < 4; i++) {
      var ax = achsen[i], a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      ea.forEach(function (e) { var v = e[0] * ax[0] + e[1] * ax[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); });
      eb.forEach(function (e) { var v = e[0] * ax[0] + e[1] * ax[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); });
      if (a1 < b0 || b1 < a0) return false;
    }
    return true;
  }
  function rInnen(R, x, z, rand) { var dx = x - R.x, dz = z - R.z, cs = Math.cos(R.dreh), sn = Math.sin(R.dreh); return Math.abs(dx * cs - dz * sn) < R.b / 2 + (rand || 0) && Math.abs(dx * sn + dz * cs) < R.t / 2 + (rand || 0); }
  // Liegt das Rechteck frei? Keine Straße, kein Weg und kein Wasser darf näher als "rand" Meter kommen.
  function rFrei(R, rand, wasserRand) {
    var nb = Math.max(2, Math.ceil(R.b / 2.5)), nt = Math.max(2, Math.ceil(R.t / 2.5)), cs = Math.cos(R.dreh), sn = Math.sin(R.dreh);
    for (var i = 0; i <= nb; i++) for (var k = 0; k <= nt; k++) {
      var lx = -R.b / 2 + R.b * i / nb, lz = -R.t / 2 + R.t * k / nt, x = R.x + lx * cs + lz * sn, z = R.z - lx * sn + lz * cs;
      if (strassenAbstand(x, z, rand + 0.1) < rand || wasserAbstand(x, z, wasserRand + 0.1) < wasserRand) return false;
    }
    return true;
  }
  // Der Grundriss eines Dorfs: Wo liegen Dorfplatz, Kirche und Häuser? Das wird einmal ausgerechnet (ohne Grafik),
  // damit jedes Haus ordentlich an seiner Straße steht: gerade zur Straße, mit Vorgarten, nie auf einer Straße,
  // einem Weg oder im Bach und nie in einem anderen Haus. tools/land.mjs prüft das nach.
  function dorfPlan(D) {
    if (D.plan) return D.plan;
    vorbereiten();
    var saat = 0, n, P = D.plan = { haeuser: [], laternen: [], belegt: [] };
    for (n = 0; n < D.name.length; n++) saat = (saat * 31 + D.name.charCodeAt(n)) % 2147483647;
    function wurf() { saat = (saat * 16807 + 12345) % 2147483647; return saat / 2147483647; }
    function suche(x0, z0, weit, probe) {                      // die nächste Stelle rund um (x0, z0), an der probe(x, z) etwas findet
      for (var r = 0; r <= weit; r += 3) for (var w = 0; w < (r ? 16 : 1); w++) { var e = probe(x0 + Math.cos(w * 0.3927) * r, z0 + Math.sin(w * 0.3927) * r); if (e) return e; }
      return null;
    }
    if (D.altstadt) ALTSTADT.plan(P, wurf);                      // Lindenau ist ein Städtchen: Markt, Kirche und Häuserzeilen stehen in js/altstadt.js
    // Dorfplatz: neben der Straße, nicht darauf
    if (!P.platz) P.platz = suche(D.platz[0], D.platz[1], 60, function (x, z) {
      var R = { x: x, z: z, dreh: 0, b: 23, t: 23 };
      return rFrei(R, 1.4, 6) && strassenAbstand(x, z, 30) < 17 ? R : null;
    }) || { x: D.platz[0], z: D.platz[1], dreh: 0, b: 23, t: 23 };
    P.belegt.push(P.platz);
    // Kirche (Schiff 10 × 20 m, Turm davor): nah am gewünschten Ort, aber nie auf einer Straße
    if (D.kirche && !P.kirche) {
      P.kirche = suche(D.kirche[0], D.kirche[1], 90, function (x, z) {
        for (var k = 0; k < 8; k++) {
          var dreh = D.kirche[2] + k * Math.PI / 4, R = { x: x - Math.sin(dreh) * 2.9, z: z - Math.cos(dreh) * 2.9, dreh: dreh, b: 13, t: 28.5 };
          if (rFrei(R, 2.5, 8) && !rSchneiden(R, P.platz, 2)) return { x: x, z: z, dreh: dreh, R: R };
        }
        return null;
      });
      if (P.kirche) P.belegt.push(P.kirche.R);
    }
    // Häuser: an jeder Dorfstraße auf beiden Seiten, Grundstück für Grundstück
    D.strassen.forEach(function (name) {
      strassen.forEach(function (S) {
        if (S.name !== name) return;
        var lang = [0], i;
        for (i = 1; i < S.p.length; i++) lang.push(lang[i - 1] + Math.hypot(S.p[i][0] - S.p[i - 1][0], S.p[i][1] - S.p[i - 1][1]));
        [-1, 1].forEach(function (seite) {
          var naechst = 4 + wurf() * 6;
          for (i = 2; i < S.p.length - 2; i++) {
            if (lang[i] < naechst) continue;
            var q = S.p[i];
            if (Math.hypot(q[0] - D.x, q[1] - D.z) > D.r) continue;
            var a = S.p[i - 2], b = S.p[i + 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = (b[0] - a[0]) / l, rz = (b[1] - a[1]) / l;
            var hb = 9 + wurf() * 3, ht = 7.5 + wurf() * 2, stock = wurf() < 0.55 ? 2 : 1, vor = 3.4 + wurf() * 1.2;
            var abst = S.breit / 2 + 1.2 + vor + ht / 2, hx = q[0] + rz * seite * abst, hz = q[1] - rx * seite * abst;
            var dreh = Math.atan2(q[0] - hx, q[1] - hz);                 // die Haustür schaut gerade zur Straße
            // das Grundstück: Haus mit Vorgarten (bis zum Zaun) und einem Stück Garten dahinter
            var Gs = { x: hx - Math.sin(dreh) * 0.6, z: hz - Math.cos(dreh) * 0.6, dreh: dreh, b: hb + 2.4, t: ht + 2 * 2.9 + 1.2 };
            var ok = rFrei(Gs, 0.9, 5) && !P.belegt.some(function (R) { return rSchneiden(Gs, R, 0.8); });
            if (!ok || (D.altstadt && ALTSTADT.gebiet(hx, hz))) { naechst = lang[i] + 4; continue; }
            P.belegt.push(Gs);
            P.haeuser.push({ x: hx, z: hz, dreh: dreh, b: hb, t: ht, stock: stock, R: Gs, strasse: S.name });
            naechst = lang[i] + hb + 4.5 + wurf() * 4;
          }
        });
        // Steht ein Haus dem Radweg einer anderen Straße im Weg? Dann rückt es an seiner Straße ein Stück weiter.
        P.haeuser.forEach(function (H) {
          if (H.strasse !== S.name || H.stadt) return;
          function stoert(x, z) { for (var u = -1; u <= 1; u += 0.25) for (var v = -1; v <= 1; v++) { var a = u * (H.b / 2 + 0.7), b = v * H.t / 2; if (radAbstand(x + a * Math.cos(H.dreh) + b * Math.sin(H.dreh), z - a * Math.sin(H.dreh) + b * Math.cos(H.dreh), 1) < 0.1) return true; } return false; }
          if (!stoert(H.x, H.z)) return;
          for (var w2 = 0.5; w2 < 6; w2 += 0.5) for (var s5 = -1; s5 <= 1; s5 += 2) {
            var ex = Math.cos(H.dreh) * w2 * s5, ez = -Math.sin(H.dreh) * w2 * s5; if (stoert(H.x + ex, H.z + ez)) continue;
            H.x += ex; H.z += ez; H.R.x += ex; H.R.z += ez; return;
          }
        });
        for (i = 4; i < S.p.length - 4; i += 6) {
          var q2 = S.p[i]; if (Math.hypot(q2[0] - D.x, q2[1] - D.z) > D.r) continue;
          var a2 = S.p[i - 1], b2 = S.p[i + 1], l2 = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1, s3 = (i / 6) % 2 ? 1 : -1;
          var lab = S.breit / 2 + (RADWEGE[S.name] && RADWEGE[S.name].seite === s3 ? 0.55 : 1.3);              // neben dem Radweg steht sie dichter an der Straße
          var lx2 = q2[0] + (b2[1] - a2[1]) / l2 * s3 * lab, lz2 = q2[1] - (b2[0] - a2[0]) / l2 * s3 * lab;
          if (strassenAbstandAusser(lx2, lz2, S, 3, true) > 1 && radAbstand(lx2, lz2, 1) > 0.1 && !(D.altstadt && S.art === 'dorf' && ALTSTADT.gebiet(lx2, lz2))) P.laternen.push([lx2, lz2]);
        }
      });
    });
    return P;
  }
  // alle festen Grundrisse im Land (für tools/land.mjs und damit kein Baum in einem Haus wächst)
  function grundrisse() {
    vorbereiten();
    var liste = [];
    DOERFER.forEach(function (D) {
      var P = dorfPlan(D);
      liste.push({ name: D.name + ' Dorfplatz', art: 'platz', R: P.platz });
      if (P.kirche) liste.push({ name: D.name + ' Kirche', art: 'haus', R: P.kirche.R });
      P.haeuser.forEach(function (h, n) { liste.push({ name: D.name + ' Haus ' + (n + 1), art: 'haus', R: { x: h.x, z: h.z, dreh: h.dreh, b: h.b - (h.stadt ? 0.1 : 0), t: h.t }, garten: h.R }); });
    });
    HOEFE.forEach(function (H) {
      hofTeile(H).forEach(function (t) { liste.push({ name: H.name + ' ' + t.name, art: t.art, R: t.R }); });
    });
    liste.push({ name: GESTUET.name, art: 'weide', R: { x: (GESTUET.x0 + GESTUET.x1) / 2, z: (GESTUET.tor[1] + 0.6 + GESTUET.z1 - 8) / 2, dreh: 0, b: GESTUET.x1 - GESTUET.x0 - 12, t: GESTUET.z1 - 8 - GESTUET.tor[1] - 0.6 } });
    liste.push({ name: 'Windmühle', art: 'haus', R: { x: -118, z: -270, dreh: 0, b: 9, t: 9 } });
    return liste;
  }
  function baueDorf(K, D, sperre) {
    var P = dorfPlan(D), px = P.platz.x, pz = P.platz.z;
    // Dorfplatz: Pflaster, Brunnen, Maibaum, Linde, Bänke
    var py = hoeheOhne(px, pz);
    if (!D.altstadt) K.form(walzenForm, 0xb9b2a4, px, py + 0.06, pz, 0, 0, 0, 11, 0.12, 11);
    if (D.altstadt) ALTSTADT.brunnen(K, px + 5, py, pz + 3, STADTFORM); else {
    K.form(walzenForm, 0x9a9488, px + 5, py + 0.45, pz + 3, 0, 0, 0, 1.6, 0.9, 1.6);
    K.form(walzenForm, 0x3f97d6, px + 5, py + 0.85, pz + 3, 0, 0, 0, 1.35, 0.1, 1.35);
    K.form(walzenForm, 0x9a9488, px + 5, py + 1.4, pz + 3, 0, 0, 0, 0.18, 1.6, 0.18); }
    K.form(walzenForm, 0xf4f1e8, px - 4, py + 9, pz - 2, 0, 0, 0, 0.2, 18, 0.2);
    K.form(new THREE.TorusGeometry(1.4, 0.25, 6, 14), 0x2f7d3a, px - 4, py + 15.5, pz - 2, 0, Math.PI / 2, 0);
    [0xe8413c, 0x2a6fd6, 0xf5c518, 0xffffff].forEach(function (f, n) { var w = n * 1.57; K.form(kastenForm, f, px - 4 + Math.cos(w) * 1.0, py + 13.5, pz - 2 + Math.sin(w) * 1.0, w, 0, 0.25, 0.08, 4, 0.25); });
    K.gruen.baeume.push([px + 1, py - 0.1, pz - 7, 1.75, 0, 1]); K.form(walzenForm, 0x9a9488, px + 1, py + 0.2, pz - 7, 0, 0, 0, 1.6, 0.4, 1.6); K.form(walzenForm, 0x5f8f3f, px + 1, py + 0.24, pz - 7, 0, 0, 0, 1.4, 0.4, 1.4);      // die Dorflinde
    [[3, 6, 0], [-3, 6, 0], [7, -3, 1.57]].forEach(function (bk) { K.kasten(1.8, 0.1, 0.45, 0x9a6b3f, 0, 0.45, 0, px + bk[0], py, pz + bk[1], bk[2]); K.kasten(1.8, 0.45, 0.08, 0x9a6b3f, 0, 0.75, -0.2, px + bk[0], py, pz + bk[1], bk[2]); });
    sperre(px + 5, pz + 3, D.altstadt ? 2.2 : 1.8); sperre(px - 4, pz - 2, 0.4); sperre(px + 1, pz - 7, 0.7);
    // Kirche
    if (P.kirche) {
      var kx = P.kirche.x, kz = P.kirche.z, kd = P.kirche.dreh, ky = hoeheOhne(kx, kz), weiss = 0xf3ead8;
      K.kasten(10, 8, 20, weiss, 0, 4, 0, kx, ky, kz, kd);
      satteldach(K, kx, ky + 8, kz, kd + Math.PI / 2, 20, 6.4, 10, 0x9a3f2c, weiss, 1.2);
      K.kasten(10.4, 0.8, 20.4, 0xa9a294, 0, 0.4, 0, kx, ky, kz, kd); K.kasten(6.5, 1.2, 6.5, 0xa9a294, 0, 0.6, -12.8, kx, ky, kz, kd);
      [-9.6, -4.8, 0, 4.8, 9.6].forEach(function (f2) { [-1, 1].forEach(function (s) { K.kasten(0.7, 6.4, 0.7, 0xe2d8c4, s * 5.2, 3.2, f2, kx, ky, kz, kd); }); });      // Strebepfeiler
      K.kasten(6.7, 0.4, 6.7, 0xe2d8c4, 0, 14, -12.8, kx, ky, kz, kd); K.kasten(6.9, 0.5, 6.9, 0xe2d8c4, 0, 21.9, -12.8, kx, ky, kz, kd);
      [[0, -15.84, 1, 0.1], [0, -9.76, 1, 0.1], [3.04, -12.8, 0.1, 1], [-3.04, -12.8, 0.1, 1]].forEach(function (f2) { [-0.75, 0.75].forEach(function (o2) { K.kasten(f2[2] === 1 ? 0.8 : 0.1, 1.7, f2[2] === 1 ? 0.1 : 0.8, 0x3a3f4a, f2[0] + (f2[2] === 1 ? o2 : 0), 20.2, f2[1] + (f2[2] === 1 ? 0 : o2), kx, ky, kz, kd); }); });      // Schallfenster der Glocken
      for (var f = -3; f <= 3; f += 2) [-1, 1].forEach(function (s) { K.kasten(0.1, 3.6, 1.5, 0xe2d8c4, s * 5.02, 4.6, f * 2.4, kx, ky, kz, kd); K.kasten(0.12, 3.2, 1.1, 0x2f4a66, s * 5.03, 4.6, f * 2.4, kx, ky, kz, kd); K.kasten(0.14, 3.2, 0.08, 0xe2d8c4, s * 5.04, 4.6, f * 2.4, kx, ky, kz, kd); K.kasten(0.14, 0.08, 1.1, 0xe2d8c4, s * 5.04, 5.2, f * 2.4, kx, ky, kz, kd); });
      K.kasten(6, 22, 6, weiss, 0, 11, -12.8, kx, ky, kz, kd);
      K.kasten(2.4, 2.4, 0.1, 0xffffff, 0, 17, -15.85, kx, ky, kz, kd); K.kasten(1.9, 1.9, 0.12, 0x1f2a44, 0, 17, -15.86, kx, ky, kz, kd); K.kasten(0.1, 0.8, 0.14, 0xe9c65a, 0, 17.35, -15.88, kx, ky, kz, kd); K.kasten(0.6, 0.1, 0.14, 0xe9c65a, -0.28, 17, -15.88, kx, ky, kz, kd);
      K.kasten(2.3, 3.7, 0.12, 0xe2d8c4, 0, 1.85, -15.83, kx, ky, kz, kd); K.kasten(3.2, 0.3, 1.4, 0xb3aca0, 0, 0.15, -16.4, kx, ky, kz, kd);
      K.kasten(1.6, 3.2, 0.14, 0x6b3f22, 0, 1.6, -15.85, kx, ky, kz, kd);
      var cs = Math.cos(kd), sn = Math.sin(kd), tx = kx + (-12.8) * sn, tz = kz + (-12.8) * cs;
      K.form(new THREE.ConeGeometry(4.6, 10, 4), 0x5b6f8f, tx, ky + 27, tz, kd + Math.PI / 4);
      K.form(kastenForm, 0xd4af37, tx, ky + 33, tz, kd, 0, 0, 0.15, 1.6, 0.15); K.form(kastenForm, 0xd4af37, tx, ky + 33.3, tz, kd, 0, 0, 0.9, 0.15, 0.15);
      if (D.altstadt && G_sperreKasten) { G_sperreKasten(kx, kz, kd, 10.8, 20.4); G_sperreKasten(tx, tz, kd, 6.4, 6.4); }
      else { sperre(kx, kz, 6); sperre(kx + 8 * sn, kz + 8 * cs, 6); sperre(kx - 8 * sn, kz - 8 * cs, 6); sperre(tx, tz, 4.5); }
    }
    // Häuser nach dem Grundriss
    if (D.altstadt) ALTSTADT.baue(K, P, py, STADTFORM, { sperre: sperre, kasten: G_sperreKasten, huelle: function (art) { return (K.huellen[art] = Kleber()); } });
    P.haeuser.forEach(function (Hs) {
      if (Hs.stadt) return;                                       // die Stadthäuser stehen schon
      var hx = Hs.x, hz = Hs.z, dreh = Hs.dreh, hy = hoeheOhne(hx, hz) - 0.15, M = haus(K, hx, hy, hz, dreh, { b: Hs.b, t: Hs.t, stock: Hs.stock });
      var rr = Math.max(M.b, M.t) / 2;
      if (G_sperreKasten) G_sperreKasten(hx, hz, dreh, M.b, M.t);        // die Hauswand hält genau auf – auch an den Ecken
      else {       sperre(hx, hz, rr * 0.75); sperre(hx + Math.cos(dreh) * M.b * 0.32, hz - Math.sin(dreh) * M.b * 0.32, rr * 0.6); sperre(hx - Math.cos(dreh) * M.b * 0.32, hz + Math.sin(dreh) * M.b * 0.32, rr * 0.6); }
      // Vorgarten mit Zaun oder Hecke
      var rad = radAbstand(hx + Math.sin(dreh) * (M.t / 2 + 2.6), hz + Math.cos(dreh) * (M.t / 2 + 2.6), 3) < 0.4;      // vor diesem Haus läuft der Radweg: Der Vorgarten ist schmaler
      var vor = M.t / 2 + (rad ? 1.05 : 2.6), zaunF = zuf() < 0.5 ? 0xf4f1e8 : 0x8a5a33, hecke = zuf() < 0.4;
      function da(lx, lz) { return [hx + lx * Math.cos(dreh) + lz * Math.sin(dreh), hz - lx * Math.sin(dreh) + lz * Math.cos(dreh)]; }
      [-1, 1].forEach(function (s2) {
        var lx = s2 * (M.b / 4 + 1.2);
        if (hecke) for (var hk = 0, hl = M.b / 2 - 1.6, hn = Math.max(2, Math.round(hl / 0.75)); hk < hn; hk++) { var hp = da(lx - hl / 2 + (hk + 0.5) * hl / hn, vor); K.gruen.B.busch(hp[0], hp[1], 0.95, hy + 0.1); }
        else { K.kasten(M.b / 2 - 1.6, 0.08, 0.06, zaunF, lx, 0.75, vor, hx, hy + 0.15, hz, dreh); K.kasten(M.b / 2 - 1.6, 0.08, 0.06, zaunF, lx, 0.35, vor, hx, hy + 0.15, hz, dreh); for (var p2 = 0; p2 < 5; p2++) K.kasten(0.1, 0.95, 0.06, zaunF, lx - (M.b / 4 - 0.8) + p2 * (M.b / 2 - 1.6) / 4, 0.47, vor, hx, hy + 0.15, hz, dreh); }
      });
      // Gartenweg von der Haustür zur Straße, Blumen im Vorgarten, manchmal ein Apfelbaum hinter dem Haus
      K.kasten(1.3, 0.06, rad ? 1.3 : 4.4, 0xc9bfa8, 0, 0.2, M.t / 2 + (rad ? 0.65 : 2.2), hx, hy, hz, dreh);
      for (var bl = 0; bl < 6; bl++) {
        var bf = [0xe8413c, 0xf5c518, 0xe84393, 0xffffff, 0x9b59b6][bl % 5], bp = da((bl % 2 ? 1 : -1) * (1.3 + zuf() * (M.b / 2 - 2)), M.t / 2 + 0.6 + zuf() * (rad ? 0.2 : 1.4));
        for (var b3 = 0; b3 < 4; b3++) K.gruen.B.blume(bp[0] + Math.cos(b3 * 1.7) * 0.2, bp[1] + Math.sin(b3 * 1.7) * 0.2, bf, 1.5, hy + 0.14);
        K.gruen.B.halme(bp[0], bp[1], 0.9, null, hy + 0.14);
      }
      [[-1, -1], [1, -1], [1, 1]].forEach(function (e3, n3) { var gp = da(e3[0] * (M.b / 2 + 0.55), e3[1] * (M.t / 2 + 0.3)); if (n3 % 2) K.gruen.B.busch(gp[0], gp[1], 1.0, hy + 0.1); else for (var g3 = 0; g3 < 3; g3++) K.gruen.B.halme(gp[0] + g3 * 0.25, gp[1] - g3 * 0.2, 1.2, null, hy + 0.12); });
      if (zuf() < 0.5) { var ax = hx - Math.sin(dreh) * (M.t / 2 + 2.6), az = hz - Math.cos(dreh) * (M.t / 2 + 2.6); K.gruen.baeume.push([ax, hy, az, 1.0, 6, dreh]); for (var ap = 0; ap < 15; ap++) zuf(); sperre(ax, az, 0.4); }      // (15-mal würfeln wie früher für die Äpfel, damit der Wald dahinter gleich bleibt)
    });
    // Laternen an der Straße
    P.laternen.forEach(function (q) {
      var ly2 = hoeheOhne(q[0], q[1]);
      K.form(walzenForm, 0x2a2a2a, q[0], ly2 + 2.2, q[1], 0, 0, 0, 0.07, 4.4, 0.07); K.form(kastenForm, 0x2a2a2a, q[0], ly2 + 4.55, q[1], 0, 0, 0, 0.45, 0.3, 0.45); K.form(kastenForm, 0xfff2b0, q[0], ly2 + 4.3, q[1], 0, 0, 0, 0.36, 0.22, 0.36);
      sperre(q[0], q[1], 0.2);
    });
  }
  function strassenAbstandAusser(x, z, ausser, bis, mitWegen) {
    var m = bis;
    for (var i = 0; i < strassen.length; i++) { var S = strassen[i]; if (S === ausser || (!mitWegen && istWeg(S.art))) continue; var d = S.abstand(x, z, m + S.breit / 2) - S.breit / 2; if (d < m) m = d; }
    return m;
  }

  // ---------- ein Bauernhof ----------
  // die Teile eines Bauernhofs als Grundrisse (der Feldweg kommt bei lz = -20 an und endet auf dem Hofplatz)
  function hofTeile(Hf) {
    var cs = Math.cos(Hf.dreh), sn = Math.sin(Hf.dreh);
    function R(lx, lz, b, t, dreh) { return { x: Hf.x + lx * cs + lz * sn, z: Hf.z - lx * sn + lz * cs, dreh: Hf.dreh + (dreh || 0), b: b, t: t }; }
    return [{ name: 'Wohnhaus', art: 'haus', R: R(-10, -8, 12, 9) }, { name: 'Scheune', art: 'haus', R: R(12, -6, 16, 11, Math.PI / 2) }, { name: 'Stall', art: 'haus', R: R(0, 12, 22, 8) },
      { name: 'Silos', art: 'haus', R: R(24, 6, 10, 10) }, { name: 'Weide', art: 'weide', R: R(0, 41, 56, 38) }];
  }
  // eine Kuh aus runden Formen; frisst = Kopf unten im Gras
  function kuh(K, x, y, z, w, fell, frisst) {
    var hell = fell === 0xf4f1e8, fleck = hell ? 0x2e2a28 : 0xf4f1e8, cs = Math.cos(w), sn = Math.sin(w), ky = frisst ? 0.42 : 1.55, kz = frisst ? 1.45 : 1.5;
    function k(form, f, lx, ly, lz, a, b, c, rx) { K.form(form, f, x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs, w, 0, 0, a, b, c); }
    k(kugelForm, fell, 0, 1.12, 0, 0.47, 0.48, 1.02); k(kugelForm, fell, 0, 1.2, 0.55, 0.42, 0.44, 0.55); k(kugelForm, fell, 0, 1.2, -0.65, 0.42, 0.4, 0.45);
    k(kugelForm, fleck, 0.1, 1.2, 0.12, 0.42, 0.42, 0.4); k(kugelForm, fleck, -0.12, 1.24, -0.55, 0.36, 0.38, 0.32);
    k(kugelForm, fell, 0, (1.35 + ky) / 2, (0.95 + kz) / 2, 0.21, frisst ? 0.5 : 0.28, 0.36);                          // Hals
    k(kugelForm, fleck, 0, ky, kz, 0.19, 0.21, 0.32); k(kugelForm, 0xe8b8a4, 0, ky - 0.07, kz + 0.25, 0.14, 0.12, 0.13);   // Kopf und Maul
    [-1, 1].forEach(function (s) {
      k(kugelForm, fell, s * 0.27, ky + 0.09, kz - 0.14, 0.13, 0.06, 0.05); k(kastenForm, 0xe9e0c8, s * 0.12, ky + 0.25, kz - 0.12, 0.05, 0.16, 0.05);
      [0.62, -0.68].forEach(function (lz) { k(walzenForm, fell, s * 0.27, 0.48, lz, 0.095, 0.8, 0.095); k(walzenForm, 0x3a2a1c, s * 0.27, 0.06, lz, 0.105, 0.12, 0.105); });
    });
    k(kugelForm, 0xe8b8a4, 0, 0.72, -0.42, 0.2, 0.15, 0.2); k(kastenForm, fell, 0, 0.95, -1.08, 0.05, 0.75, 0.05); k(kugelForm, fleck, 0, 0.55, -1.08, 0.07, 0.13, 0.07);
  }
  function baueBauernhof(K, Hf, sperre, G) {
    var x = Hf.x, z = Hf.z, d = Hf.dreh, y = hoeheOhne(x, z) - 0.15, cs = Math.cos(d), sn = Math.sin(d);
    function welt(lx, lz) { return [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; }
    var w = welt(-10, -8), M = haus(K, w[0], y, w[1], d, { b: 12, t: 9, stock: 2, fach: true });
    sperre(w[0], w[1], 6.5); sperre(welt(-14, -8)[0], welt(-14, -8)[1], 4); sperre(welt(-6, -8)[0], welt(-6, -8)[1], 4);
    var sch = welt(12, -6); scheune(K, sch[0], y, sch[1], d + Math.PI / 2, 16, 11);
    [[12, -12], [12, -6], [12, 0]].forEach(function (p) { var q = welt(p[0], p[1]); sperre(q[0], q[1], 6); });
    var st = welt(0, 12); K.kasten(22, 3.6, 8, 0xf4ecdc, 0, 1.8, 0, st[0], y, st[1], d);
    for (var i = 0; i < 7; i++) K.kasten(1.0, 0.6, 0.1, 0x2f4a66, -9 + i * 3, 2.6, -4.03, st[0], y, st[1], d);
    satteldach(K, st[0], y + 3.6, st[1], d, 22, 3.2, 8, 0x9a3f2c, 0xf4ecdc, 1.2);
    for (i = 0; i <= 11; i++) [-1, 1].forEach(function (u) { K.kasten(0.2, 3.6, 0.08, 0x5a3a22, -11 + i * 2, 1.8, u * 4.03, st[0], y, st[1], d); });
    [-1, 1].forEach(function (u) { K.kasten(22.1, 0.2, 0.08, 0x5a3a22, 0, 3.5, u * 4.03, st[0], y, st[1], d); K.kasten(22.1, 0.2, 0.08, 0x5a3a22, 0, 0.5, u * 4.03, st[0], y, st[1], d); });
    [-4, 4].forEach(function (u) { K.kasten(1.9, 2.4, 0.16, 0x6b3f22, u, 1.2, -4.04, st[0], y, st[1], d); K.kasten(1.9, 0.1, 0.18, 0xf4f1e8, u, 1.25, -4.05, st[0], y, st[1], d); });
    [-8, -3, 3, 8].forEach(function (lx) { var q = welt(lx, 12); sperre(q[0], q[1], 4.5); });
    [[22, 8], [26, 4]].forEach(function (p) { var q = welt(p[0], p[1]); silo(K, q[0], y, q[1]); sperre(q[0], q[1], 3); });
    // Misthaufen, Heustapel, Holzstapel, Zaun der Weide
    var mh = welt(-16, 13); K.form(kugelForm, 0x5a3d22, mh[0], y, mh[1], 0, 0, 0, 3.2, 1.6, 2.4); sperre(mh[0], mh[1], 2.4);
    for (i = 0; i < 6; i++) { var hb = welt(-22 + (i % 3) * 2.6, 6 + Math.floor(i / 3) * 1.4); K.form(kastenForm, 0xe2c86a, hb[0], y + 0.6 + (i > 2 ? 1.0 : 0), hb[1], d, 0, 0, 2.4, 1.0, 1.2); }
    sperre(welt(-19.4, 6.7)[0], welt(-19.4, 6.7)[1], 3);
    var tr = welt(1.5, 1.5);
    MODELLE3D.setze('traktor', G, { x: tr[0], y: y + 0.1, z: tr[1], dreh: d + 1.2, breite: 6.0 });
    sperre(tr[0], tr[1], 2.6);
    // Weide mit Holzzaun hinter dem Hof
    var w0 = welt(-28, 22), w1 = welt(28, 22), w2 = welt(28, 60), w3 = welt(-28, 60);
    [[w0, w1], [w1, w2], [w2, w3], [w3, w0]].forEach(function (e) {
      var l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), n = Math.round(l / 3);
      for (var k = 0; k <= n; k++) { var px = e[0][0] + (e[1][0] - e[0][0]) * k / n, pz = e[0][1] + (e[1][1] - e[0][1]) * k / n; K.form(kastenForm, 0x8a5a33, px, hoeheOhne(px, pz) + 0.6, pz, 0, 0, 0, 0.16, 1.2, 0.16); }
      var mx = (e[0][0] + e[1][0]) / 2, mz = (e[0][1] + e[1][1]) / 2, kurs = Math.atan2(e[1][0] - e[0][0], e[1][1] - e[0][1]), my = hoeheOhne(mx, mz);
      K.form(kastenForm, 0x9a6b3f, mx, my + 1.0, mz, kurs, 0, 0, 0.08, 0.12, l); K.form(kastenForm, 0x9a6b3f, mx, my + 0.55, mz, kurs, 0, 0, 0.08, 0.12, l);
    });
    // Kühe auf der Weide (einfache Formen)
    for (i = 0; i < 6; i++) {
      var kq = welt(-20 + zuf() * 40, 28 + zuf() * 26), ky = hoeheOhne(kq[0], kq[1]), kr = zuf() * 6.28, fell = zuf() < 0.5 ? 0xf4f1e8 : 0x6b4a2a;
      kuh(K, kq[0], ky, kq[1], kr, fell, i % 3 === 0);
      sperre(kq[0], kq[1], 1.2);
    }
    // Hofschild an der Einfahrt
    var e2 = welt(-4.5, -21), tf = BAU.tafel('🐄 ' + Hf.name, 0.55, { grund: '#fffaf0', farbe: '#7a3b12', schrift: 56 });
    var sg = new THREE.Group(); sg.position.set(e2[0], hoeheOhne(e2[0], e2[1]), e2[1]); sg.rotation.y = d; G.add(sg);
    tf.position.y = 2.2; sg.add(tf); BAU.walze(0.06, 0.06, 2.2, 0x7a4a2a, sg, -1.2, 1.1, 0, 6); BAU.walze(0.06, 0.06, 2.2, 0x7a4a2a, sg, 1.2, 1.1, 0, 6);
  }

  // ---------- Karte ----------
  // g = 2D-Malfläche, kx/kz rechnen Meter in Bildpunkte um, ma = Bildpunkte je Meter
  function zeichneKarte(g, kx, kz, ma, ohneSchrift) {
    vorbereiten();
    function zug(p, farbe, breit) { g.strokeStyle = farbe; g.lineWidth = breit; g.lineJoin = g.lineCap = 'round'; g.beginPath(); p.forEach(function (q, j) { if (j) g.lineTo(kx(q[0]), kz(q[1])); else g.moveTo(kx(q[0]), kz(q[1])); }); g.stroke(); }
    g.fillStyle = '#5aa9e0'; g.beginPath(); g.ellipse(kx(SEE.x), kz(SEE.z), SEE.rx * ma, SEE.rz * ma, 0, 0, 6.2832); g.fill();
    wasser.forEach(function (W) { zug(W.p, '#5aa9e0', Math.max(1.5, W.breit * ma)); });
    strassen.forEach(function (S) { if (S.art === 'weg' || S.art === 'forst') { zug(S.p, '#8a6a3a', Math.max(2, 4 * ma + 1)); zug(S.p, '#f1dfae', Math.max(1.2, 4 * ma - 0.5)); } });
    strassen.forEach(function (S) { if (S.art === 'pfad') { g.setLineDash([4, 3]); zug(S.p, '#6b4a2a', Math.max(1.2, 2.5 * ma)); g.setLineDash([]); } });
    strassen.forEach(function (S) { if (!istWeg(S.art)) zug(S.p, '#ffffff', Math.max(3, (S.breit + 4) * ma)); });
    strassen.forEach(function (S) { if (!istWeg(S.art)) zug(S.p, S.art === 'dorf' ? '#a9a9a9' : '#8d9098', Math.max(2, S.breit * ma)); });
    if (ma > 0.25) radwege.forEach(function (L) { zug(L.p, '#c98263', Math.max(1, 2.2 * ma)); });
    DOERFER.forEach(function (D) { g.fillStyle = 'rgba(181,72,47,0.35)'; g.beginPath(); g.arc(kx(D.x), kz(D.z), D.r * ma * 0.8, 0, 6.2832); g.fill(); });
    if (ohneSchrift) return;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function schrift(text, x, y, gr) { g.font = 'bold ' + gr + 'px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,250,240,0.92)'; g.strokeText(text, x, y); g.fillStyle = '#5a2c0c'; g.fillText(text, x, y); }
    DOERFER.forEach(function (D) { schrift('🏘️ ' + D.name, kx(D.x), kz(D.z) - 4, 15); });
    HOEFE.forEach(function (H) { schrift('🐄 ' + H.name, kx(H.x), kz(H.z), 12); });
    g.fillStyle = 'rgba(122,59,18,0.25)'; g.fillRect(kx(GESTUET.x0 + 6), kz(GESTUET.tor[1]), (GESTUET.x1 - GESTUET.x0 - 12) * ma, (GESTUET.z1 - 8 - GESTUET.tor[1]) * ma);
    schrift('🐴 ' + GESTUET.name, kx(GESTUET.tor[0]), kz(GESTUET.tor[1] + 40), 13);
    g.font = 'italic bold 13px sans-serif'; g.fillStyle = '#1f5f99'; g.fillText(SEE.name, kx(SEE.x), kz(SEE.z));
    if (typeof TIEFWALD !== 'undefined') {
      schrift(TIEFWALD.NAME, kx(600), kz(140), 15);
      ['zelt', 'turm', 'huette', 'hirsch'].forEach(function (n) { var P = TIEFWALD.PLAETZE[n]; schrift(P.name.split(' ')[0], kx(P.x), kz(P.z), 13); });
    }
  }

  return {
    KAI: KAI,
    // js/ausritt.js sagt, wo die Spielerin ist (an = 1): Dann werden Hauswände davor durchsichtig
    blickFrei: function (x, y, z, an) { sichtU.value.set(x, y, z, an); }, dorfMaterial: dorfMat,
    schritt: schritt, hengstNah: hengstNah,
    GANG_TEMPO: [0, 3.3, 5.4, 9.0],          // Schritt, Trab, Galopp in m/s: auf dem Hof und draußen gleich (js/hof.js, js/ausritt.js)
    DZ: DZ, Q: Q, HOFR: HOFR, HOFSPERRE: HOFSPERRE, HOFTORE: HOFTORE, B: B, GESTUET: GESTUET, DOERFER: DOERFER, HOEFE: HOEFE, SEE: SEE, Kleber: Kleber,
    rechteckAbstand: rechteckAbstand, vorbereiten: vorbereiten, hoehe: hoehe, hoeheOhne: hoeheOhne, aufBruecke: aufBruecke, belagBei: belagBei, wasserStand: wasserStand, waldDichte: waldDichte,
    farbe: farbe, baue: baue, sicht: sicht, baeume: baeume, band: band, zeichneKarte: zeichneKarte, linie: linie,
    bruecken: function () { vorbereiten(); return bruecken; },
    strassen: function () { vorbereiten(); return strassen; },
    wasser: function () { vorbereiten(); return wasser; },
    strassenHoehe: function (S, i, quer) { vorbereiten(); return strassenHoehe(S, S.p[i], i, 0, quer); },
    radwege: function () { vorbereiten(); return radwege; }, zebras: function () { vorbereiten(); return zebras; }, radwegBei: radwegBei, radAbstand: function (x, z, bis) { vorbereiten(); return radAbstand(x, z, bis || 10); },
    grundrisse: grundrisse, dorfPlan: dorfPlan, netzHoehe: netzHoehe,
    imDorf: imDorf, strassenAbstand: function (x, z, bis) { vorbereiten(); return strassenAbstand(x, z, bis || 20); }
  };
})();
