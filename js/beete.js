// ============================================================
//  BEETE  -  der gepflegte Garten auf dem Hof (seit 29.12.2026)
//
//  Kristian: „Es soll sauber und gepflegt aussehen, Beete anlegen.“ Darum ist innerhalb vom Hofzaun alles gemäht:
//    1. der Rasen in hellen und dunklen Streifen, wie frisch mit dem Rasenmäher gemäht
//    2. Beete mit Steinrand, dunkler Erde, Blumen in Reihen und rund geschnittenen Buchsbäumen
//    3. eine runde Baumscheibe mit Steinrand um jeden Baum
//  Ein Beet wird nur gebaut, wenn dort wirklich Platz ist (kein Weg, kein Baum, kein Schild).
//  Ein neues Beet: eine Zeile in BEET eintragen. Das Gestüt (js/hengsthof.js) bringt eigene Listen mit (o.beete, o.rund).
// ============================================================
var BEETE = (function () {
  'use strict';
  // Mitte x, z, Länge in x, Länge in z, Blumenfarben (von außen nach innen)
  var ROT = 0xe5392f, GELB = 0xffcf33, WEISS = 0xffffff, ROSA = 0xf47fb0, LILA = 0x9a6fe0, ORANGE = 0xff8b2e, BLAU = 0x5a86e8;
  var BEET = [
    // am Trainingsplatz und am Turnierplatz entlang
    [-48, 34.4, 5, 1.5, [ROT, WEISS]], [-40.5, 34.4, 5, 1.5, [GELB, LILA]], [-33, 34.4, 5, 1.5, [ROSA, WEISS]], [-25.5, 34.4, 5, 1.5, [ORANGE, GELB]],
    [-48, 9.7, 5, 1.5, [GELB, ROT]], [-40.5, 9.7, 5, 1.5, [WEISS, ROSA]], [-33, 9.7, 5, 1.5, [LILA, GELB]], [-25.5, 9.7, 5, 1.5, [ROT, WEISS]],
    [-54.4, 17, 1.5, 5, [ROSA, WEISS]], [-54.4, 27, 1.5, 5, [BLAU, GELB]],
    [25, 34.2, 3, 1.3, [ROT, GELB]], [55, 12, 3.4, 1.5, [LILA, WEISS]],
    // links und rechts vom Hauptweg
    [4.9, 14.5, 1.5, 4.4, [ROT, WEISS]], [-4.7, 18.2, 1.3, 2.0, [ROT, WEISS]], [4.9, 28.5, 1.4, 5, [GELB, ORANGE]], [4.9, 37, 1.4, 5, [ROSA, WEISS]], [-4.6, 27, 1.3, 3, [GELB, ORANGE]], [-4.6, 40, 1.3, 2.6, [ROSA, WEISS]],
    // auf der Westwiese
    [-62, 12, 5, 2, [ROT, GELB]], [-62, 34, 2, 5, [WEISS, LILA]]
  ];
  // runde Beete: Mitte x, z, Halbmesser, Farben von außen nach innen
  var RUND = [[13.6, 15.6, 2.3, [WEISS, ROT, GELB]], [-64, 23, 2.6, [GELB, ROSA, LILA]], [62, 30, 2.4, [WEISS, BLAU, ROSA]]];
  var ERDE = 0x4a3422, STEIN = 0xb9b2a4, BUCHS = 0x3f7a35;

  function baue(szene, o) {
    var K = FORMEN.Kleber(), B = NATUR.bewuchs(91), zf = FORMEN.zufall(77), nBeete = 0;
    rasen(szene, o);
    function baumFrei(x, z, r) { return !o.kreise.some(function (k) { return Math.hypot(k[0] - x, k[1] - z) < r + k[2] + 0.3; }); }
    function stein(x, z, dy, l) { K.farbe(STEIN, 0.82 + zf() * 0.3).an({ x: x, y: 0.05, z: z, dy: dy + (zf() - 0.5) * 0.08 }, function () { K.kasten(l, 0.17, 0.16, 0, 0, 0, 0.03); }); }
    // eine Pflanze: ein kleiner grüner Busch, obendrauf zwei, drei Blüten
    function pflanze(x, z, f, gr) {
      B.halme(x, z, 0.62 * gr, null, 0.05);
      for (var i = 0; i < 2; i++) B.blume(x + (zf() - 0.5) * 0.24, z + (zf() - 0.5) * 0.24, f, 0.95 * gr, 0.05);
    }
    function buchs(x, z, r) { K.farbe(BUCHS, 0.9 + zf() * 0.2).kugel(r, x, 0.06 + r * 0.8, z, 1, 0.95, 1, r > 0.6 ? 20 : 9, r > 0.6 ? 14 : 6); }

    (o.beete || BEET).forEach(function (b) {
      var x = b[0], z = b[1], hx = b[2] / 2, hz = b[3] / 2, i, j, ok = baumFrei(x, z, 0.5);
      for (i = -1; i <= 1 && ok; i++) for (j = -1; j <= 1; j++) if (!o.platz(x + i * (hx + 0.35), z + j * (hz + 0.35)) || !baumFrei(x + i * hx, z + j * hz, 0.2)) ok = false;
      if (!ok) return;
      nBeete++;
      K.farbe(ERDE).kasten(hx * 2, 0.1, hz * 2, x, 0.03, z, 0);
      var n = Math.round(hx * 2 / 0.5), m = Math.round(hz * 2 / 0.5);
      for (i = 0; i < n; i++) [-1, 1].forEach(function (s) { stein(x - hx + (i + 0.5) * hx * 2 / n, z + s * hz, 0, hx * 2 / n - 0.03); });
      for (i = 0; i < m; i++) [-1, 1].forEach(function (s) { stein(x + s * hx, z - hz + (i + 0.5) * hz * 2 / m, Math.PI / 2, hz * 2 / m - 0.03); });
      // in der Mitte der langen Seite entlang: Buchskugeln, dazwischen und drumherum Blumen in Reihen
      var lang = Math.max(hx, hz), quer = Math.min(hx, hz), laengs = hx > hz, l, q;
      function ort(l, q) { return laengs ? [x + l, z + q] : [x + q, z + l]; }
      for (l = -lang + 0.6; l <= lang - 0.55; l += (lang * 2 - 1.2) / Math.max(1, Math.round((lang * 2 - 1.2) / 1.3))) { var P = ort(l, 0); buchs(P[0], P[1], 0.3); }
      var schritt = (lang * 2 - 0.5) / Math.round((lang * 2 - 0.5) / 0.34);
      for (l = -lang + 0.25; l <= lang - 0.2; l += schritt) [-1, 1].forEach(function (s) {
        var A = ort(l, s * (quer - 0.2)), C = ort(l + schritt / 2, s * (quer - 0.46)); pflanze(A[0], A[1], b[4][0], 1); if (l < lang - 0.4) pflanze(C[0], C[1], b[4][1], 1.15);
      });
      for (l = -lang + 0.4; l <= lang - 0.3; l += 0.9) { var Q = ort(l, 0); o.kreise.push([Q[0], Q[1], quer - 0.1, 0, 0]); }       // hier läuft niemand durch die Blumen
    });
    (o.rund || RUND).forEach(function (b) {
      var x = b[0], z = b[1], r = b[2], i, k, w, ok = baumFrei(x, z, r);
      for (i = 0; i < 8 && ok; i++) if (!o.platz(x + Math.cos(i * 0.785) * (r + 0.4), z + Math.sin(i * 0.785) * (r + 0.4))) ok = false;
      if (!ok) return;
      nBeete++; scheibe(x, z, r);
      buchs(x, z, 0.55);
      for (k = 0; k < b[3].length; k++) {
        var rr = r - 0.3 - k * (r - 1.0) / Math.max(1, b[3].length - 0.4), n = Math.round(rr * 6.283 / 0.36);
        for (i = 0; i < n; i++) { w = i / n * 6.283 + k * 0.2; pflanze(x + Math.cos(w) * rr, z + Math.sin(w) * rr, b[3][k], 1.05 + k * 0.12); }
      }
      o.kreise.push([x, z, r, 0, 0]);
    });
    function scheibe(x, z, r) {
      K.farbe(ERDE).walze(r, r, 0.08, x, 0, z, Math.max(10, Math.round(r * 9)));
      for (var n = Math.round(r * 6.283 / 0.46), i = 0; i < n; i++) { var w = i / n * 6.283; stein(x + Math.cos(w) * r, z + Math.sin(w) * r, -w + Math.PI / 2, r * 6.283 / n - 0.03); }
    }
    // Baumscheiben: Um jeden Baum auf dem Hof ist ein runder Ring aus Steinen mit Erde darin
    o.baeume.forEach(function (b) {
      if (b[0] < o.x0 || b[0] > o.x1 || b[2] < o.z0 || b[2] > o.z1 || o.koppel(b[0], b[2])) return;
      for (var i = 0; i < 4; i++) if (!o.platz(b[0] + [1, -1, 0, 0][i], b[2] + [0, 0, 1, -1][i])) return;
      scheibe(b[0], b[2], 0.72 + b[3] * 0.16);
    });
    var mesh = K.netz(); mesh.castShadow = false; szene.add(mesh); B.fertig(szene);
    baue.zahl = nBeete;
  }

  // Rasen in Mähstreifen: durchsichtige helle Streifen auf der Wiese. Sie werden vor den Wegen gemalt, deshalb liegt nie einer auf einem Weg.
  function rasen(szene, o) {
    var B = 2.4, L = 3, ort = [], x, z, i = 0;
    for (z = o.z0 + 0.3; z + B < o.z1; z += B, i++) {
      if (i % 2) continue;
      for (x = o.x0 + 0.3; x + L < o.x1; x += L) {
        if (o.koppel(x + L / 2, z + B / 2, 1.2) || o.bach(x + L / 2, z + B / 2) < 4) continue;
        ort.push(x, 0.012, z, x, 0.012, z + B, x + L, 0.012, z + B, x, 0.012, z, x + L, 0.012, z + B, x + L, 0.012, z);
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xc8f07a, roughness: 1, transparent: true, opacity: 0.17, depthWrite: false }));
    m.receiveShadow = true; m.renderOrder = -19.6; szene.add(m);
  }
  return { baue: baue };
})();
