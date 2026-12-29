// ============================================================
//  Gassi gehen mit Bello (seit 29.12.2026)
//  Kristian: „Den Hund Bello soll man auch Gassi führen können.“
//  Neben Bello steht zu Fuß der Knopf „🦮 Bello anleinen und Gassi gehen“. Dann läuft er an der roten Leine neben euch her,
//  auf dem Hof und überall draußen. Unterwegs bleibt er stehen: Er schnuppert, hebt am Baum das Bein und macht einmal
//  sein Häufchen. Das hebt man auf und wirft die Tüte in einen Hunde-Eimer. Auf der Wiese holt er Stöckchen.
//
//  Es gibt nur einen Bello. Sein Modell gehört dem Hof (js/hoftag.js); beim Gassigehen hängt es in der Welt, in der man gerade ist.
//  Alle Orte hier sind Land-Meter (js/land.js). Der Hof rechnet anders: Hof-z = Land-z + LAND.DZ. Das macht W.dz.
//  Jede Welt gibt GASSI.schritt(dt, W) ein kleines Werkzeug W mit:
//    id, dz, szene, y(x, z) Höhe, art(x, z) Boden, grenze(o) Wände, ich() = { x, z, kurs, tempo, figur, drin }, halte(x, z), karte(text, knoepfe)
//  (alle Orte dort in den Metern der Welt selbst)
// ============================================================
var GASSI = (function () {
  // ---------- Zahlen zum Einstellen ----------
  var ZIEL = { weg: 250, schnuppern: 3, stock: 1 };   // so viel gehört zu einer richtigen Runde (und das Häufchen)
  var ERSTER_HALT = 22, HALT_ALLE = 32;               // nach so vielen Metern bleibt Bello stehen
  var HAUFEN_AB = 105;                                // nach so vielen Metern muss er mal
  var LEINE = 3.1;                                    // so lang ist die Leine
  var LOHN = 8, SCHNELL = 6.2, HOLEN = 6.0;           // Münzen (einmal am Tag), Höchsttempo, Tempo beim Stöckchenholen
  var EIMER_NAH = 2.4;
  var HEIM = [11.1, -12.3, -Math.PI / 2 + 0.5];       // Bellos Platz vor dem Wohnhaus (Hof-Meter, wie in js/hoftag.js)
  // Hunde-Eimer: auf dem Hof (Hof-Meter) und draußen (Land-Meter)
  var EIMER = { hof: [[6.6, -12.2, 0]], land: [[3.6, -124, 0], [16.4, -206.5, 0], [117.6, -219.6, 0], [-8, 14, 0]] };

  var G = null, welt = null, bello = null;            // G = die Runde, die gerade läuft
  var d = STAND.daten, leineN = null, tuete = null, haufen = null, stock = null, eimerDa = {};
  var v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), qa = new THREE.Quaternion(), qp = new THREE.Quaternion(), achse = new THREE.Vector3();

  function winkel(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function zahl(a, b, c) { return Math.max(b, Math.min(c, a)); }
  function an() { return !!G; }
  function mit() { return !!G && G.art === 'mit'; }
  function heuteFertig() { return !!d.gassi && d.gassi.tag === KALENDER.tag(); }

  // ---------- Anfangen und aufhören ----------
  function anleinen(B) {
    bello = B;
    G = { art: 'mit', x: B.x, z: B.z - LAND.DZ, kurs: B.kurs, v: 0, weg: 0, halt: ERSTER_HALT, schnuppern: 0, haufen: 0, stock: 0, tut: null, spur: [], stau: 0, alt: null, sag: 'Los geht’s! Bello freut sich auf seine Runde.', sagZeit: 4 };
    B.kreis[0] = 9999;
    KERN.klang('gut'); SOUND.spiel('hund', 0.7);
    KERN.meldung('🦮 Bello ist angeleint', 'gut');
  }
  // Bello kommt von der Leine und trabt nach Hause (wer reitet, radelt oder ein Pferd führt, hat keine Hand frei)
  function laufHeim(text) {
    if (!G) return;
    G.art = 'heim'; G.tut = null; G.zeit = 0; G.ziele = null; weg(leineN); weg(tuete); weg(stock);
    if (text) KERN.meldung(text, 'knapp');
  }
  function ende() {
    if (!G) return;
    [leineN, tuete, haufen, stock].forEach(weg);
    knochenZurueck();
    G = null; welt = null;
    var B = bello, hof = WELTEN.hof.gebauteSzene();
    if (hof && B.g.parent !== hof) hof.add(B.g);
    B.x = HEIM[0]; B.z = HEIM[1]; B.kurs = HEIM[2]; B.v = 0; B.art = 'heim'; B.spur = []; B.g.visible = true;
    B.g.position.set(B.x, 0, B.z); B.g.rotation.y = B.kurs; B.kreis[0] = B.x; B.kreis[1] = B.z;
  }
  function weg(o) { if (o && o.parent) o.parent.remove(o); }
  function zeig(o) { if (o.parent !== welt.szene) welt.szene.add(o); o.visible = true; return o; }

  // ---------- Dinge: Leine, Tüte, Häufchen, Stöckchen, Eimer ----------
  function stoff(f) { return new THREE.MeshStandardMaterial({ color: f, roughness: 0.85 }); }
  var RINGE = 11, ECKEN = 5, DICK = 0.013;
  function baueDinge() {
    if (leineN) return;
    var geo = new THREE.BufferGeometry(), idx = [], r, e;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RINGE * ECKEN * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(RINGE * ECKEN * 3), 3));
    for (r = 0; r < RINGE - 1; r++) for (e = 0; e < ECKEN; e++) { var a = r * ECKEN + e, b = r * ECKEN + (e + 1) % ECKEN; idx.push(a, a + ECKEN, b, b, a + ECKEN, b + ECKEN); }
    geo.setIndex(idx);
    leineN = new THREE.Mesh(geo, stoff(0xc0392b)); leineN.frustumCulled = false; leineN.castShadow = true;
    var T = FORMEN.Kleber(true);
    T.farbe(0x3c7d4e).kugel(0.075, 0, -0.12, 0, 1, 1.15, 1); T.walze(0.03, 0.012, 0.06, 0, -0.06, 0, 7); T.kugel(0.03, 0.02, 0.01, 0, 1.4, 0.7, 0.6);
    tuete = T.netz();
    var H = FORMEN.Kleber(true); H.farbe(0x5b3d22);
    H.kugel(0.075, 0, 0.035, 0, 1.25, 0.55, 1); H.kugel(0.055, 0.01, 0.085, 0.005, 1.15, 0.6, 1); H.kugel(0.032, 0, 0.125, 0, 1, 0.9, 1);
    haufen = H.netz();
    var S = FORMEN.Kleber(true); S.farbe(0x8a6238);
    S.stab([-0.22, 0, 0], [0.2, 0.015, 0.02], 0.017, 7, 0.014); S.stab([0.05, 0.005, 0.01], [0.12, 0.07, 0.03], 0.009, 5, 0.006);
    stock = S.netz();
  }
  // Leine von der Hand zum Halsband: ein dünner Schlauch, der ein wenig durchhängt
  function zieheLeine(a, b, lang) {
    var p = leineN.geometry.attributes.position, n = leineN.geometry.attributes.normal, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ex = dx / l, ez = dz / l;
    var haeng = Math.min(0.16, Math.max(0.02, (lang - a.distanceTo(b)) * 0.1));
    for (var i = 0; i < RINGE; i++) {
      var q = i / (RINGE - 1), x = a.x + dx * q, y = a.y + (b.y - a.y) * q - haeng * 4 * q * (1 - q), z = a.z + dz * q;
      for (var e = 0; e < ECKEN; e++) {
        var w = e / ECKEN * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), nr = i * ECKEN + e;
        n.setXYZ(nr, -ez * c, s, ex * c); p.setXYZ(nr, x - ez * c * DICK, y + s * DICK, z + ex * c * DICK);
      }
    }
    p.needsUpdate = n.needsUpdate = true;
  }
  // Ein Hunde-Eimer: Pfosten, grüner Kasten mit Klappe, oben die Tüten und ein Schild mit Pfote
  function eimerForm(K, x, y, z) {
    K.farbe(0x5d6a63).walze(0.045, 0.045, 1.45, x, y, z, 8);
    K.farbe(0x2f6b45).kasten(0.4, 0.5, 0.3, x, y + 0.6, z + 0.12, 0.03);
    K.farbe(0x24543a).kasten(0.44, 0.06, 0.34, x, y + 0.88, z + 0.12, 0.02);
    K.farbe(0xe9e4d6).kasten(0.34, 0.34, 0.04, x, y + 1.32, z + 0.05, 0.02);
    K.farbe(0x3a2c22).kugel(0.065, x, y + 1.28, z + 0.075, 1.15, 0.9, 0.25);
    [[-0.085, 0.07], [-0.03, 0.11], [0.03, 0.11], [0.085, 0.07]].forEach(function (p) { K.kugel(0.028, x + p[0], y + 1.28 + p[1], z + 0.075, 0.9, 1.2, 0.4); });
  }
  // je Welt einmal: alle Eimer als eine Form. kreis(x, z, r) = hier kommt niemand durch
  function baueEimer(id, szene, y, kreis) {
    if (eimerDa[id]) return;
    eimerDa[id] = true;
    var K = FORMEN.Kleber(true);
    EIMER[id].forEach(function (E) { eimerForm(K, E[0], y(E[0], E[1]), E[1]); kreis(E[0], E[1] + 0.08, 0.3); });
    szene.add(K.netz());
  }

  // ---------- Bello bewegt sich ----------
  // Es gibt keine Aufnahme fürs Schnuppern und Beinheben: Dafür biegen wir nach jedem Bild ein paar Knochen selbst.
  var gebogen = [];
  function knochen(name) { var K = bello.echt, T = K.knochenListe; if (!T) { T = K.knochenListe = {}; bello.g.traverse(function (o) { if (o.isBone) T[o.name] = o; }); } return T[name]; }
  function knochenZurueck() { while (gebogen.length) { var e = gebogen.pop(); e[0].quaternion.copy(e[1]); } }
  function biege(name, ax, ay, az, w) {
    var b = knochen(name); if (!b || !w) return;
    gebogen.push([b, b.quaternion.clone()]);
    b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qp);
    qa.setFromAxisAngle(achse.set(ax, ay, az).normalize(), w);
    b.quaternion.premultiply(qp).premultiply(qa).premultiply(qp.invert()); b.updateMatrixWorld(true);
  }
  // läuft auf einen Punkt zu, höchstens so schnell; gibt den Abstand zurück
  function geh(zx, zz, soll, dt) {
    var dx = zx - G.x, dz = zz - G.z, e = Math.hypot(dx, dz);
    if (e > 0.05) {
      var w = Math.atan2(dx, dz), diff = winkel(w - G.kurs);
      G.kurs += zahl(diff, -8 * dt, 8 * dt);
      G.v += zahl((Math.abs(diff) > 1.4 ? Math.min(soll, 1.2) : soll) - G.v, -14 * dt, 11 * dt);
      var s = Math.min(e, G.v * dt), ax = G.x, az = G.z, o = { x: G.x + dx / e * s, z: G.z + dz / e * s + welt.dz, radius: 0.28 };
      welt.grenze(o);
      G.x = o.x; G.z = o.z - welt.dz;
      if (s > 0.004 && Math.hypot(G.x - ax, G.z - az) < s * 0.35) G.stau += dt; else G.stau = Math.max(0, G.stau - dt * 2);
    } else G.v = Math.max(0, G.v - 14 * dt);
    return e;
  }
  // neben dem Menschen her; hängt er fest oder zurück, nimmt er genau die Spur, die der Mensch gelaufen ist
  function folge(ich, dt) {
    var weit = Math.hypot(ich.x - G.x, ich.z - G.z);
    if (weit > 14) { stelle(ich); return; }
    if (G.stau > 0.35 || weit > 3.6) G.aufSpur = true;
    if (G.aufSpur && weit < 1.5) { G.aufSpur = false; G.stau = 0; }
    if (G.aufSpur && G.spur.length) {
      var P = G.spur[0];
      if (Math.hypot(P[0] - G.x, P[1] - G.z) < 0.6) G.spur.shift();
      geh(P[0], P[1], Math.min(SCHNELL, 3 + weit), dt);
      if (G.stau > 2.5) stelle(ich);
      return;
    }
    while (G.spur.length > 6) G.spur.shift();
    var s = Math.sin(ich.kurs), c = Math.cos(ich.kurs), zx = ich.x - c * 0.85 + s * 0.45, zz = ich.z + s * 0.85 + c * 0.45, e = Math.hypot(zx - G.x, zz - G.z);
    if (ich.tempo < 0.3 && e < 0.7) { G.v = Math.max(0, G.v - 12 * dt); if (G.v < 0.05) G.steht = (G.steht || 0) + dt; return; }
    G.steht = 0;
    geh(zx, zz, Math.min(SCHNELL, ich.tempo * 0.95 + e * 1.8), dt);
    if (e < 0.6 && ich.tempo > 0.5) G.kurs += winkel(ich.kurs - G.kurs) * Math.min(1, dt * 5);
  }
  function stelle(ich) {            // Bello war zu weit weg (zum Beispiel, weil man in einem Haus war): Er steht wieder bei Fuß
    var P = G.spur.length > 3 ? G.spur[G.spur.length - 3] : [ich.x - Math.sin(ich.kurs) * 1.2, ich.z - Math.cos(ich.kurs) * 1.2];
    G.x = P[0]; G.z = P[1]; G.kurs = ich.kurs; G.v = 0; G.stau = 0; G.aufSpur = false; G.spur = [];
  }

  // ---------- Was Bello unterwegs macht ----------
  function gras(x, z) { return welt.art(x, z + welt.dz) === 'gras'; }
  function pruefeHalt(ich) {
    if (ich.tempo < 0.4 || G.weg < G.halt || G.aufSpur) return;
    var baum = ANBINDEN.naechster(G.x, G.z);
    if (!G.haufen && G.weg >= HAUFEN_AB) {
      if (!gras(G.x, G.z) && G.weg < HAUFEN_AB + 60) return;                 // lieber auf dem Gras als auf dem Weg
      G.tut = { was: 'haufen', t: 0, lang: 4.2 };
    } else if (baum && (G.schnuppern % 2 || G.weg > G.halt + 10)) {
      var dx = G.x - baum.x, dz = G.z - baum.z, l = Math.hypot(dx, dz) || 1, w = baum.r + 0.42;
      G.tut = { was: 'bein', t: 0, lang: 3.2, x: baum.x + dx / l * w, z: baum.z + dz / l * w, kurs: Math.atan2(dx / l, dz / l) + Math.PI / 2, hin: 2 };
    } else if (G.schnuppern % 2 && G.weg < G.halt + 10) return;               // vielleicht kommt gleich noch ein Baum
    else G.tut = { was: 'schnuppern', t: 0, lang: 3.4 };
    G.halt = 1e9;
  }
  function tue(ich, dt) {
    var T = G.tut;
    if (T.was === 'bein' && T.hin > 0) {                                      // erst zum Baum gehen und die Seite hindrehen
      T.hin -= dt;
      if (geh(T.x, T.z, 1.6, dt) > 0.12 && G.stau < 0.4) return;
      T.hin = 0; G.stau = 0;
    }
    if (T.was === 'bein') G.kurs += zahl(winkel(T.kurs - G.kurs), -4 * dt, 4 * dt);
    if (T.was === 'stock') { hole(ich, dt); return; }
    G.v = Math.max(0, G.v - 14 * dt);
    T.t += dt;
    if (T.was === 'haufen' && T.t > T.lang * 0.75 && !T.da) {
      T.da = true; G.haufen = 1;
      G.hx = G.x - Math.sin(G.kurs) * 0.42; G.hz = G.z - Math.cos(G.kurs) * 0.42;
      legeHaufen();
    }
    if (T.t < T.lang) return;
    G.tut = null; G.halt = G.weg + HALT_ALLE;
    if (T.was === 'schnuppern' || T.was === 'bein') { G.schnuppern++; sag(['Hm, hier war bestimmt ein Hase!', 'Bello hat fertig geschnuppert. Weiter geht’s!', 'Das roch spannend!'][G.schnuppern % 3], 3); }
    if (T.was === 'haufen') KERN.meldung('💩 Bello hat ein Häufchen gemacht. Heb es auf!', 'knapp');
    if (T.was === 'sitz') { KERN.meldung('🐾 Braver Bello!', 'gut'); KERN.klang('gut'); }
  }
  function legeHaufen() { zeig(haufen); haufen.position.set(G.hx, welt.y(G.hx, G.hz + welt.dz), G.hz + welt.dz); haufen.rotation.y = G.kurs; }
  function sag(t, sek) { G.sag = t; G.sagZeit = sek || 3; }

  // Stöckchen: fliegt in einem Bogen, Bello rennt hin und bringt es zurück
  function wirf() {
    var ich = land(welt.ich()), ziel = null;
    [[0, 11], [0.4, 11], [-0.4, 11], [0.9, 10], [-0.9, 10], [0, 7], [0.7, 7], [-0.7, 7], [1.6, 8], [-1.6, 8]].forEach(function (V) {
      if (ziel) return;
      var w = ich.kurs + V[0], s = Math.sin(w), c = Math.cos(w);
      for (var q = 1; q <= V[1]; q += 0.8) {
        var o = { x: ich.x + s * q, z: ich.z + c * q + welt.dz, radius: 0.4 }, ox = o.x, oz = o.z;
        welt.grenze(o);
        if (Math.hypot(o.x - ox, o.z - oz) > 0.02 || welt.art(ox, oz) === 'wasser') return;
      }
      if (gras(ich.x + s * V[1], ich.z + c * V[1])) ziel = [ich.x + s * V[1], ich.z + c * V[1], w];
    });
    if (!ziel) { KERN.meldung('Hier ist zu wenig Platz. Geh auf eine freie Wiese!', 'knapp'); return; }
    G.pose = 'werfen'; G.poseZeit = 0.75;
    G.tut = { was: 'stock', t: 0, von: [ich.x, ich.z], zx: ziel[0], zz: ziel[1], teil: 'flug' };
    SOUND.spiel('hund', 0.6);
  }
  function hole(ich, dt) {
    var T = G.tut, FLUG = 0.95, AB = 0.35;
    T.t += dt;
    zeig(stock);
    if (T.t < AB) { ich.figur.gelenke.handR.getWorldPosition(v1); welt.szene.worldToLocal(v1); stock.position.copy(v1); T.hoch = v1.y; T.sx = v1.x; T.sz = v1.z - welt.dz; G.kurs += zahl(winkel(Math.atan2(T.zx - G.x, T.zz - G.z) - G.kurs), -5 * dt, 5 * dt); return; }
    var unten = welt.y(T.zx, T.zz + welt.dz) + 0.02;
    if (T.teil === 'flug') {
      var q = Math.min(1, (T.t - AB) / FLUG);
      stock.position.set(T.sx + (T.zx - T.sx) * q, T.hoch + (unten - T.hoch) * q + 9 * q * (1 - q), T.sz + (T.zz - T.sz) * q + welt.dz);
      stock.rotation.set(q * 11, q * 5, 0);
      if (q >= 1) { T.teil = 'hin'; stock.rotation.set(0, T.zx, 0); }
      if (T.t > AB + 0.25) geh(T.zx, T.zz, HOLEN, dt);
    } else if (T.teil === 'hin') {
      if (geh(T.zx, T.zz, HOLEN, dt) < 0.45 || G.stau > 1.2 || T.t > 9) { T.teil = 'nimm'; T.n = 0; G.stau = 0; }
    } else if (T.teil === 'nimm') {
      G.v = Math.max(0, G.v - 16 * dt); T.n += dt;
      if (T.n > 0.55) { T.teil = 'her'; T.n = 0; }
    } else if (T.teil === 'her') {
      T.n += dt;
      var e = geh(ich.x, ich.z, Math.min(HOLEN, 1 + Math.hypot(ich.x - G.x, ich.z - G.z) * 1.6), dt);
      if (T.n > 9 || G.stau > 1.6) { stelle(ich); e = 0; }
      if (e < 1.05) {
        weg(stock); G.tut = { was: 'freut', t: 0, lang: 1.6 }; G.stock++; G.stau = 0; G.spur = [];
        KERN.meldung(G.stock === 1 ? '🪵 Bello bringt das Stöckchen zurück!' : '🪵 Geschafft, schon ' + G.stock + '-mal!', 'gut'); KERN.klang('gut');
      }
    }
  }

  // ---------- jedes Bild ----------
  function land(I) { return { x: I.x, z: I.z - welt.dz, kurs: I.kurs, tempo: I.tempo, figur: I.figur, drin: I.drin }; }
  function wechsel(W) {                                    // man ist über den Hofrand gegangen (oder kommt aus einer anderen Welt)
    welt = W; baueDinge();
    [leineN, tuete, stock].forEach(weg);
    W.szene.add(bello.g); bello.g.visible = true;
    G.alt = null; G.spur = [];
    if (G.tut && G.tut.was === 'stock') G.tut = null;
    if (G.haufen === 1) legeHaufen();
  }
  function schritt(dt, W) {
    if (!G) return;
    if (welt !== W) { if (G.art === 'heim' && welt) { ende(); return; } wechsel(W); }
    var K = bello.echt, ich = land(W.ich());
    if (!K.da) return;
    G.sagZeit = Math.max(0, G.sagZeit - dt);
    if (G.poseZeit > 0) { G.poseZeit -= dt; if (G.poseZeit <= 0) G.pose = null; }
    if (G.art === 'heim') { if (renntHeim(ich, dt)) return; }
    else if (!ich.drin) {
      // Weg und Spur des Menschen mitschreiben
      if (G.alt) { var s = Math.hypot(ich.x - G.alt[0], ich.z - G.alt[1]); if (s < 2 && !G.tut) G.weg += s; }
      G.alt = [ich.x, ich.z];
      var L = G.spur[G.spur.length - 1];
      if (!L || Math.hypot(ich.x - L[0], ich.z - L[1]) > 0.5) { G.spur.push([ich.x, ich.z]); if (G.spur.length > 60) G.spur.shift(); }
      if (!G.tut) pruefeHalt(ich);
      if (G.tut) tue(ich, dt); else folge(ich, dt);
      // Die Leine hält einen fest, solange Bello beschäftigt ist
      if (G.tut && G.tut.was !== 'stock') {
        var dx = ich.x - G.x, dz = ich.z - G.z, e = Math.hypot(dx, dz);
        if (e > LEINE && e < 12) { ich.x = G.x + dx / e * LEINE; ich.z = G.z + dz / e * LEINE; W.halte(ich.x, ich.z + W.dz); G.alt = [ich.x, ich.z]; }
      }
    } else { G.v = 0; G.alt = null; }
    male(ich, dt);
  }
  function renntHeim(ich, dt) {
    G.zeit += dt;
    var hx = HEIM[0], hz = HEIM[1] - LAND.DZ;
    if (welt.id !== 'hof') {                               // draußen: Er läuft ein Stück Richtung Hof, bis man ihn nicht mehr sieht
      geh(hx, hz, 5, dt);
      if (G.zeit > 14 || G.stau > 1 || Math.hypot(ich.x - G.x, ich.z - G.z) > 40) { ende(); return true; }
      return false;
    }
    if (!G.ziele) {
      var beste = null, bd = 1e9, N = HOFKINDER.knoten;
      Object.keys(N).forEach(function (k) { var e = Math.hypot(N[k][0] - G.x, N[k][1] - LAND.DZ - G.z); if (e < bd) { bd = e; beste = k; } });
      G.ziele = Math.hypot(hx - G.x, hz - G.z) < 6 ? [] : HOFKINDER.route(beste, 'haus').map(function (k) { return [N[k][0], N[k][1] - LAND.DZ]; });
      G.ziele.push([hx, hz]);
    }
    var P = G.ziele[0];
    if (geh(P[0], P[1], 4.2, dt) < 0.4) G.ziele.shift();
    if (!G.ziele.length || G.stau > 1.5 || G.zeit > 60) { ende(); return true; }
    return false;
  }
  function male(ich, dt) {
    var K = bello.echt, T = G.tut, name = 'steh', mal = 1, W = welt;
    knochenZurueck();
    if (G.v > 0.25) { name = G.v > (K.jetzt === 'renn' ? 2 : 2.4) ? 'renn' : 'geh'; mal = zahl(G.v / K.tempoVon(name), 0.6, 2.4); }
    else if (T && T.was === 'sitz') name = 'sitz';
    else if (T && T.was === 'freut') name = 'wedel';
    else if (!T && G.steht > 6) name = 'sitz';
    else if (!T && G.steht > 1) name = 'wedel';
    K.spiel(name, mal);
    hocke(K, T && T.was === 'haufen' ? zahl(Math.min(T.t, T.lang - T.t) * 2.5, 0, 1) : 0);
    K.schritt(dt);
    bello.g.position.set(G.x, W.y(G.x, G.z + W.dz), G.z + W.dz); bello.g.rotation.y = G.kurs; bello.g.updateMatrixWorld(true);
    // schnuppern, Bein heben, hinhocken (weich hinein und wieder hinaus)
    var lx = Math.cos(G.kurs), lz = -Math.sin(G.kurs), fx = Math.sin(G.kurs), fz = Math.cos(G.kurs);
    if (T && !(T.hin > 0) && T.lang) {
      var k = zahl(Math.min(T.t, T.lang - T.t) * 3, 0, 1); k = k * k * (3 - 2 * k);
      if (T.was === 'schnuppern') { biege('neck1', lx, 0, lz, k * 0.75); biege('head', lx, 0, lz, k * (0.35 + Math.sin(T.t * 11) * 0.05)); biege('neck1', 0, 1, 0, k * Math.sin(T.t * 2.1) * 0.3); }
      if (T.was === 'bein') { biege('rearUprL', fx, 0, fz, k * 1.05); }
      if (T.was === 'haufen') { biege('neck1', lx, 0, lz, -k * 0.12); }
    } else if (T && T.teil === 'nimm') { var n = Math.sin(Math.min(1, T.n / 0.55) * Math.PI); biege('neck1', lx, 0, lz, n * 0.8); biege('head', lx, 0, lz, n * 0.4); }
    // Stöckchen im Maul
    if (T && T.was === 'stock' && (T.teil === 'her' || (T.teil === 'nimm' && T.n > 0.28))) {
      knochen('jaw').getWorldPosition(v1); W.szene.worldToLocal(v1);
      stock.position.set(v1.x + fx * 0.1, v1.y - 0.01, v1.z + fz * 0.1); stock.rotation.set(0, G.kurs, 0);
    }
    // Leine: von der rechten Hand zum Halsband
    var leineDa = G.art === 'mit' && !ich.drin && !(T && T.was === 'stock');
    if (leineDa) {
      ich.figur.gelenke.handR.getWorldPosition(v1); W.szene.worldToLocal(v1);
      knochen('neck1').getWorldPosition(v2); W.szene.worldToLocal(v2);
      knochen('head').getWorldPosition(v3); W.szene.worldToLocal(v3); v2.lerp(v3, 0.4);
      if (v1.distanceTo(v2) < 9) { zeig(leineN); zieheLeine(v1, v2, LEINE); } else weg(leineN);
    } else weg(leineN);
    // die volle Tüte in der linken Hand
    if (G.haufen === 2 && G.art === 'mit' && !ich.drin) { zeig(tuete); ich.figur.gelenke.handL.getWorldPosition(v1); W.szene.worldToLocal(v1); tuete.position.copy(v1); } else weg(tuete);
  }
  // Hinhocken: halb stehen, halb sitzen. Dafür mischen wir die beiden Bewegungen selbst.
  function hocke(K, k) {
    var sitz = K.akt.sitz, steh = K.akt.steh;
    if (!sitz || !steh || (!k && !G.hockt)) return;
    if (k && !G.hockt) { sitz.reset(); sitz.play(); }
    G.hockt = k > 0;
    if (!k) { sitz.stop(); steh.setEffectiveWeight(1); return; }
    k = k * k * (3 - 2 * k) * 0.55;
    sitz.enabled = true; sitz.setEffectiveWeight(k); steh.setEffectiveWeight(1 - k);
  }

  // ---------- Knöpfe und Hinweise ----------
  function eimerNah(I) { for (var E = EIMER[welt.id], i = 0; i < E.length; i++) if (Math.hypot(I.x - E[i][0], I.z - E[i][1]) < EIMER_NAH) return true; return false; }
  function start(B) { return { text: '🦮 Bello anleinen und Gassi gehen', tun: function () { anleinen(B); } }; }
  function zweit() {
    if (!mit() || !welt) return [];
    var I = welt.ich(), i = land(I), L = [];
    if (I.drin || G.poseZeit > 0) return L;
    if (G.haufen === 1 && Math.hypot(i.x - G.hx, i.z - G.hz) < 2.4 && !(G.tut && G.tut.was === 'haufen')) L.push({ text: '🛍️ Häufchen aufheben', tun: hebeAuf });
    if (G.haufen === 2 && eimerNah(I)) L.push({ text: '🗑️ Tüte wegwerfen', tun: wegwerfen });
    if (G.tut) return L;
    if (welt.id === 'hof' && Math.hypot(I.x - HEIM[0], I.z - HEIM[1]) < 4.5 && G.weg > 15) L.push({ text: '🏠 Bello nach Hause bringen', tun: daheim });
    if (I.tempo < 0.5 && L.length < 2) {
      if (gras(i.x, i.z)) L.push({ text: '🪵 Stöckchen werfen', tun: wirf });
      L.push({ text: '🐾 „Sitz!“', tun: function () { G.tut = { was: 'sitz', t: 0, lang: 2.6 }; } });
    }
    return L;
  }
  function hebeAuf() { G.haufen = 2; weg(haufen); G.pose = 'pfluecken'; G.poseZeit = 0.9; KERN.klang('gut'); KERN.meldung('🛍️ Eingepackt! Jetzt fehlt nur noch ein Hunde-Eimer.', 'gut'); }
  function wegwerfen() { G.haufen = 3; weg(tuete); KERN.klang('gut'); KERN.meldung('🗑️ Super, alles sauber!', 'perfekt'); }
  function fehlt() {
    var L = [];
    if (G.weg < ZIEL.weg) L.push('noch ' + Math.max(10, Math.ceil((ZIEL.weg - G.weg) / 10) * 10) + ' Meter laufen');
    if (G.schnuppern < ZIEL.schnuppern) L.push('noch ' + (ZIEL.schnuppern - G.schnuppern) + '-mal schnuppern lassen');
    if (G.haufen < 3) L.push(G.haufen === 0 ? 'sein Häufchen machen' : G.haufen === 1 ? 'das Häufchen aufheben' : 'die Tüte in einen Hunde-Eimer werfen');
    if (G.stock < ZIEL.stock) L.push('Stöckchen holen');
    return L;
  }
  function daheim() {
    var L = fehlt(), W = welt, weit = Math.round(G.weg / 10) * 10;
    if (L.length) {
      W.karte('<h2>🐶 Schon nach Hause?</h2><p>Bello möchte heute noch:</p><p>' + L.join('<br>') + '</p>', [
        { text: '🦮 Weiter Gassi gehen', aktion: W.zu }, { text: '🏠 Trotzdem heimbringen', klasse: 'gross blass', aktion: function () { W.zu(); laufHeim(); KERN.meldung('🐶 Bello ist wieder zu Hause', 'gut'); } }]);
      return;
    }
    var neu = !heuteFertig();
    if (neu) { d.gassi = { tag: KALENDER.tag(), mal: (d.gassi && d.gassi.mal || 0) + 1 }; d.muenzen += LOHN; PERSONEN.freund('lotte', 1); STAND.speichere(); TERMINE.erlebt('gassi'); }
    KERN.klang('gut'); SOUND.spiel('hund', 0.7);
    laufHeim();
    W.karte('<h2>🦮 Das war eine tolle Runde!</h2><p>Ihr seid ' + weit + ' Meter gelaufen, Bello hat ' + G.schnuppern + '-mal geschnuppert und ' + G.stock + '-mal das Stöckchen geholt. Das Häufchen liegt im Eimer.</p><p>Jetzt ist er müde und glücklich.</p>' +
      (neu ? '<p>+' + LOHN + ' 🪙 · Lotte freut sich 💛</p>' : '<p>Münzen gab es heute schon. Bello freut sich trotzdem!</p>'), [{ text: 'Tschüss, Bello!', aktion: W.zu }]);
  }
  function hinweis() {
    if (!mit() || !welt) return null;
    var T = G.tut;
    if (T) {
      if (T.was === 'schnuppern') return '🐾 Bello schnuppert. Warte kurz auf ihn!';
      if (T.was === 'bein') return '🌳 Bello muss mal kurz an den Baum.';
      if (T.was === 'haufen') return '💩 Bello macht sein Häufchen. Warte kurz!';
      if (T.was === 'stock') return '🪵 Lauf, Bello! Hol das Stöckchen!';
      return null;
    }
    if (G.sagZeit > 0) return G.sag;
    if (G.haufen === 1) return '🛍️ Das Häufchen liegt noch da. Geh hin und heb es auf.';
    if (G.haufen === 2) return '🗑️ Such einen grünen Hunde-Eimer: beim Wohnhaus, am Südtor oder an der Landstraße.';
    var L = fehlt();
    return L.length ? '🦮 Bello möchte ' + L[0] + '.' : '🏠 Bello ist zufrieden. Bring ihn nach Hause zum Wohnhaus!';
  }
  function pose() { return !mit() ? null : G.pose || (G.tut && G.tut.was === 'stock' ? null : 'fuehren'); }

  // ---------- Kalender ----------
  TERMINE.neu({ id: 'gassi', bild: '🦮', name: 'Mit Bello Gassi gehen', text: 'Mit Bello Gassi gehen', frei: true, uhr: 7, bis: 20, um: 10, ort: 'Wohnhaus', hof: [HEIM[0], HEIM[1]],
    weg: 'Bello liegt auf dem Hof vor dem Wohnhaus.', start: 'Geh zu Bello und drücke „🦮 Bello anleinen und Gassi gehen“. Ihr könnt überall herumlaufen, auf dem Hof und draußen.',
    geht: function (tag) { return { fertig: !!d.gassi && d.gassi.tag === tag }; } });
  KALENDERSEITEN.laufend(function () {
    if (!mit()) return null;
    function s(text, fertig) { return { text: text, stand: fertig ? 'fertig' : 'kommt' }; }
    return { bild: '🦮', name: 'Gassi mit Bello', schritte: [s(ZIEL.weg + ' Meter laufen', G.weg >= ZIEL.weg), s(ZIEL.schnuppern + '-mal schnuppern lassen', G.schnuppern >= ZIEL.schnuppern),
      s('Häufchen aufheben und in den Eimer werfen', G.haufen === 3), s('Stöckchen werfen', G.stock >= ZIEL.stock), { text: 'Bello nach Hause bringen', stand: fehlt().length ? 'kommt' : 'jetzt' }] };
  });

  return { an: an, mit: mit, start: start, schritt: schritt, zweit: zweit, hinweis: hinweis, pose: pose, laufHeim: laufHeim, ende: ende, baueEimer: baueEimer, EIMER: EIMER,
    test: { G: function () { return G; } } };
})();
