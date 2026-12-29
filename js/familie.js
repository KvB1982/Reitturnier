// ============================================================
//  FAMILIE  -  Lottes Familie im Bauernhaus
//
//  Mama, Papa, Oma Rosa und der kleine Bruder Mats wohnen hier. Jeder
//  hat einen Tagesplan (Liste PLAN): kochen, Zeitung lesen, stricken,
//  mit Bauklötzen spielen, Zähne putzen, ins Bett gehen. Ist im Plan
//  etwas Neues dran, geht die Person zu Fuß dorthin.
//
//  Ein Tagesplan ist eine Liste aus [ab wie viel Uhr, wo]. Das „Wo“ ist
//  ein Name aus der Liste ORTE. Dort steht, wo man steht oder sitzt und
//  was man dabei tut (Liste TUN). Etwas Neues ist also nur ein Eintrag.
//
//  Damit das Spiel schnell bleibt, gibt es die Familie nur zu sehen, wenn
//  du im Bauernhaus bist oder beim Essen am Tisch im Hof stehst. Kommst du
//  herein, sind alle schon da, wo sie um diese Uhrzeit hingehören.
//
//  Gespräche: js/reden.js (mama, papa, oma, mats). Mitessen: js/tisch.js.
//  Tisch decken und Kekse backen: js/mithelfen.js.
// ============================================================
var FAMILIE = (function () {
  'use strict';
  var d = STAND.daten, C = null;

  // ---------- Zum Einstellen ----------
  var GEHEN = { mama: 1.15, papa: 1.1, oma: 0.75, mats: 1.6, lotte: 1.2 };       // Meter in der Sekunde
  var MATS = 0.68;                                   // so klein ist Mats (die Ferienkinder: 0,8)
  var HOF_NAH = 15;                                  // so nah muss man am Hoftisch sein, damit man die Familie dort sieht
  var MITTAG = [12.2, 12.9];                         // Mittagessen in der Küche
  var SPRUCH_NAH = 4.2, SPRUCH_PAUSE = 14;           // ab wann jemand von allein etwas sagt (Meter), und wie lange danach Ruhe ist (Sekunden)

  // ---------- Wer wohnt hier? ----------
  var LEUTE = {
    mama: { name: 'Lottes Mama', art: 'frau', jacke: '#5f8f86', hose: '#4a5a78', stiefel: '#5a3a22', haare: '#a65a2a', frisur: 'dutt' },
    papa: { name: 'Lottes Papa', art: 'mann', jacke: '#8a3f35', hose: '#3a4658', stiefel: '#3a2a1c', haare: '#5a3a22', frisur: 'kurz' },
    oma: { name: 'Oma Rosa', art: 'frau', jacke: '#9a6fa8', hose: '#5b4a5e', stiefel: '#4a3a4a', haare: '#d9d6d0', frisur: 'dutt' },
    mats: { name: 'Mats', art: 'junge', jacke: '#f1a32e', hose: '#3f6f9a', stiefel: '#c0392b', haare: '#b5703a', frisur: 'kurz' },
    lotte: { name: 'Lotte' }                         // Lotte sieht aus wie draußen auf dem Hof (js/hof.js)
  };
  var ROLLE = 'familie';
  PERSONEN.neu({ id: 'mama', name: LEUTE.mama.name, rolle: ROLLE, alter: 39, mag: 'Backen und frühes Aufstehen', sagt: 'hat immer etwas im Ofen' });
  PERSONEN.neu({ id: 'papa', name: LEUTE.papa.name, rolle: ROLLE, alter: 41, mag: 'Traktoren und schlechte Witze', sagt: 'liest die Zeitung von hinten nach vorn' });
  PERSONEN.neu({ id: 'oma', name: LEUTE.oma.name, rolle: ROLLE, alter: 72, mag: 'Stricken und alte Geschichten', sagt: 'ist früher selbst Turniere geritten' });
  PERSONEN.neu({ id: 'mats', name: LEUTE.mats.name, rolle: ROLLE, alter: 5, junge: true, mag: 'Bauklötze und Kekse', sagt: 'ist Lottes kleiner Bruder' });

  // ---------- Was man tun kann ----------
  // posen = zwischen diesen Haltungen wechselt die Person (takt = Sekunden), ding = was sie dabei hat
  var SITZ = { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], hoch: 0.62 };
  function sitz(o) { var p = {}, k; for (k in SITZ) p[k] = SITZ[k]; for (k in o) p[k] = o[k]; return p; }
  var TUN = {
    ruehren: { ding: 'loeffel', takt: 0.45, posen: [{ armR: [-1.0, 0, -0.12], ellR: [-0.75, 0, 0], armL: [-0.45, 0, 0.35], ellL: [-1.2, 0, 0], rumpf: [0.1, 0, 0], kopf: [0.22, 0, 0], hoch: 0.8 }, { armR: [-1.0, 0, 0.16], ellR: [-0.9, 0, 0], armL: [-0.45, 0, 0.35], ellL: [-1.2, 0, 0], rumpf: [0.1, 0.05, 0], kopf: [0.22, 0, 0], hoch: 0.8 }] },
    schneiden: { ding: 'messer', takt: 0.32, posen: [{ armR: [-0.75, 0, 0], ellR: [-0.85, 0, 0], armL: [-0.75, 0, -0.1], ellL: [-0.8, 0, 0], rumpf: [0.14, 0, 0], kopf: [0.35, 0, 0], hoch: 0.8 }, { armR: [-0.9, 0, 0], ellR: [-0.95, 0, 0], armL: [-0.75, 0, -0.1], ellL: [-0.8, 0, 0], rumpf: [0.14, 0, 0], kopf: [0.35, 0, 0], hoch: 0.8 }] },
    kneten: { takt: 0.6, posen: [{ armR: [-0.95, 0, 0.05], ellR: [-0.35, 0, 0], armL: [-0.95, 0, -0.05], ellL: [-0.35, 0, 0], rumpf: [0.3, 0, 0], kopf: [0.2, 0, 0], hoch: 0.8 }, { armR: [-0.75, 0, 0.05], ellR: [-0.8, 0, 0], armL: [-0.75, 0, -0.05], ellL: [-0.8, 0, 0], rumpf: [0.12, 0, 0], kopf: [0.2, 0, 0], hoch: 0.8 }] },
    abwaschen: { ding: 'schwamm', takt: 0.5, posen: [{ armR: [-0.8, 0, 0.05], ellR: [-0.6, 0, 0], armL: [-0.8, 0, -0.05], ellL: [-0.6, 0, 0], rumpf: [0.18, 0, 0], kopf: [0.25, 0, 0], hoch: 0.8 }, { armR: [-0.7, 0, 0.22], ellR: [-0.8, 0, 0], armL: [-0.8, 0, -0.05], ellL: [-0.6, 0, 0], rumpf: [0.18, 0, 0], kopf: [0.25, 0, 0], hoch: 0.8 }] },
    giessen: { ding: 'kanne', posen: [{ armR: [-1.15, 0, -0.1], ellR: [-0.35, 0, 0], armL: [-0.1, 0, 0.12], rumpf: [0.12, 0, 0], kopf: [0.2, 0, 0], hoch: 0.8 }] },
    waesche: { ding: 'waesche', takt: 2.2, posen: [{ armR: [-0.75, 0, -0.1], armL: [-0.75, 0, 0.1], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0], kopf: [0.2, 0, 0], hoch: 0.8 }, { armR: [-1.2, 0, 0.1], armL: [-0.75, 0, 0.1], ellL: [-1.0, 0, 0], ellR: [-0.3, 0, 0], rumpf: [0.25, 0, 0], kopf: [0.2, 0, 0], hoch: 0.8 }] },
    zaehne: { ding: 'buerste', takt: 0.16, posen: [{ armR: [-1.12, 0.8, -0.34], ellR: [-1.9, 0, 0], hoch: 0.8 }, { armR: [-1.12, 0.72, -0.24], ellR: [-1.9, 0, 0], hoch: 0.8 }] },
    zeitung: { ding: 'zeitung', takt: 5, posen: [sitz({ armL: [-0.75, 0, 0.12], armR: [-0.75, 0, -0.12], ellL: [-1.05, 0, 0], ellR: [-1.05, 0, 0], kopf: [0.15, 0, 0] }), sitz({ armL: [-0.75, 0, 0.12], armR: [-0.75, 0, -0.12], ellL: [-1.05, 0, 0], ellR: [-1.05, 0, 0], kopf: [0.18, 0.25, 0] })] },
    lesen: { ding: 'buch', takt: 6, posen: [sitz({ armL: [-0.6, 0, -0.1], armR: [-0.6, 0, 0.1], ellL: [-1.2, 0, 0], ellR: [-1.2, 0, 0], kopf: [0.35, 0, 0] }), sitz({ armL: [-0.6, 0, -0.1], armR: [-0.8, 0, 0.1], ellL: [-1.2, 0, 0], ellR: [-1.0, 0, 0], kopf: [0.3, 0.1, 0] })] },
    stricken: { ding: 'strick', takt: 0.5, posen: [sitz({ armL: [-0.45, 0, 0], armR: [-0.45, 0, 0], ellL: [-1.35, 0, 0], ellR: [-1.35, 0, 0], kopf: [0.3, 0, 0] }), sitz({ armL: [-0.5, 0, -0.06], armR: [-0.4, 0, 0.1], ellL: [-1.25, 0, 0], ellR: [-1.45, 0, 0], kopf: [0.3, 0, 0] })] },
    nicken: { takt: 3, posen: [sitz({ armL: [-0.35, 0, 0.05], armR: [-0.35, 0, -0.05], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0], kopf: [0.4, 0, 0.15], rumpf: [-0.08, 0, 0] }), sitz({ armL: [-0.35, 0, 0.05], armR: [-0.35, 0, -0.05], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0], kopf: [0.5, 0, 0.15], rumpf: [-0.04, 0, 0] })], schlaeft: true },
    malen: { ding: 'stift', takt: 0.5, posen: [sitz({ armL: [-0.7, 0, 0.1], armR: [-0.75, 0, 0], ellL: [-0.9, 0, 0], ellR: [-0.9, 0, 0], rumpf: [0.16, 0, 0], kopf: [0.35, 0, 0] }), sitz({ armL: [-0.7, 0, 0.1], armR: [-0.8, 0, 0.16], ellL: [-0.9, 0, 0], ellR: [-0.8, 0, 0], rumpf: [0.16, 0, 0], kopf: [0.35, 0, 0] })] },
    putzt: { ding: 'messer', takt: 0.5, posen: [sitz({ armL: [-0.65, 0, -0.05], armR: [-0.65, 0, 0], ellL: [-1.1, 0, 0], ellR: [-1.1, 0, 0], rumpf: [0.08, 0, 0], kopf: [0.3, 0, 0] }), sitz({ armL: [-0.65, 0, -0.05], armR: [-0.75, 0, 0.1], ellL: [-1.1, 0, 0], ellR: [-1.0, 0, 0], rumpf: [0.08, 0, 0], kopf: [0.3, 0, 0] })] },
    kaffee: { ding: 'zeitung', takt: 4, posen: [sitz({ armL: [-0.75, 0, 0.12], armR: [-0.75, 0, -0.12], ellL: [-1.05, 0, 0], ellR: [-1.05, 0, 0], kopf: [0.15, 0, 0] })] },
    klotz: { takt: 1.1, posen: [{ beinL: [-1.45, 0, 0.35], beinR: [-1.45, 0, -0.35], knieL: [0.3, 0, 0], knieR: [0.3, 0, 0], armL: [-0.5, 0, 0.2], ellL: [-0.6, 0, 0], armR: [-1.0, 0, 0], ellR: [-0.2, 0, 0], rumpf: [0.3, 0, 0], kopf: [0.2, 0, 0], hoch: 0.16 }, { beinL: [-1.45, 0, 0.35], beinR: [-1.45, 0, -0.35], knieL: [0.3, 0, 0], knieR: [0.3, 0, 0], armL: [-0.5, 0, 0.2], ellL: [-0.6, 0, 0], armR: [-0.7, 0, 0], ellR: [-1.2, 0, 0], rumpf: [0.1, 0, 0], kopf: [0.2, 0, 0], hoch: 0.16 }] },
    schaukeln: { posen: [{ beinL: [-0.9, 0, 0.5], beinR: [-0.9, 0, -0.5], knieL: [1.3, 0, 0], knieR: [1.3, 0, 0], armL: [-1.0, 0, 0], armR: [-1.0, 0, 0], ellL: [-0.4, 0, 0], ellR: [-0.4, 0, 0], rumpf: [0.12, 0, 0], hoch: 0.62 }], wippt: true },
    schlafen: { posen: [{ ganz: [-1.5, 0, 0], armL: [0, 0, 0.12], armR: [0, 0, -0.12], hoch: 0.8 }], schlaeft: true },
    essen: { essen: true, posen: [SITZ] }
  };

  // ---------- Wo man es tut ----------
  // stock: 0 = unten, 1 = oben, 9 = im Hof, -1 = nicht zu sehen. x, z = dort steht oder sitzt man, kurs = Blickrichtung, y = Sitzhöhe,
  // davor = bis hierher geht man zu Fuß (Sitzplätze stehen im Weg), dann setzt man sich hin.
  var N = Math.PI, O = Math.PI / 2, W = -Math.PI / 2;
  var ORTE = {
    herd: { stock: 0, x: 47.1, z: -24.5, kurs: N, tun: 'ruehren', dazu: 'topf' },
    platte: { stock: 0, x: 48.75, z: -24.65, kurs: N, tun: 'schneiden', dazu: 'brett' },
    teig: { stock: 0, x: 48.75, z: -24.65, kurs: N, tun: 'kneten', dazu: 'teig' },
    spuele: { stock: 0, x: 45.3, z: -24.65, kurs: N, tun: 'abwaschen', dazu: 'schaum' },
    sofa: { stock: 0, x: 39.6, z: -25.12, kurs: 0, sitz: 0.44, davor: [39.7, -24.6], tun: 'zeitung' },
    sofa2: { stock: 0, x: 40.45, z: -25.12, kurs: 0, sitz: 0.44, davor: [40.4, -24.6], tun: 'lesen' },
    sessel: { stock: 0, x: 42.2, z: -22.63, kurs: W - 0.35, sitz: 0.44, davor: [41.45, -22.85], tun: 'lesen' },
    schaukel: { stock: 0, x: 49.88, z: -19.12, kurs: -2.3, sitz: 0.46, davor: [49.2, -19.75], tun: 'stricken' },
    nickerchen: { stock: 0, x: 49.88, z: -19.12, kurs: -2.3, sitz: 0.46, davor: [49.2, -19.75], tun: 'nicken' },
    pflanze: { stock: 0, x: 38.3, z: -18.75, kurs: -1.15, tun: 'giessen' },
    gemuese: { stock: 0, x: 49.02, z: -21.1, kurs: W, sitz: 0.5, davor: [49.6, -21.1], tun: 'putzt', dazu: 'moehren' },
    kaffee: { stock: 0, x: 48.1, z: -20.3, kurs: N, sitz: 0.5, davor: [48.1, -19.8], tun: 'kaffee', dazu: 'tasse' },
    teppich: { stock: 0, x: 40.6, z: -22.55, kurs: N + 0.5, tun: 'klotz', dazu: 'turm' },
    malen: { stock: 0, x: 48.8, z: -21.85, kurs: W + 0.75, sitz: 0.62, davor: [49.3, -22.3], tun: 'malen', dazu: 'bild' },
    helfer: { stock: 0, x: 49.5, z: -24.68, kurs: N, y: 0.34, davor: [49.6, -24.2], tun: 'kneten', dazu: 'schemel' },
    kammer: { stock: -1, x: 50.4, z: -22.1, kurs: O, tuer: 0 },
    draussen: { stock: -1, x: 43.2, z: -18.35, kurs: 0, tuer: 0 },
    bettMama: { stock: 1, x: 42.86, z: -23.98, kurs: 0, bett: 0.5, davor: [42.4, -23.2], tun: 'schlafen', dazu: 'deckeEltern' },
    bettPapa: { stock: 1, x: 43.74, z: -23.98, kurs: 0, bett: 0.5, davor: [44.2, -23.2], tun: 'schlafen', dazu: 'deckeEltern' },
    bettMats: { stock: 1, x: 41.76, z: -18.95, kurs: 0, bett: 0.53, davor: [42.6, -19.2], tun: 'schlafen', dazu: 'deckeMats' },
    bettLotte: { stock: 1, x: 47.2, z: -23.95, kurs: 0, bett: 0.5, davor: [48.2, -23.8], tun: 'schlafen', dazu: 'deckeLotte' },
    schreibtisch: { stock: 1, x: 49.58, z: -21.5, kurs: O, sitz: 0.5, davor: [49.0, -21.9], tun: 'malen' },
    bad: { stock: 1, x: 40.1, z: -19.5, kurs: O, tun: 'zaehne' },
    badTritt: { stock: 1, x: 40.28, z: -19.5, kurs: O, y: 0.24, davor: [39.8, -19.5], tun: 'zaehne', dazu: 'tritt' },
    kommode: { stock: 1, x: 41.4, z: -24.4, kurs: W, tun: 'waesche' },
    pferd: { stock: 1, x: 45.2, z: -19.03, kurs: 0.97, y: 0.42, davor: [44.6, -20.1], tun: 'schaukeln' },
    vorlesen: { stock: 1, x: 42.62, z: -19.75, kurs: W, sitz: 0.42, davor: [42.6, -20.5], tun: 'lesen', dazu: 'hocker' }
  };

  // ---------- Der Tagesplan ----------
  // [ab wie viel Uhr, wo].  essen = am Tisch (bei Sonne im Hof), mittag = am Küchentisch
  var PLAN = {
    mama: [[0, 'bettMama'], [6.2, 'bad'], [6.6, 'herd'], [8.0, 'essen'], [8.6, 'spuele'], [9.3, 'kommode'], [10.1, 'platte'], [11.2, 'herd'], [12.2, 'mittag'], [12.9, 'spuele'], [13.5, 'sofa2'], [14.7, 'teig'], [17.0, 'herd'], [18.5, 'essen'], [19.4, 'kommode'], [19.8, 'vorlesen'], [20.6, 'sofa2'], [22.2, 'bettMama']],
    papa: [[0, 'bettPapa'], [5.8, 'bad'], [6.2, 'kaffee'], [8.0, 'essen'], [8.6, 'draussen'], [12.2, 'mittag'], [12.9, 'sofa'], [14.0, 'draussen'], [17.4, 'sofa'], [18.5, 'essen'], [19.4, 'spuele'], [20.1, 'sofa'], [22.0, 'bettPapa']],
    oma: [[0, 'kammer'], [6.7, 'pflanze'], [7.1, 'schaukel'], [8.0, 'essen'], [8.6, 'schaukel'], [10.4, 'gemuese'], [12.2, 'mittag'], [12.9, 'nickerchen'], [14.4, 'pflanze'], [14.8, 'gemuese'], [16.4, 'schaukel'], [18.5, 'essen'], [19.4, 'schaukel'], [21.0, 'kammer']],
    mats: [[0, 'bettMats'], [7.0, 'teppich'], [8.0, 'essen'], [8.6, 'teppich'], [9.7, 'pferd'], [10.8, 'malen'], [12.2, 'mittag'], [12.9, 'bettMats'], [14.2, 'teppich'], [15.0, 'helfer'], [16.4, 'pferd'], [17.2, 'malen'], [18.5, 'essen'], [19.4, 'badTritt'], [19.8, 'bettMats']],
    lotte: [[0, 'bettLotte'], [6.5, 'draussen'], [20.3, 'schreibtisch'], [21.2, 'bettLotte']]
  };
  var IDS = ['mama', 'papa', 'oma', 'mats', 'lotte'];

  // Was jemand von allein sagt, wenn du vorbeikommst: je Ort ein paar Sätze (nur Text, noch ohne Aufnahme)
  var SPRUECHE = {
    mama: { herd: ['Riecht ihr das? Heute gibt es etwas Gutes!', 'Vorsicht, der Topf ist heiß.'], platte: ['Wer hat schon wieder die Gurkenscheiben gemopst?'], teig: ['Der Teig muss noch ein bisschen geknetet werden.', 'Magst du mir beim Backen helfen?'], spuele: ['Abwaschen geht viel schneller, wenn jemand abtrocknet.'], kommode: ['Schon wieder drei Socken, und keine passt zur anderen!'], sofa2: ['Endlich mal die Füße hoch.'], vorlesen: ['„… und das kleine Pony lief immer der Nase nach.“'] },
    papa: { sofa: ['Hier steht: Morgen wird es trocken. Oder nass.', 'Kennst du den? Was macht ein Pferd auf dem Dach? Aussicht genießen!'], kaffee: ['Erst der Kaffee, dann die Kühe von nebenan.'], spuele: ['Ich wasche ab. Merkt euch das Datum!'] },
    oma: { schaukel: ['Zwei rechts, zwei links. Das wird ein Schal für Mats.', 'Komm nur her, Kind. Hier ist es warm.'], pflanze: ['So, meine Grünen, jetzt gibt es was zu trinken.'], gemuese: ['Eine Möhre in den Topf, eine Möhre für die Pferde.'], nickerchen: ['Chrrr … püüüh …'] },
    mats: { teppich: ['Das wird ein Stall! Mit einem Turm!', 'Nicht umschubsen!'], pferd: ['Hüa! Ich bin der Schnellste!'], malen: ['Das bist du. Und das ist dein Pferd. Und das ist ein Hai.'], helfer: ['Ich darf den Teig hauen!'], badTritt: ['Schau mal, Schaumbart!'] },
    lotte: { schreibtisch: ['Nur noch eine Matheaufgabe, dann bin ich fertig!'] }
  };

  // ---------- Dinge in der Hand ----------
  var dingMat = null;
  function sammler() { var S = new STUBEN.Sammler(); S.ort(0, 0, 0); return S; }
  function fertig(S) { if (!dingMat) dingMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }); var g = new THREE.Group(); S.fertig(g, dingMat); return g; }
  // an = an welchem Gelenk, ort = wo genau
  var DINGE = {
    loeffel: { an: 'handR', bau: function (S) { S.W(0.012, 0.012, 0.34, 0xc9a06a, 0, -0.1, 0.05, { rx: 0.2 }, 6); } },
    messer: { an: 'handR', bau: function (S) { S.K(0.016, 0.024, 0.09, 0x7a4a2a, 0, -0.02, 0.03).K(0.006, 0.03, 0.13, 0xcfd6dc, 0, -0.02, 0.14); } },
    schwamm: { an: 'handR', bau: function (S) { S.K(0.1, 0.04, 0.07, 0xf1c40f, 0, -0.05, 0.02).Ku(0.03, 0xffffff, 0.03, -0.07, 0.04).Ku(0.025, 0xffffff, -0.03, -0.07, 0.01); } },
    kanne: { an: 'handR', bau: function (S) { S.W(0.08, 0.09, 0.15, 0x4f9a6f, 0, -0.1, 0.05, null, 12).W(0.012, 0.018, 0.2, 0x4f9a6f, 0, -0.06, 0.2, { rx: 1.0 }, 6).W(0.03, 0.02, 0.03, 0x3f7a5a, 0, -0.005, 0.28, { rx: 1.0 }, 8).R(0.06, 0.01, 0x3f7a5a, 0, 0, 0.0, { ry: O }); } },
    buerste: { an: 'handR', bau: function (S) { S.K(0.01, 0.01, 0.15, 0x2e86c1, 0, -0.02, 0.05).K(0.012, 0.025, 0.035, 0xffffff, 0, 0.0, 0.11); } },
    stift: { an: 'handR', bau: function (S) { S.W(0.008, 0.008, 0.12, 0xe84393, 0, -0.03, 0.03, { rx: 0.4 }, 6); } },
    zeitung: { an: 'rumpf', ort: [0, 0.27, 0.42], rx: -0.35, bau: function (S) { [-1, 1].forEach(function (v) { S.K(0.27, 0.36, 0.004, 0xf4f1e6, v * 0.13, 0, 0.02, { ry: v * 0.25 }); S.K(0.2, 0.035, 0.002, 0x4a4a4a, v * 0.13, 0.13, 0.026, { ry: v * 0.25 }).K(0.09, 0.09, 0.002, 0x9a9a94, v * 0.17, 0.04, 0.03, { ry: v * 0.25 }); for (var k = 0; k < 4; k++) S.K(0.2, 0.008, 0.002, 0xb5b2a8, v * 0.13, -0.05 - k * 0.028, 0.026, { ry: v * 0.25 }); }); } },
    buch: { an: 'rumpf', ort: [0, 0.16, 0.33], rx: -0.75, bau: function (S) { [-1, 1].forEach(function (v) { S.K(0.13, 0.18, 0.012, 0x8e44ad, v * 0.066, 0, 0, { ry: v * 0.22 }).K(0.12, 0.165, 0.014, 0xfffaf0, v * 0.064, 0, -0.008, { ry: v * 0.22 }); }); } },
    strick: { an: 'rumpf', ort: [0, 0.12, 0.34], bau: function (S) { S.K(0.2, 0.22, 0.02, 0xc0392b, 0, -0.07, 0.02, { rx: 0.35 }).K(0.2, 0.03, 0.022, 0xf1c40f, 0, -0.02, 0.022, { rx: 0.35 }).K(0.2, 0.03, 0.022, 0xf1c40f, 0, -0.12, 0.0, { rx: 0.35 }).W(0.006, 0.006, 0.3, 0xd2aa72, 0.05, 0.06, 0.02, { rz: 0.9 }, 5).W(0.006, 0.006, 0.3, 0xd2aa72, -0.05, 0.06, 0.03, { rz: -0.9 }, 5); } },
    waesche: { an: 'rumpf', ort: [0, 0.02, 0.36], bau: function (S) { S.W(0.24, 0.19, 0.18, 0xd9b98a, 0, 0, 0, null, 14).K(0.24, 0.05, 0.2, 0xffffff, 0, 0.1, 0).K(0.2, 0.05, 0.18, 0x5d8fc9, 0.02, 0.14, 0.01, { ry: 0.3 }).K(0.18, 0.05, 0.16, 0xe84393, -0.02, 0.18, 0, { ry: -0.2 }); } }
  };
  function nimmDing(P, was) {
    if (P.was === was) return;
    if (P.was && P.dinge[P.was]) P.dinge[P.was].visible = false;
    P.was = was; if (!was) return;
    if (!P.dinge[was]) {
      var D = DINGE[was], S = sammler(); D.bau(S); var g = fertig(S); if (D.ort) g.position.set(D.ort[0], D.ort[1], D.ort[2]); if (D.rx) g.rotation.x = D.rx;
      P.f.gelenke[D.an].add(g); P.dinge[was] = g;
    }
    P.dinge[was].visible = true;
  }

  // ---------- Dinge, die am Ort stehen, solange jemand dort etwas tut ----------
  var AMORT = {
    topf: function (S) { S.W(0.17, 0.16, 0.2, 0xc0392b, 47.0, 1.03, -25.3, null, 16).W(0.155, 0.155, 0.01, 0xe8a24a, 47.0, 1.12, -25.3, null, 16).K(0.44, 0.03, 0.05, 0x3a3a3a, 47.0, 1.08, -25.3).Ku(0.03, 0xe8622a, 46.95, 1.125, -25.26, { sy: 0.5 }).Ku(0.03, 0x4f9a3f, 47.05, 1.125, -25.35, { sy: 0.5 }); },
    brett: function (S) { S.K(0.46, 0.03, 0.3, 0xc9a06a, 48.75, 0.965, -25.25); for (var i = 0; i < 6; i++) S.W(0.035, 0.035, 0.012, i % 2 ? 0xd3ecaa : 0xe67e22, 48.62 + i * 0.05, 0.99, -25.22 + (i % 2) * 0.05, null, 10); S.W(0.03, 0.03, 0.18, 0x3f8f3a, 48.85, 1.0, -25.32, { rz: O }, 10); },
    teig: function (S) { S.K(0.6, 0.02, 0.4, 0xfff6e2, 48.75, 0.96, -25.25).Ku(0.13, 0xf0d5a0, 48.75, 1.0, -25.2, { sy: 0.55 }).Ku(0.07, 0xf0d5a0, 49.45, 1.0, -25.2, { sy: 0.6 }).W(0.035, 0.035, 0.3, 0xc9a06a, 48.7, 0.99, -25.42, { rz: O }, 10); },
    schaum: function (S) { for (var i = 0; i < 9; i++) S.Ku(0.05 + (i % 3) * 0.012, 0xffffff, 45.1 + (i % 5) * 0.1, 0.985, -25.5 + (i % 3) * 0.09, { sy: 0.6 }); S.W(0.1, 0.1, 0.012, 0x9fc3de, 45.75, 1.05, -25.55, { rx: 1.3 }, 16).W(0.1, 0.1, 0.012, 0xffffff, 45.75, 1.05, -25.5, { rx: 1.3 }, 16); },
    moehren: function (S) { S.W(0.16, 0.11, 0.09, 0x5d8fc9, 48.3, 0.855, -21.1, null, 14); for (var i = 0; i < 6; i++) S.nimm(new THREE.ConeGeometry(0.022, 0.16, 8), 0xe67e22, 48.24 + (i % 3) * 0.06, 0.915 + (i > 2 ? 0.03 : 0), -21.14 + (i % 2) * 0.08, { rz: 1.4, ry: i }); },
    tasse: function (S) { S.W(0.04, 0.035, 0.09, 0xc0392b, 48.4, 0.86, -20.72, null, 12).W(0.034, 0.034, 0.004, 0x4a2a14, 48.4, 0.904, -20.72, null, 12).R(0.025, 0.007, 0xc0392b, 48.445, 0.86, -20.72); },
    turm: function (S) { var f = [0xc0392b, 0xf1c40f, 0x2e86c1, 0x27ae60, 0xe84393]; for (var i = 0; i < 9; i++) S.K(0.1, 0.1, 0.1, f[i % 5], 40.75 + (i % 3) * 0.12 - (i > 5 ? 0.06 : 0), 0.11 + Math.floor(i / 3) * 0.1, -23.0 + (i % 2) * 0.02, { ry: i * 0.12 }); S.nimm(new THREE.ConeGeometry(0.09, 0.13, 4), 0xc0392b, 40.87, 0.42, -23.0, { ry: 0.78 }); [[41.15, -22.75], [40.35, -22.95], [41.25, -22.45], [41.0, -22.3]].forEach(function (p, k) { S.K(0.1, 0.1, 0.1, f[k], p[0], 0.11, p[1], { ry: k }); }); },
    bild: function (S) { S.K(0.24, 0.004, 0.18, 0xfffdf6, 48.36, 0.814, -21.52, { ry: -0.75 }).K(0.08, 0.002, 0.05, 0x8a5a33, 48.36, 0.817, -21.52, { ry: -0.75 }).K(0.03, 0.002, 0.05, 0xf1c40f, 48.44, 0.817, -21.5, { ry: 0.4 }); [0xc0392b, 0x2e86c1, 0x27ae60].forEach(function (f, k) { S.W(0.007, 0.007, 0.1, f, 48.2 + k * 0.03, 0.82, -21.35, { rz: O, ry: k * 0.6 }, 6); }); },
    schemel: function (S) { S.K(0.42, 0.05, 0.36, 0xd2aa72, 49.5, 0.31, -24.68).K(0.04, 0.3, 0.32, 0x9a6b3f, 49.33, 0.15, -24.68).K(0.04, 0.3, 0.32, 0x9a6b3f, 49.67, 0.15, -24.68); },
    tritt: function (S) { S.K(0.36, 0.2, 0.42, 0x5d8fc9, 40.28, 0.12, -19.5); },
    deckeEltern: function (S) { S.K(1.86, 0.2, 1.22, 0x7f9fb8, 43.3, 0.6, -24.22).K(1.87, 0.03, 0.2, 0xffffff, 43.3, 0.7, -24.75); [42.86, 43.74].forEach(function (x) { S.nimm(new THREE.SphereGeometry(0.36, 18, 12), 0x86a6bf, x, 0.62, -24.3, { sy: 0.55, sz: 1.55 }); }); },
    deckeMats: function (S) { S.K(0.94, 0.17, 0.92, 0xf1a32e, 41.76, 0.58, -19.2).K(0.95, 0.03, 0.14, 0xffffff, 41.76, 0.665, -19.6).nimm(new THREE.SphereGeometry(0.27, 18, 12), 0xf5b24a, 41.76, 0.6, -19.25, { sy: 0.55, sz: 1.5 }); },
    deckeLotte: function (S) { var f = [0xe9a6a6, 0xf3d6a0, 0xa9c9a4, 0x9fc3de, 0xf1c0d9, 0xfff3c4]; for (var i = 0; i < 4; i++) for (var k = 0; k < 5; k++) S.K(0.285, 0.2 + (i === 1 || i === 2 ? 0.07 : 0), 0.24, f[(i * 2 + k * 5) % 6], 46.77 + i * 0.285, 0.6, -24.7 + k * 0.24); S.K(1.15, 0.03, 0.16, 0xffffff, 47.2, 0.74, -24.85); },
    hocker: function (S) { S.W(0.2, 0.2, 0.05, 0xc0623a, 42.62, 0.4, -19.75, null, 14).W(0.03, 0.16, 0.38, 0x9a6b3f, 42.62, 0.19, -19.75, null, 8); }
  };
  var amOrt = {}, dampf = [];
  function zeigeAmOrt(name, an) {
    if (!an && !amOrt[name]) return;
    if (!amOrt[name]) { var S = sammler(); AMORT[name](S); amOrt[name] = fertig(S); C.szene.add(amOrt[name]); }
    amOrt[name].visible = an;
  }
  // Dampf über dem Kochtopf: ein paar blasse Kugeln steigen auf
  function dampfSchritt(an) {
    if (an && !dampf.length) for (var i = 0; i < 4; i++) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); C.szene.add(m); dampf.push(m); }
    dampf.forEach(function (m, i) {
      m.visible = an; if (!an) return; var t = (zeit * 0.35 + i / 4) % 1;
      m.position.set(47.0 + Math.sin(zeit + i * 2) * 0.05, 1.16 + t * 0.7, -25.3 + Math.cos(zeit * 0.8 + i) * 0.03); m.scale.setScalar(0.5 + t * 1.3); m.material.opacity = 0.28 * Math.sin(t * Math.PI);
    });
  }

  // ---------- Die Figuren ----------
  var leute = {}, zeit = 0, aktiv = false, stunde = -1, fest = null;
  function holen(id) {
    if (leute[id]) return leute[id];
    var f = id === 'lotte' ? baueFigur(C.maedchen[0].outfit, { helm: false }) : baueFigur(LEUTE[id], { helm: false, kind: id === 'mats' });
    if (id === 'mats') { f.wurzel.scale.setScalar(MATS); f.gelenke.kopf.scale.setScalar(1.22); }
    f.wurzel.visible = false; C.szene.add(f.wurzel);
    return (leute[id] = { id: id, f: f, dinge: {}, was: null, ort: null, weg: [], x: 0, z: 0, y: 0, kurs: 0, stock: -1, phase: 0, t: Math.random() * 5, halt: 0 });
  }
  function figur(id) { return holen(id).f; }
  // Wie hoch steht die Figur, damit sie richtig auf der Sitzfläche sitzt? Große haben längere Beine.
  function hoehe(id, O) {
    if (O.bett) return O.bett;
    if (O.y) return O.y;
    if (!O.sitz) return 0;
    return O.sitz + (id === 'mats' ? 0.055 - 0.62 * MATS : id === 'lotte' ? -0.57 : id === 'papa' ? -0.66 : -0.64);
  }

  // ---------- Am Tisch: wer sitzt wo? ----------
  // Sind Ferienkinder da, sitzen sie auf den Plätzen 0 bis 2, sonst rücken Mama und Papa auf
  function tischOrt(id, kueche) {
    var T = kueche ? HAEUSER.KUECHENTISCH : HAEUSER.HOFTISCH, lang = kueche ? 2.8 : 3.2, s = kueche ? 0 : 9, name = (kueche ? 'K_' : 'H_') + id, voll = !istMittag() && FERIEN.kinder().some(function (G) { return G && G.da; });
    if (id === 'oma') return { name: name, stock: s, x: T[0] + lang / 2 + 0.42, z: T[1], kurs: W, sitz: 0.5, davor: [T[0] + lang / 2 + 1.0, T[1]], tun: 'essen' };
    if (id === 'mats') return { name: name, stock: s, x: T[0] + lang / 2 + 0.2, z: T[1] - 0.75, kurs: W + 0.75, sitz: 0.62, davor: [T[0] + lang / 2 + 0.7, T[1] - 1.2], tun: 'essen' };
    var p = HAEUSER.plaetze(T)[id === 'mama' ? (voll ? 5 : 0) : (voll ? 4 : 2)], v = p[1] < T[1] ? -1 : 1;
    return { name: name, stock: s, x: p[0], z: p[1], kurs: v < 0 ? 0 : N, sitz: 0.5, davor: [p[0], p[1] + v * 0.5], tun: 'essen' };
  }
  function istMittag() { return d.stunde >= MITTAG[0] && d.stunde < MITTAG[1]; }
  function sollOrt(id) {
    var P = PLAN[id], n = P[0][1], i;
    for (i = 0; i < P.length; i++) if (d.stunde >= P[i][0]) n = P[i][1];
    if (n === 'mittag') return tischOrt(id, true);
    if (n === 'essen') return tischOrt(id, HAEUSER.essOrt() === 'kueche');
    var O = ORTE[n]; O.name = n; return O;
  }

  // ---------- Wege im Haus ----------
  // Das Haus wird in kleine Kästchen geteilt. Frei ist, wo kein Möbel steht. Der Weg breitet sich vom Ziel aus wie Wasser.
  var KAST = 0.25, RAND = 0.24, gitter = {};
  function frei(stock, x, z) {
    return !HAEUSER.hindernisse('bauer', stock).some(function (w) { return x > w[0] - RAND && x < w[2] + RAND && z > w[1] - RAND && z < w[3] + RAND; });
  }
  function karte(stock) {
    if (gitter[stock]) return gitter[stock];
    var H = HAEUSER.BAUER, b = Math.round((H.x1 - H.x0) / KAST), t = Math.round((H.z1 - H.z0) / KAST), a = new Uint8Array(b * t);
    for (var j = 0; j < t; j++) for (var i = 0; i < b; i++) a[j * b + i] = frei(stock, H.x0 + (i + 0.5) * KAST, H.z0 + (j + 0.5) * KAST) ? 1 : 0;
    return (gitter[stock] = { a: a, b: b, t: t });
  }
  function weg(stock, x0, z0, x1, z1) {
    var K = karte(stock), H = HAEUSER.BAUER;
    function nah(x, z) {           // das nächste freie Kästchen
      var bi = -1, bd = 1e9, i, j, dd; for (j = 0; j < K.t; j++) for (i = 0; i < K.b; i++) if (K.a[j * K.b + i]) { dd = Math.hypot(H.x0 + (i + 0.5) * KAST - x, H.z0 + (j + 0.5) * KAST - z); if (dd < bd) { bd = dd; bi = j * K.b + i; } } return bi;
    }
    var von = nah(x0, z0), nach = nah(x1, z1), her = new Int32Array(K.a.length).fill(-1), reihe = [nach], k = 0, n, i, j;
    her[nach] = nach;
    while (k < reihe.length && her[von] < 0) {
      n = reihe[k++]; i = n % K.b; j = (n - i) / K.b;
      [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (r) {
        var a = i + r[0], c = j + r[1], m = c * K.b + a; if (a < 0 || c < 0 || a >= K.b || c >= K.t || !K.a[m] || her[m] >= 0) return;
        if (r[0] && r[1] && (!K.a[j * K.b + a] || !K.a[c * K.b + i])) return;                  // nicht über Ecken
        her[m] = n; reihe.push(m);
      });
    }
    if (her[von] < 0) return null;
    var roh = [[x0, z0]], L = []; for (n = von; n !== nach; n = her[n]) roh.push([H.x0 + (n % K.b + 0.5) * KAST, H.z0 + (Math.floor(n / K.b) + 0.5) * KAST]);
    roh.push([x1, z1]);
    // Zacken glätten: immer zum weitesten Punkt, den man in gerader Linie erreicht
    for (i = 0; i < roh.length - 1; i = j) { for (j = roh.length - 1; j > i + 1; j--) if (gerade(stock, roh[i], roh[j])) break; L.push(roh[j]); }
    return L;
  }
  function gerade(stock, a, b) {
    var l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.12);
    for (var i = 1; i < n; i++) if (!frei(stock, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false;
    return true;
  }

  // Sofort an den Platz stellen (wenn du hereinkommst oder die Uhr springt)
  function stelle(P, O) { if (spricht && spricht.id === P.id) spricht = null; P.ort = O; P.weg = []; P.stock = O.stock; P.x = O.x; P.z = O.z; P.y = hoehe(P.id, O); P.kurs = O.kurs; P.da = true; P.neu = true; }
  // Zu Fuß hingehen. Der Weg ist eine Liste: [x, z] = dorthin gehen, { stock, x, z } = Treppe, Tür
  function gehe(P, O) {
    if (spricht && spricht.id === P.id) spricht = null;
    var her = P.ort, L = [], s = P.stock, x = P.x, z = P.z, Tr = HAEUSER.TREPPE.bauer, TUER = ORTE.draussen;
    function zu(tx, tz) { var w = s === 9 ? hofWeg(x, z, tx, tz) : weg(s, x, z, tx, tz); if (!w) w = [{ stock: s, x: tx, z: tz }]; L = L.concat(w); x = tx; z = tz; }
    if (her && her.davor && P.da) { x = her.davor[0]; z = her.davor[1]; L.push([x, z]); }
    if (s === -1) { var t = her || TUER; s = 0; x = t.x; z = t.z; L.push({ stock: 0, x: x, z: z }); }
    var ziel = O.stock === -1 ? 0 : O.stock;
    if (s !== ziel) {
      if (s === 9) { zu(43.2, -16.9); s = 0; x = TUER.x; z = TUER.z; L.push({ stock: 0, x: x, z: z }); }
      if (s !== ziel) {
        if (ziel === 9) { if (s === 1) { zu(Tr.oben[0], Tr.oben[1]); s = 0; x = Tr.unten[0]; z = Tr.unten[1]; L.push({ stock: 0, x: x, z: z }); } zu(TUER.x, TUER.z); s = 9; x = 43.2; z = -16.9; L.push({ stock: 9, x: x, z: z }); }
        else { var ab = s ? Tr.oben : Tr.unten, an = s ? Tr.unten : Tr.oben; zu(ab[0], ab[1]); s = ziel; x = an[0]; z = an[1]; L.push({ stock: s, x: x, z: z }); }
      }
    }
    var p = O.davor || [O.x, O.z]; zu(p[0], p[1]);
    P.ort = O; P.weg = L; P.da = false; P.y = 0; nimmDing(P, null);
  }
  // Im Hof: um den Tisch herum
  function hofWeg(x, z, tx, tz) {
    var T = HAEUSER.HOFTISCH, L = [], a = z < T[1], b = tz < T[1];
    if (a !== b || Math.abs(tz - T[1]) < 0.3 || Math.abs(z - T[1]) < 0.3) { var e = T[0] + 2.75; if (Math.abs(z - T[1]) > 0.3) L.push([e, T[1] + (a ? -1.6 : 1.6)]); if (Math.abs(tz - T[1]) > 0.3) L.push([e, T[1] + (b ? -1.6 : 1.6)]); }
    L.push([tx, tz]); return L;
  }

  // ---------- Sprechblase ----------
  var blase = null, spricht = null, ruhe = 3, gesagt = {}, v3 = new THREE.Vector3();
  function sage(id, text, sek) {
    if (!blase) { blase = document.createElement('div'); blase.id = 'famRede'; document.body.appendChild(blase); }
    blase.innerHTML = '<b>' + KERN.esc(LEUTE[id].name) + '</b>' + KERN.esc(text); spricht = { id: id, t: sek || 2.2 + text.length * 0.06 };
  }
  function blaseSchritt(dt, darf) {
    if (!blase) return;
    if (spricht) { spricht.t -= dt; if (spricht.t <= 0) spricht = null; }
    var P = spricht && leute[spricht.id];
    if (!P || !P.f.wurzel.visible || !darf) { blase.className = ''; return; }
    P.f.gelenke.kopf.getWorldPosition(v3); v3.y += 0.34; v3.project(C.kamera());
    if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.1) { blase.className = ''; return; }
    blase.className = 'da'; var B = blase.offsetWidth;
    blase.style.left = Math.max(B / 2 + 8, Math.min(window.innerWidth - B / 2 - 8, (v3.x + 1) / 2 * window.innerWidth)) + 'px';
    blase.style.top = Math.max(blase.offsetHeight + 60, Math.min(window.innerHeight - 100, (1 - v3.y) / 2 * window.innerHeight)) + 'px';
  }
  function spruchSchritt(dt) {
    ruhe -= dt; if (ruhe > 0 || spricht || REDEN.offen()) return;
    var S = C.S, beste = null, bd = SPRUCH_NAH;
    IDS.forEach(function (id) {
      var P = leute[id]; if (!P || !P.da || !P.f.wurzel.visible || !P.ort) return;
      var L = (SPRUECHE[id] || {})[P.ort.name], w = Math.hypot(P.x - S.x, P.z - S.z), k = id + P.ort.name + KALENDER.tag();
      if (L && (gesagt[k] || 0) < L.length && w < bd) { bd = w; beste = [id, L, k]; }
    });
    if (!beste) { ruhe = 0.5; return; }
    var n = gesagt[beste[2]] || 0; gesagt[beste[2]] = n + 1; sage(beste[0], beste[1][(n + KALENDER.tag()) % beste[1].length]); ruhe = SPRUCH_PAUSE;
  }

  // ---------- Jedes Bild ----------
  function sichtStock() {            // welches Stockwerk sieht man gerade? 0, 1, 9 = Hof, null = nichts
    var S = C.S; if (HAEUSER.offen('bauer')) return HAEUSER.stock();
    var T = HAEUSER.HOFTISCH; return !HAEUSER.imHaus(S.x, S.z) && HAEUSER.essenszeit() && HAEUSER.essOrt() === 'hof' && Math.hypot(S.x - T[0], S.z - T[1]) < HOF_NAH ? 9 : null;
  }
  function lotteDa() { var M = C.maedchen[0]; return d.stunde >= 20.3 ? M.sonder === 'abend' && !M.figur.wurzel.visible : d.stunde < 6.5; }
  function schritt(dt) {
    if (!C) return;
    zeit += dt;
    var sicht = sichtStock();
    if (sicht === null && !fest) {
      if (aktiv) { aktiv = false; IDS.forEach(function (id) { if (leute[id]) leute[id].f.wurzel.visible = false; }); Object.keys(AMORT).forEach(function (n) { zeigeAmOrt(n, false); }); dampfSchritt(false); if (blase) blase.className = ''; }
      return;
    }
    var sprung = !aktiv || Math.abs(d.stunde - stunde) > 0.4; aktiv = true; stunde = d.stunde;
    var amTisch = TISCH.offen(), zeigen = {};
    IDS.forEach(function (id) {
      if (id === 'lotte' && !lotteDa() && !leute.lotte) return;
      var P = holen(id), O = sollOrt(id);
      if (sprung) stelle(P, O); else if (O.name !== (P.ort && P.ort.name)) gehe(P, O);
      if (amTisch) return;                                        // beim Mitessen bewegt js/tisch.js die Figuren
      var F = fest && fest[id];
      if (F) { festSchritt(P, F, dt); return; }
      bewege(P, dt);
      P.f.wurzel.visible = P.stock === sicht && (id !== 'lotte' || lotteDa());
      if (P.da && P.f.wurzel.visible && P.ort.dazu) zeigen[P.ort.dazu] = true;
    });
    Object.keys(AMORT).forEach(function (n) { zeigeAmOrt(n, !!zeigen[n] && !(fest && fest.ohneDazu)); });
    dampfSchritt(!!zeigen.topf);
    if (!amTisch && !fest) spruchSchritt(dt);
    blaseSchritt(dt, !amTisch);
  }
  function bewege(P, dt) {
    var f = P.f, redet = REDEN.offen() && REDEN.mit() === P.id;
    P.t += dt;
    if (P.weg.length) {
      var Z = P.weg[0], tempo = GEHEN[P.id], an = 0;
      if (redet) { f.gehe(P.phase, 0); drehe(P, Math.atan2(C.S.x - P.x, C.S.z - P.z), dt); }
      else if (!Array.isArray(Z)) { P.stock = Z.stock; P.x = Z.x; P.z = Z.z; P.weg.shift(); }
      else {
        var dx = Z[0] - P.x, dz = Z[1] - P.z, w = Math.hypot(dx, dz), s = Math.min(w, tempo * dt);
        if (w > 0.02) { P.x += dx / w * s; P.z += dz / w * s; drehe(P, Math.atan2(dx, dz), dt); }
        if (w - s < 0.04) P.weg.shift();
        P.phase += s * (P.id === 'mats' ? 6 : 4.2); an = tempo > 1.4 ? 0.85 : 0.7; f.gehe(P.phase, an);
      }
      f.setzePose('steh'); f.setzeHoehe(0.8);
      if (!P.weg.length) { P.stock = P.ort.stock; P.da = true; P.x = P.ort.x; P.z = P.ort.z; P.kurs = P.ort.kurs; P.y = hoehe(P.id, P.ort); f.gehe(P.phase, 0); P.neu = !!P.ort.davor; }
    } else if (P.ort.tun) {
      var T = TUN[P.ort.tun], n = T.takt ? Math.floor(P.t / T.takt) % T.posen.length : 0, pose = T.essen ? TISCH.sitzPose(IDS.indexOf(P.id), P.t) : T.posen[n];
      var steht = !P.ort.sitz && !P.ort.bett && !P.ort.y && P.ort.tun !== 'klotz';
      if (redet && steht) { pose = 'steh'; drehe(P, Math.atan2(C.S.x - P.x, C.S.z - P.z), dt); f.setzeHoehe(0.8); }
      else if (steht) drehe(P, P.ort.kurs, dt);
      nimmDing(P, redet && steht ? null : T.ding || null);
      f.gehe(P.phase, 0); f.setzePose(pose, P.neu); P.neu = false;
    }
    f.bewege(dt);
    f.wurzel.position.set(P.x, P.y, P.z); f.wurzel.rotation.set(P.da && P.ort.tun && TUN[P.ort.tun].wippt ? Math.sin(zeit * 3.2) * 0.09 : 0, P.kurs, 0, 'YXZ');
  }
  function drehe(P, k, dt) { var a = Math.atan2(Math.sin(k - P.kurs), Math.cos(k - P.kurs)); P.kurs += a * Math.min(1, dt * 8); }
  // Beim Tischdecken und Backen sagt js/mithelfen.js, wo jemand steht: { mats: { x, z, y, kurs, pose, ding } }
  function festSchritt(P, F, dt) {
    var f = P.f; f.wurzel.visible = true; f.gehe(0, 0); f.setzePose(F.pose || 'steh', F.neu); if (!F.pose) f.setzeHoehe(0.8); F.neu = false; nimmDing(P, F.ding || null); f.bewege(dt);
    var y = F.sitz ? hoehe(P.id, { sitz: F.sitz }) : F.y || 0; f.wurzel.position.set(F.x, y, F.z); f.wurzel.rotation.set(0, F.kurs, 0);
  }
  function halteFest(liste) { fest = liste; spricht = null; if (blase) blase.className = ''; if (!liste) aktiv = false; else IDS.forEach(function (id) { if (liste[id]) { holen(id); liste[id].neu = true; } }); }

  // ---------- Anmelden ----------
  function baue(ctx) {
    C = ctx; leute = {}; amOrt = {}; dampf = []; gitter = {}; aktiv = false; fest = null; spricht = null;
    ['mama', 'papa', 'oma', 'mats'].forEach(function (id) {
      PERSONEN.melde(id, {
        wo: function () {
          var P = leute[id]; if (!P || !aktiv) return { x: 0, z: 0, da: false, frei: false };
          var schlaeft = P.da && P.ort.tun && TUN[P.ort.tun].schlaeft;
          return { x: P.x, z: P.z, da: P.f.wurzel.visible, frei: !schlaeft && !TISCH.offen() && !fest && P.stock !== 9 };
        },
        halte: function () { if (spricht) spricht = null; }
      });
    });
  }
  // Wer isst mit? Für js/tisch.js: Wo sitzt Oma, wo sitzt Mats?
  function platz(id, kueche) { var O = tischOrt(id, kueche); return { x: O.x, z: O.z, y: hoehe(id, O), kurs: O.kurs }; }

  return {
    LEUTE: LEUTE, ORTE: ORTE, PLAN: PLAN, TUN: TUN, baue: baue, schritt: schritt, figur: figur, platz: platz, mittag: istMittag, sage: sage, spricht: function () { return !!spricht; }, halteFest: halteFest,
    legeAb: function () { IDS.forEach(function (id) { if (leute[id]) nimmDing(leute[id], null); }); },
    test: { leute: function () { return leute; }, weg: weg, frei: frei, sollOrt: sollOrt, IDS: IDS, spruch: function () { ruhe = 0; } }
  };
})();
