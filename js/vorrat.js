// ============================================================
//  VORRAT  -  Gemüse, Obst und alles andere, was man ernten, kaufen und einlagern kann (seit 29.12.2026)
//  Kristian: „Gemüse und Obst pflanzen, gießen und ernten und einlagern in Regale“, „zu Hause auspacken und in Regale packen“.
//
//  Alles gehört zusammen:
//    js/garten.js      Beete im Gemüsegarten und die Apfelbäume: Was man erntet, kommt in den Korb
//    js/marktstand.js  der Stand auf dem Markt mit Auslage: Was man kauft, kommt auch in den Korb
//    js/keller.js      der Keller im Bauernhaus: Dort räumt man den Korb ins Vorratsregal
//
//  Hier stehen die Sachen selbst (WAREN: Name, Bildchen, wie groß, wie sie aussehen), der Korb, das Regal
//  und Mamas Zettel. EINE NEUE SORTE ist ein Eintrag in WAREN (das Regal hat 5 × 3 Fächer: REGAL).
//  Gemerkt wird alles in STAND.daten.vorrat.
// ============================================================
var VORRAT = (function () {
  'use strict';
  var d = STAND.daten;

  // ---------- Zum Einstellen ----------
  var KORB_VOLL = 40;           // so viele Sachen passen in den Korb
  var FACH_VOLL = 24;           // so viele in ein Fach. Was nicht mehr hineinpasst, kommt in die Marktkiste (1 Münze je Stück)
  var LOHN = { neu: 2, zettel: 6, alle: 25 };       // Münzen: neue Sorte im Regal, Mamas Zettel, alle Fächer mit etwas drin

  // ---------- Die Sachen ----------
  // b, t, h = so viel Platz braucht ein Stück (Breite, Tiefe, Höhe in Metern). bau(S, x, y, z, i) = ein Stück auf Höhe y hinlegen; i macht jedes ein bisschen anders
  function ku(S, r, f, x, y, z, o) { return S.nimm(new THREE.SphereGeometry(r, 12, 9), f, x, y, z, o); }
  function blatt(S, x, y, z, n, l, f) { for (var k = 0; k < n; k++) S.K(0.012, l, 0.03, k % 2 ? f : 0x5fae48, x + (k - (n - 1) / 2) * 0.014, y, z, { rz: (k - (n - 1) / 2) * -0.35, rx: k % 2 ? 0.2 : -0.2 }); }
  var WAREN = {
    moehre: { name: 'Möhre', mehr: 'Möhren', bild: '🥕', b: 0.3, t: 0.075, h: 0.06, bau: function (S, x, y, z, i) {
      S.nimm(new THREE.CylinderGeometry(0.034, 0.006, 0.2, 12), [0xf08a2c, 0xea7a22, 0xf59a3a][i % 3], x - 0.03, y + 0.034, z, { rz: -Math.PI / 2 });
      ku(S, 0.034, 0xe87c24, x + 0.07, y + 0.034, z, { sx: 0.5 }); for (var k = -1; k < 2; k++) S.K(0.1, 0.01, 0.016, k ? 0x4f9a3f : 0x6fb84f, x + 0.12, y + 0.04 + (k ? 0 : 0.012), z + k * 0.018, { ry: k * -0.4 });
    } },
    salat: { name: 'Salat', mehr: 'Salatköpfe', bild: '🥬', b: 0.24, t: 0.2, h: 0.16, bau: function (S, x, y, z, i) {
      ku(S, 0.075, 0xcfe89a, x, y + 0.085, z, { sy: 0.9 }); for (var k = 0; k < 7; k++) { var w = k * 0.9 + i; ku(S, 0.062, k % 2 ? 0x8fce5e : 0x74bd4a, x + Math.cos(w) * 0.052, y + 0.066, z + Math.sin(w) * 0.052, { sx: 0.95, sz: 0.95, sy: 0.85 }); }
    } },
    kartoffel: { name: 'Kartoffel', mehr: 'Kartoffeln', bild: '🥔', b: 0.13, t: 0.11, h: 0.08, bau: function (S, x, y, z, i) {
      ku(S, 0.048, [0xc99a5c, 0xb98a4e, 0xd6a96a][i % 3], x, y + 0.04, z, { sx: 1.28, sy: 0.84, ry: i * 1.1 }); ku(S, 0.006, 0x8a6236, x + 0.02, y + 0.076, z + 0.012); ku(S, 0.006, 0x8a6236, x - 0.025, y + 0.068, z + 0.02);
    } },
    gurke: { name: 'Gurke', mehr: 'Gurken', bild: '🥒', b: 0.28, t: 0.08, h: 0.07, bau: function (S, x, y, z, i) {
      ku(S, 0.036, i % 2 ? 0x3f8f3a : 0x4a9c42, x, y + 0.036, z, { sx: 3.4 }); for (var k = -2; k < 3; k++) ku(S, 0.006, 0x9ccf6a, x + k * 0.042, y + 0.071 - Math.abs(k) * 0.004, z + (k % 2) * 0.008); S.K(0.02, 0.01, 0.01, 0x6b8e3a, x + 0.125, y + 0.038, z);
    } },
    erdbeere: { name: 'Erdbeere', mehr: 'Erdbeeren', bild: '🍓', b: 0.085, t: 0.085, h: 0.065, bau: function (S, x, y, z, i) {
      S.nimm(new THREE.SphereGeometry(0.034, 12, 9), i % 3 ? 0xd8262c : 0xe5383a, x, y + 0.034, z, { sy: 1.12 }); for (var k = 0; k < 5; k++) { var w = k * 1.257 + i; S.K(0.03, 0.006, 0.012, 0x4f9a3f, x + Math.cos(w) * 0.016, y + 0.071, z + Math.sin(w) * 0.016, { ry: -w, rz: -0.2 }); }
      for (k = 0; k < 5; k++) { w = k * 1.3 + i; ku(S, 0.0035, 0xffe58a, x + Math.cos(w) * 0.032, y + 0.034 + (k % 2) * 0.012, z + Math.sin(w) * 0.032); }
    } },
    tomate: { name: 'Tomate', mehr: 'Tomaten', bild: '🍅', b: 0.125, t: 0.12, h: 0.095, bau: function (S, x, y, z, i) {
      ku(S, 0.054, i % 3 === 1 ? 0xe85030 : 0xd8322a, x, y + 0.047, z, { sy: 0.86 }); for (var k = 0; k < 5; k++) { var w = k * 1.257 + i; S.K(0.036, 0.006, 0.01, 0x4f8f3a, x + Math.cos(w) * 0.018, y + 0.094, z + Math.sin(w) * 0.018, { ry: -w, rz: -0.15 }); } S.W(0.004, 0.005, 0.02, 0x4f8f3a, x, y + 0.102, z, null, 5);
    } },
    mais: { name: 'Maiskolben', mehr: 'Maiskolben', bild: '🌽', b: 0.28, t: 0.085, h: 0.07, bau: function (S, x, y, z, i) {
      ku(S, 0.034, 0xf6c92e, x + 0.03, y + 0.036, z, { sx: 2.9 }); for (var r = 0; r < 4; r++) for (var k = 0; k < 5; k++) ku(S, 0.0095, k % 2 ? 0xffdc55 : 0xf0b91e, x + 0.0 + k * 0.024, y + 0.036 + Math.cos(r * 0.6 - 0.9) * 0.031, z + Math.sin(r * 0.6 - 0.9) * 0.031);
      [-1, 1].forEach(function (s) { ku(S, 0.034, 0x7ab84e, x - 0.055, y + 0.034, z + s * 0.012, { sx: 2.2, sz: 0.72, sy: 0.95 }); }); S.W(0.01, 0.01, 0.03, 0x8fae5a, x - 0.135, y + 0.034, z, { rz: Math.PI / 2 }, 6);
    } },
    kuerbis: { name: 'Kürbis', mehr: 'Kürbisse', bild: '🎃', b: 0.32, t: 0.3, h: 0.22, bau: function (S, x, y, z, i) {
      for (var k = 0; k < 8; k++) { var w = k * Math.PI / 4; ku(S, 0.085, k % 2 ? 0xe9822a : 0xf0933a, x + Math.cos(w) * 0.062, y + 0.09, z + Math.sin(w) * 0.062, { sy: 1.05 }); }
      S.W(0.014, 0.026, 0.07, 0x6b7d3a, x, y + 0.2, z, { rz: 0.25 }, 7);
    } },
    apfel: { name: 'Apfel', mehr: 'Äpfel', bild: '🍎', b: 0.125, t: 0.12, h: 0.1, bau: function (S, x, y, z, i) {
      ku(S, 0.053, [0xd8322a, 0xe04a34, 0xc92a2a][i % 3], x, y + 0.05, z, { sy: 0.94 }); ku(S, 0.03, 0xf0a03a, x + 0.028, y + 0.062, z + 0.022, { sx: 0.55 }); S.W(0.004, 0.004, 0.03, 0x5a3a20, x, y + 0.107, z, { rz: 0.25 }, 5); if (i % 2) S.K(0.034, 0.004, 0.016, 0x5aa84a, x + 0.02, y + 0.112, z, { rz: 0.3 });
    } },
    birne: { name: 'Birne', mehr: 'Birnen', bild: '🍐', b: 0.12, t: 0.12, h: 0.14, bau: function (S, x, y, z, i) {
      ku(S, 0.05, i % 2 ? 0xc6cf4a : 0xd6d25a, x, y + 0.046, z, { sy: 0.92 }); ku(S, 0.03, i % 2 ? 0xc6cf4a : 0xd6d25a, x, y + 0.094, z, { sy: 1.25 }); S.W(0.004, 0.004, 0.03, 0x5a3a20, x, y + 0.142, z, { rz: 0.3 }, 5);
    } },
    zwiebel: { name: 'Zwiebel', mehr: 'Zwiebeln', bild: '🧅', b: 0.12, t: 0.11, h: 0.1, bau: function (S, x, y, z, i) {
      ku(S, 0.049, i % 3 === 2 ? 0x9a4a72 : 0xd99a4a, x, y + 0.044, z, { sy: 0.88 }); S.W(0.004, 0.016, 0.045, 0xc98a3c, x, y + 0.1, z, null, 6); S.W(0.012, 0.004, 0.01, 0xefe0c0, x, y + 0.004, z, null, 6);
    } },
    brot: { name: 'Brot', mehr: 'Brote', bild: '🍞', b: 0.33, t: 0.2, h: 0.14, bau: function (S, x, y, z, i) {
      ku(S, 0.085, i % 2 ? 0xb5733a : 0xa9652e, x, y + 0.06, z, { sx: 1.75, sy: 0.78 }); for (var k = -1; k < 2; k++) S.K(0.014, 0.008, 0.1, 0xe9c48a, x + k * 0.07, y + 0.122 - Math.abs(k) * 0.012, z, { ry: 0.5 });
    } },
    honig: { name: 'Glas Honig', mehr: 'Gläser Honig', bild: '🍯', b: 0.15, t: 0.15, h: 0.18, bau: function (S, x, y, z) {
      S.W(0.055, 0.055, 0.12, 0xe8a21e, x, y + 0.06, z, null, 16).W(0.05, 0.055, 0.016, 0xf6c65a, x, y + 0.127, z, null, 16).W(0.056, 0.056, 0.028, 0xc0392b, x, y + 0.148, z, null, 16).W(0.0565, 0.0565, 0.055, 0xfff6dc, x, y + 0.058, z, null, 16); ku(S, 0.014, 0xf1b62e, x, y + 0.058, z + 0.054, { sz: 0.3 });
    } },
    eier: { name: 'Ei', mehr: 'Eier', bild: '🥚', b: 0.075, t: 0.075, h: 0.07, bau: function (S, x, y, z, i) { ku(S, 0.027, [0xf3dcc0, 0xe4b88e, 0xfaf3e6][i % 3], x, y + 0.034, z, { sy: 1.28 }); } },
    kaese: { name: 'Stück Käse', mehr: 'Stücke Käse', bild: '🧀', b: 0.24, t: 0.18, h: 0.1, bau: function (S, x, y, z, i) {
      S.nimm(new THREE.CylinderGeometry(0.17, 0.17, 0.085, 10, 1, false, -0.55, 1.1), 0xf6cf52, x, y + 0.043, z - 0.1); S.nimm(new THREE.CylinderGeometry(0.173, 0.173, 0.087, 10, 1, true, -0.55, 1.1), 0xd9822a, x, y + 0.043, z - 0.1);
      [[-0.55, 1], [0.55, -1]].forEach(function (s) { S.nimm(new THREE.PlaneGeometry(0.17, 0.085), 0xfadb74, x + Math.sin(s[0]) * 0.085, y + 0.043, z - 0.1 + Math.cos(s[0]) * 0.085, { ry: s[0] - s[1] * Math.PI / 2 + (s[1] > 0 ? 0 : 0) }); });
      ku(S, 0.012, 0xe0ad34, x + 0.02, y + 0.085, z + 0.02, { sy: 0.3 }); ku(S, 0.009, 0xe0ad34, x - 0.03, y + 0.085, z + 0.035, { sy: 0.3 });
    } }
  };
  // Welche Sorte in welchem Fach wohnt: drei Bretter (oben, Mitte, unten) mit je fünf Fächern. Schweres liegt unten.
  var REGAL = [['honig', 'eier', 'brot', 'kaese', 'erdbeere'], ['apfel', 'birne', 'tomate', 'gurke', 'salat'], ['kartoffel', 'zwiebel', 'moehre', 'mais', 'kuerbis']];
  var ALLE = REGAL[0].concat(REGAL[1], REGAL[2]);

  // ---------- Korb und Regal ----------
  function V() { var v = d.vorrat; if (!v || !v.korb) v = d.vorrat = { korb: {}, regal: {}, schon: {}, samen: {}, zettel: null }; return v; }
  function zahl(l) { var n = 0; for (var k in l) n += l[k]; return n; }
  function korbZahl() { return zahl(V().korb); }
  function platz() { return Math.max(0, KORB_VOLL - korbZahl()); }
  // n Stück in den Korb legen. Zurück kommt, wie viele hineingepasst haben
  function rein(id, n) { n = Math.min(n || 1, platz()); if (n > 0) { var k = V().korb; k[id] = (k[id] || 0) + n; malKorb = ''; STAND.speichere(); } return n; }
  function raus(id, n) { var k = V().korb; n = Math.min(n || 1, k[id] || 0); if (n) { k[id] -= n; if (!k[id]) delete k[id]; malKorb = ''; STAND.speichere(); } return n; }
  // Ein Stück aus dem Korb ins Regal. Zurück kommt 'da', 'neu' (diese Sorte liegt zum ersten Mal hier), 'alle' (jetzt ist in jedem Fach etwas) oder 'markt' (Fach war voll)
  function einraeumen(id) {
    var v = V(); if (!raus(id, 1)) return null;
    if ((v.regal[id] || 0) >= FACH_VOLL) { d.muenzen += 1; STAND.speichere(); return 'markt'; }
    v.regal[id] = (v.regal[id] || 0) + 1; var neu = !v.schon[id]; v.schon[id] = true;
    if (neu) d.muenzen += LOHN.neu;
    var alle = neu && !v.fertig && ALLE.every(function (w) { return v.schon[w]; }); if (alle) { v.fertig = true; d.muenzen += LOHN.alle; }
    STAND.speichere(); return alle ? 'alle' : neu ? 'neu' : 'da';
  }
  function herausnehmen(id) { var r = V().regal; if (!r[id] || !platz()) return false; r[id]--; if (!r[id]) delete r[id]; rein(id, 1); return true; }
  function menge(id, n) { return n + ' ' + (n === 1 ? WAREN[id].name : WAREN[id].mehr); }
  function aufzaehlen(l) { var t = Object.keys(l).map(function (id) { return WAREN[id].bild + ' ' + menge(id, l[id]); }); return t.length > 1 ? t.slice(0, -1).join(', ') + ' und ' + t[t.length - 1] : t[0] || ''; }

  // ---------- Mamas Zettel: Einmal am Tag braucht sie zwei Sachen fürs Kochen ----------
  var GERICHT = [
    { name: 'eine Gemüsesuppe', was: ['moehre', 'kartoffel'] }, { name: 'einen Apfelkuchen', was: ['apfel', 'eier'] }, { name: 'Bratkartoffeln', was: ['kartoffel', 'zwiebel'] },
    { name: 'einen bunten Salat', was: ['salat', 'gurke'] }, { name: 'Honigbrote', was: ['brot', 'honig'] }, { name: 'einen Tomatensalat', was: ['tomate', 'zwiebel'] },
    { name: 'Rührei mit Brot', was: ['eier', 'brot'] }, { name: 'eine Kürbissuppe', was: ['kuerbis', 'moehre'] }, { name: 'einen Käseteller mit Birnen', was: ['kaese', 'birne'] }, { name: 'Erdbeeren mit Honig', was: ['erdbeere', 'honig'] }
  ];
  function habe(id) { var v = V(); return (v.korb[id] || 0) + (v.regal[id] || 0); }
  function zettel() {
    var v = V(), tag = KALENDER.tag(); if (v.zettel && v.zettel.tag === tag) return v.zettel;
    // am liebsten etwas, wovon schon eine Zutat im Haus ist
    var l = GERICHT.map(function (G, i) { return { i: i, w: (habe(G.was[0]) ? 2 : 0) + (habe(G.was[1]) ? 2 : 0) + ((i * 7 + tag * 3) % 10) / 10 + (i < 4 ? 0.5 : 0) }; }).filter(function (q) { return !v.zettel || q.i !== v.zettel.nr; }).sort(function (a, b) { return b.w - a.w; });
    var G = GERICHT[l[0].i], braucht = {}; braucht[G.was[0]] = 2; braucht[G.was[1]] = 1 + tag % 2;
    v.zettel = { tag: tag, nr: l[0].i, braucht: braucht, fertig: false }; STAND.speichere(); return v.zettel;
  }
  function zettelBereit() { var Z = zettel(), k = V().korb; return !Z.fertig && Object.keys(Z.braucht).every(function (id) { return (k[id] || 0) >= Z.braucht[id]; }); }
  function zeigeZettel(C) {
    var Z = zettel(), G = GERICHT[Z.nr], v = V(), frei = function () { C.frei(); };
    if (Z.fertig) { C.karte('<h2>👩‍🍳 Danke!</h2><div class="text">Mama kocht heute ' + G.name + '. Alles dafür hast du ihr schon gebracht. Morgen schreibt sie einen neuen Zettel.</div>', [{ text: 'Mmh!', aktion: frei }], true); return; }
    var zeilen = Object.keys(Z.braucht).map(function (id) {
      var n = Z.braucht[id], k = v.korb[id] || 0, r = v.regal[id] || 0;
      return '<div class="eintrag"><div class="bild">' + WAREN[id].bild + '</div><div class="text"><b>' + menge(id, n) + '</b><br><small>' + (k >= n ? '✅ ist im Korb' : k + r >= n ? '🪜 liegt unten im Keller: Hol es aus dem Regal' : WOHER[id]) + '</small></div></div>';
    }).join('');
    var K = [{ text: zettelBereit() ? 'Später' : 'Ich kümmere mich darum', klasse: zettelBereit() ? 'zweit' : '', aktion: frei }];
    if (zettelBereit()) K.unshift({ text: '🧺 Mama die Sachen geben', aktion: function () {
      Object.keys(Z.braucht).forEach(function (id) { raus(id, Z.braucht[id]); }); Z.fertig = true; STAND.tagebuch('zettel'); STAND.belohne(LOHN.zettel); PERSONEN.freund('mama', 2); STAND.speichere(); KERN.klang('perfekt');
      C.karte('<h2>👩‍🍳 „Du bist ein Schatz!“</h2><div class="text">Mama nimmt dir alles ab und bindet sich die Schürze um. Heute gibt es ' + G.name + '!<br><br><b>+' + LOHN.zettel + ' 🪙 und ❤️ von Mama</b></div>', [{ text: 'Gern geschehen!', aktion: frei }], true);
    } });
    C.karte('<div class="klein">Mamas Zettel am Küchenschrank</div><h2>📝 Heute koche ich ' + G.name + '</h2><div class="details">Kannst du mir das bringen? Leg es in deinen Korb und komm wieder her.</div><div class="liste">' + zeilen + '</div>', K, true);
  }
  // Woher bekommt man die Sache? Steht auf Mamas Zettel, wenn sie fehlt
  var G_ = '🌱 wächst im Gemüsegarten neben dem Bauernhaus', M_ = '🧺 gibt es auf dem Markt';
  var WOHER = { moehre: G_, salat: G_, kartoffel: G_, gurke: G_, erdbeere: '🌱 wächst im Garten, die Samen gibt es auf dem Markt', tomate: '🌱 wächst im Garten, die Samen gibt es auf dem Markt', mais: '🌱 wächst im Garten, die Samen gibt es auf dem Markt', kuerbis: '🌱 wächst im Garten, die Samen gibt es auf dem Markt',
    apfel: '🍎 hängt an den Apfelbäumen beim Wohnhaus', birne: M_ + ' (Obst und Gemüse)', zwiebel: M_ + ' (Obst und Gemüse)', eier: M_ + ' (Obst und Gemüse)', kaese: M_ + ' (Obst und Gemüse)', brot: M_ + ' (Bäckerei)', honig: M_ + ' (Honig, in Mühlbach)' };

  // ---------- Sachen ordentlich hinlegen ----------
  // Alles, was man durch diesen Vergrößerer baut, wird m-mal so groß und steht bei x, y, z (gedreht um w)
  function gross(S, x, y, z, m, w) {
    var c = Math.cos(w || 0), s = Math.sin(w || 0), G = {}, e = new THREE.Euler(), q = new THREE.Quaternion(), dreh = w ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), w) : null;
    G.nimm = function (geo, f, px, py, pz, o) {
      var n = {}, k; for (k in (o || {})) n[k] = o[k]; n.sx = (n.sx || 1) * m; n.sy = (n.sy || 1) * m; n.sz = (n.sz || 1) * m;
      if (dreh) { q.setFromEuler(e.set(n.rx || 0, n.ry || 0, n.rz || 0)).premultiply(dreh); e.setFromQuaternion(q); n.rx = e.x; n.ry = e.y; n.rz = e.z; }
      S.nimm(geo, f, x + (px * c + pz * s) * m, y + py * m, z + (-px * s + pz * c) * m, n); return G;
    };
    G.K = function (b, h, t, f, px, py, pz, o) { return G.nimm(new THREE.BoxGeometry(b, h, t), f, px, py, pz, o); };
    G.W = function (r1, r2, h, f, px, py, pz, o, seg) { return G.nimm(new THREE.CylinderGeometry(r1, r2, h, seg || 10), f, px, py, pz, o); };
    G.Ku = function (r, f, px, py, pz, o) { return G.nimm(new THREE.SphereGeometry(r, 10, 7), f, px, py, pz, o); };
    G.R = function (r, dick, f, px, py, pz, o) { return G.nimm(new THREE.TorusGeometry(r, dick, 5, 14), f, px, py, pz, o); };
    return G;
  }
  // n Stück in einen Platz von B × T × H Metern packen (Mitte x, z, Boden y), jedes m-mal so groß. steil = hinten liegt es höher als vorn (wie in einer Auslage).
  // Zurück kommt, wie viele hineingepasst haben
  function packe(S, id, n, x, y, z, B, T, H, m, steil) {
    var W = WAREN[id]; m = m || 1; var nb = Math.max(1, Math.floor(B / W.b / m + 0.05)), nt = Math.max(1, Math.floor(T / W.t / m + 0.05)), nh = Math.max(1, Math.floor(H / W.h / m + 0.1)), i = 0;
    for (var e = 0; e < nh; e++) for (var r = 0; r < nt; r++) for (var s = 0; s < nb && i < n; s++, i++) {
      var ex = nb > 1 ? (s - (nb - 1) / 2) * (B / nb) : 0, ez = nt > 1 ? ((nt - 1) / 2 - r) * (T / nt) : 0;
      W.bau(gross(S, x + ex + (e % 2 ? 0.012 : 0) + ((i * 7) % 5 - 2) * 0.003, y + e * W.h * m * 0.93 + (steil || 0) * (0.5 - ez / T), z + ez, m, ((i * 5) % 7 - 3) * 0.05), 0, 0, 0, i);
    }
    return i;
  }
  // ein geflochtener Korb mit Henkel (Mitte am Boden)
  function korb(S, x, y, z, g) {
    g = g || 1; var i;
    S.nimm(new THREE.CylinderGeometry(0.2 * g, 0.155 * g, 0.16 * g, 20, 1, true), 0xb98a50, x, y + 0.08 * g, z).nimm(new THREE.CylinderGeometry(0.155 * g, 0.155 * g, 0.012 * g, 20), 0x9a6f3c, x, y + 0.006 * g, z);
    for (i = 0; i < 4; i++) S.nimm(new THREE.TorusGeometry((0.163 + i * 0.012) * g, 0.011 * g, 6, 22), i % 2 ? 0xc99a5c : 0xa9793f, x, y + (0.03 + i * 0.038) * g, z, { rx: Math.PI / 2 });
    S.nimm(new THREE.TorusGeometry(0.201 * g, 0.016 * g, 7, 24), 0x8f6432, x, y + 0.162 * g, z, { rx: Math.PI / 2 }).nimm(new THREE.TorusGeometry(0.195 * g, 0.013 * g, 7, 20, Math.PI), 0x8f6432, x, y + 0.165 * g, z);
  }

  // ---------- Der Korb am Arm: Man sieht, dass man etwas dabeihat ----------
  var malKorb = '';
  function zeigeKorb(figur, an) {
    var G = figur.gelenke, H = G.handL || G.ellL, K = figur.vorratKorb; an = an && korbZahl() > 0;
    if (!an) { if (K) K.visible = false; return; }
    if (!K) { K = figur.vorratKorb = new THREE.Group(); H.add(K); }
    var l = V().korb, name = Object.keys(l).slice(0, 4).join() + Math.min(9, korbZahl());
    if (K.userData.name !== name) {
      while (K.children.length) { var o = K.children[0]; K.remove(o); o.geometry.dispose(); }
      var S = new STUBEN.Sammler(), i = 0; S.ort(0, 0, 0); korb(S, 0, -0.37, 0, 0.92);
      Object.keys(l).slice(0, 4).forEach(function (id, k) { for (var j = 0; j < Math.min(3, l[id]) && i < 9; j++, i++) WAREN[id].bau(S, Math.cos(i * 2.4) * 0.07, -0.3 + (i > 4 ? 0.05 : 0), Math.sin(i * 2.4) * 0.07, i); });
      S.fertig(K, stoff()); K.userData.name = name;
    }
    K.visible = true; K.rotation.x = -(G.armL.rotation.x + G.ellL.rotation.x);          // hängt immer gerade herunter
  }
  var mat = null;
  function stoff() { return mat || (mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); }

  // ============================================================
  //  BÜHNE: was alle Szenen mit fester Kamera brauchen (Regal, Beet, Apfelbaum, Marktstand)
  // ============================================================
  function Buehne(szene, kamera) {
    var B = { g: new THREE.Group(), flug: [], t: 0 }, v = new THREE.Vector3(), strahl = new THREE.Raycaster(), p2 = new THREE.Vector2(), E = new THREE.Plane();
    szene.add(B.g);
    B.form = function (bau) { var S = new STUBEN.Sammler(), g = new THREE.Group(); S.ort(0, 0, 0); bau(S); S.fertig(g, stoff()); return g; };
    B.dazu = function (o, x, y, z) { o.position.set(x || 0, y || 0, z || 0); B.g.add(o); return o; };
    B.weg = function (o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(function (m) { if (m.isMesh) m.geometry.dispose(); }); };
    B.stueck = function (id, i) { return B.form(function (S) { WAREN[id].bau(S, 0, 0, 0, i || 0); }); };
    // fliegt in „dauer“ Sekunden im Bogen an sein Ziel. spaeter = so lange erst warten
    B.fliege = function (o, x, y, z, dauer, fertig, bogen, spaeter) { B.flug.push({ o: o, von: null, nach: new THREE.Vector3(x, y, z), t: -(spaeter || 0), dauer: dauer, fertig: fertig, bogen: bogen === undefined ? 0.35 : bogen }); };
    B.bild = function (x, y, z) { v.set(x, y, z).project(kamera()); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; };
    // Was liegt dem Finger am nächsten? liste = [[x, y, z, was], …]
    B.naechstes = function (e, liste, weit) {
      var best = null, m = weit || Math.max(56, window.innerHeight * 0.085);
      liste.forEach(function (l) { var p = B.bild(l[0], l[1], l[2]), w = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (w < m) { m = w; best = l[3]; } });
      return best;
    };
    // Wo trifft der Finger eine Ebene? (nx, ny, nz = Richtung, c = Abstand)
    B.trifft = function (e, nx, ny, nz, c) { p2.set(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2); strahl.setFromCamera(p2, kamera()); E.normal.set(nx, ny, nz); E.constant = -c; var q = strahl.ray.intersectPlane(E, v); return q ? [q.x, q.y, q.z] : null; };
    B.schritt = function (dt) {
      B.t += dt;
      for (var i = B.flug.length - 1; i >= 0; i--) {
        var F = B.flug[i]; F.t += dt; if (F.t < 0) continue; if (!F.von) F.von = F.o.position.clone();
        var k = Math.min(1, F.t / F.dauer), w = k * k * (3 - 2 * k); F.o.position.lerpVectors(F.von, F.nach, w); F.o.position.y += Math.sin(k * Math.PI) * F.bogen;
        if (k >= 1) { B.flug.splice(i, 1); if (F.fertig) F.fertig(); }
      }
    };
    B.ende = function () { szene.remove(B.g); B.g.traverse(function (o) { if (o.isMesh) { o.geometry.dispose(); if (o.material !== stoff()) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } } }); };
    return B;
  }
  // Auf dem Hof eine Szene anfangen und beenden: Die Figur steht bei x, z, die Kamera wird von der Szene gestellt
  function hofAnfang(C, API, x, z, kurs) {
    var S = C.S, H = { woher: [S.x, S.z, S.kurs], stunde: d.stunde }; S.x = x; S.z = z; S.kurs = kurs; S.tempo = 0; S.figur.gehe(0, 0); S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true);
    REDEN.ende(); C.setzeModus('tisch', API); document.body.classList.add('am-tisch'); C.haltFinger(true); KERN.klang('gut'); return H;
  }
  function hofEnde(C, H) {
    var S = C.S; S.x = H.woher[0]; S.z = H.woher[1]; S.kurs = H.woher[2]; S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true);
    document.body.classList.remove('am-tisch'); C.zeigeWerkzeug(null); C.setzeKamera(null, true); C.haltFinger(false);
  }
  // Kamera vor eine Szene stellen: Mitte x, y, z, Abstand nach vorn, Höhe. breit = so viele Meter sollen nebeneinander ins Bild passen
  function schau(C, x, y, z, vor, hoch, breit) {
    var s = window.innerWidth / Math.max(1, window.innerHeight), K = C.kamera(), t = Math.tan(K.fov * Math.PI / 360) * s * 2, w = Math.max(1, breit / t / Math.hypot(vor, hoch));
    return { pos: new THREE.Vector3(x, y + hoch * w, z + vor * w), blick: new THREE.Vector3(x, y, z) };
  }

  // ---------- Im Kalender unter „Was gerade läuft“ ----------
  KALENDERSEITEN.laufend(function () {
    var n = korbZahl(), v = V(); if (!n && !(v.zettel && v.zettel.tag === KALENDER.tag() && !v.zettel.fertig)) return null;
    var L = []; if (n) L.push({ text: 'Korb in den Keller vom Bauernhaus bringen: ' + n + (n === 1 ? ' Sache' : ' Sachen'), stand: 'jetzt', wann: 'wann du willst' });
    if (v.zettel && v.zettel.tag === KALENDER.tag() && !v.zettel.fertig) L.push({ text: 'Mamas Zettel: ' + aufzaehlen(v.zettel.braucht), stand: n ? 'kommt' : 'jetzt', wann: 'heute' });
    return { bild: '🧺', name: 'Vorräte', schritte: L };
  });

  return { WAREN: WAREN, REGAL: REGAL, ALLE: ALLE, FACH_VOLL: FACH_VOLL, LOHN: LOHN, stand: V, korbZahl: korbZahl, platz: platz, rein: rein, raus: raus, einraeumen: einraeumen, herausnehmen: herausnehmen, menge: menge, aufzaehlen: aufzaehlen, habe: habe,
    zettel: zettel, zettelBereit: zettelBereit, zeigeZettel: zeigeZettel, packe: packe, gross: gross, korb: korb, zeigeKorb: zeigeKorb, stoff: stoff, Buehne: Buehne, hofAnfang: hofAnfang, hofEnde: hofEnde, schau: schau };
})();
