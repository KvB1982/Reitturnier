// ============================================================
//  PFERDEHOF  -  Stall mit Boxen, Vorratsraum, Reitladen, Weide,
//  Schrittmaschine, Longierzirkel und die Wege zu allen Reitplaetzen
// ============================================================
//  Himmelsrichtungen: x = Osten, z = Sueden.  Die Kamera schaut immer nach Norden.
WELTEN.hof = (function () {
  'use strict';
  var gebaut = false, baut = false, szene, kamera, sonne;
  var S = null;                 // Spielerin: { x, z, kurs, phase, tempo, traegt, fuehrt, figur }
  var pferde = [];              // alle Pferde des Hofs
  var maedchen = [];            // die anderen Reitmaedchen
  var waende = [], kreise = []; // woran man nicht vorbeikommt
  var hindKreise = [];          // die Hindernisse: Auch ein geführtes Pferd geht außen herum
  var dach, suedWand, boxen = [], orte = {};
  var modus = 'frei';           // frei | pflege | longe | karte
  var buehne = null;                    // im Modus 'tisch': wer spielt die Szene (js/tisch.js oder js/mithelfen.js)?
  var zeit = 0, drinnen = 0;

  var HOF_BEWUCHS = 0;      // so viele Dreiecke hat der Bewuchs (zum Nachmessen)
  var STALL = { x0: -12, x1: 8, z0: -6.5, z1: 6.5, gang: 1.5 };
  var ORT = {
    start: [12, 3],
    training: { tor: [-20.5, 22], platz: [-52, 12, -22, 32] },
    turnier: { tor: [20.5, 22], platz: [22, 12, 52, 32] },
    longe: { tor: [-10, 24.6], mitte: [-10, 34], r: 8 },
    maschine: { tor: [12, 26.8], mitte: [12, 34], r: 6 },
    rennbahn: { tor: [-34, 44] },
    gelaende: { tor: [36, 44] },
    // platz = die ganze große Koppel, kern = die Ecke am Tor, in der Pferde und Fohlen grasen (so findet man sie schnell)
    weide: { tor: [-17, -2], platz: [-118, -25, -18, 6], kern: [-48, -14, -18, 6],
      bach: [[-74, -25.5], [-78, -17.5], [-72, -10], [-77, -2], [-74, 6.5], [-79, 11], [-92, 14.5], [-106, 13.5], [-118, 12], [-131, 13]],             // der Bach fließt von Norden quer durch die Koppel, unter dem Zaun hindurch und nach Westen weiter zur Silberach (im Land: „Koppelabfluss“)
      staemme: [[-56, -15, 0.5, 2.6], [-98, -8, -0.35, 2.8]] },                       // Baumstämme zum Drüberspringen: x, z, Drehung, halbe Länge

    futter: { hafer: [1.2, -5.6], heu: [4, -5.6], moehre: [6.8, -5.6] },
    laden: [4, 5.2], mist: [-16, -9],
    putzplatz: { mitte: [-9, 14.3] }, ausritt: { tor: [0, 46.5] }
  };

  // ---------- Bauen ----------
  function wand(x0, z0, x1, z1, h, farbe, eltern, ohneStoss) {
    var b = Math.max(0.18, Math.abs(x1 - x0)), t = Math.max(0.18, Math.abs(z1 - z0));
    var m = BAU.kasten(b, h, t, farbe, eltern || szene, (x0 + x1) / 2, h / 2, (z0 + z1) / 2);
    if (!ohneStoss) waende.push([Math.min(x0, x1) - 0.09, Math.min(z0, z1) - 0.09, Math.max(x0, x1) + 0.09, Math.max(z0, z1) + 0.09]);
    return m;
  }
  function zaunRechteck(r, tor, farbe) {
    // r = [x0, z0, x1, z1], tor = { seite: 'o'|'w'|'n'|'s', bei, breit }
    var x0 = r[0], z0 = r[1], x1 = r[2], z1 = r[3], teile = [];
    function seite(a, b, name) {
      if (tor && tor.seite === name) {
        var laengs = name === 'n' || name === 's';
        var m1 = laengs ? [tor.bei - tor.breit / 2, a[1]] : [a[0], tor.bei - tor.breit / 2];
        var m2 = laengs ? [tor.bei + tor.breit / 2, a[1]] : [a[0], tor.bei + tor.breit / 2];
        teile.push([a, m1], [m2, b]);
      } else teile.push([a, b]);
    }
    seite([x0, z0], [x1, z0], 'n'); seite([x0, z1], [x1, z1], 's'); seite([x0, z0], [x0, z1], 'w'); seite([x1, z0], [x1, z1], 'o');
    teile.forEach(function (t) {
      szene.add(BAU.zaun(t, { farbe: farbe }));
      waende.push([Math.min(t[0][0], t[1][0]) - 0.12, Math.min(t[0][1], t[1][1]) - 0.12, Math.max(t[0][0], t[1][0]) + 0.12, Math.max(t[0][1], t[1][1]) + 0.12]);
    });
  }
  function rundZaun(mx, mz, r, torWinkel, farbe) {
    var pkt = [], n = 28, luecke = 2.4 / r;
    for (var i = 0; i <= n; i++) {
      var w = torWinkel + luecke / 2 + (Math.PI * 2 - luecke) * i / n;
      pkt.push([mx + Math.sin(w) * r, mz + Math.cos(w) * r]);
    }
    szene.add(BAU.zaun(pkt, { farbe: farbe, abstand: 2 }));
    kreise.push([mx, mz, r, torWinkel, luecke]);
  }

  function baue() {
    baut = true;
    szene = new THREE.Scene();
    sonne = BAU.licht(szene, { schatten: 34, nebelNah: 90, nebelFern: 520 });
    kamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.3, 3400);      // so weit wie draußen (Berge, Himmel)

    // Boden
    // die Wiese des Hofs; rundherum geht das große Land weiter (js/land.js, gebaut in js/hoftag.js)
    baueFigur.boden = function (w) { return w.parent === szene && w.position.y === 0 ? bodenHoehe(w.position.x, w.position.z) : 0; };      // für die Füße aller Leute auf dem Hof
    var HR = LAND.HOFR, wiese = BAU.netz(new THREE.PlaneGeometry(HR.x1 - HR.x0 + 4, HR.z1 - HR.z0 + 4), 0x7cc35a, szene, (HR.x0 + HR.x1) / 2, 0, (HR.z0 + HR.z1) / 2 + LAND.DZ);
    wiese.rotation.x = -Math.PI / 2; wiese.castShadow = false; NATUR.koernig(wiese.material);
    function flaeche(x0, z0, x1, z1, farbe, y) {
      var f = BAU.netz(new THREE.PlaneGeometry(x1 - x0, z1 - z0), farbe, szene, (x0 + x1) / 2, y || 0.02, (z0 + z1) / 2);
      f.rotation.x = -Math.PI / 2; f.castShadow = false; NATUR.koernig(f.material);       // Sand und Kies mit Körnern statt glatt
      return f;
    }
    // Wege, Koppel und kahle Stellen haben keinen geraden Rand: Sie fransen in die Wiese aus (NATUR.saum)
    // Die Koppel ist abgegrast: kürzeres, gelblicheres Gras als die Wiese, am Tor und an der Tränke ist die Erde blank getreten
    var WP = ORT.weide.platz; NATUR.saum(szene, WP[0], WP[1], WP[2], WP[3], 0x8fbe55, 0.012, { weit: 1.6 });
    [[-21, -1, 4.2], [-27, 2, 2.6], [-24, -6, 2.2], [-56, -15, 2.4], [-98, -8, 2.4], [-70, -4, 1.8], [-45, -8, 1.6]].forEach(function (q) {
      NATUR.saum(szene, q[0], q[1], q[2], 0.7, 0xa8946a, 0.017, { kreis: true, weit: 0.9, staerke: 1.4 });
    });
    var KIES = 0xd9c9a3;
    NATUR.saum(szene, -16, -9, 18, 11, KIES, 0.02);                       // Hofplatz rund um den Stall
    NATUR.saum(szene, -3, 11, 3, 52, KIES, 0.0204);                       // Weg nach Sueden, durch das Tor hinaus ins Gruene
    NATUR.saum(szene, -22, 20, 22, 24, KIES, 0.0208);                     // Querweg zu den Plaetzen
    NATUR.saum(szene, -36, 42, 38, 46, KIES, 0.0212);                     // Weg zu Rennbahn und Gelaende
    flaeche(STALL.x0, STALL.z0, STALL.x1, STALL.z1, 0xb9a98a, 0.03);   // Stallboden

    baueStall();
    baueAussen();

    // Spielerin
    S = { x: ORT.start[0], z: ORT.start[1], kurs: -Math.PI / 2, phase: 0, tempo: 0, traegt: null, fuehrt: null };
    S.figur = baueFigur(KERN.spieler().outfit, { helm: false });
    szene.add(S.figur.wurzel);
    // dein Fahrrad (js/fahrrad.js): Es steht am Schild „Nach Hause“ neben dem Wohnhaus, solange du nicht damit unterwegs bist
    S.radBild = RAD.baue(szene);
    S.last = new THREE.Group(); S.figur.gelenke.rumpf.add(S.last); S.last.position.set(0, 0.2, 0.3);
    S.strick = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x3a2a1c }));
    S.strick.frustumCulled = false; S.strick.visible = false;
    szene.add(S.strick);

    // Markierung fuer die naechste Aktion
    orte.zeiger = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xff3d7f }));
    orte.zeiger.rotation.x = Math.PI; orte.zeiger.visible = false;
    szene.add(orte.zeiger);

    bauePferde();
    zeigeMeins();
    baueMaedchen();
    var ctx = { szene: szene, waende: waende, kreise: kreise, ORT: ORT, S: S, pferde: pferde, herde: herde, karte: karte, zeigeZustand: zeigeZustand,
      frei: function () { KERN.schliesseKarte(); modus = 'frei'; }, setzeModus: function (m, wer) { modus = m; if (m === 'tisch') buehne = wer || TISCH; },      // 'tisch' = eine Szene mit fester Kamera (Essen, Tisch decken, Backen); wer = das Programm, das sie spielt
      inBoxVon: inBoxVon, inBox: inBox, maedchen: maedchen, boxen: boxen, fuettereWagen: fuettereWagen, mistModell: function () { return orte.mistModell; }, zeigeMeins: zeigeMeins, setzeKamera: function (k, weich) { kamFest = k; if (!weich) kamSprung = true; }, kamera: function () { return kamera; }, zeigeWerkzeug: zeigeWerkzeug, haltFinger: function (an) { API.ohneKnueppel = an; KERN.stoppeFinger(); }, bringeHeim: bringeHeim,
      losreiten: function (welt, ort, opt) { losreiten(welt, ort, opt); }, nimm: function (P) { nimm(P); }, aufKoppel: aufKoppel, steigeAb: function (still) { steigeAb(still); }, stellePferd: stellePferd };
    HOFLEBEN.baue(ctx);
    STURM.baueHof(ctx);
    HOFTAG.baue(ctx);
    GASSI.baueEimer('hof', szene, function () { return 0; }, function (x, z, r) { kreise.push([x, z, r]); });      // Hunde-Eimer (js/gassi.js)
    HOFKINDER.baue(ctx);
    leben = LEBEN.welt({ szene: szene, hof: true });        // Helfer und Zuschauer auf dem Hof (js/leben.js)
    HAEUSER.baue(ctx);                               // Bauernhaus und Gästehaus (js/haeuser.js)
    FERIEN.baue(ctx);
    KRANKENWAGEN.baue(ctx); REITSCHULE.baue(ctx); LOTTETURNIER.baue(ctx);                            // Reitunterricht (js/reitschule.js)
    AUSREISSER.baueHof(ctx);
    DIEBSTAHL.baueHof(ctx);
    NACHT.baueHof(ctx);
    FAHRT.baueHof(ctx);
    ZUCHT.baueHof(ctx);
    AUFZUCHT.baue(ctx);
    INSELGAESTE.baueHof(ctx);                        // Pflegefohlen und Ferien auf der Insel (js/inselgaeste.js)
    PAPA.baueHof(ctx);                               // Papa-Pferd zu Besuch (js/papa.js)
    STALLBAU.baue(ctx);                              // Stallflügel und neues Zuhause (js/stallbau.js)
    HEUHOTEL.baue(ctx);                              // Heuboden über dem Stall (js/heuhotel.js)
    gebaut = true;
    // Das Land draußen gehört zum Bild dazu (js/verbund.js): gleich mitbauen, dann stockt später nichts
    try { WELTEN.ausritt.vorbauen(); } catch (f) { TECHNIK.merke(f, 'Ausritt vorbauen'); }
  }
  // ---------- Der Hof als Gast: Man ist draußen im Land und sieht den Hof von dort (js/verbund.js) ----------
  var gastLichter = null, gastPferd = null, leben = null;
  function alsGast(an) {
    if (!gebaut) return;
    if (!gastLichter) { gastLichter = []; (function such(o) { if (o.isLight) gastLichter.push(o); o.children.forEach(function (c) { if (!c.isScene) such(c); }); })(szene); }      // nur die eigenen Lichter, nicht die der eingehängten Szene
    // Sonne und Himmelslicht bringt der Wirt mit. Die Laternen bleiben draußen aus (sie leuchten nur ein paar Meter weit).
    gastLichter.forEach(function (l) { if (an) { l.userData.warAn = l.visible; l.visible = false; } else if (l.userData.warAn !== undefined) { l.visible = l.isPointLight ? l.userData.warAn : true; } });
    if (sonne.regen) sonne.regen.linien.visible = false;
    S.figur.wurzel.visible = !an; if (an) S.strick.visible = false;
    orte.zeiger.visible = false; if (marke) marke.visible = false; if (an && meinStern) meinStern.visible = false;
    // das Pferd, das man mitgenommen hat, ist jetzt draußen (dort steht sein Doppelgänger): hier unsichtbar
    if (an) { gastPferd = S.fuehrt || S.reitet || null; if (gastPferd) gastPferd.tier.wurzel.visible = false; }
    else { if (gastPferd) gastPferd.tier.wurzel.visible = true; gastPferd = null; }
    if (an) { HEUHOTEL.steige(false); dach.visible = true; suedWand.visible = true; HOFTAG.zeigeDach(true); HAEUSER.sicht(0, 0, true); szene.userData.unterDach = false; }
    else gastZeigeAlles();
  }
  // ---------- Von draußen gesehen: Kleines und Fernes wird nicht gemalt (sonst wäre es fürs iPad zu viel) ----------
  // Jedes Teil des Hofs bekommt einmal eine Kugel (Mitte und Größe). Große Teile (Stall, Zäune, Plätze) sieht man von weit,
  // kleine (Eimer, Bänke) erst aus der Nähe. Pferde und Kinder sieht man bis 70 m, und nur, wenn sie vor der Kamera sind.
  // Was im Stall unter dem Dach steht, sieht man von draußen gar nicht.
  var gastTeile = null, gastZahl = 0, GAST_FIGUR = 85;
  function gastSammle() {
    gastTeile = []; gastZahl = szene.children.length;
    var kiste = new THREE.Box3(), kugel = new THREE.Sphere();
    szene.children.forEach(function (c) {
      if (c.isScene || c.isLight || c === S.figur.wurzel || c.userData.immerDa) return;
      kiste.setFromObject(c);
      if (kiste.isEmpty()) return;
      kiste.getBoundingSphere(kugel);
      // Wer Knochen hat (Pferd, Kind, Katze), bewegt sich immer – auch wenn er beim Zählen noch am Nullpunkt wartet.
      // Früher galt so ein Kind als festes Ding in der Hofmitte: Von draußen sah man dann das Pferd am Strick, aber kein Kind.
      var knochen = !!c.userData.lebt; c.traverse(function (t) { if (t.isSkinnedMesh) knochen = true; });
      var lebt = knochen || (kugel.radius < 4 && c.position.x * c.position.x + c.position.z * c.position.z > 0.01);      // steht an einem eigenen Ort: Pferd, Kind, Eimer …
      gastTeile.push({ o: c, r: knochen ? Math.min(kugel.radius, 2.5) : kugel.radius, x: kugel.center.x, z: kugel.center.z, lebt: lebt, weg: false });
    });
  }
  // kx, kz: wo die Kamera ist (Hof-Meter); bx, bz: wohin sie schaut
  function gastSicht(kx, kz, bx, bz) {
    if (!gastTeile || gastZahl !== szene.children.length) { var alt = gastTeile; gastSammle(); if (alt) alt.forEach(function (T) { if (T.weg) for (var j = 0; j < gastTeile.length; j++) if (gastTeile[j].o === T.o) gastTeile[j].weg = true; }); }
    for (var i = 0; i < gastTeile.length; i++) {
      var T = gastTeile[i], o = T.o;
      if (!o.visible && !T.weg) continue;                    // das hat das Spiel selbst versteckt
      var x = T.lebt ? o.position.x : T.x, z = T.lebt ? o.position.z : T.z, ex = x - kx, ez = z - kz, e = Math.hypot(ex, ez) - T.r, da;
      if (T.lebt) da = e < GAST_FIGUR && ex * bx + ez * bz > -4 && !(x > STALL.x0 && x < STALL.x1 && z > STALL.z0 && z < STALL.z1);
      else if (o.userData.gastWeit) da = Math.hypot(ex, ez) < o.userData.gastWeit;      // weit hinten liegender Bewuchs: nur aus der Nähe
      else da = e < Math.max(90, T.r * 40);
      if (!da) { if (o.visible) { o.visible = false; T.weg = true; } } else if (T.weg) { o.visible = true; T.weg = false; }
    }
  }
  function gastZeigeAlles() {
    if (gastTeile) gastTeile.forEach(function (T) { if (T.weg) { T.o.visible = true; T.weg = false; } });
  }
  // jedes Bild, solange man draußen ist: Das Leben auf dem Hof geht weiter (nur wenn man nah genug ist, um es zu sehen)
  function gastSchritt(dt, z, nah, kam) {
    if (!gebaut) return;
    HOFTAG.nebenher(dt, z);
    if (nah) gastLeben(dt, z);
    zeigeRad(dt);
    if (kam) {             // jedes Bild und erst nach dem Leben auf dem Hof: Dort werden Pferde und Kinder immer wieder sichtbar gemacht
      var bl = kam.getWorldDirection(gastBlick), bn = Math.hypot(bl.x, bl.z) || 1;
      gastIch.x = kam.position.x - szene.position.x; gastIch.z = kam.position.z - szene.position.z; leben.schritt(dt, kam, gastIch);
      gastSicht(kam.position.x - szene.position.x, kam.position.z - szene.position.z, bl.x / bn, bl.z / bn);      // die Szene des Hofs hängt beim Wirt an einer anderen Stelle (js/verbund.js)
    }
  }
  // ---------- Der Hof als Startbild: Er lebt hinter dem Menü weiter (js/startbild.js) ----------
  // Gespielt wird dabei nicht: Uhr und Aufgaben stehen still. Die eigene Figur und das eigene Pferd sind solange unsichtbar,
  // weil js/startbild.js ein eigenes Paar vorn ins Bild stellt.
  var bildPferd = null, BILD_ICH = { x: 0, z: 0, still: true };
  function startbildAn(an) {
    if (!gebaut) return;
    if (an) {
      VERBUND.pruefe(API);
      HEUHOTEL.steige(false); dach.visible = true; suedWand.visible = true; HOFTAG.zeigeDach(true); HAEUSER.sicht(0, 0, true); szene.userData.unterDach = false;
      orte.zeiger.visible = false; if (marke) marke.visible = false; if (meinStern) meinStern.visible = false; S.strick.visible = false;
      bildPferd = meinPferd();
    } else if (bildPferd) { bildPferd.tier.wurzel.visible = true; bildPferd = null; }
    HOFTAG.zeigeBello(!an);
    S.figur.wurzel.visible = !an;
  }
  function startbildSchritt(dt, z, kam) {
    HOFTAG.nebenher(dt, z);
    gastLeben(dt, z);
    if (bildPferd) bildPferd.tier.wurzel.visible = false;
    HOFTAG.zeigeBello(false);                // Bello und das eigene Pferd stehen vorn beim Kind (js/startbild.js)
    BILD_ICH.x = kam.position.x; BILD_ICH.z = kam.position.z;
    leben.schritt(dt, kam, BILD_ICH);
    if (VERBUND.pruefe(API)) WELTEN.ausritt.gastSchritt(dt, z, kam.position.x, kam.position.y + VERBUND.HOCH, kam.position.z - LAND.DZ, szene);
  }
  var gastBlick = new THREE.Vector3(), gastIch = { x: 0, z: 0, still: true };
  function gastLeben(dt, z) {
    zeit = z;
    HOFKINDER.schritt(dt, zeit); FERIEN.schritt(dt);
    bewegePferde(dt);
    bewegeMaedchen(dt);
    if (gastPferd) gastPferd.tier.wurzel.visible = false;
  }

  function baueStall() {
    // Wie der Stall aussieht, steht in js/stall.js. Hier steht, wo man nicht durchkann, und alles, was sich im Spiel ändert (Hafer, Heu, Stroh).
    var g = STALL.gang, H = STALLHAUS.baue(szene, STALL);
    dach = H.dach; suedWand = H.sued;
    function sperre(x0, z0, x1, z1) { waende.push([Math.min(x0, x1) - 0.09, Math.min(z0, z1) - 0.09, Math.max(x0, x1) + 0.09, Math.max(z0, z1) + 0.09]); }
    // Aussenwaende
    sperre(STALL.x0, STALL.z0, STALL.x1, STALL.z0); sperre(STALL.x0, STALL.z1, STALL.x1, STALL.z1);
    [STALL.x0, STALL.x1].forEach(function (x) { sperre(x, STALL.z0, x, -g); sperre(x, g, x, STALL.z1); });
    // Boxen: 3 im Norden, 3 im Sueden
    for (var i = 0; i < 6; i++) {
      var nord = i < 3, xc = -10 + 4 * (i % 3), v = nord ? -1 : 1;
      var zVorn = v * g, zHinten = nord ? STALL.z0 : STALL.z1;
      sperre(xc - 2, zVorn, xc - 0.8, zVorn); sperre(xc + 0.8, zVorn, xc + 2, zVorn);
      if (i % 3 < 2) sperre(xc + 2, zVorn, xc + 2, zHinten);
      // Hafer im Trog (links hinten) und Heu in der Raufe (rechts hinten): zu sehen, wenn etwas drin ist
      var zt = zHinten - v * 0.55;
      var hafer = BAU.kasten(0.68, 0.06, 0.32, 0xd9b96a, szene, xc - 1.4, 1.0, zt); hafer.visible = false;
      var HK = FORMEN.Kleber(), hz = FORMEN.zufall(i + 3);
      HK.farbe(0xd3bd62).knubbel(0.4, 0, 0, 0, 0.35, 1, 0.8, i);
      for (var hh = 0; hh < 34; hh++) { var hw = hz() * 6.28, hr = 0.2 + hz() * 0.2, hy = hz() * 0.5 - 0.28; HK.farbe([0xe6d27c, 0xc4ae55, 0xb9b45c][hh % 3]).stab([Math.cos(hw) * hr, hy, Math.sin(hw) * hr], [Math.cos(hw) * (hr + 0.2), hy + hz() * 0.24 - 0.14, Math.sin(hw) * (hr + 0.2)], 0.008, 3); }
      var heu = HK.netz(null, false); heu.position.set(xc + 1.4, 1.68, zHinten - v * 0.36); heu.scale.set(1.05, 1, 0.55); szene.add(heu); heu.visible = false;
      // Einstreu: ein welliges Strohbett mit vielen losen Halmen (js/streu.js), frisch dick und golden, alt platt und braun
      var stroh = STREU.einstreu(szene, xc, (zVorn + zHinten) / 2, 3.7, 4.7);
      boxen.push({ nr: i, xc: xc, v: v, zVorn: zVorn, zHinten: zHinten, zc: (zVorn + zHinten) / 2, pferd: null, front: H.fronten[i], hafer: hafer, heu: heu, stroh: stroh, mist: [],
        trog: [xc - 1.4, zt], raufe: [xc + 1.4, zHinten - v * 0.5] });
    }
    // Trennwand zu den Raeumen und die Raeume selbst
    sperre(0, STALL.z0, 0, -g); sperre(0, g, 0, STALL.z1);
    [-1, 1].forEach(function (v) { sperre(0, v * g, 3.1, v * g); sperre(4.9, v * g, STALL.x1, v * g); });
    var t1 = BAU.tafel('Vorratsraum', 0.38, { farbe: '#7a3b12' }); t1.position.set(4, 2.68, -g + 0.16); szene.add(t1);
    var t2 = BAU.tafel('Reitladen', 0.38, { farbe: '#7a3b12' }); t2.position.set(4, 2.68, g - 0.16); t2.rotation.y = Math.PI; szene.add(t2);
    // Vorratsraum: Hafersaecke, Heuballen, Moehrenkiste
    var F = ORT.futter;
    for (var sa = 0; sa < 3; sa++) { var sack = BAU.netz(new THREE.CapsuleGeometry(0.28, 0.4, 4, 8), 0xd8c08a, szene, F.hafer[0] - 0.35 + sa * 0.38, 0.45 + (sa === 1 ? 0.05 : 0), F.hafer[1] - 0.2); sack.rotation.z = (sa - 1) * 0.12; }
    var heuA = BAU.kasten(1.3, 0.6, 0.8, 0xd3bb55, szene, F.heu[0], 0.3, F.heu[1] - 0.2), heuB = BAU.kasten(1.3, 0.6, 0.8, 0xc9b24e, szene, F.heu[0] + 0.1, 0.9, F.heu[1] - 0.25);
    MODELLE3D.setze('heueckig', szene, { x: F.heu[0], z: F.heu[1] - 0.2, masse: [1.4, 1.2, 0.9], statt: [heuA, heuB] });
    BAU.kasten(1.0, 0.5, 0.7, 0x9a6b3f, szene, F.moehre[0], 0.25, F.moehre[1] - 0.2);
    for (var mo = 0; mo < 7; mo++) { var moe = BAU.netz(new THREE.ConeGeometry(0.06, 0.32, 6), 0xf08a24, szene, F.moehre[0] - 0.35 + mo * 0.12, 0.56, F.moehre[1] - 0.2 + (mo % 2) * 0.12); moe.rotation.z = Math.PI / 2 + mo; }
    waende.push([0.2, STALL.z0, STALL.x1, -5.3]);
    [['🌾 Hafer', F.hafer], ['Heu', F.heu], ['🥕 Möhren', F.moehre]].forEach(function (e) {
      var t = BAU.tafel(e[0], 0.3, { farbe: '#7a3b12' }); t.position.set(e[1][0], 1.9, STALL.z0 + 0.12); szene.add(t);
    });
    // Reitladen: Theke, Regal mit bunten Sachen
    var thekeAlt = [BAU.kasten(4.5, 1.0, 0.6, 0x9a6b3f, szene, 4, 0.5, 5.6)];
    waende.push([1.7, 5.2, 6.3, STALL.z1]);
    ['#e84393', '#1f6fd0', '#27ae60', '#f1c40f', '#8e44ad', '#f5f5f5'].forEach(function (f, k) {
      thekeAlt.push(BAU.kasten(0.45, 0.3, 0.3, f, szene, 2.2 + k * 0.72, 1.17, 5.7));
    });
    STUBEN.baue(szene, waende, kreise);          // Einrichtung für Vorratsraum und Reitladen (js/stuben.js)
    MODELLE3D.setze('theke', szene, { x: 4, z: 5.78, dreh: Math.PI / 2, masse: [1.3, 2.3, 4.3], statt: thekeAlt, schatten: false });
    // Schilder über den beiden Toren (gehören zum Dach und verschwinden mit ihm)
    [[STALL.x1 + 0.35, Math.PI / 2], [STALL.x0 - 0.35, -Math.PI / 2]].forEach(function (e) { var schild = BAU.tafel('🐴 Pferdestall', 0.62, { farbe: '#7a3b12' }); schild.position.set(e[0], 3.12, 0); schild.rotation.y = e[1]; dach.add(schild); });
    waende.push([STALL.x0, STALL.z0 - 0.75, STALL.x1, STALL.z0], [STALL.x0, STALL.z1, STALL.x1, STALL.z1 + 0.75]);
  }

  function baueAussen() {
    var SAND = 0xe3cf9c;
    function sandPlatz(r) {
      NATUR.saum(szene, r[0], r[1], r[2], r[3], SAND, 0.025, { weit: 0.8, staerke: 1.3 });      // der Sand rieselt ein Stück unter dem Zaun durch
    }
    // Trainingsplatz (Westen) und Turnierplatz (Osten)
    sandPlatz(ORT.training.platz); zaunRechteck(ORT.training.platz, { seite: 'o', bei: 22, breit: 4 });
    sandPlatz(ORT.turnier.platz); zaunRechteck(ORT.turnier.platz, { seite: 'w', bei: 22, breit: 4 });
    var w1 = BAU.wegweiser('Trainingsplatz'); w1.position.set(-26, 0, 11.6); szene.add(w1);
    var w2 = BAU.wegweiser('🏆 Turnierplatz', { grund: '#fff3c4' }); w2.position.set(26.5, 0, 11.6); szene.add(w2);
    if (typeof baueHindernis === 'function') {
      // Die Hindernisse stehen genau auf dem Reitweg der Hofkinder (hofkinder.js), damit die Pferde wirklich darüber springen.
      HOFKINDER.hindernisse().forEach(function (h, i) {
        try { var hd = baueHindernis(h.art, h.h, i + 1, true); hd.gruppe.position.set(h.x, 0, h.z); hd.gruppe.rotation.y = h.k; szene.add(hd.gruppe); h.gruppe = hd.gruppe; } catch (e) { /* ohne Deko */ }
        // Durch ein Hindernis kann man nicht hindurchlaufen: fünf kleine Kreise entlang der Stange
        h.kreise = [];
        for (var q = -2; q <= 2; q++) { var hk = [h.x + Math.cos(h.k) * q * 1.05, h.z - Math.sin(h.k) * q * 1.05, 0.5, 0, 0]; kreise.push(hk); hindKreise.push(hk); h.kreise.push(hk); }
      });
    }
    // kleine Tribuene und Fahnen am Turnierplatz
    var tribAlt = [];
    for (var st = 0; st < 3; st++) tribAlt.push(BAU.kasten(18, 0.5, 1.2, 0xb9b2a4, szene, 37, 0.25 + st * 0.5, 34.2 + st * 1.2));
    waende.push([28, 33.6, 46, 38.6]);
    [31, 37, 43].forEach(function (tx, i) { MODELLE3D.setze('tribuene', szene, { x: tx, z: 36.1, dreh: Math.PI / 2, masse: [5.0, 4.2, 5.9], statt: i ? [] : tribAlt }); });
    MODELLE3D.setze('richter', szene, { x: 54.6, z: 22, dreh: -Math.PI / 2, hoehe: 3.0 }); kreise.push([54.6, 22, 1.3, 0, 0]);
    ['#e5412d', '#f1c40f', '#1f6fd0', '#27ae60', '#e84393'].forEach(function (f, i) { var fl = BAU.flagge(f, 3.4); fl.position.set(24 + i * 6.5, 0, 11.4); szene.add(fl); });

    // Longierzirkel und Schrittmaschine
    var L = ORT.longe, M = ORT.maschine;
    [[L, 0xe3cf9c], [M, 0xd6c79e]].forEach(function (e) {
      NATUR.saum(szene, e[0].mitte[0], e[0].mitte[1], e[0].r, 1, e[1], 0.03, { kreis: true, weit: 0.7, staerke: 1.3 });
      rundZaun(e[0].mitte[0], e[0].mitte[1], e[0].r, Math.PI, e === undefined ? 0 : 0x8a5a33);
    });
    var w3 = BAU.wegweiser('Longierzirkel', { hoehe: 0.7, fuss: 1.9 }); w3.position.set(L.mitte[0] - 4.5, 0, L.tor[1] - 0.2); szene.add(w3);
    var w4 = BAU.wegweiser('Schrittmaschine', { hoehe: 0.7, fuss: 1.9 }); w4.position.set(M.mitte[0] + 4.8, 0, M.tor[1] - 0.2); szene.add(w4);
    orte.karussell = new THREE.Group(); orte.karussell.position.set(M.mitte[0], 0, M.mitte[1]); szene.add(orte.karussell);
    // Schrittmaschine: in der Mitte ein Motor auf einem Betonsockel, daran drehen sich vier Arme mit Trenngittern
    var MM = FORMEN.Kleber(), MA = FORMEN.Kleber(), STAHL = 0x8d949c;
    MM.farbe(0xb3aca0).walze(0.95, 0.85, 0.3, 0, 0, 0, 16).farbe(0x3f6f57).walze(0.42, 0.42, 0.9, 0, 0.3, 0, 12).farbe(STAHL).walze(0.17, 0.15, 2.4, 0, 1.2, 0, 10).farbe(0xf2c230).kasten(0.3, 0.2, 0.03, 0, 0.85, 0.42, 0);
    MM.farbe(0xb0452f).dreh([[1.35, 3.28], [1.38, 3.34], [0.7, 3.72], [0.1, 4.05], [0, 4.08]], 12, 0, 0, 0).farbe(0xe2b23c).kugel(0.1, 0, 4.14, 0, 1, 1, 1, 8, 6);
    var mm = MM.netz(); mm.position.set(M.mitte[0], 0, M.mitte[1]); szene.add(mm);
    for (var a = 0; a < 4; a++) MA.an({ dy: a * Math.PI / 2 }, function () {
      var l = M.r - 0.6, z0 = M.r - 3.2, z1 = M.r - 1.2, k;
      MA.farbe(STAHL).stab([0, 3.15, 0.1], [0, 3.05, l], 0.05, 6).stab([0, 2.75, 0.1], [0, 2.98, z1], 0.035, 5);
      for (k = 1; k < 6; k++) MA.stab([0, 2.78 + k * 0.035, k * 0.6], [0, 3.13 - k * 0.012, k * 0.6 + 0.3], 0.02, 4);
      // das Trenngitter hängt am Arm: Rahmen, Stäbe und unten eine Gummimatte
      MA.farbe(0x3f6f57).stab([0, 3.05, z0], [0, 0.55, z0], 0.04, 6).stab([0, 3.05, z1], [0, 0.55, z1], 0.04, 6).stab([0, 2.5, z0], [0, 2.5, z1], 0.035, 5).stab([0, 1.45, z0], [0, 1.45, z1], 0.035, 5);
      for (k = 1; k < 7; k++) MA.farbe(STAHL).stab([0, 1.45, z0 + k * 2 / 7], [0, 2.5, z0 + k * 2 / 7], 0.016, 4);
      MA.farbe(0x3b3d42).kasten(0.05, 0.9, 1.92, 0, 0.98, (z0 + z1) / 2, 0.02);
    });
    orte.karussell.add(MA.netz());

    // Weide
    zaunRechteck(ORT.weide.platz, { seite: 'o', bei: -2, breit: 3 }, 0x8a5a33);
    var w5 = BAU.wegweiser('🐎 Koppel', { hoehe: 0.7, fuss: 1.9 }); w5.position.set(-16.6, 0, 1.3); szene.add(w5);
    baueKoppel();
    // Misthaufen und Schubkarren-Platz
    // Misthaufen auf der Betonplatte mit Bretterwand (js/streu.js); der Haufen wächst mit dem Mist (hoftag.js)
    var mh = STREU.misthaufen(szene, ORT.mist[0], ORT.mist[1] - 0.3, 0);
    orte.mistModell = mh.haufen;
    kreise.push([ORT.mist[0], ORT.mist[1], 1.9, 0, 0]);
    waende.push([ORT.mist[0] - 3.1, ORT.mist[1] - 2.95, ORT.mist[0] + 3.1, ORT.mist[1] - 2.65], [ORT.mist[0] - 3.35, ORT.mist[1] - 2.9, ORT.mist[0] - 3.05, ORT.mist[1] + 2.2]);

    // Tore zur Rennbahn und ins Gelaende
    function torbogen(x, z, text, farbe, aussen) {
      var g = new THREE.Group(); g.position.set(x, 0, z); szene.add(g);
      var K = FORMEN.Kleber(), STAMM = 0x7a4a2a;
      [-1, 1].forEach(function (s) {
        K.farbe(0x9d968a).kasten(0.62, 0.34, 0.62, s * 2.6, 0.17, 0, 0.06).farbe(STAMM).walze(0.2, 0.17, 4.5, s * 2.6, 0.3, 0, 9).farbe(STAMM, 1.15).stab([s * 2.6, 2.75, 0], [s * 1.8, 3.62, 0], 0.09, 6);
        [0.7, 1.6].forEach(function (y) { K.farbe(0x5b3820).dreh([[0.2, y], [0.215, y + 0.04], [0.2, y + 0.08]], 9, s * 2.6, 0, 0); });
        FORMEN.blumenkasten(K, 0.9, s * 2.6, 0, 0.6, 0x9a6b3f, [0xe5412d, 0xffd23a, 0xffffff], FORMEN.zufall(s + 5), 0.32);
      });
      K.farbe(farbe).kasten(5.5, 0.92, 0.14, 0, 4.2, 0, 0.03).farbe(0xf3ead6).kasten(5.62, 0.07, 0.18, 0, 4.67, 0, 0.02).kasten(5.62, 0.07, 0.18, 0, 3.73, 0, 0.02);
      K.an({ y: 4.72 }, function () { klebeSatteldach(K, 6.3, 0.9, 0.34, 0xb0452f, 2); });
      g.add(K.netz());
      var t = BAU.tafel(text, 0.7, { grund: null, farbe: '#ffffff', schrift: 60 }); t.position.set(0, 4.2, -0.12); t.rotation.y = Math.PI; g.add(t);
      var t2 = aussen ? BAU.tafel(aussen, 0.7, { grund: null, farbe: '#ffffff', schrift: 60 }) : t.clone(); t2.position.set(0, 4.2, 0.12); t2.rotation.y = 0; g.add(t2);      // von draußen gelesen
      waende.push([x - 2.8, z - 0.2, x - 2.4, z + 0.2], [x + 2.4, z - 0.2, x + 2.8, z + 0.2]);
    }
    torbogen(ORT.rennbahn.tor[0], ORT.rennbahn.tor[1] + 2.5, '🏁 Galopprennbahn', 0x2f6fb5);
    torbogen(ORT.gelaende.tor[0], ORT.gelaende.tor[1] + 2.5, '🌲 Geländestrecke', 0x2f7d3a);
    szene.add(BAU.zaun([[-60, 47], [-37, 47]], { farbe: 0x8a5a33 })); szene.add(BAU.zaun([[-31, 47], [-3.4, 47]], { farbe: 0x8a5a33 })); szene.add(BAU.zaun([[3.4, 47], [33, 47]], { farbe: 0x8a5a33 })); szene.add(BAU.zaun([[39, 47], [62, 47]], { farbe: 0x8a5a33 }));
    waende.push([-60, 46.8, -36.8, 47.2], [-31.2, 46.8, -3.2, 47.2], [3.2, 46.8, 33.2, 47.2], [38.8, 46.8, 62, 47.2]);
    torbogen(0, 47, '🌳 Ausritt ins Grüne', 0x6a9a2a, '🏡 Zum Pferdehof');
    szene.add(BAU.zaun([[-3.4, 47], [-3.4, 56]], { farbe: 0x8a5a33 })); szene.add(BAU.zaun([[3.4, 47], [3.4, 56]], { farbe: 0x8a5a33 }));
    // ----- der Zaun rund um den ganzen Hof (seit 11.12.2026) -----
    // Im Nordwesten ist der Koppelzaun selbst die Grenze. Offen sind nur die Tore: Südtor, Rennbahn, Gelände, Zufahrt, Wiesentor West und Ost.
    var RX0 = LAND.HOFSPERRE.x0, RX1 = LAND.HOFSPERRE.x1, RZ0 = LAND.HOFSPERRE.z0 + LAND.DZ, TW = LAND.HOFTORE.west, TO = LAND.HOFTORE.ost;
    var twz = TW.z + LAND.DZ, toz = TO.z + LAND.DZ, zufX = 20.7;
    var ring = [
      [[RX0, 6], [RX0, twz - TW.halb]], [[RX0, twz + TW.halb], [RX0, 47], [-60, 47]],                 // Westen (mit Wiesentor) und Südwesten
      [[62, 47], [RX1, 47], [RX1, toz + TO.halb]], [[RX1, toz - TO.halb], [RX1, RZ0], [LAND.HOFTORE.zufahrt.x1, RZ0]],   // Südosten, Osten (mit Wiesentor), Nordosten
      [[LAND.HOFTORE.zufahrt.x0, RZ0], [-18, RZ0], [-18, -25]]                                                     // Norden bis zur Ecke der Koppel
    ];
    szene.add(BAU.zaun(ring, { farbe: 0x8a5a33 }));
    ring.forEach(function (st) { for (var q = 0; q < st.length - 1; q++) { var a0 = st[q], b0 = st[q + 1]; waende.push([Math.min(a0[0], b0[0]) - 0.14, Math.min(a0[1], b0[1]) - 0.14, Math.max(a0[0], b0[0]) + 0.14, Math.max(a0[1], b0[1]) + 0.14]); } });
    // Die Wiesentore: zwei dicke Pfosten und ein offen stehender Flügel aus Latten
    function wiesentor(x, z, innen) {
      var tg = new THREE.Group(); tg.position.set(x, 0, z); szene.add(tg);
      [-1, 1].forEach(function (sd) { BAU.walze(0.13, 0.15, 1.9, 0x6a4526, tg, 0, 0.95, sd * 2.6, 8); BAU.netz(new THREE.SphereGeometry(0.17, 8, 6), 0x6a4526, tg, 0, 1.92, sd * 2.6); });
      var fl = new THREE.Group(); fl.position.set(0, 0, -2.6); fl.rotation.y = innen * 1.25; tg.add(fl);      // der Flügel steht nach innen offen
      [0.35, 0.75, 1.15].forEach(function (y) { BAU.kasten(0.06, 0.12, 4.6, 0x9a6b3f, fl, 0, y, 2.4); });
      BAU.kasten(0.07, 1.1, 0.1, 0x9a6b3f, fl, 0, 0.72, 0.15); BAU.kasten(0.07, 1.1, 0.1, 0x9a6b3f, fl, 0, 0.72, 4.65);
      var schraeg = BAU.kasten(0.05, 0.1, 4.7, 0x9a6b3f, fl, 0, 0.75, 2.4); schraeg.rotation.x = 0.17;
      waende.push([x - 0.2, z - 2.8, x + 0.2, z - 2.45], [x - 0.2, z + 2.45, x + 0.2, z + 2.8]);
    }
    wiesentor(RX0, twz, 1); wiesentor(RX1, toz, -1);
    var wt1 = BAU.wegweiser('🌼 Zu den Wiesen', { hoehe: 0.7, fuss: 1.9 }); wt1.position.set(RX0 + 2.2, 0, twz + 4.4); wt1.rotation.y = Math.PI / 2; szene.add(wt1);
    var wt2 = BAU.wegweiser('🌲 Zum großen Wald', { hoehe: 0.7, fuss: 1.9 }); wt2.position.set(RX1 - 2.2, 0, toz + 4.4); wt2.rotation.y = -Math.PI / 2; szene.add(wt2);
    // am Südtor: So geht es zum Hafen (js/hafen.js). Wer davorsteht, kann sich den Weg erklären lassen.
    szene.add(HAFEN.schild(HAFENSCHILD[0], 0, HAFENSCHILD[1], [0, HAFENSCHILD[1]]));
    bauePutzplatz();

    // Baeume rundherum, Blumen, Baenke, Heuballen
    var baeume = [], zf = 3;
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    for (var b = 0; b < 90; b++) {
      var bx = -78 + zuf() * 156, bz = -42 + zuf() * 118;
      var imHof = bx > -56 && bx < 58 && bz > -18 && bz < 50;
      if (imHof || aufKoppel(bx, bz, 3)) continue;
      if (bx > 30 && bx < 62 && bz >= -27 && bz < 8) { zuf(); zuf(); continue; }     // dort stehen Bauernhaus, Gästehaus und Garten (der Zufall bleibt für die anderen Bäume gleich)
      if ((bz < -27 && bz > -40) || (bx > 6 && bx < 24 && bz < -12) || (bz > 47 && (Math.abs(bx + 34) < 5 || Math.abs(bx - 36) < 5)) || (bz > 62 && bx < 2)) continue;
      baeume.push([bx, 0, bz, 0.9 + zuf() * 0.9, zuf() < 0.35 ? 1 : 0]);
    }
    [[15, -7], [-4, -22], [2, -22.5], [-18.5, -22], [-7, 49.5], [8, 49.5], [-50, 38], [52, 38], [-56, 8], [56, 6], [-24, -18], [25.5, -16], [-64, -20], [-90, -21], [-110, -3], [-38, -21]].forEach(function (p, i) { baeume.push([p[0], 0, p[1], 0.8 + (i % 3) * 0.15, i % 5 === 4 ? 1 : 0]); kreise.push([p[0], p[1], 0.45, 0, 0]); });
    // Bäume am Zaun entlang, rund um den ganzen Hof (seit 11.12.2026): innen eine lockere Reihe, außen eine zweite.
    // Frei bleiben die Tore, die Zufahrt, der Bach, die Koppel und die Häuser.
    function ringBaum(x, z, innenReihe) {
      if (aufKoppel(x, z, 2.5) || zumBach(x, z) < 4.5) return;
      if (Math.abs(x) < 7 && z > 40) return;                                      // Südtor
      if ((Math.abs(x + 34) < 6 || Math.abs(x - 36) < 6) && z > 40) return;       // Tore zu Rennbahn und Gelände
      if (x > zufX - 7 && x < 34 && z < -18) return;                               // Zufahrt
      if (Math.abs(z - twz) < 6 && x < RX0 + 12) return; if (Math.abs(z - toz) < 6 && x > RX1 - 12) return;      // Wiesentore
      if (x > 30 && x < 56 && z < -14) return;                                    // Bauernhaus
      if (innenReihe) for (var kd = -1.4; kd <= 1.4; kd += 1.4) if (hufBoden(x + kd, z) !== 'gras' || hufBoden(x, z + kd) !== 'gras') return;      // kein Baum mitten auf einem Weg
      if (!innenReihe && z < RZ0 - 1.5) return;                                   // im Norden liegt gleich die Landstraße
      for (var q = 0; q < baeume.length; q++) if (Math.hypot(baeume[q][0] - x, baeume[q][2] - z) < 3.4) return;
      baeume.push([x, 0, z, 0.85 + zuf2() * 0.75, zuf2() < 0.3 ? 1 : 0]);
      if (innenReihe) kreise.push([x, z, 0.45, 0, 0]);
    }
    var zf2 = 77;
    function zuf2() { zf2 = (zf2 * 16807) % 2147483647; return zf2 / 2147483647; }
    function ringReihe(ab, innenReihe) {
      var x0 = RX0 + ab, x1 = RX1 - ab, z0 = RZ0 + ab, z1 = 47 - ab, schritt = innenReihe ? 7.5 : 6.5, t;
      for (t = x0; t <= x1; t += schritt) { ringBaum(t + (zuf2() - 0.5) * 3, z1 + (zuf2() - 0.5) * 1.6, innenReihe); ringBaum(t + (zuf2() - 0.5) * 3, z0 + (zuf2() - 0.5) * 1.6, innenReihe); }
      for (t = z0; t <= z1; t += schritt) { ringBaum(x0 + (zuf2() - 0.5) * 1.6, t + (zuf2() - 0.5) * 3, innenReihe); ringBaum(x1 + (zuf2() - 0.5) * 1.6, t + (zuf2() - 0.5) * 3, innenReihe); }
    }
    ringReihe(2.6, true); ringReihe(-3.2, false);
    // Auch zur Landstraße hin und auf der anderen Straßenseite soll es grün sein (seit 11.12.2026):
    // eine Baumreihe zwischen Koppel und Straße und drüben eine lockere Reihe mit ein paar Bäumen dahinter.
    function strassenBaum(x, z) {
      if (x > zufX - 7 && x < 34 && z > -38) return;                              // die Zufahrt bleibt frei
      for (var d = -2; d <= 2; d += 2) if (LAND.belagBei(x + d, z - LAND.DZ) || LAND.belagBei(x, z + d - LAND.DZ)) return;      // nicht auf Straßen und Wegen
      if (LAND.wasserStand(x, z - LAND.DZ) !== null) return;
      for (var q = 0; q < baeume.length; q++) if (Math.hypot(baeume[q][0] - x, baeume[q][2] - z) < 3.6) return;
      baeume.push([x, 0, z, 0.85 + zuf2() * 0.8, zuf2() < 0.3 ? 1 : 0]);
    }
    var sb;
    for (sb = RX0 + 5; sb < -22; sb += 12) strassenBaum(sb + (zuf2() - 0.5) * 3, -27.1 + (zuf2() - 0.5) * 0.5);
    for (sb = RX0 - 10; sb < RX1 + 12; sb += 10.5) { strassenBaum(sb + (zuf2() - 0.5) * 4, -45 + (zuf2() - 0.5) * 1.6); if (zuf2() < 0.3) strassenBaum(sb + (zuf2() - 0.5) * 6, -47 - zuf2() * 7); }
    // Weiter hinten stehen ein paar Baumgruppen (Feldgehölze), damit es drüben nicht nur ein Streifen ist.
    // GEHOELZE: Mitte x, z und wie viele Bäume. Um dieselben Stellen wachsen unten beim Bewuchs die Büsche.
    var GEHOELZE = [[-96, -62, 1], [-58, -74, 2], [-24, -58, 1], [8, -78, 1], [46, -64, 2], [84, -76, 1]];
    function landY(x, z) { return z > -52.5 ? 0 : LAND.netzHoehe(x, z - LAND.DZ) - 0.52; }      // hinter dem Hofboden liegt das Land: seine Höhe in Hof-Maßen
    GEHOELZE.forEach(function (G) {
      for (var gi = 0; gi < G[2]; gi++) {
        var gw = zuf2() * 6.283, ga = gi ? 3.5 + zuf2() * 3 : 0, bx = G[0] + Math.cos(gw) * ga, bz = G[1] + Math.sin(gw) * ga, vorher = baeume.length;
        strassenBaum(bx, bz);
        if (baeume.length > vorher) baeume[vorher][1] = landY(bx, bz);
      }
    });
    szene.add(BAU.wald(baeume, { stamm: function (b, r, krone) { ANBINDEN.melde(b[0], b[2] - LAND.DZ, r, krone); } }));
    // ----- Bewuchs: Rund um den Hof ist es eingewachsen (seit 11.12.2026), innen ist alles gemäht und gepflegt (seit 29.12.2026) -----
    // Draußen: hohes Gras, Büsche und Blumen am Zaun und ein wilder Streifen davor. Drinnen: nur kurzer Rasen, dafür angelegte Beete
    // (js/beete.js). Am Bach auf der Koppel darf Schilf stehen. Vier Formen (Westen, Osten, Süden, Mitte), damit nur gemalt wird, was im Bild ist.
    (function () {
      var teile = [NATUR.bewuchs(31), NATUR.bewuchs(32), NATUR.bewuchs(33), NATUR.bewuchs(34), NATUR.bewuchs(35), NATUR.bewuchs(36), NATUR.bewuchs(37), NATUR.bewuchs(38), NATUR.bewuchs(39)], Z = teile[0].zuf;
      var BUNT = [0xff6fae, 0xffe36b, 0xffffff, 0xb07cff, 0xff8a3c, 0xe8483f], WILD = 0x3f7f34, ERDE = 0x55703a;
      // 5 bis 8 = die Wiese weit hinter der Straße, in vier Stücken von West nach Ost (von draußen sieht man sie erst aus der Nähe: gastWeit)
      function B(x, z) { if (z < -46) return teile[5 + Math.max(0, Math.min(3, Math.floor((x - RX0 + 18) / ((RX1 - RX0 + 36) / 4))))]; return teile[z < RZ0 - 0.6 ? 4 : x < -45 ? 0 : x > 50 ? 1 : z > 26 ? 2 : 3]; }      // 4 = an der Landstraße und gegenüber
      function amTor(x, z) {
        if (Math.abs(x) < 4.6 && z > 43.5) return true;                                              // Südtor und der Weg hinaus
        if ((Math.abs(x + 34) < 4.6 || Math.abs(x - 36) < 4.6) && z > 42.5) return true;             // Rennbahn, Gelände
        if (x > zufX - 4.6 && x < 33 && z < -19) return true;                                        // Zufahrt
        if (Math.abs(z - twz) < 4.2 && x < RX0 + 9) return true; if (Math.abs(z - toz) < 4.2 && x > RX1 - 9) return true;      // Wiesentore
        return Math.hypot(x - ORT.weide.tor[0], z - ORT.weide.tor[1]) < 3.6 || Math.hypot(x - ORT.training.tor[0], z - ORT.training.tor[1]) < 3.2 || Math.hypot(x - ORT.turnier.tor[0], z - ORT.turnier.tor[1]) < 3.2;
      }
      // wild = darf hier etwas von allein wachsen? Auf dem Hof nicht (dort wird gemäht), draußen schon.
      function frei(x, z) { return !(x > RX0 - 0.15 && x < RX1 + 0.15 && z > RZ0 - 0.15 && z < 47.15) && platzDa(x, z); }
      // Ist hier Platz? Drinnen nur auf Gras, draußen nicht auf Wegen, Straßen und im Wasser.
      function platzDa(x, z) {
        if (amTor(x, z) || zumBach(x, z) < 1.5) return false;
        if (x > RX0 && x < RX1 && z > RZ0 && z < 47) {
          if (hufBoden(x, z) !== 'gras') return false;
          if (x > STALL.x0 - 2 && x < STALL.x1 + 2 && z > -13 && z < STALL.z1 + 2) return false;     // Stall mit Flügel
          if (x > 17 && x < 62 && z > -28 && z < 9) return false;                                    // Zufahrt, Bauernhaus, Gästehaus, Garten
          if (x > 8.2 && x < 17.8 && z > -21.8 && z < -13.2) return false;                           // das eigene Wohnhaus: im Zimmer wächst kein Gras
          if (x > -13.4 && x < -4.6 && z > 11.4 && z < 18) return false;                              // Pflaster vom Putzplatz
          if (Math.hypot(x - ORT.maschine.mitte[0], z - ORT.maschine.mitte[1]) < ORT.maschine.r + 1) return false;
          return true;
        }
        if (z < -96 || z > LAND.HOFR.z1 + LAND.DZ + 22 || x < LAND.HOFR.x0 - 6) return false;
        if (z < RZ0 + 0.5) {                                                                         // im Norden liegt die Landstraße: mit Abstand zum Straßenrand
          if (LAND.belagBei(x, z - 1.3 - LAND.DZ) || LAND.belagBei(x, z + 1.3 - LAND.DZ) || LAND.belagBei(x - 1.3, z - LAND.DZ) || LAND.belagBei(x + 1.3, z - LAND.DZ)) return false;
        }
        return !LAND.belagBei(x, z - LAND.DZ) && LAND.wasserStand(x, z - LAND.DZ) === null;
      }
      function bluemchen(x, z, n) { var f = BUNT[Math.floor(Z() * BUNT.length)]; for (var i = 0; i < n; i++) { var bx = x + (Z() - 0.5) * 1.6, bz = z + (Z() - 0.5) * 1.6; if (frei(bx, bz)) B(bx, bz).blume(bx, bz, f, 0.9 + Z() * 0.5); } }
      // an einem Zaun entlang: hohes Gras unter den Latten, ab und zu eine kleine Hecke, Blumen, ein dunkler Streifen wildes Gras
      function amZaun(a, b, dicht) {
        var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, s, x, z, q;
        for (s = 0.4; s < L; s += 0.85 + Z() * 0.5) {
          q = (Z() - 0.5) * 1.1; x = a[0] + dx * s / L + nx * q; z = a[1] + dz * s / L + nz * q;
          if (!frei(x, z)) { Z(); continue; }
          B(x, z).halme(x, z, 1 + Z() * 0.7, Z() < 0.12 ? 'gelb' : null);
          var w = Z();
          if (w < 0.2 * dicht) {                                                                   // eine Hecke aus zwei, drei Büschen
            var seite = Z() < 0.5 ? -1 : 1, n = 1 + Math.floor(Z() * 3), k;
            for (k = 0; k < n; k++) { var hx = x + dx / L * k * 1.1 + nx * seite * (0.7 + Z() * 0.6), hz = z + dz / L * k * 1.1 + nz * seite * (0.7 + Z() * 0.6); if (frei(hx, hz)) B(hx, hz).busch(hx, hz, 0.95 + Z() * 0.85); }
          } else if (w < 0.2 * dicht + 0.09) bluemchen(x, z, 3 + Math.floor(Z() * 3));
          else if (w > 0.8) B(x, z).fleck(x, z, 1.8 + Z() * 2.2, WILD, 0.5);
        }
      }
      ring.forEach(function (st) { for (var q = 0; q < st.length - 1; q++) amZaun(st[q], st[q + 1], 1); });
      [[[-60, 47], [-37, 47]], [[-31, 47], [-3.4, 47]], [[3.4, 47], [33, 47]], [[39, 47], [62, 47]], [[-3.4, 47.5], [-3.4, 56]], [[3.4, 47.5], [3.4, 56]]].forEach(function (st) { amZaun(st[0], st[1], 1); });
      // unter jedem Baum: dunkleres Gras, ein paar Büschel am Stamm, manchmal Blumen oder ein kleiner Busch
      baeume.forEach(function (b) {
        var x = b[0], z = b[2], i;
        if (!frei(x, z)) return;
        B(x, z).fleck(x, z, (1.9 + Z() * 0.9) * b[3], b[4] ? ERDE : WILD, 0.5);
        for (i = 0; i < 4; i++) { var w = Z() * 6.283, r = 0.55 + Z() * 0.9, hx = x + Math.cos(w) * r, hz = z + Math.sin(w) * r; if (frei(hx, hz)) B(hx, hz).halme(hx, hz, 0.9 + Z() * 0.6); }
        var wahl = Z(), w2 = Z() * 6.283;
        if (wahl < 0.22) { var ux = x + Math.cos(w2) * 1.5, uz = z + Math.sin(w2) * 1.5; if (frei(ux, uz)) B(ux, uz).busch(ux, uz, 0.7 + Z() * 0.5); }
        else if (wahl < 0.5) bluemchen(x + Math.cos(w2) * 1.3, z + Math.sin(w2) * 1.3, 4);
      });
      // Schilf und hohes Gras an beiden Ufern vom Bach
      var bach = ORT.weide.bach;
      for (var bi = 1; bi < bach.length; bi++) {
        var p0 = bach[bi - 1], p1 = bach[bi], bl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ux2 = -(p1[1] - p0[1]) / bl, uz2 = (p1[0] - p0[0]) / bl;
        for (var bs = 0; bs < bl; bs += 0.9 + Z() * 0.8) {
          var sd = Z() < 0.5 ? -1 : 1, ab = 1.6 + Z() * 0.9, sx = p0[0] + (p1[0] - p0[0]) * bs / bl + ux2 * sd * ab, sz = p0[1] + (p1[1] - p0[1]) * bs / bl + uz2 * sd * ab;
          if (sx < LAND.HOFR.x0 || zumBach(sx, sz) < 1.5 || amTor(sx, sz) || Math.abs(sx - RX0) < 0.6) continue;
          if (aufKoppel(sx, sz)) { if (Z() < 0.45) B(sx, sz).halme(sx, sz, 1 + Z() * 0.4, 'schilf'); continue; }      // auf dem Hof nur ein bisschen Schilf
          B(sx, sz).halme(sx, sz, 1 + Z() * 0.5, Z() < 0.6 ? 'schilf' : null);
          if (Z() < 0.08) bluemchen(sx, sz, 3);
        }
      }
      // draußen vor dem Zaun: ein wilder Streifen aus Büschen, hohem Gras und Blumen, der nach außen lichter wird
      var x0 = RX0, x1 = RX1, z1 = 47, zN = RZ0, n, versuch = 0;
      for (n = 0; n < 440 && versuch < 4000; versuch++) {
        var seiteNr = Z(), tief = 1.2 + Z() * Z() * 15, x, z;
        if (seiteNr < 0.24) { x = x0 - tief; z = zN + Z() * (z1 - zN + 8); }
        else if (seiteNr < 0.48) { x = x1 + tief; z = zN + Z() * (z1 - zN + 8); }
        else { x = x0 - 8 + Z() * (x1 - x0 + 16); z = z1 + tief; }
        if (!frei(x, z)) continue;
        n++;
        var art = Z();
        if (art < 0.3) { B(x, z).busch(x, z, 0.9 + Z() * 1.0); if (Z() < 0.5) B(x, z).fleck(x, z, 2 + Z() * 1.5, WILD, 0.45); }
        else if (art < 0.48) bluemchen(x, z, 4 + Math.floor(Z() * 4));
        else { for (var hi = 0; hi < 4; hi++) { var gx = x + (Z() - 0.5) * 2.4, gz = z + (Z() - 0.5) * 2.4; if (frei(gx, gz)) B(gx, gz).halme(gx, gz, 1.1 + Z() * 0.8, Z() < 0.2 ? 'gelb' : null); } if (Z() < 0.4) B(x, z).fleck(x, z, 2.2 + Z() * 2, WILD, 0.4); }
      }
      // zur Landstraße hin: zwischen Zaun und Straße eine Hecke mit hohem Gras (nördlich der Koppel ist mehr Platz, da wächst sie breiter)
      for (x = RX0 - 8; x < RX1 + 8; x += 0.9 + Z() * 0.7) {
        var zaunZ = x < -18 ? -25 : RZ0, breit = x < -18 ? 2.6 : 0.5;
        z = zaunZ - 0.75 - Z() * breit;
        if (!frei(x, z)) { Z(); continue; }
        var wahlN = Z();
        if (wahlN < 0.42) B(x, z).busch(x, z, (x < -18 ? 0.95 : 0.7) + Z() * 0.6);
        else { B(x, z).halme(x, z, 1.1 + Z() * 0.7, Z() < 0.2 ? 'gelb' : null); if (wahlN > 0.86) bluemchen(x, z, 3); }
        if (wahlN > 0.7) B(x, z).fleck(x, z, 1.4 + Z() * 1.2, WILD, 0.45);
      }
      // und auf der anderen Seite der Straße: ein Saum aus hohem Gras am Straßenrand, dahinter Büsche, Blumen und wildes Gras
      for (x = RX0 - 14; x < RX1 + 14; x += 1.0 + Z() * 0.8) {
        z = -39.2 - Z() * 1.2;
        if (frei(x, z)) { B(x, z).halme(x, z, 1 + Z() * 0.8, Z() < 0.25 ? 'gelb' : null); if (Z() < 0.1) bluemchen(x, z, 3); } else Z();
      }
      // Dahinter geht es weit in die Wiese hinein (bis etwa 55 m hinter die Straße), nicht nur als Streifen:
      // (1) Gebüsch-Inseln um die Baumgruppen und ein paar eigene, (2) große Blumenwiesen in einer Farbe,
      // (3) dazwischen überall Büschel und dunkle Flecken, nach hinten immer lichter.
      function yb(x, z) { return landY(x, z); }
      function gras(x, z, gr, art) { if (frei(x, z)) B(x, z).halme(x, z, gr, art, yb(x, z)); }
      function insel(cx, cz, r, viele) {
        var i, w, a, bx, bz;
        B(cx, cz).fleck(cx, cz, r * 1.25, WILD, 0.5, yb(cx, cz) + 0.012);
        for (i = 0; i < viele; i++) {                                                       // Büsche: in der Mitte groß, am Rand klein
          w = Z() * 6.283; a = Math.sqrt(Z()) * r; bx = cx + Math.cos(w) * a * 1.3; bz = cz + Math.sin(w) * a * 0.8;
          if (frei(bx, bz)) B(bx, bz).busch(bx, bz, 0.8 + (1 - a / r) * 1.3 + Z() * 0.5, yb(bx, bz)); else Z();
        }
        for (i = 0; i < viele * 2; i++) {                                                   // ein Kranz aus hohem Gras drumherum
          w = Z() * 6.283; a = r * (0.8 + Z() * 0.9); bx = cx + Math.cos(w) * a * 1.3; bz = cz + Math.sin(w) * a * 0.8;
          gras(bx, bz, 1.2 + Z() * 0.9, Z() < 0.25 ? 'gelb' : null);
        }
      }
      GEHOELZE.forEach(function (G) { insel(G[0], G[1], 4 + G[2] * 1.3, 7 + G[2] * 2); });
      [[-112, -48], [-76, -50], [-40, -68], [-6, -47], [26, -60], [62, -48], [70, -84], [-88, -86], [104, -58], [-14, -88], [36, -90]].forEach(function (I) { insel(I[0], I[1], 2.2 + Z() * 2.2, 4 + Math.floor(Z() * 5)); });
      // Blumenwiesen: lange, flache Flecken in je einer Farbe
      [[-66, -60, 0xffe36b], [-10, -66, 0xffffff], [30, -74, 0xff6fae], [66, -58, 0xb07cff], [-100, -74, 0xff8a3c], [96, -88, 0xffe36b], [-36, -84, 0xe8483f]].forEach(function (W) {
        var i, bx, bz, breit = 9 + Z() * 8, tief = 3.5 + Z() * 3;
        for (i = 0; i < 55; i++) {
          bx = W[0] + (Z() + Z() - 1) * breit; bz = W[1] + (Z() + Z() - 1) * tief;
          if (frei(bx, bz)) B(bx, bz).blume(bx, bz, Z() < 0.85 ? W[2] : BUNT[Math.floor(Z() * BUNT.length)], 1 + Z() * 0.6, yb(bx, bz)); else Z();
          if (i % 5 === 0) gras(bx + Z() - 0.5, bz + Z() - 0.5, 0.9 + Z() * 0.6, null);
        }
      });
      // überall dazwischen: Büschel, einzelne Büsche und dunkle Flecken; vorn dicht, hinten licht
      for (n = 0, versuch = 0; n < 560 && versuch < 6000; versuch++) {
        x = RX0 - 18 + Z() * (RX1 - RX0 + 36); z = -39.6 - Math.pow(Z(), 1.45) * 54;
        if (!frei(x, z)) continue;
        n++;
        art = Z();
        if (art < 0.14) { B(x, z).busch(x, z, 0.8 + Z() * 1.0, yb(x, z)); if (Z() < 0.5) B(x, z).fleck(x, z, 2 + Z() * 1.5, WILD, 0.45, yb(x, z) + 0.012); }
        else if (art < 0.24) { for (hi = 0; hi < 5; hi++) { gx = x + (Z() - 0.5) * 1.8; gz = z + (Z() - 0.5) * 1.8; if (frei(gx, gz)) B(gx, gz).blume(gx, gz, BUNT[Math.floor(Z() * BUNT.length)], 0.9 + Z() * 0.5, yb(gx, gz)); } }
        else { for (hi = 0; hi < 4; hi++) { gx = x + (Z() - 0.5) * 2.6; gz = z + (Z() - 0.5) * 2.6; gras(gx, gz, 1.1 + Z() * 0.9, Z() < 0.25 ? 'gelb' : null); } if (Z() < 0.45) B(x, z).fleck(x, z, 2.4 + Z() * 3.2, Z() < 0.3 ? 0x8a9a3e : WILD, 0.36, yb(x, z) + 0.012); }
      }
      // Drinnen: Rasen in Mähstreifen, Beete mit Steinrand und runde Baumscheiben (js/beete.js)
      BEETE.baue(szene, { x0: RX0, x1: RX1, z0: RZ0, z1: 47, platz: platzDa, koppel: aufKoppel, bach: zumBach, baeume: baeume, kreise: kreise });
      var zahl = 0; teile.forEach(function (T, ti) { zahl += T.dreiecke(); var F = T.fertig(szene); if (ti >= 5 && F) F.forEach(function (m) { m.userData.gastWeit = 115; }); }); HOF_BEWUCHS = zahl;
    })();
    // Bank und Heuballen am Hofplatz, Wassertrog
    var bankAlt = [BAU.kasten(2.0, 0.1, 0.5, 0x9a6b3f, szene, 12, 0.5, 8.6), BAU.kasten(2.0, 0.5, 0.08, 0x9a6b3f, szene, 12, 0.8, 8.85),
      BAU.kasten(0.1, 0.5, 0.4, 0x7a4a2a, szene, 11.2, 0.25, 8.6), BAU.kasten(0.1, 0.5, 0.4, 0x7a4a2a, szene, 12.8, 0.25, 8.6)];
    waende.push([11, 8.3, 13, 9]);
    MODELLE3D.setze('bank', szene, { x: 12, z: 8.65, dreh: Math.PI, breite: 2.1, statt: bankAlt });
    var ballen = BAU.walze(0.7, 0.7, 1.2, 0xd3bb55, szene, -14.4, 0.7, 8.4, 14); ballen.rotation.z = Math.PI / 2; kreise.push([-14.4, 8.4, 0.9, 0, 0]);
    MODELLE3D.setze('heurund', szene, { x: -14.4, z: 8.4, hoehe: 1.45, statt: [ballen] });
    MODELLE3D.setze('heueckig', szene, { x: -12.9, z: 9.9, dreh: 0.3, hoehe: 0.9 }); kreise.push([-12.9, 9.9, 0.8, 0, 0]);
    var trogAlt = [BAU.kasten(2.2, 0.6, 0.8, 0x6b6f76, szene, 13.5, 0.3, -3), BAU.kasten(2.0, 0.05, 0.6, 0x4aa3df, szene, 13.5, 0.58, -3)]; waende.push([12.4, -3.4, 14.6, -2.6]);
    MODELLE3D.setze('wassertrog', szene, { x: 13.5, z: -3, dreh: Math.PI / 2, masse: [1.0, 0.75, 2.3], statt: trogAlt });
    // Sattelbock und Putzkiste vor dem Stalltor, Apfelbaeume am Wohnhaus
    MODELLE3D.setze('sattelbock', szene, { x: 9.3, z: 4.2, hoehe: 1.25 }); MODELLE3D.setze('putzkiste', szene, { x: 9.2, z: 5.6, dreh: -Math.PI / 2, hoehe: 0.75 });
    waende.push([8.6, 3.4, 9.9, 6.2]);
    var aepfel = [[19.6, -19.5, 4.6], [6.6, -18.6, 4.2], [23.4, -13.6, 3.9]];
    aepfel.forEach(function (a) { kreise.push([a[0], a[1], 0.45, 0, 0]); ANBINDEN.melde(a[0], a[1] - LAND.DZ, 0.175 * a[2] / 4.1); });
    var apfelBaeume = BAEUME.wald(aepfel.map(function (a, i) { return [a[0], 0, a[1], a[2] / 4.1, 8, i * 2.1]; }), { fern: false }); szene.add(apfelBaeume);
    GARTEN.setzeBaeume(szene, aepfel, apfelBaeume, BAEUME.apfelOrte);          // die Äpfel hängt js/garten.js auf: Man kann sie pflücken
  }

  // Die große Koppel: Bach, Baumstämme zum Springen, Schilf und Steine
  function baueKoppel() {
    var W = ORT.weide, B = W.bach;
    // Der Bach ist ein Band aus Vierecken entlang seiner Linie: unten das sandige Ufer, darüber das Wasser
    function band(breit, farbe, y, glatt) {
      var ecken = [], nr = [], uv = [];
      B.forEach(function (q, i) {
        var a = B[Math.max(0, i - 1)], b = B[Math.min(B.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        var nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
        ecken.push(q[0] - nx * breit / 2, y, q[1] - nz * breit / 2, q[0] + nx * breit / 2, y, q[1] + nz * breit / 2);
        uv.push(0, i, 1, i);
        if (i) { var k = i * 2; nr.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(ecken, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(nr); geo.computeVertexNormals();
      var wmat = glatt ? NATUR.wasser('band') : NATUR.koernig(new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.95 }));
      wmat.side = THREE.DoubleSide;
      var m = BAU.netz(geo, wmat, szene, 0, 0, 0);
      m.castShadow = false;
    }
    band(4.6, 0xb7a476, 0.022); band(3.2, 0x58a8dc, 0.034, true);
    [[-77.4, -22, 0], [-73.3, -13.5, 1], [-76.4, -6, 2], [-73.6, 2.5, 3], [-79.6, -15.5, 4]].forEach(function (q) { MODELLE3D.setze('schilf', szene, { x: q[0], z: q[1], dreh: q[2], hoehe: 1.3, schatten: false }); });
    [[-70.6, -11, 1.0], [-78.8, -3.2, 0.8]].forEach(function (q) { MODELLE3D.setze('felsen', szene, { x: q[0], z: q[1], dreh: q[2] * 3, hoehe: q[2] }); kreise.push([q[0], q[1], 0.7, 0, 0]); });
    // Baumstämme: Im Schritt geht man außen herum, im Trab und Galopp springt das Pferd darüber
    W.staemme.forEach(function (q) {
      var g = new THREE.Group(); g.position.set(q[0], 0, q[1]); g.rotation.y = q[2]; szene.add(g);
      var w = BAU.walze(0.38, 0.42, q[3] * 2, 0x6b4a2a, g, 0, 0.4, 0, 9); w.rotation.x = Math.PI / 2;
      MODELLE3D.setze('baumstamm', g, { y: -0.05, masse: [0.85, 0.8, q[3] * 2], statt: [w] });
      // der Stamm liegt längs zu (sin, cos) seiner Drehung; fünf kleine Kreise halten Fußgänger auf
      var S2 = { x: q[0], z: q[1], tx: Math.sin(q[2]), tz: Math.cos(q[2]), lang: q[3], kreise: [] };
      for (var i = -2; i <= 2; i++) S2.kreise.push([q[0] + S2.tx * i * q[3] / 2.2, q[1] + S2.tz * i * q[3] / 2.2, 0.5]);
      staemme.push(S2);
    });
  }
  var staemme = [];
  function stossStamm(o, r) {
    for (var j = 0; j < staemme.length; j++) for (var i = 0; i < 5; i++) {
      var k = staemme[j].kreise[i], ex = o.x - k[0], ez = o.z - k[1], e = Math.hypot(ex, ez);
      if (e < k[2] + r && e > 0.001) { o.x = k[0] + ex / e * (k[2] + r); o.z = k[1] + ez / e * (k[2] + r); }
    }
  }
  function aufKoppel(x, z, rand) { var W = ORT.weide.platz, m = rand || 0; return x > W[0] - m && x < W[2] + m && z > W[1] - m && z < W[3] + m; }
  // Wie weit ist es von (x, z) bis zur Mitte des Bachs?
  function zumBach(x, z) {
    var B = ORT.weide.bach, best = 1e9;
    for (var i = 1; i < B.length; i++) {
      var a = B[i - 1], b = B[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
    }
    return best;
  }

  // Putzplatz draussen: Anbindebalken, Wasserschlauch, Putzkiste
  function bauePutzplatz() {
    var m = ORT.putzplatz.mitte, x = m[0], z = m[1], HOLZ = 0x7a4a2a;
    // Pflaster aus einzelnen Steinen mit Randsteinen, in der Mitte ein Abfluss
    var K = FORMEN.Kleber(), zp = FORMEN.zufall(15), i, k, mz = z + 0.4;
    K.farbe(0x8f897d).kasten(8.1, 0.04, 6.1, x, 0.005, mz, 0);
    for (k = 0; k < 15; k++) for (i = k % 2 ? -0.5 : 0; i < 13; i++) {
      var ax = Math.max(0, i) * 8 / 13 + 0.02 + x - 4, bx = Math.min(13, i + 1) * 8 / 13 - 0.02 + x - 4, az = mz - 3 + k * 0.4 + 0.02, bz = az + 0.36;
      if (Math.abs((ax + bx) / 2 - x) < 0.3 && k === 7) continue;
      K.farbe(0xbdb5a5, 0.84 + zp() * 0.28).flaeche([[ax, 0.031, bz], [bx, 0.031, bz], [bx, 0.031, az], [ax, 0.031, az]]);
    }
    K.farbe(0x4a4e55).kasten(0.5, 0.03, 0.3, x, 0.03, mz + 0.0, 0.01); for (i = 0; i < 5; i++) K.farbe(0x23262a).kasten(0.05, 0.01, 0.24, x - 0.16 + i * 0.08, 0.047, mz, 0);
    [[8.3, 0.16, 0, 3.08], [8.3, 0.16, 0, -3.08], [0.16, 6.1, 4.08, 0], [0.16, 6.1, -4.08, 0]].forEach(function (r) { K.farbe(0xcac3b5).kasten(r[0], 0.12, r[1], x + r[2], 0.0, mz + r[3], 0.02); });
    // Anbindebalken mit Eisenringen und Stricken
    [-2.6, 0, 2.6].forEach(function (dx) { K.farbe(HOLZ).walze(0.11, 0.09, 1.32, x + dx, 0, z - 2.1, 8).farbe(0x5b3820).dreh([[0.12, 1.3], [0.12, 1.36], [0, 1.42]], 8, x + dx, 0, z - 2.1); });
    K.farbe(HOLZ, 1.15).stab([x - 2.85, 1.17, z - 2.1], [x + 2.85, 1.17, z - 2.1], 0.08, 8);
    [-1.3, 1.3].forEach(function (dx, n) {
      for (k = 0; k < 8; k++) { var w0 = k * Math.PI / 4, w1 = w0 + Math.PI / 4; K.farbe(0x9aa0a8).stab([x + dx + Math.cos(w0) * 0.08, 1.02 + Math.sin(w0) * 0.08, z - 2.0], [x + dx + Math.cos(w1) * 0.08, 1.02 + Math.sin(w1) * 0.08, z - 2.0], 0.014, 4); }
      K.farbe(n ? 0x2f6fd6 : 0xd6382f).stab([x + dx, 0.95, z - 1.98], [x + dx + 0.05, 0.4, z - 1.96], 0.022, 5).stab([x + dx + 0.05, 0.4, z - 1.96], [x + dx + 0.16, 0.62, z - 1.97], 0.022, 5);
    });
    waende.push([x - 2.8, z - 2.25, x + 2.8, z - 1.95]);
    // Schlauch auf einer Rolle an einem Pfosten, Wasserhahn, zwei Eimer
    K.farbe(0x6b6f76).walze(0.08, 0.07, 1.5, x - 3.5, 0, z - 2.1, 8).farbe(0xd4a017).stab([x - 3.5, 1.42, z - 2.05], [x - 3.5, 1.42, z - 1.88], 0.035, 6).stab([x - 3.5, 1.42, z - 1.9], [x - 3.5, 1.3, z - 1.88], 0.03, 6);
    for (i = 0; i < 3; i++) for (k = 0; k < 14; k++) { var q0 = k / 14 * 6.2832, q1 = (k + 1) / 14 * 6.2832, rr = 0.2 + i * 0.055; K.farbe(0x2e9e5b, 0.9 + i * 0.1).stab([x - 3.5 + Math.cos(q0) * rr, 1.0 + Math.sin(q0) * rr, z - 1.96], [x - 3.5 + Math.cos(q1) * rr, 1.0 + Math.sin(q1) * rr, z - 1.96], 0.03, 4); }
    [[3.4, -1.6, 0x2f6fb5], [-3.1, -1.55, 0xd6382f]].forEach(function (e) { K.farbe(e[2]).dreh([[0.15, 0.03], [0.2, 0.36], [0.215, 0.37], [0.19, 0.36], [0.145, 0.08]], 12, x + e[0], 0, z + e[1]).farbe(0x8fc3dc).dreh([[0.18, 0.28], [0, 0.281]], 12, x + e[0], 0, z + e[1]); });
    szene.add(K.netz());
    var kisteAlt = BAU.kasten(0.7, 0.4, 0.45, 0xc0392b, szene, x + 3.3, 0.2, z - 0.4);
    MODELLE3D.setze('putzkiste', szene, { x: x + 3.3, z: z - 0.4, dreh: -Math.PI / 2, hoehe: 0.7, statt: [kisteAlt] });
    kreise.push([x - 3.5, z - 2.1, 0.3, 0, 0], [x + 3.35, z - 1.0, 0.75, 0, 0]);
    var w = BAU.wegweiser('🚿 Putzplatz', { hoehe: 0.7, fuss: 1.9 }); w.position.set(x - 5.4, 0, z - 2.4); szene.add(w);
  }
  var PUTZ = null;
  function putzeDraussen(P) {
    var m = ORT.putzplatz.mitte;
    if (S.reitet) steigeAb(true);
    S.fuehrt = null;
    P.ort = 'putzplatz'; P.x = m[0]; P.z = m[1] - 0.6; P.kurs = Math.PI / 2; P.tempo = 0; P.gang = 'steh';
    P.tier.setzeSattel(false); P.tier.setzeZaum(true, false);
    PUTZ = { xc: m[0], v: -1, zVorn: P.z + 3.4, zHinten: P.z - 1.4, mist: [], aussen: true, fertig: function (pf) { P.ort = 'hand'; S.fuehrt = P; P.tempo = 0; } };
    PFLEGE.start(API, P, PUTZ);
  }

  // ---------- Pferde ----------
  function bauePferde() {
    PFERDE.stall().forEach(function (def, i) { stellePferd(def, boxen[i]); });
  }
  // Ein Pferd in eine Box stellen (auch die Pferde im neuen Stallflügel, js/stallbau.js)
  function stellePferd(def, b) {
    var i = pferde.length;
    var st = STAND.pferd(def.id);
    var tier = HERDE.bauePferd({ fell: def.fell, saat: i + 2 });
    tier.setzeSattel(false); tier.setzeZaum(false);
    szene.add(tier.wurzel);
    var P = { def: def, st: st, tier: tier, ort: 'box', box: b, x: 0, z: 0, kurs: 0, phase: i, tempo: 0, frisst: 0, blick: 0, winkel: 0, gang: 'steh', schildText: '' };
    b.pferd = P;
    P.schild = null;
    inBox(P);
    zeigeZustand(P, true);
    pferde.push(P);
    return P;
  }
  // ---------- dein eigenes Pferd: goldene Box, Stern über dem Pferd ----------
  var meinZeichen = null, meinStern = null;
  function meinPferd() { return pferde.filter(function (P) { return STAND.istMeins(P.def.id); })[0] || pferde[0]; }
  function zeigeMeins() {
    var P = meinPferd(), b = P.box, i;
    if (!meinZeichen) {
      meinZeichen = new THREE.Group(); szene.add(meinZeichen);
      var GOLD = new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0xf2a500, emissiveIntensity: 0.35, roughness: 0.4 });
      // goldener Rahmen um die Tür, goldene Schwelle, Wimpel
      // Wichtig: Nichts davon darf genau in einer anderen Fläche liegen (Boden, Wand, Schild) – sonst weiß die Grafikkarte
      // nicht, was vorn ist, und es flackert. Deshalb steht der Rahmen ein Stück vor der Wand und die Schwelle ist ein flaches Brett.
      [-0.86, 0.86].forEach(function (x) { BAU.kasten(0.1, 2.2, 0.12, GOLD, meinZeichen, x, 1.1, 0.17).castShadow = false; });
      BAU.kasten(1.82, 0.1, 0.12, GOLD, meinZeichen, 0, 2.25, 0.17).castShadow = false;
      BAU.kasten(1.9, 0.03, 0.8, GOLD, meinZeichen, 0, 0.05, 0.63).castShadow = false;
      for (i = 0; i < 9; i++) { var w = BAU.netz(new THREE.ConeGeometry(0.11, 0.24, 3), [0xe84393, 0xf2c230, 0x3f8fd6][i % 3], meinZeichen, -1.76 + i * 0.44, 2.36 - Math.sin(i / 8 * Math.PI) * 0.12, 0.17); w.rotation.x = Math.PI; w.scale.z = 0.15; w.castShadow = false; }
      meinZeichen.userData.stern = BAU.netz(new THREE.OctahedronGeometry(0.2), GOLD, meinZeichen, 0, 2.62, 0.45); meinZeichen.userData.stern.scale.z = 0.35; meinZeichen.userData.stern.castShadow = false;
      meinStern = BAU.schwebeText('⭐', 0.42, { grund: null, schrift: 90 }); szene.add(meinStern);
    }
    meinZeichen.position.set(b.xc, 0, b.zVorn); meinZeichen.rotation.y = b.v < 0 ? 0 : Math.PI;
  }
  function frageMeins(B) {
    var alt = meinPferd();
    karte('<h2>⭐ ' + B.def.name + ' soll dein Pferd sein?</h2><div class="details">Dann kümmerst du dich ab jetzt um <b>' + B.def.name + '</b> und um diese Box: füttern, putzen, ausmisten.<br>Um <b>' + alt.def.name + '</b> kümmert sich dann ' + STAND.betreuer(alt.def.id) + '.</div>',
      [{ text: '⭐ Ja, ' + B.def.name + ' ist jetzt mein Pferd', aktion: function () {
        STAND.daten.meins = B.def.id; STAND.versorge(alt.st); STAND.speichere();
        pferde.forEach(function (Q) { zeigeZustand(Q, true); }); zeigeMeins();
        KERN.schliesseKarte(); modus = 'frei'; KERN.klang('perfekt'); KERN.meldung('⭐ ' + B.def.name + ' ist jetzt dein Pferd!', 'perfekt');
      } }]);
  }
  function inBox(P) {
    if (P.gast) { PAPA.heim(P); return; }                  // Das Papa-Pferd hat keine Box, sondern seine Koppel (js/papa.js)
    var b = P.box;
    P.ort = 'box'; P.x = b.xc; P.z = b.zc + b.v * 0.9; P.kurs = Math.PI / 2; P.tempo = 0; P.gang = 'steh';
    P.hoch = 0; P.nick = 0; P.sprungQ = -1;
    P.tier.setzeSattel(false); P.tier.setzeZaum(false);
  }
  // Fell, Ausruestung, Box und Schild an den gespeicherten Zustand anpassen
  function zeigeZustand(P, alles) {
    var st = P.st, b = P.box;
    if (alles) { P.tier.setzeSchmutz(st.schmutz); P.tier.setzeAusruestung(st.ausruestung); }
    if (P.gast) return;                                    // keine Box, kein Boxenschild
    b.stroh.setze(st.stroh);
    b.hafer.visible = (st.hafer || 0) > 0; b.heu.visible = (st.heu || 0) > 0;
    // Mistaepfel in der Box
    var soll = Math.round(st.mist * 8);
    while (b.mist.length < soll) {
      var k = b.mist.length;
      var m = STREU.pferdeapfel(szene, b.xc - 1.5 + ((k * 37) % 30) / 10, b.zc - b.v * (0.2 + ((k * 53) % 17) / 10), k);
      m.position.y = 0.06; b.mist.push(m);
    }
    while (b.mist.length > soll) szene.remove(b.mist.pop());
    var sauber = Math.round((1 - st.schmutz) * 100), satt = Math.round((1 - st.hunger) * 100);
    var mein = STAND.istMeins(P.def.id);
    var text = P.ort === 'fort' ? P.def.name + (P.aufInsel ? '\n🏝️ Ferien auf der Insel' : '\n❗ ausgerissen!') : mein ? '⭐ Dein Pferd ⭐\n' + P.def.name + HOFLEBEN.zeichen(P) + '\n🧽 ' + sauber + '%  🍎 ' + satt + '%' : P.ort === 'kind' ? P.def.name + '\nmit ' + (P.kind && P.kind.wer ? P.kind.wer.name : STAND.betreuer(P.def.id)) + ' ' + (P.kindText || 'unterwegs') : P.def.name + '\n' + STAND.betreuer(P.def.id) + ' kümmert sich';
    if (text !== P.schildText) {
      P.schildText = text;
      if (P.schild) { szene.remove(P.schild); P.schild.material.map.dispose(); P.schild.material.dispose(); }
      P.schild = BAU.schwebeText(text, mein ? 0.95 : 0.5, mein ? { schrift: 40, grund: 'rgba(255,236,160,0.96)' } : { schrift: 36 });
      P.schild.position.set(b.xc, mein ? 3.45 : 2.7, b.zVorn);      // das gelbe Schild hängt über Stern und Wimpeln, damit sich nichts durchdringt
      szene.add(P.schild);
    }
    P.schild.visible = !P.versteckt;
  }
  function pferdDaten(P) {
    return { id: P.def.id, name: P.def.name, fell: P.def.fell, def: P.def, ausruestung: P.st.ausruestung, laune: STAND.laune(P.def.id), schmutz: P.st.schmutz };
  }

  function bewegePferde(dt) {
    pferde.forEach(function (P) {
      if (P.ort === 'papa' || P.ort === 'wagen') { if (P.seil) P.seil.weg(); return; }      // Das Papa-Pferd auf seiner Koppel oder im Anhänger bewegt js/papa.js
      if (P.ort === 'fort') { P.tier.wurzel.visible = false; return; }       // ausgerissen (js/ausreisser.js): nicht auf dem Hof
      var t = P.tier, alt = { x: P.x, z: P.z };
      // Ein Pferd, das gerade ein Hofkind hat (ort 'kind'), macht das, was in kindArt steht: an der Hand gehen, Longe, Weide …
      var art = P.ort === 'kind' ? P.kindArt : P.ort, Z = P.ort === 'kind' ? P.kind : S;
      if (art === 'box') {
        P.frisst = Math.max(0, P.frisst - dt);
        var tief = P.frisst > 0 ? (GANGART.an ? 0.56 : 0.85) + Math.sin(zeit * 6) * 0.06 : P.st.krank ? 0.5 : 0;
        P.blick += (tief - P.blick) * Math.min(1, dt * 3);
        t.setzeKopfTief(P.blick);
        P.gang = 'steh';
      } else if (art === 'hand') {
        // folgt der Spielerin (oder seinem Hofkind) am Strick
        var dx = Z.x - P.x, dz = Z.z - P.z, dist = Math.hypot(dx, dz);
        var soll = Math.max(0, Math.min(5.5, (dist - 1.9) * 3));
        P.tempo += (soll - P.tempo) * Math.min(1, dt * 6);
        if (dist > 0.3) {
          var ziel = Math.atan2(dx, dz), diff = Math.atan2(Math.sin(ziel - P.kurs), Math.cos(ziel - P.kurs));
          P.kurs += diff * Math.min(1, dt * (P.tempo > 0.2 ? 4 : 0.6));
        }
        P.x += Math.sin(P.kurs) * P.tempo * dt; P.z += Math.cos(P.kurs) * P.tempo * dt;
        stossHindernis(P, 0.55); stossStamm(P, 0.55);
        P.gang = P.tempo < 0.15 ? 'steh' : P.tempo < 2.7 ? 'schritt' : 'trab';
        t.setzeKopfTief(0);
      } else if (art === 'baum') {
        // am Baum angebunden (js/anbinden.js): Es geht die paar Schritte zum Stamm, zupft Gras und wartet
        var AH = ANBINDEN.hin(P, P.baum, dt);
        P.tempo += (AH.wunsch - P.tempo) * Math.min(1, dt * 5); if (P.tempo < 0.05 && P.baum.da) P.tempo = 0;
        P.kurs += AH.lenk * 1.8 * dt;
        P.x += Math.sin(P.kurs) * P.tempo * dt; P.z += Math.cos(P.kurs) * P.tempo * dt;
        P.gang = P.tempo < 0.15 ? 'steh' : 'schritt';
        P.blick += ((P.baum.da ? ANBINDEN.kopfTief(zeit, pferde.indexOf(P)) : 0) - P.blick) * Math.min(1, dt * 3); t.setzeKopfTief(P.blick);
        P.st.hunger = Math.max(0, P.st.hunger - dt * 0.001);
      } else if (art === 'putzplatz' || art === 'steh') {
        P.gang = 'steh'; t.setzeKopfTief(0);
      } else if (art === 'geritten') {
        if (P.ort !== 'kind') P.gang = P.tempo < 0.15 ? 'steh' : P.tempo < 4.3 ? 'schritt' : P.tempo < 7.2 ? 'trab' : 'galopp';       // die Hofkinder traben und galoppieren auf den Plätzen, die Spielerin auf der Koppel
        t.setzeKopfTief(0);
      } else if (art === 'maschine' || art === 'longe') {
        var O = art === 'maschine' ? ORT.maschine : ORT.longe, r = art === 'maschine' ? O.r - 1.6 : O.r - 1.8;
        var v = art === 'maschine' ? 1.5 : P.longeTempo || 1.5;
        P.tempo += (v - P.tempo) * Math.min(1, dt * 2);
        P.winkel += P.tempo / r * dt;
        P.x = O.mitte[0] + Math.sin(P.winkel) * r; P.z = O.mitte[1] + Math.cos(P.winkel) * r;
        P.kurs = P.winkel + Math.PI / 2;
        P.gang = P.tempo < 0.15 ? 'steh' : P.tempo < 2.7 ? 'schritt' : P.tempo < 5.4 ? 'trab' : 'galopp';
        P.st.fit = Math.min(1, (P.st.fit || 0) + dt * (art === 'longe' ? 0.004 : 0.002) * (P.tempo / 1.5));
        P.st.hunger = Math.min(1, P.st.hunger + dt * 0.0008);
      } else if (art === 'weide') {
        // gemuetlich grasen und ab und zu ein Stueck weitergehen
        var W = ORT.weide.kern, R = herde(), PT = PAPA.platzFuer(P);
        if (R) {
          // Herdentrieb: Galoppiert jemand über die Koppel, laufen die anderen Pferde ein Stück mit
          var nr = pferde.indexOf(P), hx = R.x - Math.sin(R.kurs) * (4 + nr % 3 * 2.2) + Math.cos(R.kurs) * (nr % 2 ? 3.2 : -3.2), hz = R.z - Math.cos(R.kurs) * (4 + nr % 3 * 2.2) - Math.sin(R.kurs) * (nr % 2 ? 3.2 : -3.2);
          P.ausweich = Math.max(0, (P.ausweich || 0) - dt);
          var hd = Math.hypot(hx - P.x, hz - P.z), hw = Math.atan2(hx - P.x, hz - P.z) + (P.ausweich > 0 ? 1.3 : 0), hdf = Math.atan2(Math.sin(hw - P.kurs), Math.cos(hw - P.kurs));
          P.tempo += ((hd > 2 ? Math.min(7.2, R.tempo * 0.95 + (hd > 9 ? 1 : 0)) : R.tempo * 0.7) - P.tempo) * Math.min(1, dt * 1.6);
          P.kurs += hdf * Math.min(1, dt * 2.5);
          P.x += Math.sin(P.kurs) * P.tempo * dt; P.z += Math.cos(P.kurs) * P.tempo * dt;
          stoss(P, 0.8); stossStamm(P, 0.8);
          if (P.tempo > 1 && Math.hypot(P.x - alt.x, P.z - alt.z) < P.tempo * dt * 0.45) P.ausweich = 1.1;      // etwas steht im Weg: einen Bogen laufen
          P.blick += (0 - P.blick) * Math.min(1, dt * 4); t.setzeKopfTief(P.blick);
          P.gang = P.tempo < 0.15 ? 'steh' : P.tempo < 2.7 ? 'schritt' : P.tempo < 5.4 ? 'trab' : 'galopp';
          P.ziel = null; P.warte = 2;
        } else if (PT) {                        // Besuch vom Papa-Pferd: am Zaun beschnuppern oder fürs Foto aufstellen (js/papa.js)
          PAPA.schrittZu(P, PT, dt); P.ziel = null; P.warte = 2;
          P.blick += (0 - P.blick) * Math.min(1, dt * 3); t.setzeKopfTief(P.blick);
          P.gang = P.tempo < 0.15 ? 'steh' : P.tempo < 2.7 ? 'schritt' : 'trab';
        } else {
        if (!P.ziel || P.warte <= 0 && Math.hypot(P.ziel[0] - P.x, P.ziel[1] - P.z) < 0.6) {
          if (P.ziel) P.warte = 6 + Math.random() * 9;
          P.ziel = [W[0] + 3 + Math.random() * (W[2] - W[0] - 6), W[1] + 3 + Math.random() * (W[3] - W[1] - 6)];
        }
        P.warte = (P.warte || 0) - dt;
        var gehen = P.warte <= 0;
        P.tempo += ((gehen ? (Math.hypot(P.ziel[0] - P.x, P.ziel[1] - P.z) > 14 ? 3.4 : 1.3) : 0) - P.tempo) * Math.min(1, dt * 3);      // von weit hinten trabt es zurück
        if (gehen) {
          var zw = Math.atan2(P.ziel[0] - P.x, P.ziel[1] - P.z), df = Math.atan2(Math.sin(zw - P.kurs), Math.cos(zw - P.kurs));
          P.kurs += df * Math.min(1, dt * 2);
        }
        P.x += Math.sin(P.kurs) * P.tempo * dt; P.z += Math.cos(P.kurs) * P.tempo * dt;
        P.blick += ((gehen ? 0 : 1) - P.blick) * Math.min(1, dt * 2);
        t.setzeKopfTief(P.blick);
        stossStamm(P, 0.6);
        P.gang = P.tempo < 0.15 ? 'steh' : P.tempo < 2.7 ? 'schritt' : 'trab';
        }
        P.st.hunger = Math.max(0, P.st.hunger - dt * 0.004);
        P.st.schmutz = Math.min(1, P.st.schmutz + dt * 0.0006);
      }
      if (P.ort !== 'box' && WETTER.regnet()) P.st.schmutz = Math.min(1, P.st.schmutz + dt * 0.003);
      var weg = Math.hypot(P.x - alt.x, P.z - alt.z);
      if (art === 'geritten') { weg = P.reitWeg || 0; P.reitWeg = 0; }      // beim Reiten wurde das Pferd schon vorher bewegt
      var phaseAlt = P.phase;
      P.phase += weg * Math.PI * 2 / (P.gang === 'galopp' ? 4.19 : P.gang === 'trab' ? 2.9 : 1.9);
      // Hufschlag, wenn auf der Koppel getrabt oder galoppiert wird
      if (P.ort !== 'kind' && (art === 'geritten' || art === 'weide') && P.tempo > 2.7 && !(P.hoch > 0.05) && Math.floor(phaseAlt / Math.PI) !== Math.floor(P.phase / Math.PI) && Math.hypot(P.x - S.x, P.z - S.z) < 25) SOUND.boden(hufBoden(P.x, P.z)), KERN.huf(art === 'geritten' ? 0.13 : 0.06, 190 + (Math.floor(P.phase / Math.PI) % 2) * 40);
      // hoch, nick und sprungQ setzt hofkinder.js, wenn das Pferd über ein Hindernis springt
      t.wurzel.position.set(P.x, (P.hoch || 0) + bodenHoehe(P.x, P.z), P.z);
      t.wurzel.rotation.y = P.kurs;
      if (P.nick !== undefined) t.koerper.rotation.x = P.nick;
      t.bewege(P.gang, P.phase, 1, P.sprungQ >= 0 ? P.sprungQ : -1, dt);
      if (P.seil) { if (art === 'baum' && t.wurzel.visible) P.seil.zeige(P.baum.baum.x, P.hoch || 0, P.baum.baum.z, P.baum.baum.r, t, P.baum.baum.krone); else P.seil.weg(); }
    });
    if (orte.karussell) orte.karussell.rotation.y += dt * 1.5 / (ORT.maschine.r - 1.6);
  }

  // ---------- Die anderen Reitmaedchen ----------
  var SPRUECHE = ['Hallo!', 'Schönes Wetter zum Reiten!', 'Vergiss die Hufe nicht!', 'Hast du schon gefüttert?', 'Viel Glück beim Turnier!', 'Auf der Weide ist es am schönsten.', 'Im Reitladen gibt es neue Gamaschen!', 'Das Fohlen auf der Weide ist so süß!', 'Warst du schon mit Lotte am See?', 'Am Schwarzen Brett hängen die Reitabzeichen.'];
  function baueMaedchen() {
    var namen = ['Lotte', 'Mia'];      // Emma und die anderen Hofkinder: hofkinder.js
    var wege = [
      // Lotte: holt Heu, bringt es zu einer Box, putzt, macht Pause auf dem Hof
      [['geh', 4, 0], ['geh', 4, -4.2], ['pose', 'schaufeln', 2.5], ['trage', 'heu'], ['geh', 4, 0], ['geh', -2, 0], ['geh', -2, 3.6], ['pose', 'putzen', 3], ['trage', null], ['pose', 'putzen', 7, 'buerste'], ['geh', -2, 0], ['geh', 10, 0], ['geh', 10.5, 7.6], ['pose', 'winken', 2.5], ['turn', 'hampelmann', 5], ['pose', 'steh', 4], ['turn', 'kniebeuge', 5.6], ['pose', 'steh', 3], ['geh', 10, 0]],
      // Mia: faehrt Mist mit der Schubkarre zum Misthaufen
      [['karre', true], ['geh', -6, 0.6], ['pose', 'schaufeln', 5], ['geh', -13.5, 0.6], ['geh', -14.5, -6.5], ['pose', 'schaufeln', 4], ['geh', -13.5, 0.6], ['geh', -10, 0.6], ['pose', 'schaufeln', 5], ['geh', -13.5, 0.6], ['geh', -14.5, -6.5], ['pose', 'schaufeln', 4], ['geh', -13.5, 0.6]]
    ];
    namen.forEach(function (name, i) {
      var o = KERN.zufallsOutfit('maedchen');
      var f = baueFigur(o, { helm: i === 2 });
      var M = { name: name, figur: f, outfit: o, weg: wege[i], schritt: 0, warte: 0, x: i === 0 ? 6 : -8, z: i === 0 ? 0 : 0.6, kurs: 0, phase: 0, gruss: 0, tempo: 0 };
      M.last = new THREE.Group(); f.gelenke.rumpf.add(M.last); M.last.position.set(0, 0.2, 0.3);
      M.schild = BAU.schwebeText(name, 0.3, { schrift: 40 }); M.schild.position.y = 1.95; f.wurzel.add(M.schild);
      szene.add(f.wurzel);
      if (i === 1) {
        M.karre = new THREE.Group();
        BAU.kasten(0.7, 0.35, 0.95, 0x3e8f4a, M.karre, 0, 0.5, 0.85); BAU.netz(new THREE.SphereGeometry(0.34, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a3320, M.karre, 0, 0.66, 0.85);
        var rad = BAU.walze(0.2, 0.2, 0.08, 0x222222, M.karre, 0, 0.2, 1.4, 12); rad.rotation.z = Math.PI / 2;
        BAU.kasten(0.04, 0.04, 0.8, 0x8a8f96, M.karre, -0.28, 0.6, 0.25); BAU.kasten(0.04, 0.04, 0.8, 0x8a8f96, M.karre, 0.28, 0.6, 0.25);
        f.wurzel.add(M.karre);
      }
      if (i === 2) {
        // Reitpferd fuer Emma
        var tier = HERDE.bauePferd({ fell: 'fuchs', saat: 9 });
        tier.setzeAusruestung({ gamaschen: '#f5f5f5' });
        szene.add(tier.wurzel);
        f.setzePose('reiten', true); f.setzeHoehe(0, true);
        f.wurzel.position.set(0, REIT_SITZ.y, REIT_SITZ.z);
        tier.koerper.add(f.wurzel);
        M.schild.position.y = 1.1;
        M.tier = tier; M.s = 0;
      }
      maedchen.push(M);
      // anmelden, damit man sie ansprechen kann (js/reden.js)
      PERSONEN.melde(name, { wo: function () { return { x: M.x, z: M.z, da: f.wurzel.visible, frei: !M.tier }; }, halte: function (sek) { M.halt = sek; } });
    });
  }
  // Emmas Reitweg: ein Oval auf dem Trainingsplatz
  function ovalPunkt(s, ziel) {
    var P = ORT.training.platz, mx = (P[0] + P[2]) / 2, mz = (P[1] + P[3]) / 2, a = (P[2] - P[0]) / 2 - 3.5, b = (P[3] - P[1]) / 2 - 3;
    ziel.x = mx + Math.cos(s) * a; ziel.z = mz + Math.sin(s) * b;
  }
  var op = { x: 0, z: 0 }, op2 = { x: 0, z: 0 };
  function bewegeMaedchen(dt) {
    maedchen.forEach(function (M, nr) {
      var f = M.figur;
      if (AUSREISSER.fuehre(M, dt, nr)) return;        // Lotte rennt herbei: ein Pferd ist bei Gewitter ausgerissen (js/ausreisser.js)
      if (LOTTETURNIER.fuehre(M, dt, nr)) return;      // sonntags wartet Lotte am Turnierplatz (js/lotteturnier.js)
      if (HOFKINDER.fuehre(M, dt, nr)) return;         // bei Regen im Stall, abends zu Hause
      if (M.tier) {
        var schnell = Math.sin(zeit * 0.11 + 1) > 0.3;
        M.tempo += ((schnell ? 6.2 : 3.6) - M.tempo) * Math.min(1, dt);
        ovalPunkt(M.s, op);
        ovalPunkt(M.s + 0.01, op2);
        var ds = Math.hypot(op2.x - op.x, op2.z - op.z) / 0.01;
        M.s += M.tempo * dt / ds;
        var gang = M.tempo > 5.2 ? 'galopp' : 'trab';
        M.phase += M.tempo * dt * Math.PI * 2 / (gang === 'galopp' ? 4.19 : 2.9);
        M.tier.wurzel.position.set(op.x, 0, op.z);
        M.tier.wurzel.rotation.y = Math.atan2(op2.x - op.x, op2.z - op.z);
        M.tier.bewege(gang, M.phase, 1, -1, dt);
        f.huefte.position.y = Math.abs(Math.sin(M.phase)) * (gang === 'trab' ? 0.06 : 0.03);
        f.bewege(dt);
        M.x = op.x; M.z = op.z;
        return;
      }
      var s = M.halt > 0 ? ['halt'] : M.weg[M.schritt % M.weg.length], laeuft = 0;
      if (s[0] === 'halt') {
        // Jemand spricht mit ihr: stehen bleiben und hinschauen
        M.halt -= dt; M.kurs = Math.atan2(S.x - M.x, S.z - M.z); M.gruss = Math.min(M.gruss, 0);
        if (M.warte > 0) { f.spiele(null); M.warte = 0; }
        if (M.blase) M.blase.visible = false;
        f.setzePose(M.traegt || M.karre ? 'tragen' : 'steh');
      } else if (s[0] === 'geh') {
        var dx = s[1] - M.x, dz = s[2] - M.z, dist = Math.hypot(dx, dz);
        if (dist < 0.15) M.schritt++;
        else {
          var v = M.karre ? 1.3 : 1.6;
          M.kurs = Math.atan2(dx, dz);
          M.x += dx / dist * v * dt; M.z += dz / dist * v * dt;
          M.phase += v * dt * 4.2; laeuft = 0.8;
        }
        if (M.gruss <= 0) f.setzePose(M.traegt || M.karre ? 'tragen' : 'steh');
      } else if (s[0] === 'turn') {
        // Gymnastik in der Pause (aufgenommene Bewegung)
        if (M.warte <= 0) { M.warte = s[2]; f.setzePose('steh'); if (!f.spiele(s[1])) M.warte = 0.01; }
        M.warte -= dt;
        if (M.warte <= 0 || M.gruss > 0) { f.spiele(null); M.schritt++; M.warte = 0; }
      } else if (s[0] === 'pose') {
        if (M.warte <= 0) { M.warte = s[2]; f.setzePose(s[1]); }
        M.warte -= dt;
        if (s[1] === 'putzen' || s[1] === 'schaufeln') f.gelenke.rumpf.rotation.y = Math.sin(zeit * 5 + nr) * 0.25;
        if (M.warte <= 0) { M.schritt++; M.warte = 0; }
      } else if (s[0] === 'trage') {
        while (M.last.children.length) M.last.remove(M.last.children[0]);
        M.traegt = s[1];
        if (s[1] === 'heu') BAU.kasten(0.5, 0.3, 0.35, 0xd3bb55, M.last, 0, 0, 0);
        M.schritt++;
      } else M.schritt++;
      // Gruss, wenn die Spielerin in der Naehe ist
      var nah = Math.hypot(S.x - M.x, S.z - M.z) < 2.6;
      if (nah && M.gruss <= -6 && modus === 'frei' && !HEUHOTEL.oben()) {
        M.gruss = 3;
        var spruch = HOFTAG.tipp() || HOFLEBEN.tipp() || hofTipp() || SPRUECHE[Math.floor(Math.random() * SPRUECHE.length)];
        if (M.blase) { f.wurzel.remove(M.blase); M.blase.material.map.dispose(); }
        M.blase = BAU.schwebeText(spruch, 0.34, { schrift: 36, immerSichtbar: true }); M.blase.position.y = 2.45; M.blase.renderOrder = 5; f.wurzel.add(M.blase);
        if (!M.karre && !M.traegt) f.setzePose('winken');
      }
      M.gruss -= dt;
      if (M.blase) M.blase.visible = M.gruss > 0 && !HEUHOTEL.istOben();
      f.gehe(M.phase, laeuft);
      f.bewege(dt);
      f.wurzel.position.set(M.x, 0, M.z);
      f.wurzel.rotation.y = M.kurs;
    });
  }
  // Ein Maedchen gibt einen Tipp, welches Pferd gerade etwas braucht
  function hofTipp() {
    if (Math.random() < 0.4) return null;
    var schlimm = null, wert = 0.55, was = '';
    pferde.forEach(function (P) {
      if (P.gast) return;
      if (P.st.hunger > wert) { wert = P.st.hunger; schlimm = P; was = ' hat Hunger!'; }
      if (P.st.schmutz > wert) { wert = P.st.schmutz; schlimm = P; was = ' ist ganz schmutzig!'; }
      if (P.st.mist > wert + 0.1) { wert = P.st.mist; schlimm = P; was = ': Die Box muss gemistet werden!'; }
    });
    return schlimm ? schlimm.def.name + was : null;
  }

  // ---------- Bewegung der Spielerin ----------
  // Worauf tritt ein Pferd hier? Danach sucht sound.js den Hufschlag aus.
  var HUF_KIES = [[-16, -9, 18, 11], [-3, 11, 3, 52], [-22, 20, 22, 24], [-36, 42, 38, 46]];      // die Kieswege (wie oben bei flaeche)
  function hufBoden(x, z) {
    function drin(r) { return x > r[0] && x < r[2] && z > r[1] && z < r[3]; }
    if (x > STALL.x0 && x < STALL.x1 && z > STALL.z0 && z < STALL.z1) return 'stein';
    if (drin(ORT.training.platz) || drin(ORT.turnier.platz) || Math.hypot(x - ORT.longe.mitte[0], z - ORT.longe.mitte[1]) < ORT.longe.r) return 'sand';
    return HUF_KIES.some(drin) ? 'weg' : 'gras';
  }
  // Wie hoch liegt der Boden hier? Kies, Sand, Dielen, Pflaster und Stroh sind dünne Schichten, die etwas über der Wiese (Höhe 0) liegen.
  // Danach richten sich alle Füße und Hufe auf dem Hof (js/figur.js, stelleAufBoden). Ein neuer Raum oder ein dicker Belag ist eine Zeile in BELAG.
  var HAFENSCHILD = [-7.4, 45.5];                          // das Schild „Zum Hafen“ am Südtor
  var BELAG = [[8.9, -21, 17.1, -13.8, 0.032],      // das eigene Zimmer mit seinen Teppichen
    [26.35, -8.3, 30.85, -4.7, 0.065],              // Steinboden der Schmiede
    [-16, 2, -12.2, 6.2, 0.04],                     // Stroh in der Fohlenbox
    [37, -26, 51, -17.85, 0.047], [38.4, -3.3, 49.6, 3.7, 0.047],      // Bauernhaus, Gästehaus mit Veranda
    [2.2, 1.9, 7.6, 6.3, 0.055], [2.2, -6.3, 7.6, -1.9, 0.055],      // Reitladen und Vorratsraum im Stall
    [-20.1, -13.7, -13.9, -8.3, 0.155]];            // Betonplatte vom Misthaufen
  function bodenHoehe(x, z) {
    for (var i = 0; i < BELAG.length; i++) { var b = BELAG[i]; if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return b[4]; }
    if (x > STALL.x0 - 0.3 && x < STALL.x1 + 0.3 && z > STALL.z0 && z < STALL.z1) return 0.034;
    return 0.014;
  }
  function stoss(o, r) {
    var i, w;
    for (i = 0; i < waende.length; i++) {
      w = waende[i];
      var nx = Math.max(w[0], Math.min(w[2], o.x)), nz = Math.max(w[1], Math.min(w[3], o.z));
      var dx = o.x - nx, dz = o.z - nz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) { var d = Math.sqrt(d2); o.x = nx + dx / d * r; o.z = nz + dz / d * r; }
        else {            // steckt drin: zur naechsten Kante hinaus
          var l = o.x - w[0], re = w[2] - o.x, ob = o.z - w[1], un = w[3] - o.z, m = Math.min(l, re, ob, un);
          if (m === l) o.x = w[0] - r; else if (m === re) o.x = w[2] + r; else if (m === ob) o.z = w[1] - r; else o.z = w[3] + r;
        }
      }
    }
    for (i = 0; i < kreise.length; i++) {
      var k = kreise[i], ex = o.x - k[0], ez = o.z - k[1], e = Math.hypot(ex, ez);
      if (k[4]) {                           // runder Zaun mit Tor
        var win = Math.atan2(ex, ez), abw = Math.abs(Math.atan2(Math.sin(win - k[3]), Math.cos(win - k[3])));
        if (abw < k[4] / 2) continue;
        if (Math.abs(e - k[2]) < r) { var soll = e < k[2] ? k[2] - r : k[2] + r; o.x = k[0] + ex / e * soll; o.z = k[1] + ez / e * soll; }
      } else if (e < k[2] + r && e > 0.001) { o.x = k[0] + ex / e * (k[2] + r); o.z = k[1] + ez / e * (k[2] + r); }
    }
    if (o.x < ORT.weide.platz[2] && o.z < ORT.weide.platz[3] && o.x > ORT.weide.platz[0] - 1.5 && o.z > ORT.weide.platz[1] - 1.5) {      // auf der Koppel hält der Zaun, sie reicht weiter nach Westen und Norden als der Hof
      var W = ORT.weide.platz;
      o.x = Math.max(W[0] + r, o.x); o.z = Math.max(W[1] + r, o.z);
      return;
    }
    if (o === S || o === S.reitet || o === S.fuehrt) {        // die Spielerin (mit Pferd) darf überall vom Hof hinunter ins Land (raus() merkt das und wechselt in den Ausritt)
      o.x = Math.max(HR.x0 - 2, Math.min(HR.x1 + 2, o.x)); o.z = Math.max(HR.z0 - 2, Math.min(HR.z1 + 2, o.z));
      return;
    }
    o.x = Math.max(-62, Math.min(62, o.x)); o.z = Math.max(Math.abs(o.x - 20.7) < 1.7 ? -34 : -26, Math.min(Math.abs(o.x) < 2.7 ? 60 : 46.5, o.z));      // im Norden geht die Zufahrt zur Landstraße
  }
  // Bis hierhin reicht der Hof (in Hof-Metern). Wer darüber hinausgeht, ist draußen im Land: Dann geht es
  // im Ausritt an genau derselben Stelle weiter (LAND.HOFSPERRE, dieselbe Grenze gilt im Ausritt andersherum).
  var HR = { x0: LAND.HOFSPERRE.x0, x1: LAND.HOFSPERRE.x1, z0: LAND.HOFSPERRE.z0 + LAND.DZ, z1: LAND.HOFSPERRE.z1 + LAND.DZ };
  function raus() {
    if (S.x > HR.x0 && S.x < HR.x1 && S.z > HR.z0 && S.z < HR.z1) return null;
    // die Kamera geht mit hinaus: Ort und Blick in Land-Metern
    var kp = VERBUND.ort(kamera.position.clone(), 'land'), kb = VERBUND.ort(blickJetzt.clone(), 'land');
    return { x: S.x, z: S.z - LAND.DZ, kurs: S.kurs, w: kam.w, ritt: !!S.reitet, gang: gangWahl, tempo: S.reitet ? S.reitet.tempo : S.tempo, rad: !!S.rad, kp: [kp.x, kp.y, kp.z], kb: [kb.x, kb.y, kb.z] };
  }
  // wer nicht hinaus darf, wird ein Stück zurück auf den Hof geschoben
  function zurueckSchieben() {
    S.x = Math.max(HR.x0 + 2.5, Math.min(HR.x1 - 2.5, S.x)); S.z = Math.max(HR.z0 + 2.5, Math.min(HR.z1 - 2.5, S.z));
    if (S.reitet) { S.reitet.x = S.x; S.reitet.z = S.z; S.reitet.tempo = 0; }
  }

  // ein geführtes Pferd geht um die Hindernisse herum
  function stossHindernis(o, r) {
    for (var i = 0; i < hindKreise.length; i++) {
      var k = hindKreise[i], ex = o.x - k[0], ez = o.z - k[1], e = Math.hypot(ex, ez);
      if (e < k[2] + r && e > 0.001) { o.x = k[0] + ex / e * (k[2] + r); o.z = k[1] + ez / e * (k[2] + r); }
    }
  }

  // ---------- Reiten auf dem Hof: Schritt, Trab und Galopp, überall (seit 05.12.2026). Auf der Koppel ohne Sattel ----------
  // Dieselben Tempi gelten draußen im Land (LAND.GANG_TEMPO, js/ausritt.js liest sie auch): Am Hofrand ändert sich nichts.
  // Der Schritt ist mit Absicht flotter als echt: Er muss schneller sein als das Führen am Strick (3,0 m/s).
  var reitMeldung = 0;
  var GANG_TEMPO = LAND.GANG_TEMPO, GANG_NAME = ['', 'Schritt', 'Trab', 'Galopp'];
  var gangWahl = 1, nassZeit = 0, imBach = false, koppelLob = 0;
  // Wer galoppiert gerade über die Koppel? (für den Herdentrieb, auch das Fohlen fragt danach)
  function herde() { var P = S && S.reitet; return P && P.tempo > 4.2 && aufKoppel(P.x, P.z) ? P : null; }
  // Junge Pferde aus dem neuen Stallflügel gehen die ersten Tage nur Schritt und Trab (js/stallbau.js)
  function gangMax() { return S && S.reitet ? STALLBAU.hoechsterGang(S.reitet.def.id) : 3; }
  function schneller(v) {
    if (v > 0 && gangWahl >= gangMax()) { KERN.meldung(STALLBAU.jungText(S.reitet.def.id), 'knapp'); return; }
    gangWahl = Math.max(1, Math.min(gangMax(), gangWahl + v));
    KERN.ton(v > 0 ? 700 + gangWahl * 60 : 520, 0.08, 'triangle', 0.12);
    KERN.meldung(GANG_NAME[gangWahl] + (gangWahl === 3 ? '! Juhu!' : ''), gangWahl === 3 ? 'perfekt' : 'gut');
  }
  // neben einem Pferd kann man immer aufsteigen: das geführte oder eins, das draußen steht (Weide)
  function aufsteigPferd() {
    if (modus !== 'frei' || S.reitet) return null;
    if (S.fuehrt) return S.fuehrt;
    var best = null, bd = 2.6;
    pferde.forEach(function (P) { if (P.ort !== 'weide' && P.ort !== 'baum' && !PAPA.erreichbar(P)) return; var e = Math.hypot(P.x - S.x, P.z - S.z); if (e < bd) { bd = e; best = P; } });
    return best;
  }
  function imStall() { return (S.x > STALL.x0 - 1 && S.x < STALL.x1 + 1 && S.z > STALL.z0 - 1 && S.z < STALL.z1 + 1) || HOFTAG.imHaus(S.x, S.z) || !!HAEUSER.imHaus(S.x, S.z) || STALLBAU.imFluegel(S.x, S.z); }
  function darfAufsteigen() { var P = aufsteigPferd(); return !!P && !HOFLEBEN.fuehrtFohlen() && !ZUCHT.schont(P); }
  function steigeAuf(still) {
    var P = aufsteigPferd();
    if (!P) return;
    if (imStall()) { KERN.meldung('Im Stall wird nicht aufgestiegen. Führe ' + P.def.name + ' erst nach draußen.', 'knapp'); return; }
    if (!S.fuehrt) nimm(P);
    if (HOFLEBEN.krank(P)) { KERN.meldung(P.def.name + ' ist krank und kann nicht geritten werden.', 'knapp'); return; }
    if (ZUCHT.schont(P)) { KERN.meldung(ZUCHT.schonText(P), 'knapp'); return; }
    var koppel = aufKoppel(P.x, P.z);
    S.fuehrt = null; S.reitet = P; P.ort = 'geritten'; P.tempo = 0;
    // auf der Koppel ohne Sattel, nur mit Halfter und Zügeln
    P.ohneSattel = koppel;
    P.tier.setzeSattel(!koppel, P.st.ausruestung.decke); P.tier.setzeZaum(true, true);
    var f = S.figur;
    szene.remove(f.wurzel); P.tier.koerper.add(f.wurzel);
    f.wurzel.position.set(0, koppel ? REIT_SITZ.ohneSattel : REIT_SITZ.y, REIT_SITZ.z); f.wurzel.rotation.set(0, 0, 0);
    f.gehe(0, 0); f.setzeHoehe(0, true); f.setzePose('reiten', true); f.setzeHelm(true);
    S.x = P.x; S.z = P.z; S.kurs = P.kurs;
    if (!still) { KERN.ton(660, 0.1, 'triangle', 0.14); KERN.meldung('Hü! ' + GANG_NAME[gangWahl] + '. Rechts unten wählst du Schritt, Trab oder Galopp.', 'gut'); }
  }
  function steigeAb(still) {
    var P = S.reitet;
    if (!P) return;
    S.reitet = null; P.ort = 'hand'; P.tempo = 0; S.fuehrt = P; P.hoch = 0; P.nick = 0; P.sprung = null;
    P.tier.setzeZaum(true, false);
    if (P.ohneSattel) { P.ohneSattel = false; P.tier.setzeSattel(true, P.st.ausruestung.decke); }
    var f = S.figur;
    P.tier.koerper.remove(f.wurzel); szene.add(f.wurzel);
    f.setzeHoehe(0.8, true); f.setzePose('steh', true); f.setzeOutfit(KERN.spieler().outfit);
    S.x = P.x + Math.cos(P.kurs) * 1.25; S.z = P.z - Math.sin(P.kurs) * 1.25; S.kurs = P.kurs; S.tempo = 0;
    stoss(S, 0.35);
    if (!still) KERN.ton(520, 0.1, 'triangle', 0.14);
  }
  function reiteAufHof(dt, ex, ez, st) {
    var P = S.reitet, alt = { x: P.x, z: P.z }, koppel = aufKoppel(P.x, P.z);
    // die gewählte Gangart bestimmt das Tempo, überall
    if (gangWahl > gangMax()) gangWahl = gangMax();
    var soll = st * GANG_TEMPO[gangWahl];
    var nass = koppel && zumBach(P.x, P.z) < 1.3;
    if (nass) soll = Math.min(soll, 4.6);                          // im Bach geht es etwas langsamer
    P.tempo += (soll - P.tempo) * Math.min(1, dt * (soll > P.tempo ? 1.3 : 2.6));
    if (st > 0.05) {
      var ziel = Math.atan2(ex, ez), diff = Math.atan2(Math.sin(ziel - P.kurs), Math.cos(ziel - P.kurs));
      P.kurs += Math.max(-1, Math.min(1, diff * 2)) * 2.0 * dt;
    }
    P.x += Math.sin(P.kurs) * P.tempo * dt; P.z += Math.cos(P.kurs) * P.tempo * dt;
    P.reitWeg = (P.reitWeg || 0) + P.tempo * dt;
    reitMeldung -= dt;
    // Wasser spritzt im Bach
    if (nass && P.tempo > 0.5) {
      if (!imBach) { imBach = true; if (!SOUND.spiel('platsch', 0.5)) KERN.huf(0.2, 2400); }
      nassZeit += dt; if (nassZeit > 0.28) { nassZeit = 0; KERN.huf(0.1, 2600 + Math.random() * 900); }
    } else if (!nass) imBach = false;
    // Baumstämme: schnell genug = das Pferd springt, sonst muss man außen herum
    if (P.sprung) {
      P.sprung.t += dt;
      var sq = Math.min(1, P.sprung.t / P.sprung.dauer);
      P.hoch = Math.sin(sq * Math.PI) * 0.95; P.nick = -Math.cos(sq * Math.PI) * 0.22; P.sprungQ = sq;
      if (sq >= 1) {
        P.sprung = null; P.hoch = 0; P.nick = 0; P.sprungQ = -1;
        if (!SOUND.spiel('landung', 0.5)) KERN.huf(0.3, 150);
        P.st.fit = Math.min(1, (P.st.fit || 0) + 0.01);
        koppelLob++; KERN.meldung(koppelLob % 4 === 1 ? 'Toll gesprungen!' : 'Hopp!', 'perfekt');
      }
    } else if (koppel) {
      for (var j = 0; j < staemme.length; j++) {
        var B = staemme[j], rx = B.x - P.x, rz = B.z - P.z, laengs = rx * B.tx + rz * B.tz, quer = rx * -B.tz + rz * B.tx;
        var zu = Math.sin(P.kurs) * -B.tz + Math.cos(P.kurs) * B.tx;          // wie gerade reitet das Pferd auf den Stamm zu?
        if (Math.abs(laengs) < B.lang && Math.abs(quer) < 2.4 && Math.abs(quer) > 0.6 && zu * quer > 0.45 * Math.abs(quer) && P.tempo > 4.2) { P.sprung = { t: 0, dauer: 4.4 / Math.max(3.5, P.tempo) }; KERN.ton(880, 0.08, 'triangle', 0.1); break; }
      }
      if (!P.sprung) { var vorher = P.x + P.z; stossStamm(P, 0.75); if (vorher !== P.x + P.z && P.tempo > 2) P.tempo *= 0.5; }
    }
    if (koppel && P.tempo > 4) { P.st.fit = Math.min(1, (P.st.fit || 0) + dt * 0.003); P.st.hunger = Math.min(1, P.st.hunger + dt * 0.0012); }
    if ((P.x > STALL.x0 - 1.1 && P.x < STALL.x1 + 1.1 && P.z > STALL.z0 - 1 && P.z < STALL.z1 + 1) || HOFTAG.imHaus(P.x, P.z) || HAEUSER.imHaus(P.x, P.z)) {
      P.x = alt.x; P.z = alt.z; P.tempo = 0;
      if (reitMeldung <= 0) { reitMeldung = 4; KERN.meldung('Im Stall wird nicht geritten. Steig vorher ab.', 'knapp'); }
    }
    stoss(P, 0.8);
    // steht etwas im Weg (Zaun, Stein, Stange), wird das Pferd langsamer statt auf der Stelle zu galoppieren
    var soWeit = Math.hypot(P.x - alt.x, P.z - alt.z);
    if (P.tempo > 1 && soWeit < P.tempo * dt * 0.45) { P.tempo = Math.max(0.6, P.tempo - dt * 14); P.reitWeg = soWeit; }
    S.x = P.x; S.z = P.z; S.kurs = P.kurs; S.tempo = P.tempo;
    S.figur.bewege(dt);
    S.strick.visible = false;
  }
  // Was Bello beim Gassigehen vom Hof wissen muss (js/gassi.js)
  var gassiWelt = { id: 'hof', dz: LAND.DZ, y: function () { return 0; }, art: function (x, z) { return hufBoden(x, z); }, grenze: function (o) { stoss(o, o.radius); },
    ich: function () { return { x: S.x, z: S.z, kurs: S.kurs, tempo: modus === 'frei' ? S.tempo : 0, figur: S.figur, drin: modus !== 'frei' || HOFTAG.imHaus(S.x, S.z) || HAEUSER.imHaus(S.x, S.z) }; },
    halte: function (x, z) { S.x = x; S.z = z; }, karte: function (h, k) { WELTEN.hof.fuerZeit.karte(h, k, true); }, zu: function () { WELTEN.hof.fuerZeit.frei(); }, get szene() { return szene; } };
  // durch das Tor im Sueden hinaus ins Gruene: dort geht es im Ausritt weiter
  function gehInsGruene(durch) {
    var P = S.reitet || S.fuehrt, ritt = !!S.reitet;
    // wer nicht hinaus darf, bleibt am Rand des Hofs stehen
    if (HOFLEBEN.fuehrtFohlen()) { zurueckSchieben(); KERN.meldung('Das Fohlen bleibt auf dem Hof. Bring es erst in seine Box oder auf die Weide.', 'knapp'); return; }
    // Nachtwanderung (js/nachtwanderung.js): Hat man Lotte zugesagt, geht es zu Fuß durchs Tor in die Nacht hinaus.
    if (NACHT.bereit()) {
      GASSI.ende();
      if (S.rad) abRad(true);
      if (S.reitet || S.fuehrt) { zurueckSchieben(); KERN.meldung('🏮 Zur Nachtwanderung gehen alle zu Fuß. Bring dein Pferd erst in die Box.', 'knapp'); return; }
      HOFTAG.loslassen(); STURM.loslassen(); trage(null);
      NACHT.brichAuf();
      WELTEN.ausritt.start({ nacht: true, ohnePferd: true, vomHof: true, hof: true, zurueck: function () { NACHT.zurueck(); if (szene.userData.licht) szene.userData.licht.wetterBereit = false; API.start({ zurueckVon: 'ausritt' }); } });      // auf dem Hof ist es jetzt sofort Nacht
      return;
    }
    if (HOFTAG.nacht()) { zurueckSchieben(); KERN.meldung('🌙 Nachts bleibt das Tor zu.', 'knapp'); return; }
    if (WETTER.gewitter() && !AUSREISSER.jagd()) { zurueckSchieben(); KERN.meldung('⛈️ Bei Gewitter bleibt das Tor zu. Ab in den Stall!', 'knapp'); return; }
    HOFTAG.loslassen(); STURM.loslassen(); trage(null);
    if (P && HOFLEBEN.krank(P)) { zurueckSchieben(); KERN.meldung(P.def.name + ' ist krank und bleibt besser auf dem Hof.', 'knapp'); return; }
    if (P && ZUCHT.schont(P)) { zurueckSchieben(); KERN.meldung(P.def.name + ' bleibt auf dem Hof, sie wird geschont.', 'knapp'); return; }
    if (ritt) steigeAb(true);
    var DF = draussenFest(), fest = null;
    if (DF && !P && !S.rad) { P = DF; fest = DF.fest; P.ort = 'hand'; P.hoch = 0; P.fest = null; S.fuehrt = P; }          // draußen wartet das angebundene Pferd: Man geht zu ihm hinaus
    else if (DF && P) { inBox(DF); DF.fest = null; zeigeZustand(DF, true); KERN.meldung('🪢 Mia hat ' + DF.def.name + ' vom Baum geholt und in die Box gebracht.', 'gut'); }
    if (P) losreiten('ausritt', 'ausritt', { extra: { vomHof: true, reitet: ritt, zuFuss: !ritt, durch: durch, fest: fest } });
    else WELTEN.ausritt.start({ ohnePferd: true, vomHof: true, hof: true, durch: durch, zurueck: function (erg) { HOFTAG.vergeht(erg && erg.durch && typeof erg.durch === 'object' ? Math.min(0.5, (erg.dauer || 0) / UHR.sekProStunde) : 0.5); API.start({ zurueckVon: 'ausritt', durch: erg && erg.durch }); } });
  }
  // ---------- Fahrrad (js/fahrrad.js): aufsteigen, fahren, absteigen. Draußen im Land geht es in js/ausritt.js genauso weiter ----------
  function radNah() { var o = RAD.ort(); return !RAD.faehrt() && RAD.aufHof() && Math.hypot(S.x - o.x, S.z - (o.z + LAND.DZ)) < RAD.NAH; }
  function radFrei() { return modus === 'frei' && !S.reitet && !S.fuehrt && !S.traegt && !HOFLEBEN.fuehrtFohlen() && !HOFTAG.schiebt() && !STURM.pose() && !HOFTAG.pose(); }
  function aufsRad(still) {
    var o = RAD.ort();
    S.rad = true; RAD.setzeFaehrt(true);
    if (!still) { S.x = o.x; S.z = o.z + LAND.DZ; S.kurs = o.kurs; S.tempo = 0; KERN.ton(700, 0.08, 'triangle', 0.12); RAD.klingeln(); KERN.meldung('🚲 Los geht’s! Der Finger zeigt, wohin du fährst.', 'gut'); }
    S.figur.setzeHelm(true); S.figur.wurzel.rotation.order = 'YXZ';
  }
  function abRad(still) {
    if (!S.rad) return;
    S.rad = false; RAD.setzeFaehrt(false); RAD.setze(S.x, S.z - LAND.DZ, S.kurs);
    var f = S.figur;
    f.setzePose('steh', true); f.setzeHoehe(0.8, true); f.setzeHelm(false); f.wurzel.rotation.z = 0;
    S.x += Math.cos(S.kurs) * 0.75; S.z -= Math.sin(S.kurs) * 0.75; S.tempo = 0; stoss(S, 0.35);
    if (!still) KERN.ton(520, 0.1, 'triangle', 0.14);
  }
  function fahreRad(dt, ex, ez, st) {
    var alt = { x: S.x, z: S.z }, B = S.radBild;
    var lenk = RAD.fahre(S, dt, ex, ez, st, RAD.TEMPO.hof);
    if ((S.x > STALL.x0 - 0.8 && S.x < STALL.x1 + 0.8 && S.z > STALL.z0 - 0.8 && S.z < STALL.z1 + 0.8) || HOFTAG.imHaus(S.x, S.z) || HAEUSER.imHaus(S.x, S.z)) {
      S.x = alt.x; S.z = alt.z; S.tempo = 0;
      reitMeldung -= dt; if (reitMeldung <= 0) { reitMeldung = 4; KERN.meldung('🚲 Drinnen wird nicht Fahrrad gefahren. Steig vorher ab.', 'knapp'); }
    }
    stoss(S, 0.45); stossStamm(S, 0.45);
    // steht etwas im Weg, wird das Fahrrad langsamer
    if (S.tempo > 1 && Math.hypot(S.x - alt.x, S.z - alt.z) < S.tempo * dt * 0.45) S.tempo = Math.max(0.6, S.tempo - dt * 16);
    RAD.setze(S.x, S.z - LAND.DZ, S.kurs);
    RAD.stelle(B, S.x, 0, S.z, S.kurs, { dt: dt, tempo: S.tempo, lenk: lenk });
    var f = S.figur;
    f.gehe(0, 0); f.setzePose(RAD.pose(B), true); f.bewege(dt);
    f.wurzel.position.set(S.x - Math.sin(S.kurs) * 0.2, 0, S.z - Math.cos(S.kurs) * 0.2);
    f.wurzel.rotation.y = S.kurs; f.wurzel.rotation.z = B.neig;
    S.strick.visible = false;
  }
  // das abgestellte Fahrrad: Es steht hier im Bild, solange es auf dem Hof steht (draußen zeigt es js/ausritt.js)
  function zeigeRad(dt) {
    if (!S || !S.radBild) return;
    var o = RAD.ort(), hier = !RAD.faehrt() && RAD.aufHof();
    S.radBild.g.visible = !!S.rad || hier;
    if (hier) RAD.stelle(S.radBild, o.x, 0, o.z + LAND.DZ, o.kurs, { dt: dt, geparkt: true });
  }
  function bewegeSpielerin(dt) {
    var t = KERN.taste, w = KERN.wisch;
    var sx = (t.rechts ? 1 : 0) - (t.links ? 1 : 0) - w.lenk, sz = (t.langsamer ? 1 : 0) - (t.schneller ? 1 : 0) - w.hoch;
    // "oben" auf dem Bildschirm ist immer von der Kamera weg, egal wie sie gedreht ist
    var kc = Math.cos(kam.w), ks = Math.sin(kam.w);
    var ex = sx * kc + sz * ks, ez = -sx * ks + sz * kc;
    var st = Math.min(1, Math.hypot(ex, ez));
    if (modus !== 'frei') st = 0;
    if (S.reitet || S.rad) VORRAT.zeigeKorb(S.figur, false);
    if (S.reitet) { reiteAufHof(dt, st > 0.05 ? ex / st : 0, st > 0.05 ? ez / st : 0, st); if (modus === 'frei' && raus()) gehInsGruene(raus()); return; }
    if (S.rad) { fahreRad(dt, st > 0.05 ? ex / st : 0, st > 0.05 ? ez / st : 0, st); if (modus === 'frei' && raus()) gehInsGruene(raus()); return; }
    var tempo = st * (S.fuehrt || HOFLEBEN.fuehrtFohlen() ? 3.0 : HOFTAG.schiebt() ? 3.1 : 4.2);
    S.tempo += (tempo - S.tempo) * Math.min(1, dt * 10);
    if (st > 0.05) {
      var ziel = Math.atan2(ex, ez), diff = Math.atan2(Math.sin(ziel - S.kurs), Math.cos(ziel - S.kurs));
      S.kurs += diff * Math.min(1, dt * 12);
      S.x += ex / Math.max(st, 0.001) * S.tempo * dt * Math.min(1, st * 1.2);
      S.z += ez / Math.max(st, 0.001) * S.tempo * dt * Math.min(1, st * 1.2);
      // Pferde in den Boxen stehen im Weg (oben auf dem Heuboden gelten andere Wände)
      if (HEUHOTEL.oben()) HEUHOTEL.grenze(S);
      else for (var i = 0; i < pferde.length; i++) {
        var P = pferde[i];
        if (P.ort !== 'box') continue;
        var dx = S.x - P.x, dz = S.z - P.z, vorn = dx, seit = dz;      // Pferd steht laengs zur x-Achse
        if (Math.abs(vorn) < 1.5 && Math.abs(seit) < 0.75) { S.z = P.z + (seit >= 0 ? 0.75 : -0.75); }
      }
      if (!HEUHOTEL.oben()) { stoss(S, 0.35); stossStamm(S, 0.35); }
      S.phase += S.tempo * dt * 4.2;
    }
    var f = S.figur;
    f.gehe(S.phase, Math.min(1, S.tempo / 3.5));
    if (modus === 'frei') f.setzePose(STURM.pose() || INSELGAESTE.pose() || HOFTAG.pose() || HEUHOTEL.pose() || GASSI.pose() || (S.traegt ? 'tragen' : S.fuehrt || HOFLEBEN.fuehrtFohlen() ? 'fuehren' : 'steh'));
    f.bewege(dt);
    f.wurzel.position.set(S.x, HEUHOTEL.hoehe(), S.z);
    f.wurzel.rotation.y = S.kurs;
    VORRAT.zeigeKorb(f, modus === 'frei' && !S.traegt && !S.fuehrt && !HOFTAG.schiebt() && !HOFTAG.hatGabel());       // der Korb hängt am linken Arm, solange etwas darin ist
    if (modus === 'frei' && raus()) { gehInsGruene(raus()); return; }
    // Strick zum gefuehrten Pferd
    if (S.fuehrt && S.fuehrt.ort === 'hand') {
      var P2 = S.fuehrt, pos = S.strick.geometry.attributes.position;
      var kopf = P2.tier.knochen.jaw001 || P2.tier.knochen.skull;
      kopf.getWorldPosition(hv);
      pos.setXYZ(0, S.x + Math.sin(S.kurs + 0.9) * -0.25, 0.95, S.z + Math.cos(S.kurs + 0.9) * -0.25);
      pos.setXYZ(1, hv.x, hv.y - 0.05, hv.z);
      pos.needsUpdate = true;
      S.strick.visible = true;
    } else S.strick.visible = false;
  }
  var hv = new THREE.Vector3();

  function trage(was) {
    S.traegt = was;
    while (S.last.children.length) S.last.remove(S.last.children[0]);
    if (was === 'hafer') { BAU.walze(0.17, 0.13, 0.28, 0x2f6fb5, S.last, 0, 0, 0); BAU.walze(0.155, 0.155, 0.02, 0xd9b96a, S.last, 0, 0.135, 0); }
    else if (was === 'heu') BAU.kasten(0.55, 0.32, 0.38, 0xd3bb55, S.last, 0, 0, 0);
    else if (was === 'moehre') { var m = BAU.netz(new THREE.ConeGeometry(0.05, 0.3, 6), 0xf08a24, S.last, 0, 0.05, 0.05); m.rotation.x = Math.PI / 2; }
  }

  // ---------- Was kann man hier gerade tun? ----------
  function inBoxVon(x, z) {
    for (var i = 0; i < boxen.length; i++) {
      var b = boxen[i];
      if (b.zu) continue;
      if (Math.abs(x - b.xc) < 2 && (z - b.zVorn) * b.v > 0.1 && (z - b.zHinten) * b.v < 0) return b;
    }
    return null;
  }
  function findeAktion() {
    var beste = null, bd = 1e9;
    function vor(x, z, r, text, tun, hinweis, vorrang) {                       // vorrang: so viele Meter zählt es näher, als es ist
      var d = Math.hypot(S.x - x, S.z - z), w = d - (vorrang || 0);
      if (d < r && w < bd) { bd = w; beste = { x: x, z: z, text: text, tun: tun, hinweis: hinweis }; }
    }
    HEUHOTEL.aktionen(vor); if (HEUHOTEL.oben()) { FERIEN.aktionen(vor, S); return beste; }      // auf dem Heuboden gibt es nur, was es dort oben gibt
    var b = inBoxVon(S.x, S.z), F = ORT.futter, P = S.fuehrt;
    function tor(o, r, text, tun) {
      if (P || S.reitet) vor(o[0], o[1], r, text, tun);
      else vor(o[0], o[1], r, null, null, 'Hol zuerst ein Pferd aus dem Stall und führe es hierher.');
    }
    if (S.reitet) {                    // im Sattel: nur die Plaetze und der Putzplatz
      tor(ORT.training.tor, 3, '🏇 Auf den Trainingsplatz', function () { waehlePlatz('training'); });
      tor(ORT.turnier.tor, 3, '🏆 Auf den Turnierplatz', function () { waehlePlatz('turnier'); });
      tor(ORT.rennbahn.tor, 3.5, '🏁 Zur Galopprennbahn', function () { waehlePlatz('rennbahn'); });
      tor(ORT.gelaende.tor, 3.5, '🌲 Ins Gelände reiten', function () { waehlePlatz('gelaende'); });
      tor(ORT.longe.tor, 3, '⭕ In den Longierzirkel', function () { waehlePlatz('longe'); });
      vor(ORT.putzplatz.mitte[0], ORT.putzplatz.mitte[1], 3.4, '🚿 ' + S.reitet.def.name + ' am Putzplatz putzen', function () { putzeDraussen(S.reitet); });
      return beste;
    }
    if (P) vor(ORT.putzplatz.mitte[0], ORT.putzplatz.mitte[1], 3.4, '🚿 ' + P.def.name + ' am Putzplatz putzen', function () { putzeDraussen(P); });
    else vor(ORT.putzplatz.mitte[0], ORT.putzplatz.mitte[1], 2.6, null, null, 'Am Putzplatz kannst du ein Pferd draußen abspritzen und putzen, zum Beispiel nach dem Ausritt. Führe ein Pferd hierher.');
    if (Math.abs(S.x) < 5 && S.z > 42) vor(S.x, S.z, 9, null, null, P ? 'Durch dieses Tor geht es ins Grüne. Draußen darfst du traben und galoppieren. Steig ruhig schon auf!' : 'Durch dieses Tor geht es ins Grüne. Mit einem Pferd macht es am meisten Spaß.');
    if (b) {
      var B = b.pferd;
      if (P && P.box === b) vor(S.x, S.z, 9, '🏠 ' + P.def.name + ' in die Box stellen', function () { stelleAb(P, 'box'); });
      else if (B && B.ort === 'box') {
        if (S.traegt === 'hafer') vor(b.trog[0], b.trog[1], 9, '🌾 Hafer in den Trog füllen', function () { fuettere(B, 'hafer'); });
        else if (S.traegt === 'heu') vor(b.raufe[0], b.raufe[1], 9, 'Heu in die Raufe legen', function () { fuettere(B, 'heu'); });
        else if (S.traegt === 'moehre') vor(B.x, B.z, 9, '🥕 ' + B.def.name + ' eine Möhre geben', function () { fuettere(B, 'moehre'); });
        else if (!P && !HOFTAG.schiebt() && !HOFTAG.hatGabel()) vor(B.x, B.z, 9, '🧽 ' + B.def.name + ' pflegen', function () { PFLEGE.start(API, B); });
      }
    } else if (P && Math.abs(S.z) < STALL.gang && S.x > STALL.x0 && S.x < 0) {
      if (P.gast) vor(S.x, S.z, 9, null, null, P.def.name + ' ist zu Besuch und hat hier keine Box. Er wohnt auf der Papa-Koppel westlich vom Stall.');
      else vor(P.box.xc, P.box.zVorn, 2.2, null, null, P.def.name + ' wohnt in dieser Box. Geh hinein, um ' + P.def.name + ' abzustellen.');
    }
    // Vorratsraum
    if (S.z < -STALL.gang && S.z > STALL.z0 && S.x > 0 && S.x < STALL.x1 && !HOFTAG.schiebt() && !HOFTAG.hatGabel()) {
      if (S.traegt) vor(S.x, S.z, 9, 'Zurücklegen', function () { trage(null); });
      else {
        vor(F.hafer[0], F.hafer[1] + 1, 1.6, '🌾 Eimer Hafer holen', function () { trage('hafer'); KERN.ton(500, 0.08, 'triangle', 0.12); });
        vor(F.heu[0], F.heu[1] + 1, 1.6, 'Heu holen', function () { trage('heu'); KERN.ton(420, 0.08, 'triangle', 0.12); });
        vor(F.moehre[0], F.moehre[1] + 1, 1.6, '🥕 Möhre holen', function () { trage('moehre'); KERN.ton(600, 0.08, 'triangle', 0.12); });
      }
    }
    vor(ORT.laden[0], ORT.laden[1] - 1.2, 2.6, '🛍️ Reitladen', zeigeLaden);
    // Plaetze: nur mit Pferd
    tor(ORT.training.tor, 3, '🏇 Auf den Trainingsplatz', function () { waehlePlatz('training'); });
    tor(ORT.turnier.tor, 3, '🏆 Auf den Turnierplatz', function () { waehlePlatz('turnier'); });
    tor(ORT.rennbahn.tor, 3.5, '🏁 Zur Galopprennbahn', function () { waehlePlatz('rennbahn'); });
    tor(ORT.gelaende.tor, 3.5, '🌲 Ins Gelände reiten', function () { waehlePlatz('gelaende'); });
    var frei;
    frei = pferde.filter(function (p) { return p.ort === 'longe'; })[0];
    if (frei && !P) vor(ORT.longe.tor[0], ORT.longe.tor[1], 3, frei.def.name + ' abholen', function () { nimm(frei); });
    else tor(ORT.longe.tor, 3, '⭕ In den Longierzirkel', function () { waehlePlatz('longe'); });
    frei = pferde.filter(function (p) { return p.ort === 'maschine'; })[0];
    if (frei && !P) vor(ORT.maschine.tor[0], ORT.maschine.tor[1], 3, frei.def.name + ' aus der Schrittmaschine holen', function () { nimm(frei); });
    else if (frei) vor(ORT.maschine.tor[0], ORT.maschine.tor[1], 3, null, null, 'Die Schrittmaschine ist gerade besetzt.');
    else if (P && ZUCHT.schont(P)) vor(ORT.maschine.tor[0], ORT.maschine.tor[1], 3, null, null, P.def.name + ' wird geschont und geht heute nicht in die Schrittmaschine.');
    else tor(ORT.maschine.tor, 3, 'In die Schrittmaschine stellen', function () { stelleAb(P, 'maschine'); });
    var aufWeide = pferde.filter(function (p) { return p.ort === 'weide'; });
    if (P && P.gast) PAPA.weideTor(vor, ORT.weide.tor);
    else if (P) vor(ORT.weide.tor[0], ORT.weide.tor[1], 3, '🌿 ' + P.def.name + ' auf die Weide lassen', function () { stelleAb(P, 'weide'); });
    else if (aufWeide.length) {
      var naechstes = aufWeide.sort(function (a, c) { return Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(c.x - S.x, c.z - S.z); })[0];
      vor(naechstes.x, naechstes.z, 2.6, naechstes.def.name + ' von der Weide holen', function () { nimm(naechstes); });
      vor(ORT.weide.tor[0], ORT.weide.tor[1], 3, null, null, 'Geh auf die Koppel zu einem Pferd. Dort kannst du es mitnehmen oder gleich ohne Sattel aufsteigen und galoppieren.');
    } else vor(ORT.weide.tor[0], ORT.weide.tor[1], 3, null, null, 'Hier wohnt das Fohlen. Führe ein Pferd auf die Koppel: Dort darfst du ohne Sattel aufsteigen und galoppieren.');
    if (!P) pferde.forEach(function (Q) { if (Q.ort === 'baum') vor(Q.x, Q.z, 2.6, '🪢 ' + Q.def.name + ' losbinden', function () { nimm(Q); }); });
    HOFLEBEN.aktionen(vor, S, P);
    HOFTAG.aktionen(vor, S, P, function () { return beste; });
    HAEUSER.aktionen(vor, S, P);                       // Abendbrot (js/haeuser.js)
    MALBILD.aktionen(vor, S, P);                       // Neles Pferdebild (js/malbild.js)
    FERIEN.aktionen(vor, S, P);                        // Zimmer zeigen, Gute-Nacht-Geschichte
    REITSCHULE.aktionen(vor, S, P);                    // Reitstunde rufen, beim Halftern helfen, beginnen
    FAHRT.aktionen(vor, S, P, function () { losreiten('fahrt', 'fahrt', {}); }, function () {
      HOFTAG.loslassen(); trage(null); KERN.schliesseKarte(); modus = 'frei';
      WELTEN.fahrt.start({ hof: true, pferde: auswahl().map(pferdDaten), zurueck: function (erg) {
        var d = erg && erg.durch; HOFTAG.vergeht(d && typeof d === 'object' ? Math.min(0.5, (erg.dauer || 0) / UHR.sekProStunde) : erg ? 0.5 : 0);
        API.start({ zurueckVon: d ? 'ausritt' : 'fahrt', durch: d });
      } });
    });     // mit dem Anhänger zum Gestüt
    ZUCHT.aktionen(vor, S, P);                         // Stallkalender, Abfohlbox, Geburt, Hoffest
    INSELGAESTE.aktionen(vor, S, P);                   // Pflegefohlen vom Meer
    PAPA.aktionen(vor, S, P);                          // Papa-Koppel: Tor, Familienfoto
    AUFZUCHT.aktionen(vor, S, P);                      // Übungen mit dem jungen Pferd
    STALLBAU.aktionen(vor, S, P);                      // Baustelle, Einzug, Abholung, Briefkasten (js/stallbau.js)
    var EA = !P ? EREIGNISSE.aktion() : null;          // eine Geschichte hat hier etwas zu tun
    if (EA) vor(EA.x, EA.z, EA.r, EA.text, EA.tun);
    var DA = !P ? DIEBSTAHL.aktion() : null;           // im Krimi gibt es hier etwas anzusehen
    if (DA) vor(DA.x, DA.z, DA.r, DA.text, DA.tun);
    STURM.aktionenHof(vor);
    return beste;
  }

  // ---------- an einen Baum binden (js/anbinden.js) ----------
  // fertig = das Pferd steht schon dort (man kommt zu Fuß von draußen herein): { baum, x, z, kurs, y } in Land-Metern
  function bindeAn(P, T, fertig) {
    if (S.fuehrt === P) S.fuehrt = null;
    if (!P.seil) P.seil = ANBINDEN.strick(szene);
    var B = { x: T.x, z: T.z + LAND.DZ, r: T.r };              // derselbe Baum in Hof-Metern
    P.ort = 'baum'; P.tempo = 0; P.nick = 0; P.hoch = 0; P.tier.setzeZaum(true, false);
    P.baum = ANBINDEN.platz(B, P.x, P.z);
    if (fertig) { P.x = P.baum.x = fertig.x; P.z = P.baum.z = fertig.z + LAND.DZ; P.kurs = P.baum.kurs = fertig.kurs; P.baum.da = true; P.hoch = fertig.y - VERBUND.HOCH; P.tier.wurzel.visible = true; P.fest = fertig; }
    else {
      P.fest = null;
      KERN.ton(330, 0.07, 'triangle', 0.14); KERN.ton(440, 0.09, 'triangle', 0.14, 0.14);
      KERN.meldung('🪢 ' + P.def.name + ' ist angebunden und bleibt hier.', 'gut');
    }
  }
  function amBaum() { return S.fuehrt && !imStall() && !aufKoppel(S.x, S.z) ? ANBINDEN.naechster(S.x, S.z - LAND.DZ) : null; }
  // Steht ein Pferd draußen im Land angebunden?
  function draussenFest() { return pferde.filter(function (P) { return P.ort === 'baum' && P.fest; })[0] || null; }

  // ---------- Pferd nehmen und abstellen ----------
  function nimm(P) {
    if (S.fuehrt) return;
    if (HOFLEBEN.fuehrtFohlen()) { KERN.meldung('Du hast schon das Fohlen am Strick. Bring es erst weg.', 'knapp'); return; }
    HOFTAG.loslassen();
    STURM.loslassen();
    P.ort = 'hand'; P.tempo = 0; P.hoch = 0; P.fest = null;
    P.tier.setzeZaum(true, false);
    P.tier.setzeKopfTief(0); P.blick = 0;
    S.fuehrt = P;
    trage(null);
    if (!P.gast) STAND.daten.gewaehlt = P.def.id;
    STAND.speichere();
    KERN.ton(660, 0.1, 'triangle', 0.15);
  }
  function stelleAb(P, wohin) {
    S.fuehrt = null;
    if (wohin === 'box') { inBox(P); S.x = P.box.xc; S.z = P.box.zVorn + P.box.v * 0.7; KERN.meldung(P.def.name + ' ist zu Hause', 'gut'); }
    else {
      P.ort = wohin; P.tier.setzeZaum(false);
      if (wohin === 'maschine') { var andere = pferde.filter(function (Q) { return Q.ort === 'kind' && Q.kindArt === 'maschine'; })[0]; P.winkel = andere ? andere.winkel + Math.PI : Math.PI; KERN.meldung('Schritt für Schritt …', 'gut'); }
      HOFTAG.zaehle(wohin, 1);
      if (wohin === 'weide') { P.x = ORT.weide.tor[0] - 3; P.z = ORT.weide.tor[1]; P.ziel = null; P.warte = 0; KERN.meldung(P.def.name + ' freut sich!', 'perfekt'); SOUND.spiel('wiehern', 0.6, 1, 0.3); }
    }
    STAND.speichere();
    KERN.ton(520, 0.1, 'triangle', 0.15);
  }
  function fuettere(P, was) {
    var st = P.st;
    STAND.merke('gefuettert', 1);
    HOFTAG.zaehle(was === 'moehre' ? 'moehre' : 'fuettern', 1);
    if (was === 'hafer') { st.hunger = Math.max(0, st.hunger - 0.5); st.hafer = 1; }
    else if (was === 'heu') { st.hunger = Math.max(0, st.hunger - 0.35); st.heu = 1; }
    else { st.hunger = Math.max(0, st.hunger - 0.12); }
    P.frisst = was === 'moehre' ? 0 : 9;
    if (was === 'moehre') KERN.meldung('Mmmh, lecker!', 'perfekt'); else KERN.meldung(P.def.name + ' frisst', 'gut');
    trage(null);
    KERN.klang('gut');
    var lohn = was === 'moehre' ? 0 : 1;
    if (lohn && st.hunger < 0.6) { STAND.daten.muenzen += lohn; }
    STAND.speichere();
    zeigeZustand(P);
    setTimeout(function () { st.hafer = 0; st.heu = 0; zeigeZustand(P); STAND.speichere(); }, 60000);
  }

  // Futter aus dem Futterwagen: Hafer und Heu auf einmal
  function fuettereWagen(P) {
    var st = P.st, hungrig = st.hunger > 0.25;
    STAND.merke('gefuettert', 1);
    HOFTAG.zaehle('fuettern', 1);
    st.hunger = Math.max(0, st.hunger - 0.75); st.hafer = 1; st.heu = 1;
    P.frisst = 10;
    if (hungrig) STAND.daten.muenzen += 2;
    KERN.meldung(P.def.name + ' frisst' + (hungrig ? '  +2 🪙' : ''), 'gut'); KERN.klang('gut'); SOUND.spiel('fressen', 0.8, 1, 0.35);
    STAND.speichere();
    zeigeZustand(P);
    setTimeout(function () { st.hafer = 0; st.heu = 0; zeigeZustand(P); STAND.speichere(); }, 60000);
  }

  // ---------- Karten: Plaetze und Laden ----------
  function karte(html, knoepfe, ohneNein) {
    modus = 'karte';
    if (!ohneNein) knoepfe.push({ text: 'Doch nicht', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } });
    KERN.zeigeKarte('mitte', html, knoepfe);
  }
  function pferdZeile(P) {
    var d = P.def, st = P.st;
    function sterne(n) { return '★★★★★'.slice(0, n) + '<span style="color:#d9cbb0">' + '★★★★★'.slice(n) + '</span>'; }
    return '<div class="details"><b>' + d.name + '</b>, ' + d.art + '<br>Tempo ' + sterne(d.tempo) + ' · Springen ' + sterne(d.sprung) + ' · Ausdauer ' + sterne(d.ausdauer) +
      '<br>Laune ' + REITEN.messer(STAND.laune(d.id)) + (STAND.laune(d.id) < 0.5 ? '<br><small>' + d.name + ' ist nicht gut gelaunt. Putzen und Füttern hilft!</small>' : '') + '</div>';
  }
  // Diese Pferde stehen unterwegs zur Wahl. Das Papa-Pferd ist nur dabei, wenn man mit ihm losreitet.
  function auswahl(mit) { return pferde.filter(function (P) { return !P.gast || P === mit; }); }
  function losreiten(welt, ort, opt) {
    if (S.reitet) steigeAb(true);
    var P = S.fuehrt;
    KERN.schliesseKarte(); modus = 'frei';
    var daten = pferdDaten(P);
    function zurueck(erg) {
      // unterwegs das Pferd gewechselt? Dann kommt das andere mit nach Hause.
      var Q = erg && erg.pferdId ? pferde.filter(function (p) { return p.def.id === erg.pferdId; })[0] : null;
      if (Q && Q !== P) { inBox(P); P = Q; P.ort = 'hand'; P.tempo = 0; P.tier.setzeZaum(true, false); S.fuehrt = P; }
      var angeb = erg && erg.fest;                 // es steht draußen angebunden: Man kommt ohne Pferd zurück (js/anbinden.js)
      // nach dem Reiten: Pferd ist etwas schmutziger, hungriger und fitter
      // nur kurz über den Hofrand hinaus und wieder herein? Dann zählt nur die Zeit, die man wirklich draußen war (umgerechnet mit der Uhr im Spiel, höchstens eine Stunde)
      var kurz = erg && erg.durch && typeof erg.durch === 'object', f = kurz ? Math.max(0, Math.min(1, (erg.dauer || 0) / UHR.sekProStunde)) : 1;
      var richtig = !kurz || (erg.dauer || 0) > 15;      // länger als 15 echte Sekunden: Das war ein richtiger Ausritt
      P.st.schmutz = Math.min(1, P.st.schmutz + 0.22 * f); P.st.hunger = Math.min(1, P.st.hunger + 0.18 * f); P.st.hufe = Math.min(1, P.st.hufe + 0.3 * f);
      P.st.fit = Math.min(1, (P.st.fit || 0) + 0.05 * f);
      HOFTAG.vergeht(f); if (richtig) HOFTAG.zaehle('ritt', 1);
      STAND.speichere();
      if (angeb) bindeAn(P, angeb.baum, angeb);
      API.start({ zurueckVon: ort === 'fahrt' && erg && erg.durch ? 'ausritt' : ort, durch: erg && erg.durch });      // vom Gestüt aus kann man auch zu Fuß oder im Sattel heimkommen
      if (richtig && !angeb) HOFLEBEN.nachRitt(P);          // nur nach einem richtigen Ritt, nicht bei jedem Schritt über den Hofrand
      zeigeZustand(P, true);
      // im Sattel über den Hofrand hereingeritten: dann sitzt man auch auf dem Hof gleich wieder oben
      var d = erg && erg.durch;
      if (d && typeof d === 'object' && d.ritt && S.fuehrt === P && P.ort === 'hand') { P.x = S.x; P.z = S.z; P.kurs = S.kurs; steigeAuf(true); if (S.reitet) { gangWahl = d.gang || gangWahl; P.tempo = d.tempo || 0; } }
    }
    if (welt === 'springen') KERN.springen({ turnier: !!opt.turnier, pferd: daten, zurueck: zurueck });
    else {
      var o = { pferd: daten, zurueck: zurueck, turnier: !!opt.turnier, hof: true, pferde: auswahl(P).map(pferdDaten) };
      for (var k in (opt.extra || {})) o[k] = opt.extra[k];
      WELTEN[welt].start(o);
    }
  }
  function waehlePlatz(ort) {
    var P = S.fuehrt || S.reitet;
    if (!P) return;
    if (HOFLEBEN.krank(P) && ort !== 'weide') {
      karte('<h2>🤒 ' + P.def.name + ' ist krank</h2><div class="details">' + P.def.name + ' ' + HOFLEBEN.krank(P).zeichen + ' und kann heute nicht arbeiten. Die <b>Tierärztin</b> steht östlich vom Stall.</div>', []);
      return;
    }
    if (ZUCHT.schont(P) && ort !== 'weide') {          // trächtig oder gerade Mama geworden (js/zucht.js)
      karte('<h2>🍼 ' + P.def.name + ' wird geschont</h2><div class="details">' + ZUCHT.schonText(P) + '</div>', []);
      return;
    }
    if (STALLBAU.jungTage(P.def.id) > 0 && (ort === 'training' || ort === 'turnier' || ort === 'rennbahn' || ort === 'gelaende')) {      // neu im Stallflügel (js/stallbau.js)
      karte('<h2>🌱 ' + P.def.name + ' ist noch jung</h2><div class="details">' + STALLBAU.jungText(P.def.id) + ' Springen, Rennen und Geländeritte kommen danach. Reiten auf dem Hof, longieren und auf die Koppel geht schon.</div>', []);
      return;
    }
    if (WETTER.gewitter() && ort !== 'weide') {
      karte('<h2>⛈️ Gewitter!</h2><div class="details">Bei Blitz und Donner wird nicht geritten. Bring ' + P.def.name + ' schnell in die Box im Stall, dort ist es sicher.</div>', []);
      return;
    }
    if (HOFTAG.nacht()) {
      karte('<h2>🌙 Es ist schon Nacht</h2><div class="details">Im Dunkeln wird nicht mehr geritten, die Plätze sind geschlossen. Bring ' + P.def.name + ' in die Box und geh ins <b>Bett</b>. Dein Zimmer ist im Haus nördlich vom Stall. Oder fahr mit dem <b>🚲 Fahrrad</b> nach Hause.</div>', [{ text: 'Alles klar', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }], true);
      return;
    }
    var kopf = pferdZeile(P);
    if (ort === 'training') karte('<h2>Trainingsplatz</h2>' + kopf, [
      { text: '🏇 Springen üben', aktion: function () { losreiten('springen', ort, {}); } },
      { text: '🎩 Dressur üben', aktion: function () { losreiten('dressur', ort, {}); } }]);
    else if (ort === 'turnier') karte('<h2>🏆 Turnierplatz</h2>' + kopf, [
      { text: '🏆 Springturnier', aktion: function () { losreiten('springen', ort, { turnier: true }); } },
      { text: '🎩 Dressurprüfung', aktion: function () { losreiten('dressur', ort, { turnier: true }); } }]);
    else if (ort === 'rennbahn') karte('<h2>🏁 Galopprennbahn</h2>' + kopf, [{ text: '🏁 Rennen starten', aktion: function () { losreiten('rennen', ort, { turnier: true }); } }]);
    else if (ort === 'gelaende') karte('<h2>🌲 Ins Gelände</h2>' + kopf, [{ text: '🌲 Geländeritt starten', aktion: function () { losreiten('gelaende', ort, { turnier: true }); } },
      { text: '🌳 Ausritt mit Lotte', aktion: function () { losreiten('ausritt', ort, {}); } }]);
    else if (ort === 'longe') karte('<h2>⭕ Longierzirkel</h2>' + kopf, [
      { text: '⭕ Longieren', aktion: starteLonge },
      { text: '🤸 Voltigieren', aktion: function () { losreiten('voltigieren', ort, { turnier: true }); } }]);
  }

  // nachts kommen alle Pferde in ihre Boxen; gibt die Namen zurueck
  // behalte: das Pferd, mit dem man gerade unterwegs ist (Nacht in der Waldhütte), bleibt bei einem
  function bringeHeim(behalte) {
    var namen = [], mit = behalte ? S.fuehrt : null;
    REITSCHULE.alleHeim(); HOFKINDER.alleHeim(); FERIEN.alleHeim();               // die Hofkinder haben ihre Pferde selbst weggebracht
    if (HOFLEBEN.fohlenHeim()) namen.push(STAND.daten.fohlen.name || 'das Fohlen');
    if (S.reitet) steigeAb(true);
    pferde.forEach(function (P) { if (P !== mit && P.ort !== 'box' && P.ort !== 'fort' && P.ort !== 'papa') { namen.push(P.def.name); inBox(P); } });
    S.fuehrt = mit; orte.longePferd = null;
    return namen;
  }
  // Longieren: das Pferd laeuft an der langen Leine im Kreis, man bestimmt die Gangart
  var LONGE_TEMPO = [0, 1.5, 3.8, 6.5], LONGE_NAME = ['Halt', 'Schritt', 'Trab', 'Galopp'];
  function starteLonge() {
    var P = S.fuehrt, wer = HOFKINDER.werLongiert();
    if (wer) { KERN.schliesseKarte(); modus = 'frei'; KERN.meldung('Der Longierzirkel ist gerade besetzt: ' + wer + ' longiert. Komm gleich noch einmal.', 'knapp'); return; }
    KERN.schliesseKarte();
    S.fuehrt = null;
    P.ort = 'longe'; P.winkel = Math.PI; P.longeStufe = 1; P.longeTempo = LONGE_TEMPO[1];
    S.x = ORT.longe.mitte[0]; S.z = ORT.longe.mitte[1];
    modus = 'longe';
    orte.longePferd = P;
    S.figur.setzePose('longe');
    zeigeWerkzeug([
      { bild: '⬆️', text: 'Schneller', tun: function () { P.longeStufe = Math.min(3, P.longeStufe + 1); P.longeTempo = LONGE_TEMPO[P.longeStufe]; KERN.meldung(LONGE_NAME[P.longeStufe], 'gut'); } },
      { bild: '⬇️', text: 'Langsamer', tun: function () { P.longeStufe = Math.max(0, P.longeStufe - 1); P.longeTempo = LONGE_TEMPO[P.longeStufe]; KERN.meldung(LONGE_NAME[P.longeStufe], 'knapp'); } },
      { bild: '✔️', text: 'Fertig', klasse: 'los', tun: function () {
        zeigeWerkzeug(null); modus = 'frei'; orte.longePferd = null;
        S.x = ORT.longe.tor[0]; S.z = ORT.longe.tor[1] + 0.5;
        P.ort = 'hand'; P.x = S.x; P.z = S.z + 2.2; S.fuehrt = P; P.tier.setzeZaum(true, false);
        var lohn = Math.round((P.longeZeit || 0) / 20);
        P.longeZeit = 0;
        if (lohn > 0) { HOFTAG.zaehle('longe', 1); TERMINE.erlebt('training'); }
        if (lohn > 0) { STAND.daten.muenzen += Math.min(5, lohn); STAND.speichere(); KERN.meldung('+' + Math.min(5, lohn) + ' 🪙 fürs Longieren', 'perfekt'); }
      } }
    ]);
  }

  // Werkzeugleiste unten (Longieren, Pflege)
  function zeigeWerkzeug(liste) {
    var kasten = KERN.el('werkzeuge');
    kasten.innerHTML = '';
    document.body.classList.toggle('mit-werkzeug', !!liste);
    if (!liste) return;
    liste.forEach(function (w) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = w.klasse || '';
      b.innerHTML = '<b>' + w.bild + '</b>' + w.text;
      b.addEventListener('click', function () { w.tun(b); });
      w.knopf = b;
      kasten.appendChild(b);
    });
  }

  // Reitladen
  var ART_BILD = { gamaschen: '🦵', ohren: '🎀', schleife: '🎗️', decke: '🪑', putz: '✨', kappe: '🪖', frisur: '💇', oberteil: '👕', extra: '🎒', farben: '🎨', zimmer: '🛋️' };
  var EXTRA_BILD = { k_cowboy: '🤠', k_krone: '👑', k_einhorn: '🦄', k_ohren: '🐱', k_blumen: '🌸', k_schleife: '🎀', k_bommel: '🧶', k_glitzer: '✨', x_schal: '🧣', x_brille: '🕶️', x_fluegel: '🧚', x_umhang: '🦸', x_schaerpe: '🏅',
    o_stern: '⭐', o_herz: '💗', o_regenbogen: '🌈', o_weste: '🦺', o_turnier: '🥇', z_teppich: '🧶', z_poster: '🖼️', z_pflanze: '🪴', z_lichter: '💡', z_kuschel: '🧸', z_bett: '🛏️', z_korb: '🐱' };
  var ladenTab = 'ich';
  function zeigeLaden() {
    modus = 'karte';
    var d = STAND.daten, o = KERN.spieler().outfit;
    var hilfe = { pferd: 'Gekaufte Sachen kannst du jedem Pferd in seiner Box anziehen (Pflegen, dann „Schmücken“).', ich: 'Reitkappen, Frisuren und schicke Kleidung. Umziehen kannst du dich auch am <b>Kleiderschrank</b> in deinem Zimmer.', zimmer: 'Mach dein Zimmer im Wohnhaus gemütlich!' };
    var html = '<h2>🛍️ Reitladen</h2><div class="grossPunkte">🪙 ' + d.muenzen + ' Münzen</div><div class="tabs" id="ladenTabs"></div>' +
      '<div class="details">' + hilfe[ladenTab] + '</div><div class="liste" id="ladenListe"></div>';
    KERN.zeigeKarte('mitte', html, [{ text: 'Fertig', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }]);
    var tabs = document.getElementById('ladenTabs');
    [['ich', '👧 Für dich'], ['pferd', '🐴 Fürs Pferd'], ['zimmer', '🛋️ Fürs Zimmer']].forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = t[1]; b.className = 'wahl' + (ladenTab === t[0] ? ' aktiv' : '');
      b.addEventListener('click', function () { ladenTab = t[0]; zeigeLaden(); });
      tabs.appendChild(b);
    });
    var liste = document.getElementById('ladenListe');
    LADEN.filter(function (w) { return (w.kat || 'pferd') === ladenTab && !w.ort; }).forEach(function (w) {
      var z = document.createElement('div');
      z.className = 'eintrag';
      z.innerHTML = '<div class="bild">' + (EXTRA_BILD[w.id] || ART_BILD[w.art]) + '</div><div class="text">' + (w.farbe ? '<span class="farbtupfer" style="background:' + w.farbe + '"></span>' : '') + w.name + '</div>';
      var b = document.createElement('button');
      b.type = 'button';
      if (d.besitz[w.id]) {
        if (w.kat === 'ich' && w.wert) {
          var an = o[w.art] === w.wert;
          b.textContent = an ? '✔ angezogen' : 'Anziehen'; b.className = an ? 'an' : '';
          b.addEventListener('click', function () {
            o[w.art] = an ? (w.art === 'frisur' ? 'zopf' : w.art === 'kappe' ? 'klassisch' : w.art === 'oberteil' ? 'jacke' : 'ohne') : w.wert;
            if (w.art === 'kappe' && !an) o.kappeAuf = true;
            S.figur.setzeOutfit(o); KERN.speichereSpieler(); KERN.ton(700, 0.06, 'triangle', 0.1);
            zeigeLaden();
          });
        } else { b.textContent = '✔ gekauft'; b.disabled = true; }
      } else {
        b.textContent = w.preis + ' 🪙'; b.className = 'kauf'; b.disabled = d.muenzen < w.preis;
        b.addEventListener('click', function () {
          if (!STAND.zahle(w.preis)) return;
          d.besitz[w.id] = true; STAND.speichere();
          KERN.klang('perfekt');
          if (w.kat === 'zimmer') { HOFTAG.zeigeZimmer(); KERN.meldung('Steht jetzt in deinem Zimmer!', 'gut'); }
          if (w.art === 'farben') KERN.meldung('Neue Farben im Kleiderschrank!', 'gut');
          var oben = liste.parentNode.parentNode.scrollTop;
          zeigeLaden();
          var k = document.getElementById('ladenListe'); if (k) k.parentNode.parentNode.scrollTop = oben;
        });
      }
      z.appendChild(b);
      liste.appendChild(z);
    });
  }
  // Schmuecken: gekaufte Sachen einem Pferd anziehen
  function zeigeSchmuck(P, fertig) {
    var d = STAND.daten, a = P.st.ausruestung;
    var eigene = LADEN.filter(function (w) { return d.besitz[w.id] && w.farbe && !w.kat; });
    var html = '<h2>🎀 ' + P.def.name + ' schmücken</h2>' + (eigene.length ? '' : '<div class="details">Du hast noch keine Ausrüstung. Im <b>Reitladen</b> im Stall kannst du mit deinen Münzen einkaufen. Münzen gibt es für Siege und fürs Pflegen.</div>') + '<div class="liste" id="schmuckListe"></div>' +
      '<div class="details" style="margin-top:10px">Wie soll dein Pferd heißen?<br><input id="pferdName" type="text" maxlength="14" value="' + KERN.esc(P.def.name) + '" style="font:inherit;padding:6px 10px;border-radius:10px;border:2px solid #d9cbb0;width:60%;text-align:center"> <button type="button" id="pferdNameOk" class="zweit" style="display:inline-block;width:auto;padding:6px 14px">Umbenennen</button></div>';
    KERN.zeigeKarte('mitte', html, [{ text: 'Fertig', aktion: function () { KERN.schliesseKarte(); if (fertig) fertig(); } }]);
    document.getElementById('pferdNameOk').addEventListener('click', function () {
      var neu = STAND.benenne(P.def, document.getElementById('pferdName').value);
      zeigeZustand(P);
      KERN.meldung('Ich heiße jetzt ' + neu + '!', 'gut'); KERN.klang('gut');
      zeigeSchmuck(P, fertig);
    });
    var liste = document.getElementById('schmuckListe');
    eigene.forEach(function (w) {
      var z = document.createElement('div');
      z.className = 'eintrag';
      z.innerHTML = '<div class="bild">' + ART_BILD[w.art] + '</div><div class="text"><span class="farbtupfer" style="background:' + w.farbe + '"></span>' + w.name + '</div>';
      var b = document.createElement('button');
      b.type = 'button';
      var an = a[w.art] === w.farbe;
      b.textContent = an ? '✔ angezogen' : 'Anziehen'; b.className = an ? 'an' : '';
      b.addEventListener('click', function () {
        if (an) delete a[w.art]; else a[w.art] = w.farbe;
        STAND.speichere();
        P.tier.setzeAusruestung(a);
        zeigeSchmuck(P, fertig);
      });
      z.appendChild(b);
      liste.appendChild(z);
    });
  }

  // ---------- Kamera ----------
  var kamZiel = new THREE.Vector3(), kamBlick = new THREE.Vector3(), blickJetzt = new THREE.Vector3(), kamSprung = true;
  var kamFest = null;       // { pos, blick } wenn die Pflege die Kamera uebernimmt
  // Freie Kamera: w = Drehung um die Spielerin (0 = von Sueden), e = Neigung (0 flach .. 1.5 von oben), d = Abstand
  var KAM_START = { w: 0, e: 0.785, d: 18.4 }, KAM_WEIT = { e: 1.0, d: 150 };
  var kam = { w: 0, e: KAM_START.e, d: KAM_START.d, zw: 0, ze: KAM_START.e, zd: KAM_START.d, taste: null, zeiger: {}, rechts: null };
  function kamGrenzen() {
    kam.ze = Math.max(0.06, Math.min(1.5, kam.ze)); kam.zd = Math.max(5, Math.min(230, kam.zd));
  }
  // Der Kalender (js/termine.js): heute und die nächsten Tage
  function zeigeTermine() { if (modus !== 'frei') return; TERMINE.zeige({ karte: function (h, k) { karte(h, k, true); }, fertig: function () { modus = 'frei'; } }); }
  function kamKnoepfe() {
    if (KERN.el('kamKnoepfe')) return;
    var k = document.createElement('div'); k.id = 'kamKnoepfe';
    // Die vier oberen Knöpfe haben ein Wort darunter. Die sechs Kamera-Knöpfe lassen sich mit 🎥 ein- und ausklappen (gemerkt auf dem Gerät).
    var zu = null; try { zu = localStorage.getItem('reitturnier_kamzu'); } catch (err) {}
    if (zu === null) zu = Math.min(window.innerWidth, window.innerHeight) < 520 ? '1' : '0';      // auf dem iPhone zuerst eingeklappt
    k.classList.toggle('zu', zu === '1');
    [['aufgaben', '📋', 'Aufgaben für heute', 'Aufgaben'], ['kalender', '📅', 'Kalender: was ist wann und wo?', 'Kalender'], ['zeit', '⏩', 'Zeit vergehen lassen', 'Vorspulen'], ['karte', '🗺️', 'Übersicht', 'Übersicht'], ['klappe', '🎥', 'Kamera-Knöpfe zeigen oder verstecken', 'Kamera'], ['links', '⟲', 'Kamera nach links drehen'], ['rechts', '⟳', 'Kamera nach rechts drehen'], ['nah', '＋', 'näher'], ['fern', '－', 'weiter weg'], ['hoch', '▲', 'Kamera höher, mehr von oben'], ['flach', '▼', 'Kamera flacher, mehr von der Seite']].forEach(function (e) {
      var b = document.createElement('button'); b.type = 'button'; b.title = e[2]; b.setAttribute('aria-label', e[2]);
      if (e[3]) { b.className = 'wort' + (e[0] === 'klappe' ? ' klappe' : ''); var bi = document.createElement('span'); bi.textContent = e[1]; var wo = document.createElement('small'); wo.textContent = e[3]; b.appendChild(bi); b.appendChild(wo); } else { b.textContent = e[1]; b.className = 'kam'; }
      if (e[0] === 'klappe') b.addEventListener('click', function () { var z = !k.classList.contains('zu'); k.classList.toggle('zu', z); kam.taste = null; try { localStorage.setItem('reitturnier_kamzu', z ? '1' : '0'); } catch (err) {} });
      else
      if (e[0] === 'aufgaben') b.addEventListener('click', function () { if (modus === 'frei') HOFTAG.zeigeAufgaben(); });
      else if (e[0] === 'kalender') b.addEventListener('click', zeigeTermine);
      else if (e[0] === 'zeit') b.addEventListener('click', function () { if (modus === 'frei') ZEIT.zeige(); });
      else if (e[0] === 'karte') b.addEventListener('click', function () {
        var weit = kam.zd > 60;
        kam.zd = weit ? KAM_START.d : KAM_WEIT.d; kam.ze = weit ? KAM_START.e : KAM_WEIT.e;
        if (weit) kam.zw = Math.round(kam.zw / (Math.PI * 2)) * Math.PI * 2;
      });
      else {
        b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); kam.taste = e[0]; });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { kam.taste = null; }); });
        b.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      }
      k.appendChild(b);
    });
    document.body.appendChild(k);
  }
  // Maus: rechte Taste ziehen dreht und neigt. Finger: mit zwei Fingern drehen, neigen und zoomen.
  function kamZeiger(typ, e, welt) {
    var z = kam.zeiger, W = welt || API;
    if (typ === 'start') {
      // Finger, die es gar nicht mehr gibt (ihr Loslassen kam nie an), zählen nicht mit: sonst wäre jeder neue Finger „der zweite“
      for (var alt0 in z) if (!KERN.fingerDa(alt0) && kam.rechts != alt0) delete z[alt0];
      z[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (e.button === 2) kam.rechts = e.pointerId;
      if (kam.rechts !== null || Object.keys(z).length >= 2) { W.ohneKnueppel = true; KERN.stoppeFinger(); }
    } else if (typ === 'zug' && z[e.pointerId]) {
      var p = z[e.pointerId], ids = Object.keys(z), dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (kam.rechts === e.pointerId) { kam.zw -= dx * 0.008; kam.ze += dy * 0.006; kam.w = kam.zw; kam.e = kam.ze; }
      else if (ids.length >= 2) {
        var o = z[ids[0] == e.pointerId ? ids[1] : ids[0]];
        var alt = Math.hypot(p.x - o.x, p.y - o.y), neu = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        if (alt > 8 && neu > 8) kam.zd *= alt / neu;
        kam.zw -= dx * 0.004; kam.ze += dy * 0.003;
        kam.w = kam.zw; kam.e = kam.ze; kam.d = kam.zd;
      }
      p.x = e.clientX; p.y = e.clientY;
      kamGrenzen();
    } else if (typ === 'ende') {
      delete z[e.pointerId];
      if (kam.rechts === e.pointerId) kam.rechts = null;
      if (kam.rechts === null && Object.keys(z).length < 2 && (W !== API || modus !== 'pflege')) W.ohneKnueppel = false;
    }
  }
  // Knöpfe, Tasten und Finger stellen ein Ziel ein (zw, ze, zd), die Kamera folgt weich. Gibt zurück, um wie viel sie sich gedreht hat.
  // Draußen im Land benutzt der Ausritt zu Fuß dieselbe Kamera (js/ausritt.js): Am Hofrand ändert sich deshalb nichts.
  function kamGlatt(dt) {
    if (kam.taste === 'links') kam.zw += dt * 1.6; else if (kam.taste === 'rechts') kam.zw -= dt * 1.6;
    else if (kam.taste === 'nah') kam.zd *= Math.exp(-dt * 1.4); else if (kam.taste === 'fern') kam.zd *= Math.exp(dt * 1.4);
    else if (kam.taste === 'hoch') kam.ze += dt * 0.9; else if (kam.taste === 'flach') kam.ze -= dt * 0.9;
    kamGrenzen();
    var k = Math.min(1, dt * 8), dw = (kam.zw - kam.w) * k;
    kam.w += dw; kam.e += (kam.ze - kam.e) * k; kam.d += (kam.zd - kam.d) * k;
    return dw;
  }
  function bewegeKamera(dt) {
    var imStall = (S.x > STALL.x0 - 0.5 && S.x < STALL.x1 + 0.5 && S.z > STALL.z0 && S.z < STALL.z1) || HOFTAG.imHaus(S.x, S.z) || !!HAEUSER.imHaus(S.x, S.z);
    drinnen += ((imStall ? 1 : 0) - drinnen) * Math.min(1, dt * 4);
    SOUND.setzeDrinnen(drinnen);
    kamGlatt(dt);
    var weit = kam.d > 45;
    dach.visible = (drinnen < 0.5 || weit) && (!kamFest || !!kamFest.dach) || HEUHOTEL.luke();
    if (HEUHOTEL.sicht(kamera)) dach.visible = false;                         // oben im Heu: das Dach von innen baut js/heuhotel.js
    HOFTAG.zeigeDach(dach.visible);
    HAEUSER.sicht(S.x, S.z, weit);
    STALLBAU.sicht(S.x, S.z, weit);
    szene.userData.unterDach = !dach.visible;
    suedWand.visible = dach.visible || HEUHOTEL.istOben();
    if (kamFest) { kamZiel.copy(kamFest.pos); kamBlick.copy(kamFest.blick); }
    else if (modus === 'longe') {
      kamZiel.set(ORT.longe.mitte[0], 9, ORT.longe.mitte[1] + 15); kamBlick.set(ORT.longe.mitte[0], 1, ORT.longe.mitte[1]);
    } else {
      var schmal = window.innerWidth < window.innerHeight ? 1.35 : 1;
      // drinnen schaut die Kamera steiler und naeher, damit die Waende nicht im Weg sind
      var e = weit ? kam.e : kam.e + (Math.max(kam.e, 1.08) - kam.e) * drinnen;
      var d = (weit ? kam.d : kam.d + (Math.min(kam.d, 13.6) - kam.d) * drinnen) * schmal;
      var c = Math.cos(e);
      kamZiel.set(S.x + Math.sin(kam.w) * c * d, HEUHOTEL.hoehe() + 0.5 + Math.sin(e) * d, S.z + Math.cos(kam.w) * c * d);
      kamBlick.set(S.x, HEUHOTEL.hoehe() + 0.5 + Math.max(0, 0.6 - e) * 2.2, S.z);      // flache Kamera schaut etwas höher, sonst sieht man nur Boden
    }
    if (kamSprung) { kamera.position.copy(kamZiel); blickJetzt.copy(kamBlick); kamSprung = false; }
    else { kamera.position.lerp(kamZiel, 1 - Math.exp(-6 * dt)); blickJetzt.lerp(kamBlick, 1 - Math.exp(-6 * dt)); }
    kamera.lookAt(blickJetzt);
    sonne.folge(blickJetzt.x, 0, blickJetzt.z);
    // beim Rauszoomen weicht der Dunst zurueck, damit man die Umgebung sieht
    sonne.basis.nah = 70 + kam.d * 2; sonne.basis.fern = 260 + kam.d * 5;
  }

  // ---------- Ablauf ----------
  var aktion = null, hudZeit = 0, zustandZeit = 0, marke = null;
  var REDE_NAH = 2.8;                  // so nah muss man an jemandem stehen, um ihn anzusprechen (Meter)
  function schritt(dt, z) {
    zeit = z;
    bewegeSpielerin(dt);
    HOFKINDER.schritt(dt, zeit); FERIEN.schritt(dt); LOTTETURNIER.schritt(); MALBILD.schritt();          // erst die Kinder, dann ihre Pferde
    bewegePferde(dt);
    bewegeMaedchen(dt);
    if (modus === 'pflege') PFLEGE.schritt(dt, zeit);
    HOFLEBEN.schritt(dt, zeit);
    STURM.schrittHof(dt, zeit);
    HOFTAG.schritt(dt, zeit);
    if (GASSI.an()) {
      if (GASSI.mit() && (S.reitet || S.fuehrt || S.rad || S.traegt || HOFTAG.schiebt() || HOFLEBEN.fuehrtFohlen())) GASSI.laufHeim('🐶 Dafür brauchst du beide Hände. Bello läuft schon mal nach Hause.');
      GASSI.schritt(dt, gassiWelt);
    }
    HAEUSER.schritt(dt); HEUHOTEL.schritt(dt);
    EREIGNISSE.schritt(dt, 'hof', S.x, S.z);
    if (modus === 'frei') { AUSREISSER.hofSchritt(dt); DIEBSTAHL.hofSchritt(dt, zeit); }
    ZUCHT.hofSchritt(dt, zeit);
    AUFZUCHT.schritt(dt);
    STALLBAU.schritt(dt);
    INSELGAESTE.schritt(dt, modus === 'frei' && !REDEN.offen());
    PAPA.schritt(dt, modus === 'frei' && !REDEN.offen());
    NACHT.hofSchritt(dt);                                      // Schild mit der Uhrzeit am Südtor, Erinnerung um 20 Uhr                                // Stute, Fohlen, Hoffest (auch während der Geburt)
    if (modus !== 'frei' && REDEN.offen()) REDEN.ende();
    REDEN.schritt(S.x, S.z);
    if (modus === 'longe' && orte.longePferd) {
      var P = orte.longePferd;
      S.kurs = Math.atan2(P.x - S.x, P.z - S.z) + 0.5;
      P.longeZeit = (P.longeZeit || 0) + dt * (P.tempo > 0.5 ? 1 : 0);
    }
    bewegeKamera(dt);
    leben.schritt(dt, kamera, { x: S.x, z: S.z, breit: S.reitet || S.fuehrt ? 1.7 : 1, still: modus !== 'frei' });
    // das Land draußen gehört zum Bild (js/verbund.js): Es zeigt nur, was von hier aus in Sicht ist
    if (VERBUND.pruefe(API)) WELTEN.ausritt.gastSchritt(dt, zeit, kamera.position.x, kamera.position.y + VERBUND.HOCH, kamera.position.z - LAND.DZ, szene);
    // Aktion in der Naehe
    aktion = modus === 'frei' && !S.rad && !ZEIT.schnell() ? findeAktion() : null;
    zeigeRad(dt);
    KERN.setzeAktion(aktion && aktion.text ? aktion.text : null);
    var zw = [];
    if (modus === 'frei') {
      if (S.reitet) {
        zw.push({ text: '🥾 Absteigen', tun: function () { steigeAb(); } });
        if (gangWahl < gangMax()) zw.push({ text: '⏫ ' + GANG_NAME[gangWahl + 1], tun: function () { schneller(1); } });      // Gangart wählen, überall
        if (gangWahl > 1) zw.push({ text: '⏬ ' + GANG_NAME[gangWahl - 1], tun: function () { schneller(-1); } });
      }
      else if (darfAufsteigen()) zw.push({ text: '🐴 Aufsteigen', tun: steigeAuf });
      // Steht ein Hofkind in der Nähe? Dann kann man es ansprechen.
      var nahe = !S.reitet && !REDEN.offen() ? PERSONEN.inNaehe(S.x, S.z, REDE_NAH) : null;
      if (nahe) zw.push({ text: '💬 Mit ' + nahe.name + ' reden', tun: (function (id) { return function () { REDEN.starte(id); }; })(nahe.id) });
      var AT = amBaum(); if (AT) zw.push({ text: '🪢 Anbinden', tun: function () { bindeAn(S.fuehrt, AT); } });
      zw = zw.concat(KRANKENWAGEN.zweit(), LOTTETURNIER.zweit(), REITSCHULE.zweit(), HOFTAG.zweit(), HOFLEBEN.zweit(), AUFZUCHT.zweit(), STALLBAU.zweit(), PAPA.zweit());
      if (Math.hypot(S.x - HAFENSCHILD[0], S.z - HAFENSCHILD[1]) < 4) zw.push({ text: '⛴️ Wie komme ich zum Hafen?', tun: function () { HAFEN.erklaere(function (h, k) { karte(h, k, true); }, function () { KERN.schliesseKarte(); modus = 'frei'; }); } });
      if (GASSI.mit()) zw = GASSI.zweit().concat(zw);
      else if (!GASSI.an() && !S.reitet && !S.fuehrt && !S.rad && !S.traegt && !HOFTAG.schiebt() && !HOFLEBEN.fuehrtFohlen()) { var BE = HOFTAG.bello(); if (BE && Math.hypot(S.x - BE.x, S.z - BE.z) < 1.9) zw.unshift(GASSI.start(BE)); }
      if (!S.reitet && !S.fuehrt) zw = zw.concat(DIEBSTAHL.zweit());
      // Fahrrad: draufsteigen, wenn man daneben steht. Steht es irgendwo draußen im Land, holt man es am Schild „Nach Hause“ zurück.
      if (S.rad) zw = [{ text: '🚲 Absteigen', tun: function () { abRad(); } }, { text: '🔔 Klingeln', tun: RAD.klingeln }];
      else if (radFrei()) {
        if (radNah()) zw.unshift({ text: '🚲 Aufs Fahrrad', tun: function () { aufsRad(); } });
        else if (!RAD.aufHof() && Math.hypot(S.x - RAD.STAENDER.x, S.z - RAD.STAENDER.z) < 3) zw.unshift({ text: '🚲 Fahrrad holen', tun: function () { RAD.zumStaender(); KERN.klang('gut'); KERN.meldung('🚲 Mia hat dein Fahrrad geholt. Es steht wieder am Schild „Nach Hause“.', 'gut'); } });
      }
      var mb = !S.fuehrt && !S.reitet && !S.rad && zw.length < 3 ? inBoxVon(S.x, S.z) : null;
      if (mb && mb.pferd && mb.pferd.ort === 'box' && !STAND.istMeins(mb.pferd.def.id)) zw.push({ text: '⭐ Zu meinem Pferd machen', tun: (function (B) { return function () { frageMeins(B); }; })(mb.pferd) });
    }
    if (ZEIT.schnell()) zw = [{ text: '⏹️ Uhr anhalten', tun: function () { ZEIT.halt(''); } }];
    if (meinStern) {
      var MP = meinPferd();
      meinStern.visible = MP.ort !== 'box' && !MP.versteckt && modus !== 'pflege';
      meinStern.position.set(MP.x, (MP.ort === 'geritten' ? 3.5 : 2.75) + Math.sin(zeit * 3) * 0.08, MP.z);
      meinZeichen.userData.stern.rotation.y = zeit * 1.5;
    }
    if (HEUHOTEL.oben() && !ZEIT.schnell()) zw = [];                    // oben im Heu gehören Pferde, Rad und Leute von unten nicht dazu
    REITEN.zweit(zw);
    var hinweis = aktion && aktion.hinweis ? aktion.hinweis : (modus === 'longe' ? 'Longieren: Wähle unten die Gangart. Das macht dein Pferd fit.' : modus === 'frei' ? AUSREISSER.dringend() || STURM.hinweisHof() || ZUCHT.dringend() || PAPA.dringend() || GEBURTSTAG.hinweis() || GASSI.hinweis() || HOFLEBEN.hinweis() || AUSREISSER.hinweis() || DIEBSTAHL.hinweis() || NACHT.hinweis() || REITSCHULE.hinweis() || KRANKENWAGEN.hinweisHof() || LOTTETURNIER.hinweis() || FERIEN.hinweis() || MALBILD.hinweis() || ZUCHT.hinweis() || AUFZUCHT.hinweis() || STALLBAU.hinweis() || INSELGAESTE.hinweis() || PAPA.hinweis() || EREIGNISSE.hinweis() || (REITSCHULE.dabei() ? REITSCHULE.einladung() : '') || TERMINE.hinweis() || HOFTAG.hinweis() || (S.reitet && aufKoppel(S.x, S.z) ? '🐎 Koppel: Mit den Knöpfen rechts unten wählst du Schritt, Trab oder Galopp. Im Trab und Galopp springt dein Pferd über die Baumstämme.' : S.reitet ? '🐴 Rechts unten wählst du Schritt, Trab oder Galopp. Du kannst überall hinreiten, auch vom Hof hinunter ins Land.' : null) : null);
    KALENDERSEITEN.chip();
    if (modus === 'tisch') hinweis = buehne.hinweis();
    if (modus !== 'pflege') setzeHinweis(hinweis);
    // Ausrufezeichen über der Stelle oder der Person, bei der eine Geschichte weitergeht
    var EM = modus === 'frei' ? AUSREISSER.marke() || GEBURTSTAG.marke() || DIEBSTAHL.marke() || NACHT.marke() || REITSCHULE.marke() || KRANKENWAGEN.marke() || LOTTETURNIER.marke() || FERIEN.marke() || MALBILD.marke() || ZUCHT.marke() || STALLBAU.marke() || INSELGAESTE.marke() || PAPA.marke() || EREIGNISSE.marke() || REITSCHULE.leiseMarke() : null;
    if (EM && !marke) { marke = BAU.schwebeText('❗', 0.55, { schrift: 60, immerSichtbar: true }); marke.renderOrder = 6; szene.add(marke); }
    if (marke) { marke.visible = !!EM; if (EM) marke.position.set(EM.x, (EM.art === 'person' ? 2.75 : 1.1) + Math.sin(zeit * 4) * 0.12, EM.z); }
    orte.zeiger.visible = !!(aktion && aktion.text);
    if (orte.zeiger.visible) { orte.zeiger.position.set(aktion.x, 2.9 + Math.sin(zeit * 5) * 0.15, aktion.z); orte.zeiger.rotation.y = zeit * 2; }
    // Anzeige oben
    hudZeit -= dt;
    if (hudZeit <= 0 && modus !== 'pflege') {
      hudZeit = 0.4;
      var P2 = S.fuehrt || S.reitet || orte.longePferd || (modus === 'pflege' ? PFLEGE.pferd() : null);
      var b = !P2 && inBoxVon(S.x, S.z);
      if (b && b.pferd && b.pferd.ort === 'box') P2 = b.pferd;
      var html = REITEN.kachel('Münzen', '🪙 ' + STAND.daten.muenzen) + REITEN.kachel(ZEIT.zeichen() + WETTER.uhr() + ' Uhr', WETTER.text()) + HOFTAG.kachel();
      if (P2) html += REITEN.kachel(P2.def.name, 'Sauber ' + REITEN.messer(1 - P2.st.schmutz) + ' &nbsp;Satt ' + REITEN.messer(1 - P2.st.hunger) + ' &nbsp;Fit ' + REITEN.messer(P2.st.fit || 0));
      KERN.setzeHud(html);
    }
    zustandZeit -= dt;
    if (zustandZeit <= 0) { zustandZeit = 5; pferde.forEach(function (P3) { STAND.pferd(P3.def.id); zeigeZustand(P3); }); STAND.speichere(); }
  }
  var hinweisText = null, fotoPunkt = new THREE.Vector3();
  function setzeHinweis(text) {
    if (text === hinweisText) return;
    hinweisText = text;
    KERN.el('weltHinweis').textContent = text || '';
    document.body.classList.toggle('mit-hinweis', !!text);
  }

  // Was neu ist (Karte beim ersten Besuch nach dem Update)
  // Ab hier als Liste (seit 29.12.2026): Etwas Neues vorstellen = ein Eintrag. Jeder wird einmal gezeigt, gemerkt in STAND.daten.neues
  var NEUES = [
    { id: 'garten', bild: '🌱', titel: 'Garten, Keller und Marktstand', html: '• <b>Gemüsegarten:</b> Rechts neben dem Bauernhaus stehen sechs Beete. Pflanzen, jeden Tag gießen, ernten!<br>• <b>Apfelbäume:</b> Rund um dein Wohnhaus kannst du Äpfel pflücken und vom Baum schütteln.<br>' +
      '• <b>Markt:</b> An den Ständen siehst du jetzt die Auslage. Tippe an, was in den Korb soll, und bezahle mit Münzen.<br>• <b>Vorratskeller:</b> In der Küche vom Bauernhaus führt eine Luke nach unten. Dort räumst du deinen Korb ins große Regal. Mama hängt jeden Tag einen Zettel auf, was sie zum Kochen braucht.' },
    { id: 'heuhotel', bild: '🌾', titel: 'Heuhotel, Bello und Radweg', html: '• <b>Heuhotel:</b> Am Ende der Stallgasse steht eine Leiter. Oben kannst du ins Heu springen und abends mit Lotte dort schlafen.<br>' +
      '• <b>Gassi mit Bello:</b> Stell dich neben Bello und nimm ihn an die Leine. Er mag Stöckchen!<br>• <b>Fuß- und Radweg:</b> Neben den großen Straßen gibt es jetzt einen eigenen Weg für Füße, Räder und Hufe.' },
    { id: 'geburtstag', bild: '🎂', titel: 'Dein Geburtstag', html: 'Lotte feiert mit dir, mit Torte, Kerzen, Geschenken und Topfschlagen! Frag Lotte, geh zum langen Tisch vor dem Bauernhaus oder such dir das Fest im Kalender aus. Trägst du deinen echten Geburtstag ein, denkt Lotte an dem Tag von selbst daran.' }
  ];
  function neuesKarte(nurMerken) {
    var g = STAND.daten.neues = STAND.daten.neues || {}, l = NEUES.filter(function (n) { return !g[n.id]; }); if (!l.length) return;
    l.forEach(function (n) { g[n.id] = true; }); STAND.speichere(); if (nurMerken) return;
    modus = 'karte';
    KERN.zeigeKarte('mitte', '<h2>✨ Neu auf dem Hof</h2><div class="details" style="text-align:left">' + l.map(function (n) { return '<h3>' + n.bild + ' ' + n.titel + '</h3>' + n.html; }).join('') + '</div>', [{ text: 'Toll!', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }]);
  }
  var NEU9 = '• <b>Du entscheidest:</b> Jeden Morgen suchst du dir aus, was du unternimmst. Im Kalender steht nur, was du dir ausgesucht hast.<br>' +
    '• <b>Wo muss ich hin?</b> Tippe oben links auf das, was als Nächstes kommt. Dort steht, wo es ist und wie es losgeht, und <b>🧭 Zeig mir den Weg</b> führt dich mit einem goldenen Pfeil hin.<br>' +
    '• <b>Ferienkinder:</b> Im Kalender siehst du, was sie gerade machen und was sie danach vorhaben.<br>' +
    '• <b>Was läuft gerade?</b> Bei Dingen, die länger dauern, siehst du, wo ihr steht und was als Nächstes kommt.<br>' +
    '• <b>⏩ Zeit vergehen lassen:</b> Die Uhrzeit stellst du jetzt selbst ein.';
  var NEU8 = '• <b>📅 Jeden Tag ist etwas los:</b> Im Kalender (Knopf rechts) steht für jeden Tag etwas. An ruhigen Tagen hat Lotte einen <b>Tipp des Tages</b>. Wer ihn macht, bekommt ein kleines Dankeschön.<br>' +
    '• <b>🎪 Feste in Lindenau:</b> Jeden Mittwoch ab 14 Uhr ist Fest auf dem Marktplatz, passend zur Jahreszeit: Frühlingsfest mit Maibaum, Sommerfest, Halloween, Weihnachtsmarkt. Im Herbst kommt montags das Erntefest dazu.<br>' +
    '• <b>🏘️ Altstadt Lindenau:</b> Enge Gassen, Bäckerei, Eisdiele und Café zum Hineingehen. Lotte sitzt oft dort.<br>' +
    '• <b>⛴️ Hafen und Insel:</b> Im Südwesten fährt Fährmann Hinnerk zur Insel der Wildpferde. Geh leise, dann fassen sie Vertrauen.<br>' +
    '• <b>🏠 Zu Hause bei Lotte:</b> Frühstück und Abendbrot am Tisch, Kekse backen, Tisch decken, samstags Übernachtungsparty.<br>' +
    '• <b>🐴 Reitschule:</b> Gib den Ferienkindern Reitunterricht. Sonntags reitet Lotte beim Turnier, und du feuerst sie von der Tribüne an.<br>' +
    '• <b>🐎 Gestüt Sonnenwiese:</b> Hengste putzen, führen, reiten und jeden Tag kleine Jobs.<br>' +
    '• <b>⏩ Zeit vergehen lassen:</b> Mit dem Knopf rechts spulst du bis zum nächsten Termin vor.<br>' +
    '• Auf der <b>🗺️ Landkarte</b> draußen findest du alle Orte.';
  var NEU7 = '• <b>Die Hofkinder</b> Emma, Jonas, Hanna, Ben, Lina und Paul kommen morgens, holen ihre Pferde aus den Boxen und gehen reiten: Springen auf dem Trainingsplatz, Turnier, Longieren, Schrittmaschine, Weide, Putzplatz oder ein Ausritt. Am Boxenschild steht, wo ein Pferd gerade ist.<br>' +
    '• <b>Echte Sprünge:</b> Auf den Plätzen springen die Pferde jetzt wirklich über die Hindernisse. Durch ein Hindernis kann niemand mehr hindurchlaufen.<br>' +
    '• <b>🌧️ Regen und Gewitter:</b> Alle bringen ihre Pferde in die Box und stellen sich im Stall unter.<br>' +
    '• <b>🐴 Fohlenbox:</b> Das Fohlen hat eine eigene Box, westlich am Stall neben dem Tor zur Weide. Abends (ab 17 Uhr) und bei Regen <b>leinst du es an</b> und bringst es hinein. Das steht jetzt jeden Tag bei deinen Aufgaben. Morgens darf es wieder auf die Weide.<br>' +
    '• <b>🌆 Feierabend:</b> Abends bringen alle ihre Pferde weg und fahren nach Hause.<br>' +
    '• <b>🎵 Musik:</b> Auf dem Hof wechseln sich jetzt mehrere Stücke ab.';

  var API = {
    name: '🏡 Pferdehof', nahtlos: true,
    text: 'Das Leben auf dem Pferdehof: Such dir im Stall ein Pferd aus, putze und füttere es und führe es zum Trainingsplatz, zum Turnier, zur Rennbahn oder ins Gelände. Für Siege gibt es Münzen für den Reitladen.',
    knopf: '🏡 Zum Pferdehof',
    klasse: 'welt-hof', mitSturm: true,
    start: function (opt) {
      opt = opt || {};
      if (!gebaut) baue();
      API.szene = szene; API.kamera = kamera;
      VERBUND.pruefe(API);                                // das Land draußen hängt als Gast mit im Bild (js/verbund.js)
      S.figur.setzeOutfit(KERN.spieler().outfit);
      KERN.betrete(API); hinweisText = 0;        // ein Hinweis von draußen verschwindet beim nächsten Bild
      modus = 'frei'; kamFest = null; kamSprung = true;
      kamKnoepfe(); kam.zeiger = {}; kam.rechts = null; kam.taste = null; API.ohneKnueppel = false;
      if (S.rad) { S.rad = false; S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true); S.figur.setzeHelm(false); S.figur.wurzel.rotation.z = 0; }
      RAD.setzeFaehrt(false);
      zeigeWerkzeug(null);
      if (opt.zurueckVon && ORT[opt.zurueckVon] && (S.fuehrt || opt.zurueckVon === 'ausritt' || opt.zurueckVon === 'fahrt')) {
        var t = ORT[opt.zurueckVon].tor;
        S.x = t[0]; S.z = t[1] - (opt.zurueckVon === 'rennbahn' || opt.zurueckVon === 'gelaende' || opt.zurueckVon === 'ausritt' ? 1.5 : 0);
        if (opt.zurueckVon === 'ausritt') S.kurs = Math.PI;
        if (opt.zurueckVon === 'ausritt' && opt.durch === 'zufahrt') { S.x = 20.7; S.z = -28; S.kurs = 0; }      // über die Zufahrt von der Landstraße herein
        // irgendwo am Rand des Hofs herein: an genau derselben Stelle weiter, die Kamera schaut wie draußen
        var d = opt.zurueckVon === 'ausritt' && opt.durch && typeof opt.durch === 'object' ? opt.durch : null;
        if (d) {
          S.x = Math.max(HR.x0 + 0.5, Math.min(HR.x1 - 0.5, d.x)); S.z = Math.max(HR.z0 + 0.5, Math.min(HR.z1 - 0.5, d.z + LAND.DZ)); S.kurs = d.kurs;
          if (typeof d.w === 'number') { kam.w = d.w; kam.zw = d.w; }
          // die Kamera kommt von draußen mit herein: kein Sprung
          if (d.kp && d.kb) { kamera.position.set(d.kp[0], d.kp[1], d.kp[2]); blickJetzt.set(d.kb[0], d.kb[1], d.kb[2]); VERBUND.ort(kamera.position, 'hof'); VERBUND.ort(blickJetzt, 'hof'); kamSprung = false; }
        }
        if (d && d.rad && !S.fuehrt) { aufsRad(true); S.tempo = d.tempo || 0; }
        if (S.fuehrt) { S.fuehrt.x = S.x + 1.2; S.fuehrt.z = S.z + 1.8; }
        if (d && S.fuehrt) { S.fuehrt.x = S.x - Math.sin(S.kurs) * 1.8 + Math.cos(S.kurs) * 0.9; S.fuehrt.z = S.z - Math.cos(S.kurs) * 1.8 - Math.sin(S.kurs) * 0.9; S.fuehrt.kurs = S.kurs; }
      }
      if (STAND.daten.begruesst && STAND.daten.neuigkeiten8 && !STAND.daten.neuigkeiten9) {
        STAND.daten.neuigkeiten9 = true; STAND.speichere();
        modus = 'karte';
        KERN.zeigeKarte('mitte', '<h2>📅 Dein Kalender gehört jetzt dir!</h2><div class="details" style="text-align:left">' + NEU9 + '</div>',
          [{ text: 'Plan für heute machen', aktion: function () { KALENDERSEITEN.morgen(function (h, k) { karte(h, k, true); }, function () { KERN.schliesseKarte(); modus = 'frei'; }); } }, { text: 'Später', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }]);
      }
      if (STAND.daten.begruesst && STAND.daten.neuigkeiten7 && !STAND.daten.neuigkeiten8) {
        STAND.daten.neuigkeiten8 = true; STAND.daten.neuigkeiten9 = true; STAND.speichere();
        modus = 'karte';
        KERN.zeigeKarte('mitte', '<h2>✨ So viel Neues rund um den Hof!</h2><div class="details" style="text-align:left">' + NEU8 + '</div>',
          [{ text: 'Toll!', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }, { text: '📅 Kalender ansehen', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; zeigeTermine(); } }]);
      }
      if (STAND.daten.begruesst && STAND.daten.neuigkeiten6 && !STAND.daten.neuigkeiten7) {
        STAND.daten.neuigkeiten7 = true; STAND.daten.neuigkeiten8 = true; STAND.daten.neuigkeiten9 = true; STAND.speichere();
        modus = 'karte';
        KERN.zeigeKarte('mitte', '<h2>✨ Mehr Leben auf dem Hof!</h2><div class="details" style="text-align:left">' + NEU7 + '</div>',
          [{ text: 'Toll!', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }]);
      }
      if (STAND.daten.begruesst && !STAND.daten.neuigkeiten6) {
        STAND.daten.neuigkeiten2 = true; STAND.daten.neuigkeiten3 = true; STAND.daten.neuigkeiten4 = true; STAND.daten.neuigkeiten5 = true; STAND.daten.neuigkeiten6 = true; STAND.daten.neuigkeiten7 = true; STAND.daten.neuigkeiten8 = true; STAND.daten.neuigkeiten9 = true; STAND.speichere();
        modus = 'karte';
        KERN.zeigeKarte('mitte', '<h2>✨ Neu auf dem Pferdehof!</h2><div class="details" style="text-align:left">' +
          '• <b>⛈️ Gewitter:</b> Manchmal zieht ein Unwetter auf, auf dem Hof oder beim Ausritt. Dann schnell nach Hause und die Pferde in den Stall! Schlägt der Blitz in die Strohballen ein, holst du den <b>🚒 Löschschlauch</b> am Putzplatz und löschst das Feuer.<br>' +
          '• <b>🗺️ Radar und Landkarte:</b> Beim Ausritt zeigt der Radar oben rechts mit dem 🏡, wo es nach Hause geht. Antippen öffnet die Landkarte.<br>' +
          '• <b>⭐ Dein Pferd:</b> Du kümmerst dich jetzt nur noch um <b>' + meinPferd().def.name + '</b>. Die Box hat einen <b>goldenen Rahmen</b> und ein gelbes Schild. Die anderen Pferde versorgen die anderen Kinder vom Hof. Reiten darfst du trotzdem alle. In einer anderen Box kannst du mit dem Knopf ⭐ ein anderes Pferd zu deinem machen. Krank werden Pferde jetzt nur noch selten.<br>' +
          '• <b>Ausritt:</b> Im Süden ist ein neues <b>Tor ins Grüne</b>. Dahinter liegt eine riesige Landschaft mit Wäldern, Bergen, Feldern, einem Bach, einem Dorf und einer Windmühle. Unterwegs: Tiere, Slalom, Ringstechen, Wettreiten mit Lotte.<br>' +
          '• <b>Aufsteigen:</b> Mit einem Pferd an der Hand kannst du draußen aufsteigen (Knopf rechts unten). Schritt, Trab und Galopp wählst du mit den Knöpfen rechts unten. Unterwegs kannst du absteigen, führen und das <b>Pferd wechseln</b>.<br>' +
          '• <b>Mistgabel:</b> Sie lehnt westlich am Stall. Damit gabelst du Pferdeäpfel auf, wirfst sie in die Schubkarre und kippst sie am Misthaufen aus.<br>' +
          '• <b>Futterwagen:</b> Er steht in der Stallgasse. Im Vorratsraum beladen, dann alle Pferde nacheinander füttern.<br>' +
          '• <b>Putzen:</b> Pferde müssen jetzt von <b>beiden Seiten</b> sauber werden (🔄). Draußen gibt es einen <b>Putzplatz</b>, zum Beispiel für nach dem Ausritt.<br>' +
          '• <b>Dein Zimmer</b> ist viel gemütlicher: Bücher, Spieluhr und neue Sachen im Reitladen.<br>' +
          '• Das <b>Fohlen</b> siehst du beim Versorgen jetzt ganz nah. Und es tobt über die Weide!</div>',
          [{ text: 'Toll!', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }]);
      }
      if (modus === 'frei' && STAND.daten.begruesst) neuesKarte(); else if (!STAND.daten.begruesst) neuesKarte(true);
      if (!STAND.daten.begruesst) {
        STAND.daten.begruesst = true; STAND.daten.neuigkeiten8 = true; STAND.daten.neuigkeiten9 = true; STAND.daten.neuigkeiten2 = true; STAND.daten.neuigkeiten3 = true; STAND.daten.neuigkeiten4 = true; STAND.daten.neuigkeiten5 = true; STAND.daten.neuigkeiten6 = true; STAND.daten.neuigkeiten7 = true; STAND.speichere();
        modus = 'karte';
        KERN.zeigeKarte('mitte', '<h2>🏡 Willkommen auf dem Pferdehof!</h2><div class="details" style="text-align:left">' +
          '• Lauf mit den <b>Pfeiltasten</b> (oder WASD). Auf dem iPad: <b>Finger auflegen und ziehen</b>.<br>' +
          '• Im <b>Stall</b> wohnen sechs Pferde. <b>⭐ ' + meinPferd().def.name + '</b> ist dein Pferd, in der Box mit dem <b>goldenen Rahmen</b>. Geh hinein und <b>pflege</b> dein Pferd: abspritzen, striegeln, Hufe auskratzen, ausmisten, einstreuen. Um die anderen Pferde kümmern sich die anderen Kinder.<br>' +
          '• Im <b>Vorratsraum</b> gibt es Hafer, Heu und Möhren.<br>' +
          '• Leg deinem Pferd das <b>Halfter</b> an und führe es zum Trainingsplatz, Turnierplatz, zur Rennbahn, ins Gelände, in die Schrittmaschine, den Longierzirkel oder auf die Weide.<br>' +
          '• Für Siege und gute Pflege gibt es <b>Münzen</b> 🪙 für den <b>Reitladen</b>.<br>' +
          '• Auf der <b>Weide</b> wohnt ein <b>Fohlen</b>, östlich vom Stall sind <b>Tierärztin</b> und <b>Hufschmied</b>, am <b>Schwarzen Brett</b> gibt es Reitabzeichen.<br>' +
          '• Rechts sind die Knöpfe für die <b>Kamera</b> (drehen, zoomen, 🗺️ Übersicht) und die <b>📋 Aufgaben</b> für heute.<br>' +
          '• <b>Dein Zimmer</b> ist im Haus nördlich vom Stall. Wenn es Nacht wird, gehst du dort ins <b>Bett</b>.<br>' +
          '• Über den <b>Rand des Hofs</b> (in jede Richtung) geht es ins Grüne: Mit einem Pferd an der Hand kannst du draußen <b>aufsteigen</b> (Knopf rechts unten) und losreiten.</div>',
          [{ text: 'Los geht\'s', aktion: function () { KERN.schliesseKarte(); modus = 'frei'; } }]);
      }
      AUSREISSER.hofStart();
      DIEBSTAHL.hofStart();
      ZUCHT.hofStart();
      AUFZUCHT.hofStart();
      INSELGAESTE.hofStart();
      PAPA.hofStart();
      STALLBAU.hofStart();
    },
    schritt: schritt,
    // für js/verbund.js und den Ausritt: bauen ohne zu starten, die Szene, die Rolle als Gast, die gemeinsame Kamera
    vorbauen: function () { if (!gebaut && !baut) baue(); }, gebauteSzene: function () { return gebaut ? szene : null; },
    alsGast: alsGast, gastSchritt: gastSchritt, startbildAn: startbildAn, startbildSchritt: startbildSchritt, meinPferd: function () { return gebaut ? meinPferd() : null; }, leben: function () { return leben; }, gastWeite: function (m) { if (m) GAST_FIGUR = m; return GAST_FIGUR; }, kamZeiger: kamZeiger, kamGlatt: kamGlatt, kamGrenzen: kamGrenzen,
    aktion: function () { if (modus === 'frei' && aktion && aktion.tun) aktion.tun(); },
    tipp: function (e) { if (ZEIT.schnell()) { ZEIT.halt(''); return; } if (modus === 'tisch') buehne.tipp(e); else if (modus === 'frei' && aktion && aktion.tun) aktion.tun(); },
    zeiger: function (typ, e) { if (modus === 'pflege') PFLEGE.zeiger(typ, e); else if (modus !== 'tisch') kamZeiger(typ, e); else if (buehne.zeiger) buehne.zeiger(typ, e); },
    rad: function (delta) { if (modus !== 'pflege' && modus !== 'tisch') { kam.zd *= delta > 0 ? 1.12 : 0.89; kamGrenzen(); } },
    tasteGedrueckt: function (code) {
      if (code === 'KeyQ') kam.zw += Math.PI / 8; else if (code === 'KeyR') kam.zw -= Math.PI / 8;
      else if (code === 'NumpadAdd' || code === 'BracketRight' || code === 'KeyT') kam.zd *= 0.8;
      else if (code === 'NumpadSubtract' || code === 'Slash' || code === 'KeyG') kam.zd *= 1.25;
      else if (code === 'KeyM') { var w = kam.zd > 60; kam.zd = w ? KAM_START.d : KAM_WEIT.d; kam.ze = w ? KAM_START.e : KAM_WEIT.e; }
      kamGrenzen();
    },
    kamera3: function () { return kam; },
    zurueck: function () {
      if (modus === 'pflege') { PFLEGE.ende(); return; }
      if (modus === 'tisch') { buehne.abbruch(); return; }
      STAND.speichere(); KERN.insMenue();
    },
    verlaesst: function () { ZEIT.vergiss(); if (S.rad) { S.rad = false; S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true); S.figur.setzeHelm(false); S.figur.wurzel.rotation.z = 0; } REDEN.ende(); TISCH.abbruch(); MITHELFEN.abbruch(); PARTY.abbruch(); KELLER.abbruch(); GARTEN.abbruch(); GEBURTSTAG.abbruch(); REITSCHULE.verlasse(); HOFLEBEN.fohlenLos(); zeigeWerkzeug(null); setzeHinweis(null); if (modus === 'pflege') PFLEGE.ende(true); if (S.reitet) steigeAb(true); STAND.speichere(); },
    // für die Uhr (js/zeit.js)
    // für den Wegweiser (js/wegweiser.js), in Land-Metern
    wegIch: function () { return S ? { x: S.x, z: S.z - LAND.DZ, y: 0, ritt: !!S.reitet, szene: szene, hoehe: function () { return 0; }, zeigen: modus === 'frei' } : null; },
    modus: function () { return modus; }, fuerZeit: { karte: karte, frei: function () { KERN.schliesseKarte(); modus = 'frei'; } },
    // fuer die Pflege
    setzeModus: function (m) { modus = m; API.ohneKnueppel = m === 'pflege'; },
    setzeKamera: function (k) { kamFest = k; },
    zeigeWerkzeug: zeigeWerkzeug, setzeHinweis: setzeHinweis, zeigeZustand: zeigeZustand, zeigeSchmuck: zeigeSchmuck, nimm: nimm,
    steigeAuf: steigeAuf, steigeAb: steigeAb,
    fotoZiel: function () { var F = PAPA.fotoZiel(); if (F) return F; var P = S.fuehrt || S.reitet || (modus === 'pflege' ? PFLEGE.pferd() : null); return fotoPunkt.set(P ? (P.x + S.x) / 2 : S.x, 1.3, P ? (P.z + S.z) / 2 : S.z); },
    spielerin: function () { return S; }, meinZeichen: function () { return meinZeichen; }, kam: function () { return kam; }, pferde: function () { return pferde; }, boxen: function () { return boxen; }, bewuchs: function () { return HOF_BEWUCHS; }, orte: ORT
  };
  return API;
})();
