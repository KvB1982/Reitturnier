// ============================================================
//  WAGEN  -  Geländewagen und Pferdeanhänger
//  Gebaut in Blender (tools/wagen/wagen.py), alles in echten Metern:
//  vorne = +z, links = +x, der Boden ist bei y = 0.
//  Jedes Fahrzeug besteht aus ein paar Teilen (Karosserie, innen,
//  Rad, Lenkrad, Rampe, Klappe, Stange) und nur drei Sorten Farbe:
//  „lack“ (die Farbe kann man wählen), „matt“ (alles andere, die
//  Farben stecken in der Form) und „glas“ (durchsichtig).
//
//  WAGEN.auto(gruppe)       = zum Fahren: Räder rollen, Lenkrad dreht sich
//  WAGEN.anhaenger(gruppe)  = zum Fahren: Rampe und Klappe gehen auf und zu
//  WAGEN.geparkt(gruppe)    = beide zusammen, stehen nur da (sparsam gemalt)
// ============================================================
var WAGEN = (function () {
  'use strict';
  var GRUEN = 0x2f6a45, ANHAENGER_Z = -4.55;             // so weit hinter der Mitte vom Auto steht die Mitte vom Anhänger
  var RAD = {
    auto: [[0.80, 0.42, 1.36], [0.80, 0.42, -1.36], [-0.80, 0.42, 1.36], [-0.80, 0.42, -1.36]],
    anhaenger: [[0.99, 0.33, 0.04], [0.99, 0.33, -0.72], [-0.99, 0.33, 0.04], [-0.99, 0.33, -0.72]]
  };
  var NAH = 26;                                          // geparkt: Sitze, Heunetz und Trennwand sieht man nur von so nah
  var UNTEN = Math.asin(0.45 / 1.4);                     // so schräg liegt die Rampe auf dem Boden (Ladekante 0,45 m, Rampe 1,4 m)

  var lacke = {}, matt = null, glas = null;
  function stoff(art, farbe) {
    if (!matt) {
      matt = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: true });
      glas = new THREE.MeshStandardMaterial({ color: 0x9fb8c0, roughness: 0.08, transparent: true, opacity: 0.28, depthWrite: false, vertexColors: true });
    }
    if (art === 'lack') return lacke[farbe] = lacke[farbe] || new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.32, vertexColors: true });
    return art === 'glas' ? glas : matt;
  }
  // Teile aus einem geladenen Modell holen: { koerper: [ { form, art, lage } … ], rad: … }. lage = wo das Teil im Modell steckt
  var geholt = {};
  function hole(datei, cb) {
    if (geholt[datei]) { cb(geholt[datei]); return; }
    MODELLE3D.lade(datei, function (v) {
      if (!geholt[datei]) {
        var T = geholt[datei] = {};
        v.szene.updateMatrixWorld(true);
        v.szene.traverse(function (o) {
          if (!o.isMesh) return;
          var n = o; while (n.parent && !/^(koerper|innen|rad|lenkrad|rampe|klappe|stange)$/.test(n.name)) n = n.parent;
          var form = o.geometry.clone();
          (T[n.name] = T[n.name] || []).push({ form: entpacke(form, o.matrixWorld, n), art: o.material.name.split('.')[0] });
        });
      }
      cb(geholt[datei]);
    });
  }
  // Die Zahlen in der Datei sind klein gepackt. Hier werden sie wieder richtige Meter, gerechnet vom Drehpunkt des Teils aus.
  function entpacke(g, welt, teil) {
    var P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, p = [], n = [], c = [], i, v = new THREE.Vector3();
    var ort = DREH[teil.name] || [0, 0, 0], nm = new THREE.Matrix3().getNormalMatrix(welt);
    for (i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(welt); p.push(v.x - ort[0], v.y - ort[1], v.z - ort[2]);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z);
      c.push(C.getX(i) * C.getX(i), C.getY(i) * C.getY(i), C.getZ(i) * C.getZ(i));      // die Farben sind als Wurzel gespeichert, so bleiben dunkle Töne fein
    }
    return { p: p, n: n, c: c, i: Array.prototype.slice.call(g.index.array) };
  }
  var DREH = { rampe: [0, 0.45, -2.3], klappe: [0, 2.53, -2.3] };          // Drehkanten am Heck vom Anhänger

  // Mehrere Teile zu einer Form zusammenkleben. liste = [[roh, Matrix4 oder nichts], …]
  function klebe(liste) {
    var p = [], n = [], c = [], idx = [], v = new THREE.Vector3();
    liste.forEach(function (q) {
      var r = q[0], m = q[1], start = p.length / 3, i;
      for (i = 0; i < r.p.length; i += 3) {
        v.set(r.p[i], r.p[i + 1], r.p[i + 2]); if (m) v.applyMatrix4(m); p.push(v.x, v.y, v.z);
        v.set(r.n[i], r.n[i + 1], r.n[i + 2]); if (m) v.transformDirection(m); n.push(v.x, v.y, v.z);
        c.push(r.c[i], r.c[i + 1], r.c[i + 2]);
      }
      for (i = 0; i < r.i.length; i++) idx.push(r.i[i] + start);
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(idx); g.computeBoundingSphere();
    return g;
  }
  var formen = {};                                       // fertige Formen, jede nur einmal
  function netz(name, art, liste, eltern, farbe, schatten) {
    var k = name + '/' + art; if (!formen[k]) formen[k] = klebe(liste());
    var m = new THREE.Mesh(formen[k], stoff(art, farbe));
    m.castShadow = schatten && art !== 'glas'; m.receiveShadow = art !== 'glas';
    if (art === 'glas') m.renderOrder = 2;
    eltern.add(m); return m;
  }
  function baue(datei, T, teil, eltern, farbe) {
    (T[teil] || []).forEach(function (q) { netz(datei + '/' + teil, q.art, function () { return [[q.form]]; }, eltern, farbe, true); });
  }
  function lage(x, y, z, kipp, dreh) { return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(kipp || 0, dreh || 0, 0)).setPosition(x, y, z); }

  // vier Räder, die rollen und (vorn) einschlagen
  function raeder(datei, T, eltern, orte) {
    return orte.map(function (q) {
      var lenk = new THREE.Group(), roll = new THREE.Group(), seite = new THREE.Group();
      lenk.position.set(q[0], q[1], q[2]); eltern.add(lenk); lenk.add(roll); roll.add(seite);
      if (q[0] < 0) seite.rotation.y = Math.PI;
      baue(datei, T, 'rad', seite, GRUEN);
      return { lenk: lenk, roll: roll, vorn: q[2] > 1, r: q[1] };
    });
  }
  function rolle(R, weg) { R.forEach(function (r) { r.roll.rotation.x = (r.roll.rotation.x + weg / r.r) % (Math.PI * 2); }); }

  // ---------- Auto zum Fahren ----------
  function auto(eltern, farbe) {
    farbe = farbe === undefined ? GRUEN : farbe;
    var R = [], rad = new THREE.Group(), dreh = new THREE.Group();
    var statt = [BAU.kasten(1.86, 0.7, 4.1, farbe, eltern, 0, 0.8, 0), BAU.kasten(1.6, 0.7, 2.4, farbe, eltern, 0, 1.5, -0.7)];
    rad.position.set(0.42, 1.08, 0.26); rad.rotation.x = 0.45; rad.add(dreh); eltern.add(rad);
    hole('gelaendewagen', function (T) {
      statt.forEach(function (n) { n.visible = false; });
      baue('auto', T, 'koerper', eltern, farbe); baue('auto', T, 'innen', eltern, farbe); baue('auto', T, 'lenkrad', dreh, farbe);
      R = raeder('auto', T, eltern, RAD.auto);
    });
    return {
      rolle: function (weg) { rolle(R, weg); },
      lenke: function (l) { dreh.rotation.z = -l * 1.5; R.forEach(function (r) { if (r.vorn) r.lenk.rotation.y = l * 0.5; }); }      // l: -1 … 1, plus = links
    };
  }
  // ---------- Anhänger zum Fahren ----------
  function anhaenger(eltern, farbe) {
    farbe = farbe === undefined ? GRUEN : farbe;
    var R = [], ra = new THREE.Group(), kl = new THREE.Group(), st = new THREE.Group();
    var statt = [BAU.kasten(1.7, 2.1, 3.7, 0xe9ebec, eltern, 0, 1.55, -0.4)];
    ra.position.set(0, 0.45, -2.3); kl.position.set(0, 2.53, -2.3); eltern.add(ra); eltern.add(kl); eltern.add(st);
    hole('anhaenger', function (T) {
      statt[0].visible = false;
      baue('anh', T, 'koerper', eltern, farbe); baue('anh', T, 'innen', eltern, farbe);
      baue('anh', T, 'rampe', ra, farbe); baue('anh', T, 'klappe', kl, farbe); baue('anh', T, 'stange', st, farbe);
      R = raeder('anh', T, eltern, RAD.anhaenger);
    });
    function rampe(auf) {      // 0 = zu, 1 = offen. Beim Zumachen kommt erst die Rampe hoch, dann die Klappe herunter.
      var a = Math.min(1, Math.max(0, auf * 1.5 - 0.5)), b = Math.min(1, auf * 1.5);
      a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
      ra.rotation.x = Math.PI / 2 * (1 - a) - UNTEN * a; kl.rotation.x = 1.75 * b;
      st.visible = auf < 0.95;
    }
    rampe(0);
    return { rolle: function (weg) { rolle(R, weg); }, rampe: rampe };
  }
  // ---------- beide zusammen geparkt: alles, was dieselbe Farbe hat, ist eine einzige Form ----------
  function geparkt(eltern, farbe) {
    farbe = farbe === undefined ? GRUEN : farbe;
    var a = new THREE.Group(); a.position.z = ANHAENGER_Z; eltern.add(a);
    function stelle(datei, name, wohin, dabei, statt) {
      hole(datei, function (T) {
        statt.visible = false;
        ['lack', 'matt', 'glas'].forEach(function (art) {
          function liste() {
            var l = [];
            Object.keys(dabei).forEach(function (teil) {
              (T[teil] || []).forEach(function (q) { if (q.art === art) dabei[teil].forEach(function (m) { l.push([q.form, m]); }); });
            });
            return l;
          }
          netz(name + '-geparkt', art, liste, wohin, farbe, false);
        });
        // innen: nur, wenn man nah dran ist
        var L = new THREE.LOD(), g = new THREE.Group(); baue(name, T, 'innen', g, farbe);
        g.children.forEach(function (n) { n.castShadow = false; });
        L.addLevel(g, 0); L.addLevel(new THREE.Group(), NAH); wohin.add(L);
      });
    }
    function rad(o) { return o.map(function (q) { return lage(q[0], q[1], q[2], 0, q[0] < 0 ? Math.PI : 0); }); }
    stelle('gelaendewagen', 'auto', eltern, { koerper: [null], rad: rad(RAD.auto) }, BAU.kasten(1.86, 1.4, 4.1, farbe, eltern, 0, 1.15, 0));
    stelle('anhaenger', 'anh', a, { koerper: [null], rad: rad(RAD.anhaenger), rampe: [lage(0, 0.45, -2.3, Math.PI / 2)], klappe: [lage(0, 2.53, -2.3)] }, BAU.kasten(1.7, 2.1, 3.7, 0xe9ebec, a, 0, 1.55, -0.4));
    // Den Schatten werfen einfache, unsichtbare Klötze: Das spart Zehntausende Dreiecke.
    [[eltern, 1.7, 0.75, 4.0, 0.75, 0], [eltern, 1.45, 0.75, 2.0, 1.45, -0.9], [a, 1.6, 2.15, 3.6, 1.5, -0.45]].forEach(function (k) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(k[1], k[2], k[3]), unsichtbar); m.position.set(0, k[4], k[5]); m.castShadow = true; k[0].add(m);
    });
    return a;                                  // der Anhänger allein (js/fahrt.js tauscht ihn aus, wenn die Rampe aufgeht)
  }
  var unsichtbar = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  return { auto: auto, anhaenger: anhaenger, geparkt: geparkt, ANHAENGER_Z: ANHAENGER_Z };
})();
