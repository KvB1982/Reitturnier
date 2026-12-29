// ============================================================
//  PFLEGE  -  in der Box: abspritzen, striegeln, Hufe auskratzen,
//  ausmisten, einstreuen, schmuecken, Halfter anlegen
// ============================================================
var PFLEGE = (function () {
  'use strict';
  var hof = null, P = null, box = null, werkzeug = null, knoepfe = {};
  var strahl = null, spritzer = null, hufRinge = [], halme = [];
  var strahlTon = 0;
  var zeigerUnten = false, zx = 0, zy = 0, altX = 0, altY = 0;
  var wurf = new THREE.Raycaster(), maus = new THREE.Vector2(), v = new THREE.Vector3(), v2 = new THREE.Vector3();
  // Die Figur putzt wirklich: Sie geht am Pferd entlang zu der Stelle, an der der Finger ist, und streckt den Arm mit dem Werkzeug genau dorthin
  var griffe = null, zielP = new THREE.Vector3(), zielZeit = 0, stehSeite = 1, lokal = new THREE.Vector3(), schlauchLinie = null, zeichenWar = null;
  var NAH_PUTZEN = 0.62, NAH_SCHLAUCH = 1.25;      // so weit steht die Figur neben dem Pferd (Meter)
  var warSchmutzig = false, warMistig = false, warHufe = false, warStroh = false, hudZeit = 0, aussen = false, drehZiel = null, seiteGesagt = false;
  var HINWEIS = {
    schlauch: '🚿 Halte den Finger (oder die Maus) auf das Pferd und spritze den Schlamm ab. Mit 🔄 dreht sich das Pferd um: Die andere Seite muss auch sauber werden!',
    striegel: '🧽 Reibe mit dem Striegel über das Fell, bis es glänzt. Mit 🔄 kommt die andere Seite dran.',
    hufe: '🦶 Kratze jeden Huf aus: Reibe über die roten Kreise an den Hufen.',
    mist: '🧹 Tippe die Mistäpfel an, um sie in die Schubkarre zu werfen.',
    stroh: '🌾 Tippe auf den Boxenboden, um frisches Stroh zu verteilen.'
  };

  function bild(welt) {
    v.copy(welt).project(hof.kamera);
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight, vorn: v.z < 1 };
  }
  function trefferFell(x, y) {
    maus.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    wurf.setFromCamera(maus, hof.kamera);
    var t = wurf.intersectObject(P.tier.farbe.netz, false);
    return t.length ? t[0] : null;
  }
  function bodenPunkt(x, y) {
    maus.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    wurf.setFromCamera(maus, hof.kamera);
    var r = wurf.ray;
    if (r.direction.y > -0.01) return null;
    var t = -r.origin.y / r.direction.y;
    return v2.copy(r.direction).multiplyScalar(t).add(r.origin);      // js/hengsthof.js putzt nur draußen: dort braucht man den Boden nicht
  }

  function sichtSeite() { return box.v * Math.sin(P.kurs) >= 0 ? 1 : -1; }      // welche Seite des Pferdes schaut zur Kamera?
  function start(h, pferd, platz) {
    hof = h; P = pferd; box = platz || P.box; aussen = !!platz; drehZiel = null; seiteGesagt = false;
    hof.setzeModus('pflege');
    var S = hof.spielerin();
    S.x = box.xc + 1.55; S.z = P.z + box.v * 0.75; S.kurs = box.v > 0 ? Math.PI : 0; S.tempo = 0;
    if (box.front) box.front.visible = false;
    // Der goldene Rahmen und die Wimpel der eigenen Box hängen sonst genau vor dem Kopf des Pferdes
    var mz = !aussen && hof.meinZeichen ? hof.meinZeichen() : null;
    zeichenWar = mz && mz.visible ? mz : null; if (zeichenWar) zeichenWar.visible = false;
    baueGriffe(S.figur); zeigeGriff(null);
    P.versteckt = true; if (P.schild) P.schild.visible = false;
    stelleKamera();
    warSchmutzig = P.st.schmutz > 0.12; warMistig = P.st.mist > 0.1; warHufe = P.st.hufe > 0.2; warStroh = P.st.stroh < 0.7;
    P.tier.setzeSchmutz(P.st.schmutz);
    // Wasserstrahl
    if (!strahl) {
      strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.012, 1, 8), new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.75 }));
      strahl.geometry.translate(0, 0.5, 0);
      spritzer = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8f1ff, transparent: true, opacity: 0.6 }));
    }
    hof.szene.add(strahl); hof.szene.add(spritzer);
    strahl.visible = false; spritzer.visible = false;
    // Hufe: Kreise, die man auskratzen muss
    hufRinge.forEach(function (r) { hof.szene.remove(r.netz); });
    hufRinge = [];
    var schmutzig = Math.round(Math.min(1, P.st.hufe) * 4);
    ['f_toeL', 'f_toeR', 'r_toeL', 'r_toeR'].forEach(function (name, i) {
      var netz = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.17, 20), new THREE.MeshBasicMaterial({ color: 0xe5412d, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false }));
      netz.renderOrder = 6;
      hof.szene.add(netz);
      hufRinge.push({ netz: netz, knochen: P.tier.knochen[name], rest: i < schmutzig ? 6 : 0 });
    });
    werkzeug = null;
    baueLeiste();
    waehle('schlauch');
    if (P.st.schmutz < 0.1) waehle(P.st.hufe > 0.2 ? 'hufe' : aussen ? 'striegel' : P.st.mist > 0.1 ? 'mist' : P.st.stroh < 0.7 ? 'stroh' : 'striegel');
  }
  function boden() { return hof.bodenY || 0; }      // auf dem Hof ist der Boden bei 0, im Gestüt (js/hengsthof.js) liegt er höher
  function stelleKamera() {
    var hochkant = window.innerWidth < window.innerHeight;
    var ab = hochkant ? 2.9 : 1.9;
    // etwas weiter zurück und höher als früher: So passt das ganze Pferd mit Kopf ins Bild
    hof.setzeKamera({
      pos: new THREE.Vector3(box.xc, (hochkant ? 3.0 : 2.55) + boden(), box.zVorn - box.v * ab),
      blick: new THREE.Vector3(box.xc, 1.05 + boden(), P.z - box.v * 0.4)
    });
  }

  function baueLeiste() {
    knoepfe = {};
    var liste = [
      { id: 'schlauch', bild: '🚿', text: 'Abspritzen' }, { id: 'striegel', bild: '🧽', text: 'Striegeln' }, { id: 'wenden', bild: '🔄', text: 'Andere Seite' }, { id: 'hufe', bild: '🦶', text: 'Hufe' },
      { id: 'mist', bild: '🧹', text: 'Ausmisten' }, { id: 'stroh', bild: '🌾', text: 'Einstreuen' },
      { id: 'schmuck', bild: '🎀', text: 'Schmücken' }, { id: 'halfter', bild: '🐴', text: 'Mitnehmen', klasse: 'los' }, { id: 'ende', bild: '✔️', text: 'Fertig' }
    ];
    if (hof.ohneSchmuck) liste = liste.filter(function (w) { return w.id !== 'schmuck'; }).map(function (w) { return w.id === 'halfter' ? { id: 'halfter', bild: '✔️', text: 'Fertig', klasse: 'los' } : w; });      // die Hengste im Gestüt
    if (aussen) liste = liste.filter(function (w) { return w.id !== 'mist' && w.id !== 'stroh' && w.id !== 'ende'; });
    liste.forEach(function (w) {
      w.tun = function () {
        if (w.id === 'ende') ende();
        else if (w.id === 'wenden') wende();
        else if (w.id === 'halfter') { var pferd = P, drau = aussen; ende(); if (!drau) hof.nimm(pferd); }
        else if (w.id === 'schmuck') hof.zeigeSchmuck(P);
        else waehle(w.id);
      };
    });
    hof.zeigeWerkzeug(liste);
    liste.forEach(function (w) { knoepfe[w.id] = w.knopf; });
    zeigeFertig();
  }
  // das Pferd dreht sich um, damit man die andere Seite putzen kann
  function wende() {
    if (drehZiel !== null) return;
    drehZiel = P.kurs + Math.PI;
    if (knoepfe.wenden) knoepfe.wenden.classList.remove('blink');
    KERN.huf(0.1, 220); KERN.huf(0.1, 240, 0.25); KERN.huf(0.1, 220, 0.5);
    KERN.meldung('Komm, dreh dich um!', 'gut');
  }
  function waehle(id) {
    werkzeug = id;
    for (var k in knoepfe) knoepfe[k].classList.toggle('aktiv', k === id);
    hof.setzeHinweis(HINWEIS[id] || null);
    zeigeGriff(id);
  }
  function zeigeFertig() {
    if (!P) return;
    var sauber = P.st.schmutz < 0.05;
    if (knoepfe.schlauch) knoepfe.schlauch.classList.toggle('fertig', sauber);
    if (knoepfe.striegel) knoepfe.striegel.classList.toggle('fertig', sauber);
    if (knoepfe.hufe) knoepfe.hufe.classList.toggle('fertig', P.st.hufe < 0.05);
    if (knoepfe.mist) knoepfe.mist.classList.toggle('fertig', P.st.mist < 0.05);
    if (knoepfe.stroh) knoepfe.stroh.classList.toggle('fertig', P.st.stroh > 0.95);
  }
  function lohn(anzahl, text) {
    STAND.daten.muenzen += anzahl; STAND.speichere();
    KERN.meldung(text + '  +' + anzahl + ' 🪙', 'perfekt');
    KERN.klang('perfekt');
    zeigeFertig();
  }

  function putze(x, y, staerke, radius, grenze) {
    var t = trefferFell(x, y);
    if (!t) return null;
    zielP.copy(t.point); zielZeit = 0.5;
    var turbo = STAND.daten.besitz.putz_turbo ? 2 : 1;
    var weg = P.tier.farbe.putze(t.face.a, radius, staerke * turbo, grenze);
    if (weg > 0) {
      P.st.schmutz = P.tier.farbe.schmutzGrad();
      if (P.st.schmutz < 0.035) {
        P.st.schmutz = 0; P.tier.setzeSchmutz(0);
        if (warSchmutzig) { warSchmutzig = false; lohn(3, 'Blitzblank von beiden Seiten!'); HOFTAG.zaehle('putzen', 1); STAND.merke('sauber', 1); }
        if (knoepfe.wenden) knoepfe.wenden.classList.remove('blink');
      } else if (!seiteGesagt && P.tier.farbe.schmutzSeite(sichtSeite()) < 0.03 && P.tier.farbe.schmutzSeite(-sichtSeite()) > 0.05) {
        seiteGesagt = true;
        KERN.meldung('Diese Seite glänzt! Jetzt die andere: 🔄', 'gut'); KERN.klang('gut');
        if (knoepfe.wenden) knoepfe.wenden.classList.add('blink');
      }
    }
    return t;
  }

  function zeiger(typ, e) {
    if (!P) return;
    if (typ === 'start') {
      zeigerUnten = true; zx = altX = e.clientX; zy = altY = e.clientY;
      tippe(zx, zy);
    } else if (typ === 'zug') {
      zx = e.clientX; zy = e.clientY;
      var weg = Math.hypot(zx - altX, zy - altY);
      if (weg < 6) return;
      if (werkzeug === 'striegel' && zeigerUnten) {
        if (putze(zx, zy, Math.min(0.5, weg / 60), 0.27)) { SOUND.schleife('buerste', 0.7); if (!SOUND.bereit() && Math.random() < 0.3) KERN.huf(0.03, 1800); }
      } else if (werkzeug === 'hufe' && zeigerUnten) kratze(zx, zy);
      altX = zx; altY = zy;
    } else { zeigerUnten = false; strahl.visible = false; spritzer.visible = false; }
  }
  function kratze(x, y) {
    var beste = null, bd = 60;
    hufRinge.forEach(function (r) {
      if (r.rest <= 0) return;
      var b = bild(r.netz.position), d = Math.hypot(b.x - x, b.y - y);
      if (d < bd) { bd = d; beste = r; }
    });
    if (!beste) return;
    zielP.copy(beste.netz.position); zielZeit = 0.8;
    beste.rest--;
    KERN.huf(0.06, 900 + Math.random() * 500);
    if (beste.rest <= 0) {
      KERN.klang('gut');
      var offen = hufRinge.filter(function (r) { return r.rest > 0; }).length;
      P.st.hufe = offen / 4;
      if (!offen && warHufe) { warHufe = false; lohn(2, 'Alle Hufe sauber!'); HOFTAG.zaehle('hufe', 1); STAND.merke('hufe', 1); }
      zeigeFertig();
    }
  }
  function tippe(x, y) {
    if (werkzeug === 'hufe') kratze(x, y);
    else if (werkzeug === 'mist') {
      var beste = -1, bd = 55;
      box.mist.forEach(function (m, i) { var b = bild(m.position), d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; beste = i; } });
      if (beste < 0) return;
      var m = box.mist.splice(beste, 1)[0];
      hof.szene.remove(m);
      P.st.mist = box.mist.length / 8;
      if (!SOUND.spiel('gabel', 0.7)) { KERN.ton(200, 0.08, 'square', 0.08); KERN.ton(140, 0.1, 'square', 0.08, 0.07); }
      if (!box.mist.length) { P.st.mist = 0; if (warMistig) { warMistig = false; lohn(2, 'Box ausgemistet!'); HOFTAG.zaehle('box', 1); } }
      zeigeFertig();
    } else if (werkzeug === 'stroh') {
      if (P.st.mist > 0.3) { KERN.meldung('Erst ausmisten!', 'knapp'); return; }
      var p = bodenPunkt(x, y);
      if (!p || Math.abs(p.x - box.xc) > 1.9 || (p.z - box.zVorn) * box.v < 0 || (p.z - box.zHinten) * box.v > 0) return;
      // ein Bündel frisches Stroh fällt dorthin, wo man getippt hat
      for (var i = 0; i < 2; i++) halme.push(STREU.buendel(hof.szene, p.x + (Math.random() - 0.5) * 0.7, p.z + (Math.random() - 0.5) * 0.7, 0.12 + Math.random() * 0.04));
      KERN.huf(0.04, 2400);
      var alt = P.st.stroh;
      P.st.stroh = Math.min(1, P.st.stroh + 0.13);
      if (P.st.stroh >= 1 && alt < 1 && warStroh) { warStroh = false; lohn(2, 'Frisch eingestreut!'); HOFTAG.zaehle('stroh', 1); }
      hof.zeigeZustand(P);
      zeigeFertig();
    }
  }

  // ---------- Werkzeug in der Hand und eine Figur, die wirklich putzt ----------
  function baueGriffe(f) {
    if (griffe && griffe.figur === f) return;
    var hand = f.gelenke.handR;
    griffe = { figur: f, striegel: new THREE.Group(), duese: new THREE.Group(), kratzer: new THREE.Group(), spitze: new THREE.Object3D() };
    // Striegel: Holzrücken mit dunklen Borsten, die Borsten zeigen vom Arm weg (zum Fell)
    BAU.kasten(0.075, 0.035, 0.14, 0x9a6b3f, griffe.striegel, 0, -0.04, 0.02);
    BAU.kasten(0.068, 0.035, 0.13, 0x2e2a26, griffe.striegel, 0, -0.075, 0.02);
    BAU.kasten(0.03, 0.03, 0.09, 0x7a4a2a, griffe.striegel, 0, -0.015, 0.02);
    // Spritzdüse am Schlauch
    BAU.walze(0.022, 0.022, 0.12, 0x2f8a3a, griffe.duese, 0, -0.03, 0.03, 8).rotation.x = Math.PI / 2;
    BAU.walze(0.03, 0.018, 0.1, 0xe6c229, griffe.duese, 0, -0.03, 0.12, 8).rotation.x = Math.PI / 2;
    griffe.spitze.position.set(0, -0.03, 0.18); griffe.duese.add(griffe.spitze);
    // Hufkratzer
    BAU.walze(0.016, 0.016, 0.12, 0xc0392b, griffe.kratzer, 0, -0.02, 0, 6);
    BAU.kasten(0.012, 0.07, 0.012, 0x9aa0a8, griffe.kratzer, 0, -0.1, 0.02);
    [griffe.striegel, griffe.duese, griffe.kratzer].forEach(function (g) { g.traverse(function (o) { if (o.isMesh) o.castShadow = false; }); hand.add(g); });
    if (!schlauchLinie) {
      schlauchLinie = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(10).fill(0).map(function () { return new THREE.Vector3(); })), new THREE.LineBasicMaterial({ color: 0x2f8a3a }));
      schlauchLinie.frustumCulled = false;
    }
    hof.szene.add(schlauchLinie); schlauchLinie.visible = false;
  }
  function zeigeGriff(id) {
    if (!griffe) return;
    griffe.striegel.visible = id === 'striegel';
    griffe.duese.visible = id === 'schlauch';
    griffe.kratzer.visible = id === 'hufe';
    if (schlauchLinie) schlauchLinie.visible = id === 'schlauch';
  }
  function grenze(x, a, b) { return Math.max(a, Math.min(b, x)); }
  // Arm so stellen, dass die Hand (mit Werkzeug) auf den Punkt zeigt; gerechnet im Rahmen des Oberkörpers
  function armAuf(f, punkt, werkzeugLang, extra) {
    var G = f.gelenke;
    f.wurzel.updateMatrixWorld(true);
    lokal.copy(punkt); G.rumpf.worldToLocal(lokal); lokal.sub(G.armR.position);
    var d = lokal.length(), L1 = Math.abs(G.ellR.position.y) || 0.25, L2 = (Math.abs(G.handR.position.y) || 0.26) + werkzeugLang;
    lokal.normalize();
    var c = Math.asin(grenze(lokal.x, -1, 1)), a = Math.atan2(-lokal.z, -lokal.y), knick = 0;
    if (d < L1 + L2) {
      knick = Math.PI - Math.acos(grenze((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
      a += Math.asin(grenze(L2 * Math.sin(knick) / Math.max(d, 0.05), -1, 1));
    }
    var pose = { armR: [a, 0, c], ellR: [-knick, 0, 0], armL: [-0.45, 0, 0.18], ellL: [-0.4, 0, 0], kopf: [0.15, 0, 0], rumpf: [0.08 + grenze((d - L1 - L2) * 1.4, 0, 0.45), 0, 0] };
    if (extra) for (var k in extra) pose[k] = extra[k];
    f.setzePose(pose);
  }
  function figurSchritt(dt) {
    var S = hof.spielerin(), f = S.figur;
    if (!griffe || griffe.figur !== f) baueGriffe(f);
    zielZeit -= dt;
    var aktiv = zielZeit > 0 && (werkzeug === 'striegel' || werkzeug === 'schlauch' || werkzeug === 'hufe');
    // Längsrichtung des Pferdes und die Seite, die zur Kamera schaut
    var fx = Math.sin(P.kurs), fz = Math.cos(P.kurs), nx = -fz, nz = fx;
    if ((hof.kamera.position.x - P.x) * nx + (hof.kamera.position.z - P.z) * nz < 0) { nx = -nx; nz = -nz; }
    var laengs = aktiv ? grenze((zielP.x - P.x) * fx + (zielP.z - P.z) * fz, -1.15, 1.15) : 0.75 * stehSeite;
    if (aktiv && Math.abs(laengs) > 0.3) stehSeite = laengs > 0 ? 1 : -1;
    // Die Figur steht seitlich versetzt neben der Stelle, damit man sieht, was sie putzt
    var nah = werkzeug === 'schlauch' ? NAH_SCHLAUCH : werkzeug === 'hufe' && aktiv ? 0.55 : NAH_PUTZEN + (aktiv ? 0 : 0.15);
    var ab = laengs + stehSeite * (werkzeug === 'schlauch' ? 0.55 : 0.42);
    var sx = P.x + fx * ab + nx * nah, sz = P.z + fz * ab + nz * nah;
    if (!aussen) { sx = grenze(sx, box.xc - 1.55, box.xc + 1.55); var z0 = Math.min(box.zVorn, box.zHinten) + 0.35, z1 = Math.max(box.zVorn, box.zHinten) - 0.35; sz = grenze(sz, z0, z1); }
    var dx = sx - S.x, dz = sz - S.z, e = Math.hypot(dx, dz), tempo = e > 0.04 ? Math.min(2.2, e * 4) : 0;
    if (e > 0.001) { var w = Math.min(e, tempo * dt); S.x += dx / e * w; S.z += dz / e * w; }
    S.tempo = tempo; S.phase += tempo * dt * 4.2;
    // zum Ziel schauen (oder zum Pferd)
    var bx = aktiv ? zielP.x : P.x + fx * laengs, bz = aktiv ? zielP.z : P.z + fz * laengs;
    var soll = Math.atan2(bx - S.x, bz - S.z), diff = Math.atan2(Math.sin(soll - S.kurs), Math.cos(soll - S.kurs));
    S.kurs += diff * Math.min(1, dt * 8);
    f.wurzel.position.set(S.x, boden(), S.z); f.wurzel.rotation.y = S.kurs;
    if (werkzeug === 'mist' || werkzeug === 'stroh') f.setzePose('schaufeln');
    else if (aktiv && werkzeug === 'hufe') armAuf(f, zielP, 0.08, { rumpf: [0.75, 0, 0], beinL: [-0.6, 0, 0], knieL: [0.9, 0, 0], beinR: [-0.3, 0, 0], knieR: [0.6, 0, 0], hoch: 0.66 });
    else if (aktiv) armAuf(f, zielP, werkzeug === 'schlauch' ? 0.12 : 0.07);
    else f.setzePose({ armR: [-0.55, 0, -0.12], ellR: [-0.95, 0, 0], armL: [-0.15, 0, 0.1], rumpf: [0.04, 0, 0] });
    // der Schlauch hängt von der Düse zum Wasserhahn an der Boxentür
    if (schlauchLinie && schlauchLinie.visible && griffe.duese.visible) {
      griffe.spitze.getWorldPosition(v);
      var hx = aussen ? P.x - fx * 2.5 + nx * 2.5 : box.xc - 1.7, hz = aussen ? P.z - fz * 2.5 + nz * 2.5 : box.zVorn, pos = schlauchLinie.geometry.attributes.position;
      for (var i = 0; i < 10; i++) {
        var t = i / 9;
        pos.setXYZ(i, v.x + (hx - v.x) * t, Math.max(0.03 + boden(), boden() + (v.y - boden()) * (1 - t) * (1 - t)), v.z + (hz - v.z) * t);
      }
      pos.needsUpdate = true;
    }
  }

  function schritt(dt, zeit) {
    if (!P) return;
    if (drehZiel !== null) {
      P.kurs = Math.min(drehZiel, P.kurs + dt * 2.6);
      P.tier.wurzel.rotation.y = P.kurs;
      if (P.kurs >= drehZiel) { P.kurs = Math.atan2(Math.sin(drehZiel), Math.cos(drehZiel)); drehZiel = null; seiteGesagt = false; }
    }
    // Wasserstrahl, solange der Finger auf dem Pferd liegt
    if (werkzeug === 'schlauch' && zeigerUnten) {
      var t = putze(zx, zy, 2.4 * dt, 0.36, 0.28);
      maus.set(zx / window.innerWidth * 2 - 1, -(zy / window.innerHeight) * 2 + 1);
      wurf.setFromCamera(maus, hof.kamera);
      var ende = t ? t.point : v2.copy(wurf.ray.direction).multiplyScalar(5).add(wurf.ray.origin);
      if (!t) { zielP.copy(ende); zielZeit = 0.3; }
      // der Strahl kommt aus der Spritzdüse in der Hand der Figur
      if (griffe && griffe.duese.visible) griffe.spitze.getWorldPosition(v); else v.set(0.45, -0.5, -0.9).applyMatrix4(hof.kamera.matrixWorld);
      strahl.position.copy(v);
      strahl.lookAt(ende); strahl.rotateX(Math.PI / 2);
      strahl.scale.set(1, v.distanceTo(ende), 1);
      strahl.visible = true;
      spritzer.visible = !!t;
      if (t) { spritzer.position.copy(t.point); spritzer.scale.setScalar(0.8 + Math.sin(zeit * 40) * 0.3); }
      SOUND.schleife('wasser', 0.55);
      strahlTon -= dt;
      if (strahlTon <= 0 && !SOUND.bereit()) { strahlTon = 0.07; KERN.huf(0.02, 3000 + Math.random() * 1500); }
    } else if (strahl.visible) { strahl.visible = false; spritzer.visible = false; }
    // Hufkreise folgen den Hufen
    hufRinge.forEach(function (r) {
      r.netz.visible = werkzeug === 'hufe';
      if (!r.netz.visible || !r.knochen) return;
      r.knochen.getWorldPosition(r.netz.position);
      r.netz.position.y = 0.12 + boden();
      r.netz.quaternion.copy(hof.kamera.quaternion);
      r.netz.material.color.setHex(r.rest > 0 ? 0xe5412d : 0x1faa3c);
      r.netz.scale.setScalar(r.rest > 0 ? 1 + Math.sin(zeit * 6) * 0.1 : 0.8);
    });
    figurSchritt(dt);
    hudZeit -= dt;
    if (hudZeit <= 0) {
      hudZeit = 0.3;
      KERN.setzeHud(REITEN.kachel('Münzen', '🪙 ' + STAND.daten.muenzen) +
        REITEN.kachel(P.def.name, 'Sauber ' + REITEN.messer(1 - P.st.schmutz) + ' &nbsp;Hufe ' + REITEN.messer(1 - P.st.hufe) + (aussen ? '' : ' &nbsp;Box ' + REITEN.messer((1 - P.st.mist) * 0.5 + P.st.stroh * 0.5))));
    }
  }

  function ende(still) {
    if (!P) return;
    var pferd = P;
    P = null;
    pferd.versteckt = false;
    if (drehZiel !== null) { pferd.kurs = Math.atan2(Math.sin(drehZiel), Math.cos(drehZiel)); drehZiel = null; }
    if (box.front) box.front.visible = true;
    if (zeichenWar) { zeichenWar.visible = true; zeichenWar = null; }
    zeigeGriff(null); if (schlauchLinie) schlauchLinie.visible = false;
    hof.spielerin().figur.setzePose('steh');
    hof.szene.remove(strahl); hof.szene.remove(spritzer);
    hufRinge.forEach(function (r) { hof.szene.remove(r.netz); });
    hufRinge = [];
    halme.forEach(function (h2) { hof.szene.remove(h2); });
    halme = [];
    zeigerUnten = false;
    hof.setzeKamera(null);
    hof.zeigeWerkzeug(null);
    hof.setzeHinweis(null);
    hof.setzeModus('frei');
    var S = hof.spielerin();
    S.x = box.xc; S.z = box.zVorn + box.v * 0.8;
    if (box.fertig) box.fertig(pferd);
    STAND.speichere();
    hof.zeigeZustand(pferd);
  }

  return { start: start, schritt: schritt, zeiger: zeiger, ende: ende, pferd: function () { return P; }, waehle: waehle };
})();
