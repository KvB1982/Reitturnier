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
// ============================================================
var TERMINE = (function () {
  var TAGE_ZEIGEN = 7;                       // so viele Tage zeigt der Kalender (heute mitgezählt)
  var SUEDTOR = [0, -128];                   // das Tor im Süden des Hofs, in Metern des Ausritt-Landes
  var ALLTAG = [                             // was jeden Tag gleich ist
    [7, '☀️', 'Aufstehen, die Hofkinder kommen'],
    [19, '🚲', 'Die Hofkinder fahren heim'],
    [22, '🌙', 'Schlafenszeit']];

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
    if (z.phase === 'geboren' && tag === heute + 1) liste.push({ uhr: 8, bis: 21, bild: '🍰', text: 'Hoffest für das Fohlen (wenn es einen Namen hat)', ort: 'Hof, bei den Bänken' });
    return liste.sort(function (a, b) { return a.uhr - b.uhr; });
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
      aus += liste.length ? '<div class="liste">' + liste.map(function (t) { return zeile(t, i === 0 ? jetzt : null); }).join('') + '</div>' : '<div class="details" style="margin:4px 0">Nichts Besonderes geplant.</div>';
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
  return { fuer: fuer, pins: pins, zeige: zeige, html: html, uhr: uhr, SUEDTOR: SUEDTOR };
})();
