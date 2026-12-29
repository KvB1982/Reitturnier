// ============================================================
//  MITHELFEN  -  Tisch decken und Kekse backen bei Lottes Familie
//
//  Tisch decken: eine halbe Stunde vor dem Frühstück und vor dem Abendbrot.
//  Ihr tippt auf einen Platz und legt dort Teller, Besteck und Becher hin.
//  Der kleine Mats hilft mit (er ist langsamer als ihr).
//
//  Kekse backen: am Nachmittag am Küchentisch, einmal am Tag. Fünf Schritte:
//  Zutaten in die Schüssel, rühren, ausstechen, in den Ofen, verzieren.
//
//  Beide Szenen benutzen die feste Kamera wie das Mitessen (js/tisch.js).
//  Eine neue Keksform ist ein Eintrag in FORMEN_KEKS.
// ============================================================
var MITHELFEN = (function () {
  'use strict';
  var d = STAND.daten, C = null, A = null;       // A = die Szene, die gerade läuft

  // ---------- Zum Einstellen ----------
  var VORHER = 0.6;                              // so viele Spielstunden vor dem Essen kann man decken helfen
  var BACKEN = [14.7, 17.0];                     // Backzeit
  var MATS_TAKT = 2.6;                           // alle so viele Sekunden legt Mats auch etwas hin
  var RUEHREN = 26;                              // so viel muss gerührt werden (ein Tipp auf den Knopf = 2, mit dem Finger im Kreis geht es auch)
  var KEKSE = 8;                                 // so viele Kekse passen auf den Teig
  var OFEN = 5;                                  // so viele Sekunden backen sie
  var LOHN = { decken: 3, backen: 5 };           // Münzen
  var HOCH = TISCH.teile.HOCH;

  // ---------- Was beide Szenen brauchen ----------
  var v3 = new THREE.Vector3(), strahl = new THREE.Raycaster(), punkt = new THREE.Vector2(), ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), -HOCH);
  function sammler() { var S = new STUBEN.Sammler(); S.ort(0, 0, 0); return S; }
  function gruppe(bau) { var S = sammler(), g = new THREE.Group(); bau(S); S.fertig(g, A.mat); return g; }
  function dazu(g, x, y, z) { g.position.set(x, y, z); A.g.add(g); return g; }
  function fliege(o, x, y, z, dauer, fertig, bogen) { A.flug.push({ o: o, von: o.position.clone(), nach: new THREE.Vector3(x, y, z), t: 0, dauer: dauer, fertig: fertig, bogen: bogen === undefined ? 0.25 : bogen }); }
  function aufBild(x, y, z) { v3.set(x, y, z).project(C.kamera()); return [(v3.x + 1) / 2 * window.innerWidth, (1 - v3.y) / 2 * window.innerHeight]; }
  // Was liegt dem Finger am nächsten? liste = [[x, y, z, was], …]
  function naechstes(e, liste, weit) {
    var beste = null, bd = weit || Math.max(60, window.innerHeight * 0.1);
    liste.forEach(function (l) { var p = aufBild(l[0], l[1], l[2]), w = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (w < bd) { bd = w; beste = l[3]; } });
    return beste;
  }
  // Auf welche Stelle vom Tisch zeigt der Finger?
  function aufTisch(e) { punkt.set(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2); strahl.setFromCamera(punkt, C.kamera()); return strahl.ray.intersectPlane(ebene, v3) ? [v3.x, v3.z] : null; }
  function anfang(name, stand, fest) {
    var S = C.S;
    A = { name: name, g: new THREE.Group(), flug: [], stunde: d.stunde, t: 0, woher: [S.x, S.z, S.kurs], mat: TISCH.teile.mat(), pose: null, poseT: 0 };
    C.szene.add(A.g); S.x = stand[0]; S.z = stand[1]; S.kurs = stand[2]; S.tempo = 0; A.ruhe = stand[3] || 'steh';
    S.figur.gehe(0, 0); S.figur.setzePose(A.ruhe, true); if (A.ruhe === 'steh') S.figur.setzeHoehe(0.8, true);
    REDEN.ende(); C.setzeModus('tisch', API); document.body.classList.add('am-tisch'); C.haltFinger(true); FAMILIE.halteFest(fest); KERN.klang('gut');
  }
  function kamera(k) {                             // k = [Mitte x, z, Abstand nach hinten, Höhe, Blickhöhe]; hochkant geht die Kamera weiter weg
    A.kam = k; A.bw = window.innerWidth; A.bh = window.innerHeight; var s = A.bw / A.bh, w = s < 1 ? Math.min(1.9, 1.35 / s) : 1;
    C.setzeKamera({ pos: new THREE.Vector3(k[0], HOCH + k[3] * w, k[1] + k[2] * w), blick: new THREE.Vector3(k[0], k[4] || HOCH, k[1]) }, true);
  }
  function setzePose(p, sek) { A.pose = p; A.poseT = sek; }
  function aufraeumen() {
    var S = C.S; C.szene.remove(A.g); A.g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); A.mat.dispose();
    S.x = A.woher[0]; S.z = A.woher[1]; S.kurs = A.woher[2]; S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true);
    document.body.classList.remove('am-tisch'); C.zeigeWerkzeug(null); C.setzeKamera(null, true); C.haltFinger(false); FAMILIE.halteFest(null); A = null;
  }
  function abbruch() { if (!A) return; aufraeumen(); C.setzeModus('frei'); }

  // ================= Den Tisch decken =================
  var DINGE = [['teller', 'Teller', '🍽️'], ['besteck', 'Besteck', '🍴'], ['becher', 'Becher', '🥤']], BUNT = [0xe84393, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xe67e22, 0x8e44ad, 0xe84393, 0x9a6fa8, 0xf1a32e];
  function starteDecken(ort, zeit) {
    var kueche = ort === 'kueche', T = kueche ? HAEUSER.KUECHENTISCH : HAEUSER.HOFTISCH, lang = kueche ? 2.8 : 3.2, x = T[0], z = T[1], O = x + lang / 2;
    anfang('decken', [x - 0.55, z + 1.25, Math.PI], { mats: { x: O - 0.1, z: z - 1.1, kurs: -0.25, y: 0 }, mama: { x: O + 0.95, z: z + 0.55, kurs: -Math.PI / 2 - 0.4, y: 0 } });
    A.zeit = zeit; A.schritt = 0; A.matsT = 3; A.T = T;
    // wo etwas hingehört: [x, z, Drehung, wo der Becher steht]
    A.plaetze = HAEUSER.plaetze(T).map(function (p) { var v = p[1] < z ? -1 : 1; return [p[0], z + v * 0.32, v > 0 ? 0 : Math.PI, p[0] + 0.2, z + v * 0.23]; });
    A.plaetze.push([x - lang / 2 + 0.27, z, -Math.PI / 2, x - lang / 2 + 0.33, z + 0.27], [O - 0.24, z - 0.04, Math.PI / 2, O - 0.42, z - 0.15], [O - 0.12, z - 0.35, Math.PI, O - 0.27, z - 0.4]);
    A.liegt = A.plaetze.map(function () { return -1; });                       // bis zu welchem Schritt ist dieser Platz fertig?
    dazu(gruppe(function (S) {
      S.K(lang - 0.06, 0.008, 0.9, 0xfffaf0, x, HOCH - 0.004, z); [-0.4, 0.4].forEach(function (v) { S.K(lang - 0.06, 0.004, 0.13, zeit === 'abend' ? 0xd8685a : 0xf2c14e, x, HOCH + 0.003, z + v); });
      S.K(0.62, 0.04, 0.4, 0xb98a55, x + 0.1, HOCH + 0.025, z).K(0.62, 0.05, 0.02, 0x8a5a33, x + 0.1, HOCH + 0.06, z + 0.2).K(0.62, 0.05, 0.02, 0x8a5a33, x + 0.1, HOCH + 0.06, z - 0.2);      // das Tablett
    }), 0, 0, 0);
    // auf jedem freien Platz ein heller Ring: „Hier fehlt noch etwas“
    A.ringMat = new THREE.MeshBasicMaterial({ color: 0xe84393, transparent: true, opacity: 0.55, depthWrite: false });
    A.ringe = A.plaetze.map(function (p) { var r = new THREE.Mesh(new THREE.RingGeometry(0.105, 0.135, 24), A.ringMat); r.rotation.x = -Math.PI / 2; r.position.set(p[0], HOCH + 0.034, p[1]); A.g.add(r); return r; });
    kamera([x, z, 1.75, 2.35, HOCH - 0.1]); stapel(); FAMILIE.sage('mats', 'Ich helfe auch! Ich kann schon ganz viele Teller tragen!', 4);
  }
  // Auf dem Tablett in der Mitte liegt, was gerade dran ist
  function stapel() {
    if (A.stapel) A.g.remove(A.stapel);
    var n = A.liegt.filter(function (l) { return l < A.schritt; }).length, T = A.T, art = A.schritt; if (art > 2) return;
    A.stapel = gruppe(function (S) {
      for (var i = 0; i < n; i++) {
        if (art === 0) S.W(0.12, 0.09, 0.014, i % 2 ? 0xffffff : 0x9fc3de, 0, 0.012 + i * 0.013, 0, null, 20);
        else if (art === 1) S.K(0.014, 0.008, 0.16, 0xc9ced4, -0.22 + i * 0.055, 0.008, 0).K(0.026, 0.008, 0.05, 0xc9ced4, -0.22 + i * 0.055, 0.009, -0.09);
        else S.W(0.036, 0.03, 0.085, BUNT[i], -0.2 + (i % 5) * 0.1, 0.045, i > 4 ? 0.08 : -0.06, null, 12);
      }
    });
    dazu(A.stapel, T[0] + 0.1, HOCH + 0.045, T[1]);
  }
  function lege(nr, vonMats) {
    var P = A.plaetze[nr], art = A.schritt, T = A.T, p = art === 2 ? [P[3], P[4]] : [P[0], P[1]]; A.liegt[nr] = art; if (art === 2 || art === 0) A.ringe[nr].visible = false;
    var g = gruppe(function (S) { var B = TISCH.teile; if (art === 0) B.teller(S, 0, 0, nr === 6 ? 0.15 : nr === 8 ? 0.09 : 0.12); else if (art === 1) B.besteck(S, 0, 0, P[2]); else S.W(0.036, 0.03, 0.085, BUNT[nr], 0, HOCH + 0.043, 0, null, 12).W(0.03, 0.03, 0.004, 0x5a4a3a, 0, HOCH + 0.0845, 0, null, 12); });
    dazu(g, T[0] + 0.1, 0.12, T[1]);
    fliege(g, p[0], 0, p[1], 0.45, function () { KERN.ton(art === 1 ? 1500 : art ? 520 : 880, 0.07, 'triangle', 0.12); if (art === 1) KERN.ton(1900, 0.05, 'triangle', 0.08, 0.06); });
    if (!vonMats) setzePose('tischNimm0', 0.5); else A.matsPose = 0.7;
    stapel();
    if (A.liegt.every(function (l) { return l >= art; })) naechsterSchritt();
  }
  function naechsterSchritt() {
    A.schritt++; A.matsT = MATS_TAKT + 1; KERN.klang('gut');
    if (A.schritt < 3) { A.ringe.forEach(function (r) { r.visible = true; }); stapel(); return; }
    // fertig: Mats stellt Blumen hin, Mama freut sich
    if (A.stapel) A.g.remove(A.stapel);
    A.ringe.forEach(function (r) { r.visible = false; });
    var b = gruppe(function (S) { S.W(0.045, 0.035, 0.12, 0x5d8fc9, 0, 0.06, 0, null, 12); [[0, 0], [0.045, 0.02], [-0.04, 0.03], [0.01, -0.045], [-0.03, -0.03]].forEach(function (q, k) { S.W(0.004, 0.004, 0.12, 0x4f9a3f, q[0] * 0.6, 0.16, q[1] * 0.6, null, 5).Ku(0.03, BUNT[k], q[0], 0.23, q[1]); }); });
    dazu(b, A.T[0] + 1.5, HOCH + 0.3, A.T[1] - 0.8); fliege(b, A.T[0] + 0.1, HOCH + 0.045, A.T[1], 0.9, function () { KERN.klang('perfekt'); });
    FAMILIE.sage('mama', 'Oh, wie schön! So einen gedeckten Tisch gibt es sonst nur an Geburtstagen.', 5); A.ende = 4.2;
  }
  function endeDecken() {
    var zeit = A.zeit; aufraeumen(); C.frei();
    d.gedeckt = d.gedeckt || {}; d.gedeckt[zeit] = KALENDER.tag(); STAND.tagebuch('decken');
    ['mama', 'mats', 'lotte'].forEach(function (id) { PERSONEN.freund(id, 1); }); STAND.belohne(LOHN.decken);
    KERN.meldung('🍽️ Der Tisch ist gedeckt! +' + LOHN.decken + ' 🪙  ❤️ Mama und Mats', 'perfekt');
  }
  function istGedeckt(zeit) { return !!(d.gedeckt && d.gedeckt[zeit] === KALENDER.tag()); }
  // Kurz vor dem Essen: Welche Mahlzeit kommt gleich?
  function gleich() { var h = d.stunde; return h >= HAEUSER.FRUEHSTUECK - VORHER && h < HAEUSER.FRUEHSTUECK ? 'frueh' : h >= HAEUSER.ABENDBROT - VORHER && h < HAEUSER.ABENDBROT ? 'abend' : null; }

  // ================= Kekse backen =================
  function herzForm() { var s = new THREE.Shape(); s.moveTo(0, -0.05); s.bezierCurveTo(-0.075, 0.0, -0.055, 0.055, -0.026, 0.05); s.quadraticCurveTo(-0.005, 0.048, 0, 0.028); s.quadraticCurveTo(0.005, 0.048, 0.026, 0.05); s.bezierCurveTo(0.055, 0.055, 0.075, 0.0, 0, -0.05); return s; }
  function vieleck(p) { var s = new THREE.Shape(); p.forEach(function (q, i) { if (i) s.lineTo(q[0], q[1]); else s.moveTo(q[0], q[1]); }); s.closePath(); return s; }
  var FORMEN_KEKS = {
    herz: { name: 'Herz', bild: '💗', form: herzForm },
    stern: { name: 'Stern', bild: '⭐', form: function () { var p = []; for (var i = 0; i < 10; i++) { var r = i % 2 ? 0.026 : 0.056; p.push([Math.sin(i * Math.PI / 5) * r, Math.cos(i * Math.PI / 5) * r]); } return vieleck(p); } },
    pferd: { name: 'Pferd', bild: '🐴', form: function () { return vieleck([[-0.05, -0.05], [-0.05, 0.005], [-0.062, -0.012], [-0.06, 0.012], [-0.045, 0.022], [0.012, 0.018], [0.026, 0.045], [0.032, 0.062], [0.042, 0.05], [0.066, 0.03], [0.062, 0.018], [0.046, 0.022], [0.038, 0.0], [0.034, -0.05], [0.02, -0.05], [0.016, -0.012], [-0.022, -0.012], [-0.034, -0.05]]); } },
    mond: { name: 'Mond', bild: '🌙', form: function () { var s = new THREE.Shape(); s.absarc(0, 0, 0.054, 0.75, Math.PI * 2 - 0.75, false); s.absarc(0.03, 0, 0.038, Math.PI * 2 - 1.35, 1.35, true); return s; } }
  };
  var GUSS = [['rosa', 'Rosa', '🌸', 0xf49ac1], ['blau', 'Blau', '💧', 0x8ec9f0], ['schoko', 'Schoko', '🍫', 0x5b3420], ['bunt', 'Streusel', '🎉', 0xfffaf0]];
  var ZUTATEN = [
    ['mehl', 'Mehl', 0xfdf8ea, function (S) { S.K(0.13, 0.2, 0.09, 0xf3ece0, 0, 0.1, 0).K(0.132, 0.07, 0.092, 0x5d8fc9, 0, 0.1, 0).K(0.11, 0.02, 0.07, 0xffffff, 0, 0.205, 0); }],
    ['butter', 'Butter', 0xffe58a, function (S) { S.K(0.2, 0.012, 0.13, 0xffffff, 0, 0.006, 0).K(0.14, 0.06, 0.08, 0xffe58a, 0, 0.042, 0); }],
    ['zucker', 'Zucker', 0xffffff, function (S) { S.W(0.065, 0.05, 0.09, 0xf1c0d9, 0, 0.045, 0, null, 16).Ku(0.055, 0xffffff, 0, 0.085, 0, { sy: 0.5 }); }],
    ['ei', 'Eier', 0xffc53a, function (S) { S.W(0.08, 0.06, 0.03, 0xc9a06a, 0, 0.015, 0, null, 14); [[-0.03, 0], [0.03, 0.01], [0, -0.03]].forEach(function (p, i) { S.Ku(0.028, i ? 0xf3dcc0 : 0xe8c39e, p[0], 0.045, p[1], { sy: 1.25 }); }); }],
    ['hafer', 'Haferflocken', 0xd9b98a, function (S) { S.W(0.05, 0.05, 0.17, 0xc0623a, 0, 0.085, 0, null, 14).W(0.052, 0.052, 0.05, 0xfff3c4, 0, 0.09, 0, null, 14).Ku(0.045, 0xd9b98a, 0, 0.17, 0, { sy: 0.35 }); }]
  ];
  function starteBacken() {
    var T = HAEUSER.KUECHENTISCH, x = T[0], z = T[1];
    anfang('backen', [x - 0.9, z - 0.8, 0, 'tischSitz'], { ohneDazu: true, mama: { x: x + 0.9, z: z - 0.8, kurs: 0, sitz: 0.5, pose: 'tischSitz' }, mats: { x: x + 1.6, z: z - 0.75, kurs: -Math.PI / 2 + 0.75, sitz: 0.62, pose: 'tischSitz' }, oma: { x: x + 1.82, z: z, kurs: -Math.PI / 2, sitz: 0.5, pose: 'tischSitz' } });
    A.x = x; A.z = z; A.drin = 0; A.geruehrt = 0; A.kekse = []; A.form = 'herz'; A.farbe = 'rosa'; A.schritt = 'zutaten';
    dazu(gruppe(function (S) { S.K(1.9, 0.014, 0.8, 0xf6efe0, x, HOCH + 0.01, z); for (var i = 0; i < 24; i++) S.Ku(0.012, 0xffffff, x - 0.8 + (i * 0.37) % 1.6, HOCH + 0.018, z - 0.33 + (i * 0.23) % 0.66, { sy: 0.2 }); }), 0, 0, 0);
    // die Schüssel (innen hell) und darin die Mischung
    A.schuessel = new THREE.Group(); var S = sammler(); S.nimm(new THREE.CylinderGeometry(0.21, 0.12, 0.15, 24, 1, true), 0x5d8fc9, 0, 0.075, 0).nimm(new THREE.CylinderGeometry(0.2, 0.112, 0.146, 24, 1, true), 0xfffaf0, 0, 0.077, 0).W(0.12, 0.12, 0.008, 0x5d8fc9, 0, 0.004, 0, null, 24).nimm(new THREE.TorusGeometry(0.206, 0.009, 8, 32), 0x4a78ad, 0, 0.15, 0, { rx: Math.PI / 2 });
    A.mat.side = THREE.DoubleSide; S.fertig(A.schuessel, A.mat); A.misch = new THREE.Group(); A.schuessel.add(A.misch); dazu(A.schuessel, x - 0.1, HOCH + 0.017, z - 0.06);
    A.loeffel = gruppe(function (S) { S.W(0.012, 0.014, 0.36, 0xc9a06a, 0, 0.2, 0, null, 8).Ku(0.035, 0xc9a06a, 0, 0.03, 0, { sz: 0.5 }); }); A.loeffel.visible = false; A.schuessel.add(A.loeffel);
    A.zutaten = ZUTATEN.map(function (Z, i) { var o = dazu(gruppe(Z[3]), x - 0.72 + i * 0.34 + (i > 1 ? 0.0 : -0.02), HOCH + 0.017, z + 0.28); o.scale.setScalar(1.15); return { o: o, def: Z, da: true }; });
    kamera([x, z - 0.12, 1.75, 1.5]); knoepfe();
    FAMILIE.sage('mama', 'Schön, dass du hilfst! Zuerst kommt alles in die Schüssel.', 4.5);
  }
  function knoepfe() {
    var L = [];
    if (A.schritt === 'zutaten') A.zutaten.forEach(function (Z) { if (Z.da) L.push({ bild: { mehl: '🌾', butter: '🧈', zucker: '🍚', ei: '🥚', hafer: '🥣' }[Z.def[0]], text: Z.def[1], tun: function () { rein(Z); } }); });
    else if (A.schritt === 'ruehren') L.push({ bild: '🥄', text: 'Rühren', klasse: 'los', tun: function () { ruehre(2); } });
    else if (A.schritt === 'stechen') {
      Object.keys(FORMEN_KEKS).forEach(function (f) { L.push({ bild: FORMEN_KEKS[f].bild, text: FORMEN_KEKS[f].name, klasse: f === A.form ? 'aktiv' : '', tun: function () { A.form = f; knoepfe(); KERN.ton(600, 0.05, 'triangle', 0.1); } }); });
      if (A.kekse.length >= 3) L.push({ bild: '🔥', text: 'In den Ofen', klasse: 'los', tun: inDenOfen });
    } else if (A.schritt === 'verzieren') {
      GUSS.forEach(function (G) { L.push({ bild: G[2], text: G[1], klasse: G[0] === A.farbe ? 'aktiv' : '', tun: function () { A.farbe = G[0]; knoepfe(); KERN.ton(600, 0.05, 'triangle', 0.1); } }); });
      if (A.kekse.some(function (k) { return k.guss; })) L.push({ bild: '😋', text: 'Fertig', klasse: 'los', tun: naschen });
    }
    C.zeigeWerkzeug(L.length ? L : null);
  }
  // 1: Zutaten
  function rein(Z) {
    if (!Z.da) return;
    Z.da = false; A.drin++; setzePose('tischNimm', 0.7); var ziel = A.schuessel.position, nr = A.drin;
    fliege(Z.o, ziel.x + 0.05, HOCH + 0.3, ziel.z, 0.5, function () {
      Z.o.rotation.z = 1.9; KERN.ton(Z.def[0] === 'ei' ? 900 : 260, 0.12, Z.def[0] === 'ei' ? 'triangle' : 'sine', 0.12);
      var f = Z.def[2], w = nr * 1.3; A.misch.add(gruppe(function (S) { S.Ku(0.075, f, Math.cos(w) * 0.06, 0.035 + nr * 0.012, Math.sin(w) * 0.06, { sy: 0.55 }).Ku(0.05, f, Math.cos(w + 0.9) * 0.08, 0.04 + nr * 0.01, Math.sin(w + 0.9) * 0.08, { sy: 0.5 }); }));
      setTimeout(function () { if (!A) return; Z.o.visible = false; if (A.drin >= ZUTATEN.length && A.schritt === 'zutaten') { A.schritt = 'ruehren'; A.loeffel.visible = true; ruehre(0); knoepfe(); FAMILIE.sage('oma', 'Und jetzt kräftig rühren! Immer schön im Kreis.', 4); } }, 350);
    });
    knoepfe();
  }
  // 2: Rühren. Erst sieht man noch jede Zutat, dann wird daraus ein glatter Teig.
  function ruehre(n) {
    if (A.schritt !== 'ruehren') return;
    A.geruehrt += n; A.soll = (A.soll || 0) + n * 0.7; var k = Math.min(1, A.geruehrt / RUEHREN);
    if (n) { setzePose('tischNimm', 0.4); if (Math.random() < 0.5) KERN.ton(170 + Math.random() * 60, 0.09, 'sine', 0.08); }
    if (!A.teig) { A.teig = gruppe(function (S) { S.nimm(new THREE.SphereGeometry(0.165, 20, 12), 0xe9c48a, 0, 0, 0, { sy: 0.35 }); }); A.schuessel.add(A.teig); }
    A.teig.position.y = 0.02 + 0.055 * k; A.teig.scale.setScalar(0.75 + 0.3 * k); A.misch.scale.set(1, 1 - 0.75 * k, 1);
    if (k >= 1) { A.schritt = 'warten'; C.zeigeWerkzeug(null); KERN.klang('gut'); FAMILIE.sage('mats', 'Darf ich den Löffel ablecken? Bitte, bitte!', 3); A.dann = [1.6, ausrollen]; }
  }
  // 3: Teig ausrollen und Kekse ausstechen
  function ausrollen() {
    A.schuessel.visible = false; A.schritt = 'stechen';
    A.platte = dazu(gruppe(function (S) { S.W(0.5, 0.52, 0.022, 0xedcb94, 0, 0.011, 0, { sz: 0.62 }, 36); S.W(0.035, 0.035, 0.42, 0xc9a06a, 0.72, 0.04, 0, { rx: Math.PI / 2 }, 12).W(0.015, 0.015, 0.58, 0x8a5a33, 0.72, 0.04, 0, { rx: Math.PI / 2 }, 8); }), A.x - 0.1, HOCH + 0.017, A.z);
    knoepfe(); FAMILIE.sage('mama', 'Such dir eine Form aus und tippe auf den Teig.', 4);
  }
  function keksNetz(form, farbe, dick, mal) { var g = new THREE.ExtrudeGeometry(FORMEN_KEKS[form].form(), { depth: dick, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.scale(mal, 1, mal); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8 })); }
  function steche(px, pz) {
    if (A.kekse.length >= KEKSE) return;
    var P = A.platte.position, ex = (px - P.x) / 0.43, ez = (pz - P.z) / 0.25;
    if (ex * ex + ez * ez > 1) { KERN.meldung('Tippe mitten auf den Teig!', 'knapp'); return; }
    if (A.kekse.some(function (k) { return Math.hypot(k.o.position.x - px, k.o.position.z - pz) < 0.125; })) { KERN.meldung('Da ist schon ein Keks. Such dir eine freie Stelle!', 'knapp'); return; }
    var m = keksNetz(A.form, 0xf6dcae, 0.02, 1.2), o = new THREE.Group(); m.castShadow = true; o.add(m); o.position.set(px, HOCH + 0.2, pz); A.g.add(o); A.kekse.push({ o: o, m: m, form: A.form }); setzePose('tischNimm', 0.5);
    fliege(o, px, HOCH + 0.029, pz, 0.22, function () { KERN.ton(230, 0.08, 'sine', 0.2); }, 0); if (A.kekse.length === 4) FAMILIE.sage('mats', 'Noch ein Pferd! Nein, zwei Pferde!', 3); knoepfe();
    if (A.kekse.length === KEKSE) { KERN.klang('gut'); KERN.meldung('Der Teig ist voll. Ab in den Ofen!', 'gut'); }
  }
  // 4: Backen. Alle Kekse wandern aufs Blech, das Blech in den Ofen.
  function inDenOfen() {
    A.schritt = 'ofen'; C.zeigeWerkzeug(null); A.platte.visible = false;
    A.blech = new THREE.Group(); var S = sammler(); S.K(0.86, 0.012, 0.44, 0x4a4a4e, 0, 0, 0); [-1, 1].forEach(function (v) { S.K(0.86, 0.03, 0.012, 0x3a3a3e, 0, 0.012, v * 0.22).K(0.012, 0.03, 0.44, 0x3a3a3e, v * 0.43, 0.012, 0); }); S.fertig(A.blech, A.mat);
    dazu(A.blech, A.x - 0.1, HOCH + 0.026, A.z);
    A.kekse.forEach(function (k, i) { k.o.position.set(-0.3 + (i % 4) * 0.2, 0.012, i < 4 ? -0.1 : 0.1); A.blech.add(k.o); });
    A.ofenT = 0; A.glut = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.26), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0 })); A.glut.position.set(47.1, 0.44, -24.952); A.g.add(A.glut);
    dazu(gruppe(function (S) { S.K(0.62, 0.38, 0.03, 0x3a3a3e, 0, 0, 0).K(0.52, 0.28, 0.004, 0x1c1a1a, 0, 0, 0.016).K(0.46, 0.025, 0.03, 0xc9ced4, 0, 0.22, 0.03); }), 47.1, 0.44, -24.975);          // die Ofentür mit Fenster und Griff
    kamera([47.1, -24.9, 2.1, 0.5, 0.65]); fliege(A.blech, 47.1, 0.36, -24.6, 1.1, function () { fliege(A.blech, 47.1, 0.36, -25.05, 0.6, function () { A.blech.visible = false; A.baeckt = true; KERN.ton(140, 0.15, 'sine', 0.25); }, 0); });
    FAMILIE.sage('mama', 'Jetzt heißt es warten. Mmh, wie das duftet!', 4);
  }
  function ofenSchritt(dt) {
    A.ofenT += dt; A.glut.material.opacity = 0.35 + 0.25 * Math.sin(A.t * 5); var k = Math.min(1, A.ofenT / OFEN);
    if (Math.floor(A.ofenT * 2) !== Math.floor((A.ofenT - dt) * 2)) KERN.ton(1100, 0.02, 'square', 0.03);
    if (k < 1) return;
    A.baeckt = false; A.g.remove(A.glut); [0, 0.18, 0.36].forEach(function (t) { KERN.ton(1560, 0.16, 'triangle', 0.18, t); });
    A.kekse.forEach(function (c) { c.m.material.color.set(0xd9a05a); c.m.scale.y = 1.35; });
    A.blech.visible = true; A.blech.position.set(47.1, 0.36, -24.6); A.schritt = 'warten';
    kamera([A.x - 0.1, A.z - 0.1, 1.5, 1.35]); fliege(A.blech, A.x - 0.1, HOCH + 0.026, A.z, 1.2, function () { A.schritt = 'verzieren'; knoepfe(); FAMILIE.sage('oma', 'Goldbraun! Jetzt darfst du sie bunt machen.', 4); });
  }
  // 5: Verzieren
  function verziere(k) {
    if (k.guss) k.o.remove(k.guss);
    var G = GUSS.filter(function (g) { return g[0] === A.farbe; })[0], g = new THREE.Group(), n = keksNetz(k.form, G[3], 0.004, 1.0); n.position.y = 0.037; g.add(n);
    if (A.farbe === 'bunt') g.add(gruppe(function (S) { for (var i = 0; i < 9; i++) S.K(0.014, 0.005, 0.005, BUNT[i % 6], Math.sin(i * 2.4) * 0.006 * (i % 4), 0.047, Math.cos(i * 2.4) * 0.009 * (i % 4), { ry: i }); }));
    k.o.add(g); k.guss = g; setzePose('tischNimm', 0.4); KERN.ton(700 + Math.random() * 300, 0.08, 'triangle', 0.1);
    if (A.kekse.every(function (c) { return c.guss; }) && !A.alle) { A.alle = true; KERN.klang('perfekt'); FAMILIE.sage('mats', 'Der da ist meiner! Und der! Und der auch!', 4); }
    knoepfe();
  }
  function naschen() {
    A.schritt = 'naschen'; C.zeigeWerkzeug(null); kamera([A.x - 0.45, A.z - 0.5, 1.5, 0.75, HOCH + 0.2]); var k = A.kekse.filter(function (c) { return c.guss; })[0]; setzePose('tischIss', 1.6);
    var w = new THREE.Vector3(); k.o.getWorldPosition(w); A.g.add(k.o); k.o.position.copy(w); C.S.figur.gelenke.kopf.getWorldPosition(w);
    fliege(k.o, w.x, w.y + 0.03, w.z + 0.16, 0.6, function () { k.o.visible = false; [0, 0.1, 0.2, 0.32].forEach(function (t) { KERN.ton(180 + Math.random() * 160, 0.04, 'square', 0.05, t); }); FAMILIE.sage('mama', 'Und? Die übrigen kommen in die rote Dose. Für morgen!', 4); A.ende = 3.4; });
  }
  function endeBacken() {
    var n = A.kekse.length; aufraeumen(); C.frei();
    d.gebacken = KALENDER.tag(); TERMINE.erlebt('kekse'); STAND.tagebuch('kekse'); ['mama', 'oma', 'mats'].forEach(function (id) { PERSONEN.freund(id, 1); }); STAND.belohne(LOHN.backen);
    KERN.meldung('🍪 ' + n + ' Kekse gebacken! +' + LOHN.backen + ' 🪙  ❤️ Mama, Oma Rosa und Mats', 'perfekt');
  }

  // ---------- Finger ----------
  function tipp(e) {
    if (!A || A.ende) return;
    if (A.name === 'decken') {
      if (A.schritt > 2) return;
      var L = []; A.plaetze.forEach(function (p, i) { if (A.liegt[i] < A.schritt) L.push([p[0], HOCH, p[1], i]); });
      var n = naechstes(e, L); if (n !== null) lege(n); return;
    }
    if (A.schritt === 'zutaten') { var Z = naechstes(e, A.zutaten.filter(function (q) { return q.da; }).map(function (q) { return [q.o.position.x, HOCH + 0.07, q.o.position.z, q]; })); if (Z) rein(Z); }
    else if (A.schritt === 'ruehren') ruehre(1);
    else if (A.schritt === 'stechen') { var p = aufTisch(e); if (p) steche(p[0], p[1]); }
    else if (A.schritt === 'verzieren') { var k = naechstes(e, A.kekse.map(function (c) { c.o.getWorldPosition(v3); return [v3.x, v3.y, v3.z, c]; })); if (k) verziere(k); }
  }
  // Mit dem Finger im Kreis rühren
  function zeiger(typ, e) {
    if (!A || A.schritt !== 'ruehren') return;
    if (typ === 'start') A.zug = [e.clientX, e.clientY];
    else if (typ === 'zug' && A.zug) { var w = Math.hypot(e.clientX - A.zug[0], e.clientY - A.zug[1]); if (w > 24) { ruehre(Math.min(1.5, w / 60)); if (A) A.zug = [e.clientX, e.clientY]; } }
    else if (typ === 'ende') A.zug = null;
  }
  function hinweis() {
    if (!A || A.ende || FAMILIE.spricht()) return '';                             // erst ausreden lassen, dann der Tipp
    if (A.name === 'decken') return A.schritt > 2 ? '' : 'Tippe auf die rosa Ringe: Dort fehlt noch ' + ['ein Teller', 'das Besteck', 'ein Becher'][A.schritt] + '.';
    return { zutaten: 'Tippe die Zutaten an: Alles muss in die Schüssel.', ruehren: 'Rühre mit dem Finger im Kreis oder drücke auf „Rühren“.', stechen: A.kekse.length ? 'Kekse: ' + A.kekse.length + ' von ' + KEKSE : 'Wähle unten eine Form und tippe auf den Teig.', ofen: 'Die Kekse backen …', verzieren: 'Wähle unten eine Farbe und tippe auf die Kekse.' }[A.schritt] || '';
  }

  // ---------- Jedes Bild ----------
  function schritt(dt) {
    if (!A) return;
    A.t += dt; d.stunde = Math.min(d.stunde, A.stunde + 0.02);                  // beim Helfen bleibt die Uhr fast stehen
    if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) kamera(A.kam);
    for (var i = A.flug.length - 1; i >= 0; i--) {
      var F = A.flug[i]; F.t += dt; var k = Math.min(1, F.t / F.dauer), w = k * k * (3 - 2 * k);
      F.o.position.lerpVectors(F.von, F.nach, w); F.o.position.y += Math.sin(k * Math.PI) * F.bogen;
      if (k >= 1) { A.flug.splice(i, 1); if (F.fertig) F.fertig(); }
    }
    A.poseT -= dt; var f = C.S.figur, p = A.poseT > 0 ? A.pose : A.ruhe;
    if (p === 'tischNimm0') { f.setzePose({ armR: [-1.1, 0, -0.05], ellR: [-0.3, 0, 0], rumpf: [0.25, 0, 0], hoch: 0.8 }); } else f.setzePose(p);
    if (A.dann) { A.dann[0] -= dt; if (A.dann[0] <= 0) { var tu = A.dann[1]; A.dann = null; tu(); } }
    if (A.name === 'decken') {
      A.matsPose = (A.matsPose || 0) - dt; var mf = FAMILIE.figur('mats'); if (mf && A.matsPose > 0) mf.setzePose({ armL: [-1.2, 0, 0.1], ellL: [-0.3, 0, 0], armR: [-1.0, 0, -0.1], ellR: [-0.4, 0, 0], rumpf: [0.2, 0, 0], hoch: 0.8 });
      A.ringMat.opacity = 0.45 + 0.25 * Math.sin(A.t * 4); A.matsT -= dt;
      if (A.schritt < 3 && A.matsT <= 0) { A.matsT = MATS_TAKT; var L = []; A.liegt.forEach(function (l, n) { if (l < A.schritt) L.push(n); }); if (L.length > 1) lege(L[L.length - 1], true); }       // das letzte Stück lässt er dir
    } else {
      if (A.loeffel.visible && A.soll) { A.dreh = (A.dreh || 0) + (A.soll - (A.dreh || 0)) * Math.min(1, dt * 6); A.loeffel.position.set(Math.cos(A.dreh) * 0.07, 0.05, Math.sin(A.dreh) * 0.07); A.loeffel.rotation.set(Math.sin(A.dreh) * 0.3, 0, -Math.cos(A.dreh) * 0.3); A.misch.rotation.y = -A.dreh; }
      if (A.baeckt) ofenSchritt(dt);
    }
    if (A.ende) { A.ende -= dt; if (A.ende <= 0) { if (A.name === 'decken') endeDecken(); else endeBacken(); } }
  }

  // ---------- Knöpfe (aus js/haeuser.js) ----------
  function aktionen(vor, S, P) {
    if (S.reitet || P) return;
    var z = gleich(), ort = HAEUSER.essOrt(), T = ort === 'kueche' ? HAEUSER.KUECHENTISCH : HAEUSER.HOFTISCH, unten = !HAEUSER.stock();
    if (z && !istGedeckt(z) && unten) vor(T[0], T[1], 3.2, '🍽️ Den Tisch decken helfen', function () { starteDecken(ort, z); });
    if (d.stunde >= BACKEN[0] && d.stunde < BACKEN[1] && d.gebacken !== KALENDER.tag() && HAEUSER.offen('bauer') && unten) vor(HAEUSER.KUECHENTISCH[0], HAEUSER.KUECHENTISCH[1], 3.2, '🍪 Kekse backen helfen', starteBacken);
  }

  var API = {
    baue: function (ctx) { C = ctx; A = null; }, schritt: schritt, aktionen: aktionen, tipp: tipp, zeiger: zeiger, hinweis: hinweis, abbruch: abbruch, offen: function () { return !!A; },
    // Ist der Tisch schon gedeckt, obwohl noch nicht gegessen wird? Dann zeigt js/tisch.js Teller und Becher ohne Essen.
    vorgedeckt: function () { var z = gleich(); return z && istGedeckt(z) && !A ? z : null; },
    test: { stand: function () { return A; }, decken: starteDecken, backen: starteBacken, lege: lege, rein: rein, ruehre: ruehre, steche: steche, inDenOfen: inDenOfen, verziere: verziere, naschen: naschen }
  };
  return API;
})();
