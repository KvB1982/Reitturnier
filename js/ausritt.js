// ============================================================
//  AUSRITT  -  frei durch eine große Landschaft: Wiesen, Wälder
//  mit geschwungenen Wegen bergauf und bergab, Felder mit Traktor,
//  Bach, Landstraße, Dorf und Windmühle, Berge am Horizont.
//  Man kann überall absteigen, das Pferd führen oder zu Fuß gehen,
//  das Pferd wechseln, Tiere beobachten und kleine Spiele spielen.
//  Norden (z klein) ist der Pferdehof, nach Süden (z groß) geht es hinaus.
// ============================================================
WELTEN.ausritt = (function () {
  'use strict';
  var WASSER = -0.35, SEE = [-42, 30, 30], START = [0, -104], MITTE = [0, 170], HALB = 320;
  var RAND = { x0: -302, x1: 302, z0: -127, z1: 472 };       // das Ausrittquadrat mit seinen Orten (dahinter geht das große Land weiter, js/land.js)
  // Wege in den Hof: das Tor im Süden des Hofs und die Zufahrt von der Landstraße (x, z wie im Ausritt)
  var TORE_HOF = { tor: [0, -128], zufahrt: [20.7, -206] };
  var HOF_HOCH = 0.5;                                              // so hoch liegt der Boden des Hofs im Land (Hof-y = Land-y - 0,5)
  var fussTipp = false;         
  // Die Orte: [Kennung, Name, x, z, was die Freundin dazu sagt]
  var ORTE = [
    ['eiche', '🌳 Die alte Eiche', 38, -34, 'Die Eiche ist schon 300 Jahre alt!'],
    ['huette', '🏠 Die Waldhütte', 82, 8, 'Wie gemütlich! Hier könnt ihr euch bei Regen unterstellen und sogar übernachten.'],
    ['berg', '⛰️ Der Aussichtshügel', 58, 78, 'Von hier oben sieht man bis zum Hof!'],
    ['picknick', '🧺 Der Picknickplatz', -8, 50, 'Pause! Die Pferde dürfen grasen.'],
    ['see', '🌊 Der See', -30, 30, 'Komm, wir reiten ins Wasser!'],
    ['wiese', '🌸 Die Blumenwiese', -72, -48, 'So viele Blumen! Jetzt ein Galopp?'],
    ['muehle', '🌬️ Die Windmühle', 232, 24, 'Hör mal, wie die Flügel knarren!'],
    ['bruecke', '🌉 Die Holzbrücke', -153, 141, 'Schön langsam über die Brücke. Siehst du die Störche?'],
    ['stroh', '🌾 Die Strohburg', -240, 256, 'Der Bauer hat eine Burg aus Stroh gebaut!'],
    ['dorf', '🏘️ Das Dorf', -205, 380, 'Im Dorf gibt es das beste Eis weit und breit.'],
    ['lichtung', '🦌 Die Waldlichtung', 116, 368, 'Pssst! Hier wohnt der große Hirsch.'],
    ['kreuz', '🏔️ Das Gipfelkreuz', 215, 330, 'Geschafft! Höher geht es nicht. Was für eine Aussicht!']
  ];
  // seit 02.12.2026: die Plätze im Tiefen Wald östlich vom Lindensee (js/tiefwald.js)
  [['zeltplatz', 'zelt', 'Hier dürfen wir zelten! Am Lagerfeuer kann man Stockbrot backen.'], ['turm', 'turm', 'Komm, wir steigen hinauf! Von oben sieht man über den ganzen Wald.'],
   ['schutzhuette', 'huette', 'Eine Schutzhütte für Wanderer. Hier bleibt man bei Regen trocken.'], ['hirschlichtung', 'hirsch', 'Pssst! Vom Hochsitz aus kann man die Hirsche beobachten.']].forEach(function (e) {
    var P = TIEFWALD.PLAETZE[e[1]]; ORTE.push([e[0], P.name, P.x, P.z, e[2]]);
  });
  var WEGE = {
    runde: [[0, -104], [10, -70], [30, -36], [66, -12], [80, 14], [70, 50], [58, 74], [30, 62], [0, 44], [-22, 32], [-48, -4], [-70, -44], [-40, -80]],
    tor: [[0, -130], [0, -104]],
    sued: [[0, 44], [5, 82], [0, 117], [0, 150]],
    wald: [[0, 150], [40, 165], [75, 150], [110, 175], [140, 215], [175, 225], [205, 260], [222, 298], [215, 330], [190, 354], [160, 340], [120, 365], [80, 330], [60, 290], [85, 250], [60, 210], [20, 190], [0, 150]],
    feld: [[0, 150], [-60, 178], [-120, 200], [-180, 225], [-235, 260], [-250, 320], [-205, 372], [-130, 362], [-70, 320], [-40, 260], [-30, 200], [0, 150]],
    bach: [[-70, -44], [-110, -10], [-140, 40], [-150, 90], [-153, 141], [-160, 185], [-120, 200]],
    muehle: [[80, 14], [130, 10], [180, 25], [224, 23]],
    spur: [[-40, -80], [-75, -92], [-104, -88]],
    osten: [[224, 23], [262, 10], [300, -6], [322, -12]]          // von der Windmühle zum Forstweg in den Tiefen Wald
  };
  var STRASSE = [[-330, 112], [-230, 120], [-165, 108], [-110, 100], [-40, 112], [40, 120], [130, 112], [220, 122], [330, 110]];
  var FLUSS = [[-58, 44], [-85, 66], [-112, 95], [-128, 125], [-150, 141], [-185, 150], [-240, 172], [-330, 186]];
  // Felder: [x0, z0, x1, z1, Farbe, Art]
  var FELDER = [[-115, 205, -45, 312, 0xf0d848, 'raps'], [-225, 236, -125, 350, 0xe2c570, 'weizen'], [-300, 200, -244, 330, 0x9a744a, 'acker'], [-300, 346, -236, 440, 0x86b552, 'sonne'], [-100, 352, -45, 425, 0x8fd060, 'weide']];
  var SPRUECHE = ['Wollen wir ein Stück traben?', 'Hörst du die Vögel?', 'Ausreiten ist das Schönste!', 'Schau mal, wie die Ohren spielen.', 'Hier riecht es nach Wald.', 'Im großen Wald im Süden geht es richtig bergauf!', 'Bei den Feldern fährt der Bauer mit dem Traktor.', 'Auf der Wiese westlich vom Start stehen Slalomstangen!', 'An der Windmühle hängen Ringe zum Ringstechen.', 'Wenn du anhältst, kannst du absteigen und dein Pferd führen.'];
  var TIERNAMEN = { reh: '🦌 Rehe', hirsch: '🦌 Der große Hirsch', hase: '🐇 Feldhasen', fuchs: '🦊 Ein Fuchs', schaf: '🐑 Die Schafherde', kuh: '🐄 Kühe', storch: '🦢 Störche', ente: '🦆 Enten' };

  var gebaut = false, baut = false, szene, kamera, sonne, himmel, opt = {};
  var meins, freund, fohlenTier, M = null, F = null, ich, freundin, I, B, FO;
  var modus = 'aus', zeit = 0, dauer = 0, kamW = 0, kamEng = 0, aktuell = null, zweitListe = [];
  var nacht = false;          // true = Nachtwanderung zu Fuß mit Lotte und den Ferienkindern (js/nachtwanderung.js)
  var radBild = null, radMeldung = 0;
  var KAM_RUHE = 6, kamSelbst = 0;          // so viele Sekunden nach dem eigenen Drehen bleibt die Kamera, wie man sie gestellt hat
  var wieHof = false, gang = 1, GANG_NAME = ['', 'Schritt', 'Trab', 'Galopp'], GANG_ART = ['steh', 'schritt', 'trab', 'galopp'];
  var mitPferd = true, mitFreundin = true, fuehrt = false, mein = null, ihr = null, startId = null, alle = [];
  var gefunden = {}, gesehen = {}, getan = {}, muenzen = 0, apfelZahl = 0, blumenZahl = 0, pilzZahl = 0, hufeisenZahl = 0, nass = 0, kalt = false;
  var redeZeit = 0, naechsteRede = 25, hinweisAlt = null, tippZeit = 0;
  var landG = null, linien = {}, strasse, radweg, fluss, baumRaster = {}, kreise = [], stuecke = [], bruecken = [], staemme = [];
  var marken = [], aepfel = [], enten = [], herden = [], pilze = [], hufeisen = [], ringe = [], wasserRinge = [], tore = [];
  var STEG, SITZE = [], stein, schwimmer, fisch, angel = null, entenRuf = 0, strick, zielFahne, traktoren = [], schafe = null, fallBaum = null, muehlRad = null;
  var rennen = null, rennPause = 70, slalom = null, ringSerie = null, schreck = 0;
  var d3 = new THREE.Object3D(), kamZiel = new THREE.Vector3(), kamBlick = new THREE.Vector3(), hv = new THREE.Vector3();

  function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function winkel(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  // ---------- Linien (Wege, Straße, Bach): geglättet, mit schneller Abstandsmessung ----------
  function linie(punkte, zu) {
    var n = punkte.length, p = [], i, k;
    function pt(j) { return zu ? punkte[(j + n) % n] : punkte[Math.max(0, Math.min(n - 1, j))]; }
    for (i = 0; i < (zu ? n : n - 1); i++) {
      var a = pt(i - 1), b = pt(i), c = pt(i + 1), e = pt(i + 2), m = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
      for (k = 0; k < m; k++) {
        var t = k / m, t2 = t * t, t3 = t2 * t;
        p.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + e[0]) * t3),
          0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + e[1]) * t3)]);
      }
    }
    p.push(zu ? p[0].slice() : punkte[n - 1].slice());
    var kisten = [];
    for (i = 0; i < p.length - 1; i += 8) {
      var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (k = i; k <= Math.min(p.length - 1, i + 8); k++) { x0 = Math.min(x0, p[k][0]); x1 = Math.max(x1, p[k][0]); z0 = Math.min(z0, p[k][1]); z1 = Math.max(z1, p[k][1]); }
      kisten.push([x0, z0, x1, z1, i]);
    }
    var L = { p: p, zu: !!zu };
    // Abstand zum nächsten Punkt der Linie (höchstens "bis"); merkt sich in L.nr den Abschnitt
    L.abstand = function (x, z, bis) {
      var m = bis || 60, m2 = m * m;
      for (var q = 0; q < kisten.length; q++) {
        var K = kisten[q];
        if (x < K[0] - m || x > K[2] + m || z < K[1] - m || z > K[3] + m) continue;
        for (var j = K[4]; j < Math.min(p.length - 1, K[4] + 8); j++) {
          var a = p[j], b = p[j + 1], dx = b[0] - a[0], dz = b[1] - a[1];
          var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
          var ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, e2 = ex * ex + ez * ez;
          if (e2 < m2) { m2 = e2; m = Math.sqrt(e2); L.nr = j; }
        }
      }
      return m;
    };
    return L;
  }
  // Der Fuß- und Radweg neben der Straße: dieselbe Linie, ein Stück nach links verschoben (Norden). Draußen im Land geht er weiter, siehe RADWEGE in js/land.js.
  function neben(S, wie) {
    var p = S.p.map(function (q, i) { var a = S.p[Math.max(0, i - 1)], b = S.p[Math.min(S.p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] + (b[1] - a[1]) / l * wie, q[1] - (b[0] - a[0]) / l * wie]; });
    return linie(p);
  }
  // Worauf tritt das Pferd hier? Danach sucht sound.js den Hufschlag aus.
  function hufBoden(x, z) {
    if (aufBruecke(x, z) || LAND.aufBruecke(x, z)) return 'holz';
    var Ql = LAND.Q;
    if (x > Ql.x0 && x < Ql.x1 && z > Ql.z0 && z < Ql.z1) {
      if (strasse.abstand(x, z, 6) < 4.6) return 'stein';
      if (radweg.abstand(x, z, 3) < 1.5) return 'weg';
      if (wegAbstand(x, z, 3) < 2.2) return 'weg';
    }
    return LAND.belagBei(x, z) || 'gras';
  }
  function wegAbstand(x, z, bis) {
    var m = bis || 60;
    for (var k in linien) { var e = linien[k].abstand(x, z, m); if (e < m) { m = e; wegAbstand.linie = linien[k]; wegAbstand.nr = linien[k].nr; } }
    return m;
  }

  // ---------- Gelände ----------
  function buckel(x, z, mx, mz, hoch, breit) { var dx = x - mx, dz = z - mz; return hoch * Math.exp(-(dx * dx + dz * dz) / breit); }
  function inFeld(x, z, rand) {
    for (var i = 0; i < FELDER.length; i++) { var f = FELDER[i]; if (x > f[0] - rand && x < f[2] + rand && z > f[1] - rand && z < f[3] + rand) return f; }
    return null;
  }
  function boden(x, z) {
    // außerhalb des Ausrittquadrats geht das große Land weiter (js/land.js)
    var weit = Math.max(Math.abs(x - MITTE[0]), Math.abs(z - MITTE[1]));
    if (weit >= HALB) return LAND.netzHoehe(x, z);        // genau so hoch wie der gebaute Boden (aus Dreiecken) – sonst sänke die Figur an Hängen ein
    var h = 1.6 + 1.8 * Math.sin(x * 0.031 - 0.5) * Math.cos(z * 0.027 - 0.3) + 0.9 * Math.sin(x * 0.067 - z * 0.049);
    h += buckel(x, z, 58, 78, 9, 900) + buckel(x, z, 238, 27, 7, 1500);                          // Aussichtshügel, Mühlenhügel
    h += buckel(x, z, 150, 232, 14, 5200) + buckel(x, z, 215, 330, 25, 5200) + buckel(x, z, 96, 300, 8, 2600) + buckel(x, z, 250, 180, 9, 3000);   // die Waldberge
    h += buckel(x, z, -220, 10, 6, 2800);
    h = Math.max(0.35, h);
    var flach = glatt(-30, -70, x) * glatt(170, 205, z) * glatt(470, 440, z);                    // die Felder sind fast eben
    h = h * (1 - flach * 0.8) + 1.1 * flach * 0.8;
    var eben = glatt(34, 16, Math.hypot(x - START[0], z - START[1]));                            // ebene Wiese am Start
    h = h * (1 - eben) + 0.8 * eben;
    var see = glatt(SEE[2] + 9, SEE[2] - 12, Math.hypot(x - SEE[0], (z - SEE[1]) * 1.25));       // Mulde für den See
    h = h * (1 - see) + -1.15 * see;
    var rand = glatt(HALB - 22, HALB, weit);
    if (rand > 0) h = h * (1 - rand) + LAND.hoeheOhne(x, z) * rand;                            // am Rand geht es nahtlos ins große Land über
    // Der Hof (js/hof.js) steht mitten im Land auf ebenem Boden: Rund um ihn läuft das Gelände sanft auf seine Höhe aus,
    // sonst stünde am Hofrand eine Stufe.
    var amHof = glatt(30, 2, LAND.rechteckAbstand(LAND.HOFR, x, z));
    if (amHof > 0) h = h * (1 - amHof) + HOF_HOCH * amHof;
    if (fluss) { var tal = glatt(9.5, 2.5, fluss.abstand(x, z, 10)); h = h * (1 - tal) + Math.min(h, -0.8) * tal; }   // Bachbett (fließt am Rand weiter)
    var hd = Math.hypot(x - HU.x, z - HU.z);                                                   // ebener Platz für die Waldhütte
    if (hd < 9 && huBodenH !== -1) {
      if (huBodenH === null) { huBodenH = -1; huBodenH = boden(HU.x, HU.z); }
      var hb = glatt(9, 5, hd); h = h * (1 - hb) + huBodenH * hb;
    }
    return h;
  }
  // Brücken und Steg: dort steht man höher als der Boden
  function aufBruecke(x, z) {
    for (var i = 0; i < bruecken.length; i++) {
      var b = bruecken[i], dx = x - b.x, dz = z - b.z, l = dx * b.rx + dz * b.rz, q = -dx * b.rz + dz * b.rx;
      if (Math.abs(l) < b.lang / 2 && Math.abs(q) < b.breit / 2) return b;
    }
    return null;
  }
  function hoehe(x, z) {
    // im Ausrittquadrat gilt die Höhe der gebauten Dreiecke (sonst versinken die Füße am Hang ein Stück oder schweben)
    var b = aufBruecke(x, z) || LAND.aufBruecke(x, z), Ql = LAND.Q, h = x > Ql.x0 && x < Ql.x1 && z > Ql.z0 && z < Ql.z1 ? netzBoden(x, z) : boden(x, z);
    return b ? Math.max(h, b.y) : h + ALTSTADT.bodenY(x, z);          // in der Altstadt liegt Pflaster auf dem Boden (js/altstadt.js)
  }
  // So hoch liegt der gebaute Boden im Ausrittquadrat an dieser Stelle (er besteht aus Dreiecken mit 2,5 m Kante)
  function netzBoden(x, z) {
    var Zl = HALB * 2 / 256, u = (x - (MITTE[0] - HALB)) / Zl, v = (z - (MITTE[1] - HALB)) / Zl, i = Math.floor(u), k = Math.floor(v), fx = u - i, fz = v - k;
    var x0 = MITTE[0] - HALB + i * Zl, z0 = MITTE[1] - HALB + k * Zl, a = boden(x0, z0), bb = boden(x0, z0 + Zl), c = boden(x0 + Zl, z0 + Zl), d = boden(x0 + Zl, z0);
    return fx + fz <= 1 ? a + (d - a) * fx + (bb - a) * fz : c + (bb - c) * (1 - fx) + (d - c) * (1 - fz);
  }
  function wald(x, z, ohneSee) {       // wie dicht stehen hier Bäume? 0 = Wiese, 1 = dichter Wald
    if (x > 14 && x < 140 && z > -72 && z < 104) return 1;
    if (x > 40 && z > 128) return Math.hypot(x - 116, z - 372) < 26 ? 0 : 1;
    if (Math.hypot((x + 245) / 62, (z - 5) / 70) < 1) return 0.9;
    if (z > 448 || x > 262) return 0.8;
    return ohneSee ? 0 : seeWald(x, z);
  }
  // Wald rund um den See (Kristian, 01.12.2026: „der See mit Picknickplatz muss von Wald umgeben sein“).
  // Lichtung um die Picknickdecke und am Steg, damit man den See sieht.
  function seeWald(x, z) {
    var e = Math.hypot(x - SEE[0], (z - SEE[1]) * 1.25);
    if (e > 88 || Math.hypot(x + 8, z - 52) < 15 || Math.hypot(x + 72, z + 48) < 30) return 0;
    if (STEG && Math.hypot(x - STEG.x, z - STEG.z) < 10) return 0;
    return e < 76 ? 0.85 : 0.85 * (88 - e) / 12;
  }

  // Schneidet die Dreiecke eines Wegs an den Kanten der Boden-Dreiecke durch. Danach liegt jedes Stück flach auf genau einem
  // Boden-Dreieck, wie ein Teppich, der jede Falte mitmacht.
  function aufBodenLegen(pos, uvs, idx, hoch) {
    var Zl = HALB * 2 / 256, x0 = MITTE[0] - HALB, z0 = MITTE[1] - HALB, raus = { pos: [], uv: [], idx: [] }, nr = {};
    function teile(P, wert) {           // schneidet ein Vieleck an der Linie wert(p) = 0 in zwei Hälften
      var A = [], B = [];
      for (var i = 0; i < P.length; i++) {
        var a = P[i], b = P[(i + 1) % P.length], u = wert(a), v = wert(b);
        if (u >= -1e-7) A.push(a); if (u <= 1e-7) B.push(a);
        if (u > 1e-7 && v < -1e-7 || u < -1e-7 && v > 1e-7) { var t = u / (u - v), m = a.map(function (w, k) { return w + (b[k] - w) * t; }); A.push(m); B.push(m); }
      }
      return [A, B];
    }
    // Schnitte in drei Richtungen: Gitterlinien längs, quer und die Schräge in jedem Kästchen
    function schneide(L, w) {
      var neu = [];
      L.forEach(function (P) {
        var lo = Infinity, hi = -Infinity, rest = P; P.forEach(function (p) { lo = Math.min(lo, w(p)); hi = Math.max(hi, w(p)); });
        for (var n = Math.floor(lo + 1e-6) + 1; n < hi - 1e-6; n++) { var H = teile(rest, function (p) { return w(p) - n; }); if (H[1].length > 2) neu.push(H[1]); rest = H[0]; }
        if (rest.length > 2) neu.push(rest);
      });
      return neu;
    }
    function ecke(p) {
      var s = p[0].toFixed(3) + ',' + p[1].toFixed(3) + ',' + p[3].toFixed(2);
      if (nr[s] === undefined) { nr[s] = raus.pos.length / 3; raus.pos.push(p[0], hoehe(p[0], p[1]) + hoch, p[1]); raus.uv.push(p[2], p[3]); }
      return nr[s];
    }
    for (var i = 0; i < idx.length; i += 3) {
      var D = [0, 1, 2].map(function (k) { var j = idx[i + k]; return [pos[j * 3], pos[j * 3 + 2], uvs[j * 2], uvs[j * 2 + 1]]; });
      var L = schneide(schneide(schneide([D], function (p) { return (p[0] - x0) / Zl; }), function (p) { return (p[1] - z0) / Zl; }), function (p) { return (p[0] - x0 + p[1] - z0) / Zl; });
      L.forEach(function (P) { var e = P.map(ecke); for (var k = 1; k < e.length - 1; k++) if (e[0] !== e[k] && e[k] !== e[k + 1] && e[0] !== e[k + 1]) raus.idx.push(e[0], e[k], e[k + 1]); });
    }
    return raus;
  }
  // Band entlang einer Linie, das sich an den Boden schmiegt (Wege, Straße, Bach)
  function band(L, breit, farbe, hoch, o) {
    o = o || {};
    var p = L.p, pos = [], idx = [], i, q = o.quer || 2;
    // Wege und Straßen folgen dem Boden in kleinen Stücken (höchstens 2,5 m lang). Vorher lag ein Wegstück oft 30 m lang
    // schnurgerade über einer Mulde oder steckte in einer Kuppe: Dann sah man den Weg nur fleckenweise.
    // Die Wege liegen überall genau auf dem Boden (Kristian, 29.12.2026: „die Füße sind nicht zu sehen“ – an Hängen lag der Weg
    // bis zu 35 cm über dem Boden, und wer darauf stand, versank). Die Straße mit ihren Strichen bleibt, wie sie war.
    var pfad = o.fest === undefined && !o.striche && breit <= 4;
    if (pfad) {
      var fein = [];
      for (i = 0; i < p.length - 1; i++) { var st = Math.max(1, Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 2.5)); for (var j = 0; j < st; j++) fein.push([p[i][0] + (p[i + 1][0] - p[i][0]) * j / st, p[i][1] + (p[i + 1][1] - p[i][1]) * j / st]); }
      fein.push(p[p.length - 1]); p = fein;
    }
    for (i = 0; i < p.length; i++) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      for (var k = 0; k <= q; k++) { var s = (k / q - 0.5) * breit, x = p[i][0] + nx * s, z = p[i][1] + nz * s; pos.push(x, o.fest !== undefined ? o.fest : hoehe(x, z) + hoch, z); }
      if (i < p.length - 1 && !(o.striche && i % 2)) for (k = 0; k < q; k++) { var v = i * (q + 1) + k; idx.push(v, v + 1, v + q + 1, v + 1, v + q + 2, v + q + 1); }
    }
    var geo = new THREE.BufferGeometry(), uvs = [];
    for (i = 0; i < p.length; i++) for (k = 0; k <= q; k++) uvs.push(k / q, i);
    if (pfad) { var F = aufBodenLegen(pos, uvs, idx, hoch); pos = F.pos; uvs = F.uv; idx = F.idx; }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, o.material || NATUR.koernig(new THREE.MeshStandardMaterial({ color: farbe, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 - (o.vorn || 0), polygonOffsetUnits: -2 - (o.vorn || 0) * 2 }), o.striche ? 0 : 1.2));
    m.receiveShadow = true; szene.add(m);
    return m;
  }
  // Im Wald schweben kleine Lichtpunkte durch die Luft (Blütenstaub und Mücken im Sonnenlicht), abends und nachts sind es
  // Glühwürmchen. Sie sind immer rund um die Figur und werden nur gezeigt, wenn man im Wald ist. Ein Zeichenaufruf.
  var waldLicht = null;
  function waldLichtSchritt(dt, zeit, x, z, tief) {
    if (!waldLicht) {
      if (tief < 0.05 || !szene) return;
      var n = 150, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(), cv = document.createElement('canvas'); cv.width = cv.height = 32;
      var g2 = cv.getContext('2d'), gr = g2.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g2.fillStyle = gr; g2.fillRect(0, 0, 32, 32);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      waldLicht = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff2b0 }));
      waldLicht.frustumCulled = false; waldLicht.userData.saat = [];
      for (var i = 0; i < n; i++) waldLicht.userData.saat.push([Math.random() * 28 - 14, 0.3 + Math.random() * 4.2, Math.random() * 28 - 14, Math.random() * 6.283]);
      szene.add(waldLicht);
    }
    var dunkel = nacht || WETTER.istNacht(), M2 = waldLicht.material, y0 = hoehe(x, z);
    M2.opacity += ((tief > 0.05 ? Math.min(1, tief * 2) * (dunkel ? 1 : 0.6) : 0) - M2.opacity) * Math.min(1, dt * 1.5);
    waldLicht.visible = M2.opacity > 0.02;
    if (!waldLicht.visible) return;
    M2.color.setHex(dunkel ? 0xd8ff70 : 0xfff2b0); M2.size = dunkel ? 0.22 : 0.14;
    var S = waldLicht.userData.saat, P = waldLicht.geometry.attributes.position;
    for (var k = 0; k < S.length; k++) {
      var q = S[k], px = x + ((q[0] + Math.sin(zeit * 0.31 + q[3]) * 1.2 - x % 28 + 28 + 14) % 28) - 14, pz = z + ((q[2] + Math.cos(zeit * 0.27 + q[3] * 1.7) * 1.2 - z % 28 + 28 + 14) % 28) - 14;
      P.setXYZ(k, px, y0 + q[1] + Math.sin(zeit * 0.6 + q[3] * 3) * 0.3, pz);
    }
    P.needsUpdate = true;
  }
  function sperre(x, z, r) { kreise.push([x, z, r]); }
  // Ein Haus als Kasten: Mitte, Drehung, Breite (quer) und Tiefe. Daran bleibt man genau an der Wand stehen, auch an den Ecken.
  var kaesten = {};
  function sperreKasten(x, z, dreh, b, t) {
    var K = [x, z, Math.cos(dreh), Math.sin(dreh), b / 2, t / 2], rr = Math.hypot(b, t) / 2 + 2;
    for (var i = Math.floor((x - rr) / 16); i <= Math.floor((x + rr) / 16); i++) for (var k = Math.floor((z - rr) / 16); k <= Math.floor((z + rr) / 16); k++) (kaesten[i + ',' + k] = kaesten[i + ',' + k] || []).push(K);
  }
  function kastenGrenze(r, rad) {
    var L = kaesten[Math.floor(r.x / 16) + ',' + Math.floor(r.z / 16)];
    if (!L) return;
    for (var i = 0; i < L.length; i++) {
      var K = L[i], dx = r.x - K[0], dz = r.z - K[1], u = dx * K[2] - dz * K[3], v = dx * K[3] + dz * K[2], hu = K[4] + rad, hv = K[5] + rad;
      if (Math.abs(u) >= hu || Math.abs(v) >= hv) continue;
      if (hu - Math.abs(u) < hv - Math.abs(v)) u = u < 0 ? -hu : hu; else v = v < 0 ? -hv : hv;       // zur nächsten Wand hinaus
      r.x = K[0] + u * K[2] + v * K[3]; r.z = K[1] - u * K[3] + v * K[2];
    }
  }
  function baum(x, z, r) { var k = Math.floor(x / 8) + ',' + Math.floor(z / 8); (baumRaster[k] = baumRaster[k] || []).push([x, z, r]); }
  function echterBaum(x, z, r, stamm, krone) { baum(x, z, r); ANBINDEN.melde(x, z, stamm || r * 0.75, krone); }          // hier kann man ein Pferd anbinden (js/anbinden.js)
  function frei(x, z, r) {              // steht hier schon etwas?
    if (Math.hypot(x - HU.x, z - HU.z) < 6 + r) return false;          // rund um die Waldhütte bleibt Platz
    for (var i = 0; i < kreise.length; i++) if (Math.hypot(x - kreise[i][0], z - kreise[i][1]) < kreise[i][2] + r) return false;
    return true;
  }

  // Linien von Bach, Straße und Wegen (braucht auch das Fernbild vom Hof aus)
  function daten() {
    if (fluss) return;
    fluss = linie(FLUSS); strasse = linie(STRASSE); radweg = neben(strasse, 6.75);
    for (var k in WEGE) linien[k] = linie(WEGE[k], k === 'runde');
  }
  var fWeg = new THREE.Color(0xc9b386), f2 = new THREE.Color(), fRand = new THREE.Color();
  function bodenFarbe(x, z, h, c) {
    var w = wald(x, z), fe = inFeld(x, z, 0);
    if (h < WASSER + 0.05) c.setHex(0xcdbb8a).lerp(f2.setHex(0x2c4a3c), Math.max(0, Math.min(1, (WASSER - h) / 1.6)));      // unter Wasser: am Ufer heller Sand, zur Mitte dunkler Grund
    else if (h < WASSER + 0.3) c.setHex(0xa8946a);                // nasser Sand am Ufer
    else if (h < WASSER + 0.7) c.setHex(0xa8946a).lerp(f2.setHex(0x86b85c), (h - WASSER - 0.3) / 0.4);
    else {
      c.setHex(0x78c456).lerp(f2.setHex(0x4f9a3e), Math.max(0, Math.min(1, (h - 1.5) / 9)));
      if (w) c.lerp(f2.setHex(0x4a7f38), 0.55 * w);
      if (fe) { c.setHex(fe[4]); if (fe[5] === 'acker' || fe[5] === 'weizen') c.multiplyScalar(0.9 + 0.1 * Math.sin(x * 2.4)); }
      c.lerp(fWeg, glatt(3.0, 1.2, wegAbstand(x, z, 4)));
      c.lerp(f2.setHex(0x8f9198), glatt(6.5, 4.6, strasse.abstand(x, z, 8)));
    }
    c.multiplyScalar(0.9 + HERDE.rausch(x * 0.15, 3, z * 0.15, 6) * 0.2);
    // zum Rand hin geht die Farbe in die des großen Lands über (js/land.js) – sonst sieht man dort eine gerade Kante in der Wiese
    var Ql = LAND.Q, rd = Math.min(x - Ql.x0, Ql.x1 - x, z - Ql.z0, Ql.z1 - z);
    if (rd < 36 && h > WASSER + 0.7) { LAND.farbe(x, z, h, fRand); c.lerp(fRand, Math.max(0, Math.min(1, 1 - rd / 36))); }
    return c;
  }
  // Das Ausrittgelände von weitem (für den Hof): grober Boden, See, Bach und einfache Bäume. Nichts zum Anfassen.
  function fernbild(ziel, o) {
    o = o || {};
    daten();
    var G = new THREE.Group(); G.position.set(o.dx || 0, o.dy || 0, o.dz || 0); ziel.add(G);
    var ohne = o.ohne || [], Z = 8, nx = HALB * 2 / Z, x0 = MITTE[0] - HALB, z0 = MITTE[1] - HALB, pos = [], col = [], c = new THREE.Color(), i, k, H = [], F = [];
    function weg(x, z) { return ohne.some(function (R) { return x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1; }); }
    for (k = 0; k <= nx; k++) for (i = 0; i <= nx; i++) { var x = x0 + i * Z, z = z0 + k * Z, h = boden(x, z); H.push(h); bodenFarbe(x, z, h, c); F.push(c.r, c.g, c.b); }
    function ecke(ii, kk) { var j = kk * (nx + 1) + ii; pos.push(x0 + ii * Z, H[j], z0 + kk * Z); col.push(F[j * 3], F[j * 3 + 1], F[j * 3 + 2]); }
    for (k = 0; k < nx; k++) for (i = 0; i < nx; i++) {
      if (weg(x0 + (i + 0.5) * Z, z0 + (k + 0.5) * Z)) continue;
      ecke(i, k); ecke(i, k + 1); ecke(i + 1, k); ecke(i + 1, k); ecke(i, k + 1); ecke(i + 1, k + 1);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; G.add(m);
    var wm = new THREE.MeshStandardMaterial({ color: 0x3f97d6, roughness: 0.15 });
    var see = new THREE.Mesh(new THREE.CircleGeometry(SEE[2] + 12, 32), wm); see.rotation.x = -Math.PI / 2; see.position.set(SEE[0], WASSER, SEE[1]); G.add(see);
    var fl = LAND.band(fluss, 17, wm, function () { return WASSER; }); G.add(fl);
    var st = LAND.band(strasse, 8.4, new THREE.MeshStandardMaterial({ color: 0x7d8088, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), function (q) { return Math.max(boden(q[0], q[1]), 0.46) + 0.09; }); G.add(st);      // über den Fluss: so hoch wie die Brücke
    // einfache Bäume, so dicht wie im Ausritt
    var zf = 23, liste = [];
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    for (i = 0; i < 6000 && liste.length < 900; i++) {
      var bx = RAND.x0 + zuf() * (RAND.x1 - RAND.x0), bz = RAND.z0 + zuf() * (RAND.z1 - RAND.z0), dicht = wald(bx, bz);
      if (zuf() > (dicht ? dicht * 0.6 : 0.03)) continue;
      var hh = boden(bx, bz);
      if (hh < 0.5 || weg(bx, bz) || wegAbstand(bx, bz, 8) < 4 || strasse.abstand(bx, bz, 9) < 8.5 || inFeld(bx, bz, 3)) continue;
      liste.push([bx, hh - 0.1, bz, 1.2 + zuf() * 1.3, zuf() < (bz > 120 ? 0.6 : 0.45) ? 1 : 0]);
    }
    G.add(LAND.baeume(liste));
    return G;
  }

  function baue() {
    var i, k, zf = 11;
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    baut = true;
    szene = new THREE.Scene(); waldLicht = null;
    sonne = BAU.licht(szene, { schatten: 42, nebelNah: 140, nebelFern: 700, himmel: 0xa9d8f2 });
    kamera = REITEN.neueKamera(); kamera.far = 3400; kamera.updateProjectionMatrix();
    daten();
    // Brücken: Holzbrücke am Bachweg, Straßenbrücke
    [[linien.bach, 3.4, 20, 'holz'], [strasse, 9, 24, 'stein'], [radweg, 3.5, 25, 'holz']].forEach(function (e) {
      var best = 1e9, nr = 0;
      e[0].p.forEach(function (q, j) { var a = fluss.abstand(q[0], q[1], 40); if (a < best) { best = a; nr = j; } });
      var a = e[0].p[nr - 1], b = e[0].p[nr + 1], q = e[0].p[nr], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      bruecken.push({ x: q[0], z: q[1], rx: (b[0] - a[0]) / l, rz: (b[1] - a[1]) / l, lang: e[2], breit: e[1], y: 0, art: e[3] });
    });
    bruecken.forEach(function (b) { b.y = 0; b.y = Math.max(0.55, (boden(b.x + b.rx * b.lang / 2, b.z + b.rz * b.lang / 2) + boden(b.x - b.rx * b.lang / 2, b.z - b.rz * b.lang / 2)) / 2); });

    // ----- der Boden mit Farben: Wiese, Waldboden, Felder, Wege, Ufer -----
    var N = 256, geo = new THREE.PlaneGeometry(HALB * 2, HALB * 2, N, N);
    geo.rotateX(-Math.PI / 2); geo.translate(MITTE[0], 0, MITTE[1]);
    var pos = geo.attributes.position, farben = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i), h = boden(x, z);
      pos.setY(i, h);
      bodenFarbe(x, z, h, c);
      farben[i * 3] = c.r; farben[i * 3 + 1] = c.g; farben[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    geo.computeVertexNormals();
    // Der Boden wird in 4 x 4 Stücke geteilt (alle teilen sich dieselben Punkte): So malt die Grafikkarte nur die Stücke,
    // die im Bild sind. Wo der Hof steht, bringt er seinen eigenen Boden mit (js/hof.js): dort bleibt ein Loch.
    var idx = geo.index.array, HRl = LAND.HOFR, TEIL = 4, jeTeil = N / TEIL, teileB = [], bodenMat = NATUR.koernig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    for (i = 0; i < idx.length; i += 3) {
      var cx = (pos.getX(idx[i]) + pos.getX(idx[i + 1]) + pos.getX(idx[i + 2])) / 3, cz = (pos.getZ(idx[i]) + pos.getZ(idx[i + 1]) + pos.getZ(idx[i + 2])) / 3;
      if (cx > HRl.x0 && cx < HRl.x1 && cz > HRl.z0 && cz < HRl.z1) continue;
      var tn = Math.min(TEIL - 1, Math.floor((cx - (MITTE[0] - HALB)) / (HALB * 2) * TEIL)) + TEIL * Math.min(TEIL - 1, Math.floor((cz - (MITTE[1] - HALB)) / (HALB * 2) * TEIL));
      var TB = teileB[tn] = teileB[tn] || { i: [], y0: 1e9, y1: -1e9 };
      TB.i.push(idx[i], idx[i + 1], idx[i + 2]);
      for (k = 0; k < 3; k++) { var py = pos.getY(idx[i + k]); if (py < TB.y0) TB.y0 = py; if (py > TB.y1) TB.y1 = py; }
    }
    teileB.forEach(function (TB, tn) {
      if (!TB) return;
      var g2 = new THREE.BufferGeometry(), br = HALB * 2 / TEIL;
      g2.setAttribute('position', geo.attributes.position); g2.setAttribute('normal', geo.attributes.normal); g2.setAttribute('color', geo.attributes.color);
      g2.setIndex(TB.i);
      var mx2 = MITTE[0] - HALB + (tn % TEIL + 0.5) * br, mz2 = MITTE[1] - HALB + (Math.floor(tn / TEIL) + 0.5) * br, my2 = (TB.y0 + TB.y1) / 2;
      g2.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx2, my2, mz2), Math.hypot(br * 0.71, (TB.y1 - TB.y0) / 2) + 1);
      var m2 = new THREE.Mesh(g2, bodenMat); m2.receiveShadow = true; szene.add(m2);
    });
    // rundherum: das große Land mit Flüssen, Straßen, Dörfern, Bauernhöfen und Wäldern (js/land.js)
    landG = LAND.baue(szene, { ohne: [LAND.Q, LAND.HOFR], hof: true, sperre: baum, baum: echterBaum, sperreKasten: sperreKasten });
    // Leben in den Dörfern: Markt, Einwohner, Einkaufen, Botengänge (js/dorfleben.js)
    DORF.baue({ szene: szene, hoehe: hoehe, sperre: baum, klebe: klebe, tipp: function (t, sek) { tipp(t, sek); }, lohn: lohn,
      karte: function (html, knoepfe) { if (modus !== 'karte') dorfVorher = modus; dorfOffen = true; modus = 'karte'; M.eigen = 0; M.wunsch = 0; KERN.zeigeKarte('mitte', html, knoepfe); },
      zu: function () { KERN.schliesseKarte(); dorfOffen = false; if (modus === 'karte') modus = dorfVorher; },
      pferd: function () { return mitPferd ? mein : null; },
      iss: function () { if (modus === 'fuss') pose('essen', 2.4); },
      streichle: function () { if (modus === 'fuss') pose('streicheln', 2.2); },
      steigeAb: function () { steigeAb(true); },
      frisst: function () { meins.setzeKopfTief(1); dorfFrisst = 3; } });
    leben = LEBEN.welt({ szene: szene, hoehe: fussHoehe, frei: function (x, z) { var r = { x: x, z: z, radius: 0.35 }; grenze(r); return Math.abs(r.x - x) + Math.abs(r.z - z) < 0.02; } });      // viele Menschen in Dörfern, auf Höfen und bei Festen (js/leben.js)
    STADT.baue({ szene: szene, hoehe: hoehe, huellen: landG.userData.stadtHuellen });        // Läden, Café und Feste in der Altstadt (js/stadtleben.js)
    // Pferde, die in ein neues Zuhause gezogen sind, stehen auf der Weide ihres Hofs (js/stallbau.js)
    HAFEN.baue({ szene: szene, hoehe: hoehe });        // der Fährhafen (js/hafen.js)
    STALLBAU.landBaue({ szene: szene, hoehe: hoehe,
      karte: function (html, knoepfe) { if (modus !== 'karte') dorfVorher = modus; dorfOffen = true; modus = 'karte'; M.eigen = 0; M.wunsch = 0; KERN.zeigeKarte('mitte', html, knoepfe); },
      zu: function () { KERN.schliesseKarte(); dorfOffen = false; if (modus === 'karte') modus = dorfVorher; } });
    NATUR.berge(szene, MITTE[0], MITTE[1], 1900, 4);
    himmel = NATUR.himmel(szene, { voegel: 4, hoch: 22 });
    // Wasser: See und Bach
    var wm = NATUR.wasser('band');
    var wasser = new THREE.Mesh(new THREE.CircleGeometry(SEE[2] + 12, 40), NATUR.wasser());
    wasser.rotation.x = -Math.PI / 2; wasser.position.set(SEE[0], WASSER, SEE[1]); szene.add(wasser);
    band(fluss, 17, 0, 0, { fest: WASSER, material: wm, quer: 1 });
    // Wege und Straße
    for (k in linien) band(linien[k], k === 'tor' || k === 'osten' ? 4 : 2.6, k === 'osten' ? 0xb5a684 : 0xd2bd8e, 0.025);        // „osten“ ist der Forstweg in den großen Wald: so breit und so gefärbt wie drüben
    band(radweg, 2.6, 0xb98a72, 0.05, { vorn: 1 });                                           // Fuß- und Radweg neben der Straße
    band(strasse, 8.4, 0x7d8088, 0.09, { quer: 4, vorn: 1 });
    band(strasse, 0.3, 0xffffff, 0.12, { quer: 1, striche: true, vorn: 2 });
    bruecken.forEach(function (b) {
      var g = new THREE.Group(); g.position.set(b.x, b.y, b.z); g.rotation.y = Math.atan2(b.rx, b.rz); szene.add(g);
      var holz = b.art === 'holz';
      BAU.kasten(b.breit, 0.3, b.lang, holz ? 0x9a6b3f : 0x9a9488, g, 0, -0.17, 0);
      [-1, 1].forEach(function (s) {
        BAU.kasten(0.14, 0.12, b.lang, holz ? 0x7a4a2a : 0xb9b2a4, g, s * (b.breit / 2 - 0.08), 1.0, 0);
        for (var j = 0; j <= 6; j++) BAU.kasten(0.14, 1.0, 0.14, holz ? 0x7a4a2a : 0xb9b2a4, g, s * (b.breit / 2 - 0.08), 0.5, -b.lang / 2 + j * b.lang / 6);
        if (!holz) BAU.kasten(0.3, 2.2, b.lang * 0.55, 0x8a857a, g, s * (b.breit / 2 - 0.3), -1.3, 0);
      });
      if (holz) for (var j = 0; j < 3; j++) [-1, 1].forEach(function (s) { BAU.walze(0.16, 0.16, 2.4, 0x6b4a2a, g, s * (b.breit / 2 - 0.2), -1.2, (j - 1) * b.lang * 0.3, 7); });
      klebe(g);              // alle Bretter und Pfosten zu einer Form: ein Zeichenaufruf statt etwa 20
    });

    baueOrte(zuf);
    baueFelder(zuf);
    baueSpiele(zuf);

    // ----- Bäume: dichte Wälder, lichte Baumgruppen auf den Wiesen. Wege, Wasser, Felder und Plätze bleiben frei. -----
    var liste = [];
    for (i = 0; i < 9000 && liste.length < 1250; i++) {
      var bx = RAND.x0 - 14 + zuf() * (RAND.x1 - RAND.x0 + 28), bz = RAND.z0 + zuf() * (RAND.z1 - RAND.z0 + 14), dicht = wald(bx, bz, true);
      if (zuf() > (dicht ? dicht * 0.6 : 0.045)) continue;
      var hh = boden(bx, bz), fr = wegAbstand(bx, bz, 12);
      if (hh < 0.5 || fr < (dicht ? 3.6 : 9) || strasse.abstand(bx, bz, 9) < 8.5 || fluss.abstand(bx, bz, 12) < 11 || inFeld(bx, bz, 4)) continue;
      if (Math.hypot(bx - START[0], bz - START[1]) < 24 || Math.hypot(bx + 72, bz + 48) < 27 || (bx < -95 && bx > -200 && bz < -70 && bz > -106) || !frei(bx, bz, 2.2)) continue;
      var gr = (dicht ? 1.05 : 0.9) + zuf() * (dicht ? 1.5 : 1.1);
      var fichte = zuf() < (dicht ? (bz > 120 ? 0.62 : 0.5) : 0.2);
      if (fr < 1.5 + 1.95 * gr) fichte = false;          // eine Fichte reicht mit ihren Zweigen weit herum: dicht am Weg steht lieber ein Laubbaum
      liste.push([bx, hh - 0.1, bz, gr, fichte ? 1 : 0]);
      baum(bx, bz, 0.34 * gr);
    }
    // der Wald um den See: eigene Runde, damit er nicht den übrigen Wäldern die Bäume wegnimmt
    var seeFern = [], zsw = 9173;
    function zs() { zsw = (zsw * 16807) % 2147483647; return zsw / 2147483647; }     // eigener Zufall: der Rest des Geländes bleibt genau wie vorher
    for (i = 0; i < 5000 && seeFern.length < 640; i++) {
      var sw2 = zs() * 6.283, se2 = Math.sqrt(900 + zs() * 6844), wx = SEE[0] + Math.sin(sw2) * se2, wz = SEE[1] + Math.cos(sw2) * se2 / 1.25, sd = seeWald(wx, wz);
      if (zs() > sd * 0.75) continue;
      var wh = boden(wx, wz);
      if (wh < 0.4 || wegAbstand(wx, wz, 12) < 3.4 || fluss.abstand(wx, wz, 12) < 9 || Math.hypot(wx - START[0], wz - START[1]) < 24 || !frei(wx, wz, 2.2)) continue;
      if ((baumRaster[Math.floor(wx / 8) + ',' + Math.floor(wz / 8)] || []).some(function (b) { return Math.hypot(b[0] - wx, b[1] - wz) < 2.6; })) continue;
      var hochB = zs() < 0.55;          // gut die Hälfte sind sehr hohe Bäume, dazwischen junge, kleine
      seeFern.push([wx, wh - 0.15, wz, hochB ? 0.75 + zs() * 0.55 : 0.55 + zs() * 0.6, (zs() < 0.4 ? 1 : 0) + (hochB ? 2 : 0)]); var sb = seeFern[seeFern.length - 1]; echterBaum(wx, wz, hochB ? 0.45 : 0.3, [0.25, 0.17, 0.42, 0.35][sb[4]] * sb[3], sb[4] === 1 ? 1.8 * sb[3] : 0);
    }
    // die einfachen Waldbäume aus js/land.js (zwei Zeichenaufrufe, wenige Dreiecke): die schönen 3D-Bäume wären hier zu teuer
    szene.add(LAND.baeume(seeFern));
    liste.push([41, boden(41, -37) - 0.2, -37, 3.6, 7]); baum(41, -37, 1.3);      // die alte Eiche
    // in Stücke teilen: so zeichnet der Rechner nur die Bäume, die man gerade sieht
    var teile = {};
    liste.forEach(function (b) { var key = Math.floor(b[0] / 96) + ',' + Math.floor(b[2] / 96); (teile[key] = teile[key] || []).push(b); });
    for (k in teile) {
      var g = BAU.wald(teile[k], { fern: true, stamm: function (b, r, krone) { ANBINDEN.melde(b[0], b[2], r, krone); } }), mx = 0, mz = 0;
      teile[k].forEach(function (b) { mx += b[0]; mz += b[2]; });
      szene.add(g); stuecke.push({ g: g, x: mx / teile[k].length, z: mz / teile[k].length });
    }
    // Felsen und Büsche
    var felsen = [], buesche = [];
    for (i = 0; i < 1400 && (felsen.length < 26 || buesche.length < 120); i++) {
      var qx = RAND.x0 + zuf() * (RAND.x1 - RAND.x0), qz = RAND.z0 + zuf() * (RAND.z1 - RAND.z0), qh = boden(qx, qz), qf = wegAbstand(qx, qz, 50), qg = zuf();
      if (qh < 0.5 || qf < 4.5 || qf > 46 || strasse.abstand(qx, qz, 8) < 7 || inFeld(qx, qz, 2) || Math.hypot(qx - START[0], qz - START[1]) < 16 || !frei(qx, qz, 2.5) || (qx < -95 && qx > -200 && qz < -70 && qz > -106)) continue;
      var nah = (baumRaster[Math.floor(qx / 8) + ',' + Math.floor(qz / 8)] || []).some(function (b) { return Math.hypot(b[0] - qx, b[1] - qz) < 2.2; });
      if (nah) continue;
      if (i % 5 === 0 && felsen.length < 26) { felsen.push([qx, qh - 0.25, qz, 0.7 + qg * 1.5, 0, qg * 6]); baum(qx, qz, 0.5 + qg * 0.9); }
      else if (buesche.length < 120) { buesche.push([qx, qh - 0.1, qz, 0.75 + qg * 0.7, 0, qg * 6]); baum(qx, qz, 0.55); }
    }
    szene.add(BAEUME.felsen(felsen));
    szene.add(BAEUME.wald(buesche.map(function (b) { return [b[0], b[1], b[2], b[3] * 1.15, 4, b[5]]; }), { fern: true }));

    // ----- Schilder und Sterne über den Orten -----
    ORTE.forEach(function (o) {
      var y = Math.max(WASSER, hoehe(o[2], o[3]));
      var s = BAU.schwebeText(o[1], 0.8, { schrift: 44 }); s.position.set(o[2], y + 7.4, o[3]); szene.add(s);
      var stern = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xffd23c }));
      stern.position.set(o[2], y + 4.6, o[3]); szene.add(stern);
      marken.push({ id: o[0], schild: s, stern: stern, y: y + 4.6, x: o[2], z: o[3] });
    });
    [[4.5, -96, '🌊 See · 🌳 Wald · 🌾 Felder'], [-44, -84, '🏇 Slalomwiese'], [6, 156, '🌲 Großer Wald'], [-10, 157, '🌾 Felder · 🏘️ Dorf'], [90, 8, '🌬️ Zur Windmühle'], [-76, -38, '🌉 Zum Bach'], [5, 108, '🚜 Achtung, Straße!'], [-4, 132, '🏡 Zum Pferdehof']].forEach(function (e, n) {
      var w = BAU.wegweiser(e[2], { hoehe: 0.55, fuss: 1.7 }); w.position.set(e[0], hoehe(e[0], e[1]), e[1]); w.rotation.y = n * 0.9; szene.add(w); sperre(e[0], e[1], 0.5);
    });
    szene.add(HAFEN.schild(-5, hoehe(-5, 109), 109, [-60, 109])); sperre(-5, 109, 0.5);          // an der Landstraße geht es rechts zum Hafen

    // ----- Äpfel am Weg, Hufeisen und Pilze -----
    var ag = new THREE.SphereGeometry(0.22, 8, 6), am = new THREE.MeshStandardMaterial({ color: 0xd11f3a, roughness: 0.5 });
    ['runde', 'sued', 'wald', 'feld', 'bach', 'muehle'].forEach(function (name) {
      var p = linien[name].p;
      for (var j = 6; j < p.length - 4; j += 9 + Math.floor(zuf() * 6)) {
        var ax = p[j][0] + (zuf() - 0.5) * 4, az = p[j][1] + (zuf() - 0.5) * 4;
        if (boden(ax, az) < 0.2 || strasse.abstand(ax, az, 8) < 7) continue;
        var m = new THREE.Mesh(ag, am); m.castShadow = true; szene.add(m);
        aepfel.push({ netz: m, x: ax, z: az, y: hoehe(ax, az) + 1.0, da: true });
      }
    });
    var hg = new THREE.TorusGeometry(0.2, 0.055, 6, 14, Math.PI * 1.4), hm2 = new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x8a6a10, roughness: 0.3, metalness: 0.6 });
    [[52, 96], [-190, -40], [262, 190], [-268, 152], [150, 440], [-20, 300]].forEach(function (e) {
      var m = new THREE.Mesh(hg, hm2); m.rotation.z = Math.PI * 0.8; szene.add(m);
      hufeisen.push({ netz: m, x: e[0], z: e[1], y: boden(e[0], e[1]) + 0.9, da: true });
    });
    for (i = 0; i < 300 && pilze.length < 12; i++) {
      var px = 20 + zuf() * 250, pz = -60 + zuf() * 500;
      if (!wald(px, pz) || wegAbstand(px, pz, 16) > 13 || wegAbstand(px, pz, 16) < 2.5 || boden(px, pz) < 0.5) continue;
      var pg = new THREE.Group(); pg.position.set(px, boden(px, pz), pz); szene.add(pg);
      BAU.walze(0.05, 0.06, 0.16, 0xf4efe2, pg, 0, 0.08, 0, 7);
      BAU.netz(new THREE.SphereGeometry(0.13, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), pilze.length % 3 ? 0xa9432f : 0xb98a55, pg, 0, 0.14, 0);
      pilze.push({ g: pg, x: px, z: pz, da: true });
    }

    // ----- Pferde und Menschen -----
    meins = HERDE.bauePferd({ fell: 'brauner', saat: 4 }); szene.add(meins.wurzel);
    freund = HERDE.bauePferd({ fell: 'fuchs', saat: 31 }); szene.add(freund.wurzel);
    fohlenTier = HERDE.bauePferd({ fell: 'fuchs', saat: 23 }); fohlenTier.setzeSattel(false); fohlenTier.setzeZaum(false); szene.add(fohlenTier.wurzel);
    M = REITEN.neu(meins, { hufBoden: hufBoden, hoehe: hoehe, grenze: grenze, herde: true, drehung: 1.7, beschleunigung: 3.5 });
    F = REITEN.neu(freund, { hufBoden: hufBoden, hoehe: hoehe, grenze: grenze, herde: true, drehung: 2.2, laut: 0.4, beschleunigung: 4.5 });
    ich = baueFigur(KERN.spieler().outfit, { helm: true }); szene.add(ich.wurzel);
    radBild = RAD.baue(szene);              // dein Fahrrad (js/fahrrad.js)
    freundin = baueFigur({ jacke: '#c0392b', hose: '#f4f1e8', stiefel: '#2a1c12', haare: '#5a3a1e', helm: '#1c1c1c', frisur: 'zoepfe', art: 'maedchen' }, { helm: true }); szene.add(freundin.wurzel);
    I = { x: 0, z: 0, kurs: 0, phase: 0, tempo: 0, sitzt: null, pose: null, poseZeit: 0 };
    B = { x: 0, z: 0, kurs: 0, phase: 0 };
    FO = { x: 0, z: 0, kurs: 0, tempo: 0, phase: 0, ziel: [0, 0], warte: 0, sprung: -1 };
    strick = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x3a2a1c }));
    strick.frustumCulled = false; strick.visible = false; szene.add(strick);
    gebaut = true;
    // Der Hof gehört zum Bild dazu (js/verbund.js): gleich mitbauen, auch wenn man vom Menü aus losreitet
    try { WELTEN.hof.vorbauen(); } catch (f) { TECHNIK.merke(f, 'Hof vorbauen'); }
  }
  // ---------- Das Land als Gast: Man ist auf dem Hof und sieht das Land von dort (js/verbund.js) ----------
  var gastKam = { position: new THREE.Vector3() }, gastTeile = null, kamNah = 0;
  var leben = null;            // die vielen Menschen (js/leben.js)
  function alsGast(an) {
    if (leben) leben.zeige(!an);
    if (!gebaut) return;
    sonne.sonne.visible = !an; sonne.hemi.visible = !an;          // Sonne und Himmelslicht bringt der Wirt mit
    if (sonne.regen) sonne.regen.linien.visible = false;
    // Reiterin, Freundin und Pferde vom Ausritt stehen nicht herum, wenn man auf dem Hof ist
    if (!gastTeile) gastTeile = [ich.wurzel, freundin.wurzel, meins.wurzel, freund.wurzel, fohlenTier.wurzel, strick];
    gastTeile.forEach(function (t) { if (an) { t.userData.gastWar = t.visible; t.visible = false; } else if (t.userData.gastWar !== undefined) { t.visible = t.userData.gastWar; t.userData.gastWar = undefined; } });
    if (an) szene.userData.tief = 0;       // vom Hof aus gesehen steht kein Zaun rund um den Hof
  }
  // Ist die Herde so weit weg, dass man sie kaum sieht? Dann wird sie nicht gemalt.
  function herdeWeg(H, e) {
    var weg = e > (H.art === 'hase' || H.art === 'fuchs' || H.art === 'storch' ? 130 : 220);
    if (weg) H.tiere.forEach(function (T) { T.g.visible = false; if (T.modell) T.modell.ruhe(); });
    return weg;
  }
  // jedes Bild, solange man auf dem Hof ist: nur zeigen, was von dort in Sicht ist; Himmel, Wolken und Vögel ziehen weiter
  // kx, ky, kz: die Kamera in Land-Metern; wirt: die Szene des Hofs (ihr Licht und ihr Dunst gelten)
  function gastSchritt(dt, z, kx, ky, kz, wirt) {
    if (!gebaut) return;
    zeit = z;
    sicht(kx, kz, wirt.fog ? wirt.fog.far : 520);
    LAND.schritt(landG, dt, kx, kz);
    gastKam.position.set(kx, ky, kz);
    zeigeRad(dt);
    himmel.schritt(dt, z, gastKam, kx, kz, wirt);
    // vom Hof aus gesehen stehen die Tiere draußen und grasen
    herden.forEach(function (H) {
      if (herdeWeg(H, Math.hypot(kx - H.x, kz - H.z))) return;
      H.tiere.forEach(function (T, n) { T.v = 0; T.g.visible = true; T.g.position.set(T.x, hoehe(T.x, T.z), T.z); T.g.rotation.y = T.kurs; T.schritt(dt, z, 0, ((z * 0.13 + n * 0.37) % 1) < 0.6); });
    });
  }
  // nur die Stücke von Land und Wald zeichnen, die in der Nähe der Kamera sind (das große Land: js/land.js)
  function sicht(kx, kz, fern) {
    LAND.sicht(landG, kx, kz, fern + 20);
    stuecke.forEach(function (s) {
      s.g.visible = Math.hypot(s.x - kx, s.z - kz) < Math.min(s.weit || 450, fern + 60);
      if (s.fertig || !s.g.visible) return;
      s.zahl = 0; s.g.traverse(function (t) { if (t.isInstancedMesh) { s.zahl++; if (!t.userData.knapp) { t.userData.knapp = true; t.computeBoundingSphere(); t.frustumCulled = true; } } });
      if (s.zahl > 6 || MODELLE3D.aus() || zeit - (s.t0 = s.t0 || zeit) > 30) s.fertig = true;
    });
  }

  // ---------- Wiesen: hohes Gras, Blumen und kleine Büsche an den Wegrändern ----------
  // In Stücken von 150 m, jedes wird nur aus der Nähe gemalt. Eigener Zufall, damit sonst alles liegen bleibt, wo es ist.
  function wiesenGras() {
    var z0 = 6151, F2 = [0xffffff, 0xffd93b, 0xf28ab8, 0x7fb2ef, 0xe5412d], teile = {}, n = 0;
    function zw() { z0 = (z0 * 16807) % 2147483647; return z0 / 2147483647; }
    for (var i = 0; i < 26000 && n < 2300; i++) {
      var x = RAND.x0 + zw() * (RAND.x1 - RAND.x0), z = RAND.z0 + zw() * (RAND.z1 - RAND.z0), a = wegAbstand(x, z, 26), u = zw();
      if (a < 2.4 || a > 24 || u > 1.15 - a / 26) continue;                                  // am Wegrand dicht, weiter weg lichter
      var y = boden(x, z);
      if (y < 0.35 || strasse.abstand(x, z, 7) < 6 || fluss.abstand(x, z, 7) < 6 || inFeld(x, z, 1) || !frei(x, z, 0.6)) continue;
      var key = Math.floor(x / 150) + ',' + Math.floor(z / 150), T = teile[key] = teile[key] || { B: NATUR.bewuchs(81 + n), x: 0, z: 0, n: 0 }, art = zw() < 0.16 ? 'gelb' : null, k;
      T.x += x; T.z += z; T.n++; n++;
      for (k = 0; k < 3; k++) T.B.halme(x + (zw() - 0.5) * 0.9, z + (zw() - 0.5) * 0.9, 1.0 + zw() * 0.8, art, y - 0.03);
      if (u < 0.24) { var f = F2[Math.floor(zw() * 5)]; for (k = 0; k < 4; k++) T.B.blume(x + (zw() - 0.5) * 1.3, z + (zw() - 0.5) * 1.3, f, 1.2 + zw() * 0.6, y - 0.03); }
    }
    for (var key2 in teile) { var T2 = teile[key2], g = new THREE.Group(); T2.B.fertig(g); szene.add(g); stuecke.push({ g: g, x: T2.x / T2.n, z: T2.z / T2.n, weit: 175 }); }
  }

  // ---------- Die Orte bauen ----------
  function baueOrte(zuf) {
    var i;
    // Blumenwiese
    var BL = NATUR.bewuchs(71), bf = [0xff6fae, 0xffe36b, 0xffffff, 0xb07cff, 0xff8a3c];
    for (i = 0; i < 460; i++) {
      var w = zuf() * 6.283, e = Math.sqrt(zuf()) * 25, fx = -72 + Math.sin(w) * e, fz = -48 + Math.cos(w) * e, fg = 1.3 + zuf() * 0.9, fy = boden(fx, fz) - 0.02;
      if (wegAbstand(fx, fz, 5) < 2.2) continue;
      // immer drei Blumen einer Farbe zusammen, dazwischen Gras
      for (var fb = 0; fb < 3; fb++) BL.blume(fx + Math.cos(fb * 2.1 + i) * 0.22, fz + Math.sin(fb * 2.1 + i) * 0.22, bf[i % 5], fg, fy);
      if (i % 2) BL.halme(fx + 0.2, fz - 0.15, 1.3, null, fy);
    }
    BL.fertig(szene);
    wiesenGras();
    baueHuette();
    // Picknickplatz: Decke, Korb
    var pk = new THREE.Group(); pk.position.set(-8, boden(-8, 52), 52); szene.add(pk);
    BAU.kasten(2.6, 0.04, 2.0, 0xe5412d, pk, 0, 0.06, 0).castShadow = false;
    for (i = 0; i < 4; i++) BAU.kasten(0.6, 0.045, 2.0, 0xffffff, pk, -0.98 + i * 0.66, 0.065, 0).castShadow = false;
    BAU.kasten(0.6, 0.4, 0.42, 0xb9843c, pk, 0.5, 0.26, 0.3); BAU.netz(new THREE.SphereGeometry(0.12, 8, 6), 0xd11f3a, pk, -0.4, 0.2, -0.2);
    BAU.netz(new THREE.SphereGeometry(0.12, 8, 6), 0x7cc35a, pk, -0.65, 0.2, 0.1);
    MODELLE3D.setze('picknickkorb', pk, { x: 0.45, y: 0.05, z: 0.3, dreh: 0.5, hoehe: 0.6, statt: pk.children.slice(-3) });
    // Aussichtshügel: Bank und Fahne. Gipfelkreuz auf dem höchsten Waldberg.
    var gp = new THREE.Group(); gp.position.set(58, boden(58, 80), 80); szene.add(gp);
    BAU.kasten(2.0, 0.1, 0.5, 0x9a6b3f, gp, 2.4, 0.5, 0); BAU.kasten(0.1, 0.5, 0.4, 0x7a4a2a, gp, 1.6, 0.25, 0); BAU.kasten(0.1, 0.5, 0.4, 0x7a4a2a, gp, 3.2, 0.25, 0);
    MODELLE3D.setze('bank', gp, { x: 2.4, z: -0.12, breite: 2.1, statt: gp.children.slice() });
    var fl = BAU.flagge(0xe84393, 4.5); fl.position.set(-2, 0, 0); gp.add(fl); sperre(60.4, 80, 0.9);
    var kz = new THREE.Group(); kz.position.set(219, boden(219, 334), 334); szene.add(kz);
    BAU.kasten(0.28, 5.2, 0.28, 0x6b4a2a, kz, 0, 2.6, 0); BAU.kasten(2.4, 0.28, 0.28, 0x6b4a2a, kz, 0, 4.0, 0);
    for (i = 0; i < 5; i++) BAU.netz(new THREE.DodecahedronGeometry(0.5 + (i % 3) * 0.2, 0), 0x8d9299, kz, Math.sin(i * 1.3) * 0.9, 0.2, Math.cos(i * 1.3) * 0.9);
    var bk = BAU.kasten(2.0, 0.1, 0.5, 0x9a6b3f, kz, -3.4, 0.5, 0.6); BAU.kasten(0.1, 0.5, 0.4, 0x7a4a2a, kz, -4.2, 0.25, 0.6); BAU.kasten(0.1, 0.5, 0.4, 0x7a4a2a, kz, -2.6, 0.25, 0.6);
    sperre(219, 334, 1.4);
    // Steg am See, Boot, Enten
    var ux = 0.8, uz = 0.6, kk = 31 / Math.hypot(ux, uz * 1.25);
    STEG = { x: SEE[0] + ux * kk, z: SEE[1] + uz * kk, w: Math.atan2(-ux, -uz) };
    var sg = new THREE.Group(); sg.position.set(STEG.x, 0, STEG.z); sg.rotation.y = STEG.w; szene.add(sg);
    BAU.kasten(1.6, 0.14, 9.6, 0x9a6b3f, sg, 0, 0.05, 4.3);
    for (i = 0; i < 4; i++) { BAU.walze(0.1, 0.1, 1.6, 0x7a4a2a, sg, -0.7, -0.5, 1 + i * 2.4, 6); BAU.walze(0.1, 0.1, 1.6, 0x7a4a2a, sg, 0.7, -0.5, 1 + i * 2.4, 6); }
    for (i = 0; i < 4; i++) {
      var en = new THREE.Group();
      BAU.netz(new THREE.SphereGeometry(0.28, 8, 6), i ? 0xffffff : 0x8a6a3c, en).scale.set(1, 0.7, 1.5);
      BAU.netz(new THREE.SphereGeometry(0.14, 8, 6), i ? 0xffffff : 0x2f7d3a, en, 0, 0.26, 0.3);
      BAU.netz(new THREE.ConeGeometry(0.05, 0.16, 5), 0xf08a24, en, 0, 0.24, 0.47).rotation.x = Math.PI / 2;
      MODELLE3D.setze('ente', en, { y: -0.1, hoehe: 0.52, statt: en.children.slice(), schatten: false });
      szene.add(en); enten.push({ g: en, w: i * 1.6, r: 5 + i * 2.2 });
    }
    var bp = stegPunkt(3.2, 5.5), boot = new THREE.Group(); boot.position.set(bp[0], WASSER + 0.12, bp[1]); boot.rotation.y = STEG.w + 0.4; szene.add(boot);
    BAU.kasten(1.2, 0.4, 3.2, 0x2d8fd0, boot, 0, 0, 0); BAU.kasten(1.0, 0.1, 2.9, 0xb9843c, boot, 0, 0.12, 0); BAU.kasten(1.1, 0.08, 0.3, 0x9a6b3f, boot, 0, 0.26, 0.2);
    MODELLE3D.setze('boot', boot, { y: -0.42, dreh: Math.PI / 2, breite: 3.6, statt: boot.children.slice() });
    SITZE = [{ x: -7.5, z: 52.4, pose: 'sitzen', kurs: 1.2, fx: 1.2, fz: -0.6, text: '🧺 Auf die Picknickdecke setzen', decke: true },
      { x: 60.4, z: 80.25, pose: 'bank', kurs: 0, fx: 0.75, fz: 0, text: '🪑 Auf die Bank setzen' }, { x: 215.6, z: 334.85, pose: 'bank', kurs: 0, fx: 0.75, fz: 0, text: '🪑 Auf die Gipfelbank setzen' }, muehlenSitz(), huetteSitz()].concat(TIEFWALD.sitze());
    baueLagerfeuer();
    baueKanu();
    // Steine, Wasserringe, Schwimmer und Fisch für die Spiele am See
    stein = BAU.netz(new THREE.SphereGeometry(0.09, 7, 5), 0x7d7f86, szene); stein.scale.y = 0.45; stein.visible = false;
    for (i = 0; i < 8; i++) {
      var rg = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      rg.rotation.x = -Math.PI / 2; rg.visible = false; szene.add(rg); wasserRinge.push({ g: rg, t: 9 });
    }
    schwimmer = new THREE.Group(); schwimmer.visible = false; szene.add(schwimmer);
    BAU.netz(new THREE.SphereGeometry(0.1, 8, 6), 0xe5412d, schwimmer, 0, 0.05, 0); BAU.netz(new THREE.SphereGeometry(0.085, 8, 6), 0xffffff, schwimmer, 0, -0.03, 0);
    fisch = BAU.netz(new THREE.SphereGeometry(0.2, 8, 6), 0xf39c12, szene); fisch.scale.set(0.45, 0.8, 1.6); fisch.visible = false;
    BAU.netz(new THREE.ConeGeometry(0.16, 0.22, 4), 0xf39c12, fisch, 0, 0, -0.26).rotation.x = -Math.PI / 2;
    // Schilf am See und am Bach
    var schilf = [];
    for (i = 0; i < 44; i++) {
      var sw = i / 44 * 6.283 + zuf() * 0.1, sr = SEE[2] + 12;
      while (sr > 6 && boden(SEE[0] + Math.sin(sw) * sr, SEE[1] + Math.cos(sw) * sr) > WASSER - 0.12) sr -= 0.4;
      var sx = SEE[0] + Math.sin(sw) * sr, sz = SEE[1] + Math.cos(sw) * sr;
      if (sr <= 6 || Math.hypot(sx - STEG.x, sz - STEG.z) < 11 || wegAbstand(sx, sz, 6) < 5 || i % 4 === 3) continue;
      schilf.push([sx, WASSER - 0.15, sz, 0.8 + zuf() * 0.6, 0, zuf() * 6]);
    }
    fluss.p.forEach(function (q, j) { if (j % 3 === 1 && wegAbstand(q[0], q[1], 14) > 12 && strasse.abstand(q[0], q[1], 14) > 12) schilf.push([q[0] + (j % 2 ? 4.4 : -4.4), WASSER - 0.15, q[1] + 1.5, 0.8 + zuf() * 0.6, 0, zuf() * 6]); });
    var SB = NATUR.bewuchs(51);
    schilf.forEach(function (b, n) { for (var h = 0; h < 6; h++) { var w = n * 1.3 + h * 2.4, e = h ? 0.35 + (h % 3) * 0.28 : 0; SB.halme(b[0] + Math.cos(w) * e, b[2] + Math.sin(w) * e, b[3] * (1.5 + (h % 2) * 0.4), 'schilf', b[1]); } });
    SB.fertig(szene);
    // Windmühle
    // Sie steht jetzt ein Stück neben dem Weg (vorher stand sie fast darauf), mit einem kleinen Mühlenhof davor: baueMuehlenhof
    var mu = new THREE.Group(); mu.position.set(MUEHLE.x, boden(MUEHLE.x, MUEHLE.z), MUEHLE.z); szene.add(mu);
    BAU.walze(3.2, 5, 16, 0xf3ead8, mu, 0, 8, 0, 10); BAU.netz(new THREE.ConeGeometry(4, 4, 10), 0x8a3324, mu, 0, 18, 0);
    muehlRad = new THREE.Group(); muehlRad.position.set(0, 15, 4.2); mu.add(muehlRad);
    for (i = 0; i < 4; i++) { var fg = new THREE.Group(); fg.rotation.z = i * Math.PI / 2; muehlRad.add(fg); BAU.kasten(0.4, 12, 0.2, 0x7a4a2a, fg, 0, 6.5, 0); BAU.kasten(2.6, 9, 0.1, 0xffffff, fg, 1.2, 7.6, 0); }
    mu.rotation.y = -1.9;
    MODELLE3D.setze('windmuehle', mu, { dreh: -Math.PI / 4, hoehe: 22, statt: mu.children.slice(), fertig: function () { muehlRad = null; } }); sperre(MUEHLE.x, MUEHLE.z, 6.5);
    baueMuehlenhof();
    // Dorf mit Kirche und Eisdiele
    var hausFarben = [0xfff3d6, 0xf7d9c4, 0xe9e4da, 0xffe9a8, 0xdfeaf5], dachFarben = [0xa9432f, 0x8a3324, 0x5b6f8f, 0x6b4a2a];
    [[-228, 392, 0.3], [-232, 416, 1.4], [-208, 428, 2.9], [-182, 420, -1.5], [-176, 396, -0.4], [-196, 446, 3.1], [-222, 444, 2.2]].forEach(function (e, n) {
      var b = 9 + (n % 3) * 1.5, t = 7 + (n % 2) * 2, h = 5 + (n % 3), hg = new THREE.Group(); hg.position.set(e[0], boden(e[0], e[1]) - 0.1, e[1]); hg.rotation.y = e[2]; szene.add(hg);
      BAU.kasten(b, h, t, hausFarben[n % 5], hg, 0, h / 2, 0);
      var dc = BAU.netz(new THREE.ConeGeometry(0.72, 1, 4), dachFarben[n % 4], hg, 0, h + 1.9, 0); dc.rotation.y = Math.PI / 4; dc.scale.set(b * 1.08, 3.8, t * 1.08);
      BAU.kasten(1.2, 2.2, 0.1, 0x6b4a2a, hg, 0, 1.1, t / 2 + 0.03);
      MODELLE3D.setze('dorfhaus', hg, { dreh: (n % 3) * Math.PI / 2, hoehe: h + 4.5, statt: hg.children.slice() }); sperre(e[0], e[1], 6.2);
    });
    var ki = new THREE.Group(); ki.position.set(-204, boden(-204, 404), 404); szene.add(ki);
    BAU.kasten(8, 8, 14, 0xf3ead8, ki, 0, 4, 2); BAU.kasten(5, 18, 5, 0xf3ead8, ki, 0, 9, -6); BAU.netz(new THREE.ConeGeometry(3.8, 8, 4), 0x5b6f8f, ki, 0, 22, -6).rotation.y = Math.PI / 4;
    MODELLE3D.setze('kirche', ki, { dreh: Math.PI, hoehe: 24, statt: ki.children.slice() }); sperre(-204, 404, 7.5);
    var eis = new THREE.Group(); eis.position.set(-200, boden(-200, 384), 384); eis.rotation.y = 2.6; szene.add(eis);
    BAU.kasten(2.2, 1.0, 1.1, 0xfff3d6, eis, 0, 0.5, 0); BAU.kasten(2.4, 0.08, 1.3, 0xff8fc0, eis, 0, 1.04, 0);
    [-1, 1].forEach(function (s) { BAU.walze(0.04, 0.04, 2.3, 0xffffff, eis, s * 1.05, 1.15, -0.5, 6); });
    var schirm = BAU.netz(new THREE.ConeGeometry(1.9, 0.7, 8), 0xff6fae, eis, 0, 2.6, 0);
    [0xff8fc0, 0xfff3c4, 0x8a5a33].forEach(function (f, n) { BAU.netz(new THREE.SphereGeometry(0.14, 8, 6), f, eis, -0.5 + n * 0.5, 1.2, 0.1); });
    var et = BAU.tafel('🍦 Eis', 0.5, { farbe: '#c2185b' }); et.position.set(0, 3.3, 0); eis.add(et); var et2 = et.clone(); et2.rotation.y = Math.PI; eis.add(et2);
    var eisfrau = baueFigur({ jacke: '#ffffff', hose: '#ff8fc0', stiefel: '#2a1c12', haare: '#d9a55a', frisur: 'dutt', art: 'frau' }, { helm: false });
    eisfrau.wurzel.position.set(0, 0, -0.9); eis.add(eisfrau.wurzel); eisfrau.setzePose('winken', true);
    sperre(-200, 384, 1.6);
    // der Pferdehof im Norden: Tor, Zaun und dahinter Stall und Wohnhaus
    // (das Tor selbst steht auf dem Hof, js/hof.js: von draußen liest man dort „Zum Pferdehof“)
    // der Zaun läuft rund um den Hof; Lücken für das Tor im Süden und die Zufahrt im Norden
    var HS = LAND.HOFSPERRE, zx = TORE_HOF.zufahrt[0];
    // Den Zaun rund um den Hof baut der Hof selbst (js/hof.js), er hängt hier mit im Bild
    // Stall, Wohnhaus, Zäune und alles andere auf dem Hof kommen vom Hof selbst: Seine Szene hängt hier mit im Bild (js/verbund.js)
    var zt0 = BAU.tafel('🏡 Reiterhof', 0.6, { grund: '#2f7d3a', farbe: '#ffffff', schrift: 60 }); zt0.position.set(zx + 3.2, boden(zx + 3.2, HS.z0 - 1) + 1.8, HS.z0 - 1); zt0.rotation.y = Math.PI; szene.add(zt0);
    var zt1 = BAU.tafel('👋 Gute Reise!', 0.6, { grund: '#2f7d3a', farbe: '#ffffff', schrift: 60 }); zt1.position.copy(zt0.position); zt1.position.z += 0.06; szene.add(zt1);      // die Rückseite, sonst stünde die Schrift vom Hof aus verkehrt herum da
  }

  // ---------- Tiefer Wald: Lagerfeuer, Zelt, Aussichtsturm und Hochsitz (die Bauten selbst: js/tiefwald.js) ----------
  var feuer = null, feuerAn = false;
  function baueLagerfeuer() {
    var F0 = TIEFWALD.FEUER, y = boden(F0.x, F0.z);
    feuer = new THREE.Group(); feuer.position.set(F0.x, y + 0.15, F0.z); feuer.visible = false; szene.add(feuer);
    TIEFWALD.schilder().forEach(function (S) {                 // die Schrift auf den Holzschildern im Wald (nur von vorn zu sehen, hinten ist das Brett)
      var t = BAU.tafel(S[4], S[5], { grund: '#f2e6c8', farbe: '#5a3212', schrift: 60 });
      t.material.side = THREE.FrontSide; t.position.set(S[0], boden(S[7] === undefined ? S[0] : S[7], S[8] === undefined ? S[1] : S[8]) + S[2], S[1]); t.rotation.y = S[3]; t.scale.setScalar(Math.min(1, S[6] / t.userData.breite)); szene.add(t);
    });
    feuer.flammen = [[0xff7a1a, 0.42, 1.1, 0, 0], [0xffb02e, 0.3, 0.85, 0.12, 0.08], [0xffe27a, 0.18, 0.6, -0.08, -0.05]].map(function (f) {
      var m = new THREE.Mesh(new THREE.ConeGeometry(f[1], f[2], 7), new THREE.MeshBasicMaterial({ color: f[0], transparent: true, opacity: 0.85, depthWrite: false }));
      m.position.set(f[3], f[2] / 2, f[4]); m.userData.h = f[2]; feuer.add(m); return m;
    });
    var glut = new THREE.Mesh(new THREE.CircleGeometry(0.55, 10), new THREE.MeshBasicMaterial({ color: 0xff5010 })); glut.rotation.x = -Math.PI / 2; glut.position.y = 0.02; feuer.add(glut);
  }
  function lagerfeuerSchritt(px, pz) {
    if (!feuer) return;
    feuer.visible = feuerAn && Math.hypot(px - TIEFWALD.FEUER.x, pz - TIEFWALD.FEUER.z) < 160;
    if (!feuer.visible) return;
    feuer.flammen.forEach(function (m, n) { var k = 0.8 + 0.25 * Math.sin(zeit * (11 + n * 3)) * Math.sin(zeit * (5.3 + n)); m.scale.set(1, k, 1); m.position.y = m.userData.h * k / 2; m.rotation.y = zeit * (1 + n); });
    if (Math.hypot(px - TIEFWALD.FEUER.x, pz - TIEFWALD.FEUER.z) < 12 && Math.random() < 0.02) KERN.ton(900 + Math.random() * 1400, 0.03, 'square', 0.02);    // knistern
  }
  function holzNass() { var w = STAND.daten.wetter; return w === 'regen' || w === 'gewitter'; }
  function feuerAnzuenden() {
    if (holzNass()) { KERN.meldung('🌧️ Das Holz ist zu nass. Warte, bis der Regen aufhört.', 'knapp'); return; }
    feuerAn = true; KERN.klang('perfekt');
    sage('Wie das knistert! Setz dich auf einen Baumstamm, dann backen wir Stockbrot.', 6);
    if (!getan.feuer) { getan.feuer = true; lohn(3, '🔥 Das Lagerfeuer brennt!'); }
  }
  function feuerLoeschen() {
    feuerAn = false; [300, 220].forEach(function (f, i) { KERN.ton(f, 0.25, 'sawtooth', 0.04, i * 0.15); });
    KERN.meldung('💧 Feuer gelöscht. Brav, im Wald muss jedes Feuer aus sein!', 'gut');
  }
  // Stockbrot: erst den Stock mit dem Teig übers Feuer halten (der Teig wird goldbraun), dann abbeißen
  // ---------- Windmühle mit Mühlenhof (seit 11.12.2026: sie steht neben dem Weg, und man kann dort etwas tun) ----------
  var MUEHLE = { x: 243, z: 33, w: -2.81 };                 // w = Richtung von der Mühle zum Weg
  function muehlOrt(vor, rechts) { var s = Math.sin(MUEHLE.w), c = Math.cos(MUEHLE.w); return [MUEHLE.x + s * vor + c * rechts, MUEHLE.z + c * vor - s * rechts]; }
  function muehlenSitz() { var b = muehlOrt(8.6, -4.6), f = muehlOrt(8.6, -3.85); return { x: b[0], z: b[1], pose: 'bank', kurs: MUEHLE.w, fx: f[0] - b[0], fz: f[1] - b[1], text: '🪑 Auf die Mühlenbank setzen' }; }
  function baueMuehlenhof() {
    var K = LAND.Kleber(), kasten = new THREE.BoxGeometry(1, 1, 1), kugel = new THREE.SphereGeometry(0.5, 9, 7), walze = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), w = MUEHLE.w, i, o, y;
    function k(b, h, t, farbe, vor, rechts, hoch, dreh) { var q = muehlOrt(vor, rechts); K.form(kasten, farbe, q[0], boden(q[0], q[1]) + hoch, q[1], w + (dreh || 0), 0, 0, b, h, t); }
    // Trittsteine vom Weg zur Mühlentür
    for (i = 0; i < 7; i++) k(1.0 + (i % 2) * 0.2, 0.08, 0.75, i % 2 ? 0xa9a59a : 0xb8b3a6, 7.2 + i * 1.15, (i % 2 ? 0.18 : -0.18), 0.03, (i % 3 - 1) * 0.2);
    // Bank mit Lehne (zum Sitzen: muehlenSitz)
    k(2.0, 0.07, 0.5, 0x9a6b3f, 8.6, -4.2, 0.5); k(2.0, 0.5, 0.07, 0x9a6b3f, 8.38, -4.2, 0.85);
    [-0.85, 0.85].forEach(function (e) { k(0.1, 0.5, 0.45, 0x6b4a2a, 8.6, -4.2 + e, 0.25); });
    // Mehlsäcke und ein alter Mühlstein an der Tür
    [[7.2, -1.9, 0.9], [7.5, -2.6, 0.8], [7.0, -2.5, 0.7]].forEach(function (e, n) { o = muehlOrt(e[0], e[1]); y = boden(o[0], o[1]); K.form(kugel, n === 1 ? 0xe2d6b8 : 0xefe6cf, o[0], y + 0.32 * e[2], o[1], n, 0, 0, 0.75 * e[2], 0.8 * e[2], 0.6 * e[2]); K.form(kugel, 0xcdbf9c, o[0], y + 0.72 * e[2], o[1], 0, 0, 0, 0.2, 0.16, 0.2); });
    o = muehlOrt(7.25, 2.3); K.form(walze, 0x8d8f94, o[0], boden(o[0], o[1]) + 0.62, o[1], w, Math.PI / 2 - 0.25, 0, 1.3, 0.24, 1.3); K.form(walze, 0x55575c, o[0], boden(o[0], o[1]) + 0.62, o[1], w, Math.PI / 2 - 0.25, 0, 0.26, 0.27, 0.26);
    // der Brotstand: Tisch mit Broten und Brezeln unter einem gestreiften Dach
    k(1.9, 0.08, 0.9, 0xb9843c, 8.8, 4.6, 0.82); [[-0.85, -0.38], [0.85, -0.38], [-0.85, 0.38], [0.85, 0.38]].forEach(function (e) { k(0.09, 2.1, 0.09, 0x6b4a2a, 8.8 + e[1], 4.6 + e[0], 1.05); });
    for (i = 0; i < 6; i++) k(0.34, 0.06, 1.15, i % 2 ? 0xf4f0e6 : 0xc8402c, 8.8, 4.6 - 0.85 + i * 0.34, 2.14);
    k(1.9, 0.5, 0.05, 0xf2e6c8, 9.27, 4.6, 0.52);
    [[-0.6, 0.1, 0x9a5a22], [-0.15, -0.12, 0xb9772e], [0.3, 0.12, 0x8a4a1c], [0.7, -0.1, 0xc98a3a]].forEach(function (e) { o = muehlOrt(8.8 + e[1], 4.6 + e[0]); K.form(kugel, e[2], o[0], boden(o[0], o[1]) + 0.95, o[1], w + e[0], 0, 0, 0.42, 0.22, 0.26); });
    k(0.5, 0.3, 0.4, 0x8a6a3c, 8.7, 3.2, 0.15); o = muehlOrt(8.7, 3.2); K.form(kugel, 0xefe6cf, o[0], boden(o[0], o[1]) + 0.36, o[1], 0, 0, 0, 0.42, 0.2, 0.34);        // Kiste mit Mehl
    // Blumentöpfe und ein kleiner Zaun zum Hang
    [[6.9, 0.9, 0xd94f6a], [6.9, -0.9, 0xf6c915]].forEach(function (e) { o = muehlOrt(e[0], e[1]); y = boden(o[0], o[1]); K.form(walze, 0xb5613a, o[0], y + 0.18, o[1], 0, 0, 0, 0.42, 0.36, 0.42); K.form(kugel, 0x4f9a3e, o[0], y + 0.46, o[1], 0, 0, 0, 0.5, 0.36, 0.5); K.form(kugel, e[2], o[0], y + 0.62, o[1], 0, 0, 0, 0.3, 0.2, 0.3); });
    var m = K.netz(); m.castShadow = true; szene.add(m);
    var t = BAU.tafel('🥖 Mühlenbrot', 0.42, { grund: '#f2e6c8', farbe: '#5a3212', schrift: 60 }), tq = muehlOrt(9.31, 4.6);
    t.material.side = THREE.FrontSide; t.position.set(tq[0], boden(tq[0], tq[1]) + 0.52, tq[1]); t.rotation.y = w; t.scale.setScalar(Math.min(1, 1.7 / t.userData.breite)); szene.add(t);
    o = muehlOrt(8.8, 4.6); sperre(o[0], o[1], 1.0);
  }
  function kaufeBrot() {
    if (!STAND.zahle(2)) { KERN.meldung('Ein Mühlenbrot kostet 2 🪙', 'knapp'); return; }
    pose('essen', 2.4); getan.brot = (getan.brot || 0) + 1;
    [0, 0.4, 0.8].forEach(function (t) { KERN.ton(190, 0.06, 'square', 0.05, t); KERN.ton(150, 0.06, 'square', 0.05, t + 0.15); });
    KERN.meldung(['🥖 Noch warm aus dem Ofen!', '🥨 Eine Brezel mit Salz! Mmmh', '🍞 Körnerbrot mit Butter!'][getan.brot % 3], 'perfekt');
    sage('Das Mehl dafür hat die Mühle selbst gemahlen!', 5);
  }
  function steigeMuehle() {
    var gy = boden(MUEHLE.x, MUEHLE.z);
    setzen({ x: I.x, z: I.z, pose: 'steh', kurs: I.kurs, fx: 0, fz: 0, text: '', blick: { x: MUEHLE.x, y: gy + 23.5, z: MUEHLE.z, w: kamW + Math.PI, dreh: true, tief: 11 } });
    [392, 494, 587].forEach(function (f, i) { KERN.ton(f, 0.12, 'triangle', 0.08, i * 0.2); });
    sage('So viele Stufen! Aber schau: der See, der Bach und ganz hinten der große Wald!', 6);
    if (!getan.muehle) { getan.muehle = true; lohn(2, '🌬️ Ganz oben in der Windmühle'); }
  }
  function muehlenAktion() {
    var d = Math.hypot(I.x - MUEHLE.x, I.z - MUEHLE.z), st;
    if (d > 16) return null;
    st = muehlOrt(8.8, 4.6);
    if (Math.hypot(I.x - st[0], I.z - st[1]) < 2.7) return { text: '🥖 Mühlenbrot kaufen (2 🪙)', tun: kaufeBrot };
    if (d < 9.6) return { text: '🪜 In der Mühle nach oben steigen', tun: steigeMuehle };
    return null;
  }

  // ---------- Kanu auf dem Lindensee (seit 11.12.2026, Kristian: „Baue ein, dass man auf dem See Kanu fahren kann“) ----------
  var KANU = { tempo: 3.4, dreh: 1.5, nah: 4.6, tiefMin: 0.38 }, kanu = null, KS = LAND.SEE;
  // Wie tief ist der Lindensee hier? (−1 = hier ist kein See)
  function seeTief(x, z) { return Math.hypot((x - KS.x) / KS.rx, (z - KS.z) / KS.rz) < 1.05 ? KS.stand - boden(x, z) : -1; }
  function kanuPlatz() {            // der Liegeplatz: vom Zeltplatz aus gesehen die erste Stelle, an der das Wasser tief genug ist
    var F0 = TIEFWALD.FEUER, dx = KS.x - (F0.x - 6), dz = KS.z - (F0.z + 9), l = Math.hypot(dx, dz), a;
    for (a = 0; a < 40; a += 0.5) if (seeTief(F0.x - 6 + dx / l * a, F0.z + 9 + dz / l * a) > 0.5) break;
    return { x: F0.x - 6 + dx / l * a, z: F0.z + 9 + dz / l * a, kurs: Math.atan2(dx, dz) + 1.2 };
  }
  function baueKanu() {
    LAND.vorbereiten();
    var K = LAND.Kleber(), kasten = new THREE.BoxGeometry(1, 1, 1), walze = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), i, j;
    // der Rumpf: Spanten von hinten nach vorn, jeder ein halber Bogen; vorn und hinten läuft er spitz und etwas hoch zu
    var pos = [], N = 14, Q = 8, L = 2.3, sp = [];
    for (i = 0; i <= N; i++) {
      var u = i / N * 2 - 1, br = 0.46 * Math.pow(1 - u * u, 0.55) + 0.012, hoch = 0.1 * u * u, reihe = [];
      for (j = 0; j <= Q; j++) { var a = (j / Q - 0.5) * Math.PI; reihe.push([Math.sin(a) * br, -0.3 * Math.pow(Math.cos(a), 0.7) * (0.55 + 0.45 * Math.sqrt(1 - u * u)) + hoch, u * L]); }
      sp.push(reihe);
    }
    for (i = 0; i < N; i++) for (j = 0; j < Q; j++) { var A = sp[i][j], B2 = sp[i + 1][j], C = sp[i + 1][j + 1], D = sp[i][j + 1]; pos.push.apply(pos, A.concat(B2, C, A, C, D)); }
    var rumpf = new THREE.BufferGeometry(); rumpf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rumpf.computeVertexNormals();
    K.form(rumpf, 0xc8402c, 0, 0, 0);
    for (i = 0; i < N; i++) [0, Q].forEach(function (e) {              // heller Rand oben (Süllrand)
      var p0 = sp[i][e], p1 = sp[i + 1][e], lx = p1[0] - p0[0], lz = p1[2] - p0[2];
      K.form(kasten, 0xf4f0e6, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 0.015, (p0[2] + p1[2]) / 2, Math.atan2(lx, lz), 0, 0, 0.05, 0.05, Math.hypot(lx, lz) + 0.02);
    });
    K.form(kasten, 0xb9843c, 0, -0.24, 0, 0, 0, 0, 0.5, 0.03, 2.9);                                   // Bodenbrett
    [-0.95, 0.15, 1.2].forEach(function (z) { K.form(kasten, 0x9a6b3f, 0, -0.06, z, 0, 0, 0, 0.82 * Math.pow(1 - z * z / (L * L), 0.55), 0.04, 0.22); });   // Sitzbretter
    var g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
    var netz = K.netz(mat); netz.castShadow = true; g.add(netz);
    // das Doppelpaddel liegt quer vor dem Bauch und taucht abwechselnd links und rechts ein
    var P = LAND.Kleber(), paddel = new THREE.Group();
    P.form(walze, 0xa57a4c, 0, 0, 0, 0, 0, Math.PI / 2, 0.035, 2.0, 0.035);
    [-1, 1].forEach(function (s) { P.form(kasten, 0xf2c230, s * 1.18, 0, 0, 0, s * 0.5, 0, 0.42, 0.2, 0.025); });
    var pn = P.netz(); pn.castShadow = true; paddel.add(pn); paddel.position.set(0, 0.3, 0.5); g.add(paddel);
    szene.add(g);
    // die Badeinsel mitten im See: ein Floß aus Stämmen mit Fahne, daneben Seerosen
    var S = LAND.Kleber(), ix = KS.x - 9, iz = KS.z + 5, st = KS.stand;
    for (i = 0; i < 7; i++) S.form(walze, i % 2 ? 0x8a6a3c : 0x7a5632, ix - 1.5 + i * 0.5, st + 0.08, iz, 0, Math.PI / 2, 0, 0.5, 3.4, 0.5);
    [-1.2, 1.2].forEach(function (e) { S.form(kasten, 0x6b4a2a, ix, st + 0.34, iz + e, 0, 0, 0, 3.5, 0.08, 0.3); });
    S.form(walze, 0x6b4a2a, ix + 1.4, st + 1.3, iz - 1.3, 0, 0, 0, 0.07, 2.2, 0.07); S.form(kasten, 0xf2c230, ix + 1.75, st + 2.15, iz - 1.3, 0, 0, 0, 0.7, 0.42, 0.03);
    S.form(walze, 0xd94f6a, ix - 0.9, st + 0.5, iz + 0.5, 0, 0, 0, 0.5, 0.3, 0.5); S.form(walze, 0xf4f0e6, ix - 0.9, st + 0.66, iz + 0.5, 0, 0, 0, 0.36, 0.03, 0.36);      // ein Sitzkissen
    var zs = 7;
    for (i = 0; i < 26; i++) {
      zs = (zs * 16807) % 2147483647; var sw = zs / 2147483647 * 6.283; zs = (zs * 16807) % 2147483647; var sr = 0.62 + zs / 2147483647 * 0.26;
      var lx = KS.x + Math.cos(sw) * KS.rx * sr, lz = KS.z + Math.sin(sw) * KS.rz * sr;
      S.form(walze, 0x3f8f4a, lx, st + 0.03, lz, sw, 0, 0, 0.7 + (i % 3) * 0.15, 0.02, 0.6); if (i % 3 === 0) S.form(walze, i % 2 ? 0xf7c6d9 : 0xffffff, lx + 0.1, st + 0.1, lz, 0, 0, 0, 0.22, 0.12, 0.22);
    }
    var sn = S.netz(); szene.add(sn);
    kanu = { g: g, paddel: paddel, x: 0, z: 0, kurs: 0, v: 0, phase: 0, weg: 0, insel: { x: ix, z: iz }, nass: 0, melde: 0 };
    kanuZurueck();
  }
  function kanuZurueck() { if (!kanu) return; var p = kanuPlatz(); kanu.x = p.x; kanu.z = p.z; kanu.kurs = p.kurs; kanu.v = 0; if (I) I.kanu = false; kanuStelle(0); }
  function kanuStelle(dt) {
    kanu.phase += dt * (1.2 + kanu.v * 1.6);
    var schaukel = Math.sin(zeit * 1.3) * 0.02;
    kanu.g.position.set(kanu.x, KS.stand + 0.33 + schaukel, kanu.z);          // das Kanu liegt flach auf dem Wasser, sonst schiene das Wasser durch den Boden kanu.g.rotation.set(Math.sin(zeit * 0.9) * 0.015, kanu.kurs, Math.sin(zeit * 1.1) * 0.03);
    var zug = Math.min(1, kanu.v / 1.2);
    kanu.paddel.visible = !!(I && I.kanu);
    kanu.paddel.rotation.set(0, Math.cos(kanu.phase) * 0.45 * zug, Math.sin(kanu.phase) * 0.5 * zug);
  }
  function kanuSchritt(dt) { if (kanu && !I.kanu && Math.hypot(I.x - kanu.x, I.z - kanu.z) < 260) kanuStelle(dt); }
  function kanuNah() { return kanu && !I.kanu && !I.sitzt && Math.hypot(I.x - kanu.x, I.z - kanu.z) < KANU.nah; }
  function kanuEin() {
    I.kanu = true; I.x = kanu.x; I.z = kanu.z; I.kurs = kanu.kurs; I.tempo = 0; I.pose = null; I.poseZeit = 0; kanu.v = 0;
    ich.setzePose('kanu', true); TERMINE.erlebt('kanu');
    KERN.ton(330, 0.1, 'triangle', 0.12); ring(kanu.x, kanu.z, 2.2, KS.stand);
    if (mitPferd && !fuehrt) KERN.meldung('🛶 ' + mein.name + ' wartet am Ufer und grast.', 'gut'); else KERN.meldung('🛶 Lenke, wohin du paddeln willst.', 'gut');
  }
  function kanuUfer() {             // die nächste Stelle am Ufer, an der man trockenen Fußes aussteigen kann (oder null)
    var dx = kanu.x - KS.x, dz = kanu.z - KS.z, l = Math.hypot(dx, dz) || 1, a;
    for (a = 1; a < 11; a += 0.5) if (seeTief(kanu.x + dx / l * a, kanu.z + dz / l * a) < 0.12) return [kanu.x + dx / l * (a + 0.4), kanu.z + dz / l * (a + 0.4)];
    return null;
  }
  function kanuAus() {
    var u = kanuUfer();
    if (!u) { KERN.meldung('🛶 Paddle erst näher ans Ufer.', 'knapp'); return; }
    I.kanu = false; kanu.v = 0; I.kurs = Math.atan2(u[0] - kanu.x, u[1] - kanu.z); I.x = u[0]; I.z = u[1]; I.tempo = 0;
    ich.setzePose('steh', true); ich.setzeHoehe(0.8, true); I.radius = 0.35; fussGrenze(I);
    KERN.ton(520, 0.1, 'triangle', 0.14); kanuStelle(0);
  }
  function paddeln(dt, ex, ez, st) {
    if (st > 0.05) kanu.kurs += Math.max(-KANU.dreh * dt, Math.min(KANU.dreh * dt, winkel(Math.atan2(ex, ez) - kanu.kurs)));
    var gerade = st > 0.05 ? Math.max(0.25, Math.cos(winkel(Math.atan2(ex, ez) - kanu.kurs))) : 0;
    kanu.v += (st * gerade * KANU.tempo - kanu.v) * Math.min(1, dt * (st > 0.05 ? 1.3 : 0.6));          // ein Kanu kommt langsam in Fahrt und gleitet lange aus
    var nx = kanu.x + Math.sin(kanu.kurs) * kanu.v * dt, nz = kanu.z + Math.cos(kanu.kurs) * kanu.v * dt, In = kanu.insel;
    function frei(x, z) { return seeTief(x, z) > KANU.tiefMin && Math.hypot(x - In.x, z - In.z) > 3.1; }
    if (frei(nx, nz)) { kanu.weg += Math.hypot(nx - kanu.x, nz - kanu.z); kanu.x = nx; kanu.z = nz; }
    else if (frei(nx, kanu.z)) { kanu.x = nx; kanu.v *= 0.9; } else if (frei(kanu.x, nz)) { kanu.z = nz; kanu.v *= 0.9; } else kanu.v *= 0.5;
    I.x = kanu.x; I.z = kanu.z; I.kurs = kanu.kurs; I.tempo = kanu.v;
    kanuStelle(dt);
    // jedes Mal, wenn ein Paddelblatt eintaucht, platscht es und es bleibt ein Ring auf dem Wasser
    kanu.nass -= dt;
    if (kanu.v > 0.5 && Math.abs(Math.sin(kanu.phase)) > 0.96 && kanu.nass <= 0) {
      kanu.nass = 0.5; var se = Math.sin(kanu.phase) > 0 ? 1 : -1;
      ring(kanu.x + Math.cos(kanu.kurs) * se * 1.1 + Math.sin(kanu.kurs) * 0.5, kanu.z - Math.sin(kanu.kurs) * se * 1.1 + Math.cos(kanu.kurs) * 0.5, 0.8, KS.stand);
      KERN.huf(0.05, 2600 + Math.random() * 700);
    }
    ich.gehe(0, 0); ich.setzePose(kanu.v > 0.4 && st > 0.05 ? (Math.sin(kanu.phase) > 0 ? 'kanuL' : 'kanuR') : 'kanu'); ich.bewege(dt);
    ich.wurzel.position.set(kanu.x - Math.sin(kanu.kurs) * 0.1, kanu.g.position.y - 0.1, kanu.z - Math.cos(kanu.kurs) * 0.1); ich.wurzel.rotation.y = kanu.kurs;
    if (kanu.weg > 45 && !getan.kanu) { getan.kanu = true; lohn(3, '🛶 Deine erste Kanufahrt auf dem Lindensee!'); sage('Du paddelst ja wie ein Profi!', 4); }
    if (!getan.badeinsel && Math.hypot(kanu.x - In.x, kanu.z - In.z) < 5.2) { getan.badeinsel = true; lohn(2, '🏝️ Die Badeinsel mitten im See!'); }
    var ufer = kanuUfer();
    aktuell = ufer && kanu.v < 1.5 ? { text: '🛶 Anlegen und aussteigen', tun: kanuAus } : null;
    zweitListe = ufer && kanu.v < 1.5 ? [] : [{ text: '🛶 Aussteigen', tun: kanuAus }];
    if (redeZeit <= 0 && tippZeit <= 0) setzeHinweis(null);
  }

  var brot = null;
  function brotStock() {
    if (brot) return brot;
    var g = new THREE.Group(), hand = ich.gelenke.handR;
    BAU.walze(0.012, 0.016, 1.05, 0x7a5632, g, 0, -0.5, 0.03, 6);
    var teigMat = new THREE.MeshStandardMaterial({ color: 0xf1e3c0, roughness: 0.9 }), teig = new THREE.Group(); teig.position.set(0, -0.86, 0.03); g.add(teig);
    for (var n = 0; n < 5; n++) { var w = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.02, 6, 10), teigMat); w.rotation.x = Math.PI / 2 + 0.25; w.position.y = (n - 2) * 0.045; teig.add(w); }   // der Teig ist um den Stock gewickelt
    hand.add(g); g.visible = false;
    brot = { g: g, mat: teigMat, t: 0, an: false };
    return brot;
  }
  function brotSchritt(dt) {
    if (!brot || !brot.an) return;
    brot.t += dt;
    brot.mat.color.setHex(0xf1e3c0).lerp(f2.setHex(0xb9772e), Math.min(1, brot.t / 2.4));
    if (brot.t > 2.6 && I.pose === 'stammBrot') { ich.setzePose('stammEssen'); I.pose = 'stammEssen'; KERN.ton(190, 0.06, 'square', 0.05); KERN.ton(150, 0.06, 'square', 0.05, 0.3); }
    if (brot.t > 4.4 || !I.sitzt) { brot.an = false; brot.g.visible = false; }
  }
  function stockbrot() {
    var St = brotStock(); St.t = 0; St.an = true; St.g.visible = true;
    pose('stammBrot', 4.4); freundin.setzePose('stammBrot');
    [0, 0.6, 1.2].forEach(function (t) { KERN.ton(1200 + Math.random() * 500, 0.03, 'square', 0.03, t); });
    if (!getan.stockbrot) { getan.stockbrot = true; lohn(3, '🌭 Mmmh, Stockbrot vom Lagerfeuer!'); }
    else KERN.meldung(['🌭 Knusprig!', '🍞 Noch ein Stockbrot!', '🔥 Lecker warm!'][Math.floor(Math.random() * 3)], 'gut');
  }
  // Aussicht: oben auf dem Turm (dreht sich langsam rundherum) oder auf dem Hochsitz (schaut zur Hirschlichtung)
  function steigeHinauf(turm) {
    var T = turm ? TIEFWALD.TURM : TIEFWALD.HOCHSITZ, gy = boden(T.x, T.z);
    var blick = { x: T.x, y: gy + T.hoch + (turm ? 1.7 : 1.3), z: T.z, w: turm ? kamW + Math.PI : T.blick, dreh: turm, tief: turm ? 9 : 3.5 };
    setzen({ x: I.x, z: I.z, pose: 'steh', kurs: I.kurs, fx: 0, fz: 0, blick: blick, text: '' });
    [392, 494, 587].forEach(function (f, i) { KERN.ton(f, 0.12, 'triangle', 0.08, i * 0.2); });
    sage(turm ? 'Wow! Von hier oben sieht man über den ganzen Wald bis zum Lindensee!' : 'Ganz leise sein … Siehst du die Hirsche auf der Lichtung?', 6);
    if (!getan[turm ? 'turm' : 'hochsitz']) { getan[turm ? 'turm' : 'hochsitz'] = true; lohn(2, turm ? '🗼 Was für eine Aussicht!' : '🪜 Auf dem Hochsitz'); }
    if (!turm) sieh('hirsch');
  }
  function tiefwaldAktion() {
    var F0 = TIEFWALD.FEUER, i;
    if (Math.hypot(I.x - F0.x, I.z - F0.z) < 1.7) return feuerAn ? { text: '💧 Feuer löschen', tun: feuerLoeschen } : { text: '🔥 Lagerfeuer anzünden', tun: feuerAnzuenden };
    if (opt.hof && !nacht) for (i = 0; i < TIEFWALD.ZELTE.length; i++) if (Math.hypot(I.x - TIEFWALD.ZELTE[i][0], I.z - TIEFWALD.ZELTE[i][1]) < 2.8) return { text: '⛺ Im Zelt übernachten', tun: function () { fragUebernachten('zelt'); } };
    var T = TIEFWALD.TURM, H = TIEFWALD.HOCHSITZ;
    if (Math.hypot(I.x - T.x, I.z - T.z) < 5) return { text: '🗼 Auf den Aussichtsturm steigen', tun: function () { steigeHinauf(true); } };
    if (Math.hypot(I.x - H.x, I.z - H.z) < 3.5) return { text: '🪜 Auf den Hochsitz klettern', tun: function () { steigeHinauf(false); } };
    return null;
  }

  // ---------- Felder, Traktoren, Kühe, Schafe und die wilden Tiere ----------
  function herde(art, x, z, zahl, scheu, streu) {
    var H = { art: art, x: x, z: z, x0: x, z0: z, scheu: scheu, tiere: [], flucht: 0 };
    for (var i = 0; i < zahl; i++) {
      var T = NATUR.tier(art), w = i * 2.4, r = i ? (streu || 3) * (0.5 + (i % 3) * 0.3) : 0;
      T.dx = Math.sin(w) * r; T.dz = Math.cos(w) * r; T.x = x + T.dx; T.z = z + T.dz; T.kurs = i * 1.7; T.v = 0; T.pause = i * 2;
      if (i && (art === 'reh' || art === 'schaf')) T.g.scale.setScalar(0.8 + (i % 3) * 0.1);
      szene.add(T.g); H.tiere.push(T);
    }
    herden.push(H);
    return H;
  }
  function baueFelder(zuf) {
    var i;
    // Sonnenblumen
    var sf = FELDER[3], n = 520, stiel = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.04, 1.5, 5), BAU.mat(0x4f9a3e), n), kopf = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 9), BAU.mat(0xf6c915), n), kern = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 8), BAU.mat(0x5a3a1e), n);
    for (i = 0; i < n; i++) {
      var x = sf[0] + 2 + (i % 26) * (sf[2] - sf[0] - 4) / 25 + (zuf() - 0.5) * 0.8, z = sf[1] + 2 + Math.floor(i / 26) * (sf[3] - sf[1] - 4) / 19 + (zuf() - 0.5) * 0.8, y = boden(x, z), gr = 0.85 + zuf() * 0.4;
      d3.scale.setScalar(gr); d3.rotation.set(0, 0, 0); d3.position.set(x, y + 0.75 * gr, z); d3.updateMatrix(); stiel.setMatrixAt(i, d3.matrix);
      d3.rotation.set(Math.PI / 2 - 0.35, 0, 0); d3.position.set(x, y + 1.52 * gr, z + 0.05); d3.updateMatrix(); kopf.setMatrixAt(i, d3.matrix);
      d3.position.set(x, y + 1.53 * gr, z + 0.08); d3.updateMatrix(); kern.setMatrixAt(i, d3.matrix);
    }
    [stiel, kopf, kern].forEach(function (m) { m.computeBoundingSphere(); m.castShadow = false; szene.add(m); });
    // Raps: gelbe Tupfen
    var rf = FELDER[0], raps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 5, 3), new THREE.MeshBasicMaterial({ color: 0xffe94d }), 700);
    for (i = 0; i < 700; i++) { var rx = rf[0] + zuf() * (rf[2] - rf[0]), rz = rf[1] + zuf() * (rf[3] - rf[1]); d3.rotation.set(0, 0, 0); d3.scale.set(1, 0.6, 1); d3.position.set(rx, boden(rx, rz) + 0.35, rz); d3.updateMatrix(); raps.setMatrixAt(i, d3.matrix); }
    raps.computeBoundingSphere(); szene.add(raps);
    // Strohballen auf dem Weizenfeld und die Strohburg
    var wf = FELDER[1], ballen = [], eckig = [];
    for (i = 0; i < 9; i++) { var bx = wf[0] + 8 + zuf() * (wf[2] - wf[0] - 16), bz = wf[1] + 8 + zuf() * (wf[3] - wf[1] - 16); if (wegAbstand(bx, bz, 8) < 6) continue; ballen.push([bx, boden(bx, bz), bz, 1, 0, zuf() * 3]); sperre(bx, bz, 1.3); }
    MODELLE3D.streue('heurund', szene, ballen, 2.4);
    if (MODELLE3D.aus()) ballen.forEach(function (b) { var hb = BAU.walze(1.2, 1.2, 1.5, 0xd9c060, szene, b[0], b[1] + 1.2, b[2], 12); hb.rotation.z = Math.PI / 2; hb.rotation.y = b[5]; });
    var sbx = -246, sbz = 250, sby = boden(sbx, sbz);
    [[0, 0, 0], [1.5, 0, 0], [3, 0, 0], [0, 0, 1.1], [1.5, 0, 1.1], [3, 0, 1.1], [0.75, 0.95, 0.5], [2.25, 0.95, 0.5], [1.5, 1.9, 0.5]].forEach(function (e, n2) {
      var kl = BAU.kasten(1.45, 0.92, 1.05, n2 % 2 ? 0xd3bb55 : 0xc9b24e, szene, sbx + e[0], sby + 0.47 + e[1], sbz + e[2]);
      MODELLE3D.setze('heueckig', szene, { x: sbx + e[0], y: sby + e[1], z: sbz + e[2], masse: [1.45, 0.95, 1.05], statt: [kl] });
    });
    var sfl = BAU.flagge(0xe5412d, 2.2); sfl.position.set(sbx + 1.5, sby + 2.85, sbz + 0.5); szene.add(sfl); sperre(sbx + 1.5, sbz + 0.5, 2.4);
    // Kuhweide mit Zaun
    var kf = FELDER[4];
    szene.add(BAU.zaun([[kf[0], kf[1]], [kf[2], kf[1]], [kf[2], kf[3]], [kf[0], kf[3]], [kf[0], kf[1]]], { farbe: 0x8a5a33, boden: boden, schatten: false }));
    herde('kuh', (kf[0] + kf[2]) / 2, (kf[1] + kf[3]) / 2 - 12, 5, 0, 16);
    // wilde Tiere
    herde('reh', 20, -50, 3, 18, 4); herde('reh', 150, 290, 3, 18, 4); herde('hirsch', 112, 376, 1, 13, 0);
    herde('reh', 600, 40, 3, 18, 4); herde('hirsch', 616, 54, 1, 13, 0); herde('fuchs', 400, 30, 1, 14, 0);     // im Tiefen Wald
    herde('hase', -150, 222, 3, 11, 5); herde('hase', -30, -62, 2, 11, 4); herde('fuchs', 70, 262, 1, 14, 0);
    herde('storch', -160, 152, 2, 0, 5); herde('storch', -64, 62, 1, 0, 0);
    schafe = herde('schaf', -96, 176, 9, 0, 7); schafe.zustand = 'links';
    // Traktoren: einer pflügt den Acker, einer fährt auf der Landstraße
    [0, 1].forEach(function (nr) {
      var g = new THREE.Group(), rot = nr ? 0x2f7d3a : 0xd0352b; szene.add(g);
      BAU.kasten(1.5, 1.0, 3.0, rot, g, 0, 1.3, 0.3); BAU.kasten(1.4, 1.3, 1.5, rot, g, 0, 2.3, -0.6); BAU.kasten(1.3, 0.8, 1.3, 0xbfe3f7, g, 0, 2.4, -0.55);
      [[-0.95, -0.8, 0.95], [0.95, -0.8, 0.95], [-0.85, 1.4, 0.55], [0.85, 1.4, 0.55]].forEach(function (r) { var rad = BAU.walze(r[2], r[2], 0.45, 0x222222, g, r[0], r[2], r[1], 14); rad.rotation.z = Math.PI / 2; });
      BAU.walze(0.08, 0.08, 1.1, 0x3a3a3a, g, 0.5, 2.3, 1.1, 6);
      MODELLE3D.setze('traktor', g, { dreh: Math.PI / 2, laenge: 5.2, statt: g.children.slice() });
      var bauer = baueFigur({ jacke: nr ? '#d4a017' : '#2f6fb5', hose: '#3d4046', stiefel: '#2a1c12', haare: '#7a4a2a', frisur: 'kurz', helm: '#5a7a2a', art: 'mann' }, { helm: true });
      bauer.setzePose('bank', true); bauer.wurzel.position.set(0, 1.55, -0.55); bauer.wurzel.scale.setScalar(0.95); g.add(bauer.wurzel);
      if (!nr) { for (var j = 0; j < 5; j++) BAU.kasten(0.1, 0.7, 0.5, 0x6b6f76, g, -1.2 + j * 0.6, 0.3, -2.6); BAU.kasten(2.8, 0.12, 0.12, 0x6b6f76, g, 0, 0.75, -2.5); }
      traktoren.push({ g: g, bauer: bauer, nr: nr, s: nr ? 30 : 0, x: 0, z: 0, kurs: 0, hin: 1, spur: 0, gruss: 0 });
    });
  }

  // ---------- Geschicklichkeit: Baumstämme, Slalom, Ringstechen ----------
  function stammAuf(L, nr, lang) {
    var p = L.p, q = p[nr], a = p[nr - 1], b = p[nr + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    var g = new THREE.Group(); g.position.set(q[0], hoehe(q[0], q[1]), q[1]); g.rotation.y = Math.atan2(tx, tz) + Math.PI / 2; szene.add(g);
    var w = BAU.walze(0.38, 0.42, lang * 2, 0x6b4a2a, g, 0, 0.4, 0, 9); w.rotation.x = Math.PI / 2;
    MODELLE3D.setze('baumstamm', g, { y: -0.05, masse: [0.85, 0.8, lang * 2], statt: [w] });
    var S = { x: q[0], z: q[1], tx: tx, tz: tz, lang: lang, g: g, da: true, gesprungen: false };
    staemme.push(S);
    return S;
  }
  function baueSpiele(zuf) {
    var i, W = linien.wald.p;
    [0.3, 0.52, 0.8].forEach(function (t) { stammAuf(linien.wald, Math.round(W.length * t), 2.6); });
    stammAuf(linien.runde, 22, 2.6); stammAuf(linien.bach, 9, 2.6);
    // der Baum, der vor den Augen umfällt (wird erst dann zum Hindernis)
    var nr = Math.round(W.length * 0.115), S = stammAuf(linien.wald, nr, 2.8);
    S.da = false; S.g.visible = false;
    var fb = new THREE.Group(), fx = S.x + S.tz * 4.2, fz = S.z - S.tx * 4.2; fb.position.set(fx, hoehe(fx, fz), fz); szene.add(fb);
    fb.add(BAU.wald([[0, 0, 0, 1.7, 0, 0.6]], { fern: true }));
    fb.rotation.y = Math.atan2(-S.tz, S.tx) + Math.PI / 2;
    fallBaum = { g: fb, stamm: S, t: -1, x: S.x, z: S.z }; baum(fx, fz, 0.5);
    // Slalom auf der Wiese westlich vom Start: acht Tore
    for (i = 0; i < 8; i++) {
      var tx = -114 - i * 10.5, tz = -88 + (i % 2 ? 5.5 : -5.5) * (i === 0 || i === 7 ? 0 : 1), g = new THREE.Group(); g.position.set(tx, boden(tx, tz), tz); szene.add(g);
      var f1 = BAU.flagge(i === 0 ? 0x27ae60 : i === 7 ? 0x1c1c1c : 0xe5412d, 2.5), f2 = BAU.flagge(i === 0 ? 0x27ae60 : i === 7 ? 0x1c1c1c : 0xffffff, 2.5);
      f1.position.set(0, 0, -2.3); f2.position.set(0, 0, 2.3); g.add(f1); g.add(f2);
      var pf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 4), new THREE.MeshBasicMaterial({ color: 0xff3d7f })); pf.rotation.x = Math.PI; pf.position.y = 4.2; pf.visible = false; g.add(pf);
      tore.push({ x: tx, z: tz, g: g, pfeil: pf });
    }
    var sl = BAU.wegweiser('🏇 Slalom: Reite durch das grüne Tor!', { hoehe: 0.55, fuss: 1.7 }); sl.position.set(-106, boden(-106, -94), -94); sl.rotation.y = Math.PI / 2; szene.add(sl); sperre(-106, -94, 0.6);
    // Ringstechen am Weg zur Windmühle: sechs Ringe an Galgen
    var Mp = linien.muehle.p, rm = new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x7a5a00, roughness: 0.3, metalness: 0.5 });
    for (i = 0; i < 6; i++) {
      var j = 9 + i * 2, q = Mp[j], a = Mp[j - 1], b = Mp[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, s = i % 2 ? 1 : -1;
      var px = q[0] + nx * s * 3.0, pz = q[1] + nz * s * 3.0, rx = q[0] + nx * s * 1.25, rz = q[1] + nz * s * 1.25, y = hoehe(q[0], q[1]);
      BAU.walze(0.08, 0.1, 3.6, 0x7a4a2a, szene, px, hoehe(px, pz) + 1.8, pz, 7);
      var arm = BAU.kasten(0.1, 0.1, 2.0, 0x7a4a2a, szene, (px + rx) / 2, y + 3.5, (pz + rz) / 2); arm.lookAt(rx, y + 3.5, rz);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), rm); ring.position.set(rx, y + 2.75, rz); ring.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2; szene.add(ring);
      ringe.push({ netz: ring, x: rx, z: rz, da: true }); baum(px, pz, 0.25);
    }
    var rs = BAU.wegweiser('💍 Ringstechen: im Trab oder Galopp!', { hoehe: 0.55, fuss: 1.7 }); rs.position.set(Mp[6][0] + 3, hoehe(Mp[6][0] + 3, Mp[6][1] + 3), Mp[6][1] + 3); rs.rotation.y = 0.4; szene.add(rs);
    // Zielfahne für das Wettreiten
    zielFahne = new THREE.Group(); szene.add(zielFahne); zielFahne.visible = false;
    var zf1 = BAU.flagge(0x1c1c1c, 4.4), zf2 = BAU.flagge(0xffffff, 4.4); zf1.position.x = -3; zf2.position.x = 3; zielFahne.add(zf1); zielFahne.add(zf2);
    var zt = BAU.schwebeText('🏁 Ziel', 0.9, { schrift: 50 }); zt.position.y = 5.4; zielFahne.add(zt);
  }

  // ---------- Die Waldhütte: hinein, unterstellen, übernachten ----------
  // Die Hütte steht schräg im Wald. Innen rechnet man mit "lx" (quer) und "lz" (längs, + = Richtung Tür).
  var HU = { x: 88, z: 12, w: -2.2, bx: 3.0, bz: 2.3, tuer: [0.6, 1.9], cw: Math.cos(-2.2), sw: Math.sin(-2.2) };
  var huette = null, huetteDrin = false, huBodenH = null, warFuss = false;
  // Mauern und Möbel als Kästen in Hütten-Maßen [lx0, lx1, lz0, lz1]: hier geht niemand hindurch
  var HU_KAESTEN = [[-3.1, 3.1, -2.42, -2.2], [-3.12, -2.9, -2.42, 2.42], [2.9, 3.12, -2.42, 2.42], [-3.12, 0.6, 2.2, 2.42], [1.9, 3.12, 2.2, 2.42],
    [-2.95, -1.95, -2.25, -0.2], [1.95, 2.75, -2.25, -1.4], [2.62, 2.95, 0.0, 1.2], [-1.25, -0.15, 0.55, 1.25], [-2.95, -2.45, 0.1, 1.7], [1.15, 1.75, -2.25, -1.85], [1.9, 2.0, 2.4, 3.55]];
  function huLokal(x, z) { var dx = x - HU.x, dz = z - HU.z; return [dx * HU.cw - dz * HU.sw, dx * HU.sw + dz * HU.cw]; }
  function huWelt(lx, lz) { return [HU.x + lx * HU.cw + lz * HU.sw, HU.z - lx * HU.sw + lz * HU.cw]; }
  function inHuette(x, z) { var l = huLokal(x, z); return Math.abs(l[0]) < HU.bx - 0.1 && Math.abs(l[1]) < HU.bz - 0.1; }
  // schiebt Leute (und Pferde) aus Wänden und Möbeln. Pferde sind breiter als die Tür und bleiben draußen.
  function huetteGrenze(r, rad) {
    if (Math.abs(r.x - HU.x) > 7 || Math.abs(r.z - HU.z) > 7) return;
    var l = huLokal(r.x, r.z), lx = l[0], lz = l[1], schob = false;
    for (var i = 0; i < HU_KAESTEN.length; i++) {
      var k = HU_KAESTEN[i], x0 = k[0] - rad, x1 = k[1] + rad, z0 = k[2] - rad, z1 = k[3] + rad;
      if (lx <= x0 || lx >= x1 || lz <= z0 || lz >= z1) continue;
      var a = lx - x0, b = x1 - lx, c = lz - z0, d = z1 - lz, m = Math.min(a, b, c, d);
      if (m === a) lx = x0; else if (m === b) lx = x1; else if (m === c) lz = z0; else lz = z1;
      schob = true;
    }
    if (schob) { var w = huWelt(lx, lz); r.x = w[0]; r.z = w[1]; }
  }
  function holzBild(art) {
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d'), i;
    if (art === 'balken') {                 // liegende Baumstämme, eins über dem anderen
      for (i = 0; i < 8; i++) {
        var gr = g.createLinearGradient(0, i * 16, 0, i * 16 + 16);
        gr.addColorStop(0, '#6e4425'); gr.addColorStop(0.45, '#9c6a3c'); gr.addColorStop(1, '#4f2f18');
        g.fillStyle = gr; g.fillRect(0, i * 16, 128, 16);
      }
      g.strokeStyle = 'rgba(40,22,10,0.35)'; for (i = 0; i < 26; i++) { var y = Math.random() * 128; g.beginPath(); g.moveTo(Math.random() * 128, y); g.lineTo(Math.random() * 128, y + 1); g.stroke(); }
    } else {                                // Dielen auf dem Boden
      for (i = 0; i < 8; i++) { g.fillStyle = ['#a8743f', '#9a6a3a', '#b07c46', '#94653a'][i % 4]; g.fillRect(i * 16, 0, 16, 128); g.fillStyle = 'rgba(50,28,12,0.55)'; g.fillRect(i * 16, 0, 1.5, 128); g.fillRect(i * 16, (i * 37) % 128, 16, 1.5); }
    }
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  // viele kleine Teile zu wenigen Formen zusammenkleben (weniger Zeichenaufrufe): einfarbige Teile zu einer bunten Form,
  // Teile mit Bild je Bild zu einer Form. Leuchtende Teile (Feuer, Laterne, Glas) bleiben einzeln. "ohne" = Gruppen, die bleiben, wie sie sind.
  function klebe(gruppe, ohne) {
    gruppe.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(gruppe.matrixWorld).invert(), bunt = [], nachBild = [], weg = [];
    gruppe.traverse(function (o) {
      if (!o.isMesh) return;
      for (var p = o.parent; p && p !== gruppe; p = p.parent) if (ohne && ohne.indexOf(p) >= 0) return;
      var m = o.material, mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      if (m.map) { var e = nachBild.filter(function (n) { return n.mat === m; })[0]; if (!e) nachBild.push(e = { mat: m, teile: [] }); e.teile.push({ geo: o.geometry, matrix: mx }); weg.push(o); }
      else if (!m.emissive || m.emissive.getHex() === 0) { bunt.push({ geo: o.geometry.clone(), matrix: mx, farbe: m.color.getHex() }); weg.push(o); }
    });
    weg.forEach(function (o) { o.parent.remove(o); });
    function dazu(geo, mat) { var n = new THREE.Mesh(geo, mat); n.castShadow = true; n.receiveShadow = true; gruppe.add(n); }
    if (bunt.length) dazu(STREU.verschmelze(bunt), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    nachBild.forEach(function (e) {
      var pos = [], nor = [], uv = [];
      e.teile.forEach(function (t) {
        var g = t.geo.index ? t.geo.toNonIndexed() : t.geo.clone(); g.applyMatrix4(t.matrix);
        var a = g.attributes;
        for (var i = 0; i < a.position.count; i++) { pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); uv.push(a.uv.getX(i), a.uv.getY(i)); }
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      dazu(geo, e.mat);
    });
  }
  function baueHuette() {
    var g = new THREE.Group(), y0 = boden(HU.x, HU.z), K = BAU.kasten, W = BAU.walze, i;
    g.position.set(HU.x, y0, HU.z); g.rotation.y = HU.w; szene.add(g);
    var wandMat = new THREE.MeshStandardMaterial({ map: holzBild('balken'), roughness: 0.95 }), bodenMat = new THREE.MeshStandardMaterial({ map: holzBild('dielen'), roughness: 0.85 });
    bodenMat.map.repeat.set(3, 2);
    var glas = 0xb4d8ea;
    function leucht(f, s) { return new THREE.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: s || 1, roughness: 0.5 }); }
    // Boden und Wände (vorn mit Tür)
    var bo = K(6.0, 0.04, 4.6, bodenMat, g, 0, 0.0, 0); bo.castShadow = false;
    K(6.2, 2.3, 0.18, wandMat, g, 0, 1.15, -2.31); K(0.18, 2.3, 4.8, wandMat, g, -3.01, 1.15, 0); K(0.18, 2.3, 4.8, wandMat, g, 3.01, 1.15, 0);
    K(3.7, 2.3, 0.18, wandMat, g, -1.25, 1.15, 2.31); K(1.2, 2.3, 0.18, wandMat, g, 2.5, 1.15, 2.31); K(1.3, 0.35, 0.18, wandMat, g, 1.25, 2.13, 2.31);
    K(0.08, 1.95, 1.2, 0x5a3a1e, g, 1.95, 0.98, 2.95);           // die Tür steht weit offen
    K(1.5, 0.08, 0.9, 0x7a5a3a, g, 1.25, 0.04, 2.85).castShadow = false;       // Schwelle mit Fußmatte
    // Fenster: links, vorn und hinten
    [[-3.01, 0.4, Math.PI / 2], [-1.6, 2.31, 0], [-0.3, -2.31, 0]].forEach(function (f) {
      var fe = new THREE.Group(); fe.position.set(f[0], 1.35, f[1]); fe.rotation.y = f[2]; g.add(fe);
      K(1.0, 0.8, 0.24, 0xf3e6c8, fe, 0, 0, 0); K(0.86, 0.66, 0.26, glas, fe, 0, 0, 0); K(0.06, 0.7, 0.28, 0xf3e6c8, fe, 0, 0, 0); K(0.9, 0.06, 0.28, 0xf3e6c8, fe, 0, 0, 0);
    });
    // Blumenkasten unter dem vorderen Fenster
    K(1.0, 0.18, 0.22, 0x8a4f26, g, -1.6, 0.85, 2.55); for (i = 0; i < 4; i++) BAU.netz(new THREE.SphereGeometry(0.1, 7, 5), [0xe5412d, 0xffe36b, 0xff6fae, 0xe5412d][i], g, -1.95 + i * 0.23, 1.0, 2.55);
    // Holzstapel draußen an der rechten Wand
    // ----- innen: alles Gemütliche (nur sichtbar, wenn man in der Nähe ist) -----
    var innen = new THREE.Group(); g.add(innen);
    // Bett mit Federbett und Kissen
    K(1.0, 0.36, 2.0, 0x7a4a2a, innen, -2.45, 0.2, -1.22); K(1.0, 0.85, 0.08, 0x6a3e20, innen, -2.45, 0.46, -2.2);
    K(0.92, 0.14, 1.9, 0xf4efe4, innen, -2.45, 0.45, -1.2); K(0.98, 0.14, 1.25, 0xc0392b, innen, -2.45, 0.55, -0.85);
    for (i = 0; i < 3; i++) K(0.99, 0.15, 0.08, 0xfff4e0, innen, -2.45, 0.55, -1.25 + i * 0.4);
    K(0.66, 0.13, 0.34, 0xffffff, innen, -2.45, 0.58, -1.92); BAU.netz(new THREE.SphereGeometry(0.11, 8, 6), 0x8a5a2a, innen, -2.2, 0.68, -1.85);      // ein kleiner Teddy
    // Ofen mit Feuer, Rohr, Kessel und Brennholz
    K(0.7, 0.8, 0.6, 0x2b2b2b, innen, 2.35, 0.42, -1.82); K(0.76, 0.06, 0.66, 0x1a1a1a, innen, 2.35, 0.85, -1.82);
    var feuer = K(0.36, 0.24, 0.03, leucht(0xff7a1a, 1.4), innen, 2.35, 0.38, -1.51); feuer.castShadow = false;
    W(0.08, 0.08, 1.9, 0x333333, innen, 2.45, 1.82, -1.95); W(0.11, 0.13, 0.17, 0xc0392b, innen, 2.2, 0.97, -1.75);
    for (i = 0; i < 3; i++) W(0.08, 0.08, 0.55, i === 1 ? 0x9a6a3a : 0x7a4a2a, innen, 1.3 + (i % 2) * 0.16, 0.08 + (i > 1 ? 0.14 : 0), -2.05, 8).rotation.z = Math.PI / 2;
    // Tisch mit Laterne und zwei Tassen, Eckbank zum Sitzen
    K(1.15, 0.06, 0.75, 0x9a6b3f, innen, -0.7, 0.76, 0.9); K(0.12, 0.72, 0.5, 0x7a4a2a, innen, -1.1, 0.37, 0.9); K(0.12, 0.72, 0.5, 0x7a4a2a, innen, -0.3, 0.37, 0.9);
    K(0.75, 0.01, 0.75, 0xd94b3a, innen, -0.7, 0.795, 0.9).castShadow = false;
    W(0.07, 0.08, 0.2, leucht(0xffd27a, 1.2), innen, -0.55, 0.9, 0.75); K(0.18, 0.04, 0.18, 0x2b2b2b, innen, -0.55, 1.02, 0.75);
    W(0.045, 0.04, 0.09, 0xffffff, innen, -0.95, 0.84, 1.05); W(0.045, 0.04, 0.09, 0x3a7bd5, innen, -0.85, 0.84, 0.7);
    K(0.45, 0.08, 1.6, 0x9a6b3f, innen, -2.67, 0.51, 0.9); K(0.08, 0.5, 1.6, 0x7a4a2a, innen, -2.88, 0.8, 0.9); K(0.4, 0.47, 0.1, 0x7a4a2a, innen, -2.67, 0.24, 0.9);
    K(0.36, 0.06, 1.5, 0x6d8f4e, innen, -2.65, 0.57, 0.9);                     // grünes Sitzkissen
    // Regal mit Gläsern und Büchern
    K(0.3, 1.6, 1.2, 0x6a3e20, innen, 2.8, 0.82, 0.6);
    for (i = 0; i < 3; i++) K(0.34, 0.04, 1.2, 0x9a6b3f, innen, 2.76, 0.4 + i * 0.5, 0.6);
    [[0.25, 0xe5a13a], [0.55, 0xd94b3a], [0.85, 0x7ab55c]].forEach(function (j) { W(0.07, 0.07, 0.18, j[1], innen, 2.72, 0.52, j[0]); });
    [[0.3, 0x2d6fa8], [0.42, 0x8e44ad], [0.54, 0xc0392b]].forEach(function (b) { K(0.2, 0.3, 0.1, b[1], innen, 2.72, 1.07, b[0]); });
    W(0.04, 0.04, 0.14, 0xfff4e0, innen, 2.72, 1.49, 0.9); W(0.025, 0.02, 0.04, leucht(0xffc15a, 1.6), innen, 2.72, 1.58, 0.9);   // eine Kerze
    // bunter Teppich, Bild an der Wand, Hut und Jacke des Försters an der Tür
    var tp = K(1.9, 0.015, 1.3, 0xb5462a, innen, 0.55, 0.03, -0.45); tp.castShadow = false; K(1.5, 0.017, 0.9, 0xe0a04a, innen, 0.55, 0.031, -0.45).castShadow = false;
    K(0.9, 0.62, 0.04, 0x5a3a1e, innen, 1.0, 1.45, -2.2); K(0.78, 0.5, 0.045, 0x7fb6d6, innen, 1.0, 1.45, -2.2); K(0.78, 0.2, 0.05, 0x5f9a4a, innen, 1.0, 1.29, -2.2);
    W(0.13, 0.16, 0.12, 0x3f5a2e, innen, 0.35, 1.72, 2.16); W(0.22, 0.22, 0.02, 0x3f5a2e, innen, 0.35, 1.66, 2.16);
    K(0.4, 0.6, 0.08, 0x4a6b3a, innen, -0.2, 1.4, 2.16);
    // ----- Dach (unsichtbar, solange man drinnen ist) mit Schornstein -----
    var dach = new THREE.Group(); g.add(dach);
    var KS = FORMEN.Kleber(); KS.an({ y: 2.36 }, function () { klebeSatteldach(KS, 7.0, 5.5, 1.3, 0x8a5136, 8); });
    KS.farbe(0x5a3a1e).stab([-3.3, 2.2, 2.42], [3.3, 2.2, 2.42], 0.09, 6).stab([-3.3, 2.2, -2.42], [3.3, 2.2, -2.42], 0.09, 6);
    klebeZiegel(KS, 0.5, 1.6, 0.5, 2.45, 2.6, -1.4, 0xa8583f, 6); KS.farbe(0x8a847a).kasten(0.64, 0.1, 0.64, 2.45, 4.24, -1.4, 0.02);
    var hd = KS.netz();
    var giebel = new THREE.Shape(); giebel.moveTo(-2.4, 0); giebel.lineTo(2.4, 0); giebel.lineTo(0, 1.25); giebel.lineTo(-2.4, 0);
    [-3.01, 2.86].forEach(function (x) { var gm = BAU.netz(new THREE.ExtrudeGeometry(giebel, { depth: 0.15, bevelEnabled: false }), wandMat, dach, x, 2.3, 0); gm.rotation.y = Math.PI / 2; });
    // außen: runde Eckbalken, die über Kreuz stehen, Fensterläden, Holzstapel aus Scheiten, Steinsockel, Hirschgeweih über der Tür
    var KA = FORMEN.Kleber(), q, k2;
    for (q = 0; q < 9; q++) [[-3.01, -2.31], [3.01, -2.31], [-3.01, 2.31], [3.01, 2.31]].forEach(function (e) {
      var hy = 0.14 + q * 0.255; KA.farbe(0x8a5a33, 0.9 + (q % 3) * 0.08);
      if (q % 2) KA.stab([e[0] - 0.34, hy, e[1]], [e[0] + 0.34, hy, e[1]], 0.13, 7); else KA.stab([e[0], hy, e[1] - 0.34], [e[0], hy, e[1] + 0.34], 0.13, 7);
    });
    [-1, 1].forEach(function (s) { KA.farbe(0x3f7a45).kasten(0.42, 0.86, 0.06, -1.6 + s * 0.76, 1.35, 2.43, 0.01).farbe(0xf3e6c8).kasten(0.12, 0.12, 0.08, -1.6 + s * 0.76, 1.42, 2.44, 0); });
    for (q = 0; q < 5; q++) for (k2 = 0; k2 < 7 - (q % 2); k2++) { var hz0 = -0.32 + k2 * 0.23 + (q % 2) * 0.115; KA.farbe(0x7a5236, 0.85 + ((q * 3 + k2) % 4) * 0.1).stab([3.14, 0.12 + q * 0.19, hz0], [3.7, 0.12 + q * 0.19, hz0], 0.108, 6).farbe(0xe2bd86, 0.9 + ((q + k2) % 3) * 0.07).stab([3.7, 0.12 + q * 0.19, hz0], [3.715, 0.12 + q * 0.19, hz0], 0.098, 6); }
    for (q = 0; q < 16; q++) { var sx = -2.8 + q * 0.38; if (sx < 0.3 || sx > 2.2) KA.farbe(0x9d968a, 0.88 + (q % 4) * 0.06).knubbel(0.24, sx, 0.03, 2.42, 0.2, 0, 0.7, q); KA.farbe(0x9d968a, 0.88 + (q % 3) * 0.07).knubbel(0.24, sx, 0.03, -2.42, 0.2, 0, 0.7, q + 20); }
    [-1, 1].forEach(function (s) { KA.farbe(0xe8dcc0).stab([1.25 + s * 0.05, 2.28, 2.44], [1.25 + s * 0.3, 2.62, 2.56], 0.03, 5).stab([1.25 + s * 0.2, 2.48, 2.52], [1.25 + s * 0.42, 2.5, 2.6], 0.022, 5).stab([1.25 + s * 0.3, 2.62, 2.56], [1.25 + s * 0.24, 2.84, 2.56], 0.022, 5); });
    klebe(g, [innen, dach]); klebe(innen); klebe(dach); dach.add(hd); g.add(KA.netz());
    huette = { g: g, innen: innen, dach: dach, feuer: feuer, y: y0 };
  }
  // Sitzplatz auf der Eckbank (für SITZE): Blick zum Tisch, Lotte rutscht neben einen
  function huetteSitz() {
    var s = huWelt(-2.6, 1.25), f = huWelt(-2.6, 0.5), kurs = Math.atan2(HU.cw, -HU.sw);
    return { x: s[0], z: s[1], pose: 'bank', kurs: kurs, fx: f[0] - s[0], fz: f[1] - s[1], text: '🪑 Auf die Eckbank setzen', tee: true };
  }

  // hinein oder hinaus: Dach weg, damit man drinnen etwas sieht, und kein Regen unter dem Dach
  function huetteRein(drin) {
    huetteDrin = drin;
    if (huette) huette.dach.visible = !drin;
    szene.userData.unterDach = drin;
    if (!drin || modus !== 'fuss') return;
    if (fuehrt && mitPferd) { fuehre(false); KERN.meldung(mein.name + ' passt nicht durch die Tür und wartet draußen.', 'knapp'); }
    if (WETTER.gewitter() && sturmLauf && !sturmLauf.huette) { sturmLauf.huette = true; lohn(4, '⛈️ Sicher in der Waldhütte!'); sage('Puh, geschafft! Hier drin sind wir sicher vor dem Gewitter.', 5, true); }
    else if (WETTER.regnet()) sage('Puh, hier drin ist es schön trocken!', 4);
    else if (!getan.huette) { getan.huette = true; sage('Wie gemütlich! Hier könnte man glatt übernachten.', 5); }
  }
  // Lotte geht durch die Tür: Ziel vor oder hinter der Tür, solange sie auf der anderen Seite ist als man selbst
  function huetteWeg(bx, bz) {
    if (Math.abs(bx - HU.x) > 12 || Math.abs(bz - HU.z) > 12) return null;
    var bDrin = inHuette(bx, bz);
    if (bDrin === huetteDrin) return null;
    var l = huLokal(bx, bz), amTuerSpalt = Math.abs(l[0] - 1.25) < 0.5;
    if (!bDrin) return amTuerSpalt && l[1] > 2.0 && l[1] < 4.3 ? huWelt(1.25, 1.0) : huWelt(1.25, 3.4);
    return amTuerSpalt && l[1] > 1.1 ? huWelt(1.25, 3.8) : huWelt(1.25, 1.9);
  }
  // Was man in der Hütte tun kann
  function huetteAktion() {
    var l = huLokal(I.x, I.z), amBett = Math.hypot(l[0] + 2.45, l[1] + 1.2) < 1.7, amOfen = Math.hypot(l[0] - 2.35, l[1] + 1.8) < 1.6;
    var warten = WETTER.regnet() && !AUSREISSER.jagd() ? { text: WETTER.gewitter() ? '⏳ Warten, bis das Gewitter vorbei ist' : '⏳ Warten, bis der Regen aufhört', tun: abwarten } : null;
    var schlafen = opt.hof && !nacht ? { text: '🛏️ In der Hütte übernachten', tun: fragUebernachten } : null;
    if (amBett && schlafen) { if (warten) zweitListe.push(warten); return schlafen; }
    if (amOfen) { if (warten) zweitListe.push(warten); return { text: '🔥 Am Ofen aufwärmen', tun: aufwaermen }; }
    if (warten) { if (schlafen) zweitListe.push(schlafen); return warten; }
    if (schlafen) zweitListe.push(schlafen);
    return null;
  }
  function aufwaermen() {
    ich.setzePose('steh'); I.kurs = Math.atan2(huWelt(2.35, -1.8)[0] - I.x, huWelt(2.35, -1.8)[1] - I.z);
    KERN.ton(220, 0.25, 'sine', 0.06); KERN.ton(330, 0.3, 'sine', 0.05, 0.2);
    kalt = false;
    if (!getan.ofen) { getan.ofen = true; lohn(1, '🔥 Herrlich warm am Ofen'); } else KERN.meldung('🔥 Schön warm!', 'gut');
    sage(['Das knistert so schön!', 'Meine Hände sind wieder warm.', 'Riechst du das Holz?'][Math.floor(Math.random() * 3)], 4);
  }
  function teeTrinken() {
    ich.setzePose('essen'); freundin.setzePose('essen'); I.poseZeit = 2.2; I.pose = 'sitzt';
    [0, 0.6].forEach(function (t) { KERN.ton(660, 0.08, 'sine', 0.05, t); });
    if (!getan.tee) { getan.tee = true; lohn(2, '☕ Ein heißer Tee in der Waldhütte'); } else KERN.meldung(['☕ Mmmh, Pfefferminztee!', '🍪 Ein Keks aus der Dose!', '🍯 Tee mit Honig!'][Math.floor(Math.random() * 3)], 'gut');
  }
  // Abwarten: ein Stündchen vergeht, dann ist der Regen vorbei
  function abwarten() {
    var alt = modus; modus = 'karte'; KERN.setzeAktion(null); REITEN.zweit(null);
    var sturm = WETTER.gewitter();
    HOFTAG.blende((sturm ? '⛈️' : '🌧️') + '<br>Ihr wartet in der warmen Hütte …<br><small>🔥 Das Feuer knistert, draußen prasselt der Regen.</small>', true);
    setTimeout(function () {
      var d = STAND.daten;
      WETTER.setze(Math.min(20, d.stunde + 1), 'wolken'); d.wetterRest = 240;
      if (szene.userData.licht) szene.userData.licht.wetterBereit = false;
      if (sturmLauf) { sturmLauf = null; sturmIn = 1e9; }
      STAND.speichere();
      HOFTAG.blende(null, false);
      modus = alt;
      KERN.meldung(sturm ? '🌦️ Das Gewitter ist vorbeigezogen.' : '🌤️ Der Regen hat aufgehört.', 'gut');
      sage(sturm ? 'Puh, das war laut! Jetzt können wir weiter.' : 'Schau, es hört auf zu regnen!', 5, true);
    }, 2200);
  }
  // art = 'zelt': im Zelt am Zeltplatz im Tiefen Wald (seit 02.12.2026), sonst in der Waldhütte
  function fragUebernachten(art) {
    var alt = modus, zelt = art === 'zelt'; modus = 'karte';
    var frueh = STAND.daten.stunde < 17, name = mitPferd ? KERN.esc(mein.name) : '';
    KERN.zeigeKarte('mitte', '<h2>' + (zelt ? '⛺ Im Zelt übernachten' : '🛏️ In der Waldhütte übernachten') + '</h2><div class="details">' +
      (frueh ? 'Es ist erst ' + WETTER.uhr() + ' Uhr. Wollt ihr wirklich schon schlafen gehen? ' : 'Es ist ' + WETTER.uhr() + ' Uhr, langsam wird es Zeit fürs Bett. ') +
      (zelt ? 'Du kriechst in deinen Schlafsack' + (mitFreundin ? ', Lotte schläft im Zelt nebenan' : '') + (mitPferd ? ', und ' + name + ' döst angebunden am Baum' : '') + '.'
        : 'Du kuschelst dich ins Federbett' + (mitFreundin ? ', Lotte schläft auf der Eckbank' : '') + (mitPferd ? ', und ' + name + ' wartet vor der Hütte' : '') + '.') +
      '<br>Morgen früh um <b>7 Uhr</b> geht es von hier aus weiter.</div>',
      [{ text: '🌙 Gute Nacht', aktion: function () { uebernachte(art); } }, { text: 'Doch nicht', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); modus = alt; } }]);
  }
  function uebernachte(art) {
    var zelt = art === 'zelt';
    if (zelt) TERMINE.erlebt('zelt');
    KERN.schliesseKarte(); modus = 'karte'; KERN.setzeAktion(null); REITEN.zweit(null); setzeHinweis(null);
    if (I.sitzt) { I.sitzt = null; ich.setzeHoehe(0.8); }
    HOFTAG.blende(zelt ? '🌙<br>Gute Nacht im Zelt!<br><small>✨ Über dem Wald funkeln die Sterne, das Feuer glimmt noch … 💤</small>' : '🌙<br>Gute Nacht in der Waldhütte!<br><small>🔥 Der Ofen knistert, draußen ruft eine Eule … 💤</small>', true);
    [392, 330, 262].forEach(function (f, i) { KERN.ton(f, 0.5, 'sine', 0.12, i * 0.35); });
    setTimeout(function () {
      var n = HOFTAG.neuerTag(mitPferd), d = STAND.daten, erste = zelt ? !d.zeltNaechte : !d.huettenNaechte;
      if (zelt) d.zeltNaechte = (d.zeltNaechte || 0) + 1; else d.huettenNaechte = (d.huettenNaechte || 0) + 1;
      feuerAn = false;
      sturmLauf = null; sturmIn = 1e9; dauer = 0;
      // morgens: man steht neben dem Bett, Lotte am Tisch, das Pferd vor der Tür
      var Z0 = TIEFWALD.ZELTE[0], F0 = TIEFWALD.FEUER;
      var p = zelt ? [Z0[0] - 2.4, Z0[1] + 1.2] : huWelt(-1.4, -0.9), q = zelt ? [F0.x + 2.4, F0.z - 2.2] : huWelt(-0.4, -0.2);
      I.x = p[0]; I.z = p[1]; I.kurs = zelt ? Math.atan2(F0.x - p[0], F0.z - p[1]) : Math.atan2(HU.sw, HU.cw); I.tempo = 0; I.pose = null; I.poseZeit = 0; ich.setzePose('steh'); ich.setzeHoehe(0.8);
      B.x = q[0]; B.z = q[1]; freundin.setzePose('steh'); freundin.setzeHoehe(0.8);
      kamW = I.kurs + Math.PI;
      if (zelt) { if (mitPferd && !fest && Math.hypot(M.x - F0.x, M.z - F0.z) > 14) M.setze(F0.x + 5, F0.z + 8, 0); }
      else if (mitPferd && !fest && Math.hypot(M.x - HU.x, M.z - HU.z) > 9) { var v = huWelt(1.0, 5.6); M.setze(v[0], v[1], HU.w); }
      if (szene.userData.licht) szene.userData.licht.wetterBereit = false;
      if (erste) { muenzen += 5; d.muenzen += 5; }
      STAND.speichere();
      HOFTAG.blende(null, false);
      [523, 659, 784].forEach(function (f, i) { KERN.ton(f, 0.3, 'triangle', 0.12, 0.4 + i * 0.16); });
      setTimeout(function () {
        KERN.zeigeKarte('mitte', '<div class="klein">' + KALENDER.text() + ' · 7:00 Uhr · ' + WETTER.NAME[d.wetter] + '</div><h2>☀️ Guten Morgen ' + (zelt ? 'am Zeltplatz!' : 'in der Waldhütte!') + '</h2>' +
          '<div class="details">' + (zelt ? 'Die Vögel zwitschern, über dem Lindensee liegt Morgennebel.' : 'Ihr habt herrlich geschlafen.') + (mitPferd ? ' ' + KERN.esc(mein.name) + ' hat brav ' + (zelt ? 'am Baum' : 'vor der Hütte') + ' gewartet.' : '') +
          ' Gestern hast du <b>' + n.gestern + ' von ' + n.anzahl + '</b> Aufgaben geschafft.' +
          (n.heim.length ? '<br>Die Hofkinder haben ' + n.heim.join(' und ') + ' in den Stall gebracht.' : '') +
          '<br>Die Pferde auf dem Hof haben Hunger, und die Boxen müssen gemistet werden.' + n.fohlenNacht + '</div>' +
          (erste ? '<div class="lohn">+5 🪙 für deine erste Nacht ' + (zelt ? 'im Zelt' : 'in der Waldhütte') + '</div>' : '') +
          '<h3 style="margin:8px 0 0;color:#7a3b12">📋 Deine Aufgaben heute</h3>' + HOFTAG.aufgabenHtml(),
          [{ text: 'Auf geht’s!', aktion: function () { KERN.schliesseKarte(); modus = 'fuss'; } }]);
        sage('Guten Morgen! Hast du auch so gut geschlafen?', 5);
      }, 1300);
    }, 2300);
  }

  // ---------- Die Hengste im Gestüt Sonnenwiese über den Zaun ansehen (js/land.js baut sie, js/fahrt.js hat die Karte) ----------
  function hengstAktion(x, z, weit) {
    var H = LAND.hengstNah(landG, x, z, weit);
    return H ? { text: '🔎 ' + H.def.name + ' ansehen', tun: function () { hengstAnsehen(H); } } : null;
  }
  function hengstAnsehen(H) {
    var alt = modus; modus = 'karte';
    if (alt === 'fuss') { I.kurs = Math.atan2(H.x - I.x, H.z - I.z); I.tempo = 0; }
    KERN.zeigeKarte('mitte', FAHRT.hengstKarte(H.def), [{ text: 'Schön!', aktion: function () { KERN.schliesseKarte(); modus = alt; } }]);
    if (!getan['hengst' + H.def.id]) { getan['hengst' + H.def.id] = true; sage(['Schau mal, wie schön der glänzt!', 'Ob der der Papa von unserem nächsten Fohlen wird?', 'Der ist ja riesig!'][Math.floor(Math.random() * 3)], 5); }
  }

  // ---------- Grenzen: Rand, Bäume, Häuser, Baumstämme ----------
  function grenze(r) {
    // ganz außen hört das Land auf; der Hof selbst ist eingezäunt: hinein geht es nur durchs Tor oder über die Zufahrt
    var LB = LAND.B, HS = LAND.HOFSPERRE, rad0 = r.radius || 0.55;
    r.x = Math.max(LB.x0 + 40, Math.min(LB.x1 - 40, r.x)); r.z = Math.max(LB.z0 + 40, Math.min(LB.z1 - 40, r.z));
    // Rund um den Hof steht ein Zaun (js/hof.js). Von Süden kommt man bis an den Zaun heran (dort ist man schon wieder „auf dem Hof“),
    // im Westen, Osten und Norden hält er hier draußen auf – außer in den Toren.
    if (r.x > HS.x0 - rad0 && r.x < HS.x1 + rad0 && r.z > HS.z0 - rad0 && r.z < HS.z1 - 1.6) {
      var HT = LAND.HOFTORE;
      var inZufahrt = r.x > HT.zufahrt.x0 + 0.5 && r.x < HT.zufahrt.x1 - 0.5 && r.z < HS.z0 + 8;
      var imWest = r.x < HS.x0 + 8 && Math.abs(r.z - HT.west.z) < HT.west.halb - 0.3, imOst = r.x > HS.x1 - 8 && Math.abs(r.z - HT.ost.z) < HT.ost.halb - 0.3;
      if (!inZufahrt && !imWest && !imOst && (!opt || !opt.hof || nacht || dauer > 2.5)) {
        var li0 = r.x - (HS.x0 - rad0), re0 = HS.x1 + rad0 - r.x, ob0 = r.z - (HS.z0 - rad0), m0 = Math.min(li0, re0, ob0);
        if (m0 === li0) r.x = HS.x0 - rad0; else if (m0 === re0) r.x = HS.x1 + rad0; else r.z = HS.z0 - rad0;
      }
    }
    var cx = Math.floor(r.x / 8), cz = Math.floor(r.z / 8), i, t, dx, dz, e, min, rad = r.radius || 0.55;
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
      var zelle = baumRaster[(cx + a) + ',' + (cz + b)];
      if (!zelle) continue;
      for (i = 0; i < zelle.length; i++) { t = zelle[i]; dx = r.x - t[0]; dz = r.z - t[1]; e = Math.hypot(dx, dz); min = t[2] + rad; if (e < min && e > 0.001) { r.x = t[0] + dx / e * min; r.z = t[1] + dz / e * min; } }
    }
    kastenGrenze(r, rad);
    STADT.grenze(r, rad);                                 // Wände und Möbel der Läden in der Altstadt (js/stadtleben.js)
    HAFEN.grenze(r, rad);                                 // Geländer und Bude am Fährhafen (js/hafen.js)
    HENGSTHOF.grenze(r, rad);                             // Zäune, Wände und Tore im Gestüt (js/hengsthof.js)
    huetteGrenze(r, r.radius ? r.radius : 1.0);           // Pferde (ohne radius) sind zu breit für die Hüttentür
    for (i = 0; i < kreise.length; i++) { t = kreise[i]; dx = r.x - t[0]; dz = r.z - t[1]; e = Math.hypot(dx, dz); min = t[2] + rad; if (e < min && e > 0.001) { r.x = t[0] + dx / e * min; r.z = t[1] + dz / e * min; } }
    var kf = FELDER[4];                                  // Zaun der Kuhweide
    if (r.x > kf[0] - rad && r.x < kf[2] + rad && r.z > kf[1] - rad && r.z < kf[3] + rad) {
      var li = r.x - kf[0] + rad, re = kf[2] + rad - r.x, ob = r.z - kf[1] + rad, un = kf[3] + rad - r.z, m = Math.min(li, re, ob, un);
      if (m === li) r.x = kf[0] - rad; else if (m === re) r.x = kf[2] + rad; else if (m === ob) r.z = kf[1] - rad; else r.z = kf[3] + rad;
    }
    // Traktoren und Schafe weichen nicht aus
    traktoren.forEach(function (T) { dx = r.x - T.x; dz = r.z - T.z; e = Math.hypot(dx, dz); if (e < 2.6 + rad && e > 0.01) { r.x = T.x + dx / e * (2.6 + rad); r.z = T.z + dz / e * (2.6 + rad); } });
    // Baumstämme: im Trab oder Galopp springt das Pferd, sonst ist hier Schluss
    if (r.schritt) for (i = 0; i < staemme.length; i++) {
      var S = staemme[i];
      if (!S.da) continue;
      dx = r.x - S.x; dz = r.z - S.z;
      var laengs = dx * S.tx + dz * S.tz, quer = -dx * S.tz + dz * S.tx;
      if (Math.abs(quer) > S.lang + 0.4 || Math.abs(laengs) > 4.4) continue;
      var vor = Math.sin(r.kurs) * S.tx + Math.cos(r.kurs) * S.tz, hin = vor * laengs < 0;
      var weit = 4.4 + r.tempo * 0.32;
      if (!r.sprung && hin && Math.abs(vor) > 0.45 && r.tempo >= 1.6 && Math.abs(laengs) < weit / 2 + 0.15) {
        r.springe(weit, 1.2);
        if (r === M && modus === 'ritt') { KERN.ton(300, 0.1, 'triangle', 0.12); if (!S.gesprungen) { S.gesprungen = true; lohn(2, '🪵 Hopp! Über den Baumstamm'); } }
      } else if (!r.sprung && Math.abs(laengs) < 0.95) {
        var seite = laengs >= 0 ? 1 : -1; r.x = S.x + S.tx * 0.95 * seite - S.tz * quer; r.z = S.z + S.tz * 0.95 * seite + S.tx * quer;
        if (r === M && modus === 'ritt') { r.tempo = Math.min(r.tempo, 0.6); M.eigen = Math.min(M.eigen, 1.2); tipp('🪵 Ein Baumstamm! Mit etwas Schwung springt dein Pferd von allein drüber. Oder reite außen herum.'); }
      }
    }
  }
  // Was Bello beim Gassigehen von hier wissen muss (js/gassi.js)
  var gassiWelt = { id: 'land', dz: 0, y: function (x, z) { return Math.max(fussHoehe(x, z), WASSER - 0.25); }, art: function (x, z) { return WASSER - boden(x, z) > 0.05 && !aufBruecke(x, z) ? 'wasser' : hufBoden(x, z); }, grenze: function (o) { fussGrenze(o); },
    ich: function () { return { x: I.x, z: I.z, kurs: I.kurs, tempo: modus === 'fuss' ? I.tempo : 0, figur: ich, drin: modus !== 'fuss' || !!I.sitzt || !!I.kanu || !!huetteDrin || STADT.besetzt() || HENGSTHOF.besetzt() }; },
    halte: function (x, z) { I.x = x; I.z = z; }, karte: function (h, k) { gassiKarte = API.fuerKalender(); if (gassiKarte) gassiKarte.karte(h, k); }, zu: function () { if (gassiKarte) gassiKarte.frei(); }, get szene() { return szene; } }, gassiKarte = null;
  function fussGrenze(o) {
    grenze(o);
    for (var i = 0; i < staemme.length; i++) {          // zu Fuß steigt man einfach außen herum
      var S = staemme[i]; if (!S.da) continue;
      var dx = o.x - S.x, dz = o.z - S.z, laengs = dx * S.tx + dz * S.tz, quer = -dx * S.tz + dz * S.tx;
      if (Math.abs(quer) < S.lang && Math.abs(laengs) < 0.6) { var s = laengs >= 0 ? 1 : -1; o.x = S.x + S.tx * 0.6 * s - S.tz * quer; o.z = S.z + S.tz * 0.6 * s + S.tx * quer; }
    }
  }

  // ---------- Reden, Hinweise, Lohn ----------
  // Bei der Nachtwanderung (nacht) schweigen die Sprüche und Tipps vom Tag: Dann redet nur js/nachtwanderung.js (mit "immer").
  var dorfVorher = 'ritt', dorfFrisst = 0, dorfOffen = false;
  function sage(text, sek, immer) { if (!mitFreundin || (nacht && !immer)) return; redeZeit = sek || 5; setzeHinweis('Lotte: „' + text + '“'); }
  function tipp(text, sek, immer) { if ((nacht && !immer) || (redeZeit > 0 && tippZeit <= 0)) return; tippZeit = sek || 3.5; redeZeit = Math.max(redeZeit, 0.01); setzeHinweis(text); }
  function setzeHinweis(text) {
    if (text === hinweisAlt) return;
    hinweisAlt = text;
    KERN.el('weltHinweis').textContent = text || '';
    document.body.classList.toggle('mit-hinweis', !!text);
  }
  function lohn(n, text) { muenzen += n; STAND.daten.muenzen += n; STAND.speichere(); KERN.meldung(text + '  +' + n + ' 🪙', 'perfekt'); KERN.klang('gut'); }
  function stegPunkt(lx, lz) { var c = Math.cos(STEG.w), s2 = Math.sin(STEG.w); return [STEG.x + lx * c + lz * s2, STEG.z - lx * s2 + lz * c]; }
  function aufSteg(x, z) {
    var dx = x - STEG.x, dz = z - STEG.z, c = Math.cos(STEG.w), s2 = Math.sin(STEG.w), lx = dx * c - dz * s2, lz = dx * s2 + dz * c;
    return Math.abs(lx) < 0.85 && lz > -0.8 && lz < 9.2 ? lz : null;
  }
  // Wege und Brückenbretter liegen als dünne Schicht auf dem Gelände: So viel höher stehen die Füße dort
  function wegDicke(x, z) { var b = hufBoden(x, z); return b === 'holz' ? 0.045 : Math.abs(x - HU.x) + Math.abs(z - HU.z) < 4 ? 0.034 : b !== 'gras' && !ALTSTADT.bodenY(x, z) && !HENGSTHOF.bodenY(x, z) ? 0.022 : 0; }
  function fussHoehe(x, z) { return aufSteg(x, z) !== null ? Math.max(0.12, boden(x, z)) : hoehe(x, z) + HENGSTHOF.bodenY(x, z) + STADT.bodenY(x, z) + wegDicke(x, z); }

  // ---------- Aufsteigen, Absteigen, Führen, Pferd wechseln ----------
  function setzAuf(fig, tier) {
    if (fig.wurzel.parent) fig.wurzel.parent.remove(fig.wurzel);
    fig.gehe(0, 0); fig.setzeHoehe(0, true); fig.setzePose('reiten', true);
    fig.wurzel.position.set(0, REIT_SITZ.y, REIT_SITZ.z); fig.wurzel.rotation.set(0, 0, 0); fig.wurzel.visible = true;
    tier.koerper.add(fig.wurzel);
  }
  function setzAb(fig, P, R) {
    if (fig.wurzel.parent) fig.wurzel.parent.remove(fig.wurzel);
    szene.add(fig.wurzel);
    fig.setzeHoehe(0.8, true); fig.setzePose('steh', true);
    P.x = R.x + Math.cos(R.kurs) * 1.3; P.z = R.z - Math.sin(R.kurs) * 1.3; P.kurs = R.kurs;
  }
  function steigeAb(still) {
    if (modus !== 'ritt') return;
    if (rennen) beendeRennen(null);
    modus = 'fuss'; fuehrt = false;
    M.eigen = 0; M.wunsch = 0; M.festerGang = null;
    setzAb(ich, I, M); I.sitzt = null; I.pose = null; I.tempo = 0; I.poseZeit = 0;
    if (!wieHof) kamW = M.kurs + Math.PI;
    if (mitFreundin) { setzAb(freundin, B, F); freund.setzeKopfTief(1); }
    meins.setzeKopfTief(1);
    if (!still) { KERN.ton(520, 0.1, 'triangle', 0.14); sage('Gute Idee, ich steige auch ab. Die Pferde dürfen grasen.', 5); }
  }
  function steigeAuf() {
    if (!mitPferd) return;
    VORRAT.zeigeKorb(ich, false); modus = 'ritt'; fuehrt = false; bindeLos(); I.sitzt = null; strick.visible = false;
    setzAuf(ich, meins); meins.setzeKopfTief(0);
    if (mitFreundin) { setzAuf(freundin, freund); freund.setzeKopfTief(0); }
    if (schwimmer) schwimmer.visible = false; angel = null;
    kamera.userData.sprung = false;
    KERN.ton(660, 0.1, 'triangle', 0.14);
    sage('Weiter geht’s!', 3);
  }
  // ---------- Anbinden (js/anbinden.js): Das Pferd geht zum Baum und bleibt dort, Lotte bindet ihres daneben an ----------
  var fest = null, festF = null, strickM = null, strickF = null;      // fest = { baum, x, z, kurs } solange dein Pferd angebunden ist
  function bindeAn(T) {
    if (!strickM) { strickM = ANBINDEN.strick(szene); strickF = ANBINDEN.strick(szene); }
    fuehrt = false; fest = ANBINDEN.platz(T, M.x, M.z, mitFreundin ? -0.5 : 0);
    festF = mitFreundin ? ANBINDEN.platz(T, M.x, M.z, 1.1) : null;
    KERN.ton(330, 0.07, 'triangle', 0.14); KERN.ton(440, 0.09, 'triangle', 0.14, 0.14);
    KERN.meldung('🪢 ' + mein.name + ' ist angebunden und bleibt hier.', 'gut');
    tipp(ANBINDEN.merksatz(), 7);
  }
  function bindeLos() { fest = festF = null; if (strickM) { strickM.weg(); strickF.weg(); } }
  function zeigeStricke() {
    if (!strickM) return;
    if (fest && mitPferd) { meins.setzeKopfTief(fest.da ? ANBINDEN.kopfTief(zeit, 1) : 0); strickM.zeige(fest.baum.x, hoehe(fest.baum.x, fest.baum.z), fest.baum.z, fest.baum.r, meins, fest.baum.krone); } else strickM.weg();
    if (festF && mitPferd) { freund.setzeKopfTief(festF.da ? ANBINDEN.kopfTief(zeit, 2) : 0); strickF.zeige(festF.baum.x, hoehe(festF.baum.x, festF.baum.z), festF.baum.z, festF.baum.r, freund, festF.baum.krone); } else strickF.weg();
  }
  function fuehre(an) {
    bindeLos(); fuehrt = an; meins.setzeKopfTief(an ? 0 : 1); if (mitFreundin) freund.setzeKopfTief(an ? 0 : 1);
    KERN.ton(an ? 600 : 440, 0.08, 'triangle', 0.12);
    KERN.meldung(an ? '🐴 ' + mein.name + ' kommt am Strick mit' : '🌿 ' + mein.name + ' darf grasen', 'gut');
  }
  function zeigePferde() {
    meins.setzeFell(mein.fell); meins.setzeAusruestung(mein.ausruestung || {}); meins.setzeSchmutz(mein.schmutz || 0);
    meins.setzeSattel(true, (mein.ausruestung || {}).decke); meins.setzeZaum(true, true);
    freund.setzeFell(ihr.fell); freund.setzeAusruestung(ihr.ausruestung || {}); freund.setzeSchmutz(0); freund.setzeSattel(true, (ihr.ausruestung || {}).decke);
  }
  // mit Lotte die Pferde tauschen: Die beiden Pferde tauschen den Platz, jede reitet das andere weiter
  function tausche() {
    var t = mein; mein = ihr; ihr = t;
    var x = M.x, z = M.z, k = M.kurs; M.setze(F.x, F.z, F.kurs); F.setze(x, z, k);
    zeigePferde();
    KERN.klang('gut'); KERN.meldung('🔄 Du reitest jetzt ' + mein.name + ', Lotte nimmt ' + ihr.name + '.', 'perfekt');
    sage('Na klar, tauschen wir! Pass gut auf ' + mein.name + ' auf.', 5);
  }
  function waehlePferd() {
    var alt = modus; modus = 'karte';
    function zu() { KERN.schliesseKarte(); modus = alt; }
    var html = '<h2>🐴 Pferd wechseln</h2><div class="details">Welches Pferd möchtest du jetzt reiten? ' + (opt.hof ? 'Mia bringt es dir vom Hof und nimmt ' + KERN.esc(mein.name) + ' mit nach Hause.' : '') + '</div><div class="liste" id="pferdListe"></div>';
    KERN.zeigeKarte('mitte', html, [{ text: 'Doch nicht', klasse: 'zweit', aktion: zu }]);
    var liste = document.getElementById('pferdListe');
    function zeile(bild, text, knopf, tun, aktiv) {
      var z = document.createElement('div'); z.className = 'eintrag';
      z.innerHTML = '<div class="bild">' + bild + '</div><div class="text">' + text + '</div>';
      var b = document.createElement('button'); b.type = 'button'; b.textContent = aktiv ? '✔ reitest du' : knopf; b.disabled = !!aktiv; if (aktiv) b.className = 'an';
      b.addEventListener('click', tun); z.appendChild(b); liste.appendChild(z);
    }
    if (mitFreundin) zeile('🔄', 'Mit Lotte tauschen: <b>' + KERN.esc(ihr.name) + '</b>', 'Tauschen', function () { zu(); tausche(); });
    alle.forEach(function (p) {
      if (p.id === ihr.id || p.id === AUSREISSER.pferdId()) return;          // das ausgerissene Pferd kann Mia nicht bringen
      zeile('🐴', '<b>' + KERN.esc(p.name) + '</b><br><small>' + KERN.esc(p.def.art) + '</small>', 'Nehmen', function () {
        zu(); mein = p; zeigePferde();
        KERN.klang('perfekt'); KERN.meldung('🐴 ' + p.name + ' ist da!', 'perfekt');
      }, p.id === mein.id);
    });
  }

  // Kommt man über den Hofrand heraus, bringt man die Kamera vom Hof mit (Ort und Blick): Sie springt nicht, sie gleitet weiter.
  function kameraVomHof(dw) {
    if (!dw || !dw.kp || !dw.kb) return;
    kamera.position.set(dw.kp[0], dw.kp[1], dw.kp[2]); kamBlick.set(dw.kb[0], dw.kb[1], dw.kb[2]); kamera.userData.blick.copy(kamBlick);
    kamera.userData.sprung = false; kamera.fov = 50; kamera.updateProjectionMatrix(); kamera.lookAt(kamBlick);
    kamNah = 1;
  }
  // ---------- der Ablauf ----------
  function beginne() {
    KERN.schliesseKarte();
    modus = 'ritt';
    document.body.className = 'im-welt welt-ausritt' + (wieHof ? ' wie-hof' : ' mit-lenken mit-tempo');
    sage(nacht ? 'Alle da? Dann los! Immer den Leuchtbändern nach. Und bleibt schön zusammen.' : 'Los geht’s! Folge einfach dem Weg, ich bleibe bei dir.', 7, true);
    if (opt.zuFuss || !mitPferd) { steigeAb(true); if (mitPferd && opt.fest) {          // das Pferd steht schon draußen am Baum: Man geht ohne es hinaus
        M.setze(opt.fest.x, opt.fest.z, opt.fest.kurs); bindeAn(opt.fest.baum); fest.x = M.x; fest.z = M.z; fest.kurs = M.kurs; fest.da = true; tippZeit = 0;
        I.x = opt.durch.x; I.z = opt.durch.z; I.kurs = opt.durch.kurs;
      } else if (mitPferd) { fuehrt = true; meins.setzeKopfTief(0); if (mitFreundin) freund.setzeKopfTief(0); } }
    // ohne Pferd steht man gleich am Tor (das Pferd, neben dem man sonst absteigt, ist dann weit weg versteckt)
    if (!mitPferd) {
      var zuf = opt.durch === 'zufahrt', sk = zuf ? Math.PI : 0;
      I.x = zuf ? TORE_HOF.zufahrt[0] : START[0]; I.z = zuf ? TORE_HOF.zufahrt[1] - 3 : opt.vomHof ? -121 : START[1]; I.kurs = sk; kamW = sk + Math.PI;
      var dw = opt.durch && typeof opt.durch === 'object' ? opt.durch : null;
      if (dw) { sk = dw.kurs; I.x = dw.x; I.z = dw.z; I.kurs = sk; kamW = typeof dw.w === 'number' ? dw.w : sk + Math.PI; }
      B.x = I.x - 1.2; B.z = I.z - 0.8 * Math.cos(sk); B.kurs = sk; kamera.userData.sprung = true;
    }
    if (nacht) return;
    if (!mitPferd && !fussTipp && !(opt.durch && typeof opt.durch === 'object')) { fussTipp = true; tipp('🥾 Du bist zu Fuß unterwegs. Mit einem Pferd vom Hof kommst du viel weiter!', 6); }
    else if (opt.vomHof) sage(opt.reitet ? 'Warte, ich komme mit! Hier draußen dürfen wir traben und galoppieren.' : 'Warte, ich komme mit! Steig auf, wann du willst.', 6);
  }

  function entdecke(x, z) {
    ORTE.forEach(function (o) {
      if (gefunden[o[0]] || Math.hypot(x - o[2], z - o[3]) > 10) return;
      gefunden[o[0]] = true;
      STAND.daten.orte = STAND.daten.orte || {}; STAND.daten.orte[o[0]] = true;      // fürs Leben gemerkt, nicht nur für diesen Ausritt
      var n = Object.keys(gefunden).length;
      muenzen += 3; STAND.daten.muenzen += 3;
      STAND.merke('ausritt', n);
      KERN.meldung('Entdeckt: ' + o[1] + '  +3 🪙', 'perfekt'); KERN.klang('perfekt');
      if (o[0] === 'dorf') SOUND.spiel('glocke', 0.6, 1, 0.8);
      sage(o[4], 6);
      if (n === ORTE.length) { muenzen += 20; STAND.daten.muenzen += 20; setTimeout(function () { KERN.meldung('Alle Orte entdeckt!  +20 🪙', 'perfekt'); KERN.klang('fanfare'); }, 1600); }
      STAND.speichere();
    });
    aepfel.forEach(function (a) {
      if (!a.da || Math.hypot(x - a.x, z - a.z) > 1.8) return;
      a.da = false; a.netz.visible = false; apfelZahl++; muenzen++; STAND.daten.muenzen++;
      KERN.meldung('🍎 Mmmh!  +1 🪙', 'gut'); SOUND.spiel('apfel', 0.7); KERN.ton(880, 0.1, 'triangle', 0.16); KERN.ton(1320, 0.14, 'triangle', 0.14, 0.08);
    });
    hufeisen.forEach(function (a) {
      if (!a.da || Math.hypot(x - a.x, z - a.z) > 2) return;
      a.da = false; a.netz.visible = false; hufeisenZahl++;
      lohn(4, '🍀 Ein Glückshufeisen! (' + hufeisenZahl + ' von ' + hufeisen.length + ')');
    });
  }

  // Junge Pferde aus dem neuen Stallflügel gehen die ersten Tage nur Schritt und Trab (js/stallbau.js)
  function gangMax() { return mein ? STALLBAU.hoechsterGang(mein.id) : 3; }
  function waehleGang(v) {
    if (v > 0 && gang >= gangMax()) { KERN.meldung(STALLBAU.jungText(mein.id), 'knapp'); return; }
    gang = Math.max(1, Math.min(gangMax(), gang + v));
    KERN.ton(v > 0 ? 700 + gang * 60 : 520, 0.08, 'triangle', 0.12);
    KERN.meldung(GANG_NAME[gang] + (gang === 3 ? '! Juhu!' : ''), gang === 3 ? 'perfekt' : 'gut');
  }
  // Ausreiten im Kalender: Nach RITT_ZEIT Sekunden im Sattel (zusammen an einem Tag, Stehen zählt nicht) ist der Termin abgehakt
  var RITT_ZEIT = 60, rittZeit = 0, rittTag = 0;
  function zaehleRitt(dt) {
    if (!opt.hof || M.tempo < 0.5) return;
    if (rittTag !== KALENDER.tag()) { rittTag = KALENDER.tag(); rittZeit = 0; }
    var vorher = rittZeit; rittZeit += dt;
    if (vorher < RITT_ZEIT && rittZeit >= RITT_ZEIT) TERMINE.erlebt('ausritt');
  }
  function reite(dt) {
    dauer += dt; zaehleRitt(dt);
    var lenk = REITEN.lenkung();
    if (wieHof) {
      // wie auf dem Hof: Der Finger (oder die Pfeiltasten) zeigt, wohin es geht, die Gangart bestimmt das Tempo
      var t = KERN.taste, w = KERN.wisch, sx = (t.rechts ? 1 : 0) - (t.links ? 1 : 0) - w.lenk, sz = (t.langsamer ? 1 : 0) - (t.schneller ? 1 : 0) - w.hoch;
      var kc = Math.cos(kamW), ks = Math.sin(kamW), ex = sx * kc + sz * ks, ez = -sx * ks + sz * kc, st = Math.min(1, Math.hypot(ex, ez));
      M.eigen = st * LAND.GANG_TEMPO[gang]; lenk = 0;
      if (st > 0.05) {
        var diff = winkel(Math.atan2(ex, ez) - M.kurs);
        lenk = Math.max(-1, Math.min(1, diff * 2));
        if (M.tempo < 1.5) M.kurs += lenk * 1.6 * dt * (1 - M.tempo / 1.5);          // aus dem Stand dreht das Pferd auf der Stelle, wie auf dem Hof
      }
      M.festerGang = M.tempo < 4.3 ? 'schritt' : M.tempo < 7.2 ? 'trab' : 'galopp';
    } else {
      M.festerGang = null;
      M.eigen = Math.max(0, Math.min(9.6, (M.eigen || 0) + REITEN.gas() * 4.5 * dt));
    }
    var tief = aufBruecke(M.x, M.z) ? 0 : Math.max(0, WASSER - boden(M.x, M.z));
    M.wunsch = M.eigen * (tief > 0.5 ? 0.4 : tief > 0.08 ? 0.7 : 1);
    if (rennen && rennen.phase === 'start') M.wunsch = 0;
    if (tief > 0.08 && M.tempo > 0.5) { nass += dt; if (nass > 0.28) { nass = 0; KERN.huf(0.1, 2600 + Math.random() * 900); } }
    if (schreck > 0) { schreck -= dt; lenk += Math.sin(zeit * 17) * 0.9; }
    entdecke(M.x, M.z);
    // ab und zu sagt die Freundin etwas
    naechsteRede -= dt;
    if (naechsteRede <= 0 && redeZeit <= 0 && !rennen) { naechsteRede = 30 + Math.random() * 25; sage(WETTER.regnet() ? 'Brr, es regnet. Macht nichts, wir sind nicht aus Zucker!' : SPRUECHE[Math.floor(Math.random() * SPRUECHE.length)], 5); }
    spieleZuPferd(dt);
    var amTor = !wieHof && M.z < -116 && Math.abs(M.x) < 9 && dauer > 8;
    aktuell = rennen && rennen.phase === 'frage' ? { text: '🏁 Wettreiten!', tun: starteRennen } : amTor ? { text: '🏡 Nach Hause reiten', tun: nachHause } : null;
    if (!aktuell && !rennen && !slalom) aktuell = hengstAktion(M.x, M.z, 14);
    if (!aktuell && !rennen && !slalom && !nacht && M.tempo < 1.2) aktuell = DORF.aktion(M.x, M.z, false);
    if (!aktuell && !rennen && !slalom && !nacht && M.tempo < 1.2) aktuell = HAFEN.aktion(M.x, M.z, false) || STALLBAU.landAktion(M.x, M.z, false);
    zweitListe = (wieHof || M.tempo < 0.7) && tief < 0.3 && !rennen ? [{ text: '🥾 Absteigen', tun: function () { steigeAb(); } }] : [];
    if (wieHof) {
      if (gang > gangMax()) gang = gangMax();
      if (gang < gangMax()) zweitListe.push({ text: '⏫ ' + GANG_NAME[gang + 1], tun: function () { waehleGang(1); } });
      if (gang > 1) zweitListe.push({ text: '⏬ ' + GANG_NAME[gang - 1], tun: function () { waehleGang(-1); } });
    }
    return lenk;
  }

  // ---------- Wettreiten, Slalom, Ringstechen ----------
  function spieleZuPferd(dt) {
    var i;
    // Lotte fordert spontan zum Wettreiten heraus, wenn man auf einem Weg unterwegs ist
    if (mitFreundin && !rennen && !slalom) {
      rennPause -= dt * (M.tempo > 2 ? 1 : 0.2);
      if (rennPause <= 0) {
        rennPause = 20;
        var ab = wegAbstand(M.x, M.z, 5), L = wegAbstand.linie, nr = wegAbstand.nr;
        if (ab < 4 && L && L !== linien.tor && L !== linien.spur) {
          var p = L.p, vor = (p[Math.min(p.length - 1, nr + 1)][0] - p[nr][0]) * Math.sin(M.kurs) + (p[Math.min(p.length - 1, nr + 1)][1] - p[nr][1]) * Math.cos(M.kurs) > 0 ? 1 : -1, zi = nr + vor * 26;
          if (L.zu) zi = (zi + p.length - 1) % (p.length - 1);
          if (zi > 1 && zi < p.length - 1) {
            var gut = true;
            for (i = 1; i <= 26; i++) { var q = p[L.zu ? (nr + vor * i + (p.length - 1) * 4) % (p.length - 1) : nr + vor * i]; if (boden(q[0], q[1]) < WASSER + 0.1 || strasse.abstand(q[0], q[1], 12) < 10 || aufBruecke(q[0], q[1])) gut = false; }
            if (gut) {
              rennen = { phase: 'frage', t: 10, L: L, nr: nr, vor: vor, ziel: zi, i: nr };
              var zp = p[zi], za = p[zi - vor] || zp;
              zielFahne.position.set(zp[0], hoehe(zp[0], zp[1]), zp[1]); zielFahne.rotation.y = Math.atan2(zp[0] - za[0], zp[1] - za[1]); zielFahne.visible = true;
              sage('Wettreiten? Wer zuerst an der Zielfahne ist! Drück auf den Knopf, wenn du dich traust.', 9);
              KERN.ton(660, 0.1, 'triangle', 0.14); KERN.ton(880, 0.14, 'triangle', 0.14, 0.12);
            }
          }
        }
      }
    }
    if (rennen) {
      rennen.t -= dt;
      var zp2 = rennen.L.p[rennen.ziel];
      if (rennen.phase === 'frage' && rennen.t <= 0) { sage('Na gut, dann eben nächstes Mal.', 3); beendeRennen(null); }
      else if (rennen.phase === 'start' && rennen.t <= 0) { rennen.phase = 'lauf'; rennen.t = 90; KERN.klang('los'); KERN.meldung('Los!', 'perfekt'); M.eigen = Math.max(M.eigen, 4); }
      else if (rennen.phase === 'lauf') {
        if (Math.hypot(M.x - zp2[0], M.z - zp2[1]) < 7) beendeRennen(true);
        else if (Math.hypot(F.x - zp2[0], F.z - zp2[1]) < 5 || rennen.t <= 0) beendeRennen(false);
      }
    }
    // Slalom: durch das grüne Tor reiten startet die Zeit
    if (!slalom && !rennen && Math.hypot(M.x - tore[0].x, M.z - tore[0].z) < 2.4 && M.tempo > 1) {
      slalom = { nr: 1, t: 0 }; KERN.klang('los'); KERN.meldung('🏇 Slalom! Immer zum rosa Pfeil', 'perfekt');
    }
    if (slalom) {
      slalom.t += dt;
      var T = tore[slalom.nr];
      if (Math.hypot(M.x - T.x, M.z - T.z) < 2.6) {
        slalom.nr++; KERN.ton(700 + slalom.nr * 70, 0.1, 'triangle', 0.15);
        if (slalom.nr >= tore.length) {
          var zeitS = slalom.t, best = STAND.daten.leistung.slalom; slalom = null;
          STAND.merke('slalom', Math.round(zeitS * 10) / 10, true);
          lohn(zeitS < 24 ? 10 : zeitS < 32 ? 6 : 3, '🏁 Slalom in ' + zeitS.toFixed(1) + ' s' + (best === undefined || zeitS < best ? ' · neue Bestzeit!' : ''));
          sage(zeitS < 24 ? 'Wow, wie der Blitz!' : 'Toll gemacht! Schaffst du es noch schneller?', 5);
        }
      } else if (slalom.t > 80 || Math.hypot(M.x - T.x, M.z - T.z) > 70) { slalom = null; KERN.meldung('Slalom abgebrochen', 'knapp'); }
    }
    tore.forEach(function (t, n) { t.pfeil.visible = !!slalom && slalom.nr === n; t.pfeil.position.y = 4.2 + Math.sin(zeit * 6) * 0.3; t.pfeil.rotation.y = zeit * 3; });
    // Ringstechen
    for (i = 0; i < ringe.length; i++) {
      var R = ringe[i];
      if (!R.da || Math.hypot(M.x - R.x, M.z - R.z) > 1.15) continue;
      if (M.tempo < 2.6) { tipp('💍 Zu langsam! Die Ringe schnappst du nur im Trab oder Galopp.'); continue; }
      R.da = false; R.netz.visible = false;
      if (!ringSerie) ringSerie = { n: 0, t: 30 };
      ringSerie.n++; muenzen++; STAND.daten.muenzen++;
      KERN.ton(1200 + ringSerie.n * 120, 0.12, 'triangle', 0.16); KERN.meldung('💍 Ring ' + ringSerie.n + ' von 6!  +1 🪙', 'gut');
      if (ringSerie.n === 6) { lohn(6, '💍 Alle sechs Ringe! Meisterlich'); sage('Alle Ringe! Du könntest beim Ritterturnier mitmachen.', 5); ringSerie.t = 0.01; }
    }
    if (ringSerie) { ringSerie.t -= dt; if (ringSerie.t <= 0 && Math.hypot(M.x - ringe[0].x, M.z - ringe[0].z) > 45 && Math.hypot(M.x - ringe[5].x, M.z - ringe[5].z) > 45) { ringSerie = null; ringe.forEach(function (r) { r.da = true; r.netz.visible = true; }); } }
  }
  function starteRennen() {
    if (!rennen || rennen.phase !== 'frage') return;
    rennen.phase = 'start'; rennen.t = 2.4; M.eigen = 0;
    sage('Auf die Plätze … fertig …', 2.4);
    KERN.klang('zaehler'); setTimeout(function () { if (rennen) KERN.klang('zaehler'); }, 1100);
  }
  function beendeRennen(sieg) {
    zielFahne.visible = false;
    if (sieg === true) { lohn(8, '🏁 Gewonnen!'); sage('Du warst schneller! ' + mein.name + ' ist ja ein Rennpferd!', 6); getan.rennen = (getan.rennen || 0) + 1; }
    else if (sieg === false) { lohn(2, '🏁 Knapp verloren. Eine Trostmöhre'); sage('Erste! Aber du warst dicht hinter mir.', 6); }
    rennen = null; rennPause = 75 + Math.random() * 50;
  }

  // ---------- die Freundin: reitet nebenher, läuft mit, reitet um die Wette ----------
  function bewegeFreundin(dt) {
    if (!mitFreundin) return;
    var vx = Math.sin(M.kurs), vz = Math.cos(M.kurs), zx, zz, dx, dz, dist, df;
    if (modus === 'fuss') {
      if (fuehrt) {              // Lotte führt ihr Pferd auch
        zx = B.x - Math.sin(B.kurs) * 2.0 - Math.cos(B.kurs) * 0.9; zz = B.z - Math.cos(B.kurs) * 2.0 + Math.sin(B.kurs) * 0.9;
        dx = zx - F.x; dz = zz - F.z; dist = Math.hypot(dx, dz);
        df = winkel(Math.atan2(dx, dz) - F.kurs);
        F.wunsch = dist > 1.2 ? Math.min(5.5, dist * 1.6) : 0;
        F.schritt(dt, dist > 1.2 ? Math.max(-1, Math.min(1, df * 2.2)) : 0, zeit);
      } else if (festF) { var FF = ANBINDEN.hin(F, festF, dt); F.wunsch = FF.wunsch; F.schritt(dt, FF.lenk, zeit); }
      else { F.wunsch = 0; F.schritt(dt, 0, zeit); }
      return;
    }
    if (rennen && rennen.phase === 'lauf') {       // sie folgt dem Weg bis zur Zielfahne
      var p = rennen.L.p, n = p.length - 1, ziel = p[rennen.i];
      while (rennen.i !== rennen.ziel && Math.hypot(ziel[0] - F.x, ziel[1] - F.z) < 9) { rennen.i += rennen.vor; if (rennen.L.zu) rennen.i = (rennen.i + n) % n; ziel = p[rennen.i]; }
      df = winkel(Math.atan2(ziel[0] - F.x, ziel[1] - F.z) - F.kurs);
      var vorn = (F.x - M.x) * vx + (F.z - M.z) * vz;
      F.wunsch = 8.7 + (vorn > 14 ? -1.3 : vorn < -8 ? 0.7 : 0) + Math.sin(zeit * 0.7) * 0.3;
      F.schritt(dt, Math.max(-1, Math.min(1, df * 2.4)), zeit);
    } else if (rennen && rennen.phase === 'start') { F.wunsch = 0; F.schritt(dt, 0, zeit); }
    else {
      zx = M.x - vx * 1.2 + vz * 2.6; zz = M.z - vz * 1.2 - vx * 2.6;
      dx = zx - F.x; dz = zz - F.z; dist = Math.hypot(dx, dz);
      var zielKurs = dist > 1.2 ? Math.atan2(dx, dz) : M.kurs;
      df = winkel(zielKurs - F.kurs);
      var v2 = dx * Math.sin(F.kurs) + dz * Math.cos(F.kurs);
      F.wunsch = Math.max(0, Math.min(11, M.tempo + v2 * 0.9));
      if (dist < 0.8 && M.tempo < 0.3) F.wunsch = 0;
      if (dist > 70) F.setze(zx, zz, M.kurs);
      F.schritt(dt, Math.max(-1, Math.min(1, df * 2.2)), zeit);
    }
    freundin.huefte.position.y = F.gang === 'trab' ? Math.abs(Math.sin(F.phase)) * 0.06 : 0;
  }

  // ---------- das Fohlen tobt frei nebenher ----------
  function bewegeFohlen(dt) {
    if (!fohlenTier.wurzel.visible) return;
    var mx = modus === 'fuss' ? I.x : M.x, mz = modus === 'fuss' ? I.z : M.z, tm = modus === 'fuss' ? I.tempo : M.tempo;
    FO.warte -= dt;
    if (FO.warte <= 0) { FO.warte = 2 + Math.random() * 4; var w = Math.random() * 6.283, r = 5 + Math.random() * 12; FO.ziel = [Math.sin(w) * r, Math.cos(w) * r]; if (Math.random() < 0.5 && FO.sprung < 0) FO.sprung = 0; }
    var zx = mx + FO.ziel[0], zz = mz + FO.ziel[1], dx = zx - FO.x, dz = zz - FO.z, dist = Math.hypot(dx, dz);
    if (dist > 90) { FO.x = mx + 4; FO.z = mz + 4; }
    var soll = dist < 1.2 ? 0 : Math.min(10.5, 1.5 + dist * 0.7 + tm * 0.6);
    FO.tempo += (soll - FO.tempo) * Math.min(1, dt * 3);
    if (dist > 0.6) FO.kurs += winkel(Math.atan2(dx, dz) - FO.kurs) * Math.min(1, dt * 3.5);
    var alt = { x: FO.x, z: FO.z };
    FO.x += Math.sin(FO.kurs) * FO.tempo * dt; FO.z += Math.cos(FO.kurs) * FO.tempo * dt;
    FO.radius = 0.4; grenze(FO);
    if (boden(FO.x, FO.z) < WASSER - 0.3) { FO.x = alt.x; FO.z = alt.z; FO.warte = 0; }
    var gang = FO.tempo < 0.15 ? 'steh' : FO.tempo < 2.2 ? 'schritt' : FO.tempo < 4.6 ? 'trab' : 'galopp', gr = fohlenTier.wurzel.scale.x;
    FO.phase += FO.tempo * dt * Math.PI * 2 / ((gang === 'galopp' ? 4.19 : gang === 'trab' ? 2.9 : 1.9) * gr);
    if (FO.sprung >= 0) { FO.sprung += dt * 1.5; if (FO.sprung >= 1) FO.sprung = -1; }      // übermütige Bocksprünge
    var luft = FO.sprung >= 0 ? Math.sin(FO.sprung * Math.PI) * 0.75 * gr : 0;
    fohlenTier.wurzel.position.set(FO.x, hoehe(FO.x, FO.z) + luft, FO.z); fohlenTier.wurzel.rotation.y = FO.kurs;
    fohlenTier.koerper.rotation.x = FO.sprung >= 0 ? Math.sin(FO.sprung * Math.PI * 2) * -0.3 : 0;
    fohlenTier.setzeKopfTief(gang === 'steh' ? 0.9 : 0);
    fohlenTier.bewege(gang, FO.phase, 1, FO.sprung, dt);
  }

  // ---------- Tiere, Traktoren, Schafe, der fallende Baum ----------
  function sieh(art) {
    if (gesehen[art]) return;
    gesehen[art] = true;
    STAND.daten.tierbuch = STAND.daten.tierbuch || {}; STAND.daten.tierbuch[art] = true;     // fürs Leben gemerkt, nicht nur für diesen Ausritt
    var n = Object.keys(gesehen).length, alleT = Object.keys(TIERNAMEN).length;
    lohn(2, TIERNAMEN[art] + ' entdeckt! (' + n + ' von ' + alleT + ' Tieren)');
    if (n === alleT) setTimeout(function () { lohn(12, '🔭 Alle Tiere beobachtet!'); KERN.klang('fanfare'); }, 1800);
    var spruch = { reh: 'Rehe! Ganz leise, im Schritt kommen wir näher ran.', hirsch: 'Der Hirsch! Schau dir das Geweih an!', hase: 'Schau, wie die Hasen Haken schlagen!', fuchs: 'Ein Fuchs! Der hat es aber eilig.', schaf: 'Schafe auf dem Weg! Warten wir kurz, bis sie drüben sind.', kuh: 'Muuuh! Die Kühe schauen uns nach.', storch: 'Störche! Die suchen Frösche am Bach.', ente: 'Die Enten kannst du vom Steg aus füttern.' }[art];
    if (spruch) sage(spruch, 6);
  }
  function bewegeWelt(dt) {
    var px = modus === 'fuss' ? I.x : M.x, pz = modus === 'fuss' ? I.z : M.z, pt = modus === 'fuss' ? I.tempo : M.tempo, i;
    var bachWeit = fluss.abstand(px, pz, 34);
    if (bachWeit < 34) SOUND.schleife('bach', Math.pow(1 - bachWeit / 34, 1.5) * 0.6);
    herden.forEach(function (H) {
      var e = Math.hypot(px - H.x, pz - H.z);
      if (herdeWeg(H, e)) return;
      if (e < 30 && H.art !== 'schaf') sieh(H.art);
      if (e < 26 && (H.art === 'kuh' || H.art === 'schaf')) SOUND.spiel(H.art, 0.45, 0.92 + Math.random() * 0.16, 0, { pause: 9 + Math.random() * 6 });
      if (H.scheu && H.flucht <= 0 && e < (pt > 3 ? H.scheu * 1.5 : pt > 0.4 ? H.scheu * 0.55 : 3)) {      // weglaufen: im Schritt kommt man näher heran
        H.flucht = 5; var w = Math.atan2(H.x - px, H.z - pz) + (Math.random() - 0.5), nx = H.x + Math.sin(w) * 46, nz = H.z + Math.cos(w) * 46;
        if (boden(nx, nz) > 0.4 && ((nx > RAND.x0 && nx < RAND.x1 && nz > RAND.z0 && nz < RAND.z1) || TIEFWALD.drin(nx, nz, -10))) { H.x = nx; H.z = nz; }
        if (H.art === 'reh' || H.art === 'hirsch') KERN.ton(160, 0.05, 'square', 0.05);
      } else if (H.scheu && e > 150 && (H.x !== H.x0 || H.z !== H.z0)) { H.x = H.x0; H.z = H.z0; H.tiere.forEach(function (T) { T.x = H.x + T.dx; T.z = H.z + T.dz; }); }
      H.flucht -= dt;
      H.tiere.forEach(function (T, n) {
        T.g.visible = true;
        var zx = H.x + T.dx, zz = H.z + T.dz, dx = zx - T.x, dz = zz - T.z, a = Math.hypot(dx, dz);
        T.pause -= dt;
        if (a < 0.5 && H.flucht <= 0 && T.pause <= 0 && !H.fest) { T.pause = 4 + Math.random() * 9; var w2 = Math.random() * 6.283, r2 = Math.random() * (H.art === 'kuh' ? 16 : 5); T.dx = Math.sin(w2) * r2; T.dz = Math.cos(w2) * r2; }
        var schnell = H.flucht > 0 || a > 9, soll = a < 0.4 ? 0 : schnell ? (H.art === 'schaf' || H.art === 'kuh' ? 2.2 : 8.5) : H.art === 'storch' ? 0.5 : T.modell && T.modell.da ? T.modell.tempoVon('geh') * T.g.scale.x * 1.8 : 1.1;      // so schnell, dass die Füße nicht rutschen
        T.v += (soll - T.v) * Math.min(1, dt * 4);
        if (a > 0.3) { T.kurs += winkel(Math.atan2(dx, dz) - T.kurs) * Math.min(1, dt * 5); T.x += Math.sin(T.kurs) * T.v * dt; T.z += Math.cos(T.kurs) * T.v * dt; }
        T.g.position.set(T.x, hoehe(T.x, T.z), T.z); T.g.rotation.y = T.kurs;
        T.schritt(dt, zeit, T.v, T.v < 0.1 && ((zeit * 0.13 + n * 0.37) % 1) < 0.6);
      });
    });
    // Schafherde: zieht über den Feldweg, wenn man näher kommt
    if (schafe) {
      var es = Math.hypot(px - (-106), pz - 195);
      if (es < 42 && !getan.schafe) { getan.schafe = true; schafe.zustand = 'rueber'; schafe.x = -116; schafe.z = 214; sieh('schaf'); for (i = 0; i < 5; i++) { if (!SOUND.spiel('schaf', 0.5, 0.9 + Math.random() * 0.25, i * 0.7)) KERN.ton(330 + (i % 2) * 60, 0.25, 'sawtooth', 0.05, i * 0.45); } }
      schafe.fest = Math.hypot(schafe.tiere[0].x - schafe.x, schafe.tiere[0].z - schafe.z) > 3;
      if (modus === 'ritt') schafe.tiere.forEach(function (T) { var dx = M.x - T.x, dz = M.z - T.z, e = Math.hypot(dx, dz); if (e < 1.5 && e > 0.01) { M.x = T.x + dx / e * 1.5; M.z = T.z + dz / e * 1.5; M.tempo = Math.min(M.tempo, 1.5); } });
    }
    // Traktoren
    traktoren.forEach(function (T) {
      var alt = [T.x, T.z];
      if (T.nr) {              // auf der Landstraße hin und her
        var p = strasse.p, n = p.length - 1;
        T.s += dt * 7.5 * T.hin / 5;
        if (T.s > n - 6) { T.s = n - 6; T.hin = -1; } else if (T.s < 6) { T.s = 6; T.hin = 1; }
        var j = Math.floor(T.s), t = T.s - j, a = p[j], b = p[Math.min(n, j + 1)], nx = -(b[1] - a[1]), nz = b[0] - a[0], l = Math.hypot(nx, nz) || 1;
        T.x = a[0] + (b[0] - a[0]) * t - nx / l * 2 * T.hin; T.z = a[1] + (b[1] - a[1]) * t - nz / l * 2 * T.hin;
        T.kurs = Math.atan2((b[0] - a[0]) * T.hin, (b[1] - a[1]) * T.hin);
      } else {                 // Bahn für Bahn über den Acker
        var f = FELDER[2];
        T.s += dt * 3.2 * T.hin;
        if (T.s > f[3] - f[1] - 12) { T.s = f[3] - f[1] - 12; T.hin = -1; T.spur = (T.spur + 1) % 8; } else if (T.s < 0) { T.s = 0; T.hin = 1; T.spur = (T.spur + 1) % 8; }
        T.x = f[0] + 7 + T.spur * 6; T.z = f[1] + 6 + T.s; T.kurs = T.hin > 0 ? 0 : Math.PI;
      }
      var y = hoehe(T.x, T.z);
      T.g.position.set(T.x, y, T.z); T.g.rotation.y += winkel(T.kurs - T.g.rotation.y) * Math.min(1, dt * 3);
      T.g.rotation.x = -Math.atan((hoehe(T.x + Math.sin(T.kurs) * 1.5, T.z + Math.cos(T.kurs) * 1.5) - hoehe(T.x - Math.sin(T.kurs) * 1.5, T.z - Math.cos(T.kurs) * 1.5)) / 3);
      var e = Math.hypot(px - T.x, pz - T.z);
      T.gruss -= dt;
      if (e < 70) { SOUND.schleife('traktor', Math.pow(1 - e / 70, 1.6) * 0.8); if (!SOUND.bereit()) { T.ton = (T.ton || 0) - dt; if (T.ton <= 0) { T.ton = 0.16; KERN.ton(52 + Math.random() * 8, 0.12, 'sawtooth', Math.max(0.01, 0.07 * (1 - e / 60))); } } }
      if (e < 13 && T.gruss <= 0) {
        T.gruss = 14;
        if (modus === 'ritt' && M.tempo > 2.6) { schreck = 1.1; M.eigen = Math.min(M.eigen, 2); KERN.meldung('😳 ' + mein.name + ' erschrickt vor dem Traktor!', 'knapp'); SOUND.spiel('wiehern', 0.8); sage('Hoppla! Am Traktor reiten wir besser im Schritt vorbei.', 5); KERN.ton(900, 0.3, 'sawtooth', 0.08); }
        else { T.bauer.setzePose('winken'); setTimeout(function () { T.bauer.setzePose('bank'); }, 2500); if (!getan['bauer' + T.nr]) { getan['bauer' + T.nr] = true; lohn(1, '🚜 Der Bauer winkt dir zu'); } else KERN.meldung('🚜 Der Bauer winkt', 'gut'); }
      }
      T.bauer.bewege(dt);
    });
    // der Baum fällt um
    if (fallBaum && fallBaum.t < 0 && modus === 'ritt' && Math.hypot(px - fallBaum.x, pz - fallBaum.z) < 34) {
      fallBaum.t = 0; if (!SOUND.spiel('baum', 0.8)) { KERN.ton(140, 0.5, 'sawtooth', 0.14); KERN.ton(90, 0.6, 'sawtooth', 0.14, 0.3); }
      sage('Vorsicht! Der Baum da vorne fällt um!', 4); M.eigen = Math.min(M.eigen, 2.5);
    }
    if (fallBaum && fallBaum.t >= 0 && fallBaum.t < 1) {
      fallBaum.t = Math.min(1, fallBaum.t + dt / 1.7);
      fallBaum.g.rotation.x = Math.pow(fallBaum.t, 2.2) * 1.52;
      if (fallBaum.t >= 1) { fallBaum.stamm.da = true; KERN.ton(60, 0.4, 'square', 0.2); KERN.huf(0.3, 120); lohn(2, '🌳 Rumms! Ein Baum liegt auf dem Weg'); setTimeout(function () { sage('Puh! Spring drüber oder reite außen herum.', 6); }, 600); }
    }
    if (muehlRad) muehlRad.rotation.z += dt * 0.5;
    // Sterne, Äpfel, Hufeisen, Enten
    marken.forEach(function (m) { var mw = Math.hypot(m.x - kamera.position.x, m.z - kamera.position.z) < 420; m.schild.visible = mw; m.stern.visible = mw && !gefunden[m.id]; m.stern.rotation.y = zeit * 2; m.stern.position.y = m.y + Math.sin(zeit * 3 + m.y) * 0.3; });
    aepfel.forEach(function (a, n) { if (a.da) { a.netz.position.set(a.x, a.y + Math.sin(zeit * 2.5 + n) * 0.15, a.z); a.netz.rotation.y = zeit; } });
    hufeisen.forEach(function (a, n) { if (a.da) { a.netz.position.set(a.x, a.y + Math.sin(zeit * 2 + n) * 0.15, a.z); a.netz.rotation.y = zeit * 1.5; } });
    entenRuf = Math.max(0, entenRuf - dt);
    if (Math.hypot(px - SEE[0], pz - SEE[1]) < 55) sieh('ente');
    enten.forEach(function (e, n) {
      var zx2, zz2;
      if (entenRuf > 0) { var sp = stegPunkt(0.9 + (n % 2) * 0.5 + 1.2, 5.5 + n * 1.2); zx2 = sp[0]; zz2 = sp[1]; }
      else { e.w += dt * 0.12; zx2 = SEE[0] + Math.sin(e.w) * e.r; zz2 = SEE[1] + Math.cos(e.w) * e.r * 0.7; }
      if (e.x === undefined) { e.x = zx2; e.z = zz2; }
      var ex = zx2 - e.x, ez = zz2 - e.z, el = Math.hypot(ex, ez), ev = Math.min(el, (entenRuf > 0 ? 2.6 : 1.2) * dt);
      if (el > 0.05) { e.x += ex / el * ev; e.z += ez / el * ev; e.g.rotation.y = Math.atan2(ex, ez); }
      e.g.position.set(e.x, WASSER + 0.08 + Math.sin(zeit * (entenRuf > 0 ? 9 : 2) + e.r) * (entenRuf > 0 && el < 0.3 ? 0.05 : 0.02), e.z);
    });
    sicht(kamera.position.x, kamera.position.z, szene.fog.far);
    LAND.schritt(landG, dt, kamera.position.x, kamera.position.z);           // die Hengste im Gestüt
  }

  function schritt(dt, z) {
    zeit = z;
    if (modus === 'aus') return;
    // der Hof gehört zum Bild (js/verbund.js): Sein Leben geht weiter, solange man ihn von hier sehen kann
    if (VERBUND.pruefe(API)) { var hw = ichOrt(); WELTEN.hof.gastSchritt(dt, zeit, LAND.rechteckAbstand(LAND.HOFR, hw[0], hw[1]) < 260, kamera); }
    var lenk = 0;
    aktuell = null; zweitListe = [];
    if (modus === 'ritt') lenk = reite(dt);
    else if (modus === 'fuss') zuFuss(dt);
    else { M.wunsch = 0; M.eigen = 0; }
    if (WETTER.stunde && HENGSTHOF.uhr()) gsZeit += dt * HENGSTHOF.uhr();      // diese Zeit ist auf der Uhr schon vergangen
    // durchs Hoftor oder die Zufahrt hinein: dann ist man ohne Pause wieder auf dem Hof
    if ((modus === 'ritt' || modus === 'fuss') && opt.hof && !nacht && dauer > 2) {
      // seit 02.12.2026 von allen Seiten: Wer 1,5 m über die Hofgrenze geht oder reitet, ist auf dem Hof (an derselben Stelle)
      var wo = ichOrt(), HS = LAND.HOFSPERRE;
      if (wo[0] > HS.x0 + 1.5 && wo[0] < HS.x1 - 1.5 && wo[1] > HS.z0 + 1.5 && wo[1] < HS.z1 - 1.5) {
        var kbl = modus === 'fuss' || wieHof ? kamBlick : kamera.userData.blick;
        heimDurch({ x: wo[0], z: wo[1], kurs: modus === 'fuss' ? I.kurs : M.kurs, w: modus === 'fuss' || wieHof ? kamW : WELTEN.hof.kam().w, ritt: modus === 'ritt', gang: gang, tempo: modus === 'ritt' ? M.tempo : I.tempo, rad: RAD.faehrt(),
          kp: [kamera.position.x, kamera.position.y, kamera.position.z], kb: kbl ? [kbl.x, kbl.y, kbl.z] : null });
        return;
      }
    }
    // Ist ein Pferd ausgerissen? (js/ausreisser.js) Dann gibt es Spuren, Zeugen und den Ausreißer selbst.
    var AR = modus === 'ritt' || modus === 'fuss' ? AUSREISSER.ausrittSchritt(dt, zeit, modus === 'fuss'
      ? { x: I.x, z: I.z, y: ich.wurzel.position.y, tempo: I.tempo, kurs: I.kurs, blick: kamW + Math.PI, fuss: true, frei: !I.sitzt && !angel && I.poseZeit <= 0 }
      : { x: M.x, z: M.z, y: M.y, tempo: M.tempo, kurs: M.kurs, blick: M.kurs, fuss: false, frei: !rennen && !slalom }) : null;
    if (AR && AR.aktion) aktuell = AR.aktion;
    // Nachtwanderung? Dann sagt js/nachtwanderung.js, was es an den Stationen zu tun gibt, und malt die Dunkelheit.
    var NW = nacht && modus === 'fuss' ? NACHT.ausrittSchritt(dt, zeit, { x: I.x, z: I.z, y: ich.wurzel.position.y, tempo: I.tempo, kurs: I.kurs, sitzt: !!I.sitzt, frei: !I.sitzt && !angel && I.poseZeit <= 0 }) : null;
    if (NW && (NW.aktion || NW.fest)) aktuell = NW.aktion;
    if (NW && NW.kachel) AR = { kachel: NW.kachel };
    if (GASSI.an()) {                                     // Bello an der Leine (js/gassi.js)
      if (GASSI.mit() && modus !== 'karte' && (modus !== 'fuss' || I.rad || fuehrt)) GASSI.laufHeim('🐶 Dafür brauchst du beide Hände. Bello läuft nach Hause.');
      GASSI.schritt(dt, gassiWelt);
      if (modus === 'fuss') zweitListe = GASSI.zweit().concat(zweitListe);
    }
    if (tippZeit > 0) tippZeit -= dt;
    if (redeZeit > 0) { redeZeit -= dt; if (redeZeit <= 0 && tippZeit <= 0) setzeHinweis(null); }
    KERN.setzeAktion(aktuell ? aktuell.text : null);
    REITEN.zweit(modus === 'ritt' || modus === 'fuss' ? zweitListe : null);
    if (mitPferd) {
      if (modus === 'fuss' && fuehrt) {            // das Pferd folgt am Strick
        var zx = I.x - Math.sin(I.kurs) * 1.9 + Math.cos(I.kurs) * 0.9, zz = I.z - Math.cos(I.kurs) * 1.9 - Math.sin(I.kurs) * 0.9, dx = zx - M.x, dz = zz - M.z, dist = Math.hypot(dx, dz);
        M.wunsch = dist > 1.1 ? Math.min(5.5, dist * 1.7) : 0;
        lenk = dist > 1.1 ? Math.max(-1, Math.min(1, winkel(Math.atan2(dx, dz) - M.kurs) * 2.2)) : 0;
        if (dist > 40) M.setze(zx, zz, I.kurs);
      } else if (modus === 'fuss' && fest) { var FH = ANBINDEN.hin(M, fest, dt); M.wunsch = FH.wunsch; lenk = FH.lenk; }
      else if (modus === 'fuss') M.wunsch = 0;
      M.laut = modus === 'ritt' ? 1 : 0.4;
      M.schritt(dt, lenk, zeit);
      if (modus === 'ritt') ich.huefte.position.y = M.gang === 'trab' ? Math.abs(Math.sin(M.phase)) * 0.06 : 0;
    }
    zeigeRad(dt);
    bewegeFreundin(dt);
    bewegeFohlen(dt);
    spieleAmSee(dt);
    bewegeWelt(dt);
    // Strick
    if (modus === 'fuss' && fuehrt && mitPferd) {
      var kopf = meins.knochen.jaw001 || meins.knochen.skull, pos = strick.geometry.attributes.position;
      if (kopf) { kopf.getWorldPosition(hv); pos.setXYZ(0, I.x + Math.sin(I.kurs + 0.9) * -0.25, ich.wurzel.position.y + 0.95, I.z + Math.cos(I.kurs + 0.9) * -0.25); pos.setXYZ(1, hv.x, hv.y - 0.05, hv.z); pos.needsUpdate = true; strick.visible = true; }
    } else strick.visible = false;
    zeigeStricke();
    // Wie nah am Hof? Danach richten sich Kamera, Blickwinkel und Dunst: Am Hofrand ist alles wie auf dem Hof (js/verbund.js)
    var ko = ichOrt(), HKd = WELTEN.hof.kam().d;
    kamNah = opt.hof && !huetteDrin ? VERBUND.hofNah(ko[0], ko[1]) : 0;
    var fov = 55 - 5 * kamNah;
    if (Math.abs(kamera.fov - fov) > 0.01) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
    sonne.basis.nah = 140 + (70 + HKd * 2 - 140) * kamNah; sonne.basis.fern = 700 + (260 + HKd * 5 - 700) * kamNah;
    // Kamera (auch bei einer Karte, die man zu Fuß geöffnet hat, bleibt sie bei einem selbst)
    if (modus === 'fuss') warFuss = true; else if (modus === 'ritt') warFuss = false;
    var zuF = modus === 'fuss' || (modus !== 'ritt' && warFuss);
    if (zuF || wieHof) {
      // K = um wen die Kamera kreist: zu Fuß die Spielerin, beim freien Reiten das Pferd (dieselbe Kamera, kein Wechsel beim Auf- und Absteigen)
      var K = zuF ? { x: I.x, z: I.z, y: ich.wurzel.position.y, kurs: I.kurs, tempo: I.tempo, d: I.sitzt ? 5.5 : I.rad || I.kanu ? 9 : 7.5, hoch: 1.1 } : { x: M.x, z: M.z, y: M.y, kurs: M.kurs, tempo: M.tempo, d: 10.5, hoch: 1.7 };
      var c = Math.cos(0.5), kd = K.d, iy = K.y, BL = zuF && I.sitzt && I.sitzt.blick, blickHoch = K.hoch;
      if (HENGSTHOF.reitet()) K.y = iy = HENGSTHOF.hoch();
      var KF = HENGSTHOF.kamera() || MARKTSTAND.kamera() || STADT.kamera();              // beim Putzen steht die Kamera fest
      if (KF) { if (KF.w !== undefined) kamW += winkel(KF.w - kamW); kamera.position.lerp(KF.pos, 1 - Math.exp(-6 * dt)); kamBlick.lerp(KF.blick, 1 - Math.exp(-8 * dt)); kamera.lookAt(kamBlick); }
      else if (BL) {                     // oben auf dem Turm oder Hochsitz: man schaut selbst hinaus
        if (BL.dreh) BL.w += dt * 0.09;
        var bw = BL.w + (BL.dreh ? 0 : Math.sin(zeit * 0.22) * 0.55);
        kamera.position.set(BL.x, BL.y, BL.z); kamBlick.set(BL.x + Math.sin(bw) * 60, BL.y - BL.tief, BL.z + Math.cos(bw) * 60); kamera.lookAt(kamBlick);
      } else if (huetteDrin && zuF) {             // in der Hütte schaut die Kamera von der Tür aus steil von oben in den Raum
        kamW += winkel(HU.w - kamW) * Math.min(1, dt * 3);
        var hl = huLokal(I.x, I.z), hk = huWelt(hl[0] * 0.5, Math.min(2.7, hl[1] + 2.4));
        kamZiel.set(hk[0], iy + 4.6, hk[1]);
      } else {
        // Es ist überall dieselbe Kamera wie auf dem Hof (WELTEN.hof.kam): drehen, neigen und zoomen mit zwei Fingern, Maus, Tasten
        // oder den Knöpfen rechts. Seit 11.12.2026 gilt das auch weit draußen (Kristian: „warum kann ich draußen nicht mehr frei
        // zoomen und drehen wie auf dem Hof?“) – vorher wurde die Kamera mit dem Abstand zum Hof immer starrer.
        // Nur beim Traben, Galoppieren und Radfahren dreht sie sich langsam hinter einen – und auch das erst, wenn man
        // die Kamera ein paar Sekunden nicht selbst gedreht hat (KAM_RUHE).
        var HK = WELTEN.hof.kam(), nh = kamNah, gedreht = WELTEN.hof.kamGlatt(dt);
        if (Math.abs(gedreht) > 0.0005 || HK.rechts !== null || HK.taste || Object.keys(HK.zeiger).length >= 2) kamSelbst = KAM_RUHE;
        else kamSelbst = Math.max(0, kamSelbst - dt);
        kamW += gedreht;
        if (kamSelbst <= 0 && K.tempo > 4.6 && (!zuF || I.rad)) {
          var nachDreh = winkel(K.kurs + Math.PI - kamW) * Math.min(1, dt * (0.5 + (K.tempo - 4.6) * 0.12)) * (1 - nh);
          kamW += nachDreh; HK.w += nachDreh; HK.zw += nachDreh;
        }
        var schmal = window.innerWidth < window.innerHeight ? 1.35 : 1, ke = HK.e, kd2 = HK.d * schmal * (zuF ? 1 : 1.15), kc = Math.cos(ke);
        // In der Altstadt schaut die Kamera nicht durch die Häuser: Sie kommt näher und tiefer und dreht sich in die Gasse
        var stadtDa = ALTSTADT.gebiet(K.x, K.z), hor = kc * kd2, hochK = Math.sin(ke) * kd2, GE = stadtDa ? ALTSTADT.enge(K.x, K.z) : null, eng = 0;
        if (GE) {
          if (GE.eng > 0.5 && kamSelbst <= 0 && K.tempo > 0.6 && GE.laengs.length) {
            var vonHinten = Math.abs(winkel(K.kurs + Math.PI - kamW)) < 2.3 ? K.kurs + Math.PI : kamW, bestW = null;
            GE.laengs.forEach(function (w) { if (bestW === null || Math.abs(winkel(w - vonHinten)) < Math.abs(winkel(bestW - vonHinten))) bestW = w; });
            var insLot = winkel(bestW - kamW) * Math.min(1, dt * 1.8); kamW += insLot; HK.w += insLot; HK.zw += insLot;
          }
          var freiH = ALTSTADT.freiWeit(K.x, K.z, kamW, hor); eng = Math.max(GE.eng, Math.min(1, (1 - freiH / hor) * 2));
        }
        kamEng += (eng - kamEng) * Math.min(1, dt * 3);
        if (kamEng > 0.01) {
          var naeher = Math.min(hor, zuF ? 5.2 : 7.5); hor += (naeher - hor) * kamEng; hochK += (Math.min(hochK, naeher * 0.4 + 0.3) - hochK) * kamEng;
          if (stadtDa) hor = Math.min(hor, Math.max(2.3, freiH - 0.3));
        }
        kamZiel.set(K.x + Math.sin(kamW) * hor, iy + 0.5 + hochK, K.z + Math.cos(kamW) * hor);
        blickHoch = K.hoch * (1 - nh) + (0.5 + Math.max(0, 0.6 - ke) * 2.2) * nh + Math.max(0, 0.6 - ke) * 1.2 * (1 - nh); blickHoch += (1.5 - blickHoch) * kamEng;
      }
      if (!BL && !KF) {
        kamZiel.y = Math.max(kamZiel.y, hoehe(kamZiel.x, kamZiel.z) + 1.2);
        kamera.position.lerp(kamZiel, 1 - Math.exp(-(4 + 2 * kamNah) * dt));
        kamBlick.lerp(hv.set(K.x, iy + blickHoch, K.z), 1 - Math.exp(-6 * dt));
        kamera.lookAt(kamBlick);
      }
      LAND.blickFrei(K.x, iy + 0.9, K.z, KF || BL || !ALTSTADT.gebiet(K.x, K.z) || ALTSTADT.freiWeit(K.x, K.z, Math.atan2(kamera.position.x - K.x, kamera.position.z - K.z), 30) > Math.hypot(kamera.position.x - K.x, kamera.position.z - K.z) - 0.15 ? 0 : 1);        // in engen Gassen: Wände vor der Figur werden durchsichtig
      sonne.folge(K.x, iy, K.z);
    } else {
      REITEN.folge(kamera, M, dt, { boden: hoehe, hinten: 9, hoch: 4.4 });
      kamBlick.set(M.x, M.y + 1.5, M.z);
      sonne.folge(M.x, M.y, M.z);
    }
    if (huette) {
      huette.innen.visible = Math.hypot((modus === 'fuss' ? I.x : M.x) - HU.x, (modus === 'fuss' ? I.z : M.z) - HU.z) < 45;
      huette.feuer.material.emissiveIntensity = 1.2 + 0.35 * Math.sin(zeit * 13) * Math.sin(zeit * 7.3);
    }
    // tief im Wald wird es dunkler und dunstiger (js/wetter.js liest szene.userData.tief)
    var tz = nacht || (I.sitzt && I.sitzt.blick) ? 0 : TIEFWALD.tiefe(kamera.position.x, kamera.position.z);
    szene.userData.tief = (szene.userData.tief || 0) + (tz - (szene.userData.tief || 0)) * Math.min(1, dt * 0.8);
    waldLichtSchritt(dt, zeit, modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z, Math.max(szene.userData.tief || 0, nacht ? 0 : seeWald(kamera.position.x, kamera.position.z)));
    lagerfeuerSchritt(modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z);
    himmel.schritt(dt, zeit, kamera, modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z);
    STADT.schritt(dt, zeit, modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z);
    if (modus !== 'karte') DORF.schritt(dt, zeit, modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z);
    leben.schritt(dt, kamera, { x: modus === 'fuss' ? I.x : M.x, z: modus === 'fuss' ? I.z : M.z, breit: modus === 'fuss' || dorfVorher === 'fuss' && modus === 'karte' ? 1 : 1.7, still: modus === 'karte' });
    HAFEN.schritt(dt, zeit, modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z);
    STALLBAU.landSchritt(dt, modus === 'fuss' ? I.x : M.x, modus === 'fuss' ? I.z : M.z);
    if (dorfFrisst > 0) { dorfFrisst -= dt; if (dorfFrisst <= 0 && modus === 'ritt') meins.setzeKopfTief(0); }
    // Anzeige oben: Entdeckungen, Tiere, Gangart, Richtung zum Hof
    var anzFuss = modus === 'fuss' || (dorfOffen && modus === 'karte' && dorfVorher === 'fuss');   // am Marktstand bleibt die Anzeige, wie sie war
    var px = anzFuss ? I.x : M.x, pz = anzFuss ? I.z : M.z, hofWeit = Math.hypot(px, pz + 124);
    var blick = modus === 'fuss' || wieHof ? kamW + Math.PI : M.kurs, rel = Math.round(winkel(Math.atan2(-px, -124 - pz) - blick) / (Math.PI / 4));
    var pfeil = { '0': '⬆️', '1': '↖️', '2': '⬅️', '3': '↙️', '4': '⬇️', '-4': '⬇️', '-1': '↗️', '-2': '➡️', '-3': '↘️' }[rel];
    var GH = HENGSTHOF.hud() || STADT.hud();                             // im Gestüt zählen die Aufgaben dort
    if (!HENGSTHOF.pflegt()) KERN.setzeHud(GH ? GH + REITEN.kachel(WETTER.uhr() + ' Uhr', WETTER.text()) : (AR && AR.kachel ? AR.kachel : REITEN.kachel('Entdeckt', '⭐ ' + Object.keys(gefunden).length + ' / ' + ORTE.length)) + REITEN.kachel('Tiere', '🔭 ' + Object.keys(gesehen).length + ' / ' + Object.keys(TIERNAMEN).length) +
      REITEN.kachel(anzFuss ? 'Unterwegs' : mein ? KERN.esc(mein.name) : 'Gang', anzFuss ? (fuehrt ? '🐴 führen' : '🥾 zu Fuß') : REITEN.GANG_NAME[M.gang]) +
      (slalom ? REITEN.kachel('Slalom', slalom.t.toFixed(1) + ' s') : REITEN.kachel('Zum Hof', pfeil + ' ' + Math.round(hofWeit / 10) * 10 + ' m')) + REITEN.kachel(WETTER.uhr() + ' Uhr', WETTER.text()));
    bewegeSturm(dt);
    if (!nacht) KALENDERSEITEN.chip();
    if (radar) { radar.el.style.display = modus === 'ritt' || modus === 'fuss' ? 'block' : 'none'; radarZeit -= dt; if (radarZeit <= 0 && (modus === 'ritt' || modus === 'fuss')) { radarZeit = 0.12; zeichneRadar(); } }
  }

  // ---------- Spiele am See ----------
  function setzen(s) {
    I.sitzt = s; I.x = s.x; I.z = s.z; I.kurs = s.kurs; I.tempo = 0;
    ich.setzePose(s.pose);
    KERN.ton(440, 0.1, 'triangle', 0.12);
    sage(s.decke ? 'Ich habe Apfelkuchen und Saft dabei!' : s.tee ? 'Ich mache uns einen Tee. Hier ist es so gemütlich!' : 'Schau mal, wie weit man sehen kann!', 5);
  }
  function aufstehen() {
    var decke = I.sitzt && I.sitzt.decke;
    I.sitzt = null; ich.setzePose('steh'); ich.setzeHoehe(0.8); freundin.setzePose('steh'); freundin.setzeHoehe(0.8);
    // von der Decke richtig aufstehen (aufgenommene Bewegung)
    if (decke && ich.spiele('aufstehen', { tempo: 1.7 })) { freundin.spiele('aufstehen', { tempo: 1.55 }); I.pose = 'auf'; I.poseZeit = 2.5; }
  }
  function picknick() {
    ich.setzePose('essen'); freundin.setzePose('essen'); I.poseZeit = 2.2; I.pose = 'sitzt';
    [0, 0.5, 1.0].forEach(function (t) { KERN.ton(190, 0.06, 'square', 0.05, t); KERN.ton(150, 0.06, 'square', 0.05, t + 0.15); });
    if (!getan.picknick) { getan.picknick = true; lohn(3, '🍰 Mmmh, Apfelkuchen!'); } else KERN.meldung(['🧃 Lecker Saft!', '🍎 Ein Apfel!', '🥪 Ein Käsebrot!'][Math.floor(Math.random() * 3)], 'gut');
  }
  function pose(name, sek) { ich.setzePose(name); I.pose = name; I.poseZeit = sek; }
  function ring(x, z, gross, y) {
    var r = wasserRinge.sort(function (a, b) { return b.t - a.t; })[0];
    r.t = 0; r.gross = gross || 1; r.g.position.set(x, (y === undefined ? WASSER : y) + 0.03, z); r.g.visible = true;
    KERN.ton(900 + Math.random() * 500, 0.06, 'sine', 0.1);
  }
  function wirfStein(wx, wz) {
    var l = Math.hypot(wx, wz);
    I.kurs = Math.atan2(wx, wz);
    pose('werfen', 0.6);
    var z = Math.random(), n = z < 0.12 ? 1 : z < 0.4 ? 2 : z < 0.65 ? 3 : z < 0.82 ? 4 : z < 0.93 ? 5 : 7;
    stein.fl = { x: I.x, z: I.z, dx: wx / l, dz: wz / l, n: n, i: -1, t: 0, weit: 0, y0: ich.wurzel.position.y + 1.3, start: 0.25 };
    KERN.ton(300, 0.08, 'triangle', 0.1);
  }
  function fuettereEnten() {
    pose('werfen', 0.7); entenRuf = 9;
    for (var i = 0; i < 6; i++) { var qv = 0.5 + i * 0.28 + Math.random() * 0.1; if (!SOUND.spiel('ente', 0.5, 0.9 + Math.random() * 0.3, qv)) KERN.ton(i % 2 ? 560 : 480, 0.09, 'sawtooth', 0.07, qv); }
    if (!getan.enten) { getan.enten = true; lohn(2, '🦆 Quak! Die Enten freuen sich'); } else KERN.meldung('🦆 Quak, quak!', 'gut');
    sage('Schau, da kommen sie alle angeschwommen!', 4);
  }
  function angle() {
    if (!angel) {
      var p = stegPunkt(0, 12.5);
      angel = { phase: 'warten', t: 2.5 + Math.random() * 4, x: p[0], z: p[1] };
      schwimmer.position.set(p[0], WASSER + 0.03, p[1]); schwimmer.visible = true;
      I.kurs = Math.atan2(p[0] - I.x, p[1] - I.z);
      ich.setzePose('angeln'); I.pose = 'angeln'; I.poseZeit = 99;
      ring(p[0], p[1]); KERN.meldung('🎣 Warte, bis es zuckt …', 'gut');
    } else if (angel.phase === 'biss') {
      var gross = Math.random() < 0.25;
      fisch.fl = { t: 0, x: angel.x, z: angel.z }; fisch.scale.set(0.45, 0.8, 1.6).multiplyScalar(gross ? 1.7 : 1);
      schwimmer.visible = false; angel = null; I.poseZeit = 0.8;
      getan.fische = (getan.fische || 0) + 1;
      lohn(gross ? 4 : 2, gross ? '🐟 Ein riesiger Fisch! Du lässt ihn wieder frei.' : '🐟 Gefangen! Du lässt ihn wieder schwimmen.');
    } else { KERN.meldung('Zu früh! Der Fisch ist weg.', 'knapp'); schwimmer.visible = false; angel = null; I.poseZeit = 0; }
  }
  function pfluecke() {
    pose('pfluecken', 0.9);
    blumenZahl++;
    KERN.ton(700 + (blumenZahl % 5) * 80, 0.1, 'triangle', 0.12);
    if (blumenZahl % 5 === 0) { lohn(3, '💐 Ein Blumenkranz für dein Pferd!'); sage('Der Kranz ist wunderschön geworden!', 4); }
    else KERN.meldung('🌸 ' + (blumenZahl % 5) + ' von 5 Blumen', 'gut');
  }
  function sammlePilz(p) {
    pose('pfluecken', 0.9); p.da = false; p.g.visible = false; pilzZahl++;
    KERN.ton(520 + pilzZahl * 40, 0.1, 'triangle', 0.12);
    if (pilzZahl % 4 === 0) { lohn(4, '🍄 Ein Korb voller Pilze!'); sage('Das gibt heute Abend eine leckere Pilzpfanne!', 5); } else KERN.meldung('🍄 ' + (pilzZahl % 4) + ' von 4 Pilzen', 'gut');
  }
  function kaufeEis() {
    if (!STAND.zahle(2)) { KERN.meldung('Ein Eis kostet 2 🪙', 'knapp'); return; }
    pose('essen', 2.4); getan.eis = (getan.eis || 0) + 1;
    [0, 0.4, 0.8].forEach(function (t) { KERN.ton(880 + t * 300, 0.1, 'triangle', 0.1, t); });
    KERN.meldung(['🍦 Erdbeere! Lecker', '🍦 Schokolade! Mmmh', '🍦 Vanille mit Streuseln!'][getan.eis % 3], 'perfekt');
    sage('Für mich Zitrone, bitte! Danke, du bist die Beste.', 5);
  }
  function spieleAmSee(dt) {
    wasserRinge.forEach(function (r) {
      if (!r.g.visible) return;
      r.t += dt;
      var g = (0.3 + r.t * 1.6) * r.gross; r.g.scale.set(g, g, 1); r.g.material.opacity = Math.max(0, 0.7 - r.t * 0.6);
      if (r.t > 1.2) r.g.visible = false;
    });
    var s = stein.fl;
    if (s) {
      if (s.start > 0) { s.start -= dt; if (s.start <= 0) { stein.visible = true; s.i = 0; s.lang = 5; s.t = 0; } }
      else {
        var dau = 0.25 + s.lang * 0.06;
        s.t += dt / dau;
        var p = Math.min(1, s.t), ex = s.x + s.dx * (s.weit + s.lang * p), ez = s.z + s.dz * (s.weit + s.lang * p);
        var y = s.i === 0 ? s.y0 + (WASSER - s.y0) * p + Math.sin(p * Math.PI) * 0.4 : WASSER + Math.sin(p * Math.PI) * s.lang * 0.22;
        stein.position.set(ex, y, ez); stein.rotation.y += dt * 20;
        if (s.t >= 1) {
          s.weit += s.lang; s.i++; s.t = 0; s.lang = Math.max(0.5, 3.4 * Math.pow(0.72, s.i));
          ring(ex, ez, s.i > s.n ? 1.6 : 0.8);
          if (boden(ex, ez) > WASSER) { s.n = 0; s.i = 99; }
          if (s.i > s.n) {
            stein.visible = false; stein.fl = null;
            var h = Math.max(0, s.n);
            if (s.i === 99) KERN.meldung('Plumps! Daneben.', 'knapp');
            else if (h >= 5) { lohn(h >= 7 ? 4 : 2, '🪨 ' + h + ' Hüpfer! Wahnsinn!'); sage('Wow, wie machst du das?', 4); }
            else KERN.meldung(h <= 1 ? 'Plumps! Nur 1 Hüpfer.' : '🪨 ' + h + ' Hüpfer!', h >= 3 ? 'gut' : 'knapp');
            getan.steine = Math.max(getan.steine || 0, h);
          }
        }
      }
    }
    if (angel) {
      angel.t -= dt;
      if (angel.phase === 'warten') {
        schwimmer.position.y = WASSER + 0.03 + Math.sin(zeit * 2.5) * 0.02;
        if (angel.t <= 0) { angel.phase = 'biss'; angel.t = 1.4; ring(angel.x, angel.z, 1.2); KERN.ton(880, 0.08, 'square', 0.1); KERN.ton(1100, 0.1, 'square', 0.1, 0.1); KERN.meldung('❗ Es zuckt! Schnell ziehen!', 'perfekt'); }
      } else {
        schwimmer.position.y = WASSER - 0.08 + Math.sin(zeit * 30) * 0.05;
        if (angel.t <= 0) { KERN.meldung('Zu langsam, der Fisch ist weg.', 'knapp'); schwimmer.visible = false; angel = null; I.poseZeit = 0; }
      }
    }
    if (fisch.fl) {
      var f = fisch.fl; f.t += dt;
      var q = f.t / 1.1;
      fisch.visible = q < 1; fisch.position.set(f.x, WASSER + Math.sin(q * Math.PI) * 1.8, f.z); fisch.rotation.x = -1.2 + q * 2.6;
      if (q >= 1) { ring(f.x, f.z, 1.6); fisch.fl = null; }
    }
  }

  // ---------- zu Fuß gehen ----------
  // ---------- Fahrrad (js/fahrrad.js): Auf dem Hof steigt man auf, hier draußen fährt man einfach weiter ----------
  function radNah() { var o = RAD.ort(); return !RAD.faehrt() && !RAD.aufHof() && Math.hypot(I.x - o.x, I.z - o.z) < RAD.NAH; }
  function aufsRad(still) {
    var o = RAD.ort();
    I.rad = true; RAD.setzeFaehrt(true);
    if (!still) { I.x = o.x; I.z = o.z; I.kurs = o.kurs; I.tempo = 0; KERN.ton(700, 0.08, 'triangle', 0.12); RAD.klingeln(); }
    ich.setzeHelm(true); ich.wurzel.rotation.order = 'YXZ'; I.pose = null; I.poseZeit = 0;
  }
  function abRad(still) {
    if (!I.rad) return;
    I.rad = false; RAD.setzeFaehrt(false); RAD.setze(I.x, I.z, I.kurs);
    ich.setzePose('steh', true); ich.setzeHoehe(0.8, true); ich.setzeHelm(mitPferd || nacht); ich.wurzel.rotation.z = 0;
    I.x += Math.cos(I.kurs) * 0.75; I.z -= Math.sin(I.kurs) * 0.75; I.tempo = 0; I.radius = 0.35; fussGrenze(I);
    if (!still) KERN.ton(520, 0.1, 'triangle', 0.14);
  }
  function radeln(dt, ex, ez, st) {
    var alt = { x: I.x, z: I.z };
    var bruecke = aufBruecke(I.x, I.z), tief = bruecke || aufSteg(I.x, I.z) !== null ? 0 : WASSER - boden(I.x, I.z);
    // auf Wegen und Straßen rollt es am besten, über die Wiese etwas langsamer
    var aufWeg = wegAbstand(I.x, I.z, 5) < 3 || LAND.strassenAbstand(I.x, I.z, 9) < 6 || hufBoden(I.x, I.z) !== 'gras';
    var lenk = RAD.fahre(I, dt, ex, ez, st, tief > 0.05 ? RAD.TEMPO.wasser : aufWeg ? RAD.TEMPO.weg : RAD.TEMPO.wiese);
    // nicht ins tiefe Wasser und nicht in die Hütte
    var zuTief = !(aufSteg(I.x, I.z) !== null || aufBruecke(I.x, I.z) || boden(I.x, I.z) > WASSER - 0.45);
    if (zuTief || inHuette(I.x, I.z)) {
      I.x = alt.x; I.z = alt.z; I.tempo = 0;
      radMeldung -= dt; if (radMeldung <= 0) { radMeldung = 5; KERN.meldung(zuTief ? '🚲 Hier ist das Wasser zu tief für das Fahrrad.' : '🚲 In die Hütte geht es nur zu Fuß. Steig vorher ab.', 'knapp'); }
    }
    I.radius = 0.5; fussGrenze(I);
    if (I.tempo > 1 && Math.hypot(I.x - alt.x, I.z - alt.z) < I.tempo * dt * 0.45) I.tempo = Math.max(0.6, I.tempo - dt * 16);
    if (tief > 0.05 && I.tempo > 1) { nass += dt; if (nass > 0.3) { nass = 0; KERN.huf(0.07, 2800 + Math.random() * 900); } }
    var iy = fussHoehe(I.x, I.z), vx = Math.sin(I.kurs), vz = Math.cos(I.kurs);
    RAD.setze(I.x, I.z, I.kurs);
    RAD.stelle(radBild, I.x, iy, I.z, I.kurs, { dt: dt, tempo: I.tempo, lenk: lenk });
    radBild.g.rotation.x = -Math.atan((fussHoehe(I.x + vx, I.z + vz) - fussHoehe(I.x - vx, I.z - vz)) / 2);        // bergauf und bergab neigt es sich mit
    ich.gehe(0, 0); ich.setzePose(RAD.pose(radBild), true); ich.bewege(dt);
    ich.wurzel.position.set(I.x - vx * 0.2, iy, I.z - vz * 0.2); ich.wurzel.rotation.y = I.kurs; ich.wurzel.rotation.z = radBild.neig;
    if (!nacht) entdecke(I.x, I.z);
    aktuell = I.tempo < 1.2 ? DORF.aktion(I.x, I.z, true) : null;
    zweitListe = [{ text: '🚲 Absteigen', tun: function () { abRad(); } }, { text: '🔔 Klingeln', tun: RAD.klingeln }];
    if (redeZeit <= 0 && tippZeit <= 0) setzeHinweis(null);
  }
  // das abgestellte Fahrrad: Hier im Bild steht es, solange es draußen im Land steht (auf dem Hof zeigt es js/hof.js)
  function zeigeRad(dt) {
    if (!radBild) return;
    var o = RAD.ort(), hier = !RAD.faehrt() && !RAD.aufHof();
    radBild.g.visible = !!I.rad || hier;
    if (hier) { RAD.stelle(radBild, o.x, fussHoehe(o.x, o.z), o.z, o.kurs, { dt: dt, geparkt: true }); radBild.g.rotation.x = 0; }
  }
  function zuFuss(dt) {
    dauer += dt;
    var t = KERN.taste, w = KERN.wisch, i;
    var sx = (t.rechts ? 1 : 0) - (t.links ? 1 : 0) - w.lenk, sz = (t.langsamer ? 1 : 0) - (t.schneller ? 1 : 0) - w.hoch;
    var kc = Math.cos(kamW), ks = Math.sin(kamW), ex = sx * kc + sz * ks, ez = -sx * ks + sz * kc, st = Math.min(1, Math.hypot(ex, ez));
    brotSchritt(dt);
    if (I.poseZeit > 0) { I.poseZeit -= dt; if (I.poseZeit <= 0) { if (I.sitzt) { ich.setzePose(I.sitzt.pose); freundin.setzePose(I.sitzt.pose); } else { ich.setzePose('steh'); ich.setzeHoehe(0.8); } I.pose = null; } }
    if (I.sitzt || I.pose === 'stammBrot' || I.pose === 'stammEssen' || I.pose === 'pfluecken' || I.pose === 'werfen' || I.pose === 'essen' || I.pose === 'auf') st = 0;
    if (st > 0.05 && angel) { schwimmer.visible = false; angel = null; I.pose = null; I.poseZeit = 0; ich.setzePose('steh'); }
    if (I.rad || I.kanu) VORRAT.zeigeKorb(ich, false);
    if (I.rad) { radeln(dt, st > 0.05 ? ex / st : 0, st > 0.05 ? ez / st : 0, st); return; }
    kanuSchritt(dt);
    if (I.kanu) { paddeln(dt, st > 0.05 ? ex / st : 0, st > 0.05 ? ez / st : 0, st); return; }
    // Im Gestüt gerade beim Reiten, Longieren oder Putzen eines Hengstes? Dann macht das js/hengsthof.js
    if (HENGSTHOF.besetzt()) {
      var GP = HENGSTHOF.spiel(dt, st > 0.05 ? ex / st : 0, st > 0.05 ? ez / st : 0, st, zeit);
      aktuell = GP.aktion; zweitListe = GP.zweit;
      if (redeZeit <= 0 && tippZeit <= 0) setzeHinweis(HENGSTHOF.hinweis());
      return;
    }
    // Steht man gerade vor der Auslage am Marktstand? (js/marktstand.js)
    if (MARKTSTAND.offen()) { MARKTSTAND.schritt(dt); aktuell = null; zweitListe = []; setzeHinweis(MARKTSTAND.hinweis()); return; }
    // Sitzt man in der Altstadt am Tisch, tanzt oder zieht um die Häuser? Dann macht das js/stadtleben.js
    if (STADT.besetzt()) {
      var SP = STADT.spiel(dt, st > 0.05 ? ex / st : 0, st > 0.05 ? ez / st : 0, st, zeit);
      aktuell = SP.aktion; zweitListe = SP.zweit || [];
      if (redeZeit <= 0 && tippZeit <= 0) setzeHinweis(SP.hinweis || null);
      return;
    }
    var hengst = HENGSTHOF.anHand();
    I.tempo += (st * (fuehrt || hengst ? 3.4 : 4.6) - I.tempo) * Math.min(1, dt * 10);
    var steg = aufSteg(I.x, I.z), bruecke = aufBruecke(I.x, I.z), wasserTief = WASSER - boden(I.x, I.z), imWasser = wasserTief > 0.05 && steg === null && !bruecke;
    if (st > 0.05) {
      var ziel = Math.atan2(ex, ez);
      I.kurs += winkel(ziel - I.kurs) * Math.min(1, dt * 12);
      var v = I.tempo * (imWasser ? 0.55 : 1) * dt, nx = I.x + ex / st * v * Math.min(1, st * 1.2), nz = I.z + ez / st * v * Math.min(1, st * 1.2);
      // nicht zu tief ins Wasser (außer auf dem Steg und auf Brücken)
      if (aufSteg(nx, nz) !== null || aufBruecke(nx, nz) || boden(nx, nz) > WASSER - 0.55) { I.x = nx; I.z = nz; }
      I.radius = 0.35; fussGrenze(I);
      I.phase += I.tempo * dt * 4.2;
      if (imWasser) { nass += dt; if (nass > 0.3) { nass = 0; KERN.huf(0.07, 2800 + Math.random() * 900); } if (!kalt) { kalt = true; KERN.meldung('💦 Huch, ist das kalt!', 'gut'); sage('Hihi, Schuhe aus und rein!', 4); } }
    }
    var iy = fussHoehe(I.x, I.z);
    ich.gehe(I.phase, Math.min(1, I.tempo / 3.5));
    if (!I.pose && !I.sitzt) ich.setzePose(GASSI.pose() || (fuehrt || hengst) ? GASSI.pose() || 'fuehren' : HENGSTHOF.traegt() ? 'tragen' : STADT.haelt() || 'steh');
    ich.bewege(dt);
    ich.wurzel.position.set(I.x, iy, I.z); ich.wurzel.rotation.y = I.kurs;
    VORRAT.zeigeKorb(ich, !nacht && !fuehrt && !hengst && !I.pose && !I.sitzt && !STADT.haelt());
    var drin = inHuette(I.x, I.z);
    if (drin !== huetteDrin) huetteRein(drin);
    if (!nacht) entdecke(I.x, I.z);          // nachts wird gewandert, nicht gesammelt
    // die Freundin geht mit und setzt sich dazu
    if (mitFreundin) {
      var zx = I.x - Math.sin(I.kurs) * 1.1 - Math.cos(I.kurs) * 1.1, zz = I.z - Math.cos(I.kurs) * 1.1 + Math.sin(I.kurs) * 1.1, sitzB = false;
      if (I.sitzt) { zx = I.sitzt.x + I.sitzt.fx; zz = I.sitzt.z + I.sitzt.fz; }
      if (Math.hypot(zx - B.x, zz - B.z) > 30) { B.x = zx; B.z = zz; }
      var tuer = I.sitzt ? null : huetteWeg(B.x, B.z);          // in die Hütte und hinaus geht Lotte durch die Tür
      if (tuer) { zx = tuer[0]; zz = tuer[1]; }
      var bx = zx - B.x, bz = zz - B.z, bl = Math.hypot(bx, bz), bv = 0;
      if (bl > (I.sitzt ? 0.12 : 0.7)) {
        bv = Math.min(5, bl * 2.5); B.kurs = Math.atan2(bx, bz);
        var ax = B.x + bx / bl * bv * dt, az = B.z + bz / bl * bv * dt;
        if (aufSteg(ax, az) !== null || aufBruecke(ax, az) || boden(ax, az) > WASSER - 0.3 || I.sitzt) { B.x = ax; B.z = az; } else bv = 0;
        if (!I.sitzt) { huetteGrenze(B, 0.3); STADT.grenze(B, 0.3); }
        B.phase += bv * dt * 4.2;
        if (!I.pose) freundin.setzePose(fuehrt ? 'fuehren' : 'steh');
      } else if (I.sitzt) { sitzB = true; B.kurs = I.sitzt.decke ? Math.atan2(I.x - B.x, I.z - B.z) : I.sitzt.kurs; if (!I.pose) freundin.setzePose(I.sitzt.pose); }
      if (!sitzB && !I.sitzt) freundin.setzeHoehe(0.8);
      freundin.gehe(B.phase, Math.min(1, bv / 3.5)); freundin.bewege(dt);
      freundin.wurzel.position.set(B.x, fussHoehe(B.x, B.z), B.z); freundin.wurzel.rotation.y = B.kurs;
    }

    // Was kann man hier tun?
    var amPferd = mitPferd && Math.hypot(I.x - M.x, I.z - M.z) < 2.7, amAnderen = mitFreundin && Math.hypot(I.x - F.x, I.z - F.z) < 2.6;
    var zumSee = [SEE[0] - I.x, SEE[1] - I.z], ul = Math.hypot(zumSee[0], zumSee[1]) || 1, ufer = boden(I.x + zumSee[0] / ul * 4, I.z + zumSee[1] / ul * 4) < WASSER - 0.05 && ul < 60;
    var amBach = !ufer && fluss.abstand(I.x, I.z, 9) < 8 && !bruecke;
    var GS = nacht ? null : HENGSTHOF.fuss(dt, I), imGestuet = GS && HENGSTHOF.hier();
    var SF = nacht ? null : STADT.fuss(dt, I);
    if (I.sitzt && I.sitzt.blick) aktuell = { text: '⬇️ Wieder hinuntersteigen', tun: aufstehen };
    else if (I.sitzt && I.sitzt.feuer && feuerAn && I.poseZeit <= 0) { aktuell = { text: '🌭 Stockbrot backen', tun: stockbrot }; zweitListe.push({ text: '🧍 Aufstehen', tun: aufstehen }); }
    else if (I.sitzt && I.sitzt.tee && I.poseZeit <= 0) { aktuell = { text: '☕ Tee trinken', tun: teeTrinken }; zweitListe.push({ text: '🧍 Aufstehen', tun: aufstehen }); }
    else if (I.sitzt) aktuell = I.sitzt.decke && I.poseZeit <= 0 && !getan.satt ? { text: '🍰 Picknick essen', tun: function () { picknick(); getan.essen = (getan.essen || 0) + 1; if (getan.essen >= 3) getan.satt = true; } } : I.poseZeit <= 0 ? { text: '🧍 Aufstehen', tun: aufstehen } : null;
    else if (I.poseZeit > 0 && I.pose !== 'angeln') aktuell = null;
    else if (angel) aktuell = { text: angel.phase === 'biss' ? '🎣 Ziehen!' : '🎣 Angel einholen', tun: angle };
    else if (GS && GS.aktion) aktuell = GS.aktion;
    else if (SF && (SF.aktion || SF.drin)) aktuell = SF.aktion;
    else if (!nacht && !wieHof && I.z < -116 && Math.abs(I.x) < 9 && dauer > 8) aktuell = { text: '🏡 Nach Hause gehen', tun: nachHause };
    else if (amPferd && !imWasser && !hengst) aktuell = { text: '🐴 Auf ' + mein.name + ' steigen', tun: steigeAuf };
    else if (amAnderen && mitPferd && !hengst) aktuell = { text: '🔄 Auf ' + ihr.name + ' umsteigen', tun: function () { tausche(); steigeAuf(); } };
    else {
      if (Math.hypot(I.x - TIEFWALD.FEUER.x, I.z - TIEFWALD.FEUER.z) < 1.7) aktuell = tiefwaldAktion();          // direkt an der Feuerstelle
      if (!aktuell) for (i = 0; i < SITZE.length; i++) if (Math.hypot(I.x - SITZE[i].x, I.z - SITZE[i].z) < (SITZE[i].feuer ? 1.4 : 2.4)) aktuell = { text: SITZE[i].text, tun: (function (s) { return function () { setzen(s); }; })(SITZE[i]) };
      if (!aktuell && steg !== null) aktuell = steg > 6.3 ? { text: '🎣 Angeln', tun: angle } : steg > 1 ? { text: '🦆 Enten füttern', tun: fuettereEnten } : null;
      if (!aktuell && Math.hypot(I.x + 200, I.z - 384) < 4.2) aktuell = { text: '🍦 Ein Eis kaufen (2 🪙)', tun: kaufeEis };
      if (!aktuell) for (i = 0; i < pilze.length; i++) if (pilze[i].da && Math.hypot(I.x - pilze[i].x, I.z - pilze[i].z) < 1.8) aktuell = { text: '🍄 Pilz sammeln', tun: (function (p) { return function () { sammlePilz(p); }; })(pilze[i]) };
      if (!aktuell && (ufer || amBach) && !stein.fl) aktuell = { text: '🪨 Stein flitschen lassen', tun: function () { if (ufer) wirfStein(zumSee[0], zumSee[1]); else { fluss.abstand(I.x, I.z, 12); var q = fluss.p[fluss.nr]; wirfStein(q[0] - I.x + 0.01, q[1] - I.z); } } };
      if (!aktuell && Math.hypot(I.x + 72, I.z + 48) < 24) aktuell = { text: '🌸 Blume pflücken', tun: pfluecke };
      if (!aktuell && huetteDrin) aktuell = huetteAktion();
      if (!aktuell && !nacht) aktuell = muehlenAktion();
      if (!aktuell && !nacht && !fuehrt && kanuNah()) aktuell = { text: '🛶 Ins Kanu steigen', tun: kanuEin };
      if (!aktuell) aktuell = tiefwaldAktion();
      if (!aktuell && !imGestuet) aktuell = hengstAktion(I.x, I.z, 9);
      if (!aktuell && !nacht) aktuell = DORF.aktion(I.x, I.z, true);
      if (!aktuell && !nacht) aktuell = HAFEN.aktion(I.x, I.z, true) || STALLBAU.landAktion(I.x, I.z, true);
    }
    if (GS && I.poseZeit <= 0) zweitListe = GS.zweit;
    if (SF && I.poseZeit <= 0) { zweitListe = zweitListe.concat(SF.zweit); if (SF.drin) return; }
    if (!I.sitzt && !angel && !huetteDrin && !fuehrt && !hengst && !nacht && I.poseZeit <= 0 && radNah()) zweitListe.unshift({ text: '🚲 Aufs Fahrrad', tun: function () { aufsRad(); } });
    if (mitPferd && !I.sitzt && !angel && !huetteDrin && !hengst) {
      if (amPferd && !(aktuell && aktuell.tun === steigeAuf)) zweitListe.push({ text: '🐴 Aufsteigen', tun: steigeAuf });      // neben dem Pferd kann man immer aufsteigen
      var AB = !fest && !imWasser && (fuehrt || Math.hypot(I.x - M.x, I.z - M.z) < 7) ? ANBINDEN.naechster(I.x, I.z) : null;      // steht man an einem Baum? Dann kann man hier anbinden
      if (AB) zweitListe.push({ text: '🪢 Anbinden', tun: function () { bindeAn(AB); } });
      if (fest) { if (amPferd) zweitListe.push({ text: '🪢 Losbinden', tun: function () { fuehre(true); } }); }
      else zweitListe.push(fuehrt ? { text: '🌿 Grasen lassen', tun: function () { fuehre(false); } } : imGestuet && !amPferd ? null : { text: '🐴 Pferd führen', tun: function () { if (Math.hypot(I.x - M.x, I.z - M.z) > 14) { KERN.meldung('Geh erst zu ' + mein.name + ' zurück.', 'knapp'); return; } fuehre(true); } });
      if (!imGestuet) zweitListe.push({ text: '🔄 Pferd wechseln', tun: waehlePferd });
    }
    // hat man Möhren oder Äpfel im Vorratskorb, darf das Pferd eins naschen (js/vorrat.js)
    if (amPferd && !I.sitzt && !imWasser && !nacht) { var nasch = VORRAT.stand().korb.moehre ? 'moehre' : VORRAT.stand().korb.apfel ? 'apfel' : null; if (nasch) zweitListe.push({ text: VORRAT.WAREN[nasch].bild + ' ' + VORRAT.WAREN[nasch].name + ' geben', tun: function () { VORRAT.raus(nasch, 1); var q = STAND.pferd(mein.id); q.hunger = Math.max(0, q.hunger - 0.1); STAND.speichere(); meins.setzeKopfTief(1); dorfFrisst = 2.5; pose('streicheln', 1.6); SOUND.spiel('apfel', 0.6); KERN.meldung(VORRAT.WAREN[nasch].bild + ' ' + mein.name + ' kaut zufrieden.', 'gut'); } }); }
    if (redeZeit <= 0 && tippZeit <= 0) setzeHinweis(imGestuet ? HENGSTHOF.hinweis() : GASSI.mit() ? GASSI.hinweis() : mitPferd && !fuehrt && !fest && Math.hypot(I.x - M.x, I.z - M.z) > 30 ? mein.name + ' wartet auf dich. Geh zurück, um aufzusteigen oder ' + mein.name + ' zu führen.' : null);
  }

  function nachHause() {
    if (modus !== 'ritt' && modus !== 'fuss') return;
    var alt = modus;
    if (rennen) beendeRennen(null);
    modus = 'fertig';
    KERN.setzeAktion(null); REITEN.zweit(null); setzeHinweis(null);
    var n = Object.keys(gefunden).length, tiere = Object.keys(gesehen).length, id = mein && mein.def ? mein.id : startId;
    if (sturmLauf && WETTER.gewitter()) { STAND.daten.wetterRest = 75; if (sturmLauf.t < 170 && !sturmLauf.lohn) { sturmLauf.lohn = true; lohn(6, '⛈️ Rechtzeitig vor dem Unwetter am Hof!'); } }
    STAND.speichere();
    KERN.klang('ziel');
    KERN.zeigeKarte('mitte', '<div class="klein">' + (mitPferd ? 'Ausritt' + (mitFreundin ? ' mit Lotte' : '') : 'Spaziergang') + '</div><h2>Das war schön!</h2>' +
      '<div class="details">Entdeckte Orte: <b>⭐ ' + n + ' von ' + ORTE.length + '</b><br>Beobachtete Tiere: <b>🔭 ' + tiere + ' von ' + Object.keys(TIERNAMEN).length + '</b><br>Gesammelte Äpfel: <b>🍎 ' + apfelZahl + '</b>' +
      (hufeisenZahl ? '<br>Glückshufeisen: <b>🍀 ' + hufeisenZahl + '</b>' : '') + (getan.rennen ? '<br>Gewonnene Wettrennen: <b>🏁 ' + getan.rennen + '</b>' : '') + '</div>' +
      AUSREISSER.heimText() + NACHT.heimText() + (muenzen ? '<div class="lohn">+' + muenzen + ' 🪙 Münzen <small>(unterwegs gesammelt)</small></div>' : '') +
      (opt.hof && mitPferd ? '<div class="details"><small>Tipp: Am <b>🚿 Putzplatz</b> auf dem Hof kannst du ' + KERN.esc(mein.name) + ' abspritzen, bevor es in den Stall geht.</small></div>' : ''),
      [{ text: mitPferd ? 'Weiter reiten' : 'Weiter spazieren', aktion: function () { KERN.schliesseKarte(); modus = alt; dauer = 0; } },
       { text: REITEN.heimText(opt), klasse: 'zweit', aktion: function () { var o = opt; raeumeAuf(); REITEN.heim(o, mitPferd ? { art: 'ausritt', orte: n, pferdId: id } : null); } }]);
  }
  // ohne Halt zurück auf den Hof (durch das Tor oder über die Zufahrt)
  var gsZeit = 0, hafenAlt = 'fuss';
  function heimDurch(durch) {
    if (HENGSTHOF.wagenDa()) tippHof = '🚚 Frau Hollmann bringt den Pferdewagen später vorbei.';
    dauer = Math.max(0, dauer - gsZeit);
    var modus0 = modus;
    if (rennen) beendeRennen(null);
    modus = 'fertig';
    KERN.setzeAktion(null); REITEN.zweit(null); setzeHinweis(null);
    var n = Object.keys(gefunden).length, id = mein && mein.def ? mein.id : startId;
    if (sturmLauf && WETTER.gewitter()) { STAND.daten.wetterRest = 75; if (sturmLauf.t < 170 && !sturmLauf.lohn) { sturmLauf.lohn = true; lohn(6, '⛈️ Rechtzeitig vor dem Unwetter am Hof!'); } }
    STAND.speichere();
    if (n || apfelZahl || muenzen) KERN.meldung('🏡 Zurück auf dem Hof' + (n ? ' · ⭐ ' + n + ' Orte' : '') + (apfelZahl ? ' · 🍎 ' + apfelZahl : '') + (muenzen ? ' · +' + muenzen + ' 🪙' : ''), 'gut');
    // Ist das Pferd draußen angebunden, bleibt es dort: Der Hof merkt sich Baum und Platz (js/hof.js)
    var angeb = modus0 === 'fuss' && fest ? { baum: fest.baum, x: M.x, z: M.z, kurs: M.kurs, y: M.y } : null;
    var o = opt; raeumeAuf(); if (tippHof) { KERN.meldung(tippHof, 'gut'); tippHof = null; }
    REITEN.heim(o, mitPferd ? { art: 'ausritt', orte: n, pferdId: id, durch: durch, dauer: dauer, fest: angeb } : { durch: durch, dauer: dauer });
  }
  var tippHof = null;
  function raeumeAuf() {
    MARKTSTAND.abbruch(); HENGSTHOF.ende(); STADT.ende(); API.ohneKnueppel = false;
    bindeLos();
    if (I.kanu) { I.kanu = false; ich.setzePose('steh', true); ich.setzeHoehe(0.8, true); }
    if (I.rad) { I.rad = false; ich.setzePose('steh', true); ich.setzeHoehe(0.8, true); ich.wurzel.rotation.z = 0; }        // ob man weiterradelt, weiß der Hof aus „durch.rad“
    if (modus === 'fuss' || ich.wurzel.parent !== szene) { if (ich.wurzel.parent) ich.wurzel.parent.remove(ich.wurzel); szene.add(ich.wurzel); }
    modus = 'aus'; setzeHinweis(null); REITEN.zweit(null); if (radar) radar.el.style.display = 'none';
    if (huetteDrin) huetteRein(false);
    if (WETTER.gewitter() && !opt.hof) WETTER.setze(null, 'regen');          // ohne Hof gibt es keinen Stall zum Unterstellen
    sturmLauf = null; rennen = null; slalom = null; if (zielFahne) zielFahne.visible = false;
    AUSREISSER.ausrittEnde();
    NACHT.ausrittEnde(); nacht = false; API.mitNacht = false;
  }

  // ---------- Radar oben in der Ecke und die große Landkarte ----------
  // Die Karte zeigt das ganze Land (js/land.js); das Ausrittquadrat ist darin genauer gemalt.
  var karteBild = null, radar = null, radarZeit = 0, KARTE_PX = 2048, HOF_ORT = [0, -128], KMITTE = [0, 50], KHALB = 1050, kartenZoom = 'nah';
  function kx(x) { return (x - KMITTE[0] + KHALB) / (KHALB * 2) * KARTE_PX; }
  function kz(z) { return (z - KMITTE[1] + KHALB) / (KHALB * 2) * KARTE_PX; }
  function maleKarte() {
    if (karteBild) return karteBild;
    var N = 320, klein = document.createElement('canvas'); klein.width = klein.height = N;
    var g = klein.getContext('2d'), bild = g.createImageData(N, N), c = new THREE.Color(), f2 = new THREE.Color(), i = 0, Q = LAND.Q;
    for (var py = 0; py < N; py++) for (var px = 0; px < N; px++) {
      var x = KMITTE[0] - KHALB + (px + 0.5) / N * KHALB * 2, z = KMITTE[1] - KHALB + (py + 0.5) / N * KHALB * 2;
      if (x < Q.x0 || x > Q.x1 || z < Q.z0 || z > Q.z1) {
        var hl = LAND.hoeheOhne(x, z);
        if (LAND.wasserStand(x, z) !== null && hl < LAND.wasserStand(x, z)) c.setHex(0x5aa9e0);
        else { LAND.farbe(x, z, hl, c); c.lerp(f2.setHex(0x2f7a3a), 0.6 * LAND.waldDichte(x, z)); }
      } else {
        var h = boden(x, z), fe = inFeld(x, z, 0), w = wald(x, z);
        if (h < WASSER) c.setHex(0x5aa9e0);
        else if (fe) c.setHex(fe[4]);
        else { c.setHex(0x9bd66f).lerp(f2.setHex(0x6fae4f), Math.max(0, Math.min(1, (h - 1.5) / 14))); if (w) c.lerp(f2.setHex(0x2f7a3a), 0.75 * Math.min(1, w)); if (h > 17) c.lerp(f2.setHex(0xb9b6a8), Math.min(1, (h - 17) / 9)); }
        c.convertLinearToSRGB();
      }
      if (x < Q.x0 || x > Q.x1 || z < Q.z0 || z > Q.z1) c.convertLinearToSRGB();
      bild.data[i++] = c.r * 255; bild.data[i++] = c.g * 255; bild.data[i++] = c.b * 255; bild.data[i++] = 255;
    }
    g.putImageData(bild, 0, 0);
    karteBild = document.createElement('canvas'); karteBild.width = karteBild.height = KARTE_PX;
    g = karteBild.getContext('2d');
    g.imageSmoothingEnabled = true; g.drawImage(klein, 0, 0, KARTE_PX, KARTE_PX);
    var ma = KARTE_PX / (KHALB * 2);
    LAND.zeichneKarte(g, kx, kz, ma, true);
    function zug(L, farbe, breit) { g.strokeStyle = farbe; g.lineWidth = breit; g.lineJoin = g.lineCap = 'round'; g.beginPath(); L.p.forEach(function (q, j) { if (j) g.lineTo(kx(q[0]), kz(q[1])); else g.moveTo(kx(q[0]), kz(q[1])); }); g.stroke(); }
    zug(fluss, '#5aa9e0', 7);
    zug(radweg, '#c98263', 2.2); zug(strasse, '#ffffff', 8); zug(strasse, '#8d9098', 5.5);
    for (var k in linien) { zug(linien[k], '#8a6a3a', 4.2); zug(linien[k], '#f1dfae', 2.6); }
    // der Hof im Norden: Zaun, Stall, Tor und Zufahrt
    var HS = LAND.HOFSPERRE;
    g.fillStyle = 'rgba(217,201,163,0.85)'; g.fillRect(kx(HS.x0), kz(HS.z0), (HS.x1 - HS.x0) * ma, (HS.z1 - HS.z0) * ma);
    g.strokeStyle = '#8a5a33'; g.lineWidth = 2; g.strokeRect(kx(HS.x0), kz(HS.z0), (HS.x1 - HS.x0) * ma, (HS.z1 - HS.z0) * ma);
    g.fillStyle = '#b5482f'; g.fillRect(kx(-20), kz(-183.5), 20 * ma, 13 * ma);
    g.fillStyle = '#d9c9a3'; g.fillRect(kx(19), kz(-208), 3.5 * ma, 22 * ma);
    // Namen der Dörfer und Höfe
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function schrift(text, x, y, gr) { g.font = 'bold ' + gr + 'px sans-serif'; g.lineWidth = 5; g.strokeStyle = 'rgba(255,250,240,0.92)'; g.strokeText(text, x, y); g.fillStyle = '#5a2c0c'; g.fillText(text, x, y); }
    LAND.DOERFER.forEach(function (D) { schrift('🏘️ ' + D.name, kx(D.x), kz(D.z), 26); });
    LAND.HOEFE.forEach(function (H) { schrift('🐄 ' + H.name, kx(H.x), kz(H.z), 18); });
    g.font = 'italic bold 20px sans-serif'; g.fillStyle = '#1f5f99'; g.fillText(LAND.SEE.name, kx(LAND.SEE.x), kz(LAND.SEE.z));
    return karteBild;
  }
  function baueRadar() {
    if (radar) return;
    var el = document.createElement('div'); el.id = 'radar';
    el.innerHTML = '<canvas width="264" height="264"></canvas><span>🗺️ Karte</span>';
    document.body.appendChild(el);
    el.addEventListener('pointerdown', function (ev) { ev.preventDefault(); ev.stopPropagation(); zeigeLandkarte(); });
    radar = { el: el, g: el.firstChild.getContext('2d') };
  }
  function ichOrt() { return modus === 'fuss' ? [I.x, I.z, kamW + Math.PI] : [M.x, M.z, M.kurs]; }
  function pfeilAuf(g, x, y, kurs, gr, farbe) {
    g.save(); g.translate(x, y); g.rotate(-kurs);            // Kurs 0 = nach Süden = auf der Karte nach unten
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, gr * 1.35); g.lineTo(gr * 0.95, -gr); g.lineTo(0, -gr * 0.45); g.lineTo(-gr * 0.95, -gr); g.closePath(); g.fill();
    g.fillStyle = farbe; g.beginPath(); g.moveTo(0, gr); g.lineTo(gr * 0.65, -gr * 0.7); g.lineTo(0, -gr * 0.3); g.lineTo(-gr * 0.65, -gr * 0.7); g.closePath(); g.fill();
    g.restore();
  }
  function zeichneRadar() {
    var g = radar.g, G = 264, m = G / 2, WEIT = 125, o = ichOrt(), ma = (m - 6) / WEIT, bild = maleKarte(), jeM = KARTE_PX / (KHALB * 2);
    g.clearRect(0, 0, G, G);
    g.save(); g.beginPath(); g.arc(m, m, m - 6, 0, 6.2832); g.clip();
    g.fillStyle = '#9bd66f'; g.fillRect(0, 0, G, G);
    g.translate(m, m); g.scale(ma / jeM, ma / jeM); g.translate(-kx(o[0]), -kz(o[1]));
    g.drawImage(bild, 0, 0);
    g.restore();
    function punkt(x, z) { return [m + (x - o[0]) * ma, m + (z - o[1]) * ma]; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // goldene Sterne für Orte, die noch fehlen
    ORTE.forEach(function (O) { var q = punkt(O[2], O[3]); if (Math.hypot(q[0] - m, q[1] - m) > m - 16) return; g.font = '22px sans-serif'; g.fillText(gefunden[O[0]] ? O[1].split(' ')[0] : '⭐', q[0], q[1]); });
    if (mitFreundin) { var qf = modus === 'fuss' ? punkt(B.x, B.z) : punkt(F.x, F.z); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(qf[0], qf[1], 8, 0, 6.2832); g.fill(); g.fillStyle = '#e84393'; g.beginPath(); g.arc(qf[0], qf[1], 5.5, 0, 6.2832); g.fill(); }
    // nach Hause: das Haus, am Rand wenn der Hof weiter weg ist
    var qh = punkt(HOF_ORT[0], HOF_ORT[1]), dh = Math.hypot(qh[0] - m, qh[1] - m), rand = m - 24;
    if (dh > rand) { qh = [m + (qh[0] - m) / dh * rand, m + (qh[1] - m) / dh * rand]; g.strokeStyle = '#e8413c'; g.lineWidth = 5; g.setLineDash([3, 9]); g.beginPath(); g.moveTo(m, m); g.lineTo(qh[0], qh[1]); g.stroke(); g.setLineDash([]); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(qh[0], qh[1], 19, 0, 6.2832); g.fill(); g.strokeStyle = '#e8413c'; g.lineWidth = 3.5; g.stroke();
    g.font = '24px sans-serif'; g.fillText('🏡', qh[0], qh[1] + 1);
    AUSREISSER.radar(g, punkt, m);
    NACHT.radar(g, punkt, m);
    // Botengang (js/dorfleben.js): das Paket zeigt, wohin es geht (am Rand, wenn das Ziel weiter weg ist)
    var bz = nacht ? null : DORF.boteZiel();
    if (bz) { var qb = punkt(bz.x, bz.z), db = Math.hypot(qb[0] - m, qb[1] - m), rb = m - 26; if (db > rb) { qb[0] = m + (qb[0] - m) / db * rb; qb[1] = m + (qb[1] - m) / db * rb; } g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(qb[0], qb[1], 15, 0, 6.2832); g.fill(); g.font = '20px sans-serif'; g.fillStyle = '#000'; g.fillText('📦', qb[0], qb[1] + 1); }
    if (fest) { var qp = punkt(M.x, M.z), dp = Math.hypot(qp[0] - m, qp[1] - m), rp = m - 26; if (dp > rp) qp = [m + (qp[0] - m) / dp * rp, m + (qp[1] - m) / dp * rp]; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(qp[0], qp[1], 15, 0, 6.2832); g.fill(); g.font = '20px sans-serif'; g.fillText('🐴', qp[0], qp[1] + 1); }      // hier steht dein angebundenes Pferd
    if (!nacht && wegLinie(g, punkt, 5)) {      // der Wegweiser (js/wegweiser.js) führt gerade irgendwohin: das Ziel steht am Rand, solange es weiter weg ist
      var wz = WEGWEISER.ziel(), qw = wz && punkt(wz.x, wz.z);
      if (qw) { var dw = Math.hypot(qw[0] - m, qw[1] - m), rw = m - 26; if (dw > rw) qw = [m + (qw[0] - m) / dw * rw, m + (qw[1] - m) / dw * rw]; g.fillStyle = '#d9ecff'; g.beginPath(); g.arc(qw[0], qw[1], 16, 0, 6.2832); g.fill(); g.font = '20px sans-serif'; g.fillStyle = '#000'; g.fillText(wz.bild || '📍', qw[0], qw[1] + 1); }
    }
    if (!nacht) TERMINE.pins().forEach(function (T) { var q = punkt(T.x, T.z); if (Math.hypot(q[0] - m, q[1] - m) > m - 16) return; g.font = '22px sans-serif'; g.fillText(T.bild, q[0], q[1]); });      // heutige Termine (js/termine.js)
    pfeilAuf(g, m, m, o[2], 13, '#2a6fd6');
    var sturm = WETTER.gewitter();
    g.strokeStyle = sturm && Math.sin(zeit * 7) > 0 ? '#e8413c' : '#fffaf0'; g.lineWidth = 7; g.beginPath(); g.arc(m, m, m - 5, 0, 6.2832); g.stroke();
    g.fillStyle = '#7a3b12'; g.font = 'bold 22px sans-serif'; g.fillText('N', m, 22);
  }
  // Der Weg, den der Wegweiser (js/wegweiser.js) gerade zeigt, als blaue Linie. ort(x, z) rechnet Land-Meter in Bildpunkte um.
  function wegLinie(g, ort, dick) {
    var L = typeof WEGWEISER !== 'undefined' ? WEGWEISER.weg() : null;
    if (!L || L.length < 2) return false;
    g.save(); g.lineJoin = g.lineCap = 'round'; g.beginPath();
    L.forEach(function (p, i) { var q = ort(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
    g.strokeStyle = '#ffffff'; g.lineWidth = dick + 4; g.stroke(); g.strokeStyle = '#2a8cff'; g.lineWidth = dick; g.stroke(); g.restore();
    return true;
  }
  function zeigeLandkarte(zoom, alt0) {
    if (!alt0 && modus !== 'ritt' && modus !== 'fuss') return;
    var alt = alt0 || modus; modus = 'karte';
    if (zoom) kartenZoom = zoom;
    M.eigen = 0; M.wunsch = 0;
    var n = Object.keys(gefunden).length, ganz = kartenZoom === 'ganz';
    KERN.zeigeKarte('mitte', '<h2>🗺️ Landkarte</h2><canvas id="landkarte" width="720" height="720" style="width:100%;max-width:min(560px,62vh);border-radius:14px;display:block;margin:0 auto"></canvas>' +
      '<div class="klein" style="margin-top:6px">🔵 du · 🏡 der Hof (durchs Tor oder über die Zufahrt geht es hinein) · ⭐ noch nicht entdeckt (' + n + ' von ' + ORTE.length + ' gefunden) · oben ist Norden</div><div class="klein" id="landkarteHeute" style="margin-top:4px;font-weight:bold"></div>' + (nacht ? '' : '<div class="details" style="margin:6px 0 0;font-size:14px">⛴️ <b>Zum Hafen und zur Insel:</b> ' + HAFEN.WEG + '</div>'),
      [{ text: 'Weiter', aktion: function () { KERN.schliesseKarte(); modus = alt; } }].concat(!nacht && HAFEN.kannFuehren() ? [{ text: '⛴️ Weg zum Hafen', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); modus = alt; HAFEN.fuehre(); } }] : [], [
       { text: ganz ? '🔍 Näher ran' : '🌍 Ganzes Land', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); zeigeLandkarte(ganz ? 'nah' : 'ganz', alt); } }]));
    var c = document.getElementById('landkarte'), g = c.getContext('2d'), o = alt === 'fuss' ? [I.x, I.z, kamW + Math.PI] : [M.x, M.z, M.kurs];
    // Ausschnitt: ganz = das ganze Land, nah = 700 m rund um dich
    var spann = ganz ? KHALB * 2 : 700, x0 = ganz ? KMITTE[0] - KHALB : o[0] - spann / 2, z0 = ganz ? KMITTE[1] - KHALB : o[1] - spann / 2;
    if (!ganz) { x0 = Math.max(KMITTE[0] - KHALB, Math.min(KMITTE[0] + KHALB - spann, x0)); z0 = Math.max(KMITTE[1] - KHALB, Math.min(KMITTE[1] + KHALB - spann, z0)); }
    var ma = 720 / spann;
    function P(x, z) { return [(x - x0) * ma, (z - z0) * ma]; }
    g.drawImage(maleKarte(), kx(x0), kz(z0), spann * KARTE_PX / (KHALB * 2), spann * KARTE_PX / (KHALB * 2), 0, 0, 720, 720);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function schrift(text, x, y, gr) { g.font = 'bold ' + gr + 'px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,250,240,0.92)'; g.strokeText(text, x, y); g.fillStyle = '#5a2c0c'; g.fillText(text, x, y); }
    ORTE.forEach(function (O) {
      var q = P(O[2], O[3]), da = gefunden[O[0]], teile = O[1].split(' ');
      if (q[0] < -10 || q[0] > 730 || q[1] < -10 || q[1] > 730) return;
      g.font = (ganz ? 16 : 26) + 'px sans-serif'; g.fillText(da ? teile[0] : '⭐', q[0], q[1]);
      if (!ganz) schrift(da ? teile.slice(1).join(' ').replace(/^(Der|Die|Das) /, '') : '?', Math.max(60, Math.min(660, q[0])), q[1] + 22, da ? 15 : 17);
    });
    // heutige Termine mit Ort und Uhrzeit (js/termine.js): gelber Kreis, Bild, Name
    var termine = nacht ? [] : TERMINE.pins();
    termine.forEach(function (T) {
      var q = P(T.x, T.z); if (q[0] < -10 || q[0] > 730 || q[1] < -10 || q[1] > 730) return;
      g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(q[0], q[1], ganz ? 13 : 19, 0, 6.2832); g.fill(); g.strokeStyle = '#e09b10'; g.lineWidth = 3; g.stroke();
      g.font = (ganz ? 16 : 24) + 'px sans-serif'; g.fillText(T.bild, q[0], q[1] + 1);
      schrift(T.name + ' · ' + T.uhr, Math.max(90, Math.min(630, q[0])), q[1] + (ganz ? 22 : 30), ganz ? 13 : 15);
    });
    if (termine.length) { var leg = document.getElementById('landkarteHeute'); if (leg) leg.innerHTML = '📅 Heute: ' + termine.map(function (T) { return T.bild + ' ' + T.uhr + ' Uhr ' + KERN.esc(T.name); }).join(' · '); }
    STALLBAU.pins().forEach(function (T) { var q = P(T.x, T.z); if (q[0] < -10 || q[0] > 730 || q[1] < -10 || q[1] > 730) return; g.font = (ganz ? 15 : 22) + 'px sans-serif'; g.fillText('🐴', q[0], q[1]); if (!ganz) schrift(T.text.replace('🐴 ', ''), q[0], q[1] + 20, 14); });      // umgezogene Pferde (js/stallbau.js)
    // Der Hafen steht immer auf der Karte: Ist er nicht im Ausschnitt, sitzt er am Rand, und ein Pfeil zeigt hinüber (js/hafen.js).
    if (!nacht) {
      wegLinie(g, P, 6);
      HAFEN.pins().forEach(function (T) {
        var e = P(T.x, T.z), q = [Math.max(34, Math.min(686, e[0])), Math.max(34, Math.min(660, e[1]))], w = Math.atan2(e[1] - q[1], e[0] - q[0]), weg = Math.hypot(e[0] - q[0], e[1] - q[1]) > 4;
        if (weg) { g.save(); g.translate(q[0], q[1]); g.rotate(w); g.fillStyle = '#2a6fd6'; g.beginPath(); g.moveTo(33, 0); g.lineTo(18, -12); g.lineTo(18, 12); g.closePath(); g.fill(); g.restore(); }
        g.fillStyle = '#d9ecff'; g.beginPath(); g.arc(q[0], q[1], ganz ? 15 : 20, 0, 6.2832); g.fill(); g.strokeStyle = '#2a6fd6'; g.lineWidth = 3; g.stroke();
        g.font = (ganz ? 18 : 24) + 'px sans-serif'; g.fillStyle = '#000'; g.fillText(T.bild, q[0], q[1] + 1);
        schrift(ganz ? 'Hafen' : T.text, Math.max(80, Math.min(640, q[0])), q[1] + (ganz ? 24 : 32), 15);
      });
    }
    DORF.maerkte().forEach(function (Mk) { var q = P(Mk.x, Mk.z); if (q[0] < -10 || q[0] > 730 || q[1] < -10 || q[1] > 730) return; g.font = (ganz ? 15 : 22) + 'px sans-serif'; g.fillText('🧺', q[0] + (ganz ? 12 : 0), q[1] + (ganz ? 12 : 0)); if (!ganz) schrift('Markt', q[0], q[1] + 20, 14); });
    var bz = DORF.boteZiel();
    if (bz) { var qb = P(bz.x, bz.z); qb[0] = Math.max(16, Math.min(704, qb[0])); qb[1] = Math.max(16, Math.min(704, qb[1])); g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(qb[0], qb[1], 17, 0, 6.2832); g.fill(); g.strokeStyle = '#d11f3a'; g.lineWidth = 3; g.stroke(); g.font = '22px sans-serif'; g.fillText('📦', qb[0], qb[1] + 1); schrift('Hierhin bringen', Math.max(80, Math.min(640, qb[0])), qb[1] + 28, 14); }
    var qh = P(HOF_ORT[0], HOF_ORT[1] - 30);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(qh[0], qh[1], 19, 0, 6.2832); g.fill(); g.strokeStyle = '#e8413c'; g.lineWidth = 3; g.stroke();
    g.font = '26px sans-serif'; g.fillText('🏡', qh[0], qh[1] + 1); schrift('Pferdehof', qh[0] + 68, qh[1], 16);
    if (mitFreundin) { var qf = P(alt === 'fuss' ? B.x : F.x, alt === 'fuss' ? B.z : F.z); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(qf[0], qf[1], 8, 0, 6.2832); g.fill(); g.fillStyle = '#e84393'; g.beginPath(); g.arc(qf[0], qf[1], 5.5, 0, 6.2832); g.fill(); }
    var qp = P(o[0], o[1]);
    g.strokeStyle = '#2a6fd6'; g.lineWidth = 3; g.beginPath(); g.arc(qp[0], qp[1], 22, 0, 6.2832); g.stroke();
    pfeilAuf(g, qp[0], qp[1], o[2], 13, '#2a6fd6'); schrift('Du', qp[0], qp[1] - 32, 16);
    schrift('N', 700, 20, 20); schrift('▲', 700, 40, 14);
  }

  // ---------- Gewitter unterwegs: schnell nach Hause! ----------
  var sturmIn = 1e9, sturmLauf = null, blitzHoerer = false;
  function bewegeSturm(dt) {
    if (modus !== 'ritt' && modus !== 'fuss') return;
    if (!sturmLauf) {
      sturmIn -= dt;
      if (sturmIn > 0 || rennen || slalom || WETTER.gewitter() || WETTER.istNacht()) return;
      sturmIn = 1e9; sturmLauf = { t: 0, ruf: 14 };
      WETTER.setze(null, 'gewitter'); STAND.daten.wetterRest = 400;
      KERN.meldung('⛈️ Ein Gewitter zieht auf! Schnell nach Hause!', 'rot'); STURM.donner(0.5, 0.8);
      sage('Oh nein, da kommt ein Gewitter! Schnell nach Hause. Schau auf den Radar oben rechts: Das 🏡 zeigt den Weg.', 9);
      return;
    }
    sturmLauf.t += dt; sturmLauf.ruf -= dt;
    if (sturmLauf.ruf <= 0 && WETTER.gewitter() && !AUSREISSER.jagd()) { sturmLauf.ruf = 22; tipp(huetteDrin ? '⛈️ In der Waldhütte seid ihr sicher. Wartet hier, bis das Gewitter vorbei ist.' : '⛈️ Gewitter! Reite schnell nach Hause oder stell dich in der Waldhütte 🏠 unter. Der Radar oben rechts zeigt dir, wo der Hof 🏡 ist.', 7); }
    if (sturmLauf.t > 260 && WETTER.gewitter()) { WETTER.setze(null, 'wolken'); sturmLauf = null; KERN.meldung('🌦️ Das Gewitter ist vorbeigezogen.', 'gut'); }
  }
  function beiBlitz(x, z) {
    if (KERN.welt() !== API || modus !== 'ritt' || !mitPferd || M.tempo < 1 || Math.random() < 0.45) return;
    if (Math.hypot(x - M.x, z - M.z) > 190) return;
    schreck = 0.8; KERN.meldung('😳 ' + mein.name + ' erschrickt vor dem Donner!', 'knapp'); SOUND.spiel('wiehern', 0.6, 1, 0.5);
  }

  var kalAlt = 'ritt';
  var API = {
    // für Kalender und Wegweiser (js/kalenderseiten.js, js/wegweiser.js)
    fuerKalender: function () {
      if (modus !== 'ritt' && modus !== 'fuss') return null;
      return { frei: function () { KERN.schliesseKarte(); modus = kalAlt; },
        karte: function (text, knoepfe) { if (modus !== 'karte') kalAlt = modus; modus = 'karte'; I.tempo = 0; M.eigen = 0; M.wunsch = 0; KERN.setzeAktion(null); REITEN.zweit(null); KERN.zeigeKarte('mitte', text, knoepfe); } };
    },
    wegIch: function () { if (!szene || nacht) return null; var o = ichOrt(); return { x: o[0], z: o[1], y: hoehe(o[0], o[1]), ritt: modus === 'ritt', szene: szene, hoehe: hoehe, zeigen: modus === 'ritt' || modus === 'fuss' }; },
    wege: function () { daten(); return Object.keys(linien).map(function (k) { return { name: 'Reitweg', p: linien[k].p }; }).concat([{ name: 'Radweg', p: radweg.p }]); },
    name: '🌳 Ausritt', nahtlos: true,
    text: 'Ein Ausritt ins Grüne: Mit deiner Freundin Lotte reitest du frei durch Wiesen, Wälder und Felder, an den See und hinauf zum Gipfelkreuz. Zwölf Orte warten auf dich, dazu Tiere, Slalom, Ringstechen und Wettrennen. Du kannst überall absteigen, dein Pferd führen und das Pferd wechseln.',
    knopf: '🌳 Zum Ausritt',
    klasse: 'welt-ausritt', mitSturm: true,
    start: function (o) {
      opt = o || {};
      if (!gebaut) baue();
      API.szene = szene; API.kamera = kamera;
      VERBUND.pruefe(API);                                // der Hof hängt als Gast mit im Bild (js/verbund.js)
      nacht = !!opt.nacht; API.mitNacht = nacht;          // nur bei der Nachtwanderung wird es hier draußen dunkel
      // „frei“ (seit 05.12.2026): Wer einfach über den Hofrand hinausgeht oder -reitet, soll keinen Wechsel merken. Dann bleibt
      // alles wie auf dem Hof: dieselbe Kamera, dieselbe Steuerung (Finger = Richtung, Gangart mit den Knöpfen), und Lotte
      // kommt nicht von allein mit. Den „Ausritt mit Lotte“ wählt man am Tor zum Gelände – der ist, wie er immer war.
      wieHof = !!opt.vomHof && !nacht;
      mitPferd = !opt.ohnePferd && !nacht; mitFreundin = (mitPferd && !wieHof) || nacht;
      // alle Hofpferde stehen zur Wahl; geritten wird das mitgebrachte (oder das zuletzt gewählte)
      alle = PFERDE.mitFluegel().filter(function (def) { return !INSELGAESTE.fort(def.id); }).map(function (def) { var st = STAND.pferd(def.id); return { id: def.id, name: def.name, fell: def.fell, def: def, ausruestung: st.ausruestung, schmutz: st.schmutz }; });
      if (opt.pferd && opt.pferd.def && !alle.some(function (p) { return p.id === opt.pferd.id; })) alle.push(opt.pferd);      // ein Gast, zum Beispiel das Papa-Pferd (js/papa.js)
      var wunsch = opt.pferd ? opt.pferd.id : STAND.daten.gewaehlt;
      mein = alle.filter(function (p) { return p.id === wunsch; })[0] || alle[0];
      startId = mein.id;
      // wenn das Fohlen groß ist, reitet die Freundin darauf. Als Jährling läuft es frei nebenher.
      var fo = STAND.daten.fohlen, gross = fo && fo.wuchs >= 1 && !fo.weg;
      ihr = { id: 'freund', name: gross ? (fo.name || 'dein großes Fohlen') : 'Wirbelwind', fell: 'fuchs', ausruestung: { gamaschen: '#f5f5f5' } };
      zeigePferde();
      var mitFohlen = mitPferd && fo && fo.wuchs >= 0.34 && fo.wuchs < 1;
      fohlenTier.wurzel.visible = !!mitFohlen;
      if (mitFohlen) fohlenTier.wurzel.scale.setScalar(0.46 + 0.54 * fo.wuchs);
      getan = {}; warFuss = false; gefunden = {}; gesehen = {}; blumenZahl = 0; pilzZahl = 0; hufeisenZahl = 0; kalt = false; entenRuf = 0; aktuell = null; angel = null; fuehrt = false;
      apfelZahl = 0; muenzen = 0; dauer = 0; nass = 0; feuerAn = false; redeZeit = 0; tippZeit = 0; naechsteRede = 25; rennen = null; rennPause = 55; slalom = null; ringSerie = null; schreck = 0;
      aepfel.concat(hufeisen).forEach(function (a) { a.da = true; a.netz.visible = true; });
      pilze.forEach(function (p) { p.da = true; p.g.visible = true; }); ringe.forEach(function (r) { r.da = true; r.netz.visible = true; });
      staemme.forEach(function (s) { s.gesprungen = false; });
      baueRadar(); radarZeit = 0;
      AUSREISSER.ausrittStart({ szene: szene, hoehe: hoehe, boden: boden, wasser: WASSER, rand: RAND, grenze: grenze, tipp: tipp, sage: sage, lohn: lohn });
      NACHT.ausrittStart({ nacht: nacht, szene: szene, kamera: kamera, hoehe: fussHoehe, boden: boden, wasser: WASSER, grenze: grenze, tipp: function (t, sek) { tipp(t, sek, true); }, sage: function (t, sek) { sage(t, sek, true); }, lohn: lohn, ich: ich,
        sitz: function (s) { I.sitzt = s; I.x = s.x; I.z = s.z; I.kurs = s.kurs; I.tempo = 0; ich.setzePose(s.pose); },
        heim: nachHause, ende: function () { var o3 = opt; raeumeAuf(); REITEN.heim(o3, null); } });
      gsZeit = 0;
      HENGSTHOF.start({ landG: landG, szene: szene, kamera: kamera, ich: ich, I: I, tipp: function (t, sek) { tipp(t, sek, true); }, lohn: lohn, setzAuf: setzAuf, setzAb: setzAb, fuehre: fuehre, hinweis: setzeHinweis,
        pose: pose, zu: function () { KERN.schliesseKarte(); modus = 'fuss'; },
        karte: function (text, knoepfe) { modus = 'karte'; I.tempo = 0; KERN.setzeAktion(null); REITEN.zweit(null); KERN.zeigeKarte('mitte', text, knoepfe); },
        putzt: function (an) { API.ohneKnueppel = an; if (an) KERN.stoppeFinger(); }, frei: function () { API.ohneKnueppel = false; I.tempo = 0; ich.setzePose('steh'); },
        ort: function () { return modus === 'ritt' || (modus !== 'fuss' && !warFuss) ? [M.x, M.z] : [I.x, I.z]; },
        pferd: function () { return { da: mitPferd, id: mein && mein.id, name: mein && mein.name, x: M.x, z: M.z, fuehrt: fuehrt && modus !== 'ritt', reitet: modus === 'ritt' }; },
        stellePferd: function (x, z, kurs) { fuehrt = false; M.setze(x, z, kurs); M.eigen = 0; M.wunsch = 0; meins.setzeKopfTief(1); meins.setzeSattel(false); meins.setzeZaum(true, false); } });
      STADT.start({ kamera: kamera, ich: ich, I: I, B: B, tipp: function (t, sek) { tipp(t, sek, true); }, lohn: lohn, pose: pose, fuehre: fuehre,
        zu: function () { KERN.schliesseKarte(); modus = 'fuss'; }, api: API,
        karte: function (text, knoepfe) { modus = 'karte'; I.tempo = 0; KERN.setzeAktion(null); REITEN.zweit(null); KERN.zeigeKarte('mitte', text, knoepfe); },
        mitLotte: function () { return mitFreundin && !nacht; }, freundin: freundin, fuehrt: function () { return fuehrt; }, mitPferd: function () { return mitPferd; }, zuFuss: function () { return modus === 'fuss' || (modus !== 'ritt' && warFuss); } });
      GASSI.baueEimer('land', szene, function (x, z) { return hoehe(x, z); }, sperre);
      if (nacht) GASSI.ende();
      MARKTSTAND.start({ szene: szene, kamera: kamera, I: I, ich: ich, tipp: function (t, sek) { tipp(t, sek, true); }, pferd: function () { return mitPferd ? mein : null; }, inDieHand: function (w) { STADT.inDieHand(w); },
        halt: function (an) { API.ohneKnueppel = an; KERN.stoppeFinger(); I.tempo = 0; if (an) { tippZeit = 0; fuehrt = false; } } });
      HAFEN.start({ tipp: function (t, sek) { tipp(t, sek, true); }, lohn: lohn, pose: pose, zu: function () { KERN.schliesseKarte(); modus = hafenAlt; },
        karte: function (text, knoepfe) { if (modus !== 'karte') hafenAlt = modus; modus = 'karte'; I.tempo = 0; M.eigen = 0; M.wunsch = 0; KERN.setzeAktion(null); REITEN.zweit(null); KERN.zeigeKarte('mitte', text, knoepfe); },
        mitLotte: function () { return mitFreundin && !nacht; },
        pferd: function () { return { da: mitPferd, name: mein && mein.name, def: mein && mein.def, x: M.x, z: M.z, reitet: hafenAlt === 'ritt' || modus === 'ritt' }; },
        reise: function () { var o = opt; raeumeAuf(); return o; } });
      if (WETTER.gewitter() && !AUSREISSER.jagd()) WETTER.setze(null, 'wolken');       // bei der Jagd nach dem Gewitter-Ausreißer bleibt das Unwetter
      // ein Gewitter unterwegs kommt nur ab und zu (seit 01.12.2026 seltener: 15 % statt 40 % der Ausritte, nicht kurz nach dem letzten)
      sturmLauf = null; sturmIn = nacht || AUSREISSER.jagd() || !WETTER.gewitterErlaubt() ? 1e9 : Math.random() < 0.15 ? 110 + Math.random() * 200 : 1e9;
      if (!blitzHoerer) { blitzHoerer = true; STURM.beiBlitz(beiBlitz); }
      if (fallBaum) { fallBaum.t = -1; fallBaum.g.rotation.x = 0; fallBaum.stamm.da = false; }
      if (schafe) { schafe.zustand = 'links'; schafe.x = schafe.x0; schafe.z = schafe.z0; schafe.tiere.forEach(function (T) { T.x = schafe.x + T.dx; T.z = schafe.z + T.dz; }); }
      var sz = opt.vomHof ? -121 : START[1], sx = START[0], sk = 0;
      if (opt.durch === 'zufahrt') { sx = TORE_HOF.zufahrt[0]; sz = TORE_HOF.zufahrt[1] - 3; sk = Math.PI; }        // über die Zufahrt hinaus auf die Landstraße
      var dw = opt.durch && typeof opt.durch === 'object' ? opt.durch : null;           // irgendwo über den Hofrand hinaus: an derselben Stelle weiter
      if (dw) { sx = dw.x; sz = dw.z; sk = dw.kurs; }
      M.setze(sx, sz, sk); M.eigen = 0; F.setze(sx - 2.6 * Math.cos(sk), sz - 1.2 * Math.cos(sk), sk);
      FO.x = sx + 5; FO.z = sz - 3 * Math.cos(sk); FO.tempo = 0;
      I.rad = false; RAD.setzeFaehrt(false); ich.wurzel.rotation.z = 0;
      kanuZurueck();
      I.x = sx; I.z = sz; I.kurs = sk; I.sitzt = null; I.pose = null; I.poseZeit = 0; I.tempo = 0; kamW = sk + Math.PI;
      if (dw && typeof dw.w === 'number') kamW = dw.w;
      meins.wurzel.visible = mitPferd; freund.wurzel.visible = mitFreundin && mitPferd; freundin.wurzel.visible = mitFreundin;
      if (!mitPferd) { M.setze(0, -400, 0); F.setze(4, -400, 0); }
      ich.wurzel.visible = true; ich.setzeOutfit(KERN.spieler().outfit); ich.setzeHelm(mitPferd || nacht);      // zu Fuß ohne Pferd: ohne Helm, wie auf dem Hof
      setzAuf(ich, meins); if (mitFreundin) setzAuf(freundin, freund);
      meins.setzeKopfTief(0); freund.setzeKopfTief(0);
      kamera.userData.sprung = true;
      KERN.betrete(API); API.ohneKnueppel = false;
      hinweisAlt = 0; setzeHinweis(null);            // auch einen Hinweis vom Hof wegnehmen
      schritt(0.001, zeit);
      if (opt.vomHof) {
        modus = 'ritt'; beginne(); kamera.userData.sprung = true; kameraVomHof(dw);
        // Gangart, Tempo und Fahrrad kommen vom Hof mit: Man reitet, läuft oder radelt einfach weiter
        if (wieHof && dw) {
          gang = dw.gang || gang;
          if (opt.reitet && modus === 'ritt') { M.tempo = dw.tempo || 0; M.eigen = M.tempo; }
          else if (dw.rad && !mitPferd) { aufsRad(true); I.tempo = dw.tempo || 0; }
          else I.tempo = dw.tempo || 0;
        }
        if (opt.gestuet) { I.x = dw.x; I.z = dw.z; I.kurs = dw.kurs; HENGSTHOF.mitWagen(opt.gestuet); }      // mit dem Pferdewagen gekommen (js/fahrt.js)
        return;
      }
      modus = 'karte';
      KERN.zeigeKarte('mitte', '<div class="klein">Ausritt zu zweit</div><h2>🌳 Ab ins Grüne!</h2><div class="details" style="text-align:left">' +
        'Du reitest <b>' + KERN.esc(mein.name) + '</b>, Lotte kommt auf <b>' + KERN.esc(ihr.name) + '</b> mit.' + (mitFohlen ? ' Dein Fohlen <b>' + KERN.esc(fo.name || '') + '</b> tobt frei nebenher!' : '') + '<br>' +
        '• <b>↑ ↓</b> schneller und langsamer (Schritt, Trab, Galopp), <b>← →</b> lenken. Auf dem iPad: Finger auflegen und ziehen.<br>' +
        '• Die Landschaft ist groß: See, Wälder mit Bergen, Felder, ein Bach, ein Dorf und eine Windmühle. Über zwölf Orten schwebt ein <b>goldener Stern</b>.<br>' +
        '• Unterwegs: <b>Tiere beobachten</b> (im Schritt kommst du näher), über <b>Baumstämme springen</b>, <b>Slalom</b>, <b>Ringstechen</b> und <b>Wettreiten</b> mit Lotte.<br>' +
        '• Wenn du anhältst, kannst du <b>absteigen</b> (Knopf rechts unten): dein Pferd <b>führen</b> oder grasen lassen, picknicken, angeln, Pilze sammeln, im Dorf ein Eis kaufen. Zu Fuß kannst du auch das <b>Pferd wechseln</b>.<br>' +
        '• Oben rechts ist der <b>Radar</b>: Das 🏡 zeigt immer, wo es nach Hause geht. Tippst du darauf, geht die <b>🗺️ Landkarte</b> auf (auch mit Taste K).<br>' +
        '• Zieht ein <b>⛈️ Gewitter</b> auf, heißt es: schnell nach Hause und die Pferde in den Stall!</div>',
        [{ text: 'Losreiten', aktion: beginne }, { text: REITEN.heimText(opt), klasse: 'zweit', aktion: function () { var o2 = opt; raeumeAuf(); REITEN.heim(o2, null); } }]);
    },
    // vom Hof aus schon einmal bauen, damit der erste Schritt über den Hofrand nicht stockt
    vorbauen: function () { if (!gebaut && !baut) baue(); }, gebauteSzene: function () { return gebaut ? szene : null; },
    alsGast: alsGast, gastSchritt: gastSchritt, leben: function () { return leben; },
    // zu Fuß ist es dieselbe Kamera wie auf dem Hof: zwei Finger, rechte Maustaste, Mausrad
    zeiger: function (typ, e) { if (HENGSTHOF.pflegt()) PFLEGE.zeiger(typ, e); else if (MARKTSTAND.offen() && typ !== 'ende') return; else if (modus === 'fuss' || wieHof || typ === 'ende') WELTEN.hof.kamZeiger(typ, e, API); },
    rad: function (delta) { if (modus === 'fuss' || wieHof) { var HK = WELTEN.hof.kam(); HK.zd *= delta > 0 ? 1.12 : 0.89; WELTEN.hof.kamGrenzen(); } },
    schritt: schritt, mitNacht: false, musik: function () { return FESTE.eigeneMusik() ? null : 'ausritt'; }, uhr: function () { return HENGSTHOF.uhr(); },
    aktion: function () { if ((modus === 'ritt' || modus === 'fuss') && aktuell) aktuell.tun(); }, tipp: function (e) { if (MARKTSTAND.offen() && modus === 'fuss') MARKTSTAND.tipp(e); },
    zurueck: function () { if (modus === 'fuss' && (HENGSTHOF.beende() || (MARKTSTAND.offen() && (MARKTSTAND.abbruch(), true)) || STADT.beende())) return; if ((modus === 'ritt' || modus === 'fuss') && dauer > 5) nachHause(); else { var o = opt; raeumeAuf(); REITEN.heim(o, null); } },
    verlaesst: function () { raeumeAuf(); },
    landkarte: zeigeLandkarte, tasteGedrueckt: function (code) {
      if (code === 'KeyK') zeigeLandkarte();
      else if (modus === 'fuss' || wieHof) { var HK = WELTEN.hof.kam(); if (code === 'KeyQ') HK.zw += Math.PI / 8; else if (code === 'KeyR') HK.zw -= Math.PI / 8; }
    }, sturm: function (sek) { sturmIn = sek; return sturmLauf; },
    fernbild: fernbild,
    // für die Autofahrt (js/fahrt.js): Straße und Boden im Ausrittquadrat, die gemalte Landkarte
    strasse: function () { daten(); return strasse; }, boden: function (x, z) { daten(); return boden(x, z); },
    karte: function () { daten(); return { bild: maleKarte(), x0: KMITTE[0] - KHALB, z0: KMITTE[1] - KHALB, spann: KHALB * 2 }; },
    zustand: function () { return { kanu: kanu, M: M, F: F, I: I, B: B, FO: FO, aktuell: aktuell, zweit: zweitListe, getan: getan, steg: STEG, gefunden: gefunden, gesehen: gesehen, modus: modus, orte: ORTE, aepfel: aepfel, linien: linien, boden: boden, hoehe: hoehe, herden: herden, traktoren: traktoren, tore: tore, ringe: ringe, staemme: staemme, rennen: rennen, fuehrt: fuehrt, mein: mein, ihr: ihr, stuecke: stuecke, fallBaum: fallBaum, huette: { lokal: huLokal, welt: huWelt, drin: function () { return huetteDrin; }, teile: huette }, setze: function (m) { for (var k in m) { if (k === 'rennPause') rennPause = m[k]; if (k === 'kamW') kamW = m[k]; } } }; },
    steigeAb: steigeAb, steigeAuf: steigeAuf, fuehre: fuehre, tausche: tausche
  };
  return API;
})();
