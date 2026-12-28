// ============================================================
//  TIERE  -  Tiere mit Gelenken, die wirklich laufen
//
//  Die Modelle kommen von Meshy: Form, Skelett und Bewegungen.
//  Die Katze wurde mit tools/katze_bau.mjs gebaut, alle anderen sind
//  in Blender aufbereitet (tools/tiere/). Jedes Tier ist eine Datei
//  modelle/umwelt/<datei>.js und wird erst geladen, wenn man es braucht.
//
//  So benutzt man sie:
//    var k = TIERE.neu('hirsch', gruppe, { hoehe: 1.9 });   // hängt sich in die Gruppe, sobald es geladen ist
//    k.spiel('geh');                               // weich in eine andere Bewegung wechseln
//    k.schritt(dt);                                // jedes Bild rufen
//    k.da                                          // true, sobald man es sieht
//  Alle Tiere schauen nach +z (wie alle Figuren: rotation.y = Kurs).
//  KATZE.neu(gruppe, …) gibt es weiter, das ist TIERE.neu('katze', …).
// ============================================================
var TIERE = (function () {
  'use strict';
  // Ein neues Tier ist ein Eintrag hier.
  //   hoehe = so groß ist es im Spiel (Meter, höchste Stelle samt Ohren oder Geweih)
  //   tempo = so schnell läuft es bei Größe 1, damit die Füße nicht rutschen (in Blender ausgemessen)
  var ARTEN = {
    katze: { datei: 'katze_lebt', hoehe: 0.42, tempo: { geh: 0.26, renn: 1.0 } },
    hirsch: { datei: 'hirsch', hoehe: 2.1, tempo: { geh: 0.3, renn: 1.6 } },
    reh: { datei: 'reh', hoehe: 1.35, tempo: { geh: 0.33, renn: 1.8 } },
    fuchs: { datei: 'fuchs', hoehe: 0.78, tempo: { geh: 0.55, renn: 3.7 } },
    hase: { datei: 'hase', hoehe: 0.55, tempo: { geh: 0.5, renn: 2.7 } },
    kuh: { datei: 'kuh', hoehe: 1.65, tempo: { geh: 0.47, renn: 2.6 } },
    schaf: { datei: 'schaf', hoehe: 1.05, tempo: { geh: 0.6, renn: 3.2 } },
    bello: { datei: 'bello', hoehe: 0.85, tempo: { geh: 0.75, renn: 3.7 } },
    storch: { datei: 'storch', hoehe: 1.15, tempo: { geh: 0.5 } }                  // sein Skelett ist in Blender von Hand gebaut
  };
  var vorlagen = {}, wartende = {};
  var BLENDE = 0.35;        // Sekunden für den weichen Wechsel zwischen zwei Bewegungen

  function puffer(text) {
    var roh = atob(text), feld = new Uint8Array(roh.length);
    for (var i = 0; i < roh.length; i++) feld[i] = roh.charCodeAt(i);
    return feld.buffer;
  }
  // Das Modell einmal laden. Alle Tiere einer Art teilen sich Form und Bild, jede bekommt eigene Knochen.
  function lade(art, cb) {
    var NAME = ARTEN[art].datei, vorlage = vorlagen[art];
    if (MODELLE3D.aus() || !THREE.GLTFLoader) return;
    if (vorlage) { cb(vorlage); return; }
    if (wartende[art]) { wartende[art].push(cb); return; }
    wartende[art] = [cb];
    var s = document.createElement('script');
    s.src = 'modelle/umwelt/' + NAME + '.js';
    s.onload = function () {
      if (!MODELLE3D.daten[NAME]) return;
      new THREE.GLTFLoader().parse(puffer(MODELLE3D.daten[NAME]), '', function (g) {
        MODELLE3D.daten[NAME] = null;
        // Die Größe misst man an der Form MIT ihren Knochen (die rohe Form liegt in anderen Maßen in der Datei)
        var kiste = new THREE.Box3();
        g.scene.updateMatrixWorld(true);
        g.scene.traverse(function (o) { if (o.isSkinnedMesh) { o.computeBoundingBox(); kiste.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
        // Meshy stellt die Tiere manchmal schräg hin. An den vier Pfoten sieht man, wohin sie schauen und wo ihre Mitte ist.
        var pf = {}, ort = new THREE.Vector3();
        g.scene.traverse(function (o) { if (o.isBone && /^(front|rear)Toe[LR]$/.test(o.name)) { o.getWorldPosition(ort); pf[o.name] = ort.clone(); } });
        var dreh = 0, mx = 0, mz = 0;
        if (pf.frontToeL && pf.frontToeR && pf.rearToeL && pf.rearToeR) {
          var vx = (pf.frontToeL.x + pf.frontToeR.x) / 2, vz = (pf.frontToeL.z + pf.frontToeR.z) / 2, hx = (pf.rearToeL.x + pf.rearToeR.x) / 2, hz = (pf.rearToeL.z + pf.rearToeR.z) / 2;
          dreh = -Math.atan2(vx - hx, vz - hz); mx = (vx + hx) / 2; mz = (vz + hz) / 2;
        }
        vorlage = vorlagen[art] = { szene: g.scene, clips: g.animations, hoch: kiste.max.y - kiste.min.y, unten: kiste.min.y, dreh: dreh, mx: mx, mz: mz };
        wartende[art].forEach(function (f) { f(vorlage); });
        wartende[art] = null;
      }, function () { /* Modell kaputt: das einfache Tier bleibt */ });
    };
    s.onerror = function () { /* Datei fehlt: das einfache Tier bleibt */ };
    document.head.appendChild(s);
  }
  // Eine Figur mit Knochen kopieren: die Kopie braucht ihre eigenen Knochen, sonst bewegen sich alle Katzen gleich.
  function kopie(quelle) {
    var neu = quelle.clone(), paar = {}, a = [], b = [];
    quelle.traverse(function (o) { a.push(o); }); neu.traverse(function (o) { b.push(o); });
    for (var i = 0; i < a.length; i++) paar[a[i].uuid] = b[i];
    for (i = 0; i < a.length; i++) {
      if (!a[i].isSkinnedMesh) continue;
      var alt = a[i], m = b[i];
      m.skeleton = new THREE.Skeleton(alt.skeleton.bones.map(function (k) { return paar[k.uuid]; }), alt.skeleton.boneInverses);
      m.bind(m.skeleton, alt.bindMatrix);
    }
    return neu;
  }

  // o = { hoehe: Schulterhöhe ungefähr (ganze Katze mit Ohren), schatten: false = wirft keinen Schatten, fertig(k) }
  function neu(art, eltern, o) {
    o = o || {};
    var A = ARTEN[art];
    var K = { netze: [], g: new THREE.Group(), da: false, jetzt: 'steh', mal: 1, mixer: null, akt: {}, wunsch: 'steh', einmal: null };
    K.mal = 1;
    if (eltern) eltern.add(K.g);
    // name = steh | geh | renn | schmus | schlaf | schnupper; tempo = wie schnell abgespielt wird (1 = normal)
    K.spiel = function (name, tempo) {
      K.wunsch = name; K.tempo = tempo || 1;
      if (!K.da) return;
      var a = K.akt[name]; if (!a) return;
      a.timeScale = K.tempo;
      if (K.jetzt === name) return;
      var alt = K.akt[K.jetzt];
      a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play();
      if (alt) alt.crossFadeTo(a, BLENDE, false);
      K.jetzt = name;
    };
    K.schritt = function (dt) { if (K.mixer && K.g.visible) K.mixer.update(dt); };
    // Das Tier ist gerade nicht zu sehen: seine Knochen-Tabelle auf der Grafikkarte freigeben (three.js baut sie von selbst neu)
    K.ruhe = function () { K.netze.forEach(function (t) { if (t.skeleton && t.skeleton.boneTexture) t.skeleton.dispose(); }); };
    // so schnell (m/s) muss die Katze bei dieser Bewegung vorwärtskommen, damit die Pfoten nicht rutschen
    K.tempoVon = function (name) { return (A.tempo[name] || 0) * K.mal; };
    lade(art, function (v) {
      var k = kopie(v.szene);
      K.mal = (o.hoehe || A.hoehe) / v.hoch;
      k.scale.setScalar(K.mal); k.position.set(-v.mx * K.mal, -v.unten * K.mal, -v.mz * K.mal);
      var gerade = new THREE.Group(); gerade.rotation.y = v.dreh; gerade.add(k);      // gerade gedreht: die Nase zeigt nach +z
      k.traverse(function (t) {
        if (!t.isMesh) return;
        K.netze.push(t);
        t.castShadow = o.schatten !== false; t.receiveShadow = false;
        t.frustumCulled = false;       // die Knochen tragen die Form weit weg von ihrer Ruhelage (liegen, strecken)
      });
      K.g.add(gerade);
      K.mixer = new THREE.AnimationMixer(k);
      v.clips.forEach(function (c) { K.akt[c.name] = K.mixer.clipAction(c); });
      K.da = true; K.jetzt = null;
      K.spiel(K.wunsch, K.tempo);
      K.mixer.update(Math.random() * 1.5);
      if (o.fertig) o.fertig(K);
    });
    return K;
  }
  // Ein Tier aus NATUR.tier (js/natur.js, Kugeln und Stäbe) gegen das schöne Modell tauschen, sobald es geladen ist.
  // T.schritt(dt, zeit, tempo, frisst) bleibt gleich und sucht sich die passende Bewegung.
  function verschoenere(T) {
    if (!ARTEN[T.art]) return T;
    var alt = T.g.children.slice(), altSchritt = T.schritt, wechsel = 0;
    var K = neu(T.art, T.g, { fertig: function () { alt.forEach(function (a) { T.g.remove(a); }); } });
    T.modell = K;
    T.schritt = function (dt, zeit, tempo, frisst) {
      if (!K.da) { altSchritt(dt, zeit, tempo, frisst); return; }
      var v = (tempo || 0) / T.g.scale.x, name = 'steh', mal = 1, geh = K.tempoVon('geh'), renn = K.tempoVon('renn');
      if (v > 0.12) {
        // zwischen Gehen und Rennen hin und her zappeln sieht dumm aus: die Grenze liegt höher, wenn das Tier gerade geht
        name = K.akt.renn && v > geh * (K.jetzt === 'renn' ? 1.6 : 2.4) ? 'renn' : 'geh';
        mal = Math.max(0.5, Math.min(2.4, v / (name === 'geh' ? geh : renn)));
      } else if (frisst && K.akt.friss) name = 'friss';
      wechsel -= dt;
      if (name === K.jetzt || wechsel <= 0) { if (name !== K.jetzt) wechsel = 0.3; K.spiel(name, mal); }
      K.schritt(dt);
    };
    return T;
  }
  return { neu: neu, verschoenere: verschoenere, ARTEN: ARTEN };
})();
// Die Katze unter ihrem alten Namen
var KATZE = { neu: function (eltern, o) { return TIERE.neu('katze', eltern, o); } };
