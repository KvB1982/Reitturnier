// ============================================================
//  Termine und Kalender (seit 01.12.2026, Landschaft Teil 4)
//  Was ist wann und wo? Der Kalender sammelt, was auf dem Hof geplant ist:
//  Ferienkinder (Bus), Nachtwanderung mit Lagerfeuer, Tierärztin und Geburt beim Fohlen, Hoffest.
//  Er rechnet alles aus den anderen Teilen aus (FERIEN, NACHT, ZUCHT), speichert also nichts selbst.
//
//  TERMINE.fuer(tag)  = Liste der Termine an einem Spieltag: { uhr, bis, bild, text, ort, karte: [x, z] im Ausritt-Land, fertig }
//  TERMINE.zeige(opt) = die Kalender-Karte (heute und die nächsten Tage)
//  TERMINE.pins()     = Stellen von heute für Landkarte und Radar im Ausritt
//  Ein neuer Termin = ein paar Zeilen in fuer(): uhr (Spielstunde, z. B. 20.5 = 20:30), bild, text, ort.
//  Seit 29.12.2026 steht an jedem Tag etwas im Kalender: An Tagen ohne Fest hat Lotte einen „Tipp des Tages“ (Liste TIPPS,
//  nach Wochentag). Wer ihn macht, bekommt einmal am Tag ein kleines Dankeschön: TERMINE.erlebt('markt') an der Stelle im Spiel rufen.
// ============================================================
var TERMINE = (function () {
  var TAGE_ZEIGEN = 7;                       // so viele Tage zeigt der Kalender (heute mitgezählt)
  var SUEDTOR = [0, -128];                   // das Tor im Süden des Hofs, in Metern des Ausritt-Landes
  var ALLTAG = [                             // was jeden Tag gleich ist
    [7, '☀️', 'Aufstehen, die Hofkinder kommen'],
    [19, '🚲', 'Die Hofkinder fahren heim'],
    [22, '🌙', 'Schlafenszeit']];

  // Lottes Tipp des Tages, nach Wochentag (1 = Montag). Mittwochs ist Fest in Lindenau, sonntags Lottes Turnier.
  // Ein neuer Tipp = eine Zeile hier und ein Aufruf TERMINE.erlebt('…') dort, wo man es im Spiel tut.
  var TIPPS = {
    1: { id: 'markt', uhr: 8, bis: 18, bild: '🧺', text: 'Markttag in den Dörfern: Bring etwas Leckeres mit', ort: 'Lindenau, Mühlbach oder Eichfelde' },
    2: { id: 'kekse', uhr: 14.7, bis: 17, bild: '🍪', text: 'Backnachmittag: Mama backt Kekse und freut sich über Hilfe', ort: 'Küche im Bauernhaus' },
    4: { id: 'gestuet', uhr: 9, bis: 17, bild: '🐎', text: 'Helfertag im Gestüt: Frau Hollmann hat Aufgaben für dich', ort: 'Gestüt Sonnenwiese' },
    5: { id: 'eis', uhr: 12, bis: 16, bild: '🍦', text: 'Eis-Freitag: Lotte sitzt in der Eisdiele Schleck', ort: 'Altstadt Lindenau' },
    6: { id: 'insel', uhr: 8, bis: 20, bild: '⛴️', text: 'Ausflug zur Insel der Wildpferde', ort: 'Fährhafen an der Silberach' }
  };
  var TIPP_LOHN = 3;
  function tippVon(tag) { return FESTE.termin(tag) ? null : TIPPS[(tag - 1) % 7 + 1] || null; }
  function tippGetan(tag) { var t = STAND.daten.tipp; return !!t && t.tag === tag; }
  // Das Spiel meldet: „Das hat die Spielerin gerade gemacht.“ War es der Tipp von heute, gibt es einmal ein Dankeschön.
  function erlebt(id) {
    var tag = KALENDER.tag(), T = tippVon(tag); if (!T || T.id !== id || tippGetan(tag)) return false;
    STAND.daten.tipp = { tag: tag }; STAND.daten.muenzen += TIPP_LOHN; PERSONEN.freund('lotte', 1); STAND.speichere();
    setTimeout(function () { KERN.klang('perfekt'); KERN.meldung('⭐ Lottes Tipp des Tages geschafft! +' + TIPP_LOHN + ' 🪙', 'perfekt'); }, 2200);
    return true;
  }

  function uhr(h) { var m = Math.round((h % 1) * 60); if (m === 60) { h = Math.floor(h) + 1; m = 0; } return Math.floor(h) + ':' + (m < 10 ? '0' : '') + m; }

  function fuer(tag) {
    var liste = [], heute = KALENDER.tag();
    // Ferienkinder
    var bt = FERIEN.besuchsTag(tag);
    if (bt === 1) liste.push({ uhr: 8.9, bild: '🚌', text: 'Die Ferienkinder kommen mit dem Bus', ort: 'Zufahrt' });
    if (bt === 3) liste.push({ uhr: 15.6, bild: '🚌', text: 'Die Ferienkinder fahren wieder heim', ort: 'Zufahrt' });
    // Nachtwanderung mit Lagerfeuer
    var n = NACHT.termin(tag);
    if (n && n.schon && tag === heute) liste.push({ uhr: 21, bild: '🏮', text: 'Nachtwanderung – schon gemacht', ort: '', fertig: true });
    else if (n && !n.schon) {
      if (!n.zugesagt) liste.push({ uhr: n.ab, bis: n.frage, bild: '💬', text: 'Lotte fragt, wer zur Nachtwanderung mitkommt', ort: 'Hof' });
      liste.push({ uhr: n.treff, bis: n.bis, bild: '🏮', text: 'Nachtwanderung mit den Ferienkindern' + (n.zugesagt ? ' <b>(du bist dabei!)</b>' : ''), ort: 'Treffpunkt: Tor im Süden', karte: SUEDTOR, pin: '🏮', name: 'Treffpunkt Nachtwanderung' });
      if (n.feuer) liste.push({ uhr: n.treff + 1, bild: '🔥', text: 'Lagerfeuer mit Stockbrot und Geschichte', ort: 'Picknickplatz', karte: [n.feuer.x, n.feuer.z], pin: '🔥', name: 'Lagerfeuer' });
    }
    // Samstags lädt Lotte zum Übernachten ein (js/party.js)
    var p = PARTY.termin(tag); if (p) liste.push(p);
    // Reitstunde mit den Ferienkindern (js/reitschule.js)
    var r = REITSCHULE.termin(tag); if (r) liste.push(r);
    var v = KRANKENWAGEN.termin(tag); if (v) liste.push(v);
    // Sonntags reitet Lotte beim Turnier (js/lotteturnier.js)
    var lt = LOTTETURNIER.termin(tag); if (lt) liste.push(lt);
    // Feste in der Altstadt (js/feste.js)
    var fe = FESTE.termin(tag); if (fe) liste.push(fe);
    // an Tagen ohne Fest: Lottes Tipp des Tages
    var tp = tippVon(tag); if (tp) liste.push({ uhr: tp.uhr, bis: tp.bis, bild: tp.bild, text: '<b>Lottes Tipp:</b> ' + tp.text + (tag === heute && tippGetan(tag) ? ' ⭐' : ''), ort: tp.ort, tipp: true, fertig: tag === heute && tippGetan(tag) });
    // das verirrte Wildfohlen (js/inselgaeste.js)
    var ig = INSELGAESTE.termin(tag); if (ig) liste.push(ig);
    // Fohlen
    var z = ZUCHT.zustand();
    if (z.phase === 'traechtig' && z.geburtsTag) {
      var gedeckt = z.geburtsTag - ZUCHT.TRAG_TAGE;
      if (tag === gedeckt + ZUCHT.KONTROLLE[0] || tag === gedeckt + ZUCHT.KONTROLLE[1]) liste.push({ uhr: 8, bild: '🩺', text: 'Die Tierärztin kann nach der Stute schauen', ort: 'Stall' });
      if (tag === gedeckt + ZUCHT.STROH_AB) liste.push({ uhr: 8, bild: '🌾', text: 'Abfohlbox dick mit Stroh einstreuen', ort: 'Stall' });
      if (tag === z.geburtsTag) liste.push({ uhr: ZUCHT.GEBURT_UHR, bild: '🍼', text: 'Heute Nacht kommt das Fohlen!', ort: 'Box der Stute' });
    }
    if (z.phase === 'fest' && tag === heute) liste.push({ uhr: 8, bis: 21, bild: '🍰', text: 'Hoffest für das Fohlen', ort: 'Hof, bei den Bänken' });
    if (z.phase === 'geboren' && tag === heute) liste.push({ uhr: 8, bis: 21, bild: '🍼', text: 'Das Fohlen wartet auf seinen Namen', ort: 'Box der Stute', tipp: true });
    if (z.phase === 'geboren' && tag === heute + 1) liste.push({ uhr: 8, bis: 21, bild: '🍰', text: 'Hoffest für das Fohlen (wenn es einen Namen hat)', ort: 'Hof, bei den Bänken' });
    return liste.sort(function (a, b) { return a.uhr - b.uhr; });
  }

  // kurze Liste für die Karte am Morgen: was steht heute an?
  function kurz() {
    var l = fuer(KALENDER.tag()).filter(function (t) { return t.bild !== '💬' && t.bild !== '🔥'; });
    return l.length ? '<h3 style="margin:8px 0 0;color:#7a3b12">📅 Heute im Kalender</h3><div class="details" style="text-align:left">' + l.map(function (t) { return t.bild + ' <b>' + uhr(t.uhr) + ' Uhr</b> ' + t.text; }).join('<br>') + '</div>' : '';
  }
  // Hinweis unten auf dem Hof: kurz bevor ein Fest losgeht und wenn Lottes Tipp gerade beginnt
  function hinweis() {
    var tag = KALENDER.tag(), st = KALENDER.stunde(), F = FESTE.termin(tag), T = tippVon(tag);
    if (F && st >= F.uhr - 2 && st < F.uhr + 1.5) return F.bild + ' Heute ' + (st < F.uhr ? 'ab ' + uhr(F.uhr) + ' Uhr' : 'bis ' + uhr(F.bis) + ' Uhr') + ': ' + F.name + ' auf dem Marktplatz von Lindenau! Den Weg zeigt die Landkarte.';
    if (T && !tippGetan(tag) && st >= T.uhr && st < Math.min(T.bis, T.uhr + 1.5)) return T.bild + ' Lottes Tipp für heute: ' + T.text + ' (' + T.ort + ').';
    return null;
  }

  // Stellen, die heute auf die Landkarte gehören
  function pins() {
    return fuer(KALENDER.tag()).filter(function (t) { return t.karte && !t.fertig; }).map(function (t) { return { x: t.karte[0], z: t.karte[1], bild: t.pin, name: t.name, uhr: uhr(t.uhr) }; });
  }

  var WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  function zeile(t, jetzt) {
    var vorbei = jetzt !== null && (t.bis || t.uhr) < jetzt;
    return '<div class="eintrag' + (vorbei || t.fertig ? ' erledigt' : '') + '"><div class="bild">' + t.bild + '</div><div class="text"><b>' + uhr(t.uhr) + (t.bis ? '–' + uhr(t.bis) : '') + ' Uhr</b> ' + t.text +
      (t.ort ? '<br><small>📍 ' + t.ort + (t.karte ? ' (auf der Landkarte)' : '') + '</small>' : '') + '</div></div>';
  }
  function html() {
    var heute = KALENDER.tag(), jetzt = KALENDER.stunde(), aus = '';
    for (var i = 0; i < TAGE_ZEIGEN; i++) {
      var tag = heute + i, liste = fuer(tag);
      var kopf = i === 0 ? 'Heute' : i === 1 ? 'Morgen' : WOCHENTAGE[(tag - 1) % 7];
      if (i > 1 && !liste.length) continue;
      aus += '<div class="klein" style="margin-top:10px;text-align:left">' + kopf + ' · Tag ' + tag + (i === 0 ? ' · jetzt ' + uhr(jetzt) + ' Uhr' : '') + '</div>';
      aus += liste.length ? '<div class="liste">' + liste.map(function (t) { return zeile(t, i === 0 ? jetzt : null); }).join('') + '</div>' : '<div class="details" style="margin:4px 0">Ein ruhiger Tag auf dem Hof.</div>';
    }
    var tb = FERIEN.tageBis();
    return '<div class="klein">' + KALENDER.text() + ' · ' + KALENDER.jahreszeit() + '</div><h2>📅 Kalender</h2>' + aus +
      (tb ? '<div class="details">🚌 Die nächsten Ferienkinder kommen in ' + tb + (tb === 1 ? ' Tag' : ' Tagen') + '.</div>' : '') +
      '<div class="details"><small>Jeden Tag: ' + ALLTAG.map(function (a) { return a[1] + ' ' + a[0] + ' Uhr ' + a[2]; }).join(' · ') + '</small></div>';
  }
  // opt.karte(html, knoepfe) zeigt die Karte (sonst KERN.zeigeKarte), opt.fertig wird nach „Alles klar“ gerufen
  function zeige(opt) {
    opt = opt || {};
    var knoepfe = [{ text: 'Alles klar', aktion: function () { KERN.schliesseKarte(); if (opt.fertig) opt.fertig(); } }];
    if (opt.karte) opt.karte(html(), knoepfe); else KERN.zeigeKarte('mitte', html(), knoepfe);
  }
  return { fuer: fuer, kurz: kurz, hinweis: hinweis, erlebt: erlebt, tippVon: tippVon, TIPPS: TIPPS, pins: pins, zeige: zeige, html: html, uhr: uhr, SUEDTOR: SUEDTOR };
})();
