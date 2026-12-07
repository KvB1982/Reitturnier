// ============================================================
//  STALLBAU  -  Stufe 3 Teil 4: Wie geht es mit dem jungen Pferd weiter?
//
//  Ist das Ausbildungsheft voll (js/aufzucht.js), fragt Lotte: Soll es bleiben
//  oder bekommt es ein neues Zuhause?
//  • Bleiben: Hinter dem Stall wird ein neuer Flügel mit drei Boxen gebaut (zwei Spieltage
//    Baustelle, jeden Tag einmal „Beim Bauen helfen“, dann Richtfest). Danach Box einstreuen,
//    Namensschild aussuchen, einziehen. Dann ist es ein Stallpferd wie alle anderen
//    (die ersten 7 Tage nur Schritt und Trab).
//  • Neues Zuhause: Eine von drei Familien auf den Bauernhöfen im Land nimmt es. Man packt eine
//    Abschiedstasche, am nächsten Morgen kommt die Familie mit Auto und Anhänger. Danach kommen
//    alle 3 bis 4 Tage Postkarten in den Briefkasten am Wohnhaus, und man kann es draußen
//    auf der Weide seines Hofs besuchen.
//  Ist wieder Platz, bietet die Tierärztin ein neues Fohlen an (js/zucht.js).
//
//  Gespeichert wird in STAND.daten.stallbau (der Flügel) und STAND.daten.zuhause (je Pferd).
// ============================================================
var STALLBAU = (function () {
  'use strict';
  var H = null;                                   // der Hof (ctx aus js/hof.js)

  // ---------- Zahlen zum Einstellen ----------
  var FL = { x0: -12, x1: 0, z0: -11.5, z1: -6.5 };   // der neue Flügel: vorn (Norden) bei z0, hinten an der Nordwand des Stalls
  var BOX_X = [-10, -6, -2], ERSTE_BOX = 6;
  var BAU_TAGE = 2;                               // so lange steht die Baustelle
  var JUNG_TAGE = 7;                              // so lange nur Schritt und Trab nach dem Einzug
  var POST_ABSTAND = [3, 4];                      // alle 3 bis 4 Spieltage eine Postkarte
  var ABHOL_AB = 9, ABHOL_BIS = 18;               // so lange wartet die Familie am Abholtag
  var GESPANN = { x: 21.3, z: -21.5 };            // dort steht das Auto der Familie (Zufahrt), Nase nach Norden
  var BRIEF = { x: 16.3, z: -13.1 };              // Briefkasten am Wohnhaus
  var HILFE = { x: -6, z: -13.4 };                // hier hilft man beim Bauen
  var LOHN = { hilfe: 2, richtfest: 8, einzug: 10, besuch: 3 };

  // Die drei Familien. hof = Name aus LAND.HOEFE (js/land.js), dort steht das Pferd dann auf der Weide.
  var FAMILIEN = [
    { id: 'lindner', hof: 'Hof Lindner', wer: 'Familie Lindner', farbe: 0x2e6fb0, bild: '👨‍👩‍👧',
      text: 'Mama, Papa und Ida (9) haben einen großen Hof mit Kühen. Ida reitet seit zwei Jahren und wünscht sich ein eigenes Pferd, mit dem sie über die Felder reiten kann.',
      gruss: 'Ida', hof2: 'auf dem Hof Lindner' },
    { id: 'sonnenhof', hof: 'Sonnenhof', wer: 'Reitschule Sonnenhof', farbe: 0xc0392b, bild: '🏇',
      text: 'Frau Peters leitet eine kleine Reitschule. Dort lernen viele Kinder reiten. Ein junges, freundliches Pferd hätte jeden Tag Besuch und viele Freunde.',
      gruss: 'Frau Peters und die Reitschulkinder', hof2: 'in der Reitschule Sonnenhof' },
    { id: 'brinkmann', hof: 'Hof Brinkmann', wer: 'Oma Brinkmann', farbe: 0xb8bec4, bild: '👵',
      text: 'Oma Brinkmann hatte ihr Leben lang Pferde. Ihr altes Pony Moritz ist allein auf der Weide und braucht dringend einen Freund. Sie hat viel Zeit zum Kuscheln.',
      gruss: 'Oma Brinkmann und Moritz', hof2: 'bei Oma Brinkmann' }
  ];
  var HALFTER = [['#e84393', 'rosa'], ['#1f6fd0', 'blau'], ['#27ae60', 'grün'], ['#f1c40f', 'gelb']];
  var LECKERLI = [['🥕', 'Möhren'], ['🍎', 'Äpfel'], ['🍪', 'Pferdekekse']];
  var SCHILDER = [['#7a3b12', '#fff6e0', 'Holz'], ['#1f6fd0', '#ffffff', 'Blau'], ['#e84393', '#ffffff', 'Rosa'], ['#2f7d3a', '#ffffff', 'Grün']];
  // Postkarten: Bild (POSTKARTEN_BILDER in modelle/postkarten.js) und Text. {name} = Pferd, {gruss} = wer schreibt.
  var KARTEN = [
    ['weide', 'Liebe Grüße von der Weide! {name} hat sich gut eingelebt und frisst den ganzen Tag Gras. Am liebsten steht {name} unter dem großen Baum. Viele Grüße, {gruss}'],
    ['reitplatz', 'Stell dir vor: {name} ist heute zum ersten Mal über ein kleines Hindernis gesprungen! Ganz mutig. Wir haben alle geklatscht. Deine {gruss}'],
    ['strand', 'Wir waren mit {name} am Meer! Erst war das Wasser ganz schön unheimlich, dann ist {name} durch die Wellen getrabt. Salzige Grüße, {gruss}'],
    ['herbstwald', 'Heute sind wir durch den Wald geritten. {name} hat in jeden Laubhaufen geschnuppert. Wir denken an dich! {gruss}'],
    ['bauernhof', '{name} hat einen neuen Freund: den Hofhund. Die beiden laufen zusammen am Zaun entlang. Komm uns doch mal besuchen! {gruss}'],
    ['winter', 'Bei uns ist es kalt geworden. {name} hat eine warme Decke bekommen und steht nachts im Stall. Ganz gemütlich! Herzliche Grüße, {gruss}'],
    ['abend', 'Jeden Abend holen wir {name} von der Weide. Das geht ganz brav am Strick. Das hast du toll beigebracht! Danke, {gruss}'],
    ['bach', 'Heute waren wir am Bach. {name} hat getrunken und dann mit dem Huf ins Wasser gepatscht. Alle waren nass! {gruss}']
  ];

  // ---------- Spielstand ----------
  function tag() { return KALENDER.tag(); }
  function stunde() { return KALENDER.stunde(); }
  function esc(t) { return KERN.esc(t); }
  function bau() { var s = STAND.daten; if (!s.stallbau) s.stallbau = { fluegel: null, ab: 0, hilfe: {}, richtfest: false }; return s.stallbau; }
  function zh(id) { var s = STAND.daten; s.zuhause = s.zuhause || {}; if (id === undefined) return s.zuhause; return s.zuhause[id] || (s.zuhause[id] = {}); }
  function post() { var s = STAND.daten; return s.post || (s.post = { karten: [], neu: 0 }); }
  function satz(name) { return (REDEN.SAETZE.lotte || {})[name] || ''; }
  function sprich(name) { REDEN.liesVor(satz(name), name, 'lotte'); }
  function still() { REDEN.liesVor('', '', 'lotte'); }
  function familie(id) { return FAMILIEN.filter(function (f) { return f.id === id; })[0] || FAMILIEN[0]; }
  function fertig() { return bau().fluegel === 'fertig'; }
  function name(id) { var p = PFERDE.hol(id); return p ? p.name : 'dein Pferd'; }

  // Die jungen Pferde, deren Heft voll ist und die noch nicht entschieden sind
  function zoeglinge() { return typeof AUFZUCHT !== 'undefined' && AUFZUCHT.zoeglinge ? AUFZUCHT.zoeglinge() : []; }
  function reif(z) { var p = PFERDE.hol(z.id); return !!p && p.ausbildung >= 1; }
  function offen() { return zoeglinge().filter(function (z) { return reif(z) && !zh(z.id).wahl; }); }
  function mitWahl(w) { return zoeglinge().filter(function (z) { return zh(z.id).wahl === w; }); }
  // Pferde, die im Flügel wohnen (Register-Box 6 bis 8)
  function bewohner() { return PFERDE.fluegel(); }
  function freieBoxen() {
    var belegt = {}; bewohner().forEach(function (p) { belegt[p.box] = true; });
    mitWahl('bleiben').forEach(function (z) { var e = zh(z.id).einzug; if (e && e.box) belegt[e.box] = true; });
    return [0, 1, 2].map(function (k) { return ERSTE_BOX + k; }).filter(function (nr) { return !belegt[nr]; });
  }
  // Ist Platz für ein neues Fohlen? (die Tierärztin fragt, js/zucht.js)
  function platzFuerFohlen() { return bewohner().length + mitWahl('bleiben').length < 3; }

  // ============================================================
  //  Der Flügel: Baustelle und fertiger Bau
  // ============================================================
  var baustelle = null, fluegel = null, dachF = null, stapel = null, sperre = null, wandListe = [], richtKranz = null;
  var boxen = [];                                 // die drei Boxen (kommen bei fertigem Flügel in ctx.boxen)
  var MAT = null;
  function mat() { return MAT || (MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); }
  function weg(m) { if (!m) return; if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); }
  var HOLZ = 0x9a6b3f, HOLZ_D = 0x7a4a2a, HOLZ_H = 0xc9a06a, WAND = 0xe9dcc3, BETON = 0xa7a39a, EISEN = 0x6b6f76, ROT = 0xa9432f;

  // Wie weit ist die Baustelle? 0 = Fundament und Gerüst, 1 = Wände, 2 = Dachstuhl mit Richtkranz
  function stufe() { var b = bau(); return b.fluegel === 'bau' ? Math.max(0, Math.min(BAU_TAGE, tag() - b.ab)) : -1; }

  function baueBaustelle(st) {
    weg(baustelle); baustelle = null;
    if (richtKranz) { H.szene.remove(richtKranz); richtKranz = null; }
    if (st < 0) { if (stapel) stapel.visible = false; return; }
    var S = STUBEN.Sammler(), y0 = 0.22, i, x;
    S.ort(0, 0, 0);
    S.K(FL.x1 - FL.x0 + 0.4, 0.22, FL.z1 - FL.z0 + 0.3, BETON, (FL.x0 + FL.x1) / 2, 0.11, (FL.z0 + FL.z1) / 2 - 0.1);     // Fundament
    // Gerüst vorn und an den Seiten: Stangen, Bretter, Querstreben
    var gz = FL.z0 - 0.9;
    for (x = FL.x0 - 0.6; x <= FL.x1 + 0.7; x += 2.1) {
      S.W(0.05, 0.05, 3.4, 0x9aa0a6, x, 1.7, gz); S.W(0.05, 0.05, 3.4, 0x9aa0a6, x, 1.7, gz - 1.0);
    }
    [1.2, 2.5].forEach(function (h) {
      S.K(FL.x1 - FL.x0 + 1.4, 0.05, 1.0, HOLZ_H, (FL.x0 + FL.x1) / 2, h, gz - 0.5);
      S.W(0.035, 0.035, FL.x1 - FL.x0 + 1.4, 0x9aa0a6, (FL.x0 + FL.x1) / 2, h + 0.9, gz, { rz: Math.PI / 2 });
    });
    [FL.x0 - 0.9, FL.x1 + 0.9].forEach(function (sx) { for (var z = FL.z0; z < FL.z1; z += 2.2) S.W(0.05, 0.05, 3.4, 0x9aa0a6, sx, 1.7, z); });
    // Pfosten der Wände
    for (x = FL.x0; x <= FL.x1 + 0.01; x += 2) S.K(0.16, st >= 1 ? 2.3 : 0.9, 0.16, HOLZ_D, x, y0 + (st >= 1 ? 1.15 : 0.45), FL.z0);
    if (st >= 1) {
      // Wände wachsen: Seitenwände und Trennwände, vorn die halben Bretterwände
      var hoch = st >= 2 ? 2.3 : 1.2;
      [FL.x0, FL.x1].forEach(function (wx) { S.K(0.18, hoch, FL.z1 - FL.z0, WAND, wx, y0 + hoch / 2, (FL.z0 + FL.z1) / 2); });
      [-8, -4].forEach(function (wx) { S.K(0.12, Math.min(hoch, 1.7), FL.z1 - FL.z0, HOLZ, wx, y0 + Math.min(hoch, 1.7) / 2, (FL.z0 + FL.z1) / 2); });
      BOX_X.forEach(function (xc) { [-1.4, 1.4].forEach(function (d) { S.K(1.2, Math.min(hoch, 1.4), 0.1, HOLZ, xc + d, y0 + Math.min(hoch, 1.4) / 2, FL.z0); }); });
    }
    if (st >= 2) {
      // Dachstuhl: Balken von vorn nach hinten, ein Firstbalken
      for (x = FL.x0; x <= FL.x1 + 0.01; x += 1.5) S.K(0.12, 0.16, FL.z1 - FL.z0 + 0.8, HOLZ_H, x, 2.62, (FL.z0 + FL.z1) / 2 - 0.2, { rx: Math.atan2(0.45, 5.5) });
      S.K(FL.x1 - FL.x0 + 0.4, 0.18, 0.18, HOLZ_H, (FL.x0 + FL.x1) / 2, 2.4, FL.z0);
      S.K(FL.x1 - FL.x0 + 0.4, 0.18, 0.18, HOLZ_H, (FL.x0 + FL.x1) / 2, 2.85, FL.z1 - 0.15);
    }
    baustelle = S.fertig(H.szene, mat());
    if (st >= 2) {
      // Richtkranz: ein grüner Kranz mit bunten Bändern ganz oben
      richtKranz = new THREE.Group(); richtKranz.position.set(-6, 3.6, FL.z1 - 0.4); H.szene.add(richtKranz);
      BAU.walze(0.04, 0.04, 1.2, HOLZ_D, richtKranz, 0, -0.5, 0, 6);
      var kr = BAU.netz(new THREE.TorusGeometry(0.42, 0.11, 6, 14), 0x2f7d3a, richtKranz, 0, 0.1, 0); kr.rotation.x = Math.PI / 2;
      for (i = 0; i < 6; i++) { var bd = BAU.kasten(0.05, 0.9, 0.02, [0xe84393, 0xf1c40f, 0x1f6fd0][i % 3], richtKranz, Math.cos(i) * 0.4, -0.35, Math.sin(i) * 0.4); bd.castShadow = false; }
    }
    if (!stapel) {
      stapel = new THREE.Group(); stapel.position.set(2.8, 0, -12.6); stapel.rotation.y = -0.3; H.szene.add(stapel);
      var alt = [BAU.kasten(2.2, 0.7, 1.0, HOLZ_H, stapel, 0, 0.35, 0)];
      MODELLE3D.setze('bretterstapel', stapel, { masse: [2.4, 1.2, 1.2], statt: alt });
    }
    stapel.visible = true;
  }

  // Eine Box im Flügel (gleiche Form wie die Boxen im Stall, js/hof.js baueStall)
  function neueBox(k) {
    var xc = BOX_X[k], v = 1, zVorn = FL.z0, zHinten = FL.z1;
    return { nr: ERSTE_BOX + k, xc: xc, v: v, zVorn: zVorn, zHinten: zHinten, zc: (zVorn + zHinten) / 2, pferd: null, mist: [], zu: true, fluegel: true,
      trog: [xc - 1.4, zHinten - v * 0.55], raufe: [xc + 1.4, zHinten - v * 0.5] };
  }
  function baueFluegel() {
    if (fluegel) return;
    var s = H.szene, S = STUBEN.Sammler(), x;
    S.ort(0, 0, 0);
    // Außenwände links und rechts, Rückwand ist die Nordwand des Stalls
    [FL.x0, FL.x1].forEach(function (wx) {
      S.K(0.2, 2.35, FL.z1 - FL.z0, WAND, wx, 1.175, (FL.z0 + FL.z1) / 2);
      S.K(0.2, 0.45, (FL.z1 - FL.z0) / 2, WAND, wx, 2.55, FL.z1 - (FL.z1 - FL.z0) / 4);
      S.K(0.24, 0.16, FL.z1 - FL.z0, HOLZ_D, wx, 0.08, (FL.z0 + FL.z1) / 2);
    });
    // Trennwände zwischen den Boxen
    [-8, -4].forEach(function (wx) { S.K(0.12, 1.7, FL.z1 - FL.z0, HOLZ, wx, 0.85, (FL.z0 + FL.z1) / 2); });
    // Balken über der Front
    S.K(FL.x1 - FL.x0 + 0.2, 0.2, 0.22, HOLZ_D, (FL.x0 + FL.x1) / 2, 2.3, FL.z0);
    // Trog und Heuraufe je Box
    BOX_X.forEach(function (xc) {
      var zt = FL.z1 - 0.55;
      S.K(0.9, 0.3, 0.5, EISEN, xc - 1.4, 0.75, zt); S.K(0.1, 0.6, 0.1, 0x55595f, xc - 1.75, 0.3, zt); S.K(0.1, 0.6, 0.1, 0x55595f, xc - 1.05, 0.3, zt);
      for (var st = 0; st < 6; st++) S.W(0.02, 0.02, 0.9, 0x55595f, xc + 1.0 + st * 0.16, 1.5, FL.z1 - 0.3 - 0.18 * -1 * -1, { rx: 0.35 }, 6);
      S.K(0.95, 0.05, 0.05, 0x55595f, xc + 1.4, 1.92, FL.z1 - 0.62);
    });
    // Laterne über jeder Tür
    BOX_X.forEach(function (xc) {
      var lz = FL.z0 - 0.2;
      S.K(0.04, 0.04, 0.2, 0x3a3a3a, xc, 2.22, FL.z0 - 0.1);                 // Haken am Balken
      S.K(0.03, 0.06, 0.03, 0x3a3a3a, xc, 2.17, lz);
      S.K(0.2, 0.05, 0.2, 0x3a3a3a, xc, 2.12, lz);                         // Deckel
      S.K(0.14, 0.18, 0.14, 0xffe9a8, xc, 2.0, lz);                        // Glas
      S.K(0.18, 0.04, 0.18, 0x3a3a3a, xc, 1.89, lz);                       // Boden
    });
    fluegel = S.fertig(s, mat());
    // Pultdach (eigene Form, wird ausgeblendet, wenn man drin ist)
    var D = STUBEN.Sammler(); D.ort(0, 0, 0);
    var tief = FL.z1 - FL.z0 + 1.0, neig = Math.atan2(0.5, tief);
    D.K(FL.x1 - FL.x0 + 0.8, 0.14, tief, ROT, (FL.x0 + FL.x1) / 2, 2.62, (FL.z0 + FL.z1) / 2 - 0.45, { rx: neig });
    for (x = FL.x0; x <= FL.x1 + 0.01; x += 0.5) D.K(0.03, 0.03, tief, 0x8f3626, x, 2.7, (FL.z0 + FL.z1) / 2 - 0.45, { rx: neig });
    dachF = D.fertig(s, mat());
    // Die drei Boxen: Front je Box eine Form (wird beim Pflegen ausgeblendet), Stroh, Hafer, Heu
    boxen.forEach(function (b) {
      var F = STUBEN.Sammler(); F.ort(0, 0, 0);
      [[b.xc - 2, b.xc - 0.8], [b.xc + 0.8, b.xc + 2]].forEach(function (w) {
        F.K(w[1] - w[0], 1.4, 0.1, HOLZ, (w[0] + w[1]) / 2, 0.7, b.zVorn);
        for (var k = 0; k < 5; k++) F.W(0.02, 0.02, 0.7, 0x555555, w[0] + 0.12 + k * 0.24, 1.75, b.zVorn, null, 6);
        F.K(1.2, 0.06, 0.08, HOLZ_D, (w[0] + w[1]) / 2, 2.12, b.zVorn);
      });
      b.front = F.fertig(s, mat());
      b.hafer = BAU.kasten(0.78, 0.06, 0.4, 0xd9b96a, s, b.xc - 1.4, 0.9, FL.z1 - 0.55); b.hafer.visible = false;
      b.heu = BAU.netz(new THREE.DodecahedronGeometry(0.42, 0), 0xcdb65a, s, b.xc + 1.4, 1.55, FL.z1 - 0.35); b.heu.scale.set(1.05, 0.9, 0.5); b.heu.visible = false;
      b.stroh = STREU.einstreu(s, b.xc, b.zc, 3.7, 4.7);
      b.stroh.setze(0);
      b.zu = false;
      if (H.boxen.indexOf(b) < 0) H.boxen.push(b);
    });
    // Wände für alle, die herumlaufen
    wandWeg();
    wandListe = [[FL.x0 - 0.12, FL.z0, FL.x0 + 0.12, FL.z1], [FL.x1 - 0.12, FL.z0, FL.x1 + 0.12, FL.z1], [-8.07, FL.z0, -7.93, FL.z1], [-4.07, FL.z0, -3.93, FL.z1]];
    BOX_X.forEach(function (xc) { wandListe.push([xc - 2, FL.z0 - 0.08, xc - 0.8, FL.z0 + 0.08], [xc + 0.8, FL.z0 - 0.08, xc + 2, FL.z0 + 0.08]); });
    wandListe.forEach(function (w) { H.waende.push(w); });
    if (stapel) stapel.visible = false;
    schilderZeigen();
  }
  function wandWeg() { wandListe.forEach(function (w) { var i = H.waende.indexOf(w); if (i >= 0) H.waende.splice(i, 1); }); wandListe = []; }
  function sperreBaustelle(an) {
    if (sperre) { var i = H.waende.indexOf(sperre); if (i >= 0) H.waende.splice(i, 1); sperre = null; }
    if (an) { sperre = [FL.x0 - 1.0, FL.z0 - 1.4, FL.x1 + 1.0, FL.z1 - 0.05]; H.waende.push(sperre); }
  }
  // Namensschilder an den Boxen
  var schilder = {};
  function schilderZeigen() {
    var b = bau(); b.schilder = b.schilder || {};
    boxen.forEach(function (bx) {
      var s = b.schilder[bx.nr], alt = schilder[bx.nr];
      var key = s ? s.text + s.farbe : '';
      if (alt && alt.userData.key === key) return;
      if (alt) { H.szene.remove(alt); schilder[bx.nr] = null; }
      if (!s) return;
      var f = SCHILDER[s.farbe] || SCHILDER[0];
      var t = BAU.tafel(s.text, 0.34, { grund: f[0], farbe: f[1] });
      t.position.set(bx.xc, 1.62, FL.z0 - 0.08); t.rotation.y = Math.PI; t.userData.key = key;
      H.szene.add(t); schilder[bx.nr] = t;
    });
  }
  function zeigeBau() {
    var b = bau();
    if (b.fluegel === 'fertig') { baueBaustelle(-1); sperreBaustelle(false); baueFluegel(); }
    else if (b.fluegel === 'bau') { baueBaustelle(stufe()); sperreBaustelle(true); }
    else { baueBaustelle(-1); sperreBaustelle(false); }
  }
  var gezeigteStufe = -9;

  // ---------- Bäume, die für den Flügel Platz machen, stehen jetzt woanders (js/hof.js) ----------

  // ============================================================
  //  Lotte fragt: bleiben oder neues Zuhause?
  // ============================================================
  var nachRede = null;            // was nach dem Gespräch mit Lotte kommt
  function redeFuer(wer) {
    if (PERSONEN.kennung(wer) !== 'lotte') return null;
    var z = offen()[0];
    if (z) {
      return { id: 'stall_frage', text: satz('stall_frage'), antworten: [
        { text: '🏡 Es soll hier bleiben!', herz: 1, dann: satz('stall_bleiben'), tun: function () { waehleBleiben(z); } },
        { text: '💌 Ein neues Zuhause suchen', dann: satz('stall_zuhause'), tun: function () { zh(z.id).wahl = 'suche'; STAND.speichere(); nachRede = { was: 'familien', id: z.id }; } },
        { text: 'Ich überlege noch.', dann: satz('stall_ueberlegen') }] };
    }
    return null;
  }
  function waehleBleiben(z) {
    var e = zh(z.id);
    if (!fertig() && bewohner().length === 0 && !bau().fluegel) { bau().fluegel = 'bau'; bau().ab = tag(); bau().hilfe = {}; }
    if (fertig() && !freieBoxen().length) { KERN.meldung('Alle Boxen im neuen Flügel sind belegt.', 'knapp'); return; }
    e.wahl = 'bleiben'; e.tag = tag();
    STAND.speichere();
    zeigeBau();
    KERN.klang('perfekt');
  }

  // ---------- Die Familien ----------
  function zeigeFamilien(id) {
    var n = name(id);
    var html = '<div class="klein">Ein neues Zuhause für ' + esc(n) + '</div><h2>💌 Wer passt zu ' + esc(n) + '?</h2>' +
      FAMILIEN.map(function (f) { return '<div class="details" style="text-align:left;margin:8px 0"><b>' + f.bild + ' ' + esc(f.wer) + '</b> · ' + esc(f.hof) + '<br>' + esc(f.text) + '</div>'; }).join('');
    var k = FAMILIEN.map(function (f) { return { text: f.bild + ' ' + f.wer, aktion: function () { packeTasche(id, f.id, {}); } }; });
    k.push({ text: '🏡 Doch lieber hierbehalten', klasse: 'zweit', aktion: function () { H.frei(); zh(id).wahl = null; waehleBleiben({ id: id }); KERN.meldung('🏡 ' + n + ' bleibt bei uns!', 'perfekt'); } });
    k.push({ text: 'Später', klasse: 'zweit', aktion: H.frei });
    H.karte(html, k, true);
  }
  // Die Abschiedstasche: Halfter in einer Farbe und das Lieblingsleckerli
  function packeTasche(id, fam, t) {
    var f = familie(fam), n = name(id);
    var html = '<div class="klein">' + esc(f.wer) + '</div><h2>🎒 Abschiedstasche für ' + esc(n) + '</h2><div class="details">Pack ' + esc(n) + ' etwas mit, damit das neue Zuhause gleich nach dir riecht.</div>' +
      '<div class="details">Halfter: <b>' + (t.halfter !== undefined ? HALFTER[t.halfter][1] : '?') + '</b> · Leckerli: <b>' + (t.leckerli !== undefined ? LECKERLI[t.leckerli][1] : '?') + '</b></div>';
    var k = [];
    HALFTER.forEach(function (h, i) { k.push({ text: '<span style="color:' + h[0] + '">■</span> Halfter ' + h[1], klasse: t.halfter === i ? 'gross' : 'zweit', aktion: function () { t.halfter = i; packeTasche(id, fam, t); } }); });
    LECKERLI.forEach(function (l, i) { k.push({ text: l[0] + ' ' + l[1], klasse: t.leckerli === i ? 'gross' : 'zweit', aktion: function () { t.leckerli = i; packeTasche(id, fam, t); } }); });
    if (t.halfter !== undefined && t.leckerli !== undefined) k.push({ text: '✅ Tasche ist fertig', aktion: function () {
      var e = zh(id); e.wahl = 'fort'; e.familie = fam; e.tasche = t; e.abholTag = tag() + 1; STAND.speichere();
      H.karte('<h2>🚗 Morgen früh kommt ' + esc(f.wer) + '</h2><div class="details">Ab ' + ABHOL_AB + ' Uhr wartet ' + esc(f.wer) + ' mit dem Anhänger an der Zufahrt. Leine ' + esc(n) + ' an und bring es hin, dann könnt ihr euch in Ruhe verabschieden.<br>Wenn du nicht da bist, hilft Lotte.</div>',
        [{ text: 'Alles klar', aktion: H.frei }], true);
    } });
    k.push({ text: '◀ Andere Familie', klasse: 'zweit', aktion: function () { zeigeFamilien(id); } });
    H.karte(html, k, true);
  }

  // ============================================================
  //  Beim Bauen helfen: Nägel im richtigen Moment einschlagen (wie das Bürsten im Heft)
  // ============================================================
  var spiel = null;
  var RUNDEN = 6, TEMPO = 0.85;
  function starteHilfe() {
    spiel = { runde: 0, treffer: 0, fehler: 0, x: 0, richtung: 1, feld: neuesFeld(), ende: false };
    H.setzeModus('karte');
    zeigeHilfe();
    var letzt = performance.now();
    (function tick(jetzt) {
      if (!spiel || spiel.ende) return;
      var dt = Math.min(0.05, (jetzt - letzt) / 1000); letzt = jetzt;
      spiel.x += spiel.richtung * TEMPO * (1 + spiel.runde * 0.12) * dt;
      if (spiel.x > 1) { spiel.x = 1; spiel.richtung = -1; } else if (spiel.x < 0) { spiel.x = 0; spiel.richtung = 1; }
      var e = document.getElementById('sbStrich'); if (e) e.style.left = (spiel.x * 100) + '%';
      requestAnimationFrame(tick);
    })(letzt);
  }
  function neuesFeld() { var b = 0.15 + Math.random() * 0.06; var a = 0.08 + Math.random() * (0.84 - b); return [a, a + b]; }
  function zeigeHilfe() {
    var s = spiel, st = stufe();
    var was = st === 0 ? 'Die Bretter für das Gerüst festnageln.' : st === 1 ? 'Die Bretter der Boxenwände festnageln.' : 'Die Latten auf dem Dachstuhl festnageln.';
    var html = '<div class="klein">Baustelle · neuer Stallflügel</div><h2>🔨 Beim Bauen helfen</h2><div class="details">' + was + ' Tippe auf <b>Jetzt!</b>, wenn der Hammer über dem grünen Feld ist.</div>' +
      '<div style="position:relative;height:34px;margin:14px 4px;border-radius:17px;background:#eadcc2;overflow:hidden">' +
      '<div style="position:absolute;top:0;bottom:0;left:' + s.feld[0] * 100 + '%;width:' + (s.feld[1] - s.feld[0]) * 100 + '%;background:#7cc576"></div>' +
      '<div id="sbStrich" style="position:absolute;top:2px;width:26px;margin-left:-13px;font-size:22px;line-height:28px;left:' + s.x * 100 + '%">🔨</div></div>' +
      '<div class="details">Nagel ' + Math.min(s.runde + 1, RUNDEN) + ' von ' + RUNDEN + ' · ' + '✅'.repeat(s.treffer) + '❌'.repeat(s.fehler) + '</div>';
    KERN.zeigeKarte('mitte', html, [{ text: '🔨 Jetzt!', aktion: schlag }, { text: 'Aufhören', klasse: 'zweit', aktion: function () { spiel.ende = true; spiel = null; H.frei(); } }]);
  }
  function schlag() {
    var s = spiel; if (!s || s.ende) return;
    if (s.x >= s.feld[0] && s.x <= s.feld[1]) { s.treffer++; KERN.ton(880, 0.06, 'square', 0.12); } else { s.fehler++; KERN.ton(200, 0.12, 'sawtooth', 0.08); }
    s.runde++;
    if (s.runde < RUNDEN) { s.feld = neuesFeld(); zeigeHilfe(); return; }
    s.ende = true; spiel = null;
    var note = s.treffer / RUNDEN, n = note >= 0.8 ? 3 : note >= 0.5 ? 2 : 1, b = bau();
    b.hilfe = b.hilfe || {}; b.hilfe[tag()] = n;
    var m = LOHN.hilfe + n;
    STAND.daten.muenzen += m; PERSONEN.freund('lotte', 1); STAND.speichere();
    KERN.klang(n === 3 ? 'perfekt' : 'gut');
    sprich('bau_hilfe');
    H.karte('<div class="klein">Baustelle</div><h2>🔨 Danke fürs Mithelfen!</h2><div class="sterne">' + '★★★'.slice(0, n) + '<span style="color:#d9cbb0">' + '★★★'.slice(n) + '</span></div><div class="details">' + esc(satz('bau_hilfe')) +
      '<br>+' + m + ' 🪙 · Morgen gibt es wieder etwas zu tun.</div>', [{ text: 'Gern geschehen!', aktion: function () { still(); H.frei(); } }], true);
  }
  // ---------- Richtfest ----------
  function richtfest(selbst) {
    var b = bau(); if (b.fluegel !== 'bau') return;
    b.fluegel = 'fertig'; b.richtfest = !!selbst; b.fertigTag = tag();
    var halfen = Object.keys(b.hilfe || {}).length, m = selbst ? LOHN.richtfest + halfen * 2 : 0;
    if (selbst) { STAND.daten.muenzen += m; PERSONEN.freund('lotte', 1); STAND.merke('richtfest', 1); }
    STAND.speichere();
    zeigeBau();
    if (!selbst) return;
    KERN.klang('perfekt'); SOUND.spiel('wiehern', 0.5, 1.2, 0.2);
    sprich('richtfest');
    H.karte('<div class="klein">Neuer Stallflügel</div><h2>🎉 Richtfest!</h2><div class="details">' + esc(satz('richtfest')) + '<br><br>' +
      (halfen ? 'Du hast an ' + halfen + (halfen === 1 ? ' Tag' : ' Tagen') + ' mitgeholfen. ' : '') + '+' + m + ' 🪙<br>Der Flügel ist fertig! Jetzt kannst du eine Box einstreuen und ein Namensschild aussuchen.</div>',
      [{ text: '🥤 Prost!', aktion: function () { still(); H.frei(); } }], true);
  }

  // ============================================================
  //  Einziehen: einstreuen, Schild aussuchen, hineinbringen
  // ============================================================
  function einzugBox(id) {
    var e = zh(id);
    if (!e.einzug) { var f = freieBoxen(); if (!f.length) return null; e.einzug = { box: f[0] }; STAND.speichere(); }
    return boxen.filter(function (b) { return b.nr === e.einzug.box; })[0] || null;
  }
  function waehleSchild(id, b) {
    var n = name(id);
    H.karte('<h2>🪧 Ein Namensschild für ' + esc(n) + '</h2><div class="details">Welches Schild soll an der Box hängen?</div>',
      SCHILDER.map(function (s, i) { return { text: '<span style="background:' + s[0] + ';color:' + s[1] + ';padding:2px 8px;border-radius:4px">' + esc(n) + '</span> ' + s[2], aktion: function () {
        var bs = bau(); bs.schilder = bs.schilder || {}; bs.schilder[b.nr] = { text: n, farbe: i };
        zh(id).einzug.schild = true; STAND.speichere(); schilderZeigen(); H.frei(); KERN.klang('gut'); KERN.meldung('🪧 Das Schild hängt!', 'gut');
      } }; }).concat([{ text: 'Später', klasse: 'zweit', aktion: H.frei }]), true);
  }
  // Das junge Pferd verlässt die Box der Mama (oder die Fohlenbox): dort ist es jetzt leer
  function auszug(id) {
    if (id === 'fohlen') {
      STAND.daten.fohlen.weg = true; HOFLEBEN.weg();
      var A = STAND.daten.aufgaben;               // die Fohlen-Aufgaben von heute fallen weg
      if (A && A.liste) A.liste = A.liste.filter(function (a) { return a.id !== 'fohlen' && a.id !== 'fohlenRein'; });
    } else ZUCHT.abgeben();
  }
  function zieheEin(z, b) {
    if (!fertig() || !b.stroh) return;                // erst wenn der Flügel steht
    var id = z.id, p = PFERDE.hol(id);
    var e = zh(id);
    PFERDE.aendere(id, { box: b.nr, ausbildung: 1, besitzer: 'hof' });
    e.wahl = 'drin'; e.eingezogen = tag(); e.einzug = null;
    auszug(id);
    var st = STAND.pferd(id); st.stroh = 1; st.mist = 0; st.hunger = 0.2; st.schmutz = 0.2;
    STAND.daten.muenzen += LOHN.einzug; STAND.merke('stallpferd', 1); PERSONEN.freund('lotte', 1);
    STAND.speichere();
    var def = defVon(PFERDE.hol(id));
    var P = H.stellePferd(def, b);
    P.x = b.xc; P.z = b.zc + 0.9;
    KERN.klang('perfekt');
    sprich('einzug');
    H.karte('<div class="klein">Neuer Stallflügel</div><h2>🏠 ' + esc(p.name) + ' zieht ein!</h2><div class="details">' + esc(satz('einzug')) + '<br><br>+' + LOHN.einzug + ' 🪙<br>' +
      'Um ' + esc(p.name) + ' kümmert sich Lotte. Du kannst es aber auch <b>⭐ zu deinem Pferd machen</b> (vor der Box).</div>', [{ text: 'Willkommen!', aktion: function () { still(); H.frei(); } }], true);
  }
  function defVon(p) { return { id: p.id, name: p.name, fell: p.fell, tempo: p.tempo, sprung: p.sprung, ausdauer: p.ausdauer, art: p.art || 'ganz neu im Stall', box: p.box, fluegel: true }; }
  // Darf das Pferd schon galoppieren? (die ersten Tage im neuen Flügel nur Schritt und Trab)
  function jungTage(id) { var e = (STAND.daten.zuhause || {})[id]; if (!e || typeof e.eingezogen !== 'number') return 0; return Math.max(0, e.eingezogen + JUNG_TAGE - tag()); }
  function hoechsterGang(id) { return jungTage(id) > 0 ? 2 : 3; }
  function jungText(id) { var n = jungTage(id); return name(id) + ' ist noch jung: erst nur Schritt und Trab (noch ' + n + (n === 1 ? ' Tag' : ' Tage') + ').'; }

  // ============================================================
  //  Neues Zuhause: Abholung mit Auto und Anhänger
  // ============================================================
  var gespann = null, gespannFam = null;
  function abholer() {
    var l = mitWahl('fort').filter(function (z) { var e = zh(z.id); return tag() === e.abholTag && stunde() >= ABHOL_AB && stunde() < ABHOL_BIS; });
    return l[0] || null;
  }
  function zeigeGespann(fam) {
    if (gespannFam === fam) return;
    if (gespann) { H.szene.remove(gespann); gespann = null; }
    gespannFam = fam;
    if (!fam) return;
    var f = familie(fam);
    gespann = new THREE.Group(); H.szene.add(gespann);
    function faerbe(g) { g.traverse(function (o) { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(f.farbe)).multiplyScalar(1.6); } }); }
    var w = new THREE.Group(); w.position.set(GESPANN.x, 0, GESPANN.z); w.rotation.y = Math.PI; gespann.add(w);
    MODELLE3D.setze('gelaendewagen', w, { vordreh: -Math.PI / 2, masse: [2.0, 2.2, 4.4], statt: [BAU.kasten(1.9, 1.6, 4.3, f.farbe, w, 0, 1.0, 0)], fertig: faerbe });
    var a = new THREE.Group(); a.position.set(GESPANN.x, 0, GESPANN.z + 4.55); a.rotation.y = Math.PI; gespann.add(a);
    MODELLE3D.setze('anhaenger', a, { vordreh: -Math.PI / 2, masse: [1.9, 2.5, 4.6], statt: [BAU.kasten(1.8, 2.1, 3.4, 0xe9e4d8, a, 0, 1.45, -0.5)] });
    var r = BAU.kasten(1.56, 1.5, 0.07, 0x8a8f96, a, 0, 0.8, -2.33); r.rotation.x = -1.0;
    var t = BAU.tafel(f.bild + ' ' + f.wer, 0.34, { grund: '#ffffff', farbe: '#333333' }); t.position.set(GESPANN.x - 1.3, 2.3, GESPANN.z + 1); t.rotation.y = -Math.PI / 2; gespann.add(t);
  }
  function heck() { return { x: GESPANN.x, z: GESPANN.z + 4.55 + 2.9 }; }
  function verabschiede(z) {
    var e = zh(z.id), f = familie(e.familie), n = z.name;
    sprich('abholung');
    var html = '<div class="klein">' + esc(f.wer) + ' · ' + esc(f.hof) + '</div><h2>💛 Tschüss, ' + esc(n) + '!</h2><div class="details">' + esc(satz('abholung')) + '<br><br>' +
      esc(f.wer) + ' nimmt die Abschiedstasche: ein ' + HALFTER[e.tasche.halfter][1] + 'es Halfter und eine Tüte ' + LECKERLI[e.tasche.leckerli][1] + '. „Wir schreiben dir! Und du kannst ' + esc(n) + ' jederzeit ' + esc(f.hof2) + ' besuchen.“</div>';
    H.karte(html, [{ text: '📸 Erinnerungsfoto und tschüss', aktion: function () { still(); zieheFort(z, false, true); } }, { text: '👋 Tschüss!', klasse: 'zweit', aktion: function () { still(); zieheFort(z, false, false); } }], true);
  }
  function zieheFort(z, lotte, foto) {
    var e = zh(z.id), f = familie(e.familie), p = PFERDE.hol(z.id);
    PFERDE.ziehtFort(z.id, f.hof);
    e.wahl = 'weg'; e.fortTag = tag(); e.post = tag() + POST_ABSTAND[0];
    auszug(z.id);
    STAND.merke('neuesZuhause', 1);
    if (foto) { var po = post(); po.karten.push({ id: z.id, tag: tag(), bild: 'bauernhof', foto: true, text: 'Erinnerungsfoto: ' + p.name + ' zieht zu ' + f.wer + '. Tschüss, ' + p.name + '!' }); }
    STAND.speichere();
    zeigeGespann(null);
    if (lotte) {
      sprich('abschied_lotte');
      H.karte('<div class="klein">' + esc(f.wer) + '</div><h2>💛 ' + esc(p.name) + ' ist umgezogen</h2><div class="details">' + esc(satz('abschied_lotte')) + '</div>', [{ text: 'Danke, Lotte', aktion: function () { still(); H.frei(); } }], true);
    } else if (foto) zeigeKarte(post().karten.length - 1, true);
    else { H.frei(); KERN.meldung('💛 Gute Reise, ' + p.name + '!', 'gut'); }
  }

  // ============================================================
  //  Post: Postkarten im Briefkasten, Album im Aufgabenbuch
  // ============================================================
  var briefkasten = null;
  function pruefePost() {
    var z = zh(), po = post(), neu = false;
    Object.keys(z).forEach(function (id) {
      var e = z[id]; if (e.wahl !== 'weg' || typeof e.post !== 'number') return;
      while (tag() >= e.post) {
        var nr = (e.karteNr = (e.karteNr || 0) + 1) - 1, K = KARTEN[nr % KARTEN.length];
        po.karten.push({ id: id, tag: e.post, bild: K[0], text: K[1].replace(/\{name\}/g, name(id)).replace(/\{gruss\}/g, familie(e.familie).gruss) });
        po.neu++; neu = true;
        e.post += POST_ABSTAND[0] + ((e.post + id.length) % (POST_ABSTAND[1] - POST_ABSTAND[0] + 1));
      }
    });
    if (neu) STAND.speichere();
  }
  // Die Hintergründe liegen in modelle/postkarten.js und werden erst geladen, wenn man Post bekommt
  function ladeBilder(fertig) {
    if (typeof POSTKARTEN_BILDER !== 'undefined') return fertig();
    var s = document.createElement('script'); s.src = 'modelle/postkarten.js'; s.onload = fertig; s.onerror = fertig; document.head.appendChild(s);
  }
  // Das Pferd selbst wird vor das Bild gemalt: ein eigenes kleines Foto mit dem echten Pferd
  var foto = null;
  function pferdFoto(fell, saat) {
    var R = KERN.renderer, B = 520, Hh = 390;
    if (!foto) {
      foto = { szene: new THREE.Scene(), kam: new THREE.PerspectiveCamera(30, B / Hh, 0.1, 50), ziel: new THREE.WebGLRenderTarget(B, Hh) };
      foto.ziel.texture.colorSpace = THREE.SRGBColorSpace;
      foto.szene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a7a50, 1.6));
      var sonne = new THREE.DirectionalLight(0xffffff, 1.8); sonne.position.set(3, 5, 4); foto.szene.add(sonne);
    }
    var tier = HERDE.bauePferd({ fell: fell, saat: saat || 7 });
    tier.setzeSattel(false); tier.setzeZaum(false);
    tier.wurzel.rotation.y = -Math.PI / 2 + 0.35;
    foto.szene.add(tier.wurzel);
    tier.bewege('steh', 0, 1, -1, 1); tier.wurzel.updateMatrixWorld(true);
    foto.kam.position.set(0.3, 1.25, 7.2); foto.kam.lookAt(0.15, 0.95, 0);
    var altZiel = R.getRenderTarget(), altFarbe = new THREE.Color(), altAlpha = R.getClearAlpha(); R.getClearColor(altFarbe);
    R.setRenderTarget(foto.ziel); R.setClearColor(0x000000, 0); R.clear(); R.render(foto.szene, foto.kam);
    var px = new Uint8Array(B * Hh * 4); R.readRenderTargetPixels(foto.ziel, 0, 0, B, Hh, px);
    R.setRenderTarget(altZiel); R.setClearColor(altFarbe, altAlpha);
    foto.szene.remove(tier.wurzel);
    var c = document.createElement('canvas'); c.width = B; c.height = Hh;
    var g = c.getContext('2d'), bild = g.createImageData(B, Hh);
    for (var y = 0; y < Hh; y++) bild.data.set(px.subarray((Hh - 1 - y) * B * 4, (Hh - y) * B * 4), y * B * 4);      // umdrehen: die Grafikkarte zählt von unten
    g.putImageData(bild, 0, 0);
    return c;
  }
  function malePostkarte(k, fertig) {
    ladeBilder(function () {
      var src = typeof POSTKARTEN_BILDER !== 'undefined' ? POSTKARTEN_BILDER[k.bild] : null;
      var c = document.createElement('canvas'); c.width = 520; c.height = 390;
      var g = c.getContext('2d');
      function weiter() {
        try { var p = PFERDE.hol(k.id) || {}; var pf = pferdFoto(p.fell || 'brauner', 7); g.drawImage(pf, k.foto ? 20 : 40, k.foto ? 40 : 70); } catch (f) { TECHNIK.merke(f, 'Postkarte malen'); }
        if (k.foto) { g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.strokeRect(7, 7, 506, 376); }
        fertig(c.toDataURL('image/jpeg', 0.86));
      }
      if (!src) { g.fillStyle = '#bfe3a0'; g.fillRect(0, 0, 520, 390); return weiter(); }
      var im = new Image(); im.onload = function () { g.drawImage(im, 0, 0, 520, 390); weiter(); }; im.onerror = weiter; im.src = src;
    });
  }
  function zeigeKarte(i, frisch) {
    var po = post(), k = po.karten[i]; if (!k) return H.frei();
    var kopf = '<div class="klein">' + (k.foto ? '📸 Erinnerungsfoto' : '💌 Postkarte') + ' · ' + esc(name(k.id)) + ' · Tag ' + k.tag + ' · ' + (i + 1) + ' von ' + po.karten.length + '</div>';
    var knoepfe = [];
    if (i > 0) knoepfe.push({ text: '◀', klasse: 'zweit', aktion: function () { zeigeKarte(i - 1); } });
    if (i < po.karten.length - 1) knoepfe.push({ text: '▶', klasse: 'zweit', aktion: function () { zeigeKarte(i + 1); } });
    knoepfe.push({ text: frisch ? 'Schön!' : 'Album zu', aktion: H.frei });
    H.karte(kopf + '<div style="margin:6px auto;width:min(86vw,520px);aspect-ratio:4/3;background:#eadcc2;border-radius:6px;display:flex;align-items:center;justify-content:center" id="sbBild">⏳</div><div class="details" style="font-style:italic">' + esc(k.text) + '</div>', knoepfe, true);
    malePostkarte(k, function (url) { var e = document.getElementById('sbBild'); if (e) e.innerHTML = '<img src="' + url + '" style="width:100%;border-radius:6px;box-shadow:0 3px 10px rgba(0,0,0,.3)">'; });
  }
  function holePost() {
    var po = post(), neu = po.neu; po.neu = 0; STAND.speichere();
    KERN.klang('gut');
    zeigeKarte(po.karten.length - neu, true);
  }
  // Knopf im Aufgabenbuch (js/hoftag.js)
  function albumKnopf(C) {
    var po = STAND.daten.post;
    if (!po || !po.karten.length) return [];
    return [{ text: '💌 Album (' + po.karten.length + ')', klasse: 'zweit', aktion: function () { zeigeKarte(po.karten.length - 1); } }];
  }

  // ============================================================
  //  Besuch im Land: das Pferd steht auf der Weide seines neuen Hofs (Aufruf aus js/ausritt.js)
  // ============================================================
  var L = null;
  function weideOrt(hofName) {
    var Hf = LAND.HOEFE.filter(function (h) { return h.name === hofName; })[0]; if (!Hf) return null;
    var cs = Math.cos(Hf.dreh), sn = Math.sin(Hf.dreh), lx = 6, lz = 30;
    return { x: Hf.x + lx * cs + lz * sn, z: Hf.z - lx * sn + lz * cs, dreh: Hf.dreh };
  }
  function landBaue(opt) {
    L = { opt: opt, pferde: [] };
    landPruefe();
  }
  function landPruefe() {
    if (!L) return;
    var z = zh(), da = {};
    L.pferde.forEach(function (q) { da[q.id] = q; });
    Object.keys(z).forEach(function (id) {
      var e = z[id]; if (e.wahl !== 'weg' || da[id]) return;
      var o = weideOrt(familie(e.familie).hof); if (!o) return;
      var p = PFERDE.hol(id) || {};
      var tier = HERDE.bauePferd({ fell: p.fell || 'brauner', saat: 31 + id.length });
      tier.setzeSattel(false); tier.setzeZaum(false);
      tier.wurzel.position.set(o.x, L.opt.hoehe(o.x, o.z), o.z); tier.wurzel.rotation.y = o.dreh + 1.2;
      L.opt.szene.add(tier.wurzel);
      var schild = BAU.schwebeText(p.name || 'Pferd', 0.5, { schrift: 36 }); schild.position.set(o.x, tier.wurzel.position.y + 2.6, o.z); L.opt.szene.add(schild);
      L.pferde.push({ id: id, tier: tier, x: o.x, z: o.z, phase: Math.random() * 6, schild: schild });
    });
  }
  function landSchritt(dt, x, z) {
    if (!L) return;
    L.takt = (L.takt || 0) - dt; if (L.takt <= 0) { L.takt = 3; landPruefe(); }      // ist inzwischen ein Pferd umgezogen?
    L.pferde.forEach(function (q) {
      var nah = Math.hypot(x - q.x, z - q.z) < 160;
      q.tier.wurzel.visible = nah; q.schild.visible = nah && Math.hypot(x - q.x, z - q.z) < 40;
      if (!nah) return;
      q.phase += dt;
      q.tier.setzeKopfTief(Math.sin(q.phase * 0.4) > -0.2 ? 1 : 0);
      q.tier.bewege('steh', q.phase, 1, -1, dt);
    });
  }
  function landAktion(x, z, zuFuss) {
    if (!L) return null;
    var r = zuFuss ? 6 : 9;
    for (var i = 0; i < L.pferde.length; i++) {
      var q = L.pferde[i]; if (Math.hypot(x - q.x, z - q.z) > r) continue;
      return { text: '🥕 ' + name(q.id) + ' besuchen', tun: (function (q) { return function () { besuche(q); }; })(q) };
    }
    return null;
  }
  function besuche(q) {
    var e = zh(q.id), f = familie(e.familie), n = name(q.id), erst = e.besuch !== tag();
    q.tier.setzeKopfTief(0); q.phase = 0;
    SOUND.spiel('wiehern', 0.6, 1.3, 0.2);
    if (erst) { e.besuch = tag(); STAND.daten.muenzen += LOHN.besuch; PERSONEN.freund('lotte', 0); STAND.speichere(); }
    var html = '<div class="klein">' + esc(f.hof) + '</div><h2>🥕 Besuch bei ' + esc(n) + '</h2><div class="details">' + esc(n) + ' hebt den Kopf, spitzt die Ohren und kommt an den Zaun getrabt. Es erkennt dich!<br>' +
      esc(n) + ' trägt das ' + HALFTER[(e.tasche || {}).halfter || 0][1] + 'e Halfter aus der Abschiedstasche und knabbert die Möhre aus deiner Hand.<br><br>' + esc(f.gruss) + (/ und /.test(f.gruss) ? ' winken' : ' winkt') + ' vom Hof: „Schön, dass du da bist!“' + (erst ? '<br>+' + LOHN.besuch + ' 🪙' : '') + '</div>';
    L.opt.karte(html, [{ text: '📸 Besuchsfoto fürs Album', aktion: function () { post().karten.push({ id: q.id, tag: tag(), bild: 'weide', foto: true, text: 'Besuch bei ' + n + ' ' + f.hof2 + '.' }); STAND.speichere(); L.opt.zu(); KERN.meldung('📸 Das Foto klebt jetzt im Album (Aufgabenbuch).', 'gut'); } },
      { text: 'Tschüss, ' + n + '!', klasse: 'zweit', aktion: L.opt.zu }]);
  }
  // Wo stehen die umgezogenen Pferde? (für die Landkarte)
  function pins() {
    var z = zh(), l = [];
    Object.keys(z).forEach(function (id) { var e = z[id]; if (e.wahl !== 'weg') return; var o = weideOrt(familie(e.familie).hof); if (o) l.push({ x: o.x, z: o.z, text: '🐴 ' + name(id) }); });
    return l;
  }

  // ============================================================
  //  Auf dem Hof: Knöpfe, Hinweise, ❗
  // ============================================================
  function nah(S, x, z, r) { return Math.hypot(S.x - x, S.z - z) < r; }
  function aktionen(vor, S, P) {
    if (!H || S.reitet) return;
    var st = stufe(), b = bau();
    // Baustelle
    if (b.fluegel === 'bau') {
      if (st >= BAU_TAGE && !b.richtfest) vor(HILFE.x, HILFE.z, 3.5, '🎉 Richtfest feiern', function () { richtfest(true); }, 'Der Dachstuhl steht! Zeit für das Richtfest.');
      else if (!(b.hilfe || {})[tag()] && stunde() >= 7 && stunde() < 20) vor(HILFE.x, HILFE.z, 3.5, '🔨 Beim Bauen helfen', starteHilfe, 'Hilf beim Bau des neuen Stallflügels.');
    }
    // Einziehen
    if (fertig()) mitWahl('bleiben').forEach(function (z) {
      var bx = einzugBox(z.id); if (!bx) return;
      var e = zh(z.id), vx = bx.xc, vz = bx.zVorn - 1.2;
      if (!e.einzug.streu) vor(vx, vz, 2.6, '🌾 Box für ' + z.name + ' einstreuen', function () { e.einzug.streu = true; bx.stroh.setze(1); STAND.speichere(); KERN.klang('gut'); KERN.meldung('🌾 Frisches Stroh! Jetzt noch ein Namensschild.', 'gut'); });
      else if (!e.einzug.schild) vor(vx, vz, 2.6, '🪧 Namensschild aussuchen', function () { waehleSchild(z.id, bx); });
      else if (z.amStrick()) vor(vx, vz, 2.6, '🏠 ' + z.name + ' in die neue Box bringen', function () { zieheEin(z, bx); });
    });
    // Abholung
    var a = abholer();
    if (a && a.amStrick()) { var hk = heck(); vor(hk.x, hk.z, 3.2, '💛 ' + a.name + ' verabschieden', function () { verabschiede(a); }); }
    // Briefkasten
    var po = STAND.daten.post;
    if (po && po.neu > 0) vor(BRIEF.x, BRIEF.z, 2.4, '📬 Post holen (' + po.neu + ')', holePost);
    else if (po && po.karten.length) vor(BRIEF.x, BRIEF.z, 1.8, '💌 Album ansehen', function () { zeigeKarte(po.karten.length - 1); });
  }
  function zweit() {
    var l = [], S = H && H.S;
    if (!S || S.reitet) return l;
    mitWahl('suche').forEach(function (z) { if (Math.hypot(S.x - z.F.x, S.z - z.F.z) < 3.5) l.push({ text: '💌 Familien für ' + z.name + ' ansehen', tun: function () { zeigeFamilien(z.id); } }); });
    return l;
  }
  function hinweis() {
    if (!H) return null;
    var a = abholer();
    if (a) return '🚗 ' + familie(zh(a.id).familie).wer + ' wartet an der Zufahrt. Leine ' + a.name + ' an und bring es zum Anhänger.';
    var po = STAND.daten.post;
    if (po && po.neu > 0) return '📬 Im Briefkasten am Wohnhaus ist Post für dich!';
    if (offen().length) return '❗ Lotte möchte mit dir über ' + offen()[0].name + ' sprechen.';
    var s = mitWahl('suche')[0];
    if (s) return '💌 Such eine Familie für ' + s.name + ' aus: Stell dich neben ' + s.name + '.';
    var b = bau();
    if (b.fluegel === 'bau') return stufe() >= BAU_TAGE ? '🎉 Der neue Stallflügel ist fast fertig: Richtfest hinter dem Stall!' : !(b.hilfe || {})[tag()] ? '🔨 Hinter dem Stall wird gebaut. Hilf mit!' : null;
    var w = fertig() ? mitWahl('bleiben')[0] : null;
    if (w) { var e = zh(w.id); return !e.einzug || !e.einzug.streu ? '🌾 Streu die neue Box für ' + w.name + ' ein (hinter dem Stall).' : !e.einzug.schild ? '🪧 Such ein Namensschild für die neue Box aus.' : '🪢 Leine ' + w.name + ' an und bring es in seine neue Box.'; }
    return null;
  }
  function marke() {
    if (!H) return null;
    var a = abholer(); if (a) { var hk = heck(); return { x: hk.x, z: hk.z, art: 'stelle' }; }
    var po = STAND.daten.post; if (po && po.neu > 0) return { x: BRIEF.x, z: BRIEF.z, art: 'stelle' };
    if (offen().length) { var w = PERSONEN.wo('lotte'); return w && w.da ? { x: w.x, z: w.z, art: 'person' } : null; }
    var b = bau(); if (b.fluegel === 'bau' && (stufe() >= BAU_TAGE || !(b.hilfe || {})[tag()])) return { x: HILFE.x, z: HILFE.z, art: 'stelle' };
    return null;
  }
  // Steht man im Flügel? Dann ist das Dach weg.
  function imFluegel(x, z) { return fertig() && x > FL.x0 && x < FL.x1 && z > FL.z0 && z < FL.z1; }
  function sicht(x, z, weit) { if (dachF) dachF.visible = weit || !(x > FL.x0 - 0.3 && x < FL.x1 + 0.3 && z > FL.z0 - 0.6 && z < FL.z1); }

  var takt = 0;
  function schritt(dt) {
    if (!H) return;
    if (nachRede && !REDEN.offen()) { var n = nachRede; nachRede = null; if (n.was === 'familien') zeigeFamilien(n.id); }
    takt -= dt; if (takt > 0) return; takt = 1;
    if (stufe() !== gezeigteStufe) { gezeigteStufe = stufe(); zeigeBau(); }
    var b = bau();
    if (b.fluegel === 'bau' && tag() > b.ab + BAU_TAGE) richtfest(false);        // niemand kam zum Richtfest: Lotte und die Handwerker feiern ohne dich
    var a = abholer(); zeigeGespann(a ? zh(a.id).familie : null);
    // Abholtag verpasst? Dann hat Lotte geholfen.
    var spaet = mitWahl('fort').filter(function (z) { var e = zh(z.id); return tag() > e.abholTag || (tag() === e.abholTag && stunde() >= ABHOL_BIS); })[0];
    if (spaet && !REDEN.offen() && !spiel) zieheFort(spaet, true, false);
    pruefePost();
    // Hammer klopft auf der Baustelle (tagsüber)
    if (b.fluegel === 'bau' && stunde() >= 8 && stunde() < 18 && Math.random() < 0.35 && Math.hypot(H.S.x - HILFE.x, H.S.z - HILFE.z) < 30) KERN.ton(1100 + Math.random() * 300, 0.04, 'square', 0.04);
  }

  function baue(ctx) {
    H = ctx;
    for (var k = 0; k < 3; k++) boxen.push(neueBox(k));
    // Briefkasten am Wohnhaus
    briefkasten = new THREE.Group(); briefkasten.position.set(BRIEF.x, 0, BRIEF.z); ctx.szene.add(briefkasten);
    var alt = [BAU.kasten(0.1, 1.0, 0.1, HOLZ_D, briefkasten, 0, 0.5, 0), BAU.kasten(0.45, 0.32, 0.3, 0xd6332b, briefkasten, 0, 1.15, 0)];
    MODELLE3D.setze('briefkasten', briefkasten, { hoehe: 1.35, statt: alt });
    ctx.kreise.push([BRIEF.x, BRIEF.z, 0.3, 0, 0]);
    zeigeBau(); gezeigteStufe = stufe();
    // Wer schon im Flügel wohnt, kommt in seine Box
    if (fertig()) bewohner().forEach(function (p) { var b = boxen.filter(function (x) { return x.nr === p.box; })[0]; if (b) ctx.stellePferd(defVon(p), b); });
  }
  function hofStart() { if (!H) return; pruefePost(); gezeigteStufe = -9; }

  return {
    FAMILIEN: FAMILIEN, FL: FL, JUNG_TAGE: JUNG_TAGE,
    baue: baue, hofStart: hofStart, schritt: schritt, aktionen: aktionen, zweit: zweit, hinweis: hinweis, marke: marke, redeFuer: redeFuer,
    imFluegel: imFluegel, sicht: sicht, hoechsterGang: hoechsterGang, jungTage: jungTage, jungText: jungText, platzFuerFohlen: platzFuerFohlen,
    albumKnopf: albumKnopf, landBaue: landBaue, landSchritt: landSchritt, landAktion: landAktion, pins: pins,
    zustand: function () { return { bau: bau(), stufe: stufe(), zuhause: zh(), post: STAND.daten.post || null, freie: freieBoxen() }; },
    test: {
      // Ein junges Pferd mit vollem Heft: AUFZUCHT.test.fertig für alle Übungen, dann ausbildung 1
      reif: function (id) { var z = zoeglinge().filter(function (x) { return !id || x.id === id; })[0]; if (!z) return null; PFERDE.hol(z.id); PFERDE.aendere(z.id, { ausbildung: 1 }); STAND.speichere(); return z.id; },
      bleiben: function (id) { var z = zoeglinge().filter(function (x) { return !id || x.id === id; })[0]; if (z) waehleBleiben(z); },
      bauTag: function (n) { bau().ab = tag() - n; STAND.speichere(); gezeigteStufe = -9; },
      richtfest: function () { richtfest(true); },
      fort: function (id, fam) { var z = zoeglinge().filter(function (x) { return !id || x.id === id; })[0]; if (!z) return; var e = zh(z.id); e.wahl = 'fort'; e.familie = fam || 'lindner'; e.tasche = { halfter: 1, leckerli: 0 }; e.abholTag = tag(); STAND.speichere(); },
      einziehen: function (id) { if (!fertig()) richtfest(false); var z = zoeglinge().filter(function (x) { return !id || x.id === id; })[0]; var b = z && einzugBox(z.id); if (b) { zh(z.id).einzug.streu = true; zh(z.id).einzug.schild = true; zieheEin(z, b); } },
      verabschiede: function (id, foto) { var z = zoeglinge().filter(function (x) { return !id || x.id === id; })[0]; if (z) zieheFort(z, false, foto !== false); },
      post: function () { var z = zh(); Object.keys(z).forEach(function (id) { if (z[id].wahl === 'weg') z[id].post = tag(); }); pruefePost(); },
      zeigeKarte: zeigeKarte, hilfe: starteHilfe, schlag: function () { if (spiel) { spiel.x = (spiel.feld[0] + spiel.feld[1]) / 2; schlag(); } }
    }
  };
})();
