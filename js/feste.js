// =====================================================================
//  FESTE  -  In der Altstadt wird gefeiert (seit 29.12.2026)
//  Kristian: „In der Stadt möchten wir noch mehr machen können, Feste feiern mit Lotte, Musik und tanzen, Events.“
//  Seine Tochter wünscht sich Halloween: klingeln und mit anderen Ferienkindern ums Haus ziehen, alle verkleidet, die Stadt geschmückt.
//
//  Vier Feste wechseln sich ab (LISTE). Jeden vierten Tag ist eins, und an der Festtafel auf dem Markt darf man sich
//  jederzeit eins wünschen. Bühne, Tanzfläche, Buden und Lichterketten sind immer gleich, nur der Schmuck wechselt.
//  Ein neues Fest = ein Eintrag in LISTE, eine Funktion in SCHMUCK und ein Lied in LIEDER.
//
//  Auf dem Fest:  mit Lotte im Takt tanzen (tanzen…),  Dosenwerfen (dosen…),  Naschen,
//  an Halloween:  Kostüm aussuchen und mit den Kindern um die Häuser ziehen (tour…).
//  Alle Orte sind Stadt-Meter (js/altstadt.js): x nach Osten, z nach Süden.
// =====================================================================
var FESTE = (function () {
  'use strict';

  // ---------- Zum Einstellen ----------
  // Jede Woche ein Fest, das zur Jahreszeit passt (eine Jahreszeit dauert sieben Tage). Im Herbst sind es zwei.
  // Wochentag: 1 = Montag … 7 = Sonntag. Sonntags ist nie Fest, da hat Lotte ihr Turnier.
  var FESTTAG = 3;                               // Mittwoch
  var JE_ZEIT = ['fruehling', 'sommer', 'halloween', 'weihnacht'];   // Frühling, Sommer, Herbst, Winter
  var ERNTE_TAG = 1;                             // im Herbst dazu: Erntefest am Montag
  var AUFBAU_LOHN = 2;                           // Münzen fürs Helfen beim Aufbauen
  var AB = 14, BIS = 22, ABEND = 19.7;             // von wann bis wann im Kalender, und so spät ist es nach „auf den Abend warten“
  var BUEHNE = [-15, -31.2], TANZ = [-15, -24.2], DOSEN = [-11.2, -14.6], NASCH = [-11.2, -9.6], TAFEL = [-15.9, -4.9], LOTTE_ORT = [-10.9, -21.4];
  var HAUSTUEREN = 8;                            // an so vielen Türen klingelt man an Halloween
  var KLANG_WEIT = 60;                           // so weit hört man die Musik (Meter)

  // ---------- Die Feste ----------
  // farben = Lichterkette und Wimpel, nasch = was die Bude verkauft (form: js/stadtleben.js, gebaeck)
  var LISTE = [
    { id: 'fruehling', bild: '🌷', name: 'Frühlingsfest', text: 'Tanz um den Maibaum, Tulpen und bunte Bänder', farben: [0xff8fc0, 0xfff07a, 0x9be07a, 0x8fd0ff, 0xffffff], tuch: [0x6fbf5a, 0xfffbe8],
      lotte: 'Schau, der Maibaum! Die Bänder haben wir heute früh angebunden. Komm, wir tanzen einmal drum herum!', nasch: [['🥐', 'Blütenschnecke', 'schnecke', 2], ['🍪', 'Blumenkeks', 'keks', 2], ['🍭', 'Zuckerwatte', 'watte', 2]] },
    { id: 'sommer', bild: '🌻', name: 'Sommerfest', text: 'Musik, Tanzen und Dosenwerfen unter bunten Lichtern', farben: [0xff5a4d, 0xffd23f, 0x4fc3f7, 0x7ed957, 0xff7ac0], tuch: [0xf5c518, 0xfff6e0],
      lotte: 'Da bist du ja! Hörst du die Musik? Meine Füße tanzen schon von allein.', nasch: [['🍭', 'Zuckerwatte', 'watte', 2], ['🍎', 'Liebesapfel', 'apfel', 2], ['🥨', 'Festbrezel', 'brezel', 2]] },
    { id: 'ernte', bild: '🌾', name: 'Erntefest', text: 'Strohballen, Äpfel, Kürbisse und Tanz unter der Erntekrone', farben: [0xffb03a, 0xff7a2a, 0xffe08a, 0xd8443a], tuch: [0xd98a2b, 0xfff1d0],
      lotte: 'Schau mal, die Erntekrone! Die haben wir in der Schule mitgebunden. Komm, wir tanzen darunter!', nasch: [['🍎', 'Liebesapfel', 'apfel', 2], ['🥐', 'Apfelschnecke', 'schnecke', 2], ['🥨', 'Erntebrezel', 'brezel', 2]] },
    { id: 'halloween', bild: '🎃', name: 'Halloween', text: 'Verkleiden, klingeln und Süßes sammeln', farben: [0xff8a1f, 0xb06aff, 0xffb347, 0x8be05a], tuch: [0x5a2f86, 0xff8a1f],
      lotte: 'Buh! Na, hast du dich erschreckt? Komm, wir verkleiden uns und klingeln an allen Türen!', nasch: [['🍎', 'Hexenapfel', 'apfel', 2], ['🍪', 'Spinnenkeks', 'keks', 2], ['🍭', 'Gespensterwatte', 'watte', 2]] },
    { id: 'weihnacht', bild: '🎄', name: 'Weihnachtsmarkt', text: 'Der große Baum leuchtet, es riecht nach Lebkuchen', farben: [0xffd88a, 0xfff2c8, 0xffc95a, 0xff6a5a], tuch: [0xb8252b, 0xfffaf0],
      lotte: 'Riechst du das? Lebkuchen! Und schau, wie der Baum funkelt. Zum Warmwerden tanzen wir!', nasch: [['💝', 'Lebkuchenherz', 'herz', 3], ['🍎', 'Bratapfel', 'apfel', 2], ['🍪', 'Zimtstern', 'keks', 2]] }
  ];
  function def(id) { for (var i = 0; i < LISTE.length; i++) if (LISTE[i].id === id) return LISTE[i]; return null; }

  // ---------- Die Lieder ----------
  // melodie: [Tonhöhe, Schläge], 0 = Pause. bass = ein Grundton je Takt (vier Schläge). moll = traurige Terz. Alle selbst ausgedacht,
  // nur auf dem Weihnachtsmarkt erklingt ein über 160 Jahre altes Schlittenlied.
  var LIEDER = {
    fruehling: { tempo: 120, bass: [60, 60, 65, 67, 60, 57, 62, 67], melodie: [[72, .5], [74, .5], [76, 1], [79, 1], [76, 1], [77, .5], [76, .5], [74, 1], [72, 2], [74, .5], [76, .5], [77, 1], [81, 1], [77, 1], [79, .5], [77, .5], [76, 1], [74, 2], [76, 1], [79, 1], [84, 1], [79, 1], [81, .5], [79, .5], [77, .5], [76, .5], [74, 1], [79, 1], [76, .5], [74, .5], [72, 1], [71, 1], [74, 1], [72, 2], [0, 1]] },
    sommer: { tempo: 116, bass: [55, 55, 60, 62, 55, 60, 62, 55], melodie: [[74, 1], [74, .5], [76, .5], [74, 1], [71, 1], [67, 1], [71, 1], [74, 2], [76, 1], [76, .5], [79, .5], [76, 1], [72, 1], [74, 1], [72, .5], [71, .5], [69, 2], [71, 1], [71, .5], [72, .5], [74, 1], [79, 1], [76, 1], [79, 1], [76, 2], [74, .5], [72, .5], [71, .5], [69, .5], [66, 1], [69, 1], [67, 2], [67, 1], [0, 1]] },
    ernte: { tempo: 108, bass: [60, 65, 67, 60, 57, 65, 67, 60], melodie: [[67, 1], [72, 1], [72, .5], [74, .5], [76, 1], [77, 1], [76, .5], [74, .5], [72, 2], [74, 1], [71, 1], [67, 1], [71, 1], [72, 1], [76, 1], [72, 2], [69, 1], [72, 1], [76, 1], [72, 1], [77, 1], [76, 1], [74, 1], [72, 1], [71, .5], [72, .5], [74, .5], [71, .5], [67, 1], [67, 1], [72, 1], [76, .5], [74, .5], [72, 2]] },
    halloween: { tempo: 104, moll: true, bass: [57, 57, 62, 57, 57, 62, 64, 57], melodie: [[69, .5], [0, .5], [72, .5], [0, .5], [76, 1], [75, 1], [76, .5], [75, .5], [72, 1], [69, 2], [74, .5], [0, .5], [77, .5], [0, .5], [81, 1], [77, 1], [76, 1], [72, 1], [69, 2], [69, .5], [71, .5], [72, .5], [74, .5], [76, 1], [81, 1], [77, .5], [76, .5], [74, 1], [77, 2], [76, .5], [75, .5], [74, .5], [71, .5], [68, 1], [71, 1], [69, 1], [69, .5], [0, .5], [69, 2]] },
    weihnacht: { tempo: 112, bass: [60, 60, 60, 60, 65, 60, 62, 67, 60, 60, 60, 60, 65, 60, 67, 60], melodie: [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2], [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]] }
  };

  // ---------- Tanzhaltungen ----------
  var P = FIGUR_POSEN;
  P.tanzA = { armL: [-0.9, 0, 0.35], armR: [-0.35, 0, -0.35], ellL: [-1.2, 0, 0], ellR: [-1.2, 0, 0], beinL: [-0.3, 0, 0.06], knieL: [0.45, 0, 0], rumpf: [0.04, 0.12, 0.05] };
  P.tanzB = { armL: [-0.35, 0, 0.35], armR: [-0.9, 0, -0.35], ellL: [-1.2, 0, 0], ellR: [-1.2, 0, 0], beinR: [-0.3, 0, -0.06], knieR: [0.45, 0, 0], rumpf: [0.04, -0.12, -0.05] };
  P.tanzLinks = { armL: [0, 0, 1.9], armR: [-0.5, 0, 0.5], ellR: [-1.4, 0, 0], beinL: [0, 0, 0.42], rumpf: [0, 0, -0.16], kopf: [0, 0.4, 0] };
  P.tanzRechts = { armR: [0, 0, -1.9], armL: [-0.5, 0, -0.5], ellL: [-1.4, 0, 0], beinR: [0, 0, -0.42], rumpf: [0, 0, 0.16], kopf: [0, -0.4, 0] };
  P.tanzHoch = { armL: [0, 0, 2.6], armR: [0, 0, -2.6], beinL: [-0.35, 0, 0.12], beinR: [0.15, 0, -0.12], knieL: [0.7, 0, 0], knieR: [0.6, 0, 0], kopf: [-0.15, 0, 0] };
  P.tanzKlatsch = { armL: [-1.45, 0, -0.32], armR: [-1.45, 0, 0.32], ellL: [-0.45, 0, 0], ellR: [-0.45, 0, 0], rumpf: [0.06, 0, 0] };
  P.sackHalten = { armL: [-0.55, 0, 0.1], armR: [-0.55, 0, -0.1], ellL: [-1.15, 0, 0], ellR: [-1.15, 0, 0] };
  P.harmonika = { armL: [-0.7, 0, 0.4], armR: [-0.7, 0, -0.4], ellL: [-1.25, 0, 0], ellR: [-1.25, 0, 0] };
  P.geige = { armL: [-1.35, 0, 0.45], ellL: [-0.7, 0, 0], armR: [-0.95, 0, -0.35], ellR: [-1.2, 0, 0], kopf: [0.1, 0.3, 0.12] };
  P.trommel = { armL: [-0.5, 0, 0.18], armR: [-0.75, 0, -0.18], ellL: [-0.95, 0, 0], ellR: [-0.8, 0, 0] };

  // ---------- Kostüme ----------
  // stoff = Farben des gemalten Stoffs (grund, muster, art), hut = Funktion in HUETE, umhang = Farbe außen und innen
  var KOSTUEME = [
    { id: 'hexe', bild: '🧙‍♀️', name: 'Hexe', grund: '#4a2a6e', muster: '#f5d34a', art: 'stern', schuh: '#1d1426', umhang: [0x2c1a44, 0x7a4ab0] },
    { id: 'gespenst', bild: '👻', name: 'Gespenst', grund: '#f2f0ea', muster: '#dcd8ea', art: 'punkt', schuh: '#3a3540', laken: true },
    { id: 'kuerbis', bild: '🎃', name: 'Kürbis', grund: '#ef7d1a', muster: '#c95f0c', art: 'streif', schuh: '#3f6b2a' },
    { id: 'katze', bild: '🐈‍⬛', name: 'Katze', grund: '#22222a', muster: '#3c3c48', art: 'streif', schuh: '#f4f1ea' },
    { id: 'vampir', bild: '🧛', name: 'Vampir', grund: '#26222c', muster: '#8e1f2c', art: 'punkt', schuh: '#111111', umhang: [0x17131c, 0xb01c2e] },
    { id: 'einhorn', bild: '🦄', name: 'Einhorn', grund: '#f7e3f3', muster: '#e58fc8', art: 'herz', schuh: '#c9a2e8' }
  ];
  function kostuem(id) { for (var i = 0; i < KOSTUEME.length; i++) if (KOSTUEME[i].id === id) return KOSTUEME[i]; return null; }

  // ---------- Wer hinter den Türen wohnt ----------
  // text = was die Leute sagen, wahl = [[was du sagst, Antwort, wie viel Süßes]], art = 'leer' (nur eine Schale), 'buh' (jemand springt heraus), 'tanz'
  var SPRUECHE = ['Süßes, sonst gibt’s Saures!', 'Wir sind Geister, klein und fein, und wollen gern was Süßes ’rein!', 'Husch, husch, huh! Hast du was für unsre Truh’?', 'Klopf, klopf, klopf, wir sind so nett, gib uns was fürs Naschbüfett!'];
  var LEUTE = [
    { name: 'Frau Linde', oma: true, text: 'Du liebe Güte, was steht denn da vor meiner Tür?', nach: 'Hach, da habe ich mich aber gegruselt! Hier, für jeden Schokolade.', n: 4 },
    { name: 'Herr Brumm', art: 'buh', text: 'BUH! … Haha, da habt ihr aber geguckt! Jetzt seid ihr dran.', nach: 'Huuu, ihr seid ja viel gruseliger als ich! Bonbons für alle.', n: 4 },
    { name: 'Uhrmacher Tick', text: 'Halt! Wer bei mir klingelt, muss ein Rätsel lösen: Was hat Zähne und kann nicht beißen?', wahl: [['Ein Kamm!', 'Richtig! Kluge Gespenster bekommen Karamell.', 5], ['Eine Schnecke!', 'Hihi, fast. Es ist der Kamm! Karamell gibt es trotzdem.', 4], ['Du, Herr Tick!', 'Frechdachs! Der war gut. Es ist der Kamm. Hier, Karamell.', 5]] },
    { name: 'Eine Schale vor der Tür', art: 'leer', text: 'Auf dem Zettel steht: „Wir sind selbst um die Häuser gezogen. Nehmt euch jeder eins!“', wahl: [['Jeder nimmt eins', 'Lotte: „So bleibt für die Nächsten auch noch etwas übrig.“', 4], ['Alles einpacken!', 'Lotte: „He, dann gehen die anderen Kinder ja leer aus!“ Ihr legt es zurück und nehmt jeder eins.', 4]] },
    { name: 'Frau Doktor Zahn', frau: true, text: 'Oh, Halloween! Ich bin die Zahnärztin. Ihr ahnt es schon …', nach: 'Für jeden einen Apfel und eine bunte Zahnbürste! Na gut, und ein Bonbon. Aber nur eins!', n: 3 },
    { name: 'Musiklehrer Moll', art: 'tanz', text: 'Süßes gibt es nur, wenn die Gespenster tanzen können!', wahl: [['Na klar, los geht’s!', 'Bravo, bravo! So ein Gespensterballett habe ich noch nie gesehen.', 5], ['Nur wenn du mittanzt', 'Oha! Na schön, eins, zwei, Wechselschritt … Puh! Greift zu!', 5]] },
    { name: 'Der kleine Emil', kind: true, text: 'Mama! Da sind echte Monster! … Seid ihr echt?', wahl: [['Nein, wir sind nur verkleidet', 'Puh. Dann ist es gut. Ich will nächstes Jahr auch mit! Hier, von mir.', 5], ['Wir sind ganz liebe Monster', 'Liebe Monster dürfen in die große Schüssel greifen. Aber nur liebe!', 5]] },
    { name: 'Hutmacherin Filz', frau: true, text: 'Was für Kostüme! Der Hut sitzt ja wie angegossen.', nach: 'Ihr bekommt Gummibärchen. Und weil es so spät ist: gleich zwei Tüten.', n: 6 }
  ];
  // die Leute an den Türen und auf der Bühne: Kleider
  var KLEIDER = [
    { art: 'maedchen', jacke: '#7a5a8a', hose: '#5a4a5a', stiefel: '#3a2a22', haare: '#d8d4cc', frisur: 'kurz' }, { art: 'junge', jacke: '#5a6a3a', hose: '#4a3a2a', stiefel: '#2a1c12', haare: '#6b5a48', frisur: 'kurz' },
    { art: 'junge', jacke: '#3a4a6a', hose: '#3a3a3a', stiefel: '#1c1c1c', haare: '#8a8a8a', frisur: 'kurz' }, { art: 'maedchen', jacke: '#f4f1ea', hose: '#4a6a8a', stiefel: '#5a3418', haare: '#a0522d', frisur: 'zopf' }
  ];
  var KAPELLE = [
    { x: -1.7, pose: 'harmonika', kleid: { art: 'junge', jacke: '#8a2f2a', hose: '#3a2f28', stiefel: '#1c1c1c', haare: '#4a3a2a', frisur: 'kurz' } },
    { x: 0, pose: 'geige', kleid: { art: 'maedchen', jacke: '#2f6b5a', hose: '#4a3a5a', stiefel: '#3a2418', haare: '#b5652a', frisur: 'zopf' } },
    { x: 1.75, pose: 'trommel', kleid: { art: 'junge', jacke: '#c98a2b', hose: '#3d4a5a', stiefel: '#2a1c12', haare: '#1c1410', frisur: 'kurz' } }
  ];
  // Sind gerade keine Ferienkinder zu Besuch, kommen drei Kinder aus Lindenau mit
  var STADTKINDER = [
    { name: 'Pia', outfit: { art: 'maedchen', jacke: '#d8576b', hose: '#4a5a7a', stiefel: '#5a3418', haare: '#3a2414', frisur: 'zoepfe', helm: '#111111' } },
    { name: 'Fiete', outfit: { art: 'junge', jacke: '#3f8f6a', hose: '#5a4a3a', stiefel: '#2a1c12', haare: '#d9b25a', frisur: 'kurz', helm: '#111111' } },
    { name: 'Greta', outfit: { art: 'maedchen', jacke: '#8a6ad0', hose: '#3d3d4a', stiefel: '#7b1e1e', haare: '#b5652a', frisur: 'zopf', helm: '#111111' } }
  ];
  function kinderHeute() {
    var KI = FERIEN.GAESTE.filter(function (b) { return b.gruppe === (FERIEN.besuchNr() % 2) && FERIEN.istDa(b.id); });
    return KI.length ? KI : STADTKINDER;
  }
  var TAENZER = [[-17.2, -26.9, 1, 0], [-12.7, -27, 0, 1], [-17.4, -22, 1, 2], [-12.4, -24.6, 0, 3]];       // Ort, Kind?, welches Kleid

  // ============================================================
  //  HILFEN
  // ============================================================
  var C = null, ctx = null, ST = null, y0 = 0, stadt = null, fest = null, leuchtStoff = null, mats = [], uhr = 0;
  var lied = { id: null, start: 0, note: 0, noteBei: 0, schlag: 0, zeit: 0 }, spielt = null, flocken = null, festNr = 0;
  function d() { var s = STAND.daten; s.stadt = s.stadt || {}; s.stadt.feste = s.stadt.feste || {}; return s.stadt.feste; }
  function heute() { return STAND.daten.tag || 1; }
  function W(x, z) { return ALTSTADT.welt(x, z); }
  function hoch(x, z) { var q = W(x, z); return C.hoehe(q[0], q[1]); }
  function kurs(w) { return w + stadt.dreh; }
  function winkel(w) { while (w > Math.PI) w -= Math.PI * 2; while (w < -Math.PI) w += Math.PI * 2; return w; }
  // Etwas, das von selbst leuchtet: Lichterketten, Kürbisgesichter, Sterne
  function leuchten() { return leuchtStoff || (leuchtStoff = new THREE.MeshBasicMaterial({ vertexColors: true })); }
  function neuesNetz(bau, stoff, eltern) { var S = new STUBEN.Sammler(); S.ort(0, 0, 0); bau(S); var n = S.fertig(eltern, stoff || ST.material()); if (stoff) { n.castShadow = false; n.receiveShadow = false; } return n; }
  function weg(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); if (o.userData.schild) { o.material.map.dispose(); o.material.dispose(); } }); }
  // ein beschriftetes Schild, dessen Bild beim Abbauen wieder von der Grafikkarte verschwindet
  function schild(text, hoehe) { var t = BAU.tafel(text, hoehe, { farbe: '#3a2a1c' }); t.userData.schild = true; return t; }   // jedes Gerippe hat ein eigenes kleines Bild auf der Grafikkarte

  // Welches Fest ist an diesem Tag? null = keins
  function amTag(tag) {
    if (!(tag >= 1)) return null; var wt = (tag - 1) % 7 + 1, zeit = Math.floor((tag - 1) / 7) % 4;
    if (wt === FESTTAG) return def(JE_ZEIT[zeit]);
    return zeit === 2 && wt === ERNTE_TAG ? def('ernte') : null;
  }
  function gewuenscht() { var w = d().wunsch; return w && w.tag === heute() ? def(w.id) : null; }
  function heutiges() { return gewuenscht() || amTag(heute()); }
  // Was steht jetzt gerade auf dem Markt? Vor 14 Uhr ist noch nichts aufgebaut (außer man hat sich ein Fest gewünscht oder mitgeholfen).
  function jetzt() { var G = gewuenscht(); if (G) return G; var F = amTag(heute()); return F && (STAND.daten.stunde >= AB || d().aufbau === heute()) ? F : null; }
  function kommtNoch() { return jetzt() ? null : amTag(heute()); }
  function laeuft() { return !!C && !!jetzt(); }
  function termin(tag) {
    var F = amTag(tag), w = d().wunsch; if (w && w.tag === tag) F = def(w.id); if (!F) return null;
    return { uhr: AB, bis: BIS, bild: F.bild, text: F.name + ' in Lindenau: ' + F.text, ort: 'Marktplatz in der Altstadt', karte: W(TANZ[0], TANZ[1]), pin: F.bild, name: F.name };
  }

  // ============================================================
  //  BAUEN
  // ============================================================
  function baue(c) {
    C = c; ctx = null; fest = null; spielt = null; flocken = null; tour = null; dosen = null; tanz = null; anzuege = [];
    stadt = new THREE.Group(); stadt.dreh = -0.19; var o = W(0, 0); stadt.dreh = Math.atan2(W(0, 1)[0] - o[0], W(0, 1)[1] - o[1]);
    y0 = hoch(TANZ[0], TANZ[1]); stadt.position.set(o[0], y0, o[1]); stadt.rotation.y = stadt.dreh; C.szene.add(stadt);
  }
  // die Festtafel steht immer da
  function tafelBauen() {
    if (stadt.tafel) return; var g = new THREE.Group(); g.position.set(TAFEL[0], hoch(TAFEL[0], TAFEL[1]) - y0, TAFEL[1]); stadt.add(g); stadt.tafel = g;
    neuesNetz(function (S) {
      [-0.85, 0.85].forEach(function (x) { S.W(0.06, 0.07, 2.3, 0x6b4426, x, 1.15, 0, null, 8).Ku(0.09, 0xd4af37, x, 2.34, 0); });
      S.K(1.7, 1.15, 0.08, 0x7a5230, 0, 1.45, 0).K(2.0, 0.07, 0.5, 0x8a3f2c, 0, 2.2, 0.1, { rx: 0.25 }).K(1.9, 0.08, 0.12, 0x5a3a22, 0, 0.84, 0);
    }, null, g);
    var t = BAU.tafel('🎪 Feste in Lindenau', 0.3, { farbe: '#3a2a1c' }); t.position.set(0, 1.83, 0.07); g.add(t);
    LISTE.forEach(function (F, i) { var b = BAU.tafel(F.bild + ' ' + F.name, 0.15, { farbe: '#3a2a1c' }); b.position.set(i % 2 ? 0.4 : -0.44, 1.58 - Math.floor(i / 2) * 0.25, 0.07); g.add(b); });
  }

  // eine Bude mit gestreiftem Dach. Sie schaut nach Westen (−x). breit = in z
  function bude(S, ort, breit, tuch) {
    var i, n = Math.round(breit / 0.42); S.ort(ort[0], ort[1], -Math.PI / 2);        // ab hier: x = an der Theke entlang, z = nach vorn
    [-1, 1].forEach(function (s) { S.K(0.1, 2.75, 0.1, 0x7a5230, s * breit / 2, 1.375, 0.75).K(0.1, 2.75, 0.1, 0x7a5230, s * breit / 2, 1.375, -0.85).K(0.05, 1.0, 1.6, 0x9a6b3c, s * breit / 2, 0.5, -0.05); });
    S.K(breit, 2.7, 0.06, 0xa87a4a, 0, 1.35, -0.88); S.K(breit + 0.1, 0.07, 0.5, 0xc99a62, 0, 1.0, 0.75).K(breit, 0.95, 0.06, tuch[0], 0, 0.5, 0.78);
    for (i = 0; i < n; i++) { var x = -breit / 2 + (i + 0.5) * breit / n, f = tuch[i % 2]; if (i % 2) S.K(breit / n, 0.95, 0.065, f, x, 0.5, 0.78); S.K(breit / n, 0.05, 1.28, f, x, 2.95, 0.55, { rx: 0.32 }).K(breit / n, 0.05, 1.28, f, x, 2.95, -0.62, { rx: -0.32 }).K(breit / n, 0.24, 0.04, f, x, 2.65, 1.17); }
  }
  // eine Kette zwischen zwei Punkten, die in der Mitte durchhängt. je(x, y, z, nr) hängt etwas daran
  function kette(a, b, haengt, abstand, je) {
    var l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(l / abstand)), i;
    for (i = 1; i < n; i++) { var t = i / n; je(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * haengt, a[2] + (b[2] - a[2]) * t, i, Math.atan2(b[0] - a[0], b[2] - a[2])); }
  }
  function ketten() {
    var m = ALTSTADT.lokal(W(3, -19)[0] - 4, W(3, -19)[1] - 2), mast = [m[0], 6.3, m[1]], ziele = [[-21.9, 5.2, -7], [-21.9, 5.6, -17], [-21.9, 5.6, -29], [17.9, 5.4, -8], [17.9, 5.4, -18], [17.9, 5.4, -30], [-7, 5.2, 4.1], [8, 5.2, 4.1]];
    var L = ziele.map(function (z) { return [mast, z, 1.3]; }), E = [[-18.4, 3.4, -28.8], [-11.5, 3.4, -28.8], [-11.5, 3.4, -19.7], [-18.4, 3.4, -19.7]];
    E.forEach(function (e, i) { L.push([e, E[(i + 1) % 4], 0.45]); }); return { linien: L, masten: E };
  }

  // Ein Kürbis mit oder ohne Gesicht. dreh = wohin er schaut. S = Körper, L = was leuchtet
  function kuerbis(S, L, x, y, z, r, dreh, farbe) {
    var i, s = Math.sin(dreh), c = Math.cos(dreh);
    for (i = 0; i < 7; i++) { var w = i / 7 * Math.PI * 2; S.Ku(r * 0.72, farbe || (i % 2 ? 0xe8761a : 0xf08a2a), x + Math.sin(w) * r * 0.36, y + r * 0.72, z + Math.cos(w) * r * 0.36, { sy: 0.98 }); }
    S.W(r * 0.09, r * 0.15, r * 0.4, 0x4f7a34, x, y + r * 1.5, z, { rz: 0.2 }, 6);
    if (!L) return;
    function teil(b, h, u, v, rz) { var vor = r * (1.05 - Math.abs(u) * 0.28); L.K(r * b, r * h, 0.03, 0xffe27a, x + s * vor + c * u * r, y + v * r, z + c * vor - s * u * r, { ry: dreh + u * 0.55, rz: rz || 0 }); }
    teil(0.24, 0.24, -0.38, 0.98, 0.78); teil(0.24, 0.24, 0.38, 0.98, 0.78); teil(0.1, 0.12, 0, 0.76, 0.78);
    [-0.42, -0.21, 0, 0.21, 0.42].forEach(function (u, k) { teil(0.2, 0.13, u, 0.42 + Math.abs(u) * 0.38, k % 2 ? 0.25 : -0.25); });
  }
  function strohballen(S, x, z, dreh, y) { S.ort(x, z, dreh); S.K(1.1, 0.5, 0.55, 0xe3bf62, 0, (y || 0) + 0.25, 0).K(0.03, 0.52, 0.57, 0xb5452e, -0.3, (y || 0) + 0.25, 0).K(0.03, 0.52, 0.57, 0xb5452e, 0.3, (y || 0) + 0.25, 0).K(1.12, 0.05, 0.5, 0xf0d184, 0, (y || 0) + 0.49, 0); S.ort(0, 0, 0); }
  function sonnenblume(S, x, z, h, dreh) { S.W(0.025, 0.03, h, 0x4f8a34, x, h / 2, z, null, 6); var s = Math.sin(dreh), c = Math.cos(dreh); for (var i = 0; i < 10; i++) { var w = i / 10 * Math.PI * 2; S.Ku(0.085, 0xffcf2f, x + c * Math.cos(w) * 0.17 + s * 0.05, h + Math.sin(w) * 0.17, z - s * Math.cos(w) * 0.17 + c * 0.05); } S.Ku(0.13, 0x6b3f1c, x + s * 0.07, h, z + c * 0.07); [0.45, 0.65].forEach(function (t, k) { S.Ku(0.13, 0x5a9a3c, x + (k ? -0.12 : 0.12), h * t, z, { sy: 0.25, sz: 0.6 }); }); }
  function topf(S, x, z, r, h) { S.W(r, r * 0.78, h, 0xb5651d, x, h / 2, z, null, 12).W(r * 1.06, r * 1.06, 0.06, 0xa0561a, x, h, z, null, 12); }
  function geschenk(S, x, z, b, f, band, dreh) { S.ort(x, z, dreh); S.K(b, b * 0.8, b, f, 0, b * 0.4, 0).K(b * 0.18, b * 0.82, b * 1.02, band, 0, b * 0.41, 0).K(b * 1.02, b * 0.82, b * 0.18, band, 0, b * 0.41, 0).Ku(b * 0.14, band, -b * 0.13, b * 0.88, 0).Ku(b * 0.14, band, b * 0.13, b * 0.88, 0); S.ort(0, 0, 0); }
  // ein Stern mit fünf Zacken
  function stern(L, x, y, z, r, f, dreh) { for (var i = 0; i < 5; i++) L.nimm(new THREE.ConeGeometry(r * 0.36, r, 4).translate(0, r * 0.5, 0).scale(1, 1, 0.35).rotateZ(i * Math.PI * 0.4), f, x, y, z, { ry: dreh || 0 }); }

  // Der Schmuck: S = feste Sachen, L = Leuchtendes
  var SCHMUCK = {
    fruehling: function (S, L) {
      // der Maibaum mitten auf dem Platz: weißer Stamm mit grünem Band, Kranz und bunte Bänder
      var x = -8.7, z = -31.4, i, F = [0xff5a8a, 0xffd23f, 0x5ab0ff, 0x7ed957, 0xff9a3a, 0xc77ae8];
      S.W(0.09, 0.12, 6.4, 0xf4efe2, x, 3.2, z, null, 10).W(0.3, 0.36, 0.3, 0x8a8a8a, x, 0.15, z, null, 12); for (i = 0; i < 9; i++) S.R(0.11, 0.018, 0x4f9a3c, x, 0.6 + i * 0.62, z, { rx: Math.PI / 2 });
      S.R(0.8, 0.09, 0x3f8f3a, x, 5.3, z, { rx: Math.PI / 2 }); for (i = 0; i < 12; i++) S.Ku(0.09, F[i % 6], x + Math.cos(i * 0.524) * 0.8, 5.36, z + Math.sin(i * 0.524) * 0.8);
      for (i = 0; i < 6; i++) { var w = i / 6 * Math.PI * 2; S.K(0.07, 3.3, 0.012, F[i], x + Math.cos(w) * 0.8, 3.7, z + Math.sin(w) * 0.8, { ry: -w, rz: 0.0 }); }
      S.Ku(0.14, 0xd4af37, x, 6.46, z);
      // Tulpen in Töpfen
      [[-19.2, -29.4], [-10.6, -19.4], [-13.4, -4.6], [-18.4, -4.6], [-6.2, -4.4], [9.4, -4.4], [29.6, -4.2], [29.6, 3.6]].forEach(function (q, n) {
        topf(S, q[0], q[1], 0.32, 0.42);
        for (var k = 0; k < 7; k++) { var a = k * 0.9, r = k ? 0.18 : 0, tx = q[0] + Math.cos(a) * r, tz = q[1] + Math.sin(a) * r, h = 0.72 + (k % 3) * 0.08; S.W(0.012, 0.014, h - 0.42, 0x4f9a3c, tx, 0.42 + (h - 0.42) / 2, tz, null, 5).Ku(0.055, F[(k + n) % 6], tx, h + 0.04, tz, { sy: 1.45 }); }
      });
      // ein Tisch mit bunten Eiern und einem Blumenkranz
      S.K(1.7, 0.06, 0.8, 0xfffbe8, -20.4, 0.8, -26.2).K(1.72, 0.3, 0.82, 0x9be07a, -20.4, 0.66, -26.2); [-0.7, 0.7].forEach(function (q) { S.K(0.07, 0.8, 0.6, 0x9a6b3c, -20.4 + q, 0.4, -26.2); });
      S.W(0.22, 0.17, 0.1, 0xc99a62, -20.75, 0.88, -26.2, null, 14); for (i = 0; i < 7; i++) S.Ku(0.05, F[i % 6], -20.75 + Math.cos(i) * 0.1, 0.96, -26.2 + Math.sin(i) * 0.1, { sy: 1.3 });
      S.R(0.2, 0.04, 0x4f9a3c, -20.1, 0.86, -26.2); for (i = 0; i < 8; i++) S.Ku(0.04, F[i % 6], -20.1 + Math.cos(i * 0.785) * 0.2, 0.88, -26.2 + Math.sin(i * 0.785) * 0.2);
    },
    sommer: function (S, L) {
      [[-19.2, -29.4], [-10.6, -29.6], [-10.2, -19.4], [-13.4, -4.6], [-18.4, -4.6], [-6.2, -4.4], [9.4, -4.4]].forEach(function (q) { topf(S, q[0], q[1], 0.32, 0.42); S.Ku(0.3, 0x4f8a34, q[0], 0.5, q[1], { sy: 0.5 }); [0, 1, 2].forEach(function (i) { sonnenblume(S, q[0] - 0.17 + i * 0.17, q[1] + (i % 2) * 0.1, 1.15 + (i % 2) * 0.35, 0); }); });
      // Tisch mit Melonen und Limonade
      S.K(1.7, 0.06, 0.8, 0xfff6e0, -20.4, 0.8, -26.2).K(1.72, 0.3, 0.82, 0x4fc3f7, -20.4, 0.66, -26.2); [-0.7, 0.7].forEach(function (x) { S.K(0.07, 0.8, 0.6, 0x9a6b3c, -20.4 + x, 0.4, -26.2); });
      [-0.5, 0, 0.4].forEach(function (x, i) { S.W(0.17, 0.17, 0.07, 0x3f8f3a, -20.4 + x, 0.93, -26.3, { rx: Math.PI / 2 }, 16).W(0.145, 0.145, 0.075, 0xf0485a, -20.4 + x, 0.94, -26.3, { rx: Math.PI / 2 }, 16); S.W(0.04, 0.035, 0.16, i % 2 ? 0xffd23f : 0xff9a5a, -20.2 + x, 0.91, -25.98, null, 10); });
    },
    ernte: function (S, L) {
      [[-19.3, -27.6, 0.2], [-19.4, -20.6, 1.5], [-10.4, -29.8, -0.2], [-10.3, -18.9, 0.3]].forEach(function (q) { strohballen(S, q[0], q[1], q[2]); }); strohballen(S, -10.35, -29.75, 0.1, 0.5); strohballen(S, -12.9, -4.7, 0.05); strohballen(S, 9.6, -4.5, 0);
      [[-19.2, -26.7, 0.26], [-19.6, -26.5, 0.18], [-19.2, -19.8, 0.24], [-10.2, -28.9, 0.3], [-10.9, -28.8, 0.2], [-13.8, -4.6, 0.28], [-12.1, -4.5, 0.2], [8.6, -4.4, 0.26]].forEach(function (q, i) { kuerbis(S, null, q[0], 0, q[1], q[2], 0, i % 3 === 1 ? 0xe3c04a : 0); });
      // Kisten mit Äpfeln, Garben
      [[-20.6, -24.6], [-20.6, -23.7]].forEach(function (q, i) { S.K(0.75, 0.32, 0.55, 0xb98a50, q[0], 0.16, q[1]); for (var k = 0; k < 12; k++) S.Ku(0.075, i ? 0x9ac23c : 0xd8332c, q[0] - 0.26 + (k % 4) * 0.17, 0.35, q[1] - 0.17 + Math.floor(k / 4) * 0.17); });
      [[-18.1, -29], [-11.9, -29], [-18.4, -4.7]].forEach(function (q) { for (var i = 0; i < 9; i++) { var w = i * 0.7; S.W(0.012, 0.012, 1.2, 0xdcb552, q[0] + Math.cos(w) * 0.08, 0.6, q[1] + Math.sin(w) * 0.08, { rz: -Math.cos(w) * 0.16, rx: Math.sin(w) * 0.16 }, 4).Ku(0.045, 0xf0cf74, q[0] + Math.cos(w) * 0.2, 1.22, q[1] + Math.sin(w) * 0.2, { sy: 2.1 }); } S.W(0.1, 0.1, 0.08, 0xb5452e, q[0], 0.6, q[1], null, 10); });
      // die Erntekrone über der Tanzfläche
      var x = TANZ[0], z = -28.4, i; S.R(0.85, 0.09, 0xdcb552, x, 3.0, z, { rx: Math.PI / 2 }); for (i = 0; i < 4; i++) S.R(0.85, 0.06, 0xe8c566, x, 3.0, z, { ry: i * Math.PI / 4 }); for (i = 0; i < 12; i++) S.Ku(0.08, [0xd8332c, 0xf5c518, 0x5a9a3c][i % 3], x + Math.cos(i * 0.524) * 0.9, 3.0, z + Math.sin(i * 0.524) * 0.9);
    },
    halloween: function (S, L) {
      [[-19.3, -28.6, 0.42, 0.5], [-19.8, -27.8, 0.26, 0.9], [-10.6, -28.9, 0.46, -0.4], [-10.2, -28, 0.24, -0.8], [-10.4, -19.2, 0.34, -1.2], [-19.5, -19.6, 0.36, 1.1], [-13.5, -4.5, 0.4, 0], [-12.8, -4.3, 0.24, 0.2], [-18.4, -4.6, 0.3, 0], [-5.6, -4.3, 0.4, 0], [-4.9, -4.2, 0.24, 0.2], [9.2, -4.3, 0.42, 0], [10, -4.2, 0.26, 0], [16.6, -20.5, 0.36, -1.4], [-20.9, -21, 0.4, 1.57], [29.6, -4.2, 0.4, 1.5], [29.6, 3.6, 0.34, 1.6]].forEach(function (q) { kuerbis(S, L, q[0], 0, q[1], q[2], q[3]); });
      // Gespenster aus Bettlaken und Fledermäuse an den Ketten
      ketten().linien.forEach(function (k, n) { if (n > 7) return; kette(k[0], k[1], k[2], 4.4, function (x, y, z, i, w) {
        if ((i + n) % 2) { S.W(0.03, 0.34, 0.75, 0xf6f4ee, x, y - 0.75, z, null, 12).Ku(0.17, 0xf6f4ee, x, y - 0.36, z); [-1, 1].forEach(function (q) { S.Ku(0.034, 0x1c1c22, x + q * 0.06, y - 0.34, z + 0.15, { sy: 1.5 }).Ku(0.034, 0x1c1c22, x + q * 0.06, y - 0.34, z - 0.15, { sy: 1.5 }); }); S.W(0.006, 0.006, 0.25, 0x888888, x, y - 0.1, z, null, 4); }
        else { S.Ku(0.1, 0x2a2233, x, y - 0.4, z, { sy: 1.3 }); [-1, 1].forEach(function (q) { S.K(0.34, 0.16, 0.02, 0x3a2f48, x + q * Math.cos(w) * 0.2, y - 0.36, z - q * Math.sin(w) * 0.2, { ry: w, rz: q * 0.35 }).K(0.24, 0.1, 0.02, 0x3a2f48, x + q * Math.cos(w) * 0.42, y - 0.36, z - q * Math.sin(w) * 0.42, { ry: w, rz: -q * 0.4 }).Ku(0.035, 0x2a2233, x + q * 0.05, y - 0.27, z); }); L.Ku(0.018, 0xffd23f, x - 0.035, y - 0.37, z + 0.09).Ku(0.018, 0xffd23f, x + 0.035, y - 0.37, z + 0.09); }
      }); });
      // ein großes Spinnennetz hinter der Bühne mit freundlicher Spinne
      var bx = BUEHNE[0], bz = BUEHNE[1] - 1.27, i, j; for (i = 0; i < 6; i++) S.K(3.0, 0.02, 0.02, 0xd9d6e6, bx, 2.5, bz, { rz: i * Math.PI / 6 }); for (j = 1; j < 4; j++) for (i = 0; i < 12; i++) { var r = j * 0.42, w = (i + 0.5) * Math.PI / 6; S.K(r * 0.53, 0.018, 0.02, 0xd9d6e6, bx + Math.cos(w) * r * 0.97, 2.5 + Math.sin(w) * r * 0.97, bz, { rz: w + Math.PI / 2 }); }
      S.Ku(0.17, 0x3a2f48, bx + 0.7, 2.75, bz + 0.12).Ku(0.11, 0x3a2f48, bx + 0.7, 2.55, bz + 0.16); [-1, 1].forEach(function (q) { S.Ku(0.035, 0xffffff, bx + 0.7 + q * 0.045, 2.56, bz + 0.26).Ku(0.016, 0x111111, bx + 0.7 + q * 0.045, 2.56, bz + 0.292); for (var k = 0; k < 4; k++) S.K(0.26, 0.02, 0.02, 0x2a2233, bx + 0.7 + q * 0.22, 2.66 + k * 0.06, bz + 0.12, { rz: q * (0.5 - k * 0.3) }); });
    },
    weihnacht: function (S, L) {
      // der große Baum neben der Bühne
      var x = -8.7, z = -31.4, i, j; S.W(0.22, 0.26, 0.9, 0x5a3a22, x, 0.45, z, null, 10); S.W(0.62, 0.52, 0.5, 0x8a3f2c, x, 0.25, z, null, 14);
      for (i = 0; i < 6; i++) S.W(0.05 + (5 - i) * 0.05, 1.95 - i * 0.31, 1.35, i % 2 ? 0x2f6b3c : 0x2a6036, x, 1.5 + i * 0.86, z, null, 16);
      for (i = 0; i < 6; i++) { var r = 1.84 - i * 0.31, n = 11 - i; for (j = 0; j < n; j++) { var w = j / n * Math.PI * 2 + i * 0.4, y = 0.92 + i * 0.86; (j % 2 ? L : S).Ku(j % 2 ? 0.06 : 0.1, j % 2 ? 0xffe6a0 : [0xd8332c, 0xd4af37, 0xb8252b][j % 3], x + Math.cos(w) * r, y + 0.03, z + Math.sin(w) * r); } }
      stern(L, x, 6.85, z, 0.42, 0xffe27a, 0);
      [[-9.7, -29.3, 0.5, 0xd8332c, 0xffe27a, 0.3], [-8.7, -28.9, 0.4, 0x2f6b8a, 0xffffff, -0.2], [-7.6, -29.4, 0.55, 0x3f8f3a, 0xd8332c, 0.5], [-9.1, -29.7, 0.34, 0xf5c518, 0xb8252b, 0]].forEach(function (g) { geschenk(S, g[0], g[1], g[2], g[3], g[4], g[5]); });
      // Tannen in Töpfen mit Lichtern, Sterne an den Ketten, Schnee auf den Dächern der Buden
      [[-19.3, -28.8], [-10.3, -19.1], [-13.4, -4.6], [-18.4, -4.7], [-5.6, -4.4], [9.4, -4.4], [29.6, -4.2], [29.6, 3.6]].forEach(function (q) { topf(S, q[0], q[1], 0.28, 0.36); for (var k = 0; k < 3; k++) S.W(0.03, 0.42 - k * 0.1, 0.6, 0x2f6b3c, q[0], 0.7 + k * 0.36, q[1], null, 10); for (k = 0; k < 9; k++) L.Ku(0.03, 0xffe6a0, q[0] + Math.cos(k * 2.4) * (0.4 - k * 0.035), 0.5 + k * 0.12, q[1] + Math.sin(k * 2.4) * (0.4 - k * 0.035)); });
      ketten().linien.forEach(function (k, n) { if (n < 8) kette(k[0], k[1], k[2], 5, function (x, y, z, i, w) { stern(L, x, y - 0.5, z, 0.26, 0xfff2c8, w + Math.PI / 2); }); });
      [[DOSEN, 3.4], [NASCH, 3]].forEach(function (b) { S.ort(b[0][0], b[0][1], -Math.PI / 2); S.K(b[1] + 0.06, 0.07, 1.2, 0xffffff, 0, 3.01, 0.53, { rx: 0.32 }).K(b[1] + 0.06, 0.07, 1.2, 0xffffff, 0, 3.01, -0.6, { rx: -0.32 }); }); S.ort(0, 0, 0);
    }
  };

  // Alles für ein Fest aufstellen (einmal, wenn man in die Stadt kommt oder sich eins wünscht)
  function aufbauen(F) {
    abbauen(); if (!F) return;
    var g = new THREE.Group(); stadt.add(g); fest = { def: F, g: g, hart: [], figuren: [], kapelle: [], taenzer: [], kinder: null, tueren: [], glocken: null, dosen: [], lotte: null, wink: 0 };
    var K = ketten(), nr = festNr++;
    neuesNetz(function (S) {
      var i, j;
      // Bühne: Podest aus Brettern, Rückwand mit Vorhang, Geländer aus Wimpeln
      S.ort(BUEHNE[0], BUEHNE[1], 0); S.K(5.6, 0.5, 3.0, 0x7a5230, 0, 0.25, 0); for (i = 0; i < 12; i++) S.K(5.66, 0.05, 0.235, [0xc4905c, 0xb98552, 0xae7b49][i % 3], 0, 0.52, -1.38 + i * 0.25);
      [-2.7, 2.7].forEach(function (x) { S.K(0.12, 3.6, 0.12, 0x6b4426, x, 1.8, -1.4).K(0.12, 3.6, 0.12, 0x6b4426, x, 1.8, 1.4).Ku(0.12, 0xd4af37, x, 3.65, 1.4); });
      for (i = 0; i < 18; i++) S.W(0.17, 0.17, 2.95, i % 2 ? F.tuch[0] : new THREE.Color(F.tuch[0]).multiplyScalar(0.82).getHex(), -2.55 + i * 0.3, 2.0, -1.45, { sz: 0.45 }, 8);
      for (i = 0; i < 12; i++) S.K(5.8 / 12, 0.06, 3.3, F.tuch[i % 2], -2.9 + (i + 0.5) * 5.8 / 12, 3.62, 0, { rx: 0.08 }).K(5.8 / 12, 0.3, 0.05, F.tuch[(i + 1) % 2], -2.9 + (i + 0.5) * 5.8 / 12, 3.36, 1.64);
      [0, 1].forEach(function (q) { S.K(1.2, 0.17 + q * 0.17, 0.3, 0x9a6b3c, 0, 0.085 + q * 0.085, 1.95 - q * 0.3); });
      // Tanzfläche: helle Bretter im Schachbrett
      S.ort(TANZ[0], TANZ[1], 0); for (i = 0; i < 9; i++) for (j = 0; j < 11; j++) S.K(0.74, 0.09, 0.78, (i + j) % 2 ? 0xd9b27a : 0xc4925a, -3 + i * 0.75, 0.045, -4 + j * 0.8);
      S.K(6.95, 0.06, 0.14, 0x7a5230, 0, 0.05, -4.45).K(6.95, 0.06, 0.14, 0x7a5230, 0, 0.05, 4.45).K(0.14, 0.06, 9, 0x7a5230, -3.45, 0.05, 0).K(0.14, 0.06, 9, 0x7a5230, 3.45, 0.05, 0);
      // zwei Buden: Dosenwerfen und Naschen
      bude(S, DOSEN, 3.4, F.tuch); S.K(2.0, 0.08, 0.36, 0x8a5a33, 0, 0.95, -0.5).K(0.08, 0.95, 0.3, 0x8a5a33, -0.8, 0.47, -0.5).K(0.08, 0.95, 0.3, 0x8a5a33, 0.8, 0.47, -0.5); [-1.3, -1.1, 1.15, 1.35].forEach(function (x, k) { S.Ku(0.13, [0xb98552, 0xf7e3f3, 0x8a8a92, 0xe8a0c0][k], x, 1.9 + (k % 2) * 0.35, -0.75).Ku(0.09, [0xb98552, 0xf7e3f3, 0x8a8a92, 0xe8a0c0][k], x, 2.08 + (k % 2) * 0.35, -0.72).Ku(0.035, 0x222222, x, 2.08 + (k % 2) * 0.35, -0.63); });
      bude(S, NASCH, 3.0, F.tuch); for (i = 0; i < 9; i++) { var hx = -1.2 + i * 0.3; S.R(0.09, 0.03, 0x8a4a22, hx, 2.35, 0.7, { sy: 1.15 }).K(0.02, 0.2, 0.02, F.farben[i % F.farben.length], hx, 2.52, 0.7); }
      for (i = 0; i < 6; i++) S.Ku(0.075, 0xc4161c, -1.1 + i * 0.22, 1.12, 0.72).W(0.008, 0.008, 0.16, 0xe8d8b0, -1.1 + i * 0.22, 1.22, 0.72, null, 4); for (i = 0; i < 4; i++) S.W(0.012, 0.012, 0.3, 0xffffff, 0.45 + i * 0.24, 1.18, 0.72, null, 5).Ku(0.13, i % 2 ? 0xffd0e4 : 0xffffff, 0.45 + i * 0.24, 1.42, 0.72, { sy: 1.15 });
      S.ort(0, 0, 0);
      // Masten der Tanzfläche und die Kabel der Lichterketten
      K.masten.forEach(function (m) { S.W(0.05, 0.06, m[1], 0x6b4426, m[0], m[1] / 2, m[2], null, 8).W(0.25, 0.3, 0.12, 0x555555, m[0], 0.06, m[2], null, 12); });
      K.linien.forEach(function (k) { var vor = k[0]; kette(k[0], k[1], k[2], 0.9, strich); strich(k[1][0], k[1][1], k[1][2]); function strich(x, y, z) { var dx = x - vor[0], dy = y - vor[1], dz = z - vor[2], l = Math.hypot(dx, dy, dz), wag = Math.hypot(dx, dz); S.nimm(new THREE.BoxGeometry(0.025, 0.025, l).rotateX(-Math.atan2(dy, wag)), 0x3a3a3a, (x + vor[0]) / 2, (y + vor[1]) / 2, (z + vor[2]) / 2, { ry: Math.atan2(dx, dz) }); vor = [x, y, z]; } });
      fest.schmuckS = S;
    }, null, g).userData.fest = nr;
    var LS = new STUBEN.Sammler(), SS = new STUBEN.Sammler(); LS.ort(0, 0, 0); SS.ort(0, 0, 0);
    K.linien.forEach(function (k, n) { kette(k[0], k[1], k[2], 0.62, function (x, y, z, i) { LS.nimm(new THREE.SphereGeometry(0.075, 6, 4), F.farben[(i + n) % F.farben.length], x, y - 0.09, z, { sy: 1.25 }); }); });
    SCHMUCK[F.id](SS, LS); SS.fertig(g, ST.material()); var l = LS.fertig(g, leuchten()); l.castShadow = l.receiveShadow = false;
    var t1 = schild('🎯 Dosenwerfen', 0.34); t1.position.set(DOSEN[0] - 1.25, 3.12, DOSEN[1]); t1.rotation.y = -Math.PI / 2; t1.material.side = THREE.FrontSide; g.add(t1);
    var t2 = schild(F.nasch[0][0] + ' Naschbude', 0.34); t2.position.set(NASCH[0] - 1.25, 3.12, NASCH[1]); t2.rotation.y = -Math.PI / 2; t2.material.side = THREE.FrontSide; g.add(t2);
    fest.hart.push([BUEHNE[0] - 2.8, BUEHNE[1] - 1.5, BUEHNE[0] + 2.8, BUEHNE[1] + 1.5], [DOSEN[0] - 0.95, DOSEN[1] - 1.75, DOSEN[0] + 0.95, DOSEN[1] + 1.75], [NASCH[0] - 0.95, NASCH[1] - 1.55, NASCH[0] + 0.95, NASCH[1] + 1.55]);
    if (F.id === 'weihnacht') { fest.hart.push([-9.6, -32.3, -7.8, -30.5]); schneien(); }
    if (F.id === 'fruehling') fest.hart.push([-9.1, -31.8, -8.3, -31.0]);
    dosenStellen(); kapelle(); taenzer(); if (F.id === 'halloween') tuerenSchmuecken();
    lied.id = null;
  }
  function abbauen() {
    if (!fest) return; tourEnde(true); fest.figuren.forEach(function (f) { C.szene.remove(f.wurzel); weg(f.wurzel); });
    weg(fest.g); if (flocken) { C.szene.remove(flocken); flocken.geometry.dispose(); flocken.material.dispose(); flocken = null; } fest = null;
  }
  function figur(kleid, kind) { var f = baueFigur(kleid, { helm: false, kind: !!kind }); C.szene.add(f.wurzel); fest.figuren.push(f); return f; }
  // Kapelle und Tänzer: Ein Mensch hat über 30.000 Dreiecke, mit echtem Schatten doppelt so viele. Sie bekommen deshalb
  // einen weichen runden Fleck unter die Füße, und wer nicht im Bild ist, wird gar nicht gemalt.
  var fleckStoff = null;
  function leicht(f) {
    if (!fleckStoff) { var c = document.createElement('canvas'), x = c.getContext('2d'), v; c.width = c.height = 64; v = x.createRadialGradient(32, 32, 4, 32, 32, 31); v.addColorStop(0, 'rgba(20,12,6,0.6)'); v.addColorStop(1, 'rgba(20,12,6,0)'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); fleckStoff = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); }
    var m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2), fleckStoff); m.position.y = 0.025; f.wurzel.add(m); m.userData.fleck = true; return f;
  }
  function ohneSchatten(f) { f.wurzel.traverse(function (o) { if (o.isMesh && o.castShadow) o.castShadow = false; }); }
  var blickV = new THREE.Vector3(), zuV = new THREE.Vector3();
  function imBild(f) { ctx.kamera.getWorldDirection(blickV); zuV.copy(f.wurzel.position).sub(ctx.kamera.position); zuV.y += 0.9; var l = zuV.length(); return l < 4 || (l < 75 && zuV.dot(blickV) / l > 0.42); }
  function hin(f, x, z, w, y) { var q = W(x, z); f.wurzel.position.set(q[0], y === undefined ? hoch(x, z) : y, q[1]); if (w !== undefined) f.wurzel.rotation.y = kurs(w); }

  // Schnee auf dem Weihnachtsmarkt: Punkte, die nur rund um den Markt fallen
  function schneien() {
    var n = 900, p = new Float32Array(n * 3), i, m = W(-6, -20); for (i = 0; i < n; i++) { p[i * 3] = m[0] + (Math.random() - 0.5) * 60; p[i * 3 + 1] = y0 + Math.random() * 14; p[i * 3 + 2] = m[1] + (Math.random() - 0.5) * 60; }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); flocken = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.9, depthWrite: false })); flocken.frustumCulled = false; C.szene.add(flocken);
  }
  function schneeSchritt(dt) { var p = flocken.geometry.attributes.position, a = p.array, i; for (i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (0.8 + (i % 7) * 0.09); a[i] += Math.sin(uhr * 0.8 + i) * dt * 0.25; if (a[i + 1] < y0) a[i + 1] += 14; } p.needsUpdate = true; }

  // Die Kapelle auf der Bühne: Ziehharmonika, Geige und Trommel
  function kapelle() {
    KAPELLE.forEach(function (M, i) {
      var f = leicht(figur(M.kleid)), g = new THREE.Group(); hin(f, BUEHNE[0] + M.x, BUEHNE[1] - 0.1, 0, y0 + 0.545); f.setzePose(M.pose, true); f.gelenke.rumpf.add(g);
      neuesNetz(function (S) {
        if (i === 0) { [-0.17, 0.17].forEach(function (x) { S.K(0.09, 0.3, 0.17, 0xa01c2e, x, 0.24, 0.27).K(0.092, 0.24, 0.05, 0xf4f1ea, x, 0.24, 0.36); }); for (var k = 0; k < 6; k++) S.K(0.03, 0.27, 0.15, k % 2 ? 0xf0e4cc : 0x2a2a2a, -0.105 + k * 0.042, 0.24, 0.27); }
        else if (i === 1) { S.Ku(0.085, 0xb5652a, 0.13, 0.43, 0.24, { sy: 0.35, sz: 1.2 }).Ku(0.07, 0xb5652a, 0.17, 0.43, 0.36, { sy: 0.35, sz: 1.1 }).K(0.025, 0.02, 0.24, 0x2a1c12, 0.22, 0.445, 0.5, { ry: 0.4 }).K(0.5, 0.012, 0.012, 0xe8d8b0, 0.0, 0.475, 0.31, { ry: 0.5 }); }
        else S.W(0.21, 0.21, 0.24, 0xc4352b, 0, 0, 0.36, null, 18).W(0.205, 0.205, 0.25, 0xfaf4e4, 0, 0, 0.36, null, 18).R(0.21, 0.016, 0xd4af37, 0, 0.12, 0.36, { rx: Math.PI / 2 }).R(0.21, 0.016, 0xd4af37, 0, -0.12, 0.36, { rx: Math.PI / 2 });
      }, null, g);
      fest.kapelle.push({ f: f, i: i, pose: M.pose });
    });
  }
  // ein paar Leute tanzen von allein
  function taenzer() {
    var KI = kinderHeute();
    TAENZER.forEach(function (T, i) {
      var b = T[2] ? KI[i % KI.length] : null, f = leicht(figur(b ? b.outfit : KLEIDER[T[3]], !!b)); hin(f, T[0], T[1], 0.3 * (i - 1.5), y0 + 0.09);
      if (fest.def.id === 'halloween') verkleide(f, b ? b.outfit : KLEIDER[T[3]], KOSTUEME[[2, 4, 3, 0][i]]);
      fest.taenzer.push({ f: f, nr: i, w: 0.3 * (i - 1.5), x: T[0], z: T[1] });
    });
  }
  function lotteStellen() {
    if (ctx.mitLotte()) { fest.lotte = { f: ctx.freundin, mit: true }; return; }
    var f = ST.holeLotte(); f.wurzel.visible = true; f.setzePose('steh', true); f.setzeHoehe(0.8, true); fest.lotte = { f: f, x: LOTTE_ORT[0], z: LOTTE_ORT[1], w: 2.6, phase: 0 }; hin(f, LOTTE_ORT[0], LOTTE_ORT[1], 2.6);
  }

  // ============================================================
  //  VERKLEIDEN
  // ============================================================
  var stoffe = {}, anzuege = [];
  function stoff(K) {
    if (stoffe[K.id]) return stoffe[K.id];
    var c = document.createElement('canvas'), g = c.getContext('2d'), M = BILDERBUCH.malen, i; c.width = c.height = 256; g.fillStyle = K.grund; g.fillRect(0, 0, 256, 256); g.fillStyle = K.muster;
    if (K.art === 'stern') [[64, 60, 26], [192, 188, 26], [190, 58, 12], [62, 190, 12]].forEach(function (p) { M.stern(g, p[0], p[1], p[2], K.muster); });
    else if (K.art === 'herz') [[64, 66, 1.7], [192, 194, 1.7]].forEach(function (p) { M.herz(g, p[0], p[1], p[2], K.muster); });
    else if (K.art === 'streif') for (i = 0; i < 4; i++) g.fillRect(i * 64, 0, 20, 256);
    else [[64, 64], [192, 192]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 15, 0, 7); g.fill(); });
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4; return (stoffe[K.id] = t);
  }
  // Hüte und Ohren sitzen am Kopf-Gelenk: y = 0 am Kinn, 0,2 am Scheitel, Mitte bei z = 0,03
  var HUETE = {
    hexe: function (S) { S.W(0.215, 0.225, 0.014, 0x2c1a44, 0, 0.185, 0.02, null, 22).W(0.085, 0.122, 0.13, 0x35205a, 0, 0.25, 0.02, null, 16).W(0.045, 0.084, 0.12, 0x35205a, 0.012, 0.37, 0.008, { rz: -0.16, rx: -0.1 }, 14).W(0.004, 0.044, 0.12, 0x35205a, 0.05, 0.475, -0.02, { rz: -0.5, rx: -0.25 }, 12).W(0.119, 0.125, 0.034, 0xf08a2a, 0, 0.207, 0.02, null, 18).K(0.05, 0.045, 0.012, 0xf5d34a, 0, 0.208, 0.143); },
    kuerbis: function (S) { for (var i = 0; i < 8; i++) { var w = i * Math.PI / 4; S.Ku(0.075, i % 2 ? 0xe8761a : 0xf08a2a, Math.sin(w) * 0.062, 0.205, 0.02 + Math.cos(w) * 0.068, { sy: 0.72 }); } S.W(0.016, 0.026, 0.09, 0x4f7a34, 0.008, 0.285, 0.02, { rz: -0.25 }, 7).Ku(0.055, 0x5a9a3c, 0.055, 0.265, 0.03, { sy: 0.2, sz: 0.6 }); },
    katze: function (S) { S.R(0.112, 0.009, 0x22222a, 0, 0.12, 0.02, { sy: 1.02 }); [-1, 1].forEach(function (q) { S.W(0.002, 0.045, 0.085, 0x22222a, q * 0.07, 0.255, 0.02, { rz: -q * 0.3, sz: 0.5 }, 8).W(0.001, 0.028, 0.058, 0xe58fa8, q * 0.069, 0.25, 0.036, { rz: -q * 0.3, sz: 0.35 }, 8); }); S.Ku(0.013, 0x2a1c22, 0, 0.077, 0.142); },
    vampir: function (S) { S.W(0.165, 0.165, 0.012, 0x17131c, 0, 0.19, 0.02, { sz: 1.08 }, 22).W(0.118, 0.112, 0.17, 0x17131c, 0, 0.275, 0.02, { sz: 1.08 }, 18).W(0.1145, 0.1145, 0.035, 0xb01c2e, 0, 0.215, 0.02, { sz: 1.08 }, 18); },
    einhorn: function (S) { S.R(0.112, 0.011, 0xf3c6e4, 0, 0.12, 0.02, { sy: 1.02 }).W(0.002, 0.026, 0.17, 0xffd76a, 0, 0.31, 0.055, { rx: 0.32 }, 10); [0, 1, 2].forEach(function (i) { S.R(0.021 - i * 0.006, 0.004, 0xfff2c8, 0, 0.262 + i * 0.04, 0.04 + i * 0.013, { rx: Math.PI / 2 + 0.32 }); }); [-1, 1].forEach(function (q) { S.W(0.002, 0.026, 0.07, 0xffffff, q * 0.075, 0.24, 0.02, { rz: -q * 0.3, sz: 0.5 }, 8); }); [0xf28ac8, 0xa98af0, 0x7ac8f0, 0xf5d34a].forEach(function (f, i) { S.Ku(0.03, f, (i - 1.5) * 0.045, 0.225, 0.045); }); }
  };
  function verkleide(f, o, K) {
    auszieh(f); var r = {}, k; for (k in o) r[k] = o[k]; r.extra = 'ohne'; r.kappe = 'klassisch'; r.kappeAuf = false; r.oberteil = 'jacke'; r.jacke = K.grund; r.hose = K.grund; r.stiefel = K.schuh; if (K.laken) r.frisur = 'kurz'; f.setzeOutfit(r); f.setzeHelm(false);
    var m = f.mensch(), A = { f: f, o: o, teile: [], netze: [] };
    ((m && m.netze) || []).forEach(function (n) { var w = n.material; if (!/^(oberteil|hose)_/.test(w.name)) return; A.netze.push([w, w.map]); w.map = stoff(K); w.color.set(0xffffff); });
    if (HUETE[K.id]) { var h = new THREE.Group(); neuesNetz(HUETE[K.id], null, h); f.gelenke.kopf.add(h); A.teile.push(h); }
    if (K.id === 'katze') { var sw = new THREE.Group(); neuesNetz(function (S) { for (var i = 0; i < 9; i++) S.Ku(0.024, i > 6 ? 0xf4f1ea : 0x22222a, Math.sin(i * 0.5) * 0.05, 0.02 + i * i * 0.0052 - i * 0.02, -0.1 - i * 0.028); }, null, sw); f.gelenke.rumpf.add(sw); A.teile.push(sw); }
    if (K.umhang) { var u = new THREE.Group(); neuesNetz(function (S) { umhang(S, K.umhang[0], K.umhang[1]); }, umhangStoff(), u); f.gelenke.rumpf.add(u); A.teile.push(u); }
    if (K.laken) { var l = new THREE.Group(); neuesNetz(laken, null, l); f.gelenke.rumpf.add(l); A.teile.push(l); }
    anzuege.push(A);
  }
  var umStoff = null; function umhangStoff() { if (!umStoff) { umStoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); } return umStoff; }
  // Umhang: ein gebogenes Tuch von den Schultern bis zu den Waden, innen mit einem Streifen in der zweiten Farbe
  function umhang(S, aussen, innen) {
    function tuch(farbe, r) { S.nimm(new THREE.CylinderGeometry(0.15 + r, 0.3 + r, 0.92, 14, 1, true, Math.PI * 0.56, Math.PI * 0.88), farbe, 0, -0.02, -0.02); }
    tuch(aussen, 0); tuch(innen, -0.012); S.nimm(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 14, 1, true, Math.PI * 0.4, Math.PI * 1.2), innen, 0, 0.47, 0.0); S.Ku(0.018, 0xd4af37, 0.05, 0.42, 0.115).Ku(0.018, 0xd4af37, -0.05, 0.42, 0.115);
  }
  // das Bettlaken: glockenförmig über Kopf und Schultern, mit zwei Augen und lachendem Mund
  function laken(S) {
    var p = [[0.004, 0.79], [0.07, 0.78], [0.115, 0.735], [0.135, 0.66], [0.142, 0.57], [0.17, 0.5], [0.235, 0.42], [0.262, 0.25], [0.29, 0.05], [0.33, -0.18], [0.37, -0.36]].reverse().map(function (q) { return new THREE.Vector2(q[0], q[1]); }), g = new THREE.LatheGeometry(p, 28), a = g.attributes.position, i;
    for (i = 0; i < a.count; i++) { var y = a.getY(i), k = Math.max(0, 0.42 - y) / 0.78, w = Math.atan2(a.getX(i), a.getZ(i)), m = 1 + Math.sin(w * 9) * 0.07 * k; a.setX(i, a.getX(i) * m); a.setZ(i, a.getZ(i) * m + 0.015); if (y < -0.3) a.setY(i, y + Math.sin(w * 9 + 1) * 0.03); }
    g.computeVertexNormals(); S.nimm(g, 0xf8f6f0, 0, 0, 0);
    [-1, 1].forEach(function (q) { S.Ku(0.026, 0x1c1c22, q * 0.05, 0.665, 0.143, { sy: 1.45, sz: 0.45 }).Ku(0.02, 0xf4b8c4, q * 0.082, 0.612, 0.13, { sy: 0.7, sz: 0.4 }); }); S.Ku(0.026, 0x3a2a30, 0, 0.592, 0.151, { sy: 0.8, sz: 0.4 });
  }
  function auszieh(f) { anzuege = anzuege.filter(function (A) { if (A.f !== f) return true; A.netze.forEach(function (n) { n[0].map = n[1]; }); A.teile.forEach(weg); f.setzeOutfit(A.o); if (ctx && (f === ctx.freundin || f === ctx.ich)) f.setzeHelm(ctx.mitPferd()); return false; }); }
  function verkleidet(f) { return anzuege.some(function (A) { return A.f === f; }); }

  // ============================================================
  //  MUSIK
  // ============================================================
  // Die Uhr der Musik zählt Schläge. Tanzen und Kapelle richten sich nach ihr, deshalb passt alles zusammen.
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function musikSchritt(dt, laut) {
    var L = LIEDER[fest.def.id], tempo = L.tempo / 60, vor = 0.12 * tempo;
    if (lied.id !== fest.def.id) { lied.id = fest.def.id; lied.schlag = 0; lied.note = 0; lied.noteBei = 0; lied.takt = 0; }
    lied.schlag += dt * tempo; var s = lied.schlag;
    while (lied.noteBei < s + vor) {               // Melodie: eine Ziehharmonika (zwei Töne übereinander) und die Geige eine Oktave höher
      var N = L.melodie[lied.note], verz = Math.max(0, (lied.noteBei - s) / tempo), lang = N[1] / tempo;
      if (N[0] && laut > 0.01) { KERN.ton(hz(N[0]), lang * 1.25 + 0.1, 'triangle', 0.13 * laut, verz); KERN.ton(hz(N[0]) * 1.004, lang * 1.1 + 0.08, 'square', 0.018 * laut, verz); if (N[1] >= 1) KERN.ton(hz(N[0] + 12), lang * 1.3, 'sine', 0.035 * laut, verz); }
      lied.noteBei += N[1]; lied.note = (lied.note + 1) % L.melodie.length;
    }
    while (lied.takt < s + vor) {                  // Begleitung: Bass auf eins und drei, Akkord auf zwei und vier
      var nr = lied.takt, v2 = Math.max(0, (nr - s) / tempo), b = L.bass[Math.floor(nr / 4) % L.bass.length], moll = L.moll && b !== 64 || b === 57 && !L.moll || b === 62 && fest.def.id === 'weihnacht';
      if (laut > 0.01) {
        if (nr % 2 === 0) { KERN.ton(hz(b - 12 + (nr % 4 ? 7 : 0) - (b + (nr % 4 ? 7 : 0) > 67 ? 12 : 0)), 0.34, 'triangle', 0.2 * laut, v2); KERN.ton(72, 0.09, 'sine', 0.17 * laut, v2); }
        else { [0, moll ? 3 : 4, 7].forEach(function (q) { KERN.ton(hz(b + q), 0.16, 'triangle', 0.045 * laut, v2); }); KERN.ton(2100, 0.03, 'square', 0.012 * laut, v2); }
      }
      lied.takt++;
    }
  }
  function takt() { return lied.schlag; }
  function sprung(phase, hoehe) { return Math.max(0, Math.sin(Math.min(1, phase) * Math.PI)) * hoehe; }

  // ============================================================
  //  TANZEN MIT LOTTE
  // ============================================================
  // Bilder wandern von rechts nach links auf den Ring zu. Ist eins im Ring, tippt man den passenden Knopf.
  // Man kann nichts verlieren: Wer daneben tippt, tanzt einfach weiter.
  var SCHRITTE = [{ id: 'l', bild: '⬅️', pose: 'tanzLinks', taste: 'ArrowLeft', ton: 523 }, { id: 'h', bild: '⬆️', pose: 'tanzHoch', taste: 'ArrowUp', ton: 784 }, { id: 'k', bild: '👏', pose: 'tanzKlatsch', taste: 'ArrowDown', ton: 659 }, { id: 'r', bild: '➡️', pose: 'tanzRechts', taste: 'ArrowRight', ton: 587 }];
  var TANZ_NOTEN = 22, GENAU = 0.13, GUT = 0.27, VORLAUF = 2.4;      // Zahl der Schritte, Sekunden Abstand für „perfekt“ und „gut“, so lange sieht man ein Bild kommen
  var tanz = null, tafel = null;
  function tanzUi(an) {
    if (!tafel) {
      tafel = document.createElement('div'); tafel.id = 'tanzTafel'; tafel.innerHTML = '<button class="aus">✕ Aufhören</button><div class="wort"></div><div class="bahn"><div class="ring"></div></div><div class="knoepfe"></div>'; document.body.appendChild(tafel);
      tafel.querySelector('.aus').addEventListener('click', function () { if (tanz) tanzEnde(); });
      SCHRITTE.forEach(function (T) { var b = document.createElement('button'); b.type = 'button'; b.textContent = T.bild; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); tippe(T); }); tafel.querySelector('.knoepfe').appendChild(b); T.knopf = b; });
      window.addEventListener('keydown', function (e) { if (!tanz || tanz.fertig || e.repeat) return; SCHRITTE.forEach(function (T) { if (e.code === T.taste) tippe(T); }); });
    }
    tafel.className = an ? 'da' : ''; if (!an) tafel.querySelectorAll('.note').forEach(function (n) { n.remove(); });
  }
  function tanzen() {
    var start = Math.ceil(takt()) + 6, folge = [], i, b = start, z = -1;
    for (i = 0; i < TANZ_NOTEN; i++) { var n = Math.floor(Math.random() * 4); if (n === z) n = (n + 1) % 4; z = n; folge.push({ T: SCHRITTE[n], bei: b, el: null, wie: 0 }); b += i < 10 ? 2 : i % 4 === 3 ? 2 : 1; }      // zuerst jeden zweiten Schlag, dann schneller
    tanz = { folge: folge, punkte: 0, perfekt: 0, kette: 0, ich: { pose: null, bis: 0, start: 0 }, lo: { pose: null, bis: 0, start: 0 }, ende: b + 2, nr: 0 };
    tanzUi(true); platzTanz(); ctx.tipp('', 0.1); wort('Tippe das Bild, wenn es im Ring ist!');
  }
  function platzTanz() {
    var I = ctx.I, a = W(TANZ[0] + 0.85, TANZ[1] + 1.2), b = W(TANZ[0] - 0.85, TANZ[1] + 1.2); I.x = a[0]; I.z = a[1]; I.kurs = kurs(0); I.tempo = 0;
    if (fest.lotte.mit) { ctx.B.x = b[0]; ctx.B.z = b[1]; ctx.B.kurs = kurs(0); }
    fest.lotte.f.gehe(0, 0); ctx.ich.gehe(0, 0);
  }
  function wort(t, art) { var w = tafel.querySelector('.wort'); w.textContent = t; w.className = 'wort ' + (art || ''); }
  function tippe(T) {
    if (!tanz || tanz.fertig) return; var tempo = LIEDER[fest.def.id].tempo / 60, best = null, e = 9;
    tanz.folge.forEach(function (n) { var a = Math.abs(n.bei - takt()) / tempo; if (!n.wie && a < e) { e = a; best = n; } });
    mach(tanz.ich, T); T.knopf.classList.remove('druck'); void T.knopf.offsetWidth; T.knopf.classList.add('druck');
    if (!best || e > GUT + 0.12) return;
    if (best.T !== T) { best.wie = -1; tanz.kette = 0; wort('Huch, der andere!'); return; }
    best.wie = e < GENAU ? 2 : 1; tanz.punkte += best.wie; tanz.kette++; if (best.wie === 2) tanz.perfekt++;
    KERN.ton(T.ton * 2, 0.14, 'sine', 0.12); wort(best.wie === 2 ? ['Perfekt!', 'Super!', 'Genau im Takt!'][tanz.nr++ % 3] : 'Gut!', best.wie === 2 ? 'top' : 'gut');
  }
  function mach(w, T) { w.pose = T.pose; w.start = takt(); w.bis = takt() + 0.85; }
  function tanzHaltung(f, w, versatz) {
    var s = takt(), an = w.pose && s < w.bis, q = (s + (versatz || 0)) % 2;
    f.setzePose(an ? w.pose : q < 1 ? 'tanzA' : 'tanzB'); return an ? w.pose === 'tanzHoch' ? sprung((s - w.start) / 0.8, 0.3) : w.pose === 'tanzKlatsch' ? 0 : 0.02 : sprung(q % 1, 0.045);
  }
  function tanzSchritt(dt) {
    var tempo = LIEDER[fest.def.id].tempo / 60, s = takt(), T = tanz, bahn = tafel.querySelector('.bahn'), b = bahn.clientWidth, ring = 62, L = fest.lotte, I = ctx.I;
    T.folge.forEach(function (n) {
      var t = (n.bei - s) / tempo;
      if (!n.lotte && t < 0.05) { n.lotte = true; mach(T.lo, n.T); }
      if (!n.wie && t < -GUT) { n.wie = -1; T.kette = 0; }
      if (t < VORLAUF && !n.el && !n.weg) { n.el = document.createElement('div'); n.el.className = 'note'; n.el.textContent = n.T.bild; bahn.appendChild(n.el); }
      if (n.el) { var x = ring + Math.max(-0.05, t / VORLAUF) * (b - ring - 34); n.el.style.transform = 'translate(' + (x - 28).toFixed(1) + 'px,0)' + (n.wie > 0 ? ' scale(1.35)' : ''); n.el.style.opacity = n.wie < 0 ? 0.25 : n.wie > 0 ? 0.55 : 1; if (t < -0.3) { n.el.remove(); n.el = null; n.weg = true; } }
    });
    var yF = y0 + 0.09, dreh = s > T.ende - 2 ? (s - T.ende + 2) * Math.PI : 0, h1 = tanzHaltung(ctx.ich, T.ich, 0), h2 = tanzHaltung(L.f, T.lo, 1);
    ctx.ich.bewege(dt); L.f.bewege(dt); hinTanz(ctx.ich, 0.85, yF + h1, dreh); hinTanz(L.f, -0.85, yF + h2, -dreh); I.tempo = 0;
    if (s > T.ende + 0.3) tanzFertig();
  }
  function hinTanz(f, dx, y, dreh) { hin(f, TANZ[0] + dx, TANZ[1] + 1.2, dreh, y); }
  function tanzFertig() {
    var T = tanz, max = TANZ_NOTEN * 2, k = T.punkte / max, st = k > 0.72 ? 3 : k > 0.4 ? 2 : 1, x = d(), erstmals = x.tanzTag !== heute(); T.fertig = true; tanzUi(false);
    x.tanz = Math.max(x.tanz || 0, st); if (erstmals) { x.tanzTag = heute(); PERSONEN.freund('lotte', 5); } STAND.speichere(); KERN.klang('perfekt');
    ctx.ich.setzePose('jubel'); fest.lotte.f.setzePose('jubel');
    ST.zeigeText('Lotte ' + PERSONEN.herzText('lotte'), '⭐⭐⭐'.slice(0, st) + ' ' + (st === 3 ? 'Wow, wir waren wie ein einziges Paar Füße! Alle haben geguckt.' : st === 2 ? 'Das hat Spaß gemacht! Die Drehung am Ende war die beste.' : 'Hihi, ich bin mir selbst auf den Fuß getreten. Noch mal?'),
      [['💃 Noch einmal', function () { ST.textWeg(); tanzen(); }], ['Schön war’s!', function () { tanzEnde(); }]]);
    if (erstmals) ctx.lohn(4 + st * 2, 'Der Tanzkranz von Lindenau!');
  }
  function tanzEnde() { ST.textWeg(); tanzUi(false); tanz = null; ctx.ich.setzePose('steh'); lotteFrei(); }
  function lotteFrei() { var L = fest && fest.lotte; if (!L) return; L.f.setzePose('steh'); if (!L.mit) { L.x = TANZ[0] - 0.85; L.z = TANZ[1] + 1.2; } }

  // ============================================================
  //  DOSENWERFEN
  // ============================================================
  var dosen = null, DR = 0.115, DH = 0.25, WURF = [-15.4, -0.75];       // Größe einer Dose; dort steht man (x, z neben der Budenmitte)
  function dosenPlatz(i) { var r = i < 3 ? 0 : i < 5 ? 1 : 2, n = i < 3 ? i : i < 5 ? i - 3 : 0; return { r: r, n: n, x: DOSEN[0] + 0.5, y: 0.99 + DH * (r + 0.5) + r * 0.004, z: DOSEN[1] + (n - (2 - r) / 2) * DR * 2.12 }; }
  function dosenStellen() {
    if (!fest.dosen.length) { for (var i = 0; i < 6; i++) { var g = new THREE.Group(); neuesNetz((function (f) { return function (S) { S.W(DR, DR, DH, 0xc9ced4, 0, 0, 0, null, 16).W(DR * 1.01, DR * 1.01, DH * 0.62, f, 0, 0, 0, null, 16).W(DR * 0.9, DR * 0.9, DH + 0.006, 0xe6eaee, 0, 0, 0, null, 16); }; })(fest.def.farben[i % fest.def.farben.length]), null, g); fest.g.add(g); fest.dosen.push({ g: g }); } }
    fest.dosen.forEach(function (D, i) { var p = dosenPlatz(i); D.p = p; D.liegt = false; D.v = null; D.g.position.set(p.x, p.y, p.z); D.g.rotation.set(0, i, 0); });
  }
  function dosenLos() {
    if (!STAND.zahle(1)) { KERN.meldung('Ein Spiel kostet 1 🪙.', 'knapp'); return; }
    dosenStellen(); var q = W(WURF[0], DOSEN[1] + WURF[1]); ctx.I.x = q[0]; ctx.I.z = q[1]; ctx.I.kurs = kurs(Math.PI / 2); ctx.I.tempo = 0;
    dosen = { u: 0.25, v: 1.45, ball: 3, flug: null, zeit: 0, ziel: ziel(), kugel: kugelBauen(), warte: 0 }; ctx.tipp('Schieb den Kreis mit dem Finger auf die Dosen und wirf!', 5);
  }
  function ziel() { var r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 28), new THREE.MeshBasicMaterial({ color: 0xfff04a, depthTest: false, transparent: true })); r.renderOrder = 9; r.rotation.y = Math.PI / 2; fest.g.add(r); return r; }
  function kugelBauen() { var g = new THREE.Group(); neuesNetz(function (S) { S.Ku(0.07, 0xd8332c, 0, 0, 0).K(0.143, 0.02, 0.02, 0xffffff, 0, 0, 0).K(0.02, 0.143, 0.02, 0xffffff, 0, 0, 0); }, null, g); g.visible = false; fest.g.add(g); return g; }
  function wirf() { if (dosen.flug || dosen.ball <= 0 || dosen.warte > 0) return; dosen.ball--; ctx.ich.setzePose('werfen'); dosen.flug = { t: 0, nach: [DOSEN[0] + 0.4, dosen.zy, dosen.zz] }; KERN.ton(320, 0.12, 'triangle', 0.12); }
  function treffe(y, z) {
    var n = 0; fest.dosen.forEach(function (D) { if (!D.liegt && Math.hypot(D.p.y - y, D.p.z - z) < 0.235) { falle(D, D.p.z - z); n++; } });
    // Dosen, unter denen etwas fehlt, fallen auch
    for (var r = 1; r < 3; r++) fest.dosen.forEach(function (D) { if (!D.liegt && D.p.r === r && fest.dosen.some(function (E) { return E.liegt && E.p.r === r - 1 && (E.p.n === D.p.n || E.p.n === D.p.n + 1); })) { falle(D, (Math.random() - 0.5) * 0.2); n++; } });
    for (var i = 0; i < Math.min(5, n + 1); i++) KERN.ton(n ? 1500 + Math.random() * 900 : 180, n ? 0.1 : 0.12, n ? 'square' : 'triangle', n ? 0.05 : 0.16, i * 0.06);
    if (!n) KERN.meldung('Knapp daneben!', 'gut'); return n;
  }
  function falle(D, seite) { D.liegt = true; D.v = [1.2 + Math.random(), 1.2 + Math.random(), seite * 7 + (Math.random() - 0.5)]; D.w = [Math.random() * 9, Math.random() * 5, Math.random() * 9]; }
  function dosenSchritt(dt, ex, ez, st) {
    var o = dosen, cs = Math.cos(stadt.dreh), sn = Math.sin(stadt.dreh), lx = ex * cs - ez * sn, lz = ex * sn + ez * cs; o.zeit += dt; ctx.I.tempo = 0;
    if (!o.flug) { o.u = Math.max(-0.8, Math.min(0.8, o.u + lz * st * dt * 0.95)); o.v = Math.max(1.0, Math.min(2.1, o.v + lx * st * dt * 0.95)); }
    o.zz = DOSEN[1] + o.u + Math.sin(o.zeit * 1.7) * 0.1; o.zy = o.v + Math.sin(o.zeit * 2.3 + 1) * 0.07; o.ziel.position.set(DOSEN[0] + 0.3, o.zy, o.zz); o.ziel.visible = !o.flug && o.ball > 0;
    if (o.flug) {
      var f = o.flug; f.t += dt / 0.42; var t = Math.min(1, f.t), a = [WURF[0] + 0.3, 1.5, DOSEN[1] + WURF[1] + 0.2]; o.kugel.visible = true; o.kugel.position.set(a[0] + (f.nach[0] - a[0]) * t, a[1] + (f.nach[1] - a[1]) * t + Math.sin(t * Math.PI) * 0.35, a[2] + (f.nach[2] - a[2]) * t); o.kugel.rotation.x += dt * 9;
      if (t >= 1) { o.flug = null; o.kugel.visible = false; treffe(f.nach[1], f.nach[2]); o.warte = 0.7; ctx.ich.setzePose('steh'); }
    }
    ctx.ich.bewege(dt); hin(ctx.ich, WURF[0], DOSEN[1] + WURF[1], Math.PI / 2);
    if (o.warte > 0) { o.warte -= dt; if (o.warte <= 0) { var alle = fest.dosen.every(function (D) { return D.liegt; }); if (alle || o.ball <= 0) dosenFertig(alle); } }
  }
  function dosenFallen(dt) { fest.dosen.forEach(function (D) { if (!D.v) return; var p = D.g.position; D.v[1] -= 9 * dt; p.x += D.v[0] * dt; p.y += D.v[1] * dt; p.z += D.v[2] * dt; if (p.x > DOSEN[0] + 0.75) { p.x = DOSEN[0] + 0.75; D.v[0] = 0; } D.g.rotation.x += D.w[0] * dt; D.g.rotation.z += D.w[2] * dt; if (p.y < DR) { p.y = DR; D.v = null; D.g.rotation.set(Math.PI / 2, 0, D.w[0]); KERN.ton(900, 0.05, 'square', 0.03); } }); }
  function dosenFertig(alle) {
    var n = fest.dosen.filter(function (D) { return D.liegt; }).length, x = d(), neu = alle && x.dosenTag !== heute(); dosenEnde(); KERN.klang(alle ? 'perfekt' : 'gut');
    if (neu) { x.dosenTag = heute(); STAND.speichere(); ctx.lohn(6, 'Alle sechs Dosen!'); }
    if (alle) { ST.inDieHand({ form: 'herz', rest: 3 }); ctx.pose('jubel', 1.2); }
    ST.zeigeText('Budenmann Bert', alle ? 'Alle sechs! Dafür gibt es ein Lebkuchenherz.' : n ? n + ' von 6 Dosen. Ziel auf die unterste Reihe, dann purzelt der ganze Turm!' : 'Die Dosen lachen dich aus! Noch ein Versuch?', [['🎯 Noch einmal (1 🪙)', function () { ST.textWeg(); dosenLos(); }], ['Genug geworfen', function () { ST.textWeg(); }]]);
  }
  function dosenEnde() { if (!dosen) return; weg(dosen.ziel); dosen.ziel.material.dispose(); weg(dosen.kugel); dosen = null; ctx.ich.setzePose('steh'); }

  // ============================================================
  //  HALLOWEEN: UM DIE HÄUSER ZIEHEN
  // ============================================================
  var tour = null;
  // Türen aussuchen: rund um den Markt, nicht zu dicht beieinander, davor muss Platz sein
  function tuerenSuchen() {
    var wahl = [], alle = C.plan.haeuser.filter(function (H) { return H.stadt && !H.art; }).map(function (H) {
      var u = H.tuerX || 0, c = Math.cos(H.dreh), s = Math.sin(H.dreh), v = H.t / 2, x = H.x + u * c + v * s, z = H.z - u * s + v * c, q = ALTSTADT.lokal(x, z); return { H: H, x: x, z: z, w: H.dreh, l: q, vor: [x + s * 1.15, z + c * 1.15] };
    }).filter(function (T) { return Math.hypot(T.l[0] + 4, T.l[1] + 14) < 44 && ALTSTADT.freiWeit(T.x + Math.sin(T.w) * 0.8, T.z + Math.cos(T.w) * 0.8, T.w, 6) > 3.6; });
    alle.sort(function (a, b) { return Math.hypot(a.l[0] + 12, a.l[1] + 8) - Math.hypot(b.l[0] + 12, b.l[1] + 8); });
    [9, 6.5, 0].forEach(function (ab) { alle.forEach(function (T) { if (wahl.length < HAUSTUEREN && wahl.indexOf(T) < 0 && wahl.every(function (o) { return Math.hypot(o.x - T.x, o.z - T.z) > ab; })) wahl.push(T); }); });
    return wahl;
  }
  function tuerenSchmuecken() {
    fest.tueren = tuerenSuchen();
    fest.tueren.forEach(function (T, i) {
      T.leute = LEUTE[i % LEUTE.length]; T.y = C.hoehe(T.vor[0], T.vor[1]); T.da = false;
      var g = new THREE.Group(), L = new STUBEN.Sammler(); g.position.set(T.x, T.y, T.z); g.rotation.y = T.w; C.szene.add(g); T.g = g; L.ort(0, 0, 0);
      neuesNetz(function (S) { var tp = T.H.topf || 0, fr = tp > 0 ? -1 : 1; kuerbis(S, L, fr * 1.02, 0, 0.5, 0.3, 0); kuerbis(S, L, tp ? fr * 1.5 : -1.0, 0, tp ? 0.75 : 0.45, 0.2, 0.2); S.K(1.2, 0.03, 0.5, 0x5a2f86, 0, 0.24, 0.35); if (T.leute.art === 'leer') { S.W(0.24, 0.16, 0.2, 0xb98a50, 0.55, 0.62, 0.55, null, 14).W(0.03, 0.03, 0.6, 0x6b4426, 0.55, 0.3, 0.55, null, 6).W(0.16, 0.18, 0.04, 0x6b4426, 0.55, 0.02, 0.55, null, 10); for (var k = 0; k < 10; k++) S.Ku(0.055, [0xd8332c, 0xf5c518, 0x4fc3f7, 0x7ed957][k % 4], 0.55 + Math.cos(k * 2.4) * 0.12, 0.74, 0.55 + Math.sin(k * 2.4) * 0.12); } }, null, g);
      var l = L.fertig(g, leuchten()); l.castShadow = l.receiveShadow = false;
      // die Glocke, die zeigt: Hier kannst du noch klingeln
      var gl = new THREE.Group(); gl.position.set(0, 3.25, 0.75); g.add(gl); T.glocke = gl; neuesNetz(function (S) { S.W(0.07, 0.19, 0.24, 0xffd23f, 0, 0, 0, null, 16).Ku(0.075, 0xffd23f, 0, 0.12, 0).W(0.21, 0.21, 0.03, 0xffb01f, 0, -0.13, 0, null, 16).Ku(0.05, 0xe07a1a, 0, -0.17, 0).R(0.04, 0.012, 0xffb01f, 0, 0.21, 0); }, leuchten(), gl); gl.visible = false;
      // die offene Tür: warmes Licht dahinter und das Türblatt, zur Seite geklappt
      var o = new THREE.Group(); g.add(o); T.offen = o; o.visible = false; neuesNetz(function (S) { S.K(1.04, 2.24, 0.03, 0xffdf9a, 0, 1.42, 0.13).K(0.8, 0.02, 0.02, 0xfff2cc, 0, 2.3, 0.15); }, leuchten(), o); neuesNetz(function (S) { S.K(0.05, 2.24, 1.0, 0x6b3f22, -0.55, 1.42, 0.62).Ku(0.04, 0xd4af37, -0.51, 1.35, 1.0).K(1.04, 0.5, 0.032, 0xc99a62, 0, 0.56, 0.131); }, null, o);
    });
  }
  function kostuemWahl() {
    var x = d(), jetzt = kostuem(x.kostuem) || KOSTUEME[0];
    ctx.karte('<div class="klein">Halloween in Lindenau</div><h2>🎃 Als was gehst du?</h2><div class="details">Lotte und die Ferienkinder haben schon einen Koffer voller Kostüme dabei.</div>', KOSTUEME.map(function (K) { return { text: K.bild + ' ' + K.name, klasse: K === jetzt && x.kostuem ? '' : 'zweit', aktion: function () { ctx.zu(); x.kostuem = K.id; STAND.speichere(); verkleide(ctx.ich, KERN.spieler().outfit, K); ctx.pose('jubel', 1.2); KERN.klang('perfekt'); wannLos(K); } }; }).concat([{ text: 'Doch nicht', aktion: function () { ctx.zu(); } }]));
  }
  function wannLos(K) {
    ST.zeigeText('Lotte', { hexe: 'Hex, hex! Der Hut ist ja großartig.', gespenst: 'Hilfe, ein Gespenst! Ach, du bist das.', kuerbis: 'Du bist der süßeste Kürbis der ganzen Stadt!', katze: 'Miau! Dich möchte man sofort streicheln.', vampir: 'Uh, Graf Zahnlos persönlich!', einhorn: 'Ein echtes Einhorn! Darf ich auf dir reiten?' }[K.id] + ' Gehen wir gleich los oder warten wir, bis es dunkel wird?',
      [[abendbrotFaellt() ? '🌙 Warten, bis es dunkel wird (Abendbrot gibt es dann hier)' : '🌙 Warten, bis es dunkel wird', function () { ST.textWeg(); abendWerden(); tourLos(); }], ['Gleich los!', function () { ST.textWeg(); tourLos(); }]]);
  }
  function uhrStellen(auf) { var s = STAND.daten; if (s.stunde < auf) { s.wach = (s.wach || 0) + auf - s.stunde; WETTER.setze(auf, WETTER.regnet() ? 'wolken' : null); STAND.speichere(); } }
  // Wer bis zum Abend auf dem Fest bleibt, verpasst das Abendbrot zu Hause (18:30 bis kurz vor halb acht). Dann gibt es eben hier etwas.
  function abendbrotFaellt() { var s = STAND.daten, g = s.gegessen; return s.stunde < 19.4 && !(g && g.abend === heute()); }
  function abendWerden() {
    var hier = abendbrotFaellt(); uhrStellen(ABEND);
    if (hier) { setTimeout(function () { if (ctx) ctx.tipp('🥪 Lottes Mama hat euch Brote und Apfelschorle mitgegeben. Abendbrot gibt es heute auf dem Fest!', 6); }, 4200); }
  }
  function abendKnopf() { return '🌙 ' + (abendbrotFaellt() ? 'Bis zum Abend bleiben (Abendbrot gibt es dann hier)' : 'Auf den Abend warten'); }
  // Vor 14 Uhr: mit anpacken, dann steht das Fest
  function aufbauHelfen() { var F = kommtNoch(); if (!F) return; uhrStellen(AB); d().aufbau = heute(); STAND.belohne(AUFBAU_LOHN); STAND.speichere(); schildWeg(); aufbauen(F); lotteStellen(); KERN.klang('perfekt'); ctx.tipp(F.bild + ' Ihr tragt Bretter, hängt Lichterketten auf und schmückt die Buden. Jetzt ist es 14 Uhr: ' + F.name + '! +' + AUFBAU_LOHN + ' 🪙', 6); }
  // das Schild an der Festtafel: „Heute ab 14 Uhr“
  function schildWeg() { if (stadt && stadt.heute) { weg(stadt.heute); stadt.heute = null; } }
  function schildHin(F) { schildWeg(); if (!F) return; var t = schild(F.bild + ' Heute ab ' + AB + ' Uhr: ' + F.name, 0.24); t.position.set(TAFEL[0], hoch(TAFEL[0], TAFEL[1]) - y0 + 2.62, TAFEL[1] + 0.07); stadt.add(t); stadt.heute = t; }
  function tourLos() {
    var L = fest.lotte, KI = kinderHeute(), mein = d().kostuem, rest = KOSTUEME.filter(function (K) { return K.id !== mein; });
    tour = { suess: 0, tueren: 0, spur: [], kinder: [], bei: null, flug: [], neu: true };
    verkleide(L.f, L.mit ? ctx.freundinOutfit || LOTTE_KLEID : LOTTE_KLEID, rest[0]);
    if (!fest.kinder) fest.kinder = KI.map(function (b) { return { b: b, f: figur(b.outfit, true) }; });
    fest.kinder.forEach(function (k, i) { k.f.wurzel.visible = true; verkleide(k.f, k.b.outfit, rest[i + 1]); });
    fest.taenzer.forEach(function (T) { if (TAENZER[T.nr][2]) T.f.wurzel.visible = false; });
    var q = ALTSTADT.lokal(ctx.I.x, ctx.I.z), reihe = (L.mit ? [] : [{ f: L.f, lotte: true }]).concat(fest.kinder.map(function (k) { return { f: k.f, name: k.b.name }; }));
    reihe.forEach(function (k, i) { k.phase = i; k.x = q[0] - 0.9 + i * 0.75; k.z = q[1] + 1.4; k.w = Math.PI; k.ab = 1.35 + i * 0.95; k.seite = i % 2 ? 0.42 : -0.42; k.f.setzeHoehe(0.8, true); tour.kinder.push(k); });
    fest.tueren.forEach(function (T) { T.da = true; T.glocke.visible = true; T.zu = false; });
    LEUTE.forEach(function (L) { if (L.art !== 'leer') bewohner(L).wurzel.visible = false; });       // schon jetzt alle Haare laden, damit niemand mit Glatze aufmacht
    KERN.klang('perfekt'); ctx.tipp('Alle ziehen mit dir um die Häuser. Klingle dort, wo eine goldene Glocke über der Tür schwebt!', 7);
  }
  var LOTTE_KLEID = { jacke: '#c0392b', hose: '#f4f1e8', stiefel: '#2a1c12', haare: '#5a3a1e', helm: '#1c1c1c', frisur: 'zoepfe', art: 'maedchen' };
  // Die Kinder laufen auf deiner Spur hinter dir her. So bleiben sie nie an einer Hausecke hängen
  function spurSchritt(dt, I) {
    var q = ALTSTADT.lokal(I.x, I.z), S = tour.spur, l = S[S.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.25) { S.push(q); if (S.length > 60) S.shift(); }
    tour.kinder.forEach(function (k, nr) {
      var zx, zz, i, weit = 0, stelle = null;
      if (k.zu) { zx = k.zu[0]; zz = k.zu[1]; }
      else {
        var vx = q[0], vz = q[1]; for (i = S.length - 1; i >= 0; i--) { weit += Math.hypot(S[i][0] - vx, S[i][1] - vz); vx = S[i][0]; vz = S[i][1]; if (weit >= k.ab) { stelle = i; break; } }
        if (stelle === null) { zx = k.x; zz = k.z; } else { var n = S[Math.min(S.length - 1, stelle + 1)], rx = n[0] - vx, rz = n[1] - vz, rl = Math.hypot(rx, rz) || 1; zx = vx + rz / rl * k.seite; zz = vz - rx / rl * k.seite; }
      }
      var dx = zx - k.x, dz = zz - k.z, e = Math.hypot(dx, dz), v = 0;
      if (e > 9) { k.x = zx; k.z = zz; } else if (e > (k.zu ? 0.08 : 0.3)) { v = Math.min(5, e * 2.6); k.x += dx / e * Math.min(e, v * dt); k.z += dz / e * Math.min(e, v * dt); k.w += winkel(Math.atan2(dx, dz) - k.w) * Math.min(1, dt * 10); }
      else k.w += winkel((k.blick === undefined ? Math.atan2(q[0] - k.x, q[1] - k.z) : k.blick) - k.w) * Math.min(1, dt * 6);
      // nicht ineinander stehen
      tour.kinder.forEach(function (o, j) { if (j >= nr) return; var ax = k.x - o.x, az = k.z - o.z, a = Math.hypot(ax, az); if (a < 0.55 && a > 0.01) { k.x += ax / a * (0.55 - a) * 0.5; k.z += az / a * (0.55 - a) * 0.5; } });
      k.phase += v * dt * 4.2; k.f.gehe(k.phase, Math.min(1, v / 3.5)); var hoehe = 0;
      if (tour.tanzt > 0) { k.f.setzePose((takt() + nr) % 2 < 1 ? 'tanzA' : 'tanzHoch'); hoehe = sprung((takt() + nr) % 1, 0.1); } else if (k.pose) k.f.setzePose(k.pose); else k.f.setzePose('steh');
      k.f.bewege(dt); hin(k.f, k.x, k.z, k.w, hoch(k.x, k.z) + hoehe);
    });
  }
  function klingeln(T) {
    ctx.tipp('', 0.1);
    var L = T.leute, q = ALTSTADT.lokal(T.x, T.z), w = T.w - stadt.dreh, s = Math.sin(w), c = Math.cos(w), I = ctx.I; tour.bei = { T: T, t: 0, phase: 'warte', kam: null }; T.glocke.visible = false;
    function ort(u, v) { return [q[0] + u * c + v * s, q[1] - u * s + v * c]; }
    var m = ort(0.1, 2.0), i = W(m[0], m[1]); I.x = i[0]; I.z = i[1]; I.kurs = T.w + Math.PI; I.tempo = 0;
    tour.kinder.forEach(function (k, nr) { k.zu = ort([-0.85, 0.95, -1.65, 1.7][nr % 4], [2.1, 2.2, 1.75, 1.85][nr % 4]); k.blick = w + Math.PI; }); if (fest.lotte.mit) { m = ort(-0.85, 2.1); i = W(m[0], m[1]); ctx.B.x = i[0]; ctx.B.z = i[1]; ctx.B.kurs = T.w + Math.PI; }
    var frei = Math.min(5.4, ALTSTADT.freiWeit(T.x + Math.sin(T.w) * 0.5, T.z + Math.cos(T.w) * 0.5, T.w, 7) - 0.1), k1 = ort(1.9, frei), k2 = ort(0.1, 0.9), a = W(k1[0], k1[1]), b = W(k2[0], k2[1]); tour.bei.kam = { pos: new THREE.Vector3(a[0], T.y + (frei < 4.6 ? 2.5 : 2.2), a[1]), blick: new THREE.Vector3(b[0], T.y + 1.05, b[1]), w: Math.atan2(a[0] - b[0], a[1] - b[1]) };
    KERN.ton(1047, 0.5, 'sine', 0.22); KERN.ton(831, 0.7, 'sine', 0.22, 0.32); ctx.ich.setzePose('streicheln');
    if (L.art !== 'leer') { var B = bewohner(L); B.wurzel.visible = false; tour.bei.f = B; }
  }
  // Wer macht auf? Eine Figur für alle Türen, jedes Mal mit anderen Kleidern
  function bewohner(L) {
    var nr = LEUTE.indexOf(L); fest.leute = fest.leute || {}; var art = L.kind ? 'kind' : L.oma || L.frau ? 'frau' : 'mann'; if (!fest.leute[art]) { fest.leute[art] = figur(KLEIDER[art === 'mann' ? 1 : art === 'kind' ? 3 : 0], art === 'kind'); }
    var f = fest.leute[art], o = {}, K = KLEIDER[art === 'mann' ? (nr % 4 === 1 ? 1 : 2) : L.oma ? 0 : 3], k; for (k in K) o[k] = K[k]; o.jacke = ['#7a5a8a', '#5a6a3a', '#3a4a6a', '#888888', '#f4f1ea', '#6a2f3a', '#4fa3c7', '#c98a2b'][nr % 8]; auszieh(f); f.setzeOutfit(o); if (L.art === 'buh') verkleide(f, o, kostuem('gespenst')); f.setzeHoehe(0.8, true); f.gehe(0, 0); f.setzePose('steh', true); return f;
  }
  function tuerSchritt(dt) {
    var b = tour.bei, T = b.T, L = T.leute; b.t += dt; ctx.I.tempo = 0;
    if (b.phase === 'warte' && b.t > 0.55) ctx.ich.setzePose(b.t < 1.0 ? 'streicheln' : 'sackHalten');
    if (b.phase === 'warte' && b.t > 1.7) {
      b.phase = 'rede'; b.t = 0; if (L.art !== 'leer') { T.offen.visible = true; KERN.ton(190, 0.25, 'sawtooth', 0.05); b.f.wurzel.visible = true; b.f.setzePose(L.art === 'buh' ? 'jubel' : 'winken', true); if (L.art === 'buh') { KERN.ton(220, 0.35, 'sawtooth', 0.12); tour.kinder.forEach(function (k) { k.pose = 'jubel'; }); } }
      frage(b);
    }
    if (b.f && b.f.wurzel.visible) { var vor = L.art === 'buh' ? 0.75 : 0.62, spr = L.art === 'buh' && b.phase === 'rede' ? sprung(b.t / 0.4, 0.35) : 0, tz = tour.tanzt > 0 ? sprung(takt() % 1, 0.08) : 0; b.f.wurzel.position.set(T.x + Math.sin(T.w) * vor, T.y + 0.22 + spr + tz, T.z + Math.cos(T.w) * vor); b.f.wurzel.rotation.y = T.w; if (tour.tanzt > 0) b.f.setzePose(takt() % 2 < 1 ? 'tanzA' : 'tanzB'); else if (b.phase === 'rede' && b.t > 1.3 && b.t < 1.5) { b.f.setzePose('steh'); if (L.art === 'buh') tour.kinder.forEach(function (k) { k.pose = null; }); } b.f.bewege(dt); }
    if (tour.tanzt > 0) { tour.tanzt -= dt; ctx.ich.setzePose(takt() % 2 < 1 ? 'tanzB' : 'tanzHoch'); if (tour.tanzt <= 0) ctx.ich.setzePose('sackHalten'); }
    ctx.ich.bewege(dt); ctx.ich.gehe(0, 0); var I = ctx.I; ctx.ich.wurzel.position.set(I.x, C.hoehe(I.x, I.z) + (tour.tanzt > 0 ? sprung(takt() % 1, 0.08) : 0), I.z); ctx.ich.wurzel.rotation.y = I.kurs;
    if (fest.lotte.mit) { var F = ctx.freundin, B = ctx.B; F.setzePose(tour.tanzt > 0 ? 'tanzA' : 'steh'); F.gehe(0, 0); F.bewege(dt); F.wurzel.position.set(B.x, C.hoehe(B.x, B.z), B.z); F.wurzel.rotation.y = B.kurs; }
  }
  function frage(b) {
    var L = b.T.leute, W2 = L.wahl; if (W2) { ST.zeigeText(L.name, L.text, W2.map(function (w) { return [w[0], function () { if (L.art === 'tanz') tour.tanzt = 2.6; gibt(b, w[1], w[2]); }]; })); return; }
    var i = tour.tueren % SPRUECHE.length, liste = [SPRUECHE[i], SPRUECHE[(i + 1) % SPRUECHE.length]]; if (i && i + 1 < SPRUECHE.length) liste[1] = SPRUECHE[0];
    ST.zeigeText(L.name, L.text + ' (Sagt euren Spruch auf!)', liste.map(function (s) { return [s, function () { gibt(b, L.nach, L.n); }]; }));
  }
  // Süßes fliegt in eure Beutel
  function gibt(b, antwort, n) {
    var T = b.T, i; b.phase = 'gibt'; if (b.f) b.f.setzePose('streicheln'); tour.suess += n; tour.tueren++; T.zu = true; T.da = false; var x = d(); x.suess = (x.suess || 0) + n; STAND.speichere();
    for (i = 0; i < n + 3; i++) { var g = new THREE.Group(); neuesNetz((function (f) { return function (S) { S.Ku(0.075, f, 0, 0, 0).W(0.004, 0.055, 0.07, f, 0.095, 0, 0, { rz: Math.PI / 2 }, 6).W(0.055, 0.004, 0.07, f, -0.095, 0, 0, { rz: Math.PI / 2 }, 6); }; })([0xd8332c, 0xf5c518, 0x4fc3f7, 0x7ed957, 0xe84393][i % 5]), null, g); g.visible = false; C.szene.add(g); var wer = i % (tour.kinder.length + 1), k = tour.kinder[wer - 1], z = k ? W(k.x, k.z) : [ctx.I.x, ctx.I.z]; tour.flug.push({ g: g, t: -i * 0.12, von: [T.x + Math.sin(T.w) * 0.8, T.y + 1.2, T.z + Math.cos(T.w) * 0.8], nach: [z[0], T.y + 0.85, z[1]], i: i }); }
    ST.zeigeText(L0(b), antwort, [[tour.tueren >= fest.tueren.length ? '🍬 Danke! Das war die letzte Tür' : '🍬 Danke! Weiter geht’s', function () { ST.textWeg(); tuerZu(); }]]);
  }
  function L0(b) { return b.T.leute.name + ' · 🍬 ' + tour.suess; }
  function tuerZu() {
    var b = tour.bei; if (!b) return; tour.bei = null; tour.tanzt = 0; b.T.offen.visible = false; if (b.f) b.f.wurzel.visible = false; if (b.phase !== 'gibt') b.T.glocke.visible = true;
    tour.kinder.forEach(function (k) { k.zu = null; k.blick = undefined; k.pose = null; }); ctx.ich.setzePose('steh'); tour.spur = []; KERN.ton(150, 0.2, 'triangle', 0.12);
    if (tour.tueren >= fest.tueren.length) tourFertig(); else if (tour.tueren === 3) ctx.tipp((tour.kinder[1] || tour.kinder[0]).name + ': „Mein Beutel ist schon halb voll!“', 4);
  }
  function tourFertig() {
    var n = tour.suess, x = d(), neu = x.tourTag !== heute(); x.tourTag = heute(); if (neu) { PERSONEN.freund('lotte', 5); fest.kinder.forEach(function (k) { if (k.b.id) PERSONEN.freund(k.b.id, 4); }); } STAND.speichere();
    ctx.ich.setzePose('jubel'); tour.kinder.forEach(function (k) { k.pose = 'jubel'; }); KERN.klang('perfekt');
    ST.zeigeText('Lotte', n + ' Süßigkeiten! Wir legen alles auf einen Haufen und teilen gerecht. Das war das beste Halloween aller Zeiten! Tanzen wir jetzt auf dem Markt?', [['🎃 Alles teilen', function () { ST.textWeg(); if (neu) ctx.lohn(10, 'Halloween mit allen Kindern!'); ctx.ich.setzePose('steh'); tour.kinder.forEach(function (k) { k.pose = null; }); tour.neu = false; ctx.tipp('Die Kinder bleiben noch bei dir. Auf dem Markt spielt die Musik!', 5); }]]);
  }
  function flugSchritt(dt) { if (!tour) return; tour.flug = tour.flug.filter(function (F) { F.t += dt / 0.75; if (F.t < 0) return true; F.g.visible = true; var t = Math.min(1, F.t); F.g.position.set(F.von[0] + (F.nach[0] - F.von[0]) * t, F.von[1] + (F.nach[1] - F.von[1]) * t + Math.sin(t * Math.PI) * 1.1, F.von[2] + (F.nach[2] - F.von[2]) * t); F.g.rotation.x += dt * 8; if (t < 1) return true; KERN.ton(900 + F.i * 90, 0.08, 'sine', 0.1); C.szene.remove(F.g); weg(F.g); return false; }); }
  function tourEnde(alles) {
    if (tour) {
      if (tour.bei) { ST.textWeg(); tour.bei.T.offen.visible = false; if (tour.bei.f) tour.bei.f.wurzel.visible = false; } tour.flug.forEach(function (F) { C.szene.remove(F.g); weg(F.g); });
      fest.tueren.forEach(function (T) { T.glocke.visible = false; }); if (fest.kinder) fest.kinder.forEach(function (k) { k.f.wurzel.visible = false; }); tour = null;
      if (fest.lotte && !fest.lotte.mit) { fest.lotte.x = LOTTE_ORT[0]; fest.lotte.z = LOTTE_ORT[1]; hin(fest.lotte.f, LOTTE_ORT[0], LOTTE_ORT[1], 2.6); }
    }
    if (alles) { if (fest) fest.tueren.forEach(function (T) { C.szene.remove(T.g); weg(T.g); }); anzuege.slice().forEach(function (A) { auszieh(A.f); }); }
  }

  // ============================================================
  //  FESTTAFEL UND NASCHBUDE
  // ============================================================
  function tafelLesen() {
    var F = jetzt(), K = kommtNoch(), t = heute(), i, tag, zahl = 0, liste = '';
    for (i = t; i < t + 28 && zahl < 4; i++) { var A = amTag(i); if (A) { zahl++; tag = i - t; liste += '<div>' + A.bild + ' <b>' + A.name + '</b> ' + (tag === 0 ? 'heute, ' + AB + ' bis ' + BIS + ' Uhr' : tag === 1 ? 'morgen' : 'in ' + tag + ' Tagen') + '</div>'; } }
    var k = [];
    if (K) k.push({ text: '🔨 Beim Aufbauen helfen (dann ist es ' + AB + ' Uhr)', aktion: function () { ctx.zu(); aufbauHelfen(); } });
    LISTE.filter(function (A) { return A !== F && A !== K; }).forEach(function (A) { k.push({ text: A.bild + ' ' + A.name + ' feiern', klasse: 'zweit', aktion: function () { ctx.zu(); wuensche(A); } }); });
    if (F && STAND.daten.stunde < ABEND) k.push({ text: abendKnopf(), aktion: function () { ctx.zu(); abendWerden(); ctx.tipp('Die Lichter gehen an!', 4); } }); k.push({ text: 'Weiter', aktion: function () { ctx.zu(); } });
    ctx.karte('<div class="klein">Festtafel am Marktplatz</div><h2>🎪 ' + (F ? 'Heute ist ' + F.name + '!' : K ? 'Heute ab ' + AB + ' Uhr: ' + K.name : 'Feste in Lindenau') + '</h2><div class="details">' + liste + '<div style="margin-top:8px">' + (K ? 'Noch wird aufgebaut. Hilfst du mit, geht es schneller! Oder ' : 'Der Bürgermeister sagt: Wer sich ein Fest wünscht, bekommt es. ') + (K ? 'wünsch dir ein anderes Fest.' : 'Welches feiern wir heute?') + '</div></div>', k);
  }
  function wuensche(F) { schildWeg(); if (tanz) tanzEnde(); d().wunsch = { tag: heute(), id: F.id }; STAND.speichere(); aufbauen(F); lotteStellen(); KERN.klang('perfekt'); ctx.tipp(F.bild + ' Alle packen mit an, und schon ist alles geschmückt: ' + F.name + '!', 5); }
  function naschen() {
    var F = fest.def, k = F.nasch.map(function (N) { return { text: N[0] + ' ' + N[1] + ' · ' + N[3] + ' 🪙', klasse: 'zweit', aktion: function () { if (!STAND.zahle(N[3])) { KERN.meldung('So viele Münzen hast du nicht.', 'knapp'); return; } ctx.zu(); KERN.klang('gut'); ST.inDieHand({ form: N[2], rest: 3 }); ctx.tipp('Lass es dir schmecken!', 3); } }; }); k.push({ text: 'Doch nichts', aktion: function () { ctx.zu(); } });
    ctx.karte('<div class="klein">Naschbude</div><h2>' + F.bild + ' Was duftet da so gut?</h2><div class="grossPunkte">🪙 ' + STAND.daten.muenzen + ' Münzen</div>', k);
  }
  function mitLotteReden() { ST.zeigeText('Lotte ' + PERSONEN.herzText('lotte'), fest.def.lotte, [[fest.def.id === 'halloween' && !tour ? '🎃 Kostüme aussuchen' : '💃 Tanzen!', function () { ST.textWeg(); if (fest.def.id === 'halloween' && !tour) kostuemWahl(); else tanzen(); }], ['Gleich, ich schaue mich um', function () { ST.textWeg(); }]]); }

  // ============================================================
  //  JEDES BILD
  // ============================================================
  function start(c, api) { ctx = c; ST = api; tanz = null; dosen = null; tafelBauen(); var F = jetzt(); if (!F) abbauen(); else if (!fest || fest.def !== F) aufbauen(F); schildHin(kommtNoch()); if (fest) lotteStellen(); }
  function ende() { if (!ctx) return; if (tanz) tanzEnde(); if (dosen) dosenEnde(); tourEnde(false); anzuege.slice().forEach(function (A) { if (A.f === ctx.ich || A.f === (fest && fest.lotte && fest.lotte.f)) auszieh(A.f); }); if (fest && fest.lotte && !fest.lotte.mit) fest.lotte.f.wurzel.visible = false; if (fest) fest.figuren.forEach(function (f) { f.wurzel.visible = false; }); ctx = null; }
  function beende() { if (tanz) { tanzEnde(); return true; } if (dosen) { dosenEnde(); return true; } if (tour && tour.bei) { ST.textWeg(); tuerZu(); return true; } return false; }
  function besetzt() { return !!(tanz || dosen || (tour && tour.bei)); }
  function spiel(dt, ex, ez, st) {
    if (tanz) { if (!tanz.fertig) tanzSchritt(dt); else { ctx.ich.bewege(dt); fest.lotte.f.bewege(dt); } return { aktion: null, zweit: [] }; }
    if (dosen) { dosenSchritt(dt, ex, ez, st); return { aktion: dosen && !dosen.flug && dosen.ball > 0 && dosen.warte <= 0 ? { text: '🎯 Werfen! (noch ' + dosen.ball + ')', tun: wirf } : null, zweit: [{ text: '🛑 Aufhören', tun: dosenEnde }] }; }
    if (tour && tour.bei) tuerSchritt(dt); return { aktion: null, zweit: [] };
  }
  function nah(q, x, z, r) { return Math.hypot(q[0] - x, q[1] - z) < r; }
  function fuss(dt, I) {
    if (!ctx) return null; var q = ALTSTADT.lokal(I.x, I.z), o = { aktion: null, zweit: [] };
    if (ctx.fuehrt()) return null;
    if (tour) for (var i = 0; i < fest.tueren.length; i++) { var T = fest.tueren[i]; if (T.da && Math.hypot(I.x - T.vor[0], I.z - T.vor[1]) < 1.9) { o.aktion = { text: '🔔 Klingeln', tun: (function (t) { return function () { klingeln(t); }; })(T) }; return o; } }
    if (nah(q, TAFEL[0], TAFEL[1] + 0.9, 1.6)) { o.aktion = { text: '🎪 Festtafel lesen', tun: tafelLesen }; return o; }
    if (!fest) return null;
    if (nah(q, DOSEN[0] - 2.6, DOSEN[1], 1.9)) o.aktion = { text: '🎯 Dosenwerfen (1 🪙)', tun: dosenLos };
    else if (nah(q, NASCH[0] - 2, NASCH[1], 1.7)) o.aktion = { text: '😋 Naschbude', tun: naschen };
    else {
      var aufTanz = Math.abs(q[0] - TANZ[0]) < 4 && Math.abs(q[1] - TANZ[1]) < 5, L = fest.lotte, beiLotte = L && !L.mit && !tour && nah(q, L.x, L.z, 2.1);
      if (beiLotte) o.aktion = { text: '💬 Mit Lotte reden', tun: mitLotteReden }; else if (aufTanz) o.aktion = { text: '💃 Mit Lotte tanzen', tun: tanzen };
      if (fest.def.id === 'halloween' && !tour && (beiLotte || aufTanz)) o.zweit.push({ text: '🎃 Verkleiden und klingeln gehen', tun: kostuemWahl });
    }
    if (tour && tour.tueren >= fest.tueren.length && o.aktion) o.zweit.push({ text: '👋 Den Kindern Tschüss sagen', tun: function () { tourEnde(false); anzuege.slice().forEach(function (A) { if (A.f === ctx.ich || A.f === fest.lotte.f) auszieh(A.f); }); ctx.tipp('Bis zum nächsten Halloween!', 4); } });
    return o.aktion || o.zweit.length ? o : null;
  }
  function schritt(dt, zeit, x, z) {
    if (!fest || !ctx) return; uhr = zeit; var q = ALTSTADT.lokal(x, z), weit = Math.hypot(q[0] - BUEHNE[0], q[1] - BUEHNE[1]), da = weit < 130, drin = !!ST.drin(); stadt.visible = weit < 420;
    musikSchritt(dt, drin ? 0.18 : Math.max(0, 1 - Math.max(0, weit - 9) / KLANG_WEIT));
    fest.kapelle.forEach(function (M) { M.f.wurzel.visible = da && imBild(M.f); if (da) ohneSchatten(M.f); }); fest.taenzer.forEach(function (T) { T.f.wurzel.visible = da && !(tour && TAENZER[T.nr][2] === 1) && imBild(T.f); if (da) ohneSchatten(T.f); });
    fest.tueren.forEach(function (T) { T.g.visible = da; });
    if (weit < 25 && !fest.besucht) { fest.besucht = true; TERMINE.erlebt('fest'); }        // man ist da: im Kalender abhaken
    // weit weg oder auf dem Pferd: Das Umherziehen ist vorbei, alle ziehen sich wieder um
    if ((tour || verkleidet(ctx.ich)) && (weit > 110 || !ctx.zuFuss())) { tourEnde(false); anzuege.slice().forEach(function (A) { if (A.f === ctx.ich || A.f === fest.lotte.f) auszieh(A.f); }); }
    if (fest.lotte && !fest.lotte.mit) fest.lotte.f.wurzel.visible = da && !drin; if (!da) return;
    var s = takt();
    fest.kapelle.forEach(function (M) { if (!M.f.wurzel.visible) return;     // die Musiker bewegen sich im Takt
      var G = M.f.gelenke; M.f.setzePose(M.pose); M.f.bewege(dt); var w = Math.sin(s * Math.PI);
      if (M.i === 0) { G.armL.rotation.z += w * 0.1; G.armR.rotation.z -= w * 0.1; } else if (M.i === 1) { G.ellR.rotation.x += Math.sin(s * Math.PI * 2) * 0.28; } else { G.ellR.rotation.x += Math.max(0, w) * -0.4; G.ellL.rotation.x += Math.max(0, -w) * -0.4; }
      G.kopf.rotation.x += Math.sin(s * Math.PI * 2) * 0.05; M.f.wurzel.rotation.y = kurs(Math.sin(s * 0.4 + M.i) * 0.22);
    });
    fest.taenzer.forEach(function (T) {
      if (!T.f.wurzel.visible) return; var b = Math.floor(s + T.nr * 0.5), figurNr = (Math.floor(b / 8) + T.nr) % 3, p = b % 2 ? 'tanzB' : 'tanzA', y = sprung((s + T.nr * 0.5) % 1, 0.05), w = T.w;
      if (figurNr === 1 && b % 4 === 3) p = 'tanzKlatsch'; if (figurNr === 2) { p = b % 4 < 2 ? 'tanzLinks' : 'tanzRechts'; } if (b % 16 > 13) { w += (s + T.nr * 0.5) % 2 * Math.PI; p = 'tanzHoch'; }
      T.f.setzePose(p); T.f.bewege(dt); hin(T.f, T.x, T.z, w, y0 + 0.09 + y);
    });
    dosenFallen(dt); if (flocken) schneeSchritt(dt); flugSchritt(dt);
    if (tour) { spurSchritt(dt, ctx.I); fest.tueren.forEach(function (T, i) { if (T.glocke.visible) { T.glocke.rotation.z = Math.sin(zeit * 5 + i) * 0.22; T.glocke.position.y = 3.25 + Math.sin(zeit * 2 + i) * 0.08; } }); }
    else if (fest.lotte && !fest.lotte.mit && !tanz) {                     // Lotte wippt im Takt und winkt, wenn du kommst
      var L = fest.lotte, e = Math.hypot(q[0] - L.x, q[1] - L.z); if (e < 9 && !L.gewinkt) { L.gewinkt = true; L.winkt = 2.2; } if (L.winkt > 0) L.winkt -= dt;
      L.f.setzePose(L.winkt > 0 ? 'winken' : e < 3 ? 'steh' : s % 2 < 1 ? 'tanzA' : 'tanzB'); L.w += winkel((e < 9 ? Math.atan2(q[0] - L.x, q[1] - L.z) : 2.6) - L.w) * Math.min(1, dt * 4); L.f.gehe(0, 0); L.f.bewege(dt); hin(L.f, L.x, L.z, L.w, hoch(L.x, L.z) + (Math.abs(L.x - TANZ[0]) < 3.4 && Math.abs(L.z - TANZ[1]) < 4.4 ? 0.09 : 0));
    }
  }
  var kam = { pos: new THREE.Vector3(), blick: new THREE.Vector3(), w: 0 };
  function kamera() {
    if (!ctx) return null; if (tour && tour.bei) return tour.bei.kam; if (!tanz && !dosen) return null; var hk = window.innerHeight > window.innerWidth ? 1.45 : 1, a, b;
    if (tanz) { a = W(TANZ[0] + 1.3, TANZ[1] + 1.2 + 4.3 * hk); b = W(TANZ[0], TANZ[1] + 0.9); kam.pos.set(a[0], y0 + 2.15, a[1]); kam.blick.set(b[0], y0 + 0.72, b[1]); }
    else { a = W(WURF[0] - 2.0 * hk, DOSEN[1] + 0.75); b = W(DOSEN[0], DOSEN[1] + 0.05); kam.pos.set(a[0], y0 + 2.0, a[1]); kam.blick.set(b[0], y0 + 1.3, b[1]); }
    kam.w = Math.atan2(a[0] - b[0], a[1] - b[1]); return kam;
  }
  function hud() {
    if (!ctx || !fest) return null; if (tour) return REITEN.kachel('Süßes', '🍬 ' + tour.suess) + REITEN.kachel('Geklingelt', '🔔 ' + tour.tueren + ' / ' + fest.tueren.length);
    if (tanz) return REITEN.kachel('Tanz', '⭐ ' + tanz.punkte); if (dosen) return REITEN.kachel('Dosen', '🥫 ' + fest.dosen.filter(function (D) { return D.liegt; }).length + ' / 6') + REITEN.kachel('Bälle', '🔴 ' + dosen.ball); return null;
  }
  function grenze(r, rad) {
    if (!stadt || !C) return; var q = ALTSTADT.lokal(r.x, r.z); if (q[0] < -25 || q[0] > 0 || q[1] < -36 || q[1] > 0) return; var neu = false, R = Math.max(0.3, rad || 0.3);
    (fest ? fest.hart : []).concat([[TAFEL[0] - 0.95, TAFEL[1] - 0.12, TAFEL[0] + 0.95, TAFEL[1] + 0.12]]).forEach(function (k) {
      if (q[0] < k[0] - R || q[0] > k[2] + R || q[1] < k[1] - R || q[1] > k[3] + R) return; var a = q[0] - k[0] + R, b = k[2] + R - q[0], c = q[1] - k[1] + R, e = k[3] + R - q[1], m = Math.min(a, b, c, e); neu = true;
      if (m === a) q[0] = k[0] - R; else if (m === b) q[0] = k[2] + R; else if (m === c) q[1] = k[1] - R; else q[1] = k[3] + R;
    });
    if (neu) { var p = W(q[0], q[1]); r.x = p[0]; r.z = p[1]; }
  }
  // Solange auf dem Markt gespielt wird, schweigt die andere Musik
  function eigeneMusik() { if (!fest || !ctx) return false; var q = ALTSTADT.lokal(ctx.I.x, ctx.I.z); return Math.hypot(q[0] - BUEHNE[0], q[1] - BUEHNE[1]) < KLANG_WEIT; }

  return { baue: baue, start: start, ende: ende, beende: beende, besetzt: besetzt, spiel: spiel, fuss: fuss, schritt: schritt, kamera: kamera, hud: hud, grenze: grenze, laeuft: laeuft, jetzt: jetzt, takt: takt, termin: termin, eigeneMusik: eigeneMusik, LISTE: LISTE, amTag: amTag,
    boden: function (x, z) { if (!fest) return 0; var q = ALTSTADT.lokal(x, z); return Math.abs(q[0] - TANZ[0]) < 3.5 && Math.abs(q[1] - TANZ[1]) < 4.5 ? 0.09 : 0; },
    test: { wuensche: wuensche, def: def, jetzt: jetzt, kommtNoch: kommtNoch, aufbauHelfen: aufbauHelfen, abendWerden: abendWerden, abendKnopf: abendKnopf, tafelLesen: tafelLesen, kinderHeute: kinderHeute, tanzen: tanzen, dosenLos: dosenLos, wirf: wirf, tippe: function (i) { tippe(SCHRITTE[i]); }, klingeln: klingeln, tourLos: tourLos, verkleide: verkleide, KOSTUEME: KOSTUEME, stand: function () { return { fest: fest, tour: tour, tanz: tanz, dosen: dosen, takt: takt() }; }, SCHRITTE: SCHRITTE, abend: abendWerden } };
})();
