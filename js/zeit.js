// ============================================================
//  ZEIT  -  wie schnell die Uhr auf dem Hof läuft (seit 28.12.2026)
//  Kristian: „Die Tage gehen etwas zu schnell um und es kommt Zeitdruck auf.“ Deshalb gibt es drei Geschwindigkeiten:
//    normal      Eine Spielstunde dauert zwei echte Minuten (UHR.sekProStunde in js/config.js).
//    gemütlich   Bei Pflege, Füttern, Ausmisten, Gesprächen, Essen, Karten und bei den Ferienkindern
//                steht die Uhr fast still (UHR.gemuetlich). Oben im Bild steht dann ein ☕ neben der Uhrzeit.
//    schnell     Knopf ⏩ rechts: „Zeit vergehen lassen“. Die Uhr rennt (UHR.sekSchnell) bis zum nächsten Termin,
//                nie darüber hinaus: So verpasst man keinen Bus, kein Abendbrot und keine Nachtwanderung.
//  Die Uhr selbst dreht js/wetter.js, es fragt hier jedes Bild: ZEIT.stunden(dt) = so viele Spielstunden sind vergangen.
//  Ein neuer Halt = eine Zeile in halte().
// ============================================================
var ZEIT = (function () {
  'use strict';
  var d = STAND.daten;
  var KINDER_NAH = 4;          // so nah (Meter) an einem Ferienkind zählt als „zusammen Zeit verbringen“
  var SCHLUSS = 21;            // weiter als bis zur Nacht lässt sich die Zeit nicht vorstellen, dann geht es ins Bett
  var lauf = null;             // läuft die Zeit gerade schnell? { ziel, text, x, z, geschichte, krimi }

  function spielerin() { return WELTEN.hof.spielerin(); }
  function karteOffen() { return KERN.el('karte').classList.contains('offen'); }

  // ---------- Gemütlich: Hier soll niemand auf die Uhr schauen müssen ----------
  function beiFerienkindern(S) {
    if (S.reitet || S.rad) return false;
    // Beim Ankommen und Abfahren muss die Uhr weiterlaufen, sonst käme der Bus nie
    var was = FERIEN.lage();
    if (was !== 'tag' && was !== 'regen' && was !== 'essen' && was !== 'reiten') return false;
    return FERIEN.kinder().some(function (G) { return G && G.da && !(G.heu && !HEUHOTEL.istOben()) && !HAEUSER.verdeckt(G.x, G.z) && Math.hypot(G.x - S.x, G.z - S.z) < KINDER_NAH; });
  }
  function gemuetlich() {
    var S = spielerin(), modus = WELTEN.hof.modus();
    if (!S) return false;
    if (modus !== 'frei' && modus !== 'longe') return true;                      // Pflege, Karten, Laden, Fohlen-Nahansicht
    if (karteOffen() || REDEN.offen() || ZUCHT.laeuft()) return true;
    if (S.traegt || HOFTAG.schiebt() || HOFTAG.hatGabel()) return true;          // Futter tragen, Karre schieben, ausmisten
    return beiFerienkindern(S);
  }

  // ---------- Wie viele Spielstunden vergehen in dt echten Sekunden? ----------
  function stunden(dt) {
    if (lauf) {
      var grund = stoerung();
      if (grund !== null) halt(grund);
      else {
        var weg = Math.min(dt / UHR.sekSchnell, lauf.ziel - d.stunde);
        if (d.stunde + weg >= lauf.ziel - 0.0001) { var t = lauf.text; halt(t); }
        return Math.max(0, weg);
      }
    }
    return dt / UHR.sekProStunde * (gemuetlich() ? UHR.gemuetlich : 1);
  }

  // ---------- Zeit vergehen lassen ----------
  // Wo hält die schnelle Uhr heute an? Alles, was man nicht verpassen soll. ab = Uhrzeit (Spielstunde)
  function halte() {
    var liste = [], tag = KALENDER.tag(), bt = FERIEN.besuchsTag();
    function dazu(ab, bild, text) { liste.push({ ab: ab, bild: bild, text: text }); }
    TERMINE.fuer(tag).forEach(function (t) {
      if (t.fertig || t.leise || t.uhr > SCHLUSS) return;     // nur, was im Kalender steht (js/termine.js)
      // zum Bus und zum Treffpunkt ein bisschen früher, damit man noch hinlaufen kann (am Abreisetag packen die Kinder vorher ihre Koffer)
      var frueher = t.bild === '🚌' ? (bt === 3 ? 0.35 : 0.15) : t.bild === '🏮' ? 0.25 : 0;
      dazu(t.uhr - frueher, t.bild, t.text);
    });
    dazu(HAEUSER.ABENDBROT, '🍲', 'Abendbrot');
    if ((bt === 1 || bt === 2) && !NACHT.bereit()) dazu(HAEUSER.GESCHICHTE_AB, '📖', 'Gute-Nacht-Geschichte im Gästehaus');
    dazu(SCHLUSS, '🌙', 'Schlafenszeit');
    return liste.sort(function (a, b) { return a.ab - b.ab; });
  }
  function naechster() { return halte().filter(function (h) { return h.ab > d.stunde + 0.03; })[0] || null; }

  // Warum geht es gerade nicht? (null = es geht)
  function geradeNicht() {
    if (d.stunde >= SCHLUSS) return 'Es ist Nacht. Geh ins Bett, dann ist gleich morgen.';
    if (WETTER.gewitter()) return 'Bei Gewitter musst du aufpassen. Warte, bis es vorbeigezogen ist.';
    if (AUSREISSER.laeuft()) return 'Erst muss das ausgerissene Pferd wieder nach Hause!';
    var was = FERIEN.lage();
    if (was === 'reiten') return 'Gerade ist Reitstunde mit den Ferienkindern.';
    if (was === 'ankunft' || was === 'abreise') return 'Gerade ist der Bus der Ferienkinder dran. Schau doch mal an der Zufahrt vorbei!';
    return null;
  }
  // Läuft die Zeit schnell und es kommt etwas dazwischen? Dann hält sie an. (null = nichts, '' = still anhalten)
  function stoerung() {
    var S = spielerin();
    if (WELTEN.hof.modus() !== 'frei' || karteOffen() || REDEN.offen()) return '';
    if (Math.hypot(S.x - lauf.x, S.z - lauf.z) > 1.5) return '';                 // man läuft los: Die Uhr geht wieder normal
    if (EREIGNISSE.laeuft() !== lauf.geschichte || DIEBSTAHL.laeuft() !== lauf.krimi) return '👀 Auf dem Hof ist etwas los!';
    return geradeNicht();
  }
  function starte(ziel, text) {
    var S = spielerin();
    lauf = { ziel: Math.min(SCHLUSS, ziel), text: text, x: S.x, z: S.z, geschichte: EREIGNISSE.laeuft(), krimi: DIEBSTAHL.laeuft() };
    KERN.ton(620, 0.08, 'triangle', 0.12); KERN.ton(820, 0.08, 'triangle', 0.12, 0.1);
  }
  function halt(text) {
    if (!lauf) return;
    lauf = null;
    KERN.ton(820, 0.08, 'triangle', 0.12); KERN.ton(620, 0.08, 'triangle', 0.12, 0.1);
    if (text) KERN.meldung(text, 'knapp');
    STAND.speichere();
  }
  // Was kommt zwischen jetzt und der gewählten Uhrzeit? (steht auf der Karte, damit man nichts aus Versehen verpasst)
  function unterwegs(ziel) {
    var l = halte().filter(function (h) { return h.ab > d.stunde + 0.03 && h.ab < ziel - 0.01; });
    return l.length ? 'Unterwegs kommt: ' + l.map(function (h) { return TERMINE.uhr(h.ab) + ' Uhr ' + h.bild; }).join(' · ') : 'Unterwegs steht nichts im Kalender.';
  }
  // Der Bus der Ferienkinder: Dort hält die Uhr immer an, die Kinder sollen ja nicht an der Straße stehen
  function bisBus(ziel) {
    var b = halte().filter(function (h) { return h.bild === '🚌' && h.ab > d.stunde + 0.03 && h.ab < ziel; })[0];
    return b || null;
  }
  // Die Karte zum Knopf ⏩. wahl = Uhrzeit, die man mit − und ＋ eingestellt hat
  function zeige(wahl) {
    if (lauf) return halt('');
    var nein = geradeNicht(), n = nein ? null : naechster(), kn = [];
    function los(ziel, text) { return function () { C().frei(); starte(ziel, text); }; }
    if (n) {
      if (n.ab > d.stunde + 1.1) kn.push({ text: '⏩ Eine Stunde (bis ' + TERMINE.uhr(d.stunde + 1) + ' Uhr)', aktion: los(d.stunde + 1, '🕐 Eine Stunde ist vergangen.') });
      kn.push({ text: '⏩ Bis ' + TERMINE.uhr(n.ab) + ' Uhr: ' + n.bild, aktion: los(n.ab, n.bild + ' ' + ohneFett(n.text)) });
    }
    // selbst einstellen: halbe Stunden bis 21 Uhr
    var erste = Math.floor(d.stunde * 2 + 1.2) / 2, wunsch = nein ? 0 : Math.max(erste, Math.min(SCHLUSS, typeof wahl === 'number' ? wahl : Math.ceil((d.stunde + 0.75) * 2) / 2));
    if (wunsch) kn.unshift({ text: '⏩ Bis ' + TERMINE.uhr(wunsch) + ' Uhr', aktion: function () {
      var b = bisBus(wunsch); C().frei(); if (b) starte(b.ab, b.bild + ' ' + ohneFett(b.text)); else starte(wunsch, '🕐 Es ist ' + TERMINE.uhr(wunsch) + ' Uhr.');
    } });
    var steller = wunsch ? '<div class="uhrwahl"><button data-um="-0.5"' + (wunsch <= erste ? ' disabled' : '') + ' aria-label="früher">−</button><b>' + TERMINE.uhr(wunsch) + ' Uhr</b><button data-um="0.5"' + (wunsch >= SCHLUSS ? ' disabled' : '') +
      ' aria-label="später">＋</button></div><small>' + unterwegs(wunsch) + (bisBus(wunsch) ? '<br>🚌 Beim Bus hält die Uhr trotzdem kurz an.' : '') + '</small>' : '';
    C().karte('<h2>⏩ Zeit vergehen lassen</h2><div class="details">Es ist <b>' + TERMINE.uhr(d.stunde) + ' Uhr</b>.' +
      (nein ? '<br>' + nein : ' Bis wann soll die Zeit vergehen?' + steller + (n ? '<br>Als Nächstes kommt:<br><b>' + n.bild + ' ' + n.text + '</b>' : '') +
        '<br><small>Willst du früher anhalten, lauf einfach los.<br>☕ Beim Pflegen, Füttern, Reden und Essen und bei den Ferienkindern steht die Uhr fast still. Lass dir ruhig Zeit!</small>') + '</div>', kn);
    Array.prototype.forEach.call(document.querySelectorAll('#karte [data-um]'), function (b) { b.onclick = function (e) { e.stopPropagation(); KERN.klang('klick'); zeige(wunsch + parseFloat(b.dataset.um)); }; });
  }
  function C() { return WELTEN.hof.fuerZeit; }
  function ohneFett(t) { return t.replace(/<[^>]+>/g, ''); }

  return {
    stunden: stunden, gemuetlich: gemuetlich, halte: halte, naechster: naechster, geradeNicht: geradeNicht,
    zeige: zeige, starte: starte, halt: halt,
    schnell: function () { return !!lauf; }, vergiss: function () { lauf = null; },
    // kleines Bild neben der Uhrzeit oben
    zeichen: function () { return lauf ? '⏩ ' : gemuetlich() ? '☕ ' : ''; }
  };
})();
