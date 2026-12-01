// ============================================================
//  STREU  -  Stroh in den Boxen, Pferdeäpfel und der Misthaufen
//  Alles aus vielen kleinen Formen gebaut (keine fertigen Modelle):
//  - Einstreu: ein welliges Strohbett (an den Wänden höher, wie in
//    einer echten Box) mit einem gemalten Strohbild und hunderten
//    einzelnen Halmen, die kreuz und quer darauf liegen.
//  - Pferdeäpfel: kleine Häufchen aus drei bis fünf Kugeln.
//  - Misthaufen: auf einer Betonplatte mit Bretterwand, ein dunkler,
//    nasser Haufen mit Strohfasern, Pferdeäpfeln obendrauf und einer
//    Mistgabel, die drinsteckt.
//  Viele gleiche Halme sind EINE Form (InstancedMesh), damit die
//  Grafikkarte nicht hunderte Einzelteile malen muss.
// ============================================================
var STREU = (function () {
  'use strict';
  var FRISCH = new THREE.Color(0xf2d888), ALT = new THREE.Color(0x9c8456);
  var HALM_FARBEN = [0xf6dc8a, 0xe9c868, 0xd9b452, 0xfbe7a6, 0xc9a446, 0xeed27a];
  var bild = null, halmForm = null, apfelFormen = null;
  var zf = 9;
  function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }

  // ---------- gemaltes Strohbild (einmal für alle) ----------
  function strohBild() {
    if (bild) return bild;
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = '#d8b862'; g.fillRect(0, 0, 256, 256);
    // dunkle Lücken zwischen den Halmen
    for (var i = 0; i < 260; i++) { g.fillStyle = 'rgba(120,90,40,' + (0.15 + Math.random() * 0.25) + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 9, 2 + Math.random() * 4); }
    // viele helle und dunkle Halme kreuz und quer
    g.lineCap = 'round';
    for (i = 0; i < 900; i++) {
      var x = Math.random() * 256, y = Math.random() * 256, w = Math.random() * Math.PI, l = 10 + Math.random() * 34;
      var hell = Math.random();
      g.strokeStyle = hell > 0.75 ? 'rgba(255,240,180,0.9)' : hell > 0.3 ? 'rgba(226,190,95,0.9)' : 'rgba(165,128,55,0.85)';
      g.lineWidth = 1 + Math.random() * 1.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l); g.stroke();
      // die Bildkante wiederholt sich: Halme, die rausragen, kommen auf der anderen Seite wieder rein
      g.beginPath(); g.moveTo(x - 256, y); g.lineTo(x - 256 + Math.cos(w) * l, y + Math.sin(w) * l); g.stroke();
      g.beginPath(); g.moveTo(x, y - 256); g.lineTo(x + Math.cos(w) * l, y - 256 + Math.sin(w) * l); g.stroke();
    }
    bild = new THREE.CanvasTexture(c);
    bild.wrapS = bild.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) bild.colorSpace = THREE.SRGBColorSpace;
    return bild;
  }
  // ein einzelner Halm: ein dünnes dreikantiges Röhrchen, das flach liegt
  function halm() {
    if (!halmForm) { halmForm = new THREE.CylinderGeometry(0.007, 0.006, 0.34, 3, 1, true); halmForm.rotateZ(Math.PI / 2); }
    return halmForm;
  }
  // mehrere Formen zu einer zusammenkleben (mit eigenen Farben je Teil)
  function verschmelze(teile) {
    var pos = [], nor = [], col = [], c = new THREE.Color();
    teile.forEach(function (t) {
      var g = t.geo.index ? t.geo.toNonIndexed() : t.geo;
      if (t.matrix) g.applyMatrix4(t.matrix);
      var p = g.attributes.position, n = g.attributes.normal;
      c.setHex(t.farbe);
      for (var i = 0; i < p.count; i++) {
        pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
        var k = t.flecken ? 0.82 + Math.random() * 0.3 : 1;
        col.push(c.r * k, c.g * k, c.b * k);
      }
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }
  function mtx(x, y, z, sx, sy, sz, ry) { var m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)); return m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy || sx, sz || sx)); }

  // ---------- Einstreu in einer Box ----------
  // eltern = Szene oder Gruppe, (x, z) = Mitte, b × t = Größe. Gibt { g, setze(frisch 0…1) } zurück.
  function einstreu(eltern, x, z, b, t, opt) {
    opt = opt || {};
    var g = new THREE.Group(); g.position.set(x, 0, z); eltern.add(g);
    var dick = opt.dick ? 2.2 : 1;
    // das Bett: ein welliges Tuch, an den Wänden aufgehäuft
    var nx = 16, nz = 20, geo = new THREE.PlaneGeometry(b, t, nx, nz);
    geo.rotateX(-Math.PI / 2);
    var p = geo.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var px = p.getX(i), pz = p.getZ(i);
      var rand = Math.max(Math.abs(px) / (b / 2), Math.abs(pz) / (t / 2));
      var wand = Math.pow(Math.max(0, rand - 0.72) / 0.28, 2) * 0.16;            // an den Wänden höher
      var welle = 0.035 + 0.025 * Math.sin(px * 5.3 + pz * 2.1) * Math.cos(pz * 4.4 - px) + zuf() * 0.03;
      p.setY(i, 0.04 + (welle + wand) * dick);             // 0.04 = über dem Stallboden (der liegt bei 0.03)
    }
    geo.computeVertexNormals();
    var tex = strohBild();
    var mat = new THREE.MeshStandardMaterial({ map: tex, color: FRISCH.clone(), roughness: 1 });
    var u = geo.attributes.uv; for (i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * b / 1.3, u.getY(i) * t / 1.3);
    var bett = new THREE.Mesh(geo, mat); bett.receiveShadow = true; g.add(bett);
    // lose Halme obendrauf
    var n = Math.round(b * t * 22 * (opt.dick ? 1.6 : 1));
    var hm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    var im = new THREE.InstancedMesh(halm(), hm, n), d = new THREE.Object3D(), c = new THREE.Color();
    for (i = 0; i < n; i++) {
      var hx = (zuf() - 0.5) * (b - 0.15), hz = (zuf() - 0.5) * (t - 0.15);
      var r2 = Math.max(Math.abs(hx) / (b / 2), Math.abs(hz) / (t / 2));
      d.position.set(hx, 0.04 + (0.06 + zuf() * 0.05 + Math.pow(Math.max(0, r2 - 0.72) / 0.28, 2) * 0.16) * dick, hz);
      d.rotation.set((zuf() - 0.5) * 0.5, zuf() * Math.PI * 2, (zuf() - 0.5) * 0.6);
      d.scale.setScalar(0.6 + zuf() * 0.8); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.setHex(HALM_FARBEN[i % HALM_FARBEN.length]));
    }
    im.castShadow = false; im.receiveShadow = true; g.add(im);
    var alle = n;
    return {
      g: g,
      // frisch = 1: dickes goldenes Stroh; 0: plattgetreten, braun, kaum lose Halme
      setze: function (frisch) {
        frisch = Math.max(0, Math.min(1, frisch));
        mat.color.copy(ALT).lerp(FRISCH, frisch);
        hm.color.copy(ALT).lerp(FRISCH, 0.35 + frisch * 0.65).multiplyScalar(1.15);
        im.count = Math.round(alle * (0.25 + 0.75 * frisch));
        g.scale.y = 0.55 + 0.45 * frisch;
      }
    };
  }

  // ---------- ein Bündel Stroh (beim Einstreuen) ----------
  function buendel(eltern, x, z, y) {
    var teile = [];
    for (var i = 0; i < 14; i++) {
      var m = new THREE.Matrix4().compose(new THREE.Vector3((zuf() - 0.5) * 0.7, (zuf() * 0.06), (zuf() - 0.5) * 0.7),
        new THREE.Quaternion().setFromEuler(new THREE.Euler((zuf() - 0.5) * 0.6, zuf() * 6.28, (zuf() - 0.5) * 0.6)), new THREE.Vector3(1 + zuf(), 1, 1));
      teile.push({ geo: halm().clone(), matrix: m, farbe: HALM_FARBEN[i % HALM_FARBEN.length] });
    }
    var netz = new THREE.Mesh(verschmelze(teile), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    netz.position.set(x, y || 0.08, z); netz.rotation.y = zuf() * 6.28; eltern.add(netz);
    return netz;
  }

  // ---------- Pferdeäpfel: ein kleines Häufchen ----------
  function apfelForm(nr) {
    if (!apfelFormen) {
      apfelFormen = [];
      for (var k = 0; k < 4; k++) {
        var teile = [], n = 3 + k % 3;
        for (var i = 0; i < n; i++) {
          var w = i / n * 6.28 + zuf(), r = i ? 0.07 + zuf() * 0.03 : 0;
          teile.push({ geo: new THREE.SphereGeometry(0.055 + zuf() * 0.015, 7, 5), matrix: mtx(Math.cos(w) * r, 0.045 + (i ? 0 : 0.05), Math.sin(w) * r, 1, 0.85, 1.1, zuf() * 3), farbe: i % 2 ? 0x5b4125 : 0x4a3320, flecken: true });
        }
        apfelFormen.push(verschmelze(teile));
      }
    }
    return apfelFormen[nr % apfelFormen.length];
  }
  var apfelMat = null;
  function pferdeapfel(eltern, x, z, nr) {
    if (!apfelMat) apfelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
    var m = new THREE.Mesh(apfelForm(nr || 0), apfelMat);
    m.position.set(x, 0.03, z); m.rotation.y = (nr || 0) * 1.7; m.castShadow = true; eltern.add(m);
    return m;
  }

  // ---------- der Misthaufen ----------
  // Gibt { g, haufen } zurück. haufen ist der Teil, der mit dem Mist wächst (scale).
  function misthaufen(eltern, x, z, dreh) {
    var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = dreh || 0; eltern.add(g);
    // Betonplatte und Bretterwand hinten und links (wie auf einem echten Hof)
    var platte = BAU.kasten(6.2, 0.16, 5.4, 0x9e9a92, g, 0, 0.08, 0); platte.castShadow = false;
    var HOLZ = 0x7a5232;
    [[0, -2.55, 6.0, 0], [-2.95, 0, 5.0, Math.PI / 2]].forEach(function (w) {
      var wg = new THREE.Group(); wg.position.set(w[0], 0, w[1]); wg.rotation.y = w[3]; g.add(wg);
      for (var b = 0; b < 4; b++) BAU.kasten(w[2], 0.26, 0.08, b % 2 ? HOLZ : 0x86603c, wg, 0, 0.32 + b * 0.29, 0);
      for (var s = -1; s <= 1; s++) BAU.kasten(0.16, 1.35, 0.16, 0x5a3c22, wg, s * (w[2] / 2 - 0.1), 0.67, -0.1);
    });
    // der Haufen selbst: eine wellige Kuppel, dunkelbraun und nass, mit hellen Strohfasern
    var haufen = new THREE.Group(); haufen.position.set(0.3, 0.14, 0.1); g.add(haufen);
    var geo = new THREE.SphereGeometry(2.1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    var p = geo.attributes.position, farbe = [], c = new THREE.Color(), dunkel = new THREE.Color(0x3a2716), braun = new THREE.Color(0x5e4126), stroh = new THREE.Color(0xb09048);
    for (var i = 0; i < p.count; i++) {
      var vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      var buckel = 1 + 0.09 * Math.sin(vx * 3.1 + vz * 1.7) + 0.07 * Math.cos(vz * 4.3 - vy * 2) + (zuf() - 0.5) * 0.08;
      p.setXYZ(i, vx * buckel, vy * buckel * 0.62, vz * buckel * 0.88);
      var hoch = vy / 2.1;
      c.copy(dunkel).lerp(braun, hoch * 0.8 + zuf() * 0.25);
      if (Math.sin(vx * 9 + vz * 7) * Math.cos(vy * 11 - vx * 3) > 0.55 || zuf() < 0.08) c.lerp(stroh, 0.55 + zuf() * 0.3);      // Strohfasern
      farbe.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
    geo.computeVertexNormals();
    var kuppel = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 }));
    kuppel.castShadow = true; kuppel.receiveShadow = true; haufen.add(kuppel);
    // Strohhalme stecken überall im Haufen
    var n = 320, im = new THREE.InstancedMesh(halm(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), n), d = new THREE.Object3D();
    for (i = 0; i < n; i++) {
      var w = zuf() * Math.PI * 2, h = Math.acos(1 - zuf() * 0.95), rr = 2.1 * (0.98 + zuf() * 0.05);
      var sx = Math.sin(h) * Math.cos(w) * rr, sy = Math.cos(h) * rr * 0.62, sz = Math.sin(h) * Math.sin(w) * rr * 0.88;
      d.position.set(sx, sy, sz); d.rotation.set((zuf() - 0.5) * 1.6, zuf() * 6.28, (zuf() - 0.5) * 1.6); d.scale.setScalar(0.7 + zuf() * 0.7); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.setHex(i % 3 ? 0xc9a85a : 0x9c7e3e));
    }
    haufen.add(im);
    // frische Pferdeäpfel oben drauf
    for (i = 0; i < 9; i++) {
      var aw = zuf() * 6.28, ar = zuf() * 1.1;
      var a = pferdeapfel(haufen, Math.cos(aw) * ar, Math.sin(aw) * ar * 0.88, i);
      a.position.y = Math.sqrt(Math.max(0, 1 - (ar * ar) / 4.4)) * 2.1 * 0.62 - 0.05; a.scale.setScalar(1.6);
    }
    // eine Mistgabel steckt drin
    var gabel = new THREE.Group(); gabel.position.set(-0.6, 0.9, 0.5); gabel.rotation.set(0.35, 0.4, -0.25); haufen.add(gabel);
    BAU.walze(0.022, 0.022, 1.5, 0x9a6b3f, gabel, 0, 0.75, 0, 6);
    BAU.kasten(0.32, 0.04, 0.03, 0x8a8f96, gabel, 0, 0, 0);
    for (var z2 = -2; z2 <= 2; z2++) BAU.kasten(0.018, 0.38, 0.018, 0x8a8f96, gabel, z2 * 0.075, -0.19, 0);
    return { g: g, haufen: haufen };
  }

  return { einstreu: einstreu, buendel: buendel, pferdeapfel: pferdeapfel, misthaufen: misthaufen, verschmelze: verschmelze, strohBild: strohBild };
})();
