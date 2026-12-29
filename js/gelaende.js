// ============================================================
//  MILITARY / GELAENDERITT  -  auf Zeit durchs Gelaende:
//  Baumstaemme, Hecken, Mauern, ein Bach zum Ueberspringen, eine Furt,
//  eine Bruecke, Huegel und ein Wald.  Fehler kosten Strafsekunden.
// ============================================================
WELTEN.gelaende = (function () {
  'use strict';
  var WASSER = -1.1, BRUECKE_X = 55, BRUECKE_Y = 0.6;
  // Strecke: [x, z, art, hoehe]   art: start | stamm | hecke | mauer | bach | furt | bruecke | tor | ziel
  var STRECKE = [
    [0, 92, 'start'], [0, 62, 'stamm', 0.8], [-22, 38, 'hecke', 0.9], [-42, 20, 'tor'], [-54, 0, 'tor'],
    [-50, -32, 'furt'], [-38, -58, 'mauer', 0.8], [-12, -76, 'tor'], [16, -72, 'stamm', 0.9], [44, -52, 'bach'],
    [55, -30, 'tor'], [55, -8, 'bruecke'], [58, 24, 'mauer', 0.9], [38, 56, 'hecke', 1.0], [14, 84, 'ziel']
  ];
  var STRAFE = { verweigert: 8, angeschlagen: 3, nass: 5, baum: 2 };
  var gebaut = false, szene, kamera, sonne, opt = {}, R = null, weg = null, tore = [], baeume = [];
  var modus = 'aus', uhr = 0, strafe = 0, naechstes = 0, stopp = null, zeit = 0, aufBruecke = false, steuerung = 'lenken';
  var pfeil = null, verweigert = 0, imWasser = 0, fehler = { verweigert: 0, angeschlagen: 0, nass: 0, baum: 0 }, baumPause = 0;

  function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function flussZ(x) { return -20 + 12 * Math.sin(x * 0.03); }
  function boden(x, z) {
    var h = 2.6 * Math.sin(x * 0.033 + 0.8) * Math.cos(z * 0.029 - 0.4) + 1.2 * Math.sin(x * 0.071 + z * 0.053) +
      7 * Math.exp(-((x + 30) * (x + 30) + (z + 66) * (z + 66)) / 1100) + 1.0;
    // Start und Ziel liegen auf einer ebenen Wiese
    var eben = glatt(40, 22, Math.hypot(x - 7, z - 90));
    h = h * (1 - eben) + 0.8 * eben;
    var d = Math.abs(z - flussZ(x));
    // an der Bruecke sind beide Ufer gleich hoch
    var fb = glatt(16, 7, Math.abs(x - BRUECKE_X)) * glatt(30, 22, d);
    h = h * (1 - fb) + BRUECKE_Y * fb;
    // Flussbett; an der Furt (x = -50) ist das Wasser flach
    var f = glatt(15, 6, d);
    var bett = -1.75 + 0.42 * Math.exp(-(x + 50) * (x + 50) / 60);
    h = h * (1 - f) + bett * f;
    // der Bach zum Ueberspringen (bei Tor 'bach'): schmale Rinne quer zur Strecke
    var bx = x - 44, bz = z + 52, laengs = bx * 0.809 + bz * 0.588, quer = -bx * 0.588 + bz * 0.809;
    var rinne = glatt(1.7, 0.7, Math.abs(laengs)) * glatt(16, 9, Math.abs(quer));
    h = h * (1 - rinne) + Math.min(h, -1.45) * rinne;
    return h;
  }
  function hoehe(x, z) {
    if (aufBruecke) return BRUECKE_Y;
    return boden(x, z);
  }

  // ---------- Die festen Hindernisse (y = Höhe des Bodens, t.breit × t.hoch) ----------
  function blumenDavor(K, y, hb, z, zk) {
    [-1, 1].forEach(function (s) {
      for (var i = 0; i < 7; i++) K.farbe(0x4f8f3b, 0.8 + zk() * 0.35).knubbel(0.2 + zk() * 0.12, s * (hb - 0.1 - i * 0.16), y + 0.1, z + (zk() - 0.5) * 0.3, 0.3, 0, 0.8, i);
      for (i = 0; i < 16; i++) FORMEN.bluete(K, s * (hb - zk() * 1.2), y + 0.28 + zk() * 0.14, z + (zk() - 0.5) * 0.5, 0.07, [0xe5412d, 0xffd23a, 0xffffff, 0xff8fc4][Math.floor(zk() * 4)]);
    });
  }
  // dicker Baumstamm mit Rinde, Moos, Jahresringen und einem Aststumpf; er liegt auf zwei Klötzen
  function klebeStamm(K, y, t, zk) {
    var hb = t.breit / 2, r = 0.36, m = y + t.hoch - r, S = 16, L = 24, i, k;
    var nrWelle = zk() * 6;
    function punkt(i2, k2) { var w = k2 / S * Math.PI * 2, x = -hb + i2 / L * t.breit, q = r * (1 + 0.06 * Math.sin(w * 5 + i2 * 0.35) + 0.05 * Math.sin(w * 3 - i2 * 0.24) + 0.12 * Math.max(0, i2 / L - 0.7)); return [x, m + Math.sin(w) * q, Math.cos(w) * q]; }
    for (i = 0; i < L; i++) for (k = 0; k < S; k++) {
      var oben = Math.sin((k + 0.5) / S * Math.PI * 2), moos = oben > 0.4 && Math.sin(i * 0.55 + nrWelle) + (zk() - 0.5) * 1.4 > 0.5;
      K.farbe(moos ? 0x7a7d3c : k % 2 ? 0x8a6240 : 0x7a5633, 0.82 + oben * 0.16 + zk() * 0.1).flaeche([punkt(i, k), punkt(i + 1, k), punkt(i + 1, k + 1), punkt(i, k + 1)]);
    }
    [-1, 1].forEach(function (s) {
      K.an({ x: s * hb, y: m, dy: s * Math.PI / 2 }, function () { [[0.4, 0x7a5533], [0.33, 0xe0bd86], [0.23, 0xc99f66], [0.21, 0xe3c290], [0.11, 0xc99f66], [0.09, 0xe3c290]].forEach(function (q, n) { K.farbe(q[1]).scheibe('weiss', q[0] * (s > 0 ? 1.06 : 0.92), 0, 0, 0.004 + n * 0.004, 16); }); });
      K.farbe(0x6b4526).an({ x: s * hb * 0.62, y: y + 0.16, dx: Math.PI / 2 }, function () { K.walze(0.24, 0.24, 1.2, 0, -0.6, 0, 9); });
    });
    K.farbe(0x7a5533).stab([hb * 0.35, m + 0.2, 0.1], [hb * 0.42, m + 0.62, 0.34], 0.1, 7, 0.07).farbe(0xe0bd86).kugel(0.07, hb * 0.42, m + 0.62, 0.34, 1, 0.4, 1, 7, 4);
    blumenDavor(K, y, hb, -0.75, zk); blumenDavor(K, y, hb, 0.75, zk);
  }
  // Birkenreisig in einem Holzrahmen: Die Pferde springen oben durch die Zweige
  function klebeHecke(K, y, t, zk) {
    var hb = t.breit / 2, h = t.hoch * 0.62, i;
    for (i = 0; i < 3; i++) [-0.42, 0.42].forEach(function (z) { K.farbe(0x8a5f38, 0.9 + i * 0.07).kasten(t.breit, h / 3 - 0.02, 0.09, 0, y + (i + 0.5) * h / 3, z, 0.02); });
    for (i = 0; i <= 4; i++) K.farbe(0x6b4526).kasten(0.14, h + 0.1, 1.04, -hb + i * t.breit / 4, y + h / 2, 0, 0.02);
    for (i = 0; i < 30; i++) K.farbe(0x3f7a34, 0.8 + zk() * 0.35).knubbel(0.27, -hb + 0.15 + i / 29 * (t.breit - 0.3), y + h + 0.03, (zk() - 0.5) * 0.4, 0.3, 0, 0.9, i);
    for (i = 0; i < 260; i++) {      // aufrechte Zweige, oben heller
      var x = -hb + 0.08 + zk() * (t.breit - 0.16), z = (zk() - 0.5) * 0.7, w = zk() * 3.14, o = y + t.hoch + 0.02 + zk() * 0.16, n = (zk() - 0.5) * 0.18, b = 0.05 + zk() * 0.04;
      K.farbe([0x5f9a3e, 0x74ad48, 0x4d8436][i % 3]).flaeche([[x - Math.cos(w) * b, y + h - 0.1, z - Math.sin(w) * b], [x + Math.cos(w) * b, y + h - 0.1, z + Math.sin(w) * b], [x + n, o, z + n * 0.6]], [0.6, 0.6, 1.1]).flaeche([[x + Math.cos(w) * b, y + h - 0.1, z + Math.sin(w) * b], [x - Math.cos(w) * b, y + h - 0.1, z - Math.sin(w) * b], [x + n, o, z + n * 0.6]], [0.6, 0.6, 1.1]);
    }
    blumenDavor(K, y, hb, -0.75, zk); blumenDavor(K, y, hb, 0.75, zk);
  }
  // Feldsteinmauer: jeder Stein einzeln, obenauf flache Decksteine und etwas Moos
  function klebeMauer(K, y, t, zk) {
    var hb = t.breit / 2, reihen = 4, rh = (t.hoch - 0.12) / reihen, i, x;
    K.farbe(0x5d5a52).kasten(t.breit - 0.1, t.hoch - 0.1, 0.5, 0, y + (t.hoch - 0.1) / 2, 0, 0);
    for (i = 0; i < reihen; i++) for (x = -hb + (i % 2 ? -0.1 : 0); x < hb - 0.12;) {
      var b = 0.3 + zk() * 0.3, x1 = Math.min(hb, x + b), x0 = Math.max(-hb, x), T2 = [0xa39e92, 0x8f8b80, 0xb5ad9b, 0x9a8f7c][Math.floor(zk() * 4)];
      K.farbe(T2, 0.9 + zk() * 0.18).kasten(x1 - x0 - 0.03, rh - 0.03, 0.62 + zk() * 0.08, (x0 + x1) / 2, y + (i + 0.5) * rh, 0, 0.05); x += b;
    }
    for (x = -hb - 0.05; x < hb; x += 0.62) K.farbe(0xb9b2a2, 0.92 + zk() * 0.14).kasten(0.6, 0.12, 0.84, x + 0.33, y + t.hoch - 0.05, 0, 0.035);
    for (i = 0; i < 9; i++) K.farbe(0x748f42, 0.9 + zk() * 0.2).knubbel(0.13, -hb + zk() * t.breit, y + t.hoch - 0.02, (zk() - 0.5) * 0.7, 0.3, 0, 0.35, i);
    blumenDavor(K, y, hb, -0.7, zk); blumenDavor(K, y, hb, 0.7, zk);
  }

  function baue() {
    szene = new THREE.Scene();
    sonne = BAU.licht(szene, { schatten: 40, nebelNah: 100, nebelFern: 380 });
    baueHimmel(szene);
    kamera = REITEN.neueKamera();
    // Gelaende mit Farben je nach Hoehe
    var G = 300, N = 150, geo = new THREE.PlaneGeometry(G, G, N, N);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position, farben = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i), h = boden(x, z);
      pos.setY(i, h);
      // unter Wasser heller Sand, zur Mitte dunkel; am Ufer ein nasser Streifen, dann Wiese, auf den Hügeln dunkler
      if (h < WASSER) c.setHex(0xb39c6c).lerp(new THREE.Color(0x4a5a48), Math.min(1, (WASSER - h) / 0.8));
      else if (h < WASSER + 0.3) c.setHex(0xa08a5c);
      else if (h < WASSER + 0.8) c.setHex(0xa5a862);
      else c.setHex(0x86b852).lerp(new THREE.Color(0x5f9a40), Math.max(0, Math.min(1, (h - 1) / 7)));
      var fleck = HERDE.rausch(x * 0.15, 3, z * 0.15, 4);
      c.multiplyScalar(0.9 + fleck * 0.2);
      farben[i * 3] = c.r; farben[i * 3 + 1] = c.g; farben[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    geo.computeVertexNormals();
    var land = new THREE.Mesh(geo, NATUR.koernig(new THREE.MeshLambertMaterial({ vertexColors: true })));
    land.receiveShadow = true;
    szene.add(land);
    var wasser = new THREE.Mesh(new THREE.PlaneGeometry(G, G), NATUR.wasser());
    wasser.rotation.x = -Math.PI / 2; wasser.position.y = WASSER;
    szene.add(wasser);

    // Weg durch alle Tore
    weg = KERN.baueWeg(STRECKE.map(function (s) { return [s[0], s[1]]; }));
    var v = new THREE.Vector3(), r = new THREE.Vector3();
    STRECKE.forEach(function (s, nr) {
      var sWeg = weg.sVonPunkt(nr);
      weg.posBei(sWeg, v); weg.richtungBei(sWeg, r);
      if (s[2] === 'bruecke') { r.set(0, 0, 1); v.x = BRUECKE_X; }
      var t = { nr: nr, art: s[2], hoch: s[3] || 0, x: v.x, z: v.z, fx: r.x, fz: r.z, s: sWeg, breit: s[2] === 'bruecke' ? 2.6 : 5.5, versuche: 0, fertig: false, gruppe: new THREE.Group() };
      var y = boden(t.x, t.z);
      t.y = y;
      t.gruppe.position.set(t.x, 0, t.z);
      t.gruppe.rotation.y = Math.atan2(r.x, r.z);
      szene.add(t.gruppe);
      // Flaggen: rot rechts, weiss links (wie im echten Gelaenderitt)
      [-1, 1].forEach(function (seite) {
        var fx = t.x - r.z * seite * (t.breit / 2 + 0.4) * -1, fz = t.z + r.x * seite * (t.breit / 2 + 0.4) * -1;
        var fl = BAU.flagge(seite > 0 ? 0xe5412d : 0xffffff, t.art === 'start' || t.art === 'ziel' ? 4 : 2.6);
        fl.position.set(fx, t.art === 'bruecke' ? BRUECKE_Y : boden(fx, fz), fz); fl.rotation.y = Math.atan2(r.x, r.z) + Math.PI / 2;
        szene.add(fl);
      });
      var g = t.gruppe;
      var K = FORMEN.Kleber(), zk = FORMEN.zufall(nr * 7 + 3), hb = t.breit / 2, st;
      if (t.art === 'stamm') klebeStamm(K, y, t, zk);
      else if (t.art === 'hecke') klebeHecke(K, y, t, zk);
      else if (t.art === 'mauer') klebeMauer(K, y, t, zk);
      else if (t.art === 'start' || t.art === 'ziel') {
        // Torbogen aus Holz mit Schild auf beiden Seiten und Strohballen an den Füßen
        [-1, 1].forEach(function (s) {
          K.farbe(0x8a5f38).stab([s * (hb + 0.1), y - 0.4, 0], [s * (hb + 0.1), y + 7.1, 0], 0.17, 9).stab([s * (hb + 0.1), y + 5.6, 0], [s * (hb - 1.1), y + 6.8, 0], 0.09, 7);
          K.farbe(0xd9b45a).kasten(1.1, 0.62, 0.62, s * (hb + 1.15), y + 0.31, 0, 0.06).kasten(1.1, 0.62, 0.62, s * (hb + 1.1), y + 0.93, 0.04, 0.06).farbe(0xb08a3c);
          for (st = -1; st <= 1; st += 2) K.kasten(0.04, 1.27, 0.65, s * (hb + 1.12) + st * 0.28, y + 0.63, 0.02, 0);
          FORMEN.blumenkasten(K, 1.0, s * (hb + 1.1), y + 1.2, 0.04, 0x7a4a2a, [0xe5412d, 0xffd23a, 0xffffff], zk);
        });
        K.farbe(0x9a6b3f).stab([-hb - 0.5, y + 7.1, 0], [hb + 0.5, y + 7.1, 0], 0.17, 9);
        K.farbe(0xffffff).kasten(4.4, 1.15, 0.12, 0, y + 6.3, 0, 0.03);
        [0, Math.PI].forEach(function (d2) { K.an({ y: y + 6.3, dy: d2 }, function () { K.schild(t.art === 'start' ? 'START' : 'ZIEL', 4.2, 1.0, 0, 0, 0.08); }); });
        klebeWimpel(K, [-hb, y + 5.65, 0], [hb, y + 5.65, 0], 0.25, [0xe5412d, 0xffd23a, 0x1f6fd0, 0xffffff, 0x27ae60]);
      } else if (t.art === 'bruecke') {
        // Holzbrücke über den Fluss: einzelne Bohlen auf zwei Balken, Pfähle im Wasser, Geländer mit Kreuzstreben
        var lang = 26, mz = flussZ(BRUECKE_X) - t.z, pf, zz;
        for (var pl = 0; pl < 65; pl++) K.farbe(0xb08454, 0.84 + zk() * 0.26).kasten(3.5 + zk() * 0.16, 0.12, 0.37, (zk() - 0.5) * 0.06, BRUECKE_Y - 0.05, mz - lang / 2 + 0.2 + pl * 0.4, 0.015);
        [-1.25, 1.25].forEach(function (sx) { K.farbe(0x6d4a2c).kasten(0.28, 0.34, lang, sx, BRUECKE_Y - 0.28, mz, 0.03); });
        [-1.68, 1.68].forEach(function (sx) {
          for (pf = 0; pf <= 8; pf++) {
            zz = mz - lang / 2 + pf * lang / 8; var tief = pf > 0 && pf < 8;
            K.farbe(0x7a5230, 0.9 + zk() * 0.2).stab([sx, BRUECKE_Y + (tief ? -2.9 : -0.5), zz], [sx, BRUECKE_Y + 1.18, zz], 0.1, 7).farbe(0x8f6238).dreh([[0.13, BRUECKE_Y + 1.18], [0, BRUECKE_Y + 1.3]], 7, sx, 0, zz);
            if (pf < 8) K.farbe(0x9a6b3f).stab([sx, BRUECKE_Y + 0.12, zz], [sx, BRUECKE_Y + 0.95, zz + lang / 8], 0.035, 5).stab([sx, BRUECKE_Y + 0.95, zz], [sx, BRUECKE_Y + 0.12, zz + lang / 8], 0.035, 5);
          }
          K.farbe(0x9a6b3f).kasten(0.14, 0.1, lang + 0.3, sx, BRUECKE_Y + 1.04, mz, 0.02);
        });
        t.z0 = flussZ(BRUECKE_X) - lang / 2; t.z1 = flussZ(BRUECKE_X) + lang / 2;
      } else if (t.art === 'bach') {
        // vor dem Bach liegt ein niedriger Balken, damit das Pferd die Kante gut sieht
        K.farbe(0x8a5f38).stab([-hb, y + 0.16, -1.9], [hb, y + 0.16, -1.9], 0.15, 9);
        for (st = 0; st < 12; st++) K.farbe(0x9a9a90, 0.8 + zk() * 0.3).knubbel(0.22 + zk() * 0.16, -hb + st * t.breit / 11, y + 0.02, -1.5 + zk() * 0.3, 0.25, 0, 0.7, st);
      }
      if (K.dreiecke()) g.add(K.netz());
      tore.push(t);
    });
    // Punkte am Boden zeigen den Weg
    var n = Math.floor(weg.laenge / 4), punkte = new THREE.InstancedMesh(new THREE.CircleGeometry(0.19, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), n), d = new THREE.Object3D();
    for (var k = 0; k < n; k++) { weg.posBei(k * 4 + 2, v); var by = Math.abs(v.x - BRUECKE_X) < 2.5 && Math.abs(v.z - flussZ(v.x)) < 13 ? BRUECKE_Y : Math.max(WASSER, boden(v.x, v.z)); d.position.set(v.x, by + 0.09, v.z); d.rotation.set(-Math.PI / 2, 0, 0); d.updateMatrix(); punkte.setMatrixAt(k, d.matrix); }
    szene.add(punkte);
    pfeil = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0xff3d7f }));
    pfeil.rotation.x = Math.PI;
    szene.add(pfeil);

    // Baeume: dichter Wald im Westen, sonst verstreut. Der Weg bleibt frei.
    var zf = 5, liste = [];
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    var wegPunkte = [];
    for (var ws = 0; ws < weg.laenge; ws += 2.5) { weg.posBei(ws, v); wegPunkte.push([v.x, v.z]); }
    function abstandWeg(x, z) { var m = 1e9; for (var q = 0; q < wegPunkte.length; q++) { var dd = Math.hypot(wegPunkte[q][0] - x, wegPunkte[q][1] - z); if (dd < m) m = dd; } return m; }
    for (var bn = 0; bn < 900 && liste.length < 330; bn++) {
      var imWald = bn < 420;
      var bx = imWald ? -78 + zuf() * 62 : -140 + zuf() * 280, bz = imWald ? -12 + zuf() * 56 : -140 + zuf() * 280;
      var hh = boden(bx, bz), frei = abstandWeg(bx, bz);
      if (hh < WASSER + 0.5 || frei < (imWald ? 3.6 : 9) || Math.hypot(bx - 7, bz - 90) < 22) continue;
      var gr = 0.9 + zuf() * 1.0, art = zuf() < (imWald ? 0.55 : 0.3) ? 1 : 0;
      liste.push([bx, hh - 0.1, bz, gr, art]);
      if (frei < 30) baeume.push([bx, bz, 0.34 * gr]);
    }
    var B = NATUR.bewuchs(37), farbeB = [0xffffff, 0xffd23a, 0xf28ab8, 0x7fb2ef, 0xe5412d], fo = {};
    // Büsche am Waldrand und auf den Wiesen (man reitet durch sie hindurch, deshalb stehen sie nicht am Weg)
    for (bn = 0; bn < 130; bn++) { bx = -135 + zuf() * 270; bz = -135 + zuf() * 270; hh = boden(bx, bz); if (hh > WASSER + 0.5 && abstandWeg(bx, bz) > 6) liste.push([bx, hh - 0.08, bz, 0.8 + zuf() * 0.9, 4]); }
    // nah am Weg die schönen Bäume, weiter weg die einfachen
    var nahe = liste.filter(function (b) { return abstandWeg(b[0], b[2]) < 13; });
    szene.add(BAEUME.wald(nahe, { stuecke: 6, fern: false })); szene.add(BAEUME.wald(liste.filter(function (b) { return nahe.indexOf(b) < 0; }), { stuecke: 6, fern: true }));
    // Gras und Blumen: am Weg entlang dichter, Schilf am Fluss
    for (bn = 0; bn < 2300; bn++) {
      var amWeg = bn < 1300, q = wegPunkte[Math.floor(zuf() * wegPunkte.length)], aw = zuf() * 6.28, ar = 2.2 + zuf() * 11;
      bx = amWeg ? q[0] + Math.cos(aw) * ar : -130 + zuf() * 260; bz = amWeg ? q[1] + Math.sin(aw) * ar : -130 + zuf() * 260; hh = boden(bx, bz);
      if (hh < WASSER + 0.45 || abstandWeg(bx, bz) < 1.8) continue;
      if (bn % 4) B.halme(bx, bz, 0.7 + zuf() * 0.7, null, hh - 0.03); else B.blume(bx, bz, farbeB[Math.floor((Math.sin(bx * 0.05) + Math.cos(bz * 0.06) + 2) * 1.24)], 1.4, hh - 0.03);
    }
    for (bn = 0; bn < 420; bn++) { bx = -138 + zuf() * 276; var seite2 = zuf() < 0.5 ? -1 : 1; for (var ab2 = 4; ab2 < 16; ab2 += 0.4) if (boden(bx, flussZ(bx) + seite2 * ab2) > WASSER - 0.12) break; bz = flussZ(bx) + seite2 * ab2; if (abstandWeg(bx, bz) > 4 && Math.sin(bx * 0.21) > -0.5) B.halme(bx, bz, 1 + zuf() * 0.7, 'schilf', boden(bx, bz) - 0.05); }
    B.fertig(szene);
    // rundgewaschene Steine am Fluss, in einer Form, oben etwas bemoost
    var KS = FORMEN.Kleber();
    for (var sn = 0; sn < 70; sn++) { var sx = -140 + zuf() * 280, sz = flussZ(sx) + (zuf() - 0.5) * 22, gs = 0.35 + zuf() * 0.7; if (abstandWeg(sx, sz) < 3.4) continue; KS.farbe([0xa8a498, 0x918d84, 0xb9b09c][sn % 3], 0.9 + zuf() * 0.2).knubbel(gs, sx, boden(sx, sz) + gs * 0.15, sz, 0.16, 1, 0.62, sn); if (sn % 3 === 0) KS.farbe(0x748f42).knubbel(gs * 0.62, sx + 0.05, boden(sx, sz) + gs * 0.42, sz, 0.25, 0, 0.5, sn); }
    szene.add(KS.netz());

    R = REITEN.neu(KERN.pferd, { hoehe: hoehe, grenze: grenze, drehung: 1.6 });
    gebaut = true;
  }

  // Baeume, Bruecke und Kartenrand
  function grenze(r) {
    r.x = Math.max(-135, Math.min(135, r.x)); r.z = Math.max(-135, Math.min(135, r.z));
    var d = Math.abs(r.z - flussZ(r.x)), b = tore[11];
    if (aufBruecke) {
      r.x = Math.max(BRUECKE_X - 1.15, Math.min(BRUECKE_X + 1.15, r.x));
      if (r.z < b.z0 - 0.5 || r.z > b.z1 + 0.5) aufBruecke = false;
    } else if (Math.abs(r.x - BRUECKE_X) < 1.5 && r.z > b.z0 - 0.5 && r.z < b.z1 + 0.5 && (r.z < b.z0 + 1.5 || r.z > b.z1 - 1.5)) aufBruecke = true;
    else if (Math.abs(r.x - BRUECKE_X) < 2.3 && r.z > b.z0 + 1 && r.z < b.z1 - 1) r.x = BRUECKE_X + (r.x > BRUECKE_X ? 2.3 : -2.3);
    for (var i = 0; i < baeume.length; i++) {
      var t = baeume[i], dx = r.x - t[0], dz = r.z - t[1], e = Math.hypot(dx, dz), min = t[2] + 0.55;
      if (e < min && e > 0.001) {
        r.x = t[0] + dx / e * min; r.z = t[1] + dz / e * min;
        if (r.tempo > 4 && baumPause <= 0 && modus === 'ritt') { r.tempo *= 0.4; baumPause = 1.5; fehler.baum++; strafe += STRAFE.baum; KERN.meldung('Baum gestreift! +' + STRAFE.baum + ' s', 'rot'); KERN.klang('abwurf'); }
      }
    }
  }

  function neuerRitt() {
    steuerung = KERN.steuerung();
    KERN.pferd.setzeOutfit(REITEN.outfitMit(opt.pferd));
    KERN.pferd.setzeAuszeichnung(false);
    KERN.pferd.setzeReiterin(true);
    szene.add(KERN.pferd.wurzel);
    tore.forEach(function (t) { t.fertig = false; t.versuche = 0; t.altD = undefined; });
    aufBruecke = false;
    var a = tore[0];
    R.setze(a.x - a.fx * 5, a.z - a.fz * 5, Math.atan2(a.fx, a.fz));
    R.sWeg = Math.max(0, a.s - 5);
    uhr = 0; strafe = 0; naechstes = 0; verweigert = 0; imWasser = 0; baumPause = 0;
    fehler = { verweigert: 0, angeschlagen: 0, nass: 0, baum: 0 };
    kamera.userData.sprung = true;
    modus = 'start';
    if (stopp) stopp();
    stopp = REITEN.countdown(function () { modus = 'ritt'; R.wunsch = 9; });
    document.body.className = 'im-welt welt-gelaende' + (steuerung !== 'auto' ? ' mit-lenken' : '') + (steuerung === 'tempo' ? ' mit-tempo' : '');
    KERN.setzeAktion('SPRINGEN');
  }

  var v3 = new THREE.Vector3(), r3 = new THREE.Vector3();
  function schritt(dt, z) {
    zeit = z;
    if (modus === 'aus') return;
    baumPause -= dt;
    var lenk = 0;
    if (modus === 'ritt') {
      uhr += dt;
      // Tempo: bergauf langsamer, im Wasser viel langsamer
      var vx = Math.sin(R.kurs), vz = Math.cos(R.kurs);
      var steigung = (hoehe(R.x + vx * 2, R.z + vz * 2) - hoehe(R.x - vx * 2, R.z - vz * 2)) / 4;
      var tief = aufBruecke || R.luft > 0.2 ? 0 : Math.max(0, WASSER - boden(R.x, R.z));
      var basis = 9.5;
      if (steuerung === 'tempo') { R.eigen = Math.max(3, Math.min(13, (R.eigen || 9.5) + REITEN.gas() * 6 * dt)); basis = R.eigen; }
      var faktor = (1 - Math.max(-0.15, Math.min(0.4, steigung * 1.3))) * (tief > 0.05 ? (tief > 0.45 ? 0.3 : 0.62) : 1);
      if (opt.pferd) faktor *= 0.94 + 0.06 * opt.pferd.laune;
      R.wunsch = verweigert > 0 ? 0 : basis * faktor;
      if (tief > 0.05) { imWasser += dt; if (imWasser > 0.25) { imWasser = 0; KERN.huf(0.12, 2600 + Math.random() * 900); } }
      if (verweigert > 0) { verweigert -= dt; KERN.pferd.schuettle(1 - verweigert / 1.4); if (verweigert <= 0) KERN.pferd.kopfGerade(); }
      // Lenken: von allein dem Weg nach oder selbst
      if (steuerung === 'auto') {
        R.sWeg += R.tempo * dt;
        weg.posBei(R.sWeg + 3.5, v3);
        var ziel = Math.atan2(v3.x - R.x, v3.z - R.z), diff = Math.atan2(Math.sin(ziel - R.kurs), Math.cos(ziel - R.kurs));
        lenk = Math.max(-1, Math.min(1, diff * 2.2));
      } else lenk = REITEN.lenkung();
      pruefeTor();
    } else if (modus === 'ziel' || modus === 'fertig') R.wunsch = 0;
    R.schritt(dt, lenk, zeit);
    REITEN.folge(kamera, R, dt, { boden: boden, hinten: 9, hoch: 4.6 });
    sonne.folge(R.x, R.y, R.z);
    // Pfeil ueber dem naechsten Tor
    var t = tore[naechstes];
    pfeil.visible = modus === 'ritt' && !!t;
    if (pfeil.visible) { pfeil.position.set(t.x, (t.art === 'bruecke' ? BRUECKE_Y : t.y) + 4.2 + Math.sin(zeit * 5) * 0.3, t.z); pfeil.rotation.y = zeit * 2; }
    KERN.setzeHud(REITEN.kachel('Zeit', uhr.toFixed(1) + ' s', 'gross2') + REITEN.kachel('Strafe', '+' + strafe + ' s', strafe ? 'warn' : '') +
      REITEN.kachel('Tor', Math.min(naechstes + 1, tore.length) + ' / ' + tore.length) + REITEN.kachel('Gang', REITEN.GANG_NAME[R.gang]));
  }

  function pruefeTor() {
    var t = tore[naechstes];
    if (!t) return;
    var rx = R.x - t.x, rz = R.z - t.z;
    var d = -(rx * t.fx + rz * t.fz), seit = Math.abs(rx * t.fz - rz * t.fx);
    var imTor = seit < t.breit / 2 + 0.6;
    var sprungArt = t.art === 'stamm' || t.art === 'hecke' || t.art === 'mauer';
    // Verweigerung: ohne Sprung vor einem festen Hindernis
    if (sprungArt && imTor && d < 1.4 && d > -0.5 && !R.sprung && t.versuche < 2 && verweigert <= 0) {
      t.versuche++; fehler.verweigert++; strafe += STRAFE.verweigert;
      verweigert = 1.4; R.tempo = 0;
      R.x -= t.fx * 3.5; R.z -= t.fz * 3.5;
      if (steuerung === 'auto') R.sWeg = t.s - 5;
      KERN.meldung('Verweigert! +' + STRAFE.verweigert + ' s', 'rot'); KERN.klang('verweigert');
      if (t.versuche >= 2) { t.gruppe.visible = false; KERN.meldung('Hindernis abgebaut', 'knapp'); }
      t.altD = undefined;
      return;
    }
    if (t.altD !== undefined && t.altD > 0 && d <= 0 && imTor) {
      // Tor durchritten
      if (sprungArt && t.gruppe.visible) {
        if (R.luft >= t.hoch * 0.75) { KERN.meldung('Super!', 'perfekt'); KERN.klang('perfekt'); }
        else { fehler.angeschlagen++; strafe += STRAFE.angeschlagen; KERN.meldung('Angeschlagen! +' + STRAFE.angeschlagen + ' s', 'rot'); KERN.klang('abwurf'); }
      } else if (t.art === 'bach') {
        if (R.luft > 0.3) { KERN.meldung('Drüber!', 'perfekt'); KERN.klang('perfekt'); }
        else { fehler.nass++; strafe += STRAFE.nass; R.tempo *= 0.3; KERN.meldung('Platsch! +' + STRAFE.nass + ' s', 'rot'); SOUND.spiel('platsch', 0.8); KERN.klang('oh'); }
      } else if (t.art === 'furt') { KERN.meldung('Durch die Furt!', 'gut'); }
      else if (t.art === 'bruecke') { KERN.meldung('Über die Brücke!', 'gut'); }
      else if (t.art !== 'start' && t.art !== 'ziel') KERN.klang('knapp');
      t.fertig = true;
      naechstes++;
      if (t.art === 'ziel') { modus = 'ziel'; KERN.klang('ziel'); KERN.applaus(2.5, 0.15); setTimeout(zeigeErgebnis, 1400); }
      return;
    }
    t.altD = d;
  }

  function springe() {
    if (modus !== 'ritt' || R.sprung || R.tempo < 3 || aufBruecke) return;
    var t = tore[naechstes], H = 1.0, Lg = Math.max(5, R.tempo * 0.6);
    if (t) {
      var d = -((R.x - t.x) * t.fx + (R.z - t.z) * t.fz);
      if (d > 0 && d < 9 && t.hoch) H = t.hoch + 0.75;
      if (t.art === 'bach' && d > 0 && d < 9) { H = 1.1; Lg = Math.max(6.5, R.tempo * 0.75); }
    }
    R.springe(Lg, H);
  }

  function zeigeErgebnis() {
    if (modus !== 'ziel') return;
    modus = 'fertig';
    var gesamt = uhr + strafe;
    var soll = weg.laenge / 8.3;                          // so schnell ist ein guter, fehlerfreier Ritt
    var stufe = { sehrleicht: 0.3, leicht: 0.2, mittel: 0.1, schwer: 0.02 }[KERN.gegnerStufe()] || 0.15;
    var zeilen = GEGNER_NAMEN.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4).map(function (name) {
      var fehlerZahl = Math.random() < stufe * 2.2 ? 1 + (Math.random() < 0.3 ? 1 : 0) : 0;
      return { name: name, zeit: soll * (0.98 + stufe + Math.random() * 0.12) + fehlerZahl * 8 };
    });
    zeilen.push({ name: KERN.spieler().name + (opt.pferd ? ' auf ' + opt.pferd.name : ''), zeit: gesamt, ich: true });
    zeilen.sort(function (a, b) { return a.zeit - b.zeit; });
    var platz = 1;
    zeilen.forEach(function (z2, i) { z2.wert = z2.zeit.toFixed(1) + ' s'; if (z2.ich) platz = i + 1; });
    TERMINE.erlebt('training'); STAND.merke('gelaende', platz, true);
    var lohn = STAND.belohne(PREISGELD.gelaende[platz - 1] || 5, 'Geländeritt');
    if (platz === 1) KERN.klang('fanfare');
    KERN.setzeAktion(null);
    var teile = [];
    if (fehler.verweigert) teile.push('Verweigerungen: <b>' + fehler.verweigert + '</b>');
    if (fehler.angeschlagen) teile.push('angeschlagen: <b>' + fehler.angeschlagen + '</b>');
    if (fehler.nass) teile.push('im Bach gelandet: <b>' + fehler.nass + '</b>');
    if (fehler.baum) teile.push('Bäume gestreift: <b>' + fehler.baum + '</b>');
    KERN.zeigeKarte('mitte', '<div class="klein">Geländeritt</div><h2>' + (platz === 1 ? '🏆 Gewonnen!' : platz + '. Platz') + '</h2>' +
      '<div class="grossPunkte">' + gesamt.toFixed(1) + ' s</div><div class="details">Reitzeit ' + uhr.toFixed(1) + ' s + Strafe ' + strafe + ' s<br>' +
      (teile.length ? teile.join(' · ') : 'Fehlerfrei! 🌟') + '</div>' + REITEN.tabelle(zeilen, 'Zeit') + lohn,
      [{ text: 'Nochmal', aktion: function () { KERN.schliesseKarte(); neuerRitt(); } },
       { text: REITEN.heimText(opt), klasse: 'zweit', aktion: function () { REITEN.heim(opt, { art: 'gelaende', platz: platz }); } }]);
  }

  var API = {
    name: '🌲 Military',
    hufBoden: 'gras',            // quer über die Wiese: so klingen die Hufe
    text: 'Geländeritt auf Zeit: über Baumstämme, Hecken und Mauern springen, über den Bach setzen, durch die Furt und über die Brücke, durch den Wald und über die Hügel. Fehler kosten Strafsekunden.<br>Die Steuerung stellst du bei „Springen“ ein: <b>Automatisch</b> (nur springen), <b>Selbst lenken</b> oder <b>Lenken + Tempo</b>.',
    knopf: '🌲 Geländeritt starten',
    start: function (o) {
      opt = o || {};
      if (!gebaut) baue();
      API.szene = szene; API.kamera = kamera;
      KERN.betrete(API);
      neuerRitt();
    },
    schritt: schritt, aktion: springe, tipp: springe,
    zurueck: function () { if (stopp) stopp(); modus = 'aus'; REITEN.heim(opt, null); },
    verlaesst: function () { if (stopp) stopp(); modus = 'aus'; KERN.pferd.kopfGerade(); KERN.pferd.koerper.rotation.set(0, 0, 0); KERN.pferd.koerper.position.y = 0; },
    zustand: function () { return { laenge: weg.laenge, modus: modus, R: R, naechstes: naechstes, strafe: strafe, uhr: uhr, tore: tore, fehler: fehler }; }
  };
  return API;
})();
