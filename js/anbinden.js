// ============================================================
//  ANBINDEN  -  ein Pferd mit dem Strick an einen Baum binden
//  Hier steht, wo Bäume zum Anbinden sind, wohin sich das Pferd stellt und wie der Strick aussieht.
//  Benutzt wird es auf dem Hof (js/hof.js) und draußen im Land (js/ausritt.js).
//  Alle Orte sind in Land-Metern (auf dem Hof: z um LAND.DZ verschoben).
//  (Wunsch der Familie, 28.12.2026: „Pferde kann man überall an Bäumen anleinen“)
// ============================================================
var ANBINDEN = (function () {
  'use strict';
  var KNOTEN = 1.2;            // so hoch am Stamm sitzt der Knoten (Meter)
  var NAH = 2.4;               // so nah muss man am Stamm stehen
  var ABSTAND = 2.15;          // so weit vom Stamm steht die Mitte des Pferdes
  var raster = {};             // die Bäume, sortiert in Kästchen von 8 m: So muss man nicht alle durchsuchen

  // ein Baum meldet sich an: Ort, Dicke des Stamms in Kopfhöhe und krone = so weit reichen unten die Zweige (Tannen, sonst 0)
  function melde(x, z, r, krone) { var k = Math.floor(x / 8) + ',' + Math.floor(z / 8); (raster[k] = raster[k] || []).push({ x: x, z: z, r: Math.max(r, (krone || 0) * 0.85), krone: krone || 0 }); }
  // Welcher Baum ist hier zum Greifen nah?
  function naechster(x, z) {
    var cx = Math.floor(x / 8), cz = Math.floor(z / 8), best = null, bd = NAH;
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) (raster[(cx + a) + ',' + (cz + b)] || []).forEach(function (T) {
      var d = Math.hypot(T.x - x, T.z - z) - T.r;
      if (d < bd) { bd = d; best = T; }
    });
    return best;
  }
  function winkel(w) { return Math.atan2(Math.sin(w), Math.cos(w)); }
  // Wohin stellt sich das Pferd? Auf seine Seite vom Baum, den Kopf zum Stamm.
  // Bei einer Tanne reichen die Zweige bis zum Boden: Dort hängt der Strick außen an einem starken Ast.
  // seite: -1 oder 1 = ein Stück daneben (wenn zwei Pferde an einem Baum stehen)
  function platz(T, x, z, seite) {
    var w = Math.atan2(x - T.x, z - T.z) + (seite || 0) * 0.75, d = T.r + ABSTAND;
    return { baum: T, x: T.x + Math.sin(w) * d, z: T.z + Math.cos(w) * d, kurs: winkel(w + Math.PI + 0.28), zeit: 0, da: false };
  }
  // Ein Bild weiter: Das Pferd R (x, z, kurs) geht die paar Schritte zu seinem Platz und dreht sich zum Baum.
  // Zurück kommt, was es tun soll: { wunsch: Tempo, lenk: -1 … 1 }
  function hin(R, Z, dt) {
    var dx = Z.x - R.x, dz = Z.z - R.z, d = Math.hypot(dx, dz);
    Z.zeit += dt;
    if (!Z.da && (d < 0.35 || Z.zeit > 6)) Z.da = true;             // nach sechs Sekunden bleibt es stehen, wo es ist (falls etwas im Weg steht)
    if (Z.da) { R.kurs += winkel(Z.kurs - R.kurs) * Math.min(1, dt * 1.6); return { wunsch: 0, lenk: 0 }; }
    var df = winkel(Math.atan2(dx, dz) - R.kurs);
    return { wunsch: Math.min(1.5, 0.5 + d * 0.6) * (Math.abs(df) > 1.2 ? 0.5 : 1), lenk: Math.max(-1, Math.min(1, df * 2.4)) };
  }
  // Wie tief hält es den Kopf? Mal zupft es Gras, mal schaut es sich um. nr = damit nicht alle Pferde gleich nicken
  function kopfTief(zeit, nr) { return Math.max(0, Math.min(1, Math.sin(zeit * 0.21 + (nr || 0) * 2.1) * 2.2 + 0.5)) * 0.9; }

  // ---------- Wie dick ist der Stamm wirklich? ----------
  // Die Stämme sind eckig. Ein runder Ring verschwindet an den Ecken im Holz (Kristian, 29.12.2026). Deshalb tasten wir den
  // Stamm in Knotenhöhe einmal mit Strahlen von außen ab und legen den Strick straff außen herum, wie ein Gummiband.
  // Zurück kommen Punkte [x, z] rund um die Mitte vom Baum.
  var STRAHLEN = 28, strahl = new THREE.Raycaster(), von = new THREE.Vector3(), nachInnen = new THREE.Vector3();
  function umriss(szene, tx, y, tz, dick) {
    var ziele = [], pkt = [], i, w, best;
    szene.updateMatrixWorld();
    szene.traverseVisible(function (o) { if (o.isInstancedMesh && o.geometry.attributes.position.count < 6000) ziele.push(o); });
    for (i = 0; i < STRAHLEN; i++) {
      w = i / STRAHLEN * 6.2832; nachInnen.set(-Math.sin(w), 0, -Math.cos(w)); von.set(tx, y, tz).addScaledVector(nachInnen, -dick * 2 - 0.3); szene.localToWorld(von);
      strahl.set(von, nachInnen); strahl.near = 0; strahl.far = dick * 2 + 0.3; best = null;
      strahl.intersectObjects(ziele, false).forEach(function (h) { var r = dick * 2 + 0.3 - h.distance; if (r > dick * 0.6 && r < dick * 1.6 && (best === null || Math.abs(r - dick) < Math.abs(best - dick))) best = r; });
      if (best !== null) pkt.push([Math.sin(w) * best, Math.cos(w) * best]);
    }
    if (pkt.length < STRAHLEN * 0.7) { pkt = []; for (i = 0; i < 16; i++) { w = i / 16 * 6.2832; pkt.push([Math.sin(w) * dick * 1.1, Math.cos(w) * dick * 1.1]); } }     // nichts gefunden: ein etwas weiterer Kreis
    // das Gummiband: nur die äußersten Punkte bleiben übrig (konvexe Hülle)
    pkt.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function seite(L) { var H = []; L.forEach(function (p) { while (H.length > 1) { var a = H[H.length - 2], b = H[H.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-6) break; H.pop(); } H.push(p); }); H.pop(); return H; }
    return seite(pkt).concat(seite(pkt.slice().reverse())).map(function (p) { var l = Math.hypot(p[0], p[1]) || 1, m = (l + DICK * 1.1) / l; return [p[0] * m, p[1] * m]; });
  }
  // Wie weit ist es von der Mitte bis zum Strick in Richtung (ex, ez)?
  function rand(H, ex, ez) {
    for (var i = 0; i < H.length; i++) {
      var a = H[i], b = H[(i + 1) % H.length], dx = b[0] - a[0], dz = b[1] - a[1], n = ex * dz - ez * dx; if (Math.abs(n) < 1e-9) continue;
      var t = (a[0] * dz - a[1] * dx) / n, u = (a[0] * ez - a[1] * ex) / n; if (t > 0 && u >= -1e-6 && u <= 1.000001) return t;
    }
    return Math.hypot(H[0][0], H[0][1]);
  }
  // ---------- der Strick: eine dünne Röhre, die durchhängt, dazu zwei Windungen und ein Knoten am Stamm ----------
  var RINGE = 11, ECKEN = 5, DICK = 0.022, FARBE = 0xc0392b, farbe = null;
  var kopf = new THREE.Vector3();
  function strick(szene) {
    farbe = farbe || new THREE.MeshStandardMaterial({ color: FARBE, roughness: 0.85 });
    var g = new THREE.Group(), geo = new THREE.BufferGeometry(), n = RINGE * ECKEN, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = [], i, j;
    for (i = 0; i < RINGE - 1; i++) for (j = 0; j < ECKEN; j++) {
      var a = i * ECKEN + j, b = i * ECKEN + (j + 1) % ECKEN;
      idx.push(a, a + ECKEN, b, b, a + ECKEN, b + ECKEN);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    var seil = new THREE.Mesh(geo, farbe); seil.frustumCulled = false; g.add(seil);
    var wickel = new THREE.Group(); g.add(wickel);
    var huelle = null, huelleFuer = '';
    // Zwei Windungen, genau so eckig wie der Stamm. Gebaut wird nur, wenn ein anderer Baum dran ist.
    function wickeln(H) {
      while (wickel.children.length) { wickel.children[0].geometry.dispose(); wickel.remove(wickel.children[0]); }
      [-0.035, 0.02].forEach(function (y, k) {
        var P = H.map(function (p, i) { return new THREE.Vector3(p[0], y + Math.sin(i / H.length * 6.2832) * (k ? 0.012 : -0.012), p[1]); }), weg = new THREE.CurvePath();
        P.forEach(function (p, i) { weg.add(new THREE.LineCurve3(p, P[(i + 1) % P.length])); });
        wickel.add(new THREE.Mesh(new THREE.TubeGeometry(weg, 40, DICK, 5, true), farbe));
      });
    }
    var knoten = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), farbe), ende = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.34, 5), farbe);
    g.add(knoten); g.add(ende);
    g.visible = false; g.userData.immerDa = true; szene.add(g);
    // Anfang am Stamm (T, Boden y0), Ende am Halfter des Pferdes
    function zeige(tx, y0, tz, dick, tier, ast) {      // ast = Knoten an einem Ast, dann ohne die Windungen um den Stamm
      var kn = tier.knochen.jaw001 || tier.knochen.skull;
      if (!kn) { g.visible = false; return; }
      kn.getWorldPosition(kopf); szene.worldToLocal(kopf);          // die Szene kann beim Verbund woanders hängen (js/verbund.js)
      var dx = kopf.x - tx, dz = kopf.z - tz, l = Math.hypot(dx, dz) || 1, ex = dx / l, ez = dz / l;
      if (l > dick + 6) { g.visible = false; return; }             // das Pferd ist noch auf dem Weg zum Baum: noch kein Strick
      if (!ast && huelleFuer !== tx + ',' + tz) { huelleFuer = tx + ',' + tz; huelle = umriss(szene, tx, y0 + KNOTEN, tz, dick); wickeln(huelle); }
      if (!ast) dick = rand(huelle, ex, ez);
      var ax = tx + ex * dick, ay = y0 + KNOTEN, az = tz + ez * dick, bx = kopf.x, by = kopf.y - 0.06, bz = kopf.z;
      wickel.visible = !ast; wickel.position.set(tx, ay, tz);
      knoten.position.set(ax + ex * 0.02, ay, az + ez * 0.02); ende.position.set(ax + ex * 0.03, ay - 0.19, az + ez * 0.03);
      var lang = Math.hypot(bx - ax, by - ay, bz - az), haeng = Math.max(0.04, Math.min(0.5, (2.4 - lang) * 0.4));       // je näher das Pferd, desto mehr hängt der Strick durch
      for (var i = 0; i < RINGE; i++) {
        var q = i / (RINGE - 1), x = ax + (bx - ax) * q, y = Math.max(y0 + 0.05, ay + (by - ay) * q - haeng * 4 * q * (1 - q)), z = az + (bz - az) * q;
        for (var j = 0; j < ECKEN; j++) {
          var w = j / ECKEN * 6.2832, c = Math.cos(w), s = Math.sin(w), k = (i * ECKEN + j) * 3;
          nor[k] = -ez * c; nor[k + 1] = s; nor[k + 2] = ex * c;
          pos[k] = x + nor[k] * DICK; pos[k + 1] = y + s * DICK; pos[k + 2] = z + nor[k + 2] * DICK;
        }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
      g.visible = true;
    }
    return { g: g, zeige: zeige, weg: function () { g.visible = false; } };
  }
  var MERKSATZ = ['Der Sicherheitsknoten hält, und mit einem Zug am losen Ende ist er wieder auf.', 'Angebunden wird am Halfter, nie an den Zügeln. Sonst tut es im Maul weh.', 'Der Strick ist etwa eine Armlänge lang. So tritt kein Huf hinein.'], satz = 0;
  function merksatz() { return '🪢 ' + MERKSATZ[satz++ % MERKSATZ.length]; }

  return { melde: melde, alle: function () { return alle; }, naechster: naechster, platz: platz, hin: hin, kopfTief: kopfTief, strick: strick, merksatz: merksatz };
})();
