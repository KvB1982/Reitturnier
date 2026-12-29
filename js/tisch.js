// ============================================================
//  TISCH  -  Mitessen bei Lottes Familie
//
//  Morgens (Frühstück) und abends (Abendbrot) habt ihr am langen Tisch
//  einen eigenen Stuhl mit eurem Namen: bei Sonne draußen im Hof, bei
//  Regen in der Wohnküche. Wer sich hinsetzt, sieht den Tisch von nahem:
//  - Auf den Platten in der Mitte liegt das Essen. Antippen (oder den
//    Knopf unten drücken) legt etwas auf den eigenen Teller.
//  - Das Essen auf dem Teller antippen: ein Bissen. Der Teller wird leerer.
//  - Der Becher: ein Schluck. Der Krug füllt ihn wieder auf.
//  - Die anderen essen mit und reden miteinander.
//  - Danach fragt Mama, was am schönsten war, und Lotte zeigt ihr
//    Malbuch mit drei Bildern (js/bilderbuch.js).
//
//  Ein neues Essen ist ein Eintrag in SPEISEN, ein neues Tischgespräch
//  ein Eintrag in REDE. Kein neuer Code.
//
//  Wo der Tisch steht und wann gegessen wird, weiß js/haeuser.js.
// ============================================================
var TISCH = (function () {
  'use strict';
  var d = STAND.daten, C = null;

  // ---------- Zum Einstellen ----------
  var HOCH = 0.812;                 // Oberkante der Tischdecke (Meter)
  var SITZ_VOR = 0.4;             // so weit sitzt du von der Tischkante weg
  var TELLER_VOR = 0.27;          // so weit liegt dein Teller hinter der Tischkante
  var REICHT = 9;                 // nach so vielen Bissen ist man satt (man darf trotzdem weiteressen)
  var GROSS = 1.25;               // das Essen ist etwas größer als in echt, damit man es gut sieht und trifft
  var PLATTEN = [0.66, 1.02, 1.39, 1.76, 2.13, 2.45];           // wo die Platten stehen (Meter von deinem Tischende)

  // ---------- Das Essen ----------
  // bissen = so oft kann man abbeißen; bau(S, k) baut das Stück, das beim Bissen k verschwindet (Mitte bei 0, Boden bei y = 0)
  function scheibe(S, k, farbe, rinde, dick) { S.K(0.05, dick, 0.1, farbe, -0.05 + k * 0.05, dick / 2, 0).K(0.05, dick * 0.9, 0.012, rinde, -0.05 + k * 0.05, dick / 2, 0.052).K(0.05, dick * 0.9, 0.012, rinde, -0.05 + k * 0.05, dick / 2, -0.052); if (k !== 1) S.K(0.012, dick * 0.9, 0.112, rinde, k ? 0.078 : -0.078, dick / 2, 0); }
  function drittel(r, h, k) { return new THREE.CylinderGeometry(r, r * 0.96, h, 7, 1, false, k * Math.PI * 2 / 3, Math.PI * 2 / 3); }
  var SPEISEN = {
    brot: { name: 'Butterbrot', bild: '🍞', bissen: 3, satz: 'Knusprig!', bau: function (S, k) { scheibe(S, k, 0xe9c48a, 0x9a5f2c, 0.026); S.K(0.045, 0.008, 0.085, 0xffeaa0, -0.05 + k * 0.05, 0.03, 0); } },
    kaese: { name: 'Käse', bild: '🧀', bissen: 2, satz: 'Der ist vom Nachbarhof.', bau: function (S, k) { S.K(0.055, 0.022, 0.09, 0xffc93c, -0.028 + k * 0.056, 0.011, 0); S.W(0.011, 0.011, 0.003, 0xe0a020, -0.03 + k * 0.05, 0.0235, 0.02 - k * 0.04, null, 7).W(0.008, 0.008, 0.003, 0xe0a020, -0.015 + k * 0.055, 0.0235, -0.025 + k * 0.05, null, 7); } },
    tomate: { name: 'Tomate', bild: '🍅', bissen: 3, satz: 'Aus dem eigenen Garten!', bau: function (S, k) { S.nimm(new THREE.SphereGeometry(0.044, 8, 8, k * Math.PI * 2 / 3, Math.PI * 2 / 3), 0xdd3a2a, 0, 0.038, 0, { sy: 0.88 }); S.K(0.03, 0.006, 0.01, 0x3f8f3a, Math.cos(k * 2.1 + 1) * 0.014, 0.077, -Math.sin(k * 2.1 + 1) * 0.014, { ry: k * 2.1 + 1 }); } },
    gurke: { name: 'Gurke', bild: '🥒', bissen: 3, satz: 'Knack!', bau: function (S, k) { S.W(0.034, 0.034, 0.014, 0x3f8f3a, -0.045 + k * 0.045, 0.012 + k * 0.004, 0, { rz: -0.12 }, 14).W(0.03, 0.03, 0.016, 0xd3ecaa, -0.045 + k * 0.045, 0.0125 + k * 0.004, 0, { rz: -0.12 }, 14); } },
    trauben: { name: 'Trauben', bild: '🍇', bissen: 3, satz: 'Zuckersüß!', bau: function (S, k) { for (var i = 0; i < 4; i++) S.Ku(0.018, i % 2 ? 0x7a3f9a : 0x8f55b0, -0.036 + k * 0.034 + (i % 2) * 0.012, 0.017 + (i > 1 ? 0.024 : 0), (i % 2 ? 0.02 : -0.016)); } },
    suppe: { name: 'Kartoffelsuppe', bild: '🥣', bissen: 5, schale: true, satz: 'Mmh, schön warm!' },
    broetchen: { name: 'Marmeladenbrötchen', bild: '🥐', bissen: 3, satz: 'Himbeere, selbst gekocht!', bau: function (S, k) { S.nimm(drittel(0.062, 0.03, k), 0xdca05a, 0, 0.016, 0).nimm(drittel(0.052, 0.008, k), 0xc3203f, 0, 0.035, 0); } },
    ei: { name: 'Rührei', bild: '🍳', bissen: 3, satz: 'Von Berta und ihren Schwestern.', bau: function (S, k) { [[0, 0], [0.025, 0.02], [0.02, -0.025]].forEach(function (p, i) { S.Ku(0.026, i % 2 ? 0xffe27a : 0xffd14a, -0.036 + k * 0.03 + p[0] * 0.6, 0.014, p[1], { sy: 0.6 }); }); S.K(0.012, 0.004, 0.006, 0x3f8f3a, -0.03 + k * 0.03, 0.032, 0.008, { ry: k }); } },
    pfannkuchen: { name: 'Pfannkuchen', bild: '🥞', bissen: 3, satz: 'Mit ganz viel Apfelmus!', bau: function (S, k) { S.nimm(drittel(0.068, 0.012, k), 0xd9983f, 0, 0.007, 0).nimm(drittel(0.064, 0.012, k), 0xf2cf86, 0, 0.018, 0).nimm(drittel(0.066, 0.01, k), 0xcf8c35, 0, 0.028, 0).nimm(drittel(0.036, 0.01, k), 0xf6e28a, 0, 0.037, 0); } },
    apfel: { name: 'Apfelschnitz', bild: '🍎', bissen: 3, satz: 'Knackig!', bau: function (S, k) { var w = -0.7 + k * 0.7; S.K(0.036, 0.034, 0.032, 0xfff3cf, Math.sin(w) * 0.05, 0.018, -Math.cos(w) * 0.05 + 0.05, { ry: -w }).K(0.037, 0.035, 0.009, 0xcf2f2f, Math.sin(w) * 0.068, 0.018, -Math.cos(w) * 0.068 + 0.05, { ry: -w }); } },
    erdbeeren: { name: 'Erdbeeren', bild: '🍓', bissen: 3, satz: 'Mmmmh!', bau: function (S, k) { S.nimm(new THREE.ConeGeometry(0.023, 0.045, 8), 0xe0263a, -0.045 + k * 0.045, 0.024, (k % 2) * 0.02, { rx: Math.PI }).W(0.02, 0.012, 0.008, 0x3f8f3a, -0.045 + k * 0.045, 0.049, (k % 2) * 0.02, null, 6); } },
    kakao: { name: 'Kakao', bild: '☕', trinken: true, farbe: 0x8a5632, krug: 0xf3ece0 },
    saft: { name: 'Apfelsaft', bild: '🧃', trinken: true, farbe: 0xe8a92e, krug: 0xcfe6ea }
  };
  var KARTE = {
    abend_hof: ['brot', 'kaese', 'tomate', 'gurke', 'trauben', 'saft'],
    abend_kueche: ['suppe', 'brot', 'kaese', 'gurke', 'apfel', 'saft'],
    frueh_hof: ['broetchen', 'ei', 'kaese', 'erdbeeren', 'apfel', 'kakao'],
    frueh_kueche: ['broetchen', 'ei', 'brot', 'kaese', 'apfel', 'kakao'],
    party_kueche: ['pfannkuchen', 'erdbeeren', 'apfel', 'ei', 'trauben', 'kakao']           // am Morgen nach der Übernachtungsparty (js/party.js)
  };
  function karteVon(zeit, ort) { return (zeit === 'frueh' && ort === 'kueche' && PARTY.morgen() ? 'party' : zeit) + '_' + ort; }

  // ---------- Tischgespräche ----------
  // [Bedingung, [[wer, was], …]]   wer: lotte, mama, papa oder kind (ein Ferienkind). Nur Text, noch ohne Aufnahme.
  function war() { var a = arguments, h = d.tagebuch ? d.tagebuch.heute : []; return function () { for (var i = 0; i < a.length; i++) if (h.indexOf(a[i]) >= 0) return true; return false; }; }
  function kindDa() { return !!(A && A.leute.some(function (L) { return L.kind; })); }
  var REDE = {
    abend: [
      [war('ritt', 'ausritt', 'longe'), [['papa', 'Ich habe euch heute reiten sehen. Das sah richtig gut aus!'], ['lotte', 'Am Ende war {pferd} schneller als mein Hut. Den suche ich immer noch.']]],
      [war('putzen', 'sauber', 'hufe'), [['mama', 'Wer hat denn {pferd} so blitzblank geputzt?'], ['lotte', 'Na, {ich}! Man kann sich im Fell fast spiegeln.'], ['papa', 'Dann putzt ihr morgen den Traktor, ja?']]],
      [war('mist', 'box', 'stroh'), [['papa', 'Die Boxen sind so sauber, da würde ich selbst drin schlafen.'], ['mama', 'Heute Nacht aber bitte in deinem Bett.']]],
      [war('fohlen', 'fohlenRein'), [['lotte', 'Das Fohlen hat mir heute den Schnürsenkel aufgemacht!'], ['mama', 'Schlaues Kerlchen. Vielleicht lernt es auch noch Schleifen binden.']]],
      [kindDa, [['kind', 'Darf ich morgen beim Füttern helfen?'], ['lotte', 'Klar! Aber pass auf Krümel auf. Der klaut die Möhren aus der Hosentasche.'], ['kind', 'Dann nehme ich zwei Hosentaschen voll mit!']]],
      [kindDa, [['kind', 'Bei uns in der Stadt gibt es nur Tauben.'], ['papa', 'Und bei uns gibt es Hühner. Die sind wie Tauben, nur mit Frühstück.']]],
      [function () { return WETTER.regnet(); }, [['mama', 'Hört mal, wie der Regen ans Fenster klopft.'], ['lotte', 'Er will bestimmt auch was von der Suppe.']]],
      [null, [['papa', 'Minka hat heute den ganzen Tag gearbeitet.'], ['lotte', 'Sie hat geschlafen, Papa!'], ['papa', 'Sag ich doch. Bei einer Katze ist das Arbeit.']]],
      [null, [['lotte', 'Wer als Letztes Brot nimmt, muss abwaschen!'], ['mama', 'Schöne Regel. Du hast gerade das dritte in der Hand.']]],
      [null, [['mama', 'Die Tomaten sind heute aus dem Garten gekommen.'], ['papa', 'Zu Fuß?'], ['lotte', 'Papaaa!']]]
    ],
    frueh: [
      [function () { return PARTY.morgen(); }, [['mama', 'Na, ihr zwei Nachteulen? Hier kommen die Pfannkuchen!'], ['lotte', 'Wir haben ganz, ganz still geschlafen. Stimmt’s, {ich}?'], ['mama', 'So, so. Dann hat wohl der Teddy so laut gekichert.']]],
      [function () { return PARTY.morgen(); }, [['mats', 'Ich will auch mal eine Party!'], ['lotte', 'Wenn du groß bist. Oder wenn du mir deinen Pfannkuchen gibst.'], ['mats', 'Dann warte ich lieber.']]],
      [null, [['mama', 'Guten Morgen! Habt ihr gut geschlafen?'], ['lotte', 'Ich habe etwas ganz Verrücktes geträumt. Das male ich gleich auf!']]],
      [null, [['papa', 'Die Pferde haben heute schon gewiehert, da war es noch dunkel.'], ['lotte', 'Das war Krümel. Der hat immer zuerst Hunger.']]],
      [null, [['lotte', 'Die Eier sind heute von Berta. Sie hat extra laut gegackert.'], ['mama', 'Sie ist eben stolz auf ihre Arbeit.']]],
      [kindDa, [['kind', 'Gibt es hier jeden Morgen so ein Frühstück?'], ['mama', 'Jeden. Wer im Stall hilft, braucht Kraft.'], ['kind', 'Dann helfe ich heute ganz viel!']]],
      [function () { return WETTER.regnet(); }, [['papa', 'Bei dem Wetter freuen sich nur die Enten.'], ['lotte', 'Und ich! Ich habe neue Gummistiefel.']]],
      [null, [['mama', 'Was habt ihr heute vor?'], ['lotte', 'Erst füttern, dann misten, dann reiten. Und dann noch mal reiten!']]]
    ]
  };
  var NAME = { lotte: 'Lotte', mama: 'Lottes Mama', papa: 'Lottes Papa', oma: 'Oma Rosa', mats: 'Mats' };

  // ---------- Der gedeckte Tisch ----------
  function mat() { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }); }
  function teller(S, x, z, r) { S.W(r, r * 0.72, 0.016, 0xffffff, x, HOCH + 0.008, z, null, 20).W(r * 0.98, r, 0.006, 0x9fc3de, x, HOCH + 0.019, z, null, 20).W(r * 0.84, r * 0.84, 0.005, 0xffffff, x, HOCH + 0.0215, z, null, 20); }
  function besteck(S, x, z, dreh) { var c = Math.cos(dreh), s = Math.sin(dreh); [-0.18, 0.18].forEach(function (v, k) { var px = x + v * c, pz = z - v * s; S.K(0.012, 0.006, 0.13, 0xc9ced4, px, HOCH + 0.006, pz, { ry: dreh }); S.K(k ? 0.018 : 0.026, 0.006, 0.04, 0xc9ced4, px - s * 0.075, HOCH + 0.007, pz - c * 0.075, { ry: dreh }); }); }
  function becher(S, x, z, farbe, saft) { S.W(0.036, 0.03, 0.085, farbe, x, HOCH + 0.043, z, null, 12).W(0.031, 0.031, 0.004, saft, x, HOCH + 0.085, z, null, 12); }
  function krug(S, x, z, f, inhalt) { S.W(0.05, 0.068, 0.17, f, x, HOCH + 0.085, z, null, 14).W(0.054, 0.05, 0.03, f, x, HOCH + 0.185, z, null, 14).W(0.044, 0.044, 0.004, inhalt, x, HOCH + 0.199, z, null, 14).R(0.045, 0.01, f, x + 0.075, HOCH + 0.1, z, { sy: 1.25 }); }
  function platte(S, x, z, was) {
    if (was === 'suppe') { S.W(0.135, 0.1, 0.1, 0xc0563a, x, HOCH + 0.052, z, null, 18).W(0.145, 0.14, 0.02, 0xd97a58, x, HOCH + 0.1, z, null, 18).W(0.122, 0.122, 0.006, 0xf0c665, x, HOCH + 0.106, z, null, 18).Ku(0.02, 0xffeaa8, x - 0.05, HOCH + 0.11, z + 0.03, { sy: 0.5 }).Ku(0.02, 0xe8803a, x + 0.03, HOCH + 0.11, z - 0.05, { sy: 0.5 }).Ku(0.016, 0x4f9a3f, x + 0.05, HOCH + 0.11, z + 0.04, { sy: 0.5 }).W(0.008, 0.008, 0.2, 0xbfc5cc, x + 0.09, HOCH + 0.17, z, { rz: -0.6 }, 6); return; }
    S.W(0.16, 0.13, 0.014, 0xb98a55, x, HOCH + 0.008, z, null, 18).W(0.162, 0.16, 0.005, 0x8a5a33, x, HOCH + 0.017, z, null, 18);
  }
  // Was immer dasteht, wenn gedeckt ist: Tischdecke, Teller, Becher, Platten, Blumen. Wird einmal zusammengeklebt (ein Zeichenaufruf).
  // mitEssen = von weitem: das Essen klebt mit dran. In der Szene stehen die Stücke einzeln da.
  function decken(S, T, lang, zeit, ort, mitEssen) {
    var K = KARTE[karteVon(zeit, ort)], x = T[0], z = T[1], i, bunt = [0xe84393, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xe67e22, 0x8e44ad], trank = SPEISEN[K[5]];
    S.K(lang - 0.06, 0.008, 0.9, 0xfffaf0, x, HOCH - 0.004, z).K(lang - 0.06, 0.004, 0.13, zeit === 'abend' ? 0xd8685a : 0xf2c14e, x, HOCH + 0.003, z - 0.4).K(lang - 0.06, 0.004, 0.13, zeit === 'abend' ? 0xd8685a : 0xf2c14e, x, HOCH + 0.003, z + 0.4);
    plaetze(T).forEach(function (p, k) {
      var v = p[1] < z ? -1 : 1; teller(S, p[0], z + v * 0.32, 0.12); besteck(S, p[0], z + v * 0.32, v > 0 ? 0 : Math.PI); becher(S, p[0] + 0.2, z + v * 0.23, bunt[k], trank.farbe);
      if (mitEssen) stueck(S, K[k % 2 ? 0 : 1], p[0], HOCH + 0.024, z + v * 0.32);
    });
    var tx = x - lang / 2 + TELLER_VOR; teller(S, tx, z, 0.15); besteck(S, tx, z, -Math.PI / 2);
    for (i = 0; i < 5; i++) { platte(S, x - lang / 2 + PLATTEN[i], z, K[i]); if (mitEssen && K[i] !== 'suppe') belag(K[i]).forEach(function (q) { stueck(S, K[i], x - lang / 2 + PLATTEN[i] + q[0], HOCH + 0.02 + q[1], z + q[2]); }); }
    krug(S, x - lang / 2 + PLATTEN[5], z, trank.krug, trank.farbe);
    // ein kleiner Strauß und (abends) eine Kerze im Glas
    teller(S, x + lang / 2 - 0.24, z - 0.04, 0.11); besteck(S, x + lang / 2 - 0.24, z - 0.04, Math.PI / 2); becher(S, x + lang / 2 - 0.42, z - 0.15, 0x9a6fa8, trank.farbe);          // Oma
    teller(S, x + lang / 2 - 0.12, z - 0.35, 0.09); becher(S, x + lang / 2 - 0.27, z - 0.4, 0xf1a32e, trank.farbe);                                                              // Mats
    if (ort === 'kueche') return;                                                       // in der Küche stehen Strauß und Kerze schon da
    var bx = x + lang / 2 - 0.5; S.W(0.035, 0.028, 0.09, 0x5d8fc9, bx, HOCH + 0.045, z + 0.1, null, 10); [[0, 0], [0.03, 0.02], [-0.03, 0.02], [0.01, -0.03]].forEach(function (b, k) { S.W(0.004, 0.004, 0.09, 0x4f9a3f, bx + b[0] * 0.6, HOCH + 0.12, z + 0.1 + b[1] * 0.6, null, 5).Ku(0.022, bunt[k], bx + b[0], HOCH + 0.17, z + 0.1 + b[1]); });
    if (zeit === 'abend') S.W(0.035, 0.03, 0.06, 0xf6e6c0, bx, HOCH + 0.03, z - 0.14, null, 10).Ku(0.014, 0xffb347, bx, HOCH + 0.075, z - 0.14, { sy: 1.7 });
  }
  // Wo die Stücke auf einer Platte liegen: [x, y, z]
  function belag(was) { return was === 'brot' || was === 'broetchen' ? [[-0.05, 0, -0.06], [0.06, 0, -0.05], [-0.045, 0, 0.07], [0.055, 0, 0.065], [0, 0.034, 0]] : [[-0.07, 0, -0.06], [0.06, 0, -0.07], [-0.06, 0, 0.06], [0.07, 0, 0.05], [0, 0, 0]]; }
  // Ein ganzes Stück Essen in einen Sammler bauen (S baut danach wieder überall)
  function stueck(S, was, x, y, z) {
    var F = SPEISEN[was]; if (!F.bau) return;
    var S2 = { nimm: function (g, f, a, b, c, o) { o = o || {}; S.nimm(g, f, x + a * GROSS, y + b * GROSS, z + c * GROSS, { rx: o.rx, ry: o.ry, rz: o.rz, sx: (o.sx || 1) * GROSS, sy: (o.sy || 1) * GROSS, sz: (o.sz || 1) * GROSS }); return S2; } };
    S2.K = function (b, h, t, f, a, y2, c, o) { return S2.nimm(new THREE.BoxGeometry(b, h, t), f, a, y2, c, o); };
    S2.W = function (r1, r2, h, f, a, y2, c, o, seg) { return S2.nimm(new THREE.CylinderGeometry(r1, r2, h, seg || 10), f, a, y2, c, o); };
    S2.Ku = function (r, f, a, y2, c, o) { return S2.nimm(new THREE.SphereGeometry(r, 8, 6), f, a, y2, c, o); };
    for (var k = 0; k < F.bissen; k++) F.bau(S2, k);
  }
  // Ein Stück zum Anfassen: eine Gruppe mit einem Netz je Bissen
  var formen = {}, dingMat = null;
  function ding(was) {
    var F = SPEISEN[was], g = new THREE.Group(); g.userData.was = was;
    if (!dingMat) dingMat = mat();
    if (!formen[was]) { formen[was] = []; for (var k = 0; k < F.bissen; k++) { var S = new STUBEN.Sammler(); S.ort(0, 0, 0); F.bau(S, k); formen[was].push(S.fertig(new THREE.Group(), dingMat).geometry); } }
    formen[was].forEach(function (geo) { var n = new THREE.Mesh(geo, dingMat); n.castShadow = true; g.add(n); });
    g.scale.setScalar(GROSS); return g;
  }
  function plaetze(T) { return HAEUSER.plaetze(T); }

  // ---------- Dein Stuhl ----------
  // Er steht immer am Kopfende. Der Name steht auf der Lehne (die Tafel sieht man nur aus der Nähe).
  var schilder = [];
  function stuhl(S, x, z) {
    var R = 0xe84393, H = 0xd2aa72, D = 0x8a5a33;
    [[-0.19, -0.19], [-0.19, 0.19], [0.19, -0.19], [0.19, 0.19]].forEach(function (b) { S.W(0.022, 0.018, 0.46, D, x + b[0], 0.23, z + b[1], null, 7); });
    S.K(0.46, 0.05, 0.46, H, x, 0.47, z).K(0.42, 0.05, 0.42, R, x + 0.01, 0.515, z).Ku(0.02, 0xfff3c4, x, 0.545, z);
    [-0.19, 0.19].forEach(function (v) { S.W(0.022, 0.022, 0.62, D, x - 0.2, 0.78, z + v, { rz: 0.08 }, 7).Ku(0.032, R, x - 0.226, 1.1, z + v); });
    S.K(0.03, 0.2, 0.4, H, x - 0.215, 0.95, z, { rz: 0.08 }).K(0.03, 0.05, 0.36, H, x - 0.2, 0.7, z, { rz: 0.08 });
  }
  // ein einfacher Stuhl am Tischende, wer darauf sitzt, schaut nach Westen
  function stuhlFuer(S, x, z, f) {
    [[-0.19, -0.19], [-0.19, 0.19], [0.19, -0.19], [0.19, 0.19]].forEach(function (b) { S.W(0.02, 0.017, 0.46, 0x8a5a33, x + b[0], 0.23, z + b[1], null, 7); });
    S.K(0.44, 0.05, 0.44, 0xb98a55, x, 0.47, z).K(0.4, 0.04, 0.4, f, x, 0.51, z).K(0.03, 0.09, 0.4, 0xb98a55, x + 0.21, 0.95, z).K(0.03, 0.09, 0.4, 0xb98a55, x + 0.2, 0.72, z);
    [-0.19, 0.19].forEach(function (v) { S.W(0.02, 0.02, 0.56, 0x8a5a33, x + 0.2, 0.75, z + v, null, 7); });
  }
  // der Hochstuhl für den kleinen Mats: hoch, mit Fußbrett (dreh = wohin er schaut)
  function hochstuhl(S, x, z, dreh) {
    S.ort(x, z, dreh);
    [[-0.17, -0.17], [-0.17, 0.17], [0.17, -0.17], [0.17, 0.17]].forEach(function (b) { S.W(0.018, 0.022, 0.6, 0x2e86c1, b[0], 0.3, b[1], { rx: b[1] * 0.3, rz: -b[0] * 0.3 }, 7); });
    S.K(0.36, 0.05, 0.34, 0xf1a32e, 0, 0.6, 0).K(0.34, 0.03, 0.12, 0xd2aa72, 0, 0.3, 0.2).K(0.34, 0.07, 0.03, 0xf1a32e, 0, 0.98, -0.17).K(0.34, 0.07, 0.03, 0xf1a32e, 0, 0.82, -0.17);
    [-0.16, 0.16].forEach(function (v) { S.W(0.017, 0.017, 0.42, 0x2e86c1, v, 0.82, -0.17, null, 7); });
    S.ort(0, 0, 0);
  }
  function baueStuhl(eltern, T, lang, name) {
    var x = T[0] - lang / 2 - SITZ_VOR, S = new STUBEN.Sammler(); S.ort(0, 0, 0); stuhl(S, x, T[1]);
    var t = BAU.tafel(name, 0.13, { schrift: 44, grund: '#fffaf0', rand: 10 }); if (t.userData.breite > 0.36) t.scale.setScalar(0.36 / t.userData.breite);
    t.position.set(x - 0.236, 0.95, T[1]); t.rotation.set(0, -Math.PI / 2, 0); eltern.add(t); schilder.push([t, x, T[1]]);
    return S;
  }

  // ---------- Bauen (einmal, aus js/haeuser.js) ----------
  var fern = {}, TISCHE = null;
  function baue(ctx, tische) {
    C = ctx; TISCHE = tische; fern = {}; schilder = []; A = null; szenen = {}; familie = null;
    ['hof', 'kueche'].forEach(function (ort) {
      var T = tische[ort];
      baueStuhl(T.eltern, T.mitte, T.lang, KERN.spieler().name ? String(KERN.spieler().name).slice(0, 12) : 'Dein Platz').fertig(T.eltern, mat());
    });
  }
  // Der gedeckte Tisch von weitem: erst bauen, wenn er zum ersten Mal gebraucht wird
  // leer = schon gedeckt, aber das Essen kommt erst noch (js/mithelfen.js)
  function zeigeFern(ort, zeit, leer) {
    var name = zeit && !A && !(MITHELFEN.offen() || GEBURTSTAG.offen()) ? karteVon(zeit, ort) + (leer ? '_leer' : '') : null;
    if (name && !fern[name]) { var S = new STUBEN.Sammler(), T = TISCHE[ort]; S.ort(0, 0, 0); decken(S, T.mitte, T.lang, zeit, ort, !leer); fern[name] = S.fertig(C.szene, mat()); fern[name].castShadow = false; }
    for (var k in fern) fern[k].visible = k === name;
  }

  // ---------- Die Szene ----------
  var A = null, szenen = {}, familie = null;
  // Was gerade fliegt: { ding, von, nach, t, dauer, fertig }
  var strahl = new THREE.Raycaster(), maus = new THREE.Vector2(), v3 = new THREE.Vector3();

  // Lottes Familie (js/familie.js) leiht uns ihre Figuren
  function holeFamilie() {
    if (!familie) { familie = {}; ['mama', 'papa', 'oma', 'mats', 'lotte'].forEach(function (id) { familie[id] = FAMILIE.figur(id); }); }
    FAMILIE.legeAb();
    return familie;
  }
  function starte(ort, zeit) {
    var T = TISCHE[ort], x = T.mitte[0], z = T.mitte[1], name = karteVon(zeit, ort), K = KARTE[name], P = plaetze(T.mitte), F = holeFamilie(), S = C.S;
    A = { ort: ort, zeit: zeit, T: T, x: x, z: z, karte: K, t: 0, stunde: d.stunde, bissen: 0, probiert: {}, teller: [], flug: [], leute: [], rede: [], pause: 5, becher: 1, pose: 'tischSitz', poseT: 0, tellerX: x - T.lang / 2 + TELLER_VOR, warte: null };
    zeigeFern(ort, null);
    C.setzeModus('tisch'); document.body.classList.add('am-tisch'); C.haltFinger(true);
    // Wer sitzt wo? Erst die Ferienkinder auf ihren Plätzen (0 bis 2), dann Lotte neben dir, dann Mama und Papa
    var frei = [3, 5, 4, 0, 1, 2];
    FERIEN.anTisch().forEach(function (G) { A.leute.push({ kind: G, id: G.wer.id, name: G.wer.name, figur: G.figur, platz: G.platz }); frei.splice(frei.indexOf(G.platz), 1); });
    if (!A.leute.length) frei = [3, 0, 2];
    ['lotte', 'mama', 'papa'].forEach(function (id, k) {
      var p = P[frei[k]], f = F[id]; f.wurzel.visible = true; f.gehe(0, 0); f.setzePose('tischSitz', true);
      f.wurzel.position.set(p[0], id === 'lotte' ? -0.07 : -0.14, p[1]);      // Große sitzen tiefer, sonst schweben sie über der Bank
      f.wurzel.rotation.set(0, Math.atan2(p[2] - p[0], p[3] - p[1]), 0);
      A.leute.push({ id: id, name: NAME[id], figur: f, platz: frei[k] });
    });
    // Oma Rosa am anderen Tischende, der kleine Mats im Hochstuhl daneben
    ['oma', 'mats'].forEach(function (id) {
      var p = FAMILIE.platz(id, ort === 'kueche'), f = F[id]; f.wurzel.visible = true; f.gehe(0, 0); f.setzePose('tischSitz', true); f.wurzel.position.set(p.x, p.y, p.z); f.wurzel.rotation.set(0, p.kurs, 0);
      A.leute.push({ id: id, name: NAME[id], figur: f, tx: id === 'oma' ? x + T.lang / 2 - 0.24 : x + T.lang / 2 - 0.12, tz: z + (id === 'oma' ? -0.04 : -0.35) });
    });
    // die echte Lotte ist so lange nicht zu sehen (sonst gäbe es sie zweimal)
    C.maedchen[0].figur.wurzel.visible = false;
    // du setzt dich auf deinen Stuhl
    A.woher = [S.x, S.z]; S.x = x - T.lang / 2 - SITZ_VOR; S.z = z; S.kurs = Math.PI / 2; S.tempo = 0;
    S.figur.gehe(0, 0); S.figur.setzePose('tischSitz', true);
    // Tisch und Essen aufbauen
    A.g = new THREE.Group(); C.szene.add(A.g);
    if (!szenen[name]) { var N = new STUBEN.Sammler(); N.ort(0, 0, 0); decken(N, T.mitte, T.lang, zeit, ort, false); szenen[name] = N.fertig(new THREE.Group(), mat()); }
    A.g.add(szenen[name]);
    A.vorrat = {};
    K.forEach(function (was, i) {
      var E = SPEISEN[was], px = x - T.lang / 2 + PLATTEN[i];
      A.vorrat[was] = { x: px, stuecke: [] };
      if (E.schale || E.trinken) return;
      belag(was).forEach(function (q) { var s = ding(was); s.position.set(px + q[0], HOCH + 0.02 + q[1], z + q[2]); s.rotation.y = q[0] * 9; A.g.add(s); A.vorrat[was].stuecke.push(s); });
    });
    // dein Becher: Becher und Füllung einzeln, damit man sieht, wie er leerer wird
    var tr = SPEISEN[K[5]], b = new STUBEN.Sammler(); b.ort(0, 0, 0); b.nimm(new THREE.CylinderGeometry(0.045, 0.037, 0.1, 16, 1, true), 0xe84393, 0, 0.05, 0).nimm(new THREE.CylinderGeometry(0.041, 0.034, 0.098, 16, 1, true), 0xffd3e6, 0, 0.05, 0).W(0.037, 0.037, 0.008, 0xe84393, 0, 0.004, 0, null, 16).R(0.026, 0.007, 0xe84393, 0.058, 0.052, 0);
    A.cup = new THREE.Group(); var bm = b.fertig(A.cup, mat()); bm.material.side = THREE.DoubleSide;
    A.saft = BAU.walze(0.038, 0.036, 0.006, tr.farbe, A.cup, 0, 0.08, 0, 16); A.cup.position.set(A.tellerX + 0.06, HOCH, z + 0.27); A.g.add(A.cup);
    // die Teller der anderen: Sie essen mit
    A.leute.forEach(function (L, i) { var p = P[L.platz]; L.vorn = !!p && p[1] > z; if (L.kind) L.kind.still = true; if (p) { L.tx = p[0]; L.tz = z + (p[1] < z ? -0.32 : 0.32); } L.next = 3 + i * 1.7; L.wahl = i; neuesEssen(L); });
    knoepfe();
    kamera();
    KERN.klang('gut');
    // Der Tischspruch
    A.rede = (zeit === 'abend' ? [['lotte', REDEN.SAETZE.lotte[ort === 'kueche' ? 'abendbrot_regen' : 'abendbrot'], ort === 'kueche' ? 'abendbrot_regen' : 'abendbrot']] : []).concat([['lotte', 'Piep, piep, piep, wir haben uns alle lieb. Guten Appetit!']]); A.pause = 0.8;
    A.themen = REDE[zeit].filter(function (r) { return !r[0] || r[0](); });
    A.themen = A.themen.filter(function (r) { return r[0]; }).concat(mische(A.themen.filter(function (r) { return !r[0]; }))).slice(0, 5);
  }
  function mische(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[k]; l[k] = t; } return l; }
  function neuesEssen(L) {
    if (L.essen) A.g.remove(L.essen);
    var K = A.karte.filter(function (w) { return SPEISEN[w].bau; }); L.essen = ding(K[L.wahl++ % K.length]); L.essen.position.set(L.tx, HOCH + 0.024, L.tz); L.essen.rotation.y = L.wahl; A.g.add(L.essen);
  }
  // Die Kamera steht vor dem Tisch und schaut hinunter auf deinen Teller und die Platten. Hochkant geht sie weiter weg.
  function kamera() {
    var schmal = window.innerWidth / window.innerHeight, w = schmal < 1 ? 1.75 : schmal > 1.8 ? 0.92 : 1, mx = A.x - A.T.lang / 2 + (schmal < 1 ? 0.42 : 0.72);
    C.setzeKamera({ pos: new THREE.Vector3(mx - 0.25, HOCH + 1.62 * w, A.z + 2.25 * w), blick: new THREE.Vector3(mx, HOCH + 0.05, A.z - 0.02) }, true);
  }

  // ---------- Knöpfe unten ----------
  function knoepfe() {
    var L = [{ bild: '😋', text: 'Abbeißen', id: 'essen', tun: function () { beisse(); } }];
    A.karte.forEach(function (was) { var E = SPEISEN[was]; if (!E.trinken) L.push({ bild: E.bild, text: E.name, id: was, tun: function () { nimm(was); } }); });
    L.push({ bild: '🥤', text: 'Trinken', id: 'trinken', tun: function () { trinke(); } });
    L.push({ bild: '✔️', text: 'Fertig', klasse: 'los', id: 'fertig', tun: function () { frage(); } });
    A.knoepfe = L; C.zeigeWerkzeug(L);
  }
  function blinke() { A.knoepfe.forEach(function (k) { if (k.id === 'essen') k.knopf.classList.toggle('blink', A.teller.length > 0 && A.bissen < 2); }); }

  // ---------- Nehmen, essen, trinken ----------
  function setzePose(p, sek) { A.pose = p; A.poseT = sek; }
  function fliege(o, nach, dauer, fertig) { A.flug.push({ o: o, von: o.position.clone(), nach: nach, t: 0, dauer: dauer, fertig: fertig }); }
  var PLATZ = [[-0.02, -0.075], [0.055, 0.03], [-0.075, 0.045]];       // bis zu drei Sachen passen auf deinen Teller
  function nimm(was) {
    if (!A || A.warte) return;
    var E = SPEISEN[was], V = A.vorrat[was];
    if (E.trinken) { A.becher = 1; giesse(); return; }
    if (E.schale) {
      if (A.teller.some(function (t) { return t.was === was; })) { sage(null, 'Deine Schale ist noch nicht leer. Löffel sie erst aus!'); return; }
      schale(); return;
    }
    if (A.teller.filter(function (t) { return !t.schale; }).length >= 3) { sage(null, 'Dein Teller ist schon voll. Iss erst etwas davon!'); KERN.ton(300, 0.1, 'sine', 0.1); return; }
    if (!V.stuecke.length) { nachfuellen(was); if (!V.stuecke.length) return; }
    var s = V.stuecke.pop(), ecken = PLATZ.map(function (p, k) { return k; }).filter(function (k) { return !A.teller.some(function (t) { return t.ecke === k; }); }), k = ecken[0];
    var t = { was: was, o: s, rest: E.bissen, ecke: k, da: false }; A.teller.push(t);
    setzePose('tischNimm', 0.8); KERN.ton(520, 0.07, 'triangle', 0.1);
    fliege(s, new THREE.Vector3(A.tellerX + PLATZ[k][0], HOCH + 0.024, A.z + PLATZ[k][1]), 0.6, function () { t.da = true; KERN.ton(240, 0.05, 'sine', 0.12); });
    blinke();
  }
  function nachfuellen(was) {
    var V = A.vorrat[was]; if (V.voll) { sage('mama', 'Alles weg! Dann hat es wohl geschmeckt.'); return; }
    V.voll = true; sage('mama', 'Warte, davon ist noch mehr da.');
    belag(was).forEach(function (q) { var s = ding(was); s.position.set(V.x + q[0], HOCH + 0.02 + q[1], A.z + q[2]); s.rotation.y = q[0] * 9; A.g.add(s); V.stuecke.push(s); });
  }
  function schale() {
    var o = new THREE.Group(), S = new STUBEN.Sammler(); S.ort(0, 0, 0); S.nimm(new THREE.CylinderGeometry(0.095, 0.06, 0.06, 20, 1, true), 0xc0563a, 0, 0.03, 0).nimm(new THREE.CylinderGeometry(0.089, 0.056, 0.058, 20, 1, true), 0xffeed8, 0, 0.031, 0).W(0.06, 0.06, 0.006, 0xffeed8, 0, 0.004, 0, null, 20);
    S.fertig(o, mat()).material.side = THREE.DoubleSide;
    var fuell = new STUBEN.Sammler(); fuell.ort(0, 0, 0); fuell.W(1, 1, 0.004, 0xf0c665, 0, 0, 0, null, 20).Ku(0.2, 0xffeaa8, 0.3, 0, 0.2, { sy: 0.03 }).Ku(0.18, 0xe8803a, -0.4, 0, 0.1, { sy: 0.03 }).Ku(0.14, 0x4f9a3f, 0.05, 0, -0.5, { sy: 0.03 }); var n = fuell.fertig(o, mat());
    var t = { was: 'suppe', o: o, rest: SPEISEN.suppe.bissen, schale: true, spiegel: n, ecke: -1, da: false }; spiegel(t);
    o.position.set(A.vorrat.suppe.x, HOCH + 0.12, A.z + 0.05); A.g.add(o); A.teller.push(t); setzePose('tischNimm', 0.9); KERN.ton(440, 0.1, 'sine', 0.1);
    fliege(o, new THREE.Vector3(A.tellerX, HOCH + 0.022, A.z), 0.8, function () { t.da = true; });
    // was schon auf dem Teller liegt, rutscht an den Rand
    PLATZ = [[0.02, -0.2], [0.2, -0.13], [0.21, 0.13]]; A.teller.forEach(function (x) { if (!x.schale && x.da) fliege(x.o, new THREE.Vector3(A.tellerX + PLATZ[x.ecke][0], HOCH + 0.012, A.z + PLATZ[x.ecke][1]), 0.4); });
    blinke();
  }
  function spiegel(t) { var v = t.rest / SPEISEN.suppe.bissen, r = 0.056 + 0.03 * v; t.spiegel.visible = t.rest > 0; t.spiegel.scale.set(r, 1, r); t.spiegel.position.y = 0.01 + 0.042 * v; }
  function beisse(t) {
    if (!A || A.warte) return;
    if (!t) t = A.teller.filter(function (x) { return x.da; })[0];
    if (!t) { if (!A.teller.length) sage(null, 'Dein Teller ist leer. Tippe auf eine Platte in der Mitte!'); return; }
    if (!t.da || A.kaut > 0) return;
    A.kaut = 0.75; setzePose('tischIss', 0.85); A.bissen++;
    var k = SPEISEN[t.was].bissen - t.rest; t.rest--;
    if (t.schale) { setTimeout(function () { spiegel(t); }, 250); KERN.ton(330, 0.12, 'sine', 0.08); }
    else {
      // das abgebissene Stück fliegt zum Mund
      var n = t.o.children[k], g = new THREE.Group(); n.visible = false;
      var m = new THREE.Mesh(n.geometry, dingMat); g.add(m); g.scale.setScalar(GROSS); g.position.copy(t.o.position); g.rotation.copy(t.o.rotation); A.g.add(g);
      C.S.figur.gelenke.kopf.getWorldPosition(v3); fliege(g, new THREE.Vector3(v3.x + 0.12, v3.y + 0.06, v3.z), 0.35, function () { A.g.remove(g); knack(); });
    }
    if (!A.probiert[t.was]) { A.probiert[t.was] = true; if (SPEISEN[t.was].satz) KERN.meldung(SPEISEN[t.was].bild + ' ' + SPEISEN[t.was].satz, 'gut'); }
    if (t.rest <= 0) {
      A.teller.splice(A.teller.indexOf(t), 1);
      if (t.schale) { A.leer = t.o; setTimeout(function () { if (A && A.leer === t.o) { A.g.remove(t.o); PLATZ = PLATZ0; } }, 900); }
      else kruemel(t.o.position.x, t.o.position.z);
    }
    if (A.bissen === REICHT) sage('mama', 'Na, hat es geschmeckt? Du darfst natürlich noch weiteressen.');
    blinke();
  }
  var PLATZ0 = PLATZ;
  function knack() { for (var i = 0; i < 3; i++) KERN.ton(180 + Math.random() * 140, 0.035, 'square', 0.035, i * 0.07); }
  // ein paar Krümel bleiben auf dem Teller
  function kruemel(x, z) { var S = new STUBEN.Sammler(); S.ort(0, 0, 0); for (var i = 0; i < 5; i++) S.K(0.007, 0.005, 0.006, 0xc89858, x + Math.sin(i * 2.3) * 0.03, HOCH + 0.026, z + Math.cos(i * 1.7) * 0.03); S.fertig(A.g, dingMat); }
  function fuelle() { A.saft.visible = A.becher > 0.05; A.saft.position.y = 0.012 + 0.07 * A.becher; }
  function giesse() { A.becher = 1; fuelle(); KERN.ton(300, 0.3, 'sine', 0.1); KERN.ton(420, 0.25, 'sine', 0.08, 0.2); setzePose('tischNimm', 0.8); }
  function trinke() {
    if (!A || A.warte || A.kaut > 0) return;
    if (A.becher < 0.1) { giesse(); return; }
    A.kaut = 1.0; setzePose('tischIss', 1.1); A.becher = Math.max(0, A.becher - 0.34);
    var o = A.cup, heim = A.cupHeim || (A.cupHeim = o.position.clone()); C.S.figur.gelenke.kopf.getWorldPosition(v3);
    fliege(o, new THREE.Vector3(v3.x + 0.15, v3.y - 0.02, v3.z + 0.02), 0.35, function () { fuelle(); [0, 1, 2].forEach(function (i) { KERN.ton(210 - i * 20, 0.06, 'sine', 0.12, i * 0.13); }); setTimeout(function () { if (A) fliege(o, heim.clone(), 0.35); }, 420); });
  }

  // ---------- Antippen im Bild ----------
  // Wir suchen, welches Ding dem Finger auf dem Bildschirm am nächsten ist. So trifft man auch mit einem dicken Daumen.
  function tipp(e) {
    if (!A || A.warte) return;
    var beste = null, bd = Math.max(46, window.innerHeight * 0.075);
    function pruef(x, y, z, tun, plus) { v3.set(x, y, z).project(C.kamera()); var dd = Math.hypot((v3.x + 1) / 2 * window.innerWidth - e.clientX, (1 - v3.y) / 2 * window.innerHeight - e.clientY) - (plus || 0); if (dd < bd) { bd = dd; beste = tun; } }
    A.teller.forEach(function (t) { if (t.da) pruef(t.o.position.x, t.o.position.y + 0.02, t.o.position.z, function () { beisse(t); }, 8); });
    pruef(A.cup.position.x, HOCH + 0.06, A.cup.position.z, trinke, 4);
    A.karte.forEach(function (was) { pruef(A.vorrat[was].x, HOCH + 0.05, A.z, function () { nimm(was); }); });
    if (beste) beste();
  }

  // ---------- Reden ----------
  // Eine Sprechblase über dem Kopf. Sie ist ein Stück Webseite, damit lange Sätze umbrechen und gut zu lesen sind.
  function blase() { var b = document.getElementById('tischRede'); if (!b) { b = document.createElement('div'); b.id = 'tischRede'; document.body.appendChild(b); } return b; }
  function text(t) { return t.replace(/\{pferd\}/g, (PFERDE.hol(STAND.meins()) || { name: 'dein Pferd' }).name).replace(/\{ich\}/g, KERN.spieler().name || 'du'); }
  function sage(wer, t) {
    if (!wer) { KERN.meldung(t, 'knapp'); return; }
    var L = A.leute.filter(function (l) { return wer === 'kind' ? l.kind : l.id === wer; }); if (!L.length) return;
    L = wer === 'kind' && A.redet && A.redet.kind ? A.redet : L[Math.floor(Math.random() * L.length)];
    var b = blase(); t = text(t); b.innerHTML = '<b>' + KERN.esc(L.name) + '</b>' + KERN.esc(t); b.className = 'da';
    A.spricht = L; if (L.kind) A.redet = L; A.sprichtT = 1.8 + t.length * 0.065; A.pause = A.sprichtT + 0.5;
  }
  function redeSchritt(dt) {
    A.pause -= dt; if (A.sprichtT > 0) A.sprichtT -= dt;
    var b = blase();
    if (!(A.sprichtT > 0) || !A.spricht) { b.className = ''; A.spricht = null; }
    else {
      A.spricht.figur.gelenke.kopf.getWorldPosition(v3); v3.y += A.spricht.vorn ? -0.12 : 0.36; v3.project(C.kamera());
      // Wer vorn sitzt (Rücken zu uns), spricht nach unten: So bleibt der Tisch frei. Die anderen sprechen nach oben.
      var unten = !!A.spricht.vorn, B = b.offsetWidth, x = Math.max(B / 2 + 8, Math.min(window.innerWidth - B / 2 - 8, (v3.x + 1) / 2 * window.innerWidth)), y = (1 - v3.y) / 2 * window.innerHeight;
      y = unten ? Math.min(window.innerHeight - b.offsetHeight - KERN.el('werkzeuge').offsetHeight - 24, y) : Math.max(b.offsetHeight + 62, y); b.className = unten ? 'da unten' : 'da';
      b.style.left = x + 'px'; b.style.top = y + 'px';
    }
    if (A.pause <= 0 && !A.warte) {
      if (A.rede.length) { var r = A.rede.shift(); sage(r[0], r[1]); if (r[2]) REDEN.liesVor(r[1], r[2], r[0]); if (!A.rede.length) A.pause += 4; }
      else if (A.themen.length) { A.redet = null; A.rede = A.themen.shift()[1].slice(); A.pause = 0.1; }
      else A.pause = 5;
    }
  }

  // ---------- Fertig: Mamas Frage, dann das Malbuch ----------
  function frage() {
    if (!A || A.warte) return;
    var L = A.zeit === 'abend' ? BILDERBUCH.auswahl() : [];
    A.warte = 'frage'; A.sprichtT = 0; blase().className = ''; REDEN.liesVor('', '', 'lotte');
    if (L.length < 2) { malbuch(L[0] && L[0].id); return; }
    KERN.zeigeKarte('unten', '<div class="klein">Lottes Mama fragt</div><h2>Was war heute das Schönste?</h2>', L.map(function (l) { return { text: l.text, aktion: function () { malbuch(l.id); } }; }));
  }
  function malbuch(liebstes) { C.zeigeWerkzeug(null); BILDERBUCH.zeige(A.zeit, liebstes, ende); }
  function ende() {
    if (!A) return;
    var zeit = A.zeit, wer = A.leute, S = C.S;
    aufraeumen();
    PERSONEN.freund('lotte', 1); wer.forEach(function (L) { if (L.kind) PERSONEN.freund(L.id, 1); });
    d.gegessen = d.gegessen || {}; d.gegessen[zeit] = KALENDER.tag();
    d.stunde = Math.max(d.stunde, zeit === 'frueh' ? HAEUSER.FRUEH_ENDE : HAEUSER.ABEND_ENDE);      // fertig ist fertig: Der Tag geht weiter
    STAND.speichere();
    S.figur.setzePose('steh', true);
    C.frei();
    KERN.meldung((zeit === 'frueh' ? '🥐 Gestärkt in den Tag!' : '🍲 Satt und glücklich!') + '  ❤️ Lotte' + (wer.some(function (L) { return L.kind; }) ? ' und die Ferienkinder' : ''), 'perfekt');
  }
  function aufraeumen() {
    var S = C.S;
    A.leute.forEach(function (L) { if (L.kind) L.kind.still = false; });
    C.szene.remove(A.g); REDEN.liesVor('', '', 'lotte'); blase().className = ''; C.zeigeWerkzeug(null);
    Object.keys(familie).forEach(function (id) { familie[id].wurzel.visible = false; });
    C.maedchen[0].figur.wurzel.visible = true;
    S.x = A.woher[0]; S.z = A.woher[1]; PLATZ = PLATZ0;
    document.body.classList.remove('am-tisch');
    A = null; C.setzeKamera(null, true); C.haltFinger(false);
  }
  // Mitten im Essen aufstehen (Zurück-Knopf oder Welt verlassen)
  function abbruch() { if (!A) return; aufraeumen(); KERN.schliesseKarte(); C.S.figur.setzePose('steh', true); C.setzeModus('frei'); }

  // ---------- Jedes Bild ----------
  // Wie sitzt jemand am Tisch? Mal kaut er, mal greift er zu. Das benutzen auch die Ferienkinder (js/ferienkinder.js).
  function sitzPose(nr, t) { var p = (t + nr * 2.3) % 7; return p < 1.0 ? 'tischIss' : p > 3.4 && p < 4.1 ? 'tischNimm' : 'tischSitz'; }
  function schritt(dt, ort, zeit) {
    if (!TISCHE) return;
    var vor = !zeit && MITHELFEN.vorgedeckt(); zeigeFern(ort, zeit || vor, !!vor);
    schilder.forEach(function (s) { s[0].visible = Math.hypot(C.S.x - s[1], C.S.z - s[2]) < 9; });
    if (!A) return;
    A.t += dt; if (A.kaut > 0) A.kaut -= dt;
    d.stunde = Math.min(d.stunde, A.stunde + 0.02);              // beim Essen bleibt die Uhr fast stehen, sonst wären die Ferienkinder plötzlich weg
    if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) { A.bw = window.innerWidth; A.bh = window.innerHeight; kamera(); }
    // was fliegt, fliegt in einem kleinen Bogen
    for (var i = A.flug.length - 1; i >= 0; i--) {
      var F = A.flug[i]; F.t += dt; var k = Math.min(1, F.t / F.dauer), w = k * k * (3 - 2 * k);
      F.o.position.lerpVectors(F.von, F.nach, w); F.o.position.y += Math.sin(k * Math.PI) * 0.12;
      if (k >= 1) { A.flug.splice(i, 1); if (F.fertig) F.fertig(); }
    }
    // du
    A.poseT -= dt; C.S.figur.setzePose(A.poseT > 0 ? A.pose : 'tischSitz');
    // die anderen
    A.leute.forEach(function (L, nr) {
      if (!L.kind) { L.figur.setzePose(A.spricht === L ? 'tischRedet' : sitzPose(nr, A.t)); L.figur.bewege(dt); }
      L.next -= dt;
      if (L.next < 0) { L.next = 5 + nr * 0.6; var r = L.essen.children.filter(function (c) { return c.visible; }); if (r.length) r[0].visible = false; else neuesEssen(L); }
    });
    redeSchritt(dt);
  }
  // Der Knopf am Tisch
  function redet(G) { return !!(A && A.spricht && A.spricht.kind === G); }
  function aktionen(vor, S, ort, zeit) {
    var T = TISCHE[ort], schon = d.gegessen && d.gegessen[zeit] === KALENDER.tag();
    if (schon || S.reitet) return;
    var was = zeit === 'frueh' ? '🥐 Mitfrühstücken' : '🍲 Mit zu Abend essen';
    vor(T.mitte[0], T.mitte[1], 3.2, S.fuehrt ? null : was, S.fuehrt ? null : function () { starte(ort, zeit); }, S.fuehrt ? 'Bring erst dein Pferd in die Box, dann kannst du mitessen.' : undefined);
  }
  function hinweis() { return !A ? null : A.warte ? '' : A.bissen === 0 && !A.teller.length ? 'Tippe auf eine Platte in der Mitte: Du nimmst dir etwas auf deinen Teller.' : A.bissen < 2 ? 'Tippe auf das Essen auf deinem Teller: Du beißt ab.' : ''; }

  return { baue: baue, hochstuhl: hochstuhl, stuhlFuer: stuhlFuer, teile: { HOCH: HOCH, teller: teller, besteck: besteck, becher: becher, mat: mat }, text: text, schritt: schritt, aktionen: aktionen, tipp: tipp, hinweis: hinweis, abbruch: abbruch, sitzPose: sitzPose, redet: redet, offen: function () { return !!A; },
    test: { kamera: function () { return C.kamera(); }, starte: starte, nimm: nimm, beisse: beisse, trinke: trinke, frage: frage, ende: ende, stand: function () { return A; }, SPEISEN: SPEISEN } };
})();
