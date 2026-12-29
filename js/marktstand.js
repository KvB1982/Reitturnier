// ============================================================
//  MARKTSTAND  -  einkaufen direkt am Stand (seit 29.12.2026)
//  Kristian: „In der Stadt beim Einkaufen den Stand darstellen und die Auslage im Stand,
//  dann kann man sich Sachen auswählen, nehmen und kaufen. Zu Hause dann auspacken und in Regale packen.“
//
//  baue() stellt die Stände auf die Marktplätze (gerufen aus js/dorfleben.js). starte(St) ist das Einkaufen:
//  Man steht vor der Auslage, tippt an, was man haben möchte, und es fliegt in den Einkaufskorb. Ein Tipp auf den Korb
//  legt das Letzte zurück. Beim Bezahlen legt man Münzen auf das Zahlbrett (1, 2 und 5) – zu viel gibt es zurück.
//  Gemüse, Brot, Käse … kommen in den Vorratskorb (js/vorrat.js) und zu Hause ins Regal, anderes wirkt gleich (WAS).
//
//  EINE NEUE WARE ist ein Eintrag in AUSLAGE: vorrat = Name aus VORRAT.WAREN, oder was = eine Wirkung aus WAS mit eigener Form.
// ============================================================
var MARKTSTAND = (function () {
  'use strict';
  var V = VORRAT, ctx = null, A = null;

  // ---------- Was wo liegt ----------
  var AUSLAGE = {
    baecker: [
      { vorrat: 'brot', preis: 3 }, { id: 'brezel', was: 'essen', bild: '🥨', name: 'Brezel', preis: 2, form: 'brezel' }, { id: 'schnecke', was: 'essen', bild: '🌀', name: 'Zimtschnecke', preis: 2, form: 'schnecke' }, { id: 'kuchen', was: 'kuchen', bild: '🍰', name: 'Streuselkuchen für den Hof', preis: 8, form: 'kuchen' }],
    gemuese: [
      { vorrat: 'moehre', preis: 1 }, { vorrat: 'kartoffel', preis: 1 }, { vorrat: 'zwiebel', preis: 1 }, { vorrat: 'birne', preis: 1 }, { vorrat: 'eier', preis: 1 }, { vorrat: 'kaese', preis: 3 },
      { id: 'samen', was: 'samen', bild: '🌱', name: 'Samentüte', preis: 3, form: 'samen' }, { id: 'korb', was: 'futter', bild: '🧺', name: 'Futterkorb für alle Pferde', preis: 10, form: 'korb' }],
    blumen: [
      { id: 'rosen', was: 'strauss', bild: '🌹', name: 'Rosenstrauß', preis: 5, form: 'rosen' }, { id: 'sonne', was: 'strauss', bild: '🌻', name: 'Sonnenblumen', preis: 5, form: 'sonne' }, { id: 'tulpen', was: 'strauss', bild: '🌷', name: 'Tulpen', preis: 5, form: 'tulpen' }, { id: 'wiese', was: 'strauss', bild: '💐', name: 'Wiesenstrauß', preis: 5, form: 'wiese' }],
    imker: [
      { vorrat: 'honig', preis: 4 }, { id: 'honigbrot', was: 'essen', bild: '🍞', name: 'Honigbrot', preis: 2, form: 'honigbrot' }, { id: 'leckerli', was: 'leckerli', bild: '🍬', name: 'Honig-Leckerli fürs Pferd', preis: 6, form: 'leckerli' }],
    sattler: null          // die Sattlerei zeigt alle Farben, die es nur hier gibt (LADEN in js/config.js, ort: 'sattlerei')
  };
  function bildVon(w) { return w.vorrat ? V.WAREN[w.vorrat].bild : w.bild; }
  function auslage(art) {
    if (art !== 'sattler') return AUSLAGE[art];
    return LADEN.filter(function (w) { return w.ort === 'sattlerei'; }).slice(0, 8).map(function (w) { return { id: w.id, was: 'laden', bild: '🧵', name: w.name, preis: w.preis, form: 'tuch', farbe: new THREE.Color(w.farbe).getHex(), laden: w }; });
  }
  var TH = 0.95, HOLZ = 0x9a6b3f, HOLZ_D = 0x6b4426, HOLZ_H = 0xc9a26a;
  // Platz Nummer n von allen: Bei wenigen Waren bekommt jede eine ganze Spalte (vorn und hinten), sonst zwei Reihen
  function plaetze(l) {
    var sp = l.length > 4 ? Math.ceil(l.length / 2) : l.length, b = 2.72 / sp, P = [];
    l.forEach(function (w, i) { var s = i % sp, r = l.length > 4 ? Math.floor(i / sp) : 0; P.push({ w: w, x: (s - (sp - 1) / 2) * b, b: b - 0.06, reihen: l.length > 4 ? [r] : [0, 1], z: r ? -0.24 : 0.24, y: r ? TH + 0.27 : TH + 0.06 }); });
    return P;
  }

  // ================= Die Formen, die nicht im Vorrat stehen (Mitte am Boden, etwa echte Größe) =================
  function blume(S, x, y, z, r, f, m, n) { for (var i = 0; i < n; i++) { var w = i * 6.283 / n; S.nimm(new THREE.SphereGeometry(r * 0.5, 7, 5), f, x + Math.cos(w) * r * 0.62, y, z + Math.sin(w) * r * 0.62, { sy: 0.45 }); } S.nimm(new THREE.SphereGeometry(r * 0.42, 8, 6), m, x, y + r * 0.12, z, { sy: 0.6 }); }
  function form(S, w, x, y, z, i) {
    var k, a, f = w.form;
    if (f === 'brezel') S.R(0.05, 0.016, 0xa8622a, x - 0.036, y + 0.018, z, { rx: Math.PI / 2 }).R(0.05, 0.016, 0xb06a2e, x + 0.036, y + 0.018, z, { rx: Math.PI / 2 }).K(0.05, 0.026, 0.03, 0xfff3d6, x, y + 0.03, z + 0.03).K(0.005, 0.005, 0.005, 0xffffff, x - 0.05, y + 0.036, z + 0.02).K(0.005, 0.005, 0.005, 0xffffff, x + 0.06, y + 0.036, z - 0.02);
    else if (f === 'schnecke') S.W(0.07, 0.076, 0.045, 0xc98a4a, x, y + 0.024, z, null, 16).R(0.05, 0.009, 0xfffaf0, x, y + 0.05, z, { rx: Math.PI / 2 }).R(0.026, 0.009, 0xfffaf0, x + 0.004, y + 0.05, z, { rx: Math.PI / 2 });
    else if (f === 'kuchen') { S.K(0.34, 0.02, 0.26, 0x9aa4ac, x, y + 0.01, z).K(0.31, 0.045, 0.23, 0xe2ae5e, x, y + 0.04, z).K(0.31, 0.012, 0.232, 0xc0392b, x, y + 0.05, z); for (k = 0; k < 24; k++) S.nimm(new THREE.SphereGeometry(0.017, 6, 4), k % 3 ? 0xf0cf8a : 0xe0b468, x - 0.135 + (k % 6) * 0.054, y + 0.068, z - 0.09 + Math.floor(k / 6) * 0.06); }
    else if (f === 'samen') { var id = GARTEN.fehltSamen()[0], q = { erdbeere: 0xd8262c, tomate: 0xe85030, mais: 0xf6c92e, kuerbis: 0xe9822a }[id] || 0x8fce5e; S.K(0.11, 0.16, 0.018, 0xfff6dc, x, y + 0.082, z, { rx: -0.2 }).K(0.112, 0.045, 0.02, 0x4f9a3f, x, y + 0.14, z - 0.012, { rx: -0.2 }); S.nimm(new THREE.SphereGeometry(0.032, 10, 8), q, x, y + 0.075, z + 0.012, { sz: 0.3 }); }
    else if (f === 'korb') { V.korb(S, x, y, z, 0.85); for (k = 0; k < 7; k++) V.WAREN[k % 2 ? 'apfel' : 'moehre'].bau(S, x + Math.cos(k * 2.4) * 0.07, y + 0.09 + (k > 4 ? 0.05 : 0), z + Math.sin(k * 2.4) * 0.07, k); }
    else if (f === 'honigbrot') S.K(0.13, 0.026, 0.1, 0xb5733a, x, y + 0.014, z).K(0.118, 0.01, 0.088, 0xf5dfae, x, y + 0.029, z).nimm(new THREE.SphereGeometry(0.045, 10, 6), 0xf0a81e, x, y + 0.034, z, { sy: 0.16, sz: 0.8 });
    else if (f === 'leckerli') { S.W(0.055, 0.05, 0.1, 0xd9b98a, x, y + 0.05, z, null, 12).W(0.057, 0.055, 0.02, 0xc0392b, x, y + 0.09, z, null, 12); for (k = 0; k < 6; k++) S.nimm(new THREE.SphereGeometry(0.02, 7, 5), k % 2 ? 0xc98a3c : 0xe0a84e, x + Math.cos(k * 1.05) * 0.028, y + 0.108, z + Math.sin(k * 1.05) * 0.028); }
    else if (f === 'tuch') S.K(0.24, 0.032, 0.2, w.farbe, x, y + 0.017, z).K(0.236, 0.03, 0.196, w.farbe, x, y + 0.05, z).K(0.242, 0.006, 0.202, 0xfffaf0, x, y + 0.034, z).K(0.05, 0.07, 0.205, 0xf1d28a, x + 0.03, y + 0.034, z);
    else {        // Blumensträuße: Stiele, Papier und Blüten
      S.W(0.012, 0.03, 0.12, 0x5a8f3a, x, y + 0.06, z, null, 7).nimm(new THREE.CylinderGeometry(0.085, 0.025, 0.15, 12, 1, true), f === 'rosen' ? 0xfff6f0 : f === 'tulpen' ? 0xf7d9e6 : 0xf3e6c4, x, y + 0.14, z);
      for (k = 0; k < 7; k++) {
        a = k * 1.047; var bx = x + (k ? Math.cos(a) * 0.055 : 0), bz = z + (k ? Math.sin(a) * 0.055 : 0), by = y + (k ? 0.225 : 0.255);
        if (f === 'rosen') S.nimm(new THREE.SphereGeometry(0.03, 9, 7), k % 2 ? 0xc81e34 : 0xe03a4a, bx, by, bz).R(0.017, 0.006, 0x9a1428, bx, by + 0.021, bz, { rx: Math.PI / 2 });
        else if (f === 'sonne') { if (k < 5) blume(S, x + (k ? Math.cos(k * 1.571) * 0.062 : 0), by, z + (k ? Math.sin(k * 1.571) * 0.062 : 0), 0.045, 0xf9c21e, 0x5a3418, 8); }
        else if (f === 'tulpen') S.nimm(new THREE.SphereGeometry(0.025, 9, 7), [0xf0629a, 0xf6c92e, 0xe8413c, 0xffffff][k % 4], bx, by, bz, { sy: 1.5 });
        else blume(S, bx, by, bz, 0.03, [0xffffff, 0x9a6fe0, 0xf47fb0, 0x5a86e8, 0xffcf33][(k + i) % 5], k % 5 === 4 ? 0x8a5a20 : 0xf6c92e, 5);
      }
      if (f !== 'sonne') for (k = 0; k < 5; k++) S.nimm(new THREE.SphereGeometry(0.03, 6, 4), 0x5fa044, x + Math.cos(k * 1.257 + 0.5) * 0.085, y + 0.2, z + Math.sin(k * 1.257 + 0.5) * 0.085, { sy: 0.4 });
    }
  }
  function ware(S, w, x, y, z, m, i, dreh) { var G = V.gross(S, x, y, z, m, dreh); if (w.vorrat) V.WAREN[w.vorrat].bau(G, 0, 0, 0, i); else form(G, w, 0, 0, 0, i); }
  // Eine Kiste voll Ware: Mitte x, z, Boden y, b breit, t tief, hinten höher
  function voll(S, w, x, y, z, b, t) {
    if (w.vorrat) { V.packe(S, w.vorrat, w.vorrat === 'honig' ? 10 : 26, x, y, z, b - 0.04, t - 0.03, w.vorrat === 'honig' || w.vorrat === 'brot' || w.vorrat === 'kaese' ? 0.13 : 0.16, { kaese: 1, brot: 0.85, honig: 1.05 }[w.vorrat] || 1.25, 0.1); return; }
    var B = { brezel: 0.16, schnecke: 0.16, kuchen: 0.36, samen: 0.14, korb: 0.42, honigbrot: 0.15, leckerli: 0.14, tuch: 0.26 }[w.form] || 0.2, D = { samen: 0.12, kuchen: 0.28, tuch: 0.24, korb: 0.4 }[w.form] || 0.15, m = 1.15, nb = Math.max(1, Math.floor(b / B / m)), nt = Math.max(1, Math.floor(t / D / m)), i = 0;
    for (var r = 0; r < nt; r++) for (var s = 0; s < nb; s++, i++) for (var e = 0; e < (w.form === 'tuch' ? 2 : 1); e++) ware(S, w, x + (nb > 1 ? (s - (nb - 1) / 2) * b / nb : 0), y + 0.1 * (0.5 - (nt > 1 ? (nt - 1) / 2 - r : 0) / nt) + e * 0.075, z + (nt > 1 ? ((nt - 1) / 2 - r) * t / nt : 0), m, i, (i % 3 - 1) * 0.12);
  }

  // ================= Der Stand (gebaut in Stand-Metern: x nach rechts, z zum Kunden) =================
  function stand(S, St) {
    var F = St.def, n, l = plaetze(auslage(St.art)), i;
    // Tisch mit Bretterfront und Stoffbahn, Pfosten, Streben
    S.K(2.96, 0.07, 1.12, HOLZ_H, 0, TH - 0.035, 0); for (n = 0; n < 9; n++) S.K(0.305, 0.8, 0.035, n % 2 ? 0xa9763f : 0x9a6b3f, -1.26 + n * 0.315, 0.47, 0.5); S.K(2.9, 0.07, 0.05, HOLZ_D, 0, 0.12, 0.52).K(2.9, 0.07, 0.05, HOLZ_D, 0, 0.8, 0.52).K(0.05, 0.85, 1.0, HOLZ, -1.44, 0.45, 0).K(0.05, 0.85, 1.0, HOLZ, 1.44, 0.45, 0);
    for (n = 0; n < 12; n++) { S.K(0.246, 0.2, 0.02, F.dach[n % 2], -1.355 + n * 0.2464, TH - 0.13, 0.565); S.nimm(new THREE.CylinderGeometry(0.123, 0.123, 0.02, 12, 1, false, -Math.PI / 2, Math.PI), F.dach[n % 2], -1.355 + n * 0.2464, TH - 0.23, 0.565, { rx: Math.PI / 2 }); }
    [[-1.42, 0.52], [1.42, 0.52], [-1.42, -1.25], [1.42, -1.25]].forEach(function (q) { S.K(0.09, 2.62, 0.09, HOLZ, q[0], 1.31, q[1]).K(0.13, 0.12, 0.13, HOLZ_D, q[0], 0.06, q[1]); });
    [-1.42, 1.42].forEach(function (x) { S.K(0.06, 0.06, 1.8, HOLZ_D, x, 2.5, -0.36).K(0.05, 0.5, 0.05, HOLZ_D, x, 2.28, 0.3, { rx: 0.8 }); }); S.K(2.9, 0.07, 0.07, HOLZ_D, 0, 2.52, 0.52).K(2.9, 0.07, 0.07, HOLZ_D, 0, 2.7, -1.25);
    // gewölbte Markise in Streifen mit runden Zacken vorn
    for (n = 0; n < 12; n++) {
      var x = -1.54 + n * 0.28, f = F.dach[n % 2]; S.K(0.281, 0.03, 0.85, f, x, 2.79, -1.0, { rx: 0.1 }).K(0.281, 0.03, 0.8, f, x, 2.68, -0.2, { rx: 0.2 }).K(0.281, 0.03, 0.75, f, x, 2.5, 0.53, { rx: 0.32 }).K(0.281, 0.13, 0.024, f, x, 2.32, 0.885);
      S.nimm(new THREE.CylinderGeometry(0.14, 0.14, 0.024, 12, 1, false, -Math.PI / 2, Math.PI), f, x, 2.255, 0.885, { rx: Math.PI / 2 });
    }
    // die Auslage: Kisten in zwei Stufen
    S.K(2.86, 0.2, 0.5, HOLZ, 0, TH + 0.1, -0.26);
    l.forEach(function (P) { P.reihen.forEach(function (r) { var z = r ? -0.25 : 0.27, y = TH + (r ? 0.21 : 0.01); S.K(P.b, 0.025, 0.46, 0xb5894f, P.x, y + 0.015, z).K(P.b, 0.09, 0.02, 0xc79a5e, P.x, y + 0.045, z + 0.23).K(P.b, 0.19, 0.02, 0xb5894f, P.x, y + 0.095, z - 0.23).K(0.02, 0.12, 0.46, 0xa87c48, P.x - P.b / 2, y + 0.06, z).K(0.02, 0.12, 0.46, 0xa87c48, P.x + P.b / 2, y + 0.06, z); voll(S, P.w, P.x, y + 0.03, z, P.b - 0.05, 0.42); }); });
    // drumherum: Kisten und Säcke, eine Waage, an der Seite hängt etwas Passendes
    S.K(0.62, 0.36, 0.46, 0xa9763f, 1.95, 0.18, -0.2).K(0.56, 0.03, 0.4, 0x4a3320, 1.95, 0.355, -0.2).K(0.55, 0.3, 0.42, 0xb98a55, 1.95, 0.15, -0.8); l[0].w.vorrat ? V.packe(S, l[0].w.vorrat, 12, 1.95, 0.35, -0.2, 0.54, 0.38, 0.15, 1.25, 0.04) : voll(S, l[0].w, 1.95, 0.33, -0.2, 0.52, 0.36);
    V.korb(S, -1.92, 0, 0.05, 1.5); V.korb(S, -1.9, 0, -0.65, 1.3); for (i = 0; i < 9; i++) ware(S, l[l.length > 4 ? 3 : 0].w, -1.92 + Math.cos(i * 2.4) * 0.13, 0.16 + (i > 5 ? 0.08 : 0), 0.05 + Math.sin(i * 2.4) * 0.13, 0.95, i, i);
    for (n = 0; n < 9; n++) S.nimm(new THREE.SphereGeometry(0.05, 10, 7), [0xffe3a0, 0xffc65a][n % 2], -1.36 + n * 0.34, 2.36 - Math.sin(n / 8 * Math.PI) * 0.1, 0.42);
  }
  // Drei Stände eines Dorfs sind zusammen eine Form
  function baue(szeneTeil, M, sperre) {
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    M.staende.forEach(function (St) {
      stand(V.gross(S, St.x, M.hoch, St.z, 1, St.kurs), St); St.hoch = M.hoch;
      var t = BAU.tafel(St.def.schild, 0.42, { farbe: '#3a2a1c' }); t.position.set(St.x + Math.sin(St.kurs) * 0.86, M.hoch + 2.92, St.z + Math.cos(St.kurs) * 0.86); t.rotation.y = St.kurs; t.material.side = THREE.FrontSide; szeneTeil.add(t);
      sperre(St.x, St.z, 1.25); [-1.15, 1.15].forEach(function (s) { sperre(St.x + Math.cos(St.kurs) * s, St.z - Math.sin(St.kurs) * s, 0.95); });
    });
    var m = S.fertig(szeneTeil, V.stoff()); return m;
  }

  // ================= Einkaufen =================
  function ort(x, z) { var St = A.St, c = Math.cos(St.kurs), s = Math.sin(St.kurs); return [St.x + x * c + z * s, St.z - x * s + z * c]; }
  function welt(x, y, z) { var p = ort(x, z); return [p[0], A.St.hoch + y, p[1]]; }
  function start(c) { ctx = c; }
  function starte(St, gruss) {
    if (!ctx || A) return; var I = ctx.I;
    A = { St: St, B: V.Buehne(ctx.szene, function () { return ctx.kamera; }), l: plaetze(auslage(St.art)), korb: [], phase: 'aussuchen', kam: { pos: new THREE.Vector3(), blick: new THREE.Vector3() }, woher: [I.x, I.z, I.kurs], text: '', textT: 0, poseT: 0, gesehen: {} };
    A.B.g.position.set(St.x, St.hoch, St.z); A.B.g.rotation.y = St.kurs; A.B.g.updateMatrixWorld(true);
    var p = ort(1.68, 1.0); I.x = p[0]; I.z = p[1]; I.kurs = St.kurs + Math.PI + 0.75; I.tempo = 0; ctx.halt(true); document.body.classList.add('am-tisch');
    // davor steht ein Hocker mit eurem Einkaufskorb
    A.hocker = A.B.form(function (S) { S.K(1.5, 0.05, 0.56, HOLZ_H, 0, 0.5, 0).K(1.4, 0.08, 0.46, HOLZ, 0, 0.44, 0); [[-0.62, -0.17], [0.62, -0.17], [-0.62, 0.17], [0.62, 0.17]].forEach(function (q) { S.K(0.07, 0.44, 0.07, HOLZ_D, q[0], 0.22, q[1]); }); }); A.B.dazu(A.hocker, 0, 0, 1.12);
    A.kob = A.B.form(function (S) { V.korb(S, 0, 0, 0, 1.45); }); A.B.dazu(A.kob, 0, 0.525, 1.12);
    schilder(); stelle(); knoepfe(); KERN.klang('gut'); sag((gruss ? St.def.person + ': „' + gruss + '“ ' : '') + 'Tippe an, was du mitnehmen möchtest.', 7); St.figur.setzePose('winken'); St.winkt = 1.6;
  }
  // Preisschilder in der Auslage (ein gemaltes Bild für alle acht)
  function schilder() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), t; c.width = 1024; c.height = 320; g.textBaseline = 'middle';
    A.l.forEach(function (P, i) { var x = (i % 4) * 256, y = Math.floor(i / 4) * 160, schon = P.w.laden && STAND.daten.besitz[P.w.id]; g.fillStyle = '#fffaf0'; g.strokeStyle = '#8a5a33'; g.lineWidth = 8; g.beginPath(); g.rect(x + 8, y + 8, 240, 144); g.fill(); g.stroke(); g.font = '74px sans-serif'; g.textAlign = 'left'; g.fillStyle = '#3a2a1c'; g.fillText(bildVon(P.w), x + 22, y + 84); g.textAlign = 'center'; g.font = 'bold ' + (P.w.preis > 9 ? 62 : 78) + 'px sans-serif'; g.fillStyle = schon ? '#27853f' : '#c0392b'; g.fillText(schon ? '✔' : String(P.w.preis), x + 152, y + 84); if (!schon) { g.beginPath(); g.arc(x + 214, y + 84, 20, 0, 7); g.fillStyle = '#f1b62e'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#b5821a'; g.stroke(); } });
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    A.l.forEach(function (P, i) { var geo = new THREE.PlaneGeometry(0.26, 0.1625), u = geo.attributes.uv, k; for (k = 0; k < 4; k++) u.setXY(k, ((i % 4) + (u.getX(k) ? 0.98 : 0.02)) / 4, 1 - (Math.floor(i / 4) + (u.getY(k) ? 0.01 : 0.99)) / 2); var m = new THREE.Mesh(geo, A.sm || (A.sm = new THREE.MeshBasicMaterial({ map: t }))); m.position.set(P.x, (P.reihen[0] ? TH + 0.23 : TH + 0.03), P.reihen[0] ? 0.0 : 0.53); m.rotation.x = -0.28; A.B.g.add(m); });
  }
  function stelle() {
    A.bw = window.innerWidth; A.bh = window.innerHeight; var s = A.bw / A.bh, t = Math.tan(ctx.kamera.fov * Math.PI / 360) * s * 2, breit = s < 1 ? 3.1 : 4.0, zahl = A.phase === 'zahlen';
    if (zahl) breit = s < 1 ? 1.5 : 2.3; var weit = Math.max(zahl ? 1.7 : 2.45, breit / t), z0 = zahl ? 0.9 : 0.45, p = ort(zahl ? 0 : 0.2, z0 + weit * 0.93), b = ort(zahl ? 0 : 0.2, z0);
    A.kam.pos.set(p[0], A.St.hoch + (zahl ? 0.85 : 1.0) + weit * (zahl ? 0.62 : 0.4), p[1]); A.kam.blick.set(b[0], A.St.hoch + (zahl ? 0.72 : 1.0), b[1]);
  }
  function sag(t, sek) { A.text = t; A.textT = sek || 4; }
  function summe() { return A.korb.reduce(function (n, q) { return n + q.w.preis; }, 0); }
  function name(w, n) { return w.vorrat ? V.menge(w.vorrat, n || 1) : w.was === 'samen' ? 'Samentüte: ' + V.WAREN[w.samen || GARTEN.fehltSamen()[0]].mehr : w.name; }
  function nimm(P) {
    var w = P.w, D = STAND.daten, imKorb = A.korb.filter(function (q) { return q.w.vorrat; }).length;
    if (w.vorrat && V.platz() - imKorb < 1) { sag('Dein Vorratskorb ist voll. Räum ihn erst zu Hause im Keller aus.', 4); return; }
    if (w.laden && (D.besitz[w.id] || A.korb.some(function (q) { return q.w === w; }))) { sag('„' + w.name + '“ hast du schon.', 3); return; }
    if (w.was === 'samen') { var f = GARTEN.fehltSamen().filter(function (id) { return !A.korb.some(function (q) { return q.samen === id; }); }); if (!f.length) { sag('Du hast schon alle Samen. Zu Hause kannst du damit immer wieder pflanzen!', 4); return; } var sa = f[0]; }
    if (w.was === 'kuchen' && DORF.stand().tag.kuchen === (D.tag || 1)) { sag('Heute hast du schon Kuchen mitgebracht.', 3); return; }
    if ((w.was === 'kuchen' || w.was === 'futter' || w.was === 'essen' || w.was === 'strauss' || w.was === 'leckerli') && A.korb.some(function (q) { return q.w.was === w.was; })) { sag('Davon reicht eins.', 2.5); return; }
    if (w.was === 'leckerli' && !ctx.pferd()) { sag('Das ist für dein Pferd. Komm mit einem Pferd wieder!', 4); return; }
    if (A.korb.length >= 16) { sag('Mehr passt nicht in den Korb. Bezahl erst einmal das.', 3); return; }
    if (summe() + w.preis > D.muenzen) { sag('Dafür reichen deine ' + D.muenzen + ' Münzen nicht mehr.', 3); KERN.klang('knapp'); return; }
    var i = A.korb.length, o = A.B.form(function (S) { ware(S, w, 0, 0, 0, w.form === 'kuchen' || w.form === 'korb' ? 0.9 : 1.3, i); }), a = i * 2.4, r = i ? 0.07 + (i % 3) * 0.045 : 0, q = { w: w, o: o, samen: sa };
    A.korb.push(q); A.B.dazu(o, P.x, P.y + 0.12, P.z); o.rotation.y = i * 0.9; A.poseT = 0.5; KERN.ton(420 + i * 30, 0.06, 'triangle', 0.14);
    A.B.fliege(o, Math.cos(a) * r, 0.6 + Math.min(0.3, i * 0.026), 1.12 + Math.sin(a) * r, 0.5, function () { KERN.ton(250, 0.05, 'triangle', 0.12); }, 0.42);
    sag(bildVon(w) + ' ' + (w.was === 'samen' ? 'Samentüte: ' + V.WAREN[sa].mehr : name(w)) + ' · ' + w.preis + ' 🪙', 2.6); knoepfe();
  }
  function zurueck() { var q = A.korb.pop(); if (!q) return; var P = A.l.filter(function (p) { return p.w === q.w; })[0]; KERN.ton(300, 0.07, 'triangle', 0.12); A.B.fliege(q.o, P.x, P.y + 0.1, P.z, 0.45, function () { A.B.weg(q.o); }, 0.4); sag('Zurückgelegt.', 1.5); knoepfe(); }
  function knoepfe() {
    var L = [], n = A.korb.length;
    if (A.phase === 'zahlen') L.push({ bild: '🪙', text: 'Passend geben', klasse: 'los', tun: passend }, { bild: '↩️', text: 'Noch etwas nehmen', tun: function () { if (A.gelegt) return; muenzenWeg(); A.phase = 'aussuchen'; stelle(); A.kob.visible = true; A.korb.forEach(function (q) { q.o.visible = true; }); knoepfe(); } });
    else if (A.phase === 'aussuchen') {
      if (n) L.push({ bild: '💰', text: 'Bezahlen: ' + summe() + ' 🪙', klasse: 'los', tun: zahlen }, { bild: '↩️', text: 'Zurücklegen', tun: zurueck });
      var auf = DORF.auftrag(A.St); if (auf) L.push({ bild: '📦', text: 'Botengang', tun: function () { var s = A.St; schluss(); DORF.zeigeAuftrag(s); } });
      L.push({ bild: '👋', text: 'Tschüss', tun: schluss });
    }
    WELTEN.hof.zeigeWerkzeug(L.length ? L : null);
  }

  // ---------- Bezahlen: Münzen aufs Brett legen ----------
  var muenzBild = {};
  function muenze(v) {
    if (!muenzBild[v]) { var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.fillStyle = v === 1 ? '#d99a4a' : v === 2 ? '#d4d8dc' : '#f4c53a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = v === 1 ? '#a86c26' : v === 2 ? '#9aa2aa' : '#b8871c'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.fillStyle = v === 1 ? '#7a4a14' : v === 2 ? '#4a545e' : '#7a5406'; g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), 64, 70); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; muenzBild[v] = [new THREE.MeshStandardMaterial({ color: v === 1 ? 0xb87a30 : v === 2 ? 0xaab2ba : 0xd9a52a, roughness: 0.4, metalness: 0.3 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.15 })]; }
    var r = v === 1 ? 0.075 : v === 2 ? 0.086 : 0.098, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.018, 28), [muenzBild[v][0], muenzBild[v][1], muenzBild[v][0]]), g2 = new THREE.Group(); m.rotation.y = Math.PI / 2; m.castShadow = true; g2.add(m); return g2;
  }
  function muenzenWeg() { (A.stapel || []).concat(A.brett || []).forEach(function (q) { if (q.o) { A.B.g.remove(q.o); q.o.children[0].geometry.dispose(); } }); if (A.teller) A.B.weg(A.teller); A.teller = null; A.stapel = []; A.brett = []; A.gelegt = 0; }
  function zahlen() {
    if (!A.korb.length) return; A.phase = 'zahlen'; A.kob.visible = false; A.korb.forEach(function (q) { q.o.visible = false; }); A.gelegt = 0; A.brett = []; stelle();
    A.teller = A.B.form(function (S) { S.W(0.27, 0.23, 0.03, 0x3f7a5a, 0, 0.015, 0, null, 30).nimm(new THREE.TorusGeometry(0.262, 0.012, 7, 36), 0x2f5d45, 0, 0.032, 0, { rx: Math.PI / 2 }); }); A.B.dazu(A.teller, 0, 0.525, 0.98);
    A.stapel = [1, 2, 5].map(function (v, i) { var o = muenze(v); A.B.dazu(o, -0.36 + i * 0.36, 0.56, 1.3); o.rotation.x = 0.55; return { v: v, o: o }; }); stapel(); knoepfe(); sag('Das macht ' + summe() + ' Münzen. Tippe auf die Münzen und leg sie auf den Teller!', 9);
  }
  // Nur Münzen zeigen, die man sich noch leisten kann
  function stapel() { var hat = STAND.daten.muenzen - A.gelegt; A.stapel.forEach(function (q) { q.o.visible = q.v <= hat; }); }
  function lege(v) {
    if (A.phase !== 'zahlen' || A.gelegt >= summe() || v > STAND.daten.muenzen - A.gelegt) return;
    var q = A.stapel.filter(function (s) { return s.v === v; })[0], o = muenze(v), n = A.brett.length, a = n * 2.4, r = n ? 0.06 + (n % 4) * 0.032 : 0; A.gelegt += v; A.brett.push({ v: v, o: o }); A.B.dazu(o, q.o.position.x, 0.62, q.o.position.z);
    A.B.fliege(o, Math.cos(a) * r, 0.56 + n * 0.014, 0.98 + Math.sin(a) * r, 0.32, function () { KERN.ton(1500 + v * 90, 0.09, 'triangle', 0.14); KERN.ton(2300, 0.06, 'triangle', 0.06, 0.05); }, 0.25); stapel();
    var S = summe(); if (A.gelegt < S) { sag('Du hast ' + A.gelegt + ' von ' + S + ' Münzen hingelegt.', 6); return; }
    WELTEN.hof.zeigeWerkzeug(null); var zu = A.gelegt - S; A.dann = [zu ? 1.9 : 0.9, fertig]; sag(zu ? 'Das sind ' + A.gelegt + '. Du bekommst ' + zu + (zu === 1 ? ' Münze' : ' Münzen') + ' zurück!' : 'Genau passend!', 3);
    if (zu) for (var k = 0, rest = zu; rest > 0; k++) { var w = rest >= 5 ? 5 : rest >= 2 ? 2 : 1; rest -= w; (function (w, k) { var c = muenze(w); c.rotation.x = 0.4; A.B.dazu(c, 0, TH + 0.35, -0.5); A.brett.push({ v: 0, o: c }); A.B.fliege(c, 0.3 - k * 0.2, 0.62, 1.3, 0.5, function () { KERN.ton(1700, 0.08, 'triangle', 0.12); }, 0.35, 0.7 + k * 0.15); })(w, k); }
  }
  function passend() { var S = summe(), t = 0; (function weiter() { if (!A || A.phase !== 'zahlen' || A.gelegt >= S || t++ > 40) return; var r = S - A.gelegt; lege(r >= 5 ? 5 : r >= 2 ? 2 : 1); if (A.gelegt < S) setTimeout(weiter, 130); })(); }

  // ---------- Bezahlt: Jetzt wirkt, was man gekauft hat ----------
  function fertig() {
    var St = A.St, l = A.korb, D = STAND.daten; if (!STAND.zahle(summe())) { schluss(); return; }
    var vor = {}, essen = null, strauss = false, texte = []; KERN.klang('perfekt'); TERMINE.erlebt('markt');
    l.forEach(function (q) {
      var w = q.w; if (w.vorrat) { V.rein(w.vorrat, 1); vor[w.vorrat] = (vor[w.vorrat] || 0) + 1; }
      else if (w.was === 'essen') essen = w; else if (w.was === 'strauss') strauss = true;
      else if (w.was === 'laden') { D.besitz[w.id] = true; texte.push('„' + w.name + '“ kannst du in der Box anziehen (Schmücken).'); }
      else if (w.was === 'samen') { V.stand().samen[q.samen] = true; texte.push('🌱 Jetzt kannst du im Garten ' + V.WAREN[q.samen].mehr + ' pflanzen!'); }
      else { var t = DORF.wirkung(w.was); if (t) texte.push(t); }
    });
    STAND.speichere(); schluss(true); DORF.danke(St);
    if (Object.keys(vor).length) texte.unshift('🧺 Im Korb: ' + V.aufzaehlen(vor) + '. Zu Hause kommt alles in den Keller.');
    if (essen) ctx.inDieHand({ form: essen.form, rest: 3 }); if (texte.length) ctx.tipp(texte.join(' '), 7); if (strauss) DORF.verschenke(St);
  }
  function schluss(gut) {
    if (!A) return; var I = ctx.I, p = ort(0, 1.75); A.phase = 'ende'; muenzenWeg(); if (A.sm) { A.sm.map.dispose(); } A.B.ende(); I.x = p[0]; I.z = p[1]; I.kurs = A.St.kurs + Math.PI; I.tempo = 0; ctx.ich.setzePose('steh', true); document.body.classList.remove('am-tisch'); WELTEN.hof.zeigeWerkzeug(null); ctx.halt(false); A = null;
  }

  // ================= Finger und jedes Bild =================
  function tipp(e) {
    if (!A || A.dann) return true;
    if (A.phase === 'zahlen') { var m = A.B.naechstes(e, A.stapel.filter(function (q) { return q.o.visible; }).map(function (q) { var p = q.o.position, w = welt(p.x, p.y, p.z); return [w[0], w[1], w[2], q.v]; }), Math.max(60, window.innerHeight * 0.1)); if (m) lege(m); return true; }
    var L = []; A.l.forEach(function (P) { P.reihen.forEach(function (r) { for (var k = P.b > 0.8 ? -1 : 0; k <= (P.b > 0.8 ? 1 : 0); k++) { var w = welt(P.x + k * P.b * 0.3, TH + (r ? 0.32 : 0.12), r ? -0.25 : 0.27); L.push([w[0], w[1], w[2], P]); } }); });
    var c = welt(0, 0.62, 1.15); L.push([c[0], c[1], c[2], 'korb']); var t = A.B.naechstes(e, L, Math.max(64, window.innerHeight * 0.1)); if (t === 'korb') zurueck(); else if (t) nimm(t); return true;
  }
  function schritt(dt) {
    if (!A) return; A.B.schritt(dt); if (!A) return; A.textT -= dt; A.poseT -= dt; if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) stelle();
    var I = ctx.I, f = ctx.ich; I.tempo = 0; f.gehe(0, 0); f.setzePose(A.poseT > 0 ? { armR: [-1.3, 0, -0.2], ellR: [-0.3, 0, 0], armL: [-0.3, 0, 0.1], ellL: [-0.5, 0, 0], rumpf: [0.12, 0, 0], hoch: 0.8 } : 'steh'); f.bewege(dt); f.wurzel.position.set(I.x, A.St.hoch, I.z); f.wurzel.rotation.y = I.kurs; V.zeigeKorb(f, false);
    if (A.dann) { A.dann[0] -= dt; if (A.dann[0] <= 0) { var D = A.dann[1]; A.dann = null; D(); } }
  }
  return { AUSLAGE: AUSLAGE, baue: baue, start: start, starte: starte, tipp: tipp, schritt: schritt, abbruch: function () { schluss(); }, offen: function () { return !!A; }, kamera: function () { return A ? A.kam : null; }, hinweis: function () { return A && A.textT > 0 ? A.text : A && A.phase === 'aussuchen' && A.korb.length ? 'Im Korb: ' + A.korb.length + ' für ' + summe() + ' 🪙. Du hast ' + STAND.daten.muenzen + ' 🪙.' : null; },
    nah: function (x, z) { return A && Math.hypot(x - A.kam.pos.x, z - A.kam.pos.z) < 3.4; }, test: { stand: function () { return A; }, nimm: function (i) { nimm(A.l[i]); }, zurueck: zurueck, zahlen: zahlen, lege: lege, passend: passend } };
})();
