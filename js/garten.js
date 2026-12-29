// ============================================================
//  GARTEN  -  der Gemüsegarten neben dem Bauernhaus und die drei Apfelbäume (seit 29.12.2026)
//  Kristian: „Gemüse und Obst pflanzen, gießen und ernten, gerne als Minigame, Äpfel vom Baum pflücken.“
//
//  Sechs Beete mit je sechs Pflanzen. So wächst es: pflanzen → jeden Tag einmal gießen → über Nacht wächst alles,
//  was gegossen wurde → ernten. Vergisst man das Gießen, passiert nichts Schlimmes: Die Pflanze wartet einfach.
//  Regnet es, gießt der Regen.
//  Ein neues Gemüse: ein Eintrag in PFLANZEN (und in WAREN in js/vorrat.js). samen: true = die Samentüte kauft man auf dem Markt.
//
//  Die Äpfel: Die unteren pflückt man (antippen), für die oberen schüttelt man den Baum und fängt sie mit dem Korb.
//  Nach APFEL_PAUSE Tagen hängen neue Äpfel am Baum.
//
//  Gemerkt wird alles in STAND.daten.garten. Die Szenen haben eine feste Kamera (Bühne aus js/vorrat.js).
// ============================================================
var GARTEN = (function () {
  'use strict';
  var d = STAND.daten, V = VORRAT, C = null, A = null;

  // ---------- Zum Einstellen ----------
  // naechte = so oft muss gegossen werden, bis es reif ist. stueck = so viel gibt eine Pflanze. ziehen = so oft muss man ziehen, bis sie aus der Erde kommt
  var PFLANZEN = {
    salat: { naechte: 1, stueck: 1, ziehen: 1 }, moehre: { naechte: 1, stueck: 1, ziehen: 3 }, kartoffel: { naechte: 2, stueck: 2, ziehen: 3 }, gurke: { naechte: 2, stueck: 1, ziehen: 1 },
    erdbeere: { naechte: 2, stueck: 3, ziehen: 1, samen: true }, tomate: { naechte: 2, stueck: 2, ziehen: 1, samen: true }, mais: { naechte: 3, stueck: 2, ziehen: 1, samen: true }, kuerbis: { naechte: 3, stueck: 1, ziehen: 2, samen: true }
  };
  var RIESIG = 0.12;            // so oft ist eine Pflanze riesig und zählt doppelt
  var APFEL_PAUSE = 2;          // Tage, bis wieder Äpfel am Baum hängen
  var REICHWEITE = 2.3;         // so hoch kommt man mit dem Arm (und einer Kiste unter den Füßen)
  var LOHN = 2;                 // Münzen für ein abgeerntetes Beet und für einen gepflückten Baum
  // Die Beete: Mitte x, z (Hof-Meter), jedes B breit und T tief, die Erde liegt auf Höhe ERDE_Y
  var BEETE_ORT = [[54.6, -22.6], [57.0, -22.6], [59.4, -22.6], [54.6, -19.9], [57.0, -19.9], [59.4, -19.9]], B = 1.6, T = 1.4, ERDE_Y = 0.24;
  var ZAUN = [53, -24, 61, -17.6], TOR = [55.3, 56.3];
  var HOLZ = 0x9a6b3f, HOLZ_D = 0x6b4426, HOLZ_H = 0xc79a5e, WEISS = 0xf3ece0, ERDE = 0x5a3e26, NASS = 0x3c2816;

  // ---------- Der Stand im Spiel ----------
  // beete[i] = null oder { was, stufe, nass: Tag an dem gegossen wurde, weg: [schon geerntete Pflanzen] }, baum[i] = { tag, weg: [gepflückte Äpfel] }
  function G() {
    var g = d.garten;
    if (!g || !g.beete) g = d.garten = { beete: [{ was: 'moehre', stufe: 1, nass: 0, weg: [] }, { was: 'salat', stufe: 0, nass: 0, weg: [] }, null, { was: 'tomate', stufe: 1, nass: 0, weg: [] }, null, { was: 'kuerbis', stufe: 2, nass: 0, weg: [] }], baum: [null, null, null] };
    return g;
  }
  function beet(i) {
    var b = G().beete[i], tag = KALENDER.tag(); if (!b) return null;
    if (b.nass && b.nass < tag) { b.nass = 0; if (b.stufe < PFLANZEN[b.was].naechte) b.stufe++; }        // über Nacht ist es gewachsen
    return b;
  }
  function reif(b) { return !!b && b.stufe >= PFLANZEN[b.was].naechte; }
  function durst(b) { return !!b && !reif(b) && b.nass !== KALENDER.tag(); }
  function baum(i) { var g = G(), b = g.baum[i]; if (b && b.tag && KALENDER.tag() - b.tag >= APFEL_PAUSE) b = g.baum[i] = null; return b || (g.baum[i] = { tag: 0, weg: [] }); }
  function samen() { var s = V.stand().samen; return Object.keys(PFLANZEN).filter(function (id) { return !PFLANZEN[id].samen || s[id]; }); }
  function fehltSamen() { var s = V.stand().samen; return Object.keys(PFLANZEN).filter(function (id) { return PFLANZEN[id].samen && !s[id]; }); }
  function ort(i, k) { var o = BEETE_ORT[i]; return [o[0] + ((k % 3) - 1) * 0.5, o[1] + (k < 3 ? -0.3 : 0.34)]; }

  // ================= Bauen =================
  var pflanzen = null, malt = '', marken = [], markenT = {}, baeume = [];
  function baue(ctx) {
    C = ctx; A = null; pflanzen = null; malt = ''; marken = []; var S = new STUBEN.Sammler(), i, n, s; S.ort(0, 0, 0);
    // weißer Lattenzaun, das Törchen im Süden steht offen
    var Z = ZAUN; [[Z[0], Z[1], Z[2], Z[1]], [Z[0], Z[3], TOR[0], Z[3]], [TOR[1], Z[3], Z[2], Z[3]], [Z[0], Z[1], Z[0], Z[3]], [Z[2], Z[1], Z[2], Z[3]]].forEach(function (w) {
      var lang = Math.hypot(w[2] - w[0], w[3] - w[1]), quer = w[0] === w[2], x = (w[0] + w[2]) / 2, z = (w[1] + w[3]) / 2; n = Math.round(lang / 0.33);
      [0.72, 0.34].forEach(function (y) { S.K(quer ? 0.04 : lang, 0.07, quer ? lang : 0.04, WEISS, x, y, z); });
      for (s = 0; s <= n; s++) S.K(quer ? 0.03 : 0.09, 0.86, quer ? 0.09 : 0.03, WEISS, w[0] + (quer ? 0.03 : s * lang / n), 0.47, w[1] + (quer ? s * lang / n : 0.03));
      C.waende.push([Math.min(w[0], w[2]) - 0.08, Math.min(w[1], w[3]) - 0.08, Math.max(w[0], w[2]) + 0.08, Math.max(w[1], w[3]) + 0.08]);
    });
    TOR.forEach(function (x) { S.K(0.13, 1.25, 0.13, WEISS, x, 0.62, Z[3]).Ku(0.085, WEISS, x, 1.3, Z[3]); });
    for (s = 0; s < 4; s++) S.K(0.09, 0.8, 0.03, WEISS, TOR[1] + 0.09, 0.47, Z[3] + 0.16 + s * 0.22); S.K(0.04, 0.07, 0.9, WEISS, TOR[1] + 0.06, 0.7, Z[3] + 0.48).K(0.04, 0.07, 0.9, WEISS, TOR[1] + 0.06, 0.32, Z[3] + 0.48);
    // Hochbeete aus Brettern
    BEETE_ORT.forEach(function (o) {
      [-1, 1].forEach(function (v) { S.K(B + 0.1, ERDE_Y + 0.03, 0.06, HOLZ, o[0], (ERDE_Y + 0.03) / 2, o[1] + v * T / 2).K(0.06, ERDE_Y + 0.03, T, HOLZ, o[0] + v * B / 2, (ERDE_Y + 0.03) / 2, o[1]).K(B + 0.14, 0.03, 0.1, HOLZ_H, o[0], ERDE_Y + 0.04, o[1] + v * T / 2).K(0.1, 0.03, T, HOLZ_H, o[0] + v * B / 2, ERDE_Y + 0.04, o[1]); [-1, 1].forEach(function (u) { S.K(0.09, ERDE_Y + 0.1, 0.09, HOLZ_D, o[0] + u * B / 2, (ERDE_Y + 0.1) / 2, o[1] + v * T / 2); }); });
      C.waende.push([o[0] - B / 2 - 0.02, o[1] - T / 2 - 0.02, o[0] + B / 2 + 0.02, o[1] + T / 2 + 0.02]);
    });
    // Regentonne mit Gießkanne, Kiste mit Samentüten, Kompost, Vogelscheuche, Sonnenblumen am Zaun
    S.W(0.34, 0.3, 0.8, 0x7a5230, 60.45, 0.4, -18.2, null, 14).W(0.345, 0.345, 0.04, 0x4a4a4c, 60.45, 0.6, -18.2, null, 14).W(0.32, 0.32, 0.04, 0x4a4a4c, 60.45, 0.2, -18.2, null, 14).W(0.3, 0.3, 0.02, 0x5aa6d6, 60.45, 0.805, -18.2, null, 14); kanne(S, 59.75, 0, -18.05, 1);
    C.waende.push([60.1, -18.55, 60.8, -17.85]);
    S.K(1.1, 0.06, 0.5, HOLZ_H, 58.5, 0.72, -18.0).K(1.0, 0.05, 0.42, HOLZ, 58.5, 0.24, -18.0); [[-0.48, -0.18], [0.48, -0.18], [-0.48, 0.18], [0.48, 0.18]].forEach(function (q) { S.K(0.06, 0.7, 0.06, HOLZ_D, 58.5 + q[0], 0.35, -18.0 + q[1]); });
    for (i = 0; i < 5; i++) S.K(0.11, 0.16, 0.02, [0xe8742c, 0x8fce5e, 0xd8322a, 0xf6c92e, 0xe84393][i], 58.12 + i * 0.13, 0.83, -18.06, { rx: -0.25 }).K(0.07, 0.05, 0.024, 0xfffaf0, 58.12 + i * 0.13, 0.86, -18.054, { rx: -0.25 }); [0, 1, 2].forEach(function (q) { S.W(0.07, 0.05, 0.11, 0xb5651d, 58.86, 0.8 + q * 0.035, -18.0, null, 10); }); S.W(0.09, 0.065, 0.14, 0xb5651d, 58.25, 0.33, -18, null, 10).W(0.09, 0.065, 0.14, 0xb5651d, 58.55, 0.33, -18, null, 10);
    C.waende.push([57.9, -18.3, 59.1, -17.7]);
    for (i = 0; i < 4; i++) { S.K(0.9, 0.1, 0.05, HOLZ, 53.75, 0.12 + i * 0.17, -18.45).K(0.9, 0.1, 0.05, HOLZ, 53.75, 0.12 + i * 0.17, -17.85).K(0.05, 0.1, 0.6, HOLZ, 53.32, 0.2 + i * 0.17, -18.15).K(0.05, 0.1, 0.6, HOLZ, 54.18, 0.2 + i * 0.17, -18.15); } S.Ku(0.42, 0x4a3320, 53.75, 0.5, -18.15, { sy: 0.55, sz: 0.68 }); [[0, 0x8fce5e], [1, 0xf08a2c], [2, 0x6b8e3a], [3, 0xd9b45a]].forEach(function (q) { S.K(0.12, 0.02, 0.05, q[1], 53.55 + q[0] * 0.13, 0.72, -18.2 + (q[0] % 2) * 0.12, { ry: q[0] * 1.3 }); });
    C.waende.push([53.2, -18.55, 54.3, -17.75]);
    scheuche(V.gross(S, 55.8, 0, -23.6, 1, -Math.PI / 2), 0, 0); C.kreise.push([55.8, -23.6, 0.2, 0, 0]);
    [53.35, 58.2, 60.65].forEach(function (x, q) { [0, 0.3].forEach(function (a) { sonnenblume(S, x - 0.15 + a, -23.72, 1.35 + ((q * 3 + a * 10) % 4) * 0.13, q + a); }); });
    var m = S.fertig(C.szene, V.stoff()); m.userData.gastWeit = 60;
    NATUR.saum(C.szene, TOR[0] - 0.1, -17.7, TOR[1] + 0.1, -16.2, 0xd9c9a3, 0.0209, { weit: 0.5 });
    // kleine Bildchen über den Beeten: Tropfen = hat Durst, Korb = reif, Keimling = leer
    ['💧', '🧺', '🌱', '🍎'].forEach(function (t) { markenT[t] = BAU.tafel(t, 0.42, { grund: null }).material; });
    for (i = 0; i < 9; i++) { n = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), markenT['💧']); n.visible = false; C.szene.add(n); marken.push(n); }
    maleBeete();
  }
  function kanne(S, x, y, z, g) { var Q = V.gross(S, x, y, z, g); Q.W(0.1, 0.115, 0.2, 0x4f9a6f, 0, 0.1, 0, null, 14).W(0.085, 0.085, 0.01, 0x9fd0ea, 0, 0.198, 0, null, 14).W(0.016, 0.026, 0.3, 0x4f9a6f, -0.2, 0.17, 0, { rz: 0.95 }, 8).W(0.05, 0.02, 0.05, 0x3f7f5a, -0.335, 0.265, 0, { rz: 0.95 }, 12).R(0.09, 0.013, 0x3f7f5a, 0.1, 0.17, 0).R(0.075, 0.011, 0x3f7f5a, 0, 0.21, 0); }
  function scheuche(S, x, z) {
    S.W(0.035, 0.04, 1.7, HOLZ_D, x, 0.85, z, null, 7).W(0.028, 0.028, 1.25, HOLZ_D, x, 1.2, z, { rx: Math.PI / 2 }, 7);
    S.K(0.26, 0.5, 0.42, 0x5d7fae, x, 1.08, z).K(0.17, 0.15, 0.4, 0x5d7fae, x, 1.2, z + 0.36).K(0.17, 0.15, 0.4, 0x5d7fae, x, 1.2, z - 0.36).K(0.05, 0.12, 0.12, 0xe9c04a, x + 0.13, 1.0, z + 0.08).K(0.05, 0.1, 0.1, 0xc0392b, x + 0.13, 1.15, z - 0.1);
    [-1, 1].forEach(function (v) { for (var i = 0; i < 4; i++) S.K(0.015, 0.015, 0.16, 0xe0c060, x + (i - 1.5) * 0.03, 1.2 + (i % 2) * 0.04, z + v * 0.62, { rx: (i - 1.5) * 0.2 }); });
    S.nimm(new THREE.SphereGeometry(0.15, 14, 10), 0xe9d2a0, x, 1.52, z).W(0.24, 0.26, 0.025, 0xc99a4a, x, 1.62, z, null, 16).W(0.1, 0.15, 0.16, 0xc99a4a, x, 1.7, z, null, 14).W(0.152, 0.155, 0.04, 0xc0392b, x, 1.65, z, null, 14);
    [-0.05, 0.05].forEach(function (v) { S.Ku(0.018, 0x2a1c12, x + 0.14, 1.54, z + v); }); S.W(0.0, 0.022, 0.08, 0xf08a2c, x + 0.18, 1.5, z, { rz: -Math.PI / 2 }, 7).K(0.01, 0.012, 0.09, 0x7a3a2a, x + 0.137, 1.455, z);
  }
  function sonnenblume(S, x, z, h, w) { S.W(0.018, 0.024, h, 0x5a8f3a, x, h / 2, z, null, 6); [0.35, 0.6].forEach(function (y, i) { S.nimm(new THREE.SphereGeometry(0.1, 8, 5), 0x5fa044, x + (i ? 0.1 : -0.1), h * y, z, { sy: 0.18, sz: 0.65, rz: i ? 0.4 : -0.4 }); }); S.W(0.15, 0.15, 0.02, 0xf5b81e, x, h + 0.02, z + 0.05, { rx: Math.PI / 2 - 0.25 }, 11).W(0.105, 0.105, 0.026, 0xffd23c, x, h + 0.022, z + 0.058, { rx: Math.PI / 2 - 0.25 }, 9).W(0.07, 0.07, 0.034, 0x5a3418, x, h + 0.025, z + 0.066, { rx: Math.PI / 2 - 0.25 }, 10); }

  // ---------- Wie eine Pflanze aussieht: k = 0 (Keimling) bis 1 (reif) ----------
  function blaetter(S, x, y, z, n, r, g, f, seed, hoch) { for (var i = 0; i < n; i++) { var w = i * 2.4 + seed; S.nimm(new THREE.SphereGeometry(g, 7, 5), i % 2 ? f : 0x69ad48, x + Math.cos(w) * r, y + (hoch || 0) * (i % 3) / 2, z + Math.sin(w) * r, { sy: 0.3, sz: 0.72, ry: -w, rz: 0.35 }); } }
  function pflanze(S, was, k, x, z, i) {
    var y = ERDE_Y, n; S.nimm(new THREE.SphereGeometry(0.13, 9, 5), 0x64462c, x, y - 0.02, z, { sy: 0.42 });
    if (k < 0.3) { S.W(0.006, 0.008, 0.08, 0x7ab84e, x, y + 0.07, z, null, 5); [-1, 1].forEach(function (v) { S.nimm(new THREE.SphereGeometry(0.032, 7, 5), 0x8fd16a, x + v * 0.028, y + 0.115, z, { sy: 0.35, sz: 0.65, rz: v * 0.5 }); }); return; }
    if (was === 'moehre') { for (n = 0; n < 7; n++) { var w = n * 0.9 + i, h = 0.26 * k; S.K(0.012, h, 0.045, n % 2 ? 0x4f9a3f : 0x6fb84f, x + Math.cos(w) * 0.045, y + 0.03 + h / 2, z + Math.sin(w) * 0.045, { rz: -Math.cos(w) * 0.4, rx: Math.sin(w) * 0.4 }); } if (k >= 1) S.W(0.04, 0.034, 0.05, 0xf08a2c, x, y + 0.045, z, null, 10); }
    else if (was === 'salat') V.WAREN.salat.bau(V.gross(S, x, y - 0.01, z, 0.45 + k * 0.85), 0, 0, 0, i);
    else if (was === 'kartoffel') { blaetter(S, x, y + 0.1, z, 9, 0.1, 0.085 * (0.5 + k / 2), 0x4f9a3f, i, 0.12 * k); if (k >= 1) [0, 1, 2].forEach(function (q) { S.Ku(0.02, 0xffffff, x + Math.cos(q * 2.1) * 0.07, y + 0.26, z + Math.sin(q * 2.1) * 0.07).Ku(0.009, 0xf6c92e, x + Math.cos(q * 2.1) * 0.07, y + 0.278, z + Math.sin(q * 2.1) * 0.07); }); }
    else if (was === 'gurke') { blaetter(S, x, y + 0.08, z, 6, 0.15, 0.09 * (0.5 + k / 2), 0x4f9a3f, i, 0.06); if (k >= 1) V.WAREN.gurke.bau(V.gross(S, x + 0.02, y + 0.02, z + 0.13, 1.25, 0.25 - (i % 3) * 0.25), 0, 0, 0, i); else S.Ku(0.025, 0xf6d92e, x + 0.05, y + 0.13, z + 0.1); }
    else if (was === 'erdbeere') { blaetter(S, x, y + 0.1, z, 7, 0.09, 0.07, 0x3f8f3a, i, 0.05); if (k >= 1) [0, 1, 2].forEach(function (q) { V.WAREN.erdbeere.bau(V.gross(S, x - 0.11 + q * 0.11, y + 0.02 + (q % 2) * 0.03, z + 0.14, 1.5), 0, 0, 0, q); }); else [0, 1].forEach(function (q) { S.Ku(0.02, 0xffffff, x - 0.05 + q * 0.1, y + 0.17, z + 0.06).Ku(0.008, 0xf6c92e, x - 0.05 + q * 0.1, y + 0.185, z + 0.07); }); }
    else if (was === 'tomate') { h = 0.35 + 0.55 * k; S.W(0.014, 0.014, 0.95, HOLZ_H, x, y + 0.47, z - 0.03, null, 5).W(0.012, 0.016, h, 0x5a8f3a, x, y + h / 2, z, null, 5); for (n = 0; n < 4; n++) blaetter(S, x, y + 0.14 + n * h / 4.4, z, 3, 0.09, 0.075, 0x4f9a3f, i + n * 1.3); for (n = 0; n < 4; n++) { var tw = n * 2.1 + 0.6; S.nimm(new THREE.SphereGeometry(k >= 1 ? 0.052 : 0.03, 10, 7), k >= 1 ? 0xd8322a : 0x9ccf5a, x + Math.cos(tw) * 0.1, y + 0.2 + n * h / 5, z + 0.07 + Math.abs(Math.sin(tw)) * 0.05, { sy: 0.9 }); } }
    else if (was === 'mais') { h = 0.4 + 0.8 * k; S.W(0.016, 0.026, h, 0x7ab84e, x, y + h / 2, z, null, 6); for (n = 0; n < 6; n++) { w = n * 2.5 + i; S.nimm(new THREE.SphereGeometry(0.19, 7, 5), n % 2 ? 0x5fae48 : 0x7ab84e, x + Math.cos(w) * 0.13, y + 0.12 + n * h / 7, z + Math.sin(w) * 0.13, { sy: 0.1, sz: 0.2, ry: -w, rz: 0.55 }); } if (k >= 1) [0, 1].forEach(function (q) { S.nimm(new THREE.SphereGeometry(0.04, 9, 7), 0xf6c92e, x + (q ? 0.055 : -0.05), y + 0.62 + q * 0.16, z + 0.05, { sy: 2.4, rz: q ? -0.3 : 0.3 }).nimm(new THREE.SphereGeometry(0.044, 9, 7), 0x8fce5e, x + (q ? 0.045 : -0.04), y + 0.56 + q * 0.16, z + 0.045, { sy: 1.7, rz: q ? -0.3 : 0.3 }); }); if (k > 0.6) for (n = 0; n < 4; n++) S.K(0.01, 0.16, 0.01, 0xe0c060, x + (n - 1.5) * 0.02, y + h + 0.06, z, { rz: -(n - 1.5) * 0.25 }); }
    else if (was === 'kuerbis') { blaetter(S, x, y + 0.09, z - 0.04, 6, 0.17, 0.11 * (0.5 + k / 2), 0x3f8f3a, i, 0.08); if (k >= 1) V.WAREN.kuerbis.bau(V.gross(S, x, y, z + 0.06, 1.15), 0, 0, 0, i); else if (k > 0.5) V.WAREN.kuerbis.bau(V.gross(S, x + 0.03, y, z + 0.1, 0.5), 0, 0, 0, i); }
  }
  // Alle Beete zusammen sind eine Form. Sie wird nur neu gebaut, wenn sich etwas ändert
  function zustandName() { return G().beete.map(function (q, i) { var b = beet(i); return b ? b.was + b.stufe + (b.nass ? 'n' : '') + b.weg.join('') : '-'; }).join('|') + (A && A.beet !== undefined ? 'A' + A.beet + (A.gepflanzt || []).join('') + (A.locker || '') : ''); }
  function maleBeete() {
    var name = zustandName(); if (name === malt) return; malt = name;
    if (pflanzen) { C.szene.remove(pflanzen); pflanzen.geometry.dispose(); }
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    BEETE_ORT.forEach(function (o, i) {
      var b = beet(i), inA = A && A.beet === i; S.K(B, ERDE_Y, T, b && b.nass ? NASS : ERDE, o[0], ERDE_Y / 2, o[1]);
      for (var k = 0; k < 6; k++) {
        var p = ort(i, k); if (inA && A.art === 'saeen' && !A.gepflanzt[k]) { S.nimm(new THREE.SphereGeometry(0.1, 10, 6), 0x2f1f12, p[0], ERDE_Y - 0.012, p[1], { sy: 0.2 }).R(0.11, 0.022, 0x6b4a2e, p[0], ERDE_Y + 0.004, p[1], { rx: Math.PI / 2 }); continue; }
        if (!b && !(inA && A.gepflanzt)) { S.K(0.36, 0.05, 0.1, 0x64462c, p[0], ERDE_Y + 0.005, p[1] - 0.12).K(0.36, 0.05, 0.1, 0x64462c, p[0], ERDE_Y + 0.005, p[1] + 0.12); continue; }
        if (b && b.weg.indexOf(k) >= 0) { S.nimm(new THREE.SphereGeometry(0.11, 9, 5), 0x3a2818, p[0], ERDE_Y - 0.01, p[1], { sy: 0.2 }); continue; }
        if (inA && A.los === k) continue;
        if (b) pflanze(S, b.was, b.stufe / PFLANZEN[b.was].naechte, p[0], p[1], k); else S.nimm(new THREE.SphereGeometry(0.13, 9, 5), 0x6e4e32, p[0], ERDE_Y - 0.01, p[1], { sy: 0.5 });
      }
    });
    pflanzen = S.fertig(C.szene, V.stoff()); pflanzen.userData.gastWeit = 60;
  }

  // ================= Eine Szene am Beet =================
  function anfang(i, art) {
    var o = BEETE_ORT[i]; A = { art: art, beet: i, H: V.hofAnfang(C, API, o[0] - B / 2 - 0.4, o[1] + 0.12, Math.PI / 2), B: V.Buehne(C.szene, C.kamera), text: '', textT: 0, poseT: 0, n: 0 };
    kamera(); marken.forEach(function (m) { m.visible = false; });
  }
  function kamera() {
    A.bw = window.innerWidth; A.bh = window.innerHeight; var hoch = A.bh > A.bw;
    if (A.baum !== undefined) { var Q = baeume[A.baum]; var K = V.schau(C, Q.x, hoch ? 1.9 : 2.0, Q.z, 6.2, hoch ? 0.2 : 0.05, hoch ? 4.2 : 5.6); K.dach = true; C.setzeKamera(K, true); }          // dach: Das Wohnhaus daneben behält sein Dach
    else { var o = BEETE_ORT[A.beet]; C.setzeKamera(V.schau(C, o[0] - 0.18, 0.5, o[1], 1.75, 1.85, hoch ? 2.5 : 3.1), true); }
  }
  function sag(t, sek) { A.text = t; A.textT = sek || 4; }
  function pose(p, sek) { A.pose = p; A.poseT = sek; }
  function schluss(text, art) { var s = A; if (!s) return; s.B.ende(); V.hofEnde(C, s.H); A = null; C.setzeModus('frei'); STAND.speichere(); malt = ''; if (C) maleBeete(); if (text) KERN.meldung(text, art || 'gut'); }
  function abbruch() {
    if (!A) return;
    if (A.art === 'saeen' && A.gepflanzt.some(Boolean)) pflanzeAlle();          // angefangen: Der Rest wird schnell noch hineingesetzt
    schluss('');
  }

  // ---------- 1. Pflanzen ----------
  function starteSaeen(i) { anfang(i, 'saeen'); A.gepflanzt = []; A.was = null; maleBeete(); waehleSamen(); sag('Was möchtest du pflanzen? Such dir unten eine Samentüte aus.', 9); }
  function waehleSamen() {
    var L = samen().map(function (id) { return { bild: V.WAREN[id].bild, text: V.WAREN[id].mehr, klasse: A.was === id ? 'aktiv' : '', tun: function () { if (A.gepflanzt.some(Boolean)) return; A.was = id; KERN.ton(600, 0.05, 'triangle', 0.1); waehleSamen(); var N = PFLANZEN[id].naechte; sag(V.WAREN[id].mehr + ': ' + N + '-mal gießen, dann ' + (N === 1 ? 'ist morgen Erntezeit' : 'sind sie nach ' + N + ' Nächten reif') + '. Tippe jetzt auf die Löcher!', 7); } }; });
    if (fehltSamen().length) L.push({ bild: '🔒', text: 'Mehr Samen', tun: function () { sag('Samen für ' + fehltSamen().map(function (id) { return V.WAREN[id].mehr; }).join(', ') + ' gibt es auf dem Markt am Stand „Obst und Gemüse“.', 7); } });
    L.push({ bild: '✖️', text: 'Zurück', tun: abbruch }); C.zeigeWerkzeug(L);
  }
  function saee(k) {
    if (!A.was) { sag('Such dir zuerst unten eine Samentüte aus.', 3); return; }
    if (A.gepflanzt[k]) return; if (!A.gepflanzt.some(Boolean)) C.zeigeWerkzeug(null);
    A.gepflanzt[k] = true; var p = ort(A.beet, k), o = A.B.form(function (S) { for (var q = 0; q < 4; q++) S.nimm(new THREE.SphereGeometry(0.014, 7, 5), 0xe9cf9c, (q % 2) * 0.03 - 0.015, (q >> 1) * 0.03, 0, { sy: 1.4 }); });
    pose('streuen', 0.5); A.B.dazu(o, p[0] - 0.25, 0.85, p[1]); A.B.fliege(o, p[0], ERDE_Y, p[1], 0.32, function () { A.B.weg(o); KERN.ton(190 + k * 25, 0.08, 'sine', 0.2); maleBeete(); if (++A.n === 6) { KERN.klang('gut'); A.dann = [0.5, pflanzeAlle, true]; } }, 0.12);
  }
  function pflanzeAlle() { G().beete[A.beet] = { was: A.was, stufe: 0, nass: WETTER.regnet() ? KALENDER.tag() : 0, weg: [] }; A.gepflanzt = null; erlebtGarten(); STAND.speichere(); }

  // ---------- 2. Gießen ----------
  function starteGiessen(i) { if (!A) anfang(i, 'giessen'); weiterGiessen(); }
  function weiterGiessen() {
    A.art = 'giessen'; A.gepflanzt = undefined; A.nass = [0, 0, 0, 0, 0, 0]; A.n = 0; malt = ''; maleBeete();
    A.flecken = A.nass.map(function (q, k) { var p = ort(A.beet, k), m = new THREE.Mesh(new THREE.CircleGeometry(0.25, 20), new THREE.MeshStandardMaterial({ color: NASS, roughness: 0.6, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p[0], ERDE_Y + 0.008, p[1]); A.B.g.add(m); return m; });
    A.kanne = A.B.form(function (S) { kanne(S, 0.36, -0.27, 0, 1.0); }); A.kanneZiel = [BEETE_ORT[A.beet][0], BEETE_ORT[A.beet][1]]; A.B.dazu(A.kanne, A.kanneZiel[0] - 0.6, 0.95, A.kanneZiel[1] + 0.3); A.tropfen = [];
    for (var t = 0; t < 14; t++) { var o = A.B.form(function (S) { S.nimm(new THREE.SphereGeometry(0.014, 6, 5), 0x6fc0ea, 0, 0, 0, { sy: 1.6 }); }); o.visible = false; A.B.g.add(o); A.tropfen.push({ o: o, t: 9 }); }
    C.zeigeWerkzeug([{ bild: '💧', text: 'Gießen', klasse: 'los', tun: function () { var k = A.nass ? A.nass.findIndex(function (q) { return q < 1; }) : -1; if (k >= 0) giesse(k); } }, { bild: '✖️', text: 'Zurück', tun: abbruch }]); sag('Halte den Finger aufs Beet und fahr mit der Gießkanne über alle Pflanzen.', 7);
  }
  function giesse(k) { var p = ort(A.beet, k); A.kanneZiel = [p[0], p[1]]; A.giess = 1.25; }
  function giessSchritt(dt) {
    var K = A.kanne.position, z = A.kanneZiel, k; K.x += (z[0] - K.x) * Math.min(1, dt * 12); K.z += (z[1] - K.z) * Math.min(1, dt * 12); K.y = 0.92 + Math.sin(A.B.t * 3) * 0.01;
    if (A.giess > 0) A.giess -= dt; var an = A.halten || A.giess > 0; A.kipp = (A.kipp || 0) + ((an ? 0.75 : 0) - (A.kipp || 0)) * Math.min(1, dt * 9); A.kanne.rotation.z = A.kipp;
    A.tropfen.forEach(function (Q, i) { Q.t += dt; if (Q.t > 0.42) { if (!an || A.kipp < 0.4) { Q.o.visible = false; return; } Q.t = Math.random() * 0.1; Q.x = K.x + (Math.random() - 0.5) * 0.2; Q.z = K.z + (Math.random() - 0.5) * 0.2; Q.o.visible = true; } Q.o.position.set(Q.x, Math.max(ERDE_Y, K.y - 0.04 - Q.t * 0.5 - Q.t * Q.t * 3.2), Q.z); });
    if (an && A.kipp > 0.4) {
      A.plaetscher = (A.plaetscher || 0) - dt; if (A.plaetscher <= 0) { A.plaetscher = 0.1; KERN.huf(0.035, 2600 + Math.random() * 1400); }
      for (k = 0; k < 6; k++) { var p = ort(A.beet, k), e = Math.hypot(p[0] - K.x, p[1] - K.z); if (e < 0.32 && A.nass[k] < 1) { A.nass[k] = Math.min(1, A.nass[k] + dt * 1.15 * (1.25 - e * 1.6)); if (A.nass[k] >= 1) { A.n++; KERN.ton(560 + A.n * 90, 0.12, 'triangle', 0.16); } } A.flecken[k].material.opacity = A.nass[k] * 0.9; }
      pose('giessen', 0.3);
    }
    if (A.n >= 6 && !A.fertig) { A.fertig = true; A.halten = false; A.giess = 0; C.zeigeWerkzeug(null); var b = beet(A.beet), N = PFLANZEN[b.was].naechte - b.stufe; b.nass = KALENDER.tag(); erlebtGarten(); KERN.klang('perfekt'); STAND.speichere(); var W = V.WAREN[b.was]; sag('💧 Schön nass! ' + (N <= 1 ? 'Morgen kannst du ernten: ' + W.mehr + ' ' + W.bild : 'Über Nacht wächst alles ein Stück. Noch ' + N + '-mal gießen, dann ist Erntezeit.'), 5); A.dann = [3.2, function () { schluss('💧 Das Beet ist gegossen'); }]; }
  }

  // ---------- 3. Ernten ----------
  function starteErnten(i) {
    anfang(i, 'ernten'); A.zug = [0, 0, 0, 0, 0, 0]; A.geerntet = 0; var b = beet(i), z = PFLANZEN[b.was].ziehen;
    A.korb = A.B.form(function (S) { V.korb(S, 0, 0, 0, 1.25); }); A.B.dazu(A.korb, BEETE_ORT[i][0] + B / 2 + 0.36, 0.0, BEETE_ORT[i][1] + 0.35); A.imKorb = 0;
    C.zeigeWerkzeug([{ bild: '🧺', text: z > 1 ? 'Ziehen' : 'Ernten', klasse: 'los', tun: function () { for (var k = 0; k < 6; k++) if (b.weg.indexOf(k) < 0 && A.los !== k) { ernte(k); return; } } }, { bild: '✔️', text: 'Fertig', tun: abbruch }]);
    sag(z > 1 ? 'Tippe eine Pflanze an und zieh kräftig, bis sie aus der Erde kommt!' : 'Tippe die reifen ' + V.WAREN[b.was].mehr + ' an und leg sie in den Korb.', 6);
  }
  function ernte(k) {
    var b = beet(A.beet), P = PFLANZEN[b.was], p = ort(A.beet, k); if (b.weg.indexOf(k) >= 0 || A.gespannt) return;
    if (V.platz() < P.stueck) { sag('Dein Korb ist voll! Bring ihn erst in den Keller vom Bauernhaus.', 5); KERN.klang('knapp'); return; }
    if (A.los !== k) { A.los = k; A.B.weg(A.losO); A.losO = A.B.form(function (S) { pflanze(S, b.was, 1, 0, 0, k); }); A.B.dazu(A.losO, p[0], 0, p[1]); A.losY = 0; malt = ''; maleBeete(); }
    A.zug[k]++; A.wackel = 0.35; pose('ziehen', 0.4); KERN.ton(150 + A.zug[k] * 60, 0.09, 'triangle', 0.18); A.losY = 0.05 * A.zug[k];
    if (A.zug[k] < P.ziehen) { if (A.zug[k] === 1) sag(['Zieh …', 'Hau ruck!', 'Fest ziehen!'][k % 3], 1.4); return; }
    // Plopp!
    var riese = Math.random() < RIESIG, n = Math.min(V.platz(), P.stueck * (riese ? 2 : 1)), O = A.korb.position; b.weg.push(k); A.B.weg(A.losO); A.losO = null; A.los = null; A.geerntet += V.rein(b.was, n); KERN.ton(520, 0.06, 'sine', 0.25); KERN.ton(880, 0.09, 'triangle', 0.14, 0.05); STAND.speichere(); malt = ''; maleBeete();
    if (P.ziehen > 1) kruemel(p);
    for (var q = 0; q < (riese ? 1 : n); q++) (function (q) { var o = A.B.stueck(b.was, k + q); o.scale.setScalar(riese ? 2.1 : 1.35); o.rotation.y = q * 1.3 + k; A.B.dazu(o, p[0] + (q - (n - 1) / 2) * 0.1, ERDE_Y + 0.12, p[1]); var w = A.imKorb * 2.4, r = 0.05 + (A.imKorb % 3) * 0.045, h = 0.1 + Math.min(0.26, A.imKorb * 0.014); A.imKorb++; A.B.fliege(o, O.x + Math.cos(w) * r, h, O.z + Math.sin(w) * r, 0.6, function () { KERN.ton(260, 0.06, 'triangle', 0.14); }, 0.55, q * 0.1); })(q);
    if (riese) { KERN.klang('perfekt'); sag('Wow, eine Riesen-' + V.WAREN[b.was].name + '! Die zählt doppelt.', 3.5); }
    if (b.weg.length >= 6) { C.zeigeWerkzeug(null); A.dann = [1.3, function () { G().beete[A.beet] = null; A.los = null; erlebtGarten(); STAND.tagebuch('ernte'); d.muenzen += LOHN; KERN.klang('perfekt'); var n = A.geerntet, w = b.was; schluss('🧺 ' + V.menge(w, n) + ' geerntet! +' + LOHN + ' 🪙', 'perfekt'); tipp1(); }]; }
  }
  // kleine Erdkrümel spritzen weg
  function kruemel(p) { for (var i = 0; i < 6; i++) (function (i) { var o = A.B.form(function (S) { S.nimm(new THREE.SphereGeometry(0.022, 6, 4), 0x5a3e26, 0, 0, 0); }), w = i * 1.05; A.B.dazu(o, p[0], ERDE_Y + 0.05, p[1]); A.B.fliege(o, p[0] + Math.cos(w) * 0.3, ERDE_Y, p[1] + Math.sin(w) * 0.26, 0.4, function () { A.B.weg(o); }, 0.22); })(i); }
  function tipp1() { if (d.garten.tipp) return; d.garten.tipp = true; setTimeout(function () { KERN.meldung('🧺 Bring den Korb in den Keller vom Bauernhaus: Dort kommt alles ins Vorratsregal.', 'gut'); }, 3200); }
  function erlebtGarten() { TERMINE.erlebt('garten'); }

  // ================= Äpfel pflücken =================
  // liste = [[x, z, Größe], …], netz = die Bäume (InstancedMesh aus js/baeume.js), orte = wo an der Krone Äpfel hängen
  function setzeBaeume(szene, liste, gruppe, orte) {
    var netz = gruppe.children[0], M = new THREE.Matrix4(), v = new THREE.Vector3();
    baeume = liste.map(function (a, i) {
      netz.getMatrixAt(i, M); var alle = orte.map(function (o) { v.set(o[0], o[1], o[2]).applyMatrix4(M); return [v.x, v.y, v.z]; });
      return { x: a[0], z: a[1], alle: alle, vorn: alle.map(function (p, k) { return k; }).filter(function (k) { return alle[k][2] > a[1] + 0.55; }), netz: null, malt: '' };
    });
    baeume.szene = szene; baeume.forEach(function (q, i) { maleAepfel(i); });
  }
  function maleAepfel(i) {
    var Q = baeume[i], b = baum(i), leer = !!b.tag, name = leer + '/' + b.weg.length + (A && A.baum === i ? 'A' : ''); if (Q.malt === name) return; Q.malt = name;
    if (Q.netz) { baeume.szene.remove(Q.netz); Q.netz.geometry.dispose(); Q.netz = null; }
    var S = new STUBEN.Sammler(), n = 0; S.ort(0, 0, 0);
    Q.alle.forEach(function (p, k) { var vorn = Q.vorn.indexOf(k) >= 0; if (b.weg.indexOf(k) >= 0 || (leer && vorn) || (A && A.baum === i && vorn)) return; if (leer && k % 2) return; n++; S.nimm(new THREE.IcosahedronGeometry(0.1, 1), k % 3 ? 0xd8322a : 0xe8603a, p[0], p[1], p[2]); });
    if (n) { Q.netz = S.fertig(baeume.szene, V.stoff()); Q.netz.castShadow = false; Q.netz.userData.gastWeit = 60; }
  }
  function apfelDa(i) { var b = baum(i); return !b.tag && b.weg.length < baeume[i].vorn.length; }
  function starteAepfel(i) {
    var Q = baeume[i], b = baum(i); A = { art: 'aepfel', baum: i, H: V.hofAnfang(C, API, Q.x + 1.35, Q.z + 1.75, 0), B: V.Buehne(C.szene, C.kamera), text: '', textT: 0, poseT: 0, geerntet: 0, aepfel: [], x: Q.x + 1.35, xZiel: Q.x + 1.35, phase: 0, imKorb: 0 };
    kamera(); marken.forEach(function (m) { m.visible = false; }); maleAepfel(i);
    Q.vorn.forEach(function (k) { if (b.weg.indexOf(k) >= 0) return; var p = Q.alle[k], o = A.B.stueck('apfel', k); o.scale.setScalar(1.65); A.B.dazu(o, p[0], p[1] - 0.1, p[2] + 0.06); A.aepfel.push({ k: k, o: o, x: p[0], y: p[1], z: p[2] + 0.06, lage: 'baum' }); });
    A.korb = A.B.form(function (S) { V.korb(S, 0, 0, 0, 1.45); }); A.B.g.add(A.korb); korbHin();
    // eine umgedrehte Kiste, auf der man steht, um besser heranzukommen – und eine Leiter am Stamm
    var L = A.B.form(function (S) { [-0.2, 0.2].forEach(function (v) { S.K(0.05, 2.5, 0.05, 0xb5894f, v, 1.22, 0, { rx: -0.2 }); }); for (var s = 0; s < 7; s++) S.K(0.42, 0.045, 0.05, 0xc79a5e, 0, 0.25 + s * 0.32, 0.2 - s * 0.063, { rx: -0.2 }); }); A.B.dazu(L, Q.x - 0.35, 0, Q.z + 0.75);
    werkzeugBaum(); sag('Tippe die roten Äpfel unten im Baum an. Für die oberen schüttelst du den Baum und fängst sie mit dem Korb!', 8);
  }
  function werkzeugBaum() { var oben = A.aepfel.some(function (q) { return q.lage === 'baum'; }); C.zeigeWerkzeug((oben ? [{ bild: '🌳', text: 'Schütteln', klasse: 'los', tun: schuettle }] : []).concat([{ bild: '✔️', text: 'Fertig', klasse: oben ? '' : 'los', tun: apfelEnde }])); }
  function korbHin() { A.korb.position.set(A.x, 0.74, baeume[A.baum].z + 2.12); }
  function pfluecke(q) {
    if (!V.platz()) { sag('Dein Korb ist voll! Bring ihn erst in den Keller.', 4); return; }
    if (q.y > REICHWEITE) { sag('Der hängt zu hoch! Schüttle den Baum und fang ihn auf.', 3); KERN.ton(240, 0.08, 'sine', 0.1); A.B.fliege(q.o, q.x, q.y - 0.1, q.z, 0.3, null, -0.06); return; }
    q.lage = 'flug'; pose('hoch', 0.5); KERN.ton(500, 0.06, 'triangle', 0.16); A.B.fliege(q.o, A.x, 0.9, baeume[A.baum].z + 2.1, 0.55, function () { imKorb(q); }, 0.25);
  }
  function imKorb(q) { q.lage = 'korb'; q.rest = [Math.cos(A.imKorb * 2.4) * (0.06 + (A.imKorb % 3) * 0.06), 0.1 + Math.min(0.2, A.imKorb * 0.02), Math.sin(A.imKorb * 2.4) * (0.06 + (A.imKorb % 3) * 0.06)]; q.o.scale.setScalar(1.5); A.imKorb++; A.geerntet += V.rein('apfel', 1); baum(A.baum).weg.push(q.k); KERN.ton(620 + Math.min(12, A.imKorb) * 40, 0.08, 'triangle', 0.16); STAND.speichere(); if (!A.aepfel.some(function (w) { return w.lage !== 'korb'; })) A.dann = [1.1, apfelEnde]; else werkzeugBaum(); }
  function schuettle() {
    if (A.ruettel > 0) return; A.ruettel = 0.7; A.imLaub = 0; KERN.huf(0.12, 900); KERN.huf(0.1, 1500); pose('hoch', 0.4);
    var l = A.aepfel.filter(function (q) { return q.lage === 'baum'; }).sort(function (a, b) { return b.y - a.y; }).slice(0, 3); l.forEach(function (q, i) { q.lage = 'faellt'; q.warte = 0.35 + i * 0.75 + Math.random() * 0.25; q.v = 0; }); if (l.length) sag('Achtung, da kommen sie! Schieb den Korb mit dem Finger darunter.', 3); werkzeugBaum();
  }
  function apfelSchritt(dt) {
    var Q = baeume[A.baum], vor = Q.z + 2.12, alt = A.x; A.xZiel = Math.max(Q.x - 2.5, Math.min(Q.x + 2.5, A.xZiel)); A.x += Math.max(-4.5 * dt, Math.min(4.5 * dt, (A.xZiel - A.x) * Math.min(1, dt * 12))); korbHin();
    var S = C.S, v = Math.abs(A.x - alt) / Math.max(dt, 0.001); S.x = A.x; S.z = Q.z + 1.78; S.kurs = 0; A.phase += v * dt * 5; S.figur.gehe(A.phase, Math.min(0.6, v / 3)); if (A.ruettel > 0) A.ruettel -= dt;
    A.aepfel.forEach(function (q) {
      if (q.lage === 'korb') q.o.position.set(A.korb.position.x + q.rest[0], A.korb.position.y + q.rest[1], A.korb.position.z + q.rest[2]);
      else if (q.lage === 'baum') { q.o.rotation.z = Math.sin(A.B.t * 2 + q.k) * 0.06 + (A.ruettel > 0 ? Math.sin(A.B.t * 40) * 0.3 : 0); }
      else if (q.lage === 'faellt') {
        if (q.warte > 0) { q.warte -= dt; q.o.rotation.z = Math.sin(A.B.t * 45) * 0.35; return; }
        q.v += dt * 4.2; var p = q.o.position; p.y -= q.v * dt; p.z += (vor - p.z) * Math.min(1, dt * 3.5); q.o.rotation.x += dt * 5;
        if (p.y < 1.0 && p.y > 0.72 && Math.abs(p.x - A.x) < 0.42 && V.platz()) { KERN.klang('gut'); imKorb(q); if (Math.random() < 0.4) sag(['Gefangen!', 'Super!', 'Und noch einer!'][q.k % 3], 1.2); }
        else if (p.y < 0.1) { p.y = 0.03; q.lage = 'gras'; q.o.rotation.x = 1.1; KERN.ton(120, 0.09, 'sine', 0.25); sag('Plumps! Tippe ihn an, dann hebst du ihn auf.', 2.5); }
      }
    });
  }
  function apfelEnde() { if (!A) return; var n = A.geerntet, i = A.baum, b = baum(i); if (b.weg.length >= baeume[i].vorn.length) { b.tag = KALENDER.tag(); } if (n) { TERMINE.erlebt('aepfel'); STAND.tagebuch('ernte'); } var fertig = b.tag === KALENDER.tag(); if (fertig) { d.muenzen += LOHN; KERN.klang('perfekt'); } schluss(n ? '🍎 ' + V.menge('apfel', n) + ' gepflückt!' + (fertig ? ' +' + LOHN + ' 🪙' : '') : '', 'perfekt'); maleAepfel(i); if (n) tipp1(); }

  // ================= Finger =================
  function pflanzeUnter(e) { return A.B.naechstes(e, [0, 1, 2, 3, 4, 5].map(function (k) { var p = ort(A.beet, k); return [p[0], ERDE_Y + 0.1, p[1], k]; }), Math.max(70, window.innerHeight * 0.12)); }
  function tipp(e) {
    if (!A || A.dann) return;
    if (A.art === 'saeen') { var k = pflanzeUnter(e); if (k !== null) saee(k); }
    else if (A.art === 'ernten') { k = pflanzeUnter(e); if (k !== null) ernte(k); }
    else if (A.art === 'giessen') { k = pflanzeUnter(e); if (k !== null && !A.fertig) giesse(k); }
    else { var q = A.B.naechstes(e, A.aepfel.filter(function (w) { return w.lage === 'baum' || w.lage === 'gras'; }).map(function (w) { var p = w.o.position; return [p.x, p.y + 0.1, p.z, w]; })); if (!q) { A.schieb(e); return; } if (q.lage === 'gras') { q.y = 0; } pfluecke(q); }
  }
  function zeiger(typ, e) {
    if (!A) return;
    if (A.art === 'aepfel') { A.schieb = A.schieb || function (e) { var p = A.B.trifft(e, 0, 0, 1, baeume[A.baum].z + 2.12); if (p) A.xZiel = p[0]; }; if (typ === 'zug') A.schieb(e); return; }
    if (A.art === 'giessen' && !A.fertig) { if (typ === 'ende') { A.halten = false; return; } var p = A.B.trifft(e, 0, 1, 0, ERDE_Y); if (p && (typ === 'start' || A.halten)) { var o = BEETE_ORT[A.beet]; A.halten = true; A.kanneZiel = [Math.max(o[0] - B / 2, Math.min(o[0] + B / 2, p[0])), Math.max(o[1] - T / 2, Math.min(o[1] + T / 2, p[2]))]; } return; }
    // beim Säen und Pflücken kann man auch über die Pflanzen wischen
    if (typ === 'zug' && !A.dann && (A.art === 'saeen' && A.was || A.art === 'ernten' && PFLANZEN[beet(A.beet).was].ziehen === 1)) { var k = A.B.naechstes(e, [0, 1, 2, 3, 4, 5].map(function (q) { var p = ort(A.beet, q); return [p[0], ERDE_Y + 0.1, p[1], q]; }), 44); if (k !== null && k !== A.letzte) { A.letzte = k; A.art === 'saeen' ? saee(k) : ernte(k); } }
  }
  function hinweis() { return A && A.textT > 0 ? A.text : ''; }

  // ================= Jedes Bild =================
  var POSEN = {
    streuen: { armR: [-1.45, 0, -0.1], ellR: [-0.2, 0, 0], armL: [-0.5, 0, 0.1], ellL: [-0.6, 0, 0], rumpf: [0.6, 0, 0], kopf: [-0.1, 0, 0], beinL: [-0.4, 0, 0], beinR: [-0.4, 0, 0], knieL: [0.8, 0, 0], knieR: [0.8, 0, 0], hoch: 0.74 },
    giessen: { armR: [-1.35, 0, -0.1], armL: [-1.2, 0, 0.1], ellR: [-0.35, 0, 0], ellL: [-0.45, 0, 0], rumpf: [0.25, 0, 0], hoch: 0.8 },
    ziehen: { armR: [-1.15, 0, -0.05], armL: [-1.15, 0, 0.05], ellR: [-0.3, 0, 0], ellL: [-0.3, 0, 0], rumpf: [0.75, 0, 0], kopf: [-0.15, 0, 0], beinL: [-0.55, 0, 0], beinR: [-0.55, 0, 0], knieL: [1.1, 0, 0], knieR: [1.1, 0, 0], hoch: 0.69 },
    beugen: { armR: [-0.7, 0, -0.1], armL: [-0.7, 0, 0.1], ellR: [-0.5, 0, 0], ellL: [-0.5, 0, 0], rumpf: [0.5, 0, 0], kopf: [-0.1, 0, 0], beinL: [-0.35, 0, 0], beinR: [-0.35, 0, 0], knieL: [0.7, 0, 0], knieR: [0.7, 0, 0], hoch: 0.75 },
    korb: { armR: [-0.72, 0, -0.12], armL: [-0.72, 0, 0.12], ellR: [-0.85, 0, 0], ellL: [-0.85, 0, 0], rumpf: [-0.02, 0, 0], kopf: [-0.12, 0, 0], hoch: 0.8 },
    hoch: { armR: [-2.6, 0, -0.1], armL: [-0.72, 0, 0.12], ellR: [-0.2, 0, 0], ellL: [-0.85, 0, 0], kopf: [-0.35, 0, 0], hoch: 0.8 }
  };
  var regenT = 0;
  function schritt(dt) {
    if (!C) return;
    if (WETTER.regnet()) { regenT += dt; if (regenT > 5) { regenT = 0; G().beete.forEach(function (q, i) { var b = beet(i); if (durst(b) && !(A && A.beet === i)) b.nass = KALENDER.tag(); }); } }
    var S = C.S, nahG = Math.hypot(S.x - 57, S.z + 21) < 22, nahB = Math.hypot(S.x - 16, S.z + 17) < 24;
    if (nahG || A) maleBeete(); if (nahB && baeume.length) baeume.forEach(function (q, i) { maleAepfel(i); });
    if (!A) { zeigeMarken(S, nahG, nahB); return; }
    d.stunde = Math.min(d.stunde, A.H.stunde + 0.02); A.B.schritt(dt); if (!A) return; A.textT -= dt; A.poseT -= dt; if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) kamera();
    S.figur.setzePose(POSEN[A.poseT > 0 ? A.pose : A.art === 'aepfel' ? 'korb' : 'beugen']);
    if (A.art === 'giessen') giessSchritt(dt); else if (A.art === 'aepfel') apfelSchritt(dt); else if (A.losO) { A.wackel = Math.max(0, A.wackel - dt); A.losO.position.y += (A.losY - A.losO.position.y) * Math.min(1, dt * 14); A.losO.rotation.z = Math.sin(A.B.t * 38) * A.wackel * 0.5; }
    if (A && A.dann) { A.dann[0] -= dt; if (A.dann[0] <= 0) { var D = A.dann; A.dann = null; D[1](); if (D[2] && A) { if (beet(A.beet).nass) schluss('🌱 Gepflanzt! Der Regen gießt gerade für dich.'); else weiterGiessen(); } } }
  }
  function zeigeMarken(S, nahG, nahB) {
    var K = C.kamera(), t = performance.now() / 600; marken.forEach(function (m, i) {
      var zeichen = null, x, z, y;
      if (i < 6) { if (nahG && Math.hypot(S.x - 57, S.z + 21) < 14) { var b = beet(i); zeichen = !b ? '🌱' : reif(b) ? '🧺' : durst(b) ? '💧' : null; x = BEETE_ORT[i][0]; z = BEETE_ORT[i][1]; y = b && (b.was === 'mais' || b.was === 'tomate') ? 1.75 : 0.95; } }
      else if (nahB && baeume[i - 6]) { var Q = baeume[i - 6]; if (Math.hypot(S.x - Q.x, S.z - Q.z) < 9 && apfelDa(i - 6)) { zeichen = '🍎'; x = Q.x; z = Q.z + 1.9; y = 1.5; } }
      m.visible = !!zeichen; if (!zeichen) return; m.material = markenT[zeichen]; m.position.set(x, y + Math.sin(t + i) * 0.05, z); m.quaternion.copy(K.quaternion);
    });
  }

  // ---------- Knöpfe (aus js/hof.js) ----------
  function aktionen(vor, S, P) {
    if (S.reitet || P || S.traegt) return;
    BEETE_ORT.forEach(function (o, i) {
      if (Math.abs(S.x - o[0]) > 2.2 || Math.abs(S.z - o[1]) > 2.2) return; var b = beet(i), W = b && V.WAREN[b.was];
      if (!b) vor(o[0], o[1], 1.75, '🌱 Dieses Beet bepflanzen', function () { starteSaeen(i); });
      else if (reif(b)) vor(o[0], o[1], 1.75, '🧺 ' + W.mehr + ' ernten', function () { starteErnten(i); });
      else if (durst(b)) vor(o[0], o[1], 1.75, '💧 ' + W.mehr + ' gießen', function () { starteGiessen(i); });
      else vor(o[0], o[1], 1.75, null, null, W.bild + ' ' + W.mehr + ': Das Beet ist gegossen und wächst über Nacht' + (PFLANZEN[b.was].naechte - b.stufe > 1 ? '. Noch ' + (PFLANZEN[b.was].naechte - b.stufe) + ' Nächte.' : '. Morgen ist Erntezeit!'));
    });
    baeume.forEach(function (Q, i) { if (apfelDa(i)) vor(Q.x, Q.z, 2.5, '🍎 Äpfel pflücken', function () { starteAepfel(i); }); });
  }

  // ---------- Kalender ----------
  TERMINE.neu({ id: 'garten', bild: '🌱', name: 'Im Garten arbeiten', text: 'Pflanzen, gießen und ernten', frei: true, uhr: 7, bis: 20, um: 9, ort: 'Gemüsegarten neben dem Bauernhaus', hof: [55.8, -16.6],
    weg: 'Der Garten mit dem weißen Zaun liegt rechts neben dem Bauernhaus.', start: 'Geh durch das Törchen und stell dich vor ein Beet. Ein Tropfen heißt „hat Durst“, ein Korb heißt „reif“.' });
  TERMINE.neu({ id: 'aepfel', bild: '🍎', name: 'Äpfel pflücken', text: 'Äpfel pflücken am Wohnhaus', frei: true, uhr: 7, bis: 20, um: 11, ort: 'Apfelbäume am Wohnhaus', hof: [22.6, -11.4],
    weg: 'Die drei Apfelbäume stehen rund um dein Wohnhaus, links von der Zufahrt.', start: 'Stell dich unter einen Baum mit roten Äpfeln und drücke „🍎 Äpfel pflücken“.', geht: function (tag) { return tag !== KALENDER.tag() || !baeume.length || baeume.some(function (q, i) { return apfelDa(i); }) ? {} : null; } });
  KALENDERSEITEN.laufend(function () {
    if (!d.garten) return null;
    var L = []; G().beete.forEach(function (q, i) { var b = beet(i); if (!b) return; var W = V.WAREN[b.was], N = PFLANZEN[b.was].naechte - b.stufe; L.push({ text: W.bild + ' ' + W.mehr + (reif(b) ? ': reif, ab in den Korb!' : durst(b) ? ': gießen' : ': wächst über Nacht'), stand: reif(b) || durst(b) ? 'jetzt' : 'kommt', wann: reif(b) ? 'jetzt' : N <= 1 ? 'morgen reif' : 'in ' + N + ' Tagen reif' }); });
    return L.length ? { bild: '🌱', name: 'Im Gemüsegarten', schritte: L } : null;
  });

  var API = { baue: baue, setzeBaeume: setzeBaeume, schritt: schritt, aktionen: aktionen, tipp: tipp, zeiger: zeiger, hinweis: hinweis, abbruch: function () { if (A && A.art === 'aepfel') apfelEnde(); else abbruch(); }, offen: function () { return !!A; }, PFLANZEN: PFLANZEN, fehltSamen: fehltSamen,
    test: { stand: function () { return A; }, garten: G, beet: beet, saeen: starteSaeen, saee: saee, giessen: starteGiessen, giesse: giesse, ernten: starteErnten, ernte: ernte, aepfel: starteAepfel, pfluecke: pfluecke, schuettle: schuettle, baeume: function () { return baeume; }, ort: ort } };
  return API;
})();
