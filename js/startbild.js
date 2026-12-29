// ============================================================
//  STARTBILD  -  Der Startbildschirm: der Hof lebt hinter dem Menü
//  Früher stand hier ein Pferd im Springstadion, denn das Spiel war einmal nur ein Springspiel.
//  Jetzt sieht man den eigenen Hof: Hofkinder arbeiten, Pferde schauen aus dem Stall, und vorn stehen
//  du, dein Pferd und der Hofhund Bello. Tageszeit und Wetter sind die aus deinem Spielstand.
//
//  Gespielt wird hier noch nicht: Uhr und Aufgaben stehen still. Das Paar vorn ist nur für das Startbild da und
//  verschwindet, sobald es losgeht (deshalb kann hier nichts am Spielstand kaputtgehen).
//
//  Vier Seiten (STARTBILD.zeige): 'start', 'kleider' (Kleiderschrank), 'sport' (Turniere, mit dem Stadion dahinter), 'mehr'.
//  Stilles Bild statt lebendigem Hof: Landschaft „Einfach“ oder ?stillesmenue hinter der Adresse.
//  STARTBILD.test.pose(...) stellt Paar und Kamera zum Ausprobieren woanders hin.
// ============================================================
var STARTBILD = (function () {
  var still = /[?&]stillesmenue/.test(location.search);
  var seite = 'start', gebaut = false, an = false, kaputt = false;
  var szene = null, paar = null, reiterin = null, pferd = null, pferdId = null, bello = null, zeit = 0, naeher = 0;
  var kamera = new THREE.PerspectiveCamera(40, 1, 0.1, 2400);
  var ort = new THREE.Vector3(), blick = new THREE.Vector3(), ort2 = new THREE.Vector3(), blick2 = new THREE.Vector3();

  // Wo alles steht (Hof-Meter): Pferd, Kind, Hund und die Kamera. nah = Kamera im Kleiderschrank
  var BILD = {
    pferd: [9.6, 15.9, 1.3], kind: [11.15, 16.45, -1.55], hund: [11.95, 17.5, 0.4],
    kamera: [14.0, 1.7, 22.2], blick: [8.0, 2.1, 11.5],
    nah: [10.2, 1.35, 20.6], nahBlick: [11.05, 1.0, 16.45]
  };
  function el(id) { return document.getElementById(id); }
  function lebendig() { return gebaut && !kaputt && !still; }

  // Einmal beim Laden: den Hof bauen (das muss er für das Spiel sowieso) und das Paar vorn hinstellen
  function baue() {
    if (typeof MODELLE3D !== 'undefined' && MODELLE3D.aus()) still = true;
    document.body.setAttribute('data-hofbild', still ? 'still' : 'lebt');
    if (still || gebaut || !HERDE.bereit()) return;
    try {
      WELTEN.hof.vorbauen();
      szene = WELTEN.hof.gebauteSzene();
      paar = new THREE.Group(); paar.name = 'startbild';
      reiterin = baueFigur(KERN.spieler().outfit, { helm: false });
      reiterin.setzePose('putzen'); reiterin.setzeHoehe(0.8, true);
      paar.add(reiterin.wurzel);
      bello = TIERE.neu('bello', paar, { schatten: true });
      gebaut = true;
    } catch (e) { kaputt = true; document.body.setAttribute('data-hofbild', 'still'); TECHNIK.merke(e, 'Startbild'); }
  }
  // Das eigene Pferd noch einmal für das Startbild: gleiches Fell, gleiche Ausrüstung
  function holePferd() {
    var P = WELTEN.hof.meinPferd();
    if (!P || P.def.id === pferdId) return;
    if (pferd) paar.remove(pferd.wurzel);
    pferdId = P.def.id;
    pferd = HERDE.bauePferd({ fell: P.def.fell, saat: 2 });
    pferd.setzeSattel(false); pferd.setzeZaum(true, false);
    pferd.setzeAusruestung(P.st.ausruestung);
    pferd.setzeSattel(false);
    paar.add(pferd.wurzel);
  }
  function stelle() {
    var B = BILD;
    if (pferd) { pferd.wurzel.position.set(B.pferd[0], 0, B.pferd[1]); pferd.wurzel.rotation.y = B.pferd[2]; }
    reiterin.wurzel.position.set(B.kind[0], 0, B.kind[1]);
    bello.g.position.set(B.hund[0], 0, B.hund[1]); bello.g.rotation.y = B.hund[2];
  }

  function schilder(ebene) {
    BAU.schildEbene = ebene;
    szene.traverse(function (o) { if (o.isSprite && o.userData.text || o.name === 'hofmist') o.layers.set(ebene); });
  }
  function anschalten() {
    an = true;
    WELTEN.hof.startbildAn(true);
    holePferd(); reiterin.setzeOutfit(KERN.spieler().outfit); stelle();
    szene.add(paar);
    // Namensschilder und Zeichen, die über den Leuten schweben, gehören ins Spiel, nicht aufs Startbild: Die Kamera sieht Ebene 5 nicht
    schilder(5);
    groesse(window.innerWidth, window.innerHeight);
    ort.fromArray(BILD.kamera); blick.fromArray(BILD.blick);
  }
  // Es geht los (oder es kommt eine andere Seite): alles wieder so hinstellen, wie der Hof es kennt
  function aus() {
    if (!an) return;
    an = false;
    szene.remove(paar);
    schilder(0);
    WELTEN.hof.startbildAn(false);
  }

  // Jedes Bild: das Leben auf dem Hof weiterlaufen lassen und malen
  function bild(dt, renderer) {
    if (!an) anschalten();
    zeit += dt;
    WELTEN.hof.startbildSchritt(dt, zeit, kamera);
    var nah = seite === 'kleider';
    if (bello) bello.g.visible = !nah;       // im Kleiderschrank schaut sonst nur sein Po ins Bild
    naeher += ((nah ? 1 : 0) - naeher) * Math.min(1, dt * 2.5);
    // Das Kind streichelt das Pferd; im Kleiderschrank dreht es sich zu dir um und setzt den Helm auf
    var B = BILD, zurKamera = Math.atan2(B.nah[0] - B.kind[0], B.nah[2] - B.kind[1]);
    var soll = nah ? zurKamera + Math.sin(zeit * 0.5) * 0.35 : B.kind[2], w = reiterin.wurzel.rotation.y;
    reiterin.wurzel.rotation.y = w + Math.atan2(Math.sin(soll - w), Math.cos(soll - w)) * Math.min(1, dt * 4);
    reiterin.setzePose(nah ? 'steh' : 'putzen'); reiterin.setzeHelm(nah);
    reiterin.bewege(dt);
    pferd.setzeKopfTief(0.1 + 0.08 * Math.sin(zeit * 0.6)); pferd.bewege('steh', 0, 0, -1, dt);
    if (bello.da) { bello.spiel(Math.floor(zeit / 11) % 3 === 1 ? 'steh' : 'sitz'); bello.schritt(dt); }
    // Die Kamera schwenkt ganz langsam hin und her
    ort.fromArray(B.kamera); ort.x += Math.sin(zeit * 0.11) * 0.7; ort.y += Math.sin(zeit * 0.17) * 0.12; blick.fromArray(B.blick);
    ort2.fromArray(B.nah); blick2.fromArray(B.nahBlick);
    kamera.position.copy(ort.lerp(ort2, naeher)); kamera.lookAt(blick.lerp(blick2, naeher));
    WETTER.schritt(dt, { szene: szene, kamera: kamera, mitSturm: false });
    renderer.render(szene, kamera);
  }

  // Das Bild neben das Menü rücken (auf dem Handy darüber)
  function groesse(w, h) {
    kamera.aspect = w / h;
    var breit = w > 760;
    kamera.fov = breit ? 40 : w > h ? 44 : 58;
    if (w > 760) kamera.setViewOffset(w, h, Math.min(150, w * 0.125), 0, w, h);
    else kamera.setViewOffset(w, h, 0, h * 0.24, w, h);
    kamera.updateProjectionMatrix();
  }

  // ---------- Die Startseite: welcher Tag ist, wie es dem Pferd geht und was heute ansteht ----------
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function gruss() { var h = STAND.daten.stunde; return h < 10 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend'; }
  function pferdText(P) {
    var p = STAND.pferd(P.id);
    if (p.krank) return 'ist krank und braucht dich';
    if (p.hunger > 0.55) return 'hat Hunger';
    if (p.schmutz > 0.5) return 'möchte geputzt werden';
    if (p.mist > 0.6) return 'braucht eine saubere Box';
    return 'freut sich auf dich';
  }
  function heute() {
    var liste = [];
    try { liste = TERMINE.fuer(KALENDER.tag()).filter(function (t) { return t.bis === undefined || t.bis > STAND.daten.stunde; }); } catch (e) { liste = []; }
    return liste.slice(0, 3);
  }
  function fuelle() {
    var d = STAND.daten, neu = !d.begruesst, P = null, i;
    for (i = 0; i < HOF_PFERDE.length; i++) if (HOF_PFERDE[i].id === d.meins) P = HOF_PFERDE[i];
    if (!P && typeof PFERDE !== 'undefined' && d.meins) P = PFERDE.hol(d.meins);
    var html = '<div class="sbGruss">' + gruss() + ', ' + esc(SPEICHER.ich().name) + '!</div>';
    if (neu) html += '<p>Willkommen auf dem Reiterhof! Hier hast du ein eigenes Pferd, Freunde und jeden Tag etwas zu erleben.</p>';
    else {
      html += '<div class="sbTag">' + esc(KALENDER.wochentag()) + ', Tag ' + KALENDER.tag() + ' · ' + WETTER.uhr() + ' Uhr · ' + WETTER.text() + '</div>';
      if (P) html += '<div class="sbZeile"><span>🐴</span><div><b>' + esc(P.name) + '</b> ' + pferdText(P) + '</div></div>';
      heute().forEach(function (t) {
        html += '<div class="sbZeile"><span>' + t.bild + '</span><div>' + esc(t.kurz || t.name || t.text) + (t.uhr > d.stunde ? ' <i>' + TERMINE.uhr(t.uhr) + ' Uhr</i>' : ' <i>jetzt</i>') + '</div></div>';
      });
    }
    el('hofKarte').innerHTML = html;
    el('hofStart').textContent = neu ? '🏡 Los geht\'s!' : '🏡 Auf den Hof';
  }
  function zeige(s) {
    seite = s;
    el('menue').setAttribute('data-seite', s);
    document.body.setAttribute('data-startseite', s);
    el('menue').scrollTop = 0;
    if (s === 'start') fuelle();
    window.dispatchEvent(new Event('resize'));
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-zeige]'), function (b) {
    b.addEventListener('click', function () { zeige(b.getAttribute('data-zeige')); });
  });

  return {
    baue: baue, aus: aus, bild: bild, groesse: groesse, zeige: zeige, fuelle: fuelle, kamera: kamera,
    szene: function () { return szene; }, seite: function () { return seite; },
    // Soll gerade der Hof gemalt werden? Bei „Turniere“ steht wie früher das Pferd im Stadion.
    dran: function () { return lebendig() && seite !== 'sport'; },
    outfit: function (o) { if (gebaut) reiterin.setzeOutfit(o); },
    test: { BILD: BILD, stelle: function () { stelle(); }, zeit: function (s) { zeit = s; } }
  };
})();
