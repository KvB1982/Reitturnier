// ============================================================
//  REITSCHULE  -  Reitunterricht für die Ferienkinder
//
//  Einmal am Tag kann man die Ferienkinder (js/ferienkinder.js) zur Reitstunde rufen. Der Ablauf:
//    1. holen    Jedes Kind geht zu einer Box, legt das Halfter an (man kann helfen) und führt das Pferd
//                zum Trainingsplatz. Dort steigen alle auf und stellen sich hintereinander auf.
//    2. bereit   Alle sitzen im Sattel und warten auf dich.
//    3. stunde   Du stehst in der Mitte und gibst Kommandos: Schritt, Trab, Halt, Hand wechseln, Abstand halten.
//                Oben steht, was auf dem Stundenplan ist. Manchmal braucht ein Kind Hilfe: Dann passt genau ein Kommando.
//    4. heim     Absteigen, die Pferde in den Stall bringen, fertig.
//  Jedes Kind wird mit jeder Stunde besser (Punkte 0 bis 100, Liste STUFEN). Am letzten Tag gibt es Urkunden.
//
//  Die Pferde laufen auf einer Spur: Das erste Pferd zeichnet beim Laufen einen Weg auf, alle anderen gehen
//  genau auf diesem Weg hinterher, jedes mit seinem Abstand. Deshalb klappt auch „Hand wechseln“ ganz von allein.
//
//  Spielstand: STAND.daten.reitschule = { kinder: { nele: { stunden, punkte } }, letzte: Spieltag, stunden, urkunden: Nummer vom Besuch }
//  Die Sätze gibt es nur als Text, noch ohne Aufnahme.
// ============================================================
var REITSCHULE = (function () {
  'use strict';
  var d = STAND.daten, C = null, U = null;       // U = die Reitstunde, die gerade läuft

  // ---------- Zum Einstellen ----------
  var MITTE = [-37, 22], A = 11.2, B = 6.1;      // die Bahn: Mitte vom Trainingsplatz, halbe Länge und halbe Breite vom Oval
  var ABSTAND = 4.6;                             // so weit gehen die Pferde hintereinander (Meter, von Mitte zu Mitte)
  var ZU_DICHT = 3.35, NIE_NAEHER = 2.8;         // ab hier ist es zu dicht, näher geht kein Pferd
  var SCHRITT = 1.35, TRAB = 2.9;                // Tempo (Meter pro Sekunde)
  var AB = 8.7, BIS = 17.0, BIS_LETZTER = 13.6;  // von wann bis wann man rufen kann (am letzten Tag kommt nachmittags der Bus)
  var HELFEN = 16;                               // so viele Sekunden wartet ein Kind an der Box, ob man ihm mit dem Halfter hilft
  var GEDULD = 11;                               // so viele Sekunden hat man Zeit, einem Kind mit dem richtigen Kommando zu helfen
  var LOHN = 6;                                  // Münzen für eine Reitstunde
  var ANFANG = { frieda: 0, tom: 8, nele: 18, carla: 10, oskar: 0, jule: 45 };       // was die Kinder schon können, wenn sie das erste Mal kommen
  var STUFEN = [[0, '🐣', 'Zum ersten Mal im Sattel'], [20, '🐴', 'Sitzt sicher im Schritt'], [40, '🎠', 'Traut sich zu traben'], [62, '⭐', 'Reitet richtig gut'], [85, '🏅', 'Kann allein reiten']];
  // Der Stundenplan: jede Stunde kommt etwas dazu. Zahlen = so viele Meter in dieser Gangart
  var PLAENE = [
    [['schritt', 22, 'Schritt'], ['trab', 18, 'ein Stück Trab']],
    [['schritt', 22, 'Schritt'], ['hand', 1, 'Hand wechseln'], ['trab', 30, 'eine Runde Trab']],
    [['schritt', 18, 'Schritt'], ['trab', 40, 'Trab'], ['hand', 2, 'zweimal Hand wechseln']]
  ];
  var KOMMANDOS = [
    ['schritt', '🚶', 'Schritt', 'Abteilung: Scheee-ritt!'], ['trab', '🐎', 'Trab', 'Abteilung: Teee-rab!'], ['halt', '✋', 'Halt', 'Abteilung: Haaalt!'],
    ['hand', '🔁', 'Hand wechseln', 'Durch die ganze Bahn wechseln!'], ['abstand', '↔️', 'Abstand halten', 'Eine Pferdelänge Abstand, bitte!']
  ];
  // Das kann in der Stunde passieren. k = dieses Kommando hilft, sagt = was das Kind ruft, danke = danach, sonst = wenn niemand hilft
  var SORGEN = {
    dicht: { k: ['abstand', 'halt'], sagt: '{pferd} will nach vorn! Ich bin zu dicht!', danke: 'Uff, jetzt passt der Abstand.', sonst: '{vorn} legt die Ohren an. Pferde mögen es nicht, wenn ihnen jemand zu dicht aufreitet.' },
    luecke: { k: ['abstand'], sagt: 'Wartet auf mich! {pferd} trödelt.', danke: 'Da sind wir wieder!', sonst: 'Die Lücke war so groß, dass {pferd} fast eingeschlafen wäre.' },
    schnell: { k: ['schritt', 'halt'], sagt: 'Huiii, das wackelt! Kurz mal langsamer?', danke: 'Danke! Jetzt sitze ich wieder gut.', sonst: '{kind} hat sich an der Mähne festgehalten. Beim nächsten Mal machst du früher eine Schrittpause.' }
  };
  var BOX_SATZ = { frieda: 'Mein allererstes Pferd! Wo kommt das Halfter hin?', tom: 'Ich hab das Halfter! Äh, wo ist oben?', nele: 'Hältst du kurz den Strick? Dann mache ich die Schnalle zu.', carla: 'Heißt das hier Genickstück? Hilfst du mir?', oskar: 'Das ist aber groß! Bleibst du bei mir?', jule: 'Das kann ich schon. Aber zu zweit macht es mehr Spaß!' };
  var OBEN = { frieda: 'Ich sitze auf einem Pferd! Schaut mal alle!', tom: 'Von hier oben sieht man ja alles!', nele: 'Das male ich nachher: ich und {pferd}!', carla: 'Und jetzt die Fersen nach unten, oder?', oskar: 'Ich habe mich getraut!', jule: 'Fast wie auf meiner Insel!' };

  function stand() { var r = d.reitschule || (d.reitschule = { kinder: {}, letzte: 0, stunden: 0, urkunden: -1 }); return r; }
  function kind(id) { var r = stand().kinder; return r[id] || (r[id] = { stunden: 0, punkte: ANFANG[id] || 0 }); }
  function stufe(punkte) { var s = STUFEN[0]; STUFEN.forEach(function (q) { if (punkte >= q[0]) s = q; }); return s; }
  function fuell(text, R) { var i = U && R ? U.reiter.indexOf(R) : -1; return text.replace('{pferd}', R ? R.pferd.def.name : '').replace('{kind}', R ? R.wer.name : '').replace('{vorn}', i > 0 ? U.reiter[i - 1].pferd.def.name : 'Das Pferd davor'); }
  function gruppe() { return FERIEN.kinder().filter(function (G) { return G && G.wer && G.da; }); }
  function namen(L) { return L.map(function (G) { return G.wer.name; }).join(', ').replace(/, ([^,]*)$/, ' und $1'); }

  // ---------- Darf man gerade zur Reitstunde rufen? ----------
  function moeglich() {
    var bt = FERIEN.besuchsTag(), h = d.stunde;
    return !!C && !U && !!bt && FERIEN.lage() === 'tag' && stand().letzte !== KALENDER.tag() && h >= AB && h < (bt === 3 ? BIS_LETZTER : BIS) && !WETTER.regnet() && !AUSREISSER.laeuft() &&
      gruppe().length > 0 && !gruppe().some(function (G) { return G.modus !== 'tag'; }) && freiePferde().length > 0 && gruppe().some(function (G) { return !KRANKENWAGEN.verletzt(G); });
  }
  // Pferde für die Stunde: zuerst die aus dem Stall, dann die, mit denen gerade ein Hofkind unterwegs ist (es bringt sie zurück).
  // Das eigene Pferd nimmt niemand.
  function freiePferde() {
    var box = [], weg = [];
    C.pferde.forEach(function (P) {
      if (STAND.istMeins(P.def.id) || !P.box || P.schule === 'lotte' || HOFLEBEN.krank(P) || ZUCHT.schont(P)) return;
      if (P.ort === 'box') box.push(P); else if (P.ort === 'kind' && P.kind && P.kind.lage !== 'fort' && !P.kind.wer) weg.push(P);
    });
    return box.concat(weg);
  }
  function rufe() {
    if (!moeglich()) return;
    var alle = gruppe(), frei = freiePferde();
    U = { teil: 'holen', t: 0, reiter: [], zuschauer: [], richtung: 1, befehl: 'halt', stunde: KALENDER.stunde(), da: 0, fehler: [], sorge: null, naechsteSorge: 16, lob: 0 };
    // Wer am wenigsten kann, reitet nicht ganz vorn: Das beste Kind macht den Anfang
    alle.sort(function (a, b) { return kind(b.wer.id).punkte - kind(a.wer.id).punkte; });
    alle.forEach(function (G) {
      var P = KRANKENWAGEN.verletzt(G) ? null : frei.shift();       // mit Verband schaut man lieber zu
      G.ort = null; G.halt = 0; G.fertig = false; G.sprung = null;
      if (!P) { U.zuschauer.push(G); G.pferd = null; G.lage = 'frei'; plan(G, [['geh', 'trainTor'], ['punkt', -20.9, 19.6], ['warte', 9999, 'steh', -1.4]]); G.spruch = KRANKENWAGEN.verletzt(G) ? 'Mit dem Verband schaue ich lieber zu.' : 'Ich schaue heute zu und lerne vom Zaun aus!'; return; }
      if (P.ort === 'kind') { KERN.meldung('🐴 ' + P.kind.name + ' bringt ' + P.def.name + ' in den Stall zurück.', 'knapp'); HOFKINDER.bringHeim(P.kind); }
      P.schule = G; G.pferd = P; G.lage = 'frei'; G.kindText = 'in der Reitstunde'; G.reitTempo = 1.7; G.spruch = 'Ich hole ' + P.def.name + ' aus dem Stall!';
      U.reiter.push(G);
      plan(G, [['geh', 'box' + P.box.nr], ['halfter'], ['nimm', 'reitstunde'], ['geh', 'trainIn'], ['auf'], ['platz']]);
      FERIEN.sag(G, U.reiter.length > 1 ? 'Au ja, reiten!' : 'Juhu, Reitstunde!', 3);
    });
    HOFKINDER.raeume();
    var n = Math.round(U.reiter.reduce(function (s, G) { return s + kind(G.wer.id).stunden; }, 0) / U.reiter.length);
    U.plan = PLAENE[Math.min(PLAENE.length - 1, n)].map(function (p) { return { art: p[0], soll: p[1], text: p[2], ist: 0 }; });
    REDEN.ende(); KERN.klang('gut');
    KERN.meldung('🐴 Reitstunde! ' + namen(U.reiter) + (U.reiter.length > 1 ? ' holen ihre Pferde' : ' holt ein Pferd') + ' aus dem Stall. Geh mit!', 'gut');
  }
  function plan(G, p) { G.plan = p; G.frisch = true; G.t = 0; G.sitzWeg = null; G.sitzt = G.liegt = G.amTisch = false; }

  // ---------- Die Hindernisse stehen in der Reitstunde am Zaun, damit in der Mitte Platz ist ----------
  var NEBEN = [[-44, 13.5, 0], [-30.5, 13.5, 0], [-37, 30.6, 0]], geraeumt = false;
  function raeume(an) {
    if (an === geraeumt) return;
    geraeumt = an;
    HOFKINDER.hindernisse().filter(function (h) { return h.platz === 'training'; }).forEach(function (h, i) {
      var x = an ? NEBEN[i][0] : h.x, z = an ? NEBEN[i][1] : h.z, k = an ? NEBEN[i][2] : h.k;
      if (h.gruppe) { h.gruppe.position.set(x, 0, z); h.gruppe.rotation.y = k; }
      (h.kreise || []).forEach(function (o, q) { o[0] = x + Math.cos(k) * (q - 2) * 1.05; o[1] = z - Math.sin(k) * (q - 2) * 1.05; });
    });
  }
  // Umgeräumt wird, wenn niemand hinschaut
  function raeumSchritt() {
    var soll = !!U, S = C.S;
    if (soll === geraeumt) return;
    if (Math.hypot(S.x - MITTE[0], S.z - MITTE[1]) > 26 || (soll && U.t > 40)) raeume(soll);
  }

  // ---------- Die Spur ----------
  function bahn(s) { return [MITTE[0] + Math.cos(s) * A, MITTE[1] + Math.sin(s) * B]; }
  function neueSpur(s0) {
    // rückwärts vom ersten Pferd aus schon ein Stück Weg malen, darauf stehen die anderen
    var p = [], n = 400, i, l = 0;
    for (i = n; i >= 0; i--) p.push(bahn(s0 - U.richtung * i * 0.008));
    U.spur = p.map(function (q, k) { if (k) l += Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]); return { x: q[0], z: q[1], l: l }; });
    U.s = s0; var e = U.spur[U.spur.length - 1], f = U.spur[U.spur.length - 6];
    U.kopf = { x: e.x, z: e.z, l: e.l, kurs: Math.atan2(e.x - f.x, e.z - f.z) };
  }
  // Der Punkt auf der Spur bei der Länge l
  function aufSpur(l) {
    var S = U.spur, i = S.length - 1;
    if (l >= U.kopf.l) return { x: U.kopf.x, z: U.kopf.z };
    while (i > 0 && S[i].l > l) i--;
    var a = S[i], b = S[i + 1] || U.kopf, w = b.l - a.l, q = w > 0.0001 ? Math.max(0, Math.min(1, (l - a.l) / w)) : 0;
    return { x: a.x + (b.x - a.x) * q, z: a.z + (b.z - a.z) * q };
  }
  // Das erste Pferd: auf dem Oval bleiben oder quer durch die Bahn auf die andere Hand wechseln
  function fuehrePferd(weg, v) {
    var K = U.kopf, z;
    if (U.wechsel && U.wechsel.los) {
      z = U.wechsel.zu[0];
      if (Math.hypot(z[0] - K.x, z[1] - K.z) < 1.3) { U.wechsel.zu.shift(); if (!U.wechsel.zu.length) { U.richtung *= -1; U.s = U.wechsel.s; U.wechsel = null; tuts('hand', 1); return fuehrePferd(weg, v); } z = U.wechsel.zu[0]; }
    } else {
      for (var n = 0; n < 60; n++) { z = bahn(U.s); if (Math.hypot(z[0] - K.x, z[1] - K.z) < 2.3) U.s += U.richtung * 0.02; else break; }
      // Wer wechseln soll, biegt am Anfang der nächsten langen Seite ab
      if (U.wechsel) {
        var ab = U.richtung * 0.95, w = Math.atan2((K.z - MITTE[1]) / B, (K.x - MITTE[0]) / A);
        [ab, ab + Math.PI].forEach(function (e) {
          var u = Math.atan2(Math.sin(w - e), Math.cos(w - e)) * U.richtung;
          if (U.wechsel && !U.wechsel.los && u >= 0 && u < 0.3) {
            var s = e + Math.PI, p = bahn(s);
            U.wechsel = { los: true, s: s - U.richtung * 0.15, zu: [[MITTE[0] + (K.x - MITTE[0]) * 0.45, MITTE[1] + (K.z - MITTE[1]) * 0.45], [MITTE[0] - (K.x - MITTE[0]) * 0.45, MITTE[1] - (K.z - MITTE[1]) * 0.45], [p[0], p[1]]] };
          }
        });
      }
    }
    var diff = Math.atan2(z[0] - K.x, z[1] - K.z) - K.kurs; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    var dreh = weg / 2.4; K.kurs += Math.max(-dreh, Math.min(dreh, diff * Math.min(1, weg * 1.6)));
    K.x += Math.sin(K.kurs) * weg; K.z += Math.cos(K.kurs) * weg; K.l += weg;
    var e = U.spur[U.spur.length - 1];
    if (K.l - e.l > 0.18) { U.spur.push({ x: K.x, z: K.z, l: K.l }); if (U.spur.length > 700) U.spur.splice(0, 200); }
  }

  // ---------- Die Stunde ----------
  function beginne() {
    var S = C.S;
    if (!U || U.teil !== 'bereit') return;
    raeume(true);
    U.teil = 'stunde'; U.t = 0; U.zeit = 0;
    neueSpur(startS(0));
    U.reiter.forEach(function (G, i) {
      // jedes Pferd sucht seine Stelle auf der Spur
      var P = G.pferd, best = 1e9, l = 0;
      U.spur.forEach(function (q) { var e = Math.hypot(q.x - P.x, q.z - P.z); if (e < best) { best = e; l = q.l; } });
      G.l = i ? l : U.kopf.l; G.v = 0; G.gap = ABSTAND; G.mach = 'halt'; G.reagiert = 0; G.rx = P.x; G.rz = P.z; G.weich = 1; G.trabWeg = 0; G.koennen = kind(G.wer.id).punkte / 100;
    });
    S.x = MITTE[0]; S.z = MITTE[1]; S.tempo = 0; S.figur.gehe(0, 0);
    REDEN.ende(); C.setzeModus('tisch', API); document.body.classList.add('am-tisch'); C.haltFinger(true); KERN.klang('gut');
    U.sturzUm = U.reiter.length > 1 && KRANKENWAGEN.vielleicht() ? 26 + Math.random() * 20 : 0;       // ganz selten rutscht jemand herunter (js/krankenwagen.js)
    kamera(); knoepfe();
    FERIEN.sag(U.reiter[0], 'Wir sind bereit!', 2.5);
  }
  function startS(i) { return 1.75 - i * 0.62; }
  function kamera() {
    U.bw = window.innerWidth; U.bh = window.innerHeight;
    var s = U.bw / U.bh, w = s < 1.25 ? Math.min(1.7, 1.25 / s) : 1;
    C.setzeKamera({ pos: new THREE.Vector3(MITTE[0], 0.6 + 8.6 * w, MITTE[1] - 1 + 17 * w), blick: new THREE.Vector3(MITTE[0], 0.6, MITTE[1] - 1) }, true);
  }
  function fertigPlan() { return U.plan.every(function (p) { return p.ist >= p.soll; }); }
  function knoepfe() {
    if (U.sturz) return;                    // beim Sturz zeigt js/krankenwagen.js seine eigenen Knöpfe
    var L = KOMMANDOS.map(function (k) {
      var an = k[0] === U.befehl || (k[0] === 'hand' && U.wechsel);
      return { bild: k[1], text: k[2], klasse: an ? 'aktiv' : U.sorge && U.sorge.S.k[0] === k[0] ? 'blink' : '', tun: function () { kommando(k[0]); } };
    });
    L.push(fertigPlan() ? { bild: '🏁', text: 'Stunde beenden', klasse: 'los', tun: ende } : { bild: '🚪', text: 'Aufhören', tun: function () { ende(); } });
    C.zeigeWerkzeug(L);
  }
  function rufWolke(text) {
    var f = C.S.figur.wurzel;
    wolkeWeg();
    U.wolke = BAU.schwebeText(text, 0.5, { schrift: 40, immerSichtbar: true, grund: 'rgba(255,240,170,0.96)' }); U.wolke.position.y = 2.75; U.wolke.renderOrder = 6; f.add(U.wolke); U.wolkeT = 2.4;
  }
  function wolkeWeg() { if (U && U.wolke) { C.S.figur.wurzel.remove(U.wolke); U.wolke.material.map.dispose(); U.wolke.material.dispose(); U.wolke = null; } }
  function kommando(k) {
    if (!U || U.teil !== 'stunde') return;
    var text = KOMMANDOS.filter(function (q) { return q[0] === k; })[0][3];
    KERN.ton(k === 'halt' ? 330 : k === 'trab' ? 620 : 480, 0.12, 'triangle', 0.12);
    if (k === 'hand') {
      if (U.befehl === 'halt') { rufWolke('Erst mal im Schritt los!'); k = 'schritt'; U.wechsel = { los: false }; }
      else { if (!U.wechsel) U.wechsel = { los: false }; rufWolke(text); knoepfe(); return; }
    } else rufWolke(text);
    if (U.sorge && U.sorge.S.k.indexOf(k) >= 0) hilf();
    if (k === 'abstand') { U.reiter.forEach(function (G) { G.gap = ABSTAND; }); if (!U.sorge) U.naechsteSorge = Math.max(U.naechsteSorge, U.t + 5); }
    else { U.befehl = k; U.reiter.forEach(function (G, i) { G.soll = k; G.reagiert = 0.25 + i * 0.3; }); }
    C.S.figur.setzePose('winken'); U.arm = 1.1;
    knoepfe();
  }
  function tuts(art, wieviel) {
    var P = U.plan.filter(function (p) { return p.art === art && p.ist < p.soll; })[0];
    if (!P) return;
    P.ist += wieviel;
    if (P.ist >= P.soll) { KERN.meldung('✅ ' + P.text.charAt(0).toUpperCase() + P.text.slice(1) + ': geschafft!', 'gut'); KERN.klang('gut'); if (fertigPlan()) KERN.meldung('🏁 Alles vom Stundenplan geschafft! Du kannst die Stunde beenden oder weiterreiten.', 'perfekt'); }
    knoepfe();
  }
  // Ein Kind braucht Hilfe
  function sorgeAn() {
    var R = U.reiter, traben = U.befehl === 'trab', L = [], i;
    for (i = 1; i < R.length; i++) { L.push(['dicht', R[i], 1.2 - R[i].koennen], ['luecke', R[i], 0.6 - R[i].koennen * 0.4]); }
    if (traben) R.forEach(function (G) { if (G.trabWeg > 14) L.push(['schnell', G, 1.5 - G.koennen * 1.4]); });
    var summe = L.reduce(function (s, q) { return s + Math.max(0.05, q[2]); }, 0), w = Math.random() * summe, wahl = null;
    L.forEach(function (q) { if (wahl) return; w -= Math.max(0.05, q[2]); if (w <= 0) wahl = q; });
    if (!wahl) { U.naechsteSorge = U.t + 6; return; }
    U.sorge = { art: wahl[0], G: wahl[1], S: SORGEN[wahl[0]], t: 0, offen: wahl[0] === 'schnell' };
    if (wahl[0] === 'dicht') wahl[1].gap = 3.05;
    if (wahl[0] === 'luecke') wahl[1].gap = 9.5;
    if (U.sorge.offen) meldeSorge();
  }
  function meldeSorge() { var Q = U.sorge; Q.offen = true; Q.t = 0; FERIEN.sag(Q.G, fuell(Q.S.sagt, Q.G), GEDULD); KERN.ton(700, 0.1, 'triangle', 0.1); knoepfe(); }
  function hilf() {
    var Q = U.sorge; U.sorge = null;
    if (Q.offen) { FERIEN.sag(Q.G, fuell(Q.S.danke, Q.G), 2.6); U.lob++; Q.G.lob = true; KERN.klang('gut'); }
    Q.G.gap = ABSTAND; Q.G.trabWeg = 0;
    U.naechsteSorge = U.t + 12 + Math.random() * 10 + Q.G.koennen * 8;
  }
  function sorgeSchritt(dt) {
    var Q = U.sorge;
    if (!Q) { if (U.befehl !== 'halt' && U.t > U.naechsteSorge && !U.wechsel && U.lob + U.fehler.length < 6) sorgeAn(); return; }
    if (!Q.offen) {
      var i = U.reiter.indexOf(Q.G), weit = U.reiter[i - 1].l - Q.G.l;
      if (Q.art === 'dicht' ? weit < ZU_DICHT : weit > 8) meldeSorge();
      return;
    }
    if (U.befehl === 'halt') return;            // alle stehen: Dann ist Zeit zum Nachdenken
    Q.t += dt;
    if (Q.t > GEDULD) {
      var text = fuell(Q.S.sonst, Q.G);
      U.fehler.push(text); U.sorge = null; Q.G.gap = ABSTAND; Q.G.trabWeg = 0; U.naechsteSorge = U.t + 14;
      KERN.meldung(text, 'knapp');
      if (Q.art !== 'luecke') { U.befehl = Q.art === 'schnell' ? 'schritt' : 'halt'; U.reiter.forEach(function (G) { G.soll = U.befehl; G.reagiert = 0; }); }
      knoepfe();
    }
  }
  function reite(dt) {
    var R = U.reiter, vorn = R[0], i;
    U.t += dt; if (!U.sturz) sorgeSchritt(dt);
    if (U.sturzUm && U.t > U.sturzUm && !U.sorge && !U.wechsel && U.befehl !== 'halt') sturz();
    for (i = 0; i < R.length; i++) {
      var G = R[i], P = G.pferd, f = G.figur, ziel;
      if (G.soll && (G.reagiert -= dt) <= 0) { G.mach = G.soll; G.soll = null; }
      ziel = G.mach === 'trab' ? TRAB : G.mach === 'schritt' ? SCHRITT : 0;
      if (i) {
        // hinterher: ein bisschen schneller oder langsamer, bis der Abstand stimmt
        var weit = R[i - 1].l - G.l;
        ziel = ziel ? Math.max(0.5, Math.min(ziel * 1.45 + 0.2, ziel + (weit - G.gap) * 0.5)) : weit > G.gap + 1.2 && R[i - 1].v < 0.3 ? SCHRITT * 0.8 : 0;
        if (weit < NIE_NAEHER + 0.3) ziel = Math.min(ziel, R[i - 1].v * 0.8);
      }
      G.v += (ziel - G.v) * Math.min(1, dt * (ziel < G.v ? 2.2 : 1.4)); if (G.v < 0.04 && !ziel) G.v = 0;
      if (G === U.sturz) { G.v = 0; P.tempo = 0; P.gang = 'steh'; continue; }
      var weg = G.v * dt;
      if (!i) { fuehrePferd(weg, G.v); G.l = U.kopf.l; } else G.l = Math.min(G.l + weg, R[i - 1].l - NIE_NAEHER);
      var o = aufSpur(G.l), h = aufSpur(G.l - 0.9), v = aufSpur(G.l + (i ? 0.5 : 0));
      G.weich = Math.max(0, G.weich - dt * 0.7);                 // die ersten Schritte: vom Platz beim Aufstellen weich auf die Spur
      P.x = o.x + (G.rx - bahnNah(G).x) * G.weich; P.z = o.z + (G.rz - bahnNah(G).z) * G.weich;
      var soll = i ? Math.atan2(v.x - h.x, v.z - h.z) : U.kopf.kurs, df = Math.atan2(Math.sin(soll - P.kurs), Math.cos(soll - P.kurs));
      P.kurs += df * Math.min(1, dt * 5);
      P.tempo = G.v; P.reitWeg = (P.reitWeg || 0) + weg; P.gang = G.v < 0.12 ? 'steh' : G.v < 2.1 ? 'schritt' : 'trab';
      if (P.gang === 'trab') G.trabWeg += weg;
      // Wer noch nicht viel kann, hüpft und wackelt im Trab. Wer viel geübt hat, sitzt ruhig.
      var neu = 1 - G.koennen, trab = P.gang === 'trab', s = Math.sin(P.phase);
      f.huefte.position.y = Math.abs(s) * (trab ? 0.035 + neu * 0.06 : P.gang === 'schritt' ? 0.02 : 0);
      G.wackel = (G.wackel || 0) + ((U.sorge && U.sorge.offen && U.sorge.G === G && U.sorge.art === 'schnell' ? 0.2 : trab ? 0.07 * neu : 0.015) - (G.wackel || 0)) * Math.min(1, dt * 2);
      f.wurzel.rotation.z = Math.sin(U.t * 3.1 + i * 2) * G.wackel;
      G.x = P.x; G.z = P.z; G.kurs = P.kurs;
    }
    if (vorn.v > 0.6) tuts(vorn.pferd.gang === 'trab' ? 'trab' : 'schritt', vorn.v * dt);
    if (Math.floor(vorn.pferd.phase / Math.PI) !== U.huf) { U.huf = Math.floor(vorn.pferd.phase / Math.PI); if (vorn.v > 0.3) { SOUND.boden('sand'); KERN.huf(0.1, 300); } }
    // Du schaust deinen Reitkindern hinterher
    var S = C.S, wohin = Math.atan2(vorn.x - S.x, vorn.z - S.z), dd = Math.atan2(Math.sin(wohin - S.kurs), Math.cos(wohin - S.kurs));
    S.kurs += dd * Math.min(1, dt * 2.5);
    if (U.arm > 0 && (U.arm -= dt) <= 0) S.figur.setzePose('steh');
    if (U.wolke && (U.wolkeT -= dt) <= 0) wolkeWeg();
    if (window.innerWidth !== U.bw || window.innerHeight !== U.bh) kamera();
  }
  var nah = { x: 0, z: 0 };
  function bahnNah(G) { if (G.start === undefined || G.weich === 1) { var o = aufSpur(G.l); G.start = [o.x, o.z]; } nah.x = G.start[0]; nah.z = G.start[1]; return nah; }

  // Das Kind, das am wenigsten Übung hat, rutscht herunter (nie das vorderste)
  function sturz() {
    var G = U.reiter.slice(1).sort(function (a, b) { return a.koennen - b.koennen; })[0];
    U.sturzUm = 0; if (!G) return;
    G.figur.wurzel.rotation.z = 0; wolkeWeg(); U.sturz = G; KRANKENWAGEN.los(G);
  }
  function haltAn() { rufWolke('Alle anhalten!'); U.befehl = 'halt'; U.reiter.forEach(function (G) { G.mach = 'halt'; G.soll = null; }); }
  // Der Krankenwagen ist weg: Die Stunde ist für heute zu Ende, und du bringst das übrige Pferd in den Stall
  function nachSturz(G, P) {
    var k = kind(G.wer.id); k.stunden++; k.punkte = Math.min(100, k.punkte + 8);
    U.reiter.splice(U.reiter.indexOf(G), 1); G.pferd = null; P.schule = null; P.kind = null; G.lage = 'frei'; G.knoten = 'hofSO'; G.zuKnoten = null; G.kindText = null; if (G.strick) G.strick.visible = false;
    P.tier.setzeSattel(false); P.kindArt = 'hand'; P.kind = C.S; U.sturz = null; U.uebrig = P; U.patient = G;
    ende();
  }
  function uebrigesPferd() {
    var P = U && U.uebrig; if (!P) return; U.uebrig = null; P.kind = null;
    if (C.S.fuehrt || C.S.reitet) { C.inBox(P); STAND.versorge(P.st); } else { WELTEN.hof.nimm(P); KERN.meldung('🐴 Bring ' + P.def.name + ' bitte in die Box ' + P.box.nr + '. ' + U.patient.wer.name + ' ist heute Abend wieder da!', 'gut'); }
    C.zeigeZustand(P, true);
  }

  // ---------- Schluss der Stunde ----------
  function buehneWeg() {
    wolkeWeg(); C.S.figur.setzePose('steh', true);
    document.body.classList.remove('am-tisch'); C.zeigeWerkzeug(null); C.setzeKamera(null, true); C.haltFinger(false);
  }
  function balken(vor, nach) { return '<div style="position:relative;height:12px;border-radius:6px;background:#eadfca;overflow:hidden"><div style="position:absolute;inset:0 auto 0 0;width:' + nach + '%;background:#7fc65a"></div><div style="position:absolute;inset:0 auto 0 0;width:' + vor + '%;background:#4e9a3a"></div></div>'; }
  function ende() {
    if (!U || U.teil !== 'stunde') return;
    var teil = U.plan.filter(function (p) { return p.ist >= p.soll; }).length / U.plan.length, r = stand();
    if (!teil && !U.patient) {           // noch gar nicht richtig angefangen: Die Stunde zählt nicht, man darf später noch einmal
      buehneWeg(); heim(); C.setzeModus('frei'); KERN.meldung('Dann reiten wir später weiter!', 'gut'); return;
    }
    var sterne = Math.max(1, Math.round(teil * 3) - Math.min(1, U.fehler.length));
    var liste = U.reiter.concat(U.zuschauer).map(function (G) {
      var k = kind(G.wer.id), vor = k.punkte, plus = G.pferd ? Math.round(6 + sterne * 4 + (G.lob ? 3 : 0)) : 4, alt = stufe(vor);
      k.punkte = Math.min(100, vor + plus); k.stunden++;
      PERSONEN.freund(G.wer.id, 1);
      var neu = stufe(k.punkte);
      return '<div style="margin:9px 0;text-align:left"><b>' + G.wer.name + '</b>' + (G.pferd ? ' auf ' + KERN.esc(G.pferd.def.name) : ' (am Zaun)') + ' <small>+' + (k.punkte - vor) + '</small>' + balken(vor, k.punkte) + '<small>' + neu[1] + ' ' + neu[2] + (neu !== alt ? ' <b>(neu!)</b>' : '') + '</small></div>';
    }).join('');
    r.letzte = KALENDER.tag(); r.stunden++; d.muenzen += LOHN; STAND.tagebuch('reitstunde'); TERMINE.erlebt('schule'); STAND.speichere(); KERN.klang('gut');
    buehneWeg(); heim();
    var letzter = FERIEN.besuchsTag() === 3;
    C.karte('<h2>🐴 Reitstunde geschafft!</h2><div style="font-size:30px">' + '⭐'.repeat(sterne) + '<span style="opacity:.25">' + '⭐'.repeat(3 - sterne) + '</span></div><div class="text">' + liste +
      (U.patient ? '<small>💛 Du hast ' + U.patient.wer.name + ' ganz toll geholfen!</small>' : U.fehler.length ? '<small>💡 ' + U.fehler[0] + '</small>' : '<small>💡 Du hast immer rechtzeitig geholfen. Prima!</small>') + '<br>+' + LOHN + ' 🪙 · ❤️ Freundschaft mit allen</div>',
      letzter ? [{ text: '🎓 Urkunden verteilen', aktion: function () { urkunden(); } }] : [{ text: 'Bis morgen!', aktion: function () { C.frei(); uebrigesPferd(); } }], true);
  }
  // Alle steigen am Tor ab und bringen ihr Pferd in die Box
  function heim() {
    U.teil = 'heim'; U.t = 0; U.sorge = null; U.wechsel = null;
    U.reiter.forEach(function (G, i) {
      var P = G.pferd, p = [], box = 'box' + P.box.nr;
      G.figur.wurzel.rotation.z = 0; G.reitTempo = 1.8; G.spruch = 'Das war toll! Ich bringe ' + P.def.name + ' in die Box.';
      if (G.lage === 'reitet') p.push(['warte', i * 4 + 0.5, 'reiten'], ['reiteZu', -28.5, 22], ['reiteZu', HOFKINDER.knoten.trainIn[0], HOFKINDER.knoten.trainIn[1]], ['ab']);
      if (P.ort === 'kind' && P.kind === G) p.push(['geh', box], ['box']); else { P.schule = null; G.pferd = null; }
      if (p.length) p.push(['fertig']);
      plan(G, p.length ? p : [['fertig']]);
      if (G.lage === 'reitet') G.knoten = 'trainIn', G.zuKnoten = null;
    });
    U.zuschauer.forEach(function (G) { plan(G, [['fertig']]); });
  }
  function schluss() {
    U.reiter.concat(U.zuschauer).forEach(function (G) { if (G.pferd) G.pferd.schule = null; G.pferd = null; G.kindText = null; G.fertig = false; G.plan = []; G.modus = 'reiten'; G.lage = 'frei'; if (G.strick) G.strick.visible = false; });
    U = null;
  }

  // ---------- Jedes Bild (gerufen aus js/ferienkinder.js, solange die Reitstunde läuft) ----------
  function schritt(dt) {
    if (!C) return;
    raeumSchritt();
    if (!U) return;
    if (U.teil !== 'stunde') U.t += dt;
    if (WETTER.regnet() && U.teil !== 'heim' && !U.sturz) { if (U.teil === 'stunde') { buehneWeg(); C.setzeModus('frei'); } heim(); KERN.meldung('🌧️ Es regnet! Schnell die Pferde in den Stall. Die Reitstunde holen wir nach.', 'knapp'); }
    if (U.teil === 'stunde') reite(dt);
    U.reiter.concat(U.zuschauer).forEach(function (G) {
      var f = G.figur, P = G.pferd;
      if (U && G === U.sturz) return;                 // das übernimmt js/krankenwagen.js
      G.modus = 'reiten'; G.laeuft = 0;
      if (U.teil !== 'stunde' || !P) tu(G, dt);
      P = G.pferd;
      if (G.blase) { G.blasZeit -= dt; G.blase.visible = G.blasZeit > 0; }
      G.gruss -= dt;
      if (!G.reitet && G.gruss <= -7 && Math.hypot(C.S.x - G.x, C.S.z - G.z) < 2.6) { G.gruss = 3; FERIEN.sag(G, G.spruch); }
      G.schild.visible = true;
      f.wurzel.visible = true;
      if (G.reitet) { f.bewege(dt); if (G.strick) G.strick.visible = false; return; }
      if (G.laeuft > 0) f.setzePose(G.lage === 'hand' ? 'fuehren' : 'steh');
      f.gehe(G.phase, G.laeuft); f.bewege(dt);
      f.wurzel.position.set(G.x, 0, G.z); f.wurzel.rotation.y = G.kurs;
      HOFKINDER.strick(G);
    });
    if (U.teil === 'holen' && U.reiter.every(function (G) { return G.bereit; })) {
      U.teil = 'bereit'; U.t = 0; KERN.meldung('🐴 Alle sitzen im Sattel! Stell dich auf dem Trainingsplatz in die Mitte.', 'gut'); KERN.klang('gut');
    }
    if (U.teil === 'bereit' && U.t > 420) { heim(); KERN.meldung('Die Ferienkinder haben lange gewartet und bringen die Pferde wieder in den Stall.', 'knapp'); }
    if (U.teil === 'heim' && U.reiter.concat(U.zuschauer).every(function (G) { return G.fertig; })) schluss();
  }
  function tu(G, dt) {
    var s = G.plan[0], P = G.pferd;
    if (!s) return;
    function weiter() { G.plan.shift(); G.frisch = true; G.t = 0; }
    if (s[0] === 'halfter') {               // an der Box: Das Kind wartet kurz, ob du ihm hilfst
      if (G.frisch) { G.frisch = false; G.wartet = true; FERIEN.sag(G, BOX_SATZ[G.wer.id] || 'Hilfst du mir mit dem Halfter?', 6); }
      G.t += dt; G.kurs = Math.atan2(P.x - G.x, P.z - G.z); G.figur.setzePose('steh');
      if (P.ort !== 'box') { if (P.ort !== 'kind') tausche(G); return; }        // ein Hofkind bringt das Pferd noch zurück
      if (G.t > HELFEN || G.geholfen) { G.wartet = false; G.geholfen = false; weiter(); }
    } else if (s[0] === 'nimm' && P.ort !== 'box') { G.lage === 'hand' ? weiter() : tausche(G); }
    else if (s[0] === 'platz') {            // zur eigenen Stelle auf der Bahn reiten: Wer zuerst da ist, reitet vorn
      if (G.frisch) {
        G.frisch = false; G.stelle = U.da++;
        var L = U.reiter; L.splice(L.indexOf(G), 1); L.splice(G.stelle, 0, G);
        G.zu = []; for (var q = 0.15; q < startS(G.stelle); q += 0.3) G.zu.push(bahn(q)); G.zu.push(bahn(startS(G.stelle)));
        G.strick && (G.strick.visible = false); FERIEN.sag(G, fuell(OBEN[G.wer.id] || 'Ich sitze oben!', G), 4);
      }
      if (!G.zu.length) {
        P.tempo = Math.max(0, P.tempo - dt * 2); P.gang = 'steh'; G.bereit = P.tempo === 0;
        var e = bahn(startS(G.stelle) + 0.1), soll = Math.atan2(e[0] - P.x, e[1] - P.z); P.kurs += Math.atan2(Math.sin(soll - P.kurs), Math.cos(soll - P.kurs)) * Math.min(1, dt * 2); return;
      }
      HOFKINDER.reitBewegung(G, dt, G.zu[0][0], G.zu[0][1], G.zu.length < 2 ? 0.9 : 1.5);
      if (Math.hypot(G.zu[0][0] - P.x, G.zu[0][1] - P.z) < (G.zu.length < 2 ? 0.5 : 1.3)) G.zu.shift();
    } else if (s[0] === 'fertig') { G.fertig = true; G.bereit = false; if (P && P.schule === G) P.schule = null; }
    else { var nr = G.platz; HOFKINDER.tu(G, dt); G.platz = nr; }        // platz heißt bei den Hofkindern „Reitplatz“, bei den Ferienkindern „Bett Nummer …“: also hinterher zurückstellen
  }
  // Das Pferd ist weg (zum Beispiel hast du es selbst genommen): ein anderes suchen oder zuschauen
  function tausche(G) {
    var alt = G.pferd, P = freiePferde().filter(function (p) { return !p.schule && p.ort === 'box'; })[0];
    if (alt) alt.schule = null;
    G.wartet = false;
    if (P) { P.schule = G; G.pferd = P; G.lage = 'frei'; plan(G, [['geh', 'box' + P.box.nr], ['halfter'], ['nimm', 'reitstunde'], ['geh', 'trainIn'], ['auf'], ['platz']]); FERIEN.sag(G, 'Dann nehme ich ' + P.def.name + '!', 3); return; }
    G.pferd = null; U.reiter.splice(U.reiter.indexOf(G), 1); U.zuschauer.push(G); FERIEN.sag(G, 'Dann schaue ich heute zu.', 3);
    plan(G, [['geh', 'trainTor'], ['punkt', -20.9, 19.6], ['warte', 9999, 'steh', -1.4]]);
    if (!U.reiter.length) { heim(); KERN.meldung('Heute ist kein Pferd mehr frei. Wir reiten später!', 'knapp'); }
  }
  // Nachts oder wenn man schlafen geht: alles sofort aufräumen
  function alleHeim() {
    if (!U) return;
    if (KRANKENWAGEN.laeuft()) KRANKENWAGEN.abbruch();
    if (U.uebrig) { C.inBox(U.uebrig); U.uebrig = null; }
    if (U.teil === 'stunde') { buehneWeg(); C.setzeModus('frei'); }
    U.reiter.forEach(function (G) {
      var P = G.pferd; if (!P) return;
      if (G.reitet) HOFKINDER.steigAb(G);
      G.figur.wurzel.rotation.z = 0;
      if (P.ort === 'kind' && P.kind === G) { P.kind = null; C.inBox(P); STAND.versorge(P.st); C.zeigeZustand(P, true); }
      G.knoten = 'g1'; G.zuKnoten = null; G.x = -6; G.z = 0;
    });
    schluss();
  }

  // ---------- Die Urkunde ----------
  function urkundenOffen() {
    return !!C && !U && FERIEN.besuchsTag() === 3 && FERIEN.lage() !== 'fort' && stand().urkunden !== FERIEN.besuchNr() && gruppe().some(geritten);
  }
  function geritten(G) { return kind(G.wer.id).stunden > 0; }
  function urkunden() {
    var alle = gruppe().filter(geritten), nr = 0;
    stand().urkunden = FERIEN.besuchNr(); STAND.speichere(); STAND.tagebuch('urkunde');
    function seite() {
      var G = alle[nr], k = kind(G.wer.id), s = stufe(k.punkte);
      C.karte('<h2>🎓 Urkunde für ' + G.wer.name + '</h2><canvas id="urkunde" width="900" height="640" style="display:block;margin:6px auto;width:min(100%,62vh);border-radius:6px;box-shadow:0 3px 12px rgba(0,0,0,.3)"></canvas><div class="text">' + dank(G.wer) + '</div>',
        [{ text: nr < alle.length - 1 ? 'Nächste Urkunde' : 'Applaus! 👏', aktion: function () { if (++nr < alle.length) seite(); else { C.frei(); KERN.applaus(3, 0.6); gruppe().forEach(function (A) { FERIEN.sag(A, 'Danke für die Reitstunden!', 4); }); } } }], true);
      malUrkunde(document.getElementById('urkunde'), G.wer, k, s); KERN.klang('gut');
      PERSONEN.freund(G.wer.id, 1);
    }
    if (alle.length) seite(); else C.frei();
  }
  function dank(wer) {
    return { frieda: 'Frieda hält sie mit beiden Händen fest: „Die hänge ich über mein Bett!“', tom: 'Tom strahlt: „Die verliere ich nicht. Großes Ehrenwort!“', nele: 'Nele schaut ganz genau hin: „Das Pferd ist ja richtig gut gemalt!“', carla: 'Carla liest jedes Wort zweimal: „Jetzt bin ich amtlich ein Reitkind!“',
      oskar: 'Oskar flüstert: „Und dabei hatte ich am Anfang solche Angst.“', jule: 'Jule lacht: „Die zeige ich zu Hause meinem Isländer!“' }[wer.id] || '„Danke!“';
  }
  function malUrkunde(c, wer, k, s) {
    var g = c.getContext('2d'), M = BILDERBUCH.malen, W = 900, H = 640, i;
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c99a2e'; g.lineWidth = 10; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68);
    [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].forEach(function (p) { M.stern(g, p[0], p[1], 16, '#c99a2e'); });
    g.textAlign = 'center'; g.fillStyle = '#7a3b12'; g.font = 'bold 74px Georgia, "Times New Roman", serif'; g.fillText('Urkunde', W / 2, 122);
    g.font = '26px Georgia, serif'; g.fillStyle = '#5a4632'; g.fillText('Reitschule Ponyhof', W / 2, 162);
    g.font = 'bold 54px Georgia, serif'; g.fillStyle = '#b02a6c'; g.fillText(wer.name, W / 2, 238);
    g.font = '27px Georgia, serif'; g.fillStyle = '#3a2a1c'; g.fillText('hat ' + (k.stunden === 1 ? 'eine Reitstunde' : k.stunden + ' Reitstunden') + ' mitgemacht und', W / 2, 284); g.font = 'bold 31px Georgia, serif'; g.fillText('„' + s[2] + '“', W / 2, 326);
    M.eck(g, 250, 548, 400, 8, 4, '#b9d59a', 0);
    M.pferd(g, 440, 552, 1.05, { fell: '#a8672f', maehne: '#4a2a14' }); M.kind(g, 432, 476, 0.72, { jacke: wer.outfit.jacke, hose: wer.outfit.hose, stiefel: wer.outfit.stiefel, haare: wer.outfit.haare, frisur: wer.outfit.frisur }, 'reitet');
    for (i = 0; i < 5; i++) M.stern(g, W / 2 - 88 + i * 44, 360, 15, STUFEN.indexOf(s) >= i ? '#f1b91c' : '#e6dcc8');
    g.font = 'italic 25px Georgia, serif'; g.fillStyle = '#3a2a1c'; g.textAlign = 'left'; g.fillText('Tag ' + KALENDER.tag(), 78, 566); g.textAlign = 'right'; g.fillText(KERN.spieler().name, W - 78, 560);
    g.fillStyle = '#8a7a66'; g.fillRect(W - 290, 570, 212, 2); g.font = '19px Georgia, serif'; g.fillText('Reitlehrerin'.replace('in', KERN.spieler().outfit.art === 'junge' ? '' : 'in'), W - 78, 592); g.textAlign = 'left';
  }

  // ---------- Was die Spielerin tun kann ----------
  function wartende() { return U && U.teil === 'holen' ? U.reiter.filter(function (G) { return G.wartet && G.pferd && G.pferd.ort === 'box'; }) : []; }
  function aktionen(vor, S, P) {
    if (!C || S.reitet) return;
    if (U && U.teil === 'bereit' && !P) vor(MITTE[0], MITTE[1], 9, '🐴 Reitstunde beginnen', beginne);
    wartende().forEach(function (G) { vor(G.x, G.z, 3.2, '🤝 ' + G.wer.name + ' beim Halftern helfen', function () { G.geholfen = true; PERSONEN.freund(G.wer.id, 1); FERIEN.sag(G, 'Geschafft! Danke!', 2.5); KERN.klang('gut'); }); });
    if (!P && moeglich()) vor(TAFEL[0], TAFEL[1], 2.6, '🐴 Reitstunde: Ferienkinder zusammenrufen', rufe);
  }
  function beiKind(S) { return gruppe().some(function (G) { return Math.hypot(G.x - S.x, G.z - S.z) < 3; }); }
  function zweit() {
    var S = C && C.S, L = [];
    if (!S || S.reitet || S.rad || S.fuehrt) return L;
    if (urkundenOffen() && beiKind(S)) L.push({ text: '🎓 Urkunden verteilen', tun: urkunden });
    else if (moeglich() && beiKind(S)) L.push({ text: '🐴 Zur Reitstunde rufen', tun: rufe });
    return L;
  }
  function hinweis() {
    if (!C) return '';
    if (U) {
      if (U.teil === 'stunde') return hinweisStunde();
      if (U.teil === 'bereit') return '🐴 Alle sitzen im Sattel. Geh auf dem Trainingsplatz in die Mitte (❗) und fang mit der Reitstunde an!';
      if (U.teil === 'holen') return wartende().length ? '🐴 ' + namen(wartende()) + (wartende().length > 1 ? ' stehen' : ' steht') + ' im Stall vor der Box (❗). Hilf beim Halftern!' : '🐴 Die Ferienkinder holen die Pferde und gehen zum Trainingsplatz. Geh ruhig mit!';
      return '';
    }
    return '';
  }
  // Steht die Reitstunde heute im Kalender? (Urkunden am Abreisetag gibt es immer.) Sonst erinnert das Spiel nicht daran.
  function dabei() { return urkundenOffen() || TERMINE.dabei('schule'); }
  // leiser Hinweis: nur, wenn sonst nichts los ist
  function einladung() {
    if (urkundenOffen()) return '🎓 Heute fahren die Ferienkinder heim. Geh zu ihnen und verteile die Reit-Urkunden (❗)!';
    return moeglich() ? '🐴 Die Ferienkinder möchten reiten lernen! Ruf sie zur Reitstunde: bei einem Ferienkind oder am Schild vom Trainingsplatz (❗).' : '';
  }
  function hinweisStunde() {
    var Q = U.sorge && U.sorge.offen ? U.sorge : null;
    if (Q) return '❗ ' + Q.G.wer.name + ': „' + fuell(Q.S.sagt, Q.G) + '“';
    return '📋 ' + U.plan.map(function (p) { return (p.ist >= p.soll ? '✅ ' : '⬜ ') + p.text; }).join(' · ') + (fertigPlan() ? ' · 🏁 Stunde beenden' : '');
  }
  function marke() {
    if (!C) return null;
    if (U && U.teil === 'bereit') return { x: MITTE[0], z: MITTE[1], art: 'person' };
    var w = wartende()[0]; if (w) return { x: w.x, z: w.z, art: 'person' };
    return null;
  }
  function leiseMarke() {
    if (urkundenOffen()) { var G = gruppe()[0]; return G ? { x: G.x, z: G.z, art: 'person' } : null; }
    return moeglich() && dabei() ? { x: TAFEL[0], z: TAFEL[1], art: 'person' } : null;
  }
  var TAFEL = [-25.6, 10.6];              // vor dem Wegweiser „Trainingsplatz“

  // ---------- Termin im Kalender ----------
  function termin(tag) {
    var bt = FERIEN.besuchsTag(tag), heute = tag === KALENDER.tag();
    if (!bt) return null;
    var schon = heute && stand().letzte === tag;
    return { uhr: bt === 1 ? 10.5 : 9.5, bis: bt === 3 ? BIS_LETZTER : BIS, bild: '🐴', text: 'Reitstunde mit den Ferienkindern' + (schon ? ' – schon gemacht' : bt === 3 ? ', danach gibt es Urkunden' : ''), ort: 'Trainingsplatz', fertig: schon };
  }

  function abbruch() { if (U && U.teil === 'stunde') { ende(); } }
  var API = {
    baue: function (ctx) { C = ctx; U = null; geraeumt = false; C.pferde.forEach(function (P) { P.schule = null; }); },
    schritt: schritt, alleHeim: alleHeim, aktionen: aktionen, zweit: zweit, hinweis: hinweis, einladung: einladung, marke: marke, leiseMarke: leiseMarke, dabei: dabei, termin: termin,
    tipp: function () {}, zeiger: function () {}, abbruch: abbruch, verlasse: function () { if (KRANKENWAGEN.laeuft()) KRANKENWAGEN.abbruch(); if (U && U.uebrig) uebrigesPferd(); if (U && U.teil === 'stunde') { buehneWeg(); heim(); } },
    laeuft: function () { return !!U; }, platzBelegt: function () { return !!U || geraeumt; },
    kind: kind, stufe: stufe, stand: stand, STUFEN: STUFEN, urkunden: urkunden,
    MITTE: MITTE, haltAn: haltAn, nachSturz: nachSturz,
    // für den Test
    sturz: sturz,
    zustand: function () { return U; }, rufe: rufe, beginne: beginne, kommando: kommando, moeglich: moeglich
  };
  return API;
})();
