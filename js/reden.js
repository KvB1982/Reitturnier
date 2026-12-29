// ============================================================
//  REDEN  -  mit den Leuten auf dem Hof sprechen
//
//  Ein Gespräch ist kein Programm, sondern ein Eintrag in der Liste
//  GESPRAECHE: Was sagt die Person? Was kann man antworten? Was
//  passiert danach? So schreibt man ein neues Gespräch:
//
//    { id: 'emma_regen',                 // eigener Name, kommt nur einmal vor
//      wenn: { wetter: 'regen' },        // nur dann passt es (siehe passt() unten), ohne "wenn" passt es immer
//      text: 'So ein Regen!',            // das sagt die Person (höchstens drei Zeilen)
//      antworten: [
//        { text: 'Ich mag Regen.', herz: 1, dann: 'Du bist lustig!' },   // herz = Freundschaft, dann = Antwort der Person
//        { text: 'Tschüs!' } ] }
//
//  Mehr geht auch: einmal: true = kommt nur ein einziges Mal. folge: 'name' bei einer
//  Antwort = danach geht es mit dem Gespräch 'name' weiter. nurFolge: true = dieses
//  Gespräch kommt nie von allein, nur als Folge. merker: 'name' = das Spiel merkt sich etwas.
//
//  In den Texten wird ersetzt: {ich} = dein Name, {pferd} = das Pflegepferd
//  der Person, {meins} = dein Pferd, {fohlen} = das Fohlen.
//
//  Freundschaft zählt in Herzen (0 bis 5, js/personen.js). Punkte gibt
//  es je Person nur einmal am Tag, sonst könnte man sie sich erreden.
//
//  Vorlesen: Schalter 🔈 in der Sprechblase (gilt für das Gerät). Gibt es
//  zu einem Satz eine Aufnahme (Liste SPRACHE in sprache/sprache.js,
//  gebaut mit tools/sprache.mjs), wird sie abgespielt, sonst liest die
//  Stimme des Geräts vor.
// ============================================================
var REDEN = (function () {
  'use strict';
  var d = STAND.daten;

  // ---------- Zum Einstellen ----------
  var WEG_AB = 5.5;                       // geht man so weit weg (Meter), endet das Gespräch von selbst
  var HALTEN = 30;                        // so lange bleibt die Person höchstens stehen (Sekunden)

  // ---------- Die Gespräche ----------
  // '*' = passt zu jeder Person. Die eigenen Gespräche einer Person kommen zuerst dran.
  // 'gast' = passt zu jedem Ferienkind (js/ferienkinder.js).
  var GESPRAECHE = {
    emma: [
      { id: 'emma_sprung', wenn: { wetter: 'trocken' }, text: 'Heute übe ich mit {pferd} den Oxer. Der ist ganz schön breit!', antworten: [
        { text: 'Du schaffst das!', herz: 1, dann: 'Danke, {ich}! Ich drück dir auch die Daumen.' },
        { text: 'Was ist ein Oxer?', herz: 1, dann: 'Ein Hindernis mit zwei Stangen hintereinander. Man muss weit springen.' },
        { text: 'Tschüs!' }] },
      { id: 'emma_turnier', wenn: { herzen: 1 }, text: 'Weißt du was? Vor einem Turnier bin ich immer ganz zappelig.', antworten: [
        { text: 'Ich auch!', herz: 1, dann: 'Echt? Dann sind wir schon zwei.' },
        { text: 'Tief atmen hilft.', herz: 1, dann: 'Das probiere ich. Ein … aus … Ja, besser!' }] },
      { id: 'emma_geheim', wenn: { herzen: 3 }, einmal: true, text: 'Ich verrate dir was: Hinter der Mühle am Bach wachsen die besten Äpfel für Pferde.', antworten: [
        { text: 'Das merke ich mir!', herz: 1, merker: 'geheimnis_aepfel', dann: 'Aber nicht weitersagen, ja?' }] },
      { id: 'emma_koppel', wenn: { wetter: 'trocken' }, text: 'Warst du schon auf der großen Koppel? Da kann man ohne Sattel galoppieren!', antworten: [
        { text: 'Ohne Sattel? Echt?', herz: 1, dann: 'Ja! Stell dich neben ein Pferd und steig einfach auf. Halt dich gut an der Mähne fest.' },
        { text: 'Bin ich schon!', herz: 1, dann: 'Und? Bist du über den Baumstamm gesprungen? Das kribbelt so schön im Bauch.' },
        { text: 'Tschüs!' }] },
      { id: 'emma_stange', text: 'Gestern habe ich eine Stange gerissen. Es hat richtig laut gescheppert!', antworten: [
        { text: 'Das passiert jedem mal.', herz: 1, dann: 'Sagt meine Reitlehrerin auch. Einfach weiterreiten und zum nächsten Sprung schauen.' },
        { text: 'Hast du dich erschrocken?', herz: 1, dann: 'Ein bisschen. Aber mein Pferd ist ganz ruhig geblieben.' }] },
      { id: 'emma_traum', wenn: { herzen: 2 }, text: 'Wenn ich groß bin, reite ich bei einem ganz großen Turnier mit. Mit Fernsehen und allem!', antworten: [
        { text: 'Dann schaue ich zu!', herz: 1, dann: 'Abgemacht! Du bekommst den besten Platz ganz vorne.' },
        { text: 'Und was, wenn du aufgeregt bist?', dann: 'Dann denke ich an den Hof. Hier bin ich nie aufgeregt.', weiterText: 'Das ist schön.', folge: 'emma_traum2' }] },
      { id: 'emma_traum2', nurFolge: true, text: 'Und du? Was willst du mal werden?', antworten: [
        { text: 'Reiterin, so wie du!', herz: 1, dann: 'Dann reiten wir zusammen. Das wird toll!' },
        { text: 'Tierärztin für Pferde.', herz: 1, dann: 'Oh ja! Dann kommst du zu meinem Pferd, wenn es Bauchweh hat.' },
        { text: 'Das weiß ich noch nicht.', dann: 'Macht nichts. Du hast ja noch viel Zeit.' }] }
    ],
    jonas: [
      { id: 'jonas_wald', text: 'Im Wald habe ich gestern ein Reh gesehen. Ganz nah!', antworten: [
        { text: 'Wo denn genau?', herz: 1, dann: 'Am Bergweg, gleich hinter der großen Lichtung. Du musst leise sein.' },
        { text: 'Ich habe einen Fuchs gesehen!', herz: 1, dann: 'Stark! Trag ihn gleich in dein Tierbuch ein.' },
        { text: 'Tschüs!' }] },
      { id: 'jonas_weg', wenn: { herzen: 2 }, text: 'Soll ich dir meinen Lieblingsweg verraten? Durch den Bach und dann links den Hügel hoch.', antworten: [
        { text: 'Den reite ich mal!', herz: 1, dann: 'Oben sieht man den ganzen Hof. Lohnt sich!' },
        { text: 'Ist der Bach nicht tief?', dann: 'Nein, nur bis zu den Fesseln. {pferd} planscht da gern.' }] },
      { id: 'jonas_spuren', text: 'Ich kann Spuren lesen. Ein Reh hat zwei spitze Zehen, ein Pferd einen runden Huf.', antworten: [
        { text: 'Und ein Fuchs?', herz: 1, dann: 'Der hat kleine Pfoten wie ein Hund. Und er läuft schnurgerade, wie auf einer Linie.' },
        { text: 'Zeigst du mir mal welche?', herz: 1, dann: 'Klar! Nach dem Regen sieht man sie am besten, im weichen Boden.' },
        { text: 'Tschüs!' }] },
      { id: 'jonas_bach', wenn: { wetter: 'trocken' }, text: 'Auf der Koppel fließt ein kleiner Bach. Im Galopp spritzt das Wasser bis zu den Ohren!', antworten: [
        { text: 'Das probiere ich aus!', herz: 1, dann: 'Mach das! Aber danach musst du die Beine von deinem Pferd abtrocknen.' },
        { text: 'Wird das Pferd da nicht nass?', dann: 'Doch, klar. Aber Pferde mögen das. Die meisten jedenfalls.' }] },
      { id: 'jonas_nacht', wenn: { herzen: 3 }, einmal: true, text: 'Nachts ist der Wald ganz anders. Dann rufen die Eulen, und alles raschelt.', antworten: [
        { text: 'Warst du schon mal nachts dort?', herz: 1, merker: 'jonas_nacht', dann: 'Einmal, mit meinem Papa und einer Taschenlampe. Das war das Beste überhaupt!' },
        { text: 'Das klingt gruselig.', dann: 'Nur am Anfang. Dann merkt man, dass es bloß die Tiere sind.' }] }
    ],
    hanna: [
      { id: 'hanna_dressur', text: 'Ich übe gerade Zirkel reiten. Der soll ganz rund werden, wie ein Teller.', antworten: [
        { text: 'Klingt schwer.', herz: 1, dann: 'Man muss nur immer zum nächsten Punkt schauen. Dann wird es rund.' },
        { text: 'Zeigst du es mir mal?', herz: 1, dann: 'Gern! Komm einfach zum Platz, wenn ich reite.' },
        { text: 'Tschüs!' }] },
      { id: 'hanna_ruhe', wenn: { herzen: 2 }, text: '{pferd} merkt sofort, wenn ich hibbelig bin. Pferde sind wie ein Spiegel.', antworten: [
        { text: 'Das kenne ich von {meins}.', herz: 1, dann: 'Siehst du! Dann seid ihr ein gutes Team.' },
        { text: 'Wie ein Spiegel?', dann: 'Bin ich ruhig, ist {pferd} ruhig. Bin ich wild, wird {pferd} wild.' }] },
      { id: 'hanna_buchstaben', text: 'Kennst du die Buchstaben am Dressurplatz? A, K, E, H, C, M, B, F. Ich kann sie im Schlaf.', antworten: [
        { text: 'Wie merkst du dir die?', herz: 1, dann: 'Mit einem Satz: Alte Kühe essen Heu, Clowns mögen bunte Federn. Lustig, oder?' },
        { text: 'Wozu sind die gut?', herz: 1, dann: 'Sie sagen dir, wo du abbiegen oder antraben sollst. Wie Schilder an der Straße.' },
        { text: 'Tschüs!' }] },
      { id: 'hanna_putzen', wenn: { abStunde: 7, bisStunde: 11 }, text: 'Morgens putze ich am liebsten. Da ist es noch ganz still im Stall.', antworten: [
        { text: 'Ich mag die Ruhe auch.', herz: 1, dann: 'Dann hören wir zusammen zu, wie die Pferde ihr Heu kauen.' },
        { text: 'Ich bin morgens noch müde.', dann: 'Das Putzen macht wach. Versprochen!' }] },
      { id: 'hanna_fehler', wenn: { herzen: 2 }, text: 'Früher habe ich geweint, wenn eine Lektion nicht geklappt hat. Jetzt übe ich sie einfach noch einmal.', antworten: [
        { text: 'Das ist viel klüger.', herz: 1, dann: 'Finde ich auch. Und mein Pferd ist nie böse mit mir.' },
        { text: 'Mir geht es manchmal auch so.', herz: 1, dann: 'Dann denk daran: Jeder Reiter hat mal klein angefangen.' }] }
    ],
    ben: [
      { id: 'ben_moehre', text: 'Pssst. Ich habe drei Möhren in der Tasche. Eine ist für {pferd}.', antworten: [
        { text: 'Und die anderen zwei?', herz: 1, dann: 'Eine für mich. Und eine für den, der fragt. Hier!' , muenzen: 1 },
        { text: 'Nicht zu viele Leckerli!', dann: 'Ja, ja. Das sagt meine Reitlehrerin auch immer.' },
        { text: 'Tschüs!' }] },
      { id: 'ben_hunger', wenn: { abStunde: 11, bisStunde: 14 }, text: 'Ist bald Mittag? Mein Bauch knurrt lauter als {pferd}.', antworten: [
        { text: 'Meiner auch!', herz: 1, dann: 'Dann essen wir gleich zusammen ein Brot auf der Bank.' },
        { text: 'Erst die Pferde, dann wir.', herz: 1, dann: 'Stimmt. Erst füttern, dann futtern!' }] },
      { id: 'ben_heu', text: 'Rate mal, wie viel Heu ein Pferd am Tag frisst!', antworten: [
        { text: 'Einen Eimer voll?', dann: 'Viel mehr! Ungefähr so viel, wie in eine ganze Schubkarre passt.' },
        { text: 'Eine Schubkarre voll?', herz: 1, dann: 'Genau! Woher weißt du das? Du bist ja ein Profi.' },
        { text: 'Tschüs!' }] },
      { id: 'ben_apfel', wenn: { jahreszeit: 'Herbst' }, text: 'Im Herbst fallen die Äpfel von den Bäumen. Das ist die beste Zeit im Jahr!', antworten: [
        { text: 'Für dich oder für die Pferde?', herz: 1, dann: 'Für uns alle! Ich teile gerecht. Meistens.' },
        { text: 'Aber nicht zu viele füttern!', dann: 'Nein, nein. Zwei am Tag, mehr nicht. Ehrenwort.' }] },
      { id: 'ben_witz', wenn: { herzen: 2 }, text: 'Kennst du den? Was ist klein, braun und galoppiert über die Wiese? Ein Pony-Keks!', antworten: [
        { text: 'Haha, der ist gut!', herz: 1, dann: 'Ich habe noch mehr. Aber die erzähle ich dir morgen.' },
        { text: 'Oh nein, Ben!', herz: 1, dann: 'Na gut, der war nicht so toll. Aber du hast gelacht!' }] }
    ],
    lina: [
      { id: 'lina_turnen', text: 'Guck mal, ich kann auf einem Bein stehen. Auf dem Pferd ist das viel schwerer!', antworten: [
        { text: 'Wow! Wie lange übst du schon?', herz: 1, dann: 'Seit zwei Jahren. Am Anfang bin ich immer runtergerutscht.' },
        { text: 'Hast du keine Angst?', herz: 1, dann: 'Nur ein bisschen. Das Pferd geht ja ganz ruhig im Kreis.' },
        { text: 'Tschüs!' }] },
      { id: 'lina_tipp', wenn: { herzen: 2 }, text: 'Mein Tipp fürs Voltigieren: Immer im Takt vom Pferd bleiben. Wie beim Tanzen!', antworten: [
        { text: 'Danke, das probiere ich!', herz: 1, dann: 'Sag mir, ob es geklappt hat!' }] },
      { id: 'lina_fahne', text: 'Die Fahne ist meine Lieblingsübung. Ein Arm nach vorn, ein Bein nach hinten, und dann ganz lang machen!', antworten: [
        { text: 'Wackelt das nicht?', herz: 1, dann: 'Doch, am Anfang sehr. Man muss den Bauch fest anspannen.' },
        { text: 'Das will ich auch können.', herz: 1, dann: 'Üb erst auf dem Boden. Dann auf dem Holzpferd. Dann klappt es auch oben.' },
        { text: 'Tschüs!' }] },
      { id: 'lina_musik', wenn: { herzen: 1 }, text: 'Beim Voltigieren läuft Musik. Welche würdest du nehmen?', antworten: [
        { text: 'Etwas Schnelles!', herz: 1, dann: 'Hui, dann muss das Pferd aber flott galoppieren!' },
        { text: 'Etwas Ruhiges.', herz: 1, dann: 'Schön. Dann sehen die Übungen aus wie ein Tanz.' }] },
      { id: 'lina_gruppe', wenn: { herzen: 3 }, einmal: true, text: 'Wir suchen noch jemanden für unsere Voltigiergruppe. Hättest du Lust?', antworten: [
        { text: 'Ja, unbedingt!', herz: 1, merker: 'lina_gruppe', dann: 'Super! Komm zur Voltigierhalle und zeig, was du kannst.' },
        { text: 'Ich überlege es mir.', dann: 'Kein Problem. Der Platz bleibt für dich frei.' }] }
    ],
    paul: [
      { id: 'paul_hufe', text: 'Wusstest du, dass ein Huf wächst wie ein Fingernagel? Darum kommt der Schmied.', antworten: [
        { text: 'Tut das dem Pferd weh?', herz: 1, dann: 'Nein, gar nicht. Wie Nägel schneiden. Nur lauter.' },
        { text: 'Das wusste ich nicht!', herz: 1, dann: 'Ich weiß noch mehr. Frag mich ruhig öfter!' },
        { text: 'Tschüs!' }] },
      { id: 'paul_eisen', wenn: { herzen: 2 }, text: 'Ein Hufeisen über der Tür bringt Glück. Aber nur, wenn die Öffnung nach oben zeigt!', antworten: [
        { text: 'Warum nach oben?', herz: 1, dann: 'Sonst fällt das Glück heraus. Sagt mein Opa.' }] },
      { id: 'paul_zaehne', text: 'Am Gebiss kann man sehen, wie alt ein Pferd ist. Die Zähne werden immer länger und schräger.', antworten: [
        { text: 'Putzen Pferde ihre Zähne?', herz: 1, dann: 'Nein. Aber einmal im Jahr kommt der Pferdezahnarzt und feilt sie glatt.' },
        { text: 'Du weißt aber viel!', herz: 1, dann: 'Ich lese jeden Abend in meinem Pferdebuch. Es hat dreihundert Seiten.' },
        { text: 'Tschüs!' }] },
      { id: 'paul_schlaf', text: 'Wusstest du, dass Pferde im Stehen schlafen können? Sie stellen ihre Knie einfach fest.', antworten: [
        { text: 'Legen sie sich nie hin?', herz: 1, dann: 'Doch, zum Träumen. Aber nur, wenn sie sich ganz sicher fühlen.' },
        { text: 'Das würde ich auch gern können.', herz: 1, dann: 'Ich auch! Dann könnte ich in der Schule schlafen.' }] },
      { id: 'paul_traktor', wenn: { herzen: 2 }, text: 'Der Traktor hinter dem Hofplatz hat vier Zylinder. Ich durfte schon mal auf dem Sitz sitzen!', antworten: [
        { text: 'Bist du auch gefahren?', herz: 1, dann: 'Nein, dafür bin ich noch zu klein. Aber ich weiß schon, wo die Bremse ist.' },
        { text: 'Pferde oder Traktoren?', dann: 'Pferde. Aber ganz knapp!' }] }
    ],
    // ----- Lottes Familie im Bauernhaus (js/familie.js). Nur Text, noch ohne Aufnahmen. -----
    mama: [
      { id: 'mama_morgen', wenn: { bisStunde: 11 }, text: 'Guten Morgen, {ich}! Schon so früh auf den Beinen? Du bist ja wie die Hühner.', antworten: [
        { text: 'Ich helfe gern im Stall.', herz: 1, dann: 'Das merken die Pferde. Und ich auch. Danke!' }, { text: 'Ich bin noch müde …', dann: 'Dann gibt es erst mal einen Kakao. Der weckt jeden auf.' }] },
      { id: 'mama_kochen', wenn: { abStunde: 11, bisStunde: 13 }, text: 'Ich koche für alle zusammen. Weißt du, wie viele Kartoffeln eine Familie mit Hunger schafft?', antworten: [
        { text: 'Zehn?', herz: 1, dann: 'Zehn? Die isst Papa ganz allein!' }, { text: 'Einen ganzen Sack!', herz: 1, dann: 'Fast! Du kennst uns schon ziemlich gut.' }] },
      { id: 'mama_backen', wenn: { abStunde: 14.7, bisStunde: 17 }, text: 'Heute ist Backtag. Mats nascht den halben Teig weg, wenn keiner aufpasst.', antworten: [
        { text: 'Ich passe auf!', herz: 1, dann: 'Wunderbar. Komm einfach zum Küchentisch, dann backen wir zusammen.' }, { text: 'Teig schmeckt auch gut!', herz: 1, dann: 'Psst! Sag das bloß nicht so laut.' }] },
      { id: 'mama_abend', wenn: { abStunde: 19.4 }, text: 'Wenn abends alle satt sind und die Pferde schnaufen, ist es hier am schönsten.', antworten: [
        { text: 'Hier ist es gemütlich.', herz: 1, dann: 'Das freut mich. Unsere Tür steht dir immer offen.' }, { text: 'Gute Nacht!', dann: 'Gute Nacht, {ich}. Träum etwas Schönes.' }] },
      { id: 'mama_lotte', text: 'Lotte erzählt den ganzen Tag von dir. Ihr zwei seid ja wie Pech und Schwefel!', antworten: [
        { text: 'Sie ist meine Freundin.', herz: 1, dann: 'Eine gute Freundin ist mehr wert als zehn goldene Pokale.' }, { text: 'Was heißt das?', dann: 'Dass ihr zusammenhaltet, egal was kommt.' }] },
      { id: 'mama_hof', text: 'Als ich klein war, stand hier nur ein einziges Pony im Stall. Es hieß Knödel.', antworten: [
        { text: 'Knödel?!', herz: 1, dann: 'Weil es so rund war! Es hat immer den Apfelbaum leer gefressen.' }, { text: 'Jetzt sind es viel mehr.', dann: 'Und jedes davon hat genauso viel Hunger wie Knödel.' }] }
    ],
    papa: [
      { id: 'papa_kaffee', wenn: { bisStunde: 8 }, text: 'Pssst. Vor dem ersten Kaffee kann ich nur nicken.', antworten: [
        { text: '(auch nicken)', herz: 1, dann: '(nickt sehr zufrieden zurück)' }, { text: 'Guten Morgen!', dann: 'Mmmorgen.' }] },
      { id: 'papa_witz', text: 'Kennst du den? Was ist braun, hat vier Beine und kann fliegen?', antworten: [
        { text: 'Ein Pferd mit Flügeln?', herz: 1, dann: 'Falsch! Ein Tisch. Das mit dem Fliegen war gelogen.' }, { text: 'Keine Ahnung!', dann: 'Ein Tisch! Das mit dem Fliegen habe ich nur gesagt, damit es schwerer wird.' }] },
      { id: 'papa_zeitung', wenn: { abStunde: 12 }, text: 'In der Zeitung steht, dass Pferde im Stehen schlafen. Das kann ich auch, sagt Lottes Mama.', antworten: [
        { text: 'Wirklich?', herz: 1, dann: 'Einmal, beim Abwaschen. Der Teller hat es nicht überlebt.' }, { text: 'Ich lieber im Bett.', dann: 'Du bist klüger als die Zeitung.' }] },
      { id: 'papa_regen', wenn: { wetter: 'regen' }, text: 'Bei Regen repariere ich die Zäune nur in Gedanken. Heute habe ich schon drei geschafft.', antworten: [
        { text: 'Sehr fleißig!', herz: 1, dann: 'Ja, ich bin auch schon ganz erschöpft.' }, { text: 'Und morgen?', dann: 'Morgen repariere ich sie noch mal. Aber mit Hammer.' }] },
      { id: 'papa_traktor', text: 'Mein Traktor ist älter als ich. Aber er springt morgens besser an.', antworten: [
        { text: 'Darf ich mal mitfahren?', herz: 1, dann: 'Bei der nächsten Heuernte brauche ich jemanden, der gut hupen kann.' }, { text: 'Hat er einen Namen?', herz: 1, dann: 'Er heißt Brummel. Und er hört genauso wenig wie Mats.' }] }
    ],
    oma: [
      { id: 'oma_turnier', text: 'Früher bin ich selbst Turniere geritten. Mein Pferd hieß Komet, und ich hatte einen Hut so groß wie ein Wagenrad.', antworten: [
        { text: 'Hast du gewonnen?', herz: 1, dann: 'Einmal! Und einmal ist der Hut schneller im Ziel gewesen als wir.' }, { text: 'War das schwer?', dann: 'Nur bis man merkt, dass das Pferd mithilft. Vergiss das nie.' }] },
      { id: 'oma_stricken', text: 'Ich stricke an einem Schal. Er ist schon so lang, dass ihn eine Giraffe tragen könnte.', antworten: [
        { text: 'Oder ein Pferd!', herz: 1, dann: 'Da hast du recht. {meins} würde er großartig stehen.' }, { text: 'Für wen ist er?', dann: 'Für Mats. Der wächst ja noch hinein.' }] },
      { id: 'oma_pflanzen', wenn: { bisStunde: 15 }, text: 'Pflanzen sind wie Pferde: Wenn man freundlich mit ihnen redet, wachsen sie besser.', antworten: [
        { text: 'Was sagst du ihnen?', herz: 1, dann: 'Ich sage: „Na, meine Schöne?“ Das hört jede gern.' }, { text: 'Wirklich?', dann: 'Probier es aus. Schaden tut es bestimmt nicht.' }] },
      { id: 'oma_mats', text: 'Mats hat mir gestern die Brille versteckt. Weißt du, wo sie war?', antworten: [
        { text: 'Im Kühlschrank?', herz: 1, dann: 'Ganz knapp daneben! In der Butterdose.' }, { text: 'Auf deiner Nase?', herz: 1, dann: 'Hihi! Das war vorgestern.' }] },
      { id: 'oma_abend', wenn: { abStunde: 18 }, text: 'Hörst du? Wenn es abends still wird, knackt das alte Haus. Es streckt sich, bevor es schlafen geht.', antworten: [
        { text: 'Wie ich!', herz: 1, dann: 'Genau. Und morgens steht es wieder ganz gerade da.' }, { text: 'Ist das nicht unheimlich?', dann: 'Ach was. Das Haus kennt uns alle beim Namen.' }] }
    ],
    mats: [
      { id: 'mats_turm', text: 'Ich hab einen Turm gebaut! Der geht bis zum Mond! Fast!', antworten: [
        { text: 'Toll! So hoch!', herz: 1, dann: 'Morgen bau ich noch einen Stein drauf. Dann ist er da!' }, { text: 'Wer wohnt da drin?', herz: 1, dann: 'Ein Pferd. Und ein Drache. Die sind Freunde.' }] },
      { id: 'mats_gross', text: 'Wenn ich groß bin, werd ich Pferd!', antworten: [
        { text: 'Du meinst Reiter?', dann: 'Nein! Pferd!' }, { text: 'Dann reite ich auf dir!', herz: 1, dann: 'Hüüüaaa! Aber nur, wenn ich Kekse krieg.' }] },
      { id: 'mats_kekse', wenn: { abStunde: 14 }, text: 'Weißt du, wo Mama die Kekse versteckt? In der roten Dose! Das ist geheim!', antworten: [
        { text: 'Ich verrate nichts.', herz: 1, dann: 'Gut. Dann bist du jetzt in meiner Bande.' }, { text: 'Das weiß doch jeder!', dann: 'Oh.' }] },
      { id: 'mats_lotte', text: 'Lotte ist schon dreizehn. Das ist fast hundert.', antworten: [
        { text: 'Nicht ganz!', dann: 'Aber ganz schön viel. Ich kann bis zwanzig zählen. Fast.' }, { text: 'Und wie alt bist du?', herz: 1, dann: 'So viele! (Er hält alle fünf Finger hoch.)' }] },
      { id: 'mats_regen', wenn: { wetter: 'regen' }, text: 'Draußen sind Pfützen! Mama sagt, ich darf nicht. Aber meine Gummistiefel sagen, ich darf.', antworten: [
        { text: 'Hör lieber auf Mama.', dann: 'Manno. Die Gummistiefel sind viel netter.' }, { text: 'Gummistiefel sind schlau.', herz: 1, dann: 'Hihihi! Das sag ich Mama!' }] }
    ],
    lotte: [
      // Lotte als Wegweiserin (seit 29.12.2026): an jedem Wochentag weiß sie, was heute los ist. Nur Text, noch ohne Aufnahme.
      // Kommt jeden Tag einmal zuerst, bis man auf der Insel war oder den Weg kennt (wo der Hafen liegt: js/hafen.js)
      { id: 'lotte_hafen', wenn: { abTag: 2, ohneInsel: true, ohneMerker: 'hafenweg' }, text: 'Kennst du schon den Hafen? Von dort fährt eine Fähre zur Insel der Wildpferde!', antworten: [
        { text: 'Wie komme ich da hin?', herz: 1, merker: 'hafenweg', dann: 'Aus dem Südtor raus, an der Landstraße nach rechts und über die Brücke. Dahinter der erste Feldweg links. Auf der Landkarte ist es die ⛴️.', tun: function () { HAFEN.fuehre(); } }, { text: 'Später vielleicht.', merker: 'hafenweg', dann: 'Am Südtor steht ein Schild. Da kannst du jederzeit nachsehen.' }] },
      { id: 'lotte_geburtstag', wenn: { abTag: 2, bisStunde: 18, ohneMerker: 'gebfrage' }, text: 'Sag mal, {ich}, wann hast du eigentlich Geburtstag? Ich möchte mit dir feiern, mit Torte und Topfschlagen!', antworten: [
        { text: '🎂 Au ja, feiern wir!', herz: 1, merker: 'gebfrage', dann: 'Super! Dann sag mir, wie viele Kerzen auf die Torte kommen.', tun: function () { GEBURTSTAG.fragen(); } }, { text: 'Das verrate ich später.', merker: 'gebfrage', dann: 'Na gut. Am langen Tisch vor unserem Haus kannst du dein Fest jederzeit planen.' }] },
      { id: 'lotte_mo', wenn: { wochentag: 'Montag', bisStunde: 18 }, text: 'Montags ist Markttag in den Dörfern! In Lindenau gibt es Kuchen, in Eichfelde die Sattlerei. Bringst du uns etwas mit?', antworten: [
        { text: 'Mache ich!', herz: 1, dann: 'Super! Die Märkte findest du auf der Landkarte, da ist ein kleiner Korb.' }, { text: 'Mal sehen.', dann: 'Kein Stress. Der Markt läuft ja nicht weg.' }] },
      { id: 'lotte_di', wenn: { wochentag: 'Dienstag', bisStunde: 17 }, text: 'Dienstag ist Backtag! Heute Nachmittag macht Mama Kekse. Wenn du hilfst, darfst du die schönsten verzieren.', antworten: [
        { text: 'Ich komme in die Küche!', herz: 1, dann: 'Ab kurz vor drei am Küchentisch im Bauernhaus. Ich nehme die Stern-Form!' }, { text: 'Hebt mir einen auf!', dann: 'Na gut. Aber nur einen.' }] },
      { id: 'lotte_mi', wenn: { wochentag: 'Mittwoch', bisStunde: 21 }, text: 'Heute ist Fest in Lindenau! Ab zwei Uhr auf dem Marktplatz, mit Musik und Tanzen. Wer früher kommt, kann beim Aufbauen helfen.', antworten: [
        { text: 'Da komme ich hin!', herz: 1, dann: 'Juhu! Ich bin an der Bühne. Den Weg zeigt dir die Landkarte.' }, { text: 'Wo ist das?', dann: 'In der Altstadt von Lindenau, am Brunnen. Über die Zufahrt hinaus, die Landkarte zeigt dir den Weg.' }] },
      { id: 'lotte_do', wenn: { wochentag: 'Donnerstag', bisStunde: 17 }, text: 'Donnerstags braucht Frau Hollmann im Gestüt immer Hilfe. Füttern, misten, longieren. Sie zahlt gut!', antworten: [
        { text: 'Dann fahre ich hin.', herz: 1, dann: 'Grüß die Hengste von mir! Nordstern mag es, wenn man ihn hinter den Ohren krault.' }, { text: 'Wie komme ich hin?', dann: 'Zu Pferd, mit dem Rad oder mit dem Wagen neben der Zufahrt. Das Gestüt liegt im Nordosten.' }] },
      { id: 'lotte_fr', wenn: { wochentag: 'Freitag', bisStunde: 16 }, text: 'Freitag ist Eis-Tag! Ab Mittag sitze ich in der Eisdiele Schleck in Lindenau. Kommst du auch?', antworten: [
        { text: 'Au ja, Eis!', herz: 1, dann: 'Ich halte dir einen Platz frei. Nimm Himbeere, das ist das beste!' }, { text: 'Vielleicht später.', dann: 'Bis vier bin ich bestimmt dort.' }] },
      { id: 'lotte_sa', wenn: { wochentag: 'Samstag', bisStunde: 16 }, text: 'Warst du schon bei den Wildpferden? Im Südwesten am Fluss liegt der Hafen, am Südtor steht ein Schild. Fährmann Hinnerk bringt dich zur Insel.', antworten: [
        { text: 'Da will ich hin!', herz: 1, dann: 'Geh ganz leise und nimm Äpfel mit. Dann kommen sie jeden Tag ein Stück näher.' }, { text: 'Kommst du mit?', dann: 'Ich muss heute mein Zimmer aufräumen. Aber erzähl mir alles!' }] },
      { id: 'lotte_party', wenn: { wochentag: 'Samstag', abStunde: 9, bisStunde: 20 }, text: 'Heute ist Samstag! Magst du bei mir übernachten? Mit Matratze, Taschenlampe und Gruselgeschichten!', antworten: [
        { text: 'Au ja, eine Party!', herz: 1, dann: 'Juhu! Komm nach dem Abendbrot nach oben in mein Zimmer. Den Schlafanzug bekommst du von mir.' },
        { text: 'Ein andermal gern.', dann: 'Macht nichts. Nach dem Abendbrot kannst du immer hochkommen, wenn du Lust hast.' }] },
      { id: 'lotte_fohlen', wenn: { fohlen: true }, text: '{fohlen} wächst so schnell! Hast du heute schon nach ihm geschaut?', antworten: [
        { text: 'Ja, gerade eben!', herz: 1, dann: 'Super. Es freut sich immer, wenn du kommst.' },
        { text: 'Mache ich gleich.', dann: 'Es steht meistens auf der Weide hinter dem Stall.' }] },
      { id: 'lotte_hof', text: 'Ich wohne hier auf dem Hof. Morgens wecken mich die Pferde mit ihrem Wiehern.', antworten: [
        { text: 'Das ist bestimmt schön!', herz: 1, dann: 'Ja. Nur am Sonntag könnten sie länger schlafen.' },
        { text: 'Tschüs!' }] },
      { id: 'lotte_flasche', wenn: { fohlen: true }, text: 'Beim Fläschchen musst du die Flasche schön schräg halten. Dann schluckt das Fohlen keine Luft.', antworten: [
        { text: 'Danke für den Tipp!', herz: 1, dann: 'Gern. Und danach kraulst du es am Hals, das mag es am liebsten.' },
        { text: 'Trinkt es immer alles aus?', dann: 'Meistens. Wenn nicht, ist es einfach satt. Das ist nicht schlimm.' }] },
      { id: 'lotte_abend', wenn: { abStunde: 17 }, text: 'Abends gehe ich noch einmal durch den Stall und sage allen Pferden gute Nacht.', antworten: [
        { text: 'Darf ich mal mitkommen?', herz: 1, dann: 'Na klar. Aber leise, die ersten dösen dann schon.' },
        { text: 'Antworten sie dir?', herz: 1, dann: 'Manche schnauben. Ich glaube, das heißt gute Nacht.' }] },
      { id: 'lotte_herde', wenn: { wetter: 'trocken' }, text: 'Hast du gesehen? Wenn einer auf der Koppel losgaloppiert, rennen alle anderen mit.', antworten: [
        { text: 'Warum machen sie das?', herz: 1, dann: 'Pferde sind Herdentiere. Zusammen fühlen sie sich sicher. Und es macht ihnen Spaß!' },
        { text: 'Sogar das Fohlen!', herz: 1, dann: 'Ja! Es ist noch wackelig, aber es will immer vorne dabei sein.' }] },
      { id: 'lotte_ferien', wenn: { herzen: 2 }, text: 'Bald kommen wieder Ferienkinder auf den Hof. Dann ist hier richtig was los!', antworten: [
        { text: 'Ich freue mich schon!', herz: 1, dann: 'Ich mich auch. Vielleicht findest du ja neue Freunde.' },
        { text: 'Wo schlafen die denn?', dann: 'Im Heuhotel über dem Stall. Das ist das Gemütlichste, was es gibt.' }] }
    ],
    mia: [
      { id: 'mia_rad', text: 'Ich komme jeden Tag mit dem Rad. Bergauf ist es anstrengend, aber heim geht es von allein!', antworten: [
        { text: 'Wie weit ist es denn?', herz: 1, dann: 'Drei Kilometer. Dafür bin ich abends richtig müde.' },
        { text: 'Tschüs!' }] },
      { id: 'mia_ausritt', text: 'Am liebsten reite ich aus. Einfach los, ohne Plan, und schauen, wohin der Weg führt.', antworten: [
        { text: 'Verirrst du dich nie?', herz: 1, dann: 'Einmal fast. Aber Pferde finden immer nach Hause. Die riechen ihren Stall!' },
        { text: 'Das mache ich auch gern.', herz: 1, dann: 'Dann treffen wir uns bestimmt mal an der Mühle.' },
        { text: 'Tschüs!' }] },
      { id: 'mia_picknick', wenn: { herzen: 2, wetter: 'trocken' }, text: 'Am See gibt es eine Stelle, die ist wie gemacht für ein Picknick. Mit Blick aufs Wasser!', antworten: [
        { text: 'Was packst du ein?', herz: 1, dann: 'Brote für mich und Möhren für mein Pferd. Jeder bekommt, was er mag.' },
        { text: 'Die suche ich mal.', herz: 1, dann: 'Reite einfach am Ufer entlang. Du erkennst sie an der großen Weide.' }] }
    ],
    // ---------- Die Ferienkinder ----------
    gast: [
      { id: 'gast_ankunft', wenn: { gastTag: 1, wieder: false }, text: 'Hallo! Wir sind gerade mit dem Bus gekommen. Wohnst du hier auf dem Hof?', antworten: [
        { text: 'Ja! Herzlich willkommen!', herz: 1, dann: 'Danke! Ich bin schon ganz aufgeregt. So viele Pferde!' },
        { text: 'Soll ich dir etwas zeigen?', herz: 1, dann: 'Oh ja! Wo sind denn die Pferde, wenn sie nicht im Stall stehen?', weiterText: 'Auf der Koppel hinter dem Stall.', folge: 'gast_ankunft2' },
        { text: 'Tschüs!' }] },
      { id: 'gast_ankunft2', nurFolge: true, text: 'Hinter dem Stall? Da gehe ich nachher gleich hin. Danke, {ich}!', antworten: [
        { text: 'Gern! Viel Spaß bei uns.', herz: 1 }] },
      { id: 'gast_wieder', wenn: { gastTag: 1, wieder: true }, text: '{ich}! Ich bin wieder da! Ich habe mich die ganze Busfahrt auf den Hof gefreut.', antworten: [
        { text: 'Schön, dass du wieder da bist!', herz: 1, dann: 'Ich habe allen zu Hause von dir und den Pferden erzählt.' },
        { text: 'Hier hat sich viel getan!', herz: 1, dann: 'Echt? Dann musst du mir alles erzählen!' }] },
      { id: 'gast_abschied', wenn: { gastTag: 3, abStunde: 12 }, text: 'Heute Nachmittag holt uns der Bus ab. Ich will noch gar nicht weg!', antworten: [
        { text: 'Du kommst doch bald wieder, oder?', herz: 1, dann: 'Ganz bestimmt! In den nächsten Ferien bin ich wieder da.' },
        { text: 'Ich werde dich vermissen.', herz: 1, dann: 'Ich dich auch, {ich}. Pass gut auf die Pferde auf!' },
        { text: 'Gute Heimreise!', dann: 'Danke! Ich winke dir aus dem Bus.' }] },
      { id: 'gast_fohlen', wenn: { fohlen: true, wetter: 'trocken' }, text: 'Ich habe vorhin {fohlen} gesehen. Die Beine sind ja länger als der ganze Bauch!', antworten: [
        { text: 'Damit kann es schon richtig rennen.', herz: 1, dann: 'Das habe ich gesehen! Es ist über die halbe Koppel gesaust.' },
        { text: 'Abends kommt es in seine Box.', herz: 1, dann: 'Darf ich dann zuschauen? Ich bin auch ganz leise.' }] },
      { id: 'gast_frage_huf', text: 'Darf ich dich etwas fragen? Tut es den Pferden weh, wenn man ihnen die Hufe auskratzt?', antworten: [
        { text: 'Nein, das ist wie Fingernägel putzen.', herz: 1, dann: 'Ach so! Dann traue ich mich morgen vielleicht auch mal.' },
        { text: 'Nein. Aber man muss vorsichtig sein.', herz: 1, dann: 'Das merke ich mir. Immer schön langsam.' }] },
      { id: 'gast_frage_schlaf', wenn: { herzen: 1 }, text: 'Stimmt es, dass Pferde im Stehen schlafen?', antworten: [
        { text: 'Ja, sie dösen im Stehen.', herz: 1, dann: 'Und sie fallen nicht um? Das möchte ich auch können!' },
        { text: 'Ja. Für den tiefen Schlaf legen sie sich aber hin.', herz: 1, dann: 'Das wusste ich nicht. Du weißt aber viel über Pferde!' }] },
      { id: 'gast_regen', wenn: { wetter: 'regen' }, text: 'Bei uns zu Hause bleibe ich bei Regen drinnen. Hier ist es sogar im Stall schön.', antworten: [
        { text: 'Hör mal, wie die Pferde kauen.', herz: 1, dann: 'Stimmt! Das klingt richtig gemütlich.' },
        { text: 'Gleich scheint wieder die Sonne.', dann: 'Hoffentlich! Ich will noch zur Koppel.' }] },
      { id: 'gast_abend', wenn: { abStunde: 17 }, text: 'Heute Abend dürfen wir im Wohnhaus noch eine Geschichte hören. Dann schlafe ich bestimmt sofort ein.', antworten: [
        { text: 'Was war heute am schönsten?', herz: 1, dann: 'Alles! Aber am allerschönsten waren die weichen Pferdenasen.' },
        { text: 'Schlaf gut!', herz: 1, dann: 'Du auch, {ich}. Bis morgen!' }] },
      { id: 'gast_meins', wenn: { herzen: 1 }, text: 'Ist {meins} wirklich dein eigenes Pferd? Du hast es gut!', antworten: [
        { text: 'Ja. Ich kümmere mich jeden Tag darum.', herz: 1, dann: 'Jeden Tag? Auch wenn es regnet? Das ist ganz schön viel Arbeit.' },
        { text: 'Willst du es mal streicheln?', herz: 1, dann: 'Darf ich? Ich bin auch ganz vorsichtig!' }] },
      { id: 'gast_hallo', text: 'Hallo {ich}! Hier gibt es so viel zu sehen.', antworten: [
        { text: 'Was gefällt dir am besten?', herz: 1, dann: 'Dass man die Pferde überall hört. Sogar nachts im Bett!' },
        { text: 'Tschüs!' }] }
    ],
    frieda: [
      { id: 'frieda_stadt', text: 'In der Stadt sehe ich nie Pferde. Ich habe noch nie eins gestreichelt!', antworten: [
        { text: 'Dann wird es Zeit!', herz: 1, dann: 'Meinst du? Vielleicht fange ich mit einem ganz kleinen an.' },
        { text: 'Halte ihm die flache Hand hin.', herz: 1, dann: 'Die flache Hand. Gut. Und dann schnuppert es daran?' }] },
      { id: 'frieda_mut', wenn: { herzen: 2 }, text: 'Weißt du was? Ich habe heute ein Pferd an der Nase gestreichelt. Sie ist ganz weich!', antworten: [
        { text: 'Das war mutig von dir!', herz: 1, dann: 'Mein Herz hat ganz laut geklopft. Aber jetzt will ich es wieder tun.' },
        { text: 'Wie Samt, oder?', herz: 1, dann: 'Genau! Wie das Samtkissen von meiner Oma.' }] }
    ],
    tom: [
      { id: 'tom_traktor', text: 'Habt ihr den Traktor gesehen? Der ist riesig! Darf man damit fahren?', antworten: [
        { text: 'Nur die Großen.', dann: 'Schade. Dann schaue ich ihn mir wenigstens ganz genau an.' },
        { text: 'Der bringt das Heu vom Feld.', herz: 1, dann: 'Für die Pferde? Dann ist er ja der wichtigste Mitarbeiter auf dem Hof!' }] },
      { id: 'tom_meer', wenn: { herzen: 1 }, text: 'Ich wohne am Meer. Da reiten manchmal Leute am Strand entlang, bis ins Wasser.', antworten: [
        { text: 'Das möchte ich auch mal!', herz: 1, dann: 'Dann besuchst du mich. Ich zeige dir die beste Stelle.' },
        { text: 'Mögen Pferde Wellen?', herz: 1, dann: 'Manche schon. Die planschen wie kleine Kinder.' }] }
    ],
    nele: [
      { id: 'nele_malen', text: 'Ich male gerade alle Pferde vom Hof in meinen Block. Pferdebeine sind so schwer zu malen!', antworten: [
        { text: 'Zeigst du mir ein Bild?', herz: 1, tun: function () { MALBILD.versprich(); }, dann: 'Erst wenn es fertig ist. Dann bekommst du das schönste.' },
        { text: 'Welches Pferd malst du zuerst?', herz: 1, dann: 'Das mit der weißen Blesse. Die sieht aus wie ein Blitz.' }] },
      { id: 'nele_berge', wenn: { herzen: 1 }, text: 'Bei uns in den Bergen tragen die Pferde im Sommer Glocken, damit man sie auf der Alm wiederfindet.', antworten: [
        { text: 'Das klingt bestimmt schön.', herz: 1, dann: 'Ja! Abends hört man sie über das ganze Tal.' },
        { text: 'Laufen sie dort einfach frei herum?', herz: 1, dann: 'Den ganzen Sommer lang. Im Herbst holen wir sie wieder ins Tal.' }] }
    ],
    carla: [
      { id: 'carla_fragen', text: 'Ich habe ein Heft mit hundert Fragen über Pferde mitgebracht. Frage eins: Wie viel frisst ein Pferd am Tag?', antworten: [
        { text: 'Viel Heu, einen ganzen Arm voll und mehr.', herz: 1, dann: 'Das schreibe ich auf. Und dazu Hafer und Möhren, oder?' },
        { text: 'Es frisst fast den ganzen Tag.', herz: 1, dann: 'Den ganzen Tag essen! Das würde mir auch gefallen.' }] },
      { id: 'carla_wasser', wenn: { herzen: 1 }, text: 'Frage siebzehn: Wie viel trinkt ein Pferd? Ich habe am Trog zugeschaut und nicht mehr mitzählen können.', antworten: [
        { text: 'Mehrere Eimer am Tag.', herz: 1, dann: 'Mehrere Eimer! Kein Wunder, dass der Trog so groß ist.' },
        { text: 'Im Sommer noch viel mehr.', herz: 1, dann: 'Logisch. Wenn es heiß ist, habe ich auch mehr Durst.' }] }
    ],
    oskar: [
      { id: 'oskar_gross', text: 'Die Pferde sind so groß. Ich bleibe lieber ein Stück weg. Bist du gar nicht ängstlich?', antworten: [
        { text: 'Am Anfang war ich es auch.', herz: 1, dann: 'Wirklich? Und jetzt reitest du sogar. Dann schaffe ich das vielleicht auch.' },
        { text: 'Sie sind groß, aber ganz sanft.', herz: 1, dann: 'Sanft … Das eine hat mich vorhin so lieb angeschaut.' }] },
      { id: 'oskar_huhn', text: 'Die Hühner mag ich am liebsten. Die sind genau richtig groß für mich.', antworten: [
        { text: 'Die legen jeden Tag Eier.', herz: 1, dann: 'Jeden Tag eins? Dann suche ich morgen früh gleich danach.' },
        { text: 'Und der Hofhund?', herz: 1, dann: 'Der ist auch nett. Er hat mir die Hand abgeschleckt.' }] }
    ],
    jule: [
      { id: 'jule_island', text: 'Zu Hause reite ich ein Islandpferd. Das kann den Tölt. Da sitzt man ganz ruhig, obwohl es schnell geht.', antworten: [
        { text: 'Was ist der Tölt?', herz: 1, dann: 'Eine Gangart extra. Die Füße machen tack-tack-tack-tack, ganz gleichmäßig.' },
        { text: 'Sind Islandpferde klein?', herz: 1, dann: 'Klein, aber ganz stark. Und im Winter haben sie ein Fell wie ein Teddy.' }] },
      { id: 'jule_strand', wenn: { herzen: 1 }, text: 'Auf unserer Insel reiten wir bei Ebbe über den Strand. Dann spritzt das Wasser bis zu den Ohren.', antworten: [
        { text: 'Hier kannst du durch den Bach reiten.', herz: 1, dann: 'Gibt es hier einen Bach? Den muss ich mir ansehen!' },
        { text: 'Das klingt wunderbar.', herz: 1, dann: 'Ist es auch. Aber euer Hof gefällt mir fast genauso gut.' }] }
    ],
    '*': [
      { id: 'alle_regen', wenn: { wetter: 'regen' }, text: 'So ein Wetter! Die Pferde stehen lieber trocken. Ich auch.', antworten: [
        { text: 'Ich mag Regen.', herz: 1, dann: 'Dann bist du mutiger als ich!' },
        { text: 'Hoffentlich hört es bald auf.', herz: 1, dann: 'Bestimmt. Danach riecht der Hof immer so gut.' }] },
      { id: 'alle_abend', wenn: { abStunde: 18 }, text: 'Bald ist Feierabend. War das ein schöner Tag auf dem Hof?', antworten: [
        { text: 'Ja, richtig schön!', herz: 1, dann: 'Finde ich auch. Bis morgen, {ich}!' },
        { text: 'Ich bin ganz schön müde.', herz: 1, dann: 'Dann schlaf gut. Die Pferde auch.' }] },
      { id: 'alle_wochenende', wenn: { wochenende: true }, text: 'Endlich Wochenende! Da ist auf dem Hof am meisten los.', antworten: [
        { text: 'Was machst du heute?', herz: 1, dann: 'Erst reiten, dann helfe ich beim Füttern.' },
        { text: 'Tschüs!' }] },
      { id: 'alle_meins', text: 'Wie geht es {meins}? Ihr zwei seid oft zusammen unterwegs.', antworten: [
        { text: 'Gut! Wir üben fleißig.', herz: 1, dann: 'Das sieht man. {meins} schaut dir schon hinterher.' },
        { text: 'Und wie geht es {pferd}?', herz: 1, dann: 'Prima! Danke, dass du fragst.' },
        { text: 'Tschüs!' }] },
      { id: 'alle_morgen', wenn: { bisStunde: 9, wetter: 'trocken' }, text: 'Guten Morgen! So früh riecht der Hof nach frischem Heu.', antworten: [
        { text: 'Guten Morgen! Gut geschlafen?', herz: 1, dann: 'Wie ein Murmeltier. Und jetzt freue ich mich auf die Pferde.' },
        { text: 'Ich bin noch müde.', dann: 'Das vergeht gleich. Spätestens beim Ausmisten!' }] },
      { id: 'alle_gewitter', wenn: { wetter: 'gewitter' }, text: 'Hast du den Donner gehört? Gut, dass die Pferde im Stall sind.', antworten: [
        { text: 'Haben sie Angst?', herz: 1, dann: 'Ein bisschen. Darum bleiben wir bei ihnen und reden ruhig mit ihnen.' },
        { text: 'Ich mag Gewitter nicht.', herz: 1, dann: 'Hier drin kann uns nichts passieren. Es zieht bald vorbei.' }] },
      { id: 'alle_koppel', wenn: { wetter: 'trocken', abStunde: 10, bisStunde: 17 }, text: 'Die Pferde stehen heute auf der großen Koppel. Da haben sie richtig viel Platz zum Toben.', antworten: [
        { text: 'Da gehe ich gleich hin!', herz: 1, dann: 'Folge einfach dem Wegweiser neben dem Stall.' },
        { text: 'Tschüs!' }] },
      { id: 'alle_hallo', text: 'Hallo {ich}! Schön, dass du da bist.', antworten: [
        { text: 'Hallo! Was machst du gerade?', herz: 1, dann: 'Ich kümmere mich um {pferd}. Es gibt immer etwas zu tun.' },
        { text: 'Tschüs!' }] }
    ]
  };

  // ---------- Passt eine Bedingung gerade? ----------
  // wenn = { wetter: 'regen' | 'trocken' | 'gewitter', abStunde, bisStunde, abTag, wochentag: 'Samstag', wochenende: true,
  //          jahreszeit: 'Sommer', herzen: 2 (so viele Herzen bei dieser Person), merker: 'name', ohneMerker: 'name', fohlen: true,
  //          gastTag: 1 (Ferienkinder: 1 = Ankunft, 3 = Abreise), gast: 'tom' (ist gerade zu Besuch), wieder: true (kennt man von früher) }
  function passt(wenn, wer) {
    if (!wenn) return true;
    var st = KALENDER.stunde(), regen = typeof WETTER !== 'undefined' && WETTER.regnet();
    if (wenn.wetter === 'regen' && !regen) return false;
    if (wenn.wetter === 'trocken' && regen) return false;
    if (wenn.wetter === 'gewitter' && !(typeof WETTER !== 'undefined' && WETTER.gewitter())) return false;
    if (wenn.abStunde !== undefined && st < wenn.abStunde) return false;
    if (wenn.bisStunde !== undefined && st >= wenn.bisStunde) return false;
    if (wenn.abTag !== undefined && KALENDER.tag() < wenn.abTag) return false;
    if (wenn.wochentag && [].concat(wenn.wochentag).indexOf(KALENDER.wochentag()) < 0) return false;
    if (wenn.wochenende !== undefined && KALENDER.wochenende() !== !!wenn.wochenende) return false;
    if (wenn.jahreszeit && [].concat(wenn.jahreszeit).indexOf(KALENDER.jahreszeit()) < 0) return false;
    if (wenn.herzen !== undefined && (!wer || PERSONEN.herzen(wer) < wenn.herzen)) return false;
    if (wenn.merker && !(d.merker && d.merker[wenn.merker])) return false;
    if (wenn.ohneMerker && d.merker && d.merker[wenn.ohneMerker]) return false;
    if (wenn.ohneInsel && d.insel && d.insel.besuche) return false;          // war noch nie auf der Insel (js/insel.js)
    if (wenn.fohlen !== undefined && !!d.fohlen !== !!wenn.fohlen) return false;
    // Ferienkinder (js/ferienkinder.js): gastTag = der wievielte Tag des Besuchs, gast = dieses Kind ist gerade zu Besuch, wieder = man kennt sich von früher
    var F = typeof FERIEN !== 'undefined' ? FERIEN : null;
    if (wenn.gastTag !== undefined && (!F || [].concat(wenn.gastTag).indexOf(F.besuchsTag()) < 0)) return false;
    if (wenn.gast && !(F && F.istDa(wenn.gast))) return false;
    if (wenn.wieder !== undefined && !!(F && wer && F.wieder(wer)) !== !!wenn.wieder) return false;
    return true;
  }

  // ---------- Platzhalter in den Texten ----------
  // Wer gerade kein Pflegepferd hat (Lotte, Mia oder das Kind, dessen Pferd jetzt dir gehört),
  // erzählt vom Schulpony Mücke. Ein Name passt in jeden Satz, "mein Pferd" nicht ("mit mein Pferd").
  var OHNE_PFERD = 'Mücke';
  function pflegePferd(wer) {
    var b = PERSONEN.brief(wer), liste = PFERDE.alle(function (p) { return p.imStall && b && p.besitzer === b.name; });
    return liste.length ? liste[0].name : OHNE_PFERD;
  }
  function fuelle(text, wer) {
    var ich = typeof SPEICHER !== 'undefined' && SPEICHER.ich() ? SPEICHER.ich().name : 'du';
    var meins = PFERDE.hol(STAND.meins());
    return String(text || '').replace(/\{ich\}/g, ich).replace(/\{pferd\}/g, pflegePferd(wer))
      .replace(/\{meins\}/g, meins ? meins.name : 'dein Pferd').replace(/\{fohlen\}/g, d.fohlen && d.fohlen.name ? d.fohlen.name : 'das Fohlen')
      .replace(/^./, function (c) { return c.toUpperCase(); });     // „das Fohlen wächst …“ am Satzanfang groß
  }

  // ---------- Welches Gespräch kommt dran? ----------
  // Das, was passt und am längsten nicht mehr dran war. Eigene Gespräche der Person gehen vor.
  function waehle(wer) {
    var s = PERSONEN.stand(wer);
    s.gehoert = s.gehoert || {};
    function kandidaten(liste) { return (liste || []).filter(function (g) { return passt(g.wenn, wer) && !g.nurFolge && !(g.einmal && s.gehoert[g.id]); }); }
    var eigene = kandidaten(GESPRAECHE[wer]), alle = kandidaten(GESPRAECHE['*']);
    // Lottes Familie kennt keine Pflegepferde: Die Gespräche für alle passen nicht zu ihr
    if ((PERSONEN.brief(wer) || {}).rolle === 'familie') alle = [];
    // Ferienkinder haben zusammen die Liste 'gast'. Die Gespräche für alle passen nicht zu ihnen (sie haben kein Pflegepferd und kennen den Hof noch nicht).
    if ((PERSONEN.brief(wer) || {}).rolle === 'gast') { eigene = eigene.concat(kandidaten(GESPRAECHE.gast)); alle = []; }
    // Der einfache Gruß 'alle_hallo' ist nur der Notnagel
    var pool = eigene.concat(alle.filter(function (g) { return g.id !== 'alle_hallo'; }));
    if (!pool.length) pool = alle;
    if (!pool.length) return null;
    pool.sort(function (a, b) { return (s.gehoert[a.id] || 0) - (s.gehoert[b.id] || 0); });
    // unter den am längsten nicht gehörten: eigene mit Bedingung zuerst (die sind besonderer)
    var aelteste = s.gehoert[pool[0].id] || 0;
    var beste = pool.filter(function (g) { return (s.gehoert[g.id] || 0) === aelteste; });
    beste.sort(function (a, b) { return (b.wenn ? 1 : 0) + (eigene.indexOf(b) >= 0 ? 2 : 0) - (a.wenn ? 1 : 0) - (eigene.indexOf(a) >= 0 ? 2 : 0); });
    return beste[0];
  }

  // ---------- Vorlesen ----------
  // Es sprechen nur Aufnahmen (sprache/<person>/<name>.mp3, Liste SPRACHE in sprache/sprache.js).
  // Die Stimme des Geräts spricht nie (Kristian am 02.12.2026: „keine rohe Computerstimme mehr“).
  // Gibt es zu einem Satz keine Aufnahme, bleibt es still und der Satz steht nur in der Blase.
  var VOR_NAME = 'reitturnier_vorlesen', vorlesen = false, ton = null, tonIch = null;
  var ICH_WARTEN = 5;             // so lange wartet die Person höchstens, bis deine Antwort zu Ende ist
  try { vorlesen = localStorage.getItem(VOR_NAME) === '1'; } catch (e) { /* egal */ }
  function halt(t) { if (t) { try { t.pause(); } catch (e) { /* egal */ } } }
  // alles = auch deine eigene Antwort anhalten (sonst darf sie zu Ende sprechen)
  function stumm(alles) {
    halt(ton); ton = null;
    if (alles) { halt(tonIch); tonIch = null; }
  }
  function liste() { return typeof SPRACHE !== 'undefined' && SPRACHE ? SPRACHE : {}; }
  // Welche Aufnahme passt zu diesem Satz? (oder null)
  var nachText = null;
  function aufnahme(text, schluessel, wer) {
    var L = liste(), name = wer + '/' + schluessel;
    // genau dieser Satz (heißt ein Pferd inzwischen anders, passt er nicht mehr)
    if (L[name] === text) return name;
    // mit ~ am Ende: derselbe Satz für Kinder ohne Pflegepferd (dann mit "Mücke")
    if (L[name + '~'] === text) return name + '~';
    // Sätze mit deinem Namen oder dem Namen deines Pferdes: die Aufnahme ohne den Namen
    if (L[name + '_ohne']) return name + '_ohne';
    // sonst irgendeine Aufnahme dieser Person mit genau diesem Satz (Diebstahl: die Sätze werden zusammengesetzt)
    if (!nachText) { nachText = {}; Object.keys(L).forEach(function (k) { nachText[k.split('/')[0] + '|' + L[k]] = k; }); }
    return nachText[wer + '|' + text] || null;
  }
  // schluessel = Name der Aufnahme (zum Beispiel 'emma_sprung' oder 'emma_sprung_1' für die Antwort auf die zweite Auswahl)
  function liesVor(text, schluessel, wer) {
    stumm();
    if (!vorlesen || !text) return;
    var name = aufnahme(text, schluessel, wer);
    if (!name) return;
    try {
      var t = ton = new Audio('sprache/' + name + '.mp3');
      t.onerror = function () { if (ton === t) ton = null; };
      var los = function () { if (ton !== t || t.gestartet) return; t.gestartet = true; var p = t.play(); if (p && p.catch) p.catch(function () { /* egal */ }); };
      // Sprichst du gerade selbst noch? Dann kurz warten, bis du fertig bist (höchstens ICH_WARTEN Sekunden).
      var I = tonIch;
      if (I && !I.ended) {
        I.addEventListener('ended', function () { setTimeout(los, 250); }, { once: true });
        I.addEventListener('error', los, { once: true });
        setTimeout(los, ICH_WARTEN * 1000);
      } else los();
    } catch (e) { /* dann eben still */ }
  }

  // ---------- Deine eigene Stimme ----------
  // Deine Antworten sind auch aufgenommen: als Mädchen mit der Stimme Jessica (sprache/ich_m/),
  // als Junge mit Charlie (sprache/ich_j/). Kristian am 02.12.2026: „mädchen jessica, junge charlie“.
  // Der Name der Datei kommt aus dem Text der Antwort; dieselbe Rechnung steht in tools/sprache.mjs (ichName).
  function ohneBild(t) { return String(t).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim(); }
  function ichName(t) {
    t = ohneBild(t);
    var h = 5381, i;
    for (i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    var kurz = t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28);
    return (kurz || 'a') + '_' + (h % 46656).toString(36);
  }
  function ichOrdner() {
    // die Figur, die gerade spielt (Einstellung „Ich bin: Mädchen / Junge“)
    var ich = null;
    try { ich = typeof KERN !== 'undefined' && KERN.spieler ? KERN.spieler() : null; } catch (e) { /* egal */ }
    return ich && ich.outfit && ich.outfit.art === 'junge' ? 'ich_j' : 'ich_m';
  }
  // Du sagst deine Antwort (roh = der Text auf dem Knopf, noch mit {pferd} und so weiter)
  function sprichIch(roh) {
    stumm(true);
    if (!vorlesen || !roh) return;
    var name = ichOrdner() + '/' + ichName(roh);
    if (!liste()[name]) return;
    try {
      var t = tonIch = new Audio('sprache/' + name + '.mp3');
      t.onerror = function () { if (tonIch === t) tonIch = null; };
      var p = t.play();
      if (p && p.catch) p.catch(function () { if (tonIch === t) tonIch = null; });
    } catch (e) { /* egal */ }
  }

  // ---------- Die Sprechblase ----------
  var kasten = null, laeuft = null;        // laeuft = { wer, gespraech, fertig, ort }
  function baueKasten() {
    if (kasten) return kasten;
    kasten = document.createElement('div');
    kasten.id = 'rede';
    kasten.innerHTML = '<div class="redeKopf"><b id="redeName"></b><span id="redeHerzen"></span><button type="button" id="redeTon" class="redeKlein" title="Vorlesen"></button><button type="button" id="redeZu" class="redeKlein" title="Schließen">✕</button></div><div id="redeText"></div><div id="redeWahl"></div>';
    document.body.appendChild(kasten);
    // Tipps in die Blase sollen nicht bis zum Spiel durchgehen (sonst läuft die Figur los)
    ['pointerdown', 'pointerup', 'touchstart', 'click'].forEach(function (n) { kasten.addEventListener(n, function (e) { e.stopPropagation(); }); });
    kasten.querySelector('#redeZu').addEventListener('click', function () { ende(); });
    kasten.querySelector('#redeTon').addEventListener('click', function () {
      vorlesen = !vorlesen;
      try { localStorage.setItem(VOR_NAME, vorlesen ? '1' : '0'); } catch (e) { /* egal */ }
      zeigeTon();
      if (vorlesen && laeuft) liesVor(laeuft.gesagt, laeuft.schluessel, laeuft.wer); else stumm(true);
    });
    return kasten;
  }
  function zeigeTon() { kasten.querySelector('#redeTon').textContent = vorlesen ? '🔊' : '🔈'; }
  function zeige(text, schluessel, antworten) {
    var k = baueKasten(), b = PERSONEN.brief(laeuft.wer) || { name: laeuft.wer };
    k.querySelector('#redeName').textContent = b.name;
    k.querySelector('#redeHerzen').textContent = PERSONEN.herzText(laeuft.wer);
    laeuft.gesagt = fuelle(text, laeuft.wer); laeuft.schluessel = schluessel;
    k.querySelector('#redeText').textContent = laeuft.gesagt;
    zeigeTon();
    var wahl = k.querySelector('#redeWahl');
    wahl.innerHTML = '';
    laeuft.knoepfe = [];
    (antworten && antworten.length ? antworten : [{ text: 'Tschüs!' }]).slice(0, 3).forEach(function (a, i) {
      var kn = document.createElement('button');
      kn.type = 'button';
      kn.textContent = fuelle(a.text, laeuft.wer);
      var tun = function () { antworte(a, i); };
      kn.addEventListener('click', tun);
      laeuft.knoepfe.push(tun);
      wahl.appendChild(kn);
    });
    document.body.classList.add('mit-rede');
    liesVor(laeuft.gesagt, schluessel, laeuft.wer);
  }
  // Eine Antwort wurde gewählt
  function antworte(a, nr) {
    if (!laeuft) return;
    var L = laeuft, s = PERSONEN.stand(L.wer), g = L.gespraech, neuesHerz = false;
    sprichIch(a.text);
    // Freundschaft: nur einmal am Tag je Person (Geschichten dürfen immer)
    if (a.herz && (L.immerHerz || s.tag !== KALENDER.tag())) { neuesHerz = PERSONEN.freund(L.wer, a.herz); if (!L.immerHerz) s.tag = KALENDER.tag(); }
    if (a.merker) { d.merker = d.merker || {}; d.merker[a.merker] = true; }
    if (a.muenzen) { d.muenzen += a.muenzen; KERN.meldung('+' + a.muenzen + ' 🪙', 'knapp'); }
    if (neuesHerz) { KERN.meldung('❤️ Ein neues Herz bei ' + (PERSONEN.brief(L.wer) || { name: L.wer }).name + '!', 'knapp'); KERN.klang('gut'); }
    if (a.tun) { try { a.tun(); } catch (e2) { if (typeof TECHNIK !== 'undefined') TECHNIK.merke(e2, 'Gespräch ' + (g && g.id)); } }
    STAND.speichere();
    if (a.dann) { L.letzte = a; zeige(a.dann, (g && g.id) + '_' + nr, [{ text: a.weiterText || (a.folge ? 'Und dann?' : 'Bis später!'), folge: a.folge }]); return; }
    if (a.folge) { var n = finde(a.folge); if (n) { L.gespraech = n; zeige(n.text, n.id, n.antworten); return; } }
    ende(L.letzte || a);
  }
  function finde(id) {
    var treffer = null;
    Object.keys(GESPRAECHE).forEach(function (k) { GESPRAECHE[k].forEach(function (g) { if (g.id === id) treffer = g; }); });
    return treffer;
  }
  // Gespräch beenden. gewaehlt = die Antwort, mit der es zu Ende ging (oder nichts: abgebrochen)
  function ende(gewaehlt) {
    if (!laeuft) return;
    var L = laeuft;
    laeuft = null;
    stumm();
    document.body.classList.remove('mit-rede');
    PERSONEN.halte(L.wer, 0.8);
    if (typeof EREIGNISSE !== 'undefined') EREIGNISSE.nachRede();
    if (L.fertig) { try { L.fertig(gewaehlt || null); } catch (e) { if (typeof TECHNIK !== 'undefined') TECHNIK.merke(e, 'Gespräch Ende'); } }
  }

  // ---------- Los geht's ----------
  // wer = Kennung der Person. opt.gespraech = ein bestimmtes Gespräch (sonst sucht REDEN eins aus), opt.fertig(antwort) = danach
  function starte(wer, opt) {
    opt = opt || {};
    wer = PERSONEN.kennung(wer);
    if (laeuft) ende();
    var g = opt.gespraech || (typeof EREIGNISSE !== 'undefined' ? EREIGNISSE.redeFuer(wer) : null) || (typeof DIEBSTAHL !== 'undefined' ? DIEBSTAHL.redeFuer(wer) : null) || (typeof NACHT !== 'undefined' ? NACHT.redeFuer(wer) : null) || (typeof STALLBAU !== 'undefined' ? STALLBAU.redeFuer(wer) : null) || (typeof GEBURTSTAG !== 'undefined' ? GEBURTSTAG.redeFuer(wer) : null), ausGeschichte = !!g && !opt.gespraech;
    if (!g) g = waehle(wer);
    if (!g) return false;
    var s = PERSONEN.stand(wer);
    s.gehoert = s.gehoert || {};
    s.zaehler = (s.zaehler || 0) + 1; s.gehoert[g.id] = s.zaehler; s.mal = (s.mal || 0) + 1;
    if (typeof FERIEN !== 'undefined') FERIEN.gesprochen(wer);
    laeuft = { wer: wer, gespraech: g, fertig: opt.fertig, immerHerz: ausGeschichte || !!opt.immerHerz };
    PERSONEN.halte(wer, HALTEN);
    zeige(g.text, g.id, g.antworten);
    return true;
  }
  // Jedes Bild: Ist die Spielerin weggelaufen oder die Person verschwunden? Dann ist das Gespräch vorbei.
  function schritt(x, z) {
    if (!laeuft) return;
    var o = PERSONEN.wo(laeuft.wer);
    if (!o || !o.da || Math.hypot(o.x - x, o.z - z) > WEG_AB) ende();
  }
  // Tasten 1, 2, 3 wählen eine Antwort, Escape schließt
  window.addEventListener('keydown', function (e) {
    if (!laeuft || e.repeat) return;
    var i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (i >= 0 && laeuft.knoepfe[i]) { e.preventDefault(); laeuft.knoepfe[i](); }
    else if (e.code === 'Escape') ende();
  });

  // Feste Sätze von Leuten, die keine Hof-Gespräche haben (zum Beispiel Frau Hollmann im Gestüt, js/fahrt.js).
  // Person → Name der Aufnahme → Satz. node tools/sprache.mjs holt sie für die Aufnahmen hier ab.
  var SAETZE = {
    hollmann: {
      hallo_ruhig: 'Hallo, ich bin Frau Hollmann, mir gehört das Gestüt Sonnenwiese. Schön, dass ihr da seid! Und wie ruhig dein Pferd aus dem Anhänger gekommen ist.',
      hallo_aufgeregt: 'Hallo, ich bin Frau Hollmann, mir gehört das Gestüt Sonnenwiese. Schön, dass ihr da seid! Puh, dein Pferd ist ja ganz aufgeregt. Fahr nachher schön langsam!',
      wieder: 'Schön, dich wiederzusehen! Möchtest du etwas wissen?',
      gestuet: 'Ein Gestüt ist ein Hof, auf dem Pferde gezüchtet werden. Bei uns kommen jedes Frühjahr Fohlen zur Welt.',
      hengste: 'Das sind unsere Hengste: Nordstern, Feuerfunke und Sandmann. Hengste sind männliche Pferde. Schau sie dir ruhig an, aber bitte nur über den Zaun.',
      // seit man zu den Hengsten hinein darf (js/hengsthof.js) – noch ohne Aufnahme
      hengste_nah: 'Das sind Nordstern, Feuerfunke und Sandmann. Ihr dürft gern zu ihnen hinein, aber langsam und nie von hinten. Putzt sie, führt sie, gebt ihnen eine Möhre. Wenn ein Hengst dir vertraut, darfst du ihn auf dem Reitplatz reiten.',
      job: 'Arbeit gibt es bei uns immer! Such dir etwas aus. Für jede Aufgabe bekommst du ein paar Münzen.',
      papa_ja: 'Was für eine schöne Idee! Natürlich darf er mit. Lasst ihn zuerst auf einer eigenen Koppel stehen, dann können sich alle in Ruhe am Zaun beschnuppern.',
      papa_wagen: 'Was für eine schöne Idee! Natürlich darf er euch besuchen. Dafür brauchen wir aber einen leeren Anhänger.',
      job_fertig: 'Du hast heute schon alles geschafft! Vielen Dank, du bist eine große Hilfe. Morgen gibt es wieder etwas zu tun.',
      fohlen: 'Wenn eine Stute von eurem Hof einen unserer Hengste kennenlernt, vielleicht! Dann dauert es eine ganze Weile, bis das Fohlen kommt. Überlegt euch in Ruhe, welcher Hengst passt.',
      // Zucht (js/zucht.js)
      hengst_wahl: 'Ihr kommt wegen eines Fohlens? Wie schön! Welcher Hengst soll der Papa werden? Jeder gibt seinem Fohlen etwas anderes mit.',
      hengst_gewaehlt: 'Eine gute Wahl! Die beiden verstehen sich prima. Bei echten Pferden dauert es fast ein Jahr, bis das Fohlen kommt. Bei euch auf dem Hof geht es schneller: in zwölf Tagen.'
    },
    // Tierärztin Dr. Sommer auf dem Hof (js/zucht.js)
    tieraerztin: {
      bereit: 'Eine Stute ist ein weibliches Pferd. Deine Stute ist gesund und kräftig, sie kann ein Fohlen bekommen! Fahr mit ihr zum Gestüt Sonnenwiese und such dort mit Frau Hollmann einen Hengst aus.',
      kontrolle1: 'Ich schaue mit dem Ultraschall nach. Da! Siehst du das kleine Pünktchen, das klopft? Das ist das Herz von eurem Fohlen.',
      kontrolle2: 'Der Bauch ist schon schön rund. Fühl mal hier, das Fohlen strampelt! Bald ist es so weit. Streu die Box ganz dick mit Stroh ein.',
      nicht_jetzt: 'Für die nächste Untersuchung ist es noch zu früh. Schau im Stallkalender nach und komm in ein paar Tagen wieder.',
      schonen: 'Alles in Ordnung! Eine Stute mit Fohlen im Bauch darf nicht springen und nicht rennen. Spazierengehen und die Weide tun ihr aber gut.'
    },
    // Die Leute auf dem Markt in den Dörfern (js/dorfleben.js)
    baeckerin: {
      hallo: 'Guten Morgen! Ich bin Frau Krüger, die Bäckerin. Alles ist heute früh frisch aus dem Ofen gekommen. Was darf es sein?',
      wieder: 'Hallo, schön dich zu sehen! Was darf es heute sein?',
      danke: 'Vielen Dank! Lass es dir schmecken.',
      bote_bitte: 'Das ist lieb von dir! Pass gut darauf auf und grüß schön von mir.',
      bote_danke: 'Oh, das ist für mich? Wie schön, vielen Dank fürs Bringen! Hier, für deine Mühe.'
    },
    bauer: {
      hallo: 'Moin! Ich bin Bauer Henning. Alles von meinem Feld, heute Morgen geerntet. Die Möhren mögen Pferde am liebsten.',
      wieder: 'Moin! Na, was brauchst du heute?',
      danke: 'Danke dir! Bis zum nächsten Mal.',
      bote_bitte: 'Prima, dass du das übernimmst! Mit dem Pferd bist du schneller als ich mit dem Trecker.',
      bote_danke: 'Na, das ging ja schnell! Danke fürs Bringen. Hier, das hast du dir verdient.'
    },
    blumenfrau: {
      hallo: 'Hallo! Ich bin Rosi. Riech mal, wie die Blumen duften! Mit einem Strauß kannst du jemandem eine große Freude machen.',
      wieder: 'Hallo, da bist du ja wieder! Wem möchtest du heute eine Freude machen?',
      danke: 'Danke schön! Die halten bestimmt eine ganze Woche.',
      bote_bitte: 'Wie lieb von dir! Bitte nicht galoppieren, sonst fallen die Blüten ab.',
      bote_danke: 'Oh, wie hübsch! Danke, dass du den weiten Weg gemacht hast. Hier, für dich.'
    },
    sattlerin: {
      hallo: 'Guten Tag! Ich bin Frau Wolter, die Sattlerin. Ich nähe alles selbst, aus bestem Leder und Stoff. Diese Farben bekommst du nur bei mir.',
      wieder: 'Guten Tag! Schau dich ruhig um, es gibt wieder schöne Sachen.',
      danke: 'Danke! Das wird deinem Pferd wunderbar stehen.',
      bote_bitte: 'Sehr gut! Ich habe es extra fest genäht. Gute Reise!'
    },
    imker: {
      hallo: 'Guten Tag! Ich bin Herr Baumann, der Imker. Meine Bienen fliegen über alle Wiesen hier. Probier mal den Honig!',
      wieder: 'Guten Tag! Die Bienen waren wieder fleißig. Was möchtest du?',
      danke: 'Danke! Und keine Angst vor Bienen, die tun dir nichts.',
      bote_bitte: 'Wunderbar! Aber vorsichtig, die Gläser dürfen nicht klirren.',
      bote_danke: 'Ah, darauf habe ich schon gewartet! Danke fürs Bringen. Das ist für dich.'
    },
    // Einwohner, die im Dorf unterwegs sind und grüßen
    dorf_frau: { gruss1: 'Guten Tag!', gruss2: 'Hallo! Schön, dich zu sehen.', gruss3: 'Na, kommst du vom Pferdehof?', gruss4: 'Grüß dich! Auf dem Markt ist heute viel los.' },
    dorf_mann: { gruss1: 'Guten Tag!', gruss2: 'Moin, moin!', gruss3: 'Na, alles gut bei den Pferden?', gruss4: 'Schönen Tag noch!' },
    dorf_kind: { gruss1: 'Hallo!', gruss2: 'Bist du vom Pferdehof? Cool!', gruss3: 'Ich will auch mal reiten lernen!', gruss4: 'Tschüss!' },
    // Lotte (js/zucht.js)
    lotte: {
      geburt_verpasst: 'Heute Nacht ist das Fohlen gekommen! Ich habe ganz leise zugeschaut. Es steht schon und trinkt bei seiner Mama.',
      fest: 'Morgen feiern wir ein Fest für das Fohlen! Am Pavillon gibt es Kuchen, und dann machen wir ein Gruppenfoto mit der Mama und dem Kleinen.',
      // Bauernhaus und Gästehaus (js/haeuser.js, js/ferienkinder.js)
      abendbrot: 'Setz dich zu uns! Es gibt frisches Brot, Käse vom Nachbarhof und Tomaten aus unserem Garten. Draußen schmeckt es am besten.',
      abendbrot_regen: 'Bei dem Regen essen wir heute in der Küche. Rück ruhig ran, am Herd ist es schön warm. Es gibt Kartoffelsuppe!',
      zimmer: 'Willkommen im Gästehaus Sonnenschein! Jeder bekommt ein Stockbett. Euer Gepäck stellt ihr davor, und um acht Uhr gibt es Frühstück.',
      geschichte1: 'Es war einmal ein kleines Pony namens Wolke. Wolke wollte unbedingt wissen, wohin der Wind jeden Abend verschwindet. Also trabte es über die Wiese, am Bach entlang, bis hinauf auf den höchsten Hügel. Dort oben war es ganz still, und Wolke merkte: Der Wind geht abends auch schlafen, genau wie wir. Also legte sich Wolke ins weiche Gras, und der Mond deckte es mit seinem Licht zu. Gute Nacht!',
      geschichte2: 'Auf einem alten Hof wohnte eine Stallkatze, die jede Nacht die Pferde zählte. Eins, zwei, drei, vier, fünf, sechs. Eines Nachts zählte sie sieben! Erschrocken schlich sie durch den Stall. In der letzten Box lag ein winziges Fohlen, gerade geboren, und kuschelte sich an seine Mama. Die Katze schnurrte leise, rollte sich neben die Box und passte bis zum Morgen auf das Kleine auf. Gute Nacht!',
      geschichte3: 'Ein junges Pferd hatte Angst vor der Dunkelheit. Da flog ein Glühwürmchen herbei und sagte: Ich leuchte dir den Weg. Gemeinsam gingen sie über die Weide. Bald kamen noch mehr Glühwürmchen, zehn, zwanzig, hundert, bis die ganze Wiese funkelte wie ein Sternenhimmel. Das Pferd staunte und vergaß seine Angst. Seitdem freut es sich jeden Abend auf die Nacht. Gute Nacht!',
      // Stallflügel und neues Zuhause (js/stallbau.js)
      stall_frage: 'Das Ausbildungsheft ist voll! Jetzt ist es ein richtiges Reitpferd. Was meinst du: Soll es bei uns auf dem Hof bleiben? Dann bauen wir einen neuen Stallflügel. Oder suchen wir ihm ein neues Zuhause bei einer netten Familie?',
      stall_bleiben: 'Super! Dann bauen wir hinter dem Stall einen neuen Flügel mit drei Boxen. Die Handwerker kommen schon morgen früh. Hilfst du mit?',
      stall_zuhause: 'Gut, das machen wir zusammen. Ich kenne drei Familien hier in der Gegend, die sich ein Pferd wünschen. Schau sie dir in Ruhe an und such die beste aus.',
      stall_ueberlegen: 'Lass dir ruhig Zeit. Wenn du dich entschieden hast, sag mir einfach Bescheid.',
      bau_hilfe: 'Danke für deine Hilfe! Mit jedem Brett wird der neue Stallflügel ein Stück größer.',
      richtfest: 'Der Dachstuhl steht! Zum Richtfest hängen wir einen Kranz aufs Dach, und alle stoßen mit Apfelschorle an. Danke an alle fleißigen Helfer!',
      einzug: 'Willkommen in deiner neuen Box! Frisches Stroh, ein eigenes Namensschild, und die Nachbarn sind auch schon neugierig. Die ersten Tage reiten wir nur Schritt und Trab, damit es sich gut eingewöhnt.',
      abholung: 'Jetzt heißt es Abschied nehmen. Aber keine Sorge: Dort hat es eine große Weide und Menschen, die es lieb haben. Und wir bekommen bestimmt bald Post!',
      abschied_lotte: 'Die Familie war heute da, und ich habe beim Verladen geholfen. Es ist ganz ruhig in den Anhänger gegangen. Sie schreiben uns bald eine Postkarte!'
    },
    // Die Ferienkinder, wenn man ihnen ihr Zimmer im Gästehaus zeigt (js/ferienkinder.js)
    frieda: { zimmer: 'Ein Stockbett! Darf ich oben schlafen? Bitte, bitte!', geschichte: 'Noch eine Geschichte? Nein, ich bin schon so müde. Gute Nacht!' },
    tom: { zimmer: 'Cool, hier riecht es nach Holz! Ich stelle meinen Rucksack hierhin, dann finde ich ihn auch wieder.', geschichte: 'Die war gut. Morgen erzähle ich sie meinem Bruder am Telefon. Gute Nacht!' },
    nele: { zimmer: 'Wie gemütlich! Vom Fenster aus kann ich die Pferde malen.', geschichte: 'Davon male ich morgen ein Bild. Gute Nacht!' },
    carla: { zimmer: 'Wie viele Kinder haben hier schon geschlafen? Und warum heißt das Haus Sonnenschein?', geschichte: 'Ist das wirklich passiert? Egal, sie war schön. Gute Nacht!' },
    oskar: { zimmer: 'Ganz schön hoch, das obere Bett. Aber ich trau mich!', geschichte: 'Jetzt habe ich gar keine Angst mehr vor der Dunkelheit. Gute Nacht!' },
    jule: { zimmer: 'Das ist ja fast wie in einer Hütte am Meer. Ich nehme das Bett am Fenster!', geschichte: 'Zu Hause erzählt mir das niemand. Danke! Gute Nacht!' }
  };

  return {
    SAETZE: SAETZE,
    GESPRAECHE: GESPRAECHE, starte: starte, ende: function () { ende(); }, schritt: schritt, passt: passt, fuelle: fuelle, waehle: waehle,
    offen: function () { return !!laeuft; }, mit: function () { return laeuft ? laeuft.wer : null; },
    liesVor: liesVor, ichName: ichName,
    vorlesen: function (an) { if (an !== undefined) { vorlesen = !!an; try { localStorage.setItem(VOR_NAME, vorlesen ? '1' : '0'); } catch (e) { /* egal */ } } return vorlesen; },
    // zum Testen: Antwort Nummer n wählen
    waehleAntwort: function (n) { if (laeuft && laeuft.knoepfe[n]) laeuft.knoepfe[n](); }
  };
})();
