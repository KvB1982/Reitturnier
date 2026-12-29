// ============================================================
//  Zucht (Stufe 3, Teil 2): Eine Stute bekommt ein Fohlen.
//
//  So geht es (STAND.daten.zucht.phase):
//    (nichts)    Bei der Tierärztin fragt man, ob eine Stute ein Fohlen bekommen kann (Knopf in ihrer Karte).
//    'bereit'    Man fährt mit der Stute zum Gestüt (js/fahrt.js). Dort sucht man mit Frau Hollmann einen Hengst aus.
//    'traechtig' Die Stute trägt das Fohlen TRAG_TAGE Spieltage lang. Sie wird geschont: nicht springen, nicht rennen,
//                kein Hofkind reitet sie. Ihr Bauch wird runder. Zweimal kontrolliert die Tierärztin (ab Tag KONTROLLE),
//                kurz vor der Geburt streut man ihre Box dick mit Stroh ein (Abfohlbox, ab Tag STROH_AB).
//                Am Stallkalender (in der Stallgasse) steht, was noch zu tun ist.
//    Geburt      Am Abend des letzten Tages (ab GEBURT_UHR Uhr) wartet man leise vor ihrer Box und sieht zu.
//                Wer schlafen geht, verpasst es: Dann kommt das Fohlen in der Nacht, und Lotte erzählt es am Morgen.
//    'geboren'   Das Fohlen bekommt einen Namen.
//    'fest'      Am Tag danach ist Hoffest: Pavillon mit Kuchen, und mit Stute und Fohlen ein Gruppenfoto.
//    'fertig'    Geschafft. Das Fohlen bleibt bei seiner Mama (wie es groß wird, kommt in Teil 3).
//
//  Das Fohlen steht im Pferde-Register (js/pferde.js) mit Vater, Mutter und Geburtstag.
//  Fell und Stärken erbt es von seinen Eltern (erbe()).
//  Zum Ausprobieren: ZUCHT.test.decke('sternchen', 'sandmann'), ZUCHT.test.spule(11), ZUCHT.zustand()
// ============================================================
var ZUCHT = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var STUTEN = ['sternchen', 'karamell', 'flocke'];    // diese Pferde vom Hof sind Stuten
  var TRAG_TAGE = 12;               // so viele Spieltage nach dem Besuch im Gestüt kommt das Fohlen (in echt: fast ein Jahr)
  var KONTROLLE = [4, 9];           // ab diesen Tagen kann die Tierärztin nachschauen
  var STROH_AB = 10;                // ab diesem Tag kann man die Abfohlbox einstreuen
  var GEBURT_UHR = 20;              // ab dieser Uhrzeit kommt am letzten Tag das Fohlen
  var MAMA_TAGE = 7;                // so viele Tage nach der Geburt wird die Stute noch geschont
  var FEST = { x: 14, z: 14.6 };    // hier steht beim Hoffest der Pavillon
  var KALENDER_ORT = { x: 1.55, z: 1.36 };   // der Stallkalender hängt in der Stallgasse an der Wand zum Reitladen
  var LOHN = { kontrolle: 3, stroh: 2, geburt: 10, fest: 10 };
  var GROESSE_NEU = 0.5;            // ein neugeborenes Fohlen ist halb so groß wie ein Pferd
  var GROESSE_JUNG = 0.95;          // so groß ist es mit 42 Tagen (Jungpferd); ganz groß erst, wenn das Ausbildungsheft fertig ist
  var WACHS_TAGE = 42;

  // Was Tierärztin, Frau Hollmann und Lotte sagen, steht in REDEN.SAETZE (js/reden.js), damit es Aufnahmen gibt.
  function satz(wer, name) { return (REDEN.SAETZE[wer] || {})[name] || ''; }
  function sprich(wer, name) { REDEN.liesVor(satz(wer, name), name, wer); }
  function still() { REDEN.liesVor('', '', 'lotte'); }

  // ---------- Zustand ----------
  var H = null;                     // was der Hof zur Verfügung stellt
  var fohlen = null;                // das neue Fohlen auf dem Hof: { tier, x, z, kurs, tempo, phase, blick, id }
  var bauch = {};                   // Pferde-Kennung -> runder Bauch (Kugel)
  var dickStroh = null, festDinge = null, festWand = null, szeneLaeuft = null, hv = new THREE.Vector3();

  function d() { var z = STAND.daten; if (!z.zucht) z.zucht = {}; return z.zucht; }
  function esc(t) { return KERN.esc(t); }
  function tag() { return KALENDER.tag(); }
  function stunde() { return KALENDER.stunde(); }
  function tage() { var z = d(); return z.phase === 'traechtig' ? tag() - z.gedeckt : 0; }       // wie lange schon trächtig
  function geburtsTag() { var z = d(); return z.gedeckt + TRAG_TAGE; }
  function stute() { var z = d(); return z.stute && H ? H.pferde.filter(function (P) { return P.def.id === z.stute; })[0] || null : null; }
  function stuteName() { var P = stute(); return P ? P.def.name : (PFERDE.hol(d().stute) || {}).name || 'die Stute'; }
  function hengst() { var z = d(); return FAHRT.HENGSTE.filter(function (h) { return h.id === z.hengst; })[0] || null; }
  function fohlenName(gross) { var z = d(), e = z.fohlen ? PFERDE.hol(z.fohlen) : null; return e && z.benannt ? e.name : gross ? 'Das Fohlen' : 'das Fohlen'; }
  function istStute(id) { return STUTEN.indexOf(id) >= 0; }

  // Soll ein Pferd geschont werden? (trächtig oder gerade Mama geworden)
  function schont(P) {
    var z = d(), id = P && P.def ? P.def.id : P;
    if (!id || id !== z.stute) return false;
    if (z.phase === 'traechtig') return true;
    return !!z.fohlen && tag() - z.geboren < MAMA_TAGE;
  }
  function schonText(P) {
    var z = d();
    return z.phase === 'traechtig' ? P.def.name + ' bekommt ein Fohlen und wird geschont: kein Springen, kein Rennen, kein Ausritt. Spazierengehen und die Weide tun ihr gut.'
      : P.def.name + ' ist gerade Mama geworden und bleibt bei ' + fohlenName() + '. Spazierengehen und die Weide gehen.';
  }

  // ---------- Erben: Fell und Stärken ----------
  var FELLE = ['brauner', 'fuchs', 'rappe', 'dunkel', 'falbe', 'palomino', 'schecke', 'schimmel'];
  function erbe(mutter, vater) {
    var w = Math.random(), fell = w < 0.5 ? mutter.fell : w < 0.9 ? vater.fell : FELLE[Math.floor(Math.random() * FELLE.length)];
    function wert(a, b) { return Math.max(1, Math.min(5, Math.round((a + b) / 2 + (Math.random() * 2 - 1)))); }
    return { fell: fell, tempo: wert(mutter.tempo, vater.tempo), sprung: wert(mutter.sprung, vater.sprung), ausdauer: wert(mutter.ausdauer, vater.ausdauer) };
  }

  // ---------- Bei der Tierärztin (js/hofleben.js holt hier die Knöpfe) ----------
  function arztKarte(text, sprecher, knoepfe) {
    knoepfe = knoepfe || [];
    knoepfe.push({ text: 'Danke!', klasse: knoepfe.length ? 'zweit' : '', aktion: function () { still(); H.frei(); } });
    H.karte('<h2>🩺 Tierärztin Dr. Sommer</h2><div class="details">„' + esc(text) + '“</div>', knoepfe, true);
    if (sprecher) REDEN.liesVor(text, sprecher, 'tieraerztin');
  }
  function arztKnoepfe(P) {
    var z = d(), id = P.def.id, name = P.def.name;
    if (!z.phase && istStute(id) && !z.fohlen) {
      // Ein neues Fohlen braucht später eine Box: Im neuen Stallflügel ist Platz für drei (js/stallbau.js)
      if (typeof STALLBAU !== 'undefined' && !STALLBAU.platzFuerFohlen()) return [{ text: '🍼 Kann ' + name + ' ein Fohlen bekommen?', klasse: 'zweit', aktion: function () {
        arztKarte('Im Moment nicht: Alle drei Boxen im neuen Stallflügel sind belegt. Erst wenn eine Box frei wird, hat ein neues Fohlen später genug Platz.', '');
      } }];
      return [{ text: '🍼 Kann ' + name + ' ein Fohlen bekommen?', klasse: 'zweit', aktion: function () {
        arztKarte(satz('tieraerztin', 'bereit'), 'bereit', [{ text: '🍼 Ja, wir versuchen es!', aktion: function () {
          z.phase = 'bereit'; z.stute = id; STAND.speichere(); still(); H.frei();
          KERN.klang('perfekt'); KERN.meldung('🚚 Fahr mit ' + name + ' zum ' + FAHRT.GESTUET + '!', 'perfekt');
        } }]);
      } }];
    }
    if (z.stute !== id) return [];
    if (z.phase === 'bereit') return [{ text: '🍼 Wie geht es weiter?', klasse: 'zweit', aktion: function () { arztKarte(satz('tieraerztin', 'bereit'), 'bereit'); } }];
    if (z.phase !== 'traechtig') return [];
    return [{ text: '🩺 Fohlen im Bauch kontrollieren', aktion: function () {
      var t = tage();
      if (!z.arzt1 && t >= KONTROLLE[0]) { z.arzt1 = true; arztKarte(satz('tieraerztin', 'kontrolle1'), 'kontrolle1'); KERN.klang('perfekt'); KERN.zeigeKarte && KERN.meldung('+' + LOHN.kontrolle + ' 🪙', 'gut'); STAND.belohne(LOHN.kontrolle); }
      else if (z.arzt1 && !z.arzt2 && t >= KONTROLLE[1]) { z.arzt2 = true; arztKarte(satz('tieraerztin', 'kontrolle2'), 'kontrolle2'); KERN.klang('perfekt'); KERN.meldung('+' + LOHN.kontrolle + ' 🪙', 'gut'); STAND.belohne(LOHN.kontrolle); }
      else if (z.arzt2) arztKarte(satz('tieraerztin', 'schonen'), 'schonen');
      else arztKarte(satz('tieraerztin', 'nicht_jetzt'), 'nicht_jetzt');
      STAND.speichere();
    } }];
  }

  // ---------- Im Gestüt (js/fahrt.js) ----------
  function imGestuet(pferdId) { var z = d(); return z.phase === 'bereit' && z.stute === pferdId; }
  function decke(hengstId) {
    var z = d();
    z.phase = 'traechtig'; z.hengst = hengstId; z.gedeckt = tag(); z.arzt1 = false; z.arzt2 = false; z.stroh = false;
    STAND.speichere();
  }

  // ---------- Bauen ----------
  function baueHof(ctx) {
    H = ctx;
    var s = ctx.szene;
    // der Stallkalender in der Stallgasse
    var kal = new THREE.Group(); kal.position.set(KALENDER_ORT.x, 0, KALENDER_ORT.z); kal.rotation.y = Math.PI; s.add(kal);
    var alt = [BAU.kasten(0.6, 0.8, 0.04, 0xfff6e0, kal, 0, 1.45, 0)];
    MODELLE3D.setze('stallkalender', kal, { y: 0.95, vordreh: -Math.PI / 2, hoehe: 0.9, statt: alt });
    // dickes Stroh für die Abfohlbox (liegt in der Box der Stute, wenn eingestreut)
    dickStroh = new THREE.Group(); s.add(dickStroh); dickStroh.visible = false;
    STREU.einstreu(dickStroh, 0, 0, 3.6, 4.4, { dick: true }).setze(1);
    baueFest(s);
  }
  function baueFest(s) {
    festDinge = new THREE.Group(); festDinge.position.set(FEST.x, 0, FEST.z); s.add(festDinge); festDinge.visible = false;
    var dach = BAU.netz(new THREE.ConeGeometry(3.4, 1.3, 4), 0xffffff, festDinge, 0, 3.05, 0); dach.rotation.y = Math.PI / 4;
    var altP = [dach];
    [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]].forEach(function (p) { altP.push(BAU.walze(0.05, 0.05, 2.4, 0xdddddd, festDinge, p[0], 1.2, p[1], 6)); });
    MODELLE3D.setze('pavillon', festDinge, { breite: 4.8, statt: altP });
    var altT = [BAU.kasten(2.2, 0.75, 0.9, 0xf2e6d0, festDinge, 0, 0.375, 0)];
    MODELLE3D.setze('kuchentafel', festDinge, { breite: 2.1, statt: altT });
    // Wimpelketten vom Pavillon zu zwei Stangen
    var FARBEN = [0xe84393, 0xf2c230, 0x3f8fd6, 0x4caf50];
    [[-1, 1], [1, 1]].forEach(function (seite, n) {
      var sx = seite[0] * 6.2, sz = 2.6;
      BAU.walze(0.05, 0.05, 2.6, 0x8a6a45, festDinge, sx, 1.3, sz, 6);
      var punkte = [];
      for (var j = 0; j <= 12; j++) { var u = j / 12; punkte.push(new THREE.Vector3(seite[0] * 2.3 + (sx - seite[0] * 2.3) * u, 2.45 - Math.sin(u * Math.PI) * 0.35, 2.3 + (sz - 2.3) * u)); }
      festDinge.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(punkte), new THREE.LineBasicMaterial({ color: 0x555555 })));
      for (var i = 0; i < 9; i++) {
        var t = (i + 0.5) / 9, x = seite[0] * 2.3 + (sx - seite[0] * 2.3) * t, zz = 2.3 + (sz - 2.3) * t, y = 2.45 - Math.sin(t * Math.PI) * 0.35;
        var w = BAU.netz(new THREE.ConeGeometry(0.13, 0.28, 3), FARBEN[(i + n) % 4], festDinge, x, y - 0.12, zz);
        w.rotation.x = Math.PI; w.scale.z = 0.15; w.rotation.y = Math.PI / 2; w.castShadow = false;
      }
    });
    var schild = BAU.wegweiser('🎉 Willkommen, kleines Fohlen!', { hoehe: 0.5, fuss: 1.3 }); schild.position.set(0, 0, 3.4); festDinge.add(schild);
    festDinge.userData.schild = schild;
  }
  // Die Kugel für den runden Bauch hängt am Körper des Pferdes
  function bauchVon(P) {
    var b = bauch[P.def.id];
    if (b) return b;
    var f = HERDE.fellAus(P.def.fell);
    b = BAU.netz(new THREE.SphereGeometry(0.5, 16, 10), new THREE.MeshStandardMaterial({ color: f.koerper, roughness: 0.85 }), P.tier.koerper, 0, 0.98, -0.05);
    b.visible = false;
    bauch[P.def.id] = b;
    return b;
  }
  function baueFohlen() {
    var z = d(), e = PFERDE.hol(z.fohlen);
    if (!e || fohlen) return;
    var tier = HERDE.bauePferd({ fell: e.fell, saat: 41 });
    tier.setzeSattel(false); tier.setzeZaum(false);
    H.szene.add(tier.wurzel);
    fohlen = { tier: tier, x: 0, z: 0, kurs: 0, tempo: 0, phase: 0, blick: 0, tief: 0, wackel: 0, id: z.fohlen, warte: 0, versatz: 0.6, gross: groesse(), leine: false, koppel: false };
    tier.wurzel.scale.setScalar(fohlen.gross);
    var P = stute();
    if (P) { var p = boxPlatz(P); fohlen.x = p.x; fohlen.z = p.z; fohlen.kurs = p.kurs; }
  }

  // Wie groß ist es heute? Es wächst jeden Tag ein Stück (Aufzucht, js/aufzucht.js)
  function groesse() {
    var z = d(), a = z.fohlen ? PFERDE.alter(z.fohlen) : 0, e = z.fohlen ? PFERDE.hol(z.fohlen) : null;
    if (e && e.ausbildung >= 1) return 1;
    return GROESSE_NEU + (GROESSE_JUNG - GROESSE_NEU) * Math.min(1, (a || 0) / WACHS_TAGE);
  }

  // ---------- Wo steht das Fohlen? ----------
  // In der Box steht es neben seiner Mama (zur Stallgasse hin), sonst läuft es hinter ihr her.
  function boxPlatz(P) { var b = P.box; return { x: b.xc + 0.35, z: b.zc - b.v * 0.45, kurs: -Math.PI / 2 + 0.4 }; }
  function trinkPlatz(P) { var b = P.box; return { x: b.xc - 0.5, z: b.zc + b.v * 0.25, kurs: -Math.PI / 2 }; }
  function bewegeFohlen(dt, zeit) {
    var F = fohlen, P = stute();
    if (!F || !P) return;
    F.tier.wurzel.visible = !INSELGAESTE.fort(F.id); if (!F.tier.wurzel.visible) { F.leine = false; F.koppel = false; return; }      // macht Ferien auf der Insel (js/inselgaeste.js)
    var mit = P.ort === 'hand' || P.ort === 'weide' || P.ort === 'putzplatz' || P.ort === 'steh';
    var zx, zz, soll = 0, kursZiel = null, S = H.S, PT = PAPA.platzFuer(F);
    if (PT) { PAPA.schrittZu(F, PT, dt); F.blick += (0 - F.blick) * Math.min(1, dt * 3); zeigeFohlen(dt); return; }      // beim Papa am Zaun (js/papa.js)
    if (F.leine && (S.reitet || S.fuehrt)) F.leine = false;            // wer aufsteigt oder ein Pferd holt, lässt das Fohlen los
    if (F.koppel && (stunde() >= 17 || stunde() < 7 || WETTER.regnet())) F.koppel = false;   // abends und bei Regen holt Lotte es zur Mama
    if (F.leine) {
      // am Strick: geht schräg hinter der Spielerin her
      zx = S.x - Math.sin(S.kurs) * 1.6 + Math.cos(S.kurs) * 0.6; zz = S.z - Math.cos(S.kurs) * 1.6 - Math.sin(S.kurs) * 0.6;
      var w0 = Math.hypot(zx - F.x, zz - F.z);
      soll = w0 < 0.3 ? 0 : Math.min(7, w0 * 2.2);
      if (w0 > 12) { F.x = zx; F.z = zz; }
    } else if (F.koppel) {
      // allein auf der Koppel: läuft von Stelle zu Stelle und grast
      var K = H.ORT.weide.kern;
      F.warte -= dt;
      if (!F.koppelZiel || F.warte <= 0) { F.warte = 5 + Math.random() * 7; F.koppelZiel = [K[0] + 4 + Math.random() * (K[2] - K[0] - 8), K[1] + 3 + Math.random() * (K[3] - K[1] - 6)]; }
      zx = F.koppelZiel[0]; zz = F.koppelZiel[1];
      var w1 = Math.hypot(zx - F.x, zz - F.z);
      soll = w1 < 0.4 ? 0 : Math.min(F.warte > 9 ? 5 : 1.4, w1);
      F.blick = soll < 0.1 ? 0.8 : 0;
      if (w1 > 80) { F.x = zx; F.z = zz; }
    } else if (mit) {
      // ein Stück schräg hinter der Mama
      F.warte -= dt;
      if (F.warte <= 0) { F.warte = 4 + Math.random() * 5; F.versatz = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.8); }
      zx = P.x - Math.sin(P.kurs) * 2.4 + Math.cos(P.kurs) * F.versatz; zz = P.z - Math.cos(P.kurs) * 2.4 - Math.sin(P.kurs) * F.versatz;
      var weit = Math.hypot(zx - F.x, zz - F.z);
      soll = weit < 0.4 ? 0 : Math.min(6.5, weit * 1.6 + P.tempo * 0.6);
      if (weit > 25) { F.x = zx; F.z = zz; }                // weit weg (zum Beispiel nach dem Weiden): einfach da
    } else {
      // in der Box (oder die Mama ist woanders): steht neben dem Platz der Mama, ab und zu trinkt es
      var trinkt = Math.sin(zeit * 0.13) > 0.55 && P.ort === 'box';
      var p = trinkt ? trinkPlatz(P) : boxPlatz(P);
      zx = p.x; zz = p.z;
      var dz = Math.hypot(zx - F.x, zz - F.z);
      if (dz > 6) { F.x = zx; F.z = zz; dz = 0; }
      soll = dz > 0.15 ? Math.min(1.2, dz * 2) : 0;
      if (dz < 0.3) kursZiel = p.kurs;
    }
    F.tempo += (soll - F.tempo) * Math.min(1, dt * 4);
    if (F.tempo > 0.1) { var w = Math.atan2(zx - F.x, zz - F.z), df = Math.atan2(Math.sin(w - F.kurs), Math.cos(w - F.kurs)); F.kurs += df * Math.min(1, dt * 5); }
    else if (kursZiel !== null) { var df2 = Math.atan2(Math.sin(kursZiel - F.kurs), Math.cos(kursZiel - F.kurs)); F.kurs += df2 * Math.min(1, dt * 2); }
    F.x += Math.sin(F.kurs) * F.tempo * dt; F.z += Math.cos(F.kurs) * F.tempo * dt;
    zeigeFohlen(dt);
  }
  function zeigeFohlen(dt) {
    var F = fohlen, gang = F.tempo < 0.12 ? 'steh' : F.tempo < 2.2 ? 'schritt' : F.tempo < 4.6 ? 'trab' : 'galopp';
    F.phase += F.tempo * dt * Math.PI * 2 / ((gang === 'galopp' ? 4.19 : gang === 'trab' ? 2.9 : 1.9) * F.gross);
    F.tier.wurzel.position.set(F.x, -F.tief * 0.85 * F.gross, F.z);
    F.tier.wurzel.rotation.set(0, F.kurs, F.wackel);
    F.tier.setzeKopfTief(F.blick);
    F.tier.bewege(gang, F.phase, 1, -1, dt);
  }

  // ---------- Auf dem Hof: was es zu tun gibt ----------
  function anKalender(S) { return Math.hypot(S.x - KALENDER_ORT.x, S.z - (KALENDER_ORT.z - 0.9)) < 1.4; }
  function inStuteBox(S) { var P = stute(); return P && H.inBoxVon(S.x, S.z) === P.box; }
  function vorStuteBox(S) { var P = stute(); if (!P) return false; var b = P.box; return Math.abs(S.x - b.xc) < 1.9 && Math.abs(S.z) < 1.5; }
  function geburtJetzt() { var z = d(); return z.phase === 'traechtig' && (tag() > geburtsTag() || tag() === geburtsTag() && stunde() >= GEBURT_UHR); }
  function festDa() { var z = d(); return (z.phase === 'fest' || z.phase === 'fertig' && z.festTag === tag()) && tag() > z.geboren; }
  function festOffen() { var h = stunde(); return d().phase === 'fest' && festDa() && h >= 8 && h < 21; }

  function aktionen(vor, S, P) {
    var z = d();
    if (S.reitet) return;
    if (anKalender(S)) vor(KALENDER_ORT.x, KALENDER_ORT.z - 0.4, 1.4, '📅 Stallkalender ansehen', z.phase ? zeigeKalender : function () { TERMINE.zeige({ karte: function (h, k) { H.karte(h, k, true); }, fertig: H.frei }); });
    if (!z.phase) return;
    var M = stute();
    if (!M) return;
    if (z.phase === 'traechtig' && !z.stroh && tage() >= STROH_AB && !P && inStuteBox(S))
      vor(M.box.xc, M.box.zc, 9, '🌾 Die Box dick mit Stroh einstreuen', streueEin);
    if (geburtJetzt() && !P && vorStuteBox(S)) {
      if (M.ort === 'box') vor(M.box.xc, M.box.zVorn - M.box.v * 0.9, 2.4, '🤫 Leise vor der Box warten', starteGeburt);
      else vor(M.box.xc, M.box.zVorn - M.box.v * 0.9, 2.4, null, null, 'Bring ' + M.def.name + ' in ihre Box. Heute Nacht kommt das Fohlen!');
    }
    if (z.phase === 'geboren' && !P && (inStuteBox(S) || vorStuteBox(S)))
      vor(M.box.xc, M.box.zVorn, 2.6, '✏️ Dem Fohlen einen Namen geben', frageName);
    if (festOffen()) {
      var dF = Math.hypot(S.x - FEST.x, S.z - FEST.z);
      if (dF < 4.5) {
        if (P === M) vor(FEST.x, FEST.z + 2.2, 4.5, '📸 Gruppenfoto mit ' + M.def.name + ' und ' + fohlenName(), gruppenfoto);
        else if (!z.kuchen && !P) vor(FEST.x, FEST.z, 4.5, '🍰 Ein Stück Kuchen nehmen', kuchen);
        else if (!P) vor(FEST.x, FEST.z, 4.5, null, null, 'Hol ' + M.def.name + ' aus der Box und bring sie hierher. ' + fohlenName(true) + ' läuft hinterher. Dann gibt es das Gruppenfoto!');
      }
    }
  }
  // Geburt, Name und Fest sind wichtiger als die anderen Hinweise vom Hof (steht im Hof vor HOFLEBEN.hinweis)
  function dringend() {
    var z = d();
    return z.phase && H && (geburtJetzt() || z.phase === 'geboren' || festOffen()) ? hinweis() : null;
  }
  function hinweis() {
    var z = d(), S = H && H.S, M = stute();
    if (!z.phase || !S) return null;
    var n = M ? M.def.name : stuteName();
    if (geburtJetzt()) return M && M.ort !== 'box' ? '🍼 Heute Nacht kommt das Fohlen! Bring ' + n + ' in ihre Box.' : '🍼 Heute Nacht kommt das Fohlen! Geh leise in den Stall und warte vor der Box von ' + n + '.';
    if (z.phase === 'traechtig' && tag() === geburtsTag()) return '🍼 Heute Nacht kommt das Fohlen! Ab ' + GEBURT_UHR + ' Uhr wartest du leise vor der Box von ' + n + '.';
    if (z.phase === 'geboren') return '🍼 ' + fohlenName(true) + ' braucht einen Namen. Geh zur Box von ' + n + '.';
    if (festOffen()) return '🎉 Hoffest für ' + fohlenName() + '! Beim Pavillon südlich der Bänke gibt es Kuchen. Bring ' + n + ' mit ' + fohlenName() + ' hin, dann gibt es ein Gruppenfoto.';
    // die anderen Aufgaben nur, wenn man mit der Stute unterwegs oder im Stall ist
    var nah = S.fuehrt === M || Math.abs(S.z) < 6.5 && S.x > -12 && S.x < 8;
    if (!nah) return null;
    var auf = aufgabe();
    return auf ? '🍼 ' + auf : null;
  }
  // Was ist als Nächstes zu tun? (für den Hinweis und den Kalender)
  function aufgabe() {
    var z = d(), n = stuteName(), t = tage();
    if (z.phase === 'bereit') return 'Fahr mit ' + n + ' zum ' + FAHRT.GESTUET + ' und such einen Hengst aus. Der Anhänger steht östlich der Zufahrt.';
    if (z.phase !== 'traechtig') return null;
    if (!z.arzt1 && t >= KONTROLLE[0]) return 'Bring ' + n + ' zur Tierärztin: Sie schaut nach, ob es dem Fohlen gut geht.';
    if (z.arzt1 && !z.arzt2 && t >= KONTROLLE[1]) return 'Bring ' + n + ' noch einmal zur Tierärztin.';
    if (!z.stroh && t >= STROH_AB) return 'Streu die Box von ' + n + ' ganz dick mit Stroh ein. Dort kommt das Fohlen zur Welt.';
    return null;
  }
  function marke() {
    var z = d(), M = stute();
    if (!z.phase || !M) return null;
    if (geburtJetzt() || z.phase === 'geboren') return { x: M.box.xc, z: M.box.zVorn, art: 'stelle' };
    if (festOffen()) return { x: FEST.x, z: FEST.z, art: 'person' };
    return null;
  }

  // ---------- Der Stallkalender ----------
  function zeigeKalender() {
    var z = d(), n = esc(stuteName()), t = tage(), html;
    if (z.phase === 'bereit') html = n + ' soll ein Fohlen bekommen.<br><br>📌 ' + esc(aufgabe());
    else if (z.phase === 'traechtig') {
      var felder = '';
      for (var i = 1; i <= TRAG_TAGE; i++) {
        var zeichen = i < t ? '✔' : i === t ? '📍' : i === TRAG_TAGE ? '🍼' : i === KONTROLLE[0] || i === KONTROLLE[1] ? '🩺' : i === STROH_AB ? '🌾' : '';
        felder += '<span style="display:inline-block;width:2.1em;height:2.1em;line-height:2.1em;margin:2px;border-radius:6px;background:' + (i <= t ? '#f2c230' : '#fff6e0') + ';border:1px solid #c9a96e;font-size:0.85em">' + (zeichen || i) + '</span>';
      }
      var h = hengst();
      html = n + ' bekommt ein Fohlen' + (h ? ' von <b>' + esc(h.name) + '</b>' : '') + '.<br>' +
        (t < TRAG_TAGE ? 'Noch <b>' + (TRAG_TAGE - t) + '</b> ' + (TRAG_TAGE - t === 1 ? 'Tag' : 'Tage') + ' bis zur Geburt.' : '<b>Heute Nacht ist es so weit!</b>') + '<br>' + felder +
        '<br><small>' + (z.arzt1 ? '✅' : '⬜') + ' 🩺 Tierärztin (ab Tag ' + KONTROLLE[0] + ') · ' + (z.arzt2 ? '✅' : '⬜') + ' 🩺 noch einmal (ab Tag ' + KONTROLLE[1] + ') · ' + (z.stroh ? '✅' : '⬜') + ' 🌾 Abfohlbox einstreuen (ab Tag ' + STROH_AB + ')</small>' +
        (aufgabe() ? '<br><br>📌 ' + esc(aufgabe()) : '') +
        '<br><small>In echt dauert es fast ein Jahr, bis ein Fohlen kommt. Auf unserem Hof geht es schneller.</small>';
    } else {
      var e = PFERDE.hol(z.fohlen) || {};
      html = '🎉 ' + esc(fohlenName(true)) + ' ist am Tag ' + z.geboren + ' zur Welt gekommen.<br>Mama: ' + n + ' · Papa: ' + esc((hengst() || {}).name || '?') +
        '<br>Fell: ' + esc((HERDE.FELLE[e.fell] || {}).name || e.fell || '?') + ' · Tempo ' + sterne(e.tempo) + ' · Springen ' + sterne(e.sprung) + ' · Ausdauer ' + sterne(e.ausdauer);
    }
    H.karte('<div class="klein">Stallkalender</div><h2>📅 ' + n + '</h2><div class="details">' + html + '</div>', [{ text: 'Alles klar', aktion: H.frei }, { text: '📅 Alle Termine', klasse: 'zweit', aktion: function () { TERMINE.zeige({ karte: function (h, k) { H.karte(h, k, true); }, fertig: H.frei }); } }], true);
  }
  function sterne(n) { n = n || 0; return '★★★★★'.slice(0, n) + '<span style="color:#d9cbb0">' + '★★★★★'.slice(n) + '</span>'; }

  // ---------- Abfohlbox einstreuen ----------
  function streueEin() {
    var z = d();
    z.stroh = true; STAND.speichere();
    zeigeStroh();
    KERN.klang('gut'); SOUND.spiel('stroh', 0.6) || KERN.ton(300, 0.2, 'triangle', 0.1);
    KERN.meldung('🌾 Schön weich! Hier kann das Fohlen kommen.  +' + LOHN.stroh + ' 🪙', 'perfekt');
    STAND.belohne(LOHN.stroh);
  }
  function zeigeStroh() {
    var z = d(), M = stute();
    var an = !!M && !!z.stroh && (z.phase === 'traechtig' || z.fohlen && tag() - z.geboren < MAMA_TAGE);
    dickStroh.visible = an;
    if (an) dickStroh.position.set(M.box.xc, 0, M.box.zc);
  }

  // ---------- Die Geburt ----------
  // Das Fohlen ins Register eintragen
  function bekommeFohlen() {
    var z = d(), M = stute(), mu = M ? M.def : PFERDE.hol(z.stute), va = hengst() || { fell: 'brauner', tempo: 3, sprung: 3, ausdauer: 3 };
    var e = erbe(mu, va), id = 'fohlen_' + z.stute + '_' + tag();
    PFERDE.neu({ id: id, name: 'Fohlen', fell: e.fell, tempo: e.tempo, sprung: e.sprung, ausdauer: e.ausdauer, vater: z.hengst, mutter: z.stute, geboren: tag(), besitzer: 'hof' });
    z.fohlen = id; z.geboren = tag(); z.phase = 'geboren'; z.benannt = false;
    STAND.daten.merker = STAND.daten.merker || {}; STAND.daten.merker.fohlenGeboren = true;
    STAND.speichere();
    baueFohlen();
  }
  // Über Nacht (js/hoftag.js, schlafe): Wer nicht gewartet hat, verpasst die Geburt. Gibt einen Satz für den Morgen zurück.
  function nacht() {
    var z = d();
    if (z.phase !== 'traechtig' || tag() < geburtsTag()) return '';
    bekommeFohlen();
    // Geschlafen wird vor dem neuen Tag: Das Fohlen kam also in der Nacht, sein Geburtstag ist der Morgen danach
    z.geboren = tag() + 1; PFERDE.aendere(z.fohlen, { geboren: tag() + 1 });
    z.gesehen = false; STAND.speichere();
    if (fohlen) { var p = boxPlatz(stute()); fohlen.x = p.x; fohlen.z = p.z; }
    setTimeout(function () { sprich('lotte', 'geburt_verpasst'); }, 2600);
    return '<br><br>🍼 <b>' + esc(satz('lotte', 'geburt_verpasst')) + '</b> <small>(Lotte)</small> Schau in der Box von ' + esc(stuteName()) + ' nach und gib dem Fohlen einen Namen!';
  }
  // Leise vor der Box warten und zusehen
  var SCHRITTE = [
    { t: 0, text: 'Psst … ganz leise. {stute} ist unruhig und läuft in der Box hin und her.' },
    { t: 5, text: 'Sie scharrt im Stroh und legt sich hin.' },
    { t: 10, text: 'Da! Zwei kleine Hufe … und eine Nase!' },
    { t: 14, text: '🎉 Das Fohlen ist da! {stute} steht auf und leckt es trocken.' },
    { t: 20, text: 'Es will aufstehen … wackel, wackel …' },
    { t: 24, text: 'Plumps! 😄 Die langen Beine sind noch ganz neu.' },
    { t: 27, text: 'Noch einmal … und – es steht!' },
    { t: 32, text: 'Jetzt trinkt es zum ersten Mal Milch bei seiner Mama.' },
    { t: 38, text: null }
  ];
  function starteGeburt() {
    var M = stute();
    if (!M || szeneLaeuft) return;
    H.setzeModus('karte');
    KERN.setzeAktion(null);
    var b = M.box, S = H.S;
    b.front.visible = false;
    if (M.schild) M.schild.visible = false;
    S.x = b.xc + 0.6; S.z = -b.v * 0.6; S.kurs = Math.atan2(b.xc - S.x, b.zc - S.z);
    H.setzeKamera({ pos: new THREE.Vector3(b.xc + 2.2, 2.9, -b.v * 1.1), blick: new THREE.Vector3(b.xc - 0.4, 0.5, b.zc + b.v * 0.3) });
    var el = document.createElement('div');
    el.id = 'zuchtSzene';
    el.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;background:radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 30%, rgba(10,6,20,0.72) 100%);transition:opacity 1s';
    el.innerHTML = '<div id="zuchtText" style="position:absolute;left:50%;bottom:9%;transform:translateX(-50%);max-width:88%;padding:12px 20px;border-radius:14px;background:rgba(40,25,10,0.78);color:#fff6e0;font-size:1.25em;text-align:center;transition:opacity 0.6s"></div>' +
      '<button id="zuchtWeiter" style="position:absolute;right:16px;top:16px;pointer-events:auto;padding:8px 14px;border-radius:10px;border:none;background:rgba(255,246,224,0.85);font-size:1em">⏩ schneller</button>';
    document.body.appendChild(el);
    var weiter = document.getElementById('zuchtWeiter');
    szeneLaeuft = { t: 0, schritt: -1, el: el, tempo: 1, M: M };
    weiter.onclick = function () { if (szeneLaeuft) szeneLaeuft.tempo = 4; };
    bekommeFohlen();
    d().gesehen = true; STAND.speichere();
    fohlen.x = b.xc - 1.55; fohlen.z = b.zc + b.v * 0.2; fohlen.kurs = Math.PI / 2 + 0.3; fohlen.tief = 1; fohlen.tempo = 0;
    fohlen.tier.wurzel.visible = false;
    if (SOUND.musikLeise) SOUND.musikLeise(true);
  }
  function geburtSchritt(dt, zeit) {
    var L = szeneLaeuft, M = L.M, F = fohlen, b = M.box, t;
    L.t += dt * L.tempo; t = L.t;
    if (M.schild) M.schild.visible = false;         // das Boxenschild würde die Sicht verdecken
    var nr = 0;
    for (var i = 0; i < SCHRITTE.length; i++) if (t >= SCHRITTE[i].t) nr = i;
    if (nr !== L.schritt) {
      L.schritt = nr;
      var s = SCHRITTE[nr];
      if (!s.text) { geburtEnde(); return; }
      var te = document.getElementById('zuchtText');
      if (te) te.textContent = s.text.replace(/\{stute\}/g, M.def.name);
      if (nr === 3) { KERN.klang('perfekt'); SOUND.spiel('wiehern', 0.35, 1.25); }
      if (nr === 5) KERN.ton(160, 0.18, 'sine', 0.2);
      if (nr === 1 || nr === 2) KERN.ton(200 + nr * 40, 0.4, 'sine', 0.05);
      if (nr === 2) { for (var id in bauch) bauch[id].visible = false; }      // jetzt ist das Fohlen draußen
    }
    // die Stute: unruhig, legt sich hin (sinkt ins Stroh), steht wieder auf, schnuppert am Fohlen
    var liegt = t > 6 && t < 15 ? Math.min(1, (t - 6) / 2, (15 - t) / 1.5) : 0;
    M.tier.wurzel.position.y = -liegt * 0.78;
    M.tier.koerper.rotation.z = liegt * 0.12;
    if (t < 5) { M.kurs = Math.PI / 2 + Math.sin(t * 1.3) * 0.5; M.x = b.xc + Math.sin(t * 0.9) * 0.4; }
    else { M.kurs += (Math.PI / 2 - M.kurs) * Math.min(1, dt * 2); M.x += (b.xc - M.x) * Math.min(1, dt * 2); }
    M.tier.wurzel.rotation.y = M.kurs; M.tier.wurzel.position.x = M.x;
    M.tier.setzeKopfTief(t < 5 ? 0.3 + Math.sin(t * 2) * 0.3 : t > 14 && t < 22 ? 0.9 + Math.sin(t * 3) * 0.06 : 0.2);
    M.tier.bewege(t < 5 ? 'schritt' : 'steh', t * 3, 0.6, -1, dt);
    // das Fohlen
    F.tier.wurzel.visible = t > 10;
    if (t < 20) { F.tief = 1; F.wackel = 0; F.blick = t > 12 ? 0.2 + Math.sin(t * 4) * 0.15 : 0.6; }
    else if (t < 24) { var a = Math.min(1, (t - 20) / 2.2); F.tief = 1 - a * 0.85; F.wackel = Math.sin(t * 9) * 0.12 * a; F.blick = 0; }
    else if (t < 27) { F.tief = Math.min(1, F.tief + dt * L.tempo * 4); F.wackel *= 0.8; }
    else if (t < 32) { F.tief = Math.max(0, 1 - (t - 27) / 1.6); F.wackel = Math.sin(t * 7) * 0.1 * Math.max(0, 1 - (t - 27) / 4); }
    else {
      F.tief = 0; F.wackel = 0;
      var p = trinkPlatz(M), dz = Math.hypot(p.x - F.x, p.z - F.z);
      F.tempo = dz > 0.1 ? 0.7 : 0;
      if (dz > 0.1) { F.kurs = Math.atan2(p.x - F.x, p.z - F.z); F.x += Math.sin(F.kurs) * F.tempo * dt * L.tempo; F.z += Math.cos(F.kurs) * F.tempo * dt * L.tempo; }
      else F.kurs += (p.kurs - F.kurs) * Math.min(1, dt * 2);
    }
    zeigeFohlen(dt);
  }
  function geburtEnde() {
    var L = szeneLaeuft, M = L.M;
    szeneLaeuft = null;
    L.el.remove();
    M.tier.wurzel.position.y = 0; M.tier.koerper.rotation.z = 0; M.x = M.box.xc; M.kurs = Math.PI / 2;
    M.box.front.visible = true;
    if (M.schild) M.schild.visible = true;
    H.setzeKamera(null);
    if (SOUND.musikLeise) SOUND.musikLeise(false);
    HOFTAG.vergeht(1.5);
    var lohn = STAND.belohne(LOHN.geburt, 'bei der Geburt dabei');
    PERSONEN.freund('lotte', 2);
    zeigeBauch();
    H.karte('<h2>🍼 Willkommen auf der Welt!</h2><div class="details">Du hast gesehen, wie ' + esc(M.def.name) + ' ihr Fohlen bekommen hat. ' +
      'Ein Fohlen kann schon eine Stunde nach der Geburt stehen und laufen. Das muss es auch: Wildpferde müssen schnell mit der Herde mitkommen.<br><br>' +
      '<b>Wie soll ' + (erbteil()) + ' heißen?</b><br><input id="zuchtName" type="text" maxlength="14" placeholder="Name" style="font-size:1.1em;padding:6px 10px;border-radius:8px;border:1px solid #c9a96e;margin-top:6px"></div>' + lohn,
      [{ text: '✏️ So soll es heißen', aktion: function () { benenne(); } },
       { text: 'Ich überlege noch', klasse: 'zweit', aktion: H.frei }], true);
  }
  function erbteil() {
    var e = PFERDE.hol(d().fohlen) || {}, f = HERDE.FELLE[e.fell];
    return 'das kleine ' + esc(f ? f.name : 'Fohlen') + '-Fohlen';
  }

  // ---------- Name und Hoffest ----------
  function frageName() {
    H.karte('<h2>✏️ Ein Name für das Fohlen</h2><div class="details">Wie soll ' + erbteil() + ' von ' + esc(stuteName()) + ' und ' + esc((hengst() || {}).name || '') + ' heißen?<br>' +
      '<input id="zuchtName" type="text" maxlength="14" placeholder="Name" style="font-size:1.1em;padding:6px 10px;border-radius:8px;border:1px solid #c9a96e;margin-top:6px"></div>',
      [{ text: '✏️ So soll es heißen', aktion: function () { benenne(); } }]);
  }
  function benenne() {
    var e = document.getElementById('zuchtName'), name = e ? e.value.replace(/[<>&"]/g, '').trim().slice(0, 14) : '';
    if (!name) { KERN.meldung('Schreib einen Namen in das Feld.', 'knapp'); return; }
    var z = d();
    PFERDE.aendere(z.fohlen, { name: name });
    z.benannt = true; z.phase = 'fest'; STAND.speichere();
    if (festDinge && festDinge.userData.schild) festDinge.remove(festDinge.userData.schild), schildNeu(name);
    H.frei();
    KERN.klang('perfekt');
    KERN.meldung('🍼 ' + name + ' – was für ein schöner Name!', 'perfekt');
    setTimeout(function () {
      if (d().phase !== 'fest') return;
      H.karte('<div class="klein">Lotte</div><h2>🎉 Morgen feiern wir!</h2><div class="details">„' + esc(satz('lotte', 'fest')) + '“</div>', [{ text: 'Juhu!', aktion: function () { still(); H.frei(); } }], true);
      sprich('lotte', 'fest');
    }, 1800);
  }
  function schildNeu(name) {
    var s = BAU.wegweiser('🎉 Willkommen, ' + name + '!', { hoehe: 0.5, fuss: 1.3 }); s.position.set(0, 0, 3.4); festDinge.add(s);
    festDinge.userData.schild = s;
  }
  function kuchen() {
    d().kuchen = true; STAND.speichere();
    KERN.klang('gut'); KERN.meldung('🍰 Mmmh, Erdbeerkuchen mit Sahne!', 'perfekt');
  }
  function gruppenfoto() {
    var z = d(), M = stute();
    z.phase = 'fertig'; z.festTag = tag(); STAND.speichere();
    STAND.daten.merker = STAND.daten.merker || {}; STAND.daten.merker.fohlenfest = true;
    PERSONEN.freund('lotte', 3);
    var lohn = STAND.belohne(LOHN.fest, 'Hoffest');
    KERN.klang('fanfare');
    H.karte('<h2>📸 Alle zusammen!</h2><div class="details">Lotte und die Hofkinder jubeln: Hoch soll ' + esc(fohlenName()) + ' leben!<br>' +
      'Jetzt kommt das Gruppenfoto mit dir, ' + esc(M ? M.def.name : '') + ' und ' + esc(fohlenName()) + '. Dreh die Kamera, bis alle gut zu sehen sind, und drück auf 📸.</div>' + lohn,
      [{ text: '📸 Zum Foto', aktion: function () { H.frei(); setTimeout(function () { SPIEL.fotoStart(); }, 50); } },
       { text: 'Später', klasse: 'zweit', aktion: H.frei }], true);
  }
  function zeigeFest() {
    var an = festDa();
    if (festDinge.visible !== an) {
      festDinge.visible = an;
      if (an && !festWand) { festWand = [FEST.x - 1.25, FEST.z - 0.55, FEST.x + 1.25, FEST.z + 0.55]; H.waende.push(festWand); }
      if (!an && festWand) { var i = H.waende.indexOf(festWand); if (i >= 0) H.waende.splice(i, 1); festWand = null; }
      if (an && d().benannt && festDinge.userData.schild) { festDinge.remove(festDinge.userData.schild); schildNeu(fohlenName()); }
    }
  }
  function zeigeBauch() {
    var z = d(), M = stute();
    for (var id in bauch) bauch[id].visible = false;
    if (!M || z.phase !== 'traechtig') return;
    var k = Math.max(0, Math.min(1, tage() / TRAG_TAGE)), b = bauchVon(M);
    b.visible = k > 0.15;
    b.scale.set(0.58 + 0.14 * k, 0.36 + 0.1 * k, 1.0 + 0.12 * k);
    b.position.y = 1.14 - 0.04 * k;
  }

  // ---------- Hof: jedes Bild ----------
  var ruhig = 0;
  function hofSchritt(dt, zeit) {
    if (!H) return;
    if (szeneLaeuft) { geburtSchritt(dt, zeit); return; }
    bewegeFohlen(dt, zeit);
    ruhig -= dt;
    if (ruhig <= 0) {
      ruhig = 1; zeigeBauch(); zeigeStroh(); zeigeFest();
      if (fohlen && !szeneLaeuft) { var g = groesse(); if (Math.abs(g - fohlen.gross) > 0.001) { fohlen.gross = g; fohlen.tier.wurzel.scale.setScalar(g); } }
    }
  }
  function hofStart() {
    if (!H) return;
    var z = d();
    if (z.fohlen && !fohlen) baueFohlen();
    if (fohlen) fohlen.tier.wurzel.visible = true;
    ruhig = 0;
    // Ist der Geburtstag schon vorbei (zum Beispiel nach einem alten Spielstand)? Dann ist das Fohlen schon da.
    if (z.phase === 'traechtig' && tag() > geburtsTag()) {
      nacht();
      H.karte('<h2>🍼 Das Fohlen ist da!</h2><div class="details">„' + esc(satz('lotte', 'geburt_verpasst')) + '“ <small>(Lotte)</small></div>', [{ text: 'Hinsehen!', aktion: H.frei }], true);
    }
  }

  return {
    STUTEN: STUTEN, TRAG_TAGE: TRAG_TAGE, KONTROLLE: KONTROLLE, STROH_AB: STROH_AB, GEBURT_UHR: GEBURT_UHR,
    baueHof: baueHof, hofStart: hofStart, hofSchritt: hofSchritt, aktionen: aktionen, hinweis: hinweis, dringend: dringend, marke: marke,
    schont: schont, schonText: schonText, istStute: istStute, arztKnoepfe: arztKnoepfe, imGestuet: imGestuet, decke: decke, nacht: nacht,
    laeuft: function () { return !!szeneLaeuft; },
    // Für die Aufzucht (js/aufzucht.js): das Fohlen auf dem Hof, Strick und Koppel
    zoegling: function () { var z = d(); return fohlen && z.fohlen && z.benannt && !szeneLaeuft && !INSELGAESTE.fort(z.fohlen) ? fohlen : null; },
    groesse: groesse,
    leine: function (an) { if (fohlen) { fohlen.leine = !!an; if (an) fohlen.koppel = false; } },
    koppel: function (an) { if (fohlen) { fohlen.koppel = !!an; fohlen.leine = false; fohlen.koppelZiel = null; fohlen.warte = 0; if (an) { fohlen.x = H.ORT.weide.tor[0] - 4; fohlen.z = H.ORT.weide.tor[1]; } } },
    mama: stute,
    // Das junge Pferd zieht aus der Box der Mama aus (in den Stallflügel oder in ein neues Zuhause, js/stallbau.js).
    // Danach kann die Tierärztin wieder nach einem Fohlen gefragt werden.
    abgeben: function () {
      var z = d(), alt = (z.frueher || []).slice();
      if (z.fohlen) alt.push({ fohlen: z.fohlen, stute: z.stute, hengst: z.hengst });
      if (fohlen) { H.szene.remove(fohlen.tier.wurzel); fohlen = null; }
      STAND.daten.zucht = { frueher: alt }; STAND.speichere(); ruhig = 0;
    },
    zustand: function () { var z = d(); return { phase: z.phase, stute: z.stute, hengst: z.hengst, tage: tage(), geburtsTag: z.gedeckt ? geburtsTag() : null, fohlen: z.fohlen ? PFERDE.hol(z.fohlen) : null, aufgabe: aufgabe() }; },
    test: {
      decke: function (stuteId, hengstId) { var z = d(); z.phase = 'bereit'; z.stute = stuteId; decke(hengstId || 'nordstern'); ruhig = 0; },
      spule: function (n) { var z = d(); z.gedeckt -= n; STAND.speichere(); ruhig = 0; },
      geburt: starteGeburt, erbe: erbe, fohlen: function () { return fohlen; },
      neu: function () { STAND.daten.zucht = {}; if (fohlen) { H.szene.remove(fohlen.tier.wurzel); fohlen = null; } STAND.speichere(); ruhig = 0; }
    }
  };
})();
