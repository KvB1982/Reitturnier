// ============================================================
//  BILDERBUCH  -  die kleine Bildergeschichte nach dem Essen
//
//  Nach dem Frühstück und nach dem Abendbrot am Tisch (js/tisch.js)
//  holt Lotte ihr Malbuch und zeigt drei gemalte Bilder: was an diesem
//  Tag auf dem Hof passiert ist. Morgens sind es die Bilder von gestern
//  oder ein Traum.
//
//  Woher weiß das Spiel, was passiert ist? STAND.tagebuch('putzen')
//  schreibt es auf (js/stand.js). Das rufen die Aufgaben (HOFTAG.zaehle)
//  und die Leistungen (STAND.merke) von selbst auf.
//
//  Ein neues Bild ist ein Eintrag in der Liste MOTIVE:
//    wenn = Namen aus dem Tagebuch, text = der Satz unter dem Bild,
//    male = malt das Bild (g = Pinsel, 480 × 320 Punkte, i = Farben).
//  Alles wird mit einfachen Formen gemalt, es gibt keine Bilddateien.
// ============================================================
var BILDERBUCH = (function () {
  'use strict';
  var d = STAND.daten, B = 480, H = 320, TINTE = '#4a3222';

  // ---------- Pinsel ----------
  // Fläche füllen und mit einem weichen braunen Strich umranden, wie in einem Bilderbuch
  function fuell(g, farbe, strich) {
    if (farbe) { g.fillStyle = farbe; g.fill(); }
    if (strich !== 0) { g.strokeStyle = TINTE; g.lineWidth = strich || 2.2; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
  }
  function kreis(g, x, y, r, farbe, strich) { g.beginPath(); g.arc(x, y, r, 0, 7); fuell(g, farbe, strich); }
  function oval(g, x, y, rx, ry, dreh, farbe, strich) { g.beginPath(); g.ellipse(x, y, rx, ry, dreh || 0, 0, 7); fuell(g, farbe, strich); }
  function eck(g, x, y, b, h, r, farbe, strich) { g.beginPath(); g.roundRect ? g.roundRect(x, y, b, h, r) : g.rect(x, y, b, h); fuell(g, farbe, strich); }
  function vieleck(g, p, farbe, strich) { g.beginPath(); p.forEach(function (q, k) { if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); fuell(g, farbe, strich); }
  // Weiche geschlossene Linie durch viele Punkte
  function weich(g, p, farbe, strich) {
    var n = p.length; g.beginPath(); g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (var k = 0; k < n; k++) { var q = p[(k + 1) % n]; g.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + q[0]) / 2, (p[k][1] + q[1]) / 2); }
    g.closePath(); fuell(g, farbe, strich);
  }
  function linie(g, p, farbe, dick) { g.beginPath(); g.moveTo(p[0], p[1]); if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.strokeStyle = farbe; g.lineWidth = dick; g.lineCap = 'round'; g.stroke(); }
  // Ein Glied (Arm, Bein) mit Rand: erst dick in Braun, dann etwas dünner in Farbe
  function glied(g, p, farbe, dick) { linie(g, p, TINTE, dick + 4); linie(g, p, farbe, dick); }
  function dunkler(f, k) { var c = new THREE.Color(f); c.multiplyScalar(k || 0.75); return '#' + c.getHexString(); }

  // ---------- Landschaft ----------
  var HIMMEL = { tag: ['#8ecbf0', '#e9f6fb'], abend: ['#e98a6b', '#fde3a7'], regen: ['#8fa3b0', '#d3dde2'], nacht: ['#1c2850', '#5b5f9c'], traum: ['#b79be0', '#ffe3f1'] };
  function himmel(g, art) {
    var v = g.createLinearGradient(0, 0, 0, 220); v.addColorStop(0, HIMMEL[art][0]); v.addColorStop(1, HIMMEL[art][1]); g.fillStyle = v; g.fillRect(0, 0, B, H);
    if (art === 'tag') { sonne(g, 408, 56, 26); wolke(g, 96, 56, 1); wolke(g, 268, 38, 0.7); }
    else if (art === 'abend') { kreis(g, 372, 142, 38, '#fff0b0', 0); wolke(g, 110, 60, 0.9, '#f7c3a5'); wolke(g, 250, 88, 0.6, '#f7c3a5'); }
    else if (art === 'regen') { wolke(g, 90, 50, 1.5, '#b9c5cc'); wolke(g, 260, 40, 1.7, '#a9b7bf'); wolke(g, 410, 58, 1.3, '#b9c5cc'); }
    else {
      for (var k = 0; k < 40; k++) stern(g, (k * 137 + 20) % B, (k * 61 + 12) % 190, k % 5 ? 1.6 : 4, art === 'traum' ? '#ffffff' : '#fff3c4');
      kreis(g, 404, 58, 27, '#fff3c4', 0); kreis(g, 416, 50, 24, art === 'traum' ? '#bda3e2' : '#28335f', 0);
    }
  }
  function sonne(g, x, y, r) { for (var k = 0; k < 12; k++) { var w = k * Math.PI / 6; linie(g, [x + Math.cos(w) * (r + 7), y + Math.sin(w) * (r + 7), x + Math.cos(w) * (r + 15), y + Math.sin(w) * (r + 15)], '#f6b93b', 4); } kreis(g, x, y, r, '#ffd84d'); }
  function wolke(g, x, y, s, f) { g.fillStyle = f || '#ffffff'; [[-30, 4, 17], [-10, -7, 23], [16, -4, 21], [36, 6, 14]].forEach(function (k) { g.beginPath(); g.arc(x + k[0] * s, y + k[1] * s, k[2] * s, 0, 7); g.fill(); }); g.fillRect(x - 32 * s, y + 4 * s, 70 * s, 16 * s); }
  function stern(g, x, y, r, f) { g.fillStyle = f; g.beginPath(); for (var k = 0; k < 10; k++) { var q = k % 2 ? r * 0.45 : r, w = k * Math.PI / 5; g.lineTo(x + Math.sin(w) * q, y - Math.cos(w) * q); } g.fill(); }
  function wiese(g, art) {
    var F = { tag: ['#9fd07a', '#7fbf5a', '#6aad49'], abend: ['#c2a765', '#94a04f', '#768c42'], regen: ['#86a585', '#6f9a68', '#5d8a55'], nacht: ['#33476a', '#2b4a4c', '#26423c'], traum: ['#d7b8ec', '#b9dfc0', '#9bd1a9'] }[art];
    weich(g, [[-60, 340], [-40, 190], [70, 160], [190, 200], [300, 168], [430, 158], [530, 200], [540, 340]], F[0], 0);
    weich(g, [[-60, 350], [-40, 222], [110, 232], [240, 208], [380, 226], [530, 216], [540, 350]], F[1], 0);
    weich(g, [[-60, 360], [-40, 268], [120, 258], [300, 270], [530, 256], [540, 360]], F[2], 0);
    for (var k = 0; k < 16; k++) { var x = (k * 97 + 24) % B, y = 282 + (k * 31) % 34; linie(g, [x, y, x - 2, y - 7], dunkler(F[2], 0.85), 2); linie(g, [x + 4, y, x + 7, y - 6], dunkler(F[2], 0.85), 2); if (art !== 'nacht' && k % 3 === 0) blume(g, x + 14, y - 2, ['#ffffff', '#f7d046', '#e96b9f'][k % 9 / 3 | 0]); }
  }
  function blume(g, x, y, f) { g.fillStyle = f; for (var k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 3.4, y + Math.sin(k * 1.26) * 3.4, 2.6, 0, 7); g.fill(); } g.fillStyle = '#e8a020'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
  function baum(g, x, y, s, f) { eck(g, x - 6 * s, y - 40 * s, 12 * s, 42 * s, 3, '#8a5a33'); weich(g, [[-34, -46], [-40, -76], [-14, -108], [18, -106], [40, -78], [34, -46], [0, -36]].map(function (p) { return [x + p[0] * s, y + p[1] * s]; }), f || '#5fa046'); }
  function zaun(g, y, x0, x1) { for (var x = x0; x <= x1; x += 46) eck(g, x - 4, y - 32, 8, 40, 2, '#f3e6cc', 1.8); [y - 24, y - 9].forEach(function (z) { eck(g, x0 - 10, z, x1 - x0 + 20, 6, 2, '#f3e6cc', 1.8); }); }
  function stall(g, x, y, s, licht) {
    vieleck(g, [[x, y], [x, y - 62 * s], [x + 130 * s, y - 62 * s], [x + 130 * s, y]], '#b9553f'); vieleck(g, [[x - 12 * s, y - 58 * s], [x + 22 * s, y - 104 * s], [x + 108 * s, y - 104 * s], [x + 142 * s, y - 58 * s]], '#7d4632');
    vieleck(g, [[x + 46 * s, y], [x + 46 * s, y - 44 * s], [x + 84 * s, y - 44 * s], [x + 84 * s, y]], licht ? '#ffd98a' : '#5c3526'); linie(g, [x + 65 * s, y - 2, x + 65 * s, y - 44 * s], '#f3e6cc', 3 * s);
    [12, 98].forEach(function (f) { eck(g, x + f * s, y - 44 * s, 22 * s, 20 * s, 2, licht ? '#ffe9a8' : '#cfe9f7', 2); });
  }
  function regen(g) { for (var k = 0; k < 60; k++) { var x = (k * 83) % 500, y = (k * 47) % 300; linie(g, [x, y, x - 5, y + 14], 'rgba(220,236,246,0.75)', 2); } }

  // ---------- Pferde ----------
  // x, y = zwischen den Hufen am Boden; s = Größe; o = { fell, maehne, art: steh | galopp | grast | sprung, blick: -1 = nach links, sattel }
  function pferd(g, x, y, s, o) {
    var f = o.fell, m = o.maehne, art = o.art || 'steh', hinten = dunkler(f, 0.8), huf = '#4a3a30';
    g.save(); g.translate(x, y); g.scale(s * (o.blick || 1), s); if (art === 'sprung') g.rotate(-0.24); else if (art === 'galopp') g.rotate(-0.05);
    function bein(p, farbe) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = TINTE; g.lineWidth = 14; g.stroke(); g.strokeStyle = farbe; g.lineWidth = 10; g.stroke(); kreis(g, p[4], p[5] - 1, 6.4, huf, 0); }
    var L = { steh: [[-46, -70, -50, -34, -47, -5], [-32, -66, -30, -34, -33, -5], [36, -66, 38, -34, 36, -5], [50, -68, 49, -34, 51, -5]],
      galopp: [[-48, -72, -74, -46, -98, -30], [-36, -66, -54, -34, -82, -16], [40, -66, 72, -48, 66, -20], [50, -70, 88, -66, 106, -42]],
      sprung: [[-48, -72, -72, -44, -104, -34], [-38, -66, -58, -36, -88, -20], [42, -66, 66, -62, 54, -40], [50, -72, 76, -70, 66, -46]] };
    L.grast = L.steh; var q = L[art];
    // Schweif, die Beine auf der anderen Seite
    var weht = art === 'galopp' || art === 'sprung';
    weich(g, weht ? [[-58, -92], [-84, -110], [-122, -96], [-134, -72], [-104, -84], [-78, -78], [-58, -76]] : [[-58, -94], [-78, -90], [-84, -56], [-78, -22], [-68, -24], [-68, -56], [-56, -76]], m);
    bein(q[1], hinten); bein(q[2], hinten);
    // Rumpf mit Hals und Kopf in einem Zug
    if (art === 'grast') weich(g, [[-62, -84], [-48, -106], [-10, -100], [24, -102], [52, -92], [80, -58], [98, -30], [116, -16], [114, -2], [98, -4], [82, -18], [62, -40], [44, -56], [10, -50], [-30, -52], [-58, -60]], f);
    else weich(g, [[-62, -84], [-50, -108], [-12, -100], [22, -102], [44, -122], [58, -152], [66, -166], [82, -166], [98, -152], [118, -136], [120, -122], [104, -118], [88, -128], [82, -122], [76, -94], [60, -62], [30, -52], [-20, -50], [-54, -58]], f);
    bein(q[0], f); bein(q[3], f);
    var kx = art === 'grast' ? 94 : 82, ky = art === 'grast' ? -34 : -150;
    if (art === 'grast') { weich(g, [[26, -104], [52, -98], [84, -62], [96, -38], [84, -40], [66, -62], [44, -82]], m); vieleck(g, [[84, -44], [92, -60], [98, -42]], f); }
    else { weich(g, [[20, -104], [30, -124], [44, -150], [60, -172], [74, -172], [66, -152], [56, -126], [46, -106], [34, -96]], m); vieleck(g, [[66, -164], [68, -184], [79, -166]], f); weich(g, [[66, -172], [84, -170], [90, -154], [80, -158]], m, 1.6); }
    kreis(g, kx + 4, ky + 2, 3.4, TINTE, 0); kreis(g, kx + 5, ky + 1, 1.1, '#fff', 0);
    if (art === 'grast') { kreis(g, 109, -9, 1.6, TINTE, 0); } else { kreis(g, 114, -130, 1.7, TINTE, 0); linie(g, [104, -122, 108, -119, 114, -122], TINTE, 1.8); oval(g, 92, -139, 5, 3.4, 0, 'rgba(240,120,120,0.35)', 0); }
    if (o.sattel) { weich(g, [[-22, -106], [20, -106], [22, -78], [-20, -76]], o.sattel); weich(g, [[-14, -112], [0, -106], [16, -112], [14, -92], [-10, -92]], '#7a4a2a'); }
    g.restore();
  }
  // ---------- Kinder ----------
  // x, y = zwischen den Füßen; o = Outfit { jacke, hose, stiefel, haare, frisur }, art: steh | jubel | arbeitet | reitet | sitzt
  function kind(g, x, y, s, o, art) {
    g.save(); g.translate(x, y); g.scale(s, s);
    var HAUT = '#f6cda8', A = { steh: [[-15, -66, -25, -44], [15, -66, 26, -46]], jubel: [[-15, -68, -32, -98], [15, -68, 33, -98]], arbeitet: [[-13, -66, 20, -52], [14, -68, 38, -62]], reitet: [[-10, -64, 22, -52], [12, -66, 30, -54]] }[art] || [[-15, -66, -25, -44], [15, -66, 26, -46]];
    var lang = o.frisur && !/kurz/.test(o.frisur);
    if (lang) weich(g, [[-17, -110], [-24, -86], [-20, -64], [-8, -72], [8, -72], [20, -64], [24, -86], [17, -110]], o.haare);      // lange Haare liegen hinter dem Kopf
    if (art === 'reitet') { glied(g, [4, -38, 20, -24, 14, -2], o.hose, 11); oval(g, 17, 1, 9, 5, 0, o.stiefel); }
    else { glied(g, [-7, -38, -8, -12], o.hose, 11); glied(g, [7, -38, 8, -12], o.hose, 11); [-1, 1].forEach(function (v) { eck(g, v * 8 - 7, -17, 14, 16, 4, o.stiefel); oval(g, v * 10, -2, 9, 4.5, 0, o.stiefel); }); }
    glied(g, A[0], o.jacke, 9); kreis(g, A[0][2], A[0][3], 4.6, HAUT);
    weich(g, [[-14, -76], [14, -76], [19, -52], [16, -32], [-16, -32], [-19, -52]], o.jacke);
    glied(g, A[1], o.jacke, 9); kreis(g, A[1][2], A[1][3], 4.6, HAUT);
    kreis(g, 0, -96, 20, HAUT);
    g.beginPath(); g.arc(0, -97, 21, Math.PI * 0.98, Math.PI * 2.02); g.quadraticCurveTo(12, -106, 2, -110); g.quadraticCurveTo(-10, -102, -21, -97); fuell(g, o.haare);
    if (/zoepfe|zopf|flecht/.test(o.frisur || '')) [-1, 1].forEach(function (v) { weich(g, [[v * 20, -98], [v * 32, -90], [v * 30, -70], [v * 22, -76]], o.haare); kreis(g, v * 21, -95, 3.4, '#e84393', 1.4); });
    [-1, 1].forEach(function (v) { kreis(g, v * 7, -94, 2.3, TINTE, 0); oval(g, v * 12, -88, 4, 2.6, 0, 'rgba(236,110,110,0.45)', 0); });
    linie(g, [-6, -86, 0, -80, 6, -86], TINTE, 2);
    g.restore();
  }
  function katze(g, x, y, s, f) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.moveTo(24, -8); g.quadraticCurveTo(54, -14, 46, -44); g.strokeStyle = TINTE; g.lineWidth = 12; g.lineCap = 'round'; g.stroke(); g.strokeStyle = f; g.lineWidth = 8; g.stroke();
    weich(g, [[-22, 0], [-20, -34], [0, -46], [20, -34], [28, 0]], f); vieleck(g, [[-20, -58], [-18, -80], [-5, -66]], f); vieleck(g, [[20, -58], [18, -80], [5, -66]], f); oval(g, 0, -54, 22, 18, 0, f); oval(g, 0, -16, 11, 14, 0, '#fff7ea', 0);
    [-1, 1].forEach(function (v) { linie(g, [v * 12, -56, v * 8, -52, v * 4, -56], TINTE, 2.2); linie(g, [v * 10, -46, v * 28, -48], TINTE, 1.2); linie(g, [v * 10, -44, v * 27, -41], TINTE, 1.2); oval(g, v * 9, -2, 8, 5, 0, f); });
    vieleck(g, [[-3, -49], [3, -49], [0, -45]], '#e9849a', 1.2); linie(g, [-5, -42, 0, -39, 5, -42], TINTE, 1.8); g.restore();
  }
  function eimer(g, x, y, s, f, voll) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.arc(0, -26, 17, Math.PI, 0); g.strokeStyle = TINTE; g.lineWidth = 2.4; g.stroke(); vieleck(g, [[-18, -26], [18, -26], [14, 0], [-14, 0]], f); oval(g, 0, -26, 18, 5, 0, voll || '#dff0fa'); g.restore(); }
  function moehre(g, x, y, s, w) { g.save(); g.translate(x, y); g.rotate(w || 0); g.scale(s, s); [-0.4, 0, 0.4].forEach(function (v) { linie(g, [-14, 0, -27, v * 24], '#4f9a3f', 4); }); weich(g, [[-15, -6], [-13, 7], [8, 4], [22, 0], [8, -5]], '#f08a24'); g.restore(); }
  function herz(g, x, y, s, f) { g.beginPath(); g.moveTo(x, y + 8 * s); g.bezierCurveTo(x - 16 * s, y - 4 * s, x - 7 * s, y - 15 * s, x, y - 5 * s); g.bezierCurveTo(x + 7 * s, y - 15 * s, x + 16 * s, y - 4 * s, x, y + 8 * s); fuell(g, f || '#e8536b', 1.8); }
  function schirm(g, x, y, s, f) { g.save(); g.translate(x, y); g.scale(s, s); linie(g, [0, 0, 0, 62], TINTE, 3.4); g.beginPath(); g.moveTo(-46, 6); g.quadraticCurveTo(-42, -42, 0, -44); g.quadraticCurveTo(42, -42, 46, 6); g.quadraticCurveTo(34, -5, 23, 5); g.quadraticCurveTo(12, -5, 0, 5); g.quadraticCurveTo(-12, -5, -23, 5); g.quadraticCurveTo(-34, -5, -46, 6); fuell(g, f); g.restore(); }

  // ---------- Die Bilder ----------
  // Wer das Heu gibt und reitet, das bist du (i.ich); i.lotte = Lottes Farben; i.pf = dein Pferd; i.zeit = tag | abend | regen
  var MOTIVE = [
    { id: 'party', wenn: ['party'], frage: 'Die Übernachtungsparty', text: 'Licht aus, Taschenlampe an! Wir haben Geschichten erzählt, bis Mama rief: „Jetzt aber schlafen!“', male: function (g, i) {
      g.fillStyle = '#39406e'; g.fillRect(0, 0, B, H); eck(g, -10, 238, 500, 100, 0, '#6a4d5e', 0); vieleck(g, [[238, 262], [120, 20], [360, 20]], 'rgba(255,240,180,0.5)', 0); kreis(g, 240, 76, 62, '#fff3c4', 0);
      pferd(g, 232, 122, 0.62, { fell: '#5a4632', maehne: '#5a4632' }); for (var k = 0; k < 11; k++) { kreis(g, 20 + k * 44, 16 + (k % 2) * 7, 5, ['#ffd76a', '#ff9ec4', '#9fdcff'][k % 3], 1.4); }
      kind(g, 132, 290, 1.25, mit(i.ich, { jacke: '#5a6fc0', hose: '#5a6fc0', stiefel: '#f1c40f' }), 'jubel'); kind(g, 348, 290, 1.25, mit(LOTTE, { jacke: '#f3a6c4', hose: '#f3a6c4', stiefel: '#ffffff' }), 'jubel');
      eck(g, 66, 280, 150, 30, 9, '#7f9fd6'); eck(g, 268, 280, 150, 30, 9, '#f1c0d9'); eck(g, 228, 262, 24, 30, 5, '#f1c40f'); katze(g, 434, 300, 0.7, '#e8a24a'); } },
    { id: 'geburtstag', wenn: ['geburtstag'], frage: 'Mein Geburtstag', text: 'Alle haben gesungen, die Torte war rosa, und beim Auspusten hat Mats heimlich mitgepustet.', male: function (g, i) {
      himmel(g, 'tag'); wiese(g, 'tag');
      linie(g, [20, 70, 130, 104, 240, 112, 350, 104, 460, 70], TINTE, 2); ['#e84393', '#2e86c1', '#f1c40f', '#27ae60', '#e67e22', '#8e44ad', '#e84393', '#2e86c1'].forEach(function (f, k) { var x = 50 + k * 54, y = 72 + (1 - Math.pow((x - 240) / 220, 2)) * 40; vieleck(g, [[x - 13, y], [x + 13, y], [x, y + 26]], f); });
      [[34, 170, '#e84393'], [66, 146, '#f1c40f'], [446, 168, '#2e86c1'], [414, 148, '#27ae60']].forEach(function (b) { linie(g, [b[0], b[1] + 20, b[0] + (b[0] < 200 ? 6 : -6), 262], TINTE, 1.4); oval(g, b[0], b[1], 17, 21, 0, b[2]); });
      kind(g, 150, 282, 1.25, i.lotte, 'jubel'); kind(g, 330, 282, 1.25, i.ich, 'jubel'); vieleck(g, [[306, 142], [306, 122], [318, 132], [330, 116], [342, 132], [354, 122], [354, 142]], '#f1c40f'); vieleck(g, [[132, 142], [150, 102], [168, 142]], '#2e86c1');
      eck(g, 84, 244, 312, 18, 6, '#fffaf0'); eck(g, 100, 262, 12, 44, 3, '#b98a55'); eck(g, 368, 262, 12, 44, 3, '#b98a55');
      eck(g, 192, 204, 96, 40, 8, '#ffb6d0'); eck(g, 192, 198, 96, 14, 7, '#fff7ef'); [206, 223, 240, 257, 274].forEach(function (x) { linie(g, [x, 198, x, 180], '#2e86c1', 4); oval(g, x, 173, 3.4, 6, 0, '#ffc94d', 1); });
      eck(g, 104, 220, 32, 24, 3, '#8e44ad'); linie(g, [120, 220, 120, 244], '#f1c40f', 4); eck(g, 344, 216, 34, 28, 3, '#27ae60'); linie(g, [361, 216, 361, 244], '#e84393', 4); herz(g, 240, 150, 0.9);
    } },
    { id: 'schaum', wenn: [], frage: '', text: 'Beim Zähneputzen hatten wir so viel Schaum im Gesicht, dass wir aussahen wie zwei Weihnachtsmänner.', male: function (g, i) {
      g.fillStyle = '#cfe9ee'; g.fillRect(0, 0, B, H); for (var x = 0; x < 12; x++) for (var y = 0; y < 6; y++) eck(g, x * 42 - 8, y * 42 - 6, 38, 38, 4, (x + y) % 2 ? '#e4f4f6' : '#d6eef1', 0);
      eck(g, 78, 26, 324, 214, 26, '#fffaf0'); eck(g, 90, 38, 300, 190, 18, '#bfe0ea'); kind(g, 176, 292, 1.75, mit(i.ich, { jacke: '#5a6fc0', hose: '#5a6fc0' }), 'arbeitet'); kind(g, 306, 292, 1.75, mit(LOTTE, { jacke: '#f3a6c4', hose: '#f3a6c4' }), 'arbeitet');
      [176, 306].forEach(function (m) { [[0, 0, 13], [-14, -3, 10], [14, -3, 10], [-8, 13, 11], [9, 13, 10], [1, 23, 9]].forEach(function (p) { kreis(g, m + p[0], 146 + p[1], p[2], '#ffffff', 1.6); }); });
      for (var k = 0; k < 12; k++) kreis(g, 30 + (k * 71) % 430, 40 + (k * 53) % 190, 5 + k % 4 * 3, 'rgba(255,255,255,0.75)', 1.2); eck(g, 20, 252, 440, 70, 16, '#ffffff'); eck(g, 226, 236, 28, 20, 5, '#c9ced4'); } },
    { id: 'putzen', wenn: ['putzen', 'sauber', 'hufe'], frage: 'Das Putzen mit {pferd}', text: 'Heute wurde geputzt, bis es schäumte. {pferd} glänzte danach wie eine Kastanie!', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); stall(g, 16, 236, 1.1); pferd(g, 268, 296, 1.15, i.pf); kind(g, 166, 302, 1.15, i.ich, 'arbeitet');
      for (var k = 0; k < 16; k++) kreis(g, 214 + (k * 37) % 116, 176 + (k * 23) % 62, 4 + k % 4 * 2, 'rgba(255,255,255,0.9)', 1.2); eimer(g, 112, 306, 1.1, '#3f86c9'); } },
    { id: 'futter', wenn: ['fuettern', 'moehre', 'gefuettert'], frage: 'Als ich gefüttert habe', text: '{pferd} hatte einen Bärenhunger. Die letzte Möhre war – schwups – in einem Happs weg.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); baum(g, 60, 230, 1); zaun(g, 254, 20, 460); pferd(g, 176, 298, 1.2, i.pf); kind(g, 356, 304, 1.2, i.ich, 'steh'); moehre(g, 326, 246, 1, Math.PI); eimer(g, 412, 306, 1.1, '#d0503a', '#f08a24'); moehre(g, 406, 276, 0.7, 2); herz(g, 316, 118, 1.2); } },
    { id: 'ritt', wenn: ['ritt', 'ausritt', 'slalom', 'longe'], frage: 'Das Reiten', text: 'Und dann ging es los: über die Wiese, so schnell wie der Wind! Die Mähne flog, und du hast gelacht.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); baum(g, 50, 232, 1.1); baum(g, 424, 226, 0.8); pferd(g, 232, 292, 1.15, mit(i.pf, { art: 'galopp', sattel: '#e84393' })); kind(g, 232, 214, 0.95, i.ich, 'reitet');
      [[60, 262], [84, 280], [52, 294]].forEach(function (p, k) { linie(g, [p[0], p[1], p[0] - 40 - k * 8, p[1]], 'rgba(255,255,255,0.8)', 3); wolke(g, p[0] + 24, p[1] + 14, 0.24, '#e6d6b4'); }); } },
    { id: 'springen', wenn: ['springen', 'springTurnier', 'gelaende'], frage: 'Der große Sprung', text: 'Anlauf, Absprung – und hoch! {pferd} flog über die bunten Stangen, und keine einzige ist gefallen.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); [148, 330].forEach(function (x) { eck(g, x - 7, 176, 14, 122, 3, '#fffaf0'); }); [204, 232, 262].forEach(function (y) { for (var k = 0; k < 6; k++) eck(g, 154 + k * 29, y, 29, 10, 2, k % 2 ? '#fffaf0' : '#d8453a', 1.8); });
      pferd(g, 236, 212, 1.0, mit(i.pf, { art: 'sprung', sattel: '#3f86c9' })); kind(g, 234, 136, 0.8, i.ich, 'reitet'); stern(g, 80, 110, 11, '#ffd84d'); stern(g, 396, 132, 9, '#ffd84d'); } },
    { id: 'pokal', wenn: ['rennen', 'kuer', 'volti', 'dressurE', 'dressur'], frage: 'Der Wettkampf', text: 'Was für ein Wettkampf! Alle haben geklatscht, und am Ende gab es für {pferd} eine Extra-Möhre.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); for (var k = 0; k < 11; k++) vieleck(g, [[k * 46 - 6, 22 + Math.sin(k) * 7], [k * 46 + 24, 22 + Math.sin(k + 1) * 7], [k * 46 + 10, 50]], ['#e84393', '#f7d046', '#3f86c9', '#5fa046'][k % 4], 1.6);
      pferd(g, 176, 300, 1.2, i.pf); kind(g, 336, 304, 1.25, i.ich, 'jubel'); vieleck(g, [[412, 250], [448, 250], [440, 282], [420, 282]], '#ffcf3f'); eck(g, 424, 282, 12, 12, 1, '#ffcf3f'); eck(g, 412, 294, 36, 10, 2, '#7a4a2a'); for (k = 0; k < 26; k++) { g.fillStyle = ['#e84393', '#f7d046', '#3f86c9'][k % 3]; g.fillRect((k * 71) % B, 60 + (k * 43) % 140, 6, 6); } } },
    { id: 'fohlen', wenn: ['fohlen', 'fohlenRein', 'fohlenPflege', 'aufzucht'], frage: 'Das Fohlen', text: 'Das Fohlen hat heute Bocksprünge geübt. Beim dritten Mal ist es über seine eigenen Beine gepurzelt.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); zaun(g, 238, 10, 470); pferd(g, 130, 296, 1.05, { fell: '#a4643a', maehne: '#4a2a18', art: 'grast' }); pferd(g, 306, 284, 0.68, { fell: '#c4814c', maehne: '#5c3420', art: 'galopp' });
      kind(g, 424, 304, 1.05, i.ich, 'jubel'); linie(g, [230, 290, 256, 236, 288, 268], 'rgba(255,255,255,0.8)', 3); } },
    { id: 'mist', wenn: ['mist', 'box', 'stroh'], frage: 'Das Ausmisten (haha!)', text: 'Der Mistberg war so hoch wie ein Turm. Aber zusammen ging es ruckzuck, und die Box duftete nach Stroh.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); stall(g, 300, 246, 1.2); weich(g, [[20, 300], [40, 236], [84, 200], [124, 236], [152, 300]], '#8a6a3a'); for (var k = 0; k < 14; k++) linie(g, [40 + (k * 29) % 92, 292 - (k * 17) % 60, 54 + (k * 29) % 92, 286 - (k * 17) % 60], '#d9b75a', 3);
      kind(g, 208, 304, 1.2, i.ich, 'arbeitet'); linie(g, [226, 226, 262, 296], TINTE, 7); linie(g, [226, 226, 262, 296], '#b98a55', 4); [-8, 0, 8].forEach(function (v) { linie(g, [262 + v, 294, 266 + v, 310], TINTE, 3); });
      vieleck(g, [[308, 262], [392, 262], [376, 290], [322, 290]], '#3e8f4a'); kreis(g, 330, 298, 12, '#555'); linie(g, [388, 266, 424, 256], TINTE, 5); kind(g, 440, 304, 1.1, i.lotte, 'steh'); } },
    { id: 'katze', wenn: ['katze'], frage: 'Das Kuscheln mit Minka', text: 'Minka lag in der Sonne und schnurrte so laut, dass Lotte dachte, der Traktor kommt.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); baum(g, 420, 236, 1.3); eck(g, 84, 236, 190, 14, 3, '#c08a52'); [102, 246].forEach(function (x) { eck(g, x, 250, 12, 46, 2, '#8a5a33'); }); katze(g, 158, 236, 1.5, '#e79a4a'); kind(g, 336, 304, 1.25, i.ich, 'steh'); [[216, 150], [238, 122], [212, 100]].forEach(function (p, k) { herz(g, p[0], p[1], 1 + k * 0.25); }); } },
    { id: 'arzt', wenn: ['arzt', 'schmied'], frage: 'Der Besuch bei der Tierärztin', text: 'Einmal Huf hoch, einmal „Aaah!“ sagen. {pferd} war sehr tapfer und ist jetzt wieder kerngesund.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); stall(g, 20, 236, 1); pferd(g, 206, 298, 1.2, i.pf); kind(g, 366, 304, 1.35, { jacke: '#ffffff', hose: '#5d8fc9', stiefel: '#4a3222', haare: '#7a4a2a', frisur: 'dutt' }, 'arbeitet'); eck(g, 414, 272, 46, 32, 5, '#d8453a'); eck(g, 432, 278, 10, 22, 0, '#fff', 0); eck(g, 426, 284, 22, 10, 0, '#fff', 0); } },
    { id: 'feuer', wenn: ['feuer'], frage: 'Das Löschen beim Gewitter', text: 'Es hat geblitzt und gekracht! Aber mit dem Schlauch war das Feuer im Stroh ganz schnell gelöscht.', male: function (g, i) {
      himmel(g, 'regen'); wiese(g, 'regen'); vieleck(g, [[332, 30], [300, 96], [322, 96], [302, 156], [356, 78], [332, 78], [352, 30]], '#ffe066'); eck(g, 330, 254, 90, 48, 6, '#d9b75a'); weich(g, [[334, 258], [350, 206], [366, 234], [380, 190], [396, 232], [414, 258]], '#f08a24'); weich(g, [[354, 258], [374, 222], [394, 258]], '#ffe066', 0);
      kind(g, 130, 304, 1.3, i.ich, 'arbeitet'); g.beginPath(); g.moveTo(186, 222); g.quadraticCurveTo(270, 150, 356, 226); g.strokeStyle = '#9fdcff'; g.lineWidth = 9; g.stroke(); regen(g); } },
    { id: 'kekse', wenn: ['kekse'], frage: 'Das Keksebacken mit Mats', text: 'In der Küche hat es nach Keksen geduftet. Mats hatte so viel Mehl im Gesicht, dass Oma Rosa ihn für einen Schneemann hielt.', male: function (g, i) {
      eck(g, -10, -10, 500, 250, 0, '#fff0d2'); eck(g, 176, 44, 122, 88, 6, '#bfe3f7'); linie(g, [237, 44, 237, 132], '#8a5a33', 5); [150, 298].forEach(function (x) { eck(g, x, 34, 28, 112, 8, '#e8707a'); }); eck(g, -10, 228, 500, 110, 0, '#c98a4e');
      kind(g, 112, 268, 1.35, i.ich, 'arbeitet'); kind(g, 380, 268, 1.1, { jacke: '#f1a32e', hose: '#3a5a8a', stiefel: '#c0392b', haare: '#a4552a', frisur: 'kurz' }, 'jubel'); [[368, 160], [392, 170], [380, 150]].forEach(function (p) { kreis(g, p[0], p[1], 5, 'rgba(255,255,255,0.95)', 1); });
      eck(g, 34, 236, 412, 26, 6, '#b9793f'); eck(g, 60, 262, 18, 60, 2, '#8a5a33'); eck(g, 402, 262, 18, 60, 2, '#8a5a33'); g.beginPath(); g.arc(206, 206, 34, 0, Math.PI); g.closePath(); fuell(g, '#5d8fc9'); oval(g, 206, 206, 34, 9, 0, '#f3d9a4');
      eck(g, 256, 226, 98, 10, 3, '#55585e'); stern(g, 276, 218, 11, '#e0ab62'); herz(g, 306, 216, 1.1, '#f49ac1'); stern(g, 336, 218, 11, '#8ec9f0'); } },
    { id: 'decken', wenn: ['decken'], frage: 'Das Tischdecken', text: 'Der Tisch war so schön gedeckt wie an einem Geburtstag. Mats hat jeden Teller einzeln getragen – und keinen fallen lassen!', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); baum(g, 52, 230, 1.1); kind(g, 150, 276, 1.3, i.ich, 'arbeitet'); kind(g, 352, 276, 1.0, { jacke: '#f1a32e', hose: '#3a5a8a', stiefel: '#c0392b', haare: '#a4552a', frisur: 'kurz' }, 'arbeitet'); oval(g, 390, 212, 20, 7, 0, '#ffffff');
      eck(g, 60, 246, 360, 24, 5, '#fffaf0'); eck(g, 60, 264, 360, 8, 2, '#d8685a'); [84, 384].forEach(function (x) { eck(g, x, 272, 16, 44, 2, '#8a5a33'); }); [112, 190, 306].forEach(function (x) { oval(g, x, 250, 28, 7, 0, '#dcebf5'); }); eck(g, 240, 216, 20, 32, 5, '#5d8fc9'); [['#e84393', -14, -12], ['#f7d046', 0, -24], ['#e8536b', 14, -12]].forEach(function (b) { linie(g, [250, 216, 250 + b[1], 216 + b[2]], '#4f9a3f', 3); kreis(g, 250 + b[1], 214 + b[2], 8, b[0]); }); } },
    { id: 'ferien', wenn: [], text: 'Die Ferienkinder haben Verstecken gespielt. Leider hat Berta, das Huhn, jedes Versteck verraten.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); eck(g, 262, 176, 190, 92, 14, '#f7c53f'); [280, 336, 392].forEach(function (x) { eck(g, x, 190, 44, 34, 5, '#cfe9f7'); }); [306, 408].forEach(function (x) { kreis(g, x, 270, 19, '#444'); kreis(g, x, 270, 8, '#ccc'); });
      kind(g, 74, 304, 1.15, { jacke: '#e67e22', hose: '#3a5a8a', stiefel: '#4a3222', haare: '#5a3a22', frisur: 'kurz' }, 'jubel'); kind(g, 150, 304, 1.05, { jacke: '#27ae60', hose: '#7a4a8a', stiefel: '#4a3222', haare: '#e6c35c', frisur: 'zoepfe' }, 'steh'); kind(g, 222, 304, 1.15, i.ich, 'jubel'); huhn(g, 356, 306, 1.2); } },
    { id: 'regen', wenn: [], text: 'Es hat geregnet, und der ganze Hof war voller Pfützen. Lotte ist in die allergrößte gehüpft. Platsch!', male: function (g, i) {
      himmel(g, 'regen'); wiese(g, 'regen'); stall(g, 312, 238, 1.1, true); oval(g, 178, 300, 104, 14, 0, '#a9d0e6'); kind(g, 176, 288, 1.25, i.lotte, 'jubel'); [[-1, 0], [1, 0]].forEach(function (v) { for (var k = 0; k < 4; k++) kreis(g, 178 + v[0] * (34 + k * 15), 276 - Math.sin(k * 0.9) * 26, 5 - k * 0.6, '#cfe9f7', 1.4); });
      kind(g, 356, 306, 1.15, i.ich, 'steh'); schirm(g, 386, 176, 1.35, '#e84393'); regen(g); } },
    { id: 'huehner', wenn: [], text: 'Die Hühner sind Lotte hinterhergelaufen, einmal rund um den Stall. Sie dachten, in der Tasche wären Körner.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); stall(g, 26, 236, 1.2); kind(g, 368, 304, 1.3, i.lotte, 'jubel'); [[282, 304], [226, 298], [172, 306], [124, 300]].forEach(function (p, k) { huhn(g, p[0], p[1], 1.15 - k * 0.08, k % 2 ? '#c07a45' : '#fffaf0'); }); } },
    { id: 'koppel', wenn: [], text: 'Auf der Koppel haben alle Pferde zusammen gegrast. Nur Krümel hat heimlich über den Zaun geschaut, ob noch Möhren kommen.', male: function (g, i) {
      himmel(g, i.zeit); wiese(g, i.zeit); baum(g, 430, 232, 1.2); pferd(g, 92, 270, 0.72, { fell: '#efe7da', maehne: '#cfc4b4', art: 'grast' }); pferd(g, 236, 262, 0.68, { fell: '#3a3230', maehne: '#1e1a18', art: 'grast', blick: -1 }); pferd(g, 330, 300, 1.05, { fell: '#d9a05a', maehne: '#fff3dc' }); zaun(g, 300, 10, 470); } },
    { id: 'abend', wenn: [], text: 'Am Abend wurde es ganz still. Im Stall brannte noch Licht, und die Pferde haben leise geschnaubt: Gute Nacht!', male: function (g, i) {
      himmel(g, 'abend'); wiese(g, 'abend'); stall(g, 150, 262, 1.6, true); pferd(g, 78, 302, 0.9, mit(i.pf, { blick: 1 })); katze(g, 418, 302, 1.0, '#e79a4a'); } },
    // ---------- Träume: für das Frühstück ----------
    { id: 'traum1', traum: true, text: 'Ich habe geträumt, dass {pferd} Flügel hat. Wir sind ganz hoch über den Hof geflogen, bis zu den Sternen.', male: function (g, i) {
      himmel(g, 'traum'); wolke(g, 90, 270, 2); wolke(g, 380, 282, 2.4); wolke(g, 240, 310, 2.6); pferd(g, 236, 254, 1.05, mit(i.pf, { art: 'galopp' })); weich(g, [[214, 166], [150, 96], [108, 92], [120, 118], [112, 136], [138, 148], [150, 168], [206, 184]], '#ffffff'); kind(g, 246, 178, 0.85, i.lotte, 'reitet'); } },
    { id: 'traum2', traum: true, text: 'Da stand ein Berg, aber er war ganz aus Möhren! Die Pferde haben ihn in einer einzigen Nacht aufgefuttert.', male: function (g, i) {
      himmel(g, 'traum'); wiese(g, 'traum'); for (var r = 0; r < 6; r++) for (var k = 0; k < 6 - r; k++) moehre(g, 176 + r * 17 + k * 34, 292 - r * 24, 1.25, (k % 2 ? 0.25 : -0.2)); pferd(g, 96, 300, 1.05, i.pf); pferd(g, 408, 300, 1.0, { fell: '#efe7da', maehne: '#cfc4b4', blick: -1 }); } },
    { id: 'traum3', traum: true, text: 'Und zum Schluss konnte Minka sprechen! Sie hat gesagt: „Aufstehen, es gibt Frühstück!“ Dann bin ich aufgewacht.', male: function (g, i) {
      himmel(g, 'traum'); wiese(g, 'traum'); katze(g, 176, 300, 2.3, '#e79a4a'); kind(g, 372, 304, 1.3, i.lotte, 'jubel'); eck(g, 234, 74, 150, 54, 22, '#fffdf6'); vieleck(g, [[252, 124], [280, 124], [240, 150]], '#fffdf6', 0); g.fillStyle = TINTE; g.font = 'bold 25px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.fillText('Frühstück!', 309, 109); } }
  ];
  function huhn(g, x, y, s, f) { g.save(); g.translate(x, y); g.scale(s, s); [-5, 6].forEach(function (v) { linie(g, [v, -12, v, 0], '#e8a020', 3); }); weich(g, [[-24, -34], [-12, -26], [4, -28], [8, -48], [20, -48], [22, -28], [12, -10], [-10, -10]], f || '#fffaf0'); kreis(g, 15, -41, 1.9, TINTE, 0); vieleck(g, [[21, -41], [30, -38], [21, -35]], '#e8a020', 1.4); kreis(g, 11, -51, 3.4, '#d8453a', 1.2); kreis(g, 17, -52, 3.4, '#d8453a', 1.2); g.restore(); }
  function mit(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

  // ---------- Farben und Namen ----------
  var LOTTE = { jacke: '#c0392b', hose: '#5d6f8f', stiefel: '#4a3222', haare: '#a65a2a', frisur: 'zoepfe' };
  function hex(z) { return '#' + ('000000' + (z >>> 0).toString(16)).slice(-6); }
  function meinPferd() {
    var id = STAND.meins(), P = typeof PFERDE !== 'undefined' ? PFERDE.hol(id) : null, name = (P && P.name) || 'Dein Pferd';
    var FELL = { brauner: ['#8f5530', '#33211a'], fuchs: ['#b5662f', '#c47a3f'], schimmel: ['#efe9df', '#d4cbbd'], rappe: ['#3b3432', '#1f1b1a'], palomino: ['#dcab5e', '#fff4dd'], apfel: ['#b9bcc2', '#e6e6ea'], schecke: ['#a86a40', '#fff7ea'] }[P && P.fell] || ['#8f5530', '#33211a'];
    return { name: name, fell: FELL[0], maehne: FELL[1] };
  }
  function farben(zeit) {
    var o = KERN.spieler().outfit, P = meinPferd();
    return { ich: { jacke: o.jacke || '#e84393', hose: o.hose || '#ffffff', stiefel: o.stiefel || '#3a2a1c', haare: o.haare || '#e6c35c', frisur: o.art === 'junge' ? 'kurz' : (o.frisur || 'zopf') }, lotte: LOTTE, pf: { fell: P.fell, maehne: P.maehne }, name: P.name, zeit: zeit };
  }
  function motiv(id) { return MOTIVE.filter(function (m) { return m.id === id; })[0]; }
  function fuellText(t) { return t.replace(/\{pferd\}/g, KERN.esc(meinPferd().name)); }

  // ---------- Was ist passiert? ----------
  function buch() { STAND.tagebuch(); return d.tagebuch; }
  function erlebt(liste) { return MOTIVE.filter(function (m) { return m.wenn && m.wenn.some(function (w) { return liste.indexOf(w) >= 0; }); }).map(function (m) { return m.id; }); }
  // Was könnte heute das Schönste gewesen sein? (höchstens drei Antworten für Mamas Frage)
  function auswahl() { return erlebt(buch().heute).slice(0, 3).map(function (id) { return { id: id, text: fuellText(motiv(id).frage) }; }); }
  // Drei Bilder aussuchen: erst, was du wirklich gemacht hast (das Schönste zuletzt), dann, was sonst auf dem Hof los war
  function geschichte(zeit, liebstes) {
    var T = buch(), frueh = zeit === 'frueh', liste = frueh ? T.gestern : T.heute, ids = erlebt(liste), tag = KALENDER.tag();
    if (frueh && liste.indexOf('party') >= 0) return { titel: 'Unsere Übernachtungsparty', bilder: ['schaum', 'party', 'traum1'] };
    if (frueh && (T.gezeigt === tag - 1 || !ids.length)) return { titel: 'Lottes Traum', bilder: ['traum1', 'traum2', 'traum3'] };
    var sonst = [(d.wetter === 'regen' || d.wetter === 'gewitter') && !frueh ? 'regen' : null, typeof FERIEN !== 'undefined' && FERIEN.kinder().some(function (G) { return G && G.da; }) ? 'ferien' : null].concat(tag % 2 ? ['huehner', 'koppel'] : ['koppel', 'huehner'], ['abend']).filter(Boolean);
    if (liebstes) ids = ids.filter(function (x) { return x !== liebstes; });
    ids = ids.slice(0, liebstes ? 2 : 3);
    while (ids.length < (liebstes ? 2 : 3)) { if (ids.length === 2 && !liebstes) { ids.push('abend'); break; } ids.splice(ids.length ? 1 : 0, 0, sonst.shift()); }
    if (liebstes) ids.push(liebstes);
    if (!frueh) { T.gezeigt = tag; STAND.speichere(); }
    return { titel: frueh ? 'Was gestern los war' : 'Was heute los war', bilder: ids };
  }
  // Ein Bild auf eine Malfläche malen. Zum Schluss kommt ein Hauch Papier darüber und ein weicher, heller Rand.
  function male(c, id) {
    var nacht = d.wetter === 'regen' || d.wetter === 'gewitter' ? 'regen' : 'tag', g = c.getContext('2d'), k = c.width / B;
    g.save(); g.scale(k, k); g.beginPath(); g.rect(0, 0, B, H); g.clip();
    motiv(id).male(g, farben(nacht));
    for (var n = 0; n < 900; n++) { g.fillStyle = n % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(90,60,30,0.05)'; g.fillRect((n * 197.3) % B, (n * 91.7) % H, 3 + n % 5, 2); }
    g.strokeStyle = '#fffaf0'; g.lineWidth = 14; g.strokeRect(0, 0, B, H); g.restore();
  }
  // Das Malbuch zeigen: ein Bild nach dem anderen, zum Schluss alle drei nebeneinander
  function zeige(zeit, liebstes, fertig) {
    var G = geschichte(zeit, liebstes), nr = 0;
    function seite() {
      var ende = nr >= G.bilder.length, id = G.bilder[nr];
      var html = '<div class="buchseite"></div><h2>📖 ' + G.titel + '</h2>' + (ende
        ? '<div class="malbuch streifen">' + G.bilder.map(function (b, k) { return '<canvas width="480" height="320" data-bild="' + b + '"></canvas>'; }).join('') + '</div><div class="text">' + (G.titel === 'Lottes Traum' ? 'Lotte klappt ihr Malbuch zu. „So einen Traum möchte ich heute Nacht noch mal haben!“' : 'Lotte klappt ihr Malbuch zu. „Das war ein schöner Tag. Morgen male ich weiter!“') + '</div>'
        : '<div class="malbuch"><canvas width="960" height="640" data-bild="' + id + '"></canvas></div><div class="text">' + fuellText(motiv(id).text) + '</div><div class="punkte">' + G.bilder.map(function (b, k) { return k === nr ? '●' : '○'; }).join(' ') + '</div>');
      KERN.zeigeKarte('mitte', html, [{ text: ende ? 'Schön!' : nr === G.bilder.length - 1 ? 'Und dann?' : 'Umblättern', aktion: function () { if (ende) { fertig(); return; } nr++; KERN.ton(420 + nr * 60, 0.08, 'triangle', 0.1); seite(); } }]);
      Array.prototype.forEach.call(document.querySelectorAll('#karte canvas[data-bild]'), function (c) { male(c, c.getAttribute('data-bild')); });
    }
    seite();
  }
  return { malen: { pferd: pferd, kind: kind, katze: katze, baum: baum, stall: stall, wolke: wolke, stern: stern, kreis: kreis, oval: oval, herz: herz, weich: weich, vieleck: vieleck, linie: linie, eck: eck, zaun: zaun }, zeige: zeige, male: male, geschichte: geschichte, auswahl: auswahl, MOTIVE: MOTIVE };
})();
