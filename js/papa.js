// ============================================================
//  Papa-Pferd: Der Vater vom Fohlen kommt für ein paar Tage auf den Hof.
//  Wunsch der Tochter: „Papa Pferd auf Hof holen mit dem Pferdewagen“
//
//  So geht es:
//    1. Mit leerem Anhänger zum Gestüt fahren und Frau Hollmann fragen (js/hengsthof.js). Den Hengst zum Wagen führen, einladen, heimfahren.
//    2. Auf dem Hof steht er noch im Anhänger. Man führt ihn über die Rampe hinaus und bringt ihn auf die Papa-Koppel (KOPPEL),
//       eine abgezäunte Ecke der großen Koppel. Mama und Fohlen können ihn dort am Zaun beschnuppern.
//    3. Haben sie sich beschnuppert und ist eine Nacht vergangen, macht man das Tor auf: Alle drei grasen zusammen.
//    4. Dann gibt es ein Familienfoto.
//  Er ist dabei ein ganz normales Pferd aus der Liste vom Hof (H.pferde, mit gast: true): führen, reiten, anbinden, longieren, putzen – alles geht.
//  P.ort ist 'wagen' (im Anhänger), 'papa' (frei auf der Koppel, das macht diese Datei) oder wie bei allen anderen 'hand', 'geritten', 'baum' …
//    5. Nach TAGE Tagen holt Frau Hollmann ihn wieder ab. Einmal darf man um LAENGER Tage verlängern.
//
//  Gespeichert in STAND.daten.papa = { da: Kennung vom Hengst oder null, kind, seit, bis, nahe, offen, foto, laenger, war, tipp,
//    wagen: er ist noch im Anhänger, erklaert: die Karte war schon da, koppel: er war schon auf seiner Koppel }
//  Zum Ausprobieren: PAPA.test.hole('nordstern'), PAPA.test.spule(1), PAPA.zustand()
// ============================================================
var PAPA = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var TAGE = 5, LAENGER = 3;                 // so viele Tage bleibt er, so viele kommen beim Verlängern dazu
  var PAUSE = 2;                             // so viele Tage wartet man bis zum nächsten Besuch
  var KOPPEL = [-37, -25, -18, -14.5];       // die Papa-Koppel (Ecke der großen Koppel: Norden und Osten haben schon einen Zaun)
  var TORX = -27, TORZ = -14.5;              // Tor zur großen Koppel
  var TREFF_ALLE = 26;                       // so viele Sekunden nach dem letzten Mal gehen sie wieder zusammen an den Zaun
  var FOTO = [-32, -5];                      // hier stellen sich alle fürs Foto auf
  var LOHN = { foto: 10, nahe: 3 };
  var LEITERIN = 'Frau Hollmann';

  var H = null, papa = null, bau = null, tor = null, zu = [], torWand = null, wunschId = null, herzchen = null;
  var ausladen = null, torAuf = false, torSeite = -1;
  var treffen = null, bis = 8, fotoZeit = 0, fotoAn = false, pruefe = 0;

  function esc(t) { return KERN.esc(t); }
  function winkel(w) { return Math.atan2(Math.sin(w), Math.cos(w)); }
  function tag() { return KALENDER.tag(); }
  function d() { var s = STAND.daten; if (!s.papa) s.papa = { da: null, war: -99 }; return s.papa; }
  function hengst(id) { return FAHRT.HENGSTE.filter(function (h) { return h.id === id; })[0] || null; }

  // Die Familie: Hat ein Fohlen (oder ein großes Kind im eigenen Stall) einen Vater im Gestüt? → { kind, name, stute, stuteName, hengst }
  function familie() {
    var z = STAND.daten.zucht || {}, L = [];
    if (z.fohlen && z.benannt) L.push(z);
    (z.frueher || []).slice().reverse().forEach(function (f) { L.push(f); });
    for (var i = 0; i < L.length; i++) {
      var e = PFERDE.hol(L[i].fohlen), h = hengst(L[i].hengst || e && e.vater), m = PFERDE.hol(L[i].stute);
      if (!e || !h || !m) continue;
      if (L[i] !== z && !(H && H.pferde.some(function (P) { return P.def.id === e.id; }))) continue;       // das Kind wohnt nicht mehr hier
      return { kind: e.id, name: e.name, stute: m.id, stuteName: m.name, hengst: h };
    }
    return null;
  }
  // Darf er heute mitkommen? (für das Gespräch mit Frau Hollmann)
  function darfMit() { var F = familie(), p = d(); return F && !p.da && !INSELGAESTE.sommer() && tag() >= (p.war === undefined ? -99 : p.war) + PAUSE ? F : null; }

  // ============================================================
  //  BAUEN: Zaun, Tor, Schild, Trog, Heu. Steht nur da, solange er zu Besuch ist.
  // ============================================================
  function baueKoppel() {
    var K = KOPPEL, w = 0x8a5a33, h = hengst(d().da);
    bau = new THREE.Group(); H.szene.add(bau);
    function zaun(a, b) { bau.add(BAU.zaun([a, b], { farbe: w })); var r = [Math.min(a[0], b[0]) - 0.12, Math.min(a[1], b[1]) - 0.12, Math.max(a[0], b[0]) + 0.12, Math.max(a[1], b[1]) + 0.12]; zu.push(r); H.waende.push(r); }
    zaun([K[0], K[1]], [K[0], K[3]]); zaun([K[0], K[3]], [TORX - 1.5, TORZ]); zaun([TORX + 1.5, TORZ], [K[2], K[3]]);
    tor = new THREE.Group(); tor.position.set(TORX - 1.4, 0, TORZ); bau.add(tor);
    var T = FORMEN.Kleber().farbe(0xa8733f);
    [0.45, 0.8, 1.15].forEach(function (y) { T.kasten(2.7, 0.11, 0.05, 1.4, y, 0, 0.015); });
    [0.1, 1.4, 2.7].forEach(function (x) { T.kasten(0.09, 0.95, 0.07, x, 0.8, 0, 0.015); });
    tor.add(T.netz());
    var s = BAU.wegweiser('💙 ' + h.name + ' zu Besuch', { hoehe: 0.55, fuss: 1.6 }); s.position.set(TORX + 3.2, 0, TORZ + 0.35); bau.add(s);
    MODELLE3D.setze('wassertrog', bau, { x: K[2] - 1.3, z: K[1] + 3, masse: [0.7, 0.6, 1.6] });
    STREU.buendel(bau, K[0] + 2.2, K[1] + 2, 0.02); STREU.buendel(bau, K[0] + 2.6, K[1] + 2.4, 0.05); STREU.buendel(bau, K[0] + 1.9, K[1] + 2.6, 0.03);
  }
  function kommt() {                          // er steht (wieder) auf dem Hof
    var p = d(), h = hengst(p.da); if (!H || !h) return;
    if (!bau) baueKoppel();
    if (!papa) {
      var t = HERDE.bauePferd({ fell: h.fell, saat: 7 }); t.setzeSattel(false); t.setzeZaum(false); H.szene.add(t.wurzel);
      var def = {}; Object.keys(h).forEach(function (n) { def[n] = h[n]; }); def.art = h.wesen;
      function leer() {} // Er hat keine echte Box. Der Hof fragt aber manchmal danach, deshalb bekommt er eine weit weg, die es nicht gibt.
      var box = { gast: true, xc: 9999, zc: 9999, zVorn: 9999, v: -1, mist: [], stroh: { setze: leer }, hafer: {}, heu: {} };
      papa = { gast: true, tier: t, def: def, st: STAND.pferd(h.id), box: box, ort: 'papa', gang: 'steh', winkel: 0, frisst: 0, schildText: '', x: TORX, z: -20, kurs: 0, tempo: 0, phase: 0, blick: 0, ziel: null, warte: 2 };
      H.pferde.push(papa); H.zeigeZustand(papa, true);
      if (p.wagen) { papa.ort = 'wagen'; var w = FAHRT.hofHinter(-1.95); papa.x = w.x; papa.z = w.z; papa.kurs = w.kurs; ausladen = null; }
      else if (p.offen) { papa.x = TORX - 6; papa.z = -7; }
    }
    torAuf = !!p.offen; torSeite = -1; stelleTor(torAuf, true); treffen = null; bis = 6;
  }
  function geht() {
    if (papa) {
      if (H.S.reitet === papa) H.steigeAb(true);
      if (H.S.fuehrt === papa) H.S.fuehrt = null;
      if (papa.seil) papa.seil.weg();
      var n = H.pferde.indexOf(papa); if (n >= 0) H.pferde.splice(n, 1);
      H.szene.remove(papa.tier.wurzel); papa = null;
    }
    if (ausladen) { ausladen = null; FAHRT.hofRampe(0); }
    if (bau) { H.szene.remove(bau); bau = null; tor = null; }
    zu.forEach(function (w) { var i = H.waende.indexOf(w); if (i >= 0) H.waende.splice(i, 1); }); zu = [];
    stelleTor(true); treffen = null; if (herzchen) herzchen.visible = false;
  }
  function stelleTor(offen, gleich) {
    if (offen && torWand) { var i = H.waende.indexOf(torWand); if (i >= 0) H.waende.splice(i, 1); torWand = null; }
    if (!offen && !torWand) { torWand = [TORX - 1.5, TORZ - 0.12, TORX + 1.5, TORZ + 0.12]; H.waende.push(torWand); }
    if (tor && gleich) tor.rotation.y = offen ? 1.7 * torSeite : 0;
  }

  // ============================================================
  //  WER IST GERADE AUF DER KOPPEL?
  // ============================================================
  function pferd(id) { return H.pferde.filter(function (P) { return P.def.id === id; })[0] || null; }
  function mama() { var F = familie(), P = F && pferd(F.stute); return P && P.ort === 'weide' ? P : null; }
  function kind() {
    var F = familie(); if (!F) return null;
    var P = pferd(F.kind); if (P) return P.ort === 'weide' ? P : null;
    var f = ZUCHT.zoegling();
    return f && f.id === F.kind && !f.leine && (f.koppel || mama()) ? f : null;
  }
  // Soll dieses Pferd gerade an eine bestimmte Stelle? (fragen js/hof.js für die Pferde und js/zucht.js für das Fohlen) → [x, z, Blickrichtung] oder null
  function platzFuer(wer) {
    if (!treffen || !papa) return null;
    var M = mama(), k = kind(), x = treffen.x, foto = treffen.art === 'foto';
    if (wer === papa) return foto ? [x - 1.7, treffen.z, 0.12] : [x, KOPPEL[3] - 1.75, 0];
    if (wer === M) return foto ? [x + 1.7, treffen.z, -0.12] : [x + (k ? 0.75 : 0), KOPPEL[3] + 1.75, Math.PI];
    if (wer === k) return foto ? [x, treffen.z + 1.5, 0] : [x - (M ? 0.85 : 0), KOPPEL[3] + (k.gross && k.gross < 0.9 ? 1.05 + k.gross * 0.6 : 1.75), Math.PI];
    return null;
  }
  // Läuft ein Stück zu seinem Platz und dreht sich dort um. true = steht richtig
  function schrittZu(P, q, dt) {
    var dx = q[0] - P.x, dz = q[1] - P.z, w = Math.hypot(dx, dz), steht = w < 0.18;
    var v = steht ? 0 : Math.min(w > 9 ? 3.4 : 1.4, 0.35 + w * 1.4);
    P.tempo += (v - P.tempo) * Math.min(1, dt * 5);
    if (steht) P.tempo = 0;
    else { P.x += dx / w * Math.min(w, P.tempo * dt); P.z += dz / w * Math.min(w, P.tempo * dt); }
    P.kurs += winkel((w > 0.6 ? Math.atan2(dx, dz) : q[2]) - P.kurs) * Math.min(1, dt * 3);
    return steht && Math.abs(winkel(q[2] - P.kurs)) < 0.25;
  }

  // ============================================================
  //  LEBEN AUF DER KOPPEL (jedes Bild, aus js/hof.js; frei = es ist gerade keine Karte offen)
  // ============================================================
  function schritt(dt, frei) {
    if (!H) return;
    var p = d();
    if (frei) { pruefe -= dt; if (pruefe <= 0) { pruefe = 1; schaueNach(p); } }
    if (!papa) return;
    var M = mama(), k = kind(), q;
    torSchritt(p, dt);
    if (herzchen && herzchen.visible) { herzchen.userData.t += dt; herzchen.position.y = 2.7 + herzchen.userData.t * 0.4; if (herzchen.userData.t > 2.6) herzchen.visible = false; }
    if (ausladen) ausladeSchritt(dt);
    else if (papa.ort === 'wagen') { var w = FAHRT.hofHinter(DRIN), t = papa.tier; t.wurzel.position.set(w.x, w.y, w.z); t.wurzel.rotation.y = w.kurs; t.setzeZaum(true, false); t.setzeKopfTief(0.5); t.bewege('steh', 0, 1, -1, dt); }      // er wartet drinnen, man sieht ihn durch die Fenster
    if (papa.ort !== 'papa') { treffen = null; bis = Math.max(bis, 5); return; }      // man führt oder reitet ihn gerade: Das macht js/hof.js wie bei jedem Pferd
    if (treffen) {
      treffen.t += dt;
      if (treffen.art === 'foto') { if (treffen.t > 120) treffen = null; }
      else if (!M && !k || treffen.t > 45 || H.herde()) { treffen = null; bis = TREFF_ALLE; }
    } else { bis -= dt; if (bis <= 0 && (M || k) && !p.offen && !H.herde()) { treffen = { art: 'zaun', x: Math.random() < 0.6 ? -34.5 + Math.random() * 4 : -21 + Math.random(), t: 0, steht: 0 }; }      // links vom Tor oder rechts vom Schild
    }

    if ((q = platzFuer(papa))) {
      var da = schrittZu(papa, q, dt); papa.blick += (0.12 - papa.blick) * Math.min(1, dt * 3);
      if (da && treffen.art === 'zaun') {
        var wer = [M, k].filter(function (P) { return P && Math.hypot(P.x - papa.x, P.z - papa.z) < 4.3 && P.tempo < 0.2; });
        if (wer.length === (M ? 1 : 0) + (k ? 1 : 0)) { if (!treffen.steht) beschnuppert(p, M, k); treffen.steht += dt; if (treffen.steht > 11) { treffen = null; bis = TREFF_ALLE; } }
      }
    } else {
      // grasen: hinter dem Zaun, oder auf der großen Koppel in der Nähe von Mama
      papa.warte -= dt;
      if (!papa.ziel || papa.warte <= 0 && Math.hypot(papa.ziel[0] - papa.x, papa.ziel[1] - papa.z) < 0.6) {
        if (papa.ziel) papa.warte = 6 + Math.random() * 8;
        var K = H.ORT.weide.kern;
        papa.ziel = !p.offen ? [KOPPEL[0] + 2.5 + Math.random() * (KOPPEL[2] - KOPPEL[0] - 5), KOPPEL[1] + 2 + Math.random() * 6]
          : [Math.max(K[0] + 3, Math.min(K[2] - 3, M ? M.x + (Math.random() < 0.5 ? -4 : 4) : K[0] + 4 + Math.random() * 22)), Math.max(K[1] + 3, Math.min(K[3] - 3, M ? M.z + Math.random() * 4 - 2 : K[1] + 4 + Math.random() * 12))];
      }
      var geh = papa.warte <= 0, z = papa.ziel;
      if (p.offen && papa.z < TORZ + 1) { z = papa.z < TORZ - 1.6 && Math.abs(papa.x - TORX) > 0.7 ? [TORX, TORZ - 2] : [TORX, TORZ + 2.5]; geh = true; }      // zuerst durch das Tor
      var e = Math.hypot(z[0] - papa.x, z[1] - papa.z), v = geh && e > 0.3 ? (e > 12 ? 3.4 : 1.3) : 0;
      papa.tempo += (v - papa.tempo) * Math.min(1, dt * 3);
      if (geh) papa.kurs += winkel(Math.atan2(z[0] - papa.x, z[1] - papa.z) - papa.kurs) * Math.min(1, dt * 2.6);
      papa.x += Math.sin(papa.kurs) * papa.tempo * dt; papa.z += Math.cos(papa.kurs) * papa.tempo * dt;
      if (!p.offen) { papa.x = Math.max(KOPPEL[0] + 1, Math.min(KOPPEL[2] - 1, papa.x)); papa.z = Math.max(KOPPEL[1] + 1, Math.min(KOPPEL[3] - 1.2, papa.z)); }
      papa.blick += ((geh || papa.halt > 0 ? 0 : 1) - papa.blick) * Math.min(1, dt * 2); if (papa.halt > 0) papa.halt -= dt;
    }
    var art = papa.tempo < 0.15 ? 'steh' : papa.tempo < 2.7 ? 'schritt' : 'trab';
    papa.phase += papa.tempo * dt * Math.PI * 2 / (art === 'trab' ? 2.9 : 1.9);
    papa.gang = art; papa.tier.wurzel.visible = true;
    papa.tier.wurzel.position.set(papa.x, 0.014, papa.z); papa.tier.wurzel.rotation.y = papa.kurs;
    papa.tier.setzeKopfTief(papa.blick); papa.tier.bewege(art, papa.phase, 1, -1, dt);
    // nach dem Foto geht die Kamera wieder zurück
    if (fotoAn) { fotoZeit += dt; if (fotoZeit > 0.6 && !document.body.classList.contains('foto')) { fotoAn = false; H.setzeKamera(null); treffen = null; bis = TREFF_ALLE; } }
  }

  // ---------- Das Tor geht von selbst auf, wenn man davorsteht, und danach wieder zu ----------
  function amTor(o, r) { return o && Math.hypot(o.x - TORX, o.z - TORZ) < r; }
  function torSchritt(p, dt) {
    var S = H.S, mit = papa.ort === 'hand' || papa.ort === 'geritten' ? papa : null, r = torAuf && !p.offen ? 3.4 : 2.8;
    var auf = !!p.offen || amTor(S, r) || amTor(mit, r) || (S.fuehrt && amTor(S.fuehrt, r));
    if (auf !== torAuf) {
      if (auf) torSeite = p.offen ? -1 : S.z > TORZ ? 1 : -1;      // es schwingt immer von einem weg
      torAuf = auf; stelleTor(auf); if (amTor(S, 6)) KERN.ton(auf ? 300 : 240, 0.09, 'triangle', 0.1);
    }
    if (tor) tor.rotation.y += ((auf ? 1.7 * torSeite : 0) - tor.rotation.y) * Math.min(1, dt * 5);
  }
  function inKoppel(o) { return o.x > KOPPEL[0] && o.x < KOPPEL[2] && o.z > KOPPEL[1] && o.z < KOPPEL[3]; }
  // Kommt man zu Fuß an ihn heran? (nicht über den Zaun hinweg)
  function erreichbar(P) { return !!P.gast && P.ort === 'papa' && !fotoAn && inKoppel(H.S) === inKoppel(P); }

  // ---------- Aussteigen: Die Klappe geht auf, er geht rückwärts über die Rampe hinaus, dann hat man ihn am Strick ----------
  var KLAPPE = 1.3, RAUS = 4.2, DRIN = -1.95, DRAUSSEN = 3.4;      // Sekunden für die Klappe und für den Weg, Meter hinter dem Heck
  function ladeAus() {
    if (!papa || papa.ort !== 'wagen' || ausladen) return;
    var S = H.S, w = FAHRT.hofHinter(DRAUSSEN);
    ausladen = { t: 0 }; H.setzeModus('karte');
    S.x = w.x - 2.6; S.z = w.z - 0.6; S.kurs = 2.4; S.tempo = 0; S.figur.setzePose('fuehren');      // man wartet neben der Rampe
    H.setzeKamera({ pos: new THREE.Vector3(w.x + 0.6, 3, w.z + 4.6), blick: new THREE.Vector3(w.x, 1.1, w.z - 3) });
    SOUND.spiel('brummeln', 0.5); KERN.meldung('🚚 Klappe auf! Ganz ruhig, ' + papa.def.name + ' …', 'gut');
  }
  function ausladeSchritt(dt) {
    var A = ausladen; A.t += dt;
    if (papa.ort === 'wagen') {
      FAHRT.hofRampe(Math.min(1, A.t / KLAPPE));
      var q = Math.max(0, Math.min(1, (A.t - KLAPPE) / RAUS)), weich = q * q * (3 - 2 * q), alt = papa.weg === undefined ? DRIN : papa.weg;
      papa.weg = DRIN + (DRAUSSEN - DRIN) * weich;
      var vorn = FAHRT.hofHinter(papa.weg - 0.75), hin = FAHRT.hofHinter(papa.weg + 0.75), w = FAHRT.hofHinter(papa.weg), t = papa.tier;
      papa.x = w.x; papa.z = w.z; papa.kurs = w.kurs; papa.phase -= (papa.weg - alt) * Math.PI * 2 / 1.9;
      t.wurzel.position.set(w.x, Math.max(0.014, (vorn.y + hin.y) / 2 + 0.04 * (vorn.y > 0)), w.z); t.wurzel.rotation.y = w.kurs;
      t.koerper.rotation.x = -Math.atan2(vorn.y - hin.y, 1.5); t.setzeZaum(true, false); t.setzeKopfTief(papa.weg < 1.6 ? 0.5 : Math.max(0, 0.5 - (papa.weg - 1.6) * 0.5));      // drinnen duckt er den Kopf
      t.bewege(q > 0 && q < 1 ? 'schritt' : 'steh', papa.phase, 1, -1, dt);
      if (q >= 1) {
        papa.weg = undefined; t.koerper.rotation.x = 0; d().wagen = false; STAND.speichere(); A.t = 0;
        H.setzeKamera(null); H.frei(); H.nimm(papa);
        WEGWEISER.los({ bild: '💙', name: 'Papa-Koppel', hof: [TORX, TORZ + 1.6], start: 'Geh durch das kleine Tor und lass ihn dort los.' });
        SOUND.spiel('wiehern', 0.6); KERN.meldung('💙 ' + papa.def.name + ' ist da! Führ ihn zur Papa-Koppel westlich vom Stall.', 'perfekt');
      }
    } else { FAHRT.hofRampe(Math.max(0, 1 - (A.t - 1.5) / KLAPPE)); if (A.t > 1.5 + KLAPPE) ausladen = null; }      // die Klappe geht wieder zu
  }
  // Er kommt auf seine Koppel: abends mit allen anderen, oder weil man ihn dort loslässt (bleib = genau hier, wo er gerade steht)
  function heim(P, bleib) {
    var p = d(); if (P !== papa) return;
    var Z = WEGWEISER.ziel(); if (Z && Z.name === 'Papa-Koppel') WEGWEISER.aus();
    if (H.S.fuehrt === P) H.S.fuehrt = null;
    P.ort = 'papa'; P.tempo = 0; P.hoch = 0; P.nick = 0; P.sprungQ = -1; P.blick = 0; P.ziel = null; P.warte = 2; P.fest = null; P.gang = 'steh';
    if (!bleib) { P.x = p.offen ? TORX - 6 : TORX; P.z = p.offen ? -7 : -20; P.kurs = 0; }
    if (ausladen || p.wagen) { ausladen = null; P.weg = undefined; FAHRT.hofRampe(0); }
    P.tier.wurzel.visible = true; P.tier.koerper.rotation.x = 0; P.tier.setzeSattel(false); P.tier.setzeZaum(false);
    p.wagen = false; p.koppel = true; STAND.speichere();
  }
  function lassLos() {
    var p = d(), erst = !p.koppel, F = familie(); heim(papa, true); bis = 6;
    KERN.klang('gut'); SOUND.spiel('wiehern', 0.5);
    if (!erst) { KERN.meldung('💙 ' + papa.def.name + ' schüttelt sich und grast.', 'gut'); return; }
    H.karte('<h2>💙 ' + papa.def.name + ' ist eingezogen!</h2><div class="details" style="text-align:left">Das ist jetzt seine Koppel. Das Tor geht von selbst auf, wenn du davorstehst.<br><br>' +
      (F ? '<b>Als Nächstes:</b> ' + (mama() ? esc(F.stuteName) + ' ist schon auf der großen Koppel. Warte ein bisschen am Zaun, gleich beschnuppern sie sich.' : 'Bring <b>' + esc(F.stuteName) + '</b> aus dem Stall auf die große Koppel nebenan. Dann beschnuppern sie sich am Zaun.') : '') + '</div>', [{ text: 'Mach ich!', aktion: H.frei }], true);
  }
  function abholText() { var n = d().bis - tag(); return LEITERIN + ' holt ihn ' + (n > 1 ? 'in ' + n + ' Tagen' : n === 1 ? 'morgen' : 'heute') + ' hier ab.'; }
  function herz(x, z) {
    if (!herzchen) { herzchen = BAU.schwebeText('💕', 0.7, { schrift: 60, grund: null }); H.szene.add(herzchen); }
    herzchen.position.set(x, 2.7, z); herzchen.userData.t = 0; herzchen.visible = true;
  }
  function beschnuppert(p, M, k) {
    var F = familie(), nah = Math.hypot(H.S.x - papa.x, H.S.z - papa.z) < 45, erst = !p.nahe;
    p.nahe = (p.nahe || 0) + 1; herz(papa.x, KOPPEL[3]);
    if (!nah && !erst) return;
    SOUND.spiel(erst ? 'wiehern' : 'brummeln', 0.5);
    var wer = k && M ? F.stuteName + ' und ' + F.name : k ? F.name : F.stuteName;
    KERN.meldung('💕 ' + wer + (k && M ? ' beschnuppern ' : ' beschnuppert ') + papa.def.name + ' am Zaun.', 'perfekt');
    if (erst) STAND.speichere();
  }

  // Einmal in der Sekunde: Tipp geben, Abschied
  function schaueNach(p) {
    var F = familie(), S = H.S;
    if (p.da && !papa) kommt();
    if (!p.da && papa) geht();
    if (p.da && tag() >= p.bis && KALENDER.stunde() >= 9 && KALENDER.stunde() < 20 && papa && papa.ort === 'papa') { abschied(p); return; }
    if (p.wagen && papa && papa.ort === 'wagen' && !p.erklaert) { erklaere(p, F); return; }
    // Der Tipp kommt einmal, wenn man beim Fohlen steht
    if (!p.da && !p.tipp && F && !INSELGAESTE.sommer() && !S.reitet && !S.fuehrt && PFERDE.alter(F.kind) >= 1) {
      var f = ZUCHT.zoegling() || pferd(F.kind);
      if (f && Math.hypot(f.x - S.x, f.z - S.z) < 4) {
        p.tipp = true; STAND.speichere();
        H.karte('<h2>💙 Wo ist eigentlich der Papa?</h2><div class="details">' + esc(F.name) + ' hat seinen Papa ' + F.hengst.name + ' noch nie gesehen. Er wohnt im Gestüt Sonnenwiese.<br><br>Fahr mit dem <b>leeren</b> Anhänger zu ' + LEITERIN + ' und frag sie, ob er ein paar Tage zu euch kommen darf.</div>', [{ text: 'Gute Idee!', aktion: H.frei }], true);
      }
    }
  }
  function erklaere(p, F) {
    var n = papa.def.name; p.erklaert = true; STAND.speichere();
    H.karte('<h2>💙 ' + n + ' ist angekommen!</h2><div class="details" style="text-align:left">So geht es weiter:<br>' +
      '<b>1.</b> 🚚 Führ ihn hinten aus dem Anhänger.<br>' +
      '<b>2.</b> 💙 Bring ihn auf die <b>Papa-Koppel</b>, die kleine Koppel mit dem Schild in der Ecke der großen Koppel, westlich vom Stall.<br>' +
      (F ? '<b>3.</b> 💕 Lass ' + esc(F.stuteName) + ' auf die große Koppel. Sie und ' + esc(F.name) + ' beschnuppern ihn am Zaun.<br>' +
        '<b>4.</b> 🚪 Am nächsten Tag machst du das Tor auf: Alle drei sind zusammen.<br><b>5.</b> 📸 Dann gibt es ein Familienfoto.<br>' : '') +
      '<br>Du kannst ' + n + ' auch führen, putzen, anbinden, longieren und reiten wie deine anderen Pferde. Er bleibt ' + TAGE + ' Tage.</div>', [{ text: 'Los geht’s!', aktion: H.frei }], true);
  }
  function abschied(p) {
    var h = hengst(p.da), F = familie(), k = [{ text: '👋 Tschüss, ' + h.name + '!', aktion: function () {
      p.da = null; p.war = tag(); p.offen = false; STAND.speichere(); geht(); H.frei(); SOUND.spiel('wiehern', 0.5);
      KERN.meldung('🚚 ' + h.name + ' fährt zurück ins Gestüt. Du kannst ihn dort besuchen und bald wieder holen.', 'gut');
    } }];
    if (!p.laenger) k.push({ text: 'Darf er noch ' + LAENGER + ' Tage bleiben?', klasse: 'zweit', aktion: function () {
      p.laenger = true; p.bis = tag() + LAENGER; STAND.speichere(); H.frei(); KERN.klang('gut'); KERN.meldung('🥳 ' + LEITERIN + ' sagt ja: ' + h.name + ' bleibt noch ' + LAENGER + ' Tage!', 'perfekt');
    } });
    H.karte('<div class="klein">' + LEITERIN + ' ist da</div><h2>🚚 ' + h.name + ' muss nach Hause</h2><div class="details">Der Besuch ist zu Ende. ' + (p.foto ? 'Das Familienfoto bleibt als Erinnerung.' : p.offen || !F ? 'Schön, dass sie sich kennengelernt haben.' : 'Schau noch einmal bei ' + esc(F.name) + ' vorbei.') + '</div>', k, true);
  }

  // ============================================================
  //  WAS KANN MAN TUN? (js/hof.js)
  // ============================================================
  function aktionen(vor, S, P) {
    if (!papa) return;
    var p = d(), F = familie(), h = papa.def;
    if (papa.ort === 'wagen') {
      var w = FAHRT.hofHinter(1.4); if (S.reitet || ausladen || Math.hypot(S.x - w.x, S.z - w.z) > 4.5) return;
      if (P) vor(S.x, S.z, 9, null, null, h.name + ' möchte aussteigen. Bring erst ' + P.def.name + ' weg, dann hast du die Hände frei.');
      else vor(w.x, w.z, 4.5, '🚚 ' + h.name + ' aus dem Anhänger führen', ladeAus);
      return;
    }
    if (P === papa && (inKoppel(S) && inKoppel(papa) || p.offen && H.aufKoppel(S.x, S.z) && H.aufKoppel(papa.x, papa.z))) { vor(S.x, S.z, 9, '💙 ' + h.name + ' hier loslassen', lassLos); return; }
    if (!P && !S.reitet && erreichbar(papa) && Math.hypot(S.x - papa.x, S.z - papa.z) < 2.6) { vor(S.x, S.z, 2.6, '🪢 ' + h.name + ' an den Strick nehmen', function () { H.nimm(papa); }); return; }
    if (!F || papa.ort !== 'papa') return;
    if (!p.offen && amTor(S, 3.6) && !inKoppel(S) && !S.reitet && !P) {
      if (!p.nahe) vor(S.x, S.z, 9, null, null, '💙 ' + h.name + ' und ' + F.name + ' kennen sich noch nicht. ' + (mama() || kind() ? 'Warte ein bisschen: Gleich beschnuppern sie sich am Zaun.' : 'Bring ' + F.stuteName + ' auf die große Koppel, dann können sie sich am Zaun beschnuppern.'));
      else if (tag() <= p.seit) vor(S.x, S.z, 9, null, null, '💕 Sie haben sich beschnuppert. Morgen dürfen sie zusammen hinaus. Pferde brauchen etwas Zeit, bis sie sich vertrauen.');
      else if (!mama() && !kind()) vor(S.x, S.z, 9, null, null, 'Bring erst ' + F.stuteName + ' auf die große Koppel. Dann kannst du das Tor aufmachen.');
      else vor(S.x, S.z, 9, '💕 Das Tor offen lassen: alle zusammen', oeffne);
    }
    if (p.offen && !S.reitet && !P && mama() && kind() && !fotoAn && Math.hypot(S.x - papa.x, S.z - papa.z) < 12 && H.ORT.weide.platz[2] > S.x) vor(S.x, S.z, 9, '📸 Familienfoto', familienfoto);
  }
  function oeffne() {
    var p = d(), F = familie(); p.offen = true; torAuf = true; treffen = null; papa.warte = 0; papa.ziel = null; STAND.speichere(); stelleTor(true); if (Math.abs(tor.rotation.y) < 0.3) torSeite = -1;
    KERN.klang('perfekt'); SOUND.spiel('wiehern', 0.7);
    H.karte('<h2>💕 Endlich zusammen!</h2><div class="details">' + papa.def.name + ' läuft gleich hinaus zu ' + esc(F.stuteName) + ' und ' + esc(F.name) + '. ' +
      'Bleib in ihrer Nähe, dann kannst du ein <b>Familienfoto</b> machen.</div>' + STAND.belohne(LOHN.nahe, 'Pferdefamilie'), [{ text: 'Schön!', aktion: H.frei }], true);
  }
  function familienfoto() {
    var p = d(), S = H.S, x = FOTO[0], z = FOTO[1], M = mama(), k = kind(), q; if (!M || !k) return;
    treffen = { art: 'foto', x: x, z: z, t: 0 };
    [papa, M, k].forEach(function (P) { q = platzFuer(P); P.x = q[0]; P.z = q[1]; P.kurs = q[2]; P.tempo = 0; P.blick = 0; });
    var A = HOFLEBEN.fohlen(); if (A && A.ort !== 'leine' && Math.hypot(A.x - x, A.z - z) < 9) { A.x = x - 14; A.z = z + 10; A.ziel = null; }      // das andere Fohlen soll nicht im Bild stehen
    S.x = x - 3.5; S.z = z + 1.5; S.kurs = 0.25; S.tempo = 0;
    H.setzeKamera({ pos: new THREE.Vector3(x - 0.4, 2.1, z + 9.4), blick: new THREE.Vector3(x - 0.4, 1.25, z) });
    var F = familie(), lohn = p.foto ? '' : STAND.belohne(LOHN.foto, 'Familienfoto'); p.foto = true; STAND.speichere(); KERN.klang('fanfare');
    H.karte('<h2>📸 Bitte lächeln!</h2><div class="details">' + papa.def.name + ', ' + esc(F.stuteName) + ' und ' + esc(F.name) + ' stehen ganz still. Drück auf 📸.</div>' + lohn,
      [{ text: '📸 Zum Foto', aktion: function () { H.frei(); fotoAn = true; fotoZeit = 0; setTimeout(function () { SPIEL.fotoStart(); }, 60); } },
       { text: 'Lieber nicht', klasse: 'zweit', aktion: function () { H.setzeKamera(null); treffen = null; bis = TREFF_ALLE; H.frei(); } }], true);
  }
  // Knöpfe rechts, wenn man nah bei ihm steht (auch über den Zaun)
  function zweit() {
    if (!papa || papa.ort !== 'papa' || fotoAn || H.S.reitet || H.S.fuehrt || Math.hypot(H.S.x - papa.x, H.S.z - papa.z) > 3.4) return [];
    papa.halt = 1; if (papa.warte < 2) papa.warte = 2;
    var g = d(), t = tag();
    return [{ text: '🥕 Möhre für ' + papa.def.name, tun: function () {
      SOUND.spiel('apfel', 0.6); herz(papa.x, papa.z);
      if (g.moehre !== t) { g.moehre = t; HENGSTHOF.vertraut(papa.def.id, 6); KERN.meldung('🥕 ' + papa.def.name + ' knabbert und mag dich ein bisschen mehr.', 'perfekt'); STAND.speichere(); }
      else KERN.meldung('🥕 Mmmh! Eine Möhre am Tag reicht ihm aber.', 'gut');
    } }];
  }

  // Mit ihm am Strick vor dem Tor der großen Koppel (js/hof.js)
  function weideTor(vor, t) {
    if (d().offen) vor(t[0], t[1], 3, null, null, 'Geh mit ' + papa.def.name + ' auf die Koppel. Dort kannst du ihn loslassen oder ohne Sattel aufsteigen.');
    else vor(t[0], t[1], 3, null, null, 'Geh mit ' + papa.def.name + ' über die große Koppel zu seiner Papa-Koppel in der Ecke. Das kleine Tor mit dem Schild geht von selbst auf.');
  }
  // Was ist gerade dran? Der Satz unten auf dem Bildschirm und das ❗
  function dran() {
    if (!papa) return null;
    var p = d(), F = familie(), S = H.S, n = papa.def.name, w;
    if (papa.ort === 'wagen') { if (ausladen) return null; w = FAHRT.hofHinter(1.6); return { x: w.x, z: w.z, text: '🚚 ' + n + ' steht noch im Anhänger östlich der Zufahrt. Führ ihn hinaus!' }; }
    if ((S.fuehrt === papa || S.reitet === papa) && (!p.koppel || tag() >= p.bis)) {
      if (inKoppel(S)) return { text: '💙 Hier ist er zu Hause. Du kannst ' + n + ' jetzt loslassen.' };
      var T = H.ORT.weide.tor, auf = H.aufKoppel(S.x, S.z);
      return { x: auf ? TORX : T[0], z: auf ? TORZ : T[1], text: p.koppel ? '🚚 ' + LEITERIN + ' ist da und holt ' + n + ' ab. Bring ihn auf seine Koppel zurück.' : auf ? '💙 Zur Papa-Koppel geht es durch das kleine Tor mit dem Schild.' : '💙 Führ ' + n + ' auf die große Koppel westlich vom Stall. Dort in der Ecke ist seine Papa-Koppel.' };
    }
    if (papa.ort !== 'papa' || !F || p.offen || S.reitet) return null;
    var da = mama() || kind();
    if (!p.nahe) return da ? null : { text: '💙 Bring ' + F.stuteName + ' auf die große Koppel, dann kann sie ' + n + ' am Zaun beschnuppern.' };
    if (tag() > p.seit) return da ? { x: TORX, z: TORZ, text: '💕 Heute darfst du das Tor der Papa-Koppel offen lassen, dann sind alle zusammen!' } : { text: '💕 Heute dürfen alle zusammen auf die Koppel. Bring zuerst ' + F.stuteName + ' hinaus.' };
    return null;
  }
  function hinweis() { var D = dran(); return D ? D.text : null; }
  // geht vor allen anderen Sätzen, solange er im Anhänger wartet oder man ihn gerade führt
  function dringend() { return papa && papa.ort !== 'papa' ? hinweis() : null; }
  function marke() { var D = dran(); return D && D.x !== undefined ? { x: D.x, z: D.z, art: 'person' } : null; }

  return {
    hinweis: hinweis, dringend: dringend, marke: marke, heim: heim, erreichbar: erreichbar, weideTor: weideTor, abholText: abholText,
    neu: function () { return !!papa && !d().koppel; },             // gerade ausgestiegen und noch nie auf seiner Koppel gewesen
    imWagen: function () { return !!papa && papa.ort === 'wagen'; },
    baueHof: function (ctx) { H = ctx; }, hofStart: function () { if (!H) return; fotoAn = false; if (d().da) kommt(); else if (papa) geht(); pruefe = d().wagen ? 0.8 : 3; },
    fotoZiel: function () { return fotoAn ? new THREE.Vector3(FOTO[0] - 0.4, 1.25, FOTO[1] + 0.4) : null; },
    schritt: schritt, aktionen: aktionen, zweit: zweit, platzFuer: platzFuer, schrittZu: schrittZu,
    // ---------- für das Gestüt (js/hengsthof.js) und die Fahrt (js/fahrt.js) ----------
    TAGE: TAGE, familie: familie, darfMit: darfMit,
    wuensche: function (id) { wunschId = id; }, wunsch: function () { return wunschId; },
    fort: function (id) { return !!STAND.daten.papa && STAND.daten.papa.da === id || INSELGAESTE.hengstFort(id); },                    // ist dieser Hengst gerade bei uns auf dem Hof?
    angekommen: function (id) {
      var p = d(), F = familie(); wunschId = null;
      p.da = id; p.kind = F && F.kind; p.seit = tag(); p.bis = tag() + TAGE; p.nahe = 0; p.offen = false; p.foto = false; p.laenger = false; p.tipp = true; p.wagen = true; p.erklaert = false; p.koppel = false; STAND.speichere();
    },
    zustand: function () { return { d: d(), papa: papa, treffen: treffen, familie: familie(), mama: H && mama(), kind: H && kind() }; },
    test: { hole: function (id) { PAPA.angekommen(id || familie().hengst.id); kommt(); }, ladeAus: ladeAus, heim: function () { heim(papa); }, spule: function (n) { d().seit -= n; d().bis -= n; }, treff: function () { bis = 0; }, foto: familienfoto, oeffne: oeffne }
  };
})();
