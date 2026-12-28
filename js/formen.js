// ============================================================
//  FORMEN  -  der Werkzeugkasten zum Modellieren im Code
//
//  Ein „Kleber“ sammelt viele kleine Formen (Bretter, Stangen, Kugeln, Blumen …) und klebt sie
//  am Ende zu EINER Form zusammen. Die Grafikkarte malt sie dann in einem Rutsch – so darf ein
//  Hindernis aus hundert Teilen bestehen und bleibt trotzdem schnell, auch auf dem iPad.
//
//    var K = FORMEN.Kleber();
//    K.farbe(0xffffff).kasten(1, 0.2, 0.1, 0, 0.5, 0);           // Breite, Höhe, Tiefe, dann die Mitte x, y, z
//    K.an({ x: 2, dy: 0.5 }, function () { K.kugel(0.3); });     // alles hier drin ist verschoben und gedreht
//    szene.add(new THREE.Mesh(K.form(), FORMEN.material()));
//
//  Alle Kanten von Kästen sind ein kleines bisschen abgerundet: Daran fängt sich das Licht, und
//  erst dadurch sieht Holz nach Holz aus und nicht nach Bauklotz.
// ============================================================
var FORMEN = (function () {
  'use strict';
  var PI2 = Math.PI * 2;

  // ---------- Schilder: ein einziges gemaltes Bild mit allen Nummern und Aufschriften ----------
  // Feld = [x, y, Breite, Höhe] in Bildpunkten. „weiss“ ist einfach nur weiß: Das bekommen alle Teile ohne Aufschrift.
  var BILD = 1024, FELD = { weiss: [0, 0, 128, 128], START: [0, 256, 512, 128], ZIEL: [512, 256, 512, 128], hof: [0, 384, 1024, 128], stadion: [0, 512, 1024, 128],
    RICHTER: [0, 640, 512, 128], EINRITT: [512, 640, 512, 128], uhr: [0, 768, 256, 256] };
  for (var nr = 1; nr <= 14; nr++) FELD['nr' + nr] = [(nr < 8 ? nr : nr - 7) * 128, nr < 8 ? 0 : 128, 128, 128];
  'AKVESHCMRBPF'.split('').forEach(function (b, i) { FELD['b' + b] = [256 + (i % 6) * 128, 768 + Math.floor(i / 6) * 128, 128, 128]; });      // Bahnbuchstaben vom Dressurviereck
  var SCHRIFT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif', bild = null, mat = null;
  function schilder() {
    if (bild) return bild;
    var c = document.createElement('canvas'); c.width = c.height = BILD;
    var g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, BILD, BILD);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function text(name, inhalt, grund, schrift, gross, rand) {
      var f = FELD[name];
      g.fillStyle = grund; g.fillRect(f[0], f[1], f[2], f[3]);
      if (rand) { g.strokeStyle = rand; g.lineWidth = 6; g.strokeRect(f[0] + 9, f[1] + 9, f[2] - 18, f[3] - 18); }
      g.fillStyle = schrift; g.font = 'bold ' + gross + 'px ' + SCHRIFT;
      g.fillText(inhalt, f[0] + f[2] / 2, f[1] + f[3] / 2 + gross * 0.05, f[2] - 40);
    }
    for (var i = 1; i <= 14; i++) {
      var f = FELD['nr' + i], x = f[0] + 64, y = f[1] + 64;
      g.fillStyle = '#c0392b'; g.fillRect(f[0], f[1], 128, 128);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 52, 0, PI2); g.fill();
      g.fillStyle = '#1d2433'; g.font = 'bold ' + (i > 9 ? 62 : 80) + 'px ' + SCHRIFT; g.fillText(String(i), x, y + 5);
    }
    text('START', 'START', '#c8372d', '#ffffff', 92, '#ffffff');
    text('ZIEL', 'ZIEL', '#1c8a3c', '#ffffff', 92, '#ffffff');
    text('hof', 'PONYHOF SONNENTAL', '#1d4a38', '#f6dc9a', 82, '#c9a253');
    text('stadion', 'SPRINGSTADION', '#1d4a38', '#f6dc9a', 88, '#c9a253');
    text('RICHTER', 'RICHTER', '#1d4a38', '#f6dc9a', 80, '#c9a253');
    text('EINRITT', 'EINRITT', '#1d4a38', '#f6dc9a', 80, '#c9a253');
    'AKVESHCMRBPF'.split('').forEach(function (b) { var f = FELD['b' + b]; g.fillStyle = '#1d2433'; g.font = 'bold 112px ' + SCHRIFT; g.fillText(b, f[0] + 64, f[1] + 70); });
    // die Turmuhr: zehn nach zehn
    g.fillStyle = '#fbf6e6'; g.fillRect(0, 768, 256, 256);
    g.strokeStyle = '#1d2433'; g.lineCap = 'round';
    for (i = 0; i < 12; i++) { var w = i / 12 * PI2; g.lineWidth = i % 3 ? 5 : 11; g.beginPath(); g.moveTo(128 + Math.sin(w) * 92, 896 - Math.cos(w) * 92); g.lineTo(128 + Math.sin(w) * 108, 896 - Math.cos(w) * 108); g.stroke(); }
    [[305, 58, 13], [60, 88, 8]].forEach(function (z) { var a = z[0] * Math.PI / 180; g.lineWidth = z[2]; g.beginPath(); g.moveTo(128, 896); g.lineTo(128 + Math.sin(a) * z[1], 896 - Math.cos(a) * z[1]); g.stroke(); });
    bild = new THREE.CanvasTexture(c);
    bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4;
    return bild;
  }
  // Das gemeinsame Material: Farbe steckt in den Ecken der Form, die Aufschriften kommen aus dem Bild
  function material() {
    if (!mat) mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: schilder(), roughness: 0.62, metalness: 0 });
    return mat;
  }

  // Würfelt immer dieselbe Reihe von Zahlen zwischen 0 und 1
  function zufall(saat) { var z = saat || 7; return function () { z = (z * 16807) % 2147483647; return z / 2147483647; }; }

  var KNUBBEL = {};
  function knubbelForm(fein) { if (!KNUBBEL[fein]) KNUBBEL[fein] = new THREE.IcosahedronGeometry(1, fein).attributes.position.array; return KNUBBEL[fein]; }

  // schlank = true: weniger Dreiecke (scharfe Kanten, Rundes etwas eckiger) für Sachen, die man meist von weitem sieht
  function Kleber(schlank) {
    var ort = [], nor = [], far = [], uv = [], ind = [], n = 0;
    var M = new THREE.Matrix4(), NM = new THREE.Matrix3(), spiegel = false, F = new THREE.Color(1, 1, 1);
    var v = new THREE.Vector3(), q = new THREE.Vector3(), eul = new THREE.Euler(), quat = new THREE.Quaternion(), A = new THREE.Matrix4();
    var WU = 64 / BILD, WV = 1 - 64 / BILD, K = { ton: null, schlank: !!schlank };      // K.ton(x, y, z) = wie hell ist es dort? (0 dunkel … 1 hell), zum Beispiel unter einem Dach

    function ecke(x, y, z, nx, ny, nz, a, b, hell) {
      v.set(x, y, z).applyMatrix4(M); q.set(nx, ny, nz).applyMatrix3(NM).normalize();
      var h = (hell === undefined ? 1 : hell) * (K.ton ? K.ton(v.x, v.y, v.z, q.x, q.y, q.z) : 1);
      ort.push(v.x, v.y, v.z); nor.push(q.x, q.y, q.z); far.push(F.r * h, F.g * h, F.b * h);
      uv.push(a === undefined ? WU : a, b === undefined ? WV : b);
      return n++;
    }
    function drei(a, b, c) { if (spiegel) ind.push(a, c, b); else ind.push(a, b, c); }
    function vier(a, b, c, d) { drei(a, b, c); drei(a, c, d); }

    // o: x, y, z = Ort, dx, dy, dz = Drehung, s oder sx, sy, sz = Größe (sx: -1 = gespiegelt)
    K.an = function (o, tu) {
      var alt = M.clone(), altS = spiegel, s = o.s || 1;
      quat.setFromEuler(eul.set(o.dx || 0, o.dy || 0, o.dz || 0, 'YXZ'));
      A.compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), quat, new THREE.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
      M.multiply(A); NM.getNormalMatrix(M); spiegel = M.determinant() < 0;
      tu(K);
      M.copy(alt); NM.getNormalMatrix(M); spiegel = altS;
      return K;
    };
    K.farbe = function (f, mal) { F.set(f); if (mal) F.multiplyScalar(mal); return K; };

    // Kasten mit abgerundeten Kanten. rund = Breite der Rundung (0 = scharfe Kante, spart Dreiecke)
    K.kasten = function (b, h, t, x, y, z, rund) {
      b /= 2; h /= 2; t /= 2; x = x || 0; y = y || 0; z = z || 0;
      var f = schlank ? 0 : rund === undefined ? Math.min(0.014, Math.min(b, h, t) * 0.45) : rund, E = [[], [], []], i, j, k, a, s;
      for (i = 0; i < 8; i++) {
        var X = i & 1 ? 1 : -1, Y = i & 2 ? 1 : -1, Z = i & 4 ? 1 : -1;
        E[0][i] = ecke(x + X * b, y + Y * (h - f), z + Z * (t - f), X, 0, 0);
        E[1][i] = ecke(x + X * (b - f), y + Y * h, z + Z * (t - f), 0, Y, 0);
        E[2][i] = ecke(x + X * (b - f), y + Y * (h - f), z + Z * t, 0, 0, Z);
      }
      // sechs Seiten
      for (a = 0; a < 3; a++) for (s = 0; s < 2; s++) {
        var p = 1 << a, u = 1 << ((a + 1) % 3), w = 1 << ((a + 2) % 3), o = s ? p : 0, e = E[a];
        if (s) vier(e[o], e[o | u], e[o | u | w], e[o | w]); else vier(e[o], e[o | w], e[o | u | w], e[o | u]);
      }
      if (!f) return K;
      // zwölf Kanten und acht Ecken
      for (a = 0; a < 3; a++) {
        var a2 = (a + 1) % 3, a3 = (a + 2) % 3;
        for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
          var g = (i ? 1 << a : 0) | (j ? 1 << a2 : 0), g2 = g | (1 << a3), gut = i === j;
          if (gut) vier(E[a][g], E[a2][g], E[a2][g2], E[a][g2]); else vier(E[a][g], E[a][g2], E[a2][g2], E[a2][g]);
        }
      }
      for (i = 0; i < 8; i++) {
        k = (i & 1) + ((i >> 1) & 1) + ((i >> 2) & 1);
        if (k % 2) drei(E[0][i], E[1][i], E[2][i]); else drei(E[0][i], E[2][i], E[1][i]);
      }
      return K;
    };

    // Gedrehte Form (wie auf der Töpferscheibe): profil = [[Halbmesser, Höhe], …] von unten nach oben.
    K.dreh = function (profil, seg, x, y, z, eckig) {
      x = x || 0; y = y || 0; z = z || 0; seg = seg || 10;
      if (schlank) seg = Math.min(seg, Math.max(5, Math.round(seg * 0.55)));
      var i, k, reihe = [], P = profil, m = P.length;
      function norm(i0, i1) { var dr = P[i1][0] - P[i0][0], dy = P[i1][1] - P[i0][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; }
      if (eckig) {
        for (i = 0; i < m - 1; i++) {
          if (P[i][0] === P[i + 1][0] && P[i][1] === P[i + 1][1]) continue;     // zweimal derselbe Punkt: da gibt es keine Fläche
          var nn = norm(i, i + 1), r0 = [], r1 = [];
          for (k = 0; k <= seg; k++) { var w = k / seg * PI2, c = Math.cos(w), s = Math.sin(w); r0.push(ecke(x + c * P[i][0], y + P[i][1], z + s * P[i][0], c * nn[0], nn[1], s * nn[0])); r1.push(ecke(x + c * P[i + 1][0], y + P[i + 1][1], z + s * P[i + 1][0], c * nn[0], nn[1], s * nn[0])); }
          // Deckel und Boden laufen in der Mitte zu einem Punkt zusammen, da reicht ein Dreieck je Tortenstück
          for (k = 0; k < seg; k++) { if (!P[i][0]) drei(r0[k], r1[k], r1[k + 1]); else if (!P[i + 1][0]) drei(r0[k], r1[k], r0[k + 1]); else vier(r0[k], r1[k], r1[k + 1], r0[k + 1]); } }
        return K;
      }
      for (i = 0; i < m; i++) {
        var na = i ? norm(i - 1, i) : norm(0, 1), nb = i < m - 1 ? norm(i, i + 1) : na, r = [];
        for (k = 0; k <= seg; k++) { var w2 = k / seg * PI2, c2 = Math.cos(w2), s2 = Math.sin(w2); r.push(ecke(x + c2 * P[i][0], y + P[i][1], z + s2 * P[i][0], c2 * (na[0] + nb[0]), na[1] + nb[1], s2 * (na[0] + nb[0]))); }
        reihe.push(r);
      }
      for (i = 0; i < m - 1; i++) for (k = 0; k < seg; k++) {
        if (P[i][0] > 1e-5) drei(reihe[i][k], reihe[i + 1][k + 1], reihe[i][k + 1]);
        if (P[i + 1][0] > 1e-5) drei(reihe[i][k], reihe[i + 1][k], reihe[i + 1][k + 1]);
      }
      return K;
    };
    // stehende Walze, unten r1, oben r2, mit Deckel
    K.walze = function (r1, r2, h, x, y, z, seg) { return K.dreh([[0, 0], [r1, 0], [r1, 0], [r2, h], [r2, h], [0, h]], seg || 10, x, y, z, true); };
    K.kugel = function (r, x, y, z, sx, sy, sz, seg, ringe) {
      var P = [], m = ringe || 6, i; if (schlank) m = Math.min(m, Math.max(3, Math.round(m * 0.55))); for (i = 0; i <= m; i++) { var w = (i / m - 0.5) * Math.PI; P.push([Math.max(0, Math.cos(w) * r), Math.sin(w) * r]); }
      P[0][0] = P[m][0] = 0;
      return K.an({ x: x, y: y, z: z, sx: sx || 1, sy: sy || 1, sz: sz || 1 }, function () { K.dreh(P, seg || 9); });
    };
    // Stange von Punkt a nach Punkt b
    K.stab = function (a, b, r, seg, r2) {
      var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-4;
      quat.setFromUnitVectors(q.set(0, 1, 0), v.set(dx / l, dy / l, dz / l)); eul.setFromQuaternion(quat, 'YXZ');
      return K.an({ x: a[0], y: a[1], z: a[2], dx: eul.x, dy: eul.y, dz: eul.z }, function () {
        if (schlank) K.dreh([[r, 0], [r2 || r, l]], seg || 6);      // ohne Deckel: Die Enden stecken fast immer in etwas drin
        else K.walze(r, r2 || r, l, 0, 0, 0, seg || 6);
      });
    };
    // knubbelige Kugel: Laub, Hecke, Wolke. unruhe = wie zerzaust, fein 0 = 20 Dreiecke, 1 = 80
    K.knubbel = function (r, x, y, z, unruhe, fein, flach, saat) {
      var e = knubbelForm(fein || 0), i, k; saat = saat || 0; flach = flach || 1;
      for (i = 0; i < e.length; i += 9) {
        var id = [];
        for (k = 0; k < 3; k++) {
          var X = e[i + k * 3], Y = e[i + k * 3 + 1], Z = e[i + k * 3 + 2], u = 1 + (unruhe || 0) * (Math.sin(X * 9.1 + saat) * Math.sin(Y * 7.7 + saat * 1.7) + Math.sin(Z * 8.3 + saat * 0.6) * 0.7) * 0.6;
          id.push(ecke(x + X * r * u, y + Y * r * u * flach, z + Z * r * u, X, Y / flach, Z, undefined, undefined, 0.68 + 0.32 * (Y * 0.5 + 0.5) + (u - 1) * 0.5));
        }
        drei(id[0], id[1], id[2]);
      }
      return K;
    };
    // Aus einem Umriss ausgesägte Platte: punkte = [[x, y], …] einmal herum, dicke in z, Mitte bei z = 0
    K.platte = function (punkte, dicke, z) {
      z = z || 0;
      var P = punkte.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
      if (THREE.ShapeUtils.area(P) < 0) P.reverse();
      var T = THREE.ShapeUtils.triangulateShape(P, []), h = dicke / 2, a = [], b = [], i;
      P.forEach(function (p) { a.push(ecke(p.x, p.y, z + h, 0, 0, 1)); b.push(ecke(p.x, p.y, z - h, 0, 0, -1)); });
      T.forEach(function (t) { drei(a[t[0]], a[t[1]], a[t[2]]); drei(b[t[0]], b[t[2]], b[t[1]]); });
      for (i = 0; i < P.length; i++) {
        var p = P[i], p2 = P[(i + 1) % P.length], nx = p2.y - p.y, ny = p.x - p2.x;
        vier(ecke(p.x, p.y, z + h, nx, ny, 0), ecke(p.x, p.y, z - h, nx, ny, 0), ecke(p2.x, p2.y, z - h, nx, ny, 0), ecke(p2.x, p2.y, z + h, nx, ny, 0));
      }
      return K;
    };
    // Rechteck mit Aufschrift, schaut nach +z
    K.schild = function (name, b, h, x, y, z) {
      var f = FELD[name], u0 = (f[0] + 1) / BILD, u1 = (f[0] + f[2] - 1) / BILD, v0 = 1 - (f[1] + f[3] - 1) / BILD, v1 = 1 - (f[1] + 1) / BILD;
      vier(ecke(x - b / 2, y - h / 2, z, 0, 0, 1, u0, v0), ecke(x + b / 2, y - h / 2, z, 0, 0, 1, u1, v0), ecke(x + b / 2, y + h / 2, z, 0, 0, 1, u1, v1), ecke(x - b / 2, y + h / 2, z, 0, 0, 1, u0, v1));
      return K;
    };
    // runde Scheibe mit Aufschrift, schaut nach +z
    K.scheibe = function (name, r, x, y, z, seg) {
      var f = FELD[name || 'weiss'], mx = (f[0] + f[2] / 2) / BILD, my = 1 - (f[1] + f[3] / 2) / BILD, mr = (f[2] / 2 - 2) / BILD, m = ecke(x, y, z, 0, 0, 1, mx, my), alt, i; seg = seg || 20;
      for (i = 0; i <= seg; i++) { var w = i / seg * PI2, c = Math.cos(w), s = Math.sin(w), e = ecke(x + c * r, y + s * r, z, 0, 0, 1, mx + c * mr, my + s * mr); if (i) drei(m, alt, e); alt = e; }
      return K;
    };
    // einzelne Fläche aus vier Punkten (gegen den Uhrzeigersinn von vorn gesehen); hell = Helligkeit je Ecke
    K.flaeche = function (p, hell) {
      var ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2], bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
      var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, e = p.map(function (o, i) { return ecke(o[0], o[1], o[2], nx, ny, nz, undefined, undefined, hell ? hell[i] : 1); });
      if (e.length > 3) vier(e[0], e[1], e[2], e[3]); else drei(e[0], e[1], e[2]);
      return K;
    };
    K.dreiecke = function () { return ind.length / 3; };
    K.form = function () {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(far, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ind); g.computeBoundingSphere();
      return g;
    };
    K.netz = function (m, schatten) { var o = new THREE.Mesh(K.form(), m || material()); o.castShadow = schatten !== false; o.receiveShadow = true; return o; };
    return K;
  }

  // ---------- Kleine Dinge, die man öfter braucht ----------
  // Blumenkasten: ein Holzkasten voller Blätter und Blüten. farben = Liste der Blütenfarben
  function blumenkasten(K, breit, x, y, z, kasten, farben, zf, tief) {
    tief = tief || 0.24; var h = 0.2, i, m;
    K.farbe(kasten).kasten(breit, h, tief, x, y + h / 2 + 0.02, z);
    K.farbe(kasten, 0.82).kasten(breit + 0.03, 0.035, tief + 0.03, x, y + h + 0.01, z);
    for (i = 0, m = Math.max(3, Math.round(breit / 0.15)); i < m; i++) K.farbe([0x3f8a34, 0x4f9c3b, 0x357a35][i % 3]).knubbel(0.11 + zf() * 0.03, x - breit / 2 + (i + 0.5) * breit / m, y + h + 0.06, z + (zf() - 0.5) * tief * 0.4, 0.3, 0, 0.8, i);
    for (i = 0, m = Math.round(breit / 0.075); i < m; i++) bluete(K, x + (zf() - 0.5) * breit * 0.96, y + h + 0.13 + zf() * 0.07, z + (zf() - 0.5) * tief * 0.95, 0.042 + zf() * 0.016, farben[Math.floor(zf() * farben.length)]);
  }
  // eine kleine Blüte: ein flacher Stern aus vier Dreiecken mit hellem Tupfen in der Mitte
  function bluete(K, x, y, z, r, farbe) { K.farbe(farbe).dreh([[0, -r * 0.5], [r, 0], [0, r * 0.55]], K.schlank ? 3 : 5, x, y, z); }

  return { Kleber: Kleber, material: material, schilder: schilder, zufall: zufall, blumenkasten: blumenkasten, bluete: bluete };
})();
