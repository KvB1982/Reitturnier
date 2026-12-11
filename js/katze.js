// ============================================================
//  KATZE  -  eine Katze mit Gelenken, die wirklich läuft
//
//  Das Modell kommt von Meshy (modelle/umwelt/katze_lebt.js, gebaut mit
//  tools/katze_bau.mjs): 43 Knochen und sechs Bewegungen:
//    steh, geh, renn, schmus, schlaf, schnupper
//
//  So benutzt man sie:
//    var k = KATZE.neu(gruppe, { hoehe: 0.42 });   // hängt sich in die Gruppe, sobald sie geladen ist
//    k.spiel('geh');                               // weich in eine andere Bewegung wechseln
//    k.schritt(dt);                                // jedes Bild rufen
//    k.da                                          // true, sobald man sie sieht
//  Die Katze schaut nach +z (wie alle Figuren: rotation.y = Kurs).
// ============================================================
var KATZE = (function () {
  'use strict';
  var NAME = 'katze_lebt';
  var vorlage = null, wartend = null;
  // So schnell läuft die Katze bei Größe 1, damit die Pfoten nicht rutschen (ausgemessen an den Vorderpfoten)
  var TEMPO = { geh: 0.26, renn: 1.0 };
  var BLENDE = 0.35;        // Sekunden für den weichen Wechsel zwischen zwei Bewegungen

  function puffer(text) {
    var roh = atob(text), feld = new Uint8Array(roh.length);
    for (var i = 0; i < roh.length; i++) feld[i] = roh.charCodeAt(i);
    return feld.buffer;
  }
  // Das Modell einmal laden. Alle Katzen teilen sich Form und Bild, jede bekommt eigene Knochen.
  function lade(cb) {
    if (MODELLE3D.aus() || !THREE.GLTFLoader) return;
    if (vorlage) { cb(vorlage); return; }
    if (wartend) { wartend.push(cb); return; }
    wartend = [cb];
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
        // Meshy hat die Katze schräg hingestellt. An den vier Pfoten sieht man, wohin sie schaut und wo ihre Mitte ist.
        var pf = {}, ort = new THREE.Vector3();
        g.scene.traverse(function (o) { if (o.isBone && /^(front|rear)Toe[LR]$/.test(o.name)) { o.getWorldPosition(ort); pf[o.name] = ort.clone(); } });
        var dreh = 0, mx = 0, mz = 0;
        if (pf.frontToeL && pf.frontToeR && pf.rearToeL && pf.rearToeR) {
          var vx = (pf.frontToeL.x + pf.frontToeR.x) / 2, vz = (pf.frontToeL.z + pf.frontToeR.z) / 2, hx = (pf.rearToeL.x + pf.rearToeR.x) / 2, hz = (pf.rearToeL.z + pf.rearToeR.z) / 2;
          dreh = -Math.atan2(vx - hx, vz - hz); mx = (vx + hx) / 2; mz = (vz + hz) / 2;
        }
        vorlage = { szene: g.scene, clips: g.animations, hoch: kiste.max.y - kiste.min.y, unten: kiste.min.y, dreh: dreh, mx: mx, mz: mz };
        wartend.forEach(function (f) { f(vorlage); });
        wartend = null;
      }, function () { /* Modell kaputt: die einfache Katze bleibt */ });
    };
    s.onerror = function () { /* Datei fehlt: die einfache Katze bleibt */ };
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
  function neu(eltern, o) {
    o = o || {};
    var K = { g: new THREE.Group(), da: false, jetzt: 'steh', mal: 1, mixer: null, akt: {}, wunsch: 'steh', einmal: null };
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
    // so schnell (m/s) muss die Katze bei dieser Bewegung vorwärtskommen, damit die Pfoten nicht rutschen
    K.tempoVon = function (name) { return (TEMPO[name] || 0) * K.mal; };
    lade(function (v) {
      var k = kopie(v.szene);
      K.mal = (o.hoehe || 0.42) / v.hoch;
      k.scale.setScalar(K.mal); k.position.set(-v.mx * K.mal, -v.unten * K.mal, -v.mz * K.mal);
      var gerade = new THREE.Group(); gerade.rotation.y = v.dreh; gerade.add(k);      // gerade gedreht: die Nase zeigt nach +z
      k.traverse(function (t) {
        if (!t.isMesh) return;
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
  return { neu: neu, TEMPO: TEMPO };
})();
