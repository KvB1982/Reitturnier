// ============================================================
//  PFERDEWAGEN UND GESTÜT  (Stufe 3, Teil 1)
//  Mit dem Geländewagen und dem Pferdeanhänger zum Gestüt Sonnenwiese.
//  1. Verladen: Das Pferd hat Angst vor der Rampe. Mit der Möhre locken, jeden Schritt loben,
//     Zeit lassen. Wer drängelt, macht es schlimmer.
//  2. Fahren: Selbst lenken, durch das ganze Land (js/land.js) bis zum Gestüt. Den Weg findet
//     man auf der Karte (Navi in js/autofahren.js). In Kurven langsam und nicht scharf bremsen,
//     sonst wird das Pferd im Anhänger unruhig („Ruhe im Anhänger“).
//     Wie im Rennspiel: Kamera hinter dem Auto oder im Auto, Lenken durch Neigen, Pedale.
//  3. Gestüt: aussteigen und frei herumlaufen. Das spielt in js/hengsthof.js (in der Landschaft vom Ausritt).
//  4. Pferd wieder einladen und heimfahren.
//  Man kann auch ohne Pferd fahren: Dann fallen Verladen und „Ruhe im Anhänger“ weg.
//  Auf dem Hof stehen Wagen und Anhänger östlich der Zufahrt (FAHRT.baueHof, FAHRT.aktionen).
// ============================================================
var FAHRT = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var GESTUET = 'Gestüt Sonnenwiese';
  var LEITERIN = 'Frau Hollmann';
  var TEMPO = { strasse: 20, dorf: 12.5, weg: 10 };       // m/s: 72 km/h auf Straßen, 45 im Dorf, 36 auf Feldwegen
  var TEMPO_STRASSE = TEMPO.strasse;
  var TEMPO_WIESE = 7;               // neben der Straße holpert es (25 km/h)
  var NEBEN = 1.2;                   // so weit neben dem Rand der Straße gilt man als „auf der Wiese“
  var RUHE_KURVE = 5.6;              // ab so viel Kurvenkraft (m/s², über eine halbe Sekunde gemittelt) wird das Pferd unruhig
  // Fahrgefühl (seit 05.12.2026, Kristian: „so dass ein perfektes Spielgefühl entsteht“). Lehren aus dem Rennspiel:
  // Die Lenkung ist direkt und wird nie gefiltert, das Auto zieht kräftig an und bremst kräftig, ein sanfter Helfer hält die Spur.
  var FAHR = {
    antritt: 4.8,                    // m/s²: so kräftig zieht der Wagen an (bis kurz vor dem Höchsttempo)
    bremse: 8.5,                     // m/s²: so kräftig bremst er
    rollen: 0.8,                     // m/s²: ohne Gas wird er so langsam langsamer
    rueck: 4,                        // m/s: so schnell geht es höchstens rückwärts
    folgt: 12,                       // so schnell folgen die Räder dem Lenkrad (je Sekunde; 12 = fast sofort)
    tasten: 3.6, tastenZurueck: 8,   // nur Pfeiltasten: so schnell dreht das Lenkrad ein und zurück (Anteil je Sekunde)
    tastenSchnell: 0.45,             // nur Pfeiltasten: so viel vom vollen Einschlag bleibt bei Höchsttempo
    kreis: 6.2,                      // m: der engste Kreis, den das Gespann fahren kann
    halt: 7.5,                       // m/s²: so viel Kurvenkraft schaffen die Reifen. Volles Lenkrad heißt bei jedem Tempo „so eng, wie es geht“
    spur: 1.1,                       // Spur-Helfer: dreht den Wagen sanft in Richtung der Straße, wenn man kaum lenkt (0 = aus)
    rand: 0.5,                       // Rand-Helfer: schiebt die Nase zurück zur Straße, wenn man an den Rand kommt (0 = aus)
    wiegen: 0.0055,                  // so stark legt sich der Wagen in der Kurve zur Seite
    nicken: 0.004,                   // und so stark nickt er beim Gasgeben und Bremsen
    kamHinten: 13, kamHoch: 5.4,     // Kamera hinter dem Gespann
    kamTraeg: 4.5,                   // so schnell schwenkt sie in Kurven nach (je Sekunde)
    weit: 9                          // um so viele Grad öffnet sich der Blick bei Höchsttempo
  };
  var RUHE_ERHOLT = 0.006;           // so viel Ruhe kommt je Sekunde ruhiger Fahrt zurück
  var MUT_SCHWELLE = 0.45;           // unter so viel Angst geht das Pferd einen Schritt
  var SCHRITTE = [6.4, 5.0, 3.6, 2.2, 0.8, -2.1];    // Abstand des Pferdes hinter dem Anhänger (negativ = drinnen)
  var RAMPE_LANG = 1.6, RAMPE_HOCH = 0.45;

  // Die Hengste des Gestüts (Teil 2 sucht hier den Vater für das Fohlen aus)
  var HENGSTE = [
    { id: 'nordstern', name: 'Nordstern', fell: 'dunkel', farbe: 'Dunkelbrauner', alter: 9, tempo: 3, sprung: 3, ausdauer: 5,
      wesen: 'ruhig und klug', erbe: 'Fohlen von Nordstern sind meistens gelassen und lernen schnell. Sie werden oft gute Dressurpferde.' },
    { id: 'feuerfunke', name: 'Feuerfunke', fell: 'fuchs', farbe: 'Fuchs', alter: 7, tempo: 5, sprung: 3, ausdauer: 3,
      wesen: 'flink und neugierig', erbe: 'Fohlen von Feuerfunke sind schnell wie der Wind. Sie brauchen aber viel Bewegung und Geduld.' },
    { id: 'sandmann', name: 'Sandmann', fell: 'falbe', farbe: 'Falbe', alter: 11, tempo: 3, sprung: 5, ausdauer: 4,
      wesen: 'mutig und freundlich', erbe: 'Fohlen von Sandmann springen gern und haben vor nichts Angst. Ein bisschen verfressen sind sie auch.' }
  ];

  // Die Fahrt-Welt liegt im Land (js/land.js), nur verschoben: Ort hier = Land-Ort + O.
  // So bleibt das Gestüt bei seinen alten Zahlen (Torbogen bei 230, 698), im Land steht es bei LAND.GESTUET.tor.
  var O = { x: 230 - LAND.GESTUET.tor[0], z: 698 - LAND.GESTUET.tor[1] };
  function hier(lx, lz) { return { x: lx + O.x, z: lz + O.z }; }
  function land(x, z) { return [x - O.x, z - O.z]; }
  var GH = { x: 230, z: 724 };                     // hier hält das Gespann im Gestüt
  var HOF_START = hier(29, -203.4);                // hier steht das Gespann auf dem Hof (genau wie HOF_GESPANN, Nase nach Norden zur Landstraße)
  var HOF_HALT = hier(25.5, -199);                 // und hier hält es nach der Heimfahrt
  var HOF_EIN = hier(27, -210);                    // so nah an der Hofeinfahrt rollt es von selbst hinein
  var ZIEL = { hin: LAND.GESTUET.tor, heim: [21, -212] };     // wohin das Navi führt (Land-Orte)
  var HOF_GESPANN = { x: 29, z: -26.4, kurs: Math.PI };       // auf dem richtigen Hof: östlich der Zufahrt, Nase zur Landstraße

  // ---------- Zustand ----------
  var gebaut = false, szene, kamera, sonne, opt = {}, zeit = 0;
  var modus = 'aus', ort = 'hof', richtung = 'hin';      // ort: hof | gestuet
  var baeume = [], baumGitter = {};                 // Hindernisse für das Auto: [x, z, r] (Orte hier)
  var hofGespann = [];                              // Wagen und Anhänger, die auf dem Hof parken (unsichtbar, solange man damit fährt)
  var landG = null, strassen = [], navi = null, route = null, routeZeit = 0, ans = null;
  var kamArt = 'hinten', cockpit, huelle, lenkrad, tacho;
  var wagen, anhaenger, rampe, pferd, ich;
  var C = { x: 0, z: 0, y: 0, kurs: 0, v: 0, lenk: 0, neben: 0, art: 'strasse', name: '', steig: 0, wiege: 0, nick: 0, a: 0 };   // lenk: -1 … 1, plus = links
  var kamKurs = 0, spurPfeile = null, abbiegePfeil = null, naviZeit = 0, FOV = 55;
  var T = { kurs: 0, wackel: 0 };
  var ruhe = 1, ruheTief = 1, stampf = 0, stampfZeit = 0, aq = 0, vAlt = 0;
  var V = null;                                     // Verladen: { schritt, angst, laeuft, von, nach, t, gelobt, seit, streichelZeit }
  var I = { x: 0, z: 0, kurs: 0, tempo: 0, phase: 0 };   // die Spielerin zu Fuß
  var kamW = 0, kamZiel = new THREE.Vector3(), kamBlick = new THREE.Vector3(), hv = new THREE.Vector3();
  var hinweisAlt = null, steuerGezeigt = false;
  var PF = { phase: 0 };                            // Schrittphase vom Pferd beim Verladen

  function esc(t) { return KERN.esc(t); }
  function winkel(w) { while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; return w; }
  function daten() {
    var d = STAND.daten;
    if (!d.gestuet) d.gestuet = { besuche: 0, verladen: 0, hengste: {}, lohnHin: 0, lohnHeim: 0, lohnHengste: false };
    return d.gestuet;
  }
  function name() { return opt.pferd ? opt.pferd.name : 'Dein Pferd'; }
  function setzeHinweis(text) {
    if (text === hinweisAlt) return;
    hinweisAlt = text;
    KERN.el('weltHinweis').textContent = text || '';
    document.body.classList.toggle('mit-hinweis', !!text);
  }
  function sterne3(n) { return '<b style="color:#e0a400">' + '★★★'.slice(0, n) + '</b><span style="color:#d9cbb0">' + '★★★'.slice(n) + '</span>'; }
  function sterne(n) { return '★★★★★'.slice(0, n) + '<span style="color:#d9cbb0">' + '★★★★★'.slice(n) + '</span>'; }

  // ---------- Straße ----------
  // ---------- Boden und Straßen im Land ----------
  // Höhe des Bodens an einem Ort hier (im Ausrittquadrat aus dem Ausritt, sonst aus dem Land; 0,5 m tiefer wie im Hof)
  function hoeheBei(x, z) {
    var l = land(x, z), Q = LAND.Q;
    if (l[0] > Q.x0 && l[0] < Q.x1 && l[1] > Q.z0 && l[1] < Q.z1) return Math.max(WELTEN.ausritt.boden(l[0], l[1]), strassen.length && strassen[strassen.length - 1].abstand(l[0], l[1], 8) < 5 ? 0.55 : -9) - 0.5;
    return LAND.hoehe(l[0], l[1]) - 0.5 + ALTSTADT.bodenY(l[0], l[1]);
  }
  // Auf welcher Straße bin ich? d = Meter neben dem Rand (0 oder weniger = auf der Straße)
  function strasseBei(x, z) {
    var l = land(x, z), best = { d: 99, art: 'wiese', name: '' };
    for (var i = 0; i < strassen.length; i++) {
      var S = strassen[i], d = S.abstand(l[0], l[1], 30) - S.breit / 2;
      if (d < best.d) {
        // dazu: in welche Richtung läuft die Straße hier, und auf welcher Seite der Mitte bin ich? (für die Helfer)
        var a = S.p[S.nr], b = S.p[Math.min(S.p.length - 1, S.nr + 1)], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1;
        var mx = a[0] + tx * S.t, mz = a[1] + tz * S.t;
        best = { d: d, art: S.art, name: S.name, tx: tx / tl, tz: tz / tl, mx: mx, mz: mz, breit: S.breit };
      }
    }
    return best;
  }
  function hindernis(x, z, r) {
    var k = Math.floor(x / 25) + ',' + Math.floor(z / 25);
    (baumGitter[k] = baumGitter[k] || []).push([x, z, r]);
  }
  function hindernisseBei(x, z) {
    var gx = Math.floor(x / 25), gz = Math.floor(z / 25), out = [];
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var L = baumGitter[(gx + a) + ',' + (gz + b)]; if (L) out.push.apply(out, L); }
    return out;
  }

  // ---------- Bauen ----------
  var himmel, leben = null;
  function baue() {
    szene = new THREE.Scene();
    sonne = BAU.licht(szene, { schatten: 40, nebelNah: 140, nebelFern: 620, himmel: 0xa9d8f2 });
    kamera = REITEN.neueKamera(); kamera.far = 3400; kamera.updateProjectionMatrix();
    // das ganze Land, verschoben (mit dem Gestüt aus js/hengsthof.js)
    landG = LAND.baue(szene, { dx: O.x, dy: -0.5, dz: O.z, ohne: [LAND.Q, LAND.HOFR], hof: true, gestuetKreise: true,
      sperre: function (x, z, r) { var q = hier(x, z); hindernis(q.x, q.z, r); },
      baum: function (x, z, r) { var q = hier(x, z); hindernis(q.x, q.z, r); } });
    WELTEN.ausritt.fernbild(szene, { dx: O.x, dy: -0.5, dz: O.z });
    NATUR.berge(szene, O.x, O.z + 50, 1900, 4);
    himmel = NATUR.himmel(szene, { voegel: 2, hoch: 26 });
    // Straßen fürs Fahren und fürs Navi: alle Straßen und Wege im Land und die Straße durchs Ausrittquadrat
    strassen = LAND.strassen().filter(function (S) { return S.art !== 'forst' && S.art !== 'pfad'; });
    var aus = WELTEN.ausritt.strasse(); aus.breit = 8.4; aus.art = 'strasse'; aus.name = 'Wiesenstraße';
    strassen.push(aus);
    navi = AUTO.netz(strassen.map(function (S) { return { name: S.name, p: S.p }; }));
    baueHofEnde();
    // Menschen in den Dörfern und auf den Höfen (js/leben.js), gerechnet in Land-Metern
    leben = LEBEN.welt({ szene: szene, x: O.x, z: O.z, auto: true, hoehe: function (x, z) { var q = hier(x, z); return hoeheBei(q.x, q.z); },
      frei: function (x, z) { var q = hier(x, z), L = hindernisseBei(q.x, q.z); for (var i = 0; i < L.length; i++) if (Math.hypot(L[i][0] - q.x, L[i][1] - q.z) < L[i][2] + 0.4) return false; return true; } });
    baueGespann();
    baueWeg();
    // die Spielerin zu Fuß
    ich = baueFigur(KERN.spieler().outfit, { helm: false });
    szene.add(ich.wurzel);
    gebaut = true;
  }

  // Der eigene Pferdehof: Hier steht der echte Hof (js/hof.js), ausgeliehen über VERBUND.leihe.
  // Früher stand hier nur eine Attrappe aus Stall, Wohnhaus und Zaun: Vom Auto aus sah der Hof ganz anders aus als sonst.
  // Diese Welt baut nur noch, woran das Auto anstößt, und den Wegweiser zum Gestüt.
  function baueHofEnde() {
    var HS = LAND.HOFSPERRE, i;
    function sperre(x, z, r) { var q = hier(x, z); hindernis(q.x, q.z, r); }
    for (i = -16; i <= HS.x1; i += 1.6) if (i < LAND.HOFTORE.zufahrt.x0 - 0.5 || i > LAND.HOFTORE.zufahrt.x1 + 0.5) sperre(i, HS.z0, 0.3);      // der Zaun an der Landstraße, offen ist nur die Zufahrt
    [[-2, -177, 9], [13, -194.5, 4.6], [40.5, -199, 5], [47.5, -199, 5], [44, -176, 5]].forEach(function (h) { sperre(h[0], h[1], h[2]); });      // Stall, Wohnhaus, Bauernhaus (zwei Kreise), Gästehaus
    var s2 = BAU.wegweiser('🐴 ' + GESTUET + ' →', { hoehe: 0.7, fuss: 1.5 }), q2 = hier(48, -216);
    s2.position.set(q2.x, hoeheBei(q2.x, q2.z), q2.z); s2.rotation.y = -Math.PI / 2; szene.add(s2);
  }

  // ---------- Geländewagen und Anhänger ----------
  function baueGespann() {
    wagen = new THREE.Group(); wagen.rotation.order = 'YXZ'; szene.add(wagen);
    huelle = new THREE.Group(); wagen.add(huelle);
    var wAlt = [BAU.kasten(1.9, 1.0, 4.3, 0x2f5a3a, huelle, 0, 0.9, 0), BAU.kasten(1.7, 0.75, 2.2, 0x2f5a3a, huelle, 0, 1.75, -0.4), BAU.kasten(1.6, 0.5, 0.05, 0x7fb6d9, huelle, 0, 1.8, 0.72)];
    [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]].forEach(function (r) { var rad = BAU.walze(0.4, 0.4, 0.3, 0x222222, huelle, r[0], 0.4, r[1], 12); rad.rotation.z = Math.PI / 2; wAlt.push(rad); });
    MODELLE3D.setze('gelaendewagen', huelle, { vordreh: -Math.PI / 2, masse: [2.0, 2.2, 4.4], statt: wAlt });
    baueCockpit();
    anhaenger = new THREE.Group(); szene.add(anhaenger);
    var aAlt = [BAU.kasten(1.8, 2.1, 3.4, 0xe9e4d8, anhaenger, 0, 1.45, -0.5), BAU.kasten(0.12, 0.12, 1.2, 0x555555, anhaenger, 0, 0.45, 1.7)];
    MODELLE3D.setze('anhaenger', anhaenger, { vordreh: -Math.PI / 2, masse: [1.9, 2.5, 4.6], statt: aAlt });
    // Rampe aus Formen: dreht sich um die untere Kante am Heck
    rampe = new THREE.Group(); rampe.position.set(0, RAMPE_HOCH, -2.3); anhaenger.add(rampe);
    BAU.kasten(1.56, 0.07, RAMPE_LANG, 0x8a8f96, rampe, 0, 0, -RAMPE_LANG / 2);
    for (var l = 0; l < 6; l++) BAU.kasten(1.5, 0.04, 0.05, 0x5a5f66, rampe, 0, 0.05, -0.15 - l * 0.26);
    rampe.userData.auf = 0;
    pferd = HERDE.bauePferd({ fell: 'brauner', saat: 3 });
    pferd.setzeZaum(true, false); pferd.setzeSattel(false);
    szene.add(pferd.wurzel);
  }
  // Das Cockpit (nur in der Kamera „im Auto“ zu sehen): Motorhaube, Armaturenbrett mit Tacho, Lenkrad, Fensterrahmen.
  // Vorn ist +z, links +x; die Fahrerin sitzt links (x = 0,4).
  function baueCockpit() {
    cockpit = new THREE.Group(); cockpit.visible = false; wagen.add(cockpit);
    var lack = 0x2f5a3a, dunkel = 0x2b2b2b;
    BAU.kasten(1.9, 0.12, 1.9, lack, cockpit, 0, 1.08, 1.6);                     // Motorhaube
    BAU.kasten(1.8, 0.32, 0.55, dunkel, cockpit, 0, 1.12, 0.78);                 // Armaturenbrett
    BAU.kasten(1.8, 0.06, 0.6, 0x3a3a3a, cockpit, 0, 1.3, 0.8);
    [[-0.86, 1], [0.86, 1]].forEach(function (s) { var p = BAU.kasten(0.045, 0.95, 0.045, lack, cockpit, s[0] * 1.1, 1.75, 1.0); p.rotation.x = -0.45; });   // Fenstersäulen
    BAU.kasten(1.8, 0.12, 0.5, lack, cockpit, 0, 2.2, 0.45);                     // Dachkante
    BAU.kasten(0.12, 0.5, 2.0, lack, cockpit, 0.95, 1.05, -0.2); BAU.kasten(0.12, 0.5, 2.0, lack, cockpit, -0.95, 1.05, -0.2);   // Türen
    BAU.kasten(0.2, 0.07, 0.02, 0x8fa9bd, cockpit, 0, 2.06, 0.8);              // Innenspiegel
    lenkrad = new THREE.Group(); lenkrad.position.set(0.4, 1.36, 0.58); lenkrad.rotation.x = -0.35; cockpit.add(lenkrad);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 24), BAU.mat(0x1c1c1c)); lenkrad.add(ring);
    BAU.kasten(0.36, 0.035, 0.03, 0x1c1c1c, lenkrad, 0, 0, 0); BAU.kasten(0.035, 0.18, 0.03, 0x1c1c1c, lenkrad, 0, -0.09, 0);
    BAU.kasten(0.07, 0.07, 0.04, 0xd0021b, lenkrad, 0, 0, -0.01);
    // Tacho: eine kleine Malfläche, die das Tempo zeigt
    var c = document.createElement('canvas'); c.width = 128; c.height = 64;
    tacho = { c: c, g: c.getContext('2d'), tex: new THREE.CanvasTexture(c), alt: -1 };
    var t = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshBasicMaterial({ map: tacho.tex }));
    t.position.set(0.4, 1.47, 0.9); t.rotation.set(-0.2, Math.PI, 0); cockpit.add(t);
  }
  function maleTacho(kmh) {
    if (!tacho || kmh === tacho.alt) return;
    tacho.alt = kmh; var g = tacho.g;
    g.fillStyle = '#101820'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#7ef0a0'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kmh, 64, 28);
    g.font = '13px sans-serif'; g.fillStyle = '#9fb3c8'; g.fillText('km/h', 64, 54);
    tacho.tex.needsUpdate = true;
  }
  // Rampe: 0 = zu (hoch), 1 = unten auf dem Boden
  function stelleRampe(auf) {
    rampe.userData.auf = auf;
    var unten = Math.asin(RAMPE_HOCH / RAMPE_LANG);
    // zu: senkrecht nach oben; offen: schräg nach unten zum Boden
    rampe.rotation.x = (1 - auf) * (Math.PI / 2) - auf * unten;
  }
  function vorne(k) { return { x: Math.sin(k), z: Math.cos(k) }; }
  // Wagen und Anhänger hinstellen (der Anhänger hängt gerade dahinter)
  function stelleGespann(x, z, kurs) {
    C.x = x; C.z = z; C.kurs = kurs; C.v = 0; C.lenk = 0; C.wiege = 0; C.nick = 0; C.a = 0; kamKurs = kurs; T.kurs = kurs; T.wackel = 0;
    zeigeGespann();
  }
  function kupplung() { var f = vorne(C.kurs); return { x: C.x - f.x * 2.25, z: C.z - f.z * 2.25 }; }
  function anhaengerMitte() { var k = kupplung(), f = vorne(T.kurs); return { x: k.x - f.x * 2.3, z: k.z - f.z * 2.3 }; }
  function heck() { var m = anhaengerMitte(), f = vorne(T.kurs); return { x: m.x - f.x * 2.3, z: m.z - f.z * 2.3 }; }
  function zeigeGespann() {
    var f = vorne(C.kurs), hv0 = hoeheBei(C.x + f.x * 1.4, C.z + f.z * 1.4), hh0 = hoeheBei(C.x - f.x * 1.4, C.z - f.z * 1.4);
    C.y = (hv0 + hh0) / 2;
    C.steig = Math.atan2(hv0 - hh0, 2.8);
    wagen.position.set(C.x, C.y, C.z); wagen.rotation.y = C.kurs; wagen.rotation.x = -C.steig - C.nick; wagen.rotation.z = C.wiege;
    var m = anhaengerMitte(), ft = vorne(T.kurs), av = hoeheBei(m.x + ft.x * 1.6, m.z + ft.z * 1.6), ah = hoeheBei(m.x - ft.x * 1.6, m.z - ft.z * 1.6);
    anhaenger.rotation.order = 'YXZ';
    anhaenger.position.set(m.x, (av + ah) / 2, m.z); anhaenger.rotation.y = T.kurs; anhaenger.rotation.x = -Math.atan2(av - ah, 3.2);
    anhaenger.rotation.z = Math.sin(zeit * 23) * T.wackel * 0.025 + C.wiege * 0.6;
    if (lenkrad) lenkrad.rotation.z = -C.lenk * 1.5;
  }
  // Kamera: hinter dem Gespann oder im Auto (wie im Rennspiel); Taste C oder 🎥
  function kameraWechseln() {
    kamArt = kamArt === 'hinten' ? 'cockpit' : 'hinten';
    try { localStorage.setItem('reitturnier_autokam', kamArt); } catch (e) {}
    kamera.userData.sprung = true;
    KERN.meldung(kamArt === 'cockpit' ? '🎥 Blick aus dem Auto' : '🎥 Blick von hinten', 'gut');
  }
  function zeigeCockpit(an) { cockpit.visible = an; huelle.visible = !an; }
  var kv = new THREE.Vector3(), kb = new THREE.Vector3();
  function setzeBlickwinkel(grad) { if (Math.abs(kamera.fov - grad) > 0.05) { kamera.fov = grad; kamera.updateProjectionMatrix(); } }
  function fahrtKamera(dt) {
    if (API.test.kamFest) { kamStellen(dt); zeigeCockpit(false); setzeBlickwinkel(FOV); return; }
    var vk = Math.min(1, Math.abs(C.v) / TEMPO_STRASSE);
    // bei Tempo öffnet sich der Blick: so fühlt es sich schneller an
    setzeBlickwinkel(FOV + FAHR.weit * vk * vk);
    if (kamArt === 'cockpit' && modus === 'fahrt') {
      zeigeCockpit(true);
      wagen.updateMatrixWorld(true);
      kv.set(0.4, 1.74, -0.32); wagen.localToWorld(kv);                     // das Auge sitzt so weit hinten, dass man Lenkrad und Tacho sieht
      kb.set(0.4 + C.lenk * 2.2, 1.2, 25); wagen.localToWorld(kb);        // der Kopf schaut ein Stück in die Kurve
      kamera.position.copy(kv); kamera.lookAt(kb);
      kamera.userData.blick.copy(kb); kamZiel.copy(kv); hv.copy(kb); kamKurs = C.kurs;
      return;
    }
    zeigeCockpit(false);
    // Die Kamera hängt fest hinter dem Wagen (kein Nachziehen im Abstand), nur in Kurven schwenkt sie etwas später mit.
    if (kamera.userData.sprung) { kamKurs = C.kurs; kamera.userData.sprung = false; }
    kamKurs += winkel(C.kurs - kamKurs) * (1 - Math.exp(-FAHR.kamTraeg * dt));
    var hx = Math.sin(kamKurs), hz = Math.cos(kamKurs), f = vorne(C.kurs), weg = FAHR.kamHinten + vk * 1.5;
    kv.set(C.x - hx * weg, C.y + FAHR.kamHoch, C.z - hz * weg);
    kv.y = Math.max(kv.y, hoeheBei(kv.x, kv.z) + 2);
    kb.set(C.x + f.x * (6 + vk * 8) + f.z * C.lenk * 1.2, C.y + 1.5, C.z + f.z * (6 + vk * 8) - f.x * C.lenk * 1.2);
    kamera.position.copy(kv); kamera.lookAt(kb);
    kamera.userData.blick.copy(kb); kamZiel.copy(kv); hv.copy(kb);
  }
  // ---------- Der Weg im Bild: blaue Pfeile auf der Straße und ein großer Pfeil an der nächsten Abzweigung ----------
  var SPUR_ZAHL = 14, SPUR_WEIT = 8, spurM = new THREE.Matrix4(), spurQ = new THREE.Quaternion(), spurP = new THREE.Vector3(), spurS = new THREE.Vector3(1.7, 1, 1.7), spurE = new THREE.Euler(0, 0, 0, 'YXZ');
  function baueWeg() {
    // ein flacher Pfeil (Spitze nach +z), liegt auf der Straße
    var form = new THREE.BufferGeometry();
    form.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1.3, 1.1, 0, -0.5, 0, 0, 0.1, 0, 0, 1.3, 0, 0, 0.1, -1.1, 0, -0.5], 3));
    form.computeVertexNormals();
    spurPfeile = new THREE.InstancedMesh(form, new THREE.MeshBasicMaterial({ color: 0x2a8cff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 }), SPUR_ZAHL);
    spurPfeile.frustumCulled = false; spurPfeile.visible = false; spurPfeile.renderOrder = 3; szene.add(spurPfeile);
    // der große Pfeil über der Abzweigung: Stiel und Spitze, zeigt in die neue Straße
    abbiegePfeil = new THREE.Group(); abbiegePfeil.visible = false; szene.add(abbiegePfeil);
    var blau = new THREE.MeshBasicMaterial({ color: 0x2a8cff });
    var stiel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 3.4), blau); stiel.position.z = -0.6; abbiegePfeil.add(stiel);
    var spitze = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.6, 4), blau); spitze.rotation.x = Math.PI / 2; spitze.position.z = 2.3; abbiegePfeil.add(spitze);
  }
  // Pedale, Knöpfe, Pfeile und Navi weg, Blickwinkel wieder normal (für Karten, Ankunft, Verlassen)
  function fahrtAus() { AUTO.bedienung(false); versteckeWeg(); if (kamera) setzeBlickwinkel(FOV); }
  function versteckeWeg() { if (spurPfeile) spurPfeile.visible = false; if (abbiegePfeil) abbiegePfeil.visible = false; AUTO.navi(null); }
  function zeigeWeg(dt, lw) {
    if (!spurPfeile || !route || !ans) return;
    var pts = route.pts, i = ans.idx, n = 0, s = 0, naechst = 9;
    // blaue Pfeile alle 9 m, vor dem Wagen beginnend
    while (i < pts.length - 1 && n < SPUR_ZAHL) {
      var a = pts[i], b = pts[i + 1], lang = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      while (naechst <= s + lang && n < SPUR_ZAHL) {
        var t = (naechst - s) / lang, q = hier(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
        if (Math.hypot(q.x - C.x, q.z - C.z) > 6) {
          spurP.set(q.x, hoeheBei(q.x, q.z) + 0.2, q.z); spurE.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0); spurQ.setFromEuler(spurE);
          spurM.compose(spurP, spurQ, spurS); spurPfeile.setMatrixAt(n++, spurM);
        }
        naechst += SPUR_WEIT;
      }
      s += lang; i++;
    }
    spurPfeile.count = n; spurPfeile.instanceMatrix.needsUpdate = true; spurPfeile.visible = n > 0 && !C.einfahrt;
    // großer Pfeil an der nächsten Abzweigung
    var A = ans.abbiegen;
    if (A && A.meter < 220 && A.meter > 9 && A.ort) {                              // ganz nah verschwindet er, damit er nicht vor der Nase hängt
      var o = hier(A.ort[0], A.ort[1]);
      abbiegePfeil.visible = true;
      abbiegePfeil.position.set(o.x, hoeheBei(o.x, o.z) + 6.2 + Math.sin(zeit * 3) * 0.25, o.z);
      abbiegePfeil.rotation.y = A.kurs;
    } else abbiegePfeil.visible = false;
    // das kleine Navi oben links (dreht sich mit dem Wagen)
    naviZeit -= dt;
    if (naviZeit <= 0) {
      naviZeit = 0.1;
      AUTO.navi(WELTEN.ausritt.karte(), { x: lw[0], z: lw[1], kurs: C.kurs }, route, A && A.meter < 260 ? A : null, ZIEL[richtung]);
    }
  }
  function zeigeKarte() {
    if (modus !== 'fahrt') return;
    modus = 'karte';
    fahrtAus();
    var l = land(C.x, C.z), Z = LAND.GESTUET;
    AUTO.karte(WELTEN.ausritt.karte(), { x: l[0], z: l[1], kurs: C.kurs }, route,
      [{ x: Z.tor[0], z: Z.tor[1] + 30, icon: '🐴', name: GESTUET }, { x: 0, z: -175, icon: '🏡', name: 'Unser Hof' }], 'nah',
      function () { modus = 'fahrt'; AUTO.bedienung(true); kamera.userData.sprung = true; });
  }

  // ---------- Verladen ----------
  // ein Ort hinter dem Anhänger, d Meter hinter dem Heck (negativ = im Anhänger)
  function hinter(d) { var h = heck(), f = vorne(T.kurs); return { x: h.x - f.x * d, z: h.z - f.z * d, y: d < -0.3 ? RAMPE_HOCH : Math.max(0, RAMPE_HOCH * (1 - d / RAMPE_LANG)) }; }
  function beginneVerladen(woher) {
    var g = daten();
    modus = 'verladen';
    stelleRampe(1);
    var angst = woher === 'hof' ? (g.verladen >= 3 ? 0.4 : 0.55) : 0.42;
    V = { woher: woher, schritt: 0, angst: angst, laeuft: 0, von: SCHRITTE[0], nach: SCHRITTE[0], gelobt: true, seit: 9, streichelZeit: 0, drueck: 0, zurueck: false, fertig: 0, schnauben: 2 };
    pferd.wurzel.visible = true; ich.wurzel.visible = true;
    stellePferdHinten(SCHRITTE[0]);
    document.body.className = 'im-welt welt-fahrt';
    KERN.setzeAktion('🥕 Locken');
    kamera.userData.sprung = true;
    if (woher === 'hof') g.verladen++;
  }
  function stellePferdHinten(d) {
    var p = hinter(d);
    pferd.wurzel.position.set(p.x, p.y, p.z); pferd.wurzel.rotation.y = T.kurs;
    pferd.koerper.rotation.x = d < 2.0 && d > -0.3 ? -0.12 : 0;           // auf der Rampe geht es bergauf
  }
  function locken() {
    if (!V || V.laeuft > 0 || V.fertig) return;
    V.seit = 0;
    if (V.angst < MUT_SCHWELLE) {
      V.von = SCHRITTE[V.schritt]; V.schritt++; V.nach = SCHRITTE[V.schritt]; V.laeuft = 1; V.zurueck = false; V.gelobt = false; V.drueck = 0;
      V.angst = Math.min(1, V.angst + 0.1 + 0.04 * V.schritt);
      SOUND.spiel('apfel', 0.5);
      if (V.schritt === 3) KERN.meldung('Jetzt kommt die Rampe. Ganz ruhig …', 'gut');
    } else {
      // drängeln: das Pferd wird nur noch ängstlicher
      V.drueck++;
      V.angst = Math.min(1, V.angst + 0.12);
      if (!SOUND.spiel('schnauben', 0.6)) KERN.ton(260, 0.25, 'sawtooth', 0.05);
      if (V.angst > 0.8 && V.schritt > 0) {
        V.von = SCHRITTE[V.schritt]; V.schritt--; V.nach = SCHRITTE[V.schritt]; V.laeuft = 1; V.zurueck = true;
        KERN.meldung('😟 ' + name() + ' geht lieber wieder zurück. Nicht drängeln!', 'knapp');
      } else KERN.meldung(V.drueck > 1 ? 'Nicht drängeln! Lass ' + name() + ' erst ruhiger werden.' : name() + ' bleibt stehen und schaut ängstlich auf die Rampe.', 'knapp');
    }
  }
  function loben() {
    if (!V || V.fertig) return;
    if (!V.gelobt && V.seit < 3.5) { V.angst = Math.max(0, V.angst - 0.2); V.gelobt = true; KERN.meldung('👍 „Fein machst du das!“', 'gut'); }
    else { V.angst = Math.max(0, V.angst - 0.03); KERN.meldung('„Braves Pferd.“', 'gut'); }
    KERN.ton(620, 0.1, 'triangle', 0.1);
  }
  function streicheln() {
    if (!V || V.fertig || V.streichelZeit > 0) return;
    V.streichelZeit = 2.2;
    V.angst = Math.max(0, V.angst - 0.08);
    if (!SOUND.spiel('brummeln', 0.5)) KERN.ton(180, 0.3, 'sine', 0.06);
  }
  function verladenSchritt(dt) {
    V.seit += dt; V.streichelZeit = Math.max(0, V.streichelZeit - dt);
    if (V.seit > 1.2 && V.laeuft <= 0) V.angst = Math.max(0, V.angst - 0.05 * dt);         // Zeit lassen beruhigt
    var d = V.nach;
    if (V.laeuft > 0) {
      V.laeuft = Math.max(0, V.laeuft - dt / (V.zurueck ? 0.8 : 1.1));
      var t = 1 - V.laeuft; d = V.von + (V.nach - V.von) * t;
      PF.phase += dt * 3.2;
      pferd.bewege('schritt', V.zurueck ? -PF.phase : PF.phase, 1, -1, dt);
      ich.gehe(PF.phase * 1.3, 0.6);
      if (V.laeuft === 0 && V.schritt === SCHRITTE.length - 1 && !V.zurueck) {
        V.fertig = 0.01;
        KERN.klang('perfekt');
        KERN.meldung('🎉 ' + name() + ' steht im Anhänger!', 'perfekt');
        KERN.setzeAktion(null); REITEN.zweit(null);
      }
    } else {
      pferd.bewege('steh', PF.phase, 0, -1, dt);
      ich.gehe(0, 0);
    }
    stellePferdHinten(d);
    // ängstliches Pferd: Kopf hoch, zappelt, schnaubt
    pferd.setzeKopfTief(V.angst < 0.3 ? 0.15 : 0);
    if (V.angst > 0.6) pferd.koerper.rotation.z = Math.sin(zeit * 11) * 0.02 * (V.angst - 0.5) * 2;
    else pferd.koerper.rotation.z = 0;
    V.schnauben -= dt;
    if (V.angst > 0.6 && V.schnauben <= 0) { V.schnauben = 3 + Math.random() * 2; SOUND.spiel('schnauben', 0.35); }
    // die Spielerin geht vorn neben dem Kopf
    var f = vorne(T.kurs), s = { x: Math.cos(T.kurs), z: -Math.sin(T.kurs) };
    var kopf = hinter(d - 1.3), seite = d < 0.5 ? 1.25 : 0.75;
    if (d < 0.5) kopf = hinter(-0.2);
    I.x = kopf.x + s.x * seite; I.z = kopf.z + s.z * seite; I.kurs = T.kurs + (d < 0.5 ? Math.PI : 0) * 0.5;
    ich.setzePose(V.fertig ? 'steh' : 'fuehren'); ich.bewege(dt);
    ich.wurzel.position.set(I.x, d < 0.5 ? 0 : kopf.y * 0.6, I.z); ich.wurzel.rotation.y = d < 0.5 ? T.kurs + Math.PI * 0.5 : T.kurs;
    // Rampe zuklappen, dann geht es los
    if (V.fertig) {
      V.fertig += dt;
      if (V.fertig > 1.2) { stelleRampe(Math.max(0, 1 - (V.fertig - 1.2) / 1.2)); pferd.wurzel.visible = rampe.userData.auf > 0.6; }
      if (V.fertig > 3) losfahren();
    } else {
      REITEN.zweit([{ text: '👍 Loben', tun: loben }, { text: '🤚 Streicheln', tun: streicheln }]);
      var bereit = V.angst < MUT_SCHWELLE;
      KERN.setzeHud(REITEN.kachel('Mut', REITEN.messer(1 - V.angst)) + REITEN.kachel('Schritte', V.schritt + ' / ' + (SCHRITTE.length - 1)) +
        REITEN.kachel(name(), bereit ? '😊 bereit' : '😟 ängstlich', bereit ? '' : 'warn'));
      setzeHinweis(V.laeuft > 0 ? null : !V.gelobt && V.seit < 3.5 ? 'Ein Schritt geschafft! Jetzt schnell loben.' : bereit ? name() + ' traut sich. Lock mit der Möhre (Leertaste oder tippen).' : 'Lass ' + name() + ' Zeit. Streicheln hilft. Erst wenn der Mut-Balken voll genug ist, kommt der nächste Schritt.');
    }
    // Kamera schräg von hinten neben die Rampe
    var mitte = hinter(2.6), sk = { x: Math.cos(T.kurs), z: -Math.sin(T.kurs) };
    var hinten = V && V.woher === 'hof' ? 7.5 : 5, seite = V && V.woher === 'hof' ? 4.5 : 9;      // auf dem Hof stehen Bäume und Häuser daneben: die Kamera bleibt dichter hinter dem Pferd
    kamZiel.set(mitte.x - f.x * hinten - sk.x * seite, 4.2, mitte.z - f.z * hinten - sk.z * seite);
    hv.set(mitte.x + f.x * 0.6, 1.1, mitte.z + f.z * 0.6);
    kamStellen(dt);
  }
  function kamStellen(dt) {
    if (API.test.kamFest) { kamera.position.copy(API.test.kamFest.pos); kamera.lookAt(API.test.kamFest.blick); return; }
    if (kamera.userData.sprung) { kamera.position.copy(kamZiel); kamBlick.copy(hv); kamera.userData.sprung = false; }
    else { kamera.position.lerp(kamZiel, 1 - Math.exp(-3 * dt)); kamBlick.lerp(hv, 1 - Math.exp(-5 * dt)); }
    kamera.lookAt(kamBlick);
  }

  // ---------- Fahren ----------
  function losfahren() {
    modus = 'fahrt';
    V = null;
    pferd.wurzel.visible = false; ich.wurzel.visible = false;
    REITEN.zweit(null); KERN.setzeAktion(null);
    document.body.className = 'im-welt welt-fahrt mit-lenken mit-tempo';
    route = null; routeZeit = 0; ans = null; C.einfahrt = false;
    AUTO.bedienung(true, { kamera: kameraWechseln, karte: zeigeKarte });
    ruhe = 1; ruheTief = 1; stampf = 0; vAlt = 0; aq = 0;
    kamera.userData.sprung = true;
    SOUND.spiel('klick', 0.6);
    if (!steuerGezeigt) {
      steuerGezeigt = true;
      modus = 'karte';
      fahrtAus();
      KERN.zeigeKarte('mitte', '<h2>🚙 Losfahren</h2><div class="details"><b>↑</b> Gas, <b>↓</b> bremsen (im Stand: rückwärts), <b>← →</b> lenken, <b>C</b> Kamera, <b>K</b> Karte.<br>' +
        '<b>iPad / iPhone:</b> rechts unten sind <b>Gas</b> und <b>Bremse</b>. Gelenkt wird mit einem Finger der anderen Hand: aufsetzen und nach links oder rechts schieben. Oder tipp auf <b>📱</b> und dreh das Gerät wie ein Lenkrad (quer halten), dann ist die Bremse links.<br>' +
        '<b>Blaue Pfeile</b> auf der Straße zeigen den Weg, ein großer Pfeil schwebt über der nächsten Abzweigung. Oben links ist das Navi, <b>🗺️</b> zeigt die ganze Karte. <b>🎥</b> wechselt in den Blick aus dem Auto.<br><br>' +
        (opt.pferd ? 'Vor engen Kurven bremsen und nicht über die Wiese holpern. Dann bleibt ' + esc(name()) + ' im Anhänger ruhig.' : 'Vor engen Kurven bremsen und nicht über die Wiese holpern.') + '</div>',
        [{ text: 'Los geht\'s', aktion: function () { KERN.schliesseKarte(); modus = 'fahrt'; AUTO.bedienung(true); } }]);
    }
  }
  function fahrtSchritt(dt) {
    var gas = AUTO.gas(), lenk = AUTO.lenk();
    // einmal in der Einfahrt, rollt der Wagen von selbst weiter, bis er steht
    if (!C.einfahrt) C.einfahrt = richtung === 'hin' ? C.z > 700 && C.z < 760 && Math.abs(C.x - GH.x) < 26 : Math.hypot(C.x - HOF_EIN.x, C.z - HOF_EIN.z) < 7;
    var imZiel = C.einfahrt;
    var S = strasseBei(C.x, C.z); C.neben = Math.max(0, S.d); C.art = S.art; C.name = S.name;
    var aufWiese = S.d > NEBEN;
    if (imZiel) {
      // in die Einfahrt: der Wagen rollt von selbst bis zum Halteplatz
      var halt = richtung === 'hin' ? GH : HOF_HALT, rest = Math.hypot(halt.x - C.x, halt.z - C.z);
      var soll = Math.atan2(halt.x - C.x, halt.z - C.z);
      if (rest > 0.6) C.kurs += winkel(soll - C.kurs) * Math.min(1, dt * 2);
      if (C.v < 2.5 && rest > 3) C.v += 2 * dt;
      var vz = Math.min(Math.max(0, C.v), Math.sqrt(2 * 1.8 * Math.max(0, rest - 0.4)));
      C.v = Math.max(0, C.v - Math.max(0, C.v - vz) * Math.min(1, dt * 4));
      if (rest < 1.2 || C.v < 0.05) C.v = Math.max(0, C.v - 3 * dt);
      if (C.v < 0.03 && rest < 6) { C.v = 0; angekommen(); }
    } else {
      // Lenkung: Die Räder folgen dem Lenkrad fast sofort. Die Eingabe wird nie gedämpft oder gefiltert.
      if (AUTO.nurTasten()) {
        // Pfeiltasten: Das Lenkrad dreht in gut einer Viertelsekunde ganz ein (bei Tempo etwas langsamer) und schnell zurück zur Mitte.
        var zu = Math.abs(lenk) > 0.01 && Math.sign(lenk) === Math.sign(C.lenk || lenk), rate = zu ? FAHR.tasten / (1 + Math.abs(C.v) / 14) : FAHR.tastenZurueck;
        var zielL = lenk * Math.max(FAHR.tastenSchnell, Math.min(1, 1.15 - Math.abs(C.v) / 26));       // bei Tempo lenken die Tasten nicht ganz so weit ein
        C.lenk += Math.max(-rate * dt, Math.min(rate * dt, zielL - C.lenk));
      } else C.lenk += (lenk - C.lenk) * Math.min(1, dt * FAHR.folgt);
      var vmax = aufWiese ? TEMPO_WIESE : TEMPO[S.art] || TEMPO_STRASSE;
      var a;
      if (gas > 0.05) a = C.v < -0.1 ? FAHR.bremse : FAHR.antritt * gas * Math.max(0, 1 - Math.pow(Math.max(0, C.v) / vmax, 3));
      else if (gas < -0.05) a = C.v > 0.3 ? -FAHR.bremse * -gas : (C.v > -FAHR.rueck ? -2.6 * -gas : 0);       // Bremse im Stand = rückwärts
      else a = -FAHR.rollen * Math.sign(C.v) - C.v * 0.03;
      if (C.v > vmax + 0.3) a = Math.min(a, aufWiese ? -5 : -2.5);               // im Dorf und auf dem Feldweg rollt der Wagen sanft auf das erlaubte Tempo herunter
      a -= 9.8 * Math.sin(C.steig) * 0.25;                                       // bergauf zieht es ein wenig, bergab schiebt es
      C.v += a * dt; C.a = a;
      if (Math.abs(C.v) < 0.05 && Math.abs(gas) < 0.05) C.v = 0;
    }
    var f = vorne(C.kurs), va = Math.abs(C.v);
    // Volles Lenkrad = so eng, wie es bei diesem Tempo geht: langsam der engste Kreis, schnell so viel, wie die Reifen halten
    var drehMax = va < 0.05 ? 0 : Math.min(va / FAHR.kreis, FAHR.halt / va);
    var dreh = imZiel ? 0 : C.lenk * drehMax * (C.v < 0 ? -1 : 1);
    if (!imZiel) {
      C.kurs += dreh * dt;
      // Helfer (nur vorwärts, auf der Straße): Wer kaum lenkt, bleibt in der Spur. Wer lenkt, bestimmt allein.
      if (S.tx !== undefined && C.v > 3 && S.d < 1.5) {
        var frei = Math.pow(1 - Math.min(1, Math.abs(lenk) * 1.6), 2);              // 1 = Lenkrad gerade, 0 = man lenkt deutlich
        var tk = Math.atan2(S.tx, S.tz), wk = winkel(tk - C.kurs);
        if (Math.abs(wk) > Math.PI / 2) wk = winkel(wk + Math.PI);                 // die Straße hat zwei Richtungen: die nehmen, in die man fährt
        if (Math.abs(wk) < 0.45) C.kurs += wk * Math.min(1, FAHR.spur * frei * dt);
        // am Rand: die Nase ein Stück zurück zur Mitte der Straße drehen
        var lq = land(C.x, C.z), sx = lq[0] - S.mx, sz = lq[1] - S.mz, seite = sx * S.tz - sz * S.tx;      // plus = links von der Mitte (in Richtung tx, tz gesehen)
        var richtung2 = Math.cos(winkel(tk - C.kurs)) >= 0 ? 1 : -1, randNah = Math.max(0, Math.min(1, (S.d + 1.2) / 1.6));
        if (randNah > 0 && Math.abs(wk) < 0.6) C.kurs -= Math.sign(seite) * richtung2 * FAHR.rand * randNah * (0.35 + 0.65 * frei) * dt;
      }
    }
    C.x += f.x * C.v * dt; C.z += f.z * C.v * dt;
    // Der Wagen legt sich in die Kurve und nickt beim Gasgeben und Bremsen (nur ein bisschen)
    C.wiege += (Math.max(-0.05, Math.min(0.05, dreh * C.v * FAHR.wiegen)) - C.wiege) * Math.min(1, dt * 6);
    C.nick += (Math.max(-0.04, Math.min(0.04, (imZiel ? 0 : C.a) * FAHR.nicken)) - C.nick) * Math.min(1, dt * 5);
    // Bäume, Häuser und der Rand der Welt: Wer nur streift, rutscht daran entlang. Wer frontal dagegen fährt, bleibt fast stehen.
    var H = hindernisseBei(C.x, C.z), BU = FERIEN.bus();
    { var hw = land(C.x, C.z); FERIEN.wagenBei(hw[0], hw[1] + LAND.DZ); }                  // damit der Bus hinter einem anhält
    if (BU && BU.zustand !== 'weg' && !BU.durch) { var bq = hier(BU.x, BU.z - LAND.DZ), bf = vorne(BU.kurs); H.push([bq.x + bf.x * 1.7, bq.z + bf.z * 1.7, 1.3], [bq.x - bf.x * 1.7, bq.z - bf.z * 1.7, 1.3]); }      // der Bus der Ferienkinder
    if (imZiel && richtung !== 'hin') H = [];          // in die Hofeinfahrt rollt der Wagen von selbst: da bleibt er an keinem Zaunpfosten hängen
    for (var b = 0; b < H.length; b++) {
      var B = H[b], dx = C.x - B[0], dz = C.z - B[1], dd = Math.hypot(dx, dz), r = B[2] + 1.3;
      if (dd < r && dd > 0.01) {
        var frontal = Math.max(0, -(f.x * dx + f.z * dz) / dd) * (C.v > 0 ? 1 : 0);        // 1 = genau drauf zu, 0 = seitlich vorbei
        C.x = B[0] + dx / dd * r; C.z = B[1] + dz / dd * r;
        if (frontal > 0.55 && Math.abs(C.v) > 2) { ruhe -= 0.12; stampfen(); KERN.klang('abwurf'); C.v *= 0.3; }
        else { C.kurs += Math.sign(f.z * dx - f.x * dz) * 0.5 * dt; C.v *= 1 - Math.min(0.5, 1.2 * dt); }                // streifen: Nase weg vom Hindernis
      }
    }
    // im Wasser geht es nicht weiter (Brücken nehmen!)
    var lw = land(C.x, C.z), st = LAND.wasserStand(lw[0], lw[1]);
    if (st !== null && !LAND.aufBruecke(lw[0], lw[1]) && hoeheBei(C.x, C.z) + 0.5 < st - 0.25) { C.x -= f.x * C.v * dt * 1.5; C.z -= f.z * C.v * dt * 1.5; if (Math.abs(C.v) > 1) KERN.meldung('💦 Zu tief! Fahr über eine Brücke.', 'knapp'); C.v = 0; }
    var LB = LAND.B;
    C.x = Math.max(LB.x0 + O.x + 40, Math.min(LB.x1 + O.x - 40, C.x)); C.z = Math.max(LB.z0 + O.z + 40, Math.min(LB.z1 + O.z - 40, C.z));
    // Anhänger zieht hinterher
    T.kurs += C.v / 3.6 * Math.sin(winkel(C.kurs - T.kurs)) * dt;
    var knick = winkel(C.kurs - T.kurs);
    if (Math.abs(knick) > 1.1) T.kurs = C.kurs - Math.sign(knick) * 1.1;
    // Ruhe im Anhänger: Das Pferd wird nur unruhig, wenn man länger mit viel Tempo durch eine Kurve zieht, über die Wiese holpert
    // oder irgendwo anstößt. Kurz am Lenkrad zucken und kräftig bremsen macht ihm nichts aus.
    aq += (Math.abs(C.v * dreh) - aq) * Math.min(1, dt * 2);
    vAlt = C.v;
    var vorher = ruhe;
    if (aq > RUHE_KURVE) ruhe -= (aq - RUHE_KURVE) * 0.05 * dt;
    if (aufWiese && Math.abs(C.v) > 2.5) ruhe -= 0.02 * dt * Math.abs(C.v) / 6;
    if (ruhe === vorher) ruhe += RUHE_ERHOLT * dt;
    ruhe = opt.pferd ? Math.max(0, Math.min(1, ruhe)) : 1;                     // leerer Anhänger: da wird niemand unruhig
    ruheTief = Math.min(ruheTief, ruhe);
    if (ruhe < vorher - 0.004 * dt * 60 && stampfZeit <= 0) stampfen();
    stampfZeit = Math.max(0, stampfZeit - dt);
    T.wackel = Math.max(0, T.wackel - dt * 1.5);
    zeigeGespann();
    // Motor
    // Motor: wird mit dem Tempo heller und „schaltet“ in vier Gängen (jeder Gang fängt wieder tiefer an)
    var gangBreit = TEMPO_STRASSE / 3.4, gang = Math.min(3, Math.floor(va / gangBreit)), imGang = Math.min(1, (va - gang * gangBreit) / gangBreit);
    SOUND.schleife('traktor', 0.14 + 0.2 * Math.min(1, va / TEMPO_STRASSE) + (gas > 0.05 ? 0.1 : 0), 0.8 + 0.5 * imGang + 0.07 * gang);
    fahrtKamera(dt);
    sonne.folge(C.x, 0, C.z);
    // Navi: kürzester Weg zum Ziel, alle 2 Sekunden neu, wenn man vom Weg abkommt
    routeZeit -= dt;
    if (!route || (routeZeit <= 0 && ans && ans.weg > 25)) {
      var zl = ZIEL[richtung];
      route = navi.weg(lw[0], lw[1], zl[0], zl[1]); routeZeit = 2;
    }
    ans = AUTO.ansage(route, lw[0], lw[1]);
    zeigeWeg(dt, lw);
    var kmh = Math.round(Math.abs(C.v) * 3.6);
    maleTacho(kmh);
    var erlaubt = Math.round((aufWiese ? TEMPO_WIESE : TEMPO[S.art] || TEMPO_STRASSE) * 3.6 / 5) * 5;
    KERN.setzeHud(REITEN.kachel('Tempo', kmh + ' km/h') + REITEN.kachel(aufWiese ? 'Wiese' : S.art === 'dorf' ? 'Im Dorf' : S.art === 'weg' ? 'Feldweg' : 'Straße', 'bis ' + erlaubt) + (opt.pferd ? REITEN.kachel('Ruhe im Anhänger', REITEN.messer(ruhe), ruhe < 0.35 ? 'warn' : '') : '') +
      REITEN.kachel(richtung === 'hin' ? 'Zum Gestüt' : 'Nach Hause', ans ? Math.max(0, Math.round(ans.rest / 10) * 10) + ' m' : '–'));
    var navText = null;
    if (ans && ans.weg > 25) navText = '🗺️ Du bist vom Weg ab. Tipp auf 🗺️ (Taste K): die blaue Linie zeigt, wie es weitergeht.';
    else if (ans && ans.abbiegen && ans.abbiegen.meter < 260) {
      var A = ans.abbiegen, m = Math.round(A.meter / 10) * 10;
      navText = (A.links ? '⬅️ ' : '➡️ ') + (m < 25 ? 'Jetzt ' : 'In ' + m + ' m ') + (A.links ? 'links' : 'rechts') + ' abbiegen: ' + A.strasse;
    } else if (ans && ans.rest < 160 && !imZiel) navText = richtung === 'hin' ? '🐴 Gleich ist das Gestüt da!' : '🏡 Gleich bist du zu Hause!';
    setzeHinweis(imZiel ? null : aufWiese ? 'Zurück auf die Straße! Auf der Wiese holpert es.' : aq > RUHE_KURVE && opt.pferd ? '🐴 Langsamer in der Kurve!' : navText);
  }
  function stampfen() {
    if (!opt.pferd) { T.wackel = 1; return; }
    stampfZeit = 2.5; stampf++;
    T.wackel = 1;
    KERN.huf(0.5, 140); setTimeout(function () { KERN.huf(0.45, 120); }, 160); setTimeout(function () { KERN.huf(0.4, 150); }, 380);
    var t = ruhe < 0.35 ? '😣 ' + name() + ' trampelt im Anhänger! Fahr ganz ruhig.' : '🐴 Rums! ' + name() + ' muss sich festhalten. Langsamer!';
    KERN.meldung(t, 'knapp');
  }
  function sterneVon(r) { return r >= 0.8 ? 3 : r >= 0.55 ? 2 : r >= 0.3 ? 1 : 0; }
  function angekommen() {
    modus = 'ankunft';
    var g = daten(), st = sterneVon(ruhe), heute = KALENDER.tag();
    var lohn = '';
    var feld = richtung === 'hin' ? 'lohnHin' : 'lohnHeim';
    if (g[feld] !== heute) { g[feld] = heute; lohn = STAND.belohne(opt.pferd ? 2 + st * 2 : 2, richtung === 'hin' ? 'Fahrt zum Gestüt' : 'Fahrt nach Hause'); }
    else lohn = '<div class="details"><small>Münzen für diese Fahrt gibt es nur einmal am Tag.</small></div>';
    if (richtung === 'hin') g.besuche++;
    STAND.speichere();
    KERN.klang(st >= 2 ? 'gut' : 'knapp');
    var lob = st === 3 ? name() + ' ist ganz entspannt angekommen. Toll gefahren!' : st === 2 ? name() + ' ist ein bisschen durchgeschüttelt, aber zufrieden.' :
      st === 1 ? name() + ' ist ganz verschwitzt vor Aufregung. Nächstes Mal langsamer durch die Kurven!' : name() + ' zittert vor Aufregung. Im Anhänger kann sich ein Pferd nirgends festhalten. Fahr ganz langsam und vorsichtig!';
    var ruheText = opt.pferd ? 'Ruhe im Anhänger: ' + sterne3(st) + '<br>' + esc(lob) : 'Gut gefahren!';
    KERN.setzeHud(''); setzeHinweis(null);
    fahrtAus(); zeigeCockpit(false);
    if (richtung === 'hin') {
      KERN.zeigeKarte('mitte', '<div class="klein">Angekommen</div><h2>🐴 ' + GESTUET + '</h2><div class="details">' + ruheText + '</div>' + lohn,
        [{ text: 'Aussteigen', aktion: function () { KERN.schliesseKarte(); ausladen(); } }]);
    } else {
      HOFTAG.vergeht(1);
      if (opt.papa) { PAPA.angekommen(opt.papa); ruheText += '<br><br>💙 ' + esc(name()) + ' steht noch im Anhänger. <b>Führ ihn gleich hinaus.</b>'; }
      KERN.zeigeKarte('mitte', '<div class="klein">Wieder zu Hause</div><h2>🏡 Gut angekommen!</h2><div class="details">' + ruheText + '</div>' + lohn,
        [{ text: REITEN.heimText(opt), aktion: function () { var o = opt; modus = 'aus'; REITEN.heim(o, { art: 'fahrt', pferdId: o.pferd && o.pferd.id }); } }]);
    }
  }

  // ---------- Angekommen: aussteigen ----------
  // Ab hier spielt es in der Landschaft vom Ausritt weiter (js/ausritt.js), am selben Ort: Dort steht dasselbe Gestüt (js/hengsthof.js),
  // und man kann frei herumlaufen, zu den Hengsten hinein und auch zu Fuß wieder weg.
  function ausladen() {
    var o = opt; modus = 'aus';
    var mit = {}; for (var k in o) mit[k] = o[k];
    mit.vomHof = true; mit.hof = true; mit.zuFuss = true; mit.ohnePferd = !o.pferd;
    mit.durch = { x: LAND.GESTUET.tor[0] + 2.6, z: LAND.GESTUET.tor[1] + 26, kurs: Math.PI / 2 };
    mit.gestuet = { opt: o, ruhe: ruheTief, heim: heim };
    WELTEN.ausritt.start(mit);
  }
  // und wieder heim: Frau Hollmann hat das Gespann schon umgedreht
  function heim(o) {
    opt = o || {};
    betreten();
    richtung = 'heim'; ruhe = 1; ruheTief = 1;
    if (opt.papa) pferd.setzeFell(opt.pferd.fell);        // der Papa vom Fohlen fährt mit (js/papa.js)
    stelleGespann(GH.x, 716, Math.PI); zeigeCockpit(false);
    if (opt.pferd) beginneVerladen('gestuet'); else losfahren();
  }

  // Die Karte zu einem Hengst (auch für das Land, js/ausritt.js: dort sieht man die Hengste beim Ausreiten über den Zaun).
  // Merkt sich, dass man ihn kennt, und gibt beim dritten Hengst den Lohn.
  function hengstKarte(h) {
    var g = daten(), lohn = '';
    g.hengste[h.id] = true;
    if (!g.lohnHengste && HENGSTE.every(function (x) { return g.hengste[x.id]; })) { g.lohnHengste = true; lohn = STAND.belohne(5, 'alle drei Hengste kennengelernt'); }
    STAND.speichere();
    if (!SOUND.spiel('wiehern', 0.35, 0.95)) KERN.ton(600, 0.3, 'sawtooth', 0.04);
    return '<div class="klein">Hengst im ' + GESTUET + '</div><h2>🐴 ' + h.name + '</h2><div class="details">' + h.farbe + ', ' + h.alter + ' Jahre, ' + h.wesen +
      '<br>Tempo ' + sterne(h.tempo) + ' · Springen ' + sterne(h.sprung) + ' · Ausdauer ' + sterne(h.ausdauer) + '<br><br>' + esc(h.erbe) +
      '<br><small>Hengste sind stark und manchmal ungestüm. Geh langsam zu ihnen hin, dann lernen sie, dir zu vertrauen.</small></div>' + lohn;
  }
  // ---------- Schleife ----------
  function schritt(dt, z) {
    zeit = z;
    if (modus === 'aus') return;
    LAND.schritt(landG, dt, kamera.position.x, kamera.position.z);        // die Hengste und Frau Hollmann im Gestüt
    if (modus === 'verladen') verladenSchritt(dt);
    else if (modus === 'fahrt') fahrtSchritt(dt);
    else if (modus === 'karte' && !V) { zeigeGespann(); if (ich.wurzel.visible) { ich.bewege(dt); } }
    else if (modus === 'karte' && V) { zeigeGespann(); }
    if (modus === 'karte' || modus === 'ankunft') { kamStellen(dt); }
    var la = land(C.x, C.z); leben.schritt(dt, kamera, { x: la[0], z: la[1], breit: 2.6 });        // vor dem Auto geht man zur Seite
    LAND.sicht(landG, kamera.position.x, kamera.position.z, szene.fog.far + 20);
    himmel.schritt(dt, zeit, kamera);
    // der echte Hof: Sein Leben geht weiter, solange man ihn vom Auto aus sehen kann (wie beim Ausritt)
    var hl = land(kamera.position.x, kamera.position.z);
    WELTEN.hof.gastSchritt(dt, zeit, LAND.rechteckAbstand(LAND.HOFR, hl[0], hl[1]) < 260, kamera);
  }

  // ---------- Hof: Wagen und Anhänger stehen östlich der Zufahrt ----------
  var HOF_ORT = null, hofRampe = null;
  // auf: 0 = Klappe zu, 1 = sie liegt als Rampe am Boden
  function stelleHofRampe(auf) { if (hofRampe) hofRampe.rotation.x = (1 - auf) * (Math.PI / 2) - auf * Math.asin(RAMPE_HOCH / RAMPE_LANG); }
  // Wo ist ein Pferd, das d Meter hinter dem Heck steht? (negativ = noch drinnen; y = wie hoch der Boden dort ist)
  function hofHinter(d) { return { x: HOF_ORT.x, z: HOF_ORT.z - 1.4 + d, kurs: HOF_GESPANN.kurs, y: Math.max(0, Math.min(1, 1 - d / 1.5)) * RAMPE_HOCH }; }
  function baueHof(ctx) {
    var s = ctx.szene, G = HOF_GESPANN, f = vorne(G.kurs);
    API.test.hof = ctx;
    var w = new THREE.Group(); w.position.set(G.x, 0, G.z); w.rotation.y = G.kurs; s.add(w);
    var wAlt = [BAU.kasten(1.9, 1.6, 4.3, 0x2f5a3a, w, 0, 1.0, 0)];
    MODELLE3D.setze('gelaendewagen', w, { vordreh: -Math.PI / 2, masse: [2.0, 2.2, 4.4], statt: wAlt });
    var ax = G.x - f.x * 4.55, az = G.z - f.z * 4.55;
    var a = new THREE.Group(); a.position.set(ax, 0, az); a.rotation.y = G.kurs; s.add(a);
    var aAlt = [BAU.kasten(1.8, 2.1, 3.4, 0xe9e4d8, a, 0, 1.45, -0.5)];
    MODELLE3D.setze('anhaenger', a, { vordreh: -Math.PI / 2, masse: [1.9, 2.5, 4.6], statt: aAlt });
    hofGespann = [w, a];
    // Die Klappe am Heck hängt unten an einem Scharnier. So geht sie auf, wenn das Papa-Pferd aussteigt (js/papa.js).
    hofRampe = new THREE.Group(); hofRampe.position.set(0, RAMPE_HOCH, -2.3); a.add(hofRampe);
    BAU.kasten(1.56, 0.07, RAMPE_LANG, 0x8a8f96, hofRampe, 0, 0, -RAMPE_LANG / 2).castShadow = true;
    for (var l = 0; l < 6; l++) BAU.kasten(1.5, 0.04, 0.05, 0x5a5f66, hofRampe, 0, 0.05, -0.15 - l * 0.26);
    // hinter der Klappe ist es dunkel: Dort drinnen steht das Pferd
    BAU.kasten(1.46, 1.72, 0.03, 0x1d1a17, a, 0, RAMPE_HOCH + 0.86, -2.31);
    stelleHofRampe(0);
    var hx = ax - f.x * 2.3, hz = az - f.z * 2.3;            // Heck
    HOF_ORT = { x: hx - f.x * 1.4, z: hz - f.z * 1.4 };
    ctx.waende.push([G.x - 1.1, G.z - 2.3, G.x + 1.1, hz + 0.05]);        // gilt so, weil das Gespann nach Norden schaut
    var sch = BAU.wegweiser('🚚 Zum ' + GESTUET, { hoehe: 0.55, fuss: 1.2 }); sch.position.set(G.x + 2.4, 0, hz + 1.2); sch.rotation.y = -Math.PI / 2; s.add(sch);
    ctx.ORT.fahrt = { tor: [HOF_ORT.x - 0.6, HOF_ORT.z + 0.6] };       // hier steht man nach der Heimfahrt
  }
  // Was kann man am Anhänger tun? starte() fährt los (vom Hof aus über losreiten)
  function aktionen(vor, S, P, starte, starteAllein) {
    if (!HOF_ORT || S.reitet) return;
    var x = HOF_ORT.x, z = HOF_ORT.z, r = 3;
    if (Math.hypot(S.x - x, S.z - z) > r || PAPA.imWagen()) return;      // erst steigt das Papa-Pferd aus
    if (P && P.gast && PAPA.neu()) return;
    if (P && P.gast) { vor(x, z, r, null, null, P.def.name + ' ist noch zu Besuch. ' + PAPA.abholText()); return; }
    var std = KALENDER.stunde();
    if (WETTER.gewitter()) vor(x, z, r, null, null, 'Bei Gewitter fährt niemand mit dem Anhänger los.');
    else if (std < 8 || std >= 19) vor(x, z, r, null, null, 'Das Gestüt hat von 8 bis 19 Uhr geöffnet. Morgen wieder!');
    else if (!P) vor(x, z, r, '🚙 Allein zum Gestüt fahren', starteAllein, 'Führe ein Pferd hierher, wenn es mitkommen soll.');
    else if (typeof HOFLEBEN !== 'undefined' && HOFLEBEN.krank(P)) vor(x, z, r, null, null, P.def.name + ' ist krank und bleibt heute zu Hause. Die Tierärztin steht östlich vom Stall.');
    else if (ZUCHT.schont(P)) vor(x, z, r, null, null, P.def.name + ' wird geschont und fährt jetzt nicht mit dem Anhänger.');
    else vor(x, z, r, '🚚 Mit ' + P.def.name + ' zum Gestüt fahren', starte);
  }

  // ---------- Welt ----------
  function zeigeHofGespann(an) { hofGespann.forEach(function (g) { g.visible = an; }); }
  function betreten() {
    if (!gebaut) baue();
    API.szene = szene; API.kamera = kamera;
    KERN.betrete(API);
    VERBUND.leihe(szene, O.x, VERBUND.SPALT, O.z - LAND.DZ);      // der echte Hof mit Häusern, Pferden und Kindern
    zeigeHofGespann(false);
    ich.setzeOutfit && ich.setzeOutfit(KERN.spieler().outfit);
    if (opt.pferd && opt.pferd.fell) pferd.setzeFell(opt.pferd.fell);
    pferd.setzeZaum(true, false); pferd.setzeKopfTief(0);
    pferd.wurzel.visible = ich.wurzel.visible = false;
  }
  var API = {
    titel: '🚚 Pferdewagen', musik: 'ausritt',          // unterwegs läuft die Gitarre vom Ausritt
    start: function (o) {
      opt = o || {};
      betreten();
      richtung = 'hin'; ruhe = 1; ruheTief = 1;
      stelleGespann(HOF_START.x, HOF_START.z, Math.PI);
      modus = 'karte';
      var neu = daten().besuche === 0;
      KERN.zeigeKarte('mitte', '<div class="klein">Ausflug</div><h2>🚚 Ab zum ' + GESTUET + '</h2><div class="details">' +
        (neu ? 'Im ' + GESTUET + ' wohnen drei Hengste, und ' + LEITERIN + ' erklärt dir, wie Pferdezucht geht.<br><br>' : '') +
        (!opt.pferd ? 'Heute fährst du allein. Der Anhänger bleibt leer.</div>' : 'Zuerst muss ' + esc(name()) + ' in den Anhänger. Viele Pferde haben Angst vor der dunklen Rampe.<br>' +
        '🥕 <b>Locken</b> (Leertaste oder tippen), wenn ' + esc(name()) + ' sich traut. 👍 <b>Loben</b> nach jedem Schritt. 🤚 <b>Streicheln</b> und Zeit lassen beruhigt.<br><b>Drängeln macht es schlimmer!</b></div>'),
        [{ text: 'Los geht\'s', aktion: function () { KERN.schliesseKarte(); if (opt.pferd) beginneVerladen('hof'); else losfahren(); } },
         { text: REITEN.heimText(opt), klasse: 'zweit', aktion: function () { var o2 = opt; modus = 'aus'; REITEN.heim(o2, null); } }]);
      kamZiel.set(HOF_START.x + 4.5, 4.2, HOF_START.z + 16.9); hv.set(HOF_START.x, 1.1, HOF_START.z + 9); kamera.userData.sprung = true;
      try { kamArt = localStorage.getItem('reitturnier_autokam') === 'cockpit' ? 'cockpit' : 'hinten'; } catch (e) {}
    },
    schritt: schritt,
    aktion: function () {
      if (modus === 'verladen') locken();
    },
    tipp: function () { API.aktion(); },
    zurueck: function () { var o = opt; modus = 'aus'; fahrtAus(); REITEN.heim(o, null); },
    leben: function () { return leben; },
    verlaesst: function () { modus = 'aus'; V = null; setzeHinweis(null); fahrtAus(); FERIEN.wagenBei(); VERBUND.gibZurueck(); zeigeHofGespann(true); },
    zustand: function () { return { modus: modus, richtung: richtung, ruhe: ruhe, C: C, T: T, V: V, I: I, route: route, ansage: ans, kamArt: kamArt, land: land(C.x, C.z) }; },
    tasteGedrueckt: function (code) { if (modus !== 'fahrt') return; if (code === 'KeyC') kameraWechseln(); else if (code === 'KeyK') zeigeKarte(); }
  };

  // Werkzeuge zum Ausprobieren und Prüfen
  API.test = {
    stelleGespann: stelleGespann, hier: hier, land: land, hoeheBei: hoeheBei, strasseBei: strasseBei, navi: function () { return navi; },
    // aufs Land gesetzt: lx, lz = Land-Ort, kurs = Richtung
    setzeLand: function (lx, lz, kurs) { var q = hier(lx, lz); stelleGespann(q.x, q.z, kurs); route = null; },
    kamera: kameraWechseln, karte: zeigeKarte,
    setzeAngst: function (a) { if (V) V.angst = a; }, locken: locken, loben: loben, losfahren: losfahren,
    nachGestuet: function () { var q = hier(760, 200); stelleGespann(q.x, q.z, 0); losfahren(); KERN.schliesseKarte(); modus = 'fahrt'; AUTO.bedienung(true); },
    ausladen: function () { KERN.schliesseKarte(); stelleGespann(GH.x, GH.z, 0); ausladen(); },
    heim: heim
  };

  WELTEN.fahrt = API;
  return { HENGSTE: HENGSTE, GESTUET: GESTUET, hengstKarte: hengstKarte, baueHof: baueHof, hofRampe: stelleHofRampe, hofHinter: hofHinter, aktionen: aktionen, zeigeHofGespann: zeigeHofGespann, welt: API };
})();
