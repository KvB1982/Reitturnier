// ============================================================
//  Gäste der Insel: das verirrte Fohlen und der Sommer der Pferdefamilie
//  Wunsch der Tochter: „Pferdefamilie und evtl. irgendwann freilassen“
//
//  1. Das verirrte Fohlen (STAND.daten.insel.pony = { phase, tag, name, tage, heute, frei })
//       'hafen'   Am Tag nach dem ersten Inselbesuch steht am Fährhafen ein kleines Wildfohlen ganz allein.
//       'hof'     Es bekommt ein Gehege neben dem Wagen der Tierärztin. Drei Tage lang: Verband, Flasche, streicheln.
//       'gesund'  Es will zu seiner Mama. Man nimmt es mit auf die Fähre, führt es zur Herde und macht den Strick ab.
//       'frei'    Es lebt wieder bei der Herde. Bei jedem Besuch kommt es zum Steg gelaufen und erkennt einen wieder.
//  2. Sommer auf der Insel (STAND.daten.insel.sommer = { stute, kind, hengst, seit, meins, ersatz })
//       Mama, Fohlen und wenn man will auch Papa laufen an der Lagune frei herum. Heimholen kann man sie jederzeit:
//       auf der Insel, bei Hinnerk am Hafen oder an der leeren Box. Niemand geht dabei verloren.
//
//  Zum Ausprobieren: INSELGAESTE.test.phase('hof'), INSELGAESTE.test.gesund(), INSELGAESTE.test.sommer(true)
// ============================================================
var INSELGAESTE = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var PFLEGETAGE = 3;                              // so viele Tage dauert es, bis das Fohlen gesund ist
  var FUND = { x: -407.5, z: 233.2 };              // hier steht es am Hafen (Meter im Ausritt)
  var GEHEGE = [32.4, 4.7, 39.6, 10.3];            // auf dem Hof: x0, z0, x1, z1 (neben der Tierärztin)
  var TOR = { x: 32.4, z: 8.7 };                   // Tor im Westen, 1,8 m breit
  var GROSS = 0.6, GROSS_MAX = 0.92, WAECHST = 40; // Größe am Anfang, höchstens, und in wie vielen Tagen es so weit wächst
  var FREILASSEN = 24;                             // so nah (Meter) muss man mit dem Fohlen an die Herde heran
  var VERTRAUT = 15;                               // so viel Vertrauen schenkt die Herde, wenn man das Fohlen zurückbringt
  var LOHN = { pflege: 3, frei: 20, heim: 0 };
  var MAMA = 'bernstein';                          // die Mama vom Fohlen in der Herde (js/insel.js)
  var NAMEN = ['Wölkchen', 'Keks', 'Welle', 'Funkel', 'Strolch', 'Sandy', 'Pünktchen', 'Mogli', 'Flocke'];

  var H = null, esc = function (t) { return KERN.esc(t); };
  function winkel(w) { return Math.atan2(Math.sin(w), Math.cos(w)); }
  function tag() { return KALENDER.tag(); }
  function stunde() { return KALENDER.stunde(); }
  function I() { return INSEL.daten(); }
  function pony() { return I().pony || null; }
  function phase() { var p = pony(); return p ? p.phase : null; }
  function name() { var p = pony(); return p && p.name ? p.name : 'das Fohlen'; }
  function gross() { var p = pony(); return Math.min(GROSS_MAX, GROSS + (GROSS_MAX - GROSS) * Math.max(0, tag() - (p.tag || tag())) / WAECHST); }

  // ============================================================
  //  DAS FOHLEN: Form, Verband, einfache Bewegung
  // ============================================================
  function baueFohlen(szene, mitVerband) {
    var t = HERDE.bauePferd({ fell: 'palomino', saat: 77 }); t.setzeSattel(false); t.setzeZaum(false); t.wurzel.scale.setScalar(gross());
    if (mitVerband) {                              // der Verband sitzt am linken Vorderbein und bewegt sich mit dem Knochen mit
      t.wurzel.updateMatrixWorld(true);
      var b = t.knochen.forearmL, u = t.knochen.handL;
      if (b && u) {
        var a = b.getWorldPosition(new THREE.Vector3()), e = u.getWorldPosition(new THREE.Vector3()), g = new THREE.Group(), s = gross();
        var K = FORMEN.Kleber(), l = a.distanceTo(e) / s; K.farbe(0xffffff).walze(0.068, 0.062, l * 0.66, 0, 0, 0, 12); K.farbe(0xe2574c).kasten(0.012, 0.09, 0.03, 0.069, 0.02, 0).kasten(0.012, 0.03, 0.09, 0.069, 0.02, 0);
        for (var i = -1; i <= 1; i++) K.farbe(0xdfe3e6).walze(0.071, 0.07, 0.012, 0, i * l * 0.2, 0, 12);
        g.add(K.netz()); szene.add(g); g.position.lerpVectors(a, e, 0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(e).normalize()); g.scale.setScalar(s); g.updateMatrixWorld(true); b.attach(g); t.verband = g;
      }
    }
    szene.add(t.wurzel); return t;
  }
  // Ein Schritt für ein Tier, das wir selbst bewegen: läuft zu [x, z] und dreht sich dort zu „schau“. true = ist da
  function laufe(P, x, z, tempo, schau, dt) {
    var dx = x - P.x, dz = z - P.z, w = Math.hypot(dx, dz), v = w < 0.2 ? 0 : Math.min(tempo, 0.3 + w * 1.3);
    P.tempo += (v - P.tempo) * Math.min(1, dt * 4); if (!v) P.tempo = 0;
    var ziel = w > 0.4 ? Math.atan2(dx, dz) : schau;
    if (ziel !== null && ziel !== undefined) P.kurs += winkel(ziel - P.kurs) * Math.min(1, dt * 4);
    P.x += Math.sin(P.kurs) * P.tempo * dt; P.z += Math.cos(P.kurs) * P.tempo * dt;
    return !v;
  }
  function zeige(P, dt, lahm, y) {
    var s = P.gross, art = P.tempo < 0.12 ? 'steh' : P.tempo < 1.9 ? 'schritt' : P.tempo < 4.4 ? 'trab' : 'galopp';
    P.phase += P.tempo * dt * Math.PI * 2 / ((art === 'galopp' ? 4.19 : art === 'trab' ? 2.9 : 1.9) * s);
    P.kopf += (P.kopfZiel - P.kopf) * Math.min(1, dt * 2.5);
    P.tier.wurzel.position.set(P.x, y || 0, P.z); P.tier.wurzel.rotation.set(0, P.kurs, 0);
    P.tier.setzeKopfTief(P.kopf + (lahm && P.tempo > 0.1 ? Math.max(0, Math.sin(P.phase)) * 0.22 : 0));      // ein lahmes Pferd nickt bei jedem Schritt mit dem Kopf
    P.tier.bewege(art, P.phase, 1, -1, dt);
  }
  function tierNeu(t, x, z, kurs) { return { tier: t, x: x, z: z, kurs: kurs, tempo: 0, phase: 0, kopf: 0, kopfZiel: 0, ziel: null, warte: 2, gross: gross() }; }

  // ============================================================
  //  1a. AM HAFEN: gefunden! (gerufen aus js/hafen.js)
  // ============================================================
  var A = null;                                    // { o: { szene, hoehe }, P: das Fohlen, C: Karten und Tipps vom Ausritt }
  function schaueFund() {                          // Am Tag nach dem ersten Besuch ist es da
    var D = I();
    if (!D.pony && D.erster && tag() > D.erster) { D.pony = { phase: 'hafen', tag: tag(), tage: 0 }; STAND.speichere(); }
  }
  function hafenBaue(o) { A = { o: o, P: null, nah: false }; }
  function hafenStart(c) { if (A) { A.C = c; A.nah = false; } }
  function hafenSchritt(dt, x, z) {
    if (!A) return;
    var da = phase() === 'hafen' && Math.hypot(x - FUND.x, z - FUND.z) < 160;
    if (!da) { if (A.P) { A.o.szene.remove(A.P.tier.wurzel); A.P = null; } return; }
    if (!A.P) A.P = tierNeu(baueFohlen(A.o.szene, false), FUND.x, FUND.z, 0.9);
    var P = A.P, d = Math.hypot(x - P.x, z - P.z);
    P.kopfZiel = d < 14 ? 0 : 0.35 + 0.25 * Math.sin(performance.now() / 2600);
    laufe(P, FUND.x, FUND.z, 0.8, d < 14 ? Math.atan2(x - P.x, z - P.z) : 0.9, dt); zeige(P, dt, true, A.o.hoehe(P.x, P.z));
    if (d < 26 && !A.nah && A.C) { A.nah = true; SOUND.spiel('wiehern', 0.5, 1.5, 0.2); A.C.tipp('🐴 Da steht ein kleines Fohlen ganz allein! Geh langsam und zu Fuß zu ihm hin.', 8); }
  }
  function hafenAktion(x, z, zuFuss) {
    if (!A || !A.P || !A.C || Math.hypot(x - A.P.x, z - A.P.z) > (zuFuss ? 3 : 6)) return null;
    if (!zuFuss) return { text: '🤫 Leise sein', tun: function () { A.C.tipp('Steig erst ab. Vor einem großen Pferd hat das Fohlen Angst.', 5); } };
    return { text: '🖐️ Das Fohlen beruhigen', tun: function () {
      A.C.pose('streicheln', 2.4); SOUND.spiel('brummeln', 0.6, 1.5, 0.3);
      A.C.karte('<div class="klein">Am Fährhafen</div><h2>🐴 Ein verirrtes Wildfohlen</h2><div class="details">Es zittert ein bisschen und hält das Vorderbein hoch. Hinnerk kratzt sich am Kopf: „Das ist heute Nacht wohl bei mir an Bord geschlichen, dem Heu nach. Und beim Aussteigen ist es gestolpert.“<br><br>' +
        'Du rufst die Tierärztin an. „Allein darf es so nicht zurück“, sagt sie. „Ich hole es mit dem Anhänger ab. Bei euch auf dem Hof kann es gesund werden.“</div>',
        [{ text: '🚐 Ja, es kommt zu uns!', aktion: function () { var p = pony(); p.phase = 'hof'; p.tag = tag(); p.heute = null; p.tage = 0; STAND.speichere(); A.C.zu(); KERN.klang('perfekt'); KERN.meldung('🐴 Das Fohlen fährt zu euch auf den Hof', 'perfekt'); A.C.tipp('Das Fohlen wohnt jetzt in einem Gehege neben der Tierärztin. Besuch es dort!', 8); } }]);
    } };
  }
  // Was Hinnerk an seiner Fahrkarten-Theke noch anbietet (js/hafen.js): zusätzliche Knöpfe
  function hafenKnoepfe(C) {
    var k = [], F = familie(), S = I().sommer;
    if (S) k.push({ text: '🏠 Die Pferdefamilie nach Hause holen', klasse: 'zweit', aktion: function () { C.zu(); holeHeim(); } });
    else if (F && I().besuche) k.push({ text: '🌾 Sommer auf der Insel für ' + esc(F.stuteName) + ' und ' + esc(F.name), klasse: 'zweit', aktion: function () { frageSommer(F, C); } });
    return k;
  }
  function hafenText() { return phase() === 'gesund' ? '<div class="details" style="margin-top:8px">🐴 <b>' + esc(name()) + '</b> steht schon an Bord und spitzt die Ohren. Heute geht es nach Hause!</div>' : ''; }

  // ============================================================
  //  1b. AUF DEM HOF: Gehege und Pflege (gerufen aus js/hof.js)
  // ============================================================
  var G = null, waende = [], P = null, torDreh = null, pose = null, poseZeit = 0, halt = null, flasche = null, pruefe = 0, herz = null;
  var PFLEGE_TUN = [
    { id: 'verband', text: '🩹 Den Verband wechseln', pose: 'pfluecken', sek: 3, ton: 'brummeln', gut: ['🩹 Frischer Verband! Das Bein ist noch dick.', '🩹 Frischer Verband! Das Bein ist schon viel dünner.', '🩹 Der letzte Verband! Es tritt wieder ganz auf.'] },
    { id: 'flasche', text: '🍼 Die Flasche geben', pose: 'flasche', sek: 4, ton: 'apfel', gut: ['🍼 Erst traut es sich nicht. Dann trinkt es alles leer!', '🍼 Schluck, schluck, schluck: leer!', '🍼 Es stupst schon ungeduldig an die Flasche.'] },
    { id: 'streicheln', text: '🖐️ Ganz ruhig streicheln', pose: 'streicheln', sek: 3, ton: 'brummeln', gut: ['🖐️ Es zittert nicht mehr.', '🖐️ Es legt den Kopf auf deinen Arm.', '🖐️ Es kommt von allein zu dir und brummelt.'] }
  ];
  function heute() { var p = pony(); if (!p.heute || p.heute.tag !== tag()) p.heute = { tag: tag() }; return p.heute; }
  function offen() { var h = heute(); return PFLEGE_TUN.filter(function (T) { return !h[T.id]; }); }
  function baueGehege() {
    if (G) return;
    G = new THREE.Group(); H.szene.add(G); var g = GEHEGE, w = 0x9a6a3c;
    function zaun(a, b) { G.add(BAU.zaun([a, b], { farbe: w })); wand([Math.min(a[0], b[0]) - 0.1, Math.min(a[1], b[1]) - 0.1, Math.max(a[0], b[0]) + 0.1, Math.max(a[1], b[1]) + 0.1]); }
    zaun([g[0], g[1]], [g[2], g[1]]); zaun([g[2], g[1]], [g[2], g[3]]); zaun([g[2], g[3]], [g[0], g[3]]); zaun([g[0], g[1]], [g[0], TOR.z - 0.9]); zaun([g[0], TOR.z + 0.9], [g[0], g[3]]);
    torDreh = new THREE.Group(); torDreh.position.set(TOR.x, 0, TOR.z - 0.85); G.add(torDreh);
    var T = FORMEN.Kleber().farbe(0xb98a55); [0.4, 0.72, 1.04].forEach(function (y) { T.kasten(0.05, 0.1, 1.64, 0, y, 0.85, 0.015); }); [0.06, 1.64].forEach(function (z) { T.kasten(0.07, 0.86, 0.09, 0, 0.72, z, 0.015); }); torDreh.add(T.netz());
    // ein kleiner Unterstand: vier Pfosten, Rückwand und ein schräges Dach, darunter dickes Stroh
    var K = FORMEN.Kleber(), x0 = g[2] - 2.9, x1 = g[2] - 0.35, z0 = g[1] + 0.35, z1 = g[1] + 2.5, i; K.farbe(0x7a5232);
    [[x0, z0, 2.25], [x1, z0, 2.25], [x0, z1, 1.95], [x1, z1, 1.95]].forEach(function (p) { K.kasten(0.12, p[2], 0.12, p[0], p[2] / 2, p[1]); });
    for (i = 0; i < 9; i++) K.farbe(i % 2 ? 0xa8733f : 0x9c6a39).kasten((x1 - x0) / 9 - 0.015, 1.9, 0.04, x0 + (i + 0.5) * (x1 - x0) / 9, 1.0, z0 - 0.02);
    K.an({ x: (x0 + x1) / 2, y: 2.18, z: (z0 + z1) / 2, dx: 0.138 }, function () { for (i = 0; i < 7; i++) K.farbe(i % 2 ? 0xb5533c : 0xa94a35).kasten(3.0, 0.05, 0.4, 0, 0.02 * (i % 2), -1.2 + i * 0.4); });
    G.add(K.netz());
    STREU.buendel(G, x0 + 0.8, z0 + 0.9, 0.02); STREU.buendel(G, x0 + 1.5, z0 + 1.1, 0.05); STREU.buendel(G, x0 + 1.1, z0 + 1.5, 0.03);
    MODELLE3D.setze('wassertrog', G, { x: g[2] - 0.6, z: g[3] - 1.3, masse: [0.6, 0.45, 1.2] });
    var s = BAU.wegweiser('🩹 Pflegefohlen vom Meer', { hoehe: 0.26, fuss: 1.15 }); s.position.set(TOR.x - 0.12, 0, g[1] + 1.4); s.rotation.y = -Math.PI / 2; G.add(s);
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (p) { wand([p[0] - 0.1, p[1] - 0.1, p[0] + 0.1, p[1] + 0.1]); });
  }
  function wand(r) { waende.push(r); H.waende.push(r); }
  function raeume() {
    if (G) { H.szene.remove(G); G = null; torDreh = null; } waende.forEach(function (w) { var i = H.waende.indexOf(w); if (i >= 0) H.waende.splice(i, 1); }); waende = [];
    if (P) { H.szene.remove(P.tier.wurzel); P = null; } if (flasche) flasche.visible = false; pose = null; halt = null;
  }
  function stelleHof() {                           // passt der Hof zum Spielstand?
    var ph = phase(), soll = ph === 'hof' || ph === 'gesund';
    if (!soll) { if (G) raeume(); } else {
      baueGehege();
      if (P && P.tier.verband && ph === 'gesund') { H.szene.remove(P.tier.wurzel); var alt = P; P = tierNeu(baueFohlen(H.szene, false), alt.x, alt.z, alt.kurs); }
      if (!P) P = tierNeu(baueFohlen(H.szene, ph === 'hof'), 37.8, 7.9, -Math.PI / 2);
    }
    stelleFamilie();
  }
  function schritt(dt, frei) {
    if (!H) return;
    if (frei) { pruefe -= dt; if (pruefe <= 0) { pruefe = 1; schaueNach(); } }
    if (pose) { if (bereit || (warteZeit -= dt) < 0) poseZeit -= dt; H.S.x = halt[0]; H.S.z = halt[1]; H.S.kurs = halt[2]; H.S.tempo = 0; if (poseZeit <= 0) fertigGepflegt(); }
    if (!P) return;
    var S = H.S, g = GEHEGE, d = Math.hypot(S.x - P.x, S.z - P.z), p = pony(), drin = S.x > g[0] - 1.6 && S.x < g[2] && S.z > g[1] && S.z < g[3], zutraulich = p.tage >= 1 || (p.heute && p.heute.streicheln);
    if (torDreh) torDreh.rotation.y += ((Math.hypot(S.x - TOR.x, S.z - TOR.z) < 2.2 && !S.reitet ? -1.7 : 0) - torDreh.rotation.y) * Math.min(1, dt * 4);
    if (pose) {                                    // beim Pflegen stellt es sich zurecht: für die Flasche von vorn, sonst mit der Seite
      P.ziel = null; P.warte = 2; P.kopfZiel = 0;
      var seite = pose === 'flasche' ? 0 : 1, vorn = !seite ? 0 : pose === 'pfluecken' ? 0.3 : 0.52, quer = !seite ? 1.32 : pose === 'pfluecken' ? 0.72 : 0.56, soll = winkel(halt[2] + (seite ? Math.PI / 2 : Math.PI)), q = Math.min(1, dt * 3.2);
      var zx = halt[0] + Math.sin(halt[2]) * quer - Math.sin(soll) * vorn, zz = halt[1] + Math.cos(halt[2]) * quer - Math.cos(soll) * vorn, l = Math.hypot(zx - P.x, zz - P.z), dreh = winkel(soll - P.kurs);
      P.x += (zx - P.x) * q; P.z += (zz - P.z) * q; P.kurs += dreh * q; P.tempo = l > 0.06 || Math.abs(dreh) > 0.12 ? 0.7 : 0; if (!P.tempo) bereit = true;
    } else if (drin && d < 3.2) { P.kopfZiel = 0; P.ziel = null; P.warte = 2; P.tempo = 0; P.kurs += winkel(Math.atan2(S.x - P.x, S.z - P.z) - P.kurs) * Math.min(1, dt * 3); }
    else if (drin && zutraulich && !S.fuehrt) { var w = Math.atan2(P.x - S.x, P.z - S.z); P.kopfZiel = 0; laufe(P, klemme(S.x + Math.sin(w) * 1.5, 0), klemme(S.z + Math.cos(w) * 1.5, 1), p.phase === 'gesund' ? 3 : 1.2, null, dt); }
    else {
      P.warte -= dt;
      if (P.warte <= 0) { var munter = p.phase === 'gesund' || p.tage >= 2; P.warte = munter ? 2.5 + Math.random() * 5 : 8 + Math.random() * 9; P.ziel = [g[0] + 1.6 + Math.random() * (g[2] - g[0] - 3.2), g[1] + 3.2 + Math.random() * (g[3] - g[1] - 4.4)]; P.flott = munter && Math.random() < 0.5 ? 2.9 : 0.9; }
      if (P.ziel) { if (laufe(P, P.ziel[0], P.ziel[1], P.flott || 0.9, null, dt)) P.ziel = null; P.kopfZiel = 0; } else { P.tempo = 0; P.kopfZiel = P.warte > 1.2 ? 0.9 : 0; }
    }
    zeige(P, dt, p.phase === 'hof' && p.tage < 2, 0);
    if (herz && herz.visible) { herz.userData.t += dt; herz.position.y = 1.9 + herz.userData.t * 0.4; if (herz.userData.t > 2.4) herz.visible = false; }
    if (pose === 'flasche' && bereit) zeigeFlasche(); else if (flasche) flasche.visible = false;
  }
  function klemme(v, achse) { return Math.max(GEHEGE[achse] + 0.9, Math.min(GEHEGE[achse + 2] - 0.9, v)); }
  function zeigeFlasche() {
    if (!flasche) { var K = FORMEN.Kleber(); K.farbe(0xffffff).walze(0.05, 0.055, 0.2, 0, 0, 0, 12); K.farbe(0xe08a5a).walze(0.018, 0.035, 0.08, 0, 0.14, 0, 10); flasche = K.netz(); H.szene.add(flasche); }
    // Die Flasche liegt in der Hand, und der Sauger zeigt zum Maul
    var v = (P.tier.knochen.jaw001 || P.tier.knochen.skull).getWorldPosition(new THREE.Vector3()), h = H.S.figur.gelenke.handR.getWorldPosition(new THREE.Vector3()); flasche.visible = true;
    v.x += Math.sin(P.kurs) * 0.08; v.z += Math.cos(P.kurs) * 0.08; v.y -= 0.04; var zu = v.clone().sub(h).normalize(); flasche.position.copy(h).addScaledVector(zu, 0.06); flasche.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), zu);
  }
  var dran = null, bereit = false, warteZeit = 0;
  function posiere(art, sek) { pose = art; poseZeit = sek; bereit = false; warteZeit = 2.5; halt = [H.S.x, H.S.z, Math.atan2(P.x - H.S.x, P.z - H.S.z)]; }
  function pflege(T) { dran = T; posiere(T.pose, T.sek); SOUND.spiel(T.ton, 0.6, 1.4, 0.2); }
  function fertigGepflegt() {
    var T = dran, p = pony(), h = heute(); pose = null; halt = null; dran = null; if (!T || !p) return;
    h[T.id] = true; KERN.meldung(T.gut[Math.min(2, p.tage)], 'perfekt'); KERN.klang('gut');
    if (!herz) { herz = BAU.schwebeText('💛', 0.5, { schrift: 60, grund: null }); H.szene.add(herz); } if (P) { herz.position.set(P.x, 1.9, P.z); herz.userData.t = 0; herz.visible = true; }
    if (!offen().length) {
      p.tage++; p.letzt = tag(); STAND.belohne(LOHN.pflege, 'Pflegefohlen');
      H.karte('<h2>💛 ' + esc(name()) + ' geht es besser</h2><div class="details">' + (p.tage < PFLEGETAGE ? 'Für heute ist alles getan. Jetzt braucht ' + esc(name()) + ' Ruhe.<br><br>Pflegetage: <b>' + '💛'.repeat(p.tage) + '🤍'.repeat(PFLEGETAGE - p.tage) + '</b><br>Komm morgen wieder.' : 'Der Verband kann morgen ab. Die Tierärztin schaut gleich in der Früh noch einmal nach.<br><br><b>' + '💛'.repeat(PFLEGETAGE) + '</b>') + '</div>', [{ text: 'Schlaf gut, ' + esc(name()) + '!', aktion: H.frei }], true);
    }
    STAND.speichere();
  }
  function schaueNach() {
    schaueFund(); var p = pony(); if (!p) { stelleFamilie(); return; }
    if (p.phase === 'hof' && p.tage >= PFLEGETAGE && p.letzt < tag() && stunde() >= 7 && Math.hypot(H.S.x - 36, H.S.z - 7) < 14) {
      p.phase = 'gesund'; STAND.speichere(); stelleHof(); KERN.klang('fanfare');
      H.karte('<div class="klein">Die Tierärztin</div><h2>🎉 ' + esc(name()) + ' ist gesund!</h2><div class="details">„Schau, wie es hüpft! Das habt ihr toll gemacht.“ Sie wird ein bisschen leiser. „Es schaut immer zum Fluss hinüber. Seine Mama wartet auf der Insel.“<br><br>' +
        'Ein Wildpferd gehört zu seiner Herde. Fahr zum <b>Fährhafen</b> und bring ' + esc(name()) + ' <b>nach Hause</b>. Die Tierärztin fährt es zum Schiff, sobald du dort bist.<br><br><small>Du hast keine Eile. ' + esc(name()) + ' wartet gern noch ein paar Tage bei dir.</small></div>', [{ text: 'Das machen wir', aktion: H.frei }], true);
    }
    stelleHof();
  }
  function aktionen(vor, S, gefuehrt) {
    aktionSommer(vor, S, gefuehrt);
    if (!P || S.reitet || pose) return;
    var p = pony(), d = Math.hypot(S.x - P.x, S.z - P.z);
    if (gefuehrt) { if (Math.hypot(S.x - TOR.x, S.z - TOR.z) < 3) vor(TOR.x, TOR.z, 3, null, null, 'Bring erst dein Pferd weg. Dem Fohlen ist es sonst zu eng.'); return; }
    if (d > 3.2) return;
    if (!p.name) { vor(P.x, P.z, 3.2, '✏️ Dem Fohlen einen Namen geben', frageName); return; }
    if (p.phase === 'gesund') { vor(P.x, P.z, 3.2, '🖐️ ' + name() + ' streicheln', function () { posiere('streicheln', 2.4); dran = null; SOUND.spiel('brummeln', 0.6, 1.4, 0.2); }); return; }
    var o = offen(); if (o.length && p.tage < PFLEGETAGE) vor(P.x, P.z, 3.2, o[0].text, function () { pflege(o[0]); });
    else vor(P.x, P.z, 3.2, null, null, '💤 ' + name() + ' ist satt und müde. Komm morgen wieder.');
  }
  function frageName() {
    var l = NAMEN.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    H.karte('<h2>✏️ Wie soll es heißen?</h2><div class="details">Das kleine Wildfohlen schaut dich mit großen Augen an.<br><input id="ponyName" type="text" maxlength="14" placeholder="Eigener Name" style="font-size:1.1em;padding:6px 10px;border-radius:8px;border:1px solid #c9a96e;margin-top:6px"></div>',
      [{ text: '✏️ Mein Name', aktion: function () { var e = document.getElementById('ponyName'), n = e ? e.value.replace(/[<>&"]/g, '').trim().slice(0, 14) : ''; if (!n) { KERN.meldung('Schreib einen Namen in das Feld.', 'knapp'); return; } nenne(n); } }].concat(l.map(function (n) { return { text: n, klasse: 'zweit', aktion: function () { nenne(n); } }; })), true);
  }
  function nenne(n) { pony().name = n; STAND.speichere(); H.frei(); KERN.klang('perfekt'); KERN.meldung('🐴 Hallo, ' + n + '!', 'perfekt'); }
  function hinweis() {
    var p = pony(); if (!p) return null;
    if (p.phase === 'hafen') return '📞 Hinnerk hat angerufen: Am Fährhafen steht ein fremdes Fohlen ganz allein! Auf der Landkarte siehst du, wo.';
    if (p.phase === 'gesund') return '⛴️ ' + name() + ' möchte nach Hause. Am Fährhafen wartet das Schiff zur Insel.';
    if (p.phase === 'hof' && p.tage < PFLEGETAGE && offen().length) return p.name ? '🩹 ' + name() + ' braucht dich noch: ' + offen().map(function (T) { return { verband: 'Verband', flasche: 'Flasche', streicheln: 'Streicheln' }[T.id]; }).join(', ') + '. Das Gehege ist neben der Tierärztin.' : '🐴 Das kleine Wildfohlen ist da! Es steht im Gehege neben der Tierärztin.';
    return p.phase === 'hof' && p.tage >= PFLEGETAGE && p.letzt < tag() ? '🩺 Die Tierärztin wartet am Fohlengehege auf dich.' : null;
  }
  function marke() { var p = pony(); return P && p.phase === 'hof' && (p.tage < PFLEGETAGE && offen().length || p.tage >= PFLEGETAGE && p.letzt < tag()) && Math.hypot(H.S.x - P.x, H.S.z - P.z) > 4 ? { x: P.x, z: P.z, art: 'ding' } : null; }
  // Einträge für den Kalender und Marken für die Landkarte (js/termine.js)
  function termin(t) {
    if (t !== tag()) return null; var p = pony(), k = LAND.KAI; if (!p) return null;
    if (p.phase === 'hafen') return { uhr: 8, bis: 20, bild: '🐴', text: 'Am Fährhafen steht ein fremdes Fohlen', ort: 'Fährhafen', karte: [FUND.x, FUND.z], pin: '❗', name: 'Fremdes Fohlen' };
    if (p.phase === 'gesund') return { uhr: 8, bis: 20, bild: '⛴️', text: esc(name()) + ' zur Insel zurückbringen', ort: 'Fährhafen', karte: [k.x, k.z - 8], pin: '❗', name: esc(name()) + ' heimbringen' };
    if (p.phase === 'hof' && p.tage < PFLEGETAGE) return { uhr: 8, bis: 21, bild: '🩹', text: 'Das Pflegefohlen versorgen: Verband, Flasche, streicheln', ort: 'Gehege neben der Tierärztin', fertig: !offen().length };
    return null;
  }

  // ============================================================
  //  2. SOMMER AUF DER INSEL: wer weg ist, steht nicht auf dem Hof
  // ============================================================
  function sommer() { return I().sommer || null; }
  function fort(id) { var s = sommer(); return !!s && (s.stute === id || s.kind === id); }
  function hengstFort(id) { var s = sommer(); return !!s && s.hengst === id; }
  function familie() {                             // nur wenn das Fohlen auf der Welt ist, einen Namen hat und das Hoffest vorbei ist
    var F = PAPA.familie(), z = STAND.daten.zucht || {}; if (!F) return null;
    if ((z.stute === F.stute || z.fohlen === F.kind) && z.phase && z.phase !== 'fertig') return null;
    return PFERDE.alter(F.kind) >= 1 ? F : null;
  }
  function frageSommer(F, C) {
    var da = C.pferd(), wer = da.da && da.def && (da.def.id === F.stute || da.def.id === F.kind) ? da.name : null;
    if (wer) { C.karte(HAFEN.rede(HAFEN.FAEHRMANN, 'Dann hast du ja kein Pferd mehr für den Heimweg! Komm lieber mit einem anderen Pferd oder zu Fuß wieder. ' + esc(wer) + ' holen wir dann vom Hof.'), [{ text: 'Gute Idee', aktion: C.zu }]); return; }
    function los(mitPapa) { return function () { schicke(F, mitPapa); C.zu(); }; }
    C.karte('<div class="klein">Ferien für Pferde</div><h2>🌾 Sommer auf der Insel</h2><div class="details">' + esc(F.stuteName) + ' und ' + esc(F.name) + ' dürfen auf der Insel <b>ganz frei</b> laufen: grasen, baden, galoppieren. Hinnerk schaut jeden Tag nach ihnen.<br><br>' +
      'Ihr könnt sie besuchen, und ihr holt sie wieder nach Hause, <b>wann immer ihr wollt</b>. Auch Papa ' + esc(F.hengst.name) + ' aus dem Gestüt darf mit.' + (STAND.istMeins(F.stute) || STAND.istMeins(F.kind) ? '<br><br><small>Solange kümmerst du dich um ein anderes Pferd aus dem Stall. Danach ist ' + esc(PFERDE.hol(STAND.meins()).name) + ' wieder dein Pferd.</small>' : '') + '</div>',
      [{ text: '💕 Alle drei: Mama, Papa und ' + esc(F.name), aktion: los(true) }, { text: 'Nur Mama und ' + esc(F.name), klasse: 'zweit', aktion: los(false) }, { text: 'Lieber nicht', klasse: 'zweit', aktion: C.zu }]);
  }
  function schicke(F, mitPapa) {
    var D = I(), d = STAND.daten, s = D.sommer = { stute: F.stute, kind: F.kind, hengst: mitPapa ? F.hengst.id : null, seit: tag() };
    if (F.stute === d.meins || F.kind === d.meins) {      // das eigene Pferd macht Ferien: so lange ist ein anderes „deins“
      var e = PFERDE.stall().filter(function (p) { return p.id !== F.stute && p.id !== F.kind; }), g = e.filter(function (p) { return p.id === d.gewaehlt; })[0] || e[0];
      s.meins = d.meins; s.ersatz = g.id; d.meins = g.id;
    }
    if (fort(d.gewaehlt)) d.gewaehlt = d.meins;
    if (mitPapa && d.papa && d.papa.da === F.hengst.id) { d.papa.da = null; d.papa.war = tag(); d.papa.offen = false; }      // war er gerade bei uns zu Besuch, fährt er von hier mit
    if (mitPapa && d.papa) d.papa.tipp = true;            // jetzt kennt das Fohlen seinen Papa ja
    STAND.speichere(); KERN.klang('fanfare'); KERN.meldung('⛴️ ' + F.stuteName + ' und ' + F.name + ' fahren in den Sommer!', 'perfekt');
    var er = s.ersatz ? PFERDE.hol(s.ersatz) : null, em = s.meins ? PFERDE.hol(s.meins) : null;
    if (A && A.C) A.C.tipp('Hinnerk holt sie mit dem Anhänger ab. Fahr mit, dann kannst du ihnen beim Baden zusehen!' + (er ? ' Solange ' + (em ? em.name : 'dein Pferd') + ' Ferien macht, ist ⭐ ' + er.name + ' dein Pferd. Danach tauscht ihr zurück.' : ''), er ? 12 : 8);
  }
  function holeHeim() {
    var D = I(), s = D.sommer, d = STAND.daten; if (!s) return;
    var m = PFERDE.hol(s.stute), k = PFERDE.hol(s.kind);
    D.sommer = null; if (s.meins && d.meins === s.ersatz) d.meins = s.meins;
    STAND.versorge(STAND.pferd(s.stute)); STAND.speichere(); KERN.klang('perfekt');
    KERN.meldung('🏠 ' + (m ? m.name : 'Mama') + ' und ' + (k ? k.name : 'das Fohlen') + ' sind wieder zu Hause im Stall' + (s.hengst ? ', Papa ist im Gestüt' : '') + '.', 'perfekt');
    if (H) stelleFamilie();
  }
  // Auf dem Hof: Pferde auf der Insel sind weg, zurückgekommene stehen in ihrer Box
  function stelleFamilie() {
    var geaendert = false;
    H.pferde.forEach(function (Q) {
      if (fort(Q.def.id)) { if (!Q.aufInsel) { if (H.S.fuehrt === Q || Q.ort === 'geritten') return; if (Q.ort === 'kind') { return; } Q.aufInsel = true; geaendert = true; } Q.ort = 'fort'; Q.tempo = 0; Q.tier.wurzel.visible = false; }
      else if (Q.aufInsel) { Q.aufInsel = false; geaendert = true; if (Q.ort === 'fort') { H.inBox(Q); Q.tier.wurzel.visible = true; } }
    });
    if (geaendert) { H.pferde.forEach(function (Q) { H.zeigeZustand(Q, true); }); if (H.zeigeMeins) H.zeigeMeins(); }
  }
  function aktionSommer(vor, S, gefuehrt) {
    var s = sommer(); if (!s || S.reitet || gefuehrt) return;
    H.pferde.forEach(function (Q) { if (Q.aufInsel && Q.box && Math.hypot(S.x - Q.box.xc, S.z - Q.box.zVorn) < 1.9) vor(Q.box.xc, Q.box.zVorn, 1.9, '🏠 ' + Q.def.name + ' von der Insel holen', fragHeim); });
  }
  function fragHeim() {
    var s = sommer(), m = PFERDE.hol(s.stute), k = PFERDE.hol(s.kind), t = tag() - s.seit;
    H.karte('<h2>🏝️ Ferien auf der Insel</h2><div class="details">' + esc(m.name) + ' und ' + esc(k.name) + ' sind ' + (t < 1 ? 'seit heute' : 'seit ' + t + (t === 1 ? ' Tag' : ' Tagen')) + ' auf der Insel der Wildpferde. Hinnerk sagt, es geht ihnen prima.<br><br>Sollen sie wieder nach Hause kommen?</div>',
      [{ text: '🏠 Ja, holt sie heim', aktion: function () { H.frei(); holeHeim(); } }, { text: 'Sie dürfen noch bleiben', klasse: 'zweit', aktion: H.frei }], true);
  }

  // ============================================================
  //  3. AUF DER INSEL (hängt in WELTEN.insel.gaeste)
  // ============================================================
  var W = WELTEN.insel, T = W.teile, F0 = null, fam = [], strick = null, ruheZeit = 0, treff = null, ort = null, getan = {};
  // zwei Lieblingsplätze der Pferdefamilie: die Wiese an der Lagune und das flache Wasser davor
  var PLATZ = [[T.LAGUNE.x - T.LAGUNE.rx - 9, T.LAGUNE.z - 4], [T.LAGUNE.x - T.LAGUNE.rx + 7, T.LAGUNE.z + 3], [T.LAGUNE.x - T.LAGUNE.rx - 22, T.LAGUNE.z - 16]];
  function macheTier(tier, g, n) {
    var Q = { tier: tier, name: n, L: { gross: g < 1 ? g : 0 }, gross: g, kopf: 0.5, kopfZiel: 1, ruhe: 2 + Math.random() * 6, lenk: 0 };
    tier.wurzel.scale.setScalar(g); Q.R = REITEN.neu(tier, { hufBoden: T.hufBoden, hoehe: T.hoehe, grenze: T.grenzePferd, herde: true, drehung: 2.4, beschleunigung: 6, laut: 0.35 }); Q.R.wild = true;
    Q.schild = BAU.schwebeText(n, 0.3, { schrift: 38 }); Q.schild.position.y = (g < 1 ? 1.98 : 2.75) / g; Q.schild.scale.multiplyScalar(1 / g); Q.schild.visible = false; tier.wurzel.add(Q.schild);
    return Q;
  }
  function nackt(fell, saat) { var t = HERDE.bauePferd({ fell: fell, saat: saat }); t.setzeFell && typeof fell === 'string' && t.setzeFell(fell); t.setzeSattel(false); t.setzeZaum(false); return t; }
  function baue() {
    var Z = W.zustand(), ph = phase(), s = sommer(); F0 = null; fam = []; treff = null; ort = 0; getan = {}; ruheZeit = 0;
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)); strick = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x7a4a2a })); strick.frustumCulled = false; strick.visible = false; Z.szene.add(strick);
    if (ph === 'gesund' || ph === 'frei') {
      F0 = macheTier(baueFohlen(Z.szene, false), gross(), name()); F0.was = ph === 'gesund' ? 'bord' : 'kommt'; F0.t = 0;
      if (ph === 'gesund') { Z.szene.remove(F0.tier.wurzel); Z.boot.add(F0.tier.wurzel); F0.tier.wurzel.position.set(1.25, HAFEN.DECK, 0.2); F0.tier.wurzel.rotation.set(0, 0.35, 0); }
      else { var m = mama(Z).R; F0.R.setze(m.x + 2, m.z + 2, 0); }
    }
    if (s) [[s.stute, 1], [s.kind, 0], [s.hengst, 2]].forEach(function (q, n) {
      var h = q[1] === 2, e = !q[0] ? null : h ? FAHRT.HENGSTE.filter(function (x) { return x.id === q[0]; })[0] : PFERDE.hol(q[0]); if (!e) return;
      var t = nackt(e.fell, 60 + n); Z.szene.add(t.wurzel); var z = STAND.daten.zucht || {}, gr = q[1] === 0 ? (z.fohlen === q[0] ? ZUCHT.groesse() : 1) : 1;
      var Q = macheTier(t, gr, e.name); Q.rolle = ['kind', 'mama', 'papa'][q[1]]; Q.dx = [2.4, 0, -4.2][q[1]]; Q.dz = [2.2, 0, 2.6][q[1]]; Q.R.setze(PLATZ[0][0] + Q.dx, PLATZ[0][1] + Q.dz, Math.random() * 6); fam.push(Q);
    });
    fam.t = 30;
  }
  function mama(Z) { return Z.herde.filter(function (Q) { return Q.id === MAMA; })[0]; }
  function angekommen() {
    var D = I(), Z = W.zustand(); if (!D.erster) { D.erster = tag(); STAND.speichere(); }
    if (F0 && F0.was === 'bord') {
      Z.boot.remove(F0.tier.wurzel); Z.szene.add(F0.tier.wurzel); F0.R.lx = undefined; F0.R.setze(Z.steg.x0 + 1.6, 0.9, Math.PI / 2); F0.was = 'strick';
      T.tipp('🪢 ' + name() + ' zieht schon am Strick! Bring es zur Herde. Oben siehst du, wo sie steht.', 10);
    } else if (F0) { F0.R.lx = undefined; F0.R.setze(Z.steg.x1 + 34, 9, -Math.PI / 2); F0.was = 'kommt'; F0.t = 0; }      // es hat die Fähre gehört
  }
  function frei() {
    var Z = W.zustand(), D = I(), p = pony(), M = mama(Z); T.pose('streicheln', 2.2); strick.visible = false; F0.was = 'heim'; F0.t = 0; ruheZeit = 60;
    p.phase = 'frei'; p.frei = tag(); D.vertrauen = Math.min(100, D.vertrauen + VERTRAUT); STAND.speichere(); STAND.merke('wildfohlen', 1);
    SOUND.spiel('wiehern', 0.8, 1.45, 0.1); SOUND.spiel('wiehern', 0.8, 0.95, 1.1); KERN.meldung('🪢 Der Strick ist ab. Lauf, ' + p.name + '!', 'perfekt'); T.tipp('Es läuft los, geradewegs zu ' + M.name + '. Das ist seine Mama!', 7);
  }
  function wiederDaheim() {
    KERN.klang('fanfare');
    T.karte('<h2>💛 ' + esc(name()) + ' ist wieder zu Hause</h2><div class="details">' + mama(W.zustand()).name + ' schnuppert ihr Kind von oben bis unten ab. Dann hebt sie den Kopf und schaut dich lange an. Die ganze Herde hat gesehen, was du getan hast.<br><br><b>+' + VERTRAUT + ' % Vertrauen</b><br><br>' +
      'Loslassen ist manchmal schwer. Aber ' + esc(name()) + ' vergisst dich nicht. Komm bald wieder!</div>' + STAND.belohne(LOHN.frei, 'Wildfohlen heimgebracht'), [{ text: 'Bis bald, ' + esc(name()) + '!', aktion: T.zu }]);
  }
  function schritt3(dt, zeit, p, tempo, modus) {
    var Z = W.zustand(), i; if (ruheZeit > 0) ruheZeit -= dt;
    if (F0) fohlenSchritt(dt, zeit, p, tempo, modus, Z);
    if (!fam.length) return;
    // ----- die Pferdefamilie: grast, zieht weiter, und manchmal toben alle durchs flache Wasser -----
    fam.t -= dt; if (fam.t <= 0 && !treff) { ort = (ort + 1) % PLATZ.length; fam.t = 45 + Math.random() * 30; fam.schnell = Math.random() < 0.6 ? 6.5 : 2.2; if (Math.hypot(PLATZ[ort][0] - p[0], PLATZ[ort][1] - p[1]) < 70 && fam.schnell > 3) SOUND.spiel('wiehern', 0.5, 1, 0.2); }
    var M = fam[0].R, nah = Math.hypot(M.x - p[0], M.z - p[1]);
    if (!treff && !getan.gruss && modus === 'fuss' && nah < 38) { getan.gruss = true; treff = 16; SOUND.spiel('wiehern', 0.7, 1, 0.1); T.tipp('💕 ' + fam[0].name + ' hat dich gesehen! Bleib stehen, sie kommen zu dir.', 6); }
    if (treff) { treff -= dt; if (treff <= 0 || modus !== 'fuss' || tempo > 3) treff = null; }
    fam.forEach(function (Q, n) {
      var R = Q.R, zx, zz, v;
      if (treff) { var w = Math.atan2(M.x - p[0], M.z - p[1]) + [0, 1.05, -1.05][n], r = Q.gross < 1 ? 1.5 : 2; zx = p[0] + Math.sin(w) * r; zz = p[1] + Math.cos(w) * r; v = 4.8; if (T.schicke(Q, zx, zz, v, 0.5) < 0.6) R.kurs += T.winkel(Math.atan2(p[0] - R.x, p[1] - R.z) - R.kurs) * Math.min(1, dt * 2); Q.kopfZiel = 0; }
      else { zx = PLATZ[ort][0] + Q.dx; zz = PLATZ[ort][1] + Q.dz; var l = Math.hypot(zx - R.x, zz - R.z); if (l > 5 || Q.lief && l > 1.6) { Q.lief = true; Q.kopfZiel = 0; T.schicke(Q, zx, zz, fam.schnell || 2, 1.2); } else { Q.lief = false; if (ort === 1 && Q.gross < 1) { var a = zeit * 1.1; Q.kopfZiel = 0; T.schicke(Q, M.x + Math.sin(a) * 6, M.z + Math.cos(a) * 6, 4.6, 0.5); } else T.grase(Q, dt, null); } }
      fam.forEach(function (Y) { if (Y !== Q) T.ab(R, Y.R.x, Y.R.z, Q.gross < 1 || Y.gross < 1 ? 1.25 : 2.1, dt); }); if (modus === 'fuss') T.ab(R, Z.I.x, Z.I.z, 1.05, dt);
      bewege(Q, dt, zeit, p);
    });
  }
  function bewege(Q, dt, zeit, p) {
    var R = Q.R; if (Q.umweg > 0) Q.umweg -= dt; else if (R.klemmt > 25) { Q.umweg = 0.9; Q.umwegW = Math.random() < 0.5 ? 1.3 : -1.3; R.klemmt = 0; }
    R.schritt(dt, Q.lenk || 0, zeit); if (R.tempo > 1.5 && T.imWasser(R.x, R.z) > 0.04 && Math.random() < dt * 14) T.spritze(R.x, R.z, R.tempo);
    Q.kopf += (Q.kopfZiel - Q.kopf) * Math.min(1, dt * 2.6); Q.tier.setzeKopfTief(Q.kopf); Q.schild.visible = Math.hypot(R.x - p[0], R.z - p[1]) < 13;
  }
  function fohlenSchritt(dt, zeit, p, tempo, modus, Z) {
    var Q = F0, R = Q.R, M = mama(Z).R, m, l; Q.t += dt;
    if (Q.was === 'bord') { Q.tier.bewege('steh', 0, 0, -1, dt); Q.tier.setzeKopfTief(0.05 + 0.08 * Math.sin(zeit * 0.9)); return; }
    if (Q.was === 'strick') {
      var kurs = modus === 'ritt' ? Z.M.kurs : Z.I.kurs, zx = p[0] - Math.sin(kurs) * 1.5 - Math.cos(kurs) * 0.95, zz = p[1] - Math.cos(kurs) * 1.5 + Math.sin(kurs) * 0.95; l = Math.hypot(zx - R.x, zz - R.z);
      if (l > 16) { R.lx = undefined; R.setze(zx, zz, kurs); } Q.kopfZiel = 0; if (l > 0.7) T.schicke(Q, zx, zz, Math.max(1.4, tempo + l * 0.9), 0.6); else { R.wunsch = 0; Q.lenk = 0; }
      m = Math.hypot(M.x - p[0], M.z - p[1]); if (m < FREILASSEN && modus === 'ritt' && !getan.absteigen) { getan.absteigen = true; T.tipp('Steig ab. Dann kannst du ' + name() + ' den Strick abmachen.', 7); }
      if (m < 45 && !getan.riecht) { getan.riecht = true; SOUND.spiel('wiehern', 0.7, 1.4, 0.1); SOUND.spiel('wiehern', 0.6, 0.95, 1.2); T.tipp('👂 Hörst du? Seine Mama hat geantwortet! Geh noch näher heran.', 7); }
    } else if (Q.was === 'heim') {
      l = T.schicke(Q, M.x + Math.cos(M.kurs) * 1.2, M.z - Math.sin(M.kurs) * 1.2, 7, 0.9); Q.kopfZiel = 0;
      if ((l < 1.8 || Q.t > 14) && !getan.daheim && modus === 'fuss' && Q.t > 2.5) { getan.daheim = true; Q.was = 'herde'; wiederDaheim(); }
    } else if (Q.was === 'kommt') {                // es kommt zum Steg gelaufen
      var fz = Math.atan2(R.x - p[0], R.z - p[1]); var amSteg = p[0] < Z.steg.x1 + 1;      // auf die Planken traut es sich nicht: es wartet am Strand
      l = amSteg ? T.schicke(Q, Z.steg.x1 + 4, 0, 6.2, 0.7) : T.schicke(Q, p[0] + Math.sin(fz) * 1.5, p[1] + Math.cos(fz) * 1.5, 6.2, 0.5); Q.kopfZiel = 0; R.kurs += l < 1 ? T.winkel(Math.atan2(p[0] - R.x, p[1] - R.z) - R.kurs) * Math.min(1, dt * 3) : 0;
      if (l < 2 && !amSteg && !getan.da) { getan.da = true; Q.t = 0; SOUND.spiel('brummeln', 0.8, 1.4, 0.1); T.tipp('💛 ' + name() + ' hat dich gleich wiedererkannt!', 7); }
      if (getan.da ? Q.t > 40 : Q.t > 150) { Q.was = 'herde'; }
    } else {                                       // lebt bei der Herde, nah bei seiner Mama
      l = Math.hypot(M.x + 1.6 - R.x, M.z + 1.4 - R.z); if (l > 4 || Q.lief && l > 1.4) { Q.lief = true; Q.kopfZiel = 0; T.schicke(Q, M.x + 1.6, M.z + 1.4, Math.max(2.4, Math.min(8.6, l * 0.4)), 1); } else { Q.lief = false; T.grase(Q, dt, null); }
    }
    Z.herde.forEach(function (Y) { T.ab(R, Y.R.x, Y.R.z, 1.1, dt); }); if (modus === 'fuss') T.ab(R, Z.I.x, Z.I.z, 0.85, dt); if (Z.M && Z.I && Z.tier && modus === 'fuss') T.ab(R, Z.M.x, Z.M.z, 1.3, dt);
    bewege(Q, dt, zeit, p);
    strick.visible = Q.was === 'strick' && modus === 'fuss';
    if (strick.visible) { var a = strick.geometry.attributes.position, v = (Q.tier.knochen.jaw001 || Q.tier.knochen.skull).getWorldPosition(new THREE.Vector3()), I0 = Z.I; a.setXYZ(0, I0.x + Math.sin(I0.kurs - 0.9) * -0.25, Z.ich.wurzel.position.y + 0.95, I0.z + Math.cos(I0.kurs - 0.9) * -0.25); a.setXYZ(1, v.x, v.y - 0.03, v.z); a.needsUpdate = true; }
  }
  function aktion3(x, z) {
    var Z = W.zustand();
    if (F0 && F0.was === 'strick') { var M = mama(Z).R; if (Math.hypot(M.x - x, M.z - z) < FREILASSEN) return { text: '🪢 Den Strick abmachen', tun: frei }; }
    if (F0 && F0.was !== 'strick' && F0.was !== 'heim' && Math.hypot(F0.R.x - x, F0.R.z - z) < 2.3) return { text: '🖐️ ' + name() + ' streicheln', tun: function () { streichle(F0, 0.0); if (!getan.pony) { getan.pony = true; F0.t = Math.min(F0.t, 25); T.gewinne(5, '💛 ' + name() + ' drückt sich an dich.'); } } };
    var best = null, d = 2.7; fam.forEach(function (Q) { var e = Math.hypot(Q.R.x - x, Q.R.z - z); if (e < d) { d = e; best = Q; } });
    if (best) return { text: '🖐️ ' + best.name + ' streicheln', tun: function () { treff = 9; streichle(best); }, zweit: [{ text: '🏠 Familie heimholen', tun: frageHeimInsel }] };
    return null;
  }
  function streichle(Q) { var J = W.zustand().I; J.kurs = Math.atan2(Q.R.x - J.x, Q.R.z - J.z); T.pose('streicheln', 2.4); SOUND.spiel('brummeln', 0.6, Q.gross < 1 ? 1.4 : 1, 0.3); KERN.meldung(Q === F0 ? '💛 ' + Q.name + ' stupst dich an.' : '💕 ' + Q.name + ' riecht nach Salz und Sonne.', 'gut'); }
  function frageHeimInsel() {
    T.karte('<h2>🏠 Ferien vorbei?</h2><div class="details">Soll die Pferdefamilie wieder nach Hause? Hinnerk bringt sie mit der nächsten Fähre. Wenn du ankommst, stehen sie schon im Stall.<br><br><small>Sie dürfen jederzeit wieder auf die Insel.</small></div>',
      [{ text: '🏠 Ja, nach Hause', aktion: function () { T.zu(); var sz = W.zustand().szene; fam.forEach(function (Q) { sz.remove(Q.tier.wurzel); }); fam = []; treff = null; holeHeim(); } }, { text: 'Sie dürfen noch bleiben', klasse: 'zweit', aktion: T.zu }]);
  }
  Object.assign(W.gaeste, { baue: baue, schritt: schritt3, aktion: aktion3, angekommen: angekommen, ende: function () { F0 = null; fam = []; strick = null; treff = null; },
    ruhig: function () { return ruheZeit > 0 || !!F0 && F0.was === 'strick'; } });      // mit dem Fohlen am Strick flieht die Herde nicht

  return {
    baueHof: function (ctx) { H = ctx; }, hofStart: function () { if (H) { pose = null; halt = null; schaueFund(); stelleHof(); } }, schritt: schritt, aktionen: aktionen, hinweis: hinweis, marke: marke, pose: function () { return bereit ? pose : null; }, termin: termin,
    hafen: { baue: hafenBaue, start: hafenStart, schritt: hafenSchritt, aktion: hafenAktion, knoepfe: hafenKnoepfe, text: hafenText },
    fort: fort, hengstFort: hengstFort, sommer: sommer,
    zustand: function () { return { d: I(), H: H, P: P, F0: F0, fam: fam, A: A, familie: familie() }; },
    test: { phase: function (ph, tage) { var D = I(); D.pony = Object.assign({ tag: tag(), tage: 0 }, D.pony, { phase: ph, tage: tage || 0, heute: null }); if (ph !== 'hafen' && !D.pony.name) D.pony.name = 'Keks'; if (H) stelleHof(); },
      sommer: function (papa) { var F = familie(); if (F) schicke(F, papa); return F; }, heim: holeHeim, frei: frei }
  };
})();
