// ============================================================
//  SPIEL  -  Ablauf, Steuerung, Punkte, Turnier, Kamera
// ============================================================
(function () {
  'use strict';

  // ---------- Grundgeruest ----------
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.localClippingEnabled = true;       // für halbierte 3D-Modelle (Stall)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('buehne').appendChild(renderer.domElement);

  var szene = new THREE.Scene();
  var kamera = new THREE.PerspectiveCamera(55, 1, 0.1, 700);

  var platz = baueReitplatz(szene);          // Himmel, Licht, Sand, Bäume und Stadion: js/platz.js, js/stadion.js

  var pferd = bauePferdMitReiterin();
  szene.add(pferd.wurzel);

  // Farbring unter dem Pferd
  var ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
  var ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.75, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.visible = false;
  pferd.wurzel.add(ring);

  // ---------- Hilfen ----------
  var el = function (id) { return document.getElementById(id); };
  // Was zum Profil gehört (Mitspieler, Bestwerte, Menü-Wahl), landet im Spielstand, der Rest beim Gerät: siehe js/speicher.js
  function lade(name, ersatz) { return SPEICHER.hol(name, ersatz); }
  function speichere(name, wert) { SPEICHER.setz(name, wert); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kopie(o) { var n = {}; for (var k in o) n[k] = o[k]; return n; }
  function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73; }

  // ---------- Spieler (jeder hat sein eigenes Outfit) ----------
  function volleOutfit(o) {
    var n = {};
    for (var k in START_OUTFIT) n[k] = (o && o[k]) || START_OUTFIT[k];
    return n;
  }
  var spieler = lade('reitturnier_spieler', null);
  if (!spieler || !spieler.length) spieler = [{ name: SPEICHER.ich().name, outfit: {}, siege: 0 }];
  spieler.forEach(function (s) { s.outfit = volleOutfit(s.outfit); s.siege = s.siege || 0; });
  var aktiv = 0;
  function speichereSpieler() { speichere('reitturnier_spieler', spieler); }

  var bestwerte = lade('reitturnier_best', {});
  var parcoursNr = Math.min(lade('reitturnier_parcours', 0), PARCOURS.length - 1);
  var gegnerAnzahl = lade('reitturnier_gegner', 2);
  var gegnerStufe = lade('reitturnier_stufe', 'leicht');
  var steuerung = lade('reitturnier_steuerung', 'auto');
  var stadionAn = lade('reitturnier_stadion', true);
  function zeigeStadion() { platz.stadion.gruppe.visible = stadionAn; platz.haus.visible = !stadionAn; }
  zeigeStadion();
  var taste = { links: false, rechts: false, schneller: false, langsamer: false };
  var wisch = { lenk: 0, hoch: 0 };   // Lenken durch Wischen (iPad / iPhone): -1 rechts ... +1 links
  // halbe Breite, in der man ein Hindernis anreiten muss
  function halbeBreite() { return STANGEN_LAENGE / 2; }

  // ---------- Timing-Zonen ----------
  var FARBE = { perfekt: 0x1faa3c, gut: 0x9be05a, knapp: 0xffd23c, rot: 0xe5412d, neutral: 0xffffff };
  function zone(d) {
    if (d > TIMING.frueh || d < TIMING.spaet) return { punkte: 0, farbe: FARBE.rot };
    var e = Math.abs(d - TIMING.ideal);
    if (e <= TIMING.perfekt) return { punkte: 3, farbe: FARBE.perfekt };
    if (e <= TIMING.gut) return { punkte: 2, farbe: FARBE.gut };
    return { punkte: 1, farbe: FARBE.knapp };
  }

  // ---------- Parcours aufbauen ----------
  var weg = null;            // { laenge, posBei(s), richtungBei(s) }
  var hindernisse = [];
  var parcoursGruppe = null;
  var linie = null, pfeil = null, zielPos = new THREE.Vector3();

  function baueWeg(punkte) {
    var pts = punkte.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); });
    var kurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    var N = 3000, i;
    var P = [], L = [0];
    for (i = 0; i <= N; i++) {
      P.push(kurve.getPoint(i / N));
      if (i > 0) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    }
    function posBei(s, ziel) {
      ziel = ziel || new THREE.Vector3();
      if (s <= 0) return ziel.copy(P[0]);
      if (s >= L[N]) return ziel.copy(P[N]);
      var lo = 0, hi = N;
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; }
      var f = (s - L[lo]) / (L[hi] - L[lo] || 1);
      return ziel.copy(P[lo]).lerp(P[hi], f);
    }
    var a = new THREE.Vector3(), b = new THREE.Vector3();
    function richtungBei(s, ziel) {
      ziel = ziel || new THREE.Vector3();
      var s1 = Math.max(0, Math.min(L[N] - 1, s - 0.5));
      posBei(s1, a); posBei(s1 + 1, b);
      return ziel.copy(b).sub(a).normalize();
    }
    return {
      laenge: L[N], posBei: posBei, richtungBei: richtungBei,
      sVonPunkt: function (index) { return L[Math.round(index / (pts.length - 1) * N)]; }
    };
  }

  function baueParcours(nr) {
    if (parcoursGruppe) {
      // Die alten Hindernisse auch von der Grafikkarte nehmen, sonst sammeln sie sich dort bei jedem Besuch im Menü
      parcoursGruppe.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      szene.remove(parcoursGruppe);
    }
    parcoursGruppe = new THREE.Group();
    szene.add(parcoursGruppe);
    hindernisse = [];
    var p = PARCOURS[nr];
    weg = baueWeg(p.weg);

    parcoursGruppe.add(baueSpur(weg));
    // Farbzone vor dem Hindernis: ein Band aus kurzen Streifen, alle in einer Form (ein Zeichenaufruf je Hindernis)
    var zonenMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), zonenFarbe = new THREE.Color();
    function baueZone(s) {
      var ort = [], far = [], ind = [], n = 0;
      for (var d = TIMING.verweigern + 0.15; d <= TIMING.anzeige; d += 0.3) {
        zonenFarbe.set(zone(d).farbe);
        weg.posBei(s - d, pos); weg.richtungBei(s - d, dir);
        // quer: außen durchsichtig, innen kräftig – so sieht es aus wie Farbe im Sand
        [[-1.2, 0], [-1.05, 0.82], [1.05, 0.82], [1.2, 0]].forEach(function (q) {
          [-0.135, 0.135].forEach(function (l) { ort.push(pos.x + dir.z * q[0] + dir.x * l, 0.024, pos.z - dir.x * q[0] + dir.z * l); far.push(zonenFarbe.r, zonenFarbe.g, zonenFarbe.b, q[1]); });
        });
        for (var k = 0; k < 3; k++) { var a = n + k * 2; ind.push(a, a + 1, a + 3, a, a + 3, a + 2); }
        n += 8;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(far, 4)); g.setIndex(ind);
      var m = new THREE.Mesh(g, zonenMat); m.renderOrder = -4;
      return m;
    }
    var pos = new THREE.Vector3(), dir = new THREE.Vector3();
    var nummer = 0;
    p.weg.forEach(function (punkt, index) {
      if (!punkt[2]) return;
      nummer++;
      var s = weg.sVonPunkt(index);
      var h = baueHindernis(punkt[2], punkt[3] || 0.8, nummer);
      weg.posBei(s, pos); weg.richtungBei(s, dir);
      h.gruppe.position.copy(pos);
      h.gruppe.rotation.y = Math.atan2(dir.x, dir.z);
      parcoursGruppe.add(h.gruppe);
      h.s = s;
      h.nr = nummer;
      h.pos = pos.clone();
      h.fx = dir.x; h.fz = dir.z;
      h.zone = baueZone(s);
      parcoursGruppe.add(h.zone);
      hindernisse.push(h);
    });

    // Flaggen an Start und Ziel
    var start = baueFlaggen('START');
    weg.posBei(5, pos); weg.richtungBei(5, dir);
    start.position.copy(pos); start.rotation.y = Math.atan2(dir.x, dir.z);
    parcoursGruppe.add(start);
    var ziel = baueFlaggen('ZIEL');
    weg.posBei(weg.laenge - 3, pos); weg.richtungBei(weg.laenge - 3, dir);
    ziel.position.copy(pos); ziel.rotation.y = Math.atan2(dir.x, dir.z);
    parcoursGruppe.add(ziel);
    zielPos.copy(pos);

    // Hilfslinie auf dem Boden (nur wenn man selbst lenkt)
    linie = new THREE.Group();
    var punktGeo = new THREE.CircleGeometry(0.16, 8);
    var punktMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
    for (var ls = 2; ls < weg.laenge - 3; ls += 1.6) {
      var pkt = new THREE.Mesh(punktGeo, punktMat);
      weg.posBei(ls, pos);
      pkt.position.set(pos.x, 0.015, pos.z);
      pkt.rotation.x = -Math.PI / 2;
      linie.add(pkt);
    }
    linie.visible = false;
    parcoursGruppe.add(linie);
    // Pfeil ueber dem naechsten Hindernis
    pfeil = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 4), new THREE.MeshBasicMaterial({ color: 0xff3d7f }));
    pfeil.rotation.x = Math.PI;
    pfeil.visible = false;
    parcoursGruppe.add(pfeil);
  }

  // ---------- Ton: Piepser fuer Melodien, echte Geraeusche kommen aus js/sound.js ----------
  var audio = null, tonAn = SOUND.an();
  function ton(freq, dauer, art, laut, verz) {
    if (!tonAn) return;
    try {
      if (!audio) audio = SOUND.kontext();
      var t = audio.currentTime + (verz || 0);
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = art || 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(laut || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
      o.connect(g); g.connect(SOUND.ausgang());
      o.start(t); o.stop(t + dauer + 0.02);
    } catch (e) { /* kein Ton moeglich */ }
  }
  // Hufschlag: kurzes dumpfes Klopfen aus Rauschen + tiefem Ton
  var rauschen = null;
  function rauschQuelle() {
    if (!rauschen) {
      rauschen = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      var daten = rauschen.getChannelData(0);
      for (var i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
    }
    var q = audio.createBufferSource();
    q.buffer = rauschen;
    q.loop = true;
    return q;
  }
  function huf(laut, hoehe) {
    if (!tonAn) return;
    if (SOUND.huf(laut, hoehe)) return;      // echter Hufschlag, wenn schon geladen
    try {
      if (!audio) audio = SOUND.kontext();
      var t = audio.currentTime;
      var q = rauschQuelle(), f = audio.createBiquadFilter(), g = audio.createGain();
      f.type = 'bandpass'; f.frequency.value = hoehe; f.Q.value = 1.2;
      g.gain.setValueAtTime(laut, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      q.connect(f); f.connect(g); g.connect(SOUND.ausgang());
      q.start(t, Math.random() * 0.8); q.stop(t + 0.09);
      var o = audio.createOscillator(), g2 = audio.createGain();
      o.frequency.setValueAtTime(hoehe * 0.42, t);
      o.frequency.exponentialRampToValueAtTime(hoehe * 0.2, t + 0.07);
      g2.gain.setValueAtTime(laut * 0.9, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(g2); g2.connect(SOUND.ausgang());
      o.start(t); o.stop(t + 0.1);
    } catch (e) { /* kein Ton moeglich */ }
  }
  // Galopp ist ein Dreitakt: da-da-damm, dann kurz Stille (Schwebephase)
  var GALOPP_TAKT = [[0.0, 0.16, 230], [0.17, 0.26, 180], [0.34, 0.2, 260]];
  if (GANGART.an) { GALOPP_TAKT[1][0] = 0.26; GALOPP_TAKT[2][0] = 0.5; }          // genau dann, wenn die Hufe aufsetzen (js/gangart.js)
  function galoppTon(altePhase, neuePhase, staerke) {
    var a = (altePhase / (Math.PI * 2)) % 1, b = (neuePhase / (Math.PI * 2)) % 1;
    for (var i = 0; i < 3; i++) {
      var s = GALOPP_TAKT[i][0];
      if ((a <= s && b > s) || (b < a && (s >= a || s < b))) huf(GALOPP_TAKT[i][1] * staerke, GALOPP_TAKT[i][2]);
    }
  }
  // Applaus vom Publikum (nur mit Stadion)
  function applaus(dauer, laut) {
    if (!tonAn || !stadionAn) return;
    if (SOUND.applaus(dauer, laut)) return;
    try {
      if (!audio) audio = SOUND.kontext();
      var t = audio.currentTime;
      var q = rauschQuelle(), f = audio.createBiquadFilter(), g = audio.createGain();
      f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.5;
      g.gain.setValueAtTime(0.001, t);
      for (var x = 0.03; x < dauer; x += 0.03) {
        var huelle = Math.min(1, x * 6) * Math.min(1, (dauer - x) * 2);
        g.gain.linearRampToValueAtTime(laut * huelle * (0.55 + Math.random() * 0.45), t + x);
      }
      g.gain.linearRampToValueAtTime(0.001, t + dauer);
      q.connect(f); f.connect(g); g.connect(SOUND.ausgang());
      q.start(t); q.stop(t + dauer + 0.05);
    } catch (e) { /* kein Ton moeglich */ }
  }

  function klang(name) {
    if (tonAn && SOUND.klang(name)) return;
    if (name === 'perfekt') { ton(660, 0.12, 'triangle', 0.2); ton(880, 0.12, 'triangle', 0.2, 0.1); ton(1320, 0.25, 'triangle', 0.2, 0.2); }
    else if (name === 'gut') { ton(660, 0.12, 'triangle', 0.2); ton(880, 0.2, 'triangle', 0.2, 0.1); }
    else if (name === 'knapp') { ton(520, 0.2, 'triangle', 0.2); }
    else if (name === 'abwurf') { ton(140, 0.25, 'square', 0.18); ton(95, 0.3, 'square', 0.18, 0.12); }
    else if (name === 'verweigert') { ton(300, 0.2, 'sawtooth', 0.12); ton(210, 0.35, 'sawtooth', 0.12, 0.18); }
    else if (name === 'jubel') { applaus(1.8, 0.16); }
    else if (name === 'klatschen') { applaus(0.9, 0.08); }
    else if (name === 'oh') { ton(310, 0.5, 'sawtooth', 0.035); ton(233, 0.6, 'sawtooth', 0.035, 0.05); ton(196, 0.7, 'triangle', 0.05, 0.1); }
    else if (name === 'zaehler') { ton(440, 0.15, 'sine', 0.2); }
    else if (name === 'los') { ton(880, 0.4, 'sine', 0.2); }
    else if (name === 'ziel') { [523, 659, 784, 1047].forEach(function (f, i) { ton(f, 0.3, 'triangle', 0.2, i * 0.14); }); }
    else if (name === 'fanfare') { [523, 523, 523, 659, 784, 659, 784, 1047].forEach(function (f, i) { ton(f, i === 7 ? 0.7 : 0.2, 'triangle', 0.2, i * 0.17); }); }
  }

  // ---------- Spielzustand ----------
  var Z = {
    modus: 'menue',       // menue | warten | countdown | ritt | ziel | fertig | ehrung
    s: 0, tempo: 0, phase: 0, zeit: 0, uhr: 0,
    pferdModus: 'lauf',   // lauf | sprung | verweigert
    sprung: null, verweigertZeit: 0,
    naechstes: 0, punkte: 0, abwuerfe: 0, verweigerungen: 0, perfekte: 0, abweichung: 0,
    countdown: 0, gedrueckt: false,
    reiter: null, opt: null, rittId: 0,
    frei: false, mitTempo: false, px: 0, pz: 0, kurs: 0, wunschTempo: 0, lenkGlatt: 0
  };
  var T = null;           // laufendes Turnier (oder null)

  var meldungTimer = null;
  function meldung(text, klasse) {
    var m = el('meldung');
    m.textContent = text;
    m.className = 'meldung ' + (klasse || '');
    void m.offsetWidth;                 // Animation neu starten
    m.classList.add('zeigen');
    clearTimeout(meldungTimer);
    meldungTimer = setTimeout(function () { m.classList.remove('zeigen'); }, 1100);
  }

  function zeigeHud() {
    el('punkte').textContent = Z.punkte;
    el('hindernisNr').textContent = Math.min(Z.naechstes + 1, hindernisse.length) + ' / ' + hindernisse.length;
    el('uhr').textContent = Z.uhr.toFixed(1) + ' s';
    platz.stadion.tafel(Z.reiter && Z.modus !== 'menue' ? { name: Z.reiter.name, punkte: Z.punkte, hindernis: el('hindernisNr').textContent } : null);
  }

  function setzeModus(modus, klasse) {
    Z.modus = modus;
    document.body.className = klasse + (sitz ? ' zuschauer' : '');
    groesse();
  }

  function zurueckSetzen() {
    baueParcours(parcoursNr);
    Z.s = 0; Z.tempo = 0; Z.phase = 0; Z.uhr = 0;
    Z.pferdModus = 'lauf'; Z.sprung = null;
    Z.naechstes = 0; Z.punkte = 0; Z.abwuerfe = 0; Z.verweigerungen = 0; Z.perfekte = 0; Z.abweichung = 0;
    Z.gedrueckt = false;
    Z.frei = false; Z.mitTempo = false; Z.lenkGlatt = 0;
    pferd.koerper.rotation.z = 0;
    Z.rittId++;
    pferd.kopfGerade();
    pferd.koerper.position.y = 0;
    pferd.koerper.rotation.x = 0;
    ring.visible = false;
    setzePferd();
    zeigeHud();
  }

  // ---------- Karten (Fenster ueber dem Spiel) ----------
  // art: 'mitte' (abgedunkelt), 'unten' (kleine Karte unten), 'seite' (rechts wie das Menue)
  function zeigeKarte(art, html, knoepfe) {
    var k = el('karte');
    k.className = 'offen ' + art;
    el('karteInhalt').innerHTML = html;
    var leiste = el('karteKnoepfe');
    leiste.innerHTML = '';
    knoepfe.forEach(function (kn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = kn.klasse || 'gross';
      b.textContent = kn.text;
      b.addEventListener('click', kn.aktion);
      leiste.appendChild(b);
    });
  }
  function schliesseKarte() { el('karte').className = ''; }

  // ---------- Ein Ritt ----------
  // reiter: { name, outfit, ki }   ki = Zeile aus GEGNER_STUFEN oder null fuer Menschen
  // opt:    { tempoFaktor, fertig(ergebnis), zuSchlagen, titel }
  function starteRitt(reiter, opt) {
    Z.reiter = reiter;
    Z.opt = opt || {};
    zurueckSetzen();
    pferd.setzeOutfit(reiter.outfit);
    pferd.setzeAuszeichnung(false);
    Z.countdown = 3.2;
    Z.letzteZahl = 4;
    schliesseKarte();
    el('reiterName').textContent = reiter.name;
    el('zielKachel').style.display = Z.opt.zuSchlagen === undefined ? 'none' : '';
    el('zielPunkte').textContent = Z.opt.zuSchlagen === null || Z.opt.zuSchlagen === undefined ? '–' : Z.opt.zuSchlagen;
    el('ueberspringen').style.display = reiter.ki ? '' : 'none';
    el('springen').style.visibility = reiter.ki ? 'hidden' : 'visible';
    // Selbst lenken? (Computergegner reiten immer automatisch)
    Z.frei = !reiter.ki && steuerung !== 'auto';
    Z.mitTempo = Z.frei && steuerung === 'tempo';
    Z.wunschTempo = PARCOURS[parcoursNr].tempo * (Z.opt.tempoFaktor || 1);
    weg.posBei(0, pos); weg.richtungBei(0, dir);
    Z.px = pos.x; Z.pz = pos.z; Z.kurs = Math.atan2(dir.x, dir.z);
    linie.visible = Z.frei;
    el('tempoKachel').style.display = Z.mitTempo ? '' : 'none';
    setzeModus('countdown', 'im-spiel' + (Z.frei ? ' frei' : '') + (Z.mitTempo ? ' mit-tempo' : ''));
    kameraSprung = true;
  }

  function ergebnisJetzt() {
    return { punkte: Z.punkte, abwuerfe: Z.abwuerfe, verweigerungen: Z.verweigerungen, perfekte: Z.perfekte, abweichung: Z.abweichung, zeit: Z.uhr };
  }

  function rittFertig() {
    if (Z.modus === 'fertig') return;
    Z.modus = 'fertig';
    Z.rittId++;
    el('countdown').textContent = '';
    if (Z.opt.fertig) Z.opt.fertig(ergebnisJetzt());
  }

  // Computergegner: bei welchem Abstand drueckt er? (-1 = gar nicht -> Verweigerung)
  function kiAbsprung(stufe) {
    if (Math.random() < stufe[3]) return -1;
    var d = TIMING.ideal + gauss() * stufe[2];
    return Math.max(TIMING.verweigern + 0.2, Math.min(TIMING.anzeige - 0.1, d));
  }

  // Rest des Ritts eines Computergegners sofort ausrechnen
  function ueberspringe() {
    if (!Z.reiter || !Z.reiter.ki || (Z.modus !== 'ritt' && Z.modus !== 'countdown')) return;
    for (var i = Z.naechstes; i < hindernisse.length; i++) {
      var h = hindernisse[i];
      if (h.ergebnis !== undefined) continue;
      var d = h.kiZiel !== undefined ? h.kiZiel : kiAbsprung(Z.reiter.ki);
      if (d < 0) { Z.verweigerungen++; Z.abweichung += 4; Z.uhr += 1.3; continue; }
      var z = zone(d);
      Z.punkte += z.punkte;
      if (z.punkte === 3) Z.perfekte++;
      if (z.punkte === 0) { Z.abwuerfe++; Z.abweichung += 3; } else Z.abweichung += Math.abs(d - TIMING.ideal);
    }
    Z.uhr += Math.max(0, weg.laenge - 3 - Z.s) / (PARCOURS[parcoursNr].tempo * (Z.opt.tempoFaktor || 1));
    rittFertig();
  }

  // ---------- Pferd auf den Weg setzen ----------
  var pos = new THREE.Vector3(), dir = new THREE.Vector3();
  function setzePferd() {
    if (Z.frei) {
      pferd.wurzel.position.set(Z.px, 0, Z.pz);
      pferd.wurzel.rotation.y = Z.kurs;
      return;
    }
    weg.posBei(Z.s, pos); weg.richtungBei(Z.s, dir);
    pferd.wurzel.position.copy(pos);
    pferd.wurzel.rotation.y = Math.atan2(dir.x, dir.z);
  }
  // Blickrichtung des Pferdes
  function richtung(ziel) {
    if (Z.frei) return ziel.set(Math.sin(Z.kurs), 0, Math.cos(Z.kurs));
    return weg.richtungBei(Z.s, ziel);
  }

  function wirfAb(h) {
    h.abgeworfen = true;
    h.fallTeile.forEach(function (t) {
      t.userData.faellt = true;
      t.userData.vy = 1.2 + Math.random();
      t.userData.vz = Z.tempo * (0.3 + Math.random() * 0.15);
      t.userData.dreh = (Math.random() - 0.5) * 3;
    });
    Z.abwuerfe++;
    klang('abwurf');
    klang('oh');
  }

  function bewegeFallTeile(dt) {
    for (var i = 0; i < hindernisse.length; i++) {
      var h = hindernisse[i];
      if (!h.abgeworfen) continue;
      for (var j = 0; j < h.fallTeile.length; j++) {
        var t = h.fallTeile[j], u = t.userData;
        if (!u.faellt) continue;
        u.vy -= 12 * dt;
        t.position.y += u.vy * dt;
        t.position.z += u.vz * dt;
        t.rotation.y += u.dreh * dt;
        if (t.position.y <= 0.07) {
          t.position.y = 0.07;
          if (Math.abs(u.vy) > 1.5) { u.vy = -u.vy * 0.3; u.vz *= 0.5; u.dreh *= 0.5; }
          else { u.faellt = false; if (u.ruheZ !== undefined) t.rotation.z = u.ruheZ; else if (t.geometry.type === 'CylinderGeometry') t.rotation.z = Math.PI / 2; }
        }
      }
    }
  }

  function verweigere(h, text) {
    h.ergebnis = -1;
    Z.pferdModus = 'verweigert';
    Z.verweigertZeit = 0;
    Z.verweigerungen++;
    Z.abweichung += 4;
    if (!Z.frei) Z.s = h.s - TIMING.verweigern;
    meldung(text, 'rot');
    klang('verweigert');
    klang('oh');
    h.blass();
    h.zone.visible = false;
  }

  // ---------- Ein Bild weiterrechnen ----------
  function schritt(dt) {
    Z.zeit += dt;
    if (typeof NATUR !== 'undefined') NATUR.uhr.value = Z.zeit % 3600;        // die Wellen auf dem Wasser laufen mit

    if (Z.modus === 'menue' || Z.modus === 'warten' || Z.modus === 'ehrung') {
      pferd.bewege(0, 0, -1, Z.zeit);
      return;
    }

    if (Z.modus === 'countdown') {
      Z.countdown -= dt;
      var zahl = Math.ceil(Z.countdown);
      if (zahl !== Z.letzteZahl) {
        Z.letzteZahl = zahl;
        if (zahl > 0) { el('countdown').textContent = zahl; klang('zaehler'); }
        else { el('countdown').textContent = 'Los!'; klang('los'); Z.modus = 'ritt'; setTimeout(function () { el('countdown').textContent = ''; }, 700); }
      }
      Z.gedrueckt = false;
      pferd.bewege(0, 0, -1, Z.zeit);
      return;
    }

    var zielTempo = PARCOURS[parcoursNr].tempo * (Z.opt.tempoFaktor || 1);
    if (Z.mitTempo && Z.modus === 'ritt') {
      if (taste.schneller) Z.wunschTempo = Math.min(LENKEN.tempoMax, Z.wunschTempo + 5 * dt);
      if (taste.langsamer) Z.wunschTempo = Math.max(LENKEN.tempoMin, Z.wunschTempo - 6 * dt);
      zielTempo = Z.wunschTempo;
    }
    if (Z.modus === 'ziel' || Z.modus === 'fertig') zielTempo = 0;

    // ----- Verweigerung: Pferd steht und schuettelt den Kopf -----
    if (Z.pferdModus === 'verweigert') {
      Z.verweigertZeit += dt;
      Z.tempo = 0;
      pferd.bewege(0, 0, -1, Z.zeit);
      pferd.schuettle(Z.verweigertZeit / 1.3);
      if (Z.verweigertZeit > 1.3) {
        Z.pferdModus = 'lauf';
        pferd.kopfGerade();
        Z.naechstes++;
      }
      Z.gedrueckt = false;
      Z.uhr += dt;
      zeigeHud();
      return;
    }

    // Tempo anpassen
    if (Z.tempo < zielTempo) Z.tempo = Math.min(zielTempo, Z.tempo + 7 * dt);
    else Z.tempo = Math.max(zielTempo, Z.tempo - 9 * dt);

    var strecke = Z.tempo * dt;
    Z.s += strecke;
    var altePhase = Z.phase;
    Z.phase += strecke * 1.5;
    if (Z.pferdModus === 'lauf' && Z.tempo > 1) galoppTon(altePhase, Z.phase, Math.min(1, Z.tempo / 7));

    // Selbst lenken
    if (Z.frei) {
      var lenk = Z.modus === 'ritt' ? Math.max(-1, Math.min(1, (taste.links ? 1 : 0) - (taste.rechts ? 1 : 0) + wisch.lenk)) : 0;
      Z.lenkGlatt += (lenk - Z.lenkGlatt) * Math.min(1, dt * 8);
      var dreh = LENKEN.drehung * Math.min(1, 7.5 / Math.max(Z.tempo, 1));   // schneller = groessere Boegen
      Z.kurs += Z.lenkGlatt * dreh * dt * (Z.pferdModus === 'sprung' ? 0.25 : 1);
      Z.px += Math.sin(Z.kurs) * strecke;
      Z.pz += Math.cos(Z.kurs) * strecke;
      var gx = PLATZ.breite / 2 - 1.3, gz = PLATZ.tiefe / 2 - 1.3;       // am Zaun entlang rutschen
      Z.px = Math.max(-gx, Math.min(gx, Z.px));
      Z.pz = Math.max(-gz, Math.min(gz, Z.pz));
      pferd.koerper.rotation.z = -Z.lenkGlatt * 0.13 * Math.min(1, Z.tempo / 7);
    }

    var bereit = true, d = 0;
    if (Z.modus === 'ritt') {
      Z.uhr += dt;
      var h = hindernisse[Z.naechstes];
      var gewertet = false;
      if (h) {
        var seitlich = 0;
        if (Z.frei) {
          var rx = Z.px - h.pos.x, rz = Z.pz - h.pos.z;
          d = -(rx * h.fx + rz * h.fz);                 // Abstand vor dem Hindernis
          seitlich = Math.abs(rx * h.fz - rz * h.fx);   // Abstand von der Mitte
          var gleich = Math.sin(Z.kurs) * h.fx + Math.cos(Z.kurs) * h.fz;
          var hb = halbeBreite();
          bereit = seitlich < hb && gleich > 0.5;
          // am Hindernis vorbeigeritten?
          if (h.ergebnis === undefined && h.altD !== undefined && h.altD > 0 && d <= 0 && seitlich >= hb && seitlich < 9 && gleich > 0) {
            h.ergebnis = -1;
            Z.verweigerungen++;
            Z.abweichung += 4;
            meldung('Vorbeigeritten!', 'rot');
            klang('verweigert');
            h.blass();
            h.zone.visible = false;
            Z.naechstes++;
          }
          h.altD = d;
        } else {
          d = h.s - Z.s;
        }

        // Computergegner drueckt selbst
        if (Z.reiter.ki) {
          if (h.kiZiel === undefined) h.kiZiel = kiAbsprung(Z.reiter.ki);
          Z.gedrueckt = h.kiZiel > 0 && d <= h.kiZiel;
        }

        // Knopf gedrueckt -> Absprung
        if (Z.gedrueckt && Z.pferdModus === 'lauf' && h.ergebnis === undefined && bereit && d <= TIMING.anzeige && d > 0) {
          gewertet = true;
          var z = zone(d);
          var zuLangsam = Z.mitTempo && Z.tempo < LENKEN.zuLangsam;
          var zuSchnell = Z.mitTempo && Z.tempo > LENKEN.zuSchnell && z.punkte > 0 && z.punkte < 3;
          if (zuLangsam) {
            verweigere(h, 'Zu langsam!');
          } else {
            if (zuSchnell) z = { punkte: 0 };
            h.ergebnis = z.punkte;
            h.zone.visible = false;
            if (z.punkte > 0) {
              Z.sprung = { s0: Z.s, L: Math.max(4.5, Math.min(8, 2 * d)), H: h.hoehe + 0.75 };
              Z.punkte += z.punkte;
              Z.abweichung += Math.abs(d - TIMING.ideal);
              if (z.punkte === 3) { Z.perfekte++; meldung('Perfekt!  +3', 'perfekt'); klang('perfekt'); klang('jubel'); platz.stadion.jubel(1, 1.8); }
              else if (z.punkte === 2) { meldung('Gut!  +2', 'gut'); klang('gut'); klang('klatschen'); platz.stadion.jubel(0.5, 1.0); }
              else { meldung('Knapp!  +1', 'knapp'); klang('knapp'); }
            } else {
              Z.sprung = { s0: Z.s, L: 6.4, H: h.hoehe + 0.4 };
              Z.abweichung += 3;
              h.grund = zuSchnell ? 'Zu schnell!' : (d > TIMING.ideal ? 'Zu früh!' : 'Zu spät!');
            }
            Z.pferdModus = 'sprung';
          }
        }

        // kein Knopf gedrueckt -> Verweigerung
        if (Z.pferdModus === 'lauf' && h.ergebnis === undefined && bereit && d <= TIMING.verweigern && d > -0.6) {
          verweigere(h, 'Verweigert!');
        }

        // Abwurf, wenn das Pferd das Hindernis trifft
        if (h.ergebnis === 0 && !h.abgeworfen && d <= 0.5 && seitlich < halbeBreite() + 0.5) {
          wirfAb(h);
          meldung('Abwurf!  ' + h.grund, 'rot');
        }

        // Hindernis geschafft / vorbei
        if (h.ergebnis !== undefined && h.ergebnis >= 0 && Z.pferdModus !== 'verweigert' && hindernisse[Z.naechstes] === h) {
          if (d < -1.2 || (Z.frei && Z.pferdModus === 'lauf' && seitlich >= halbeBreite() + 0.5)) Z.naechstes++;
        } else if (!Z.frei && d < -1.2 && Z.pferdModus !== 'verweigert' && hindernisse[Z.naechstes] === h) {
          Z.naechstes++;
        }
      }

      // Beim Selbstlenken darf man auch einfach so huepfen
      if (Z.frei && Z.gedrueckt && !gewertet && Z.pferdModus === 'lauf') {
        Z.sprung = { s0: Z.s, L: 5, H: 1.0 };
        Z.pferdModus = 'sprung';
      }

      // Ziel erreicht
      var imZiel = Z.frei
        ? (Z.naechstes >= hindernisse.length && Math.hypot(Z.px - zielPos.x, Z.pz - zielPos.z) < 4.5)
        : Z.s >= weg.laenge - 3;
      if (imZiel && Z.pferdModus === 'lauf') {
        Z.modus = 'ziel';
        klang('ziel');
        klang('jubel');
        platz.stadion.jubel(1, 2.5);
        var id = Z.rittId;
        setTimeout(function () { if (Z.rittId === id) rittFertig(); }, 900);
      }
    }
    Z.gedrueckt = false;

    // Sprungkurve
    var y = 0, neigung = (GANGART.an ? 0 : 1) * Math.sin(Z.phase) * 0.035 * Math.min(1, Z.tempo / 5), sp = -1;
    if (Z.pferdModus === 'sprung') {
      sp = (Z.s - Z.sprung.s0) / Z.sprung.L;
      if (sp >= 1) { Z.pferdModus = 'lauf'; sp = -1; if (!SOUND.spiel('landung', 0.8)) ton(80, 0.08, 'square', 0.1); }
      else {
        y = Z.sprung.H * 4 * sp * (1 - sp);
        neigung = -Math.atan(Z.sprung.H * 4 * (1 - 2 * sp) / Z.sprung.L) * 0.75 * GANGART.sanft(sp);
      }
    }
    pferd.koerper.position.y = y + (GANGART.an ? 0 : 1) * Math.abs(Math.sin(Z.phase * 0.5)) * 0.06 * (sp < 0 ? Z.tempo / 9 : 0);
    pferd.koerper.rotation.x = neigung;
    pferd.bewege(Z.phase, Math.min(1, Z.tempo / 7), sp, Z.zeit);
    setzePferd();

    // Farbring unter dem Pferd
    var hn = hindernisse[Z.naechstes];
    if (Z.modus === 'ritt' && hn && hn.ergebnis === undefined && Z.pferdModus === 'lauf' && d > 0 && d < TIMING.anzeige + 6) {
      var farbig = bereit && d <= TIMING.anzeige;
      ring.visible = true;
      ringMat.color.setHex(farbig ? zone(d).farbe : FARBE.neutral);
      var puls = farbig && zone(d).punkte === 3 ? 1.12 + Math.sin(Z.zeit * 30) * 0.05 : 1;
      ring.scale.set(puls, puls, 1);
    } else {
      ring.visible = false;
    }

    // Pfeil zeigt beim Selbstlenken das naechste Hindernis (oder das Ziel)
    if (Z.frei && Z.modus === 'ritt') {
      pfeil.visible = true;
      var py = 3.4 + Math.sin(Z.zeit * 5) * 0.25;
      if (hn) pfeil.position.set(hn.pos.x, hn.hoehe + py - 0.6, hn.pos.z);
      else pfeil.position.set(zielPos.x, py, zielPos.z);
      pfeil.rotation.y = Z.zeit * 2;
    } else if (pfeil) {
      pfeil.visible = false;
    }

    if (Z.mitTempo) {
      var gang = Z.tempo < 4 ? 'Schritt' : Z.tempo < 6 ? 'Trab' : Z.tempo <= LENKEN.zuSchnell ? 'Galopp' : 'Renngalopp';
      el('tempo').textContent = gang;
      el('tempoKachel').className = 'kachel' + (Z.tempo < LENKEN.zuLangsam || Z.tempo > LENKEN.zuSchnell ? ' warn' : '');
      el('tempoBalken').style.width = Math.round((Z.tempo - LENKEN.tempoMin) / (LENKEN.tempoMax - LENKEN.tempoMin) * 100) + '%';
    }

    zeigeHud();
  }

  // ============================================================
  //  TRAINING (ein einzelner Ritt ohne Gegner)
  // ============================================================
  function starteTraining() {
    T = null;
    var s = spieler[aktiv];
    starteRitt({ name: s.name, outfit: reitOutfit(s.outfit), ki: null }, { fertig: zeigeTrainingsErgebnis });
  }
  // Outfit zum Reiten: im Hofleben sitzt man auf dem Pferd, das man aus dem Stall geholt hat
  var hofPferd = null;
  function reitOutfit(o) {
    var n = kopie(o);
    if (hofPferd) { n.fell = hofPferd.fell; n.ausruestung = hofPferd.ausruestung; if (hofPferd.ausruestung && hofPferd.ausruestung.decke) n.decke = hofPferd.ausruestung.decke; }
    return n;
  }

  function zeigeTrainingsErgebnis(e) {
    var max = hindernisse.length * 3;
    var anteil = e.punkte / max;
    var sterne = anteil >= 0.85 ? 3 : anteil >= 0.5 ? 2 : anteil > 0 ? 1 : 0;
    var titel = ['Weiter üben!', 'Geschafft!', 'Toll geritten!', 'Super Ritt!'][sterne];
    letztesErgebnis = { art: 'training', sterne: sterne, punkte: e.punkte };
    TERMINE.erlebt('training'); STAND.merke('springen', Math.round(anteil * 100));
    var lohn = STAND.belohne(sterne * 2, 'Training');
    var schluessel = PARCOURS[parcoursNr].name;
    var alt = bestwerte[schluessel], rekord = '';
    if (alt === undefined || e.punkte > alt) {
      bestwerte[schluessel] = e.punkte;
      speichere('reitturnier_best', bestwerte);
      rekord = alt === undefined ? '' : 'Neuer Rekord!';
    } else {
      rekord = 'Dein Rekord: ' + alt + ' Punkte';
    }
    zeigeKarte('mitte',
      '<h2>' + titel + '</h2>' +
      '<div class="sterne">' + '★★★'.slice(0, sterne) + '☆☆☆'.slice(0, 3 - sterne) + '</div>' +
      '<div class="grossPunkte">' + e.punkte + ' von ' + max + ' Punkten</div>' + detailsHtml(e) +
      '<div class="rekord">' + rekord + '</div>' + lohn,
      [{ text: 'Nochmal reiten', aktion: starteTraining }, { text: heimText(), klasse: 'zweit', aktion: heim }]);
  }

  function detailsHtml(e) {
    return '<div class="details">Perfekte Sprünge: <b>' + e.perfekte + '</b> · Abwürfe: <b>' + e.abwuerfe +
      '</b> · Verweigerungen: <b>' + e.verweigerungen + '</b></div>';
  }

  // ============================================================
  //  TURNIER  (mehrere Spieler + Computergegner, Stechen, Siegerehrung)
  // ============================================================
  // art = 'maedchen', 'junge', 'frau' oder 'mann'; ohne Angabe ein Kind (meist ein Maedchen)
  function zufallsOutfit(art) {
    var o = {};
    AUSWAHL.forEach(function (a) {
      var liste = a.farben || a.werte.map(function (w) { return w[0]; });
      o[a.key] = liste[Math.floor(Math.random() * liste.length)];
    });
    o.art = art || (Math.random() < 0.35 ? 'junge' : 'maedchen');
    return o;
  }

  function starteTurnier() {
    var stufe = GEGNER_STUFEN.filter(function (s) { return s[0] === gegnerStufe; })[0] || GEGNER_STUFEN[1];
    var teilnehmer = spieler.map(function (s, i) {
      return { name: s.name, outfit: i === aktiv ? reitOutfit(s.outfit) : kopie(s.outfit), ki: null, spielerNr: i, erg: null, stech: null };
    });
    var namen = GEGNER_NAMEN.slice().sort(function () { return Math.random() - 0.5; });
    var anzahl = gegnerAnzahl;
    if (teilnehmer.length + anzahl < 2) anzahl = 1;      // allein kann man kein Turnier reiten
    for (var i = 0; i < anzahl; i++) {
      teilnehmer.push({ name: namen[i], outfit: zufallsOutfit('maedchen'), ki: stufe, erg: null, stech: null });
    }
    T = { teilnehmer: teilnehmer, liste: teilnehmer.map(function (t, k) { return k; }), pos: 0, stechen: false };
    naechsterReiter();
  }

  // Sortierung: mehr Punkte ist besser, bei Gleichstand zaehlt die Genauigkeit
  // (wenn man selbst lenkt: die schnellere Zeit)
  function besser(a, b) { return b.punkte - a.punkte || (steuerung !== 'auto' ? a.zeit - b.zeit : a.abweichung - b.abweichung); }
  function rangliste() {
    return T.teilnehmer.slice().sort(function (a, b) {
      if (a.stech && b.stech) return besser(a.stech, b.stech);
      if (a.stech || b.stech) return a.stech ? -1 : 1;
      if (!a.erg || !b.erg) return a.erg ? -1 : b.erg ? 1 : 0;
      if (T.stechen && a.erg.punkte === b.erg.punkte) return 0;
      return besser(a.erg, b.erg);
    });
  }

  function tabelleHtml(mitMedaillen) {
    var zeilen = rangliste().map(function (t, i) {
      var platz = mitMedaillen ? (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') : (t.erg ? (i + 1) + '.' : '');
      var punkte = t.erg ? t.erg.punkte : '–';
      var stech = T.stechen ? '<td>' + (t.stech ? t.stech.punkte : (T.liste.indexOf(T.teilnehmer.indexOf(t)) >= 0 ? '…' : '')) + '</td>' : '';
      return '<tr class="' + (t.ki ? 'ki' : 'mensch') + '"><td>' + platz + '</td><td class="links">' + esc(t.name) + (t.ki ? ' <small>(Computer)</small>' : '') +
        '</td><td>' + punkte + '</td>' + stech + '</tr>';
    }).join('');
    return '<table class="tabelle"><tr><th></th><th class="links">Reiter</th><th>Punkte</th>' + (T.stechen ? '<th>Stechen</th>' : '') + '</tr>' + zeilen + '</table>';
  }

  var wartenTimer = null;
  function naechsterReiter() {
    clearTimeout(wartenTimer);
    if (!T) return;
    if (T.pos >= T.liste.length) { rundeFertig(); return; }
    var t = T.teilnehmer[T.liste[T.pos]];
    zurueckSetzen();
    pferd.setzeOutfit(t.outfit);
    pferd.setzeAuszeichnung(false);
    setzeModus('warten', 'im-warten');
    // Wie viele Punkte muss man schlagen?
    var beste = null;
    T.liste.forEach(function (nr) {
      var e = T.stechen ? T.teilnehmer[nr].stech : T.teilnehmer[nr].erg;
      if (e && (beste === null || e.punkte > beste)) beste = e.punkte;
    });
    function los() {
      clearTimeout(wartenTimer);
      starteRitt(t, {
        tempoFaktor: T.stechen ? STECHEN.tempoFaktor : 1,
        zuSchlagen: beste,
        fertig: function (e) {
          if (!T) return;
          if (T.stechen) t.stech = e; else t.erg = e;
          T.pos++;
          zeigeKarte('mitte',
            '<div class="klein">' + (T.stechen ? 'Stechen' : 'Ergebnis') + '</div><h2>' + esc(t.name) + '</h2>' +
            '<div class="grossPunkte">' + e.punkte + ' Punkte</div>' + detailsHtml(e) + tabelleHtml(false),
            [{ text: 'Weiter', aktion: naechsterReiter }]);
        }
      });
    }
    zeigeKarte('unten',
      '<div class="klein">' + (T.stechen ? '⚡ Stechen' : 'Reiter ' + (T.pos + 1) + ' von ' + T.liste.length) + '</div>' +
      '<h2>' + esc(t.name) + '</h2>' +
      '<div class="details">' + (t.ki ? 'Computergegner (' + t.ki[1] + ') reitet gleich los …' : 'Du bist dran! Bereit?') +
      (beste !== null ? '<br>Zu schlagen: <b>' + beste + ' Punkte</b>' : '') + '</div>',
      [{ text: t.ki ? 'Zuschauen' : 'Start!', aktion: los }]);
    if (t.ki) wartenTimer = setTimeout(los, 2200);
  }

  function rundeFertig() {
    if (!T.stechen) {
      var max = -1;
      T.teilnehmer.forEach(function (t) { if (t.erg.punkte > max) max = t.erg.punkte; });
      var vorn = [];
      T.teilnehmer.forEach(function (t, i) { if (t.erg.punkte === max) vorn.push(i); });
      if (vorn.length >= 2) {
        T.stechen = true;
        T.liste = vorn;
        T.pos = 0;
        setzeModus('warten', 'im-warten');
        zeigeKarte('mitte',
          '<h2>⚡ Gleichstand!</h2><div class="details">' + vorn.map(function (i) { return '<b>' + esc(T.teilnehmer[i].name) + '</b>'; }).join(' und ') +
          ' haben ' + (vorn.length === 2 ? 'beide ' : 'alle ') + max + ' Punkte.<br>Jetzt entscheidet das <b>Stechen</b>: Es wird schneller geritten!<br>' +
          'Bei gleichen Punkten gewinnt, wer ' + (steuerung !== 'auto' ? 'schneller war' : 'genauer abgesprungen ist') + '.</div>' + tabelleHtml(false),
          [{ text: 'Zum Stechen', aktion: naechsterReiter }]);
        return;
      }
    }
    siegerehrung();
  }

  function siegerehrung() {
    var rang = rangliste();
    var sieger = rang[0];
    if (sieger.spielerNr !== undefined && spieler[sieger.spielerNr]) {
      spieler[sieger.spielerNr].siege++;
      speichereSpieler();
    }
    var platzNr = -1;
    rang.forEach(function (t, i) { if (!t.ki && platzNr < 0) platzNr = i; });
    letztesErgebnis = { art: 'turnier', platz: platzNr + 1, sieg: !sieger.ki };
    if (platzNr >= 0) TERMINE.erlebt('training');
    if (platzNr >= 0 && rang.length > 1) STAND.merke('springTurnier', platzNr + 1, true);
    var lohn = STAND.belohne([30, 15, 8][platzNr] || 3, 'Springturnier');
    zurueckSetzen();
    pferd.setzeOutfit(sieger.outfit);
    pferd.setzeAuszeichnung(true);
    setzeModus('ehrung', 'im-ehrung');
    klang('fanfare');
    klang('jubel');
    platz.stadion.jubel(1, 4);
    var html = '<div class="klein">Siegerehrung</div><h2>🏆 ' + esc(sieger.name) + ' gewinnt!</h2>' +
      '<div class="details">' + (sieger.ki ? 'Diesmal hat der Computer gewonnen. Gleich nochmal versuchen!' :
        'Die Reiterin bekommt die <b>Goldmedaille</b> 🥇<br>und das Pferd eine <b>Siegerschleife</b> 🏵️ ans Zaumzeug!') + '</div>' +
      tabelleHtml(true) + lohn;
    zeigeKarte('seite', html, [
      { text: 'Neues Turnier', aktion: starteTurnier },
      { text: heimText(), klasse: 'zweit', aktion: heim }
    ]);
  }

  // ---------- Menue ----------
  // Wer vom Pferdehof aus reitet, kommt danach dorthin zurueck (rueckkehr), sonst ins Menue.
  var rueckkehr = null, letztesErgebnis = null;
  function heim() {
    if (!rueckkehr) { insMenue(); return; }
    var r = rueckkehr; rueckkehr = null; steheAuf();
    clearTimeout(wartenTimer); T = null; schliesseKarte(); el('countdown').textContent = '';
    zurueckSetzen();
    r(letztesErgebnis);
  }
  function heimText() { return rueckkehr ? 'Zurück zum Hof' : 'Zurück zum Menü'; }
  function insMenue() {
    clearTimeout(wartenTimer);
    verlasseWelt();
    rueckkehr = null; steheAuf();
    T = null;
    schliesseKarte();
    el('countdown').textContent = '';
    zurueckSetzen();
    baueMenue();
    setzeModus('menue', 'im-menue');
    STARTBILD.zeige('start');
  }

  function zeigeAktivenSpieler() {
    pferd.setzeOutfit(spieler[aktiv].outfit);
    pferd.setzeAuszeichnung(spieler[aktiv].siege > 0);
  }

  function knopfReihe(kasten, eintraege, istAktiv, beiKlick) {
    kasten.innerHTML = '';
    eintraege.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wahl' + (istAktiv(e) ? ' aktiv' : '');
      b.textContent = e[1];
      b.addEventListener('click', function () { beiKlick(e); });
      kasten.appendChild(b);
    });
  }

  // Welcher Modus ist im Menue angewaehlt? ('springen' oder eine Welt aus WELTEN)
  var spielModus = lade('reitturnier_modus', 'springen');       // der Hof hat seinen eigenen großen Knopf (hofStart)
  function baueModusWahl() {
    var modi = [];
    for (var k in WELTEN) if (k !== 'hof' && WELTEN[k].name && HERDE.bereit()) modi.push([k, WELTEN[k].name]);
    modi.unshift( ['springen', '🏇 Springen']);
    var gewuenscht = spielModus;
    if (spielModus === 'hof' || spielModus !== 'springen' && !(WELTEN[spielModus] && WELTEN[spielModus].name && HERDE.bereit())) spielModus = 'springen';
    knopfReihe(el('modusWahl'), modi,
      function (e) { return e[0] === spielModus; },
      function (e) { spielModus = e[0]; speichere('reitturnier_modus', spielModus); baueMenue(); });
    var springt = spielModus === 'springen';
    el('springZeilen').style.display = springt ? '' : 'none';
    el('turnier').style.display = el('training').style.display = springt ? '' : 'none';
    el('modusStart').style.display = springt ? 'none' : '';
    el('modusText').innerHTML = springt ? 'Springreiten auf dem Turnierplatz: allein üben oder ein Turnier gegen Mitspieler und Computergegner.' : WELTEN[spielModus].text;
    el('modusStart').textContent = springt ? '' : (WELTEN[spielModus].knopf || 'Los geht\'s');
    el('menueMuenzen').textContent = '🪙 ' + STAND.daten.muenzen + (Object.keys(STAND.daten.abzeichen).length ? '  🎖️ ' + Object.keys(STAND.daten.abzeichen).length : '');
    var jetzt = spielModus;
    spielModus = gewuenscht;          // solange die Modelle noch laden, bleibt der Wunsch erhalten
    return jetzt;
  }
  el('hofStart').addEventListener('click', function () { if (HERDE.bereit()) { STARTBILD.aus(); WELTEN.hof.start({}); } });
  el('modusStart').addEventListener('click', function () { if (spielModus !== 'hof' && WELTEN[spielModus] && HERDE.bereit()) WELTEN[spielModus].start({}); });

  // ---------- Wer spielt? Jedes Kind hat sein eigenes Profil mit eigenem Hof (js/speicher.js) ----------
  function baueProfilZeile() {
    var zeile = el('profilZeile');
    zeile.innerHTML = '';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'wahl'; b.textContent = '👤 ' + SPEICHER.ich().name + ' ▾';
    b.addEventListener('click', zeigeProfile);
    zeile.appendChild(b);
  }
  el('profilKnopf').addEventListener('click', function () { zeigeProfile(); });
  function profilEingabe(id, wert, platz) {
    return '<div class="details"><input id="' + id + '" type="text" maxlength="16" value="' + esc(wert) + '" placeholder="' + platz + '" style="font:inherit;padding:6px 10px;border-radius:10px;border:2px solid #d9cbb0;width:60%;text-align:center"></div>';
  }
  function zeigeProfile() {
    var liste = SPEICHER.profile(), ich = SPEICHER.ich();
    var html = '<h2>👤 Wer spielt?</h2><div class="details">Jedes Kind hat seinen eigenen Hof, seine eigenen Münzen und sein eigenes Fohlen.<br>Gerade spielt <b>' + esc(ich.name) + '</b>. Hier kannst du den Namen ändern:</div>' +
      profilEingabe('profilName', ich.name, 'Dein Name');
    function merkeName() {
      var e = el('profilName');
      if (e && SPEICHER.benenne(ich.id, e.value)) {
        // heißt der erste Reiter noch wie das Profil vorher, bekommt er den neuen Namen gleich mit
        if (spieler[0] && spieler[0].name === ich.name) { spieler[0].name = SPEICHER.ich().name; speichereSpieler(); }
      }
    }
    var kn = [];
    liste.forEach(function (p) {
      if (!p.aktiv) kn.push({ text: '▶ ' + p.name + ' spielt', aktion: function () { merkeName(); SPEICHER.wechsle(p.id); } });
    });
    if (liste.length < SPEICHER.HOECHSTENS) kn.push({ text: '＋ Neues Kind', klasse: 'zweit', aktion: function () { merkeName(); zeigeProfilNeu(); } });
    kn.push({ text: '💾 Alles als Datei sichern', klasse: 'zweit', aktion: function () { merkeName(); sichereDatei(); } });
    kn.push({ text: '📂 Sicherung laden', klasse: 'zweit', aktion: function () { ladeDatei(); } });
    if (liste.length > 1) kn.push({ text: '🗑️ Ein Profil löschen', klasse: 'zweit', aktion: function () { merkeName(); zeigeProfilWeg(); } });
    kn.push({ text: 'Fertig', klasse: 'zweit', aktion: function () { merkeName(); schliesseKarte(); baueMenue(); } });
    zeigeKarte('mitte', html, kn);
  }
  function zeigeProfilNeu() {
    zeigeKarte('mitte', '<h2>＋ Neues Kind</h2><div class="details">Wie heißt du? Du bekommst einen eigenen, frischen Hof.<br>Der Hof von ' + esc(SPEICHER.ich().name) + ' bleibt, wie er ist.</div>' +
      profilEingabe('profilNeu', '', 'Dein Name'), [
      { text: '🐴 Los geht\'s', aktion: function () { var id = SPEICHER.neu(el('profilNeu').value); if (id) SPEICHER.wechsle(id); else zeigeProfile(); } },
      { text: 'Zurück', klasse: 'zweit', aktion: zeigeProfile }]);
  }
  function zeigeProfilWeg() {
    var kn = [];
    SPEICHER.profile().forEach(function (p) {
      if (p.aktiv) return;
      kn.push({ text: '🗑️ ' + p.name, klasse: 'zweit', aktion: function () {
        zeigeKarte('mitte', '<h2>🗑️ ' + esc(p.name) + ' löschen?</h2><div class="details">Der Hof von <b>' + esc(p.name) + '</b> mit allen Münzen, Pferden und Abzeichen ist dann weg.<br>Das kann man nicht rückgängig machen.</div>', [
          { text: 'Nein, behalten', aktion: zeigeProfile },
          { text: 'Ja, löschen', klasse: 'zweit', aktion: function () { SPEICHER.loesche(p.id); zeigeProfile(); } }]);
      } });
    });
    kn.push({ text: 'Zurück', aktion: zeigeProfile });
    zeigeKarte('mitte', '<h2>🗑️ Ein Profil löschen</h2><div class="details">Welches Profil soll weg? Das Profil, das gerade spielt, kann man nicht löschen.</div>', kn);
  }
  // Alle Profile zusammen als eine Datei: auf iPad und iPhone über „Teilen“, sonst als Datei zum Herunterladen
  function sichereDatei() {
    var tag = new Date(), zwei = function (n) { return (n < 10 ? '0' : '') + n; };
    var name = 'reitturnier-sicherung-' + tag.getFullYear() + '-' + zwei(tag.getMonth() + 1) + '-' + zwei(tag.getDate()) + '.json';
    var text = JSON.stringify(SPEICHER.paket());
    try {
      var datei = new File([text], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [datei] }) && /iPad|iPhone|Android/i.test(navigator.userAgent + (navigator.maxTouchPoints > 1 ? 'iPad' : ''))) {
        navigator.share({ files: [datei], title: 'Reitturnier – Sicherung' }).catch(function () {});
        return;
      }
    } catch (fehler) { /* dann eben als Datei */ }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    meldung('Sicherung gespeichert: ' + name, 'gut');
  }
  function ladeDatei() {
    var wahl = document.createElement('input');
    wahl.type = 'file'; wahl.accept = '.json,application/json';
    wahl.addEventListener('change', function () {
      var f = wahl.files && wahl.files[0];
      if (!f) return;
      var leser = new FileReader();
      leser.onload = function () { zeigeSicherung(String(leser.result)); };
      leser.readAsText(f);
    });
    wahl.click();
  }
  // Erst zeigen, was in der Datei steckt, dann fragen: Das Laden ersetzt alle Profile auf diesem Gerät.
  function zeigeSicherung(text) {
    var p = null;
    try { p = JSON.parse(text); } catch (fehler) { /* unten */ }
    var gut = p && p.art === 'reitturnier-sicherung' && p.profile && Array.isArray(p.profile.liste);
    if (!gut) { zeigeKarte('mitte', '<h2>📂 Das hat nicht geklappt</h2><div class="details">Das ist keine Sicherung vom Reitturnier.</div>', [{ text: 'Zurück', aktion: zeigeProfile }]); return; }
    var namen = p.profile.liste.map(function (e) { return esc(e && e.name); }).join(', ');
    zeigeKarte('mitte', '<h2>📂 Sicherung laden?</h2><div class="details">In der Datei vom <b>' + esc(new Date(p.wann).toLocaleDateString('de-DE')) + '</b> sind die Profile: <b>' + namen + '</b>.' +
      '<br>Alle Profile, die jetzt auf diesem Gerät sind, werden dadurch ersetzt.</div>', [
      { text: 'Nein, lieber nicht', aktion: zeigeProfile },
      { text: 'Ja, laden', klasse: 'zweit', aktion: function () {
        var fehlerText = SPEICHER.einspielen(p);
        if (fehlerText) zeigeKarte('mitte', '<h2>📂 Das hat nicht geklappt</h2><div class="details">' + esc(fehlerText) + '</div>', [{ text: 'Zurück', aktion: zeigeProfile }]);
      } }]);
  }

  function baueMenue() {
    if (aktiv >= spieler.length) aktiv = 0;
    baueProfilZeile();
    baueModusWahl();
    // --- Spieler-Reiter ---
    var tabs = el('spielerTabs');
    tabs.innerHTML = '';
    spieler.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wahl' + (i === aktiv ? ' aktiv' : '');
      b.textContent = s.name + (s.siege > 0 ? '  🥇' + s.siege : '');
      b.addEventListener('click', function () { aktiv = i; baueMenue(); });
      tabs.appendChild(b);
    });
    if (spieler.length < 4) {
      var plus = document.createElement('button');
      plus.type = 'button'; plus.className = 'wahl'; plus.textContent = '+ Mitspieler';
      plus.addEventListener('click', function () {
        spieler.push({ name: 'Spieler ' + (spieler.length + 1), outfit: zufallsOutfit('maedchen'), siege: 0 });
        aktiv = spieler.length - 1;
        speichereSpieler(); baueMenue();
      });
      tabs.appendChild(plus);
    }
    if (spieler.length > 1) {
      var minus = document.createElement('button');
      minus.type = 'button'; minus.className = 'wahl'; minus.textContent = '✕ entfernen';
      minus.addEventListener('click', function () {
        spieler.splice(aktiv, 1);
        aktiv = 0;
        speichereSpieler(); baueMenue();
      });
      tabs.appendChild(minus);
    }
    var eingabe = el('spielerName');
    eingabe.value = spieler[aktiv].name;
    eingabe.oninput = function () {
      spieler[aktiv].name = eingabe.value.trim().slice(0, 16) || 'Spieler ' + (aktiv + 1);
      speichereSpieler();
      tabs.children[aktiv].textContent = spieler[aktiv].name + (spieler[aktiv].siege > 0 ? '  🥇' + spieler[aktiv].siege : '');
    };

    // --- Outfit ---
    var outfit = spieler[aktiv].outfit;
    // Kleidung in den Kleiderschrank, das Turnierpferd (Fell, Sattel) auf die Seite „Turniere“
    el('auswahl').innerHTML = ''; el('auswahlPferd').innerHTML = '';
    el('werReitet').textContent = spieler.map(function (s) { return s.name; }).join(', ');
    STARTBILD.outfit(outfit);
    AUSWAHL.forEach(function (a) {
      if (a.key === 'gesicht' && pferd.hatModell()) return;   // das Modellpferd hat keine Abzeichen
      var zeile = document.createElement('div');
      zeile.className = 'zeile';
      var name = document.createElement('div');
      name.className = 'zeilenName';
      name.textContent = a.key === 'fell' ? 'Turnierpferd' : (a.key === 'decke' && pferd.hatModell()) ? 'Sattel' : a.name;
      zeile.appendChild(name);
      var knoepfe = document.createElement('div');
      knoepfe.className = 'knoepfe';
      var liste = a.farben ? a.farben.map(function (f) { return [f, null]; }) : a.werte;
      liste.forEach(function (eintrag) {
        var b = document.createElement('button');
        b.type = 'button';
        if (a.farben) { b.className = 'farbe'; b.style.background = eintrag[0]; b.setAttribute('aria-label', a.name + ' ' + eintrag[0]); }
        else { b.className = 'wahl'; b.textContent = eintrag[1]; }
        if (outfit[a.key] === eintrag[0]) b.classList.add('aktiv');
        b.addEventListener('click', function () {
          outfit[a.key] = eintrag[0];
          pferd.setzeOutfit(outfit); STARTBILD.outfit(outfit);
          speichereSpieler();
          Array.prototype.forEach.call(knoepfe.children, function (c) { c.classList.remove('aktiv'); });
          b.classList.add('aktiv');
        });
        knoepfe.appendChild(b);
      });
      zeile.appendChild(knoepfe);
      el(a.key === 'fell' || a.key === 'gesicht' || a.key === 'decke' ? 'auswahlPferd' : 'auswahl').appendChild(zeile);
    });

    // --- Parcours ---
    knopfReihe(el('parcoursWahl'),
      PARCOURS.map(function (p, i) { return [i, p.name + (bestwerte[p.name] !== undefined ? '  ·  Rekord ' + bestwerte[p.name] : '')]; }),
      function (e) { return e[0] === parcoursNr; },
      function (e) { parcoursNr = e[0]; speichere('reitturnier_parcours', parcoursNr); zurueckSetzen(); baueMenue(); });

    // --- Computergegner ---
    knopfReihe(el('gegnerZahl'), [[0, 'Keine'], [1, '1'], [2, '2'], [3, '3']],
      function (e) { return e[0] === gegnerAnzahl; },
      function (e) { gegnerAnzahl = e[0]; speichere('reitturnier_gegner', gegnerAnzahl); baueMenue(); });
    knopfReihe(el('gegnerStufe'), GEGNER_STUFEN.map(function (s) { return [s[0], s[1]]; }),
      function (e) { return e[0] === gegnerStufe; },
      function (e) { gegnerStufe = e[0]; speichere('reitturnier_stufe', gegnerStufe); baueMenue(); });

    knopfReihe(el('steuerungWahl'), STEUERUNG,
      function (e) { return e[0] === steuerung; },
      function (e) { steuerung = e[0]; speichere('reitturnier_steuerung', steuerung); baueMenue(); });
    knopfReihe(el('stadionWahl'), [[true, 'Mit Zuschauern'], [false, 'Ohne']],
      function (e) { return e[0] === stadionAn; },
      function (e) { stadionAn = e[0]; speichere('reitturnier_stadion', stadionAn); zeigeStadion(); baueMenue(); });
    // 3D-Modelle für Gebäude, Bäume und Tiere: auf langsamen Geräten abschaltbar (lädt die Seite neu)
    knopfReihe(el('modellWahl'), [[true, 'Schön'], [false, 'Einfach (schneller)']],
      function (e) { return e[0] === !MODELLE3D.aus(); },
      function (e) { if (e[0] === !MODELLE3D.aus()) return; speichere('reitturnier_modelle', e[0]); location.reload(); });
    el('hilfeText').innerHTML = steuerung === 'auto'
      ? 'Drücke die <b>Leertaste</b> (oder tippe auf den Bildschirm), wenn der Ring unter dem Pferd <b class="g">grün</b> ist.'
      : steuerung === 'lenken'
        ? 'Lenke mit <b>← →</b> (oder A / D) der Reihe nach zu den Hindernissen und springe mit der <b>Leertaste</b>, wenn der Ring <b class="g">grün</b> ist. Der rosa Pfeil zeigt das nächste Hindernis.<br><b>iPad / iPhone:</b> nach links oder rechts wischen lenkt (Finger liegen lassen), tippen springt.'
        : 'Lenke mit <b>← →</b>, bestimme mit <b>↑ ↓</b> das Tempo und springe mit der <b>Leertaste</b>. Zu langsam: Das Pferd verweigert. Zu schnell: Nur perfekte Absprünge gelingen. Bei Gleichstand gewinnt die schnellere Zeit.<br><b>iPad / iPhone:</b> links / rechts wischen lenkt, hoch / runter wischen macht schneller / langsamer, tippen springt.';

    zeigeAktivenSpieler();
  }

  // ============================================================
  //  WELTEN  -  Pferdehof, Rennbahn, Gelaende, Dressur, Voltigieren
  //  Jede Welt hat eine eigene Szene und Kamera. Solange eine Welt aktiv ist,
  //  ruht das Springreiten.  Die Welten stehen in WELTEN (eigene Dateien).
  // ============================================================
  var welt = null;
  // ---------- Aufräumen: Eine verlassene Welt gibt ihren Platz auf der Grafikkarte frei ----------
  // Der Hof bleibt, weil man von überall dorthin zurückkommt. Alles andere wird beim nächsten Besuch
  // von selbst wieder zur Grafikkarte geschickt (das dauert einen Augenblick, dafür wird der Speicher nicht voll).
  // Hof und Ausritt bleiben beide: Sie sind ein Bild (js/verbund.js), jede Szene hängt als Gast in der anderen.
  var WELT_BLEIBT = ['hof', 'ausritt'];
  function raeumeWelt(alt, neu) {
    if (!alt || alt === neu || !alt.szene) return;
    for (var i = 0; i < WELT_BLEIBT.length; i++) if (WELTEN[WELT_BLEIBT[i]] === alt) return;
    var behalte = [szene];
    if (neu && neu.szene) behalte.push(neu.szene);
    WELT_BLEIBT.forEach(function (n) { if (WELTEN[n] && WELTEN[n].szene) behalte.push(WELTEN[n].szene); });
    try { TECHNIK.raeume(alt.szene, behalte); } catch (fehler) { TECHNIK.merke(fehler, 'aufräumen'); }
  }
  function betreteWelt(w) {
    var alt = welt;
    STARTBILD.aus();
    if (welt && welt !== w && welt.verlaesst) welt.verlaesst();
    raeumeWelt(alt, w);
    clearTimeout(wartenTimer);
    schliesseKarte();
    el('countdown').textContent = '';
    ring.visible = false;
    // Hof und Land gehören zusammen (nahtlos): Wer über den Hofrand geht, behält den Finger auf dem Bildschirm
    // und die gedrückten Tasten. Früher wurde der Finger hier vergessen: Man blieb am Hofrand stehen, und auf dem iPad
    // zählte danach jeder neue Finger als zweiter Finger (Kamera statt Laufen) – draußen ging dann nichts mehr.
    if (!(alt && alt !== w && alt.nahtlos && w.nahtlos)) {
      for (var k in taste) taste[k] = false;
      finger = {}; wisch.lenk = 0; wisch.hoch = 0;
    }
    welt = w;
    Z.modus = 'welt';
    document.body.className = 'im-welt ' + (w.klasse || '');
    setzeAktion(null);
    if (typeof REITEN !== 'undefined') REITEN.zweit(null);
    setzeHud('');
    groesse();
  }
  function verlasseWelt() {
    if (!welt) return;
    var w = welt; welt = null;
    if (w.verlaesst) w.verlaesst();
    szene.add(pferd.wurzel);                 // das Reitpferd gehoert wieder auf den Springplatz
    raeumeWelt(w, null);
    pferd.wurzel.scale.setScalar(1);
    pferd.setzeGang('galopp');
    pferd.setzeReiterin(true);
    setzeAktion(null);
    if (typeof REITEN !== 'undefined') REITEN.zweit(null);
    setzeHud('');
  }
  // Springreiten von einer Welt aus starten (danach geht es mit zurueck() wieder dorthin)
  function springenVomHof(opt) {
    verlasseWelt();
    hofPferd = opt.pferd || null;
    rueckkehr = function (erg) { hofPferd = null; opt.zurueck(erg); };
    if (opt.turnier) starteTurnier(); else starteTraining();
  }
  // ---------- Zuschauen statt reiten (js/lotteturnier.js) ----------
  // sitz = der Platz auf der Tribüne, von dem aus die Kamera schaut; parcours = der Parcours, den man selbst eingestellt hat
  var sitz = null;
  function steheAuf() {
    if (!sitz) return;
    parcoursNr = sitz.parcours; sitz = null; kamera.zoom = 1; kamera.updateProjectionMatrix();
    LOTTETURNIER.knoepfeWeg();
  }
  var TRIBUENE_KERN = {
    komm: function (nr, zurueck) {
      verlasseWelt(); hofPferd = null; T = null;
      sitz = { x: 5.75, y: 3.75, z: PLATZ.tiefe / 2 + 6.1, parcours: parcoursNr }; parcoursNr = nr; rueckkehr = zurueck; kameraSprung = true;
    },
    warten: function (outfit) { zurueckSetzen(); pferd.setzeOutfit(outfit); pferd.setzeAuszeichnung(false); setzeModus('warten', 'im-warten'); },
    ehrung: function (outfit, schleife) { zurueckSetzen(); pferd.setzeOutfit(outfit); pferd.setzeAuszeichnung(!!schleife); setzeModus('ehrung', 'im-ehrung'); },
    ritt: function (reiter, opt) { starteRitt(reiter, opt); }, heim: function () { heim(); },
    jubel: function (staerke, zeit) { platz.stadion.jubel(staerke, zeit); },
    vorSprung: function () { var h = hindernisse[Z.naechstes]; return h && Z.modus === 'ritt' && Z.pferdModus === 'lauf' ? h.s - Z.s : -1; }
  };
  // Der Blick von der Tribüne folgt dem Pferd, weit weg wird herangezoomt
  function kameraTribuene(dt) {
    var p = pferd.wurzel.position, e = Math.hypot(p.x - sitz.x, p.z - sitz.z), k = kameraSprung ? 1 : 1 - Math.exp(-4 * dt), zoom = Math.max(1, Math.min(2.1, e / 17));
    kamera.position.set(sitz.x, sitz.y, sitz.z); kamBlick.set(p.x, 1.2, p.z);
    blickJetzt.lerp(kamBlick, k); kameraSprung = false;
    hindernisse.forEach(function (h) { h.zone.visible = false; });           // die bunten Streifen im Sand helfen nur dem, der selbst reitet
    kamera.zoom += (zoom - kamera.zoom) * k; kamera.updateProjectionMatrix(); kamera.lookAt(blickJetzt);
  }

  var aktionText = null;
  function setzeAktion(text) {
    if (text === aktionText) return;
    aktionText = text;
    el('springen').textContent = text || 'SPRINGEN';
    document.body.classList.toggle('mit-aktion', !!text);
  }
  var hudText = null;
  function setzeHud(html) {
    if (html === hudText) return;
    hudText = html;
    el('weltHud').innerHTML = html;
  }

  // ---------- Kamera ----------
  var kamZiel = new THREE.Vector3(), kamBlick = new THREE.Vector3(), blickJetzt = new THREE.Vector3();
  var kameraSprung = true;
  function bewegeKamera(dt) {
    var p = pferd.wurzel.position;
    if (sitz && Z.modus !== 'ehrung') { kameraTribuene(dt); return; }
    if (kamera.zoom !== 1) { kamera.zoom = 1; kamera.updateProjectionMatrix(); }
    if (Z.modus === 'menue' || Z.modus === 'warten' || Z.modus === 'ehrung') {
      var w = pferd.wurzel.rotation.y + 0.75 + Math.sin(Z.zeit * 0.35) * 0.75;
      var abstand = window.innerWidth > 760 ? 5.6 : 9.5;
      kamera.position.set(p.x + Math.sin(w) * abstand, 2.3, p.z + Math.cos(w) * abstand);
      blickJetzt.set(p.x, 1.45, p.z);
      kamera.lookAt(blickJetzt);
      kameraSprung = true;
      return;
    }
    richtung(dir);
    kamZiel.set(p.x - dir.x * 8.5, 4.4, p.z - dir.z * 8.5);
    kamBlick.set(p.x + dir.x * 5, 1.3, p.z + dir.z * 5);
    if (kameraSprung) {
      kamera.position.copy(kamZiel); blickJetzt.copy(kamBlick); kameraSprung = false;
    } else {
      kamera.position.lerp(kamZiel, 1 - Math.exp(-3.2 * dt));
      blickJetzt.lerp(kamBlick, 1 - Math.exp(-6 * dt));
    }
    kamera.lookAt(blickJetzt);
  }

  // ---------- Fenstergroesse ----------
  function groesse() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    STARTBILD.groesse(w, h);
    if (welt) {
      welt.kamera.aspect = w / h;
      welt.kamera.updateProjectionMatrix();
      if (welt.groesse) welt.groesse(w, h);
      return;
    }
    kamera.aspect = w / h;
    if (Z.modus === 'menue' || Z.modus === 'ehrung') {
      // Pferd neben das Menue ruecken (nach links, auf dem Handy nach oben)
      if (w > 760) kamera.setViewOffset(w, h, 200, 0, w, h);
      else kamera.setViewOffset(w, h, 0, h * 0.27, w, h);
    } else if (Z.modus === 'warten') {
      kamera.setViewOffset(w, h, 0, h * 0.1, w, h);
    } else {
      kamera.clearViewOffset();
    }
    kamera.updateProjectionMatrix();
  }
  window.addEventListener('resize', groesse);

  // ---------- Steuerung ----------
  function springen(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (Z.modus === 'ritt' && Z.reiter && !Z.reiter.ki) Z.gedrueckt = true;
  }
  var TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'schneller', KeyW: 'schneller', ArrowDown: 'langsamer', KeyS: 'langsamer' };
  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (welt) {
      if (TASTEN[e.code]) { taste[TASTEN[e.code]] = true; e.preventDefault(); }
      else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat && welt.aktion) welt.aktion(); }
      else if (welt.tasteGedrueckt) welt.tasteGedrueckt(e.code);
      return;
    }
    var imRitt = Z.modus === 'ritt' || Z.modus === 'countdown';
    if (TASTEN[e.code] && imRitt && Z.frei) { taste[TASTEN[e.code]] = true; e.preventDefault(); return; }
    if (e.code === 'Space' || (e.code === 'ArrowUp' && !Z.frei)) {
      if (imRitt) {
        e.preventDefault();
        if (!e.repeat) springen();
      }
    }
  });
  window.addEventListener('keyup', function (e) { if (TASTEN[e.code]) taste[TASTEN[e.code]] = false; });
  window.addEventListener('blur', function () { for (var k in taste) taste[k] = false; finger = {}; wisch.lenk = 0; wisch.hoch = 0; });
  // Wischen und Tippen auf dem Bild (iPad, iPhone, auch mit der Maus):
  // tippen = springen, links / rechts wischen = lenken, hoch / runter wischen = schneller / langsamer.
  // Der Finger darf nach dem Wischen liegen bleiben, dann lenkt das Pferd weiter.
  var WISCH = { tot: 12, voll: 70, proMeter: 28, tippZeit: 400 };
  var finger = {};
  function wischLenkung() {
    var summe = 0, hoch = 0;
    for (var id in finger) { summe += finger[id].lenk; hoch += finger[id].hoch || 0; }
    wisch.lenk = Math.max(-1, Math.min(1, summe));
    wisch.hoch = Math.max(-1, Math.min(1, hoch));
  }
  function fingerWeg(e) {
    var f = finger[e.pointerId];
    if (!f) return;
    delete finger[e.pointerId];
    wischLenkung();
    if (welt) {
      if (welt.zeiger) welt.zeiger('ende', e);
      if (e.type === 'pointerup' && !f.achse && performance.now() - f.zeit < WISCH.tippZeit && welt.tipp) welt.tipp(e);
      return;
    }
    if (e.type === 'pointerup' && !f.achse && performance.now() - f.zeit < WISCH.tippZeit) springen(e);
  }
  var flaeche = renderer.domElement;
  flaeche.addEventListener('pointerdown', function (e) {
    if (welt) {
      e.preventDefault();
      finger[e.pointerId] = { x: e.clientX, y: e.clientY, altY: e.clientY, zeit: performance.now(), achse: '', lenk: 0, hoch: 0 };
      try { flaeche.setPointerCapture(e.pointerId); } catch (fehler) {}
      if (welt.zeiger) welt.zeiger('start', e);
      return;
    }
    if (!Z.frei) { springen(e); return; }
    e.preventDefault();
    finger[e.pointerId] = { x: e.clientX, y: e.clientY, altY: e.clientY, zeit: performance.now(), achse: '', lenk: 0 };
    try { flaeche.setPointerCapture(e.pointerId); } catch (fehler) {}
  });
  flaeche.addEventListener('pointermove', function (e) {
    var f = finger[e.pointerId];
    if (!f) return;
    var dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (welt) {
      // in den Welten wirkt der Finger wie ein Steuerknueppel: links/rechts und vor/zurueck gleichzeitig
      if (!f.achse && (Math.abs(dx) >= WISCH.tot || Math.abs(dy) >= WISCH.tot)) f.achse = 'xy';
      if (f.achse && !welt.ohneKnueppel) {
        var wx = Math.abs(dx) - WISCH.tot, wy = Math.abs(dy) - WISCH.tot;
        f.lenk = wx > 0 ? -(dx > 0 ? 1 : -1) * Math.min(1, wx / (WISCH.voll - WISCH.tot)) : 0;
        f.hoch = wy > 0 ? -(dy > 0 ? 1 : -1) * Math.min(1, wy / (WISCH.voll - WISCH.tot)) : 0;
        wischLenkung();
      }
      if (welt.zeiger) welt.zeiger('zug', e);
      return;
    }
    if (!f.achse) {
      if (Math.abs(dx) < WISCH.tot && Math.abs(dy) < WISCH.tot) return;
      f.achse = (Z.mitTempo && Math.abs(dy) > Math.abs(dx)) ? 'y' : 'x';
      f.altY = e.clientY;
    }
    if (f.achse === 'x') {
      var weit = Math.abs(dx) - WISCH.tot;
      f.lenk = weit > 0 ? -(dx > 0 ? 1 : -1) * Math.min(1, weit / (WISCH.voll - WISCH.tot)) : 0;
      wischLenkung();
    } else if (Z.mitTempo && Z.modus === 'ritt') {
      Z.wunschTempo = Math.max(LENKEN.tempoMin, Math.min(LENKEN.tempoMax, Z.wunschTempo + (f.altY - e.clientY) / WISCH.proMeter));
      f.altY = e.clientY;
    }
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { flaeche.addEventListener(ev, fingerWeg); });
  el('springen').addEventListener('pointerdown', function (e) {
    if (welt) { e.preventDefault(); if (welt.aktion) welt.aktion(); return; }
    springen(e);
  });
  // Knoepfe auf dem Bildschirm (fuer Tablet und Handy)
  ['links', 'rechts', 'schneller', 'langsamer'].forEach(function (name) {
    var b = el('knopf-' + name);
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); taste[name] = true; });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { taste[name] = false; }); });
  });

  el('turnier').addEventListener('click', starteTurnier);
  el('training').addEventListener('click', starteTraining);
  el('zumMenue').addEventListener('click', function () { heim(); });
  el('ueberspringen').addEventListener('click', ueberspringe);
  function zeigeTon() { el('ton').textContent = el('weltTon').textContent = SOUND.bild(); }
  el('ton').addEventListener('click', function () { tonAn = SOUND.weiter(); zeigeTon(); meldung(SOUND.text(), 'knapp'); });
  zeigeTon();

  // ---------- 3D-Modelle laden (wenn vorhanden), dann starten ----------
  function textZuPuffer(text) {
    var roh = atob(text), feld = new Uint8Array(roh.length);
    for (var i = 0; i < roh.length; i++) feld[i] = roh.charCodeAt(i);
    return feld.buffer;
  }
  function ladeModelle(fertig) {
    var offen = 1;
    function eins(text, einbauen) {
      if (typeof text !== 'string' || !THREE.GLTFLoader) return;
      offen++;
      function weiter() { if (--offen === 0) fertig(); }
      try {
        new THREE.GLTFLoader().parse(textZuPuffer(text), '', function (g) {
          try { einbauen(g); } catch (e) { console.warn('Modell konnte nicht eingebaut werden', e); }
          weiter();
        }, function (e) { console.warn('Modell konnte nicht geladen werden', e); weiter(); });
      } catch (e) { console.warn(e); weiter(); }
    }
    eins(window.MODELL_PFERD, function (g) { HERDE.vorbereiten(g); pferd.nutzeModell(g); });
    if (--offen === 0) fertig();
  }
  // erst einmal ohne Modelle anzeigen, damit sofort etwas zu sehen ist
  insMenue();
  // Der Hof wird gebaut, solange das Ladebild zu sehen ist. Vorher einmal malen lassen, sonst bleibt der Bildschirm leer.
  ladeModelle(function () {
    setTimeout(function () { STARTBILD.baue(); insMenue(); el('laden').style.display = 'none'; }, 60);
  });

  // ============================================================
  //  FOTOMODUS  -  das Spiel haelt an, man dreht die Kamera frei
  //  um das Pferd und speichert ein Bild (mit oder ohne Rahmen).
  // ============================================================
  var foto = { an: false, kam: new THREE.PerspectiveCamera(50, 1, 0.1, 900), ziel: new THREE.Vector3(), w: 0, h: 0.3, d: 8, rahmen: true, zeiger: {}, klasse: '' };
  function fotoSzene() { return welt ? welt.szene : szene; }
  function fotoStart() {
    if (foto.an || (!welt && Z.modus === 'menue')) return;
    var k = welt ? welt.kamera : kamera, z = foto.ziel;
    k.updateMatrixWorld();
    if (welt && welt.fotoZiel) z.copy(welt.fotoZiel());
    else if (!welt || pferd.wurzel.parent === welt.szene) { pferd.wurzel.getWorldPosition(z); z.y += 1.4; }
    else { k.getWorldDirection(z); z.multiplyScalar(10).add(k.position); }
    var dx = k.position.x - z.x, dy = k.position.y - z.y, dz = k.position.z - z.z;
    foto.d = Math.max(2.5, Math.min(40, Math.hypot(dx, dy, dz)));
    foto.w = Math.atan2(dx, dz); foto.h = Math.max(0.03, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, dy / foto.d)))));
    foto.kam.fov = Math.min(60, k.fov); foto.zeiger = {};
    foto.an = true;
    document.body.classList.add('foto');
    for (var t in taste) taste[t] = false;
    finger = {}; wisch.lenk = 0; wisch.hoch = 0;
  }
  function fotoEnde() {
    foto.an = false;
    document.body.classList.remove('foto');
    letzte = performance.now();
  }
  function fotoBild() {
    var z = foto.ziel, c = Math.cos(foto.h), k = foto.kam;
    k.aspect = window.innerWidth / window.innerHeight; k.updateProjectionMatrix();
    k.position.set(z.x + Math.sin(foto.w) * c * foto.d, z.y + Math.sin(foto.h) * foto.d, z.z + Math.cos(foto.w) * c * foto.d);
    k.lookAt(z);
    renderer.render(fotoSzene(), k);
  }
  function fotoAufnahme() {
    fotoBild();
    var quelle = renderer.domElement, c = document.createElement('canvas'), g;
    if (foto.rahmen) {
      // Rahmen wie bei einem Sofortbild, unten der Name und das Datum
      var rand = Math.round(quelle.width * 0.035), unten = Math.round(quelle.width * 0.1);
      c.width = quelle.width + rand * 2; c.height = quelle.height + rand + unten;
      g = c.getContext('2d');
      g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(quelle, rand, rand);
      g.fillStyle = '#7a3b12'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold ' + Math.round(unten * 0.42) + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
      var wer = spieler[aktiv] ? spieler[aktiv].name : '';
      g.fillText('🐴 ' + wer + ' · ' + new Date().toLocaleDateString('de-DE'), c.width / 2, quelle.height + rand + unten / 2);
    } else {
      c.width = quelle.width; c.height = quelle.height;
      c.getContext('2d').drawImage(quelle, 0, 0);
    }
    var blitz = el('fotoBlitz');
    blitz.classList.remove('an'); void blitz.offsetWidth; blitz.classList.add('an');
    ton(1800, 0.04, 'square', 0.12); ton(900, 0.08, 'square', 0.1, 0.05);
    var name = 'reitturnier-foto-' + Date.now() + '.png';
    c.toBlob(function (blob) {
      if (!blob) return;
      // auf iPad / iPhone ueber "Teilen" (dort kann man das Bild in den Fotos sichern), sonst als Datei speichern
      try {
        var datei = new File([blob], name, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [datei] }) && /iPad|iPhone|Android/i.test(navigator.userAgent + (navigator.maxTouchPoints > 1 ? 'iPad' : ''))) {
          navigator.share({ files: [datei], title: 'Reitturnier' }).catch(function () {});
          return;
        }
      } catch (fehler) { /* dann eben als Datei */ }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }, 'image/png');
    foto.letztes = c;
  }
  // Kamera drehen: ziehen; naeher / weiter: Mausrad oder zwei Finger
  window.addEventListener('pointerdown', function (e) {
    if (!foto.an || e.target !== renderer.domElement) return;
    e.stopPropagation(); e.preventDefault();
    foto.zeiger[e.pointerId] = { x: e.clientX, y: e.clientY };
  }, true);
  window.addEventListener('pointermove', function (e) {
    var p = foto.zeiger[e.pointerId];
    if (!foto.an || !p) return;
    e.stopPropagation();
    var ids = Object.keys(foto.zeiger);
    if (ids.length >= 2) {
      var o = foto.zeiger[ids[0] == e.pointerId ? ids[1] : ids[0]];
      var alt = Math.hypot(p.x - o.x, p.y - o.y), neu = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (alt > 5 && neu > 5) foto.d = Math.max(2, Math.min(60, foto.d * alt / neu));
    } else {
      foto.w -= (e.clientX - p.x) * 0.008;
      foto.h = Math.max(0.03, Math.min(1.45, foto.h + (e.clientY - p.y) * 0.006));
    }
    p.x = e.clientX; p.y = e.clientY;
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (foto.an && foto.zeiger[e.pointerId]) { delete foto.zeiger[e.pointerId]; e.stopPropagation(); } }, true);
  });
  window.addEventListener('wheel', function (e) { if (foto.an) foto.d = Math.max(2, Math.min(60, foto.d * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: true });
  window.addEventListener('keydown', function (e) { if (foto.an) { e.stopPropagation(); if (e.code === 'Escape') fotoEnde(); else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); fotoAufnahme(); } } }, true);
  el('foto').addEventListener('click', fotoStart);
  el('weltFoto').addEventListener('click', fotoStart);
  el('fotoEnde').addEventListener('click', fotoEnde);
  el('fotoAus').addEventListener('click', fotoAufnahme);
  el('fotoRahmen').addEventListener('click', function () { foto.rahmen = !foto.rahmen; el('fotoRahmen').textContent = '🖼️ Rahmen: ' + (foto.rahmen ? 'an' : 'aus'); });

  // ---------- Tempo-Waechter (abgeschaut vom Rennspiel) ----------
  // Dauert ein Bild zu lange, malt das Spiel mit weniger Bildpunkten (etwas unschaerfer, dafuer fluessig).
  // Laeuft es wieder eine Weile ruhig, werden es wieder mehr - aber nie zurueck auf eine Stufe, die schon zu langsam war.
  var TEMPO = { punkte: Math.min(window.devicePixelRatio || 1, 2), max: Math.min(window.devicePixelRatio || 1, 2), min: 0.75, bildZeit: 1 / 60, uhr: 0, ruhig: 0, grenze: 99 };
  function tempoPruefen(roh) {
    if (!(roh > 0) || roh > 0.25) return;          // Fenster war weg oder eine Welt wurde gerade gebaut: nicht mitzaehlen
    TEMPO.bildZeit += (roh - TEMPO.bildZeit) * 0.05;
    TEMPO.uhr += roh;
    if (TEMPO.uhr < 1.5) return;
    TEMPO.uhr = 0;
    var neu = TEMPO.punkte;
    if (TEMPO.bildZeit > 1 / 40 && TEMPO.punkte > TEMPO.min) { TEMPO.grenze = TEMPO.punkte; neu = Math.max(TEMPO.min, TEMPO.punkte - 0.25); TEMPO.ruhig = 0; }
    else if (TEMPO.bildZeit < 1 / 55) {
      var hoch = Math.min(TEMPO.max, TEMPO.punkte + 0.25);
      if (++TEMPO.ruhig >= 4 && hoch > TEMPO.punkte && !(hoch >= TEMPO.grenze)) { neu = hoch; TEMPO.ruhig = 0; }
    } else TEMPO.ruhig = 0;
    if (neu !== TEMPO.punkte) { TEMPO.punkte = neu; renderer.setPixelRatio(neu); renderer.setSize(window.innerWidth, window.innerHeight); }
  }

  var letzte = performance.now(), angehalten = false;
  // Wie heißt die Welt, die gerade läuft? (für Messanzeige und Fehler-Protokoll)
  function weltName() {
    if (!welt) return Z.modus === 'menue' ? 'menue' : 'springen';
    for (var n in WELTEN) if (WELTEN[n] === welt) return n;
    return 'welt';
  }
  function bild(jetzt) {
    var dt = Math.min(0.05, (jetzt - letzte) / 1000);
    if (!foto.an) tempoPruefen((jetzt - letzte) / 1000);
    var vorher = letzte;
    letzte = jetzt;
    if (foto.an) { fotoBild(); requestAnimationFrame(bild); return; }
    requestAnimationFrame(bild);                 // zuerst das nächste Bild bestellen: Dann läuft das Spiel auch nach einem Fehler weiter
    var roh = (jetzt - vorher) / 1000;
    if (welt) {
      Z.zeit += dt;
      // Geht in einer Welt etwas schief, schreibt TECHNIK es auf. Passiert es immer wieder, kommt eine Karte mit „Zurück zum Menü“.
      try {
        if (!angehalten) {
          var weltVorher = welt;
          welt.schritt(dt, Z.zeit);
          // Ist man in diesem Bild über den Hofrand gegangen, hat die neue Welt noch nichts gerechnet (Kamera, Licht).
          // Dann rechnet sie gleich einen winzigen Schritt – sonst wäre dieses eine Bild schwarz (das war das Flackern).
          if (welt && welt !== weltVorher) welt.schritt(0.001, Z.zeit);
          WETTER.schritt(dt, welt); WEGWEISER.schritt(dt); TECHNIK.bildGut();
        }
      } catch (fehler) { angehalten = TECHNIK.weltFehler(fehler, weltName()); }
      if (angehalten && !el('karte').classList.contains('offen')) angehalten = false;      // Karte ist zu: weiter versuchen
      TECHNIK.sparen(welt && welt.szene, roh);
      try { if (welt) renderer.render(welt.szene, welt.kamera); } catch (fehler2) { TECHNIK.merke(fehler2, weltName() + ' (malen)'); }
      TECHNIK.bild(roh, weltName(), TEMPO.punkte);
      return;
    }
    try {
      // Im Menü lebt der Hof (js/startbild.js). Auf der Seite „Turniere“ und beim Springen ist es das Stadion.
      if (Z.modus === 'menue' && STARTBILD.dran()) { STARTBILD.bild(dt, renderer); TECHNIK.sparen(STARTBILD.szene(), roh); TECHNIK.bild(roh, 'Startbild', TEMPO.punkte); return; }
      STARTBILD.aus();
      schritt(dt);
      bewegeFallTeile(dt);
      platz.stadion.bewege(dt, Z.zeit);
      bewegeKamera(dt);
      TECHNIK.sparen(szene, roh);
      renderer.render(szene, kamera);
    } catch (fehler3) { TECHNIK.merke(fehler3, weltName()); }
    TECHNIK.bild(roh, weltName(), TEMPO.punkte);
  }
  requestAnimationFrame(bild);

  // ---------- Was die Welten vom Spiel benutzen duerfen ----------
  window.KERN = {
    renderer: renderer, el: el, lade: lade, speichere: speichere, esc: esc, gauss: gauss, kopie: kopie,
    ton: ton, huf: huf, galoppTon: galoppTon, klang: klang, applaus: function (d, l) { var a = stadionAn; stadionAn = true; applaus(d, l); stadionAn = a; },
    taste: taste, wisch: wisch, meldung: meldung, zeigeKarte: zeigeKarte, schliesseKarte: schliesseKarte,
    pferd: pferd, betrete: betreteWelt, insMenue: insMenue, springen: springenVomHof, tribuene: TRIBUENE_KERN,
    setzeAktion: setzeAktion, setzeHud: setzeHud,
    spieler: function () { return spieler[aktiv]; },
    welt: function () { return welt; },
    zufallsOutfit: zufallsOutfit, gegnerStufe: function () { return gegnerStufe; },
    steuerung: function () { return steuerung; }, baueWeg: baueWeg,
    zeit: function () { return Z.zeit; },
    // Finger-Steuerknueppel loslassen (wenn eine Welt die Finger fuer etwas anderes braucht, z. B. die Kamera)
    fingerDa: function (id) { return !!finger[id]; },
    stoppeFinger: function () { for (var id in finger) { finger[id].lenk = 0; finger[id].hoch = 0; finger[id].achse = 'aus'; } wischLenkung(); },
    speichereSpieler: speichereSpieler, baueMenue: function () { baueMenue(); }
  };
  TECHNIK.start(renderer, window.KERN);
  if (SPEICHER.gerettet()) TECHNIK.merke(new Error('Der Spielstand war nicht lesbar. Die Sicherungskopie vom letzten Start wurde geladen.'), 'Spielstand');
  window.addEventListener('wheel', function (e) { if (welt && welt.rad && !foto.an && e.target === renderer.domElement) welt.rad(e.deltaY); }, { passive: true });
  renderer.domElement.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el('weltZurueck').addEventListener('click', function () { if (welt && welt.zurueck) welt.zurueck(); else insMenue(); });
  el('weltTon').addEventListener('click', function () { tonAn = SOUND.weiter(); zeigeTon(); meldung(SOUND.text(), 'knapp'); });

  // fuer Tests und zum Ausprobieren in der Konsole
  window.SPIEL = {
    zustand: Z, wisch: wisch, hindernisse: function () { return hindernisse; }, springen: springen, timing: TIMING,
    foto: foto, fotoStart: fotoStart, fotoEnde: fotoEnde, fotoAufnahme: fotoAufnahme,
    info: function () { return renderer.info; }, weltName: weltName, raeumeWelt: raeumeWelt,
    turnier: function () { return T; }, taste: taste, ueberspringe: ueberspringe, pferd: pferd,
    // Zeit vorspulen (fuer Tests): rechnet sek Sekunden in kleinen Schritten
    vor: function (sek) { for (var t = 0; t < sek; t += 0.04) { Z.zeit += welt ? 0.04 : 0; if (welt) { welt.schritt(0.04, Z.zeit); WEGWEISER.schritt(0.04); } else { schritt(0.04); bewegeFallTeile(0.04); } } }
  };
})();
