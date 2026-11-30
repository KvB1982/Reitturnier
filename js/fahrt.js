// ============================================================
//  PFERDEWAGEN UND GESTÜT  (Stufe 3, Teil 1)
//  Mit dem Geländewagen und dem Pferdeanhänger zum Gestüt Sonnenwiese.
//  1. Verladen: Das Pferd hat Angst vor der Rampe. Mit der Möhre locken, jeden Schritt loben,
//     Zeit lassen. Wer drängelt, macht es schlimmer.
//  2. Fahren: Selbst lenken. In Kurven langsam und nicht scharf bremsen, sonst wird das Pferd
//     im Anhänger unruhig („Ruhe im Anhänger“).
//  3. Gestüt: Frau Hollmann begrüßt dich, drei Hengste stehen auf ihren Koppeln.
//  4. Pferd wieder einladen und heimfahren.
//  Auf dem Hof stehen Wagen und Anhänger östlich der Zufahrt (FAHRT.baueHof, FAHRT.aktionen).
// ============================================================
var FAHRT = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var GESTUET = 'Gestüt Sonnenwiese';
  var LEITERIN = 'Frau Hollmann';
  var TEMPO_STRASSE = 16.7;          // m/s, das sind 60 km/h
  var TEMPO_WIESE = 6;               // neben der Straße holpert es
  var STRASSE_BREIT = 6.6;
  var RUHE_KURVE = 2.4;              // ab so viel Kurvenkraft (m/s²) wird das Pferd unruhig
  var RUHE_BREMSE = 4.5;             // ab so starkem Bremsen (m/s²) auch
  var RUHE_ERHOLT = 0.006;           // so viel Ruhe kommt je Sekunde ruhiger Fahrt zurück
  var MUT_SCHWELLE = 0.45;           // unter so viel Angst geht das Pferd einen Schritt
  var SCHRITTE = [6.4, 5.0, 3.6, 2.2, 0.8, -2.1];    // Abstand des Pferdes hinter dem Anhänger (negativ = drinnen)
  var RAMPE_LANG = 1.6, RAMPE_HOCH = 0.45;
  var VON_ZAUN = 3;                  // so nah muss man an ein Koppeltor heran

  // Die Hengste des Gestüts (Teil 2 sucht hier den Vater für das Fohlen aus)
  var HENGSTE = [
    { id: 'nordstern', name: 'Nordstern', fell: 'dunkel', farbe: 'Dunkelbrauner', alter: 9, tempo: 3, sprung: 3, ausdauer: 5,
      wesen: 'ruhig und klug', erbe: 'Fohlen von Nordstern sind meistens gelassen und lernen schnell. Sie werden oft gute Dressurpferde.' },
    { id: 'feuerfunke', name: 'Feuerfunke', fell: 'fuchs', farbe: 'Fuchs', alter: 7, tempo: 5, sprung: 3, ausdauer: 3,
      wesen: 'flink und neugierig', erbe: 'Fohlen von Feuerfunke sind schnell wie der Wind. Sie brauchen aber viel Bewegung und Geduld.' },
    { id: 'sandmann', name: 'Sandmann', fell: 'falbe', farbe: 'Falbe', alter: 11, tempo: 3, sprung: 5, ausdauer: 4,
      wesen: 'mutig und freundlich', erbe: 'Fohlen von Sandmann springen gern und haben vor nichts Angst. Ein bisschen verfressen sind sie auch.' }
  ];

  // Die Straße vom Hof zum Gestüt (Punkte x, z). Der Hof liegt bei 0, 0, das Gestüt im Norden.
  var STRASSE = [[0, -40], [0, -12], [0, 60], [14, 118], [62, 160], [108, 214], [112, 290], [74, 346], [62, 412], [86, 474], [150, 512], [214, 560], [230, 630], [230, 690], [230, 760]];
  var GH = { x: 230, z: 724 };                     // hier hält das Gespann im Gestüt
  var HOF_HALT = { x: 0, z: 10 };                  // und hier auf dem Hof
  var HOF = { x: 0, z: 0 };
  var HOF_GESPANN = { x: 29, z: -26.4, kurs: Math.PI };       // auf dem richtigen Hof: östlich der Zufahrt, Nase zur Landstraße

  // ---------- Zustand ----------
  var gebaut = false, szene, kamera, sonne, opt = {}, zeit = 0;
  var modus = 'aus', ort = 'hof', richtung = 'hin';      // ort: hof | gestuet
  var weg = [], WEG_DS = 2;                         // Punkte der Straße alle 2 m: { x, z, kurs }
  var baeume = [];
  var wagen, anhaenger, rampe, pferd, ich, leiterin, hengste = [], schildHollmann;
  var C = { x: 0, z: 0, kurs: 0, v: 0, lenk: 0, idx: 0, neben: 0 };
  var T = { kurs: 0, wackel: 0 };
  var ruhe = 1, ruheTief = 1, stampf = 0, stampfZeit = 0, aq = 0, vAlt = 0;
  var V = null;                                     // Verladen: { schritt, angst, laeuft, von, nach, t, gelobt, seit, streichelZeit }
  var I = { x: 0, z: 0, kurs: 0, tempo: 0, phase: 0 };   // die Spielerin zu Fuß
  var kamW = 0, kamZiel = new THREE.Vector3(), kamBlick = new THREE.Vector3(), hv = new THREE.Vector3();
  var hinweisAlt = null, aktuell = null, steuerGezeigt = false, gesehenHeute = {};
  var PF = { x: 263, z: 711, kurs: 0, phase: 0 };   // das eigene Pferd im Gästepaddock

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
  function baueWeg() {
    var kurve = new THREE.CatmullRomCurve3(STRASSE.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }), false, 'centripetal');
    var n = Math.round(kurve.getLength() / WEG_DS), pts = kurve.getSpacedPoints(n);
    weg = pts.map(function (p, i) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      return { x: p.x, z: p.z, kurs: Math.atan2(b.x - a.x, b.z - a.z) };
    });
  }
  // nächster Punkt der Straße (sucht nur in der Nähe des letzten Treffers)
  function naechster(x, z, start, weit) {
    var beste = start, bd = 1e9, a = Math.max(0, start - weit), b = Math.min(weg.length - 1, start + weit);
    for (var i = a; i <= b; i++) { var d = (weg[i].x - x) * (weg[i].x - x) + (weg[i].z - z) * (weg[i].z - z); if (d < bd) { bd = d; beste = i; } }
    return { i: beste, d: Math.sqrt(bd) };
  }
  // Index des Straßenpunkts, der einer Stelle am nächsten ist (ganze Straße)
  function indexBei(x, z) { return naechster(x, z, weg.length >> 1, weg.length).i; }
  // engster Kurvenradius der Straße (für den Test)
  function engsteKurve() {
    var r = 1e9, wo = 0;
    for (var i = 5; i < weg.length - 5; i++) {
      var dk = Math.abs(winkel(weg[i + 3].kurs - weg[i - 3].kurs));
      if (dk > 1e-4 && 6 * WEG_DS / dk < r) { r = 6 * WEG_DS / dk; wo = i; }
    }
    return { radius: Math.round(r), bei: wo * WEG_DS };
  }

  function baueStrasse() {
    var pos = [], idx = [], rand = [], ri = [], h = STRASSE_BREIT / 2;
    // gezeichnet wird nur bis zum Torbogen des Gestüts
    var bis = weg.length;
    for (var e = 0; e < weg.length; e++) if (weg[e].z > 699 && Math.abs(weg[e].x - GH.x) < 30) { bis = e + 1; break; }
    weg.slice(0, bis).forEach(function (p, i) {
      var nx = Math.cos(p.kurs), nz = -Math.sin(p.kurs);      // zur Seite
      pos.push(p.x + nx * h, 0.03, p.z + nz * h, p.x - nx * h, 0.03, p.z - nz * h);
      rand.push(p.x + nx * (h + 1.4), 0.02, p.z + nz * (h + 1.4), p.x + nx * h, 0.02, p.z + nz * h, p.x - nx * h, 0.02, p.z - nz * h, p.x - nx * (h + 1.4), 0.02, p.z - nz * (h + 1.4));
      if (i > 0) {
        var a = (i - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        var r = (i - 1) * 4;
        ri.push(r, r + 1, r + 4, r + 1, r + 5, r + 4, r + 2, r + 3, r + 6, r + 3, r + 7, r + 6);
      }
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    var asphalt = BAU.netz(g, 0x6a6a6a, szene); asphalt.castShadow = false;
    var g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(rand, 3)); g2.setIndex(ri); g2.computeVertexNormals();
    var bankett = BAU.netz(g2, 0xc9b48a, szene); bankett.castShadow = false;
    // weiße Striche in der Mitte (alle 12 m einer, eine einzige Form)
    var striche = [], d = new THREE.Object3D();
    for (var i = 3; i < weg.length - 3; i += 6) striche.push(weg[i]);
    var im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 4.5), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }), striche.length);
    striche.forEach(function (p, n) { d.position.set(p.x, 0.045, p.z); d.rotation.set(-Math.PI / 2, 0, -p.kurs); d.updateMatrix(); im.setMatrixAt(n, d.matrix); });
    szene.add(im);
    // Kurven-Schilder an den engen Stellen (rot-weiße Pfeile außen)
    for (var k = 8; k < weg.length - 8; k += 1) {
      var dk = winkel(weg[k + 4].kurs - weg[k - 4].kurs);
      if (Math.abs(dk) < 0.42 || (k % 12)) continue;
      var p = weg[k], aussen = dk > 0 ? -1 : 1, nx = Math.cos(p.kurs) * aussen, nz = -Math.sin(p.kurs) * aussen;
      var t = BAU.tafel(dk > 0 ? '◀◀' : '▶▶', 0.55, { grund: '#ffffff', farbe: '#d0021b', schrift: 60 });
      var pf = new THREE.Group(); pf.position.set(p.x + nx * (h + 2.2), 0, p.z + nz * (h + 2.2)); pf.rotation.y = p.kurs + Math.PI; szene.add(pf);
      t.position.y = 1.2; pf.add(t);
      BAU.walze(0.05, 0.05, 1.2, 0x9a9a9a, pf, 0, 0.6, 0.02, 6);
    }
  }

  // ---------- Bauen ----------
  function baue() {
    szene = new THREE.Scene();
    sonne = BAU.licht(szene, { schatten: 40, nebelNah: 140, nebelFern: 480 });
    kamera = REITEN.neueKamera();
    baueWeg();
    var wiese = BAU.netz(new THREE.PlaneGeometry(900, 1100), 0x6dbb52, szene, 120, 0, 380); wiese.rotation.x = -Math.PI / 2; wiese.castShadow = false;
    baueStrasse();
    // Felder in bunten Farben, nicht auf der Straße
    var zf = 7;
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    var FELD = [0xd8c25a, 0x9cbf4a, 0xb98a55, 0xc9d36a, 0x7fae46];
    for (var f = 0; f < 26; f++) {
      var fx = -150 + zuf() * 480, fz = -60 + zuf() * 840, fb = 40 + zuf() * 50, ft = 30 + zuf() * 50;
      var n = naechster(fx, fz, indexBei(fx, fz), 40);
      if (n.d < Math.max(fb, ft) * 0.75 + 8) continue;
      var feld = BAU.netz(new THREE.PlaneGeometry(fb, ft), FELD[f % FELD.length], szene, fx, 0.012, fz); feld.rotation.x = -Math.PI / 2; feld.rotation.z = zuf() * 0.6 - 0.3; feld.castShadow = false;
    }
    // Bäume: Gruppen am Wegrand und kleine Wäldchen, nie näher als 9 m an der Straße
    var liste = [];
    for (var b = 0; b < 230; b++) {
      var i = Math.floor(zuf() * weg.length), p = weg[i], seite = zuf() < 0.5 ? -1 : 1, ab = 10 + zuf() * (zuf() < 0.6 ? 25 : 120);
      var bx = p.x + Math.cos(p.kurs) * ab * seite + (zuf() - 0.5) * 8, bz = p.z - Math.sin(p.kurs) * ab * seite + (zuf() - 0.5) * 8;
      if (naechster(bx, bz, i, 30).d < 9) continue;
      if (Math.abs(bx - GH.x) < 55 && bz > GH.z - 40 && bz < GH.z + 50) continue;          // nicht ins Gestüt
      if (Math.abs(bx) < 30 && bz < 25 && bz > -40) continue;                              // nicht auf den Hof
      var gr = 0.9 + zuf() * 0.8;
      liste.push([bx, 0, bz, gr, zuf() < 0.3 ? 1 : 0]);
      baeume.push([bx, bz, 0.7 * gr]);
    }
    szene.add(BAU.wald(liste));
    baueHofEnde();
    baueGestuet();
    baueGespann();
    // die Spielerin zu Fuß
    ich = baueFigur(KERN.spieler().outfit, { helm: false });
    szene.add(ich.wurzel);
    gebaut = true;
  }

  // Das Stück vom eigenen Hof am Anfang der Straße
  function baueHofEnde() {
    var sand = BAU.netz(new THREE.PlaneGeometry(40, 34), 0xd9c9a3, szene, 0, 0.015, -14); sand.rotation.x = -Math.PI / 2; sand.castShadow = false;
    var stallAlt = [BAU.kasten(20, 5, 12, 0xb5533c, szene, -14, 2.5, -24)];
    MODELLE3D.setze('stall', szene, { x: -14, z: -26, masse: [21.8, 6.8, 16.4], statt: stallAlt });
    baeume.push([-14, -26, 10.5]);
    szene.add(BAU.zaun([[-20, 3], [-6, 3]], { hoehe: 1.1 }));
    szene.add(BAU.zaun([[6, 3], [20, 3]], { hoehe: 1.1 }));
    var s = BAU.wegweiser('🏡 Unser Pferdehof', { hoehe: 0.8, fuss: 1.6 }); s.position.set(-9, 0, 5); szene.add(s);
    var s2 = BAU.wegweiser('🐴 ' + GESTUET + ' ↑', { hoehe: 0.7, fuss: 1.5 }); s2.position.set(6.5, 0, 16); s2.rotation.y = Math.PI / 2; szene.add(s2);
  }

  function koppel(r, torSeite, torBei) {
    var x0 = r[0], z0 = r[1], x1 = r[2], z1 = r[3], teile = [];
    var ecken = { n: [[x0, z0], [x1, z0]], s: [[x0, z1], [x1, z1]], w: [[x0, z0], [x0, z1]], o: [[x1, z0], [x1, z1]] };
    ['n', 's', 'w', 'o'].forEach(function (k) {
      var a = ecken[k][0], b = ecken[k][1];
      if (k === torSeite) {
        if (k === 'w' || k === 'o') { teile.push([a, [a[0], torBei - 1.6]], [[a[0], torBei + 1.6], b]); }
        else { teile.push([a, [torBei - 1.6, a[1]]], [[torBei + 1.6, a[1]], b]); }
      } else teile.push([a, b]);
    });
    teile.forEach(function (t) { szene.add(BAU.zaun(t, { hoehe: 1.35, farbe: 0xf4f1e8 })); });
    var gras = BAU.netz(new THREE.PlaneGeometry(x1 - x0, z1 - z0), 0x62ae49, szene, (x0 + x1) / 2, 0.018, (z0 + z1) / 2); gras.rotation.x = -Math.PI / 2; gras.castShadow = false;
  }

  function baueGestuet() {
    var sand = BAU.netz(new THREE.PlaneGeometry(48, 50), 0xd9c9a3, szene, GH.x, 0.02, 724); sand.rotation.x = -Math.PI / 2; sand.castShadow = false;
    // Torbogen mit Schild
    var bogenAlt = [BAU.kasten(0.4, 4.4, 0.4, 0x7a4a2a, szene, GH.x - 3.4, 2.2, 698), BAU.kasten(0.4, 4.4, 0.4, 0x7a4a2a, szene, GH.x + 3.4, 2.2, 698), BAU.kasten(7.2, 0.5, 0.4, 0x7a4a2a, szene, GH.x, 4.3, 698)];
    MODELLE3D.setze('torbogen', szene, { x: GH.x, z: 698, vordreh: Math.PI / 2, masse: [7.6, 4.8, 0.7], statt: bogenAlt });
    var schild = BAU.tafel('🐴 ' + GESTUET, 0.62, { grund: '#fff5dc', farbe: '#7a3b12', schrift: 60 });
    schild.position.set(GH.x, 5.35, 697.5); schild.rotation.y = Math.PI; szene.add(schild);
    var schild2 = schild.clone(); schild2.position.z = 698.5; schild2.rotation.y = 0; szene.add(schild2);
    // Zaun um den Hof, vorn mit Lücke am Torbogen
    szene.add(BAU.zaun([[GH.x - 3.6, 698.6], [206, 698.6], [206, 700]], { hoehe: 1.2 }));
    szene.add(BAU.zaun([[GH.x + 3.6, 698.6], [254, 698.6], [254, 700]], { hoehe: 1.2 }));
    // Stall und Wohnhaus
    var stallAlt = [BAU.kasten(20, 5, 12, 0xb5533c, szene, GH.x, 2.5, 758)];
    MODELLE3D.setze('stall', szene, { x: GH.x, z: 758, dreh: Math.PI, masse: [21.8, 6.8, 16.4], statt: stallAlt });
    var hausAlt = [BAU.kasten(9, 6, 10, 0xe9dcc3, szene, 268, 3, 740)];
    MODELLE3D.setze('wohnhaus', szene, { x: 268, z: 740, dreh: -Math.PI / 2, masse: [9.9, 6.6, 10.2], statt: hausAlt });
    MODELLE3D.setze('heurund', szene, { x: 212, z: 746, hoehe: 1.45 });
    MODELLE3D.setze('heurund', szene, { x: 214.2, z: 744.4, hoehe: 1.45 });
    MODELLE3D.setze('wassertrog', szene, { x: 250, z: 744, dreh: Math.PI / 2, masse: [1.0, 0.75, 2.3] });
    MODELLE3D.setze('busch', szene, { x: 252, z: 701.5, hoehe: 1.4 });
    MODELLE3D.setze('busch', szene, { x: 208, z: 701.5, hoehe: 1.4 });
    // drei Hengst-Koppeln im Westen, die Gästekoppel im Osten
    HENGSTE.forEach(function (h, i) {
      var z0 = 702 + i * 15, r = [190, z0, 204, z0 + 12];
      koppel(r, 'o', z0 + 6);
      var s = BAU.wegweiser(h.name, { hoehe: 0.5, fuss: 1.1 }); s.position.set(205.3, 0, z0 + 2.2); s.rotation.y = Math.PI / 2; szene.add(s);
      var tier = HERDE.bauePferd({ fell: h.fell, saat: 40 + i });
      tier.setzeZaum(false); tier.setzeSattel(false);
      tier.wurzel.scale.setScalar(1.06);           // Hengste sind etwas größer
      szene.add(tier.wurzel);
      hengste.push({ def: h, tier: tier, r: r, x: (r[0] + r[2]) / 2, z: z0 + 6, kurs: i, ziel: null, warte: 1 + i * 2, phase: 0, tor: [204, z0 + 6] });
    });
    koppel([256, 704, 270, 718], 'w', 711);
    var sg = BAU.wegweiser('Gästekoppel', { hoehe: 0.5, fuss: 1.1 }); sg.position.set(254.7, 0, 706); sg.rotation.y = -Math.PI / 2; szene.add(sg);
    // Frau Hollmann
    leiterin = baueFigur({ jacke: '#2e6b4f', hose: '#d9c9a3', stiefel: '#2a1c12', haare: '#a8a8a8', frisur: 'dutt', art: 'frau' }, { helm: false });
    leiterin.wurzel.position.set(GH.x + 6, 0, 717); leiterin.wurzel.rotation.y = -1.2; szene.add(leiterin.wurzel);
    schildHollmann = BAU.schwebeText(LEITERIN, 0.3, { schrift: 40 }); schildHollmann.position.y = 1.95; leiterin.wurzel.add(schildHollmann);
    // Bäume um das Gestüt
    var rund = [[196, 690], [186, 712], [184, 738], [200, 762], [262, 690], [276, 704], [282, 722], [258, 762], [214, 770], [246, 772]];
    szene.add(BAU.wald(rund.map(function (p, i) { return [p[0], 0, p[1], 1.1 + (i % 3) * 0.2, i % 4 === 1 ? 1 : 0]; })));
  }

  // ---------- Geländewagen und Anhänger ----------
  function baueGespann() {
    wagen = new THREE.Group(); szene.add(wagen);
    var wAlt = [BAU.kasten(1.9, 1.0, 4.3, 0x2f5a3a, wagen, 0, 0.9, 0), BAU.kasten(1.7, 0.75, 2.2, 0x2f5a3a, wagen, 0, 1.75, -0.4), BAU.kasten(1.6, 0.5, 0.05, 0x7fb6d9, wagen, 0, 1.8, 0.72)];
    [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]].forEach(function (r) { var rad = BAU.walze(0.4, 0.4, 0.3, 0x222222, wagen, r[0], 0.4, r[1], 12); rad.rotation.z = Math.PI / 2; wAlt.push(rad); });
    MODELLE3D.setze('gelaendewagen', wagen, { vordreh: -Math.PI / 2, masse: [2.0, 2.2, 4.4], statt: wAlt });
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
    C.x = x; C.z = z; C.kurs = kurs; C.v = 0; C.lenk = 0; T.kurs = kurs; T.wackel = 0;
    zeigeGespann();
  }
  function kupplung() { var f = vorne(C.kurs); return { x: C.x - f.x * 2.25, z: C.z - f.z * 2.25 }; }
  function anhaengerMitte() { var k = kupplung(), f = vorne(T.kurs); return { x: k.x - f.x * 2.3, z: k.z - f.z * 2.3 }; }
  function heck() { var m = anhaengerMitte(), f = vorne(T.kurs); return { x: m.x - f.x * 2.3, z: m.z - f.z * 2.3 }; }
  function zeigeGespann() {
    wagen.position.set(C.x, 0, C.z); wagen.rotation.y = C.kurs;
    var m = anhaengerMitte();
    anhaenger.position.set(m.x, 0, m.z); anhaenger.rotation.y = T.kurs;
    anhaenger.rotation.z = Math.sin(zeit * 23) * T.wackel * 0.025;
  }

  // ---------- Verladen ----------
  // ein Ort hinter dem Anhänger, d Meter hinter dem Heck (negativ = im Anhänger)
  function hinter(d) { var h = heck(), f = vorne(T.kurs); return { x: h.x - f.x * d, z: h.z - f.z * d, y: d < -0.3 ? RAMPE_HOCH : Math.max(0, RAMPE_HOCH * (1 - d / RAMPE_LANG)) }; }
  function beginneVerladen(woher) {
    var g = daten();
    modus = 'verladen';
    stelleRampe(1);
    var angst = woher === 'hof' ? (g.verladen >= 3 ? 0.4 : 0.55) : 0.42;
    V = { schritt: 0, angst: angst, laeuft: 0, von: SCHRITTE[0], nach: SCHRITTE[0], gelobt: true, seit: 9, streichelZeit: 0, drueck: 0, zurueck: false, fertig: 0, schnauben: 2 };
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
    kamZiel.set(mitte.x - f.x * 5 - sk.x * 9, 4.2, mitte.z - f.z * 5 - sk.z * 9);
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
    C.idx = indexBei(C.x, C.z);
    ruhe = 1; ruheTief = 1; stampf = 0; vAlt = 0; aq = 0;
    kamera.userData.sprung = true;
    SOUND.spiel('klick', 0.6);
    if (!steuerGezeigt) {
      steuerGezeigt = true;
      modus = 'karte';
      KERN.zeigeKarte('mitte', '<h2>🚙 Losfahren</h2><div class="details"><b>↑</b> Gas, <b>↓</b> bremsen, <b>← →</b> lenken.<br><b>iPad / iPhone:</b> Finger nach oben schieben = Gas, nach unten = bremsen, zur Seite = lenken.<br><br>' +
        'Fahr vorsichtig! In engen Kurven langsam und nicht plötzlich bremsen. Dann bleibt ' + esc(name()) + ' im Anhänger ruhig.</div>',
        [{ text: 'Los geht\'s', aktion: function () { KERN.schliesseKarte(); modus = 'fahrt'; } }]);
    }
  }
  function fahrtSchritt(dt) {
    var gas = REITEN.gas(), lenk = REITEN.lenkung();
    var imZiel = richtung === 'hin' ? C.z > 700 && Math.abs(C.x - GH.x) < 26 : C.idx < 30 && C.z < 34;
    if (imZiel) {
      // in die Einfahrt: der Wagen rollt von selbst bis zum Halteplatz
      var halt = richtung === 'hin' ? GH : HOF_HALT, rest = Math.hypot(halt.x - C.x, halt.z - C.z);
      var soll = Math.atan2(halt.x - C.x, halt.z - C.z);
      if (rest > 0.6) C.kurs += winkel(soll - C.kurs) * Math.min(1, dt * 2);
      var vz = Math.min(Math.max(0, C.v), Math.sqrt(2 * 1.8 * Math.max(0, rest - 0.4)));
      C.v = Math.max(0, C.v - Math.max(0, C.v - vz) * Math.min(1, dt * 4));
      if (rest < 1.2 || C.v < 0.05) C.v = Math.max(0, C.v - 3 * dt);
      if (C.v < 0.03 && rest < 6) { C.v = 0; angekommen(); }
    } else {
      // Lenkung: je schneller, desto weniger Einschlag
      var maxLenk = 0.52 - 0.36 * Math.min(1, Math.abs(C.v) / TEMPO_STRASSE);
      C.lenk += (lenk * maxLenk - C.lenk) * Math.min(1, dt * 4);
      var n = naechster(C.x, C.z, C.idx, 25); C.idx = n.i; C.neben = n.d;
      var vmax = n.d > STRASSE_BREIT / 2 + 1.2 ? TEMPO_WIESE : TEMPO_STRASSE;
      var a;
      if (gas > 0.05) a = C.v < -0.1 ? 7 : 3.2 * gas * Math.max(0, 1 - C.v / vmax);
      else if (gas < -0.05) a = C.v > 0.2 ? -7.5 * -gas : -2 * -gas * (C.v > -3 ? 1 : 0);
      else a = -0.7 * Math.sign(C.v);
      if (C.v > vmax) a = Math.min(a, -3);
      C.v += a * dt;
      if (Math.abs(C.v) < 0.05 && Math.abs(gas) < 0.05) C.v = 0;
    }
    var f = vorne(C.kurs), dreh = C.v / 2.8 * Math.tan(imZiel ? 0 : C.lenk);
    if (!imZiel) C.kurs += dreh * dt;
    C.x += f.x * C.v * dt; C.z += f.z * C.v * dt;
    // Bäume und Rand der Welt
    for (var b = 0; b < baeume.length; b++) {
      var B = baeume[b], dx = C.x - B[0], dz = C.z - B[1], dd = Math.hypot(dx, dz), r = B[2] + 1.3;
      if (dd < r && dd > 0.01) { C.x = B[0] + dx / dd * r; C.z = B[1] + dz / dd * r; if (Math.abs(C.v) > 2) { ruhe -= 0.12; stampfen(); KERN.klang('abwurf'); } C.v *= 0.3; }
    }
    C.x = Math.max(-150, Math.min(380, C.x)); C.z = Math.max(-40, Math.min(770, C.z));
    // Anhänger zieht hinterher
    T.kurs += C.v / 3.6 * Math.sin(winkel(C.kurs - T.kurs)) * dt;
    var knick = winkel(C.kurs - T.kurs);
    if (Math.abs(knick) > 1.1) T.kurs = C.kurs - Math.sign(knick) * 1.1;
    // Ruhe im Anhänger: Kurvenkraft und starkes Bremsen
    aq += (Math.abs(C.v * dreh) - aq) * Math.min(1, dt * 5);
    var bremsen = Math.max(0, (vAlt - C.v) / Math.max(dt, 0.001)); vAlt = C.v;
    var vorher = ruhe;
    if (aq > RUHE_KURVE) ruhe -= (aq - RUHE_KURVE) * 0.055 * dt;
    if (bremsen > RUHE_BREMSE && C.v > 0) ruhe -= (bremsen - RUHE_BREMSE) * 0.02 * dt;
    if (C.neben > STRASSE_BREIT / 2 + 1.2 && Math.abs(C.v) > 2.5) ruhe -= 0.025 * dt * Math.abs(C.v) / 6;
    if (ruhe === vorher) ruhe += RUHE_ERHOLT * dt;
    ruhe = Math.max(0, Math.min(1, ruhe));
    ruheTief = Math.min(ruheTief, ruhe);
    if (ruhe < vorher - 0.004 * dt * 60 && stampfZeit <= 0) stampfen();
    stampfZeit = Math.max(0, stampfZeit - dt);
    T.wackel = Math.max(0, T.wackel - dt * 1.5);
    zeigeGespann();
    // Motor
    SOUND.schleife('traktor', 0.12 + 0.3 * Math.min(1, Math.abs(C.v) / TEMPO_STRASSE));
    // Kamera hinter dem Gespann
    if (API.test.kamFest) kamStellen(dt);
    else { REITEN.folge(kamera, { x: C.x, y: 0, z: C.z, kurs: C.kurs, luft: 0 }, dt, { hinten: 14.5, hoch: 6.6, vor: 10 }); kamZiel.copy(kamera.position); hv.copy(kamera.userData.blick); }
    sonne.folge(C.x, 0, C.z);
    var noch = richtung === 'hin' ? (weg.length - 1 - C.idx) * WEG_DS - 66 : C.idx * WEG_DS - 60;
    KERN.setzeHud(REITEN.kachel('Tempo', Math.round(Math.abs(C.v) * 3.6) + ' km/h') + REITEN.kachel('Ruhe im Anhänger', REITEN.messer(ruhe), ruhe < 0.35 ? 'warn' : '') +
      REITEN.kachel('Noch', Math.max(0, Math.round(noch)) + ' m'));
    setzeHinweis(imZiel ? null : C.neben > STRASSE_BREIT / 2 + 1.2 ? 'Zurück auf die Straße! Auf der Wiese holpert es.' : aq > RUHE_KURVE ? '🐴 Langsamer in der Kurve!' : null);
  }
  function stampfen() {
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
    if (g[feld] !== heute) { g[feld] = heute; lohn = STAND.belohne(2 + st * 2, richtung === 'hin' ? 'Fahrt zum Gestüt' : 'Fahrt nach Hause'); }
    else lohn = '<div class="details"><small>Münzen für diese Fahrt gibt es nur einmal am Tag.</small></div>';
    if (richtung === 'hin') g.besuche++;
    STAND.speichere();
    KERN.klang(st >= 2 ? 'gut' : 'knapp');
    var lob = st === 3 ? name() + ' ist ganz entspannt angekommen. Toll gefahren!' : st === 2 ? name() + ' ist ein bisschen durchgeschüttelt, aber zufrieden.' :
      st === 1 ? name() + ' ist ganz verschwitzt vor Aufregung. Nächstes Mal langsamer durch die Kurven!' : name() + ' zittert vor Aufregung. Im Anhänger kann sich ein Pferd nirgends festhalten. Fahr ganz langsam und vorsichtig!';
    KERN.setzeHud(''); setzeHinweis(null);
    if (richtung === 'hin') {
      KERN.zeigeKarte('mitte', '<div class="klein">Angekommen</div><h2>🐴 ' + GESTUET + '</h2><div class="details">Ruhe im Anhänger: ' + sterne3(st) + '<br>' + esc(lob) + '</div>' + lohn,
        [{ text: 'Aussteigen', aktion: function () { KERN.schliesseKarte(); ausladen(); } }]);
    } else {
      HOFTAG.vergeht(1);
      KERN.zeigeKarte('mitte', '<div class="klein">Wieder zu Hause</div><h2>🏡 Gut angekommen!</h2><div class="details">Ruhe im Anhänger: ' + sterne3(st) + '<br>' + esc(lob) + '</div>' + lohn,
        [{ text: REITEN.heimText(opt), aktion: function () { var o = opt; modus = 'aus'; REITEN.heim(o, { art: 'fahrt', pferdId: o.pferd && o.pferd.id }); } }]);
    }
  }

  // ---------- Im Gestüt zu Fuß ----------
  function ausladen() {
    modus = 'gestuet';
    stelleRampe(0);
    pferd.wurzel.visible = true; ich.wurzel.visible = true;
    PF.x = 263; PF.z = 711; PF.kurs = -0.6;
    pferd.wurzel.position.set(PF.x, 0, PF.z); pferd.wurzel.rotation.y = PF.kurs; pferd.koerper.rotation.set(0, 0, 0);
    pferd.setzeZaum(false);
    var l = vorne(C.kurs + Math.PI / 2);
    I.x = C.x + l.x * 1.8; I.z = C.z + l.z * 1.8; I.kurs = C.kurs + Math.PI / 2; I.tempo = 0;
    kamW = C.kurs + Math.PI * 1.1; kamera.userData.sprung = true;
    document.body.className = 'im-welt welt-fahrt mit-lenken mit-tempo';
    KERN.meldung(name() + ' darf sich auf der Gästekoppel ausruhen.', 'gut');
  }
  function stossRechteck(o, r, rad) {
    var nx = Math.max(r[0], Math.min(r[2], o.x)), nz = Math.max(r[1], Math.min(r[3], o.z)), dx = o.x - nx, dz = o.z - nz, d = Math.hypot(dx, dz);
    if (d < rad) { if (d > 1e-4) { o.x = nx + dx / d * rad; o.z = nz + dz / d * rad; } else o.x = r[0] - rad; }
  }
  function gestuetSchritt(dt) {
    var t = KERN.taste, w = KERN.wisch;
    var sx = (t.rechts ? 1 : 0) - (t.links ? 1 : 0) - w.lenk, sz = (t.langsamer ? 1 : 0) - (t.schneller ? 1 : 0) - w.hoch;
    var kc = Math.cos(kamW), ks = Math.sin(kamW), ex = sx * kc + sz * ks, ez = -sx * ks + sz * kc, st = Math.min(1, Math.hypot(ex, ez));
    I.tempo += (st * 4.2 - I.tempo) * Math.min(1, dt * 10);
    if (st > 0.05) {
      I.kurs += winkel(Math.atan2(ex, ez) - I.kurs) * Math.min(1, dt * 12);
      I.x += ex / st * I.tempo * dt * Math.min(1, st * 1.2); I.z += ez / st * I.tempo * dt * Math.min(1, st * 1.2);
      I.phase += I.tempo * dt * 4.2;
    }
    I.x = Math.max(206.4, Math.min(253.6, I.x)); I.z = Math.max(699.6, Math.min(748.5, I.z));
    var f = vorne(C.kurs), m = anhaengerMitte();
    stossRechteck(I, [C.x - 1.05, C.z - 2.25, C.x + 1.05, C.z + 2.25], 0.35);
    stossRechteck(I, [m.x - 1.0, m.z - 2.3, m.x + 1.0, m.z + 2.3], 0.35);
    stossRechteck(I, [210.8, 743, 215.6, 747.6], 0.35);
    ich.gehe(I.phase, Math.min(1, I.tempo / 3.5)); ich.setzePose('steh'); ich.bewege(dt);
    ich.wurzel.position.set(I.x, 0, I.z); ich.wurzel.rotation.y = I.kurs;
    // das eigene Pferd grast
    pferd.bewege('steh', 0, 0, -1, dt); pferd.setzeKopfTief(0.9);
    // Frau Hollmann schaut her
    var lx = leiterin.wurzel.position.x, lz = leiterin.wurzel.position.z;
    leiterin.wurzel.rotation.y += winkel(Math.atan2(I.x - lx, I.z - lz) - leiterin.wurzel.rotation.y) * Math.min(1, dt * 3);
    leiterin.bewege(dt);
    // Was kann man hier tun?
    aktuell = null;
    var amLeiterin = Math.hypot(I.x - lx, I.z - lz) < 2.6, amPferd = Math.hypot(I.x - 255, I.z - 711) < VON_ZAUN;
    if (amLeiterin) aktuell = { text: '💬 Mit ' + LEITERIN + ' reden', tun: redeLeiterin };
    else if (amPferd) aktuell = { text: '🚚 ' + name() + ' holen und heimfahren', tun: heimfahren };
    else hengste.forEach(function (H) { if (!aktuell && Math.hypot(I.x - H.tor[0], I.z - H.tor[1]) < VON_ZAUN + 1) aktuell = { text: '🔎 ' + H.def.name + ' ansehen', tun: function () { zeigeHengst(H); } }; });
    KERN.setzeAktion(aktuell ? aktuell.text : null);
    var g = daten(), offen = HENGSTE.filter(function (h) { return !gesehenHeute[h.id]; }).length;
    setzeHinweis(aktuell ? null : opt.pferd && ZUCHT.imGestuet(opt.pferd.id) ? 'Geh zu ' + LEITERIN + ' neben dem Wagen. Mit ihr suchst du einen Hengst für ' + name() + ' aus.' : !g.hollmann ? LEITERIN + ' wartet neben dem Wagen. Geh zu ihr und sag Hallo!' : offen ? 'Schau dir die Hengste auf den Koppeln im Westen an. Geh dazu an ein Koppeltor.' : name() + ' steht auf der Gästekoppel im Osten. Hol ' + name() + ', wenn du heimfahren willst.');
    KERN.setzeHud(REITEN.kachel('Hengste', (HENGSTE.length - offen) + ' / ' + HENGSTE.length + ' angesehen'));
    // Kamera wie beim Ausritt zu Fuß
    var c = Math.cos(0.5), kd = 8;
    kamW += winkel(I.kurs + Math.PI - kamW) * Math.min(1, dt * (I.tempo > 1 ? 0.9 : 0));
    kamZiel.set(I.x + Math.sin(kamW) * c * kd, 1 + Math.sin(0.5) * kd, I.z + Math.cos(kamW) * c * kd);
    hv.set(I.x, 1.1, I.z);
    kamStellen(dt);
    sonne.folge(I.x, 0, I.z);
  }
  function hengsteSchritt(dt) {
    hengste.forEach(function (H) {
      var r = H.r, v = 0;
      if (H.warte > 0) { H.warte -= dt; if (H.warte <= 0) H.ziel = [r[0] + 1.8 + Math.random() * (r[2] - r[0] - 3.6), r[1] + 1.8 + Math.random() * (r[3] - r[1] - 3.6)]; }
      else if (H.ziel) {
        var dx = H.ziel[0] - H.x, dz = H.ziel[1] - H.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { H.ziel = null; H.warte = 4 + Math.random() * 7; }
        else { var soll = Math.atan2(dx, dz); H.kurs += winkel(soll - H.kurs) * Math.min(1, dt * 2.5); v = 1.1; H.x += Math.sin(H.kurs) * v * dt; H.z += Math.cos(H.kurs) * v * dt; }
      }
      H.phase += v * dt * Math.PI * 2 / 1.9;
      H.tier.bewege(v > 0 ? 'schritt' : 'steh', H.phase, v > 0 ? 1 : 0, -1, dt);
      H.tier.setzeKopfTief(v > 0 ? 0 : 0.9);
      H.tier.wurzel.position.set(H.x, 0, H.z); H.tier.wurzel.rotation.y = H.kurs;
    });
  }
  function zeigeHengst(H) {
    var h = H.def, g = daten(), lohn = '';
    gesehenHeute[h.id] = true;
    I.kurs = Math.atan2(H.x - I.x, H.z - I.z); kamW = I.kurs + Math.PI;          // zum Hengst schauen
    g.hengste[h.id] = true;
    if (!g.lohnHengste && HENGSTE.every(function (x) { return g.hengste[x.id]; })) { g.lohnHengste = true; lohn = STAND.belohne(5, 'alle drei Hengste kennengelernt'); }
    STAND.speichere();
    if (!SOUND.spiel('wiehern', 0.35, 0.95)) KERN.ton(600, 0.3, 'sawtooth', 0.04);
    modus = 'karte';
    KERN.zeigeKarte('mitte', '<div class="klein">Hengst im ' + GESTUET + '</div><h2>🐴 ' + h.name + '</h2><div class="details">' + h.farbe + ', ' + h.alter + ' Jahre, ' + h.wesen +
      '<br>Tempo ' + sterne(h.tempo) + ' · Springen ' + sterne(h.sprung) + ' · Ausdauer ' + sterne(h.ausdauer) + '<br><br>' + esc(h.erbe) +
      '<br><small>Hengste kann man nur über den Zaun ansehen. Sie sind stark und manchmal ungestüm.</small></div>' + lohn,
      [{ text: 'Schön!', aktion: function () { KERN.schliesseKarte(); modus = 'gestuet'; } }]);
  }
  // Was Frau Hollmann sagt, steht in REDEN.SAETZE.hollmann (js/reden.js) – dort holt das Vorlese-Werkzeug die Sätze ab.
  var GESPRAECH = [
    { frage: 'Was ist ein Gestüt?', name: 'gestuet' },
    { frage: 'Wer sind die drei Pferde dort drüben?', name: 'hengste' },
    { frage: 'Kann es bei uns auch ein Fohlen geben?', name: 'fohlen' }
  ];
  function redeLeiterin() {
    var g = daten();
    modus = 'karte';
    // name = welcher Satz; mit Vorlesen an spricht Frau Hollmann ihn (Lottes Stimme, Aufnahme in sprache/hollmann/)
    function zeige(name) {
      var text = REDEN.SAETZE.hollmann[name];
      REDEN.liesVor(text, name, 'hollmann');
      var knoepfe = GESPRAECH.map(function (G) { return { text: G.frage, klasse: 'zweit', aktion: function () { zeige(G.name); } }; });
      if (opt.pferd && ZUCHT.imGestuet(opt.pferd.id)) knoepfe.unshift({ text: '🍼 Einen Hengst für ' + opt.pferd.name + ' aussuchen', aktion: waehleHengst });
      knoepfe.push({ text: 'Tschüss!', aktion: function () { REDEN.liesVor('', '', 'hollmann'); KERN.schliesseKarte(); modus = 'gestuet'; } });
      KERN.zeigeKarte('mitte', '<div class="klein">' + LEITERIN + '</div><div class="details" style="font-size:1.05em">„' + esc(text) + '“</div>', knoepfe);
    }
    var erst = !g.hollmann;
    g.hollmann = true; STAND.speichere();
    zeige(!erst ? 'wieder' : sterneVon(ruheTief) >= 2 ? 'hallo_ruhig' : 'hallo_aufgeregt');
  }
  // Teil 2 (js/zucht.js): Mit einer Stute, die ein Fohlen bekommen soll, sucht man hier den Vater aus.
  function waehleHengst() {
    var text = REDEN.SAETZE.hollmann.hengst_wahl;
    REDEN.liesVor(text, 'hengst_wahl', 'hollmann');
    KERN.zeigeKarte('mitte', '<div class="klein">' + LEITERIN + '</div><div class="details">„' + esc(text) + '“<br><br>' +
      HENGSTE.map(function (h) { return '<b>' + h.name + '</b> (' + h.farbe + '): Tempo ' + sterne(h.tempo) + ' · Springen ' + sterne(h.sprung) + ' · Ausdauer ' + sterne(h.ausdauer) + '<br><small>' + esc(h.erbe) + '</small>'; }).join('<br>') + '</div>',
      HENGSTE.map(function (h) {
        return { text: '🐴 ' + h.name, aktion: function () {
          ZUCHT.decke(h.id);
          var t2 = REDEN.SAETZE.hollmann.hengst_gewaehlt;
          REDEN.liesVor(t2, 'hengst_gewaehlt', 'hollmann');
          KERN.klang('perfekt');
          KERN.zeigeKarte('mitte', '<div class="klein">' + LEITERIN + '</div><h2>🍼 ' + h.name + ' und ' + esc(name()) + '</h2><div class="details">„' + esc(t2) + '“<br><br><small>Auf dem Hof hängt ab jetzt ein Kalender in der Stallgasse. Dort steht, was du bis zur Geburt tun kannst.</small></div>',
            [{ text: 'Toll!', aktion: function () { REDEN.liesVor('', '', 'hollmann'); KERN.schliesseKarte(); modus = 'gestuet'; } }]);
        } };
      }).concat([{ text: 'Ich überlege noch', klasse: 'zweit', aktion: function () { REDEN.liesVor('', '', 'hollmann'); KERN.schliesseKarte(); modus = 'gestuet'; } }]));
  }
  function heimfahren() {
    richtung = 'heim';
    stelleGespann(GH.x, 716, Math.PI);           // Frau Hollmann hat das Gespann schon umgedreht
    KERN.meldung(LEITERIN + ' hat den Wagen schon für dich gewendet.', 'gut');
    pferd.setzeZaum(true, false); pferd.setzeKopfTief(0);
    beginneVerladen('gestuet');
  }

  // ---------- Schleife ----------
  function schritt(dt, z) {
    zeit = z;
    if (modus === 'aus') return;
    hengsteSchritt(dt);
    leiterin.bewege(dt);
    if (modus === 'verladen') verladenSchritt(dt);
    else if (modus === 'fahrt') fahrtSchritt(dt);
    else if (modus === 'gestuet') gestuetSchritt(dt);
    else if (modus === 'karte' && !V) { zeigeGespann(); if (ich.wurzel.visible) { ich.bewege(dt); } }
    else if (modus === 'karte' && V) { zeigeGespann(); }
    if (modus === 'karte' || modus === 'ankunft') { kamStellen(dt); }
  }

  // ---------- Hof: Wagen und Anhänger stehen östlich der Zufahrt ----------
  var HOF_ORT = null;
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
    var r = BAU.kasten(1.56, RAMPE_LANG, 0.07, 0x8a8f96, a, 0, RAMPE_HOCH + RAMPE_LANG / 2, -2.33);
    r.castShadow = true;
    var hx = ax - f.x * 2.3, hz = az - f.z * 2.3;            // Heck
    HOF_ORT = { x: hx - f.x * 1.4, z: hz - f.z * 1.4 };
    ctx.waende.push([G.x - 1.1, G.z - 2.3, G.x + 1.1, hz + 0.05]);        // gilt so, weil das Gespann nach Norden schaut
    var sch = BAU.wegweiser('🚚 Zum ' + GESTUET, { hoehe: 0.55, fuss: 1.2 }); sch.position.set(G.x + 2.4, 0, hz + 1.2); sch.rotation.y = -Math.PI / 2; s.add(sch);
    ctx.ORT.fahrt = { tor: [HOF_ORT.x - 0.6, HOF_ORT.z + 0.6] };       // hier steht man nach der Heimfahrt
  }
  // Was kann man am Anhänger tun? starte() fährt los (vom Hof aus über losreiten)
  function aktionen(vor, S, P, starte) {
    if (!HOF_ORT || S.reitet) return;
    var x = HOF_ORT.x, z = HOF_ORT.z, r = 3;
    if (Math.hypot(S.x - x, S.z - z) > r) return;
    if (!P) { vor(x, z, r, null, null, 'Mit dem Pferdeanhänger kannst du ein Pferd zum ' + GESTUET + ' fahren. Führe ein Pferd hierher.'); return; }
    var std = KALENDER.stunde();
    if (typeof HOFLEBEN !== 'undefined' && HOFLEBEN.krank(P)) vor(x, z, r, null, null, P.def.name + ' ist krank und bleibt heute zu Hause. Die Tierärztin steht östlich vom Stall.');
    else if (ZUCHT.schont(P)) vor(x, z, r, null, null, P.def.name + ' wird geschont und fährt jetzt nicht mit dem Anhänger.');
    else if (WETTER.gewitter()) vor(x, z, r, null, null, 'Bei Gewitter fährt niemand mit dem Anhänger los.');
    else if (std < 8 || std >= 17) vor(x, z, r, null, null, 'Das Gestüt hat von 8 bis 17 Uhr geöffnet. Morgen wieder!');
    else vor(x, z, r, '🚚 Mit ' + P.def.name + ' zum Gestüt fahren', starte);
  }

  // ---------- Welt ----------
  var API = {
    titel: '🚚 Pferdewagen', musik: 'ausritt',          // unterwegs läuft die Gitarre vom Ausritt
    start: function (o) {
      opt = o || {};
      if (!gebaut) baue();
      API.szene = szene; API.kamera = kamera;
      KERN.betrete(API);
      ich.setzeOutfit && ich.setzeOutfit(KERN.spieler().outfit);
      if (opt.pferd && opt.pferd.fell) pferd.setzeFell(opt.pferd.fell);
      pferd.setzeZaum(true, false);
      gesehenHeute = {};
      richtung = 'hin'; ruhe = 1; ruheTief = 1;
      stelleGespann(0, 10, 0);
      modus = 'karte';
      var neu = daten().besuche === 0;
      KERN.zeigeKarte('mitte', '<div class="klein">Ausflug</div><h2>🚚 Ab zum ' + GESTUET + '</h2><div class="details">' +
        (neu ? 'Im ' + GESTUET + ' wohnen drei Hengste, und ' + LEITERIN + ' erklärt dir, wie Pferdezucht geht.<br><br>' : '') +
        'Zuerst muss ' + esc(name()) + ' in den Anhänger. Viele Pferde haben Angst vor der dunklen Rampe.<br>' +
        '🥕 <b>Locken</b> (Leertaste oder tippen), wenn ' + esc(name()) + ' sich traut. 👍 <b>Loben</b> nach jedem Schritt. 🤚 <b>Streicheln</b> und Zeit lassen beruhigt.<br><b>Drängeln macht es schlimmer!</b></div>',
        [{ text: 'Los geht\'s', aktion: function () { KERN.schliesseKarte(); beginneVerladen('hof'); } },
         { text: REITEN.heimText(opt), klasse: 'zweit', aktion: function () { var o2 = opt; modus = 'aus'; REITEN.heim(o2, null); } }]);
      kamZiel.set(-7, 3.6, -4); hv.set(0, 1.2, 4); kamera.userData.sprung = true;
    },
    schritt: schritt,
    aktion: function () {
      if (modus === 'verladen') locken();
      else if (modus === 'gestuet' && aktuell) aktuell.tun();
    },
    tipp: function () { API.aktion(); },
    zurueck: function () { var o = opt; modus = 'aus'; REITEN.heim(o, null); },
    verlaesst: function () { modus = 'aus'; V = null; setzeHinweis(null); },
    zustand: function () { return { modus: modus, richtung: richtung, ruhe: ruhe, C: C, T: T, V: V, I: I, idx: C.idx, wegLaenge: weg.length * WEG_DS }; }
  };

  // Werkzeuge zum Ausprobieren und Prüfen
  API.test = {
    weg: function () { return weg; }, engsteKurve: engsteKurve, stelleGespann: stelleGespann,
    setzeAngst: function (a) { if (V) V.angst = a; }, locken: locken, loben: loben, losfahren: losfahren,
    nachGestuet: function () { stelleGespann(weg[weg.length - 60].x, weg[weg.length - 60].z, weg[weg.length - 60].kurs); losfahren(); KERN.schliesseKarte(); modus = 'fahrt'; },
    ausladen: function () { KERN.schliesseKarte(); stelleGespann(GH.x, GH.z, 0); ausladen(); },
    geheZu: function (x, z) { I.x = x; I.z = z; }, heimfahren: heimfahren
  };

  WELTEN.fahrt = API;
  return { HENGSTE: HENGSTE, GESTUET: GESTUET, baueHof: baueHof, aktionen: aktionen, welt: API };
})();
