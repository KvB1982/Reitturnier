// ============================================================
//  KALENDERSEITEN  -  alle Karten rund um den Kalender (seit 29.12.2026)
//  Kristian: „selbst entscheiden, an welchem Tag man was unternimmt, nur das steht im Kalender“, „wo steht man, was kommt als Nächstes und wann“.
//  js/termine.js rechnet, hier wird gemalt:
//    zeige()    der Kalender mit drei Reitern: Mein Plan · Ferienkinder · Was gerade läuft
//    planer()   „Was machst du heute?“ (morgens von selbst, sonst über „＋ Etwas vornehmen“)
//    detail()   ein Termin genau: wann, wo, wie kommt man hin, wie geht es los
//    chip()     der kleine Streifen oben links: „Jetzt: …“ oder „Als Nächstes: …“
//  Etwas dauert mehrere Tage und soll unter „Was gerade läuft“ stehen? KALENDERSEITEN.laufend(function () { return null oder { bild, name, schritte: [{ text, wann, stand: 'fertig' | 'jetzt' | 'kommt' }] }; });
// ============================================================
var KALENDERSEITEN = (function () {
  var d = STAND.daten, A = null, seite = '', TAGE_VOR = 7;          // A = die Welt, in der die Karte aufgeht: { karte(html, knoepfe), frei() }
  var T = TERMINE;
  function heute() { return KALENDER.tag(); }
  function sicher(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function tagName(tag) { var h = heute(); return tag === h ? 'Heute' : tag === h + 1 ? 'Morgen' : T.WOCHENTAGE[(tag - 1) % 7]; }

  // In welcher Welt sind wir? (Hof oder Ausritt)
  function welt() {
    var W = KERN.welt();
    if (W === WELTEN.hof && WELTEN.hof.modus() === 'frei') { var F = WELTEN.hof.fuerZeit; return { karte: function (h, k) { F.karte(h, k, true); }, frei: F.frei, hof: true }; }
    if (W === WELTEN.ausritt) return WELTEN.ausritt.fuerKalender();
    return null;
  }
  function auf() { if (KERN.el('karte').className.indexOf('offen') >= 0) return false; A = welt(); return !!A; }

  // Eine Seite malen. tun = { name: function (wert) } für alles mit data-tun="name:wert". Bleibt man auf derselben Seite, bleibt auch die Stelle beim Blättern.
  function male(name, html, knoepfe, tun) {
    var k = document.querySelector('#karte .karte'), oben = seite === name && k ? k.scrollTop : 0;
    seite = name;
    A.karte('<div class="kalender">' + html + '</div>', knoepfe);
    k = document.querySelector('#karte .karte'); if (k) k.scrollTop = oben;
    Array.prototype.forEach.call(document.querySelectorAll('#karteInhalt [data-tun]'), function (e) {
      e.addEventListener('click', function (ev) { ev.stopPropagation(); var w = e.getAttribute('data-tun').split(':'); KERN.klang('klick'); if (tun[w[0]]) tun[w[0]](w[1], w[2]); });
    });
  }
  function zu() { seite = ''; var a = A; a.frei(); }

  // ---------- Reiter 1: Mein Plan ----------
  function zeile(t) {
    return '<button type="button" class="eintrag termin' + (t.fertig ? ' erledigt' : '') + (t.essen ? ' alltag' : '') + '" data-tun="detail:' + t.tag + ':' + t.id + '"><span class="bild">' + t.bild + '</span><span class="text"><b>' + T.uhr(t.uhr) + '</b> ' + sicher(t.name) +
      '<small>📍 ' + sicher(t.ort) + '</small></span><span class="pfeil">' + (t.fertig ? '✅' : '›') + '</span></button>';
  }
  function finde(tag, id) { return T.fuer(tag).concat(T.essen(tag)).filter(function (t) { return t.id === id; })[0] || null; }
  function planHtml() {
    var h = heute(), s = '';
    for (var tag = h; tag < h + TAGE_VOR; tag++) {
      var l = T.fuer(tag); if (tag > h + 1 && !l.length) continue;
      if (tag === h) l = l.concat(T.essen(tag).filter(function (t) { return !t.fertig && t.bis > d.stunde; })).sort(function (a, b) { return a.uhr - b.uhr; });
      s += '<h3>' + tagName(tag) + (tag <= h + 1 ? ' <small>' + T.WOCHENTAGE[(tag - 1) % 7] + '</small>' : '') + '</h3><div class="liste">' + (l.map(zeile).join('') || '<div class="klein leer">Noch nichts vor.</div>') + '</div>' +
        (tag <= h + 1 ? '<button type="button" class="wahl plus" data-tun="planen:' + tag + '">＋ Etwas vornehmen</button>' : '');
    }
    return s + '<button type="button" class="wahl plus" data-tun="tage:1">📆 Einen anderen Tag planen</button>';
  }

  // ---------- Reiter 2: Die Ferienkinder ----------
  // Was ein Kind gerade tut, in einem kurzen Satz
  var SCHAUT = { weideTor: 'schaut den Pferden auf der Weide zu', trainTor: 'steht am Trainingsplatz', turnTor: 'steht am Turnierplatz', putzVor: 'schaut am Putzplatz zu', hofSO: 'spielt auf dem Hofplatz', ostHof: 'steht am Brunnen', g1: 'ist bei den Pferden im Stall', longeVor: 'schaut am Longierzirkel zu', hofOst: 'ist im Garten hinter dem Haus', gast: 'sitzt beim Gästehaus' };
  var ZIEL = { weideTor: 'zur Weide', trainTor: 'zum Trainingsplatz', turnTor: 'zum Turnierplatz', putzVor: 'zum Putzplatz', hofSO: 'zum Hofplatz', ostHof: 'zum Brunnen', g1: 'in den Stall', longeVor: 'zum Longierzirkel', hofOst: 'in den Garten', gast: 'zum Gästehaus' };
  var MACHT = { reiten: 'ist in der Reitstunde', ankunft: 'kommt gerade an', abreise: 'packt und wartet auf den Bus', wanderung: 'ist auf der Nachtwanderung', essen: 'sitzt am Tisch und isst', tor: 'wartet mit der Laterne am Südtor', nacht: 'ist im Gästehaus im Bett', regen: 'spielt im Gästehaus, weil es regnet' };
  function kindTut(G) {
    var l = FERIEN.lage();
    if (G.modus === 'klinik') return 'ist beim Arzt und kommt heute Abend zurück';
    if (l !== 'tag') return MACHT[l] || 'ist unterwegs';
    var o = G.ort && G.ort[0]; if (G.plan && G.plan.length) return ZIEL[o] ? 'läuft gerade ' + ZIEL[o] : 'ist auf dem Hof unterwegs';
    return SCHAUT[o] || 'ist auf dem Hof unterwegs';
  }
  // Der Tag der Ferienkinder von morgens bis abends
  function kinderTag(tag) {
    var bt = FERIEN.besuchsTag(tag), H = HAEUSER, l = [], s, n;
    if (!bt) return l;
    function dazu(ab, bild, text) { l.push({ ab: ab, bild: bild, text: text }); }
    if (bt === 1) { dazu(8.9, '🚌', 'Ankunft mit dem Bus, danach Zimmer im Gästehaus'); dazu(10, '🔎', 'Hof anschauen'); }
    else { dazu(H.FRUEHSTUECK, '🥐', 'Frühstück'); dazu(H.FRUEH_ENDE, '🔎', 'Bei den Pferden zuschauen und spielen'); }
    s = REITSCHULE.termin(tag); if (s && T.geplant(tag).some(function (t) { return t.id === 'schule'; })) dazu(s.uhr, '🐴', 'Reitstunde mit dir auf dem Trainingsplatz');
    else if (s && !s.fertig) dazu(s.uhr, '💭', 'Hätten Lust auf eine Reitstunde bei dir');
    if (bt === FERIEN.BLEIBEN) { dazu(15.3, '🧳', 'Koffer holen'); dazu(15.6, '🚌', 'Der Bus holt sie ab'); return l.sort(function (a, b) { return a.ab - b.ab; }); }
    dazu(H.ABENDBROT, '🍲', 'Abendbrot');
    if (T.geplant(tag).some(function (t) { return t.id === 'nacht'; })) { n = NACHT.termin(tag); dazu(H.ABEND_ENDE, '🏮', 'Warten am Südtor, um ' + T.uhr(n && n.treff || 20.5) + ' Uhr beginnt die Nachtwanderung'); }
    else { dazu(19.5, HEUHOTEL.kinderNacht(tag) ? '🌾' : '🛏️', HEUHOTEL.kinderNacht(tag) ? 'Schlafen im Heuhotel über dem großen Stall' : 'Ins Bett im Gästehaus'); dazu(19.75, '📖', 'Freuen sich über eine Gute-Nacht-Geschichte'); }
    return l.sort(function (a, b) { return a.ab - b.ab; });
  }
  function kinderHtml() {
    var tag = heute(), h = d.stunde, da = FERIEN.lage() !== 'fort', s = '', k, bt = FERIEN.besuchsTag(tag);
    for (k = tag; k < tag + 8 && FERIEN.besuchsTag(k) !== 1; k++);
    if (da) {
      s += '<h3>Gerade jetzt</h3><div class="liste">' + FERIEN.kinder().filter(Boolean).map(function (G) { return '<div class="eintrag"><span class="bild">🧒</span><span class="text"><b>' + sicher(G.wer.name) + '</b> ' + kindTut(G) + '</span></div>'; }).join('') + '</div>';
      s += '<p class="klein">' + (bt === FERIEN.BLEIBEN ? 'Heute um 15:36 Uhr fahren sie heim.' : 'Sie bleiben noch bis ' + (FERIEN.BLEIBEN - bt === 1 ? 'morgen' : T.WOCHENTAGE[(tag + FERIEN.BLEIBEN - bt - 1) % 7]) + ' um 15:36 Uhr.') + '</p>';
    } else if (bt === 1 && h < 9) s += '<p>🚌 Heute kurz vor 9 Uhr kommen neue Ferienkinder mit dem Bus!</p>';
    else s += '<p>Im Moment sind keine Ferienkinder da.</p><p class="klein">🚌 Die nächsten kommen ' + (k === tag + 1 ? 'morgen' : 'am ' + T.WOCHENTAGE[(k - 1) % 7] + ' (in ' + (k - tag) + ' Tagen)') + ' kurz vor 9 Uhr.</p>';
    [tag, tag + 1, tag + 2].forEach(function (t) {
      var l = kinderTag(t), n = -1; if (!l.length || (t === tag && !da && h > 9)) return;
      if (t === tag) l.forEach(function (e, i) { if (e.ab <= h) n = i; });
      s += '<h3>' + tagName(t) + '</h3><ul class="schritte">' + l.map(function (e, i) { var st = t !== tag ? 'kommt' : i < n ? 'fertig' : i === n ? 'jetzt' : 'kommt'; return '<li class="' + st + '"><b>' + T.uhr(e.ab) + '</b> ' + e.bild + ' ' + e.text + (st === 'jetzt' ? ' <em>jetzt</em>' : '') + '</li>'; }).join('') + '</ul>';
    });
    return s;
  }

  // ---------- Reiter 3: Was gerade läuft (dauert mehrere Tage) ----------
  var LAUFEND = [];
  function wannTag(tag, uhr) { var n = tag - heute(); return (n <= 0 ? 'heute' : n === 1 ? 'morgen' : 'in ' + n + ' Tagen (' + T.WOCHENTAGE[(tag - 1) % 7] + ')') + (uhr ? ', ' + uhr : ''); }
  // Aus einer Liste [Text, fertig?, wann] Schritte machen: Der erste nicht fertige ist gerade dran
  function schritte(l) { var j = false; return l.map(function (e) { var st = e[1] ? 'fertig' : j ? 'kommt' : 'jetzt'; if (!e[1]) j = true; return { text: e[0], wann: e[2] || '', stand: st }; }); }
  function pferdName(id) { var P = id && PFERDE.hol(id); return P && P.name || 'das Pferd'; }

  // Papa-Pferd zu Besuch
  LAUFEND.push(function () {
    var p = d.papa; if (!p || !p.da) return null;
    var P = (FAHRT.HENGSTE || []).filter(function (h) { return h.id === p.da; })[0], n = P ? P.name : 'Der Papa', h = heute();
    return { bild: '🐎', name: n + ' ist zu Besuch', schritte: schritte([
      [n + ' aus dem Pferdewagen führen', !p.wagen, 'er steht östlich der Zufahrt'],
      [n + ' auf die Papa-Koppel bringen', !p.wagen && p.koppel !== false, 'die Ecke der großen Weide, mit Schild'],
      ['Am Zaun beschnuppern: Mama und Fohlen auf die Weide lassen', !!p.nahe, 'sobald beide auf der Weide sind'],
      ['Das Koppeltor offen lassen, damit alle zusammen laufen', !!p.offen, h > p.seit ? 'jetzt möglich' : 'ab morgen'],
      ['Ein Familienfoto machen', !!p.foto, 'wann du magst, solange er da ist'],
      ['Abschied: ' + n + ' geht zurück ins Gestüt', false, wannTag(p.bis, '9 bis 20 Uhr')]]) };
  });
  // Stute bekommt ein Fohlen
  LAUFEND.push(function () {
    var z = ZUCHT.zustand(), h = heute(), S = pferdName(z.stute), g;
    if (z.phase === 'bereit') return { bild: '🍼', name: S + ' soll ein Fohlen bekommen', schritte: schritte([['Die Tierärztin hat Ja gesagt', true], ['Mit ' + S + ' im Pferdewagen zum Gestüt fahren', false, '8 bis 17 Uhr'], ['Bei Frau Hollmann einen Papa aussuchen', false]]) };
    if (z.phase === 'traechtig') {
      g = z.geburtsTag - ZUCHT.TRAG_TAGE;
      var K = ZUCHT.KONTROLLE, q = function (t) { return h > t; };
      return { bild: '🍼', name: S + ' bekommt ein Fohlen (Tag ' + (h - g) + ' von ' + ZUCHT.TRAG_TAGE + ')', schritte: schritte([['Erste Kontrolle bei der Tierärztin', q(g + K[0]), wannTag(g + K[0])], ['Zweite Kontrolle bei der Tierärztin', q(g + K[1]), wannTag(g + K[1])], ['Die Box dick mit Stroh einstreuen', q(g + ZUCHT.STROH_AB), wannTag(g + ZUCHT.STROH_AB)], ['Das Fohlen kommt zur Welt', false, wannTag(z.geburtsTag, 'ab 20 Uhr')], ['Einen Namen geben und Hoffest feiern', false, 'danach']]) };
    }
    if (z.phase === 'geboren' || z.phase === 'fest') return { bild: '🍼', name: 'Das neue Fohlen', schritte: schritte([['Das Fohlen ist da', true], ['Ihm an der Box einen Namen geben', z.phase === 'fest', 'jetzt'], ['Hoffest beim Pavillon: Kuchen und Gruppenfoto mit der Stute', false, z.phase === 'fest' ? '8 bis 21 Uhr' : 'am Tag nach dem Namen']]) };
    return null;
  });
  // Das verirrte Inselfohlen und der Sommer auf der Insel
  LAUFEND.push(function () {
    var p = d.insel && d.insel.pony; if (!p || !p.phase || p.phase === 'frei') return null;
    var n = p.name || 'Das Inselfohlen', o = ['hafen', 'hof', 'gesund'].indexOf(p.phase), t = typeof p.tage === 'number' ? p.tage : (p.tage || []).length || 0;
    return { bild: '🐴', name: n, schritte: schritte([['Das verirrte Fohlen am Fährhafen abholen', o > 0, 'zwischen 8 und 20 Uhr'], ['Auf dem Hof gesund pflegen: Verband, Flasche, streicheln' + (o === 1 ? ' (' + t + ' von 3 Tagen)' : ''), o > 1, 'jeden Tag einmal'], ['Mit der Fähre zurück zur Herde bringen', false, 'wenn es gesund ist']]) };
  });
  LAUFEND.push(function () {
    var s = d.insel && d.insel.sommer; if (!s) return null;
    return { bild: '🏝️', name: pferdName(s.stute) + ' und das Fohlen sind auf der Insel', schritte: schritte([['Sie laufen frei an der Lagune', false, 'seit ' + (heute() - s.seit) + ' Tagen'], ['Besuchen: mit der Fähre hinüberfahren', false, '6 bis 20 Uhr'], ['Heimholen: bei Hinnerk am Hafen oder an der leeren Box', false, 'wann du magst']]) };
  });
  // Stallbau und neues Zuhause
  LAUFEND.push(function () {
    var b = d.stallbau; if (!b || b.fluegel !== 'bau') return null;
    var n = heute() - b.ab;
    return { bild: '🔨', name: 'Der Stall bekommt einen neuen Flügel', schritte: schritte([['Die Baustelle ist eingerichtet', true], ['Wände bauen, beim Hämmern helfen', n >= 2, 'einmal am Tag'], ['Richtfest feiern hinter dem Stall', !!b.richtfest, wannTag(b.ab + 2)], ['Box einstreuen, Namensschild anbringen, einziehen', false, 'nach dem Richtfest']]) };
  });
  LAUFEND.push(function () {
    var z = d.zuhause || {}, id = Object.keys(z).filter(function (k) { return z[k] && z[k].wahl === 'fort'; })[0]; if (!id) return null;
    return { bild: '💌', name: pferdName(id) + ' zieht um', schritte: schritte([['Eine Familie ausgesucht', true], ['An der Zufahrt zum Anhänger bringen und verabschieden', false, 'ab dem nächsten Tag um 9 Uhr'], ['Post von der neuen Familie', false, 'alle paar Tage im Briefkasten']]) };
  });
  // Verletztes Ferienkind
  LAUFEND.push(function () {
    var v = d.verletzt; if (!v || v.tag !== heute() || v.striche) return null;
    var K = FERIEN.GAESTE.filter(function (b) { return b.id === v.id; })[0]; if (!K) return null;
    return { bild: '🩹', name: K.name + ' war beim Arzt', schritte: schritte([['Mit dem Krankenwagen zum Arzt', d.stunde >= 18, 'kommt um 18 Uhr zurück'], ['Alle malen auf den Verband', false, 'heute ab 18 Uhr']]) };
  });
  // Geschichten, Krimi, Ausreißer: Ihr Hinweis sagt genau, was als Nächstes zu tun ist
  LAUFEND.push(function () { var t = AUSREISSER.laeuft && AUSREISSER.laeuft() && AUSREISSER.hinweis(); return t ? { bild: '🐾', name: 'Ein Pferd ist ausgerissen', schritte: [{ text: t, stand: 'jetzt', wann: '' }] } : null; });
  LAUFEND.push(function () { var t = DIEBSTAHL.laeuft && DIEBSTAHL.laeuft() && DIEBSTAHL.hinweis(); return t ? { bild: '🔎', name: 'Ein Fall für Detektive', schritte: [{ text: t, stand: 'jetzt', wann: '' }] } : null; });
  LAUFEND.push(function () { var t = EREIGNISSE.laeuft && EREIGNISSE.laeuft() && EREIGNISSE.hinweis(); return t ? { bild: '💬', name: 'Eine kleine Geschichte', schritte: [{ text: t, stand: 'jetzt', wann: '' }] } : null; });

  function laufendes() { return LAUFEND.map(function (f) { try { return f(); } catch (e) { return null; } }).filter(Boolean); }
  function laufendHtml() {
    var l = laufendes();
    if (!l.length) return '<p>Im Moment läuft nichts Längeres.</p><p class="klein">Hier siehst du später zum Beispiel, wie lange ein Papa-Pferd bleibt oder wann ein Fohlen kommt.</p>';
    return l.map(function (L) {
      return '<h3>' + L.bild + ' ' + sicher(L.name) + '</h3><ul class="schritte">' + L.schritte.map(function (s) { return '<li class="' + s.stand + '">' + (s.stand === 'fertig' ? '✅ ' : s.stand === 'jetzt' ? '👉 ' : '⏳ ') + sicher(s.text) + (s.wann && s.stand !== 'fertig' ? '<small>' + sicher(s.wann) + '</small>' : '') + '</li>'; }).join('') + '</ul>';
    }).join('');
  }

  // ---------- Der Kalender ----------
  var REITER = [['plan', '📅 Mein Plan'], ['kinder', '🧒 Ferienkinder'], ['laufend', '⏳ Was läuft']];
  function zeichne(reiter) {
    var kopf = '<h2>📅 Kalender</h2><div class="klein">' + T.WOCHENTAGE[(heute() - 1) % 7] + ', Tag ' + heute() + ', ' + T.uhr(d.stunde) + ' Uhr</div><div class="tabs">' + REITER.map(function (r) { return '<button type="button" class="wahl' + (r[0] === reiter ? ' aktiv' : '') + '" data-tun="reiter:' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>';
    male('kalender' + reiter, kopf + (reiter === 'kinder' ? kinderHtml() : reiter === 'laufend' ? laufendHtml() : planHtml()), [{ text: 'Alles klar', aktion: zu }], {
      reiter: zeichne, detail: function (tag, id) { detail(+tag, id, function () { zeichne('plan'); }); },
      planen: function (tag) { planer(+tag, function () { zeichne('plan'); }); }, tage: function () { tage(); }
    });
  }
  // opt = { karte, fertig } gibt eine Welt mit, die den Kalender selbst öffnet (Hof, Stallkalender); ohne opt sucht er sich die Welt selbst
  function zeige(opt, reiter) {
    if (opt) { var F = welt() || {}; A = { karte: opt.karte, frei: function () { KERN.schliesseKarte(); opt.fertig(); }, hof: KERN.welt() === WELTEN.hof || F.hof }; }
    else if (!auf()) return;
    T.abgleich(); zeichne(reiter || 'plan');
  }
  function tage() {
    var s = '<h2>📆 Welchen Tag?</h2><div class="liste">';
    for (var t = heute(); t < heute() + TAGE_VOR; t++) { var l = T.fuer(t); s += '<button type="button" class="eintrag termin" data-tun="tag:' + t + '"><span class="text"><b>' + tagName(t) + '</b><small>' + (l.map(function (x) { return x.bild + ' ' + sicher(x.name); }).join(' · ') || 'noch frei') + '</small></span><span class="pfeil">›</span></button>'; }
    male('tage', s + '</div>', [{ text: 'Zurück', klasse: 'zweit', aktion: function () { zeichne('plan'); } }], { tag: function (t) { planer(+t, tage); } });
  }

  // ---------- Was machst du heute? ----------
  var mehr = false;
  function planer(tag, zurueck, morgens) {
    var alle = T.angebote(tag), fest = T.festes(tag), s, h = tag === heute();
    function reihe(t) {
      return '<div class="eintrag idee' + (t.gewaehlt ? ' an' : '') + '" data-tun="' + (t.fertig ? 'nichts' : 'wahl') + ':' + t.id + '"><span class="bild">' + t.bild + '</span><span class="text"><b>' + sicher(t.name) + '</b><small>' + (t.tipp ? '⭐ ' + sicher(t.tipp) + ' (+3 🪙)<br>' : '') +
        (t.gewaehlt || !t.frei ? T.uhr(t.uhr) + ' Uhr' : T.uhr(t.ab) + ' bis ' + T.uhr(t.bis) + ' Uhr') + ' · ' + sicher(t.ort) + '</small></span><button type="button" class="haken" aria-label="' + (t.gewaehlt ? 'aus dem Kalender nehmen' : 'in den Kalender schreiben') + '">' + (t.fertig ? '✅' : t.gewaehlt ? '✓' : '＋') + '</button></div>';
    }
    var nur = alle.filter(function (t) { return t.heute; }), rest = alle.filter(function (t) { return !t.heute; }), n = alle.filter(function (t) { return t.gewaehlt; }).length;
    s = '<h2>' + (h ? '🗓️ Was machst du heute?' : '🗓️ Pläne für ' + (tag === heute() + 1 ? 'morgen' : T.WOCHENTAGE[(tag - 1) % 7])) + '</h2><div class="klein">Such dir ein bis drei Sachen aus. Nur die stehen dann im Kalender. Du kannst es dir jederzeit anders überlegen.</div>';
    if (fest.length) s += '<h3>Das passiert sowieso</h3><div class="liste">' + fest.map(function (t) { return '<div class="eintrag"><span class="bild">' + t.bild + '</span><span class="text"><b>' + T.uhr(t.uhr) + '</b> ' + sicher(t.name) + '</span></div>'; }).join('') + '</div>';
    if (nur.length) s += '<h3>' + (h ? 'Nur heute' : 'Nur an diesem Tag') + '</h3><div class="liste">' + nur.map(reihe).join('') + '</div>';
    var offen = mehr || !nur.length || rest.some(function (t) { return t.gewaehlt; });
    s += '<h3>Geht an jedem Tag</h3>' + (offen ? '<div class="liste">' + rest.map(reihe).join('') + '</div>' : '<button type="button" class="wahl plus" data-tun="mehr:1">Mehr Ideen zeigen (' + rest.length + ')</button>');
    male('planer' + tag, s, [{ text: morgens ? (n ? '✅ Auf geht’s!' : 'Einfach losspielen') : 'Fertig', aktion: function () { mehr = false; if (h) T.entscheide(); zurueck(); } }], {
      wahl: function (id) { if (alle.filter(function (t) { return t.id === id && t.gewaehlt; }).length) T.streiche(id, tag); else T.waehle(id, tag); planer(tag, zurueck, morgens); },
      mehr: function () { mehr = true; planer(tag, zurueck, morgens); }, nichts: function () {}
    });
  }

  // ---------- Morgens ----------
  // Rückblick auf gestern (steht auf der Karte „Guten Morgen“, js/hoftag.js)
  function rueckblick() {
    var g = T.plan().gestern; if (!g || g.tag !== heute() - 1) return '';
    function namen(l) { return l.map(function (id) { var U = T.def(id); return U ? U.bild + ' ' + U.name : ''; }).filter(Boolean).join(', '); }
    var g1 = namen(g.geschafft.concat(g.dazu)), g2 = namen(g.offen);
    if (!g1 && !g2) return '';
    return '<div class="kalender rueckblick"><b>Gestern</b>' + (g1 ? '<br>✅ ' + g1 : '') + (g2 ? '<br>↩️ Nicht geschafft: ' + g2 + '. Das macht nichts!' : '') + '</div>';
  }
  function morgen(karte, frei) { A = { karte: function (h, k) { karte(h, k, true); }, frei: frei, hof: true }; planer(heute(), zu, true); }

  // ---------- Ein Termin genau ----------
  function detail(tag, id, zurueck) {
    var t = finde(tag, id); if (!t) return zurueck ? zurueck() : zu();
    var h = heute(), jetzt = tag === h, laeuft = jetzt && !t.fertig && t.uhr <= d.stunde && t.bis > d.stunde, kn = [], s;
    s = '<h2>' + t.bild + ' ' + sicher(t.name) + '</h2>' + (t.text !== t.name ? '<div class="klein">' + sicher(t.text) + '</div>' : '') + '<div class="genau">';
    s += '<div><b>🕐 Wann?</b>' + tagName(tag) + (t.frei && !t.fertig ? ' um <button type="button" class="wahl eng" data-tun="um:-1" aria-label="früher">−</button> <strong>' + T.uhr(t.uhr) + ' Uhr</strong> <button type="button" class="wahl eng" data-tun="um:1" aria-label="später">＋</button>' : ' ' + T.uhr(t.uhr) + (t.bis < 24 ? ' bis ' + T.uhr(t.bis) : '') + ' Uhr') + (t.fertig ? ' · ✅ geschafft' : laeuft ? ' · <em>läuft gerade</em>' : '') + '</div>';
    s += '<div><b>📍 Wo?</b>' + sicher(t.ort) + '</div>' + (t.weg ? '<div><b>🧭 Wie komme ich hin?</b>' + sicher(t.weg) + '</div>' : '') + (t.start ? '<div><b>▶️ So geht es los</b>' + sicher(t.start) + '</div>' : '') + '</div>';
    if (jetzt && !t.fertig) {
      if (t.hof || t.karte) kn.push({ text: '🧭 Zeig mir den Weg', aktion: function () { zu(); WEGWEISER.los(t); } });
      if (t.uhr > d.stunde + 0.15 && A.hof && !ZEIT.geradeNicht()) kn.push({ text: '⏩ Bis ' + T.uhr(t.uhr) + ' Uhr vorspulen', klasse: 'zweit', aktion: function () { zu(); ZEIT.starte(t.uhr, '🕐 ' + T.uhr(t.uhr) + ' Uhr: ' + t.name + '!'); } });
      if (t.essen && laeuft && A.hof) kn.push({ text: '🍽️ ' + t.name + ' beenden', klasse: 'zweit', aktion: function () { T.essenEnde(); zu(); KERN.meldung('🍽️ ' + t.name + ' ist zu Ende. Weiter geht’s!', 'perfekt'); } });
      if (t.gewaehlt && t.uhr <= d.stunde) kn.push({ text: '✔️ Fertig, weiter geht’s', klasse: 'zweit', aktion: function () { T.hakeAb(id); weiter(); } });
    }
    if (t.gewaehlt && !t.fertig) {
      if (T.kannMorgen(id, tag)) kn.push({ text: '➡️ Lieber am nächsten Tag', klasse: 'zweit', aktion: function () { T.verschiebe(id, tag); weiter(); } });
      kn.push({ text: '🗑️ Doch nicht machen', klasse: 'zweit', aktion: function () { T.streiche(id, tag); weiter(); } });
    }
    kn.push({ text: zurueck ? 'Zurück' : 'Schließen', klasse: 'zweit', aktion: weiter });
    function weiter() { if (zurueck) zurueck(); else zu(); }
    male('detail' + id, s, kn, { um: function (r) { T.waehle(id, tag, Math.max(jetzt ? T.rund(d.stunde) : 0, t.uhr + 0.5 * r)); detail(tag, id, zurueck); } });
  }

  // ---------- Der Streifen oben links ----------
  var knopf = null, alt = '', ziel = null, wann = 0;
  function chip() {
    var jetztZeit = performance.now(); if (jetztZeit - wann < 400) return; wann = jetztZeit;
    if (!knopf) { knopf = document.createElement('button'); knopf.id = 'planChip'; knopf.type = 'button'; knopf.addEventListener('click', tippe); (KERN.el('weltLeiste').parentNode || document.body).appendChild(knopf); }
    T.abgleich();
    var w = WEGWEISER.text(), S = T.stand(), t = S.jetzt || S.naechste, txt;
    ziel = w ? 'weg' : t;
    txt = w ? w : t ? (S.jetzt ? '<small>Jetzt</small> ' : '<small>Als Nächstes ' + T.uhr(t.uhr) + '</small> ') + t.bild + ' ' + sicher(t.name) : d.stunde >= 21 ? '<small>Es ist spät</small> 🌙 Ab ins Bett!' : '<small>Kalender</small> 📅 Nichts vor';
    if (txt !== alt) { alt = txt; knopf.innerHTML = txt; }
    var r = KERN.el('weltHud').getBoundingClientRect(); knopf.style.top = Math.round(Math.max(52, r.bottom + 6)) + 'px';
  }
  function tippe() {
    if (ziel === 'weg') { WEGWEISER.aus(); alt = ''; wann = 0; KERN.meldung('🧭 Wegweiser aus', ''); return; }
    if (!auf()) return;
    if (ziel) detail(ziel.tag, ziel.id, null); else zeichne('plan');
  }

  return { zeige: zeige, planer: planer, morgen: morgen, rueckblick: rueckblick, detail: detail, chip: chip, laufend: function (f) { LAUFEND.push(f); }, laufendes: laufendes, kinderTag: kinderTag,
    oeffne: function (reiter) { zeige(null, reiter); } };
})();
