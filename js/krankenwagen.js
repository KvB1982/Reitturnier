// ============================================================
//  KRANKENWAGEN  -  wenn im Reitunterricht ein Kind vom Pferd rutscht
//
//  Das passiert ganz selten (js/reitschule.js fragt hier vor jeder Stunde: vielleicht()). Das Kind plumpst in den
//  weichen Sand. Kein Blut, keine Schreie. Man lernt, was man dann tut:
//    anhalten → trösten → fragen, wo es wehtut → kühlen → 112 anrufen (Wo? Was? Wie viele? Nicht auflegen!)
//  Dann kommt der Krankenwagen, die Sanitäterin legt einen bunten Verband an und nimmt das Kind zum Nachschauen mit.
//  Am Abend ist es wieder da, und alle unterschreiben auf dem Verband – du mit dem Finger.
//  Die eigene Figur verletzt sich nie.
//
//  Spielstand: STAND.daten.verletzt = { id, art: 'arm' | 'knie' | 'fuss', farbe, tag, besuch, stunde (die wievielte Reitstunde), da, striche }
//  Die Sätze gibt es nur als Text, noch ohne Aufnahme.
// ============================================================
var KRANKENWAGEN = (function () {
  'use strict';
  var d = STAND.daten, C = null, T = null, wagen = null, sani = null;       // T = was gerade passiert

  // ---------- Zum Einstellen ----------
  var ERST_AB = 3, PAUSE = 6, CHANCE = 0.2;      // frühestens in der dritten Reitstunde, danach mindestens 6 Stunden Ruhe, dann bei jeder fünften
  var ZURUECK = 18;                              // um diese Uhrzeit ist das Kind wieder auf dem Hof
  // So fährt der Krankenwagen: von der Landstraße durch das Hoftor, am Stall vorbei, bis vor das Tor vom Trainingsplatz
  var WEG = [[62, -34.7], [28.5, -34.7], [23.6, -32.6], [22.4, -28.5], [22.3, -19.5], [20.6, -13.5], [20.4, 2], [19.4, 8], [14, 10.5], [1, 10.5], [-6, 14.6], [-12, 20], [-16.4, 22]];
  // … und zurück: rückwärts bis zum Stall (r), dort dreht er um und fährt vorwärts hinaus
  var FORT = [[-12, 20, 'r'], [-6, 14.6, 'r'], [1, 10.5, 'r'], [14, 10.5, 'r'], [19.5, 13, 'r'], [20.6, 5], [20.5, -13.5], [22.3, -19.5], [22.4, -28.5], [23.6, -32.6], [28.5, -34.7], [90, -34.7]];
  var FARBEN = [['❤️', 'Rot', 0xe0453a], ['💛', 'Gelb', 0xf4c430], ['💚', 'Grün', 0x4fae5a], ['💙', 'Blau', 0x3f7fd6], ['💜', 'Lila', 0x9b59d0]];
  var ARTEN = {
    arm: { wo: 'der Arm', sagt: 'Hier, am Arm. Es pocht ein bisschen.', kuehl: 'auf den Arm', arzt: 'Der Arm ist nur geprellt. Ein schöner fester Verband, dann wird das schnell wieder gut.' },
    knie: { wo: 'das Knie', sagt: 'Das Knie tut weh. Aber ich kann es bewegen.', kuehl: 'auf das Knie', arzt: 'Das Knie ist nur angestoßen. Ein weicher Verband, und morgen läufst du schon wieder.' },
    fuss: { wo: 'der Knöchel', sagt: 'Da unten, am Knöchel. Ich bin umgeknickt.', kuehl: 'auf den Knöchel', arzt: 'Der Knöchel ist ein bisschen verstaucht. Der Verband hält ihn schön fest.' }
  };
  var ANRUF = [
    { frage: '„Notruf 112. Wo ist es passiert?“', richtig: 'Auf dem Ponyhof, am Trainingsplatz.', falsch: [['Hier!', '„Hier kann ich leider nicht sehen. Sag mir den Ort: Wie heißt der Hof, und wo genau seid ihr?“'], ['Weiß ich nicht.', '„Schau dich in Ruhe um. Steht irgendwo ein Schild? Ohne den Ort finden wir euch nicht.“']] },
    { frage: '„Gut gemacht. Was ist passiert?“', richtig: '{kind} ist vom Pferd gerutscht. {wo} tut weh.', falsch: [['Das Pferd hat Hunger.', '„Dafür schicke ich keinen Krankenwagen. Ist denn jemand verletzt? Erzähl mir, was passiert ist.“'], ['Es war so schönes Wetter …', '„Das glaube ich. Aber kurz und genau: Wer hat sich wehgetan, und wie?“']] },
    { frage: '„Verstanden. Wie viele Verletzte sind es?“', richtig: 'Ein Kind.', falsch: [['Drei Pferde!', '„Oh, sind die Pferde verletzt? Nein? Dann zähl bitte nur, wer Hilfe braucht.“'], ['Ganz viele Leute gucken.', '„Die Zuschauer zählen nicht. Wie viele brauchen Hilfe?“']] },
    { frage: '„Der Krankenwagen fährt los! Bleib noch kurz dran, falls ich etwas fragen muss.“', richtig: 'Ja, ich warte, bis du Tschüs sagst.', falsch: [['Tschüs!', '„Halt, noch nicht auflegen! Erst wenn ich sage, dass ich alles weiß. Jetzt habe ich alles.“']] }
  ];

  // ---------- Passiert heute etwas? ----------
  function vielleicht() {
    var n = REITSCHULE.stand().stunden + 1, bt = FERIEN.besuchsTag();
    if (bt === 3 || n < ERST_AB || (d.verletzt && n - d.verletzt.stunde < PAUSE) || !d.stunde || d.stunde > 16) return false;       // am letzten Tag nicht: Abends soll das Kind ja wieder da sein
    return Math.random() < CHANCE;
  }
  // Mit wem ist etwas passiert, solange dieser Besuch dauert?
  function verletzt(G) { var v = d.verletzt; return !!(v && G && G.wer && v.id === G.wer.id && v.besuch === FERIEN.besuchNr()); }
  // Ist das Kind gerade beim Arzt?
  function weg(G) { return verletzt(G) && d.verletzt.tag === KALENDER.tag() && d.stunde < ZURUECK && !(T && T.G === G); }

  // ---------- Der Krankenwagen: ein Kastenwagen aus vielen kleinen Teilen. Vorn ist +z ----------
  function baueWagen() {
    var g = new THREE.Group(), K = FORMEN.Kleber(), ROT = 0xd8322a, WEISS = 0xf7f5ef, GELB = 0xf3c62a, GLAS = 0x26323d, DUNKEL = 0x2b2e33;
    // Umriss von der Seite: Haube, schräge Scheibe, Fahrerhaus. Die Platte liegt längs, deshalb gedreht.
    K.an({ dy: -Math.PI / 2 }, function () {
      K.farbe(WEISS).platte([[0.9, 0.42], [2.72, 0.42], [2.78, 0.62], [2.76, 1.02], [2.62, 1.16], [1.98, 1.3], [1.42, 2.12], [0.9, 2.2]], 1.96);
      K.farbe(GLAS).platte([[1.0, 1.32], [1.86, 1.32], [1.37, 2.0], [1.0, 2.04]], 1.985);
      K.farbe(WEISS).platte([[1.14, 1.3], [1.2, 1.3], [1.2, 2.08], [1.14, 2.08]], 2.0);
      K.farbe(DUNKEL).platte([[-2.7, 0.34], [2.7, 0.34], [2.7, 0.46], [-2.7, 0.46]], 1.86);
      // Radläufe
      [-1.6, 1.86].forEach(function (x) { var p = [], i; for (i = 0; i <= 10; i++) p.push([x + Math.cos(i / 10 * Math.PI) * 0.47, 0.4 + Math.sin(i / 10 * Math.PI) * 0.47]); K.farbe(DUNKEL).platte(p, 2.02); });
    });
    K.farbe(GLAS).flaeche([[-0.86, 1.33, 2.0], [0.86, 1.33, 2.0], [0.8, 2.06, 1.5], [-0.8, 2.06, 1.5]]);
    // Koffer hinten mit Streifen
    K.farbe(WEISS).kasten(2.1, 2.08, 3.62, 0, 1.5, -0.9, 0.05);
    K.farbe(ROT).kasten(2.12, 0.34, 3.6, 0, 1.12, -0.9, 0).farbe(GELB).kasten(2.125, 0.1, 3.6, 0, 0.88, -0.9, 0).farbe(ROT).kasten(1.985, 0.26, 1.72, 0, 0.98, 1.8, 0);
    K.farbe(GELB).kasten(1.99, 0.08, 1.7, 0, 0.78, 1.8, 0);
    [-1, 1].forEach(function (s) {
      // Fenster und Schiebetür
      K.farbe(GLAS).kasten(0.02, 0.5, 0.8, s * 1.055, 1.95, 0.15, 0).farbe(0xd9e6ee).kasten(0.02, 0.44, 0.74, s * 1.06, 1.95, 0.15, 0).farbe(0xb9b5aa).kasten(0.02, 1.85, 0.02, s * 1.056, 1.5, 0.66, 0).kasten(0.02, 1.85, 0.02, s * 1.056, 1.5, -0.36, 0);
      K.farbe(DUNKEL).kasten(0.05, 0.05, 0.16, s * 1.07, 1.36, -0.24).kasten(0.05, 0.05, 0.16, s * 1.0, 1.24, 1.12);
      // Rotes Kreuz? Nein: ein blauer Stern wie auf echten Rettungswagen
      K.an({ x: s * 1.06, y: 1.86, z: -1.6, dy: s * Math.PI / 2 }, function () { K.farbe(0x2f6fc4); for (var i = 0; i < 3; i++) K.an({ dz: i * Math.PI / 3 }, function () { K.kasten(0.16, 0.62, 0.02, 0, 0, 0, 0); }); K.farbe(WEISS).kasten(0.03, 0.4, 0.03, 0, 0, 0, 0); });
      // Spiegel, Scheinwerfer, Rücklichter, Räder
      K.farbe(DUNKEL).kasten(0.16, 0.26, 0.1, s * 1.1, 1.5, 1.72).farbe(0xfff6d8).kasten(0.36, 0.2, 0.06, s * 0.72, 0.86, 2.75).farbe(0xf39c12).kasten(0.1, 0.2, 0.06, s * 0.94, 0.86, 2.72);
      K.farbe(0xc4231c).kasten(0.14, 0.42, 0.05, s * 0.92, 0.95, -2.72).farbe(0xf39c12).kasten(0.14, 0.14, 0.05, s * 0.92, 1.26, -2.72);
      [-1.6, 1.86].forEach(function (z) { K.an({ x: s * 0.84, y: 0.4, z: z, dz: Math.PI / 2 }, function () { K.farbe(0x1d1f22).walze(0.4, 0.4, 0.26, 0, -0.13, 0, 18).farbe(0xc9ccd0).walze(0.23, 0.23, 0.28, 0, -0.14, 0, 12).farbe(0x6d7278).walze(0.07, 0.07, 0.3, 0, -0.15, 0, 8); }); });
    });
    // Hecktüren, Trittbrett, Kühlergrill, Stoßstange, Balken für das Blaulicht
    K.farbe(GLAS).kasten(0.7, 0.55, 0.02, -0.46, 1.95, -2.72, 0).kasten(0.7, 0.55, 0.02, 0.46, 1.95, -2.72, 0).farbe(0xb9b5aa).kasten(0.02, 1.9, 0.02, 0, 1.5, -2.72, 0).farbe(DUNKEL).kasten(1.9, 0.12, 0.3, 0, 0.42, -2.8).kasten(1.96, 0.2, 0.16, 0, 0.52, 2.78).kasten(0.9, 0.16, 0.04, 0, 0.86, 2.77);
    K.farbe(0xe9e6dc).kasten(1.5, 0.1, 0.4, 0, 2.2, 1.2).kasten(1.7, 0.06, 0.3, 0, 2.57, -2.4);
    var m = K.netz(); g.add(m);
    var L = FORMEN.Kleber(); L.farbe(0xffffff); [-0.5, 0.5].forEach(function (x) { L.walze(0.14, 0.12, 0.17, x, 2.24, 1.2, 12); }); [-0.7, 0.7].forEach(function (x) { L.walze(0.1, 0.09, 0.13, x, 2.59, -2.4, 10); });
    var blau = new THREE.MeshBasicMaterial({ color: 0x2a6fe0 }), l = new THREE.Mesh(L.form(), blau); g.add(l);
    var s1 = BAU.tafel('RETTUNGSDIENST', 0.3, { grund: 'rgba(0,0,0,0)', farbe: '#ffffff', schrift: 48, rand: 4 }), s2 = BAU.tafel('112', 0.5, { grund: 'rgba(0,0,0,0)', farbe: '#c4231c', schrift: 72, rand: 4 });
    [-1, 1].forEach(function (s) { var a = s < 0 ? s1 : s1.clone(), b = s < 0 ? s2 : s2.clone(); a.position.set(s * 1.075, 1.12, -0.95); a.rotation.y = s * Math.PI / 2; b.position.set(s * 1.075, 2.28, -0.9); b.rotation.y = s * Math.PI / 2; b.scale.setScalar(0.72); g.add(a, b); });
    g.traverse(function (o) { o.userData.immerDa = true; });
    C.szene.add(g);
    return { g: g, blau: blau, x: WEG[0][0], z: WEG[0][1], kurs: 0, weg: null, v: 0, wand: null };
  }
  function wagenFahre(weg, fort) {
    var W = wagen; W.weg = weg.slice(); W.fort = !!fort; W.g.visible = true;
    if (W.wand) { C.waende.splice(C.waende.indexOf(W.wand), 1); W.wand = null; }
  }
  function wagenSchritt(dt) {
    var W = wagen; if (!W || !W.g.visible) return;
    W.t = (W.t || 0) + dt;
    W.blau.color.setHex(W.licht && Math.floor(W.t * 5) % 2 ? 0xbfe0ff : 0x1c4fb0);
    if (W.weg && W.weg.length) {
      var p = W.weg[0], dx = p[0] - W.x, dz = p[1] - W.z, e = Math.hypot(dx, dz), rest = e; for (var i = 1; i < W.weg.length; i++) rest += Math.hypot(W.weg[i][0] - W.weg[i - 1][0], W.weg[i][1] - W.weg[i - 1][1]);
      var rueck = p[2] === 'r', S = C.S, vx = W.x + dx / (e || 1) * 3.4, vz = W.z + dz / (e || 1) * 3.4;
      if (rueck !== W.war) { W.war = rueck; W.v = 0; }
      var soll = Math.min(rueck ? 3.4 : W.z < -20 ? 9 : 7, 0.5 + rest * 0.7);
      if (Math.hypot(S.x - vx, S.z - vz) < 2.4) soll = 0;            // du stehst im Weg: Er wartet W.v += (soll - W.v) * Math.min(1, dt * 1.6);
      var ziel = Math.atan2(dx, dz) + (rueck ? Math.PI : 0), df = Math.atan2(Math.sin(ziel - W.kurs), Math.cos(ziel - W.kurs)); W.kurs += df * Math.min(1, dt * 2.6);
      if (e < Math.max(W.weg.length > 1 ? 1.2 : 0.25, W.v * dt)) W.weg.shift(); else { var ri = W.kurs + (rueck ? Math.PI : 0), g = Math.min(1, Math.max(0, 1.4 - Math.abs(df) * 1.6)); W.x += (dx / e * (1 - g) + Math.sin(ri) * g) * W.v * dt; W.z += (dz / e * (1 - g) + Math.cos(ri) * g) * W.v * dt; }
      if (!W.weg.length) {
        W.v = 0;
        if (W.fort) { W.g.visible = false; }
        else { W.wand = [W.x - 2.9, W.z - 1.15, W.x + 2.9, W.z + 1.15]; C.waende.push(W.wand); }
      }
    }
    W.g.position.set(W.x, 0, W.z); W.g.rotation.y = W.kurs;
  }
  function tatue() { for (var i = 0; i < 4; i++) { KERN.ton(435, 0.34, 'triangle', 0.09, i * 0.76); KERN.ton(580, 0.34, 'triangle', 0.09, i * 0.76 + 0.38); } }

  // ---------- Der Sturz ----------
  function los(G) {
    var P = G.pferd, M = REITSCHULE.MITTE, nx = M[0] - P.x, nz = M[1] - P.z, n = Math.hypot(nx, nz) || 1, arten = Object.keys(ARTEN);
    nx /= n; nz /= n;
    var bett = G.platz; HOFKINDER.steigAb(G); G.platz = bett; P.kindArt = 'steh'; P.tier.setzeSattel(true, P.st.ausruestung && P.st.ausruestung.decke); P.tier.setzeZaum(true, true);
    T = { G: G, P: P, teil: 'fallen', t: 0, art: arten[Math.floor(Math.random() * arten.length)], nx: nx, nz: nz, von: [P.x, 1.0, P.z], nach: [P.x + nx * 1.7, P.z + nz * 1.7], phase: 0, staub: [], bw: 0 };
    G.figur.setzePose({ armL: [-0.6, 0, 1.2], armR: [-0.6, 0, -1.2], beinL: [-1.0, 0, 0.2], beinR: [-0.8, 0, -0.2], knieL: [0.8, 0, 0], knieR: [0.7, 0, 0], hoch: 0.35 }, true);
    C.setzeModus('tisch', API); C.zeigeWerkzeug([{ bild: '✋', text: 'Alle anhalten!', klasse: 'los', tun: anhalten }]);
    FERIEN.sag(G, 'Huch!', 1.6); KERN.ton(420, 0.25, 'sine', 0.12); KERN.ton(260, 0.25, 'sine', 0.12, 0.18);
  }
  // Kamera von der Mitte der Bahn aus: So steht kein Pferd dazwischen
  function nahKamera(ab, hoch, blickHoch) {
    var K = T.nach, s = window.innerWidth / window.innerHeight, w = s < 1 ? 1.3 : 1, c = Math.cos(0.5), q = Math.sin(0.5), x = T.nx * c - T.nz * q, z = T.nx * q + T.nz * c;
    C.setzeKamera({ pos: new THREE.Vector3(K[0] + x * ab * w, hoch * w, K[1] + z * ab * w), blick: new THREE.Vector3(K[0], blickHoch || 0.6, K[1]) }, true);
  }
  function plumps() {
    KERN.ton(95, 0.22, 'sine', 0.3); SOUND.boden('sand');
    var m = new THREE.MeshBasicMaterial({ color: 0xe9d6a8, transparent: true, opacity: 0.55, depthWrite: false }), form = new THREE.SphereGeometry(0.16, 8, 6);
    for (var i = 0; i < 8; i++) { var o = new THREE.Mesh(form, m); o.userData.immerDa = true; o.position.set(T.nach[0], 0.1, T.nach[1]); o.userData.w = i / 8 * Math.PI * 2; C.szene.add(o); T.staub.push(o); }
    T.staubT = 0;
  }
  function staubSchritt(dt) {
    if (!T.staub.length) return;
    T.staubT += dt; var k = T.staubT / 0.9;
    T.staub.forEach(function (o) { o.position.set(T.nach[0] + Math.cos(o.userData.w) * k * 0.9, 0.12 + Math.sin(k * Math.PI) * 0.25, T.nach[1] + Math.sin(o.userData.w) * k * 0.9); o.scale.setScalar(1 + k * 1.4); });
    T.staub[0].material.opacity = Math.max(0, 0.55 * (1 - k));
    if (k >= 1) staubWeg();
  }
  function staubWeg() { if (!T.staub.length) return; T.staub[0].material.dispose(); T.staub[0].geometry.dispose(); T.staub.forEach(function (o) { C.szene.remove(o); }); T.staub = []; }

  // ---------- Schritt für Schritt helfen ----------
  function knopf(bild, text, tun) { C.zeigeWerkzeug([{ bild: bild, text: text, klasse: 'los', tun: function () { KERN.ton(560, 0.08, 'triangle', 0.1); tun(); } }]); }
  function anhalten() {
    if (!T || (T.teil !== 'fallen' && T.teil !== 'sitzt')) return;
    REITSCHULE.haltAn(); T.gehalten = true;
    if (T.teil === 'sitzt') lauf(); else C.zeigeWerkzeug(null);
  }
  function lauf() {
    T.teil = 'hin'; C.zeigeWerkzeug(null);
    T.ziel = [T.nach[0] - T.nz * 0.95, T.nach[1] + T.nx * 0.95]; T.dann = function () { T.teil = 'trost'; C.S.kurs = Math.atan2(T.nach[0] - C.S.x, T.nach[1] - C.S.z); C.S.figur.setzePose(KNIET); knopf('🤗', 'Trösten', troesten); };
    nahKamera(4.5, 2.3, 0.45);
  }
  var KNIET = { beinL: [-1.45, 0, 0], knieL: [1.45, 0, 0], beinR: [0.1, 0, 0], knieR: [1.55, 0, 0], armR: [-0.95, 0, 0.1], ellR: [-0.35, 0, 0], armL: [-0.6, 0, 0], ellL: [-0.7, 0, 0], rumpf: [0.28, 0, 0], hoch: 0.5 };
  // Sie sitzt AUF dem Sand: ein Bein liegt ausgestreckt, das andere ist angewinkelt, der Fuß steht auf dem Boden
  var SITZT = { beinL: [-1.64, 0, 0.2], beinR: [-2.38, 0, -0.14], knieL: [0.06, 0, 0], knieR: [1.5, 0, 0], armL: [-0.5, 0, 0.1], armR: [-0.75, 0, 0.25], ellL: [-0.7, 0, 0], ellR: [-1.0, 0, 0], rumpf: [0.12, 0, 0], kopf: [0.18, 0, 0], hoch: 0.075 };
  function troesten() {
    T.teil = 'wo'; C.zeigeWerkzeug(null);
    FERIEN.sag(T.G, 'Danke, dass du da bist.', 4); PERSONEN.freund(T.G.wer.id, 1); KERN.klang('gut');
    PARTY.zeigeText('🤗 Du nimmst ' + T.G.wer.name + ' in den Arm', 'Der Sand ist weich, zum Glück! ' + T.G.wer.name + ' hat ja auch einen Helm auf. Erst mal tief durchatmen. Jetzt fragst du nach.', [['Wo tut es denn weh?', function () {
      FERIEN.sag(T.G, ARTEN[T.art].sagt, 6);
      PARTY.zeigeText('', '„' + ARTEN[T.art].sagt + '“<br>Kühlen hilft. In der Tasche am Zaun liegt ein Kühlkissen.', [['🧊 Kühlkissen holen', kuehlen]]);
    }]]);
  }
  function stelle(G, art) { var g = G.figur.gelenke; return art === 'arm' ? [g.ellL, -0.12] : art === 'knie' ? [g.knieL, -0.02] : [g.knieL, -0.32]; }
  function kuehlen() {
    PARTY.textWeg(); T.teil = 'kuehlen'; T.kalt = 0;
    var o = stelle(T.G, T.art), K = FORMEN.Kleber(); K.farbe(0x6fb7f0).kasten(0.15, 0.17, 0.06, 0, 0, 0, 0.025).farbe(0xdff1ff).kasten(0.1, 0.02, 0.065, 0, 0.03, 0, 0).kasten(0.1, 0.02, 0.065, 0, -0.03, 0, 0);
    T.kissen = K.netz(); T.kissen.position.set(0, T.art === 'fuss' ? -0.24 : o[1], 0.085); o[0].add(T.kissen);
    FERIEN.sag(T.G, 'Brrr, ist das kalt!', 3); knopfKuehl();
  }
  function knopfKuehl() { knopf('🧊', 'Kühlen ' + '●'.repeat(T.kalt) + '○'.repeat(3 - T.kalt), function () { T.kalt++; KERN.ton(900 + T.kalt * 120, 0.15, 'sine', 0.08); if (T.kalt >= 3) { C.zeigeWerkzeug(null); FERIEN.sag(T.G, 'Das tut gut.', 3); knopf('📞', '112 anrufen', function () { C.zeigeWerkzeug(null); T.teil = 'anruf'; T.frage = 0; C.S.figur.setzePose(TELEFON); anruf(''); }); } else knopfKuehl(); }); }
  var TELEFON = { armR: [-0.7, 0, -0.35], ellR: [-2.1, 0, 0.2], armL: [-0.5, 0, 0], ellL: [-0.7, 0, 0], beinL: [-1.45, 0, 0], knieL: [1.45, 0, 0], beinR: [0.1, 0, 0], knieR: [1.55, 0, 0], rumpf: [0.1, 0, 0], hoch: 0.5 };
  function anruf(vorher) {
    var F = ANRUF[T.frage], wo = ARTEN[T.art].wo, wahl = [[F.richtig.replace('{kind}', T.G.wer.name).replace('{wo}', wo.charAt(0).toUpperCase() + wo.slice(1)), function () {
      KERN.klang('gut'); if (++T.frage < ANRUF.length) anruf(''); else warten();
    }]];
    F.falsch.forEach(function (f) { wahl.push([f[0], function () { KERN.ton(300, 0.12, 'triangle', 0.1); if (T.frage === ANRUF.length - 1) { anrufEnde(f[1]); return; } anruf(f[1]); }]); });
    if (Math.random() < 0.6) wahl.push(wahl.shift());
    PARTY.zeigeText('📞 112 · Frage ' + (T.frage + 1) + ' von ' + ANRUF.length, vorher || F.frage, wahl);
  }
  function anrufEnde(text) { PARTY.zeigeText('📞 112', text, [['Gut, tschüs!', warten]]); }
  function warten() {
    T.teil = 'warten'; T.t = 0; C.S.figur.setzePose(KNIET);
    if (!wagen) wagen = baueWagen();
    wagen.x = WEG[0][0]; wagen.z = WEG[0][1]; wagen.kurs = -Math.PI / 2; wagen.v = 8; wagen.war = false; wagen.licht = true; wagenFahre(WEG.slice(1)); tatue();
    PARTY.zeigeText('🚑 Der Krankenwagen ist unterwegs', 'Das hast du ganz ruhig und richtig gemacht. Merk dir: <b>Wo? Was? Wie viele? Und dann warten.</b><br><small>Die 112 ruft man nur an, wenn wirklich jemand Hilfe braucht.</small>', []);
    var s = window.innerWidth / window.innerHeight, w = s < 1 ? 1.35 : 1;
    T.torKamera = { pos: new THREE.Vector3(16.4, 3.1, -24), blick: new THREE.Vector3(25.5, 1.3, -34) }; C.setzeKamera(T.torKamera, true);       // zuerst sieht man das Hoftor
    T.platzKamera = { pos: new THREE.Vector3(-13 - 11 * w, 3.2 * w, 21 + 2.6 * w), blick: new THREE.Vector3(-13, 1.2, 21.6) };
  }
  function aussteigen() {
    T.teil = 'sani'; PARTY.textWeg(); wagen.licht = true;
    if (!sani) {
      var f = baueFigur({ art: 'maedchen', jacke: '#e4572e', hose: '#c8391f', stiefel: '#17181a', haare: '#5b3a1e', frisur: 'zopf', helm: '#111111' }, { helm: false });
      var K = FORMEN.Kleber(); K.farbe(0xd8322a).kasten(0.4, 0.26, 0.17, 0, -0.62, 0.02, 0.03).farbe(0xffffff).kasten(0.05, 0.14, 0.18, 0, -0.62, 0.02, 0).kasten(0.14, 0.05, 0.18, 0, -0.62, 0.02, 0).farbe(0x2b2e33).kasten(0.16, 0.02, 0.03, 0, -0.47, 0.02);
      var tasche = K.netz(); f.gelenke.ellL.add(tasche); tasche.position.y = 0.2;
      C.szene.add(f.wurzel); sani = { figur: f, tasche: tasche, phase: 0 };
    }
    sani.figur.wurzel.visible = true; sani.tasche.visible = true; sani.x = -18.2; sani.z = 20.3; sani.kurs = -1.5; sani.figur.setzePose('steh', true); sani.figur.setzeHoehe(0.8, true);
    sani.weg = [[-21, 22], [-23.6, 22], [T.nach[0] + T.nz * 1.0 + T.nx * 0.2, T.nach[1] - T.nx * 1.0 + T.nz * 0.2]];
    sani.dann = function () {
      nahKamera(4.7, 2.4, 0.4); sani.kurs = Math.atan2(T.nach[0] - sani.x, T.nach[1] - sani.z); sani.figur.setzePose(KNIET); T.teil = 'verband';
      PARTY.zeigeText('🩹 Sanitäterin Jana', '„Hallo ' + T.G.wer.name + '! Ich bin Jana. Du bist ja tapfer. Und du hast toll geholfen! ' + ARTEN[T.art].arzt + ' Welche Farbe soll er haben?“', FARBEN.map(function (f, i) { return [f[0] + ' ' + f[1], function () { verbinde(i); }]; }));
    };
  }
  // Der Verband: eine Rolle aus Stoffbahnen um Arm, Knie oder Knöchel
  function verbandAn(G) {
    if (G.verband) return;
    var o = stelle(G, d.verletzt.art), K = FORMEN.Kleber(), F = FARBEN[d.verletzt.farbe][2], arm = d.verletzt.art === 'arm', r = arm ? 0.056 : 0.082, i;
    for (i = 0; i < 6; i++) K.farbe(F, i % 2 ? 0.86 : 1).an({ y: (i - 2.5) * 0.034, dz: 0.16 }, function () { K.walze(r + (i % 2) * 0.004, r + 0.005, 0.04, 0, -0.02, 0, 12); });
    K.farbe(0xffffff).kasten(0.05, 0.04, 0.012, 0, 0.02, r + 0.004, 0.004);
    G.verband = K.netz(); G.verband.position.y = o[1]; o[0].add(G.verband);
  }
  function verbandWeg(G) { if (!G.verband) return; G.verband.parent.remove(G.verband); G.verband.geometry.dispose(); G.verband = null; }
  function verbinde(farbe) {
    if (T.teil !== 'verband') return;
    T.teil = 'fertig'; kissenWeg();
    d.verletzt = { id: T.G.wer.id, art: T.art, farbe: farbe, tag: KALENDER.tag(), besuch: FERIEN.besuchNr(), stunde: REITSCHULE.stand().stunden + 1, da: false, striche: null };
    STAND.tagebuch('verband'); STAND.speichere(); verbandAn(T.G); KERN.klang('gut'); FERIEN.sag(T.G, 'Ooh, ist der schön!', 4);
    PARTY.zeigeText('🩹 Sanitäterin Jana', '„Fertig! Zur Sicherheit schaut im Krankenhaus noch jemand kurz darauf. <b>Heute Abend bist du wieder da</b>, ' + T.G.wer.name + '. Magst du mal im Krankenwagen mitfahren?“', [['Bis heute Abend! 👋', einsteigen]]);
  }
  function kissenWeg() { if (T.kissen) { T.kissen.parent.remove(T.kissen); T.kissen.geometry.dispose(); T.kissen = null; } }
  function einsteigen() {
    PARTY.textWeg(); T.teil = 'gehen'; T.G.figur.setzePose('steh'); T.G.figur.setzeHoehe(0.8); T.G.figur.setzeHelm(false); C.S.figur.setzePose('winken'); C.S.figur.setzeHoehe(0.8);
    sani.figur.setzePose('steh'); sani.figur.setzeHoehe(0.8);
    var tor = [[-23.6, 22], [-20.8, 21.4], [-18.4, 20.2]];
    sani.weg = tor.slice(); sani.dann = function () { sani.figur.wurzel.visible = false; sani.da = true; };
    T.kindWeg = tor.map(function (p) { return [p[0], p[1] + 0.5]; }); T.wart = 0.8; sani.da = false;
    var s = window.innerWidth / window.innerHeight, w = s < 1 ? 1.35 : 1;
    T.schnitt = 2.2; T.torKamera = { pos: new THREE.Vector3(-16 - 9 * w, 3.6 * w, 21 + 8 * w), blick: new THREE.Vector3(-17.5, 1.1, 21.4) };
  }
  function abfahrt() {
    T.teil = 'ab'; T.t = 0; T.G.da = false; T.G.figur.wurzel.visible = false;
    KERN.meldung('👋 ' + T.G.wer.name + ' winkt aus dem Fenster. Bis heute Abend!', 'gut'); wagen.licht = false;
    wagenFahre(FORT, true);
  }
  function fertig() {
    var G = T.G, P = T.P;
    staubWeg(); G.plan = []; G.modus = 'klinik'; T = null;
    REITSCHULE.nachSturz(G, P);
  }

  // ---------- Jedes Bild ----------
  function geh(o, dt, tempo) {          // o = { x, z, kurs, phase, weg }; gibt true zurück, wenn es da ist
    if (!o.weg || !o.weg.length) return true;
    var p = o.weg[0], dx = p[0] - o.x, dz = p[1] - o.z, e = Math.hypot(dx, dz), s = Math.min(e, tempo * dt);
    if (e < 0.12) { o.weg.shift(); return !o.weg.length; }
    var df = Math.atan2(Math.sin(Math.atan2(dx, dz) - o.kurs), Math.cos(Math.atan2(dx, dz) - o.kurs)); o.kurs += df * Math.min(1, dt * 9);
    o.x += dx / e * s; o.z += dz / e * s; o.phase += s * 4.2; return false;
  }
  function schritt(dt) {
    if (!C) return;
    FERIEN.kinder().forEach(function (G) { if (G && G.wer) { if (verletzt(G)) verbandAn(G); else verbandWeg(G); } });
    var v = d.verletzt;
    if (v && !v.da && !T && (v.tag < KALENDER.tag() || d.stunde >= ZURUECK)) {
      v.da = true; STAND.speichere();
      var K = FERIEN.GAESTE.filter(function (b) { return b.id === v.id; })[0];
      if (v.besuch === FERIEN.besuchNr() && K) KERN.meldung('🚑 ' + K.name + ' ist wieder da und lacht! Auf dem Verband ist noch Platz für Unterschriften.', 'perfekt');
    }
    wagenSchritt(dt);
    if (sani && sani.figur.wurzel.visible) {
      var da = geh(sani, dt, 2.3), f = sani.figur;
      if (da && sani.dann) { var tu = sani.dann; sani.dann = null; tu(); }
      f.gehe(sani.phase, sani.weg && sani.weg.length ? 0.9 : 0); f.bewege(dt); f.wurzel.position.set(sani.x, 0, sani.z); f.wurzel.rotation.y = sani.kurs;
    }
    if (!T) return;
    var G = T.G, F = G.figur, S = C.S; T.t += dt; staubSchritt(dt);
    var lauft = 0, y = 0;
    if (T.teil === 'fallen') {
      var q = Math.min(1, T.t / 0.85); G.x = T.von[0] + (T.nach[0] - T.von[0]) * q; G.z = T.von[2] + (T.nach[1] - T.von[2]) * q; y = T.von[1] * (1 - q * q); G.kurs = Math.atan2(T.nx, T.nz);
      if (q >= 1) { plumps(); T.teil = 'sitzt'; T.t = 0; F.setzePose(SITZT); FERIEN.sag(G, 'Autsch!', 3); if (T.gehalten) lauf(); }
    } else if (T.teil === 'sitzt' && T.t > 5) anhalten();                    // die Pferde bleiben von allein stehen
    if (T.teil === 'gehen' && (T.wart -= dt) < 0) {
      var K2 = { x: G.x, z: G.z, kurs: G.kurs, phase: G.phase, weg: T.kindWeg }, da2 = geh(K2, dt, 1.55); G.x = K2.x; G.z = K2.z; G.kurs = K2.kurs; G.phase = K2.phase; lauft = da2 ? 0 : 0.8;
      T.schnitt -= dt; if (T.torKamera && T.schnitt < 0) { C.setzeKamera(T.torKamera, false); T.torKamera = null; }
      if (da2 && sani.da) abfahrt();
    }
    if (T.torKamera && T.teil === 'warten' && T.platzKamera) T.torKamera.blick.set(Math.min(wagen.x, 34), 1.3, wagen.z);          // der Blick fährt mit
    if (T.platzKamera && T.teil === 'warten' && wagen.z > -19 && wagen.x < 30) { C.setzeKamera(T.platzKamera, true); T.platzKamera = null; tatue(); }
    if (T.teil === 'warten' && wagen && !(wagen.weg && wagen.weg.length) && T.t > 3) aussteigen();
    if (T.teil === 'ab' && T.t > 5) { fertig(); return; }
    // Du läufst hin
    if (T.ziel) {
      var ich = { x: S.x, z: S.z, kurs: S.kurs, phase: S.phase || 0, weg: [T.ziel] }, bin = geh(ich, dt, 3.6); S.x = ich.x; S.z = ich.z; S.kurs = ich.kurs; T.phase = ich.phase; S.phase = ich.phase;
      S.figur.setzePose('steh'); S.figur.gehe(S.phase, bin ? 0 : 1);
      if (bin) { T.ziel = null; S.figur.gehe(0, 0); T.dann(); }
    }
    if (G.blase) { G.blasZeit -= dt; G.blase.visible = G.blasZeit > 0; }
    F.wurzel.visible = G.da; F.gehe(G.phase, lauft); F.bewege(dt); F.wurzel.position.set(G.x, y, G.z); F.wurzel.rotation.y = G.kurs; F.wurzel.rotation.z = 0;
  }

  // ---------- Auf dem Verband unterschreiben ----------
  function offen(G) { return verletzt(G) && d.verletzt.da && !d.verletzt.striche; }
  function patient() { return FERIEN.kinder().filter(function (G) { return G && G.da && verletzt(G); })[0] || null; }
  function nahe(G) { return G && Math.hypot(G.x - C.S.x, G.z - C.S.z) < 3; }
  function maleVerband(c, striche) {
    var g = c.getContext('2d'), v = d.verletzt, W = c.width, H = c.height, F = '#' + ('000000' + FARBEN[v.farbe][2].toString(16)).slice(-6), i, namen = ['Lotte', 'Mia', 'Emma', 'Jonas', 'Hanna', 'Ben', 'Lina', 'Paul'].concat(FERIEN.kinder().filter(function (G) { return G && G.wer && G.wer.id !== v.id; }).map(function (G) { return G.wer.name; }));
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(20, 40, W - 40, H - 80); g.clip(); g.fillStyle = F; g.fillRect(0, 0, W, H);
    for (i = -2; i < 14; i++) { g.save(); g.translate(i * 78, 0); g.rotate(0.13); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(0, -80, 38, H + 160); g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = 2; g.strokeRect(0, -80, 78, H + 160); g.restore(); }
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(W * 0.27, H * 0.36, W * 0.46, H * 0.3);
    var farben = ['#1c2f6b', '#7a1f1f', '#1f4d2a', '#40206b', '#222222'], orte = [[90, 100, -0.12], [240, 90, 0.06], [400, 104, -0.05], [560, 88, 0.1], [710, 110, -0.08], [84, 230, 0.14], [716, 235, -0.1], [92, 348, -0.05], [240, 368, 0.07], [400, 356, -0.06], [560, 372, 0.05], [706, 345, 0.12]];
    g.textAlign = 'center'; namen.forEach(function (n, k) { var o = orte[k % orte.length]; g.save(); g.translate(o[0], o[1]); g.rotate(o[2]); g.fillStyle = farben[k % 5]; g.font = 'italic bold ' + (28 + k % 3 * 5) + 'px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive'; g.fillText(n + (k % 4 === 0 ? ' ♥' : k % 4 === 2 ? ' ☺' : ''), 0, 0); g.restore(); });
    g.restore(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#141414'; g.lineWidth = 6;
    striche.forEach(function (s) { g.beginPath(); for (var k = 0; k < s.length; k += 2) { if (k) g.lineTo(s[k], s[k + 1]); else g.moveTo(s[k], s[k + 1]); } if (s.length === 2) g.lineTo(s[0] + 0.1, s[1]); g.stroke(); });
  }
  function unterschreiben() {
    var G = patient(), striche = [], zieht = null; if (!G) return;
    PERSONEN.halte(G.wer.id, 20);
    C.karte('<h2>✍️ Der Verband von ' + KERN.esc(G.wer.name) + '</h2><canvas id="verband" width="800" height="440" style="display:block;margin:6px auto;width:min(100%,80vh);border-radius:14px;touch-action:none;cursor:crosshair"></canvas><div class="text">Alle haben schon unterschrieben. In der Mitte ist Platz für dich: Schreib deinen Namen mit dem Finger oder mal etwas!</div>', [
      { text: 'Noch mal', klasse: 'zweit', aktion: function () { striche.length = 0; neu(); } },
      { text: 'Fertig! 💛', aktion: function () {
        if (!striche.length) { var g = document.getElementById('verband'); striche.push([360, 220, 400, 250, 450, 190]); if (g) neu(); }        // nichts gemalt: dann eben ein Häkchen
        d.verletzt.striche = striche; PERSONEN.freund(G.wer.id, 1); STAND.speichere(); KERN.klang('gut'); FERIEN.sag(G, 'Den Verband hebe ich für immer auf!', 5); C.frei();
      } }], true);
    var c = document.getElementById('verband');
    function neu() { maleVerband(c, striche); }
    function ort(e) { var r = c.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 800), Math.round((e.clientY - r.top) / r.height * 440)]; }
    c.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (striche.length > 60) return; zieht = ort(e); striche.push(zieht); try { c.setPointerCapture(e.pointerId); } catch (f) { /* geht auch ohne */ } neu(); });
    c.addEventListener('pointermove', function (e) { if (!zieht) return; e.preventDefault(); var o = ort(e), n = zieht.length; if (Math.hypot(o[0] - zieht[n - 2], o[1] - zieht[n - 1]) > 5 && n < 300) { zieht.push(o[0], o[1]); neu(); } });
    ['pointerup', 'pointercancel'].forEach(function (a) { c.addEventListener(a, function () { zieht = null; }); });
    neu();
  }
  function zweit() { var G = C && !C.S.reitet && !C.S.rad ? patient() : null; return G && offen(G) && nahe(G) ? [{ text: '✍️ Auf dem Verband unterschreiben', tun: unterschreiben }] : []; }
  function hinweis() { var G = C && patient(); return G && offen(G) ? '🩹 ' + G.wer.name + ' ist wieder da (❗). Unterschreib auf dem Verband!' : ''; }
  function marke() { var G = C && patient(); return G && offen(G) ? { x: G.x, z: G.z, art: 'person' } : null; }
  function termin(tag) {
    var v = d.verletzt; if (!v || v.tag !== tag || v.besuch !== FERIEN.besuchNr(tag)) return null;
    var K = FERIEN.GAESTE.filter(function (b) { return b.id === v.id; })[0];
    return K ? { uhr: ZURUECK, bild: '🩹', text: K.name + ' kommt vom Arzt zurück. Alle unterschreiben auf dem Verband', ort: 'Hof', fertig: !!v.striche } : null;
  }

  // Mittendrin aufhören (Zurück-Knopf, Welt verlassen, Nacht): Alles Wichtige passiert trotzdem
  function abbruch() {
    if (!T) return;
    PARTY.textWeg(); kissenWeg();
    if (!verletzt(T.G) || d.verletzt.tag !== KALENDER.tag()) { d.verletzt = { id: T.G.wer.id, art: T.art, farbe: 3, tag: KALENDER.tag(), besuch: FERIEN.besuchNr(), stunde: REITSCHULE.stand().stunden + 1, da: false, striche: null }; STAND.speichere(); }
    T.G.da = false; T.G.figur.wurzel.visible = false; T.G.figur.setzePose('steh', true); T.G.figur.setzeHoehe(0.8, true); T.G.figur.setzeHelm(false);
    if (sani) sani.figur.wurzel.visible = false;
    if (wagen) { wagen.g.visible = false; wagen.weg = null; if (wagen.wand) { C.waende.splice(C.waende.indexOf(wagen.wand), 1); wagen.wand = null; } }
    C.S.figur.setzePose('steh', true); C.S.figur.setzeHoehe(0.8, true);
    fertig();
  }
  var API = {
    baue: function (ctx) { C = ctx; T = null; wagen = null; sani = null; }, schritt: schritt, vielleicht: vielleicht, los: los, weg: weg, verletzt: verletzt, zweit: zweit, hinweisHof: hinweis, marke: marke, termin: termin, abbruch: abbruch,
    tipp: function () {}, zeiger: function () {}, laeuft: function () { return !!T; },
    hinweis: function () { return !T ? '' : T.teil === 'fallen' || T.teil === 'sitzt' ? T.G.wer.name + ' ist vom Pferd gerutscht! Zuerst müssen alle anhalten.' : T.teil === 'sani' ? '🚑 Die Sanitäterin kommt!' : ''; },
    zustand: function () { return T; }, unterschreiben: unterschreiben
  };
  return API;
})();
