// =====================================================================
//  STADTLEBEN  -  In der Altstadt kann man etwas erleben (seit 29.12.2026)
//  Kristian: „In der Stadt möchten wir noch mehr machen können, Feste feiern mit Lotte, Musik und tanzen, Events.“
//
//  Drei Läden am Marktplatz haben eine Tür, durch die man wirklich hineingeht:
//    baeckerei  einkaufen, das Gebäck kann man gleich essen oder dem Hof schicken
//    eis        Waffel oder Becher, bis zu drei Kugeln aussuchen, das Eis nimmt man in der Hand mit hinaus
//    cafe       sich an den Tisch setzen, etwas bestellen, essen und trinken
//  In einem der drei sitzt Lotte (LOTTE_WO sagt, wann und wo). Setzt man sich zu ihr, erzählt sie etwas und
//  man sucht eine Antwort aus (REDEN_MIT).
//
//  Drinnen wird das Haus unsichtbar, man sieht wie in ein Puppenhaus hinein (huellen, js/altstadt.js).
//  Gerechnet wird in Raum-Metern: u läuft an der Hauswand entlang, v zeigt zur Tür. ort(R, u, v) macht daraus Land-Meter.
//  js/ausritt.js ruft baue, start, fuss, spiel, schritt, kamera, grenze und ende auf. Die Feste stehen in js/feste.js.
//
//  Ein neues Gebäck, eine neue Eissorte, ein neues Gespräch: immer nur ein Eintrag in einer Liste.
//  Alle Sätze gibt es bisher nur als Text, noch ohne Aufnahme.
// =====================================================================
var STADT = (function () {
  'use strict';

  // ---------- Zum Einstellen ----------
  var BODEN = 0.14;                 // so viel höher als das Pflaster liegt der Fußboden im Laden (Meter)
  var TUER_NAH = 1.9;               // so nah muss man vor der Tür stehen
  var REDEN_JE_TAG = 3;             // so oft am Tag wächst durch Reden im Laden die Freundschaft mit Lotte
  // Wann Lotte wo ist: [ab, bis, Laden]. An Festtagen ist sie auf dem Markt (js/feste.js)
  var LOTTE_WO = [[8.5, 12, 'baeckerei'], [12, 16, 'eis'], [16, 20, 'cafe']];

  var LEUTE = {
    baeckerei: { name: 'Bäckermeister Korn', gruss: 'Guten Morgen! Alles frisch aus dem Ofen.', outfit: { jacke: '#ffffff', hose: '#6a7486', stiefel: '#2a1c12', haare: '#8a8a8a', frisur: 'kurz', art: 'mann' } },
    eis: { name: 'Frau Schleck', gruss: 'Hallo! Welche Sorte darf es heute sein?', outfit: { jacke: '#7fd0cc', hose: '#f4f1e8', stiefel: '#5a3a1e', haare: '#c0703a', frisur: 'dutt', art: 'frau' } },
    cafe: { name: 'Frau Himbeer', gruss: 'Willkommen! Setzt euch, wohin ihr mögt.', outfit: { jacke: '#b0345a', hose: '#3a3a44', stiefel: '#2a1c12', haare: '#5a3a1e', frisur: 'zopf', art: 'frau' } }
  };
  var LOTTE_AN = { jacke: '#c0392b', hose: '#5a7fae', stiefel: '#2a1c12', haare: '#5a3a1e', helm: '#1c1c1c', frisur: 'zoepfe', art: 'maedchen' };

  // Bäckerei: was = essen (gleich in die Hand) oder hof (kommt auf den Hof, alle freuen sich, einmal am Tag)
  var GEBAECK = [
    { id: 'brezel', bild: '🥨', name: 'Butterbrezel', text: 'noch warm', preis: 2, was: 'essen', form: 'brezel' },
    { id: 'schnecke', bild: '🌀', name: 'Zimtschnecke', text: 'mit ganz viel Zuckerguss', preis: 3, was: 'essen', form: 'schnecke' },
    { id: 'hufeisen', bild: '🧲', name: 'Hufeisen-Keks', text: 'mit Schokolade an beiden Enden', preis: 2, was: 'essen', form: 'keks' },
    { id: 'tuete', bild: '🛍️', name: 'Eine große Tüte Brötchen für den Hof', text: 'zum Frühstück für alle Hofkinder', preis: 7, was: 'hof' }
  ];
  var SORTEN = [
    { id: 'erdbeer', name: 'Erdbeere', farbe: 0xf28a9c }, { id: 'schoko', name: 'Schokolade', farbe: 0x6b3f22 }, { id: 'vanille', name: 'Vanille', farbe: 0xf6e3a0 },
    { id: 'minze', name: 'Minze', farbe: 0x9fe0c0 }, { id: 'zitrone', name: 'Zitrone', farbe: 0xf7ec5a }, { id: 'heidel', name: 'Heidelbeere', farbe: 0x7a5ab0 }, { id: 'schlumpf', name: 'Himmelblau', farbe: 0x6fbdf0 }, { id: 'himbeer', name: 'Himbeere', farbe: 0xd8386a }
  ];
  var KARTE = [
    { id: 'kakao', bild: '☕', name: 'Heißer Kakao mit Sahne', preis: 2, form: 'kakao', gut: 'Du hast einen Sahnebart!' },
    { id: 'himbeer', bild: '🍰', name: 'Himbeertorte', preis: 4, form: 'torte', gut: 'Die ist so rosa wie meine Reitsocken.' },
    { id: 'waffel', bild: '🧇', name: 'Warme Waffel mit Kirschen', preis: 4, form: 'waffel', gut: 'Meine hat die Form von einem Hufeisen. Fast.' },
    { id: 'saft', bild: '🧃', name: 'Apfelsaft', preis: 1, form: 'saft', gut: 'Den mag Krümel auch. Er hat mir mal den Becher geklaut.' }
  ];

  // Worüber Lotte im Laden spricht. t = was sie sagt, w = [deine Antwort, was sie darauf sagt]
  var REDEN_MIT = [
    { t: 'Weißt du, warum oben auf dem Brunnen ein Pferd steht? Es soll einmal ganz allein durch das Stadttor gelaufen sein und alle geweckt haben, als es brannte.', w: [['So ein kluges Pferd!', 'Finde ich auch. Ich klopfe ihm immer auf die Nase, wenn ich vorbeigehe. Das bringt Glück.'], ['Ist das wirklich wahr?', 'Opa sagt ja. Aber Opa sagt auch, dass er mal einen Hecht geritten hat.']] },
    { t: 'Wenn ich groß bin, will ich ein eigenes Pferd züchten. Und du?', w: [['Ich will Turniere reiten', 'Dann reitest du mein Pferd! Und ich stehe am Rand und schreie am lautesten.'], ['Ich will Tierärztin oder Tierarzt werden', 'Super, dann rufe ich dich an. Aber bitte nicht nur, wenn etwas weh tut.'], ['Ich möchte einfach hier sein', 'Das ist der beste Plan von allen.']] },
    { t: 'Rate mal, was Krümel heute gemacht hat!', w: [['Einen Eimer geklaut?', 'Ja! Und dann hat er ihn sich über den Kopf gestülpt und ist rückwärts gelaufen.'], ['Durch den Zaun geschlüpft?', 'Nur mit dem Kopf. Dann hat er so getan, als wäre das Absicht.']] },
    { t: 'Ich habe manchmal ein bisschen Angst vor dem ersten Sprung. Sag das aber keinem.', w: [['Ich auch manchmal', 'Echt? Dann zählen wir nächstes Mal zusammen bis drei. Und bei drei sind wir schon drüber.'], ['Du kannst das!', 'Danke. Das sage ich mir jetzt vor jedem Sprung mit deiner Stimme.']] },
    { t: 'Findest du auch, dass Pferde verschieden riechen? Wirbelwind riecht nach Heu und ein bisschen nach Honig.', w: [['Meins riecht nach Sommer', 'Oh, das ist schön. Das schreibe ich in mein Tagebuch.'], ['Nach Pferd eben!', 'Haha! Ja, das ist ja auch der beste Geruch der Welt.']] },
    { t: 'Stell dir vor, wir dürften einen ganzen Tag lang Bürgermeister sein. Was machen wir zuerst?', w: [['Überall Pferdewege!', 'Und vor jedem Laden ein Ring zum Anbinden. Und ein Apfelbaum daneben.'], ['Schulfrei für alle!', 'Einstimmig angenommen! Zwei Stimmen, unsere.'], ['Jede Woche ein Fest', 'Mit Lichtern und Musik. Und wir eröffnen es zu Pferd!']] },
    { t: 'Bei uns zu Hause gibt es eine Regel: Wer den letzten Keks nimmt, muss einen Witz erzählen.', w: [['Was macht ein Pferd am Computer?', 'Keine Ahnung … Äppeln! Hihi, der ist gut. Den erzähle ich Papa.'], ['Dann lasse ich ihn dir', 'Mist. Na gut: Was ist braun und läuft im Kreis? Ein Longenkakao!']] },
    { t: 'In der Hutmachergasse soll nachts eine Katze auf dem Dach sitzen, die genau weiß, wer morgen Geburtstag hat.', w: [['Wir fragen sie mal!', 'Dann brauchen wir Milch. Und Geduld. Katzen antworten nie sofort.'], ['Hast du sie gesehen?', 'Nur ihren Schwanz. Aber der sah sehr schlau aus.']] },
    { t: 'Was war heute dein schönster Moment?', w: [['Das Reiten', 'Bei mir auch. Wenn man im gleichen Takt ist, vergisst man alles andere.'], ['Genau jetzt', 'Oh. Bei mir auch. Komm, wir merken uns diesen Tisch.']] }
  ];

  // Zwei Haltungen fürs Eis in der Hand
  FIGUR_POSEN.eisHalten = { armR: [-0.5, 0, 0], ellR: [-1.3, 0, 0] };
  FIGUR_POSEN.eisSchlecken = { armR: [-0.95, 0, 0.12], ellR: [-1.75, 0, 0], kopf: [0.16, 0, 0] };

  // ---------- Hilfen ----------
  var C = null, ctx = null, raeume = {}, R = null, sitz = null, eis = null, lotteF = null, lotte = null, licht = { value: 0.1 }, hinweis = null, kam = { pos: new THREE.Vector3(), blick: new THREE.Vector3(), w: 0 }, raus = 0, stoff = null, uhr = 0;
  function d() { var s = STAND.daten; s.stadt = s.stadt || {}; var x = s.stadt; x.reden = x.reden || 0; x.tag = x.tag || {}; return x; }
  function heute() { return STAND.daten.tag || 1; }
  function ort(Q, u, v) { var c = Math.cos(Q.H.dreh), s = Math.sin(Q.H.dreh); return [Q.H.x + u * c + v * s, Q.H.z - u * s + v * c]; }
  function innen(Q, x, z) { var c = Math.cos(Q.H.dreh), s = Math.sin(Q.H.dreh); x -= Q.H.x; z -= Q.H.z; return [x * c - z * s, x * s + z * c]; }
  function kinder() { return typeof PERSONEN !== 'undefined'; }

  // Alles in den Läden ist aus einfachen Formen mit Eckfarben. Am Abend leuchtet es von innen (licht)
  function material() {
    if (stoff) return stoff;
    stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
    stoff.onBeforeCompile = function (sh) { sh.uniforms.stubenLicht = licht; sh.fragmentShader = 'uniform float stubenLicht;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * stubenLicht;'); };
    return stoff;
  }

  // ============================================================
  //  BAUEN
  // ============================================================
  // c = { szene, hoehe, huellen }
  function baue(c) {
    C = c; raeume = {}; R = null; sitz = null; eis = null; lotteF = null; lotte = null;
    var D = LAND.DOERFER.filter(function (x) { return x.altstadt; })[0], P = LAND.dorfPlan(D);
    Object.keys(P.raeume).forEach(function (art) {
      var H = P.raeume[art], Q = { art: art, H: H, b: H.b - 0.5, t: H.t - 0.5, huelle: c.huellen[art], g: null, hart: [] }, v = ort(Q, 0, H.t / 2 + 1.2);
      Q.y = c.hoehe(v[0], v[1]) + BODEN; Q.tuer = v; raeume[art] = Q;
    });
    FESTE.baue({ szene: c.szene, hoehe: c.hoehe, plan: P });
  }
  // Hindernis im Raum: Mitte, Breite, Tiefe
  function hart(Q, u, v, b, t) { Q.hart.push([u - b / 2, v - t / 2, u + b / 2, v + t / 2]); }

  // Der leere Raum: Dielen oder Fliesen, drei Wände mit Holz unten, vorn nur eine kniehohe Mauer mit Lücke für die Tür
  function schale(S, Q, F) {
    var b = Q.b, t = Q.t, h = 2.95, i, j, n;
    if (F.fliesen) { n = Math.round(b / 0.6); var m = Math.round(t / 0.6); for (i = 0; i < n; i++) for (j = 0; j < m; j++) S.K(b / n, 0.06, t / m, (i + j) % 2 ? F.fliesen[0] : F.fliesen[1], -b / 2 + (i + 0.5) * b / n, -0.03, -t / 2 + (j + 0.5) * t / m); }
    else { n = Math.round(t / 0.24); for (j = 0; j < n; j++) S.K(b, 0.06, t / n - 0.012, [0xb98552, 0xc4905c, 0xae7b49][(j * 7) % 3], 0, -0.03, -t / 2 + (j + 0.5) * t / n); S.K(b, 0.04, t, 0x7a5230, 0, -0.045, 0); }
    S.K(b + 0.3, h, 0.15, F.wand, 0, h / 2, -t / 2 - 0.075); S.K(0.15, h, t, F.wand, -b / 2 - 0.075, h / 2, 0); S.K(0.15, h, t, F.wand, b / 2 + 0.075, h / 2, 0);
    // Holz bis zur Hüfte, darüber eine Leiste, oben ein Balken
    S.K(b, 1.0, 0.04, F.holz, 0, 0.5, -t / 2 + 0.02).K(b, 0.06, 0.08, F.leiste, 0, 1.03, -t / 2 + 0.04).K(b + 0.3, 0.14, 0.2, F.leiste, 0, h + 0.05, -t / 2 - 0.07);
    [-1, 1].forEach(function (s) { S.K(0.04, 1.0, t, F.holz, s * (b / 2 - 0.02), 0.5, 0).K(0.08, 0.06, t, F.leiste, s * (b / 2 - 0.04), 1.03, 0).K(0.2, 0.14, t + 0.15, F.leiste, s * (b / 2 + 0.07), h + 0.05, 0); });
    for (i = 0; i < Math.round(b / 0.5); i++) S.K(0.02, 0.96, 0.02, F.leiste, -b / 2 + (i + 0.5) * b / Math.round(b / 0.5), 0.49, -t / 2 + 0.045);
    // vorn: niedrige Mauer links und rechts der Tür, davor die Fußmatte
    [-1, 1].forEach(function (s) { var l = b / 2 - 0.85; S.K(l, 0.32, 0.18, F.leiste, s * (0.85 + l / 2), 0.16, t / 2 + 0.06).K(l, 0.05, 0.26, 0xe8dcc4, s * (0.85 + l / 2), 0.34, t / 2 + 0.06); });
    S.K(1.3, 0.02, 0.7, 0x7a3b2a, 0, 0.012, t / 2 - 0.5).K(1.14, 0.024, 0.54, 0xb0563a, 0, 0.012, t / 2 - 0.5);
  }
  function lampe(S, u, v, farbe) { S.W(0.008, 0.008, 0.9, 0x3a3a3a, u, 2.6, v, null, 5).W(0.06, 0.26, 0.2, farbe, u, 2.1, v, null, 14).Ku(0.08, 0xfff2b0, u, 2.0, v); }
  function bild(S, u, y, v, b, h, rahmen, farben) { S.K(b, h, 0.04, rahmen, u, y, v).K(b - 0.1, h - 0.1, 0.05, farben[0], u, y, v).K(b - 0.1, (h - 0.1) * 0.4, 0.055, farben[1], u, y - (h - 0.1) * 0.3, v); if (farben[2]) S.Ku(h * 0.13, farben[2], u + b * 0.2, y + h * 0.15, v + 0.01, { sz: 0.4 }); }
  function pflanze(S, u, v) { S.W(0.2, 0.15, 0.34, 0xb5651d, u, 0.17, v, null, 12); for (var i = 0; i < 7; i++) { var w = i * 0.9; S.Ku(0.16, i % 2 ? 0x3f8f3a : 0x5aa84a, u + Math.cos(w) * 0.14, 0.5 + i * 0.075, v + Math.sin(w) * 0.14, { sy: 1.5 }); } }
  // ein runder Tisch mit zwei Stühlen links und rechts, eine Decke und eine kleine Blume
  function tisch(S, Q, u, v, farbe, frei) {
    S.ort(0, 0, 0); S.W(0.2, 0.24, 0.04, 0x4a3222, u, 0.02, v, null, 14).W(0.045, 0.045, 0.76, 0x4a3222, u, 0.4, v, null, 8).W(0.44, 0.44, 0.03, 0x8a5a33, u, 0.78, v, null, 22).W(0.45, 0.45, 0.012, 0xfffaf0, u, 0.805, v, null, 22).W(0.452, 0.46, 0.09, farbe, u, 0.76, v, null, 22);
    if (!frei) S.W(0.035, 0.045, 0.12, 0xdfeaf2, u, 0.87, v - 0.22, null, 10).W(0.006, 0.006, 0.16, 0x3f8f3a, u, 0.98, v - 0.22, null, 5).Ku(0.04, 0xe84393, u, 1.07, v - 0.22).Ku(0.018, 0xf5c518, u, 1.075, v - 0.19);
    S.ort(u + 0.76, v, 0); TISCH.stuhlFuer(S, 0, 0, farbe); S.ort(u - 0.76, v, Math.PI); TISCH.stuhlFuer(S, 0, 0, farbe); S.ort(0, 0, 0);
    hart(Q, u, v, 2.0, 0.9);
  }
  function theke(S, Q, u, v, b, vorn, platte) {
    S.K(b, 0.98, 0.6, vorn, u, 0.49, v).K(b + 0.1, 0.06, 0.74, platte, u, 1.01, v).K(b, 0.1, 0.62, 0x3a2a1c, u, 0.05, v);
    for (var i = 0; i < Math.round(b / 0.55); i++) S.K(0.42, 0.6, 0.03, platte, u - b / 2 + (i + 0.5) * b / Math.round(b / 0.55), 0.55, v + 0.305);
    hart(Q, u, v - 0.6, b + 0.1, 1.9);
  }
  // die Kasse
  function kasse(S, u, v) { S.K(0.34, 0.16, 0.3, 0x8a3a2c, u, 1.12, v).K(0.3, 0.16, 0.06, 0xb0563a, u, 1.27, v - 0.08, { rx: -0.3 }).K(0.2, 0.07, 0.02, 0xd6f0c0, u, 1.31, v - 0.03, { rx: -0.3 }).Ku(0.025, 0xd4af37, u + 0.2, 1.14, v); }

  // Das Gebäck: kleine Formen, liegen in der Auslage und in der Hand
  function gebaeck(S, form, x, y, z, m) {
    m = m || 1;
    if (form === 'brezel') { S.R(0.05 * m, 0.014 * m, 0xa8622a, x - 0.035 * m, y, z, { rx: Math.PI / 2 }).R(0.05 * m, 0.014 * m, 0xa8622a, x + 0.035 * m, y, z, { rx: Math.PI / 2 }).K(0.03 * m, 0.022 * m, 0.03 * m, 0xfff6e0, x, y + 0.012 * m, z + 0.02 * m); }
    else if (form === 'schnecke') { S.W(0.075 * m, 0.08 * m, 0.045 * m, 0xc98a4a, x, y, z, null, 14).R(0.045 * m, 0.009 * m, 0xfffaf0, x, y + 0.026 * m, z, { rx: Math.PI / 2 }).R(0.018 * m, 0.009 * m, 0xfffaf0, x, y + 0.026 * m, z, { rx: Math.PI / 2 }); }
    else if (form === 'keks') { S.R(0.05 * m, 0.016 * m, 0xe0b070, x, y, z, { rx: Math.PI / 2 }).K(0.036 * m, 0.036 * m, 0.036 * m, 0x5a3420, x - 0.03 * m, y, z + 0.045 * m).K(0.036 * m, 0.036 * m, 0.036 * m, 0x5a3420, x + 0.03 * m, y, z + 0.045 * m); }
    else if (form === 'honigbrot') S.K(0.13 * m, 0.026 * m, 0.1 * m, 0xb5733a, x, y, z).K(0.118 * m, 0.01, 0.088 * m, 0xf0a81e, x, y + 0.017 * m, z);
    else if (form === 'brot') { S.Ku(0.13 * m, 0xb5733a, x, y + 0.03 * m, z, { sy: 0.62, sz: 1.35 }).K(0.02 * m, 0.01, 0.16 * m, 0xe6bf88, x - 0.04 * m, y + 0.105 * m, z, { ry: 0.5 }).K(0.02 * m, 0.01, 0.16 * m, 0xe6bf88, x + 0.04 * m, y + 0.105 * m, z, { ry: 0.5 }); }
    else if (form === 'apfel') S.Ku(0.055 * m, 0xc4161c, x, y + 0.045, z).W(0.007, 0.007, 0.16, 0xe8d8b0, x, y - 0.04, z, null, 5);
    else if (form === 'watte') { S.W(0.007, 0.007, 0.24, 0xffffff, x, y - 0.02, z, null, 5).Ku(0.09 * m, 0xffd0e4, x, y + 0.14, z, { sy: 1.15 }).Ku(0.065 * m, 0xffc0da, x + 0.05 * m, y + 0.11, z).Ku(0.065 * m, 0xffdcec, x - 0.05 * m, y + 0.16, z); }
    else if (form === 'herz') { [-1, 1].forEach(function (s) { S.W(0.05 * m, 0.05 * m, 0.02, 0x8a4a22, x + s * 0.035 * m, y + 0.09, z, { rx: Math.PI / 2 }, 14).K(0.1 * m, 0.1 * m, 0.02, 0x8a4a22, x + s * 0.004, y + 0.055, z, { rz: Math.PI / 4 }); }); S.K(0.09 * m, 0.014, 0.024, 0xfffaf0, x, y + 0.085, z).Ku(0.012, 0xe84393, x, y + 0.045, z + 0.012); }
    else if (form === 'stange') S.W(0.035 * m, 0.035 * m, 0.55 * m, 0xc98a4a, x, y, z, { rx: 0.18 }, 8);
  }
  var EINRICHTEN = {
    baeckerei: function (S, Q) {
      var b = Q.b, t = Q.t, i, j, tv = -t / 2 + 1.75;
      schale(S, Q, { wand: 0xf8e8c4, holz: 0xc99a62, leiste: 0x8a5a33 });
      theke(S, Q, -0.9, tv, b - 3.4, 0xb98552, 0xe9d2a6); kasse(S, b / 2 - 3.1, tv);
      // die gläserne Auslage mit Gebäck
      var ab = b - 4.9, au = -0.9 - 0.65; S.K(ab, 0.03, 0.5, 0xfff6e0, au, 1.06, tv).K(ab, 0.03, 0.34, 0xfff6e0, au, 1.3, tv - 0.06); [-1, 0, 1].forEach(function (s) { S.K(0.03, 0.34, 0.5, 0xd4af37, au + s * ab / 2, 1.2, tv); });
      for (i = 0; i < Math.floor(ab / 0.22); i++) { var gx = au - ab / 2 + 0.16 + i * 0.22; gebaeck(S, ['brezel', 'schnecke', 'keks'][Math.floor(i / 3) % 3], gx, 1.1, tv + 0.13); gebaeck(S, ['schnecke', 'keks', 'brezel'][Math.floor(i / 3) % 3], gx, 1.34, tv + 0.0); }
      // Regal mit Broten an der Rückwand
      for (j = 0; j < 3; j++) { S.K(4.6, 0.05, 0.42, 0x8a5a33, -1.0, 1.15 + j * 0.52, -t / 2 + 0.24); for (i = 0; i < 13; i++) { if (j === 0) gebaeck(S, 'brot', -3.1 + i * 0.35, 1.25, -t / 2 + 0.25, 0.95); else if (j === 1) gebaeck(S, i % 4 === 3 ? 'schnecke' : 'brot', -3.1 + i * 0.35, 1.76, -t / 2 + 0.25, i % 4 === 3 ? 1.4 : 0.85); else S.Ku(0.085, 0xd9a05a, -3.1 + i * 0.35, 2.27, -t / 2 + 0.25, { sy: 0.7 }); } }
      [-3.3, 1.3].forEach(function (u) { S.K(0.06, 2.3, 0.42, 0x8a5a33, u, 1.2, -t / 2 + 0.24); });
      // der Backofen mit Glut
      S.K(1.7, 2.1, 0.8, 0xa9563c, b / 2 - 1.2, 1.05, -t / 2 + 0.42).K(1.85, 0.12, 0.92, 0xd8cfbd, b / 2 - 1.2, 2.14, -t / 2 + 0.42).K(1.0, 0.62, 0.06, 0x2a1c12, b / 2 - 1.2, 1.25, -t / 2 + 0.83).K(0.82, 0.44, 0.07, 0xff9a3c, b / 2 - 1.2, 1.25, -t / 2 + 0.83).K(1.1, 0.06, 0.16, 0x4a4a4a, b / 2 - 1.2, 0.88, -t / 2 + 0.88).W(0.2, 0.24, 0.85, 0xa9563c, b / 2 - 1.2, 2.6, -t / 2 + 0.35, null, 10); hart(Q, b / 2 - 1.2, -t / 2 + 0.5, 1.8, 1.0);
      // ein Korb mit langen Broten und Mehlsäcke
      S.W(0.24, 0.19, 0.5, 0xb98a50, -b / 2 + 0.5, 0.25, 0.4, null, 12); for (i = 0; i < 5; i++) gebaeck(S, 'stange', -b / 2 + 0.42 + (i % 3) * 0.08, 0.6, 0.32 + (i % 2) * 0.12); hart(Q, -b / 2 + 0.5, 0.4, 0.6, 0.6);
      [0, 0.5].forEach(function (q) { S.Ku(0.27, 0xefe4cf, b / 2 - 0.45, 0.28, -0.6 + q, { sy: 1.15 }).K(0.16, 0.12, 0.16, 0xd8c8a8, b / 2 - 0.45, 0.6, -0.6 + q); }); hart(Q, b / 2 - 0.45, -0.35, 0.6, 1.1);
      tisch(S, Q, Q.tisch[0], Q.tisch[1], 0xd9a25a); lampe(S, -1.8, 0.3, 0xc0562f); lampe(S, 1.6, 0.3, 0xc0562f);
    },
    eis: function (S, Q) {
      var b = Q.b, t = Q.t, i, tv = -t / 2 + 1.75;
      schale(S, Q, { wand: 0xfdf0ec, holz: 0x8fd6d0, leiste: 0xffffff, fliesen: [0xffffff, 0xbfe9e4] });
      theke(S, Q, -0.5, tv, b - 2.6, 0xf6a9bd, 0xffffff); kasse(S, b / 2 - 2.3, tv);
      // die Wannen mit den Eissorten, schräg wie in einer echten Eisdiele
      SORTEN.forEach(function (s, k) { var u = -b / 2 + 1.35 + k * 0.56; S.K(0.5, 0.1, 0.5, 0xdfe6ea, u, 1.09, tv, { rx: 0.12 }).Ku(0.2, s.farbe, u - 0.05, 1.15, tv, { sy: 0.5, sz: 1.05 }).Ku(0.13, s.farbe, u + 0.1, 1.17, tv + 0.08, { sy: 0.6 }); });
      // Türme aus Waffeln
      [0, 1, 2].forEach(function (k) { for (i = 0; i < 5; i++) S.W(0.055, 0.02, 0.14, 0xe0a860, b / 2 - 2.9 + k * 0.14, 1.12 + i * 0.05, tv - 0.12, { rx: Math.PI }, 9); });
      // hinten: ein riesiges Eis an der Wand, Streuselgläser
      var gx = 1.5; S.W(0.3, 0.02, 0.95, 0xe0a860, gx, 1.55, -t / 2 + 0.2, null, 14).Ku(0.31, 0xf28a9c, gx, 2.1, -t / 2 + 0.22, { sz: 0.6 }).Ku(0.27, 0xf6e3a0, gx - 0.2, 2.38, -t / 2 + 0.22, { sz: 0.6 }).Ku(0.27, 0x9fe0c0, gx + 0.2, 2.38, -t / 2 + 0.22, { sz: 0.6 }).Ku(0.08, 0xd6302a, gx, 2.7, -t / 2 + 0.24);
      S.K(3.2, 0.05, 0.3, 0xffffff, -1.7, 1.6, -t / 2 + 0.18); for (i = 0; i < 9; i++) S.W(0.09, 0.09, 0.24, [0xf28a9c, 0xf7ec5a, 0x6fbdf0, 0x6b3f22, 0x9fe0c0][i % 5], -3.1 + i * 0.35, 1.75, -t / 2 + 0.18, null, 12).W(0.095, 0.095, 0.04, 0xffffff, -3.1 + i * 0.35, 1.89, -t / 2 + 0.18, null, 12);
      for (i = 0; i < 6; i++) S.K(b / 6 * 0.5, 0.3, 0.03, [0xf28a9c, 0xffffff][i % 2], -b / 2 + (i + 0.5) * b / 6, 2.72, -t / 2 + 0.03);
      tisch(S, Q, Q.tisch[0], Q.tisch[1], 0xf28a9c); pflanze(S, -b / 2 + 0.45, t / 2 - 0.6); hart(Q, -b / 2 + 0.45, t / 2 - 0.6, 0.6, 0.6); lampe(S, -1.5, 0.2, 0x4fb6b2); lampe(S, 1.5, 0.2, 0xf28a9c);
    },
    cafe: function (S, Q) {
      var b = Q.b, t = Q.t, i, tv = -t / 2 + 1.75;
      schale(S, Q, { wand: 0xf3d9cf, holz: 0x8a3a50, leiste: 0x5a2434 });
      theke(S, Q, -b / 2 + 2.3, tv, 3.8, 0x6b2f40, 0xe9d2c0); kasse(S, -b / 2 + 3.7, tv);
      // Tortenständer
      [[-b / 2 + 0.9, 0xf28a9c, 0xfff6f0], [-b / 2 + 1.6, 0x6b3f22, 0xfff6f0], [-b / 2 + 2.3, 0xf6e3a0, 0xd8386a]].forEach(function (q) { S.W(0.03, 0.07, 0.12, 0xffffff, q[0], 1.1, tv, null, 10).W(0.23, 0.23, 0.02, 0xffffff, q[0], 1.17, tv, null, 18).W(0.18, 0.18, 0.13, q[1], q[0], 1.24, tv, null, 18).W(0.182, 0.182, 0.03, q[2], q[0], 1.315, tv, null, 18); for (var k = 0; k < 6; k++) S.Ku(0.025, 0xd8386a, q[0] + Math.cos(k * 1.047) * 0.13, 1.35, tv + Math.sin(k * 1.047) * 0.13); });
      // Regal mit Tassen, Kaffeemaschine
      [1.5, 1.95].forEach(function (y, j) { S.K(3.4, 0.05, 0.3, 0x5a2434, -b / 2 + 2.1, y, -t / 2 + 0.18); for (i = 0; i < 9; i++) S.W(0.06, 0.05, 0.1, [0xffffff, 0xf28a9c, 0x9fc3de][(i + j) % 3], -b / 2 + 0.6 + i * 0.37, y + 0.075, -t / 2 + 0.18, null, 10); });
      S.K(0.5, 0.42, 0.36, 0xc9ced4, -b / 2 + 3.0, 1.25, tv - 0.05).K(0.44, 0.08, 0.38, 0x3a3a3a, -b / 2 + 3.0, 1.16, tv - 0.04).Ku(0.03, 0xe8413c, -b / 2 + 2.86, 1.38, tv + 0.14);
      // der Kamin mit Feuer, Bilder, Bücher
      var ku = b / 2 - 2.2; S.K(1.7, 1.25, 0.42, 0xb7ae9e, ku, 0.62, -t / 2 + 0.2).K(1.95, 0.12, 0.56, 0x5a3a22, ku, 1.3, -t / 2 + 0.26).K(1.0, 0.8, 0.06, 0x2a1c12, ku, 0.45, -t / 2 + 0.42).W(0.0, 0.13, 0.5, 0xff7a2c, ku - 0.16, 0.38, -t / 2 + 0.48, null, 9).W(0.0, 0.14, 0.62, 0xff9a3c, ku + 0.02, 0.44, -t / 2 + 0.48, null, 9).W(0.0, 0.1, 0.4, 0xffc24a, ku + 0.19, 0.33, -t / 2 + 0.49, null, 9).W(0.0, 0.07, 0.34, 0xffe58a, ku + 0.0, 0.31, -t / 2 + 0.58, null, 8).W(0.05, 0.05, 0.6, 0x6b4a2a, ku, 0.1, -t / 2 + 0.47, { rz: Math.PI / 2 }, 7); hart(Q, ku, -t / 2 + 0.3, 2.0, 0.7);
      bild(S, ku, 2.05, -t / 2 + 0.03, 1.2, 0.85, 0xd4af37, [0xbfe3f5, 0x6fae4a, 0x8a5a33]); bild(S, ku + 1.35, 2.0, -t / 2 + 0.03, 0.6, 0.7, 0x5a3a22, [0xf7e6cf, 0xd8386a, 0xffffff]);
      [-0.6, -0.3, 0.55].forEach(function (q, k) { S.W(0.03, 0.03, 0.18, 0xfffaf0, ku + q, 1.45, -t / 2 + 0.28, null, 8).Ku(0.02, 0xffd45a, ku + q, 1.56, -t / 2 + 0.28); });
      // Teppich und drei Tische
      S.W(1.5, 1.5, 0.014, 0xb0563a, Q.tisch[0], 0.008, Q.tisch[1], null, 30).W(1.3, 1.3, 0.018, 0xe9c9a0, Q.tisch[0], 0.008, Q.tisch[1], null, 30).W(1.12, 1.12, 0.022, 0xb0563a, Q.tisch[0], 0.008, Q.tisch[1], null, 30);
      tisch(S, Q, Q.tisch[0], Q.tisch[1], 0xc76a86); tisch(S, Q, -b / 2 + 1.7, 1.5, 0xc76a86); pflanze(S, b / 2 - 0.5, t / 2 - 0.6); hart(Q, b / 2 - 0.5, t / 2 - 0.6, 0.6, 0.6); lampe(S, Q.tisch[0], Q.tisch[1], 0xb0345a); lampe(S, -b / 2 + 1.7, 0.9, 0xb0345a);
    }
  };
  function baueRaum(Q) {
    var S = new STUBEN.Sammler(), L = LEUTE[Q.art]; Q.g = new THREE.Group(); Q.hart = [];
    Q.tisch = Q.art === 'cafe' ? [Q.b / 2 - 2.2, 0.55] : [Q.b / 2 - 2.0, 1.35];                      // hier sitzt man (mit Lotte)
    S.ort(0, 0, 0); EINRICHTEN[Q.art](S, Q); var m = S.fertig(Q.g, material()); if (m && m.isMesh) { m.receiveShadow = true; m.castShadow = false; }
    Q.g.traverse(function (o) { if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } });
    var tafel = BAU.tafel({ baeckerei: '🥨 Heute frisch: Zimtschnecken', eis: '🍦 Jede Kugel 1 🪙', cafe: '🍰 Torte · Waffeln · Kakao' }[Q.art], 0.36, { farbe: '#3a2a1c' });
    tafel.position.set(Q.art === 'cafe' ? -Q.b / 2 + 2.1 : -0.9, 2.62, -Q.t / 2 + 0.12); Q.g.add(tafel);
    Q.wirt = baueFigur(L.outfit, { helm: false }); Q.wo = [Q.art === 'cafe' ? -Q.b / 2 + 2.6 : 0.6, -Q.t / 2 + 1.05]; Q.wirt.wurzel.position.set(Q.wo[0], 0, Q.wo[1]); Q.wirt.setzeHoehe(0.8, true); Q.g.add(Q.wirt.wurzel);
    Q.g.position.set(Q.H.x, Q.y, Q.H.z); Q.g.rotation.y = Q.H.dreh; Q.g.visible = false; C.szene.add(Q.g);
  }

  // ============================================================
  //  HINEIN UND HINAUS
  // ============================================================
  function rein(Q) {
    var I = ctx.I, p;
    if (!Q.g) baueRaum(Q);
    if (ctx.fuehrt()) { ctx.fuehre(false); ctx.tipp('🐴 Dein Pferd wartet vor der Tür.', 3); }
    R = Q; Q.g.visible = true; if (Q.huelle) Q.huelle.visible = false;
    p = ort(Q, 0, Q.t / 2 - 1.1); I.x = p[0]; I.z = p[1]; I.kurs = Q.H.dreh + Math.PI; I.tempo = 0; raus = 0;
    if (ctx.mitLotte()) { p = ort(Q, -0.9, Q.t / 2 - 0.8); ctx.B.x = p[0]; ctx.B.z = p[1]; ctx.B.kurs = I.kurs; }
    Q.wirt.setzePose('winken'); Q.winkt = 1.8; stelleKamera(true); glocke();
    setzeLotte();
    ctx.tipp(LEUTE[Q.art].name + ': „' + LEUTE[Q.art].gruss + '“' + (lotte && lotte.fest ? ' Da drüben sitzt Lotte!' : ''), 5);
  }
  function glocke() { KERN.ton(1560, 0.35, 'sine', 0.12); KERN.ton(2090, 0.5, 'sine', 0.09, 0.09); }
  function hinaus() {
    if (!R) return; var Q = R, p = ort(Q, 0, Q.H.t / 2 + 1.35), I = ctx.I;
    aufstehen(); R = null; Q.g.visible = false; if (Q.huelle) Q.huelle.visible = true; lotteWeg();
    I.x = p[0]; I.z = p[1]; I.kurs = Q.H.dreh; I.tempo = 0; hinweis = null;
    if (ctx.mitLotte()) { p = ort(Q, -1.0, Q.H.t / 2 + 1.2); ctx.B.x = p[0]; ctx.B.z = p[1]; }
    glocke();
  }
  // die Kamera steht vor der offenen Seite des Raums, hochkant weiter weg und höher
  function stelleKamera() {
    var I = ctx.I, s = window.innerWidth / Math.max(1, window.innerHeight), schmal = Math.max(0, Math.min(1, (1.5 - s) / 0.9)), q = innen(R, I.x, I.z), tisch = sitz ? 1 : 0;
    var u = tisch ? R.tisch[0] : q[0] * (0.35 + 0.5 * schmal), v = tisch ? R.tisch[1] : -0.6 + q[1] * 0.25, weit = tisch ? 3.5 + schmal * 1.6 : R.t / 2 + 4.4 + schmal * 3.4, hoch = tisch ? 2.3 + schmal * 0.4 : 4.7 + schmal * 1.6;
    var p = ort(R, u * (tisch ? 0.9 : 0.8), tisch ? v + weit : weit), b = ort(R, u, v);
    kam.pos.set(p[0], R.y + hoch, p[1]); kam.blick.set(b[0], R.y + (tisch ? 0.85 : 0.9), b[1]); kam.w = R.H.dreh;
  }

  // ---------- Lotte im Laden ----------
  function lotteOrt() { if (FESTE.laeuft()) return null; var s = STAND.daten.stunde; for (var i = 0; i < LOTTE_WO.length; i++) if (s >= LOTTE_WO[i][0] && s < LOTTE_WO[i][1]) return LOTTE_WO[i][2]; return null; }
  // Reitet Lotte mit, kommt sie einfach mit herein. Sonst sitzt sie zu ihrer Zeit schon am Tisch
  function setzeLotte() {
    lotteWeg();
    if (ctx.mitLotte()) { lotte = { f: ctx.freundin, mit: true }; return; }
    if (lotteOrt() !== R.art) return;
    lotte = { f: holeLotte(), fest: true }; platziere(lotte.f, -1); lotte.f.wurzel.visible = true;
  }
  function holeLotte() { if (!lotteF) { lotteF = baueFigur(LOTTE_AN, { helm: false }); lotteF.wurzel.visible = false; C.szene.add(lotteF.wurzel); } return lotteF; }
  function lotteWeg() { if (lotteF && !FESTE.laeuft()) lotteF.wurzel.visible = false; lotte = null; }
  // seite −1 = linker Stuhl, 1 = rechter Stuhl
  function platziere(f, seite) {
    var p = ort(R, R.tisch[0] + seite * 0.74, R.tisch[1]); f.wurzel.position.set(p[0], R.y, p[1]); f.wurzel.rotation.y = R.H.dreh - seite * Math.PI / 2;
    f.gehe(0, 0); f.setzePose('tischSitz', true); return p;
  }

  // ============================================================
  //  AM TISCH
  // ============================================================
  var essen = null, satz = null;
  function setzen() {
    var I = ctx.I, p = platziere(ctx.ich, 1);
    I.tempo = 0; I.x = p[0]; I.z = p[1]; I.kurs = R.H.dreh - Math.PI / 2; eisWeg(); sitz = { t: 0, weg: 0 };
    if (lotte && lotte.mit) { p = platziere(lotte.f, -1); ctx.B.x = p[0]; ctx.B.z = p[1]; ctx.B.kurs = R.H.dreh + Math.PI / 2; }
    KERN.ton(180, 0.08, 'triangle', 0.1); stelleKamera();
  }
  function aufstehen() {
    textWeg(); essenWeg(); if (!sitz) return; sitz = null;
    var I = ctx.I, p = ort(R, R.tisch[0] + (R.art === 'cafe' ? -0.2 : -0.4), R.tisch[1] + 1.15); I.x = p[0]; I.z = p[1]; I.kurs = R.H.dreh;
    ctx.ich.setzePose('steh', true); ctx.ich.setzeHoehe(0.8, true);
    if (lotte && lotte.mit) { lotte.f.setzePose('steh', true); lotte.f.setzeHoehe(0.8, true); p = ort(R, R.tisch[0] - 1.4, R.tisch[1] + 1.1); ctx.B.x = p[0]; ctx.B.z = p[1]; }
  }
  // Was auf dem Tisch steht: für dich rechts, für Lotte links
  function speise(S, form, u, z, rest) {
    var y = 0.812;
    if (form === 'kakao') { S.W(0.075, 0.07, 0.012, 0xffffff, u, y + 0.006, z, null, 18).W(0.045, 0.035, 0.085, 0xf28a9c, u, y + 0.052, z, null, 14).W(0.04, 0.04, 0.004, 0x6b3f22, u, y + 0.094, z, null, 14).R(0.024, 0.007, 0xf28a9c, u, y + 0.055, z + 0.055, { ry: Math.PI / 2 }); if (rest > 1) S.Ku(0.034, 0xfffaf0, u, y + 0.102, z, { sy: 0.7 }); }
    else if (form === 'saft') { S.W(0.036, 0.03, 0.12, 0xdfeaf2, u, y + 0.06, z, null, 12).W(0.031, 0.027, 0.09 * Math.max(0.15, rest / 4), 0xf0c040, u, y + 0.055, z, null, 12).W(0.005, 0.005, 0.19, 0xe84393, u + 0.012, y + 0.1, z, { rz: -0.16 }, 6); }
    else {
      S.W(0.12, 0.09, 0.014, 0xffffff, u, y + 0.007, z, null, 20); S.K(0.012, 0.006, 0.14, 0xc9ced4, u, y + 0.004, z + 0.15, { ry: Math.PI / 2 });
      if (form === 'torte') for (var i = 0; i < rest; i++) S.K(0.035, 0.075, 0.09 - i * 0.012, 0xf7d9a8, u - 0.055 + i * 0.036, y + 0.052, z).K(0.036, 0.02, 0.092 - i * 0.012, 0xd8386a, u - 0.055 + i * 0.036, y + 0.055, z).K(0.036, 0.016, 0.094 - i * 0.012, 0xffe3ee, u - 0.055 + i * 0.036, y + 0.096, z).Ku(0.013, 0xd8386a, u - 0.055 + i * 0.036, y + 0.11, z);
      if (form === 'waffel') for (var k = 0; k < rest; k++) { var w = k * Math.PI / 2 + 0.78; S.K(0.07, 0.022, 0.07, 0xd9a05a, u + Math.cos(w) * 0.052, y + 0.026, z + Math.sin(w) * 0.052).K(0.072, 0.024, 0.008, 0xb5783a, u + Math.cos(w) * 0.052, y + 0.0265, z + Math.sin(w) * 0.052).Ku(0.014, 0xb01c3a, u + Math.cos(w) * 0.045, y + 0.045, z + Math.sin(w) * 0.045); }
    }
  }
  function essenMalen() {
    if (essen.g) { R.g.remove(essen.g); essen.g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); }
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0); essen.g = new THREE.Group();
    speise(S, essen.was.form, R.tisch[0] + 0.27, R.tisch[1], essen.rest); if (lotte) speise(S, essen.fuerLotte.form, R.tisch[0] - 0.27, R.tisch[1], Math.max(1, Math.min(4, essen.rest + 1)));
    S.fertig(essen.g, material()); R.g.add(essen.g);
  }
  function essenWeg() { if (essen && essen.g && R) { R.g.remove(essen.g); essen.g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); } essen = null; }
  function bestellen() {
    var html = '<div class="klein">Café Himbeere</div><h2>☕ Was möchtest du?</h2><div class="grossPunkte">🪙 ' + STAND.daten.muenzen + ' Münzen</div>', k = KARTE.map(function (W) {
      return { text: W.bild + ' ' + W.name + ' · ' + W.preis + ' 🪙', klasse: 'zweit', aktion: function () {
        if (!STAND.zahle(W.preis)) { KERN.meldung('Das kostet ' + W.preis + ' 🪙. So viele Münzen hast du nicht.', 'knapp'); return; }
        ctx.zu(); KERN.klang('gut'); essenWeg(); essen = { was: W, rest: 4, fuerLotte: KARTE[(KARTE.indexOf(W) + 1) % KARTE.length] }; essenMalen(); R.wirt.setzePose('winken'); R.winkt = 1.4;
        ctx.tipp('Frau Himbeer: „Bitte sehr! Lasst es euch schmecken.“', 4);
      } };
    });
    k.push({ text: 'Doch nichts', aktion: function () { ctx.zu(); } }); ctx.karte(html, k);
  }
  function beissen() {
    if (!essen || sitz.kaut > 0) return;
    sitz.kaut = 1.3; ctx.ich.setzePose('tischIss'); if (lotte) lotte.f.setzePose('tischIss'); essen.rest--;
    KERN.ton(essen.was.form === 'kakao' || essen.was.form === 'saft' ? 420 : 240, 0.08, 'triangle', 0.1, 0.5);
    if (essen.rest <= 0) { var W = essen.was; essenWeg(); d().satt = heute(); STAND.speichere(); KERN.klang('perfekt'); ctx.tipp(lotte ? 'Lotte: „' + W.gut + '“' : 'Mmmh, das war lecker!', 4.5); }
    else essenMalen();
  }
  // Mit Lotte reden: Sie erzählt, du suchst eine Antwort aus
  function reden() {
    if (satz) return; var x = d(), T = REDEN_MIT[x.reden % REDEN_MIT.length]; x.reden++; STAND.speichere(); satz = T; lotte.f.setzePose('tischRedet');
    zeigeText('Lotte', T.t, T.w.map(function (w) { return [w[0], function () { antwort(w); }]; }));
  }
  function antwort(w) {
    var x = d(), neu = false; if (x.tag.t !== heute()) { x.tag.t = heute(); x.tag.n = 0; }
    if (x.tag.n < REDEN_JE_TAG && kinder()) { x.tag.n++; neu = PERSONEN.freund('lotte', 3); } STAND.speichere(); KERN.klang(neu ? 'perfekt' : 'gut'); if (neu) KERN.meldung('Ein neues ❤️ mit Lotte!', 'perfekt');
    ctx.ich.setzePose('tischRedet'); if (sitz) sitz.kaut = 1.6;
    zeigeText('Lotte ' + PERSONEN.herzText('lotte'), w[1], [['Weiter', function () { textWeg(); if (lotte) lotte.f.setzePose('tischSitz'); }]]);
  }
  // Der Textkasten unten im Bild, mit großen Knöpfen (wie bei der Übernachtungsparty)
  var kasten = null;
  function zeigeText(kopf, text, wahl) {
    if (!kasten) { kasten = document.createElement('div'); kasten.id = 'stadtText'; document.body.appendChild(kasten); }
    kasten.innerHTML = (kopf ? '<b></b>' : '') + '<p></p><div class="antwort"></div>'; if (kopf) kasten.querySelector('b').textContent = kopf; kasten.querySelector('p').textContent = text; kasten.className = 'da';
    var W = kasten.querySelector('.antwort');
    (wahl || []).forEach(function (w) { var b = document.createElement('button'); b.type = 'button'; b.textContent = w[0]; b.addEventListener('click', function () { KERN.ton(560, 0.06, 'triangle', 0.1); w[1](); }); W.appendChild(b); });
  }
  function textWeg() { satz = null; if (kasten) kasten.className = ''; }

  // ============================================================
  //  EINKAUFEN
  // ============================================================
  function baecker() {
    var x = d(), html = '<div class="klein">Bäckerei Korn</div><h2>🥨 Frisch gebacken</h2><div class="grossPunkte">🪙 ' + STAND.daten.muenzen + ' Münzen</div>';
    var k = GEBAECK.map(function (W) {
      var schon = W.was === 'hof' && x.tuete === heute();
      return { text: (schon ? '✔ ' : W.bild + ' ') + W.name + ' · ' + W.preis + ' 🪙', klasse: 'zweit', aktion: function () {
        if (schon) { KERN.meldung('Heute hast du schon Brötchen geschickt.', 'knapp'); return; }
        if (!STAND.zahle(W.preis)) { KERN.meldung('Das kostet ' + W.preis + ' 🪙. So viele Münzen hast du nicht.', 'knapp'); return; }
        ctx.zu(); KERN.klang('perfekt');
        if (W.was === 'hof') { x.tuete = heute(); PERSONEN.STECKBRIEFE.forEach(function (b) { if (!b.gast) PERSONEN.freund(b.id, 2); }); STAND.speichere(); ctx.tipp('Bäckermeister Korn: „Die bringt mein Lehrling gleich zum Hof. Da werden sich alle freuen!“', 5); }
        else { inDieHand({ form: W.form, rest: 3 }); ctx.tipp('Bäckermeister Korn: „Lass es dir schmecken!“', 3.5); }
      } };
    });
    k.push({ text: 'Danke, tschüss!', aktion: function () { ctx.zu(); } }); ctx.karte(html, k);
  }
  // Eis: erst Waffel oder Becher, dann bis zu drei Kugeln
  function eisfrau(kugeln, becher) {
    kugeln = kugeln || [];
    if (becher === undefined) { ctx.karte('<div class="klein">Eisdiele Schleck</div><h2>🍦 Waffel oder Becher?</h2><div class="details">Jede Kugel kostet 1 🪙. Du hast ' + STAND.daten.muenzen + ' 🪙.</div>', [{ text: '🍦 Waffel', aktion: function () { eisfrau([], false); } }, { text: '🍨 Becher', aktion: function () { eisfrau([], true); } }, { text: 'Heute kein Eis', klasse: 'zweit', aktion: function () { ctx.zu(); } }]); return; }
    var punkte = kugeln.map(function (s) { return '<span style="display:inline-block;width:34px;height:34px;border-radius:50%;margin:0 3px;border:2px solid rgba(0,0,0,.15);background:#' + ('00000' + s.farbe.toString(16)).slice(-6) + '"></span>'; }).join('');
    var k = kugeln.length < 3 ? SORTEN.map(function (s) { return { text: s.name, klasse: 'zweit', aktion: function () { KERN.ton(500 + kugeln.length * 120, 0.09, 'triangle', 0.14); eisfrau(kugeln.concat([s]), becher); } }; }) : [];
    if (kugeln.length) k.unshift({ text: '✔ Fertig (' + kugeln.length + ' 🪙)', aktion: function () {
      if (!STAND.zahle(kugeln.length)) { KERN.meldung('So viele Münzen hast du nicht.', 'knapp'); return; }
      ctx.zu(); KERN.klang('perfekt'); TERMINE.erlebt('eis'); inDieHand({ kugeln: kugeln.slice(), becher: becher, rest: kugeln.length * 2 });
      ctx.tipp(lotte && kugeln.length === 3 ? 'Lotte: „Drei Kugeln! Da musst du aber schnell schlecken.“' : 'Frau Schleck: „Bitte schön! Schnell schlecken, sonst tropft es.“', 4);
    } });
    k.push({ text: 'Doch nicht', klasse: 'zweit', aktion: function () { ctx.zu(); } });
    ctx.karte('<div class="klein">Eisdiele Schleck · ' + (becher ? 'Becher' : 'Waffel') + '</div><h2>' + (kugeln.length ? kugeln.length === 3 ? 'Drei Kugeln, wow!' : 'Noch eine Kugel?' : 'Welche Sorte?') + '</h2><div class="details" style="min-height:40px">' + punkte + '</div>', k);
  }

  // ---------- Etwas in der Hand: Eis oder Gebäck. Man nimmt es mit hinaus und isst es unterwegs ----------
  function inDieHand(was) { eisWeg(); eis = was; eis.t = 0; eis.g = new THREE.Group(); if (!was.form) eis.g.scale.setScalar(0.72); ctx.ich.gelenke.handR.add(eis.g); eisMalen(); }
  function eisMalen() {
    while (eis.g.children.length) { var o = eis.g.children[0]; eis.g.remove(o); o.geometry.dispose(); }
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    if (eis.form) gebaeck(S, eis.form, 0, 0.045, 0.03, 0.75 + eis.rest * 0.18);
    else {
      if (eis.becher) S.W(0.06, 0.042, 0.075, 0xffffff, 0, 0.035, 0, null, 14).W(0.061, 0.055, 0.02, 0xf28a9c, 0, 0.045, 0, null, 14); else S.W(0.042, 0.006, 0.15, 0xe0a860, 0, 0.0, 0, null, 12).W(0.045, 0.043, 0.022, 0xc98a3c, 0, 0.07, 0, null, 12);
      eis.kugeln.slice(0, Math.ceil(eis.rest / 2)).forEach(function (s, i) { S.Ku(0.05 * (i === Math.ceil(eis.rest / 2) - 1 && eis.rest % 2 ? 0.72 : 1), s.farbe, 0, 0.11 + i * 0.066, 0); });
    }
    S.fertig(eis.g, material());
  }
  function eisWeg() { if (!eis) return; if (eis.g.parent) eis.g.parent.remove(eis.g); eis.g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); eis = null; }
  function schlecken() {
    if (!eis) return; eis.rest--; KERN.ton(eis.form ? 230 : 640, 0.07, 'triangle', 0.1, 0.35); ctx.pose('eisSchlecken', 1.1);
    if (eis.rest <= 0) { var f = eis.form; eis.fertig = 1.1; if (lotte || ctx.mitLotte()) ctx.tipp('Lotte: „' + (f ? 'Du hast Krümel an der Nase!' : 'Deine Zunge ist ganz bunt!') + '“', 3.5); KERN.klang('gut'); } else eisMalen();
  }
  function haelt() { return eis ? 'eisHalten' : null; }

  // ============================================================
  //  JEDES BILD
  // ============================================================
  function start(c) { ctx = c; beende(); FESTE.start(c, API); }
  function ende() {
    if (!ctx) return; FESTE.ende(); if (R) { textWeg(); essenWeg(); sitz = null; R.g.visible = false; if (R.huelle) R.huelle.visible = true; R = null; }
    ctx.ich.setzePose('steh', true); ctx.ich.setzeHoehe(0.8, true); eisWeg(); textWeg(); lotteWeg(); LAND.blickFrei(0, 0, 0, 0); ctx = null;
  }
  // Zurück-Taste: erst aufstehen, dann hinausgehen. true = es gab etwas zu beenden
  function beende() { if (!ctx) return false; if (sitz) { aufstehen(); return true; } if (R) { hinaus(); return true; } return FESTE.beende(); }
  function besetzt() { return !!sitz || FESTE.besetzt(); }

  // zu Fuß unterwegs. Gibt { aktion, zweit, drin } zurück
  function fuss(dt, I) {
    var out = { aktion: null, zweit: [], drin: false };
    if (eis) {
      if (eis.fertig) { eis.fertig -= dt; if (eis.fertig <= 0) eisWeg(); }
      else if (I.poseZeit <= 0) out.zweit.push({ text: eis.form ? '😋 Abbeißen' : '👅 Schlecken', tun: schlecken });
    }
    if (R) {
      var q = innen(R, I.x, I.z), beiTheke = q[1] < -R.t / 2 + 3.2 && Math.abs(q[0] - R.wo[0]) < 2.6, amTisch = Math.hypot(q[0] - R.tisch[0], q[1] - R.tisch[1]) < 1.75;
      out.drin = true;
      // einfach zur Tür hinauslaufen geht auch
      if (q[1] > R.t / 2 - 0.62 && Math.abs(q[0]) < 0.8 && I.tempo > 1.5 && Math.cos(I.kurs - R.H.dreh) > 0.7) { raus += dt; if (raus > 0.2) { hinaus(); return out; } } else raus = 0;
      if (beiTheke && R.art === 'baeckerei') out.aktion = { text: '🥨 Einkaufen', tun: baecker };
      else if (beiTheke && R.art === 'eis') out.aktion = { text: '🍦 Eis aussuchen', tun: function () { eisfrau(); } };
      else if (amTisch) out.aktion = { text: lotte ? '🪑 Zu Lotte setzen' : '🪑 Hinsetzen', tun: setzen };
      else if (beiTheke) out.aktion = { text: '💬 Frau Himbeer', tun: function () { ctx.tipp('Frau Himbeer: „Such dir einen Tisch aus, ich komme gleich zu dir.“', 4); } };
      if (amTisch && beiTheke && R.art !== 'cafe') out.zweit.push({ text: '🪑 Hinsetzen', tun: setzen });
      out.zweit.push({ text: '🚪 Hinausgehen', tun: hinaus }); return out;
    }
    for (var a in raeume) { var Q = raeume[a]; if (Math.hypot(I.x - Q.tuer[0], I.z - Q.tuer[1]) < TUER_NAH) { out.aktion = { text: { baeckerei: '🥨 In die Bäckerei', eis: '🍦 In die Eisdiele', cafe: '☕ Ins Café' }[a], tun: (function (r) { return function () { rein(r); }; })(Q) }; return out; } }
    var F = FESTE.fuss(dt, I); if (F) { if (F.aktion) out.aktion = F.aktion; out.zweit = out.zweit.concat(F.zweit || []); }
    return out;
  }
  // am Tisch (oder beim Fest: js/feste.js)
  function spiel(dt, ex, ez, st, zeit) {
    if (!sitz) return FESTE.spiel(dt, ex, ez, st, zeit);
    var out = { aktion: null, zweit: [], hinweis: null }, I = ctx.I; sitz.t += dt; I.tempo = 0;
    if (sitz.kaut > 0) { sitz.kaut -= dt; if (sitz.kaut <= 0) { ctx.ich.setzePose('tischSitz'); if (lotte && !satz) lotte.f.setzePose('tischSitz'); } }
    ctx.ich.bewege(dt); if (lotte) lotte.f.bewege(dt);
    // kräftig am Knüppel ziehen = aufstehen
    if (st > 0.6 && !satz) { sitz.weg += dt; if (sitz.weg > 0.35) { aufstehen(); return out; } } else sitz.weg = 0;
    if (satz) return out;
    if (essen) out.aktion = { text: essen.was.form === 'kakao' || essen.was.form === 'saft' ? '😋 Trinken' : '😋 Essen', tun: beissen };
    else if (R.art === 'cafe') out.aktion = { text: '📜 Bestellen', tun: bestellen };
    else if (lotte) out.aktion = { text: '💬 Mit Lotte reden', tun: reden };
    if (lotte && (essen || R.art === 'cafe')) out.zweit.push({ text: '💬 Mit Lotte reden', tun: reden });
    out.zweit.push({ text: '🧍 Aufstehen', tun: aufstehen });
    return out;
  }
  function schritt(dt, zeit, x, z) {
    if (!ctx) return; uhr = zeit;
    var s = STAND.daten.stunde, W = R && R.wirt; licht.value = s >= 18.5 || s < 6.5 ? 0.5 : 0.1;
    if (eis) eis.g.rotation.x = -(ctx.ich.gelenke.armR.rotation.x + ctx.ich.gelenke.ellR.rotation.x);          // das Eis bleibt aufrecht, egal wie der Arm steht
    if (R) {
      stelleKamera(); if (R.winkt > 0) { R.winkt -= dt; if (R.winkt <= 0) W.setzePose('steh'); }
      var q = innen(R, x, z); W.wurzel.rotation.y += (Math.atan2(q[0] - R.wo[0], q[1] - R.wo[1]) - W.wurzel.rotation.y) * Math.min(1, dt * 3); W.bewege(dt);
      if (lotte && lotte.fest && !sitz) { if (!lotte.wink && Math.hypot(q[0] - R.tisch[0], q[1] - R.tisch[1]) < 4) { lotte.wink = 2; lotte.f.setzePose('tischRedet'); } if (lotte.wink > 0) { lotte.wink -= dt; if (lotte.wink <= 0) { lotte.wink = -1; lotte.f.setzePose('tischSitz'); } } lotte.f.bewege(dt); }
    }
    FESTE.schritt(dt, zeit, x, z);
  }
  function kamera() { return R ? kam : FESTE.kamera(); }
  function hud() { return FESTE.hud(); }
  function bodenY(x, z) { if (!R) return FESTE.boden(x, z); var q = innen(R, x, z); return Math.abs(q[0]) < R.b / 2 + 0.2 && Math.abs(q[1]) < R.t / 2 + 0.2 ? R.y - C.hoehe(x, z) : 0; }

  // Wände: Von draußen kommt man nur durch die Tür hinein, drinnen halten einen Wände und Möbel auf
  function schieb(q, r, rad) {
    var nx = Math.max(r[0], Math.min(r[2], q[0])), nz = Math.max(r[1], Math.min(r[3], q[1])), dx = q[0] - nx, dz = q[1] - nz, e = Math.hypot(dx, dz);
    if (e >= rad) return false;
    if (e > 1e-4) { q[0] = nx + dx / e * rad; q[1] = nz + dz / e * rad; return true; }
    var a = q[0] - r[0], b = r[2] - q[0], c = q[1] - r[1], f = r[3] - q[1], m = Math.min(a, b, c, f);
    if (m === a) q[0] = r[0] - rad; else if (m === b) q[0] = r[2] + rad; else if (m === c) q[1] = r[1] - rad; else q[1] = r[3] + rad; return true;
  }
  function grenze(r, rad) {
    var a, Q, q, p, i, mein = ctx && (r === ctx.I || r === ctx.B);
    for (a in raeume) {
      Q = raeume[a]; if (Math.abs(r.x - Q.H.x) > 9 || Math.abs(r.z - Q.H.z) > 9) continue;
      q = innen(Q, r.x, r.z);
      if (R === Q && mein) {
        for (i = 0; i < Q.hart.length; i++) schieb(q, Q.hart[i], 0.28);
        q[0] = Math.max(-Q.b / 2 + 0.35, Math.min(Q.b / 2 - 0.35, q[0])); q[1] = Math.max(-Q.t / 2 + 0.35, Math.min(Q.t / 2 - 0.4, q[1]));
      } else if (!schieb(q, [-Q.H.b / 2, -Q.H.t / 2, Q.H.b / 2, Q.H.t / 2], Math.max(0.3, rad || 0.3))) continue;
      p = ort(Q, q[0], q[1]); r.x = p[0]; r.z = p[1];
    }
    if (typeof FESTE !== 'undefined') FESTE.grenze(r, rad);
  }

  var API = { baue: baue, start: start, ende: ende, beende: beende, besetzt: besetzt, fuss: fuss, spiel: spiel, schritt: schritt, kamera: kamera, hud: hud, bodenY: bodenY, grenze: grenze, haelt: haelt, drin: function () { return R ? R.art : null; }, lotteOrt: lotteOrt, holeLotte: holeLotte,
    zeigeText: zeigeText, textWeg: textWeg, inDieHand: inDieHand, material: material, raeume: function () { return raeume; }, rein: function (a) { rein(raeume[a]); }, ort: ort };
  return API;
})();
