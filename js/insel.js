// ============================================================
//  DIE INSEL DER WILDPFERDE  (Paket 5, 29.12.2026)
//  Mit der Fähre vom Hafen an der Silberach (js/hafen.js). Eine eigene Welt: Sie wird bei jeder Überfahrt
//  neu gebaut und danach wieder weggeräumt, damit der Speicher nicht voll wird.
//  1. Überfahrt: ein kleiner Film mit dir (und deinem Pferd) an Bord. Man kann ihn überspringen.
//  2. Insel: Strand, Dünen, Lagune, Klippen mit Leuchtturm. Laufen, führen und reiten wie draußen im Land.
//  3. Wildpferde: Wer rennt, erschreckt sie. Wer schleicht, wartet und einen Apfel hinlegt, gewinnt
//     ihr Vertrauen, jeden Tag ein Stück. Mit vollem Vertrauen darf man ohne Sattel auf Gischt reiten.
//     Die Wildpferde bleiben frei: Sie sind Freunde, kein Besitz.
//  Koordinaten: Meter, Mitte der Insel = 0/0, Norden = -z, y = 0 ist der Meeresspiegel.
//  Gemerkt wird alles in STAND.daten.insel.
// ============================================================
var INSEL = (function () {
  'use strict';
  function daten() {
    var s = STAND.daten; s.insel = s.insel || {}; var D = s.insel;
    if (D.besuche === undefined) D.besuche = 0;
    if (D.vertrauen === undefined) D.vertrauen = 0;
    if (D.tag === undefined) { D.tag = 0; D.heute = 0; }
    D.muscheln = D.muscheln || { tag: 0, weg: [] };
    return D;
  }
  return { daten: daten, tag: function () { return STAND.daten.tag || 1; } };
})();

WELTEN.insel = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var VERTRAUEN = {
    tag: 36,                         // so viel Vertrauen kann man an einem Tag höchstens gewinnen (100 = volles Vertrauen, also drei Tage)
    apfel: 14, hand: 9, streicheln: 5,   // Leitstute frisst den Apfel, frisst aus der Hand, lässt sich streicheln
    ruhig: 0.45,                     // je Sekunde, die man leise in der Nähe ist (NAH Meter)
    zahm: 60, reiten: 100            // ab hier darf man sie anfassen, ab hier aufsteigen
  };
  var NAH = 15;
  var LEISE = 1.9;                   // bis zu diesem Tempo (m/s) gilt man als leise
  var FLUCHT = [6.5, 13, 21, 32];    // so nah (Meter) dürfen Fremde heran: schleichend, gehend, trabend, galoppierend
  var SCHLEICH = 1.5;                // Tempo beim Schleichen
  var RENNEN = { von: -0.72, bis: 1.12, tief: 12, tempo: 8.35, lohn: 6 };      // Wettrennen am Südstrand (Winkel um die Insel, Meter hinter der Wasserkante)
  var FILM = { hin: 15, heim: 8 };   // Dauer der Überfahrt in Sekunden
  var KAM_RUHE = 3.5;
  var MUSCHELN = 12;

  // Die Herde. dx/dz = Platz neben der Leitstute beim Grasen
  var HERDE_LEUTE = [
    { id: 'gischt', name: 'Gischt', fell: 'schimmel', dx: 0, dz: 0, was: 'die Leitstute' },
    { id: 'nebel', name: 'Nebel', fell: 'apfel', dx: 7.5, dz: -4.5, was: 'der Hengst' },
    { id: 'bernstein', name: 'Bernstein', fell: 'palomino', dx: -5.5, dz: 3.5, was: 'eine Stute' },
    { id: 'muschel', name: 'Muschel', fell: 'falbe', dx: 4.0, dz: 5.0, was: 'eine Stute' },
    { id: 'flut', name: 'Flut', fell: 'rappe', dx: -6.0, dz: -5.5, was: 'ein junger Hengst' },
    { id: 'krabbe', name: 'Krabbe', fell: 'fuchs', dx: 6.0, dz: 6.6, gross: 0.56, was: 'Muschels Fohlen' }
  ];

  // ---------- Zustand ----------
  var szene, kamera, licht, himmel, meer, meerHoch = { value: 0 }, boot, hinnerk, wegG, laterne, spritzer, strick, H = null;
  var ich, tier, M, I = {}, opt = {}, mitPferd = false, def = null, modus = 'aus', gebaut = false, zeit = 0;
  var gang = 1, fuehrt = false, wild = false, schleicht = false, aktuell = null, zweit = [], hinweisAlt = 0, tippZeit = 0;
  var kamW = 0, kamSelbst = 0, kamBlick = new THREE.Vector3(), kamZiel = new THREE.Vector3(), hv = new THREE.Vector3(), film = null, turm = null, kreise = [], muscheln = null;
  var herde = [], HD = null, apfel = null, rennen = null, nass = 0, satt = false, dauer = 0, getan = {}, warFuss = true;

  function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function winkel(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function esc(t) { return KERN.esc(t); }
  function D() { return INSEL.daten(); }

  // ---------- Die Form der Insel ----------
  var N = 172, ZELLE = 2.5, HALB = N * ZELLE / 2, H0 = null, STEG = null;
  function R(w) { return 152 + 20 * Math.sin(2 * w + 0.6) + 12 * Math.sin(3 * w + 2.1) + 7 * Math.sin(5 * w); }
  function polar(w, d) { var r = R(w) - d; return [Math.sin(w) * r, Math.cos(w) * r]; }          // d = Meter hinter der Wasserkante
  function kante(x, z) { return R(Math.atan2(x, z)) - Math.hypot(x, z); }                          // wie weit bis zum Wasser? (kleiner als 0 = im Meer)
  var LAGUNE = { x: 66, z: 40, rx: 31, rz: 21 }, LT = null;
  function hoeheRoh(x, z) {
    var w = Math.atan2(x, z), d = R(w) - Math.hypot(x, z), cw = Math.cos(w), b = 25 + 13 * glatt(0.3, 0.9, cw), h;
    if (d < 0) h = -3.2 * (1 - Math.exp(d * 0.042));
    else {
      h = 0.066 * Math.min(d, b) + glatt(b, b + 14, d) * (1 - glatt(b + 24, b + 50, d)) * (1.7 + 1.1 * Math.sin(x * 0.11 + z * 0.07) * Math.cos(z * 0.13 - x * 0.05) + 0.5 * Math.sin(x * 0.23 + 1) * Math.sin(z * 0.19));
      h += glatt(b + 6, b + 62, d) * (2.0 + 1.6 * Math.sin(x * 0.033 + 1) * Math.cos(z * 0.029 - 0.6) + 0.45 * Math.sin(x * 0.09) * Math.cos(z * 0.08));
    }
    var nord = glatt(-0.35, -0.78, cw);
    if (nord > 0) h += nord * (d > 0 ? glatt(1.5, 13, d) * (9.5 + 2.2 * Math.sin(w * 9) + 0.9 * Math.sin(x * 0.31) * Math.cos(z * 0.27)) * (1 - 0.92 * glatt(46, 112, d)) : -1.2 * glatt(0, -10, d));
    if (LT) { var l = glatt(24, 11, Math.hypot(x - LT.x, z - LT.z)); h = h * (1 - l) + LT.y * l; }
    var e = Math.hypot((x - LAGUNE.x) / LAGUNE.rx, (z - LAGUNE.z) / LAGUNE.rz), t2 = glatt(2.2, 1.15, e), t = glatt(1.2, 0.6, e);
    h = h * (1 - t2) + 0.55 * t2; h = h * (1 - t) - 1.05 * t;
    return h;
  }
  function vorbereiten() {
    if (H0) return;
    var p = polar(2.75, 34); LT = null; var y = hoeheRoh(p[0], p[1]); LT = { x: p[0], z: p[1], y: y };
    H0 = new Float32Array((N + 1) * (N + 1));
    for (var k = 0; k <= N; k++) for (var i = 0; i <= N; i++) H0[k * (N + 1) + i] = hoeheRoh(-HALB + i * ZELLE, -HALB + k * ZELLE);
    var r = R(-Math.PI / 2);
    STEG = { x0: -r - 27, x1: -r + 15.5, z: 0, breit: 4, kopf: -r - 20, kopfBreit: 15, y: HAFEN.DECK };
  }
  // So hoch liegt der gebaute Boden (aus Dreiecken) genau an dieser Stelle – so versinkt kein Huf und kein Schuh
  function boden(x, z) {
    var u = (x + HALB) / ZELLE, v = (z + HALB) / ZELLE;
    if (u <= 0 || v <= 0 || u >= N || v >= N) return -3.2;
    var i = Math.floor(u), k = Math.floor(v), fx = u - i, fz = v - k, n = k * (N + 1) + i, a = H0[n], d = H0[n + 1], b = H0[n + N + 1], c = H0[n + N + 2];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }
  function aufSteg(x, z) { return x > STEG.x0 && x < STEG.x1 && Math.abs(z - STEG.z) < (x < STEG.kopf ? STEG.kopfBreit : STEG.breit) / 2; }
  function hoehe(x, z) { var h = boden(x, z); return aufSteg(x, z) ? Math.max(h, STEG.y) : h; }
  function hufBoden(x, z) { return aufSteg(x, z) ? 'holz' : boden(x, z) < 2.2 ? 'sand' : 'gras'; }

  // ---------- Bauen ----------
  var F = {};
  ['nass:b99a6b', 'sand:e6cf9c', 'duene:d9c98e', 'halm:a9b264', 'gras:79ab4c', 'gras2:93b957', 'fels:77756f', 'fels2:9a9487', 'grund:c9b98a', 'tief:5a8f8c'].forEach(function (e) { e = e.split(':'); F[e[0]] = new THREE.Color(parseInt(e[1], 16)); });
  function bodenFarbe(c, x, z, h, steil) {
    var n = 0.5 + 0.5 * Math.sin(x * 0.17 + Math.sin(z * 0.11) * 2) * Math.cos(z * 0.15 + 1), d = kante(x, z);
    if (h < 0) c.copy(F.nass).lerp(F.grund, glatt(-0.1, -0.7, h)).lerp(F.tief, glatt(-0.8, -3, h));
    else {
      c.copy(F.nass).lerp(F.sand, glatt(0.12, 0.45, h)).lerp(F.duene, glatt(1.5, 2.4, h) * 0.7);
      c.lerp(F.halm, glatt(1.9, 3.2, h) * (0.25 + 0.5 * n)).lerp(n > 0.5 ? F.gras : F.gras2, glatt(46, 74, d + n * 14) * glatt(0.9, 1.7, h));
    }
    c.lerp(n > 0.45 ? F.fels : F.fels2, glatt(0.5, 0.8, steil));
    return c.multiplyScalar(0.95 + 0.1 * Math.abs(Math.sin(x * 12.9 + z * 78.2)));
  }
  function baueBoden() {
    var c = new THREE.Color(), mat = NATUR.koernig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), T = 43;      // vier mal vier Stücke
    function hh(i, k) { return H0[Math.max(0, Math.min(N, k)) * (N + 1) + Math.max(0, Math.min(N, i))]; }
    for (var tk = 0; tk < N; tk += T) for (var ti = 0; ti < N; ti += T) {
      var P = [], No = [], Co = [], Ix = [], i, k, n, hoch = -9;
      for (k = 0; k <= T; k++) for (i = 0; i <= T; i++) {
        var a = ti + i, b = tk + k, x = -HALB + a * ZELLE, z = -HALB + b * ZELLE, h = hh(a, b), sx = (hh(a + 1, b) - hh(a - 1, b)) / (2 * ZELLE), sz = (hh(a, b + 1) - hh(a, b - 1)) / (2 * ZELLE), l = Math.hypot(sx, 1, sz);
        P.push(x, h, z); No.push(-sx / l, 1 / l, -sz / l); bodenFarbe(c, x, z, h, Math.hypot(sx, sz)); Co.push(c.r, c.g, c.b); hoch = Math.max(hoch, h);
      }
      if (hoch < -2.6) continue;                       // nur tiefes Meer: sieht man nicht
      for (k = 0; k < T; k++) for (i = 0; i < T; i++) { n = k * (T + 1) + i; Ix.push(n, n + T + 1, n + 1, n + 1, n + T + 1, n + T + 2); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Co, 3)); g.setIndex(Ix); g.computeBoundingSphere();
      var m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'inselboden'; szene.add(m);
    }
  }
  function baueMeer() {
    var B = 256, breit = HALB * 2, a = new Uint16Array(B * B * 4), i, k;
    for (k = 0; k < B; k++) for (i = 0; i < B; i++) { var h = boden(-HALB + (i + 0.5) / B * breit, -HALB + (k + 0.5) / B * breit); a[(k * B + i) * 4] = THREE.DataUtils.toHalfFloat(h); a[(k * B + i) * 4 + 1] = THREE.DataUtils.toHalfFloat(Math.hypot(-HALB + i / B * breit - LAGUNE.x, -HALB + k / B * breit - LAGUNE.z) < LAGUNE.rx + 12 ? 1 : 0);      // in der Lagune gibt es keine Brandung
      a[(k * B + i) * 4 + 3] = THREE.DataUtils.toHalfFloat(1); }
    var t = new THREE.DataTexture(a, B, B, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    meer = new THREE.Mesh(new THREE.CircleGeometry(1500, 48), NATUR.meer(t, breit, meerHoch)); meer.rotation.x = -Math.PI / 2; meer.renderOrder = 1; meer.name = 'meer'; szene.add(meer);
    meer.userData.tief = t;
  }
  function frei(x, z, r) {              // darf hier etwas wachsen? Nicht auf dem Steg, am Leuchtturm, auf der Rennstrecke
    if (x < STEG.x1 + 14 && Math.abs(z) < 6 + r) return false;
    if (LT && Math.hypot(x - LT.x, z - LT.z) < 15 + r) return false;
    for (var i = 0; i < kreise.length; i++) if (Math.hypot(x - kreise[i][0], z - kreise[i][1]) < kreise[i][2] + r) return false;
    return true;
  }
  function baueGruen() {
    var zuf = FORMEN.zufall(77), Q = [0, 1, 2, 3].map(function (n) { return NATUR.bewuchs(31 + n); }), i, x, z, h, d, w, p, baeume = [], felsen = [];
    function q(x, z) { return Q[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)]; }
    // Bäume: ein kleiner Hain bei der Lagune und ein paar windschiefe Kiefern
    [[104, 62, 1.0, 2], [110, 52, 1.15, 7], [101, 72, 0.8, 2], [96, 80, 1.1, 7], [28, 62, 0.95, 2], [22, 54, 1.1, 7], [30, 50, 0.7, 2], [112, 20, 0.9, 7], [106, 8, 1.05, 2],
     [-40, -40, 1.0, 1], [-48, -46, 0.8, 1], [-36, -50, 1.15, 1], [-52, -36, 0.65, 1], [10, -62, 0.9, 1], [18, -68, 1.1, 1], [-70, 30, 0.85, 7], [-64, 38, 1.0, 2]].forEach(function (b) {
      h = boden(b[0], b[1]); if (h < 0.8) return; baeume.push([b[0], h - 0.1, b[1], b[2], b[3]]); kreise.push([b[0], b[1], 0.42 * b[2]]);
    });
    szene.add(BAEUME.wald(baeume, { schatten: true }));
    // Felsen: am Fuß der Klippen, ein paar am Strand
    for (i = 0; i < 46; i++) { w = 2.05 + zuf() * 2.15; p = polar(w, -5 + zuf() * 7); felsen.push([p[0], boden(p[0], p[1]) - 0.35, p[1], 0.8 + zuf() * 2.0, false, zuf() * 6]); kreise.push([p[0], p[1], 1.1]); }
    for (i = 0; i < 74; i++) { w = 2.2 + zuf() * 1.9; d = 1 + zuf() * 12; p = polar(w, d); h = boden(p[0], p[1]); if (Math.hypot(boden(p[0] + 1.5, p[1]) - h, boden(p[0], p[1] + 1.5) - h) < 0.7) continue; felsen.push([p[0], h - 1.5, p[1], 1.7 + zuf() * 1.8, false, zuf() * 6]); }      // in der Klippe
    [[1.62, 6, 0.9], [1.66, 9, 0.6], [-1.02, 8, 0.8], [-1.05, 4, 1.1], [1.45, 1, 1.2]].forEach(function (f) { p = polar(f[0], f[1]); felsen.push([p[0], boden(p[0], p[1]) - 0.2, p[1], f[2], false, f[1]]); kreise.push([p[0], p[1], f[2] * 0.9]); });
    szene.add(BAEUME.felsen(felsen));
    // Strandhafer auf den Dünen, Gras und Blumen auf den Wiesen, Schilf an der Lagune
    for (i = 0; i < 17000; i++) {
      x = (zuf() - 0.5) * 2 * (HALB - 20); z = (zuf() - 0.5) * 2 * (HALB - 20); d = kante(x, z); if (d < 20) continue;
      h = boden(x, z); if (h < 0.5 || !frei(x, z, 0.4)) continue;
      var st = Math.hypot(boden(x + 1, z) - h, boden(x, z + 1) - h); if (st > 0.6) continue;
      var n = 0.5 + 0.5 * Math.sin(x * 0.17 + Math.sin(z * 0.11) * 2) * Math.cos(z * 0.15 + 1);
      if (h < 1.0) { if (zuf() < 0.6) q(x, z).halme(x, z, 1.0 + zuf() * 0.5, 'schilf', h - 0.03); }
      else if (d < 84 && h > 1.7 && zuf() < 0.35 + 0.6 * n) { q(x, z).halme(x, z, 1.1 + zuf() * 0.7, 'gelb', h - 0.03); if (zuf() < 0.5) q(x, z).halme(x + zuf() - 0.5, z + zuf() - 0.5, 0.9, 'gelb', h - 0.06); }
      else if (d >= 70 && zuf() < 0.55) { if (zuf() < 0.55) q(x, z).halme(x, z, 0.8 + zuf() * 0.5, '', h - 0.03); else q(x, z).blume(x, z, [0xffffff, 0xf4d03f, 0xd98cc8, 0x9b7fd4][Math.floor(zuf() * 4)], 1, h - 0.02); }
    }
    for (i = 0; i < 26; i++) { x = (zuf() - 0.5) * 220; z = (zuf() - 0.5) * 220; if (kante(x, z) < 60 || !frei(x, z, 2)) continue; h = boden(x, z); if (h > 1.6) { q(x, z).busch(x, z, 0.8 + zuf() * 0.5, h); kreise.push([x, z, 0.5]); } }
    Q.forEach(function (B) { B.fertig(szene); });
  }
  function baueDinge() {
    var K = FORMEN.Kleber(), i, x, z, y = STEG.y, zuf = FORMEN.zufall(5);
    // ----- der Steg: Bretter, Pfähle, Poller -----
    for (x = STEG.x0; x < STEG.x1 - 0.05; x += 0.38) { var br = x < STEG.kopf ? STEG.kopfBreit : STEG.breit; K.farbe(0xa88458, 0.86 + 0.2 * Math.abs(Math.sin(x * 7.31))).kasten(0.36, 0.09, br, x + 0.19, y - 0.045, STEG.z); }
    for (x = STEG.x0 + 0.3; x < STEG.x1 - 6; x += 4.1) { var hb = (x < STEG.kopf ? STEG.kopfBreit : STEG.breit) / 2 - 0.22; [-hb, hb].forEach(function (s) { K.farbe(0x5a4330).walze(0.16, 0.14, 4 + 0.75, x, y - 4.1, s, 9); K.farbe(0xf2efe6).walze(0.17, 0.17, 0.06, x, y + 0.65, s, 9); }); K.farbe(0x6e5034).kasten(0.16, 0.2, hb * 2, x, y - 0.2, 0); }
    [-5.6, 5.6].forEach(function (s) { K.farbe(0x2e3438).walze(0.16, 0.14, 0.42, STEG.x0 + 0.5, y, s, 12).walze(0.21, 0.21, 0.08, STEG.x0 + 0.5, y + 0.4, s, 12); K.farbe(0xc9b184).stab([STEG.x0 + 0.5, y + 0.25, s], [STEG.x0 - 0.35, y + 0.4, s * 0.8], 0.035, 6); kreise.push([STEG.x0 + 0.5, s, 0.3]); });
    HAFEN.kiste(K, STEG.x0 + 5.4, y, -6.6, 0.3); HAFEN.fass(K, STEG.x0 + 4.2, y, -6.7); kreise.push([STEG.x0 + 5, -6.6, 0.9]);
    HAFEN.moewe(K, STEG.x0 + 0.5, y + 0.48, 5.6, 1.2); HAFEN.moewe(K, STEG.x0 + 5.4, y + 0.42, -6.6, -2);
    // ----- Leuchtturm mit Häuschen -----
    var lx = LT.x, lz = LT.z, ly = LT.y - 0.15, rr = [[0, 3.1], [4.4, 2.78], [8.8, 2.48], [13.2, 2.18], [17.6, 1.9]];
    for (i = 0; i < 4; i++) K.farbe(i % 2 ? 0xd23b32 : 0xf8f5ee).dreh([[rr[i][1], rr[i][0]], [rr[i + 1][1], rr[i + 1][0]]], 28, lx, ly, lz);
    K.farbe(0x8d8a82).dreh([[3.7, 0], [3.7, 0.4], [3.4, 0.55], [3.0, 0.55]], 28, lx, ly, lz);
    K.farbe(0x3a4046).dreh([[1.9, 17.4], [2.75, 17.7], [2.75, 17.86], [1.4, 17.86]], 28, lx, ly, lz);
    for (i = 0; i < 16; i++) { var a = i / 16 * 6.2832, b2 = (i + 1) / 16 * 6.2832, o = [lx + Math.cos(a) * 2.65, lz + Math.sin(a) * 2.65], o2 = [lx + Math.cos(b2) * 2.65, lz + Math.sin(b2) * 2.65]; K.farbe(0xf2efe6).stab([o[0], ly + 17.8, o[1]], [o[0], ly + 18.85, o[1]], 0.035, 5).stab([o[0], ly + 18.85, o[1]], [o2[0], ly + 18.85, o2[1]], 0.04, 5).stab([o[0], ly + 18.35, o[1]], [o2[0], ly + 18.35, o2[1]], 0.025, 4); }
    K.farbe(0x3a4046); for (i = 0; i < 8; i++) { a = i / 8 * 6.2832; K.stab([lx + Math.cos(a) * 1.3, ly + 17.8, lz + Math.sin(a) * 1.3], [lx + Math.cos(a) * 1.3, ly + 20.2, lz + Math.sin(a) * 1.3], 0.05, 5); }
    K.farbe(0xd23b32).dreh([[1.65, 20.15], [1.55, 20.3], [1.1, 21.0], [0.4, 21.5], [0, 21.55]], 24, lx, ly, lz); K.farbe(0x3a4046).walze(0.05, 0.02, 1.1, lx, ly + 21.5, lz, 6).kugel(0.12, lx, ly + 21.6, lz);
    K.farbe(0xffe9a8).walze(0.42, 0.42, 1.3, lx, ly + 18.3, lz, 16);
    // Tür (nach Süden) und Fenster
    var tz = lz + 3.02; K.farbe(0x8a5a32).kasten(1.25, 2.3, 0.24, lx, ly + 1.55, tz); K.farbe(0x2d6da8).kasten(0.95, 2.0, 0.28, lx, ly + 1.4, tz + 0.02); K.farbe(0xe0b040).kugel(0.06, lx + 0.33, ly + 1.4, tz + 0.18); K.farbe(0x9a958a).kasten(1.7, 0.4, 0.9, lx, ly + 0.25, tz + 0.65);
    [[6.4, 2.62], [11, 2.31], [15.2, 2.04]].forEach(function (q) { K.farbe(0x8a5a32).kasten(0.72, 1.1, 0.2, lx, ly + q[0], lz + q[1]); K.farbe(0x3d5a70).kasten(0.5, 0.88, 0.24, lx, ly + q[0], lz + q[1]); });
    haus(K, lx - 8.2, LT.y, lz + 1.2);
    kreise.push([lx, lz, 3.5]); kreise.push([lx - 6.7, lz + 1.2, 2.7]); kreise.push([lx - 9.7, lz + 1.2, 2.7]);
    // Zaun zur Klippe hin
    for (i = -5; i <= 5; i++) { a = Math.atan2(lx, lz) + i * 0.028; var za = polar(a, 20), zb = polar(a + 0.028, 20), ya = boden(za[0], za[1]), yb = boden(zb[0], zb[1]); K.farbe(0xf2efe6).kasten(0.12, 1.3, 0.12, za[0], ya + 0.5, za[1]); if (i < 5) { K.stab([za[0], ya + 0.95, za[1]], [zb[0], yb + 0.95, zb[1]], 0.04, 5).stab([za[0], ya + 0.5, za[1]], [zb[0], yb + 0.5, zb[1]], 0.04, 5); } }
    // ----- Strandkörbe, Treibholz, ein altes Ruderboot -----
    KOERBE.forEach(function (S) { var p = polar(S.w, S.d); S.x = p[0]; S.z = p[1]; S.kurs = S.w + S.dreh; strandkorb(K, S.x, boden(S.x, S.z), S.z, S.kurs, S.farbe); kreise.push([S.x - Math.sin(S.kurs) * 0.25, S.z - Math.cos(S.kurs) * 0.25, 0.75]); });
    [[-0.95, 14, 0.7, 3.4], [0.05, 27, 2.2, 2.6], [1.3, 13, 1.1, 3.8], [-2.0, 15, 0.2, 3.0]].forEach(function (t) {
      var p = polar(t[0], t[1]), yy = boden(p[0], p[1]); K.farbe(0xb3a48c).an({ x: p[0], y: yy + 0.12, z: p[1], dy: t[2] }, function () { K.stab([-t[3] / 2, 0, 0], [t[3] / 2, 0.12, 0.1], 0.2, 8, 0.11).stab([t[3] * 0.1, 0.05, 0], [t[3] * 0.32, 0.6, 0.45], 0.08, 6, 0.04).stab([-t[3] * 0.2, 0.05, 0], [-t[3] * 0.32, 0.42, -0.35], 0.07, 6, 0.03); });
      kreise.push([p[0], p[1], 0.7]);
    });
    var rp = polar(1.42, 15); ruderboot(K, rp[0], boden(rp[0], rp[1]), rp[1], 0.6); kreise.push([rp[0], rp[1], 1.3]);
    // ----- Fahnen für das Wettrennen -----
    [RENNEN.von, RENNEN.bis].forEach(function (w, n) { [RENNEN.tief - 6, RENNEN.tief + 7].forEach(function (d) { var p = polar(w, d), yy = boden(p[0], p[1]); K.farbe(0xf2efe6).walze(0.06, 0.05, 3.2, p[0], yy - 0.2, p[1], 8); K.farbe(n ? 0xd23b32 : 0x2f9e5a).an({ x: p[0], y: yy + 2.2, z: p[1], dy: w }, function () { K.platte([[0.05, 0], [1.1, 0.36], [0.05, 0.72]], 0.03, 0); }); kreise.push([p[0], p[1], 0.2]); }); });
    var m = K.netz(); m.name = 'insel-dinge'; szene.add(m);
    var gl = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 2.3, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe9f5, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false })); gl.position.set(lx, ly + 19.0, lz); szene.add(gl);
    // der Lichtstrahl dreht sich, wenn es dunkel wird
    laterne = new THREE.Group(); laterne.position.set(lx, ly + 19.0, lz); var strahl = new THREE.ConeGeometry(6, 70, 24, 8, true); strahl.translate(0, -35, 0); strahl.rotateX(-Math.PI / 2);
    var sp = strahl.attributes.position, sf = []; for (i = 0; i < sp.count; i++) { var hl = Math.pow(1 - Math.min(1, Math.hypot(sp.getX(i), sp.getY(i), sp.getZ(i)) / 70), 1.3); sf.push(hl, hl, hl); } strahl.setAttribute('color', new THREE.Float32BufferAttribute(sf, 3));      // vorn hell, hinten verläuft er im Dunkeln
    [0, Math.PI].forEach(function (r) { var s = new THREE.Mesh(strahl, new THREE.MeshBasicMaterial({ color: 0xfff0b8, vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); s.rotation.y = r; laterne.add(s); }); laterne.visible = false; szene.add(laterne);
    var sch = BAU.wegweiser('Insel der Wildpferde\nBitte leise!', { hoehe: 0.95, fuss: 1.3 }); sch.position.set(STEG.x1 + 4, boden(STEG.x1 + 4, -5), -5); sch.rotation.y = -Math.PI / 2 + 0.25; szene.add(sch); kreise.push([STEG.x1 + 4, -5, 0.9]);
  }
  var KOERBE = [{ w: -0.32, d: 24, dreh: 0.15, farbe: 0x2d6da8 }, { w: -0.27, d: 25.5, dreh: -0.1, farbe: 0xd23b32 }, { w: 0.62, d: 25, dreh: 0, farbe: 0x2f9e5a }];
  function strandkorb(K, x, y, z, kurs, farbe) {
    K.an({ x: x, y: y - 0.04, z: z, dy: kurs }, function () {
      K.farbe(0xd9bf8a).kasten(1.35, 0.42, 0.85, 0, 0.24, 0, 0.03).kasten(1.35, 1.3, 0.1, 0, 0.98, -0.42).kasten(0.1, 1.3, 0.75, -0.66, 0.98, -0.08).kasten(0.1, 1.3, 0.75, 0.66, 0.98, -0.08);
      K.farbe(0xc9ab74).an({ x: 0, y: 1.62, z: 0.02, dx: 0.22 }, function () { K.kasten(1.42, 0.09, 1.05, 0, 0, 0); });
      for (var i = 0; i < 8; i++) K.farbe(i % 2 ? 0xffffff : farbe).kasten(0.152, 0.06, 0.72, -0.532 + i * 0.152, 0.47, 0.03).kasten(0.152, 1.02, 0.05, -0.532 + i * 0.152, 0.98, -0.345);
      for (i = 0; i < 9; i++) K.farbe(i % 2 ? 0xffffff : farbe).an({ x: -0.62 + i * 0.155, y: 1.5, z: 0.58 }, function () { K.kasten(0.15, 0.16, 0.03, 0, 0, 0); });
    });
  }
  function ruderboot(K, x, y, z, kurs) {
    var S = [[-1.9, 0.12, 0.62], [-1.3, 0.62, 0.56], [0, 0.78, 0.52], [1.2, 0.6, 0.56], [1.9, 0.08, 0.68]];
    K.an({ x: x, y: y - 0.12, z: z, dy: kurs, dz: 0.16 }, function () {
      for (var i = 0; i < 4; i++) for (var s = -1; s <= 1; s += 2) {
        var a = S[i], b = S[i + 1], u = [[s * a[1] * 0.45, 0, a[0]], [s * b[1] * 0.45, 0, b[0]], [s * b[1], b[2], b[0]], [s * a[1], a[2], a[0]]];
        K.farbe(0x3f8f86).flaeche(s > 0 ? [u[1], u[0], u[3], u[2]] : u); K.farbe(0xb99a6a).flaeche(s > 0 ? u : [u[1], u[0], u[3], u[2]]); K.farbe(0xf2efe6).stab(u[3], u[2], 0.045, 6);
      }
      K.farbe(0x9a7a4a); for (i = 0; i < 4; i++) K.flaeche([[-S[i][1] * 0.45, 0.02, S[i][0]], [-S[i + 1][1] * 0.45, 0.02, S[i + 1][0]], [S[i + 1][1] * 0.45, 0.02, S[i + 1][0]], [S[i][1] * 0.45, 0.02, S[i][0]]]);
      K.farbe(0xb98a55); [-0.7, 0.6].forEach(function (q) { K.kasten(1.3, 0.05, 0.28, 0, 0.36, q); }); K.farbe(0xa06a3a).stab([-0.5, 0.6, -1.5], [0.35, 0.5, 1.4], 0.03, 6).kasten(0.16, 0.03, 0.5, 0.42, 0.5, 1.62);
    });
  }
  function haus(K, x, y, z) {
    K.farbe(0x8d8a82).kasten(6.2, 0.5, 4.4, x, y + 0.05, z); K.farbe(0xf8f5ee).kasten(6, 2.6, 4.2, x, y + 1.5, z);
    [-2.1, 2.1].forEach(function (s) { K.farbe(0xf8f5ee).an({ x: x + (s > 0 ? 2.9 : -2.9), y: y + 2.8, z: z, dy: Math.PI / 2 }, function () { K.platte([[-2.1, 0], [2.1, 0], [0, 1.75]], 0.2, 0); }); });
    [-1, 1].forEach(function (s) { K.farbe(0xa8483a).an({ x: x, y: y + 3.62, z: z + s * 1.2, dx: s * 0.695 }, function () { K.kasten(6.6, 0.12, 3.15, 0, 0, 0); }); }); K.farbe(0x8a3a30).stab([x - 3.3, y + 4.66, z], [x + 3.3, y + 4.66, z], 0.1, 6);
    K.farbe(0x9a5a48).kasten(0.6, 1.6, 0.6, x - 1.8, y + 4.6, z - 0.6); K.farbe(0x8d8a82).kasten(0.74, 0.12, 0.74, x - 1.8, y + 5.42, z - 0.6);
    K.farbe(0xffffff).kasten(1.16, 2.16, 0.12, x + 0.2, y + 1.3, z + 2.1); K.farbe(0x2d6da8).kasten(0.94, 2.0, 0.16, x + 0.2, y + 1.25, z + 2.1); K.farbe(0xe0b040).kugel(0.045, x + 0.52, y + 1.25, z + 2.2);
    [-1.8, 2.0].forEach(function (s) { K.farbe(0xffffff).kasten(1.2, 1.2, 0.12, x + s, y + 1.75, z + 2.1); K.farbe(0x4a6a80).kasten(1.0, 1.0, 0.15, x + s, y + 1.75, z + 2.1); K.farbe(0xffffff).kasten(0.06, 1.0, 0.18, x + s, y + 1.75, z + 2.1).kasten(1.0, 0.06, 0.18, x + s, y + 1.75, z + 2.1); [-0.82, 0.82].forEach(function (l) { K.farbe(0x2d6da8).kasten(0.4, 1.2, 0.08, x + s + l, y + 1.75, z + 2.13); }); });
  }
  function baue() {
    vorbereiten(); kreise = [];
    szene = new THREE.Scene(); kamera = REITEN.neueKamera(); kamera.far = 1700; kamera.updateProjectionMatrix();
    licht = BAU.licht(szene, { schatten: 42, nebelNah: 170, nebelFern: 820, himmel: 0xa9d8f2, bodenLicht: 0xc9bd96 });
    // Auf dem Meer ist der Dunst so blau wie der Himmel am Horizont: So geht das Wasser weich in den Himmel über
    szene.userData.himmelbild = function () { var b = szene.background; szene.fog.color.setRGB(Math.min(1, b.r * 1.2), Math.min(1, b.g * 1.11), Math.min(1, b.b * 1.04)); };
    himmel = NATUR.himmel(szene, { voegel: 7, hoch: 40 });
    baueBoden(); baueMeer(); baueDinge(); baueGruen();
    boot = HAFEN.faehre(); szene.add(boot);
    hinnerk = baueFigur({ jacke: '#24507a', hose: '#3a3f4a', stiefel: '#e0b020', haare: '#d8d8d8', frisur: 'kurz', art: 'mann' }, { helm: false }); hinnerk.setzeHoehe(0.8, true); hinnerk.wurzel.position.set(1.7, HAFEN.DECK, -3.0); hinnerk.wurzel.rotation.y = 0.4; boot.add(hinnerk.wurzel);
    ich = baueFigur(KERN.spieler().outfit, { helm: true }); szene.add(ich.wurzel);
    if (mitPferd) {
      var st = STAND.pferd(def.id); tier = HERDE.bauePferd({ fell: def.fell }); szene.add(tier.wurzel);
      tier.setzeFell(def.fell); tier.setzeAusruestung(st.ausruestung || {}); tier.setzeSchmutz(st.schmutz || 0); tier.setzeSattel(true, (st.ausruestung || {}).decke); tier.setzeZaum(true, true);
      M = REITEN.neu(tier, { hufBoden: hufBoden, hoehe: hoehe, grenze: grenzePferd, herde: true, drehung: 1.7, beschleunigung: 3.5 });
    } else { tier = null; M = null; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)); strick = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x7a4a2a })); strick.frustumCulled = false; strick.visible = false; szene.add(strick);
    baueHerde(); baueMuscheln(); baueSpritzer();
    var K = FORMEN.Kleber(); K.farbe(0xd42a2a).kugel(0.085, 0, 0.075, 0, 1, 0.92, 1); K.farbe(0x6b4a2a).walze(0.009, 0.007, 0.05, 0, 0.145, 0, 5); K.farbe(0x4f9a35).kugel(0.028, 0.03, 0.17, 0, 1.4, 0.3, 0.7);
    apfel = { netz: K.netz(), da: false, x: 0, z: 0 }; apfel.netz.visible = false; szene.add(apfel.netz);
    gebaut = true;
  }

  // ---------- Muscheln ----------
  function baueMuscheln() {
    var S = D(), zuf = FORMEN.zufall(INSEL.tag() * 37 + 3), K = FORMEN.Kleber(), i, w;
    if (S.muscheln.tag !== INSEL.tag()) S.muscheln = { tag: INSEL.tag(), weg: [] };
    for (i = 0; i < 7; i++) { w = -0.9 + i * 0.3; K.farbe(i % 2 ? 0xffc9b0 : 0xfff0e2).stab([0, 0.05, -0.1], [Math.sin(w) * 0.15, 0.05 + 0.02, -0.1 + Math.cos(w) * 0.22], 0.028, 6, 0.036); } K.farbe(0xf2b49a).kugel(0.05, 0, 0.05, -0.11, 1.3, 0.7, 0.7);
    var m = new THREE.InstancedMesh(K.form(), FORMEN.material(), MUSCHELN), o = new THREE.Object3D(); m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false; muscheln = { netz: m, ort: [] };
    for (i = 0; i < MUSCHELN; i++) { var p, v = 0; do { w = -1.35 + zuf() * 3.0; p = polar(w, 2.5 + zuf() * 9); } while (!frei(p[0], p[1], 0.6) && v++ < 20); muscheln.ort.push({ x: p[0], z: p[1], dreh: zuf() * 6, da: S.muscheln.weg.indexOf(i) < 0 }); }
    szene.add(m); zeigeMuscheln();
  }
  function zeigeMuscheln() { var o = new THREE.Object3D(); muscheln.ort.forEach(function (q, i) { o.position.set(q.x, boden(q.x, q.z), q.z); o.rotation.set(0.12, q.dreh, 0); o.scale.setScalar(q.da ? 1.25 : 0.0001); o.updateMatrix(); muscheln.netz.setMatrixAt(i, o.matrix); }); muscheln.netz.instanceMatrix.needsUpdate = true; }
  function hebeAuf(i) {
    pose('pfluecken', 1.1); muscheln.ort[i].da = false; D().muscheln.weg.push(i); zeigeMuscheln();
    var n = D().muscheln.weg.length; if (n === MUSCHELN) STAND.belohne(8, '🐚 Alle ' + MUSCHELN + ' Muscheln gefunden!'); else STAND.belohne(1, '🐚 Muschel ' + n + ' von ' + MUSCHELN);
  }

  // ---------- Spritzer im flachen Wasser ----------
  var SPR = 110;
  function baueSpritzer() {
    var g = new THREE.BufferGeometry(), a = new Float32Array(SPR * 3).fill(-50), c = document.createElement('canvas'); c.width = c.height = 32; var x = c.getContext('2d'), v = x.createRadialGradient(16, 16, 2, 16, 16, 15); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.55, 'rgba(255,255,255,.85)'); v.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = v; x.fillRect(0, 0, 32, 32); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    spritzer = { p: new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, map: new THREE.CanvasTexture(c), size: 0.17, transparent: true, opacity: 0.9, depthWrite: false })), v: new Float32Array(SPR * 3), n: 0 }; spritzer.p.frustumCulled = false; szene.add(spritzer.p);
  }
  function spritze(x, z, tempo) {
    var P = spritzer.p.geometry.attributes.position.array;
    for (var i = 0; i < 3; i++) { var n = spritzer.n = (spritzer.n + 1) % SPR, a = Math.random() * 6.28, r = Math.random() * 0.5; P[n * 3] = x + Math.sin(a) * r; P[n * 3 + 1] = meerHoch.value + 0.05; P[n * 3 + 2] = z + Math.cos(a) * r; spritzer.v[n * 3] = Math.sin(a) * tempo * 0.22; spritzer.v[n * 3 + 1] = 1.4 + Math.random() * tempo * 0.3; spritzer.v[n * 3 + 2] = Math.cos(a) * tempo * 0.22; }
  }
  function bewegeSpritzer(dt) {
    var A = spritzer.p.geometry.attributes.position, P = A.array, v = spritzer.v;
    for (var n = 0; n < SPR; n++) { if (P[n * 3 + 1] < -40) continue; P[n * 3] += v[n * 3] * dt; P[n * 3 + 1] += v[n * 3 + 1] * dt; P[n * 3 + 2] += v[n * 3 + 2] * dt; v[n * 3 + 1] -= 9.8 * dt; if (P[n * 3 + 1] < meerHoch.value - 0.1) P[n * 3 + 1] = -50; }
    A.needsUpdate = true;
  }
  function imWasser(x, z) { return aufSteg(x, z) ? 0 : Math.max(0, meerHoch.value - boden(x, z)); }

  // ---------- Grenzen: nicht zu tief ins Meer, keine Klippe hinauf oder hinunter, nicht durch Bäume und Felsen ----------
  function erlaubt(x0, z0, x1, z1, tief, steil) {
    var h1 = hoehe(x1, z1), l = Math.hypot(x1 - x0, z1 - z0);
    if (h1 < -tief && h1 <= hoehe(x0, z0)) return false;
    return l < 0.0001 || Math.abs(h1 - hoehe(x0, z0)) / l < steil || (Math.abs(h1 - hoehe(x0, z0)) < 0.12 && !aufSteg(x0, z0) && !aufSteg(x1, z1));
  }
  function stoss(o, rad) {
    for (var i = 0; i < kreise.length; i++) { var t = kreise[i], dx = o.x - t[0], dz = o.z - t[1], m = t[2] + rad; if (dx > m || dx < -m || dz > m || dz < -m) continue; var e = Math.hypot(dx, dz); if (e < m && e > 0.001) { o.x = t[0] + dx / e * m; o.z = t[1] + dz / e * m; } }
  }
  function gleite(o, ax, az, tief, steil) {        // o ist schon weitergegangen; ging das nicht, dann rutscht man an der Grenze entlang
    var nx = o.x, nz = o.z;
    if (erlaubt(ax, az, nx, nz, tief, steil)) return true;
    if (erlaubt(ax, az, nx, az, tief, steil)) { o.z = az; return false; }
    if (erlaubt(ax, az, ax, nz, tief, steil)) { o.x = ax; return false; }
    o.x = ax; o.z = az; return false;
  }
  function grenzePferd(r) {
    if (r.lx === undefined || Math.hypot(r.x - r.lx, r.z - r.lz) > 3) { r.lx = r.x; r.lz = r.z; }
    stoss(r, 0.6);
    if (!gleite(r, r.lx, r.lz, r.wild ? 0.95 : 0.85, r.wild && r !== reitR() ? 1.6 : 0.85)) r.klemmt = (r.klemmt || 0) + 1; else r.klemmt = 0;
    r.lx = r.x; r.lz = r.z;
  }

  // ---------- Die Wildpferde ----------
  function baueHerde() {
    herde = HERDE_LEUTE.map(function (L, n) {
      var t = HERDE.bauePferd({ fell: L.fell, saat: 40 + n }); t.setzeFell(L.fell); t.setzeSattel(false); t.setzeZaum(false); if (L.gross) t.wurzel.scale.setScalar(L.gross); szene.add(t.wurzel);
      var W = { id: L.id, name: L.name, L: L, tier: t, frei: 0, kopf: 1, kopfZiel: 1, ruhe: Math.random() * 6 };
      W.R = REITEN.neu(t, { hufBoden: hufBoden, hoehe: hoehe, grenze: grenzePferd, herde: true, drehung: 2.1, beschleunigung: 6, laut: 0.45 }); W.R.wild = true;
      W.schild = BAU.schwebeText(L.name, 0.3, { schrift: 38 }); W.schild.position.y = 2.75 / (L.gross || 1) * (L.gross ? 0.72 : 1); if (L.gross) W.schild.scale.multiplyScalar(1 / L.gross); W.schild.visible = false; t.wurzel.add(W.schild);
      return W;
    });
    var p = PLAETZE[0]; HD = { x: p[0], z: p[1], platz: 0, zustand: 'grast', t: 40, gischt: null, warte: 0, still: 0, gespraech: 0, tobt: 12 };
    herde.forEach(function (W) { W.R.setze(p[0] + W.L.dx, p[1] + W.L.dz, Math.random() * 6.28); });
  }
  var PLAETZE = [[-34, 66], [22, 108], [104, -28], [-22, -22], [-88, 40]];
  function vertrauen() { return D().vertrauen; }
  function gewinne(n, text) {
    var S = D(); if (S.tag !== INSEL.tag()) { S.tag = INSEL.tag(); S.heute = 0; }
    var alt = S.vertrauen, rest = VERTRAUEN.tag - S.heute; n = Math.min(n, rest, 100 - alt);
    if (n <= 0) { if (!satt && alt < 100 && rest <= 0) { satt = true; tipp('💛 Für heute haben die Wildpferde genug Mut gefasst. Komm morgen wieder, dann trauen sie sich noch mehr!', 8); STAND.speichere(); } return false; }
    S.heute += n; S.vertrauen = Math.min(100, alt + n); if (100 - S.vertrauen < 0.3) S.vertrauen = 100;
    if (text) KERN.meldung(text, 'gut');
    [[30, '💛 Gischt schaut dich neugierig an. Sie hat keine Angst mehr vor dir, wenn du leise bist.'], [VERTRAUEN.zahm, '💛 Gischt vertraut dir! Jetzt darfst du ganz nah heran, sie streicheln und aus der Hand füttern.'], [100, '💛 Volles Vertrauen! Gischt lässt dich ohne Sattel aufsteigen. Geh zu ihr hin!']].forEach(function (s) { if (alt < s[0] && S.vertrauen >= s[0]) { KERN.klang('fanfare'); KERN.meldung('💛 Vertrauen ' + Math.floor(S.vertrauen) + ' %', 'perfekt'); tipp(s[1], 9); STAND.speichere(); } });
    return true;
  }
  // Pferd W läuft nach x/z. Gibt den Abstand zurück
  function schicke(W, x, z, tempo, nah) {
    var R0 = W.R, dx = x - R0.x, dz = z - R0.z, l = Math.hypot(dx, dz); nah = nah || 0.9;
    if (W.umweg > 0) { W.umwegW = W.umwegW || 1.2; dx = Math.sin(R0.kurs + W.umwegW) * 5; dz = Math.cos(R0.kurs + W.umwegW) * 5; }
    if (l < nah) { R0.wunsch = 0; W.lenk = 0; return l; }
    R0.wunsch = Math.max(0.9, Math.min(tempo, l * 1.1)); W.lenk = Math.max(-1, Math.min(1, winkel(Math.atan2(dx, dz) - R0.kurs) * 2.2));
    if (Math.abs(winkel(Math.atan2(dx, dz) - R0.kurs)) > 1.4) R0.wunsch = Math.min(R0.wunsch, 2.4);
    return l;
  }
  function naechstes(x, z) { var b = null, m = 1e9; herde.forEach(function (W) { if (wild && W.id === 'gischt') return; var e = Math.hypot(W.R.x - x, W.R.z - z); if (e < m) { m = e; b = W; } }); return { W: b, weit: m }; }
  function fliehe(p, laut) {
    var best = 0, bm = -1e9; PLAETZE.forEach(function (q, i) { var weg = Math.hypot(q[0] - p[0], q[1] - p[1]), da = Math.hypot(q[0] - HD.x, q[1] - HD.z), zu = ((q[0] - HD.x) * (p[0] - HD.x) + (q[1] - HD.z) * (p[1] - HD.z)) / (da * Math.max(1, Math.hypot(p[0] - HD.x, p[1] - HD.z)) || 1), wert = weg - da * 0.25 - zu * 60 - (i === HD.platz ? 200 : 0); if (wert > bm) { bm = wert; best = i; } });
    HD.platz = best; HD.zustand = 'flieht'; HD.t = 0; HD.gischt = null; HD.still = 0;
    SOUND.spiel('wiehern', 0.7, 1.05, 0.2); KERN.meldung('💨 Die Wildpferde erschrecken sich!', 'knapp');
    tipp(laut ? 'Zu schnell! Wildpferde haben Angst, wenn jemand angerannt kommt. Schleich dich leise an (Knopf 🤫).' : 'Zu nah! Bleib ein Stück weg, setz dich ruhig hin oder leg einen Apfel hin und warte.', 7);
  }
  function bewegeHerde(dt, p, tempo) {
    var V = vertrauen(), mal = Math.max(0, 1 - V * 0.0118), stufe = tempo < LEISE ? 0 : tempo < 4.7 ? 1 : tempo < 6.6 ? 2 : 3, g = herde[0], nn = naechstes(p[0], p[1]), f = (tempo < 0.4 ? 4.2 : FLUCHT[stufe]) * mal, P0 = PLAETZE[HD.platz], i;
    if (V >= 100 || GAESTE.ruhig && GAESTE.ruhig()) f = 0;
    HD.t += dt; HD.still = tempo < 0.4 ? HD.still + dt : 0;
    var ruhig = modus === 'fuss' || (modus === 'ritt' && !wild);
    // ----- Schreck -----
    if (ruhig && HD.zustand !== 'flieht' && nn.weit < f && !(HD.gischt && nn.W === g && stufe === 0)) fliehe(p, stufe > 0);
    if (ruhig && HD.zustand !== 'flieht' && nn.weit < NAH && stufe === 0 && V < 100) gewinne(VERTRAUEN.ruhig * dt);
    var wach = ruhig && nn.weit < Math.max(f * 1.7, 9 * mal + 2);
    if (wach && HD.zustand !== 'flieht' && !HD.gewarnt && V < 40) { HD.gewarnt = true; tipp('🤫 Pst! Sie haben dich gehört und heben die Köpfe. Schleich weiter oder bleib stehen, dann beruhigen sie sich.', 6); }
    // ----- Gischt kommt zum Apfel oder zu dir -----
    if (apfel.da && ruhig && HD.zustand !== 'flieht') {
      var ga = Math.hypot(g.R.x - apfel.x, g.R.z - apfel.z), ia = Math.hypot(p[0] - apfel.x, p[1] - apfel.z), abst = Math.max(1.6, 5.5 * mal);
      if (!HD.gischt && ga < 60 && ia > abst && stufe === 0) { HD.warte += dt; if (HD.warte > 1.6) { HD.gischt = 'apfel'; HD.t2 = 0; SOUND.spiel('schnauben', 0.5, 1, 0.3); tipp('👀 Gischt hat den Apfel gerochen. Bleib ganz ruhig stehen …', 6); } }
      else if (!HD.gischt && ia <= abst) { HD.warte = 0; if (tippZeit <= 0) tipp('🍎 Geh ein paar Schritte vom Apfel weg und warte. Gischt traut sich sonst nicht heran.', 3); }
      if (HD.gischt === 'apfel') {
        if (ia < abst * 0.75 && ga > 3) { g.R.wunsch = 0; g.lenk = 0; if (tippZeit <= 0) tipp('Gischt zögert. Mach ihr noch etwas Platz.', 3); }
        else { var ww = Math.atan2(g.R.x - apfel.x, g.R.z - apfel.z), rest = schicke(g, apfel.x + Math.sin(ww) * 1.55, apfel.z + Math.cos(ww) * 1.55, 1.9, 0.35); if (rest < 0.35) { HD.gischt = 'frisst'; HD.t2 = 0; } }
      } else if (HD.gischt === 'frisst') {
        HD.t2 += dt; g.R.wunsch = 0; var dw = winkel(Math.atan2(apfel.x - g.R.x, apfel.z - g.R.z) - g.R.kurs); g.R.kurs += dw * Math.min(1, dt * 3); g.lenk = 0; g.kopfZiel = 1;
        if (HD.t2 > 1.3 && !HD.kaut) { HD.kaut = true; SOUND.spiel('apfel', 0.8, 1, 0.1); }
        if (HD.t2 > 2.4) { apfel.da = false; apfel.netz.visible = false; }
        if (HD.t2 > 3.4) { HD.kaut = false; HD.gischt = 'schaut'; HD.t2 = 0; HD.warte = 0; if (!gewinne(VERTRAUEN.apfel, '🍎 Gischt hat den Apfel gefressen!')) KERN.meldung('🍎 Mmh, lecker!', 'gut'); SOUND.spiel('brummeln', 0.6, 1, 0.2); STAND.speichere(); }
      }
    } else if (HD.gischt === 'apfel' || (HD.gischt === 'frisst' && apfel.da)) HD.gischt = null;
    if (HD.gischt === 'frisst' && !apfel.da) { HD.t2 += dt; if (HD.t2 > 3.4) { HD.kaut = false; HD.gischt = 'schaut'; HD.t2 = 0; HD.warte = 0; if (!gewinne(VERTRAUEN.apfel, '🍎 Gischt hat den Apfel gefressen!')) KERN.meldung('🍎 Mmh, lecker!', 'gut'); SOUND.spiel('brummeln', 0.6, 1, 0.2); STAND.speichere(); } }
    if (HD.gischt === 'schaut') { HD.t2 += dt; g.R.wunsch = 0; g.lenk = 0; g.R.kurs += winkel(Math.atan2(p[0] - g.R.x, p[1] - g.R.z) - g.R.kurs) * Math.min(1, dt * 2); g.kopfZiel = 0; if (HD.t2 > 4) HD.gischt = null; }
    // Wer zahm ist, kommt von selbst, wenn man still dasteht
    if (V >= VERTRAUEN.zahm && modus === 'fuss' && HD.zustand !== 'flieht' && !apfel.da && !HD.gischt && HD.still > 1.5) { var gd = Math.hypot(g.R.x - p[0], g.R.z - p[1]); if (gd < 45 && gd > 2.6) HD.gischt = 'zudir'; }
    if (HD.gischt === 'zudir') { if (modus !== 'fuss' || I.tempo > 2.5) HD.gischt = null; else { var gw = Math.atan2(g.R.x - p[0], g.R.z - p[1]); if (schicke(g, p[0] + Math.sin(gw) * 1.7, p[1] + Math.cos(gw) * 1.7, 2.4, 0.5) < 0.5) { HD.gischt = 'schaut'; HD.t2 = 0; } g.kopfZiel = 0; } }
    // ----- die ganze Herde zieht weiter -----
    if (HD.zustand === 'flieht') { HD.x = P0[0]; HD.z = P0[1]; if (Math.hypot(g.R.x - HD.x, g.R.z - HD.z) < 9 || HD.t > 32) { HD.zustand = 'grast'; HD.t = 0; HD.gewarnt = false; } }
    else if (!wild && HD.t > 95 && nn.weit > 34 && !HD.gischt) { HD.platz = (HD.platz + 1 + Math.floor(Math.random() * (PLAETZE.length - 1))) % PLAETZE.length; HD.zustand = 'zieht'; HD.t = 0; }
    else if (HD.zustand === 'zieht') { HD.x = P0[0]; HD.z = P0[1]; if (Math.hypot(g.R.x - HD.x, g.R.z - HD.z) < 9 || HD.t > 80) { HD.zustand = 'grast'; HD.t = 0; } }
    var schnell = HD.zustand === 'flieht' ? 8.6 : HD.zustand === 'zieht' ? 3.4 : 1.6;
    if (V > 25 && HD.zustand === 'grast' && !wild) { HD.tobt -= dt; if (HD.tobt < -7) HD.tobt = 20 + Math.random() * 18; }
    herde.forEach(function (W, n) {
      var R1 = W.R, eigen = wild && n === 0; if (eigen) return;
      if (W.umweg > 0) W.umweg -= dt; else if (R1.klemmt > 25) { W.umweg = 0.9; W.umwegW = Math.random() < 0.5 ? 1.3 : -1.3; R1.klemmt = 0; }
      if (rennen && W.id === 'nebel') { rennNebel(W); }
      else if (n === 0 && HD.gischt) { /* steht schon oben */ }
      else if (wild) {                                    // die Herde läuft mit
        var mm = reitR(), q = [[0, 0], [2.6, -2.8], [-2.8, -3.2], [3.4, -6.4], [-3.4, -7], [1.2, -9]][n], zx = mm.x + Math.cos(mm.kurs) * q[0] + Math.sin(mm.kurs) * q[1], zz = mm.z - Math.sin(mm.kurs) * q[0] + Math.cos(mm.kurs) * q[1], l = Math.hypot(zx - R1.x, zz - R1.z);
        if (mm.tempo < 0.6 && l < 9) { grase(W, dt, null); } else { W.kopfZiel = 0; schicke(W, zx, zz, Math.min(9.6, mm.tempo + l * 0.35), 1.2); }
      } else if (n === 5 && HD.zustand === 'grast' && HD.tobt < 0) { var mu = herde[3].R, aw = zeit * 1.15; W.kopfZiel = 0; schicke(W, mu.x + Math.sin(aw) * 6.5, mu.z + Math.cos(aw) * 6.5, 5.6, 0.5); }      // Krabbe tobt um ihre Mama
      else {
        var hx = HD.zustand === 'grast' ? HD.x : P0[0], hz = HD.zustand === 'grast' ? HD.z : P0[1], zx2 = hx + W.L.dx, zz2 = hz + W.L.dz, l2 = Math.hypot(zx2 - R1.x, zz2 - R1.z);
        if (l2 > 4.5 || (W.lief && l2 > 1.6)) { W.lief = true; W.kopfZiel = 0; schicke(W, zx2, zz2, HD.zustand === 'grast' && l2 > 25 ? 5 : schnell, 1.2); }
        else { W.lief = false; grase(W, dt, wach && nn.weit < 22 ? p : null); }
      }
      // nicht ineinander stehen
      herde.forEach(function (Z, m) { if (m === n) return; ab(R1, Z.R.x, Z.R.z, (W.L.gross || Z.L.gross) ? 1.15 : 1.75, dt); }); if (M && mitPferd) ab(R1, M.x, M.z, 1.9, dt); if (modus === 'fuss') ab(R1, I.x, I.z, 1.0, dt);
      R1.schritt(dt, W.lenk || 0, zeit); if (R1.tempo > 1.5 && imWasser(R1.x, R1.z) > 0.04 && Math.random() < dt * 14) spritze(R1.x, R1.z, R1.tempo);
      W.kopf += (W.kopfZiel - W.kopf) * Math.min(1, dt * 2.6); W.tier.setzeKopfTief(W.kopf);
      W.schild.visible = V >= 30 && !wild && Math.hypot(R1.x - p[0], R1.z - p[1]) < 13;
    });
    if (wild) { g.schild.visible = false; if (g.kopf > 0.01) { g.kopf *= 1 - Math.min(1, dt * 4); g.tier.setzeKopfTief(g.kopf); } }
  }
  function ab(r, x, z, m, dt) { var dx = r.x - x, dz = r.z - z, e = Math.hypot(dx, dz); if (e < m && e > 0.01) { var s = Math.min(m - e, dt * 1.6); r.x += dx / e * s; r.z += dz / e * s; } }
  function grase(W, dt, schau) {
    var R1 = W.R; W.lenk = 0; R1.wunsch = 0;
    if (schau) { W.kopfZiel = 0; var w = winkel(Math.atan2(schau[0] - R1.x, schau[1] - R1.z) - R1.kurs); if (Math.abs(w) > 0.9) R1.kurs += w * Math.min(1, dt * 0.8); return; }
    W.ruhe -= dt; W.kopfZiel = W.ruhe > 2.2 ? 1 : 0;
    if (W.ruhe <= 0) { W.ruhe = 7 + Math.random() * 9; W.schrittT = 1.2; }
    if (W.schrittT > 0) { W.schrittT -= dt; R1.wunsch = 0.7; W.lenk = Math.sin(W.ruhe * 5) * 0.5; W.kopfZiel = 0.7; }
  }

  // ---------- Was man mit den Wildpferden tun kann ----------
  function legeApfel() {
    pose('pfluecken', 1.2); apfel.x = I.x + Math.sin(I.kurs) * 0.9; apfel.z = I.z + Math.cos(I.kurs) * 0.9; apfel.netz.position.set(apfel.x, boden(apfel.x, apfel.z), apfel.z);
    apfel.da = true; apfel.netz.visible = true; HD.warte = 0; HD.kaut = false; KERN.ton(330, 0.08, 'triangle', 0.12); tipp('🍎 Der Apfel liegt. Jetzt geh ein paar Schritte zurück und warte ganz still.', 7);
  }
  function ausDerHand() {
    pose('flasche', 2.4); dreheZu(herde[0]); HD.gischt = 'schaut'; HD.t2 = 0; SOUND.spiel('apfel', 0.8, 1, 0.2);
    if (!gewinne(VERTRAUEN.hand, '🍎 Gischt frisst dir aus der Hand!')) KERN.meldung('🍎 Ihre Lippen kitzeln an deiner Hand!', 'gut'); STAND.speichere();
  }
  function streichle(W) {
    pose('streicheln', 2.6); dreheZu(W); if (W.id === 'gischt') { HD.gischt = 'schaut'; HD.t2 = 0; } SOUND.spiel('brummeln', 0.6, W.L.gross ? 1.4 : 1, 0.3);
    if (!getan[W.id] && gewinne(VERTRAUEN.streicheln, '🖐️ ' + W.name + ' lässt sich streicheln!')) getan[W.id] = true; else KERN.meldung('🖐️ ' + W.name + ' brummelt zufrieden.', 'gut');
    getan[W.id] = true; STAND.speichere();
  }
  function dreheZu(W) { I.kurs = Math.atan2(W.R.x - I.x, W.R.z - I.z); }
  function steigAufGischt() {
    var g = herde[0]; wild = true; modus = 'ritt'; fuehrt = false; strick.visible = false; schleicht = false; HD.gischt = null; HD.zustand = 'grast'; gang = 1; g.kopfZiel = 0;
    setzAuf(g.tier, REIT_SITZ.ohneSattel); KERN.ton(660, 0.1, 'triangle', 0.14); g.R.laut = 1;
    var S = D(); if (!S.geritten) { S.geritten = true; STAND.speichere(); KERN.klang('fanfare'); KERN.meldung('💛 Du reitest ein Wildpferd!', 'perfekt'); tipp('Halt dich an der Mähne fest! Reite an den Strand hinunter, die ganze Herde kommt mit. An den grünen Fahnen im Süden wartet Nebel auf ein Wettrennen.', 10); } else tipp('Die Herde kommt mit! Durch die Brandung spritzt es am schönsten.', 5);
  }
  // Wettrennen am Südstrand
  function rennPunkt(t) { return polar(RENNEN.von + (RENNEN.bis - RENNEN.von) * t, RENNEN.tief); }
  function starteRennen() {
    var n = herde[1], a = rennPunkt(0), k = RENNEN.von + Math.PI / 2, g = herde[0].R, q = polar(RENNEN.von, RENNEN.tief + 3.4), p = polar(RENNEN.von, RENNEN.tief - 1.2);
    g.setze(p[0], p[1], k); g.lx = p[0]; g.lz = p[1]; n.R.setze(q[0], q[1], k); n.R.lx = q[0]; n.R.lz = q[1]; rennen = { t: 3.2, los: false, zeit: 0, nr: 1, sek: 4 }; gang = 3; kamW = k + Math.PI; var HK = WELTEN.hof.kam(); HK.w = HK.zw = kamW;
    tipp('🏁 Einmal am Strand entlang bis zu den roten Fahnen. Bleib auf dem festen Sand!', 6);
  }
  function rennNebel(W) {
    W.kopfZiel = 0; if (!rennen.los) { W.R.wunsch = 0; W.lenk = 0; return; }
    var p = rennPunkt(rennen.nr / 16); schicke(W, p[0], p[1], 30, 1); W.R.wunsch = RENNEN.tempo;
    if (Math.hypot(W.R.x - p[0], W.R.z - p[1]) < 6) { rennen.nr++; if (rennen.nr > 16) endeRennen(false); }
  }
  function rennSchritt(dt) {
    if (!rennen) return;
    if (!rennen.los) { rennen.t -= dt; var s = Math.ceil(rennen.t); if (s < rennen.sek && s > 0) { rennen.sek = s; KERN.meldung(String(s), 'gut'); KERN.ton(440, 0.1, 'triangle', 0.16); } if (rennen.t <= 0) { rennen.los = true; KERN.klang('los'); KERN.meldung('Los!', 'perfekt'); } return; }
    rennen.zeit += dt; var r = reitR(), z = rennPunkt(1), w = Math.atan2(r.x, r.z);
    if (!wild) { rennen = null; return; }
    if (Math.hypot(r.x - z[0], r.z - z[1]) < 13 && w >= RENNEN.bis - 0.02) endeRennen(true); else if (rennen.zeit > 90) endeRennen(false);
  }
  function endeRennen(ich1) {
    var S = D(), t = rennen.zeit, tag = INSEL.tag(); rennen = null; HD.zustand = 'grast'; HD.x = reitR().x; HD.z = reitR().z;
    if (!ich1) { KERN.meldung('🏁 Nebel war schneller!', 'knapp'); tipp('Knapp! Nebel wirft stolz den Kopf hoch. Reite zurück zu den grünen Fahnen, wenn du es noch einmal probieren willst.', 7); SOUND.spiel('wiehern', 0.7, 0.95, 0.4); return; }
    var neu = !S.rekord || t < S.rekord; if (neu) S.rekord = Math.round(t * 10) / 10; KERN.klang('fanfare');
    if (S.rennTag !== tag) { S.rennTag = tag; STAND.belohne(RENNEN.lohn, '🏁 Gewonnen in ' + t.toFixed(1) + ' s!'); } else KERN.meldung('🏁 Gewonnen in ' + t.toFixed(1) + ' s!' + (neu ? ' Neuer Rekord!' : ''), 'perfekt'); STAND.speichere();
  }

  // ---------- Aufsteigen, Absteigen, Führen ----------
  function reitR() { return wild ? herde[0].R : M; }
  function setzAuf(t, y) { if (ich.wurzel.parent) ich.wurzel.parent.remove(ich.wurzel); ich.gehe(0, 0); ich.setzeHoehe(0, true); ich.setzePose('reiten', true); ich.wurzel.position.set(0, y, REIT_SITZ.z); ich.wurzel.rotation.set(0, 0, 0); t.koerper.add(ich.wurzel); }
  function steigAuf() { modus = 'ritt'; wild = false; fuehrt = false; strick.visible = false; schleicht = false; gang = 1; setzAuf(tier, REIT_SITZ.y); tier.setzeKopfTief(0); KERN.ton(660, 0.1, 'triangle', 0.14); }
  function steigAb() {
    var r = reitR(), war = wild; if (rennen) rennen = null;
    modus = 'fuss'; r.wunsch = 0; r.eigen = 0; r.festerGang = null; if (ich.wurzel.parent) ich.wurzel.parent.remove(ich.wurzel); szene.add(ich.wurzel); ich.huefte.position.y = 0;
    ich.setzeHoehe(0.8, true); ich.setzePose('steh', true); var s = 1; [1, -1].some(function (q) { s = q; var x = r.x + Math.cos(r.kurs) * 1.3 * q, z = r.z - Math.sin(r.kurs) * 1.3 * q; return hoehe(x, z) > -0.6 && Math.abs(hoehe(x, z) - r.y) < 0.8; });
    I.x = r.x + Math.cos(r.kurs) * 1.3 * s; I.z = r.z - Math.sin(r.kurs) * 1.3 * s; I.kurs = r.kurs; I.tempo = 0; I.pose = null; I.poseZeit = 0; I.sitzt = null; wild = false; KERN.ton(520, 0.1, 'triangle', 0.14);
    if (war) { herde[0].R.laut = 0.45; HD.x = r.x - herde[0].L.dx; HD.z = r.z; HD.zustand = 'grast'; HD.t = 0; HD.gischt = 'schaut'; HD.t2 = 0; tipp('💛 Gischt stupst dich mit der Nase an. Sie bleibt frei, aber sie ist deine Freundin.', 6); } else tier.setzeKopfTief(1);
  }
  function fuehre(an) { fuehrt = an; tier.setzeKopfTief(an ? 0 : 1); KERN.ton(an ? 600 : 440, 0.08, 'triangle', 0.12); KERN.meldung(an ? '🐴 ' + def.name + ' kommt am Strick mit' : '🌿 ' + def.name + ' darf grasen', 'gut'); }
  function pose(name, sek) { ich.setzePose(name); I.pose = name; I.poseZeit = sek; I.tempo = 0; }

  // ---------- Steuerung: wie auf dem Hof und draußen im Land (Finger oder Pfeiltasten zeigen, wohin) ----------
  function richtung() {
    var t = KERN.taste, w = KERN.wisch, sx = (t.rechts ? 1 : 0) - (t.links ? 1 : 0) - w.lenk, sz = (t.langsamer ? 1 : 0) - (t.schneller ? 1 : 0) - w.hoch, kc = Math.cos(kamW), ks = Math.sin(kamW), ex = sx * kc + sz * ks, ez = -sx * ks + sz * kc;
    return { x: ex, z: ez, st: Math.min(1, Math.hypot(ex, ez)) };
  }
  function gangMax() { return wild ? 3 : STALLBAU.hoechsterGang(def.id); }
  function waehleGang(v) { if (v > 0 && gang >= gangMax()) return; gang = Math.max(1, Math.min(gangMax(), gang + v)); KERN.ton(v > 0 ? 700 + gang * 60 : 520, 0.08, 'triangle', 0.12); KERN.meldung(['', 'Schritt', 'Trab', 'Galopp'][gang] + (gang === 3 ? '! Juhu!' : ''), gang === 3 ? 'perfekt' : 'gut'); }
  function reite(dt) {
    var r = reitR(), q = richtung(), lenk = 0; dauer += dt; r.eigen = rennen && !rennen.los ? 0 : q.st * LAND.GANG_TEMPO[gang];
    if (q.st > 0.05) { var diff = winkel(Math.atan2(q.x, q.z) - r.kurs); lenk = Math.max(-1, Math.min(1, diff * 2)); if (r.tempo < 1.5) r.kurs += lenk * 1.6 * dt * (1 - r.tempo / 1.5); }
    r.festerGang = r.tempo < 4.3 ? 'schritt' : r.tempo < 7.2 ? 'trab' : 'galopp';
    var tief = imWasser(r.x, r.z); r.wunsch = r.eigen * (tief > 0.75 ? 0.5 : tief > 0.4 ? 0.8 : 1);
    if (tief > 0.03 && r.tempo > 0.8) { nass += dt * r.tempo; if (nass > 0.9) { nass = 0; spritze(r.x + Math.sin(r.kurs) * 0.7, r.z + Math.cos(r.kurs) * 0.7, r.tempo); spritze(r.x, r.z, r.tempo); KERN.huf(0.09, 2600 + Math.random() * 900); } }
    if (!rennen) {
      if (r.tempo < 1.2) zweit.push({ text: '🥾 Absteigen', tun: steigAb });
      if (gang < gangMax()) zweit.push({ text: '⏫ ' + ['', 'Schritt', 'Trab', 'Galopp'][gang + 1], tun: function () { waehleGang(1); } });
      if (gang > 1) zweit.push({ text: '⏬ ' + ['', 'Schritt', 'Trab', 'Galopp'][gang - 1], tun: function () { waehleGang(-1); } });
      var s = rennPunkt(0); if (wild && Math.hypot(r.x - s[0], r.z - s[1]) < 20) aktuell = { text: '🏁 Wettrennen mit Nebel', tun: starteRennen };
      else if (!wild && amBoot(r.x, r.z)) aktuell = { text: '⛴️ Zurück zum Hafen', tun: heimKarte };
    }
    return lenk;
  }
  function amBoot(x, z) { return x < STEG.kopf + 3 && Math.abs(z) < 5 && aufSteg(x, z); }
  function zuFuss(dt) {
    var q = richtung(), st = q.st; dauer += dt;
    if (I.poseZeit > 0) { I.poseZeit -= dt; if (I.poseZeit <= 0) { ich.setzePose('steh'); ich.setzeHoehe(0.8); I.pose = null; } }
    if (I.pose || I.sitzt) st = 0;
    var voll = schleicht ? SCHLEICH : fuehrt ? 3.4 : 4.6; I.tempo += (st * voll - I.tempo) * Math.min(1, dt * 10);
    var tief = imWasser(I.x, I.z);
    if (st > 0.05) {
      I.kurs += winkel(Math.atan2(q.x, q.z) - I.kurs) * Math.min(1, dt * 12);
      var v = I.tempo * (tief > 0.3 ? 0.55 : tief > 0.05 ? 0.8 : 1) * dt * Math.min(1, st * 1.2), ax = I.x, az = I.z, l = Math.hypot(q.x, q.z); I.x += q.x / l * v; I.z += q.z / l * v;
      stoss(I, 0.35); herde.forEach(function (W) { schiebe(W.R.x, W.R.z, W.L.gross ? 0.6 : 0.85); }); if (M && !fuehrt) schiebe(M.x, M.z, 0.85); gleite(I, ax, az, 0.6, 1.0);
      I.phase += I.tempo * dt * 4.2;
      if (tief > 0.04) { nass += dt; if (nass > 0.32) { nass = 0; KERN.huf(0.06, 2800 + Math.random() * 900); spritze(I.x, I.z, 1.6); } if (!getan.kalt) { getan.kalt = true; KERN.meldung('💦 Huch, ist das kalt!', 'gut'); } }
    }
    ich.gehe(I.phase, Math.min(1, I.tempo / 3.5)); if (!I.pose && !I.sitzt) ich.setzePose(fuehrt ? 'fuehren' : 'steh'); ich.bewege(dt);
    var gy = hoehe(I.x, I.z); ich.wurzel.position.set(I.x, gy, I.z); ich.wurzel.rotation.y = I.kurs;
    // ----- Was kann man hier tun? -----
    var amPferd = mitPferd && Math.hypot(I.x - M.x, I.z - M.z) < 3.5, i, g = herde[0], gd = Math.hypot(I.x - g.R.x, I.z - g.R.z), nn = naechstes(I.x, I.z), V = vertrauen();
    if (I.sitzt) { aktuell = { text: '🧍 Aufstehen', tun: function () { I.x = I.sitzt.x + Math.sin(I.sitzt.kurs) * 1.0; I.z = I.sitzt.z + Math.cos(I.sitzt.kurs) * 1.0; I.sitzt = null; ich.setzePose('steh'); ich.setzeHoehe(0.8); } }; return; }
    if (I.poseZeit > 0) return;
    var S = GAESTE.aktion ? GAESTE.aktion(I.x, I.z) : null;
    if (S && S.text) aktuell = S;
    else if (V >= VERTRAUEN.reiten && gd < 3 && HD.zustand !== 'flieht') { aktuell = { text: '🐴 Auf Gischt steigen', tun: steigAufGischt }; zweit.push({ text: '🖐️ Streicheln', tun: function () { streichle(g); } }); }
    else if (V >= VERTRAUEN.zahm && gd < 3 && HD.zustand !== 'flieht') { aktuell = { text: '🍎 Aus der Hand füttern', tun: ausDerHand }; zweit.push({ text: '🖐️ Streicheln', tun: function () { streichle(g); } }); }
    else if (V >= VERTRAUEN.zahm && nn.weit < 2.8 && HD.zustand !== 'flieht') aktuell = { text: '🖐️ ' + nn.W.name + ' streicheln', tun: function () { streichle(nn.W); } };
    else if (amBoot(I.x, I.z)) aktuell = { text: '⛴️ Zurück zum Hafen', tun: heimKarte };
    else {
      var apfelGeht = !apfel.da && gd < 38 && HD.zustand === 'grast' && tief < 0.02 && !aufSteg(I.x, I.z) && V < 100, legen = { text: '🍎 Apfel hinlegen', tun: legeApfel };
      for (i = 0; i < MUSCHELN && !aktuell; i++) if (muscheln.ort[i].da && Math.hypot(I.x - muscheln.ort[i].x, I.z - muscheln.ort[i].z) < 1.5) aktuell = { text: '🐚 Muschel aufheben', tun: (function (n) { return function () { hebeAuf(n); }; })(i) };
      if (!aktuell && Math.hypot(I.x - LT.x, I.z - LT.z - 4.4) < 2.4) aktuell = { text: '🗼 Auf den Leuchtturm steigen', tun: aufTurm };
      if (!aktuell) KOERBE.forEach(function (Q) { if (Math.hypot(I.x - Q.x, I.z - Q.z) < 1.9) aktuell = { text: '🏖️ In den Strandkorb setzen', tun: function () { setzDich(Q); } }; });
      if (!aktuell && amPferd) { aktuell = { text: '🐴 Auf ' + def.name + ' steigen', tun: steigAuf }; if (apfelGeht) zweit.push(legen); }
      else if (!aktuell && apfelGeht) aktuell = legen;
    }
    if (nn.weit < 60 && V < 100) zweit.push(schleicht ? { text: '🚶 Normal gehen', tun: function () { schleicht = false; } } : { text: '🤫 Schleichen', tun: function () { schleicht = true; KERN.meldung('🤫 Auf Zehenspitzen …', 'gut'); } }); else if (nn.weit > 75) schleicht = false;
    if (mitPferd && (fuehrt || Math.hypot(I.x - M.x, I.z - M.z) < 9)) zweit.push(fuehrt ? { text: '🌿 Grasen lassen', tun: function () { fuehre(false); } } : { text: '🐴 Pferd führen', tun: function () { fuehre(true); } });
    if (S && S.zweit) zweit = S.zweit.concat(zweit).slice(0, 3);
  }
  function schiebe(x, z, m) { var dx = I.x - x, dz = I.z - z, e = Math.hypot(dx, dz); if (e < m && e > 0.01) { I.x = x + dx / e * m; I.z = z + dz / e * m; } }
  function setzDich(Q) { I.x = Q.x + Math.sin(Q.kurs) * 0.12; I.z = Q.z + Math.cos(Q.kurs) * 0.12; I.kurs = Q.kurs; I.tempo = 0; I.sitzt = { x: Q.x, z: Q.z, kurs: Q.kurs }; ich.setzePose('bank'); var HK = WELTEN.hof.kam(); HK.zw = HK.w + winkel(Q.kurs + 0.75 - HK.w); HK.zd = Math.min(HK.zd, 8); KERN.ton(440, 0.1, 'triangle', 0.12); if (!getan.korb) { getan.korb = true; tipp('🌊 Hör mal, wie die Wellen rauschen …', 5); } }
  function aufTurm() { modus = 'turm'; turm = { w: Math.PI * 0 + 0.2 }; ich.wurzel.visible = false; KERN.ton(500, 0.1, 'triangle', 0.12); KERN.ton(660, 0.1, 'triangle', 0.12, 0.15); if (!getan.turm) { getan.turm = true; tipp('🗼 Von hier oben siehst du die ganze Insel. Siehst du die Herde?', 6); } }
  function vomTurm() { modus = 'fuss'; turm = null; ich.wurzel.visible = true; I.x = LT.x; I.z = LT.z + 5; I.kurs = 0; kamera.userData.sprung = true; }

  // ---------- Die Überfahrt ----------
  function dock() { return { x: STEG.x0 - 2.85, z: STEG.z }; }
  function stelleBoot(t, heim) {              // t = 0 … 1; hin: von Norden her an den Steg, heim: weiter nach Süden
    var d = dock(), P = heim ? [[d.x, d.z], [d.x - 2, d.z + 60], [d.x - 70, d.z + 150]] : [[d.x - 85, d.z - 185], [d.x - 2, d.z - 75], [d.x, d.z]], u = 1 - t;
    boot.position.set(P[0][0] * u * u + 2 * P[1][0] * u * t + P[2][0] * t * t, 0, P[0][1] * u * u + 2 * P[1][1] * u * t + P[2][1] * t * t);
    boot.rotation.y = Math.atan2(2 * u * (P[1][0] - P[0][0]) + 2 * t * (P[2][0] - P[1][0]), 2 * u * (P[1][1] - P[0][1]) + 2 * t * (P[2][1] - P[1][1]));
  }
  function anBord() {
    [ich.wurzel].forEach(function (w) { if (w.parent) w.parent.remove(w); boot.add(w); w.visible = true; }); ich.setzeHoehe(0.8, true); ich.setzePose(mitPferd ? 'fuehren' : 'steh', true); ich.gehe(0, 0); ich.wurzel.position.set(mitPferd ? -1.15 : -1.6, HAFEN.DECK, mitPferd ? 2.7 : 3.9); ich.wurzel.rotation.set(0, mitPferd ? 0.25 : -0.7, 0);
    if (mitPferd) { M.setze(0, 0, 0); szene.remove(tier.wurzel); boot.add(tier.wurzel); tier.wurzel.position.set(0.15, HAFEN.DECK, 1.1); tier.wurzel.rotation.set(0, 0, 0); tier.setzeKopfTief(0); tier.koerper.rotation.set(0, 0, 0); }
    strick.visible = false;
  }
  function starteFilm(heim) { modus = 'film'; film = { t: 0, dauer: heim ? FILM.heim : FILM.hin, heim: heim }; anBord(); stelleBoot(0, heim); kamera.userData.sprung = true; schleicht = false; KERN.setzeAktion(null); REITEN.zweit(null); if (!heim) tipp('⛴️ Die Seepferdchen fährt den Fluss hinunter und hinaus aufs Meer …', 6); else tipp('👋 Bis bald, Wildpferde!', 6); SOUND.spiel('glocke', 0.5, 0.7); }
  function filmSchritt(dt) {
    var f = film, t = Math.min(1, f.t / f.dauer), u, x, z; f.t += dt;
    u = f.heim ? t * t * (2 - t) : 1 - Math.pow(1 - t, 1.9); stelleBoot(Math.min(1, u), f.heim);
    var fahrt = f.heim ? glatt(0, 0.3, t) : glatt(1, 0.75, t); boot.position.y = Math.sin(zeit * 1.1) * 0.07 * (0.3 + fahrt); boot.rotation.z = Math.sin(zeit * 0.8) * 0.018 * (0.3 + fahrt); boot.rotation.x = Math.sin(zeit * 1.1 + 0.8) * 0.012 * (0.3 + fahrt);
    if (fahrt > 0.2 && Math.random() < dt * 26) for (var s = -1; s <= 1; s += 2) { hv.set(s * 1.6, 0, 6.2).applyMatrix4(boot.matrixWorld); spritze(hv.x, hv.z, 3.2 * fahrt); }
    if (mitPferd) { tier.bewege('steh', 0, 0, -1, dt); tier.setzeKopfTief(0.12 + 0.1 * Math.sin(zeit * 0.5)); } ich.bewege(dt); boot.updateMatrixWorld(true);
    // Kamera: erst neben dem Schiff, dann hinüber zum Bug mit Blick auf die Insel
    var sw = f.heim ? glatt(0.1, 0.9, t) : glatt(0.25, 0.85, t); if (f.heim) kamZiel.set(-12 + sw * 3, 4.6, 11 - sw * 25); else kamZiel.set(-12.5 + 4 * sw, 3.6 + sw * 3.0, 11 - sw * 23);
    kamZiel.applyMatrix4(boot.matrixWorld); hv.set(0.2, 1.9, f.heim ? 1 : 1.5 + sw * 5).applyMatrix4(boot.matrixWorld);
    if (kamera.userData.sprung) { kamera.position.copy(kamZiel); kamBlick.copy(hv); kamera.userData.sprung = false; } else { kamera.position.lerp(kamZiel, 1 - Math.exp(-5 * dt)); kamBlick.lerp(hv, 1 - Math.exp(-7 * dt)); }
    kamera.lookAt(kamBlick); licht.folge(boot.position.x, 0, boot.position.z);
    SOUND.schleife('wasser', 0.4);
    if (!f.heim && t > 0.55 && !f.gesagt) { f.gesagt = true; tipp('🏝️ Da ist sie: die Insel der Wildpferde!', 5); }
    aktuell = { text: '⏭️ Überspringen', tun: function () { film.t = film.dauer; } };
    if (f.t >= f.dauer) { film = null; aktuell = null; if (f.heim) fahreHeim(); else anLand(); }
  }
  function anLand() {
    stelleBoot(1, false); boot.position.y = 0; boot.rotation.set(0, 0, 0); ich.wurzel.parent.remove(ich.wurzel); szene.add(ich.wurzel); ich.setzePose('steh', true);
    I.x = STEG.x0 + 3.4; I.z = 0; I.kurs = Math.PI / 2; I.phase = 0; I.tempo = 0; I.pose = null; I.poseZeit = 0; I.sitzt = null;
    if (mitPferd) { boot.remove(tier.wurzel); szene.add(tier.wurzel); M.lx = undefined; M.setze(STEG.x0 + 1.5, -0.9, Math.PI / 2); fuehrt = true; }
    modus = 'fuss'; kamW = -Math.PI / 2; var HK = WELTEN.hof.kam(); HK.w = HK.zw = kamW; HK.e = HK.ze = 0.42; HK.d = HK.zd = 13; kamera.userData.sprung = true; dauer = 0;
    KERN.klang('ziel'); KERN.meldung('🏝️ Insel der Wildpferde', 'perfekt');
    var S = D(), erst = !S.besuche; S.besuche++; STAND.speichere(); TERMINE.erlebt('insel');
    tipp(erst ? 'Irgendwo auf der Insel grast eine Herde Wildpferde. Such sie, aber geh leise! Oben siehst du, in welcher Richtung sie steht.' : S.vertrauen >= 100 ? 'Da bist du ja wieder! Geh zu Gischt, sie wartet schon auf dich.' : 'Schön, dass du wieder da bist! Heute trauen sich die Wildpferde bestimmt noch etwas mehr.', 9);
    if (GAESTE.angekommen) GAESTE.angekommen();
  }
  function heimKarte() {
    if (modus !== 'fuss' && modus !== 'ritt') return;
    warFuss = modus === 'fuss'; modus = 'karte'; if (reitR()) { reitR().wunsch = 0; reitR().eigen = 0; } KERN.setzeAktion(null); REITEN.zweit(null);
    var weit = mitPferd && Math.hypot(M.x - STEG.x0, M.z) > 25 && !(!wild && !warFuss);
    KERN.zeigeKarte('mitte', HAFEN.rede(HAFEN.FAEHRMANN, 'Na, genug Seeluft geschnuppert? Die Seepferdchen ist startklar.' + (weit ? ' ' + esc(def.name) + ' pfeife ich dir schnell her.' : '')) + '<div class="details">Vertrauen der Wildpferde: <b>💛 ' + Math.floor(vertrauen()) + ' %</b> · Muscheln: <b>🐚 ' + D().muscheln.weg.length + ' / ' + MUSCHELN + '</b></div>',
      [{ text: '⛴️ Zurück zum Hafen', aktion: function () { KERN.schliesseKarte(); if (!warFuss) { modus = 'ritt'; steigAb(); } fuehrt = false; starteFilm(true); } }, { text: 'Noch bleiben', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); modus = warFuss ? 'fuss' : 'ritt'; } }]);
  }
  function fahreHeim() { var o = opt.zurueck || { hof: true }, p = def, mp = mitPferd; modus = 'aus'; HAFEN.heim(o, mp, p); }

  // ---------- Kamera (dieselbe wie auf dem Hof) ----------
  function kameraSchritt(dt) {
    if (modus === 'turm') { var t = KERN.taste, w = KERN.wisch; turm.w += dt * (0.05 + ((t.links ? 1 : 0) - (t.rechts ? 1 : 0) + w.lenk) * 0.9) + WELTEN.hof.kamGlatt(dt); kamera.position.set(LT.x + Math.sin(turm.w) * 2.9, LT.y + 19.6, LT.z + Math.cos(turm.w) * 2.9); kamBlick.set(LT.x + Math.sin(turm.w) * 60, LT.y + 3, LT.z + Math.cos(turm.w) * 60); kamera.lookAt(kamBlick); licht.folge(LT.x + Math.sin(turm.w) * 30, LT.y, LT.z + Math.cos(turm.w) * 30); return; }
    var zuF = modus === 'fuss' || (modus === 'karte' && warFuss), r = zuF ? null : reitR(), K = zuF ? { x: I.x, z: I.z, y: ich.wurzel.position.y, kurs: I.kurs, tempo: I.tempo, hoch: 1.1 } : { x: r.x, z: r.z, y: r.y, kurs: r.kurs, tempo: r.tempo, hoch: 1.7 };
    var HK = WELTEN.hof.kam(), gedreht = WELTEN.hof.kamGlatt(dt); if (Math.abs(gedreht) > 0.0005 || HK.rechts !== null || HK.taste || Object.keys(HK.zeiger).length >= 2) kamSelbst = KAM_RUHE; else kamSelbst = Math.max(0, kamSelbst - dt); kamW += gedreht;
    if (kamSelbst <= 0 && K.tempo > 4.6 && !zuF) { var n = winkel(K.kurs + Math.PI - kamW) * Math.min(1, dt * (0.5 + (K.tempo - 4.6) * 0.12)); kamW += n; HK.w += n; HK.zw += n; }
    var kd = HK.d * (window.innerWidth < window.innerHeight ? 1.35 : 1) * (zuF ? 1 : 1.15), ke = HK.e;
    kamZiel.set(K.x + Math.sin(kamW) * Math.cos(ke) * kd, K.y + 0.5 + Math.sin(ke) * kd, K.z + Math.cos(kamW) * Math.cos(ke) * kd); kamZiel.y = Math.max(kamZiel.y, Math.max(0, hoehe(kamZiel.x, kamZiel.z)) + 1.2); hv.set(K.x, K.y + K.hoch + Math.max(0, 0.6 - ke) * 1.2, K.z);
    if (kamera.userData.sprung) { kamera.position.copy(kamZiel); kamBlick.copy(hv); kamera.userData.sprung = false; } else { kamera.position.lerp(kamZiel, 1 - Math.exp(-4 * dt)); kamBlick.lerp(hv, 1 - Math.exp(-6 * dt)); }
    kamera.lookAt(kamBlick); licht.folge(K.x, K.y, K.z);
  }

  // ---------- Anzeige ----------
  function setzeHinweis(t) { if (t === hinweisAlt) return; hinweisAlt = t; KERN.el('weltHinweis').textContent = t || ''; document.body.classList.toggle('mit-hinweis', !!t); }
  function tipp(t, sek) { tippZeit = sek || 4; setzeHinweis(t); }
  function pfeil(x, z, px, pz) { var rel = Math.round(winkel(Math.atan2(x - px, z - pz) - kamW - Math.PI) / (Math.PI / 4)); return { '0': '⬆️', '1': '↖️', '2': '⬅️', '3': '↙️', '4': '⬇️', '-4': '⬇️', '-1': '↗️', '-2': '➡️', '-3': '↘️' }[rel]; }
  function anzeige(p) {
    var g = herde[0].R, w = Math.hypot(g.x - p[0], g.z - p[1]), k = REITEN.kachel;
    KERN.setzeHud(k('Vertrauen', '💛 ' + Math.floor(vertrauen()) + ' %') + (rennen ? k('Rennen', rennen.zeit.toFixed(1) + ' s') : wild ? k('Du reitest', 'Gischt') : k('Herde', pfeil(g.x, g.z, p[0], p[1]) + ' ' + Math.round(w / 5) * 5 + ' m')) + k('Muscheln', '🐚 ' + D().muscheln.weg.length + ' / ' + MUSCHELN) + k('Fähre', pfeil(STEG.x0, 0, p[0], p[1]) + ' ' + Math.round(Math.hypot(STEG.x0 - p[0], p[1]) / 5) * 5 + ' m') + k(WETTER.uhr() + ' Uhr', WETTER.text()));
  }

  // ---------- Jedes Bild ----------
  function schritt(dt, z) {
    zeit = z; if (modus === 'aus' || !gebaut) return;
    aktuell = null; zweit = []; meerHoch.value = Math.sin(zeit * 0.55) * 0.055; meer.position.y = meerHoch.value;
    var lenk = 0;
    if (modus === 'film') { filmSchritt(dt); if (modus === 'aus') return; }
    else if (modus === 'ritt') lenk = reite(dt);
    else if (modus === 'fuss') zuFuss(dt);
    else if (modus === 'turm') aktuell = { text: '⬇️ Wieder hinuntersteigen', tun: vomTurm };
    if (modus === 'karte' && warFuss) { I.tempo = 0; ich.gehe(I.phase, 0); ich.bewege(dt); }
    var p = modus === 'film' ? [boot.position.x, boot.position.z] : !warFuss && modus === 'karte' || modus === 'ritt' ? [reitR().x, reitR().z] : [I.x, I.z], T = modus === 'ritt' ? reitR().tempo : modus === 'fuss' ? I.tempo : 0;
    // eigenes Pferd: am Strick, unter dem Sattel oder beim Grasen
    if (mitPferd && modus !== 'film') {
      var l2 = 0;
      if (modus === 'fuss' && fuehrt) { var zx = I.x - Math.sin(I.kurs) * 1.9 + Math.cos(I.kurs) * 0.9, zz = I.z - Math.cos(I.kurs) * 1.9 - Math.sin(I.kurs) * 0.9, dx = zx - M.x, dz = zz - M.z, di = Math.hypot(dx, dz); M.wunsch = di > 1.1 ? Math.min(5.5, di * 1.7) : 0; l2 = di > 1.1 ? Math.max(-1, Math.min(1, winkel(Math.atan2(dx, dz) - M.kurs) * 2.2)) : 0; if (di > 14) { M.lx = undefined; M.setze(I.x - Math.sin(I.kurs) * 1.6, I.z - Math.cos(I.kurs) * 1.6, I.kurs); } M.festerGang = null; }
      else if (modus === 'ritt' && !wild) l2 = lenk; else M.wunsch = 0;
      M.laut = modus === 'ritt' && !wild ? 1 : 0.4; M.schritt(dt, l2, zeit); if (modus === 'ritt' && !wild) ich.huefte.position.y = M.gang === 'trab' ? Math.abs(Math.sin(M.phase)) * 0.06 : 0;
    }
    if (wild) { var gR = herde[0].R; if (modus !== 'ritt') gR.wunsch = 0; gR.schritt(dt, lenk, zeit); ich.huefte.position.y = gR.gang === 'trab' ? Math.abs(Math.sin(gR.phase)) * 0.06 : 0; }
    if (modus === 'ritt') ich.bewege(dt);
    bewegeHerde(dt, p, T); rennSchritt(dt); if (GAESTE.schritt) GAESTE.schritt(dt, zeit, p, T, modus);
    if (strick) { strick.visible = modus === 'fuss' && fuehrt && mitPferd; if (strick.visible) { var kopf = tier.knochen.jaw001 || tier.knochen.skull, a = strick.geometry.attributes.position; kopf.getWorldPosition(hv); a.setXYZ(0, I.x - Math.sin(I.kurs + 0.9) * 0.25, ich.wurzel.position.y + 0.95, I.z - Math.cos(I.kurs + 0.9) * 0.25); a.setXYZ(1, hv.x, hv.y - 0.05, hv.z); a.needsUpdate = true; } }
    bewegeSpritzer(dt); hinnerk.bewege(dt);
    if (modus !== 'film') { boot.position.y = meerHoch.value * 0.7; boot.rotation.z = Math.sin(zeit * 0.7) * 0.01; kameraSchritt(dt); var dk = Math.max(0, kante(p[0], p[1])); SOUND.schleife('wasser', 0.42 * Math.max(0.12, 1 - dk / 70)); anzeige(p); } else KERN.setzeHud(REITEN.kachel('Überfahrt', '⛴️ Seepferdchen'));
    var st = WETTER.stunde ? WETTER.stunde() : 12; laterne.visible = st > 19.2 || st < 6; laterne.rotation.y = zeit * 0.5;
    himmel.schritt(dt, zeit, kamera, p[0], p[1]);
    if (tippZeit > 0) { tippZeit -= dt; if (tippZeit <= 0) setzeHinweis(null); }
    KERN.setzeAktion(aktuell ? aktuell.text : null); REITEN.zweit(modus === 'ritt' || modus === 'fuss' ? zweit.slice(0, 3) : null);
  }

  var GAESTE = {};                     // hier hängt sich js/inselgaeste.js ein (Pflegefohlen, Pferdefamilie im Sommer)
  var API = {
    klasse: 'welt-insel wie-hof', mitNacht: true, gaeste: GAESTE,
    start: function (o) {
      opt = o || {}; mitPferd = !!opt.mitPferd && !!opt.pferd; def = mitPferd ? opt.pferd : null;
      wild = false; fuehrt = false; rennen = null; film = null; turm = null; gang = 1; satt = false; schleicht = false; getan = {}; tippZeit = 0; warFuss = true; I = { x: 0, z: 0, kurs: 0, tempo: 0, phase: 0, pose: null, poseZeit: 0, sitzt: null };
      baue(); API.szene = szene; API.kamera = kamera; if (GAESTE.baue) GAESTE.baue();
      if (WETTER.gewitter()) WETTER.setze(null, 'wolken');
      ich.setzeOutfit(KERN.spieler().outfit); ich.setzeHelm(mitPferd);
      KERN.betrete(API); API.ohneKnueppel = false; hinweisAlt = 0; setzeHinweis(null); starteFilm(false); schritt(0.001, zeit);
    },
    schritt: schritt, musik: function () { return 'ausritt'; }, uhr: function () { return modus === 'aus' ? 0 : 0.6; },
    aktion: function () { if (aktuell) aktuell.tun(); }, tipp: function () {},
    zeiger: function (typ, e) { WELTEN.hof.kamZeiger(typ, e, API); }, rad: function (d) { var HK = WELTEN.hof.kam(); HK.zd *= d > 0 ? 1.12 : 0.89; WELTEN.hof.kamGrenzen(); },
    tasteGedrueckt: function (c) { var HK = WELTEN.hof.kam(); if (c === 'KeyQ') HK.zw += Math.PI / 8; else if (c === 'KeyR') HK.zw -= Math.PI / 8; },
    zurueck: function () { if (modus === 'film') { film.t = film.dauer; return; } if (modus === 'turm') { vomTurm(); return; } heimKarte(); },
    verlaesst: function () { modus = 'aus'; gebaut = false; setzeHinweis(null); if (meer) meer.userData.tief.dispose(); if (GAESTE.ende) GAESTE.ende(); STAND.speichere(); },
    fotoZiel: function () { var r = modus === 'ritt' ? reitR() : I; return hv.set(r.x, hoehe(r.x, r.z) + 1.3, r.z); },
    // für js/inselgaeste.js und die Tests
    teile: { hoehe: hoehe, boden: boden, kante: kante, polar: polar, schicke: schicke, grase: grase, grenzePferd: grenzePferd, hufBoden: hufBoden, imWasser: imWasser, spritze: spritze, tipp: tipp, gewinne: gewinne, pose: pose, ab: ab, winkel: winkel, LAGUNE: LAGUNE,
      karte: function (h, k) { warFuss = modus === 'fuss'; modus = 'karte'; I.tempo = 0; KERN.setzeAktion(null); REITEN.zweit(null); KERN.zeigeKarte('mitte', h, k); }, zu: function () { KERN.schliesseKarte(); modus = warFuss ? 'fuss' : 'ritt'; } },
    zustand: function () { return { modus: modus, I: I, M: M, ich: ich, tier: tier, boot: boot, szene: szene, herde: herde, HD: HD, apfel: apfel, steg: STEG, turm: LT, wild: wild, rennen: rennen, koerbe: KOERBE, muscheln: muscheln, aktuell: aktuell, zweit: zweit, fuehrt: fuehrt, film: film, gang: gang }; },
    test: { setzeMich: function (x, z, w) { I.x = x; I.z = z; if (w !== undefined) { I.kurs = w; kamW = w + Math.PI; var HK = WELTEN.hof.kam(); HK.w = HK.zw = kamW; } kamera.userData.sprung = true; }, setzeHerde: function (n) { var p = PLAETZE[n]; HD.platz = n; HD.x = p[0]; HD.z = p[1]; HD.zustand = 'grast'; HD.gischt = null; herde.forEach(function (W) { W.R.lx = undefined; W.R.setze(p[0] + W.L.dx, p[1] + W.L.dz, 1); }); }, land: function () { if (film) film.t = film.dauer; } }
  };
  return API;
})();
