// ============================================================
//  HAEUSER  -  Bauernhaus und Gästehaus „Sonnenschein“
//
//  Östlich vom Hofplatz stehen zwei Häuser, jedes mit zwei Stockwerken:
//  - das Bauernhaus, in dem Lottes Familie wohnt. Unten die gute Stube
//    mit Kachelofen und die Wohnküche mit dem langen Tisch, oben das
//    Schlafzimmer der Eltern, Lottes Zimmer, das Bad und eine Leseecke.
//    Durch die Luke in der Küche geht es in den Vorratskeller (js/keller.js).
//  - das Gästehaus „Sonnenschein“ für die Ferienkinder. Unten die drei
//    Stockbetten, Kaminofen und Spieltisch, oben der Kuschelboden unter
//    dem Dach mit Matratzenlager, Deckenhöhle und Fernrohr.
//  Dazwischen liegt ein Hof mit einem langen Tisch für Abendbrot und
//  Frühstück, eine Wäscheleine und der Gemüsegarten (js/garten.js).
//
//  Von außen sieht man fertige 3D-Modelle (Meshy). Geht man hinein,
//  verschwindet das Modell, und man schaut wie in ein Puppenhaus: Die
//  Wand vorn ist niedrig, die anderen sind hoch und tragen Fenster und
//  Bilder. Über die Treppe wechselt man das Stockwerk – gezeigt wird
//  immer nur das, in dem man gerade ist (Figuren stehen auf dem Hof
//  immer auf Höhe 0, deshalb liegen beide Stockwerke an derselben Stelle).
//  Die Einrichtung ist aus einfachen Formen gebaut und je Stockwerk zu
//  vier Formen zusammengeklebt (STUBEN.Sammler), Teppiche und Bilder
//  kommen aus einem einzigen gemalten Bilderbogen.
//
//  Was die Ferienkinder hier tun, steht in js/ferienkinder.js.
//  Wird von hof.js eingebunden (baue, sicht, imHaus, schritt, aktionen).
// ============================================================
var HAEUSER = (function () {
  'use strict';
  var d = STAND.daten, C = null;

  // ---------- Zum Einstellen ----------
  // Die beiden Häuser (Hof-Meter). tuer = wo die Tür in der Wand ist (x), seite = an welcher Wand (z0 oder z1).
  // Die Maße innen (Wände, Tür) sind am Modell nachgemessen. Beide Modelle sind TIEF Meter in den Boden gesenkt: So liegen der Boden vom Haus
  // und die Veranda auf Höhe der Wiese, und niemand versinkt in einer Treppe (Figuren laufen auf dem Hof immer auf Höhe 0).
  var TIEF = 0.6;
  var BAUER = { id: 'bauer', name: 'Bauernhaus', x0: 37, x1: 51, z0: -26, z1: -17.85, tuer: 43.2, seite: 'z1', hoehe: 9.7, modell: [44, -21.45, 14.6, 9.6] };
  var GAST = { id: 'gast', name: 'Gästehaus „Sonnenschein“', x0: 38.4, x1: 49.6, z0: -1.7, z1: 3.7, tuer: 43.9, seite: 'z0', hoehe: 6.2, veranda: -3.2, treppe: 43.05 };
  var ABENDBROT = 18.5, ABEND_ENDE = 19.4;          // Abendbrot (Uhrzeit)
  var FRUEHSTUECK = 8.0, FRUEH_ENDE = 8.6;          // Frühstück der Ferienkinder
  var GESCHICHTE_AB = 19.75, GESCHICHTE_BIS = 21.0; // Gute-Nacht-Geschichte im Gästehaus

  // Tische: [Mitte x, Mitte z], die Plätze: [x, z, Blick x, Blick z]
  var HOFTISCH = [44, -11];
  var KUECHENTISCH = [47.2, -21.1];
  function plaetze(T) {
    return [[T[0] - 0.9, T[1] - 0.8, T[0] - 0.9, T[1]], [T[0], T[1] + 0.8, T[0], T[1]], [T[0] + 0.9, T[1] - 0.8, T[0] + 0.9, T[1]],
      [T[0] - 0.9, T[1] + 0.8, T[0] - 0.9, T[1]], [T[0] + 0.9, T[1] + 0.8, T[0] + 0.9, T[1]], [T[0], T[1] - 0.8, T[0], T[1]]];
  }
  // Gästehaus: die drei Stockbetten (Mitte x, z), daneben steht das Gepäck
  var BETTEN = [[39.4, 2.65], [41.6, 2.65], [47.1, 2.65]];
  var GEPAECK = [[39.4, 1.25], [41.6, 1.25], [47.1, 1.25]];
  var SPIELTISCH = [46.3, -0.15];
  var SPIELPLAETZE = [[45.35, -0.15, 46.3, -0.15], [47.25, -0.15, 46.3, -0.15], [46.3, 0.75, 46.3, -0.15]];
  // Wege hinein und hinaus (erst zur Tür, dann ins Haus)
  var GAST_TUER_AUSSEN = [GAST.treppe, GAST.veranda - 0.9], GAST_VERANDA = [GAST.tuer - 0.3, GAST.z0 - 0.7], GAST_TUER_INNEN = [GAST.tuer, GAST.z0 + 0.8];
  var BAUER_TUER_AUSSEN = [BAUER.tuer, BAUER.z1 + 1.0], BAUER_TUER_INNEN = [BAUER.tuer, BAUER.z1 - 0.9];

  // ---------- Kleine Helfer ----------
  function drin(H, x, z, rand) { rand = rand || 0; return x > H.x0 - rand && x < H.x1 + rand && z > H.z0 - rand && z < H.z1 + rand; }
  function imHaus(x, z) { return drin(BAUER, x, z, 0.1) ? 'bauer' : drin(GAST, x, z, 0.1) ? 'gast' : null; }
  // Wer in einem Haus ist und hinaus will, geht erst zur Tür (sonst liefe er durch die Wand)
  function rausWeg(x, z) {
    if (drin(BAUER, x, z, 0.2)) return [['punkt', BAUER_TUER_INNEN[0], BAUER_TUER_INNEN[1]], ['punkt', BAUER_TUER_AUSSEN[0], BAUER_TUER_AUSSEN[1]]];
    if (drin(GAST, x, z, 0.2)) return [['punkt', GAST_TUER_INNEN[0], GAST_TUER_INNEN[1]], ['punkt', GAST_VERANDA[0], GAST_VERANDA[1]], ['punkt', GAST_TUER_AUSSEN[0], GAST_TUER_AUSSEN[1]]];
    return [];
  }
  // … und wer hinein will, geht erst zur Tür und dann hinein
  function reinWeg(haus) {
    return haus === 'bauer' ? [['punkt', BAUER_TUER_AUSSEN[0], BAUER_TUER_AUSSEN[1]], ['punkt', BAUER_TUER_INNEN[0], BAUER_TUER_INNEN[1]]]
      : [['punkt', GAST_TUER_AUSSEN[0], GAST_TUER_AUSSEN[1]], ['punkt', GAST_VERANDA[0], GAST_VERANDA[1]], ['punkt', GAST_TUER_INNEN[0], GAST_TUER_INNEN[1]]];
  }
  // Wo gegessen wird: bei Sonne draußen am Hoftisch, bei Regen in der Wohnküche
  function essOrt() { return WETTER.regnet() || PARTY.morgen() ? 'kueche' : 'hof'; }
  function essPlaetze() { return plaetze(essOrt() === 'kueche' ? KUECHENTISCH : HOFTISCH); }
  function essenszeit() { var h = d.stunde; return (h >= ABENDBROT && h < ABEND_ENDE) ? 'abend' : (h >= FRUEHSTUECK && h < FRUEH_ENDE) ? 'frueh' : null; }

  // ---------- Bauen ----------
  // Jedes Haus hat zwei Stockwerke. Man sieht immer nur das, in dem man gerade ist – wie in einem Puppenhaus ohne Dach.
  // Die Wand vorn (im Süden) ist niedrig, damit man hineinschauen kann, die anderen Wände sind hoch und tragen Fenster und Bilder.
  var teile = {};       // je Haus: { huelle, stock: [unten, oben], fenster: [Glas unten, Glas oben] }
  var namen = [], lampe = null;
  var hind = { bauer: [[], [], []], gast: [[], []] }, ziel = null;      // was im Weg steht, je Haus und Stockwerk
  var WAND_TIEF = 1.1, WAND_OBEN = 2.5;
  var HOLZ = 0x9a6b3f, HOLZ_D = 0x6b4426, HOLZ_H = 0xd2aa72, WEISS = 0xf3ece0, EISEN = 0x3a3a3a, GRUEN = 0x4f9a3f;
  var BUNT = [0xe84393, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22, 0xc0392b, 0x16a085];
  // Die Treppen: [links, vorn, rechts, hinten] = wo sie steht, unten = dort drückt man „nach oben“, oben = dort kommt man an
  var TREPPE = {
    bauer: { r: [37.2, -25.8, 38.4, -22.2], unten: [37.8, -21.6], oben: [39.0, -25.1],
      luke: [45.35, -18.95, 47.55, -18.07], keller: { oben: [44.85, -18.95], unten: [48.1, -18.75] } },      // luke = die Öffnung im Küchenboden, darunter die Kellertreppe; keller = wo man oben und unten steht
    gast: { r: [48.5, -1.5, 49.4, 0.7], unten: [48.95, 1.25], oben: [47.9, -0.9] }
  };

  function kasten(S, x0, z0, x1, z1, h, farbe, y) { S.K(Math.abs(x1 - x0), h, Math.abs(z1 - z0), farbe, (x0 + x1) / 2, (y || 0) + h / 2, (z0 + z1) / 2); }
  // Etwas steht im Weg. Während ein Stockwerk gebaut wird (ziel), gilt es nur dort – sonst immer.
  function hindernis(x0, z0, x1, z1) { (ziel || C.waende).push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); }
  function block(x, z, b, t) { hindernis(x - b / 2, z - t / 2, x + b / 2, z + t / 2); }
  function holzMat() { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); }

  // ----- Der Bilderbogen: ein einziges gemaltes Bild mit 16 Feldern (Teppiche, Tischdecke, Fliesen, Bilder für die Wand) -----
  // So brauchen alle Teppiche und Bilder eines Stockwerks zusammen nur einen Zeichenaufruf.
  var bogenBild = null;
  function malePferd(g, x, y, s, farbe, maehne) {
    g.fillStyle = farbe; g.strokeStyle = farbe; g.lineCap = 'round';
    g.lineWidth = 9 * s; [[-38, 8], [-24, -6], [26, 6], [40, -8]].forEach(function (b) { g.beginPath(); g.moveTo(x + b[0] * s, y + 10 * s); g.lineTo(x + (b[0] + b[1]) * s, y + 62 * s); g.stroke(); });
    g.beginPath(); g.ellipse(x, y, 56 * s, 27 * s, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x + 30 * s, y - 20 * s); g.lineTo(x + 62 * s, y - 68 * s); g.lineTo(x + 82 * s, y - 56 * s); g.lineTo(x + 56 * s, y + 6 * s); g.fill();
    g.beginPath(); g.ellipse(x + 84 * s, y - 60 * s, 24 * s, 12 * s, 0.5, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x + 62 * s, y - 70 * s); g.lineTo(x + 60 * s, y - 88 * s); g.lineTo(x + 72 * s, y - 72 * s); g.fill();
    g.strokeStyle = maehne; g.lineWidth = 10 * s;
    g.beginPath(); g.moveTo(x + 58 * s, y - 66 * s); g.lineTo(x + 30 * s, y - 20 * s); g.stroke();
    g.beginPath(); g.moveTo(x - 54 * s, y - 8 * s); g.quadraticCurveTo(x - 84 * s, y, x - 76 * s, y + 44 * s); g.stroke();
  }
  var FELDER = [
    function (g) {     // 0: roter Teppich mit Muster
      g.fillStyle = '#a8322a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#f0d9a0'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 228);
      g.fillStyle = '#7c1f24'; g.fillRect(30, 30, 196, 196);
      function raute(x, y, r, f) { g.fillStyle = f; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); }
      raute(128, 128, 70, '#f0d9a0'); raute(128, 128, 48, '#2f5d7c'); raute(128, 128, 22, '#e9c46a');
      [[58, 58], [198, 58], [58, 198], [198, 198]].forEach(function (p) { raute(p[0], p[1], 20, '#e9c46a'); raute(p[0], p[1], 9, '#2f5d7c'); });
    },
    function (g) {     // 1: bunter Flickenteppich in Streifen
      ['#e9c46a', '#e76f51', '#f1e3c0', '#2a9d8f', '#f4a261', '#8ab17d', '#e76f51', '#f1e3c0'].forEach(function (f, i) { g.fillStyle = f; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, i * 32, 256, 3); });
    },
    function (g) {     // 2: runder Sonnen-Teppich
      g.fillStyle = '#f6a93b'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
      g.strokeStyle = '#ffe08a'; g.lineWidth = 12; for (var i = 0; i < 12; i++) { var w = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.cos(w) * 70, 128 + Math.sin(w) * 70); g.lineTo(128 + Math.cos(w) * 114, 128 + Math.sin(w) * 114); g.stroke(); }
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.fill();
    },
    function (g) {     // 3: rot-weiß karierte Tischdecke
      g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(208,58,42,0.55)';
      for (var i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 32, 256); g.fillRect(0, i * 64, 256, 32); }
    },
    function (g) {     // 4: blau-weiße Fliesen
      for (var i = 0; i < 16; i++) { g.fillStyle = (i + (i >> 2)) % 2 ? '#9cc7e6' : '#ffffff'; g.fillRect((i % 4) * 64, (i >> 2) * 64, 64, 64); }
      g.strokeStyle = '#c9d3da'; g.lineWidth = 3; for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    },
    function (g) {     // 5: Bild: Pferd auf der Wiese
      var h = g.createLinearGradient(0, 0, 0, 170); h.addColorStop(0, '#8fc9f2'); h.addColorStop(1, '#e6f4fb'); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(60, 50, 18, 0, 7); g.arc(84, 46, 24, 0, 7); g.arc(108, 52, 16, 0, 7); g.fill();
      g.fillStyle = '#7cc35a'; g.fillRect(0, 170, 256, 86); malePferd(g, 118, 150, 1.0, '#8a5a33', '#3a2414');
    },
    function (g) {     // 6: Bild: Berge mit See
      var h = g.createLinearGradient(0, 0, 0, 180); h.addColorStop(0, '#f7c98b'); h.addColorStop(1, '#fbe9c9'); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(196, 60, 24, 0, 7); g.fill();
      [[70, 60, '#7d8ea3'], [160, 84, '#5f7389']].forEach(function (b) { g.fillStyle = b[2]; g.beginPath(); g.moveTo(b[0] - 100, 190); g.lineTo(b[0], b[1]); g.lineTo(b[0] + 100, 190); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(b[0] - 20, b[1] + 26); g.lineTo(b[0], b[1]); g.lineTo(b[0] + 20, b[1] + 26); g.fill(); });
      g.fillStyle = '#4f8a3f'; g.fillRect(0, 186, 256, 70); g.fillStyle = '#6fb3d9'; g.beginPath(); g.ellipse(128, 222, 86, 18, 0, 0, 7); g.fill();
    },
    function (g) {     // 7: Kinderzeichnung mit Wachsmalstiften
      g.fillStyle = '#fffdf2'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.lineWidth = 7;
      g.strokeStyle = '#f1c40f'; g.beginPath(); g.arc(200, 52, 22, 0, 7); g.stroke(); for (var i = 0; i < 8; i++) { g.beginPath(); g.moveTo(200 + Math.cos(i * 0.785) * 30, 52 + Math.sin(i * 0.785) * 30); g.lineTo(200 + Math.cos(i * 0.785) * 42, 52 + Math.sin(i * 0.785) * 42); g.stroke(); }
      g.strokeStyle = '#c0392b'; g.strokeRect(28, 120, 80, 76); g.beginPath(); g.moveTo(20, 122); g.lineTo(68, 76); g.lineTo(116, 122); g.stroke();
      g.strokeStyle = '#27ae60'; g.beginPath(); g.moveTo(8, 204); g.lineTo(248, 204); g.stroke();
      malePferd(g, 176, 150, 0.55, '#8a5a33', '#e84393');
    },
    function (g) {     // 8: Bild: Blumenstrauß
      g.fillStyle = '#f6efe0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#5d8fc9'; g.beginPath(); g.moveTo(96, 170); g.lineTo(160, 170); g.lineTo(150, 236); g.lineTo(106, 236); g.fill();
      g.strokeStyle = '#3f9a46'; g.lineWidth = 5; [[70, 70], [110, 48], [150, 56], [186, 84], [128, 96]].forEach(function (b, i) {
        g.beginPath(); g.moveTo(128, 172); g.lineTo(b[0], b[1]); g.stroke();
        g.fillStyle = ['#e84393', '#f1c40f', '#e67e22', '#c0392b', '#ffffff'][i]; for (var k = 0; k < 6; k++) { g.beginPath(); g.arc(b[0] + Math.cos(k * 1.05) * 15, b[1] + Math.sin(k * 1.05) * 15, 11, 0, 7); g.fill(); }
        g.fillStyle = '#7a4a2a'; g.beginPath(); g.arc(b[0], b[1], 9, 0, 7); g.fill();
      });
    },
    function (g) {     // 9: Sternenkarte
      g.fillStyle = '#1b2a4a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff';
      for (var i = 0; i < 60; i++) { g.beginPath(); g.arc((i * 97 + 31) % 256, (i * 57 + 13) % 256, 1 + (i % 3) * 0.8, 0, 7); g.fill(); }
      var wagen = [[40, 150], [74, 136], [106, 140], [136, 156], [140, 192], [190, 198], [196, 160]];
      g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.beginPath(); wagen.forEach(function (p, k) { if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.lineTo(136, 156); g.stroke();
      g.fillStyle = '#ffe08a'; wagen.forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); });
      g.beginPath(); g.arc(204, 52, 26, 0, 7); g.fill(); g.fillStyle = '#1b2a4a'; g.beginPath(); g.arc(216, 46, 24, 0, 7); g.fill();
    },
    function (g) {     // 10: Flickendecke
      var f = ['#e9a6a6', '#f3d6a0', '#a9c9a4', '#9fc3de', '#f1c0d9', '#fff3c4', '#c9b3e0', '#f4a261'];
      for (var i = 0; i < 16; i++) { g.fillStyle = f[(i * 5 + (i >> 2) * 3) % 8]; g.fillRect((i % 4) * 64, (i >> 2) * 64, 64, 64); if (i % 3 === 0) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc((i % 4) * 64 + 32, (i >> 2) * 64 + 32, 14, 0, 7); g.fill(); } }
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.setLineDash([6, 5]); for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } g.setLineDash([]);
    },
    function (g) {     // 11: runder Teppich in bunten Ringen
      ['#2a9d8f', '#f1e3c0', '#e76f51', '#e9c46a', '#8ab17d', '#f1e3c0', '#e76f51'].forEach(function (f, i) { g.fillStyle = f; g.beginPath(); g.arc(128, 128, 126 - i * 18, 0, 7); g.fill(); });
    },
    function (g) {     // 12: Spielbrett
      g.fillStyle = '#f5e6b8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#7a4a2a'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 244);
      for (var i = 0; i < 24; i++) { var w = i * Math.PI / 12; g.fillStyle = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60'][i % 4]; g.beginPath(); g.arc(128 + Math.cos(w) * 94, 128 + Math.sin(w) * 94, 10, 0, 7); g.fill(); }
      g.fillStyle = '#e67e22'; g.beginPath(); for (i = 0; i < 10; i++) { var r = i % 2 ? 18 : 42, v = i * Math.PI / 5; g.lineTo(128 + Math.sin(v) * r, 128 - Math.cos(v) * r); } g.fill();
    },
    function (g) {     // 13: Wanduhr
      g.fillStyle = '#6b4426'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 106, 0, 7); g.fill();
      g.strokeStyle = '#3a2a1c'; g.lineWidth = 8; for (var i = 0; i < 12; i++) { var w = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.cos(w) * 84, 128 + Math.sin(w) * 84); g.lineTo(128 + Math.cos(w) * 98, 128 + Math.sin(w) * 98); g.stroke(); }
      g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(84, 92); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(186, 84); g.stroke();
    },
    function (g) {     // 14: Fußmatte
      g.fillStyle = '#8a5a33'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(0,0,0,0.14)'; for (var i = 0; i < 16; i++) g.fillRect(0, i * 16, 256, 6);
      g.strokeStyle = '#f1e3c0'; g.lineWidth = 8; g.strokeRect(12, 12, 232, 232);
      g.fillStyle = '#f1e3c0'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Moin!', 128, 132);
    },
    function (g) {     // 15: Pferde-Poster im Abendrot
      var h = g.createLinearGradient(0, 0, 0, 256); h.addColorStop(0, '#5b3f8c'); h.addColorStop(0.6, '#f08a5d'); h.addColorStop(1, '#f9d56e'); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(64, 150, 34, 0, 7); g.fill();
      g.fillStyle = '#2a1a33'; g.fillRect(0, 214, 256, 42); malePferd(g, 132, 160, 0.95, '#2a1a33', '#2a1a33');
    }
  ];
  function holeBogen() {
    if (!bogenBild) bogenBild = STUBEN.bild(1024, 1024, function (g) {
      FELDER.forEach(function (male, i) { g.save(); g.translate((i % 4) * 256, (i >> 2) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); male(g); g.restore(); });
    });
    return bogenBild;
  }
  // Sammelt flache Vierecke, die ein Feld aus dem Bilderbogen zeigen
  function Bogen() {
    var pos = [], nor = [], uv = [], bx = 0, bz = 0, bc = 1, bs = 0, B = {}, E = 0.004;
    B.ort = function (x, z, dreh) { bx = x; bz = z; bc = Math.cos(dreh || 0); bs = Math.sin(dreh || 0); return B; };
    function viereck(k, ecken, n) {        // ecken: oben links, oben rechts, unten rechts, unten links
      var u0 = (k % 4) / 4 + E, u1 = (k % 4 + 1) / 4 - E, v1 = 1 - (k >> 2) / 4 - E, v0 = 1 - ((k >> 2) + 1) / 4 + E;
      [[0, u0, v1], [3, u0, v0], [2, u1, v0], [0, u0, v1], [2, u1, v0], [1, u1, v1]].forEach(function (e) {
        var p = ecken[e[0]];
        pos.push(bx + p[0] * bc + p[2] * bs, p[1], bz - p[0] * bs + p[2] * bc); nor.push(n[0] * bc + n[2] * bs, n[1], -n[0] * bs + n[2] * bc); uv.push(e[1], e[2]);
      });
    }
    // liegt flach (Teppich, Decke): Mitte x, z, Breite, Tiefe, Höhe y
    B.flach = function (k, x, z, b, t, y, dreh) {
      var c = Math.cos(dreh || 0), s = Math.sin(dreh || 0);
      function q(lx, lz) { return [x + lx * c + lz * s, y, z - lx * s + lz * c]; }
      viereck(k, [q(-b / 2, -t / 2), q(b / 2, -t / 2), q(b / 2, t / 2), q(-b / 2, t / 2)], [0, 1, 0]); return B;
    };
    // hängt an der Wand: Mitte x, y, z, Breite, Höhe; dreh = wohin das Bild schaut (0 = nach Süden)
    B.wand = function (k, x, y, z, b, h, dreh) {
      var c = Math.cos(dreh || 0), s = Math.sin(dreh || 0);
      function q(lx, ly) { return [x + lx * c, y + ly, z - lx * s]; }
      viereck(k, [q(-b / 2, h / 2), q(b / 2, h / 2), q(b / 2, -h / 2), q(-b / 2, -h / 2)], [s, 0, c]); return B;
    };
    B.fertig = function (eltern) {
      if (!pos.length) return null;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: holeBogen(), roughness: 0.95, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      m.receiveShadow = true; eltern.add(m); return m;
    };
    return B;
  }

  // ----- Ein Raum im Bau: S = alles aus Holz und Stoff, L = was leuchtet (Lampen, Feuer), F = Fensterglas, A = Bilderbogen -----
  function Raum(gruppe) {
    var R = { g: gruppe, S: new STUBEN.Sammler(), L: new STUBEN.Sammler(), F: new STUBEN.Sammler(), A: new Bogen() };
    // ab jetzt an dieser Stelle bauen (vorn ist +z), danach wieder überall
    R.an = function (x, z, dreh, tu) { [R.S, R.L, R.F, R.A].forEach(function (s) { s.ort(x, z, dreh); }); tu(R.S, R.L, R.F, R.A); [R.S, R.L, R.F, R.A].forEach(function (s) { s.ort(0, 0, 0); }); };
    R.fertig = function () {
      gruppe.add(R.S.fertig(new THREE.Group(), holzMat()));
      var l = R.L.fertig(gruppe, new THREE.MeshBasicMaterial({ vertexColors: true })); l.castShadow = false; l.receiveShadow = false;
      var glas = new THREE.MeshBasicMaterial({ vertexColors: true }), f = R.F.fertig(gruppe, glas); f.castShadow = false; f.receiveShadow = false;
      R.A.fertig(gruppe);
      return glas;
    };
    [R.S, R.L, R.F, R.A].forEach(function (s) { s.ort(0, 0, 0); });
    return R;
  }
  function boden(H, eltern, hell, dunkel) {
    var tex = STUBEN.dielen(hell, dunkel); tex.repeat.set((H.x1 - H.x0) / 3, (H.z1 - H.z0) / 3);
    var n = new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0, H.z1 - H.z0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    n.rotation.x = -Math.PI / 2; n.position.set((H.x0 + H.x1) / 2, 0.04, (H.z0 + H.z1) / 2); n.receiveShadow = true; eltern.add(n);
  }
  // Die vier Außenwände von innen. o = { n, s, w, o: Höhen; tuer: mit Türlücke?; farbe, balken, sockel }
  function mauern(R, H, o) {
    var S = R.S, D = 0.2, t = o.tuer ? H.tuer : null;
    function stueck(x0, z0, x1, z1, h) { kasten(S, x0, z0, x1, z1, h, o.farbe); kasten(S, x0 - 0.03, z0 - 0.03, x1 + 0.03, z1 + 0.03, 0.1, o.balken, h); }
    [['z0', o.n, 1], ['z1', o.s, -1]].forEach(function (w) {
      var z = H[w[0]], h = w[1], zi = z + w[2] * D;
      if (t !== null && H.seite === w[0]) {
        stueck(H.x0 - D, z - D, t - 0.8, z + D, h); stueck(t + 0.8, z - D, H.x1 + D, z + D, h);
        if (h > 2.2) kasten(S, t - 0.8, z - D, t + 0.8, z + D, h - 2.05, o.farbe, 2.05);                       // Wand über der Tür
        [-1, 1].forEach(function (v) { kasten(S, t + v * 0.8 - 0.09, z - 0.25, t + v * 0.8 + 0.09, z + 0.25, Math.min(h, 2.05) + 0.06, o.balken); });   // Türrahmen
        if (h > 2.2) kasten(S, t - 0.89, z - 0.25, t + 0.89, z + 0.25, 0.14, o.balken, 2.02);
        if (h > 2 && o.sockel) { kasten(S, H.x0 + D, zi, t - 0.89, zi + w[2] * 0.04, 0.95, o.sockel); kasten(S, t + 0.89, zi, H.x1 - D, zi + w[2] * 0.04, 0.95, o.sockel); kasten(S, H.x0 + D, zi, t - 0.89, zi + w[2] * 0.07, 0.06, o.balken, 0.95); kasten(S, t + 0.89, zi, H.x1 - D, zi + w[2] * 0.07, 0.06, o.balken, 0.95); }
      } else {
        stueck(H.x0 - D, z - D, H.x1 + D, z + D, h);
        if (h > 2 && o.sockel) { kasten(S, H.x0 + D, zi, H.x1 - D, zi + w[2] * 0.04, 0.95, o.sockel); kasten(S, H.x0 + D, zi, H.x1 - D, zi + w[2] * 0.07, 0.06, o.balken, 0.95); }
      }
    });
    [['x0', o.w, 1], ['x1', o.o, -1]].forEach(function (w) {
      var x = H[w[0]], xi = x + w[2] * D;
      stueck(x - D, H.z0 + D, x + D, H.z1 - D, w[1]);
      if (w[1] > 2 && o.sockel) { kasten(S, xi, H.z0 + D, xi + w[2] * 0.04, H.z1 - D, 0.95, o.sockel); kasten(S, xi, H.z0 + D, xi + w[2] * 0.07, H.z1 - D, 0.06, o.balken, 0.95); }
    });
  }
  // Was immer im Weg steht: die vier Außenwände mit der Türlücke
  function sperre(H) {
    var t = H.tuer, zt = H[H.seite], zg = H.seite === 'z1' ? H.z0 : H.z1, D = 0.2;
    hindernis(H.x0 - D, zg - D, H.x1 + D, zg + D);
    hindernis(H.x0 - D, H.z0, H.x0 + D, H.z1); hindernis(H.x1 - D, H.z0, H.x1 + D, H.z1);
    hindernis(H.x0 - D, zt - D, t - 0.8, zt + D); hindernis(t + 0.8, zt - D, H.x1 + D, zt + D);
  }
  // Eine niedrige Zwischenwand von (x0, z0) bis (x1, z1), auf Wunsch mit einer Türlücke von a bis b (gemessen entlang der Wand)
  function zwischenwand(R, x0, z0, x1, z1, farbe, a, b) {
    var quer = Math.abs(x1 - x0) > Math.abs(z1 - z0), d = 0.08;
    function teil(p, q) {
      if (q - p < 0.05) return;
      var r = quer ? [p, z0 - d, q, z0 + d] : [x0 - d, p, x0 + d, q];
      kasten(R.S, r[0], r[1], r[2], r[3], 1.15, farbe); kasten(R.S, r[0] - 0.02, r[1] - 0.02, r[2] + 0.02, r[3] + 0.02, 0.07, HOLZ_D, 1.15); hindernis(r[0], r[1], r[2], r[3]);
    }
    var von = quer ? Math.min(x0, x1) : Math.min(z0, z1), bis = quer ? Math.max(x0, x1) : Math.max(z0, z1);
    if (a === undefined) teil(von, bis); else { teil(von, a); teil(b, bis); }
  }

  // ----- Möbel. Alle werden mit R.an(x, z, dreh, …) hingestellt: Mitte am Boden, vorn ist +z -----
  function dunkler(f, k) { var c = new THREE.Color(f); c.multiplyScalar(k || 0.75); return c.getHex(); }
  var M = {
    // Fenster in einer hohen Wand (die Wand ist hinten bei z = 0): Glas mit Himmel und Hügel, Rahmen, Fensterbrett, Vorhänge, Blumentopf
    fenster: function (R, x, z, dreh, stoff, topf) {
      R.an(x, z, dreh, function (S, L, F) {
        var y = 1.6, b = 1.2, h = 0.9;
        F.K(b, h, 0.02, 0xa9d8f5, 0, y, 0.02).K(b, h * 0.34, 0.024, 0x86c765, 0, y - h * 0.33, 0.022).Ku(0.3, 0x6fb352, -0.2, y - 0.4, 0.0, { sz: 0.1 });
        F.Ku(0.13, 0xffffff, 0.22, y + 0.2, 0.02, { sz: 0.12, sx: 1.6 }).Ku(0.1, 0xffffff, 0.38, y + 0.17, 0.02, { sz: 0.12 });
        S.K(b + 0.16, 0.08, 0.07, 0xffffff, 0, y + h / 2 + 0.03, 0.04).K(b + 0.16, 0.08, 0.07, 0xffffff, 0, y - h / 2 - 0.03, 0.04);
        S.K(0.08, h, 0.07, 0xffffff, -b / 2 - 0.04, y, 0.04).K(0.08, h, 0.07, 0xffffff, b / 2 + 0.04, y, 0.04).K(0.04, h, 0.05, 0xffffff, 0, y, 0.04).K(b, 0.04, 0.05, 0xffffff, 0, y + 0.1, 0.04);
        S.K(b + 0.4, 0.05, 0.24, HOLZ_H, 0, y - h / 2 - 0.09, 0.12);
        S.W(0.018, 0.018, b + 0.7, HOLZ_D, 0, y + h / 2 + 0.2, 0.1, { rz: Math.PI / 2 }, 6);
        [-1, 1].forEach(function (v) { for (var i = 0; i < 3; i++) S.K(0.11, h + 0.42, 0.05, i % 2 ? 0xfffaf0 : stoff, v * (b / 2 + 0.06 + i * 0.1), y + 0.02, 0.09 + (i % 2) * 0.025); });
        if (topf !== false) {
          S.W(0.09, 0.07, 0.14, 0xc56a3a, -0.34, y - h / 2 + 0.01, 0.13).Ku(0.11, GRUEN, -0.34, y - h / 2 + 0.14, 0.13);
          S.Ku(0.045, 0xe84393, -0.4, y - h / 2 + 0.23, 0.15).Ku(0.045, 0xf1c40f, -0.29, y - h / 2 + 0.24, 0.1).Ku(0.045, 0xffffff, -0.34, y - h / 2 + 0.26, 0.17);
        }
      });
    },
    // Bild mit Holzrahmen an der Wand: k = Feld im Bilderbogen
    bild: function (R, k, x, y, z, b, h, dreh, rahmen) {
      var s = Math.sin(dreh || 0), c = Math.cos(dreh || 0);
      R.S.K(b + 0.1, h + 0.1, 0.04, rahmen || HOLZ_D, x + s * 0.02, y, z + c * 0.02, { ry: dreh || 0 });
      R.A.wand(k, x + s * 0.05, y, z + c * 0.05, b, h, dreh);
    },
    sofa: function (R, x, z, dreh, b, farbe, kissen) {
      R.an(x, z, dreh, function (S) {
        var d = dunkler(farbe);
        S.K(b, 0.2, 0.85, d, 0, 0.14, 0).K(b - 0.36, 0.2, 0.62, farbe, 0, 0.34, 0.08).K(b, 0.6, 0.22, farbe, 0, 0.56, -0.32);
        [-1, 1].forEach(function (v) { S.K(0.2, 0.42, 0.85, farbe, v * (b / 2 - 0.1), 0.42, 0).W(0.11, 0.11, 0.85, farbe, v * (b / 2 - 0.1), 0.63, 0, { rx: Math.PI / 2 }, 10); S.K(0.07, 0.05, 0.07, HOLZ_D, v * (b / 2 - 0.1), 0.025, 0.36).K(0.07, 0.05, 0.07, HOLZ_D, v * (b / 2 - 0.1), 0.025, -0.36); });
        (kissen || []).forEach(function (f, i, a) { S.K(0.38, 0.38, 0.13, f, (a.length > 1 ? (i / (a.length - 1) - 0.5) : 0) * (b - 0.95), 0.62, -0.12, { rx: -0.32, rz: (i % 2 ? 1 : -1) * 0.12 }); });
      });
    },
    tisch: function (R, x, z, r, h, farbe) { R.an(x, z, 0, function (S) { S.W(r, r, 0.05, farbe, 0, h, 0, null, 18).W(0.06, 0.09, h, HOLZ_D, 0, h / 2, 0, null, 8).W(r * 0.55, r * 0.6, 0.04, HOLZ_D, 0, 0.02, 0, null, 12); }); },
    stuhl: function (R, x, z, dreh, farbe, kissen) {
      R.an(x, z, dreh, function (S) {
        S.K(0.42, 0.05, 0.42, farbe, 0, 0.45, 0).K(0.42, 0.08, 0.05, farbe, 0, 0.9, -0.19).K(0.42, 0.08, 0.05, farbe, 0, 0.68, -0.19);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (e) { S.K(0.05, e[1] < 0 ? 0.95 : 0.45, 0.05, dunkler(farbe), e[0] * 0.18, e[1] < 0 ? 0.475 : 0.225, e[1] * 0.18); });
        if (kissen) S.K(0.36, 0.05, 0.36, kissen, 0, 0.5, 0);
      });
    },
    stehlampe: function (R, x, z, schirm) { R.an(x, z, 0, function (S, L) { S.W(0.16, 0.18, 0.04, EISEN, 0, 0.02, 0, null, 12).W(0.02, 0.02, 1.5, EISEN, 0, 0.77, 0, null, 6); L.W(0.14, 0.25, 0.3, schirm || 0xffd9a0, 0, 1.62, 0, null, 12); }); },
    tischlampe: function (R, x, y, z, fuss) { R.an(x, z, 0, function (S, L) { S.W(0.05, 0.07, 0.16, fuss || 0x5d8fc9, 0, y + 0.08, 0, null, 8); L.W(0.07, 0.13, 0.15, 0xffe2a8, 0, y + 0.23, 0, null, 10); }); },
    kerze: function (R, x, y, z) { R.an(x, z, 0, function (S, L) { S.W(0.025, 0.025, 0.14, 0xfffaf0, 0, y + 0.07, 0, null, 6); L.Ku(0.03, 0xffc24a, 0, y + 0.17, 0, { sy: 1.6 }); }); },
    pflanze: function (R, x, z, h, topf) {
      R.an(x, z, 0, function (S) {
        S.W(0.18, 0.13, 0.3, topf || 0xc0623a, 0, 0.15, 0, null, 12).W(0.02, 0.03, h - 0.3, 0x6b8e3a, 0, 0.3 + (h - 0.3) / 2, 0, null, 5);
        for (var i = 0; i < 7; i++) S.Ku(0.17 + (i % 3) * 0.04, i % 2 ? 0x3f8a3f : 0x5aa84a, Math.cos(i * 2.2) * 0.17 * (i ? 1 : 0), h - 0.12 + ((i * 7) % 5) * 0.07 - (i ? 0.1 : 0), Math.sin(i * 2.2) * 0.17 * (i ? 1 : 0), { sy: 1.15 });
      });
    },
    // Regal voller Bücher (steht mit dem Rücken an der Wand)
    regal: function (R, x, z, dreh, b, h, farbe) {
      R.an(x, z, dreh, function (S) {
        var t = 0.34; S.K(b, h, 0.04, dunkler(farbe), 0, h / 2, -t / 2 + 0.02).K(0.05, h, t, farbe, -b / 2 + 0.025, h / 2, 0).K(0.05, h, t, farbe, b / 2 - 0.025, h / 2, 0).K(b + 0.06, 0.05, t + 0.04, farbe, 0, h, 0);
        for (var y = 0.06, r = 0; y < h - 0.3; y += 0.42, r++) {
          S.K(b, 0.04, t, farbe, 0, y, 0);
          for (var bx = -b / 2 + 0.1, i = 0; bx < b / 2 - 0.12; i++) {
            var d = 0.05 + ((i * 7 + r * 3) % 4) * 0.015, hh = 0.24 + ((i * 5 + r) % 4) * 0.03;
            if ((i + r * 2) % 9 === 8) { S.Ku(0.08, BUNT[(i + r) % 8], bx + 0.08, y + 0.1, 0.02); bx += 0.2; continue; }          // zwischendrin eine Kugel oder Dose
            S.K(d, hh, t * 0.68, BUNT[(i * 3 + r * 5) % 8], bx + d / 2, y + 0.02 + hh / 2, 0.02, { rz: (i + r) % 11 === 10 ? 0.2 : 0 }); bx += d + 0.012;
          }
        }
      });
    },
    kommode: function (R, x, z, dreh, b, h, farbe) {
      R.an(x, z, dreh, function (S) {
        S.K(b, h, 0.5, farbe, 0, h / 2, 0).K(b + 0.06, 0.05, 0.56, dunkler(farbe, 0.85), 0, h + 0.025, 0);
        for (var y = 0.14; y < h - 0.1; y += 0.27) { S.K(b - 0.1, 0.22, 0.02, dunkler(farbe, 1.08), 0, y + 0.06, 0.255); S.Ku(0.03, 0xd9b44a, -b / 4, y + 0.06, 0.28).Ku(0.03, 0xd9b44a, b / 4, y + 0.06, 0.28); }
      });
    },
    schrank: function (R, x, z, dreh, b, h, farbe) {
      R.an(x, z, dreh, function (S) {
        S.K(b, h, 0.6, farbe, 0, h / 2, 0).K(b + 0.1, 0.1, 0.68, dunkler(farbe, 0.8), 0, h + 0.05, 0).K(b + 0.04, 0.1, 0.64, dunkler(farbe, 0.8), 0, 0.05, 0);
        [-1, 1].forEach(function (v) { S.K(b / 2 - 0.08, h - 0.36, 0.02, dunkler(farbe, 1.1), v * b / 4, h / 2 + 0.02, 0.305); S.Ku(0.035, 0xd9b44a, v * 0.07, h / 2, 0.33); });
        S.nimm(new THREE.ConeGeometry(0.12, 0.02, 4), 0xe84393, 0, h / 2 + 0.35, 0.32, { rx: Math.PI / 2 });             // ein gemaltes Herz-Karo auf der Tür
      });
    },
    // Bett: Kopf ist hinten (−z). decke = Feld im Bilderbogen oder null (dann einfarbig)
    bett: function (R, x, z, dreh, b, l, holz, decke, farbe) {
      R.an(x, z, dreh, function (S, L, F, A) {
        S.K(b, 0.26, l, holz, 0, 0.2, 0).K(b - 0.08, 0.18, l - 0.08, 0xfffaf0, 0, 0.42, 0).K(b + 0.06, 0.95, 0.09, holz, 0, 0.5, -l / 2).K(b + 0.06, 0.5, 0.08, holz, 0, 0.3, l / 2);
        [-1, 1].forEach(function (v) { S.Ku(0.06, dunkler(holz), v * (b / 2), 1.0, -l / 2); });
        var n = b > 1.4 ? 2 : 1; for (var i = 0; i < n; i++) S.K(0.62, 0.13, 0.4, 0xffffff, n > 1 ? (i - 0.5) * 0.8 : 0, 0.57, -l / 2 + 0.32, { rx: 0.12 });
        S.K(b + 0.02, 0.1, l * 0.64, farbe, 0, 0.5, l * 0.16).K(b + 0.03, 0.05, 0.16, 0xffffff, 0, 0.555, -l * 0.15);
        if (decke !== null) A.flach(decke, 0, l * 0.18, b - 0.02, l * 0.56, 0.556);
      });
    },
    sitzsack: function (R, x, z, farbe) { R.S.Ku(0.42, farbe, x, 0.26, z, { sy: 0.68 }).Ku(0.26, dunkler(farbe, 1.12), x, 0.5, z - 0.12, { sy: 0.7 }); },
    truhe: function (R, x, z, dreh, farbe) { R.an(x, z, dreh, function (S) { S.K(0.9, 0.42, 0.5, farbe, 0, 0.21, 0).W(0.25, 0.25, 0.9, dunkler(farbe, 0.9), 0, 0.42, 0, { rz: Math.PI / 2, sx: 0.55 }, 12); [-0.3, 0.3].forEach(function (v) { S.K(0.06, 0.46, 0.53, EISEN, v, 0.23, 0); }); S.K(0.1, 0.1, 0.03, 0xd9b44a, 0, 0.36, 0.26); }); },
    korb: function (R, x, z, farbe) { R.an(x, z, 0, function (S) { S.W(0.26, 0.2, 0.26, 0xb98a55, 0, 0.13, 0, null, 12).R(0.25, 0.025, 0x8a5a33, 0, 0.27, 0, { rx: Math.PI / 2 }); for (var i = 0; i < 4; i++) S.Ku(0.1, farbe[i % farbe.length], Math.cos(i * 1.7) * 0.1, 0.3, Math.sin(i * 1.7) * 0.1); }); },
    teddy: function (R, x, y, z, dreh, f) { R.an(x, z, dreh, function (S) { S.Ku(0.12, f, 0, y + 0.12, 0).Ku(0.09, f, 0, y + 0.3, 0).Ku(0.035, f, -0.07, y + 0.38, 0).Ku(0.035, f, 0.07, y + 0.38, 0).Ku(0.04, 0xf3d9b0, 0, y + 0.28, 0.07).Ku(0.05, f, -0.12, y + 0.14, 0.05).Ku(0.05, f, 0.12, y + 0.14, 0.05).Ku(0.055, f, -0.07, y + 0.03, 0.1).Ku(0.055, f, 0.07, y + 0.03, 0.1); }); },
    // kleines Spielzeugpferd
    pferdchen: function (R, x, y, z, dreh, f, g) {
      g = g || 1; R.an(x, z, dreh, function (S) {
        S.K(0.3 * g, 0.14 * g, 0.11 * g, f, 0, y + 0.26 * g, 0).K(0.09 * g, 0.2 * g, 0.09 * g, f, 0.14 * g, y + 0.38 * g, 0, { rz: -0.5 }).K(0.15 * g, 0.08 * g, 0.08 * g, f, 0.22 * g, y + 0.47 * g, 0, { rz: -0.3 });
        [[-0.12, -0.035], [-0.12, 0.035], [0.11, -0.035], [0.11, 0.035]].forEach(function (b) { S.K(0.035 * g, 0.2 * g, 0.035 * g, f, b[0] * g, y + 0.1 * g, b[1] * g); });
        S.K(0.03 * g, 0.16 * g, 0.03 * g, 0x2b2b2b, -0.16 * g, y + 0.22 * g, 0, { rz: -0.4 }).K(0.03 * g, 0.2 * g, 0.03 * g, 0x2b2b2b, 0.1 * g, y + 0.4 * g, 0, { rz: -0.5 });
      });
    },
    // Lichterkette von (x0, z0) nach (x1, z1), hängt leicht durch
    lichter: function (R, x0, z0, x1, z1, y, zahl) {
      var lang = Math.hypot(x1 - x0, z1 - z0);
      R.an(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), function (S, L) {
        var alt = null;
        for (var i = 0; i < zahl; i++) {
          var t = i / (zahl - 1), p = [lang * t, y - Math.sin(t * Math.PI) * 0.16];
          if (alt) S.K(Math.hypot(p[0] - alt[0], p[1] - alt[1]) + 0.01, 0.012, 0.012, 0x2e2a26, (p[0] + alt[0]) / 2, (p[1] + alt[1]) / 2 + 0.05, 0, { rz: Math.atan2(p[1] - alt[1], p[0] - alt[0]) });
          L.Ku(0.045, [0xffd27a, 0xffb347, 0xfff1b8, 0xff9d6b][i % 4], p[0], p[1], 0, { sy: 1.25 }); alt = p;
        }
      });
    },
    wimpel: function (R, x0, z0, x1, z1, y, zahl) {
      var lang = Math.hypot(x1 - x0, z1 - z0);
      R.an(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), function (S) {
        var alt = null;
        for (var i = 0; i < zahl; i++) {
          var t = i / (zahl - 1), p = [lang * t, y - Math.sin(t * Math.PI) * 0.22];
          if (alt) S.K(Math.hypot(p[0] - alt[0], p[1] - alt[1]) + 0.01, 0.012, 0.012, 0xfffaf0, (p[0] + alt[0]) / 2, (p[1] + alt[1]) / 2, 0, { rz: Math.atan2(p[1] - alt[1], p[0] - alt[0]) });
          if (i && i < zahl - 1) S.nimm(new THREE.ConeGeometry(0.12, 0.26, 3), BUNT[i % 8], p[0], p[1] - 0.13, 0, { rx: Math.PI, sz: 0.15 });
          alt = p;
        }
      });
    },
    // Treppe: steht bei x, Fuß bei zFuss, steigt nach Norden bis zOben; gel = auf welcher Seite das Geländer ist (+1 = Osten, −1 = Westen)
    treppe: function (R, x, zFuss, zOben, breit, hoch, gel) {
      var S = R.S, n = 12, lauf = (zFuss - zOben) / n;
      for (var i = 0; i < n; i++) {
        var h = hoch * (i + 1) / n, z = zFuss - (i + 0.5) * lauf;
        S.K(breit, h, lauf, HOLZ, x, h / 2, z).K(breit + 0.04, 0.04, lauf + 0.03, HOLZ_H, x, h + 0.02, z);
        if (i % 3 === 0 || i === n - 1) S.K(0.07, 0.9, 0.07, HOLZ_D, x + gel * (breit / 2 + 0.02), h + 0.45, z);
      }
      var schraeg = Math.atan2(hoch, zFuss - zOben), lang = Math.hypot(hoch, zFuss - zOben);
      S.K(0.07, 0.07, lang, HOLZ_D, x + gel * (breit / 2 + 0.02), hoch / 2 + 0.95, (zFuss + zOben) / 2, { rx: schraeg });
      S.Ku(0.08, HOLZ_D, x + gel * (breit / 2 + 0.02), hoch / n + 0.95, zFuss - lauf / 2);
    },
    // Das Loch im Boden, in dem die Treppe von unten ankommt: dunkle Stufen und ein Geländer drum herum. offen = [zVon, zBis] dort steigt man aus
    treppenloch: function (R, r, seite, offen) {
      var S = R.S, n = 7, lauf = (r[3] - r[1]) / n;
      for (var i = 0; i < n; i++) S.K(r[2] - r[0], 0.03, lauf - 0.03, dunkler(HOLZ, 1 - i * 0.11), (r[0] + r[2]) / 2, 0.06, r[1] + (i + 0.5) * lauf);
      S.K(r[2] - r[0] + 0.1, 0.02, r[3] - r[1] + 0.06, 0x2a1c10, (r[0] + r[2]) / 2, 0.045, (r[1] + r[3]) / 2);
      var x = seite > 0 ? r[2] : r[0], von = offen[1], bis = r[3];
      for (var z = von; z <= bis + 0.01; z += (bis - von) / 4) S.K(0.07, 0.95, 0.07, HOLZ_D, x, 0.475, z);
      S.K(0.07, 0.07, bis - von + 0.07, HOLZ_D, x, 0.95, (von + bis) / 2).K(0.04, 0.04, bis - von, HOLZ, x, 0.5, (von + bis) / 2);
      S.K(r[2] - r[0], 0.07, 0.07, HOLZ_D, (r[0] + r[2]) / 2, 0.95, r[3]).K(r[2] - r[0], 0.04, 0.04, HOLZ, (r[0] + r[2]) / 2, 0.5, r[3]).K(0.07, 0.95, 0.07, HOLZ_D, seite > 0 ? r[0] + 0.04 : r[2] - 0.04, 0.475, r[3]);
      hindernis(r[0], r[1], r[2], r[3]);
    }
  };
  // Ein Tisch mit zwei Bänken (Mitte x, z; lang = Länge in x)
  function tischMitBaenken(S, x, z, lang, farbe, kissen) {
    S.K(lang, 0.07, 1.0, farbe, x, 0.76, z);
    [-1, 1].forEach(function (v) {
      S.K(0.1, 0.73, 0.1, HOLZ_D, x + v * (lang / 2 - 0.25), 0.37, z - 0.38).K(0.1, 0.73, 0.1, HOLZ_D, x + v * (lang / 2 - 0.25), 0.37, z + 0.38);
      S.K(lang, 0.06, 0.32, farbe, x, 0.45, z + v * 0.75);
      S.K(0.08, 0.42, 0.26, HOLZ_D, x - lang / 2 + 0.3, 0.21, z + v * 0.75).K(0.08, 0.42, 0.26, HOLZ_D, x + lang / 2 - 0.3, 0.21, z + v * 0.75);
      if (kissen) S.K(lang - 0.2, 0.04, 0.3, kissen, x, 0.5, z + v * 0.75);
    });
  }
  // ================= Das Bauernhaus =================
  function baueBauernhaus(szene) {
    var H = BAUER, T = { huelle: new THREE.Group(), stock: [new THREE.Group(), new THREE.Group(), new THREE.Group()], glas: [] };
    szene.add(T.huelle); T.stock.forEach(function (g) { g.visible = false; szene.add(g); });
    ziel = null; sperre(H);
    var CREME = 0xf3ead8, SALBEI = 0xa9c2a0, i;

    // ---------- unten: gute Stube (Westen) und Wohnküche (Osten) ----------
    ziel = hind.bauer[0];
    var R = Raum(T.stock[0]);
    mauern(R, H, { n: WAND_OBEN, s: WAND_TIEF, w: WAND_OBEN, o: WAND_OBEN, tuer: true, farbe: CREME, balken: HOLZ_D, sockel: SALBEI });
    boden(H, T.stock[0], '#b98a55', '#6b4426');
    zwischenwand(R, 43.1, -25.8, 43.1, -21.6, CREME);
    // Treppe nach oben an der Westwand, mit Bildern an der Wand
    M.treppe(R, 37.8, -22.2, -25.8, 1.1, 2.5, 1); block(37.8, -24.0, 1.2, 3.6);
    M.bild(R, 6, 37.2, 1.75, -22.9, 0.7, 0.55, Math.PI / 2); M.bild(R, 8, 37.2, 2.1, -24.1, 0.5, 0.5, Math.PI / 2);
    // gute Stube: Sofa unter dem Fenster, Teppich, runder Tisch, zwei Sessel, Stehlampe
    M.fenster(R, 40.0, -25.8, 0, 0xc0623a);
    M.sofa(R, 40.0, -25.3, 0, 1.9, 0x8e4a3a, [0xe9c46a, 0xf3ece0, 0x5d8fc9]); block(40.0, -25.35, 2.0, 0.95);
    R.A.flach(0, 40.0, -23.4, 2.8, 1.9, 0.055);
    M.tisch(R, 40.0, -23.5, 0.5, 0.42, HOLZ_H); block(40.0, -23.5, 0.8, 0.8);
    R.S.K(0.3, 0.03, 0.22, 0xc0392b, 39.85, 0.47, -23.45, { ry: 0.3 }).K(0.28, 0.03, 0.2, 0x2e86c1, 39.87, 0.5, -23.46, { ry: -0.2 }).W(0.05, 0.04, 0.09, 0xfffaf0, 40.2, 0.5, -23.6, null, 8);   // Bücher und eine Tasse
    M.sofa(R, 38.95, -23.3, Math.PI / 2, 0.95, 0x5f7f5a, [0xe9c46a]); block(38.95, -23.3, 0.8, 0.9);
    M.sofa(R, 42.3, -22.6, -Math.PI / 2 - 0.35, 0.95, 0x8e4a3a, [0xf3ece0]); block(42.3, -22.6, 0.8, 0.8);
    M.korb(R, 41.7, -21.9, [0xe84393, 0x5d8fc9, 0xf1c40f]);                                              // Korb mit Wolle
    M.stehlampe(R, 38.8, -24.45); block(38.8, -24.45, 0.3, 0.3);
    // Kachelofen mit Ofenbank, das Feuer glüht hinter der Ofentür
    R.an(41.9, -25.25, 0, function (S, L) {
      S.K(1.1, 1.75, 0.95, 0x3f7a5a, 0, 0.875, 0).K(1.22, 0.12, 1.05, 0xcfd6c9, 0, 1.81, 0).K(1.22, 0.14, 1.05, 0x2f5d45, 0, 0.07, 0).K(0.7, 0.5, 0.7, 0x3f7a5a, 0, 2.1, 0).K(0.8, 0.08, 0.8, 0xcfd6c9, 0, 2.38, 0);
      for (var y = 0.5; y < 1.7; y += 0.4) S.K(1.12, 0.03, 0.03, 0x5a9a78, 0, y, 0.475);
      [-0.28, 0, 0.28].forEach(function (v) { S.K(0.03, 1.5, 0.03, 0x5a9a78, v * 1.3, 0.95, 0.475); });
      S.K(0.44, 0.36, 0.04, EISEN, 0, 0.5, 0.48); L.K(0.32, 0.24, 0.05, 0xff8a2a, 0, 0.5, 0.485).K(0.18, 0.12, 0.055, 0xffd24a, 0, 0.46, 0.488);
      S.K(1.5, 0.08, 0.42, HOLZ_H, 0, 0.44, 0.72).K(0.08, 0.42, 0.38, HOLZ_D, -0.65, 0.21, 0.72).K(0.08, 0.42, 0.38, HOLZ_D, 0.65, 0.21, 0.72).K(0.6, 0.05, 0.36, 0xc0623a, 0.35, 0.5, 0.72);
    });
    block(41.9, -25.05, 1.6, 1.5);
    MODELLE3D.setze('katze', T.stock[0], { x: 41.55, y: 0.48, z: -24.53, dreh: 0.5, vordreh: -Math.PI / 2, hoehe: 0.34 });         // die Katze schläft auf der Ofenbank
    // an der Westwand: Standuhr und Bücherregal, in der Ecke eine große Pflanze
    R.an(37.48, -21.0, Math.PI / 2, function (S, L, F, A) { S.K(0.46, 1.95, 0.3, HOLZ_D, 0, 0.975, 0).K(0.54, 0.1, 0.36, HOLZ, 0, 2.0, 0).K(0.3, 0.7, 0.02, 0x2a1c10, 0, 0.75, 0.15); A.wand(13, 0, 1.58, 0.165, 0.34, 0.34, 0); L.Ku(0.06, 0xd9b44a, 0, 0.6, 0.17).K(0.015, 0.45, 0.01, 0xd9b44a, 0, 0.84, 0.165); });
    block(37.48, -21.0, 0.5, 0.5);
    M.regal(R, 37.4, -19.6, Math.PI / 2, 1.5, 1.9, HOLZ); block(37.42, -19.6, 0.5, 1.6);
    M.pflanze(R, 37.65, -18.45, 1.3); block(37.65, -18.45, 0.4, 0.4);
    // an der Tür: Fußmatte, Garderobenständer, Stiefel, Schirmständer
    R.A.flach(14, H.tuer, -18.62, 1.2, 0.7, 0.056);
    R.an(42.0, -18.75, 0, function (S) {
      S.W(0.22, 0.25, 0.05, HOLZ_D, 0, 0.025, 0, null, 12).W(0.03, 0.03, 1.8, HOLZ_D, 0, 0.9, 0, null, 6).Ku(0.05, HOLZ_D, 0, 1.82, 0);
      [0xc0392b, 0x2e86c1, 0xf1c40f].forEach(function (f, k) { var w = k * 2.1; S.K(0.3, 0.7, 0.14, f, Math.cos(w) * 0.14, 1.3, Math.sin(w) * 0.14, { ry: -w }); });
      S.W(0.18, 0.16, 0.05, 0xd9b96a, 0, 1.86, 0.02, null, 12).W(0.1, 0.11, 0.1, 0xd9b96a, 0, 1.92, 0.02, null, 10);                          // Strohhut obendrauf
    });
    block(42.0, -18.75, 0.5, 0.5);
    [0x2e5d2e, 0xc0392b, 0xf1c40f].forEach(function (f, k) { R.S.K(0.12, 0.34, 0.26, f, 41.0 + k * 0.42, 0.17, -18.5).K(0.12, 0.34, 0.26, f, 41.16 + k * 0.42, 0.17, -18.52); });   // Gummistiefel
    R.S.W(0.13, 0.11, 0.5, 0x5d8fc9, 44.2, 0.25, -18.45, null, 10).K(0.03, 0.8, 0.03, 0xc0392b, 44.17, 0.55, -18.45, { rz: 0.12 }).K(0.03, 0.75, 0.03, 0x2b2b2b, 44.25, 0.52, -18.42, { rx: 0.15 });
    // ----- Wohnküche -----
    R.A.flach(1, KUECHENTISCH[0], KUECHENTISCH[1], 4.0, 2.8, 0.055);
    M.schrank(R, 43.75, -25.45, 0, 0.9, 1.95, 0xe7d9b8); block(43.75, -25.45, 1.0, 0.7);                       // Vorratsschrank
    // Küchenzeile links: Unterschrank mit Spüle, darüber das Fenster
    kasten(R.S, 44.3, -25.75, 46.35, -25.1, 0.9, SALBEI); kasten(R.S, 44.28, -25.78, 46.37, -25.06, 0.05, 0xd8cfc0, 0.9);
    [44.8, 45.83].forEach(function (x) { R.S.K(0.9, 0.62, 0.02, 0xbcd3b3, x, 0.47, -25.09).Ku(0.03, 0xd9b44a, x, 0.6, -25.07); });
    R.S.K(0.62, 0.05, 0.42, 0xbfc5cc, 45.3, 0.94, -25.42).W(0.02, 0.02, 0.26, 0xbfc5cc, 45.3, 1.08, -25.66, null, 6).K(0.03, 0.03, 0.16, 0xbfc5cc, 45.3, 1.2, -25.6);
    R.S.W(0.05, 0.05, 0.16, 0x7cc35a, 45.85, 1.03, -25.5, null, 8).K(0.22, 0.2, 0.02, 0xf1c40f, 44.6, 1.05, -25.5, { rx: -0.3 });   // Spülmittel und Brettchen
    M.fenster(R, 45.3, -25.8, 0, 0x5d8fc9);
    hindernis(44.2, -25.8, 46.4, -24.98);
    // Herd (3D-Modell, bis dahin ein Klotz) mit Ofenrohr
    var herdKlotz = BAU.kasten(1.2, 0.9, 0.75, 0xeee6cf, T.stock[0], 47.1, 0.45, -25.5);
    MODELLE3D.setze('herd', T.stock[0], { x: 47.1, z: -25.5, dreh: Math.PI / 2, masse: [0.75, 1.15, 1.25], statt: [herdKlotz] });
    R.S.W(0.09, 0.09, 1.3, EISEN, 47.5, 1.8, -25.7, null, 8);
    R.L.K(0.2, 0.08, 0.02, 0xff8a2a, 46.85, 0.42, -25.1);
    hindernis(46.4, -25.8, 47.8, -24.85);
    // Küchenzeile rechts: Töpfe, Brotkasten, darüber ein Wandbord mit Tassen und hängenden Pfannen
    kasten(R.S, 47.85, -25.75, 50.75, -25.1, 0.9, SALBEI); kasten(R.S, 47.83, -25.78, 50.77, -25.06, 0.05, 0xd8cfc0, 0.9);
    [48.35, 49.3, 50.25].forEach(function (x) { R.S.K(0.85, 0.62, 0.02, 0xbcd3b3, x, 0.47, -25.09).Ku(0.03, 0xd9b44a, x, 0.6, -25.07); });
    for (i = 0; i < 3; i++) R.S.W(0.14 + i * 0.02, 0.13, 0.15, [0xc0392b, 0xbfc5cc, 0xe67e22][i], 48.3 + i * 0.5, 1.03, -25.45, null, 12).K(0.22, 0.03, 0.03, EISEN, 48.3 + i * 0.5 + 0.22, 1.06, -25.45);
    R.S.K(0.5, 0.26, 0.32, 0xe7d9b8, 50.2, 1.08, -25.45).W(0.16, 0.16, 0.5, 0xd9c08a, 50.2, 1.2, -25.45, { rz: Math.PI / 2, sx: 0.5 }, 10);                                                // Brotkasten
    kasten(R.S, 48.0, -25.78, 50.6, -25.52, 0.05, HOLZ, 1.62); [48.1, 50.5].forEach(function (x) { R.S.K(0.05, 0.2, 0.22, HOLZ_D, x, 1.52, -25.66); });
    for (i = 0; i < 6; i++) R.S.W(0.05, 0.04, 0.1, [0x5d8fc9, 0xffffff, 0xe84393, 0xf1c40f, 0x5d8fc9, 0xffffff][i], 48.25 + i * 0.25, 1.72, -25.64, null, 8);
    R.S.W(0.14, 0.14, 0.2, 0xe9c46a, 50.1, 1.77, -25.64, null, 10).W(0.15, 0.15, 0.03, 0xc0392b, 50.1, 1.88, -25.64, null, 10);                                                             // Vorratsdose
    for (i = 0; i < 3; i++) R.S.W(0.13 - i * 0.015, 0.13 - i * 0.015, 0.03, i === 1 ? 0xb87333 : EISEN, 48.4 + i * 0.42, 1.3, -25.72, { rx: Math.PI / 2 }, 12).K(0.03, 0.2, 0.02, EISEN, 48.4 + i * 0.42, 1.49, -25.73);
    hindernis(47.8, -25.8, 50.8, -24.98);
    // Geschirrschrank an der Ostwand mit Tellern, Kanne und Keksdose
    R.an(50.5, -23.6, -Math.PI / 2, function (S) {
      S.K(1.7, 0.9, 0.5, HOLZ, 0, 0.45, 0).K(1.76, 0.05, 0.56, HOLZ_D, 0, 0.92, 0).K(1.7, 1.0, 0.06, HOLZ, 0, 1.45, -0.22).K(1.76, 0.07, 0.34, HOLZ_D, 0, 1.97, -0.1);
      [-0.83, 0.83].forEach(function (v) { S.K(0.05, 1.0, 0.3, HOLZ, v, 1.45, -0.1); }); S.K(1.66, 0.04, 0.28, HOLZ, 0, 1.45, -0.1);
      [-0.42, 0.42].forEach(function (v) { S.K(0.74, 0.7, 0.02, 0xb98a55, v, 0.45, 0.255).Ku(0.03, 0xd9b44a, v * 0.3, 0.5, 0.28); });
      for (var k = 0; k < 6; k++) S.W(0.12, 0.12, 0.02, k % 2 ? 0x5d8fc9 : 0xffffff, -0.62 + k * 0.25, 1.62, -0.15, { rx: Math.PI / 2 - 0.2 }, 12);
      for (k = 0; k < 5; k++) S.W(0.05, 0.04, 0.09, [0xe84393, 0xffffff, 0x5d8fc9, 0xf1c40f, 0xffffff][k], -0.6 + k * 0.3, 1.02 + 0.045, -0.12, null, 8);
      S.W(0.13, 0.13, 0.2, 0xc0392b, 0.45, 1.05, 0.08, null, 12).W(0.14, 0.14, 0.03, 0xfffaf0, 0.45, 1.16, 0.08, null, 12).Ku(0.03, 0xfffaf0, 0.45, 1.2, 0.08);       // die Keksdose
      S.W(0.1, 0.12, 0.2, 0xfffaf0, -0.4, 1.05, 0.08, null, 10).K(0.14, 0.03, 0.03, 0xfffaf0, -0.26, 1.08, 0.08);                                                       // Kanne
    });
    hindernis(50.15, -24.5, 50.8, -22.7);
    M.fenster(R, 50.8, -20.4, -Math.PI / 2, 0xc0392b);
    // die Tür zu Omas Kammer, mit einem Herz und ihrem Namen
    R.an(50.8, -22.1, -Math.PI / 2, function (S) {
      S.K(0.92, 2.06, 0.06, HOLZ_D, 0, 1.03, 0.01).K(0.78, 1.96, 0.05, 0xc98f5a, 0, 0.98, 0.03); [-0.2, 0, 0.2].forEach(function (v) { S.K(0.012, 1.9, 0.052, HOLZ, v, 0.98, 0.031); });
      S.Ku(0.035, 0xd9b44a, -0.3, 1.0, 0.08).Ku(0.05, 0xc0392b, -0.035, 1.35, 0.055, { sz: 0.4 }).Ku(0.05, 0xc0392b, 0.035, 1.35, 0.055, { sz: 0.4 }).K(0.075, 0.075, 0.03, 0xc0392b, 0, 1.315, 0.05, { rz: Math.PI / 4 });
    });
    var omaSchild = BAU.tafel('Oma Rosa', 0.15, { schrift: 44, grund: '#fff3e0', farbe: '#7a3b6a' }); omaSchild.position.set(50.72, 1.62, -22.1); omaSchild.rotation.y = -Math.PI / 2; T.stock[0].add(omaSchild);
    // der lange Küchentisch mit Kissen auf den Bänken, karierter Decke, Blumen und Kerze
    tischMitBaenken(R.S, KUECHENTISCH[0], KUECHENTISCH[1], 2.8, HOLZ_H, 0xc0623a);
    block(KUECHENTISCH[0] - 1.8, KUECHENTISCH[1], 0.46, 0.46);      // euer Stuhl am Kopfende (js/tisch.js)
    hindernis(KUECHENTISCH[0] - 1.45, KUECHENTISCH[1] - 0.95, KUECHENTISCH[0] + 1.45, KUECHENTISCH[1] + 0.95);
    R.A.flach(3, KUECHENTISCH[0], KUECHENTISCH[1], 2.2, 0.62, 0.806);
    // Strauß und Kerze stehen am anderen Ende, damit in der Mitte Platz für das Essen ist
    R.S.W(0.06, 0.05, 0.16, 0x5d8fc9, KUECHENTISCH[0] + 1.3, 0.89, KUECHENTISCH[1] + 0.36, null, 8);
    [[0, 0xe84393], [1, 0xf1c40f], [2, 0xffffff]].forEach(function (b) { R.S.Ku(0.06, b[1], KUECHENTISCH[0] + 1.3 + Math.cos(b[0] * 2.1) * 0.06, 1.05 + b[0] * 0.02, KUECHENTISCH[1] + 0.36 + Math.sin(b[0] * 2.1) * 0.06); });
    M.kerze(R, KUECHENTISCH[0] + 1.33, 0.81, KUECHENTISCH[1] + 0.2);
    TISCH.hochstuhl(R.S, KUECHENTISCH[0] + 1.6, KUECHENTISCH[1] - 0.75, -Math.PI / 2 + 0.75); block(KUECHENTISCH[0] + 1.6, KUECHENTISCH[1] - 0.75, 0.4, 0.4);      // für den kleinen Mats (js/familie.js)
    M.stuhl(R, 49.05, -21.1, -Math.PI / 2, HOLZ, 0xc0623a); block(49.05, -21.1, 0.45, 0.45);
    // gemütliche Ecke: Schaukelstuhl mit Decke, Hundekorb, Pflanze
    R.an(49.9, -19.1, -2.3, function (S) {
      S.K(0.5, 0.06, 0.5, HOLZ, 0, 0.42, 0).K(0.5, 0.75, 0.06, HOLZ, 0, 0.8, -0.24, { rx: -0.15 }).K(0.4, 0.5, 0.03, 0xe9c46a, 0, 0.82, -0.2, { rx: -0.15 });
      [-0.27, 0.27].forEach(function (v) { S.R(0.6, 0.025, HOLZ_D, v, 0.6, 0, { ry: Math.PI / 2, sy: 0.5 }).K(0.05, 0.05, 0.5, HOLZ_D, v, 0.62, 0).K(0.04, 0.4, 0.04, HOLZ_D, v, 0.24, 0.2).K(0.04, 0.4, 0.04, HOLZ_D, v, 0.24, -0.2); });
    });
    block(49.9, -19.1, 0.7, 0.7);
    R.S.W(0.4, 0.34, 0.16, 0xb98a55, 48.4, 0.08, -18.6, null, 14).W(0.32, 0.3, 0.06, 0xc0392b, 48.4, 0.16, -18.6, null, 14).Ku(0.06, 0xf1c40f, 48.55, 0.24, -18.5);   // Bellos Korb mit Ball
    M.pflanze(R, 50.4, -18.45, 1.1, 0x5d8fc9); block(50.4, -18.45, 0.4, 0.4);
    kellerluke(R, TREPPE.bauer.luke);
    // Mamas Zettel hängt am Vorratsschrank
    R.S.K(0.26, 0.34, 0.01, 0xfffdf2, 43.75, 1.45, -25.125, { rz: 0.05 }).Ku(0.022, 0xd8322a, 43.75, 1.6, -25.115); [0, 1, 2].forEach(function (q) { R.S.K(0.16, 0.012, 0.004, 0x5a6a8a, 43.74, 1.5 - q * 0.06, -25.118, { rz: 0.05 }); });
    T.glas[0] = R.fertig();

    // ---------- oben: Flur, Schlafzimmer der Eltern, Lottes Zimmer, Bad, Leseecke ----------
    ziel = hind.bauer[1];
    R = Raum(T.stock[1]);
    var ROSA = 0xf1e3dc;
    mauern(R, H, { n: WAND_OBEN, s: WAND_TIEF, w: WAND_OBEN, o: WAND_OBEN, tuer: false, farbe: ROSA, balken: HOLZ_D, sockel: 0xe7d3b0 });
    hindernis(H.tuer - 0.9, H.z1 - 0.2, H.tuer + 0.9, H.z1 + 0.2);                                        // oben gibt es keine Haustür
    boden(H, T.stock[1], '#c9a06a', '#7a5230');
    M.treppenloch(R, TREPPE.bauer.r, 1, [-25.8, -24.5]);
    zwischenwand(R, 40.3, -25.8, 40.3, -22.5, ROSA);                    // Schlafzimmer
    zwischenwand(R, 40.3, -22.5, 46.1, -22.5, ROSA, 40.7, 41.7);
    zwischenwand(R, 46.1, -25.8, 46.1, -18.05, 0xf6dfe6, -22.3, -21.1);   // Lottes Zimmer
    zwischenwand(R, 37.2, -20.9, 41.2, -20.9, 0xdcecf2, 39.5, 40.5);    // Bad
    zwischenwand(R, 41.2, -20.9, 41.2, -18.05, 0xdcecf2);
    // Flur: Läufer, Fenster, Truhe, Bild über der Treppe
    R.A.flach(1, 42.4, -21.7, 0.95, 6.4, 0.055, Math.PI / 2);
    M.fenster(R, 39.35, -25.8, 0, 0xe9c46a);
    M.bild(R, 5, 37.2, 1.8, -24.0, 0.8, 0.6, Math.PI / 2);
    M.truhe(R, 39.9, -23.3, -Math.PI / 2, 0x5d7f9a); block(39.9, -23.3, 0.55, 0.95);
    M.pflanze(R, 38.75, -22.85, 1.2); block(38.75, -22.85, 0.4, 0.4);
    M.stehlampe(R, 45.7, -22.1, 0xffe2a8);
    // Schlafzimmer der Eltern: großes Bett, zwei Nachttische mit Lampen, Schrank, Kommode
    M.bett(R, 43.3, -24.6, 0, 1.8, 2.05, HOLZ, null, 0x7f9fb8); block(43.3, -24.7, 1.9, 2.2);
    [42.0, 44.6].forEach(function (x) { R.S.K(0.42, 0.5, 0.4, HOLZ, x, 0.25, -25.5).K(0.36, 0.16, 0.02, HOLZ_H, x, 0.32, -25.29).Ku(0.025, 0xd9b44a, x, 0.32, -25.27); M.tischlampe(R, x, 0.5, -25.5, 0xc0623a); block(x, -25.5, 0.45, 0.45); });
    R.S.K(0.2, 0.03, 0.14, 0x27ae60, 44.6, 0.52, -25.36, { ry: 0.3 });
    M.bild(R, 8, 43.3, 1.85, -25.8, 0.6, 0.6, 0);
    M.schrank(R, 45.35, -25.45, 0, 1.2, 2.0, 0xd9c7a0); block(45.35, -25.45, 1.3, 0.7);
    M.kommode(R, 40.7, -24.5, Math.PI / 2, 1.2, 0.9, 0xd9c7a0); block(40.7, -24.5, 0.6, 1.3);
    R.S.W(0.08, 0.06, 0.2, 0x5d8fc9, 40.7, 1.05, -24.2, null, 8).Ku(0.07, 0xe84393, 40.7, 1.22, -24.2).Ku(0.06, 0xf1c40f, 40.76, 1.2, -24.15).K(0.02, 0.28, 0.22, HOLZ_D, 40.62, 1.08, -24.8, { rz: 0.15 });
    R.A.flach(0, 43.3, -23.1, 2.2, 0.85, 0.055);
    // Lottes Zimmer: Bett mit Flickendecke, Schreibtisch am Fenster, Regal, Schrank, Pferde überall
    M.bett(R, 47.2, -24.7, 0, 1.1, 2.0, 0xf3ece0, 10, 0xf1c0d9); block(47.2, -24.75, 1.25, 2.15);
    M.teddy(R, 47.0, 0.55, -24.9, 0.2, 0xb98a55); M.pferdchen(R, 47.45, 0.56, -24.6, -0.6, 0xf3ece0, 0.9);
    R.S.K(0.42, 0.5, 0.4, 0xf3ece0, 48.15, 0.25, -25.5); M.tischlampe(R, 48.15, 0.5, -25.5, 0xe84393); block(48.15, -25.5, 0.45, 0.45);
    M.bild(R, 15, 47.2, 1.9, -25.8, 0.75, 0.75, 0, 0xfffaf0); M.bild(R, 7, 48.4, 1.75, -25.8, 0.5, 0.5, 0, 0xe9c46a);
    M.fenster(R, 49.75, -25.8, 0, 0xe84393);
    M.lichter(R, 46.3, -25.55, 50.7, -25.55, 2.42, 14);
    M.regal(R, 50.55, -23.9, -Math.PI / 2, 1.6, 1.75, 0xf3ece0); block(50.5, -23.9, 0.5, 1.7);
    [0x8a5a33, 0x2b2b2b, 0xd9b96a].forEach(function (f, k) { M.pferdchen(R, 50.5, 1.8, -24.4 + k * 0.5, Math.PI + 0.3 * k, f, 0.8); });      // Pferde oben auf dem Regal
    M.fenster(R, 50.8, -21.5, -Math.PI / 2, 0xe84393, false);
    R.an(50.35, -21.5, -Math.PI / 2, function (S, L) {            // Schreibtisch mit Pferdebuch, Stiften und Lampe
      S.K(1.5, 0.05, 0.65, 0xf3ece0, 0, 0.74, 0).K(0.05, 0.72, 0.6, 0xf3ece0, -0.7, 0.36, 0).K(0.4, 0.72, 0.6, 0xf3ece0, 0.52, 0.36, 0).K(0.34, 0.18, 0.02, 0xf1c0d9, 0.52, 0.58, 0.305).K(0.34, 0.18, 0.02, 0xf1c0d9, 0.52, 0.34, 0.305);
      S.K(0.24, 0.02, 0.32, 0xfffaf0, -0.14, 0.78, 0.06, { rz: 0.06 }).K(0.24, 0.02, 0.32, 0xfffaf0, 0.1, 0.78, 0.06, { rz: -0.06 }).K(0.5, 0.015, 0.34, 0x8e44ad, -0.02, 0.765, 0.06);
      S.W(0.045, 0.04, 0.11, 0xf1c40f, -0.5, 0.82, -0.15, null, 8); [0xc0392b, 0x2e86c1, 0x27ae60].forEach(function (f, k) { S.K(0.012, 0.16, 0.012, f, -0.52 + k * 0.02, 0.9, -0.15, { rz: (k - 1) * 0.2 }); });
      S.W(0.05, 0.07, 0.03, 0xe84393, 0.5, 0.78, -0.18, null, 8).K(0.02, 0.3, 0.02, 0xe84393, 0.5, 0.93, -0.18, { rx: 0.3 }); L.W(0.05, 0.1, 0.1, 0xffe2a8, 0.5, 1.08, -0.12, { rx: 0.5 }, 10);
    });
    hindernis(49.95, -22.3, 50.8, -20.7);
    M.stuhl(R, 49.55, -21.5, Math.PI / 2, 0xf3ece0, 0xe84393);
    [[0xc0392b, 0], [0x2e86c1, 1], [0xf1c40f, 2]].forEach(function (s) {                                   // Turnierschleifen an der Wand
      R.an(50.78, -22.75 - s[1] * 0.32, -Math.PI / 2, function (S) { S.W(0.1, 0.1, 0.02, s[0], 0, 2.0, 0.03, { rx: Math.PI / 2 }, 10).W(0.05, 0.05, 0.03, 0xd9b44a, 0, 2.0, 0.04, { rx: Math.PI / 2 }, 8).K(0.05, 0.24, 0.01, s[0], -0.04, 1.8, 0.03, { rz: -0.15 }).K(0.05, 0.24, 0.01, s[0], 0.04, 1.8, 0.03, { rz: 0.15 }); });
    });
    M.schrank(R, 50.45, -19.0, -Math.PI / 2, 1.4, 2.0, 0xf3ece0); block(50.45, -19.0, 0.7, 1.5);
    R.A.flach(11, 48.2, -21.4, 2.6, 2.6, 0.055);
    // Spielzeug auf dem Teppich: eine eigene Gruppe, weil es bei der Übernachtungsparty weggeräumt wird
    T.spielzeug = new THREE.Group(); T.stock[1].add(T.spielzeug); var Z = new STUBEN.Sammler(), RZ = { an: function (x, z, dreh, tu) { Z.ort(x, z, dreh); tu(Z); Z.ort(0, 0, 0); } }; Z.ort(0, 0, 0);
    M.pferdchen(RZ, 47.9, 0.06, -21.2, 0.4, 0x8a5a33, 1.3); M.pferdchen(RZ, 48.5, 0.06, -21.7, 2.6, 0xf3ece0, 1.3); M.pferdchen(RZ, 48.3, 0.06, -20.8, -1.2, 0x2b2b2b, 1.1);
    Z.K(0.5, 0.1, 0.03, 0xf3ece0, 48.9, 0.12, -21.0, { ry: 0.5 }).K(0.03, 0.2, 0.03, 0xf3ece0, 48.7, 0.1, -21.1).K(0.03, 0.2, 0.03, 0xf3ece0, 49.1, 0.1, -20.9);     // ein kleines Hindernis zum Spielen
    T.spielzeug.add(Z.fertig(new THREE.Group(), holzMat()));
    M.sitzsack(R, 47.0, -19.0, 0x8e44ad); block(47.0, -19.0, 0.6, 0.6);
    R.an(48.6, -18.5, 0.25, function (S) { S.K(0.035, 1.3, 0.035, HOLZ, 0, 0.65, 0, { rx: -0.2 }).K(0.12, 0.2, 0.3, 0xb98a55, 0, 1.25, 0.2, { rx: 0.5 }).K(0.03, 0.2, 0.14, 0x2b2b2b, 0, 1.3, 0.08, { rx: 0.5 }); });   // Steckenpferd
    // Bad: blau-weiße Fliesen, Badewanne mit Schaum und Ente, Waschbecken mit Spiegel
    for (i = 0; i < 12; i++) R.A.flach(4, 37.7 + (i % 4) * 0.98, -20.33 + Math.floor(i / 4) * 0.93, 0.98, 0.93, 0.055);
    R.an(37.72, -19.5, 0, function (S, L, F) {
      S.K(0.85, 0.55, 1.75, 0xffffff, 0, 0.33, 0).K(0.95, 0.06, 1.85, 0xffffff, 0, 0.62, 0); F.K(0.68, 0.02, 1.55, 0xa9d8f5, 0, 0.66, 0);
      for (var k = 0; k < 9; k++) S.Ku(0.1 + (k % 3) * 0.03, 0xffffff, -0.2 + (k % 3) * 0.2, 0.68, 0.25 + Math.floor(k / 3) * 0.2, { sy: 0.6 });
      S.Ku(0.07, 0xf1c40f, 0.05, 0.72, -0.4).Ku(0.045, 0xf1c40f, 0.05, 0.8, -0.35).K(0.04, 0.02, 0.05, 0xe67e22, 0.05, 0.79, -0.3);      // Quietsche-Ente
      S.W(0.02, 0.02, 0.25, 0xbfc5cc, 0, 0.78, -0.85, null, 6).K(0.03, 0.03, 0.16, 0xbfc5cc, 0, 0.9, -0.79);
      [[-0.35, -0.8], [0.35, -0.8], [-0.35, 0.8], [0.35, 0.8]].forEach(function (f) { S.Ku(0.06, 0xd9b44a, f[0], 0.05, f[1]); });
    });
    hindernis(37.2, -20.45, 38.2, -18.55);
    M.fenster(R, 37.2, -19.5, Math.PI / 2, 0x5d8fc9, false);
    R.A.flach(2, 38.85, -19.3, 0.9, 0.9, 0.06);
    R.S.K(0.42, 0.4, 0.5, 0xffffff, 38.45, 0.2, -20.5).K(0.44, 0.04, 0.46, 0xfffaf0, 38.45, 0.42, -20.48).K(0.42, 0.45, 0.16, 0xffffff, 38.45, 0.62, -20.72); hindernis(38.2, -20.82, 38.72, -20.2);
    R.an(40.85, -19.5, -Math.PI / 2, function (S, L, F) {
      S.K(0.9, 0.8, 0.45, 0xf3ece0, 0, 0.4, 0).K(0.96, 0.05, 0.5, 0xffffff, 0, 0.825, 0).W(0.17, 0.12, 0.08, 0xdfe9f0, 0, 0.86, 0.02, null, 12).W(0.015, 0.015, 0.16, 0xbfc5cc, 0, 0.93, -0.16, null, 6);
      S.K(0.04, 1.0, 0.04, HOLZ, -0.32, 1.3, -0.2).K(0.04, 1.0, 0.04, HOLZ, 0.32, 1.3, -0.2).K(0.7, 0.05, 0.05, HOLZ, 0, 1.82, -0.2); F.K(0.6, 0.72, 0.02, 0xcfe9f7, 0, 1.42, -0.2);
      [0xe84393, 0x2e86c1, 0x27ae60].forEach(function (f, k) { S.K(0.012, 0.14, 0.012, f, 0.3 + k * 0.03, 0.95, 0.1, { rz: (k - 1) * 0.25 }); }); S.W(0.04, 0.035, 0.09, 0xf1c40f, 0.33, 0.895, 0.1, null, 8);
    });
    hindernis(40.55, -20.0, 41.12, -19.0);
    [0xe84393, 0x5d8fc9, 0xf1c40f].forEach(function (f, k) { R.S.K(0.3, 0.5, 0.04, f, 39.0 + k * 0.4, 0.85, -18.2).K(0.3, 0.06, 0.08, f, 39.0 + k * 0.4, 1.1, -18.2); });       // Handtücher über der Stange
    R.S.W(0.2, 0.17, 0.4, 0xd9c08a, 40.6, 0.2, -18.5, null, 12).Ku(0.16, 0xffffff, 40.6, 0.42, -18.5, { sy: 0.5 }); block(40.6, -18.5, 0.4, 0.4);                            // Wäschekorb
    // Spielecke: Teppich, Spieltischchen mit Brettspiel, Schaukelpferd
    // … und in der Ecke das Bett vom kleinen Mats, mit Sternen an der Wand und einem Stoffhasen
    M.bett(R, 41.76, -19.5, 0, 0.9, 1.6, 0x5d8fc9, null, 0xf1a32e); block(41.76, -19.5, 1.0, 1.7);
    M.teddy(R, 42.02, 0.55, -19.85, 0.5, 0xd9d2c4);
    [[-19.95, 1.55, 0xf1c40f], [-19.5, 1.8, 0xfffaf0], [-19.05, 1.5, 0xf1c40f]].forEach(function (s) { [0, Math.PI / 4].forEach(function (w) { R.S.K(0.02, 0.13, 0.13, s[2], 41.29, s[1], s[0], { rx: w }); }); });
    var matsSchild = BAU.tafel('Mats', 0.16, { schrift: 44, grund: '#fff3c4', farbe: '#2e5f8a' }); matsSchild.position.set(41.76, 1.12, -20.27); T.stock[1].add(matsSchild);
    R.A.flach(0, 43.9, -19.5, 2.6, 1.9, 0.055);
    R.S.K(0.8, 0.06, 0.8, HOLZ_H, 43.7, 0.36, -19.5).K(0.6, 0.34, 0.6, HOLZ, 43.7, 0.17, -19.5); R.A.flach(12, 43.7, -19.5, 0.62, 0.62, 0.395); block(43.7, -19.5, 0.8, 0.8);
    [0xc0392b, 0x2e86c1, 0xf1c40f].forEach(function (f, k) { R.S.nimm(new THREE.ConeGeometry(0.03, 0.08, 8), f, 43.55 + k * 0.14, 0.44, -19.4 - k * 0.08); });
    R.an(45.25, -19.0, -0.6, function (S) {                           // Schaukelpferd
      [-0.16, 0.16].forEach(function (v) { S.K(0.6, 0.05, 0.05, 0xc0392b, 0, 0.04, v).K(0.3, 0.05, 0.05, 0xc0392b, -0.43, 0.1, v, { rz: -0.42 }).K(0.3, 0.05, 0.05, 0xc0392b, 0.43, 0.1, v, { rz: 0.42 }); S.K(0.05, 0.4, 0.05, 0xf3ece0, -0.25, 0.36, v * 0.7, { rz: 0.25 }).K(0.05, 0.4, 0.05, 0xf3ece0, 0.25, 0.36, v * 0.7, { rz: -0.25 }); });
      S.K(0.7, 0.26, 0.24, 0xf3ece0, 0, 0.62, 0).K(0.16, 0.36, 0.18, 0xf3ece0, 0.34, 0.85, 0, { rz: -0.45 }).K(0.28, 0.14, 0.15, 0xf3ece0, 0.48, 1.0, 0, { rz: -0.25 });
      S.K(0.3, 0.05, 0.26, 0xc0392b, 0, 0.77, 0).K(0.05, 0.3, 0.05, 0x8a5a33, 0.26, 0.9, 0, { rz: -0.45 }).K(0.05, 0.28, 0.05, 0x8a5a33, -0.38, 0.6, 0, { rz: -0.6 });
    });
    block(45.25, -19.0, 0.9, 0.7);
    M.korb(R, 45.5, -20.3, [0xe84393, 0x2e86c1, 0xf1c40f, 0x27ae60]); block(45.5, -20.3, 0.45, 0.45);
    T.glas[1] = R.fertig();
    // ---------- unter der Küche: der Vorratskeller (js/keller.js) ----------
    ziel = hind.bauer[2]; R = Raum(T.stock[2]);
    KELLER.baue({ R: R, H: H, M: M, g: T.stock[2], luke: TREPPE.bauer.luke, mauern: mauern, hindernis: hindernis, block: block });
    T.glas[2] = R.fertig(); T.stock[2].traverse(function (o) { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.color.setRGB(0.8, 0.76, 0.72); });      // hier unten ist es etwas dunkler
    ziel = null;
    // das Haus von außen
    MODELLE3D.setze('bauernhaus', T.huelle, { x: H.modell[0], z: H.modell[1], y: -TIEF, masse: [H.modell[2], H.hoehe, H.modell[3]], fertig: function (g, k) { k.traverse(function (m) { if (m.isMesh) m.geometry = giebelNeu(m.geometry); }); } });
    teile.bauer = T;
  }

  // Die offene Luke im Küchenboden: Stufen führen ins Dunkle, der Deckel lehnt an der Wand, rundherum ein Geländer
  function kellerluke(R, r) {
    var S = R.S, n = 6, lauf = (r[2] - r[0]) / n, zm = (r[1] + r[3]) / 2, tief = r[3] - r[1], x;
    S.K(r[2] - r[0], 0.02, tief, 0x1c130c, (r[0] + r[2]) / 2, 0.045, zm);
    for (var i = 0; i < n; i++) S.K(lauf - 0.04, 0.03, tief - 0.1, dunkler(HOLZ_H, 0.95 - i * 0.15), r[0] + (i + 0.5) * lauf, 0.058, zm);
    S.K(r[2] - r[0] + 0.12, 0.06, 0.07, HOLZ_D, (r[0] + r[2]) / 2, 0.06, r[1]).K(r[2] - r[0] + 0.12, 0.06, 0.07, HOLZ_D, (r[0] + r[2]) / 2, 0.06, r[3]).K(0.07, 0.06, tief, HOLZ_D, r[0], 0.06, zm).K(0.07, 0.06, tief, HOLZ_D, r[2], 0.06, zm);
    for (x = r[0] + 0.35; x <= r[2] + 0.01; x += (r[2] - r[0] - 0.35) / 4) S.K(0.06, 0.85, 0.06, HOLZ_D, x, 0.43, r[1]);
    S.K(r[2] - r[0] - 0.3, 0.06, 0.07, HOLZ_D, (r[0] + r[2] + 0.35) / 2, 0.86, r[1]).K(0.07, 0.06, tief, HOLZ_D, r[2], 0.86, zm).K(0.05, 0.05, tief, HOLZ, r[2], 0.45, zm).K(r[2] - r[0] - 0.35, 0.05, 0.05, HOLZ, (r[0] + r[2] + 0.35) / 2, 0.45, r[1]);
    // der Deckel mit Eisenring lehnt vorn an der Wand
    S.K(1.7, 0.8, 0.05, HOLZ, (r[0] + r[2]) / 2 + 0.15, 0.46, r[3] - 0.03, { rx: 0.05 }).K(0.1, 0.8, 0.06, HOLZ_D, (r[0] + r[2]) / 2 - 0.45, 0.46, r[3] - 0.045, { rx: 0.05 }).K(0.1, 0.8, 0.06, HOLZ_D, (r[0] + r[2]) / 2 + 0.75, 0.46, r[3] - 0.045, { rx: 0.05 }).R(0.07, 0.014, EISEN, (r[0] + r[2]) / 2 + 0.15, 0.7, r[3] - 0.08);
    hindernis(r[0] + 0.1, r[1], r[2], r[3] + 0.1);
  }

  // Im fertigen Modell ist die Giebelwand zur Einfahrt hin kaputt: Der Putz hat dort schwarze Flecken. Die Wand gegenüber ist in Ordnung.
  // Deshalb: alle Dreiecke der kaputten Wand weglassen und dafür die gute Wand gespiegelt einsetzen (das Haus ist links und rechts gleich gebaut).
  function giebelNeu(geo) {
    var g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, pos = [], nor = [], uv = [], i, k, q;
    g.computeBoundingBox();
    var x0 = g.boundingBox.min.x, x1 = g.boundingBox.max.x, breit = x1 - x0, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    function ecke(i, spiegel) {
      pos.push(spiegel ? x0 + x1 - P.getX(i) : P.getX(i), P.getY(i), P.getZ(i)); nor.push(spiegel ? -N.getX(i) : N.getX(i), N.getY(i), N.getZ(i)); uv.push(U.getX(i), U.getY(i));
    }
    for (i = 0; i < P.count; i += 3) {
      a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
      q = ((a.x + b.x + c.x) / 3 - x0) / breit;
      var nx = b.sub(a).cross(c.sub(a)).normalize().x;
      if (!(q < 0.06 && nx < -0.6)) for (k = 0; k < 3; k++) ecke(i + k, false);
      if (q > 0.94 && nx > 0.6) for (k = 2; k >= 0; k--) ecke(i + k, true);
    }
    var neu = new THREE.BufferGeometry();
    neu.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); neu.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); neu.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    neu.computeBoundingSphere(); neu.computeBoundingBox();
    return neu;
  }

  // ================= Das Gästehaus „Sonnenschein“ =================
  function baueGaestehaus(szene) {
    var H = GAST, T = { huelle: new THREE.Group(), stock: [new THREE.Group(), new THREE.Group()], glas: [] };
    szene.add(T.huelle); T.stock.forEach(function (g) { g.visible = false; szene.add(g); });
    ziel = null; sperre(H);
    var SONNE = 0xf6e3b4, HONIG = 0xe2b46c, i;

    // ---------- unten: Schlafraum mit den Stockbetten, Ofen, Spieltisch ----------
    ziel = hind.gast[0];
    var R = Raum(T.stock[0]);
    mauern(R, H, { n: WAND_OBEN, s: WAND_TIEF, w: WAND_OBEN, o: WAND_OBEN, tuer: true, farbe: SONNE, balken: HOLZ_D, sockel: HONIG });
    boden(H, T.stock[0], '#d9b27a', '#8a5a33');
    // drei Stockbetten (3D-Modell), bis dahin Klötze. Dazwischen kleine Hocker mit Nachtlicht und Buch
    BETTEN.forEach(function (b) {
      var k = [BAU.kasten(1.0, 0.3, 2.0, HOLZ_H, T.stock[0], b[0], 0.3, b[1]), BAU.kasten(1.0, 0.3, 2.0, HOLZ_H, T.stock[0], b[0], 1.3, b[1])];
      MODELLE3D.setze('stockbett', T.stock[0], { x: b[0], z: b[1], masse: [1.0, 1.75, 2.05], statt: k });
      hindernis(b[0] - 0.55, b[1] - 1.05, b[0] + 0.55, H.z1);
    });
    [[40.5, 0xe84393], [46.05, 0x2e86c1], [48.15, 0x27ae60]].forEach(function (n) {
      R.S.W(0.2, 0.2, 0.05, HOLZ_H, n[0], 0.46, 3.2, null, 12).W(0.04, 0.06, 0.44, HOLZ_D, n[0], 0.22, 3.2, null, 6).K(0.2, 0.03, 0.14, n[1], n[0] - 0.05, 0.5, 3.12, { ry: 0.4 });
      M.tischlampe(R, n[0] + 0.06, 0.48, 3.26, n[1]); block(n[0], 3.2, 0.4, 0.4);
    });
    // Kaminofen mit Holzkorb in der Ecke, davor ein Sitzsack
    R.an(39.75, -1.05, 0, function (S, L) {
      S.K(0.9, 0.06, 0.8, 0x7d7f85, 0, 0.03, 0.1).K(0.62, 0.9, 0.5, 0x2b2b2b, 0, 0.55, 0).K(0.7, 0.06, 0.58, 0x3a3a3a, 0, 1.03, 0).W(0.07, 0.07, 1.5, 0x2b2b2b, 0, 1.8, -0.1, null, 8);
      [[-0.25, -0.18], [0.25, -0.18], [-0.25, 0.18], [0.25, 0.18]].forEach(function (f) { S.K(0.06, 0.1, 0.06, 0x2b2b2b, f[0], 0.05, f[1]); });
      L.K(0.4, 0.34, 0.03, 0xff8a2a, 0, 0.56, 0.25).K(0.24, 0.18, 0.035, 0xffd24a, 0, 0.5, 0.252); S.K(0.46, 0.04, 0.04, 0x2b2b2b, 0, 0.75, 0.26).K(0.46, 0.04, 0.04, 0x2b2b2b, 0, 0.37, 0.26).K(0.04, 0.42, 0.04, 0x2b2b2b, -0.22, 0.56, 0.26).K(0.04, 0.42, 0.04, 0x2b2b2b, 0.22, 0.56, 0.26);
      S.W(0.3, 0.26, 0.3, 0xb98a55, 0.85, 0.15, 0.05, null, 12); for (var k = 0; k < 5; k++) S.W(0.06, 0.06, 0.4, k % 2 ? 0xa9763f : 0x8a5a33, 0.72 + (k % 3) * 0.13, 0.34 + Math.floor(k / 3) * 0.1, 0.05, { rx: Math.PI / 2, ry: 0.2 * k }, 7);
    });
    hindernis(39.2, -1.5, 41.0, -0.65);
    M.sitzsack(R, 42.15, -1.0, 0xe76f51); block(42.15, -1.0, 0.55, 0.55);
    // Fenster, Bilder der Kinder, Wanduhr über der Tür, Wimpel und Lichterkette
    M.fenster(R, 41.55, -1.5, 0, 0xf6a93b); M.fenster(R, 46.9, -1.5, 0, 0xf6a93b);
    M.bild(R, 7, 42.75, 1.75, -1.5, 0.45, 0.45, 0, 0xe84393); M.bild(R, 5, 45.15, 2.1, -1.5, 0.6, 0.45, 0, 0x2e86c1);
    R.A.wand(13, H.tuer, 2.3, -1.45, 0.36, 0.36, 0);
    M.lichter(R, 38.7, -1.42, 43.0, -1.42, 2.42, 13); M.lichter(R, 44.8, -1.42, 49.3, -1.42, 2.42, 13);
    M.wimpel(R, 38.65, 1.0, 49.35, 1.0, 2.45, 24);
    // Garderobe neben der Tür: Brett mit Haken, Jacken, Gummistiefel
    R.S.K(0.9, 0.1, 0.05, HOLZ, 45.15, 1.6, -1.47);
    [0xc0392b, 0xf1c40f, 0x2e86c1].forEach(function (f, k) { R.S.K(0.24, 0.55, 0.12, f, 44.88 + k * 0.27, 1.28, -1.4).K(0.1, 0.3, 0.2, [0xf1c40f, 0x27ae60, 0xe84393][k], 44.86 + k * 0.28, 0.15, -1.32).K(0.1, 0.3, 0.2, [0xf1c40f, 0x27ae60, 0xe84393][k], 44.98 + k * 0.28, 0.15, -1.33); });
    M.pflanze(R, 42.85, -1.2, 1.0, 0xf6a93b); block(42.85, -1.2, 0.35, 0.35);
    // Regal mit Spielen und Büchern an der Westwand, darüber ein Bild
    M.regal(R, 38.8, 0.0, Math.PI / 2, 2.0, 1.5, HOLZ); hindernis(H.x0, -1.1, H.x0 + 0.65, 1.1);
    M.bild(R, 6, 38.6, 2.05, 0.0, 0.8, 0.55, Math.PI / 2);
    // Waschecke an der Ostwand: Waschtisch, Spiegel, Handtücher, Zahnputzbecher
    R.S.K(0.55, 0.85, 1.2, 0xf3ece0, H.x1 - 0.48, 0.43, 2.5).K(0.6, 0.04, 1.26, 0xffffff, H.x1 - 0.48, 0.87, 2.5).W(0.22, 0.18, 0.12, 0xffffff, H.x1 - 0.48, 0.94, 2.5, null, 14);
    R.S.K(0.06, 0.7, 0.6, HOLZ_D, H.x1 - 0.22, 1.5, 2.5); R.F.K(0.02, 0.6, 0.5, 0xcfe9f7, H.x1 - 0.26, 1.5, 2.5);
    [0xe84393, 0x2e86c1, 0xf1c40f].forEach(function (f, k) { R.S.K(0.05, 0.5, 0.3, f, H.x1 - 0.25, 1.0, 1.2 + k * 0.2 - 0.05).W(0.035, 0.03, 0.09, f, H.x1 - 0.45, 0.94, 2.0 + k * 0.1, null, 8); });
    hindernis(H.x1 - 0.8, 1.8, H.x1, 3.2);
    // Spieltisch mit Hockern und Kartenspiel auf einem runden Teppich
    R.A.flach(2, SPIELTISCH[0], SPIELTISCH[1] + 0.2, 2.5, 2.5, 0.055);
    R.S.W(0.6, 0.6, 0.05, HOLZ_H, SPIELTISCH[0], 0.7, SPIELTISCH[1], null, 18).W(0.07, 0.09, 0.68, HOLZ_D, SPIELTISCH[0], 0.34, SPIELTISCH[1], null, 8);
    SPIELPLAETZE.forEach(function (p, k) { R.S.W(0.18, 0.18, 0.42, [0xe84393, 0x2e86c1, 0x27ae60][k], p[0] + (p[2] - p[0]) * 0.1, 0.21, p[1] + (p[3] - p[1]) * 0.1, null, 10); });
    for (i = 0; i < 7; i++) R.S.K(0.09, 0.005, 0.13, i % 2 ? 0xffffff : 0xfff1b8, SPIELTISCH[0] - 0.3 + i * 0.09, 0.73 + i * 0.002, SPIELTISCH[1] + Math.sin(i) * 0.12, { ry: i * 0.4 });
    block(SPIELTISCH[0], SPIELTISCH[1], 1.0, 1.0);
    // Teppich in der Mitte, Fußmatte, die Stiege nach oben
    R.A.flach(1, 42.6, 1.0, 3.4, 1.5, 0.055);
    R.A.flach(14, H.tuer, H.z0 + 0.55, 1.2, 0.7, 0.056);
    M.treppe(R, 48.95, 0.7, -1.5, 0.9, 2.5, -1); block(48.95, -0.4, 1.0, 2.2);
    T.glas[0] = R.fertig();
    // Namensschilder über den Betten (setzt js/ferienkinder.js mit HAEUSER.zeigeNamen)
    T.schilder = new THREE.Group(); T.stock[0].add(T.schilder);

    // ---------- oben: der Kuschelboden unter dem Dach ----------
    ziel = hind.gast[1];
    R = Raum(T.stock[1]);
    mauern(R, H, { n: 1.3, s: 0.7, w: WAND_OBEN, o: WAND_OBEN, tuer: false, farbe: SONNE, balken: HOLZ_D, sockel: null });
    hindernis(H.tuer - 0.9, H.z0 - 0.2, H.tuer + 0.9, H.z0 + 0.2);
    boden(H, T.stock[1], '#caa16b', '#7a5230');
    // Dachbalken an den beiden Giebelwänden (wie ein umgedrehtes V) und die Gaube mit dem großen Fenster
    [[H.x0 + 0.23, Math.PI / 2], [H.x1 - 0.23, -Math.PI / 2]].forEach(function (g) {
      var mz = (H.z0 + H.z1) / 2, halb = (H.z1 - H.z0) / 2 - 0.2, lang = Math.hypot(halb, 1.5), w = Math.atan2(1.5, halb);
      R.S.K(0.08, 0.14, lang, HOLZ_D, g[0], 1.7, mz - halb / 2, { rx: -w }).K(0.08, 0.14, lang, HOLZ_D, g[0], 1.7, mz + halb / 2, { rx: w }).K(0.08, 1.5, 0.12, HOLZ_D, g[0], 1.72, mz);
    });
    kasten(R.S, 42.0, H.z0 - 0.2, 44.0, H.z0 + 0.2, 1.2, SONNE, 1.3); kasten(R.S, 41.97, H.z0 - 0.23, 44.03, H.z0 + 0.23, 0.1, HOLZ_D, 2.5);
    M.fenster(R, 43.0, H.z0 + 0.2, 0, 0xf6a93b, false);
    // Fernrohr am Gaubenfenster
    R.an(43.0, -1.0, 0, function (S) {
      [0, 2.1, 4.2].forEach(function (w) { S.K(0.035, 1.25, 0.035, HOLZ_D, Math.sin(w) * 0.2, 0.6, Math.cos(w) * 0.2, { rx: Math.cos(w) * 0.32, rz: -Math.sin(w) * 0.32 }); });
      S.W(0.06, 0.045, 0.8, 0xd9b44a, 0, 1.32, -0.05, { rx: Math.PI / 2 - 0.35 }, 10).W(0.07, 0.07, 0.08, 0x2b2b2b, 0, 1.46, -0.42, { rx: Math.PI / 2 - 0.35 }, 10);
    });
    block(43.0, -1.0, 0.5, 0.5);
    M.treppenloch(R, TREPPE.gast.r, -1, [-1.5, -0.3]);
    // Matratzenlager mit Flickendecken, Kissen und Kuscheltieren, darüber eine Lichterkette
    [[1.0, 0xe9a6a6, 10], [2.05, 0x9fc3de, null], [3.05, 0xa9c9a4, 10]].forEach(function (m, k) {
      R.an(39.62, m[0], Math.PI / 2, function (S, L, F, A) {
        S.K(0.95, 0.2, 1.95, 0xfffaf0, 0, 0.1, 0).K(0.7, 0.12, 0.4, [0xf1c40f, 0xe84393, 0x5d8fc9][k], 0, 0.26, -0.72, { rx: 0.1 }).K(0.97, 0.08, 1.25, m[1], 0, 0.22, 0.32);
        if (m[2] !== null) A.flach(m[2], 0, 0.32, 0.95, 1.22, 0.266);
      });
    });
    M.teddy(R, 39.0, 0.24, 2.05, 1.4, 0xb98a55); M.teddy(R, 40.2, 0.26, 3.05, 1.2, 0xf3ece0); M.pferdchen(R, 40.1, 0.27, 1.0, 1.0, 0x8a5a33, 1.0);
    hindernis(38.6, 0.5, 40.65, 3.5);
    M.lichter(R, 38.85, 0.4, 38.85, 3.5, 1.9, 11);
    M.bild(R, 15, 38.6, 1.5, -0.6, 0.6, 0.6, Math.PI / 2, 0xfffaf0);
    // Bücherbord unter der Dachschräge, Sitzsäcke zum Lesen
    M.regal(R, 40.4, -1.3, 0, 2.2, 0.95, HOLZ); hindernis(39.2, -1.5, 41.6, -1.05);
    M.tischlampe(R, 39.6, 1.0, -1.3, 0xf6a93b);
    M.sitzsack(R, 41.6, -0.2, 0x2a9d8f); M.sitzsack(R, 40.9, 0.0, 0xe9c46a); block(41.25, -0.1, 1.1, 0.5);
    // Spielteppich mit niedrigem Tisch, Brettspiel und Sitzkissen
    R.A.flach(11, 44.2, 1.0, 3.0, 3.0, 0.055);
    R.S.K(0.9, 0.06, 0.9, HOLZ_H, 44.2, 0.34, 1.0).K(0.7, 0.32, 0.7, HOLZ, 44.2, 0.16, 1.0); R.A.flach(12, 44.2, 1.0, 0.7, 0.7, 0.375); block(44.2, 1.0, 0.9, 0.9);
    [[43.3, 1.0, 0xe84393], [45.1, 1.1, 0x2e86c1], [44.2, 1.95, 0xf1c40f], [44.3, 0.1, 0x27ae60]].forEach(function (k) { R.S.W(0.26, 0.28, 0.12, k[2], k[0], 0.06, k[1], null, 12); });
    // Deckenhöhle: ein Zelt aus bunten Tüchern mit Kissen und Laterne darin
    R.an(46.6, 2.45, 0, function (S, L) {
      S.nimm(new THREE.ConeGeometry(1.05, 1.7, 6, 1, true, 0.55, 5.2), 0xf1e3c0, 0, 0.85, 0).nimm(new THREE.ConeGeometry(1.07, 0.5, 6, 1, true, 0.55, 5.2), 0xe76f51, 0, 0.25, 0);
      for (var k = 0; k < 6; k++) S.K(0.03, 2.05, 0.03, HOLZ_D, Math.sin(k * 1.047) * 0.5, 0.98, Math.cos(k * 1.047) * 0.5, { rx: -Math.cos(k * 1.047) * 0.52, rz: Math.sin(k * 1.047) * 0.52 });
      S.K(0.9, 0.08, 0.9, 0x8e44ad, 0, 0.05, 0.1).Ku(0.16, 0xe84393, -0.2, 0.16, 0.15, { sy: 0.6 }).Ku(0.16, 0xf1c40f, 0.2, 0.16, 0.0, { sy: 0.6 });
      L.W(0.06, 0.06, 0.14, 0xffc24a, 0, 0.2, 0.5, null, 8); S.W(0.07, 0.07, 0.03, EISEN, 0, 0.12, 0.5, null, 8).W(0.07, 0.03, 0.05, EISEN, 0, 0.3, 0.5, null, 8);
    });
    hindernis(45.8, 1.75, 47.4, 3.5);
    M.bild(R, 9, 49.4, 1.5, 2.4, 0.9, 0.9, -Math.PI / 2);
    M.truhe(R, 46.6, -1.15, 0, 0xc0623a); block(46.6, -1.15, 1.0, 0.6);
    M.teddy(R, 46.6, 0.66, -1.15, 0.2, 0xd9b96a);
    R.S.W(0.16, 0.2, 0.05, HOLZ_D, 45.5, 0.025, -1.1, null, 10).W(0.02, 0.02, 0.4, HOLZ_D, 45.5, 0.22, -1.1, null, 6).Ku(0.2, 0x5d8fc9, 45.5, 0.56, -1.1).Ku(0.08, 0x4f9a3f, 45.58, 0.62, -0.96).Ku(0.07, 0x4f9a3f, 45.4, 0.5, -0.95);   // Globus
    M.wimpel(R, 38.65, 0.3, 49.35, 0.3, 2.4, 24);
    T.glas[1] = R.fertig();
    ziel = null;
    MODELLE3D.setze('gaestehaus', T.huelle, { x: 44, z: 0, y: -TIEF, dreh: Math.PI, masse: [12.0, H.hoehe, 8.1], fertig: schieferdach });
    // Schild „Sonnenschein“ auf dem runden Brett, das am Verandadach hängt (beidseitig)
    var schild = BAU.tafel('Sonnenschein', 0.24, { grund: null, farbe: '#fff1b8', schrift: 48 });
    schild.position.set(43.02, 2.93 - TIEF, -3.2); schild.rotation.y = Math.PI; T.huelle.add(schild);
    teile.gast = T;
  }
  // Das Dach vom Gästehaus ist im Modell fast schwarz. Hier wird nur das Dunkle zu blaugrauem Schiefer aufgehellt, der Rest bleibt.
  function schieferdach(gr, k) {
    k.traverse(function (t) {
      if (!t.isMesh) return;
      t.material = t.material.clone();
      t.material.onBeforeCompile = function (sh) {
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat dkl = 1.0 - smoothstep(0.02, 0.075, dot(diffuseColor.rgb, vec3(0.33)));\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 3.2 + vec3(0.05, 0.075, 0.10), dkl);');
      };
      t.material.customProgramCacheKey = function () { return 'schiefer'; };
    });
  }
  // Schilder mit den Namen der Ferienkinder über ihren Betten
  function zeigeNamen(liste) {
    var T = teile.gast; if (!T || liste.join() === namen.join()) return;
    namen = liste.slice();
    T.schilder.children.slice().forEach(function (s) { T.schilder.remove(s); s.material.map.dispose(); s.material.dispose(); s.geometry.dispose(); });
    liste.forEach(function (n, i) {
      if (!n || !BETTEN[i]) return;
      var t = BAU.tafel(n, 0.3, { grund: '#fff3c4', farbe: '#7a3b12', schrift: 44 });
      t.rotation.set(-Math.PI / 2.6, 0, 0, 'YXZ'); t.position.set(BETTEN[i][0], 1.95, BETTEN[i][1] - 1.05); T.schilder.add(t);
    });
  }

  // Der Hof zwischen den Häusern: Kies, langer Tisch, Wäscheleine, Gemüsegarten
  function baueHof(szene) {
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    NATUR.saum(szene, 36.5, -16.7, 51.5, -6.1, 0xd9c9a3, 0.0206);                                   // Kies
    NATUR.saum(szene, GAST.treppe - 0.8, GAST.veranda - 3.4, GAST.treppe + 0.8, GAST.veranda - 0.05, 0xd9c9a3, 0.0207, { weit: 0.5 });              // Weg zur Treppe vom Gästehaus
    NATUR.saum(szene, 24, -12.8, 37, -11.2, 0xd9c9a3, 0.0205, { weit: 0.6 });                                 // Weg vom Wohnhaus herüber
    tischMitBaenken(S, HOFTISCH[0], HOFTISCH[1], 3.2, HOLZ);
    hindernis(HOFTISCH[0] - 2.23, HOFTISCH[1] - 0.23, HOFTISCH[0] - 1.65, HOFTISCH[1] + 0.23);      // euer Stuhl am Kopfende (js/tisch.js)
    hindernis(HOFTISCH[0] - 1.65, HOFTISCH[1] - 0.95, HOFTISCH[0] + 1.65, HOFTISCH[1] + 0.95);
    // am anderen Tischende: Omas Stuhl und der Hochstuhl vom kleinen Mats, dahinter ein großer Kübel mit Blumen
    TISCH.stuhlFuer(S, HOFTISCH[0] + 2.02, HOFTISCH[1], 0x9a6fa8); hindernis(HOFTISCH[0] + 1.8, HOFTISCH[1] - 0.23, HOFTISCH[0] + 2.25, HOFTISCH[1] + 0.23);
    TISCH.hochstuhl(S, HOFTISCH[0] + 1.8, HOFTISCH[1] - 0.75, -Math.PI / 2 + 0.75); hindernis(HOFTISCH[0] + 1.6, HOFTISCH[1] - 0.95, HOFTISCH[0] + 2.0, HOFTISCH[1] - 0.55);
    [[47.6, -9.6]].forEach(function (p) { S.W(0.3, 0.24, 0.45, 0xc0623a, p[0], 0.23, p[1], null, 12).Ku(0.32, 0x4f9a3f, p[0], 0.65, p[1]).Ku(0.08, 0xe84393, p[0] - 0.15, 0.85, p[1] + 0.1).Ku(0.08, 0xffffff, p[0] + 0.12, 0.9, p[1] - 0.1).Ku(0.08, 0xf1c40f, p[0], 0.95, p[1] + 0.15); C.kreise.push([p[0], p[1], 0.35, 0, 0]); });
    // Wäscheleine mit Wäsche
    [[53, -9.5], [57, -9.5]].forEach(function (p) { S.W(0.05, 0.06, 2.0, HOLZ_D, p[0], 1.0, p[1], null, 8); C.kreise.push([p[0], p[1], 0.12, 0, 0]); });
    S.W(0.008, 0.008, 4.0, 0xffffff, 55, 1.9, -9.5, { rz: Math.PI / 2 }, 4);
    [[53.6, 0xffffff, 0.5], [54.3, 0xe84393, 0.4], [55.0, 0x2e86c1, 0.6], [55.8, 0xf1c40f, 0.45], [56.4, 0xffffff, 0.35]].forEach(function (w) { S.K(w[2], 0.5, 0.02, w[1], w[0], 1.62, -9.5); });
    // Bank vor dem Bauernhaus
    S.K(1.6, 0.07, 0.4, HOLZ, BAUER.tuer + 3.5, 0.45, BAUER.z1 + 0.55).K(0.08, 0.42, 0.34, HOLZ_D, BAUER.tuer + 2.85, 0.21, BAUER.z1 + 0.55).K(0.08, 0.42, 0.34, HOLZ_D, BAUER.tuer + 4.15, 0.21, BAUER.z1 + 0.55);
    hindernis(BAUER.tuer + 2.6, BAUER.z1 + 0.25, BAUER.tuer + 4.4, BAUER.z1 + 0.85);
    // Wegweiser am Weg vom Hofplatz
    var hof = S.fertig(szene, holzMat()); hof.receiveShadow = true;
    var w = BAU.wegweiser('🏡 Bauernhaus · ☀️ Gästehaus', { hoehe: 0.42 }); w.position.set(34.2, 0, -12.9); w.rotation.y = -Math.PI / 2; szene.add(w);
    C.kreise.push([34.2, -12.9, 0.3, 0, 0]);
    // Veranda vom Gästehaus: Pfosten und Geländer stehen im Weg, die Treppe in der Mitte ist frei
    hindernis(GAST.x0, GAST.veranda - 0.15, GAST.treppe - 0.75, GAST.veranda + 0.15); hindernis(GAST.treppe + 0.75, GAST.veranda - 0.15, GAST.x1, GAST.veranda + 0.15);
    hindernis(GAST.x0 - 0.15, GAST.veranda, GAST.x0 + 0.15, GAST.z0); hindernis(GAST.x1 - 0.15, GAST.veranda, GAST.x1 + 0.15, GAST.z0);
  }

  // Fenster, die abends leuchten (ein paar helle Rechtecke vor den Fenstern der Modelle)
  var licht = null, lichtMat = null;
  function baueLicht(szene) {
    var L = new STUBEN.Sammler(); L.ort(0, 0, 0);
    // Bauernhaus, Südseite (zum Hof): Fenster unten und oben (Stellen am Modell nachgemessen)
    var zb = BAUER.z1 + 0.06, zg = GAST.z0 - 0.06;
    [40.3, 46.4, 49.05].forEach(function (x) { L.K(0.62, 0.72, 0.02, 0xffd98a, x, 1.9 - TIEF, zb); });
    [41.0, 44.3, 48.3].forEach(function (x) { L.K(0.62, 0.72, 0.02, 0xffd98a, x, 3.65 - TIEF, zb); });
    // Gästehaus, Nordseite (zur Veranda)
    [40.47, 45.85, 48.4].forEach(function (x) { L.K(0.66, 0.78, 0.02, 0xffd98a, x, 2.4 - TIEF, zg); });
    L.Ku(0.1, 0xffe9a8, 44.78, 2.6 - TIEF, GAST.z0 - 0.25).Ku(0.13, 0xffe9a8, BAUER.tuer + 0.9, 2.3 - TIEF, BAUER.z1 + 0.45);   // Lampen an den Türen
    lichtMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 });
    licht = L.fertig(szene, lichtMat); licht.castShadow = false; licht.receiveShadow = false; licht.visible = false;
  }

  // ---------- Stockwerke ----------
  // Figuren stehen auf dem Hof immer auf Höhe 0. Deshalb liegen beide Stockwerke an derselben Stelle,
  // und es wird nur getauscht, was man sieht und was im Weg steht.
  var stockVon = { bauer: 0, gast: 0 };
  function haengeAus(liste) { for (var i = C.waende.length - 1; i >= 0; i--) if (liste.indexOf(C.waende[i]) >= 0) C.waende.splice(i, 1); }
  function setzeStock(haus, n) {
    if (stockVon[haus] === n) return;
    haengeAus(hind[haus][stockVon[haus]]);
    stockVon[haus] = n;
    hind[haus][n].forEach(function (w) { C.waende.push(w); });
    innenDa = '';                                            // beim nächsten Bild neu entscheiden, was man sieht
  }
  function steige(haus, n) {
    // n = 0 unten, 1 oben, 2 Keller. Aus dem Keller kommt man an der Luke in der Küche heraus
    var Tr = TREPPE[haus], p = n === 2 ? Tr.keller.unten : n ? Tr.oben : stockVon[haus] === 2 ? Tr.keller.oben : Tr.unten;
    setzeStock(haus, n);
    C.S.x = p[0]; C.S.z = p[1]; C.S.tempo = 0;
  }
  function stock() { var wo = C ? imHaus(C.S.x, C.S.z) : null; return wo ? stockVon[wo] : 0; }
  // Ist diese Stelle gerade nicht zu sehen, weil die Spielerin im selben Haus im anderen Stockwerk ist? (Ferienkinder und Gepäck stehen unten.)
  function verdeckt(x, z) { var wo = imHaus(x, z); return !!wo && stockVon[wo] > 0 && imHaus(C.S.x, C.S.z) === wo; }

  function baue(ctx) {
    C = ctx; teile = {}; namen = []; innenDa = null;
    hind = { bauer: [[], [], []], gast: [[], []] }; stockVon = { bauer: 0, gast: 0 }; ziel = null;
    var s = ctx.szene;
    baueBauernhaus(s);
    baueGaestehaus(s);
    baueHof(s);
    TISCH.baue(ctx, { hof: { mitte: HOFTISCH, lang: 3.2, eltern: s }, kueche: { mitte: KUECHENTISCH, lang: 2.8, eltern: teile.bauer.stock[0] } });
    baueLicht(s);
    FAMILIE.baue(ctx); MITHELFEN.baue(ctx); PARTY.baue(ctx); KELLER.start(ctx); GARTEN.baue(ctx); GEBURTSTAG.baue(ctx);
    ['bauer', 'gast'].forEach(function (id) { hind[id][0].forEach(function (w) { C.waende.push(w); }); });
    // eine warme Lampe für drinnen: Sie brennt nur abends und nur, wenn man in einem der Häuser ist
    lampe = new THREE.PointLight(0xffc27a, 0, 16, 1.4); lampe.visible = false; s.add(lampe);
  }

  // ---------- Was man sieht ----------
  // x, z = wo die Spielerin ist; vonAussen = man schaut von weit weg (dann sind alle Häuser zu)
  var innenDa = null;
  function sicht(x, z, vonAussen) {
    var da = imHaus(x, z);
    ['bauer', 'gast'].forEach(function (id) { if (da !== id && stockVon[id]) setzeStock(id, 0); });      // wer nicht mehr im Haus ist, ist auch nicht mehr oben
    var wo = vonAussen ? null : da, marke = wo ? wo + stockVon[wo] : null;
    if (marke === innenDa) return;
    innenDa = marke;
    ['bauer', 'gast'].forEach(function (id) {
      var T = teile[id]; if (!T) return;
      T.huelle.visible = wo !== id;
      T.stock.forEach(function (g, k) { g.visible = wo === id && stockVon[id] === k; });
    });
  }
  // jedes Bild: Lichter, Fenster und gedeckter Tisch
  function schritt(dt) {
    if (!licht) return;
    var h = d.stunde, dunkel = h >= 19.3 || h < 6.5;
    licht.visible = dunkel && h < 23 && !innenDa;          // drinnen sieht man die Fenster von außen nicht
    if (!essenszeit() && FAMILIE.mittag()) TISCH.schritt(dt, 'kueche', 'abend');        // mittags isst die Familie in der Küche
    else TISCH.schritt(dt, essOrt(), essenszeit());
    MITHELFEN.schritt(dt); FAMILIE.schritt(dt); PARTY.schritt(dt); KELLER.schritt(dt); GARTEN.schritt(dt); GEBURTSTAG.schritt(dt); if (teile.bauer && teile.bauer.spielzeug) teile.bauer.spielzeug.visible = !PARTY.offen();
    var hh = HEUHOTEL.lampe(); if (hh && !innenDa) { lampe.visible = true; lampe.position.set(hh[0], hh[1], hh[2]); lampe.intensity = hh[3]; return; }      // oben im Heuhotel
    if (!innenDa) { if (lampe.visible) lampe.visible = false; return; }
    // Hinter den Fenstern wird es abends dunkel …
    var tag = Math.max(0, Math.min(1, h < 12 ? (h - 5.5) / 1.5 : (20.5 - h) / 2)), hell = 0.16 + 0.84 * tag;
    var wo = innenDa.slice(0, -1), T = teile[wo];
    T.glas.forEach(function (m) { if (m) m.color.setScalar(hell); });
    // … und drinnen geht die Lampe an
    var an = Math.max(0, Math.min(1, h < 12 ? (7.2 - h) / 1.2 : (h - 18.3) / 1.4));
    lampe.visible = an > 0.02;
    if (lampe.visible) {
      var H = wo === 'bauer' ? BAUER : GAST;
      lampe.position.set((H.x0 + H.x1) / 2, 2.6, (H.z0 + H.z1) / 2 + 0.6); lampe.intensity = 1.5 * an;
    }
    if (innenDa === 'bauer2') { lampe.visible = true; lampe.position.set(44, 2.2, KELLER.offen() ? -23.6 : -22.4); lampe.intensity = KELLER.offen() ? 1.5 : 1.1; }        // im Keller brennt immer Licht
    var nur = PARTY.lampe(); if (nur) { lampe.visible = true; lampe.position.set(nur[0], nur[1], nur[2]); lampe.intensity = nur[3]; if (PARTY.dunkel()) T.glas.forEach(function (m) { if (m) m.color.setRGB(0.05, 0.07, 0.16); }); }      // Taschenlampe bei der Übernachtungsparty
  }

  // ---------- Knöpfe ----------
  var keksTag = 0, warmTag = 0;
  function satz(name) { return (REDEN.SAETZE.lotte || {})[name] || ''; }
  function zettel(kopf, text, knopf) { C.karte('<h2>' + kopf + '</h2><div class="text">' + text + '</div>', [{ text: knopf || 'Schön!', aktion: function () { C.frei(); } }], true); }
  function aktionen(vor, S, P) {
    if (essenszeit() && !(essOrt() === 'kueche' && stock())) TISCH.aktionen(vor, S, essOrt(), essenszeit());      // Frühstück und Abendbrot (js/tisch.js)
    MITHELFEN.aktionen(vor, S, P); PARTY.aktionen(vor, S, P); GARTEN.aktionen(vor, S, P); GEBURTSTAG.aktionen(vor, S, P);
    var wo = imHaus(S.x, S.z); if (!wo || S.reitet || P) return;
    var oben = stockVon[wo] === 1, Tr = TREPPE[wo], h = d.stunde;
    if (stockVon[wo] === 2) { vor(Tr.keller.unten[0], Tr.keller.unten[1], 1.3, '🪜 Nach oben in die Küche', function () { steige(wo, 0); }); KELLER.aktionen(vor); return; }
    if (!oben && wo === 'bauer') {
      var nK = VORRAT.korbZahl(); vor(Tr.keller.oben[0], Tr.keller.oben[1], 1.35, nK ? '🧺 Mit dem Korb in den Keller gehen' : '🪜 In den Vorratskeller gehen', function () { steige(wo, 2); });
      vor(43.9, -24.55, 1.2, VORRAT.zettelBereit() ? '👩‍🍳 Mama die Sachen aus dem Korb geben' : '📝 Mamas Zettel lesen', function () { VORRAT.zeigeZettel(C); });
    }
    if (!oben) vor(Tr.unten[0], Tr.unten[1], 1.3, '🪜 Nach oben gehen', function () { steige(wo, 1); });
    else vor(Tr.oben[0], Tr.oben[1], 1.3, '🪜 Nach unten gehen', function () { steige(wo, 0); });
    if (wo === 'bauer' && !oben) {
      vor(41.9, -23.95, 1.1, '🔥 Am Kachelofen aufwärmen', function () {
        var neu = warmTag !== KALENDER.tag(); warmTag = KALENDER.tag(); if (neu) PERSONEN.freund('lotte', 1);
        zettel('🔥 Am Kachelofen', 'Du setzt dich auf die Ofenbank. Die Kacheln sind herrlich warm, und Minka schnurrt neben dir.' + (WETTER.regnet() ? ' Draußen prasselt der Regen ans Fenster.' : ''), 'Gemütlich!');
      });
      vor(49.75, -23.6, 1.1, '🍪 Einen Keks naschen', function () {
        if (keksTag === KALENDER.tag()) { zettel('🍪 Die Keksdose', 'Einen Keks hattest du heute schon. Die anderen sind für morgen!', 'Na gut'); return; }
        keksTag = KALENDER.tag();
        zettel('🍪 Die Keksdose', d.gebacken ? 'In der roten Dose liegen die Kekse, die ihr zusammen gebacken habt. Selbst gemacht schmeckt am allerbesten!' : 'In der roten Dose liegen Haferkekse, die Lottes Mama gebacken hat. Du nimmst dir einen. Mmh!', 'Lecker!');
      });
    }
    if (wo === 'bauer' && oben) {
      vor(49.45, -21.5, 1.1, '📖 In Lottes Pferdebuch blättern', function () {
        var seiten = ['Ein Pferd schläft am Tag nur wenige Stunden, und oft im Stehen.', 'Pferde können fast rundherum sehen, ohne den Kopf zu drehen. Nur genau hinter sich sehen sie nichts.',
          'Ein Fohlen steht schon in der ersten Stunde nach der Geburt auf eigenen Beinen.', 'Mit ihren Ohren zeigen Pferde, wie es ihnen geht: gespitzt heißt neugierig, angelegt heißt „Lass mich!“.',
          'Pferde erkennen Menschen wieder, auch nach vielen Jahren.'];
        zettel('📖 Lottes Pferdebuch', 'Du schlägst das dicke Buch auf dem Schreibtisch auf. Dort steht:<br><br><i>' + seiten[(KALENDER.tag() + Math.floor(h)) % seiten.length] + '</i>', 'Spannend!');
      });
      vor(45.25, -19.6, 1.0, '🐴 Das Schaukelpferd anstupsen', function () { zettel('🐴 Das Schaukelpferd', 'Du stupst das alte Schaukelpferd an. Es wippt leise knarrend hin und her. Darauf hat Lotte reiten gelernt, als sie ganz klein war.'); });
    }
    if (wo === 'gast' && oben) {
      vor(43.0, -0.35, 1.0, '🔭 Durch das Fernrohr schauen', function () {
        var nacht = h >= 20.5 || h < 5.5, text = WETTER.regnet() ? 'Regentropfen laufen über die Scheibe. Dahinter siehst du nur graue Wolken über dem Hof.'
          : nacht ? 'Über dem Hof funkeln tausend Sterne. Du findest den Großen Wagen, genau wie auf der Sternenkarte an der Wand.'
            : h >= 18.5 ? 'Die Sonne geht hinter dem Stall unter. Der Himmel leuchtet orange und rosa.'
              : 'Du siehst den ganzen Hof: den Stall, die Koppel und weit hinten die Hügel. Auf der Weide grasen die Pferde.';
        zettel('🔭 Das Fernrohr', text);
      });
      vor(41.0, 2.0, 1.1, '🧸 Ins Matratzenlager kuscheln', function () { zettel('🧸 Der Kuschelboden', 'Du lässt dich zwischen die Kissen und Kuscheltiere fallen. Unter dem Dach ist es warm und still. Hier erzählen sich die Ferienkinder abends Geheimnisse.', 'Gemütlich!'); });
    }
  }
  return {
    plaetze: plaetze, BAUER: BAUER, GAST: GAST, HOFTISCH: HOFTISCH, KUECHENTISCH: KUECHENTISCH, BETTEN: BETTEN, GEPAECK: GEPAECK, SPIELPLAETZE: SPIELPLAETZE, TREPPE: TREPPE,
    ABENDBROT: ABENDBROT, ABEND_ENDE: ABEND_ENDE, FRUEHSTUECK: FRUEHSTUECK, FRUEH_ENDE: FRUEH_ENDE, GESCHICHTE_AB: GESCHICHTE_AB, GESCHICHTE_BIS: GESCHICHTE_BIS,
    GAST_TUER_AUSSEN: GAST_TUER_AUSSEN, GAST_VERANDA: GAST_VERANDA, GAST_TUER_INNEN: GAST_TUER_INNEN,
    baue: baue, sicht: sicht, schritt: schritt, aktionen: aktionen, imHaus: imHaus, rausWeg: rausWeg, reinWeg: reinWeg,
    essOrt: essOrt, essPlaetze: essPlaetze, essenszeit: essenszeit, zeigeNamen: zeigeNamen, satz: satz,
    stock: stock, verdeckt: verdeckt, steige: steige,
    offen: function (haus) { return !!innenDa && innenDa.slice(0, -1) === haus; },              // schaut man gerade in dieses Haus hinein?
    hindernisse: function (haus, n) { return hind[haus][n]; },
    test: { waende: function () { return C.waende; }, hind: function () { return hind; } }      // nur zum Prüfen im Test-Browser
  };
})();
