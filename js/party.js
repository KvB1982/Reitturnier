// ============================================================
//  PARTY  -  Übernachtungsparty bei Lotte
//
//  Ab 19:24 Uhr (nach dem Abendbrot) kann man oben in Lottes Zimmer
//  übernachten. Der Abend hat fünf Teile:
//    1. matratze     die Matratze neben Lottes Bett schieben, Kissen, Decke, Kuscheltier
//    2. schlafanzug  einen Schlafanzug aussuchen (Liste ANZUEGE)
//    3. zaehne       zusammen im Bad Zähne putzen, oben, unten und hinten
//    4. geschichte   Licht aus, Taschenlampe an: eine Gruselgeschichte aussuchen und
//                    zweimal entscheiden, wie sie weitergeht. Dazu Schattentiere und Kichern.
//    5. schluss      Mama ruft „Jetzt aber schlafen!“, dann ist Nacht.
//  Am nächsten Morgen wacht man bei Lotte auf, und es gibt Pfannkuchen (js/tisch.js).
//
//  Eine neue Geschichte ist ein Eintrag in GESCHICHTEN, ein neues Schattenbild
//  ein Eintrag in BILDER. Kein neuer Code.
//  Die Sätze gibt es nur als Text, noch ohne Aufnahme.
// ============================================================
var PARTY = (function () {
  'use strict';
  var d = STAND.daten, C = null, A = null;       // A = die Party, die gerade läuft

  // ---------- Zum Einstellen ----------
  var AB = 19.4, BIS = 23.4;                     // von wann bis wann man anfangen kann (Spielstunden)
  var MATRATZE_AB = [47.7, -19.9], MATRATZE = [49.05, -24.35];       // wo die Matratze liegt und wohin sie soll
  var PUTZEN = 14;                               // so viel muss man je Runde putzen (ein Tipp auf „Putzen“ = 2)
  var GEDULD = 4;                                // so oft hört Mama euch kichern und flüstern, bis sie kommt (eine Geschichte zählt 2)
  var LOHN = 4;                                  // Münzen am nächsten Morgen
  var TUCH = [48.2, 1.7, -25.5, 1.74, 1.3];     // das Bettlaken an der Wand: Mitte x, y, z, Breite, Höhe
  var LAMPE_ORT = [48.15, 0.36, -23.75];         // hier liegt die Taschenlampe

  // farbe = Stoff, muster = was darauf gemalt ist (zeichneStoff)
  var ANZUEGE = [
    { bild: '⭐', name: 'Sterne', farbe: '#3a4a94', socken: '#c9d3f2' },
    { bild: '💗', name: 'Herzen', farbe: '#f6b3cd', socken: '#ffe3ee' },
    { bild: '🦓', name: 'Streifen', farbe: '#5fae9a', socken: '#dff2ea' },
    { bild: '🌈', name: 'Regenbogen', farbe: '#8e6fc0', socken: '#e6dbf7' }
  ];
  var KUSCHEL = [['teddy', '🧸', 'Teddy'], ['pony', '🐴', 'Pony'], ['hase', '🐰', 'Hase']];

  // ---------- Die Geschichten ----------
  // Jede hat einen Anfang und ist ein kleiner Baum: t = Text, b = Schattenbild, w = [[was du sagst, wie es weitergeht], …].
  // Ohne w ist die Geschichte zu Ende.
  var GESCHICHTEN = [
    { titel: 'Das Gespensterpferd', bild: '👻', los: {
      b: 'stallNacht', t: 'Es war eine stockfinstere Nacht. Alle Pferde schliefen. Nur im Stall ging ganz langsam die Tür auf: Knaaarz! Und da stand etwas Großes, Weißes …',
      w: [['Es war ein Pferd aus Nebel!', {
        b: 'nebelpferd', t: 'Man konnte durch das Pferd hindurchsehen! Es nickte mit dem Kopf und flüsterte: „Ich suche seit hundert Jahren mein goldenes Hufeisen.“',
        w: [['Wir helfen ihm suchen', { b: 'hufeisen', t: 'Sie suchten im Heu, im Brunnen und unter dem Misthaufen. Gefunden hat es Krümel: Er hatte es als Kopfkissen benutzt! Das Nebelpferd wieherte vor Glück, und seitdem passt es jede Nacht auf den Hof auf.' }],
          ['Wir reiten auf ihm!', { b: 'flug', t: 'Es fühlte sich an wie eine kalte Wolke. Hui, ging es über das Stalldach und einmal um den Mond! Am Morgen hatten sie Sternenstaub in den Haaren, und keiner hat ihnen geglaubt. Nur wir beide wissen es.' }]] }],
      ['Es hatte ein Bettlaken auf!', {
        b: 'laken', t: '„Huuuh!“, machte es. Aber unter dem Laken guckten vier Hufe heraus. Und das Gespenst roch ganz stark nach Möhre.',
        w: [['Am Laken ziehen', { b: 'kruemel', t: 'Ratsch! Darunter stand Krümel und kaute. Er hatte die ganze Wäscheleine von Mama gemopst: drei Laken, zwei Socken und Papas Unterhose. Die trug er auf dem Ohr.' }],
          ['Selbst „Huuuh!“ rufen', { b: 'huh', t: 'Da erschrak das Gespenst so sehr, dass es rückwärts in die Regentonne plumpste. Platsch! Seitdem spukt es nur noch tagsüber. Da ist es nicht so gruselig.' }]] }]] } },
    { titel: 'Das Geheimnis vom Heuboden', bild: '🗝️', los: {
      b: 'leiter', t: 'Jede Nacht um zwölf raschelte es auf dem Heuboden. Erst leise, dann lauter: Risch, rasch! Die Kinder nahmen eine Laterne und kletterten die Leiter hinauf …',
      w: [['Da stand eine alte Truhe', {
        b: 'truhe', t: 'Der Deckel wackelte! Auf dem Schloss stand: „Nur für Freunde.“ Und der Schlüssel hing an einem winzigen Haken, genau so hoch wie eine Maus.',
        w: [['Die Truhe aufschließen', { b: 'schatz', t: 'Darin lag die Schatzkarte von Oma Rosa, als sie so alt war wie wir. Das Kreuz war beim Apfelbaum. Und dort lagen, gut verpackt, die schönsten Turnierschleifen der Welt.' }],
          ['Erst höflich anklopfen', { b: 'maeuse', t: '„Herein!“, piepste es. In der Truhe feierten zwölf Mäuse Geburtstag, mit Käsetorte und Musik. Die Kinder durften mittanzen. Aber nur auf Zehenspitzen!' }]] }],
      ['Zwei Augen leuchteten!', {
        b: 'augen', t: 'Groß, rund und gelb. Sie blinzelten nicht. „Wer hat hier das Licht angemacht?“, fragte eine müde Stimme. „Ich habe gerade so schön geschlafen!“',
        w: [['„Entschuldigung, Eule!“', { b: 'eule', t: 'Die Eule war gar nicht böse. Sie zeigte ihnen ihre drei Küken, rund und flauschig wie Staubflusen. Das kleinste durfte Lotte taufen. Es heißt jetzt Fluse.' }],
          ['Schnell ins Heu springen', { b: 'heu', t: 'Alle hüpften ins Heu. Und wo sie landeten, saß schon jemand: Minka mit fünf Kätzchen! Die hatten so geraschelt. Am Ende schliefen alle zusammen ein und schnurrten.' }]] }]] } },
    { titel: 'Das Mondpony', bild: '🌙', los: {
      b: 'mondpony', t: 'Auf dem Mond wohnt ein Pony. Es ist silbern und ein kleines bisschen einsam. Eines Nachts schaute es herunter und sah zwei Kinder am Fenster winken …',
      w: [['Es rutschte zu uns herunter', {
        b: 'mondstrahl', t: 'Auf einem Mondstrahl, wie auf einer Rutsche! Es landete mitten im Blumenbeet. „Psst“, sagte es. „Habt ihr Möhren? Auf dem Mond gibt es nur Käse.“',
        w: [['Wir holen Möhren', { b: 'moehren', t: 'Es fraß elf Stück und bekam Schluckauf. Bei jedem Hicks flog ein Stern aus seiner Mähne. Deshalb gibt es manchmal Sternschnuppen: Dann hat das Mondpony wieder Möhren genascht.' }],
          ['Es darf auf die Koppel', { b: 'koppelNacht', t: 'Die anderen Pferde staunten. Dann spielten sie Fangen, bis die Sonne kam. Und weil es so schön war, kommt das Mondpony bei jedem Vollmond wieder. Schau morgen nach: Im Gras sind silberne Hufspuren!' }]] }],
      ['Wir bauten eine Rakete!', {
        b: 'rakete', t: 'Aus einer Futtertonne, zwei Besen und ganz viel Klebeband. Drei, zwei, eins … Wuuusch! Die Hühner guckten ihnen mit offenem Schnabel nach.',
        w: [['Auf dem Mond landen', { b: 'mondritt', t: 'Dort springt man bei jedem Schritt so hoch wie ein Haus. Auf dem Mondpony schafften sie das höchste Hindernis der Welt: einen ganzen Mondberg! Den Pokal haben sie leider oben vergessen.' }],
          ['Einmal um die Sterne', { b: 'sternritt', t: 'Sie sammelten eine Hosentasche voll Sterne. Einen haben sie dem Mondpony geschenkt, einen den Pferden. Und der letzte hängt hier im Zimmer, an der Lichterkette. Ich verrate aber nicht, welcher es ist.' }]] }]] } }
  ];
  var TIERE = [['hase', '🐇', 'Hase'], ['hund', '🐕', 'Hund'], ['vogel', '🕊️', 'Vogel'], ['schnecke', '🐌', 'Schnecke']];

  // ---------- Die Schattenbilder ----------
  // Alles wird bunt gemalt (mit den Malhelfern aus js/bilderbuch.js) und dann dunkel gefärbt. hell = kommt als Licht oben drauf.
  var M = BILDERBUCH.malen, K0 = { jacke: '#000', hose: '#000', stiefel: '#000', haare: '#000', frisur: 'zoepfe' }, K1 = { jacke: '#000', hose: '#000', stiefel: '#000', haare: '#000', frisur: 'zopf' }, F0 = { fell: '#000', maehne: '#000' };
  function pf(o) { var r = { fell: '#000', maehne: '#000' }; for (var k in o) r[k] = o[k]; return r; }
  function boden(g, y) { M.weich(g, [[-60, 380], [-40, y + 6], [90, y - 6], [240, y + 4], [380, y - 5], [540, y + 6], [540, 380]], '#000', 0); }
  function mondH(g, x, y, r) { M.kreis(g, x, y, r, '#fffbe0', 0); }
  function sterne(g, n) { for (var k = 0; k < n; k++) M.stern(g, (k * 137 + 40) % 460 + 10, (k * 61 + 20) % 130 + 14, 5 + k % 3 * 2, '#fffbe0'); }
  function auge(g, x, y, r) { M.kreis(g, x, y, r, '#fffbe0', 0); }
  function maus(g, x, y, s) { M.oval(g, x, y - 9 * s, 14 * s, 9 * s, 0, '#000', 0); M.kreis(g, x + 12 * s, y - 15 * s, 7 * s, '#000', 0); M.kreis(g, x + 8 * s, y - 23 * s, 5 * s, '#000', 0); M.kreis(g, x + 17 * s, y - 22 * s, 5 * s, '#000', 0); M.linie(g, [x - 12 * s, y - 6 * s, x - 30 * s, y + 2 * s, x - 32 * s, y - 16 * s], '#000', 3 * s); }
  function eule(g, x, y, s) { M.oval(g, x, y - 34 * s, 26 * s, 34 * s, 0, '#000', 0); M.vieleck(g, [[x - 24 * s, y - 52 * s], [x - 20 * s, y - 82 * s], [x - 4 * s, y - 64 * s]], '#000', 0); M.vieleck(g, [[x + 24 * s, y - 52 * s], [x + 20 * s, y - 82 * s], [x + 4 * s, y - 64 * s]], '#000', 0); }
  function eulenAugen(g, x, y, s) { [-1, 1].forEach(function (v) { M.kreis(g, x + v * 10 * s, y - 52 * s, 7.5 * s, '#fffbe0', 0); M.kreis(g, x + v * 10 * s, y - 52 * s, 3 * s, '#3a2412', 0); }); }
  function rakete(g, x, y, s, w) { g.save(); g.translate(x, y); g.rotate(w || 0); g.scale(s, s); M.weich(g, [[-26, 40], [-28, -30], [0, -92], [28, -30], [26, 40]], '#000', 0); M.vieleck(g, [[-24, 10], [-54, 54], [-20, 42]], '#000', 0); M.vieleck(g, [[24, 10], [54, 54], [20, 42]], '#000', 0); g.restore(); }
  function hufeisen(g, x, y, r, f) { g.beginPath(); g.arc(x, y, r, Math.PI * 0.72, Math.PI * 2.28); g.lineWidth = r * 0.42; g.strokeStyle = f; g.lineCap = 'round'; g.stroke(); }
  function gespenstTuch(g, x, y, s) { M.weich(g, [[x - 74 * s, y - 18 * s], [x - 70 * s, y - 104 * s], [x - 10 * s, y - 116 * s], [x + 36 * s, y - 126 * s], [x + 66 * s, y - 186 * s], [x + 106 * s, y - 176 * s], [x + 124 * s, y - 116 * s], [x + 92 * s, y - 70 * s], [x + 84 * s, y - 20 * s], [x + 52 * s, y - 34 * s], [x + 20 * s, y - 16 * s], [x - 14 * s, y - 34 * s], [x - 44 * s, y - 16 * s]], '#000', 0); }
  var BILDER = {
    stallNacht: [function (g) { boden(g, 268); M.stall(g, 60, 272, 1.5); M.baum(g, 420, 272, 1.2); }, function (g) { mondH(g, 392, 74, 30); auge(g, 150, 246, 5); auge(g, 170, 246, 5); }],
    nebelpferd: [function (g) { boden(g, 276); M.pferd(g, 200, 278, 1.5, pf()); M.kind(g, 400, 282, 1.05, K0, 'steh'); [90, 170, 260, 330].forEach(function (x, k) { M.wolke(g, x, 266 + k % 2 * 8, 0.8, '#000'); }); }, function (g) { auge(g, 328, 48, 5); mondH(g, 60, 60, 24); }],
    hufeisen: [function (g) { boden(g, 280); M.pferd(g, 130, 282, 1.1, pf({ art: 'grast' })); M.kind(g, 340, 284, 1.15, K0, 'jubel'); M.kind(g, 415, 284, 1.15, K1, 'jubel'); }, function (g) { hufeisen(g, 285, 110, 42, '#fffbe0'); }],
    flug: [function (g) { M.wolke(g, 90, 230, 1.6, '#000'); M.wolke(g, 380, 262, 1.8, '#000'); M.pferd(g, 236, 226, 1.25, pf({ art: 'sprung' })); M.kind(g, 226, 140, 0.95, K0, 'reitet'); }, function (g) { mondH(g, 400, 70, 40); sterne(g, 9); }],
    laken: [function (g) { boden(g, 276); M.pferd(g, 210, 280, 1.35, pf()); gespenstTuch(g, 210, 274, 1.35); }, function (g) { auge(g, 320, 58, 9); auge(g, 350, 62, 9); mondH(g, 70, 66, 26); }],
    kruemel: [function (g) { boden(g, 276); M.pferd(g, 190, 280, 1.35, pf()); M.vieleck(g, [[262, 40], [326, 30], [334, 62], [312, 58], [300, 82], [286, 58], [266, 66]], '#000', 0); M.linie(g, [20, 60, 120, 96, 200, 66], '#000', 3); M.eck(g, 60, 74, 54, 60, 2, '#000'); M.kind(g, 408, 282, 1.1, K0, 'jubel'); }, function (g) { auge(g, 304, 74, 4); }],
    huh: [function (g) { boden(g, 280); M.eck(g, 236, 190, 116, 96, 8, '#000'); M.linie(g, [258, 196, 236, 130], '#000', 15); M.linie(g, [282, 196, 276, 118], '#000', 15); M.linie(g, [312, 196, 322, 122], '#000', 15); M.linie(g, [334, 196, 362, 136], '#000', 15); M.kind(g, 90, 284, 1.25, K0, 'jubel'); M.kind(g, 166, 284, 1.25, K1, 'jubel'); }, function (g) { [[220, 170], [372, 176], [210, 210], [384, 214], [296, 96]].forEach(function (p) { M.oval(g, p[0], p[1], 5, 9, 0, '#fffbe0', 0); }); }],
    leiter: [function (g) { M.eck(g, 0, 70, 480, 16, 0, '#000'); M.linie(g, [190, 310, 250, 20], '#000', 8); M.linie(g, [250, 310, 310, 20], '#000', 8); for (var k = 0; k < 7; k++) M.linie(g, [196 + k * 8, 282 - k * 40, 256 + k * 8, 282 - k * 40], '#000', 6); boden(g, 292); M.kind(g, 252, 250, 1.1, K0, 'jubel'); M.kind(g, 110, 296, 1.1, K1, 'steh'); }, function (g) { M.kreis(g, 142, 236, 11, '#fffbe0', 0); }],
    truhe: [function (g) { boden(g, 276); M.eck(g, 140, 180, 190, 100, 8, '#000'); M.weich(g, [[134, 176], [140, 128], [235, 108], [330, 128], [336, 176]], '#000', 0); maus(g, 400, 280, 1.5); M.kind(g, 66, 284, 1.1, K0, 'arbeitet'); }, function (g) { M.eck(g, 144, 176, 182, 6, 0, '#fffbe0', 0); M.kreis(g, 235, 206, 11, '#fffbe0', 0); M.eck(g, 231, 208, 8, 24, 0, '#fffbe0', 0); }],
    schatz: [function (g) { boden(g, 272); M.baum(g, 340, 276, 2); M.kind(g, 110, 282, 1.2, K0, 'jubel'); M.kind(g, 190, 282, 1.2, K1, 'jubel'); M.eck(g, 226, 244, 60, 36, 4, '#000'); }, function (g) { [0, 1, 2].forEach(function (k) { M.kreis(g, 236 + k * 20, 222 - k % 2 * 14, 9, '#fffbe0', 0); }); M.stern(g, 60, 60, 18, '#fffbe0'); }],
    maeuse: [function (g) { boden(g, 268); [70, 150, 330, 410].forEach(function (x, k) { maus(g, x, 272 - k % 2 * 26, 1.7); }); M.eck(g, 196, 200, 90, 34, 4, '#000'); M.eck(g, 212, 168, 58, 34, 4, '#000'); [226, 241, 256].forEach(function (x) { M.eck(g, x - 2, 144, 5, 26, 0, '#000'); }); M.eck(g, 184, 234, 114, 8, 2, '#000'); M.eck(g, 234, 240, 14, 34, 0, '#000'); }, function (g) { [226, 241, 256].forEach(function (x) { M.oval(g, x + 0.5, 136, 4, 8, 0, '#fffbe0', 0); }); }],
    augen: [function (g) { M.eck(g, 0, 0, 480, 44, 0, '#000'); M.vieleck(g, [[0, 330], [0, 200], [120, 150], [240, 110], [360, 150], [480, 210], [480, 330]], '#000', 0); }, function (g) { M.kreis(g, 200, 196, 24, '#fffbe0', 0); M.kreis(g, 280, 196, 24, '#fffbe0', 0); M.kreis(g, 200, 196, 9, '#3a2412', 0); M.kreis(g, 280, 196, 9, '#3a2412', 0); }],
    eule: [function (g) { M.linie(g, [20, 262, 240, 240, 460, 262], '#000', 18); eule(g, 150, 250, 2.1); eule(g, 270, 248, 0.95); eule(g, 330, 250, 0.95); eule(g, 385, 252, 0.7); }, function (g) { eulenAugen(g, 150, 250, 2.1); eulenAugen(g, 270, 248, 0.95); eulenAugen(g, 330, 250, 0.95); eulenAugen(g, 385, 252, 0.7); mondH(g, 400, 66, 26); }],
    heu: [function (g) { M.weich(g, [[-40, 340], [-20, 240], [110, 212], [240, 204], [370, 214], [500, 244], [520, 340]], '#000', 0); M.katze(g, 240, 216, 1.5, '#000'); [90, 150, 330, 385, 430].forEach(function (x, k) { M.katze(g, x, 226 + k % 2 * 6, 0.7, '#000'); }); }, function (g) { M.kreis(g, 228, 134, 4, '#fffbe0', 0); M.kreis(g, 252, 134, 4, '#fffbe0', 0); }],
    mondpony: [function (g) { M.pferd(g, 236, 190, 0.95, pf()); }, null, function (g) { g.beginPath(); g.arc(240, 330, 150, 0, 7); g.fillStyle = '#fffbe0'; g.fill(); sterne(g, 8); }],
    mondstrahl: [function (g) { boden(g, 282); M.pferd(g, 226, 210, 0.95, pf({ art: 'sprung' })); M.kind(g, 400, 286, 1.05, K0, 'jubel'); }, function (g) { mondH(g, 66, 54, 38); }, function (g) { M.vieleck(g, [[60, 40], [96, 60], [360, 290], [250, 300]], 'rgba(255,255,240,0.75)', 0); }],
    moehren: [function (g) { boden(g, 280); M.pferd(g, 160, 284, 1.35, pf()); M.kind(g, 370, 286, 1.2, K0, 'arbeitet'); [300, 330, 352].forEach(function (x, k) { M.vieleck(g, [[x, 284 - k * 4], [x + 34, 262], [x + 40, 274]], '#000', 0); }); }, function (g) { [[300, 40], [350, 70], [390, 30], [330, 110], [420, 90]].forEach(function (p, k) { M.stern(g, p[0], p[1], 9 + k * 2, '#fffbe0'); }); auge(g, 274, 78, 4); }],
    koppelNacht: [function (g) { boden(g, 268); M.pferd(g, 120, 272, 0.9, pf({ art: 'galopp' })); M.pferd(g, 280, 274, 0.9, pf({ art: 'galopp' })); M.pferd(g, 410, 272, 0.75, pf({ art: 'steh' })); M.zaun(g, 300, 10, 470); }, function (g) { mondH(g, 240, 76, 48); sterne(g, 7); }],
    rakete: [function (g) { boden(g, 288); rakete(g, 240, 170, 1.35); M.kind(g, 90, 290, 1.1, K0, 'jubel'); M.kind(g, 400, 290, 1.1, K1, 'jubel'); }, function (g) { M.kreis(g, 240, 128, 14, '#fffbe0', 0); [-14, 0, 14].forEach(function (v) { M.oval(g, 240 + v, 250 - Math.abs(v), 7, 22, 0, '#fffbe0', 0); }); sterne(g, 5); }],
    mondritt: [function (g) { M.weich(g, [[-40, 340], [-20, 270], [120, 280], [200, 262], [246, 170], [290, 262], [380, 282], [500, 270], [520, 340]], '#000', 0); M.pferd(g, 240, 150, 1.0, pf({ art: 'sprung' })); M.kind(g, 232, 84, 0.78, K0, 'reitet'); }, function (g) { sterne(g, 10); }],
    sternritt: [function (g) { rakete(g, 210, 180, 1.2, 0.9); }, function (g) { sterne(g, 14); [[330, 210, 20], [380, 170, 14], [90, 230, 16]].forEach(function (p) { M.stern(g, p[0], p[1], p[2], '#fffbe0'); }); M.kreis(g, 236, 160, 12, '#fffbe0', 0); }],
    // Schattentiere aus zwei Händen (w wackelt hin und her)
    hase: [function (g, w) { M.oval(g, 230, 210, 74, 56, 0.1, '#000', 0); M.oval(g, 190, 100 + w * 4, 17, 70, -0.2 + w * 0.12, '#000', 0); M.oval(g, 250, 100 - w * 4, 17, 70, 0.25 - w * 0.12, '#000', 0); M.eck(g, 250, 230, 74, 110, 30, '#000'); }, function (g) { auge(g, 196, 198, 8); }],
    hund: [function (g, w) { M.oval(g, 250, 180, 80, 50, 0, '#000', 0); M.oval(g, 140, 176 - w * 4, 74, 22, 0.06, '#000', 0); M.oval(g, 150, 214 + w * 9, 58, 15, 0.12 + w * 0.12, '#000', 0); M.vieleck(g, [[280, 150], [310, 72], [336, 160]], '#000', 0); M.eck(g, 274, 180, 80, 160, 30, '#000'); }, function (g) { auge(g, 232, 164, 8); }],
    vogel: [function (g, w) { M.oval(g, 240, 190, 26, 46, 0, '#000', 0); M.kreis(g, 240, 132, 19, '#000', 0); [-1, 1].forEach(function (v) { M.weich(g, [[240, 170], [240 + v * 70, 120 - w * 30], [240 + v * 170, 130 - w * 58], [240 + v * 150, 170 - w * 40], [240 + v * 90, 200 - w * 12], [240, 214]], '#000', 0); }); M.eck(g, 214, 220, 52, 120, 20, '#000'); }, null],
    schnecke: [function (g, w) { M.kreis(g, 280, 170, 66, '#000', 0); M.oval(g, 230, 232, 120, 20, 0, '#000', 0); M.linie(g, [128, 226, 112 + w * 5, 160], '#000', 9); M.linie(g, [146, 226, 146 + w * 5, 154], '#000', 9); M.kreis(g, 112 + w * 5, 156, 9, '#000', 0); M.kreis(g, 146 + w * 5, 150, 9, '#000', 0); M.eck(g, 270, 230, 70, 110, 24, '#000'); }, function (g) { g.beginPath(); for (var k = 0; k < 60; k++) { var r = 6 + k * 0.75, a = k * 0.25; g.lineTo(280 + Math.cos(a) * r, 170 + Math.sin(a) * r); } g.strokeStyle = '#fffbe0'; g.lineWidth = 4; g.stroke(); }]
  };
  // Ein Schattenbild auf das Bettlaken malen: warmer Lichtkreis, dann der Schatten, dann die hellen Stellen
  var hilf = null;
  function maleSchatten(id, w, zittern) {
    var L = A.leinwand, g = L.getContext('2d'), B = L.width, H = L.height, bild = id && BILDER[id];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, B, H);
    var v = g.createRadialGradient(B / 2, H / 2, 20, B / 2, H / 2, B * 0.5); v.addColorStop(0, '#fff4cf'); v.addColorStop(0.72, '#f7d48c'); v.addColorStop(0.9, '#b98546'); v.addColorStop(1, 'rgba(90,60,40,0)');
    g.fillStyle = v; g.fillRect(0, 0, B, H);
    if (!bild) return;
    if (!hilf) { hilf = document.createElement('canvas'); hilf.width = B; hilf.height = H; }
    var h = hilf.getContext('2d'), s = B / 480 * 0.86, z = zittern || 0;
    function lege(c) { c.setTransform(s, 0, 0, s, B * 0.07 + z, H * 0.09); }
    if (bild[2]) { lege(g); bild[2](g, w); }
    h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, B, H); lege(h); bild[0](h, w || 0);
    h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#3a2412'; h.fillRect(0, 0, B, H);
    // der Schatten bleibt im Lichtkreis der Taschenlampe
    var u = h.createRadialGradient(B / 2, H / 2, B * 0.4, B / 2, H / 2, B * 0.49); u.addColorStop(0, '#000'); u.addColorStop(1, 'rgba(0,0,0,0)'); h.globalCompositeOperation = 'destination-in'; h.fillStyle = u; h.fillRect(0, 0, B, H); h.globalCompositeOperation = 'source-over';
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.92; g.drawImage(hilf, 0, 0); g.globalAlpha = 1;
    if (bild[1]) { lege(g); bild[1](g, w || 0); }
  }

  // ---------- Werkzeug ----------
  var v3 = new THREE.Vector3(), strahl = new THREE.Raycaster(), punkt = new THREE.Vector2(), ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function gruppe(bau) { var S = new STUBEN.Sammler(), g = new THREE.Group(); S.ort(0, 0, 0); bau(S); S.fertig(g, A.mat); return g; }
  function dazu(g, x, y, z) { g.position.set(x, y, z); A.g.add(g); return g; }
  function fliege(o, x, y, z, dauer, fertig, bogen) { A.flug.push({ o: o, von: o.position.clone(), nach: new THREE.Vector3(x, y, z), t: 0, dauer: dauer, fertig: fertig, bogen: bogen === undefined ? 0.35 : bogen }); }
  function spaeter(sek, tun) { A.dann.push([sek, tun]); }
  function aufBoden(e) { punkt.set(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2); strahl.setFromCamera(punkt, C.kamera()); return strahl.ray.intersectPlane(ebene, v3) ? [v3.x, v3.z] : null; }
  // pos und blick = Kamera und worauf sie schaut. Hochkant geht sie weiter weg (fern = wie viel höchstens).
  // hoch = eigener Platz für hochkant (wenn die Kamera sonst hinter einer Wand landet)
  function kamera(pos, blick, fern, hoch) {
    A.kam = [pos, blick, fern, hoch]; A.bw = window.innerWidth; A.bh = window.innerHeight; var s = A.bw / A.bh; if (hoch && s < 1) { pos = hoch; fern = 1; } var w = s < 1.2 ? Math.min(fern || 1.8, 1.35 / s) : 1;
    C.setzeKamera({ pos: new THREE.Vector3(blick[0] + (pos[0] - blick[0]) * w, blick[1] + (pos[1] - blick[1]) * w, blick[2] + (pos[2] - blick[2]) * w), blick: new THREE.Vector3(blick[0], blick[1], blick[2]) }, true);
  }
  function stelle(x, z, kurs, pose, y) { var S = C.S; S.x = x; S.z = z; S.kurs = kurs; A.pose = pose || 'steh'; A.y = y || 0; S.figur.setzePose(A.pose, true); if (A.pose === 'steh') S.figur.setzeHoehe(0.8, true); }
  function lotte(x, z, kurs, pose, y, ding) { var L = A.fest.lotte; L.x = x; L.z = z; L.kurs = kurs; L.pose = pose; L.y = y || 0; L.ding = ding || null; L.neu = true; }
  function sage(id, text, sek) { FAMILIE.sage(id, text, sek); }
  function outfit(o, a) { var r = {}, k; for (k in o) r[k] = o[k]; for (k in a) r[k] = a[k]; r.extra = 'ohne'; r.kappe = 'klassisch'; return r; }
  function kichern(sek) { A.kicher = sek; for (var i = 0; i < 7; i++) KERN.ton(640 + (i % 3) * 130 + Math.random() * 60, 0.07, 'triangle', 0.09, i * 0.13); }

  // ---------- Schlafanzug-Stoff: ein kleines gemaltes Muster, das sich auf Oberteil und Hose wiederholt ----------
  var stoffe = [];
  function stoff(nr) {
    if (stoffe[nr]) return stoffe[nr];
    var c = document.createElement('canvas'), g = c.getContext('2d'), Z = ANZUEGE[nr], i; c.width = c.height = 256; g.fillStyle = Z.farbe; g.fillRect(0, 0, 256, 256);
    if (nr === 0) [[64, 60, 30], [192, 188, 30], [190, 58, 14], [62, 190, 14]].forEach(function (p) { M.stern(g, p[0], p[1], p[2], '#ffe27a'); });
    else if (nr === 1) [[64, 66, 2.1], [192, 194, 2.1], [192, 66, 1.1], [64, 194, 1.1]].forEach(function (p) { M.herz(g, p[0], p[1], p[2], '#e0457f'); });
    else if (nr === 2) for (i = 0; i < 4; i++) { g.fillStyle = '#f4fbf8'; g.fillRect(0, i * 64, 256, 26); }
    else ['#e5412d', '#f39c12', '#f1c40f', '#27ae60', '#1f6fd0', '#8e6fc0', '#f7f0ff', '#8e6fc0'].forEach(function (f, k) { g.fillStyle = f; g.fillRect(0, k * 32, 256, 32); });
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4; return (stoffe[nr] = t);
  }
  // nr = welcher Schlafanzug, null = wieder die normalen Kleider
  function zieheAn(f, o, nr) {
    var Z = nr === null ? null : ANZUEGE[nr], m = f.mensch();
    f.setzeOutfit(Z ? outfit(o, { oberteil: 'jacke', jacke: Z.farbe, hose: Z.farbe, stiefel: Z.socken }) : o);
    ((m && m.netze) || []).forEach(function (n) {
      var w = n.material; if (!/^(oberteil|hose)_/.test(w.name)) return;
      if (w.userData.kleid === undefined) w.userData.kleid = w.map; w.map = Z ? stoff(nr) : w.userData.kleid; if (Z) w.color.set(0xffffff);
    });
  }

  // Der Kasten für die Geschichten: Text und große Knöpfe zum Entscheiden
  var kasten = null;
  function zeigeText(kopf, text, wahl) {
    if (!kasten) { kasten = document.createElement('div'); kasten.id = 'partyText'; document.body.appendChild(kasten); }
    kasten.innerHTML = (kopf ? '<b>' + kopf + '</b>' : '') + '<p>' + text + '</p><div class="antwort"></div>'; kasten.className = 'da';
    var W = kasten.querySelector('.antwort');
    (wahl || []).forEach(function (w) { var b = document.createElement('button'); b.type = 'button'; b.textContent = w[0]; b.addEventListener('click', function () { KERN.ton(560, 0.06, 'triangle', 0.1); w[1](); }); W.appendChild(b); });
  }
  function textWeg() { if (kasten) kasten.className = ''; }

  // ---------- Anfang und Ende ----------
  function starte() {
    var S = C.S, M0 = C.maedchen[0];
    A = { g: new THREE.Group(), flug: [], dann: [], stunde: d.stunde, t: 0, mat: TISCH.teile.mat(), woher: [S.x, S.z, S.kurs], echt: M0.figur.wurzel.visible, laerm: 0, pose: 'steh', y: 0, gehoert: [] };
    A.fest = { ohneDazu: true, lotte: { x: 48.4, z: -19.2, kurs: 0, y: 0 } };
    C.szene.add(A.g); S.tempo = 0; S.figur.gehe(0, 0);
    REDEN.ende(); C.setzeModus('tisch', API); document.body.classList.add('am-tisch'); C.haltFinger(true); FAMILIE.halteFest(A.fest); KERN.klang('gut');
    matratze();
  }
  function aufraeumen() {
    var S = C.S, o = KERN.spieler().outfit, L = FAMILIE.figur('lotte'); textWeg(); C.szene.remove(A.g);
    [A.zeug, A.buerste, A.schaumIch, A.schaumLotte].forEach(function (x) { if (x) { if (x.parent) x.parent.remove(x); x.traverse(function (m) { if (m.isMesh) m.geometry.dispose(); }); } });
    A.g.traverse(function (m) { if (m.isMesh) { m.geometry.dispose(); if (m.material !== A.mat) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } } }); A.mat.dispose();
    zieheAn(S.figur, o, null); S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true); zieheAn(L, C.maedchen[0].outfit, null); C.maedchen[0].figur.wurzel.visible = A.echt;
    S.x = A.woher[0]; S.z = A.woher[1]; S.kurs = A.woher[2]; S.figur.wurzel.position.y = 0;
    document.body.classList.remove('am-tisch'); C.zeigeWerkzeug(null); C.setzeKamera(null, true); C.haltFinger(false); FAMILIE.halteFest(null); A = null;
  }
  function abbruch() { if (!A) return; aufraeumen(); C.setzeModus('frei'); }
  var ZURUECK = { bild: '🚪', text: 'Doch nicht', tun: function () { abbruch(); KERN.meldung('Dann ein andermal!', 'gut'); } };

  // ================= 1: Matratze, Kissen, Decke, Kuscheltier =================
  function matratze() {
    A.teil = 'matratze'; A.m = MATRATZE_AB.slice(); A.soll = A.m.slice();
    A.matratze = dazu(gruppe(function (S) {
      S.K(0.94, 0.15, 1.94, 0xdfe9f2, 0, 0.085, 0).K(0.96, 0.02, 1.96, 0xffffff, 0, 0.165, 0).K(0.965, 0.025, 1.965, 0x8fb4d6, 0, 0.025, 0);
      for (var i = -3; i <= 3; i++) S.K(0.945, 0.004, 0.05, 0xbcd3e6, 0, 0.176, i * 0.27); [-0.3, 0.3].forEach(function (v) { S.K(0.12, 0.03, 0.03, 0x5d8fc9, v, 0.1, 0.985); });
    }), A.m[0], 0, A.m[1]);
    // die Stelle, an die sie gehört, leuchtet
    A.ringMat = new THREE.MeshBasicMaterial({ color: 0xe84393, transparent: true, opacity: 0.4, depthWrite: false });
    A.platz = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 2.02), A.ringMat); A.platz.rotation.x = -Math.PI / 2; A.platz.position.set(MATRATZE[0], 0.03, MATRATZE[1]); A.g.add(A.platz);
    schiebStelle(); C.S.figur.setzePose(A.pose, true); kamera([48.4, 3.9, -16.2], [48.4, 0.35, -22.2]);
    C.zeigeWerkzeug([{ bild: '🛏️', text: 'Schieben', klasse: 'los', tun: function () { schiebe(0.7); } }, ZURUECK]);
    sage('lotte', 'Juhu, Übernachtungsparty! Komm, wir schieben die Matratze neben mein Bett!', 4.5);
  }
  var SCHIEB = { armL: [-1.15, 0, 0.08], armR: [-1.15, 0, -0.08], ellL: [-0.25, 0, 0], ellR: [-0.25, 0, 0], rumpf: [0.75, 0, 0], kopf: [-0.4, 0, 0], beinL: [-0.55, 0, 0], beinR: [0.35, 0, 0], knieL: [0.7, 0, 0], knieR: [0.35, 0, 0], hoch: 0.7 };
  // Ihr zwei schiebt von hinten, nebeneinander
  function schiebStelle() { var S = C.S, z = A.m[1] + 1.42; S.x = A.m[0] - 0.26; S.z = z; S.kurs = Math.PI; A.pose = SCHIEB; var L = A.fest.lotte; L.x = A.m[0] + 0.27; L.z = z; L.kurs = Math.PI; L.pose = SCHIEB; }
  function schiebe(m) { var x = MATRATZE[0] - A.soll[0], z = MATRATZE[1] - A.soll[1], w = Math.hypot(x, z) || 1, k = Math.min(1, m / w); A.soll[0] += x * k; A.soll[1] += z * k; }
  function matratzeSchritt(dt) {
    if (A.teil !== 'matratze') return;
    var x = A.soll[0] - A.m[0], z = A.soll[1] - A.m[1], w = Math.hypot(x, z), m = Math.min(w, 1.5 * dt);
    A.ringMat.opacity = 0.32 + 0.18 * Math.sin(A.t * 4);
    if (w > 0.01) {
      A.m[0] += x / w * m; A.m[1] += z / w * m; A.matratze.position.set(A.m[0], 0, A.m[1]); schiebStelle();
      A.weg = (A.weg || 0) + m; C.S.figur.gehe(A.weg * 5, 0.25); if (Math.floor(A.weg * 3) !== Math.floor((A.weg - m) * 3)) KERN.ton(90 + Math.random() * 25, 0.12, 'sine', 0.14);
    } else C.S.figur.gehe(0, 0);
    if (Math.hypot(A.m[0] - MATRATZE[0], A.m[1] - MATRATZE[1]) < 0.22) {
      A.matratze.position.set(MATRATZE[0], 0, MATRATZE[1]); A.g.remove(A.platz); KERN.klang('gut'); KERN.ton(110, 0.2, 'sine', 0.25); C.S.figur.gehe(0, 0); betten();
    }
  }
  // Kissen und Decke liegen auf dem Teppich, die Kuscheltiere sitzen daneben
  function kuschelBau(S, was) {
    if (was === 'teddy') S.Ku(0.075, 0xb98a55, 0, 0.075, 0).Ku(0.058, 0xb98a55, 0, 0.18, 0.005).Ku(0.022, 0xb98a55, -0.045, 0.225, 0).Ku(0.022, 0xb98a55, 0.045, 0.225, 0).Ku(0.024, 0xe9cfa0, 0, 0.168, 0.05).Ku(0.009, 0x2b1a10, -0.02, 0.192, 0.053).Ku(0.009, 0x2b1a10, 0.02, 0.192, 0.053).Ku(0.009, 0x2b1a10, 0, 0.176, 0.072).Ku(0.03, 0xb98a55, -0.075, 0.1, 0.03).Ku(0.03, 0xb98a55, 0.075, 0.1, 0.03).Ku(0.033, 0xb98a55, -0.05, 0.03, 0.07).Ku(0.033, 0xb98a55, 0.05, 0.03, 0.07).K(0.07, 0.03, 0.02, 0xe84393, 0, 0.128, 0.05);
    else if (was === 'pony') S.Ku(0.07, 0xd9a05a, 0, 0.11, -0.02, { sz: 1.35 }).W(0.035, 0.045, 0.12, 0xd9a05a, 0, 0.18, 0.07, { rx: 0.5 }, 10).Ku(0.042, 0xd9a05a, 0, 0.245, 0.115, { sz: 1.4 }).Ku(0.028, 0xf0d9b0, 0, 0.232, 0.165).K(0.02, 0.13, 0.03, 0xfff4dd, 0, 0.225, 0.045, { rx: 0.5 }).Ku(0.008, 0x2b1a10, -0.03, 0.26, 0.135).Ku(0.008, 0x2b1a10, 0.03, 0.26, 0.135).K(0.014, 0.035, 0.012, 0xd9a05a, -0.022, 0.295, 0.095).K(0.014, 0.035, 0.012, 0xd9a05a, 0.022, 0.295, 0.095).Ku(0.028, 0xfff4dd, 0, 0.12, -0.12, { sy: 1.6 }), [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { S.W(0.021, 0.023, 0.08, 0xd9a05a, p[0] * 0.038, 0.04, p[1] * 0.055 - 0.015, null, 8); });
    else S.Ku(0.07, 0xf0eef2, 0, 0.07, 0).Ku(0.052, 0xf0eef2, 0, 0.168, 0.01).W(0.012, 0.018, 0.13, 0xf0eef2, -0.026, 0.265, -0.005, { rz: 0.16 }, 8).W(0.012, 0.018, 0.13, 0xf0eef2, 0.026, 0.265, -0.005, { rz: -0.16 }, 8).K(0.012, 0.09, 0.006, 0xf3a6c4, -0.027, 0.262, 0.011, { rz: 0.16 }).K(0.012, 0.09, 0.006, 0xf3a6c4, 0.027, 0.262, 0.011, { rz: -0.16 }).Ku(0.008, 0x2b1a10, -0.019, 0.18, 0.055).Ku(0.008, 0x2b1a10, 0.019, 0.18, 0.055).Ku(0.009, 0xf06a90, 0, 0.162, 0.062).Ku(0.028, 0xf0eef2, -0.045, 0.028, 0.06).Ku(0.028, 0xf0eef2, 0.045, 0.028, 0.06);
  }
  function betten() {
    A.teil = 'betten'; A.fertig = {}; stelle(47.75, -21.9, 2.5); lotte(48.75, -21.75, -2.7);
    A.kissen = dazu(gruppe(function (S) { S.Ku(0.3, 0xffffff, 0, 0.07, 0, { sy: 0.27, sz: 0.62 }).K(0.4, 0.005, 0.02, 0xf3a6c4, 0, 0.148, 0.06).K(0.4, 0.005, 0.02, 0xf3a6c4, 0, 0.148, -0.06); }), 49.6, 0.02, -21.9);
    A.rolle = dazu(gruppe(function (S) { S.K(0.62, 0.16, 0.42, 0x7f9fd6, 0, 0.09, 0).K(0.63, 0.03, 0.43, 0xf6e7c1, 0, 0.09, 0).K(0.63, 0.03, 0.43, 0xf3a6c4, 0, 0.14, 0); }), 47.2, 0.02, -22.6);
    A.tiere = KUSCHEL.map(function (k, i) { var o = dazu(gruppe(function (S) { kuschelBau(S, k[0]); }), 49.5 + i * 0.32, 0.02, -20.9 + (i % 2) * 0.1); o.scale.setScalar(1.35); return o; });
    kamera([48.7, 3.0, -18.6], [48.75, 0.2, -23.1]); bettKnoepfe(); sage('lotte', 'Jetzt machen wir es kuschelig: Kissen, Decke und ein Kuscheltier!', 4);
  }
  function bettKnoepfe() {
    var L = [];
    if (!A.fertig.kissen) L.push({ bild: '☁️', text: 'Kissen', tun: function () { lege('kissen'); } });
    if (!A.fertig.decke) L.push({ bild: '🧣', text: 'Decke', tun: function () { lege('decke'); } });
    if (!A.fertig.tier) KUSCHEL.forEach(function (k, i) { L.push({ bild: k[1], text: k[2], tun: function () { lege('tier', i); } }); });
    C.zeigeWerkzeug(L.length ? L : null);
  }
  function lege(was, nr) {
    if (A.teil !== 'betten' || A.fertig[was]) return;
    A.fertig[was] = true; A.arm = 0.6; var x = MATRATZE[0], z = MATRATZE[1];
    if (was === 'kissen') fliege(A.kissen, x, 0.17, z - 0.72, 0.6, function () { KERN.ton(200, 0.12, 'sine', 0.2); });
    else if (was === 'decke') fliege(A.rolle, x, 0.3, z + 0.3, 0.6, function () {
      A.rolle.visible = false; KERN.ton(150, 0.25, 'sine', 0.18);
      A.decke = dazu(gruppe(function (S) { deckeBau(S, 0x7f9fd6, 0xf6e7c1, 0.98, 1.25, 0.05); }), x, 0.175, z + 0.33);
    });
    else { A.kuschel = nr; A.tiere[nr].rotation.y = 0.25; fliege(A.tiere[nr], x + 0.3, 0.2, z - 0.48, 0.7, function () { KERN.ton(880, 0.1, 'triangle', 0.14); sage('lotte', ['Der Teddy passt auf, dass keine Gespenster kommen.', 'Das Pony hat bestimmt auch Hunger auf Kekse.', 'Der Hase hat die besten Ohren für Geschichten!'][nr], 3); }); }
    bettKnoepfe();
    if (A.fertig.kissen && A.fertig.decke && A.fertig.tier) spaeter(2.4, schlafanzug);
  }
  // Eine Flickendecke mit Wellen
  function deckeBau(S, f1, f2, b, l, dick) {
    var bunt = [f1, f2, 0xf3a6c4, 0xa9d3b0]; S.K(b, dick, l, f1, 0, dick / 2, 0);
    for (var i = 0; i < 4; i++) for (var k = 0; k < 5; k++) S.K(b / 4 - 0.012, 0.014, l / 5 - 0.012, bunt[(i + k * 3) % 4], (i - 1.5) * b / 4, dick + 0.004 + ((i + k) % 2) * 0.006, (k - 2) * l / 5);
    S.K(b + 0.01, dick + 0.03, 0.14, 0xfffaf0, 0, dick / 2 + 0.012, -l / 2 + 0.05);
  }

  // ================= 2: Schlafanzug =================
  function schlafanzug() {
    A.teil = 'schlafanzug'; stelle(48.0, -23.0, 0.12); lotte(48.85, -23.0, -0.12, 'steh');
    A.tiere.forEach(function (o, i) { if (i !== A.kuschel) o.visible = false; });
    kamera([48.42, 1.35, -20.25], [48.42, 0.86, -23.0], 1.3); A.wahl = -1; zieh(Math.floor(Math.random() * ANZUEGE.length), true);
    sage('lotte', 'Schlafanzug-Zeit! Welchen möchtest du anziehen?', 4);
  }
  function zieh(nr, leise) {
    if (A.wahl !== nr) {
      A.wahl = nr; var o = KERN.spieler().outfit; zieheAn(C.S.figur, o, nr); C.S.figur.setzeHelm(false);
      A.lotteWahl = (nr + 1 + (A.lotteWahl === undefined ? Math.floor(Math.random() * 3) : A.lotteWahl) % 3) % 4; if (A.lotteWahl === nr) A.lotteWahl = (nr + 1) % 4;
      zieheAn(FAMILIE.figur('lotte'), C.maedchen[0].outfit, A.lotteWahl);
      if (!leise) { A.dreh = 1; KERN.ton(700, 0.08, 'triangle', 0.12); KERN.ton(940, 0.1, 'triangle', 0.12, 0.09); }
    }
    C.zeigeWerkzeug(ANZUEGE.map(function (Z, i) { return { bild: Z.bild, text: Z.name, klasse: i === nr ? 'aktiv' : '', tun: function () { zieh(i); } }; }).concat([{ bild: '🪥', text: 'Ab ins Bad', klasse: 'los', tun: zaehne }]));
  }

  // ================= 3: Zähne putzen =================
  var RUNDEN = [['oben', 'Die oberen Zähne'], ['unten', 'Die unteren Zähne'], ['hinten', 'Und jetzt ganz hinten']];
  var PUTZ = FAMILIE.TUN.zaehne.posen, SPUELEN = { rumpf: [0.75, 0, 0], kopf: [0.3, 0, 0], armR: [-0.9, 0, -0.1], ellR: [-1.2, 0, 0], armL: [-0.7, 0, 0.2], ellL: [-0.6, 0, 0], hoch: 0.8 };
  function schaum() { var g = gruppe(function (S) { [[0, 0, 0.03], [-0.026, 0.004, 0.022], [0.028, 0.002, 0.023], [-0.012, -0.022, 0.022], [0.016, -0.02, 0.019], [0.002, -0.042, 0.014], [0.042, 0.012, 0.012], [-0.04, 0.012, 0.013]].forEach(function (p) { S.Ku(p[2], 0xffffff, p[0], p[1], -p[2] * 0.3); }); }); g.scale.setScalar(0.01); g.position.set(0, 0.0, 0.1); return g; }
  function zaehne() {
    A.teil = 'zaehne'; A.runde = 0; A.putz = 0; A.sauber = 0;
    stelle(40.05, -19.2, Math.PI / 2 - 0.12); lotte(40.05, -19.85, Math.PI / 2 + 0.12, PUTZ[0], 0, 'buerste');
    if (d.stunde < 20.2) A.fest.mats = { x: 39.45, z: -18.75, kurs: Math.PI / 2 - 0.15, y: 0, pose: 'steh', neu: true };
    var f = C.S.figur; A.buerste = gruppe(function (S) { S.K(0.01, 0.01, 0.15, 0xe84393, 0, -0.02, 0.05).K(0.012, 0.025, 0.035, 0xffffff, 0, 0, 0.11); }); f.gelenke.handR.add(A.buerste);
    A.schaumIch = schaum(); f.gelenke.kopf.add(A.schaumIch); A.schaumLotte = schaum(); FAMILIE.figur('lotte').gelenke.kopf.add(A.schaumLotte);
    // die Kamera schaut aus dem Spiegel heraus
    kamera([41.1, 1.36, -19.52], [40.0, 1.27, -19.52], 1.25);
    C.zeigeWerkzeug([{ bild: '🪥', text: 'Putzen', klasse: 'los', tun: function () { putze(2); } }]);
    sage('lotte', 'Wer den größten Schaumbart hat, gewinnt!', 3.5);
  }
  function putze(n) {
    if (A.teil !== 'zaehne' || A.runde > 2) return;
    A.putz += n; A.sauber += n; A.bewegt = 0.45; KERN.ton(1500 + Math.random() * 500, 0.04, 'square', 0.025);
    if (A.putz < PUTZEN) return;
    A.putz = 0; A.runde++; KERN.klang('gut');
    if (A.runde === 1) sage('lotte', 'Ich hab fon ganf fiel Faum im Mund!', 3); else if (A.runde === 2) { if (A.fest.mats) sage('mats', 'Ihr seht aus wie zwei Weihnachtsmänner!', 3.2); else sage('lotte', 'Hihi, du fiehft auf wie der Weihnachtfmann!', 3.2); kichern(0.8); }
    else C.zeigeWerkzeug([{ bild: '💧', text: 'Ausspülen', klasse: 'los', tun: spuele }]);
  }
  function spuele() {
    if (A.teil !== 'zaehne') return;
    A.teil = 'spuelen'; C.zeigeWerkzeug(null); A.pose = SPUELEN; A.fest.lotte.pose = SPUELEN; A.fest.lotte.ding = null; A.buerste.visible = false;
    for (var i = 0; i < 9; i++) KERN.ton(260 + Math.random() * 240, 0.07, 'sine', 0.09, i * 0.13);
    spaeter(1.7, function () {
      A.schaumIch.visible = A.schaumLotte.visible = false; A.pose = 'steh'; A.fest.lotte.pose = 'steh'; KERN.klang('perfekt'); KERN.meldung('✨ Blitzblank!', 'perfekt');
      sage('lotte', 'Blitzblank! Und jetzt schnell ins Bett. Ich habe eine Taschenlampe!', 3.4); spaeter(3.2, licht);
    });
  }

  // ================= 4: Taschenlampe und Geschichten =================
  var LEHN = { beinL: [-1.45, 0, 0.42], beinR: [-1.45, 0, -0.42], knieL: [1.75, 0, 0], knieR: [1.75, 0, 0], armL: [-0.6, 0, -0.05], armR: [-0.6, 0, 0.05], ellL: [-0.9, 0, 0], ellR: [-0.9, 0, 0], rumpf: [0.12, 0, 0], hoch: 0.26 };
  var KANTE = { beinL: [-1.45, 0, 0.1], beinR: [-1.45, 0, -0.1], knieL: [1.3, 0, 0], knieR: [1.3, 0, 0], armL: [-0.5, 0, 0.05], armR: [-0.5, 0, -0.05], ellL: [-0.95, 0, 0], ellR: [-0.95, 0, 0], rumpf: [0.14, 0, 0], hoch: 0.62 };
  var ERZAEHL = { beinL: KANTE.beinL, beinR: KANTE.beinR, knieL: KANTE.knieL, knieR: KANTE.knieR, armL: [-1.25, 0, 0.45], armR: [-1.25, 0, -0.45], ellL: [-0.8, 0, 0], ellR: [-0.8, 0, 0], rumpf: [0.05, 0, 0], kopf: [-0.05, 0, 0], hoch: 0.62 };
  function mitKopf(p, y, x) { var r = {}; for (var k in p) r[k] = p[k]; r.kopf = [x || 0, y, 0]; return r; }
  function licht() {
    A.teil = 'geschichte'; A.dunkel = 1; d.stunde = A.stunde = Math.max(d.stunde, 21.6); if (A.fest.mats) delete A.fest.mats; A.buerste.visible = false;
    stelle(48.95, -23.75, -1.15, LEHN, 0.17); lotte(47.62, -23.95, 1.05, KANTE, -0.07);
    // das Bettlaken an der Wand, die Taschenlampe auf einem Bücherstapel und ihr Lichtstrahl
    var T = TUCH, L = LAMPE_ORT;
    dazu(gruppe(function (S) {
      S.K(T[3] + 0.1, T[4] + 0.12, 0.01, 0xe9e2d2, T[0], T[1], T[2] - 0.02); for (var i = 0; i < 6; i++) S.K(0.02, 0.07, 0.03, [0xe84393, 0x2e86c1, 0xf1c40f][i % 3], T[0] - T[3] / 2 + 0.06 + i * (T[3] - 0.12) / 5, T[1] + T[4] / 2 + 0.06, T[2]);
      [[0x8e44ad, 0.04], [0x2e86c1, 0.085], [0xc0392b, 0.13]].forEach(function (b, k) { S.K(0.24, 0.042, 0.32, b[0], L[0], b[1] - 0.012, L[2], { ry: 0.2 * k }); S.K(0.23, 0.03, 0.31, 0xfffaf0, L[0] + 0.012, b[1] - 0.012, L[2], { ry: 0.2 * k }); });
    }), 0, 0, 0);
    A.zeug = gruppe(function (S) { S.W(0.024, 0.024, 0.15, 0xf1c40f, 0, 0, -0.02, { rx: Math.PI / 2 }, 14).W(0.042, 0.026, 0.05, 0xd9a520, 0, 0, 0.075, { rx: Math.PI / 2 }, 16).W(0.037, 0.037, 0.004, 0xfffbe0, 0, 0, 0.101, { rx: Math.PI / 2 }, 16).K(0.012, 0.008, 0.03, 0xc0392b, 0, 0.026, -0.01); });
    A.zeug.position.set(L[0], 0.2, L[2]); A.zeug.lookAt(T[0], T[1], T[2]); A.g.add(A.zeug);
    A.leinwand = document.createElement('canvas'); A.leinwand.width = 640; A.leinwand.height = 480; A.tex = new THREE.CanvasTexture(A.leinwand); A.tex.colorSpace = THREE.SRGBColorSpace;
    A.schirm = new THREE.Mesh(new THREE.PlaneGeometry(T[3], T[4]), new THREE.MeshBasicMaterial({ map: A.tex, transparent: true, toneMapped: false })); A.schirm.position.set(T[0], T[1], T[2]); A.g.add(A.schirm);
    // Der Strahl: ein durchscheinender Trichter, vorn hell und hinten fast unsichtbar
    var von = new THREE.Vector3(L[0], 0.2, L[2]), nach = new THREE.Vector3(T[0], T[1], T[2]), lang = von.distanceTo(nach), G = new THREE.CylinderGeometry(0.6, 0.035, lang, 28, 1, true), F = [], p = G.attributes.position;
    for (var i = 0; i < p.count; i++) { var h = p.getY(i) > 0 ? 0.12 : 1; F.push(h, h * 0.86, h * 0.55); } G.setAttribute('color', new THREE.Float32BufferAttribute(F, 3));
    A.strahl = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); A.strahl.position.copy(von).add(nach).multiplyScalar(0.5); A.strahl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nach.clone().sub(von).normalize()); A.g.add(A.strahl);
    A.nacht = true; KERN.ton(1800, 0.03, 'square', 0.08); KERN.ton(1300, 0.03, 'square', 0.08, 0.05);
    kamera([48.3, 1.55, -20.35], [48.3, 0.98, -24.6], 1.35); zeigeBild(null); waehle(true);
  }
  function zeigeBild(id) { A.bild = id; A.maleT = 0; }
  function waehle(erst) {
    A.teil = 'geschichte'; C.zeigeWerkzeug(null); zeigeBild(erst ? null : A.bild); A.fest.lotte.pose = KANTE;
    if (A.laerm >= GEDULD) { mamaKommt(); return; }
    var wahl = GESCHICHTEN.map(function (G, i) { return A.gehoert.indexOf(i) >= 0 ? null : [G.bild + ' ' + G.titel, function () { erzaehle(i); }]; }).filter(Boolean).concat([['✋ Schattentiere machen', tiere], ['🤭 Kichern', gekicher]]);
    zeigeText('Lotte', erst ? 'Licht aus, Taschenlampe an! Soll ich dir eine Geschichte erzählen? Du darfst sagen, wie sie weitergeht.' : ['Psst, nicht so laut! Noch eine?', 'Ich bin kein bisschen müde! Was machen wir jetzt?', 'Hörst du das? Nur der Wind … glaube ich.'][Math.floor(Math.random() * 3)], wahl);
  }
  function erzaehle(nr) { A.gehoert.push(nr); A.titel = GESCHICHTEN[nr].titel; blatt(GESCHICHTEN[nr].los); }
  function blatt(B) {
    A.teil = 'erzaehlt'; zeigeBild(B.b); A.fest.lotte.pose = ERZAEHL; [330, 294].forEach(function (f, i) { KERN.ton(f, 0.35, 'sine', 0.07, i * 0.2); });
    zeigeText('📖 ' + A.titel, B.t, B.w ? B.w.map(function (w) { return [w[0], function () { blatt(w[1]); }]; }) : [['Hihi! Schön war das.', function () { A.laerm += 2; kichern(1.6); A.geschichten = (A.geschichten || 0) + 1; textWeg(); spaeter(1.5, function () { waehle(); }); }]]);
  }
  function tiere() {
    A.teil = 'tiere'; textWeg(); if (!A.tierGezaehlt) { A.laerm++; A.tierGezaehlt = true; } tier('hase');
  }
  function tier(id) {
    zeigeBild(id); KERN.ton({ hase: 900, hund: 220, vogel: 1500, schnecke: 340 }[id], 0.12, 'triangle', 0.12);
    C.zeigeWerkzeug(TIERE.map(function (T) { return { bild: T[1], text: T[2], klasse: T[0] === id ? 'aktiv' : '', tun: function () { tier(T[0]); } }; }).concat([{ bild: '↩️', text: 'Zurück', tun: function () { waehle(); } }]));
  }
  function gekicher() { A.teil = 'kichert'; A.laerm++; textWeg(); kichern(2.2); sage('lotte', ['Hihihi! Hör auf, ich kriege Bauchweh!', 'Papa schnarcht wie ein Traktor. Hör mal: Rrrrr … puuuh!', 'Psst! Hihi. Selber psst!'][Math.floor(Math.random() * 3)], 2.6); spaeter(2.6, function () { waehle(); }); }

  // ================= 5: „Jetzt aber schlafen!“ =================
  function mamaKommt() {
    A.teil = 'horch'; zeigeBild(null); textWeg(); [0, 0.55, 1.1, 1.65].forEach(function (t, i) { KERN.ton(85, 0.12, 'sine', 0.16 + i * 0.05, t); });
    sage('lotte', 'Da kommt jemand die Treppe hoch! Schnell, Licht aus!', 3);
    C.zeigeWerkzeug([{ bild: '🔦', text: 'Licht aus!', klasse: 'los', tun: ausMachen }]);
  }
  var LIEG = { ganz: [-1.5, 0, 0], armL: [0, 0, 0.12], armR: [0, 0, -0.12], hoch: 0.8 };
  function ausMachen() {
    if (A.teil !== 'horch') return;
    A.teil = 'schluss'; C.zeigeWerkzeug(null); KERN.ton(1300, 0.03, 'square', 0.08); A.schirm.visible = A.strahl.visible = false; A.dunkel = 2;
    stelle(MATRATZE[0], MATRATZE[1] + 0.72, 0, LIEG, 0.27); lotte(47.2, -23.95, 0, LIEG, 0.6);
    if (A.decke) { A.decke.position.y = 0.39; } dazu(gruppe(function (S) { deckeBau(S, 0xf1c0d9, 0xfffaf0, 1.0, 1.3, 0.05); }), 47.2, 0.73, -24.05);
    kamera([50.1, 2.3, -20.6], [47.75, 0.55, -23.3], 1.5, [48.2, 5.3, -18.6]);
    spaeter(1.0, function () {
      A.dunkel = 3; FAMILIE.figur('mama'); A.fest.mama = { x: 46.75, z: -22.0, kurs: 2.35, y: 0, pose: { armL: [-0.2, 0, 0.75], ellL: [-1.5, 0, 0], armR: [-0.2, 0, -0.75], ellR: [-1.5, 0, 0], hoch: 0.8 }, neu: true };
      KERN.ton(180, 0.3, 'sawtooth', 0.03); sage('mama', 'Jetzt aber schlafen! Ich habe euch bis in die Küche kichern gehört.', 4.4);
    });
    spaeter(5.6, function () { sage('lotte', 'Chrrr … püüüh … Wir schlafen schon ganz lange!', 3); });
    spaeter(8.6, function () { A.fest.mama.pose = 'steh'; sage('mama', 'Gute Nacht, ihr zwei Kichererbsen. Morgen gibt es Pfannkuchen!', 4); });
    spaeter(12.4, function () { delete A.fest.mama; nacht(); });
  }
  function nacht() {
    var n = A.geschichten || 0; STAND.tagebuch('party'); TERMINE.erlebt('party'); PERSONEN.freund('lotte', 2); PERSONEN.freund('mama', 1); d.party = { tag: KALENDER.tag(), mal: ((d.party && d.party.mal) || 0) + 1, geschichten: n }; d.muenzen += LOHN;
    aufraeumen(); HOFTAG.schlafe('lotte');
  }

  // ---------- Finger ----------
  function tipp(e) {
    if (!A) return;
    if (A.teil === 'matratze' && !A.gezogen) { var p = aufBoden(e); if (p) ziele(p); }
    else if (A.teil === 'zaehne') putze(1);
    else if (A.teil === 'betten') {
      var beste = null, bd = Math.max(70, window.innerHeight * 0.11);
      [[A.kissen, 'kissen'], [A.rolle, 'decke']].concat(A.tiere.map(function (o, i) { return [o, 'tier', i]; })).forEach(function (q) { if (A.fertig[q[1]]) return; v3.copy(q[0].position); v3.y += 0.12; v3.project(C.kamera()); var w = Math.hypot((v3.x + 1) / 2 * window.innerWidth - e.clientX, (1 - v3.y) / 2 * window.innerHeight - e.clientY); if (w < bd) { bd = w; beste = q; } });
      if (beste) lege(beste[1], beste[2]);
    }
  }
  function ziele(p) { A.soll[0] = Math.max(47.0, Math.min(49.6, p[0])); A.soll[1] = Math.max(MATRATZE[1], Math.min(MATRATZE_AB[1], p[1])); if (A.soll[1] < -22.3) A.soll[0] = Math.max(48.7, A.soll[0]); if (Math.hypot(A.soll[0] - MATRATZE[0], A.soll[1] - MATRATZE[1]) < 0.7) A.soll = MATRATZE.slice(); }
  // Matratze mit dem Finger ziehen, Zähne putzen durch Hin- und Herwischen
  function zeiger(typ, e) {
    if (!A) return;
    if (typ === 'start') { A.zug = [e.clientX, e.clientY]; A.gezogen = false; }
    else if (typ === 'ende') A.zug = null;
    else if (typ === 'zug' && A.zug) {
      if (A.teil === 'matratze') { var p = aufBoden(e); if (p) { A.gezogen = true; ziele(p); } }
      else if (A.teil === 'zaehne') { var w = Math.hypot(e.clientX - A.zug[0], e.clientY - A.zug[1]); if (w > 26) { putze(Math.min(1.5, w / 60)); if (A) A.zug = [e.clientX, e.clientY]; } }
    }
  }
  function hinweis() {
    if (!A || FAMILIE.spricht()) return '';
    if (A.teil === 'zaehne') return A.runde > 2 ? 'Und jetzt ausspülen!' : RUNDEN[A.runde][1] + ': Wische hin und her oder drücke auf „Putzen“.';
    return { matratze: 'Zieht die Matratze mit dem Finger an die rosa Stelle oder drückt auf „Schieben“.', betten: 'Tippe an, was auf die Matratze soll.', schlafanzug: 'Suche dir einen Schlafanzug aus.', tiere: 'Welches Tier soll an die Wand?' }[A.teil] || '';
  }

  // ---------- Jedes Bild ----------
  function schritt(dt) {
    if (!A) return;
    A.t += dt; d.stunde = Math.min(d.stunde, A.stunde + 0.05); C.maedchen[0].figur.wurzel.visible = false;
    if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) kamera(A.kam[0], A.kam[1], A.kam[2], A.kam[3]);
    for (var i = A.flug.length - 1; i >= 0; i--) {
      var F = A.flug[i]; F.t += dt; var k = Math.min(1, F.t / F.dauer), w = k * k * (3 - 2 * k); F.o.position.lerpVectors(F.von, F.nach, w); F.o.position.y += Math.sin(k * Math.PI) * F.bogen;
      if (k >= 1) { A.flug.splice(i, 1); if (F.fertig) F.fertig(); }
    }
    for (i = A.dann.length - 1; i >= 0; i--) { A.dann[i][0] -= dt; if (A.dann[i][0] <= 0) { var tu = A.dann.splice(i, 1)[0][1]; tu(); if (!A) return; } }
    matratzeSchritt(dt);
    var S = C.S, f = S.figur, p = A.pose, L = A.fest.lotte;
    if (A.arm > 0) { A.arm -= dt; p = { armR: [-1.2, 0, -0.05], armL: [-1.1, 0, 0.05], rumpf: [0.3, 0, 0], hoch: 0.8 }; }
    if (A.teil === 'zaehne') {
      A.bewegt = (A.bewegt || 0) - dt; var v = Math.floor(A.t / 0.13) % 2, kk = A.runde === 0 ? -0.12 : A.runde === 1 ? 0.06 : 0;
      p = mitKopf(PUTZ[A.bewegt > 0 ? v : 0], A.runde === 2 ? 0.3 : 0, kk); L.pose = mitKopf(PUTZ[Math.floor(A.t / 0.16) % 2], A.runde === 2 ? -0.3 : 0, kk);
      var g = Math.min(1, A.sauber / (PUTZEN * 3)); A.schaumIch.scale.setScalar(0.25 + g * 0.95); A.schaumLotte.scale.setScalar(0.25 + Math.min(1, g * 1.15) * 0.95);
    }
    if (A.teil === 'schlafanzug' && A.dreh > 0) { A.dreh = Math.max(0, A.dreh - dt * 1.4); S.kurs = 0.12 + A.dreh * Math.PI * 2; L.kurs = -0.12 - A.dreh * Math.PI * 2; }
    if (A.nacht) {
      // Köpfe: mal zueinander, mal zum Bettlaken
      var zumBild = A.bild && Math.sin(A.t * 0.7) > -0.2; if (A.teil !== 'schluss') { p = mitKopf(LEHN, zumBild ? -0.75 : 0.1, zumBild ? -0.2 : 0); L.pose = mitKopf(L.pose, zumBild ? 0.5 : 0, zumBild ? -0.1 : 0); }
      A.maleT -= dt; if (A.schirm.visible && A.maleT <= 0) { A.maleT = 0.12; maleSchatten(A.bild, Math.sin(A.t * 5), Math.sin(A.t * 2.3) * 2); A.tex.needsUpdate = true; }
    }
    if (A.kicher > 0) { A.kicher -= dt; var q = Math.sin(A.t * 26) * 0.06; if (typeof p === 'object') { p = mitKopf(p, 0, 0.18); p.rumpf = [(p.rumpf ? p.rumpf[0] : 0) + q, 0, q * 0.6]; } if (typeof L.pose === 'object' && L.pose && L.pose.rumpf) { L.pose = mitKopf(L.pose, 0, 0.18); L.pose.rumpf = [L.pose.rumpf[0] < 0.4 ? 0.14 - q : 0.14, 0, -q * 0.6]; } }
    f.setzePose(p); f.wurzel.position.set(S.x, A.y, S.z); f.wurzel.rotation.y = S.kurs;
  }
  // Während der Geschichten ist die Zimmerlampe aus. Dann leuchtet nur die Taschenlampe: [x, y, z, Stärke] (js/haeuser.js)
  function lampe() {
    if (!A) return null;
    if (A.teil === 'zaehne' || A.teil === 'spuelen') return [40.7, 2.1, -19.5, 0.9];      // die Lampe über dem Spiegel
    if (!A.dunkel) return null;
    return A.dunkel === 1 ? [LAMPE_ORT[0], 0.75, LAMPE_ORT[2] + 0.35, 0.55 + Math.sin(A.t * 7) * 0.03] : A.dunkel === 2 ? [48, 2.2, -21, 0.06] : [45.4, 1.9, -21.7, 0.8];      // 3 = Licht aus dem Flur, wenn Mama die Tür aufmacht
  }

  // ---------- Wann geht es? ----------
  function samstag(tag) { return (tag - 1) % 7 === 5; }
  function sperre() {
    var tag = KALENDER.tag(), n = NACHT.termin(tag), z = ZUCHT.zustand();
    if (n && n.zugesagt) return 'Heute Abend ist doch die Nachtwanderung! Übernachten könnt ihr ein andermal.';
    if (z.phase === 'traechtig' && z.geburtsTag === tag) return 'Heute Nacht kommt das Fohlen! Da wollt ihr beide im Stall sein.';
    if (C.S.fuehrt || HOFLEBEN.fuehrtFohlen()) return 'Bring erst das Pferd in den Stall, dann könnt ihr übernachten.';
    return null;
  }
  function aktionen(vor, S, P) {
    if (S.reitet || P || !HAEUSER.offen('bauer') || HAEUSER.stock() !== 1 || d.stunde < AB || d.stunde >= BIS) return;
    var s = sperre(); vor(48.4, -21.4, 2.3, s ? null : '🛏️ Bei Lotte übernachten', s ? null : starte, s || undefined);
  }

  var API = {
    baue: function (ctx) { C = ctx; A = null; }, schritt: schritt, aktionen: aktionen, tipp: tipp, zeiger: zeiger, hinweis: hinweis, abbruch: abbruch, zeigeText: zeigeText, textWeg: textWeg, lampe: lampe, dunkel: function () { return !!(A && A.dunkel); }, offen: function () { return !!A; },
    // Samstags lädt Lotte ein: Eintrag für den Kalender (js/termine.js)
    termin: function (tag) { var n = NACHT.termin(tag); if (!samstag(tag) || (n && !n.schon)) return null; return { uhr: AB, bis: BIS, bild: '🛏️', text: 'Übernachtungsparty bei Lotte', ort: 'Bauernhaus, oben in Lottes Zimmer', fertig: !!(d.party && d.party.tag === tag) }; },
    // Ist heute der Morgen danach? Dann gibt es Pfannkuchen in der Küche.
    morgen: function () { return !!(d.party && d.party.tag === KALENDER.tag() - 1 && d.stunde < 12); },
    GESCHICHTEN: GESCHICHTEN, BILDER: BILDER,
    test: { bilder: Object.keys(BILDER), geschichten: GESCHICHTEN, stand: function () { return A; }, starte: starte, schiebe: schiebe, lege: lege, zieh: zieh, zaehne: zaehne, putze: putze, spuele: spuele, licht: licht, erzaehle: erzaehle, blatt: blatt, tiere: tiere, tier: tier, ausMachen: ausMachen, zeigeBild: zeigeBild }
  };
  return API;
})();
