// ============================================================
//  LOTTES TURNIER  -  jeden Sonntag reitet Lotte beim Springturnier, und du schaust zu
//
//  Morgens:   Lotte Glück wünschen und ihr Pferd putzen (beides hilft ihr ein bisschen)
//  Ab 14 Uhr: Lotte wartet am Turnierplatz. Du setzt dich auf die Tribüne im Springstadion und siehst alle reiten.
//             Anfeuern macht Lotte Mut. Direkt vor dem Sprung ist es im Stadion leise.
//  Danach:    zusammen feiern oder trösten
//  Wer keine Zeit hat, verpasst nichts Schlimmes: Um 17 Uhr ist Lotte zurück und erzählt, wie es war.
//
//  Die Reiter lenkt der Computer (js/spiel.js, starteRitt mit ki). Die Kamera sitzt auf der Tribüne: KERN.tribuene.
//  Spielstand: STAND.daten.lotteTurnier = { tag, pferd, glueck, geputzt, platz, punkte, gesehen, danach, pokale }
//  Die Sätze gibt es nur als Text, noch ohne Aufnahme.
// ============================================================
var LOTTETURNIER = (function () {
  'use strict';
  var d = STAND.daten, C = null, L = null, kasten = null, putzt = false;       // L = das laufende Turnier im Stadion

  // ---------- Zum Einstellen ----------
  var AB = 14, BIS = 17, TREFF = 13.2;           // Beginn, Schluss, ab wann Lotte am Platz wartet
  var WARTET = [18.2, 24.4], PARCOURS_NR = 1;
  var KOENNEN = 1.45, SCHEUT = 0.04;             // so ungenau springt Lotte ab (Meter, wie in GEGNER_STUFEN), so oft bleibt ihr Pferd stehen
  var HILFT = { glueck: 0.15, geputzt: 0.2, mut: 0.08 };      // um so viel genauer wird sie (mut: je Herz beim Anfeuern, höchstens 5)
  var ANDERE = [['Greta auf Wirbelwind', 'maedchen', 1.25], ['Theo auf Konfetti', 'junge', 1.7], ['Paula auf Mondschein', 'maedchen', 1.0], ['Merle auf Kobold', 'maedchen', 1.5], ['Anton auf Pfeffer', 'junge', 1.15]];

  function sonntag(tag) { return tag > 1 && (tag - 1) % 7 === 6; }
  // Der Stand von heute; an einem neuen Sonntag fängt alles von vorn an
  function stand() {
    var t = KALENDER.tag(), s = d.lotteTurnier;
    if (!s || (sonntag(t) && s.tag !== t)) s = d.lotteTurnier = { tag: sonntag(t) ? t : 0, pferd: null, glueck: false, geputzt: false, platz: 0, punkte: 0, gesehen: false, danach: false, pokale: s ? s.pokale || 0 : 0 };
    return s;
  }
  function heute() { return sonntag(KALENDER.tag()); }
  // Welches Pferd reitet Lotte? Eins, das gerade in der Box steht, nie dein eigenes
  function pferd() {
    var s = stand(), P = C.pferde.filter(function (p) { return p.def.id === s.pferd && !STAND.istMeins(p.def.id); })[0];
    if (P) return P;
    P = C.pferde.filter(function (p) { return p.ort === 'box' && !p.schule && !STAND.istMeins(p.def.id) && !HOFLEBEN.krank(p) && !ZUCHT.schont(p) && !(STALLBAU.jungTage(p.def.id) > 0); })[0];
    if (P) { s.pferd = P.def.id; STAND.speichere(); }
    return P || null;
  }
  function lotte() { return C.maedchen[0]; }
  function beiLotte() { var M = lotte(); return M.figur.wurzel.visible && Math.hypot(M.x - C.S.x, M.z - C.S.z) < 3.2; }
  function offen() { var h = d.stunde; return !!C && heute() && !stand().platz && h >= 7 && h < BIS; }
  function zuschauenGeht() { return offen() && d.stunde >= AB && !WETTER.gewitter() && !REITSCHULE.laeuft() && !AUSREISSER.laeuft(); }

  // ---------- Auf dem Hof ----------
  function schritt() {
    if (!C) return;
    var s = stand(), h = d.stunde;
    C.pferde.forEach(function (P) { if (P.schule === 'lotte' && (!offen() || P.def.id !== s.pferd)) P.schule = null; });
    if (offen()) { var P = pferd(); if (P && !P.schule) P.schule = 'lotte'; }                      // die Hofkinder lassen es heute stehen
    if (putzt && WELTEN.hof.modus() !== 'pflege') {
      putzt = false; var Q = pferd();
      if (Q && Q.st.schmutz < 0.13) { s.geputzt = true; STAND.speichere(); PERSONEN.freund('lotte', 1); KERN.klang('gut'); KERN.meldung('✨ ' + Q.def.name + ' glänzt! Lotte: „Oh danke! So schön sauber gehen wir an den Start.“', 'gut'); }
      else KERN.meldung('Lotte: „Danke fürs Helfen! Den Rest mache ich.“', 'knapp');
      if (Q) STAND.versorge(Q.st);
    }
    // Niemand war da: Das Turnier findet trotzdem statt
    if (heute() && !s.platz && h >= BIS && WELTEN.hof.modus() === 'frei') {
      rechneAlles(); KERN.meldung('🏇 Lotte ist vom Turnier zurück: Platz ' + s.platz + '! Frag sie, wie es war.', 'gut');
    }
  }
  // Lotte wartet am Turnierplatz. Wird von bewegeMaedchen in js/hof.js gerufen.
  function fuehre(M, dt, nr) {
    if (nr !== 0 || !C || !offen() || d.stunde < TREFF || WETTER.regnet()) return false;
    var f = M.figur, k = HOFKINDER.knoten.ostTor, innen = M.x > -12.2 && M.x < 8.2 && Math.abs(M.z) < 6.6, z = WARTET, lauf = 0;
    if (innen) z = [k[0] + 0.8, k[1]]; else if (M.z < 9.5 && M.x < 15) z = M.x < 9.6 && M.z > 2 ? [9.2, 10.8] : [15.4, 9.8];      // erst aus dem Stall, dann um Trog und Bank herum
    var dx = z[0] - M.x, dz = z[1] - M.z, e = Math.hypot(dx, dz);
    f.wurzel.visible = true; f.spiele(null); if (M.halt > 0) M.halt -= dt;
    if (e > 0.3 && !(M.halt > 0)) {
      var v = Math.min(e, 1.7 * dt); M.kurs = Math.atan2(dx, dz); M.x += dx / e * v; M.z += dz / e * v; M.phase += v * 4.2; lauf = 0.6; f.setzePose('steh');
    } else {
      var nah = Math.hypot(C.S.x - M.x, C.S.z - M.z) < 9;
      M.kurs = nah ? Math.atan2(C.S.x - M.x, C.S.z - M.z) : -1.2; f.setzePose(nah && !(M.halt > 0) ? 'winken' : 'steh');
    }
    f.gehe(M.phase, lauf); f.bewege(dt); f.wurzel.position.set(M.x, 0, M.z); f.wurzel.rotation.y = M.kurs;
    return true;
  }
  var WUENSCHE = [
    ['🍀 „Ganz viel Glück! Ich drücke dir die Daumen.“', '„Beide? Dann kann ja nichts schiefgehen!“'],
    ['🐴 „Ihr zwei seid ein tolles Team!“', '„Stimmt. {pferd} macht die Sprünge, und ich halte mich fest.“ Lotte lacht.'],
    ['🤗 „Wenn eine Stange fällt, ist das gar nicht schlimm.“', '„Das tut gut. Jetzt bin ich nur noch halb so aufgeregt.“']];
  function wuensche() {
    var P = pferd(), s = stand();
    PERSONEN.halte('lotte', 20);
    C.karte('<h2>🏇 Lotte reitet heute!</h2><div class="details">„Um ' + AB + ' Uhr geht es los, mit <b>' + (P ? P.def.name : 'meinem Pferd') + '</b>. In meinem Bauch fliegen lauter Schmetterlinge.“<br>Was sagst du zu ihr?</div>',
      WUENSCHE.map(function (w) { return { text: w[0], aktion: function () {
        s.glueck = true; PERSONEN.freund('lotte', 1); STAND.speichere(); KERN.klang('gut');
        C.karte('<h2>🍀 Lotte strahlt</h2><div class="details">' + w[1].replace('{pferd}', P ? P.def.name : 'Mein Pferd') + '<br><br>„Kommst du zuschauen? Ab <b>' + AB + ' Uhr</b> am Turnierplatz. Ich halte dir einen Platz auf der Tribüne frei!“</div>', [{ text: 'Ich komme!', aktion: C.frei }], true);
      } }; }));
  }
  function putzen() {
    var P = pferd(); if (!P || P.ort !== 'box') { KERN.meldung('Lottes Pferd ist gerade nicht in der Box.', 'knapp'); return; }
    P.st.schmutz = Math.max(P.st.schmutz, 0.55); putzt = true; PFLEGE.start(WELTEN.hof, P);
  }
  function anBox(P) { return P && P.ort === 'box' && Math.hypot(P.x - C.S.x, P.z - C.S.z) < 3.4; }
  function zweit() {
    if (!C || C.S.reitet || C.S.rad || C.S.fuehrt) return [];
    var s = stand(), z = [], P;
    if (heute() && s.platz && !s.danach && beiLotte()) return [{ text: '🏅 Wie war dein Turnier?', tun: function () { danach(true); } }];
    if (!offen()) return z;
    P = pferd();
    if (zuschauenGeht() && (beiLotte() || Math.hypot(C.S.x - 20.5, C.S.z - 22) < 4)) z.push({ text: '🏟️ Auf die Tribüne', tun: los });
    if (!s.glueck && beiLotte()) z.push({ text: '🍀 Lotte Glück wünschen', tun: wuensche });
    if (!s.geputzt && P && P.ort === 'box' && (beiLotte() || anBox(P))) z.push({ text: '🧽 ' + P.def.name + ' für Lotte putzen', tun: putzen });
    return z.slice(0, 2);
  }
  function hinweis() {
    if (!C || !heute()) return '';
    var s = stand();
    if (s.platz) return s.danach || !lotte().figur.wurzel.visible ? '' : '🏅 Lotte ist vom Turnier zurück. Frag sie, wie es war!';
    if (!offen() || !TERMINE.dabei('turnier')) return '';
    if (WETTER.gewitter()) return '⛈️ Lottes Turnier wartet, bis das Gewitter vorbei ist.';
    return d.stunde >= AB ? '🏟️ Lottes Turnier hat begonnen! Sie wartet am Turnierplatz auf dich (❗).' : d.stunde >= TREFF ? '🏇 Gleich reitet Lotte beim Springturnier (' + AB + ' Uhr, am Turnierplatz).' : s.glueck ? '' : '🏇 Heute um ' + AB + ' Uhr reitet Lotte beim Turnier. Wünsch ihr Glück!';
  }
  function marke() {
    if (!C || !heute() || !lotte().figur.wurzel.visible) return null;
    var s = stand(); if (s.platz ? s.danach : !(TERMINE.dabei('turnier') && offen() && (d.stunde >= AB || !s.glueck))) return null;
    return { x: lotte().x, z: lotte().z, art: 'person' };
  }
  function termin(tag) {
    if (!sonntag(tag)) return null;
    var s = d.lotteTurnier, da = !!(s && s.tag === tag && s.platz);
    return { uhr: AB, bis: BIS, bild: '🏇', text: 'Lotte reitet beim Springturnier' + (da ? ' – Platz ' + s.platz : '. Komm zuschauen!'), ort: 'Turnierplatz', fertig: da };
  }

  // ---------- Im Stadion ----------
  function koennen(mut) { var s = stand(); return Math.max(0.5, KOENNEN - (s.glueck ? HILFT.glueck : 0) - (s.geputzt ? HILFT.geputzt : 0) - (mut || 0) * HILFT.mut); }
  function felder() {
    var wer = ANDERE.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3), P = pferd(), M = lotte(), o = KERN.zufallsOutfit('maedchen'), k;
    for (k in M.outfit) o[k] = M.outfit[k];
    o.art = 'maedchen'; o.helm = o.helm || '#111111'; if (P) o.fell = P.def.fell;
    var liste = wer.map(function (w) { return { name: w[0], outfit: KERN.zufallsOutfit(w[1]), ki: ['', '', w[2], 0.04], erg: null }; });
    liste.splice(2, 0, { name: 'Lotte auf ' + (P ? P.def.name : 'Wolke'), outfit: o, ki: ['', '', koennen(0), SCHEUT], erg: null, lotte: true });      // Lotte reitet als Dritte
    return liste;
  }
  function rang(liste) { return liste.filter(function (t) { return t.erg; }).sort(function (a, b) { return b.erg.punkte - a.erg.punkte || a.erg.abweichung - b.erg.abweichung; }); }
  function eintragen(liste, gesehen) {
    var s = stand(), r = rang(liste), i = r.map(function (t) { return !!t.lotte; }).indexOf(true);
    s.platz = i + 1; s.punkte = r[i].erg.punkte; s.gesehen = gesehen; if (gesehen) TERMINE.erlebt('turnier'); if (s.platz === 1) s.pokale++;
    if (gesehen) STAND.tagebuch('lotteturnier'); STAND.speichere(); return r;
  }
  // Ohne Zuschauen: die Punkte einfach auswürfeln, mit denselben Regeln wie beim Reiten
  function rechneAlles() {
    var liste = felder();
    liste.forEach(function (t) {
      var e = { punkte: 0, abweichung: 0 }, i, a;
      for (i = 0; i < 6; i++) { a = Math.random() < t.ki[3] ? 9 : Math.abs(KERN.gauss() * t.ki[2]); e.punkte += a <= TIMING.perfekt ? 3 : a <= TIMING.gut ? 2 : a < 2.2 ? 1 : 0; e.abweichung += Math.min(a, 4); }
      t.erg = e;
    });
    eintragen(liste, false);
  }
  function los() {
    if (!zuschauenGeht()) return;
    L = { liste: felder(), pos: 0, mut: 0, stunde: d.stunde, alt: null };
    KERN.tribuene.komm(PARCOURS_NR, function () { zurueck(); });
    KERN.klang('fanfare'); naechster(true);
  }
  function tabelle() {
    var r = rang(L.liste).concat(L.liste.filter(function (t) { return !t.erg; }));
    return '<table class="tabelle"><tr><th></th><th class="links">Reiter</th><th>Punkte</th></tr>' + r.map(function (t, i) {
      return '<tr class="' + (t.lotte ? 'mensch' : 'ki') + '"><td>' + (t.erg ? ['🥇', '🥈', '🥉'][i] || (i + 1) + '.' : '') + '</td><td class="links">' + (t.lotte ? '⭐ ' : '') + t.name + '</td><td>' + (t.erg ? t.erg.punkte : '–') + '</td></tr>'; }).join('') + '</table>';
  }
  function naechster(anfang) {
    if (!L) return;
    var t = L.liste[L.pos];
    if (!t) { ende(); return; }
    KERN.tribuene.warten(t.outfit);
    KERN.zeigeKarte('unten', '<div class="klein">' + (anfang ? '🏟️ Willkommen auf der Tribüne! · ' : '') + 'Reiter ' + (L.pos + 1) + ' von ' + L.liste.length + '</div><h2>' + (t.lotte ? '⭐ ' : '') + t.name + '</h2><div class="details">' +
      (t.lotte ? 'Jetzt ist Lotte dran! <b>Klatsche und ruf nach jedem Sprung</b>, das macht ihr Mut. Direkt vor dem Sprung bitte leise sein, sonst erschrickt das Pferd.' : anfang ? 'Mama Kathrin hat dir einen Platz freigehalten. Lotte reitet als Dritte.' : L.pos === 1 ? 'Danach kommt Lotte!' : 'Hoffentlich bleibt es spannend …') + '</div>',
      [{ text: t.lotte ? 'Los, Lotte!' : 'Zuschauen', aktion: function () { reite(t); } }]);
  }
  function reite(t) {
    if (t.lotte) { t.ki[2] = koennen(0); L.mut = 0; }
    KERN.tribuene.ritt(t, { fertig: function (e) {
      if (!L) return;
      t.erg = e; L.pos++; knoepfeWeg();
      KERN.zeigeKarte('mitte', '<div class="klein">Ergebnis</div><h2>' + t.name + '</h2><div class="grossPunkte">' + e.punkte + ' Punkte</div><div class="details">' + (e.abwuerfe ? e.abwuerfe + (e.abwuerfe === 1 ? ' Abwurf' : ' Abwürfe') : e.verweigerungen ? 'Das Pferd ist ' + (e.verweigerungen === 1 ? 'einmal' : e.verweigerungen + '-mal') + ' stehen geblieben' : 'Alle Stangen sind liegen geblieben!') +
        (t.lotte && L.mut ? '<br>' + '💗'.repeat(L.mut) + ' Lotte hat dich bis unten gehört!' : '') + '</div>' + tabelle(), [{ text: L.pos < L.liste.length ? 'Weiter' : 'Zur Siegerehrung', aktion: function () { naechster(false); } }]);
    } });
    zeigeKnoepfe(t);
  }
  // Anfeuern: drei Knöpfe unten
  function zeigeKnoepfe(t) {
    if (!kasten) { kasten = document.createElement('div'); kasten.id = 'anfeuern'; document.body.appendChild(kasten); }
    var name = t.lotte ? 'Lotte' : t.name.split(' ')[0];
    kasten.innerHTML = '<div class="mut"></div><div class="reihe"></div>'; kasten.className = 'da';
    [['👏', 'Klatschen'], ['📣', '„Hopp, ' + name + '!“'], ['✊', 'Daumen drücken']].forEach(function (k, i) {
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b>' + k[0] + '</b>' + k[1]; b.addEventListener('click', function () { feuere(t, i); }); kasten.querySelector('.reihe').appendChild(b);
    });
    zeigeMut(t);
  }
  function zeigeMut(t) { kasten.querySelector('.mut').textContent = t.lotte ? 'Lottes Mut: ' + '💗'.repeat(L.mut) + '🤍'.repeat(5 - L.mut) : ''; }
  function knoepfeWeg() { if (kasten) kasten.className = ''; }
  function feuere(t, was) {
    if (!L) return;
    var nah = KERN.tribuene.vorSprung(), z = KERN.zeit();                 // Meter bis zum nächsten Hindernis
    if (was < 2 && nah > 0 && nah < 7) { KERN.meldung('Psst! Vor dem Sprung ist es leise.', 'knapp'); return; }
    if (was === 0) { KERN.klang('klatschen'); KERN.tribuene.jubel(0.6, 1.4); } else if (was === 1) { KERN.klang('jubel'); KERN.tribuene.jubel(1, 1.8); } else KERN.ton(660, 0.12, 'sine', 0.1);
    if (!t.lotte || L.mut >= 5 || (L.letzt !== undefined && z - L.letzt < 2.5 && z >= L.letzt)) return;       // wildes Tippen macht nicht mehr Mut
    L.letzt = z; L.mut++; t.ki[2] = koennen(L.mut); zeigeMut(t);
  }

  // Siegerehrung, dann feiern oder trösten – unten bei Lotte
  function ende() {
    var r = eintragen(L.liste, true), s = stand(), sieger = r[0];
    KERN.tribuene.ehrung(sieger.outfit, true); KERN.klang('fanfare'); KERN.klang('jubel'); KERN.tribuene.jubel(1, 4);
    KERN.zeigeKarte('seite', '<div class="klein">Siegerehrung</div><h2>🏆 ' + sieger.name + ' gewinnt!</h2>' + tabelle(), [{ text: s.platz === 1 ? 'Schnell runter zu Lotte! 🎉' : 'Runter zu Lotte', aktion: function () {
      var t = L.liste.filter(function (x) { return x.lotte; })[0]; KERN.tribuene.ehrung(t.outfit, s.platz === 1); danach(false);
    } }]);
  }
  var FEIERN = [['🤗 Lotte ganz fest umarmen', 'Lotte hebt dich hoch und dreht sich einmal im Kreis. „Das war auch dein Applaus!“'], ['🥕 {pferd} eine Möhre geben', 'Knack! {pferd} kaut zufrieden und stupst nach der zweiten. Verdient!'], ['🥤 Mit Limo anstoßen', 'Pling! „Auf {pferd}, auf dich und auf alle Stangen, die liegen geblieben sind!“']];
  var TROST = [['🤗 Lotte in den Arm nehmen', 'Lotte atmet tief aus. „Danke. Jetzt ist es schon nur noch halb so blöd.“'], ['💬 „Du bist mutig geritten!“', '„Findest du? Dann üben wir einfach weiter, bis das {pferd} und ich im Schlaf können.“'], ['🥕 {pferd} eine Möhre geben', '{pferd} kaut und pustet Lotte ins Gesicht. Da muss sie doch lachen.']];
  // Nach dem Turnier: im Stadion oder später auf dem Hof (aufHof)
  function danach(aufHof) {
    var s = stand(), P = pferd(), n = P ? P.def.name : 'Lottes Pferd', gut = s.platz <= 2, W = gut ? FEIERN : TROST;
    function zeig(html, knoepfe) { if (aufHof) C.karte(html, knoepfe, true); else KERN.zeigeKarte('seite', html, knoepfe); }
    if (aufHof) PERSONEN.halte('lotte', 25);
    zeig('<h2>' + (['🥇 Erster Platz!', '🥈 Zweiter Platz!', '🥉 Dritter Platz'][s.platz - 1] || '💛 Vierter Platz') + '</h2><div class="details">' +
      (s.platz === 1 ? '„Wir haben gewonnen! Hast du das gesehen? ' + n + ' ist geflogen!“' : s.platz === 2 ? '„Zweite! Das ist unser bester Tag seit Langem!“' : 'Lotte streichelt ' + n + ' den Hals. „Ach Mensch. Zu Hause klappt es immer besser.“') +
      (aufHof && !s.gesehen ? '<br><small>Nächsten Sonntag reitet Lotte wieder. Dann kannst du zuschauen.</small>' : '') + '<br><br>' + (gut ? 'Wie feiert ihr?' : 'Wie tröstest du sie?') + '</div>',
      W.map(function (w) { return { text: w[0].replace('{pferd}', n), aktion: function () {
        s.danach = true; PERSONEN.freund('lotte', 2); STAND.speichere(); KERN.klang('gut');
        zeig('<h2>' + (gut ? '🎉 Was für ein Tag!' : '💛 Das tat gut') + '</h2><div class="details">' + w[1].replace('das {pferd}', n).replace(/\{pferd\}/g, n) + '</div>', [{ text: aufHof ? 'Bis bald!' : 'Zurück zum Hof', aktion: function () { if (aufHof) C.frei(); else KERN.tribuene.heim(); } }]);
      } }; }));
  }
  function zurueck() {
    var h = L ? L.stunde : d.stunde; knoepfeWeg(); L = null;            // Wer mittendrin geht, darf wiederkommen, solange das Turnier läuft
    d.stunde = Math.max(d.stunde, Math.min(BIS, h + 1)); STAND.speichere();
    WELTEN.hof.start({ vomTurnier: true });
  }
  return { baue: function (ctx) { C = ctx; putzt = false; }, schritt: schritt, fuehre: fuehre, zweit: zweit, hinweis: hinweis, marke: marke, termin: termin, knoepfeWeg: function () { knoepfeWeg(); L = null; },
    // für den Test
    stand: stand, los: los, laeuft: function () { return L; }, sonntag: sonntag, feuere: feuere, rechneAlles: rechneAlles };
})();
