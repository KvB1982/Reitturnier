// ============================================================
//  Aufzucht (Stufe 3, Teil 3): Aus dem Fohlen wird ein Reitpferd.
//
//  Jedes junge Pferd hat ein Ausbildungsheft mit vier Stufen:
//    Fohlen (ab Tag 0), Absetzer (ab Tag 14), Jährling (ab Tag 28), Jungpferd (ab Tag 42).
//  In jeder Stufe gibt es drei Übungen (Liste UEBUNGEN). Pro Spieltag ist mit jedem jungen Pferd
//  eine Übung möglich. Übungen aus späteren Stufen sind noch zu (das Pferd ist noch zu klein).
//  Für jede Übung gibt es 1 bis 3 Sterne. Die Sterne zählen für eine Stärke (Tempo, Springen,
//  Ausdauer): je STERNE_JE_PUNKT Sterne wird die Stärke um einen Punkt besser (höchstens 5).
//  Sind alle Übungen geschafft und das Pferd ist ein Jungpferd, ist es ein Reitpferd.
//
//  Es gibt zwei junge Pferde:
//    - das Fohlen aus der Zucht (js/zucht.js): wächst nach Tagen, steht bei seiner Mama in der Box.
//      Man leint es hier an (Knopf rechts unten) und kann es allein auf die Koppel lassen.
//    - das alte Hof-Fohlen (js/hofleben.js): wächst mit der Pflege, hat seine eigene Leine und Box.
//
//  Arten von Übungen:
//    'takt'     Ein Strich wandert hin und her. Tippen, wenn er im grünen Feld ist (Bürsten, Hufe geben).
//    'geduld'   Schritt für Schritt wie beim Verladen: nur weiter, wenn das Pferd ruhig ist (Halfter, Sattel …).
//    'kommando' Lotte ruft, du drückst schnell den richtigen Knopf (Longe, erster Ritt).
//    'gang'     Etwas auf dem Hof tun: führen, auf die Koppel lassen, Spaziergang zum Südtor.
//
//  Gespeichert im Pferde-Register (js/pferde.js) unter heft = { u: { übung: sterne }, tag, punkte: { tempo, sprung, ausdauer } }.
//  Zum Ausprobieren: AUFZUCHT.zustand(), AUFZUCHT.test.heute() (Übung heute wieder frei), AUFZUCHT.test.spiel('buersten')
// ============================================================
var AUFZUCHT = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var STUFEN = [['fohlen', 'Fohlen', '🐣'], ['absetzer', 'Absetzer', '🌱'], ['jaehrling', 'Jährling', '🌿'], ['jungpferd', 'Jungpferd', '🌳']];
  var STERNE_JE_PUNKT = 6;          // so viele Sterne machen eine Stärke einen Punkt besser
  var NAH = 3.2;                    // so nah muss man beim jungen Pferd stehen
  var LOHN = { uebung: 2, stufe: 10, fertig: 30 };   // Münzen: je Übung (plus Sterne), je fertige Stufe, für das ganze Heft
  var TOR = [0, 44.5], STALL = [-1, 9];              // Spaziergang: zum Südtor und zurück vor den Stall

  // Die Übungen. art und Zahlen siehe oben. staerke = welche Stärke besser wird.
  var UEBUNGEN = [
    { id: 'buersten', stufe: 0, bild: '🪮', name: 'Bürsten', staerke: 'ausdauer', art: 'takt', runden: 5, tempo: 0.7,
      text: 'Bürste das Fell immer dann, wenn der Strich im grünen Feld ist. Ruhige, gleichmäßige Striche mag es am liebsten.' },
    { id: 'halfter', stufe: 0, bild: '🪢', name: 'Halfter gewöhnen', staerke: 'sprung', art: 'geduld',
      schritte: ['Halfter zeigen', 'daran schnuppern lassen', 'über die Nase streifen', 'hinter die Ohren legen', 'zumachen'],
      text: 'Ganz langsam, Schritt für Schritt. Wenn es unruhig wird: streicheln oder warten.' },
    { id: 'mama', stufe: 0, bild: '👩‍👧', name: 'Neben der Mama führen', staerke: 'tempo', art: 'gang', ziel: 'mama', weg: 40,
      text: 'Führe die Mama 40 Meter über den Hof. Das Fohlen läuft nebenher und lernt, wie man am Strick geht.',
      alt: { name: 'Am Strick neben dir', ziel: 'leine', weg: 30, text: 'Leine das Fohlen an und führe es 30 Meter über den Hof.' } },
    { id: 'fuehren', stufe: 1, bild: '🚶', name: 'Allein führen', staerke: 'tempo', art: 'gang', ziel: 'leine', weg: 60,
      text: 'Jetzt ohne Mama: Leine es an (Knopf rechts unten) und führe es 60 Meter über den Hof.' },
    { id: 'hufe', stufe: 1, bild: '🦶', name: 'Hufe geben', staerke: 'sprung', art: 'takt', runden: 4, tempo: 0.95,
      text: 'Ein Huf nach dem anderen: Tippe, wenn der Strich im grünen Feld ist. Dann hebt es den Huf und du kratzt ihn aus.' },
    { id: 'koppel', stufe: 1, bild: '🌿', name: 'Allein auf die Koppel', staerke: 'ausdauer', art: 'gang', ziel: 'koppel',
      text: 'Leine es an, führe es zum Tor der Koppel und lass es dort allein hinaus. Abends holt Lotte es wieder.' },
    { id: 'putzplatz', stufe: 2, bild: '🪝', name: 'Anbinden lernen', staerke: 'ausdauer', art: 'geduld',
      schritte: ['zum Anbindebalken gehen', 'Strick über den Balken legen', 'Knoten machen', 'kurz weggehen', 'wiederkommen und loben'],
      text: 'Ein Jährling muss lernen, ruhig angebunden zu stehen. Geduld!' },
    { id: 'longe', stufe: 2, bild: '⭕', name: 'An der Longe', staerke: 'ausdauer', art: 'kommando', ort: 'longe', runden: 6, worte: ['Schritt', 'Trab', 'Halt'],
      text: 'Im Longierzirkel läuft es im Kreis um dich herum. Lotte ruft, was es tun soll – drück schnell den richtigen Knopf.' },
    { id: 'spaziergang', stufe: 2, bild: '🌳', name: 'Spaziergang zum Südtor', staerke: 'tempo', art: 'gang', ziel: 'tor',
      text: 'Am Strick quer über den ganzen Hof bis zum Südtor und wieder zurück vor den Stall. Da gibt es viel Neues zu sehen!' },
    { id: 'sattel', stufe: 3, bild: '🪑', name: 'Sattel kennenlernen', staerke: 'sprung', art: 'geduld',
      schritte: ['Sattel zeigen', 'Decke auflegen', 'Sattel vorsichtig drauflegen', 'Gurt locker schließen', 'ein paar Schritte gehen'],
      text: 'Zum ersten Mal ein Sattel! Ganz vorsichtig, damit es keine Angst bekommt.' },
    { id: 'aufsitzen', stufe: 3, bild: '🧍', name: 'Erstes Aufsitzen', staerke: 'tempo', art: 'geduld',
      schritte: ['Lotte hält den Kopf', 'Fuß in den Steigbügel', 'hochziehen und über den Rücken lehnen', 'Bein hinüber', 'ruhig sitzen bleiben'],
      text: 'Lotte hält dein junges Pferd fest. Du sitzt zum ersten Mal auf. Langsam!' },
    { id: 'ritt', stufe: 3, bild: '🏇', name: 'Erster Ritt im Schritt', staerke: 'ausdauer', art: 'kommando', ort: 'longe', runden: 6, worte: ['Schritt', 'Halt', 'Links', 'Rechts'],
      text: 'Im Longierzirkel reitest du zum ersten Mal ein paar Runden. Lotte sagt an, was kommt – drück schnell den richtigen Knopf.' }
  ];
  var STAERKE_NAME = { tempo: 'Tempo', sprung: 'Springen', ausdauer: 'Ausdauer' };

  // ---------- Zustand ----------
  var H = null;
  var lauf = null;      // eine Übung „gang“, die gerade läuft: { id, u, weg, punkt, x, z, tag }
  var spiel = null;     // ein Spiel in der Karte, das gerade läuft

  function esc(t) { return KERN.esc(t); }
  function tag() { return KALENDER.tag(); }
  function uebung(id) { return UEBUNGEN.filter(function (u) { return u.id === id; })[0] || null; }

  // ---------- Die jungen Pferde ----------
  // Gibt eine Liste: { id, name, F (Figur mit x und z), neu (aus der Zucht?), amStrick(), aufKoppel() }
  function zoeglinge() {
    var l = [], f = STAND.daten.fohlen, A = HOFLEBEN.fohlen();
    if (f && A) l.push({ id: 'fohlen', name: f.name || 'Fohlen', F: A, neu: false,
      amStrick: function () { return A.ort === 'leine'; }, aufKoppel: function () { return A.ort === 'weide'; } });
    var N = ZUCHT.zoegling();
    if (N) { var p = PFERDE.hol(N.id); l.push({ id: N.id, name: p ? p.name : 'Fohlen', F: N, neu: true,
      amStrick: function () { return !!N.leine; }, aufKoppel: function () { return !!N.koppel; } }); }
    return l;
  }
  function zoegling(id) { return zoeglinge().filter(function (z) { return z.id === id; })[0] || null; }
  function naechster(S, weit) {
    var best = null, bd = weit || NAH;
    zoeglinge().forEach(function (z) { var dd = Math.hypot(S.x - z.F.x, S.z - z.F.z); if (dd < bd) { bd = dd; best = z; } });
    return best;
  }

  // ---------- Das Heft im Register ----------
  function heft(id) {
    PFERDE.hol(id);                                   // legt den Eintrag fürs alte Fohlen an
    var e = STAND.daten.register[id];
    if (!e) return { u: {}, tag: 0, punkte: {} };
    if (!e.heft) e.heft = { u: {}, tag: 0, punkte: {} };
    return e.heft;
  }
  function stufeNr(id) {
    var s = PFERDE.stufe(id).id;
    if (s === 'reitpferd') return 3;
    for (var i = 0; i < STUFEN.length; i++) if (STUFEN[i][0] === s) return i;
    return 0;
  }
  function heuteGeuebt(id) { return heft(id).tag === tag(); }
  function sterneVon(id, uid) { return heft(id).u[uid] || 0; }
  function alleFertig(id) { return UEBUNGEN.every(function (u) { return sterneVon(id, u.id) > 0; }); }
  function sterne(n) { return '★★★'.slice(0, n) + '<span style="color:#d9cbb0">' + '★★★'.slice(n) + '</span>'; }
  // Was steht bei einem Pferd ohne Mama (altes Hof-Fohlen) statt „neben der Mama führen“?
  function fuer(z, u) {
    if (u.alt && !z.neu) { var k = {}; Object.keys(u).forEach(function (a) { k[a] = u[a]; }); Object.keys(u.alt).forEach(function (a) { k[a] = u.alt[a]; }); return k; }
    return u;
  }

  // ---------- Das Heft ansehen ----------
  function zeigeHeft(z) {
    var nr = stufeNr(z.id), h = heft(z.id), html = '', knoepfe = [];
    STUFEN.forEach(function (s, i) {
      var offen = i <= nr;
      html += '<div style="margin-top:8px;text-align:left"><b>' + s[2] + ' ' + s[1] + '</b> <small style="color:#9a8a76">' + (offen ? '' : '🔒 ab Tag ' + PFERDE.STUFEN[i][0]) + '</small>';
      UEBUNGEN.filter(function (u) { return u.stufe === i; }).forEach(function (u0) {
        var u = fuer(z, u0), n = h.u[u.id] || 0;
        html += '<div style="display:flex;justify-content:space-between;padding:2px 0 2px 12px;' + (offen ? '' : 'color:#b8a990') + '"><span>' + u.bild + ' ' + esc(u.name) + '</span><span>' + (n ? sterne(n) : offen ? '–' : '🔒') + '</span></div>';
        if (offen && n < 3 && !heuteGeuebt(z.id)) knoepfe.push({ text: u.bild + ' ' + u.name + (n ? ' (nochmal)' : ''), klasse: n ? 'zweit' : 'gross', aktion: function () { waehle(z, u); } });
      });
      html += '</div>';
    });
    var p = PFERDE.hol(z.id), plus = h.punkte || {};
    var st = ['tempo', 'sprung', 'ausdauer'].map(function (k) { return STAERKE_NAME[k] + ' ' + (p[k] || 3) + (plus[k] ? ' <small>(+' + plus[k] + '/' + STERNE_JE_PUNKT + ' ★)</small>' : ''); }).join(' · ');
    var kopf = '<div class="klein">Ausbildungsheft</div><h2>📓 ' + esc(z.name) + '</h2><div class="details">' + esc(PFERDE.stufe(z.id).name) +
      (p.alter !== null && z.neu ? ', ' + p.alter + (p.alter === 1 ? ' Tag' : ' Tage') + ' alt' : '') + '<br><small>' + st + '</small>';
    if (heuteGeuebt(z.id)) kopf += '<br><b>Heute habt ihr schon geübt. Morgen geht es weiter!</b>';
    else if (lauf && lauf.id === z.id) kopf += '<br><b>Gerade dran: ' + esc(lauf.u.name) + '</b>';
    else if (!knoepfe.length && !alleFertig(z.id)) kopf += '<br>Für die nächste Stufe ist ' + esc(z.name) + ' noch zu klein.';
    knoepfe.push({ text: 'Zuklappen', klasse: 'zweit', aktion: H.frei });
    H.karte(kopf + '</div>' + html, knoepfe, true);
  }
  function waehle(z, u) {
    if (u.art === 'gang') { starteLauf(z, u); return; }
    if (u.ort === 'longe' && !imZirkel(H.S)) {
      H.karte('<h2>' + u.bild + ' ' + esc(u.name) + '</h2><div class="details">' + esc(u.text) + '<br><br>Leine ' + esc(z.name) + ' an und geh mit in den <b>Longierzirkel</b> (südlich vom Stall, links). Dort gibt es einen Knopf.</div>',
        [{ text: 'Alles klar', aktion: function () { lauf = { id: z.id, u: u, ort: true, tag: tag() }; H.frei(); } }], true);
      return;
    }
    starteSpiel(z, u);
  }

  // ---------- Übungen auf dem Hof ('gang') ----------
  function starteLauf(z, u) {
    var S = H.S;
    lauf = { id: z.id, u: u, weg: 0, punkt: 0, x: S.x, z: S.z, tag: tag() };
    H.karte('<h2>' + u.bild + ' ' + esc(u.name) + '</h2><div class="details">' + esc(u.text) + '</div>', [{ text: 'Los geht\'s!', aktion: H.frei }], true);
  }
  function imZirkel(S) { var L = H.ORT.longe; return Math.hypot(S.x - L.mitte[0], S.z - L.mitte[1]) < L.r + 1 || Math.hypot(S.x - L.tor[0], S.z - L.tor[1]) < 3; }
  function laufSchritt() {
    if (!lauf) return;
    var S = H.S, z = zoegling(lauf.id), u = lauf.u;
    if (!z || lauf.tag !== tag()) { lauf = null; return; }
    var dx = S.x - lauf.x, dz = S.z - lauf.z, s = Math.hypot(dx, dz);
    lauf.x = S.x; lauf.z = S.z;
    if (s > 3) s = 0;                                  // gesprungen (z. B. durch eine Karte versetzt): zählt nicht
    var nah = Math.hypot(S.x - z.F.x, S.z - z.F.z) < 6;
    if (u.ziel === 'mama') { var M = ZUCHT.mama && ZUCHT.mama(); if (M && S.fuehrt === M && nah) lauf.weg += s; }
    else if (u.ziel === 'leine') { if (z.amStrick()) lauf.weg += s; }
    else if (u.ziel === 'koppel') { if (z.amStrick()) lauf.strick = true; if (lauf.strick && z.aufKoppel()) fertig(z, u, 3); return; }   // erst anleinen, dann hinauslassen
    else if (u.ziel === 'tor') {
      if (!z.amStrick()) return;
      var P = lauf.punkt === 0 ? TOR : STALL;
      if (Math.hypot(S.x - P[0], S.z - P[1]) < 4) {
        lauf.punkt++;
        if (lauf.punkt === 1) { KERN.meldung('🌳 Am Südtor! ' + z.name + ' schaut neugierig hinaus. Jetzt zurück vor den Stall.', 'gut'); KERN.ton(660, 0.1, 'triangle', 0.15); }
        else { fertig(z, u, 3); return; }
      }
      return;
    }
    if (u.weg && lauf.weg >= u.weg) fertig(z, u, 3);
  }
  function laufText() {
    if (!lauf) return null;
    var u = lauf.u, z = zoegling(lauf.id);
    if (!z) return null;
    var n = z.name;
    if (lauf.ort) return '⭕ ' + u.name + ': Leine ' + n + ' an und geh in den Longierzirkel (südlich vom Stall, links).';
    if (u.ziel === 'mama') return '👩‍👧 Hol ' + (ZUCHT.mama() ? ZUCHT.mama().def.name : 'die Mama') + ' aus der Box und führe sie über den Hof. ' + n + ' läuft mit. ' + Math.floor(lauf.weg) + ' von ' + u.weg + ' m';
    if (u.ziel === 'leine') return (z.amStrick() ? '🚶 Führe ' + n + ' über den Hof: ' : '🪢 Leine ' + n + ' an (Knopf rechts unten). ') + Math.floor(lauf.weg) + ' von ' + u.weg + ' m';
    if (u.ziel === 'koppel') return z.amStrick() ? '🌿 Führe ' + n + ' zum Tor der Koppel (westlich vom Stall) und lass es hinaus.' : '🪢 Leine ' + n + ' an (Knopf rechts unten) und bring es zum Tor der Koppel.';
    if (u.ziel === 'tor') return z.amStrick() ? (lauf.punkt === 0 ? '🌳 Geh mit ' + n + ' zum Südtor (ganz im Süden vom Hof).' : '🌳 Und jetzt zurück vor den Stall.') : '🪢 Leine ' + n + ' an (Knopf rechts unten).';
    return null;
  }

  // ---------- Spiele in der Karte ----------
  function starteSpiel(z, u) {
    lauf = null;
    spiel = { z: z, u: u, t: 0, runde: 0, treffer: 0, fehler: 0, x: 0, richtung: 1, feld: neuesFeld(), angst: 0.3, schritt: 0, zuege: 0, wort: null, wortZeit: 0, ende: false };
    H.setzeModus('karte');
    zeigeSpiel();
    var letzt = performance.now();
    (function tick(jetzt) {
      if (!spiel || spiel.ende) return;
      var dt = Math.min(0.05, (jetzt - letzt) / 1000); letzt = jetzt;
      spielSchritt(dt);
      requestAnimationFrame(tick);
    })(letzt);
  }
  function neuesFeld() { var b = 0.16 + Math.random() * 0.06; var a = 0.08 + Math.random() * (0.84 - b); return [a, a + b]; }
  function el(id) { return document.getElementById(id); }
  function zeigeSpiel() {
    var s = spiel, u = s.u, kopf = '<div class="klein">' + esc(s.z.name) + ' · ' + u.bild + ' ' + esc(u.name) + '</div>', html = '', k = [];
    if (u.art === 'takt') {
      html = '<div class="details">' + esc(u.text) + '</div><div style="position:relative;height:34px;margin:14px 4px;border-radius:17px;background:#eadcc2;overflow:hidden">' +
        '<div style="position:absolute;top:0;bottom:0;left:' + s.feld[0] * 100 + '%;width:' + (s.feld[1] - s.feld[0]) * 100 + '%;background:#7cc576"></div>' +
        '<div id="azStrich" style="position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#7a3b12;border-radius:3px;left:0"></div></div>' +
        '<div class="details" id="azStand">' + stand() + '</div>';
      k.push({ text: u.id === 'hufe' ? '🦶 Jetzt!' : '🪮 Jetzt!', aktion: taktTipp });
    } else if (u.art === 'geduld') {
      var ruhig = s.angst < 0.45;
      html = '<div class="details">' + esc(u.text) + '</div><div style="margin:12px 0 4px;font-size:15px">Schritt ' + Math.min(s.schritt + 1, u.schritte.length) + ' von ' + u.schritte.length + ': <b>' + esc(u.schritte[Math.min(s.schritt, u.schritte.length - 1)]) + '</b></div>' +
        '<div style="height:16px;border-radius:8px;background:#eadcc2;overflow:hidden;margin:6px 10px"><div style="height:100%;width:' + Math.round(s.angst * 100) + '%;background:' + (ruhig ? '#7cc576' : s.angst < 0.7 ? '#f1b40f' : '#e8664a') + '"></div></div>' +
        '<div class="details">' + (ruhig ? '😌 ' + esc(s.z.name) + ' ist ruhig.' : s.angst < 0.7 ? '😟 ' + esc(s.z.name) + ' ist ein bisschen unruhig.' : '😨 ' + esc(s.z.name) + ' hat Angst!') + '</div>';
      k.push({ text: '👉 ' + u.schritte[Math.min(s.schritt, u.schritte.length - 1)], aktion: geduldWeiter });
      k.push({ text: '🤚 Streicheln', klasse: 'zweit', aktion: function () { geduld(-0.2); } });
      k.push({ text: '⏳ Warten', klasse: 'zweit', aktion: function () { geduld(-0.1); } });
    } else if (u.art === 'kommando') {
      html = '<div class="details">' + esc(u.text) + '</div><div id="azWort" style="font-size:34px;font-weight:bold;color:#7a3b12;margin:14px 0 4px;min-height:44px">' + (s.wort ? '„' + s.wort + '!“' : '…') + '</div>' +
        '<div style="height:8px;border-radius:4px;background:#eadcc2;overflow:hidden;margin:4px 30px"><div id="azZeit" style="height:100%;width:100%;background:#7cc576"></div></div><div class="details" id="azStand">' + stand() + '</div>';
      u.worte.forEach(function (w) { k.push({ text: w, klasse: 'gross', aktion: function () { kommando(w); } }); });
    }
    k.push({ text: 'Aufhören', klasse: 'zweit', aktion: abbrechen });
    KERN.zeigeKarte('mitte', kopf + html, k);
  }
  function stand() { var s = spiel; return 'Runde ' + Math.min(s.runde + 1, s.u.runden) + ' von ' + s.u.runden + ' · ' + '✅'.repeat(s.treffer) + '❌'.repeat(s.fehler); }
  function spielSchritt(dt) {
    var s = spiel, u = s.u;
    s.t += dt;
    if (u.art === 'takt') {
      var v = u.tempo * (1 + s.runde * 0.12);
      s.x += s.richtung * v * dt;
      if (s.x > 1) { s.x = 1; s.richtung = -1; } else if (s.x < 0) { s.x = 0; s.richtung = 1; }
      var e = el('azStrich'); if (e) e.style.left = (s.x * 100) + '%';
    } else if (u.art === 'kommando') {
      if (!s.wort) { s.pause = (s.pause || 1.2) - dt; if (s.pause <= 0) { s.wort = u.worte[Math.floor(Math.random() * u.worte.length)]; s.wortZeit = 2.4 - s.runde * 0.12; s.voll = s.wortZeit; var w = el('azWort'); if (w) w.textContent = '„' + s.wort + '!“'; KERN.ton(520, 0.08, 'sine', 0.12); } }
      else {
        s.wortZeit -= dt;
        var z = el('azZeit'); if (z) z.style.width = Math.max(0, s.wortZeit / s.voll * 100) + '%';
        if (s.wortZeit <= 0) kommando(null);
      }
    } else if (u.art === 'geduld') {
      // die Angst legt sich von selbst ein kleines bisschen
      if (s.t > 0.5) { s.t = 0; if (s.angst > 0.15) { s.angst -= 0.01; } }
    }
  }
  function taktTipp() {
    var s = spiel;
    if (!s || s.ende) return;
    if (s.x >= s.feld[0] && s.x <= s.feld[1]) { s.treffer++; KERN.ton(700, 0.08, 'triangle', 0.15); }
    else { s.fehler++; KERN.ton(220, 0.12, 'sawtooth', 0.08); }
    s.runde++;
    if (s.runde >= s.u.runden) return ende(s.treffer / s.u.runden);
    s.feld = neuesFeld(); zeigeSpiel();
  }
  function geduld(d) {
    var s = spiel;
    if (!s || s.ende) return;
    s.zuege++;
    s.angst = Math.max(0, s.angst + d);
    zeigeSpiel();
  }
  function geduldWeiter() {
    var s = spiel;
    if (!s || s.ende) return;
    s.zuege++;
    if (s.angst < 0.45) {
      s.schritt++; s.angst = Math.min(1, s.angst + 0.18 + Math.random() * 0.2);
      KERN.ton(660, 0.08, 'triangle', 0.15);
      if (s.schritt >= s.u.schritte.length) return ende(Math.max(0.2, 1 - s.fehler * 0.2 - Math.max(0, s.zuege - s.u.schritte.length * 2.2) * 0.04));
    } else {
      s.fehler++; s.angst = Math.min(1, s.angst + 0.3);
      KERN.ton(220, 0.12, 'sawtooth', 0.08);
      KERN.meldung('Zu schnell! ' + s.z.name + ' weicht zurück.', 'knapp');
    }
    zeigeSpiel();
  }
  function kommando(w) {
    var s = spiel;
    if (!s || s.ende || !s.wort) return;
    if (w === s.wort) { s.treffer++; KERN.ton(700, 0.08, 'triangle', 0.15); } else { s.fehler++; KERN.ton(220, 0.12, 'sawtooth', 0.08); }
    s.wort = null; s.pause = 0.7 + Math.random() * 0.8; s.runde++;
    if (s.runde >= s.u.runden) return ende(s.treffer / s.u.runden);
    zeigeSpiel();
  }
  function abbrechen() { if (spiel) spiel.ende = true; spiel = null; H.frei(); }
  function ende(note) {
    var s = spiel; s.ende = true; spiel = null;
    var n = note >= 0.8 ? 3 : note >= 0.5 ? 2 : 1;
    fertig(s.z, s.u, n);
  }

  // ---------- Geschafft: Sterne, Münzen, Stärke ----------
  function fertig(z, u, n) {
    var h = heft(z.id), vorher = h.u[u.id] || 0, stufeVorher = stufeFertig(z.id, u.stufe);
    lauf = null;
    h.tag = tag();
    if (n > vorher) h.u[u.id] = n;
    var neu = Math.max(0, n - vorher);                  // nur neue Sterne zählen für die Stärke
    h.punkte = h.punkte || {};
    h.punkte[u.staerke] = (h.punkte[u.staerke] || 0) + neu;
    var zeilen = [], muenzen = LOHN.uebung + n;
    var p = PFERDE.hol(z.id);
    while (h.punkte[u.staerke] >= STERNE_JE_PUNKT) {
      h.punkte[u.staerke] -= STERNE_JE_PUNKT;
      var w = Math.min(5, (p[u.staerke] || 3) + 1), o = {}; o[u.staerke] = w;
      if (w > (p[u.staerke] || 3)) { PFERDE.aendere(z.id, o); p = PFERDE.hol(z.id); zeilen.push('💪 ' + STAERKE_NAME[u.staerke] + ' wird besser: jetzt ' + w + '!'); }
    }
    if (!stufeVorher && stufeFertig(z.id, u.stufe)) { muenzen += LOHN.stufe; zeilen.push('🎖️ Stempel im Heft: Stufe „' + STUFEN[u.stufe][1] + '“ geschafft! +' + LOHN.stufe + ' 🪙'); }
    var ganz = alleFertig(z.id) && PFERDE.stufe(z.id).id === 'jungpferd';
    if (ganz) { PFERDE.aendere(z.id, { ausbildung: 1 }); muenzen += LOHN.fertig; STAND.merke('aufzucht', 1); }
    STAND.daten.muenzen += muenzen;
    PERSONEN.freund('lotte', 1);
    STAND.speichere();
    KERN.klang(n === 3 ? 'perfekt' : 'gut');
    var html = '<div class="klein">Ausbildungsheft</div><h2>' + u.bild + ' ' + esc(u.name) + '</h2><div class="sterne">' + sterne(n) + '</div><div class="details">' +
      (n === 3 ? esc(z.name) + ' hat super mitgemacht!' : n === 2 ? 'Gut gemacht! Mit etwas mehr Ruhe klappt es noch besser.' : 'Für den Anfang ganz gut. Morgen könnt ihr es nochmal üben.') +
      '<br>+' + muenzen + ' 🪙' + (zeilen.length ? '<br>' + zeilen.join('<br>') : '') + '</div>';
    if (ganz) html += '<div class="details"><br><b>🎉 ' + esc(z.name) + ' ist jetzt ein Reitpferd!</b><br>Das ganze Ausbildungsheft ist voll. ' + 'Lotte möchte mit dir besprechen, wie es jetzt weitergeht: Bleibt es bei uns auf dem Hof oder bekommt es ein neues Zuhause?' + '</div>';
    H.karte(html, [{ text: n === 3 ? 'Super!' : 'Weiter', aktion: H.frei }, { text: '📓 Heft ansehen', klasse: 'zweit', aktion: function () { zeigeHeft(z); } }], true);
  }
  function stufeFertig(id, i) { return UEBUNGEN.filter(function (u) { return u.stufe === i; }).every(function (u) { return sterneVon(id, u.id) > 0; }); }

  // ---------- Auf dem Hof ----------
  function aktionen(vor, S, P) {
    if (!H || S.reitet) return;
    zoeglinge().forEach(function (z) {
      if (!z.neu || !z.amStrick()) return;
      // das junge Pferd aus der Zucht am Strick: allein auf die Koppel
      var wt = H.ORT.weide.tor;
      if (Math.hypot(S.x - wt[0], S.z - wt[1]) < 3.2) vor(S.x, S.z, 9, '🌿 ' + z.name + ' allein auf die Koppel lassen', function () { ZUCHT.koppel(true); KERN.meldung('🌿 ' + z.name + ' springt auf die Koppel!', 'perfekt'); SOUND.spiel('wiehern', 0.5, 1.4, 0.3); });
    });
    if (lauf && lauf.ort) {
      var z = zoegling(lauf.id), u = lauf.u;
      if (z && z.amStrick() && imZirkel(S)) vor(S.x, S.z, 9, u.bild + ' ' + u.name + ' mit ' + z.name, function () { starteSpiel(z, u); });
    }
  }
  // Knöpfe rechts unten: Heft aufschlagen, das Fohlen aus der Zucht anleinen oder loslassen
  function zweit() {
    var S = H ? H.S : null, l = [];
    if (!S || S.reitet || spiel) return l;
    zoeglinge().forEach(function (z) {
      var dd = Math.hypot(S.x - z.F.x, S.z - z.F.z);
      if (z.neu) {
        if (z.amStrick()) l.push({ text: '🪢 ' + z.name + ' zur Mama bringen', tun: function () { ZUCHT.leine(false); KERN.meldung(z.name + ' läuft zurück zu seiner Mama.', 'gut'); } });
        else if (dd < NAH && !S.fuehrt) l.push({ text: '🪢 ' + z.name + ' anleinen', tun: function () { HOFTAG.loslassen(); STURM.loslassen(); ZUCHT.leine(true); KERN.ton(660, 0.1, 'triangle', 0.15); KERN.meldung('🪢 ' + z.name + ' ist angeleint und kommt mit.', 'gut'); } });
      }
      if (dd < NAH) l.push({ text: '📓 Heft: ' + z.name, tun: function () { zeigeHeft(z); } });
    });
    return l;
  }
  function hinweis() {
    if (!H) return null;
    var t = laufText();
    if (t) return t;
    var S = H.S, z = naechster(S, 6);
    if (z && !heuteGeuebt(z.id) && !S.reitet && UEBUNGEN.some(function (u) { return u.stufe <= stufeNr(z.id) && !sterneVon(z.id, u.id); }))
      return '📓 Mit ' + z.name + ' kannst du heute eine Übung machen: Knopf „Heft“ rechts unten.';
    return null;
  }
  function schritt(dt) { if (H && !spiel) laufSchritt(); }
  function baue(ctx) { H = ctx; }
  function hofStart() { if (ZUCHT.zoegling()) ZUCHT.leine(false); }

  return {
    UEBUNGEN: UEBUNGEN, STUFEN: STUFEN,
    zoeglinge: zoeglinge,
    baue: baue, hofStart: hofStart, aktionen: aktionen, zweit: zweit, hinweis: hinweis, schritt: schritt, zeigeHeft: zeigeHeft,
    zustand: function () { return zoeglinge().map(function (z) { var h = heft(z.id); return { id: z.id, name: z.name, stufe: PFERDE.stufe(z.id).id, heute: heuteGeuebt(z.id), u: h.u, punkte: h.punkte, strick: z.amStrick(), koppel: z.aufKoppel() }; }).concat(lauf ? [{ lauf: lauf.u.id, weg: lauf.weg }] : []); },
    test: {
      heute: function () { zoeglinge().forEach(function (z) { heft(z.id).tag = 0; }); },
      spiel: function (uid, id) { var z = id ? zoegling(id) : zoeglinge()[0]; if (z) waehle(z, fuer(z, uebung(uid))); },
      spielStand: function () { return spiel; },
      fertig: function (uid, n, id) { var z = id ? zoegling(id) : zoeglinge()[0]; if (z) fertig(z, fuer(z, uebung(uid)), n || 3); }
    }
  };
})();
