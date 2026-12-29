// ============================================================
//  Termine und Kalender (seit 01.12.2026; seit 29.12.2026 plant ihr selbst)
//  Kristian: „Im Kalender soll nur das stehen, wofür man sich entschieden hat.“
//  Es gibt deshalb zwei Sorten von Terminen:
//    fest      Das passiert von selbst: der Bus der Ferienkinder, die Tierärztin, die Geburt … (Funktion festes)
//    gewählt   Das nehmt ihr euch vor: Reitstunde, Fest, Kekse backen, Insel … (Liste DINGE)
//  Morgens sucht ihr euch aus, was ihr unternehmt (js/kalenderseiten.js zeigt die Karten dazu).
//
//  TERMINE.fuer(tag)      = was im Kalender steht: Festes und Gewähltes, nach Uhrzeit
//  TERMINE.angebote(tag)  = was man sich an dem Tag vornehmen kann
//  TERMINE.waehle(id, tag, um) / .streiche(id, tag) = in den Kalender schreiben und wieder ausstreichen
//  TERMINE.erlebt('markt') = das Spiel meldet: Das hat die Spielerin gerade gemacht (hakt den Termin ab)
//  TERMINE.pins()         = Stellen von heute für Landkarte und Radar im Ausritt
//
//  EINE NEUE UNTERNEHMUNG anmelden (geht aus jeder Datei, auch nach dieser):
//    TERMINE.neu({ id: 'kanu', bild: '🛶', name: 'Kanu fahren', text: '…', ort: 'Lindensee', karte: [x, z] im Land oder hof: [x, z] auf dem Hof,
//      uhr: 9, bis: 19, um: 13 (guter Vorschlag), weg: 'So kommt man hin', start: 'So geht es los' });
//  und dort, wo man es im Spiel tut: TERMINE.erlebt('kanu').
//  Findet es nur an manchen Tagen statt: geht: function (tag) { return null oder { uhr, bis, text, fertig … } }.
// ============================================================
var TERMINE = (function () {
  var SUEDTOR = [0, -128];                   // das Tor im Süden des Hofs, in Metern des Ausritt-Landes
  var SCHRITT = 0.5;                         // Uhrzeiten stellt man in halben Stunden
  var WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  var d = STAND.daten;

  // Lottes Tipp des Tages, nach Wochentag (1 = Montag). Wer ihn macht, bekommt ein kleines Dankeschön.
  // Mittwochs ist Fest in Lindenau, sonntags Lottes Turnier. Ein neuer Tipp = eine Zeile hier (id aus DINGE).
  var TIPPS = {
    1: { id: 'markt', text: 'Heute ist Markttag: Bring etwas Leckeres mit' },
    2: { id: 'kekse', text: 'Mama backt heute Kekse und freut sich über Hilfe' },
    4: { id: 'gestuet', text: 'Helfertag: Frau Hollmann hat Aufgaben für dich' },
    5: { id: 'eis', text: 'Eis-Freitag: Lotte sitzt heute in der Eisdiele' },
    6: { id: 'insel', text: 'Bestes Wetter für einen Ausflug zur Insel' }
  };
  var TIPP_LOHN = 3;

  // ---------- Was man unternehmen kann ----------
  // heute: true = das gibt es nur an manchen Tagen (steht beim Planen oben unter „Nur heute“)
  // frei: true  = die Uhrzeit sucht man sich selbst aus
  var DINGE = [
    { id: 'ausritt', bild: '🌳', name: 'Ausreiten', text: 'Mit dem Pferd ins Land reiten', frei: true, uhr: 8, bis: 20, um: 14, ort: 'Tor im Süden', hof: [0, 43.5],
      weg: 'Das Südtor ist ganz unten auf dem Hof. Du kannst auch durch die anderen Tore im Zaun hinausreiten.', start: 'Hol ein Pferd aus der Box, steig auf und reite durch das Tor. Draußen darfst du traben und galoppieren. Nach einem kurzen Stück ist der Ausritt abgehakt.' },
    { id: 'training', bild: '🏆', name: 'Selbst trainieren', text: 'Springen, Dressur oder etwas anderes üben', frei: true, uhr: 8, bis: 20, um: 11, ort: 'Trainingsplatz', hof: [-20.5, 20.5],
      weg: 'Der Trainingsplatz liegt auf dem Hof, links unterhalb vom Stall.', start: 'Führe dein Pferd am Strick zum Tor und such dir Springen oder Dressur aus. Turnierplatz, Rennbahn, Gelände und Longierzirkel zählen auch.' },
    { id: 'schule', bild: '🐴', name: 'Reitstunde geben', heute: true, ort: 'Trainingsplatz', hof: [-25.6, 10.6], um: 10,
      weg: 'Der Trainingsplatz liegt auf dem Hof, links unterhalb vom Stall.', start: 'Stell dich vor das Schild am Trainingsplatz und drücke „🐴 Reitstunde: Ferienkinder zusammenrufen“.',
      geht: function (tag) { return REITSCHULE.termin(tag); } },
    { id: 'turnier', bild: '🏇', name: 'Lottes Turnier', heute: true, ort: 'Turnierplatz', hof: [20.5, 20.5],
      weg: 'Der Turnierplatz liegt auf dem Hof, rechts unterhalb vom Hofplatz.', start: 'Lotte wartet ab 13:15 Uhr am Turnierplatz. Wünsch ihr Glück und drücke dann „🏟️ Auf die Tribüne“.',
      geht: function (tag) { return LOTTETURNIER.termin(tag); } },
    { id: 'fest', bild: '🎉', name: 'Fest in Lindenau', heute: true, um: 15,
      weg: 'Reite, radle oder lauf über die Zufahrt zur Landstraße und dann nach Lindenau zum Marktplatz.', start: 'Geh auf den Marktplatz: Dort kannst du tanzen, Dosen werfen und naschen. Die Knöpfe kommen, sobald du davorstehst.',
      geht: function (tag) { return FESTE.termin(tag); } },
    { id: 'nacht', bild: '🏮', name: 'Nachtwanderung', heute: true, ort: 'Tor im Süden', hof: [0, 43.5],
      weg: 'Das Südtor ist ganz unten auf dem Hof. Bring dein Pferd vorher in die Box.', start: 'Geh zu Fuß durch das Südtor. Lotte und die Ferienkinder warten dort mit Laternen. Unterwegs gibt es ein Lagerfeuer mit Stockbrot.',
      geht: function (tag) {
        var n = NACHT.termin(tag); if (!n) return null;
        if (n.schon) return tag === KALENDER.tag() ? { uhr: 20.5, bis: 21.5, text: 'Nachtwanderung', fertig: true } : null;
        return { uhr: n.treff, bis: n.bis, text: 'Nachtwanderung mit Lagerfeuer und Stockbrot', karte: SUEDTOR, pin: '🏮' };
      },
      weg_: function (tag) { if (tag === KALENDER.tag()) NACHT.absage(); } },
    { id: 'party', bild: '🛏️', name: 'Übernachten bei Lotte', ort: 'Bauernhaus, oben in Lottes Zimmer', hof: [43.2, -16.4], text: 'Übernachtungsparty bei Lotte',
      weg: 'Das Bauernhaus steht oben rechts auf dem Hof.', start: 'Geh im Bauernhaus die Treppe hinauf in Lottes Zimmer und drücke „🛏️ Bei Lotte übernachten“.',
      geht: function () { return { uhr: 19.5, bis: 23.3 }; } },
    { id: 'markt', bild: '🧺', name: 'Auf den Markt gehen', text: 'Einkaufen auf dem Markt', frei: true, uhr: 8, bis: 18, um: 10, ort: 'Marktplatz von Lindenau', karte: [150, -296],
      weg: 'Über die Zufahrt zur Landstraße und dann nach Lindenau. Mit dem Rad oder dem Pferd geht es schneller.', start: 'Stell dich vor einen Marktstand und drücke den Knopf. Dort kannst du etwas kaufen.' },
    { id: 'kekse', bild: '🍪', name: 'Kekse backen', text: 'Mit Lottes Mama Kekse backen', frei: true, uhr: 14.7, bis: 17, um: 15, ort: 'Küche im Bauernhaus', hof: [43.2, -16.4],
      weg: 'Das Bauernhaus steht oben rechts auf dem Hof.', start: 'Geh in die Küche an den Tisch und drücke den Knopf mit den Keksen.',
      geht: function (tag) { return { fertig: d.gebacken === tag }; } },
    { id: 'gestuet', bild: '🐎', name: 'Im Gestüt helfen', text: 'Im Gestüt Sonnenwiese helfen', frei: true, uhr: 9, bis: 17, um: 10, ort: 'Gestüt Sonnenwiese', karte: [760, 236],
      weg: 'Steig an der Zufahrt in den Geländewagen, reite oder nimm das Rad.', start: 'Sprich mit Frau Hollmann. Sie sagt dir, was heute zu tun ist.' },
    { id: 'eis', bild: '🍦', name: 'Eis essen', text: 'Ein Eis in der Eisdiele Schleck', frei: true, uhr: 11, bis: 18, um: 14, ort: 'Eisdiele in der Altstadt Lindenau',
      weg: 'Über die Zufahrt zur Landstraße und nach Lindenau. Die Eisdiele hat eine Tür, durch die du hineingehen kannst.', start: 'Geh in die Eisdiele am Marktplatz und such dir deine Sorten aus.',
      geht: function () { return { karte: ALTSTADT.welt(-18.5, -8.6) }; } },
    { id: 'insel', bild: '⛴️', name: 'Zur Insel der Wildpferde', text: 'Ausflug zur Insel der Wildpferde', frei: true, uhr: 8, bis: 19, um: 10, ort: 'Fährhafen an der Silberach', karte: [-407, 246],
      weg: 'Der Hafen liegt links unten vom Hof am Fluss. Geh durch das Südtor und halte dich links.', start: 'Sprich am Kai mit Fährmann Hinnerk. Die Überfahrt kostet 5 Münzen.' },
    { id: 'kanu', bild: '🛶', name: 'Kanu fahren', text: 'Kanu fahren auf dem Lindensee', frei: true, uhr: 8, bis: 19, um: 13, ort: 'Zeltplatz am Lindensee', karte: [505, -115],
      weg: 'Durch das Südtor, an der Windmühle vorbei und auf dem Forstweg durch den Wald zum Lindensee.', start: 'Das Kanu liegt am Ufer beim Zeltplatz. Geh zu Fuß hin und drücke „🛶 Ins Kanu steigen“.' },
    { id: 'zelt', bild: '⛺', name: 'Im Zelt übernachten', text: 'Im Zelt am Lindensee übernachten', uhr: 18, bis: 22, um: 18, ort: 'Zeltplatz am Lindensee', karte: [522, -110],
      weg: 'Durch das Südtor, an der Windmühle vorbei und auf dem Forstweg durch den Wald zum Zeltplatz.', start: 'Zünde das Lagerfeuer an und geh dann zu einem Zelt. Dort kannst du übernachten.' },
    { id: 'huette', bild: '🛖', name: 'In der Waldhütte übernachten', text: 'Im warmen Bett mitten im Wald schlafen', uhr: 18, bis: 22, um: 18, ort: 'Waldhütte', karte: [88, 12],
      weg: 'Durch das Südtor hinaus und dann nach rechts unten in den Wald.', start: 'Geh zu Fuß durch die offene Tür. Am Bett drückst du „🛏️ In der Hütte übernachten“. Dein Pferd wartet draußen.' }
  ];
  // Schlafen kann man nur an einem Ort: Wer sich eine dieser Nächte vornimmt, streicht damit die anderen.
  var NAECHTE = ['nacht', 'party', 'zelt', 'huette', 'heuhotel'];
  function andereNaechte(id, tag) { if (NAECHTE.indexOf(id) >= 0) NAECHTE.forEach(function (n) { if (n !== id) streiche(n, tag); }); }
  function neu(U) { var alt = def(U.id); if (alt) DINGE[DINGE.indexOf(alt)] = U; else DINGE.push(U); }
  function def(id) { for (var i = 0; i < DINGE.length; i++) if (DINGE[i].id === id) return DINGE[i]; return null; }

  // ---------- Der Plan im Spielstand ----------
  // d.plan = { tage: { '12': [{ id, um, fertig }] }, entschieden: 12 (für diesen Tag schon ausgesucht), getan: [ids von heute], gestern: { … } }
  function plan() {
    var p = d.plan; if (!p || !p.tage) p = d.plan = { tage: {}, entschieden: 0, getan: [], gestern: null };
    return p;
  }
  function tagPlan(tag) { return plan().tage[tag] || []; }
  function eintrag(id, tag) { return tagPlan(tag).filter(function (e) { return e.id === id; })[0] || null; }

  // Aus einer Unternehmung wird ein Termin an einem bestimmten Tag (null = geht an dem Tag nicht)
  function termin(U, tag, e) {
    var g = U.geht ? U.geht(tag) : {}, T = tippVon(tag); if (!g) return null;
    var t = { id: U.id, bild: g.bild || U.bild, name: g.name || U.name, text: g.text || U.text || U.name, ort: g.ort || U.ort || '', karte: g.karte || U.karte || null, hof: g.hof || U.hof || null,
      uhr: g.uhr !== undefined ? g.uhr : U.uhr, bis: g.bis !== undefined ? g.bis : U.bis, weg: U.weg, start: U.start, frei: !!U.frei, heute: !!U.heute, def: U, fertig: !!g.fertig, gewaehlt: !!e, tag: tag };
    t.ab = t.uhr;                                                    // ab wann es überhaupt geht
    if (T && T.id === U.id) { t.tipp = T.text; t.heute = true; }
    if (U.id === 'party' && (tag - 1) % 7 === 5) { t.tipp = 'Samstag! Lotte lädt dich ein'; t.heute = true; }
    if (e) { if (U.frei) t.uhr = Math.max(t.ab, e.um || t.uhr); if (e.fertig) t.fertig = true; }
    t.pin = g.pin || t.bild;
    return t;
  }
  function angebote(tag) {
    var heute = tag === KALENDER.tag(), h = d.stunde;
    return DINGE.map(function (U) { return termin(U, tag, eintrag(U.id, tag)); }).filter(function (t) { return t && (t.gewaehlt || !heute || (!t.fertig && t.bis > h + 0.25)); });
  }
  function geplant(tag) { return tagPlan(tag).map(function (e) { var U = def(e.id); return U && termin(U, tag, e); }).filter(Boolean); }
  function rund(h) { return Math.ceil(h / SCHRITT - 0.001) * SCHRITT; }

  // Eine gute Uhrzeit: der Vorschlag, aber nicht in der Vergangenheit und nicht dicht neben etwas anderem
  function gut(U, tag) {
    var t = termin(U, tag), von = Math.max(t.ab, U.um || t.ab), andere = fuer(tag).filter(function (x) { return x.id !== U.id; });
    if (tag === KALENDER.tag()) von = Math.max(von, rund(d.stunde));
    function frei(h) { return !andere.some(function (x) { return Math.abs(x.uhr - h) < 1; }); }
    for (var h = von; h <= t.bis - 0.5; h += SCHRITT) if (frei(h)) return h;
    for (h = Math.max(rund(t.ab), tag === KALENDER.tag() ? rund(d.stunde) : 0); h < von; h += SCHRITT) if (frei(h)) return h;
    return Math.min(von, t.bis - 0.25);
  }
  function waehle(id, tag, um) {
    var U = def(id), t = U && termin(U, tag); if (!t) return false;
    andereNaechte(id, tag);
    if (U.waehle) U.waehle(tag);
    var e = eintrag(id, tag), p = plan();
    if (!e) { e = { id: id }; (p.tage[tag] = p.tage[tag] || []).push(e); }
    if (U.frei) e.um = um !== undefined ? Math.max(t.ab, Math.min(t.bis - 0.25, um)) : e.um || gut(U, tag);
    abgleich(); STAND.speichere();
    return true;
  }
  function streiche(id, tag) {
    var p = plan(), e = eintrag(id, tag), U = def(id); if (!e) return false;
    p.tage[tag] = p.tage[tag].filter(function (x) { return x !== e; });
    if (U && U.weg_) U.weg_(tag);
    STAND.speichere();
    return true;
  }
  // „Das machen wir lieber morgen“
  function verschiebe(id, tag) { var e = eintrag(id, tag); if (!e || !kannMorgen(id, tag)) return false; var um = e.um; streiche(id, tag); return waehle(id, tag + 1, um); }
  function kannMorgen(id, tag) { var U = def(id); return !!(U && termin(U, tag + 1) && !eintrag(id, tag + 1)); }

  // Plan und Spiel passen zusammen: Wer die Nachtwanderung einträgt, hat zugesagt – und wer Lotte im Gespräch zusagt, hat sie im Kalender.
  function abgleich() {
    var tag = KALENDER.tag(), N = NACHT.stand(), e = eintrag('nacht', tag), n = NACHT.termin(tag);
    if (!n || n.schon) return;
    if (e && N.bereit !== tag) NACHT.zusage();
    else if (!e && N.bereit === tag) { andereNaechte('nacht', tag); (plan().tage[tag] = tagPlan(tag)).push({ id: 'nacht' }); STAND.speichere(); }
  }

  // ---------- Das Spiel meldet, was man gerade gemacht hat ----------
  function tippVon(tag) { return FESTE.termin(tag) ? null : TIPPS[(tag - 1) % 7 + 1] || null; }
  function tippGetan(tag) { var t = d.tipp; return !!t && t.tag === tag; }
  function erlebt(id) {
    var tag = KALENDER.tag(), T = tippVon(tag), e = eintrag(id, tag), p = plan(), neuGetan = p.getan.indexOf(id) < 0;
    if (neuGetan) p.getan.push(id);
    if (e && !e.fertig) { e.fertig = true; if (!T || T.id !== id) setTimeout(function () { KERN.meldung('✅ Im Kalender abgehakt: ' + def(id).name, 'perfekt'); }, 2200); }
    if (e || neuGetan) STAND.speichere();
    if (!T || T.id !== id || tippGetan(tag)) return false;
    d.tipp = { tag: tag }; d.muenzen += TIPP_LOHN; PERSONEN.freund('lotte', 1); STAND.speichere();
    setTimeout(function () { KERN.klang('perfekt'); KERN.meldung('⭐ Lottes Tipp des Tages geschafft! +' + TIPP_LOHN + ' 🪙' + (e ? ' ✅ Im Kalender abgehakt.' : ''), 'perfekt'); }, 2200);
    return true;
  }
  // Von Hand abhaken: „Fertig, weiter geht’s“
  function hakeAb(id) { var e = eintrag(id, KALENDER.tag()); if (e) { e.fertig = true; STAND.speichere(); } }

  function uhr(h) { var m = Math.round((h % 1) * 60); if (m === 60) { h = Math.floor(h) + 1; m = 0; } return Math.floor(h) + ':' + (m < 10 ? '0' : '') + m; }

  // ---------- Das passiert von selbst ----------
  function festes(tag) {
    var liste = [], heute = KALENDER.tag();
    function dazu(t) { t.muss = true; t.tag = tag; t.ab = t.uhr; t.name = t.kurz || t.text; liste.push(t); }
    var bt = FERIEN.besuchsTag(tag), ZUFAHRT = [21.3, -14];
    if (bt === 1) dazu({ id: 'bus', uhr: 8.9, bis: 9.6, bild: '🚌', kurz: 'Ferienkinder kommen an', text: 'Die Ferienkinder kommen mit dem Bus', ort: 'Zufahrt', hof: ZUFAHRT, weg: 'Die Zufahrt ist oben am Hof, wo die Landstraße vorbeiführt.', start: 'Warte an der Zufahrt. Danach kannst du den Kindern am Gästehaus ihr Zimmer zeigen. Hast du keine Zeit, macht Lotte das.' });
    if (bt === 3) dazu({ id: 'bus', uhr: 15.6, bis: 16.5, bild: '🚌', kurz: 'Ferienkinder fahren heim', text: 'Die Ferienkinder fahren wieder heim', ort: 'Zufahrt', hof: ZUFAHRT, weg: 'Die Zufahrt ist oben am Hof, wo die Landstraße vorbeiführt.', start: 'Geh zur Zufahrt und sag Tschüss. Du musst nichts drücken.' });
    var v = KRANKENWAGEN.termin(tag); if (v) { v.id = 'verband'; v.kurz = 'Verband anmalen'; v.start = 'Geh zu dem Kind mit dem Verband und drücke den Knopf.'; dazu(v); }
    var ig = INSELGAESTE.termin(tag); if (ig) { ig.id = 'pony'; ig.kurz = 'Das verirrte Fohlen'; ig.bis = ig.bis || 20; if (!ig.karte) ig.hof = [32, 7.5]; ig.start = 'Geh zu dem kleinen Fohlen. Die Knöpfe kommen, sobald du davorstehst.'; dazu(ig); }
    // Fohlen
    var z = ZUCHT.zustand(), STALL = [0, -3];
    if (z.phase === 'traechtig' && z.geburtsTag) {
      var gedeckt = z.geburtsTag - ZUCHT.TRAG_TAGE;
      if (tag === gedeckt + ZUCHT.KONTROLLE[0] || tag === gedeckt + ZUCHT.KONTROLLE[1]) dazu({ id: 'arzt', uhr: 8, bis: 18, bild: '🩺', kurz: 'Tierärztin für die Stute', text: 'Die Tierärztin kann nach der Stute schauen', ort: 'Tierärztin am Hofplatz', hof: [26, 6.5], start: 'Sprich mit der Tierärztin und lass sie nach der Stute schauen.' });
      if (tag === gedeckt + ZUCHT.STROH_AB) dazu({ id: 'stroh', uhr: 8, bis: 18, bild: '🌾', kurz: 'Box mit Stroh einstreuen', text: 'Abfohlbox dick mit Stroh einstreuen', ort: 'Stall, Box der Stute', hof: STALL, start: 'Geh zur Box der Stute und drücke „🌾 Die Box dick mit Stroh einstreuen“.' });
      if (tag === z.geburtsTag) dazu({ id: 'geburt', uhr: ZUCHT.GEBURT_UHR, bis: 24, bild: '🍼', kurz: 'Das Fohlen kommt', text: 'Heute Nacht kommt das Fohlen!', ort: 'Stall, Box der Stute', hof: STALL, start: 'Geh ab 20 Uhr leise vor die Box der Stute und drücke „🤫 Leise vor der Box warten“.' });
    }
    if (z.phase === 'fest' && tag === heute) dazu({ id: 'hoffest', uhr: 8, bis: 21, bild: '🍰', kurz: 'Hoffest für das Fohlen', text: 'Hoffest für das Fohlen', ort: 'Hof, beim Pavillon', hof: [14, 14.6], start: 'Geh zum Pavillon. Für das Gruppenfoto bringst du die Stute am Strick mit.' });
    if (z.phase === 'geboren' && tag === heute) dazu({ id: 'name', uhr: 8, bis: 21, bild: '🍼', text: 'Das Fohlen wartet auf seinen Namen', ort: 'Stall, Box der Stute', hof: STALL, leise: true, start: 'Geh zur Box der Stute und gib dem Fohlen einen Namen.' });
    if (z.phase === 'geboren' && tag === heute + 1) dazu({ id: 'hoffest', uhr: 8, bis: 21, bild: '🍰', kurz: 'Hoffest für das Fohlen', text: 'Hoffest für das Fohlen (wenn es einen Namen hat)', ort: 'Hof, beim Pavillon' });
    return liste;
  }
  function nachUhr(l) { return l.sort(function (a, b) { return a.uhr - b.uhr; }); }
  function fuer(tag) { return nachUhr(festes(tag).concat(geplant(tag))); }

  // ---------- Essen: Alltag, aber mit Anfang und Ende ----------
  function essen(tag) {
    var g = d.gegessen || {}, H = HAEUSER, drin = tag === KALENDER.tag() && H.essOrt() === 'kueche';
    function m(id, zeit, bild, name, von, bis) {
      return { id: id, essen: zeit, uhr: von, ab: von, bis: bis, bild: bild, name: name, text: name + ' mit Lotte und ihrer Familie', ort: drin ? 'Küche im Bauernhaus' : 'Hoftisch vor dem Bauernhaus', hof: drin ? [43.2, -16.4] : [44, -8.6], tag: tag, fertig: g[zeit] === tag,
        weg: 'Der Tisch steht oben rechts auf dem Hof beim Bauernhaus.', start: 'Stell dich an den Tisch und drücke den Knopf zum Mitessen. Du musst nicht mitessen: Mit „Beenden“ geht der Tag gleich weiter.' };
    }
    return [m('fruehstueck', 'frueh', '🥐', 'Frühstück', H.FRUEHSTUECK, H.FRUEH_ENDE), m('abendbrot', 'abend', '🍲', 'Abendbrot', H.ABENDBROT, H.ABEND_ENDE)];
  }
  // „Das Essen ist zu Ende“: Die Uhr springt ans Ende der Mahlzeit, alle stehen auf und der Tag geht weiter.
  function essenEnde() {
    var zeit = HAEUSER.essenszeit(); if (!zeit) return false;
    d.gegessen = d.gegessen || {}; d.gegessen[zeit] = KALENDER.tag();
    d.stunde = zeit === 'abend' ? HAEUSER.ABEND_ENDE : HAEUSER.FRUEH_ENDE;
    STAND.speichere();
    return true;
  }

  // ---------- Was ist jetzt dran, was kommt als Nächstes? ----------
  function stand() {
    var tag = KALENDER.tag(), h = d.stunde, l = nachUhr(fuer(tag).concat(essen(tag))).filter(function (t) { return !t.fertig; });
    var jetzt = l.filter(function (t) { return !t.leise && t.uhr <= h + 0.001 && t.bis > h; }), kommt = l.filter(function (t) { return t.uhr > h + 0.001; });
    return { jetzt: jetzt.length ? jetzt[jetzt.length - 1] : null, naechste: kommt[0] || null };
  }

  // Hinweis unten auf dem Hof: wenn etwas aus dem Kalender gleich losgeht oder gerade begonnen hat
  function hinweis() {
    var h = d.stunde, l = fuer(KALENDER.tag()).filter(function (t) { return !t.fertig && !t.leise && h >= t.uhr - 0.5 && h < Math.min(t.bis, t.uhr + 1); }), t = l[l.length - 1];
    if (!t) return null;
    return t.bild + ' ' + (h < t.uhr ? 'Um ' + uhr(t.uhr) + ' Uhr' : 'Jetzt') + ': ' + t.name + ' (📍 ' + t.ort + '). ' + (t.start || '');
  }
  // Stellen, die heute auf die Landkarte gehören
  function pins() {
    return fuer(KALENDER.tag()).filter(function (t) { return t.karte && !t.fertig; }).map(function (t) { return { x: t.karte[0], z: t.karte[1], bild: t.pin || t.bild, name: t.name, uhr: uhr(t.uhr) }; });
  }

  // Ist etwas gewählt? (Damit das Spiel nicht an Dinge erinnert, für die man sich nicht entschieden hat)
  function dabei(id) { return !!eintrag(id, KALENDER.tag()); }
  function entschieden() { return plan().entschieden === KALENDER.tag(); }
  function entscheide() { plan().entschieden = KALENDER.tag(); STAND.speichere(); }

  // Über Nacht (js/hoftag.js, bevor der neue Tag beginnt): aufschreiben, was heute war, und alte Tage wegräumen
  function nacht() {
    var p = plan(), tag = KALENDER.tag(), g = geplant(tag);
    p.gestern = { tag: tag, geschafft: g.filter(function (t) { return t.fertig || p.getan.indexOf(t.id) >= 0; }).map(function (t) { return t.id; }), offen: g.filter(function (t) { return !t.fertig && p.getan.indexOf(t.id) < 0; }).map(function (t) { return t.id; }),
      dazu: p.getan.filter(function (id) { return !eintrag(id, tag) && def(id); }) };
    p.getan = [];
    Object.keys(p.tage).forEach(function (k) { if (+k <= tag) delete p.tage[k]; });
  }

  return { neu: neu, def: def, DINGE: DINGE, TIPPS: TIPPS, tippVon: tippVon, angebote: angebote, geplant: geplant, festes: festes, fuer: fuer, essen: essen, essenEnde: essenEnde, stand: stand,
    waehle: waehle, streiche: streiche, verschiebe: verschiebe, kannMorgen: kannMorgen, hakeAb: hakeAb, erlebt: erlebt, dabei: dabei, entschieden: entschieden, entscheide: entscheide, abgleich: abgleich, nacht: nacht, plan: plan,
    hinweis: hinweis, pins: pins, uhr: uhr, rund: rund, SUEDTOR: SUEDTOR, WOCHENTAGE: WOCHENTAGE,
    zeige: function (opt) { KALENDERSEITEN.zeige(opt); } };      // die Karten dazu malt js/kalenderseiten.js
})();
