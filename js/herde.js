// ============================================================
//  HERDE  -  Pferde aus dem 3D-Modell: beliebig viele Kopien,
//  Fellfarben mit Abzeichen, Schmutz, Gangarten, Ausruestung
// ============================================================
var HERDE = (function () {
  'use strict';

  var HOEHE = 2.5;                 // Hoehe bis zu den Ohrenspitzen in Metern
  var gltf = null, faktor = 1, bodenY = 0;
  var gang = null;                 // { galopp, trab, schritt } als AnimationClip
  var ruhe = null;                 // Ruhelage jedes Fellpunkts im Pferde-Mass (x seitlich, y hoch, z vorne)
  var klasse = null;               // 0 Koerper, 1 Maehne, 2 Schweif, 3 Unterbein, 4 Huf, 5 Maul, 6 Stirn/Nasenruecken
  var bein = null;                 // zu welchem Bein ein Punkt gehoert: 0 keins, 1 VL, 2 VR, 3 HL, 4 HR
  var fellName = 'Material.001';
  var ZAUM = { 'Material.005': 1, 'Material.006': 1, 'Material.004': 1, 'Material.003': 1 };
  var ZUEGEL = 'Material.002', SATTEL = 'Material', TASCHE = 'Material.008';

  // ---------- Fellfarben ----------
  // koerper, maehne, beine (Unterbeine), socken (wie viele weisse Beine), blesse, muster
  var FELLE = {
    brauner: { name: 'Brauner', koerper: '#7d4a24', maehne: '#17110c', beine: '#1d1510', socken: 1, blesse: 'stern' },
    fuchs: { name: 'Fuchs', koerper: '#a8582a', maehne: '#b96d38', beine: '#a8582a', socken: 2, blesse: 'blesse' },
    rappe: { name: 'Rappe', koerper: '#221e1c', maehne: '#0e0c0b', beine: '#161312', socken: 0, blesse: 'ohne' },
    schimmel: { name: 'Schimmel', koerper: '#ece7dc', maehne: '#d6d0c2', beine: '#d2ccbe', socken: 0, blesse: 'ohne', maul: '#6b5a55' },
    palomino: { name: 'Palomino', koerper: '#d7a257', maehne: '#f4ecd6', beine: '#d7a257', socken: 4, blesse: 'blesse' },
    apfel: { name: 'Apfelschimmel', koerper: '#a2a2a2', maehne: '#3a3a3a', beine: '#4a4a4a', socken: 0, blesse: 'ohne', muster: 'apfel' },
    schecke: { name: 'Schecke', koerper: '#6e4424', maehne: '#f1ece2', beine: '#f1ece2', socken: 4, blesse: 'blesse', muster: 'schecke' },
    dunkel: { name: 'Dunkelbrauner', koerper: '#3d2616', maehne: '#120d09', beine: '#17100b', socken: 2, blesse: 'stern' },
    falbe: { name: 'Falbe', koerper: '#c9a56a', maehne: '#231a12', beine: '#2a1f15', socken: 0, blesse: 'ohne' }
  };
  // Farbe aus dem Ankleide-Menue -> passendes Fell
  var AUS_FARBE = { '#8b5a2b': 'brauner', '#3b2416': 'dunkel', '#1c1c1c': 'rappe', '#f1ece2': 'schimmel', '#d9a55a': 'palomino', '#9a9a9a': 'apfel' };
  function fellAus(wert) {
    if (!wert) return FELLE.brauner;
    if (typeof wert === 'object') return wert;
    if (FELLE[wert]) return FELLE[wert];
    if (AUS_FARBE[wert]) return FELLE[AUS_FARBE[wert]];
    return { koerper: wert, maehne: '#1a1410', beine: wert, socken: 0, blesse: 'ohne' };
  }

  // ---------- einfaches Rauschen (fuer Flecken und Schmutz) ----------
  function zufall3(x, y, z, s) {
    var n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453;
    return n - Math.floor(n);
  }
  function rausch(x, y, z, s) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = x - xi, yf = y - yi, zf = z - zi;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
    function e(a, b, c) { return zufall3(xi + a, yi + b, zi + c, s); }
    var a = e(0, 0, 0) + (e(1, 0, 0) - e(0, 0, 0)) * xf, b = e(0, 1, 0) + (e(1, 1, 0) - e(0, 1, 0)) * xf;
    var c = e(0, 0, 1) + (e(1, 0, 1) - e(0, 0, 1)) * xf, d = e(0, 1, 1) + (e(1, 1, 1) - e(0, 1, 1)) * xf;
    var u = a + (b - a) * yf, v = c + (d - c) * yf;
    return u + (v - u) * zf;
  }

  function fellNetz(wurzel) {
    var m = null;
    wurzel.traverse(function (o) { if (o.isSkinnedMesh && o.material.name === fellName) m = o; });
    return m;
  }

  // ---------- Haare und Augen ----------
  // Das Modell hatte nur eine aufgemalte Mähne. Hier wachsen richtige Strähnen: flache, spitze Blätter,
  // die am Mähnenkamm anfangen und am Hals herunterfallen. Alles kommt mit in das Fell-Netz (kein Zeichenaufruf mehr).
  function baueHaare(szene, netz) {
    var geo = netz.geometry, A = geo.attributes, n = A.position.count, i, k, v = new THREE.Vector3();
    var P = new Float32Array(n * 3), wer = [];              // wer: an welchem Knochen hängt der Punkt am meisten?
    for (i = 0; i < n; i++) {
      var bw = -1; for (k = 0; k < 4; k++) if (A.skinWeight.getComponent(i, k) > bw) { bw = A.skinWeight.getComponent(i, k); wer[i] = netz.skeleton.bones[A.skinIndex.getComponent(i, k)].name; }
      netz.getVertexPosition(i, v).applyMatrix4(netz.matrixWorld);
      P[i * 3] = v.z * faktor; P[i * 3 + 1] = (v.y - bodenY) * faktor; P[i * 3 + 2] = -v.x * faktor;
    }
    var saat = 7; function zf() { saat = saat * 16807 % 2147483647; return saat / 2147483647; }
    // Mähnenkamm: Höhe über der Stelle z
    var KAMM = [[0.36, 1.86], [0.45, 1.985], [0.5, 2.04], [0.55, 2.1], [0.65, 2.18], [0.75, 2.248], [0.85, 2.316], [0.95, 2.35], [1.05, 2.38]];
    function kamm(z) { for (var j = 1; j < KAMM.length; j++) if (z <= KAMM[j][0]) { var a = KAMM[j - 1], b = KAMM[j]; return a[1] + (b[1] - a[1]) * Math.max(0, (z - a[0]) / (b[0] - a[0])); } return 2.38; }
    // Wie breit ist der Hals an der Stelle (y, z)?
    function breit(y, z, s) { var m = 0.02; for (var j = 0; j < n; j++) if (Math.abs(P[j * 3 + 1] - y) < 0.05 && Math.abs(P[j * 3 + 2] - z) < 0.05) m = Math.max(m, P[j * 3] * s); return m; }
    // Stirnlinie zwischen den Ohren bis zum Nasenrücken
    var STIRN = [[1.0, 2.365], [1.05, 2.368], [1.1, 2.342], [1.15, 2.308], [1.2, 2.266], [1.25, 2.206], [1.3, 2.142]];
    function oben(x, z) { for (var j = 1; j < STIRN.length; j++) if (z <= STIRN[j][0]) { var a = STIRN[j - 1], b = STIRN[j]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) - x * x * 7; } return 2.142; }
    function naechster(q) { var b = 0, bd = 9; for (var j = 0; j < n; j++) { var d = Math.abs(P[j * 3] - q[0]) + Math.abs(P[j * 3 + 1] - q[1]) + Math.abs(P[j * 3 + 2] - q[2]); if (d < bd) { bd = d; b = j; } } return b; }

    var pos = [], nor = [], si = [], sw = [], idx = [], kl = [], m4 = new THREE.Matrix4(), t4 = new THREE.Matrix4(), sum = new THREE.Matrix4(), merk = {};
    netz.skeleton.update();
    // Matrix: Ort im Raum -> Ort im Modell für alles, was wie Fellpunkt nr an den Knochen hängt
    function zurueck(nr) {
      if (merk[nr]) return merk[nr];
      var e = sum.elements, x; for (x = 0; x < 16; x++) e[x] = 0;
      for (var q = 0; q < 4; q++) {
        var w = A.skinWeight.getComponent(nr, q), b = A.skinIndex.getComponent(nr, q); if (!w) continue;
        t4.multiplyMatrices(netz.skeleton.bones[b].matrixWorld, netz.skeleton.boneInverses[b]);
        for (x = 0; x < 16; x++) e[x] += t4.elements[x] * w;
      }
      m4.copy(netz.matrixWorld).multiply(netz.bindMatrixInverse).multiply(sum).multiply(netz.bindMatrix);
      return (merk[nr] = m4.clone().invert());
    }
    function punkt(p, r, nr, klasse) {
      var M = zurueck(nr);
      v.set(-p[2] / faktor, p[1] / faktor + bodenY, p[0] / faktor).applyMatrix4(M); pos.push(v.x, v.y, v.z);
      v.set(-r[2], r[1], r[0]).transformDirection(M); nor.push(v.x, v.y, v.z);
      for (var q = 0; q < 4; q++) { si.push(A.skinIndex.getComponent(nr, q)); sw.push(A.skinWeight.getComponent(nr, q)); }
      kl.push(klasse); return n + kl.length - 1;
    }
    // Eine Strähne: W = Punkte von der Wurzel bis zur Spitze, aus = wohin sie zeigt (von der Haut weg), dick = Breite
    function straehne(W, aus, dick, klasse, haft) {
      var reihen = [], L = W.length;
      for (var j = 0; j < L; j++) {
        var a = W[Math.max(0, j - 1)], b = W[Math.min(L - 1, j + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], o = aus[j] || aus;
        var q = [d[1] * o[2] - d[2] * o[1], d[2] * o[0] - d[0] * o[2], d[0] * o[1] - d[1] * o[0]], l = Math.hypot(q[0], q[1], q[2]) || 1, t = j / (L - 1);
        var br = dick * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.15))) * (t > 0.72 ? Math.max(0.02, (1 - t) / 0.28) : 1) / l, h = dick * 0.28 * (1 - t);
        var nr = haft === undefined ? naechster(W[j]) : haft, z = [];
        [-1, 0, 1].forEach(function (s) {
          var g = s ? 0 : h;
          z.push(punkt([W[j][0] + q[0] * br * s + o[0] * g, W[j][1] + q[1] * br * s + o[1] * g, W[j][2] + q[2] * br * s + o[2] * g], [o[0] + q[0] / l * s * 0.75, o[1] + q[1] / l * s * 0.75, o[2] + q[2] / l * s * 0.75], nr, klasse));
        });
        reihen.push(z);
      }
      for (j = 1; j < L; j++) for (k = 0; k < 2; k++) {
        var A0 = reihen[j - 1][k], A1 = reihen[j - 1][k + 1], B0 = reihen[j][k], B1 = reihen[j][k + 1];
        idx.push(A0, A1, B0, A1, B1, B0);
      }
    }
    // Mähne: rechts lang, links etwas kürzer, damit sie von beiden Seiten voll aussieht
    [[-1, 27, 0.36], [1, 25, 0.25]].forEach(function (S) {
      for (var j = 0; j < S[1]; j++) {
        var u = (j + zf() * 0.7) / S[1], z0 = 0.42 + u * 0.56, y0 = kamm(z0) + 0.012, lang = S[2] * (0.72 + 0.4 * Math.sin(Math.PI * (0.12 + u * 0.8))) * (0.85 + zf() * 0.3), W = [], O = [], nr = naechster([0, y0 - 0.02, z0]);
        for (var q = 0; q <= 5; q++) {
          var t = q / 5, y = y0 - lang * t * (0.35 + 0.65 * t) , z = z0 - 0.02 * t + (zf() - 0.5) * 0.02 - 0.05 * t * t;
          var x = q === 0 ? 0.004 : breit(y, z, S[0]) + 0.014 + 0.012 * Math.sin(Math.PI * t);
          if (q === 1) x = Math.max(0.03, x * 0.8);
          W.push([S[0] * x, y, z]); O.push(q === 0 ? [S[0] * 0.35, 0.93, 0] : q === 1 ? [S[0] * 0.8, 0.6, 0] : [S[0], 0.15, 0]);
        }
        straehne(W, O, 0.034 + zf() * 0.012, 1);
      }
    });
    // Schopf: fällt zwischen den Ohren auf die Stirn
    for (i = 0; i < 7; i++) {
      var sx = (i - 3) / 3, W = [], O = [], nr = naechster([sx * 0.02, 2.4, 1.06]), lang = 0.26 - Math.abs(sx) * 0.07 + zf() * 0.03;
      for (var q = 0; q <= 4; q++) { var t = q / 4, z = 1.02 + lang * t * 0.8, x = sx * (0.012 + 0.05 * t); W.push([x, oben(x, z) - 0.015 + 0.065 * Math.min(1, t * 2.5) - 0.012 * t, z]); O.push([sx * 0.3, 0.62, 0.72]); }
      straehne(W, O, 0.024, 1, nr);
    }
    // Schweif: Strähnen rundherum, damit er unten ausfranst
    var MITTE = [[1.4, -1.19], [1.14, -1.2], [0.79, -1.21], [0.41, -1.235], [0.1, -1.25]];
    for (i = 0; i < 15; i++) {
      var w = i / 15 * Math.PI * 2 + zf() * 0.3, W2 = [], O2 = [], y1 = 1.15 - zf() * 0.35, y2 = 0.2 - zf() * 0.15, ox = Math.sin(w), oz = Math.cos(w);
      for (var q2 = 0; q2 <= 5; q2++) {
        var t2 = q2 / 5, yy = y1 + (y2 - y1) * t2, zm = -1.2 - 0.05 * t2, r = 0;
        for (var j2 = 0; j2 < n; j2++) if (/^spine(00[1-4])?_/.test(wer[j2]) && Math.abs(P[j2 * 3 + 1] - yy) < 0.07) r = Math.max(r, P[j2 * 3] * ox + (P[j2 * 3 + 2] - zm) * oz);
        r = (r || 0.03) * (t2 > 0.7 ? 1.25 : 1) + (q2 === 0 ? -0.008 : 0.006);
        W2.push([ox * r, yy, zm + oz * r]); O2.push([ox, 0, oz]);
      }
      straehne(W2, O2, 0.036, 2);
    }
    // Augen: eine Kugel mit wenigen Ecken und ein heller Lichtpunkt
    [-1, 1].forEach(function (s) {
      var m = [s * 0.082, 2.196, 1.19], nr = naechster(m), ab = kl.length, K = new THREE.SphereGeometry(0.036, 10, 8), a = K.attributes.position, j;
      for (j = 0; j < a.count; j++) { var d = [a.getX(j), a.getY(j), a.getZ(j)]; punkt([m[0] + d[0], m[1] + d[1], m[2] + d[2]], [d[0] / 0.036, d[1] / 0.036, d[2] / 0.036], nr, 7); }
      for (j = 0; j < K.index.count; j++) idx.push(n + ab + K.index.array[j]);
      var r = [s * 0.74, 0.5, 0.42], l = Math.hypot(r[0], r[1], r[2]), h = [m[0] + r[0] / l * 0.0365, m[1] + r[1] / l * 0.0365, m[2] + r[2] / l * 0.0365], e = [];
      for (j = 0; j < 6; j++) { var g = j / 6 * Math.PI * 2, e1 = [0, 1, 0], e2 = [0, 0, 1]; e.push(punkt([h[0] - s * 0.3 * 0.0062 * Math.cos(g), h[1] + 0.0062 * Math.cos(g), h[2] + 0.0062 * Math.sin(g)], r, nr, 8)); }
      for (j = 1; j < 5; j++) if (s > 0) idx.push(e[0], e[j], e[j + 1]); else idx.push(e[0], e[j + 1], e[j]);
    });

    // Nähte im Fell glätten: Punkte an derselben Stelle bekommen dieselbe Richtung, sonst sieht man Linien an Brust und Bauch
    var NN = new Float32Array(n * 3), platz = {}, d2 = new THREE.Vector3();
    for (i = 0; i < n; i++) { var s1 = Math.round(P[i * 3] * 400) + ',' + Math.round(P[i * 3 + 1] * 400) + ',' + Math.round(P[i * 3 + 2] * 400); (platz[s1] = platz[s1] || []).push(i); }
    for (var pl in platz) platz[pl].forEach(function (a) {
      var ax = A.normal.getX(a), ay = A.normal.getY(a), az = A.normal.getZ(a); d2.set(0, 0, 0);
      platz[pl].forEach(function (b) { var x = A.normal.getX(b), y = A.normal.getY(b), z = A.normal.getZ(b); if (x * ax + y * ay + z * az > 0.1) d2.add(v.set(x, y, z)); });
      d2.normalize(); NN[a * 3] = d2.x; NN[a * 3 + 1] = d2.y; NN[a * 3 + 2] = d2.z;
    });

    // alles an das Fell-Netz anhängen
    var neu = new THREE.BufferGeometry(), nn = n + kl.length;
    [['position', pos, 3], ['normal', nor, 3], ['skinIndex', si, 4], ['skinWeight', sw, 4]].forEach(function (a) {
      var alt = A[a[0]], f = a[0] === 'skinIndex' ? new Uint16Array(nn * a[2]) : new Float32Array(nn * a[2]);
      for (var j = 0; j < n; j++) for (var c = 0; c < a[2]; c++) f[j * a[2] + c] = alt.getComponent(j, c);
      if (a[0] === 'normal') f.set(NN);
      f.set(a[1], n * a[2]); neu.setAttribute(a[0], new THREE.BufferAttribute(f, a[2]));
    });
    // Die Backe hing zum Teil an den Ohren und beulte sich aus, wenn ein Ohr zuckte: Unterhalb der Ohren gilt der Schädel
    var bs = netz.skeleton.bones, skull = 0; bs.forEach(function (b, j) { if (/^skull/.test(b.name)) skull = j; });
    for (i = 0; i < nn; i++) if (i >= n || P[i * 3 + 1] < 2.33) for (k = 0; k < 4; k++) if (/^ear/.test(bs[neu.attributes.skinIndex.getComponent(i, k)].name)) neu.attributes.skinIndex.setComponent(i, k, skull);
    neu.setIndex(Array.from(geo.index.array).concat(idx));
    netz.geometry = neu; netz.computeBoundingBox(); netz.computeBoundingSphere();
    return { ab: n, klassen: kl, kamm: kamm };
  }
  // Ringe am Zaumzeug: Im Modell haben sie 4.608 Dreiecke. Punkte, die auf dem Bilder-Raster (uv) nah beieinander liegen, zusammenlegen.
  function vereinfache(o, nu, nv) {
    var g = o.geometry.clone(), uv = g.attributes.uv, I = g.index.array, feld = {}, neu = [];
    function stell(i) { return Math.round(uv.getX(i) * nu) + ',' + Math.round(uv.getY(i) * nv); }
    function fern(i) { var a = uv.getX(i) * nu, b = uv.getY(i) * nv; return Math.abs(a - Math.round(a)) + Math.abs(b - Math.round(b)); }
    for (var i = 0; i < uv.count; i++) { var s = stell(i); if (feld[s] === undefined || fern(i) < fern(feld[s])) feld[s] = i; }
    for (i = 0; i < I.length; i += 3) {
      var a = feld[stell(I[i])], b = feld[stell(I[i + 1])], c = feld[stell(I[i + 2])];
      if (a !== b && b !== c && a !== c) neu.push(a, b, c);
    }
    g.setIndex(neu); o.geometry = g;
  }

  // Das Zaumzeug hing an Ohren, Kiefer und Nüstern: Zuckte ein Ohr, rutschte der Riemen mit. Jetzt hängt es fest am Schädel.
  function amKopf(o) {
    var B = o.skeleton.bones, skull = -1, si = o.geometry.attributes.skinIndex, i, k;
    for (i = 0; i < B.length; i++) if (/^skull/.test(B[i].name)) skull = i;
    if (skull < 0) return;
    for (i = 0; i < si.count; i++) for (k = 0; k < 4; k++) if (/^(ear|jaw|nose|eye|hair_top|spine016)/.test(B[si.getComponent(i, k)].name)) si.setComponent(i, k, skull);
    si.needsUpdate = true;
  }

  // ---------- einmalige Vorbereitung ----------
  function vorbereiten(g) {
    var szene = g.scene;
    szene.updateMatrixWorld(true);
    var netz = fellNetz(szene);
    if (!netz) return false;
    var kasten = new THREE.Box3();
    szene.traverse(function (o) {
      if (!o.isSkinnedMesh) return;
      o.computeBoundingBox();
      kasten.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    faktor = HOEHE / (kasten.max.y - kasten.min.y);
    bodenY = kasten.min.y;

    // Mähne, Schopf, Schweifhaar und Augen dazubauen; Zaumzeug mit weniger Dreiecken (mit ?altepferde wie früher)
    var hier = null;
    if (!/altepferde/.test(location.search)) {
      hier = baueHaare(szene, netz);
      szene.traverse(function (o) {
        if (!o.isSkinnedMesh) return;
        if (o.material.name === 'Material.003' || o.material.name === 'Material.004') vereinfache(o, 48, 8);
        if (/^Material\.00[2-6]$/.test(o.material.name)) amKopf(o);
        if (o.material.name === 'Material.007') o.visible = false;             // die alten Augen (7.936 Dreiecke!)
      });
    }

    // Ruhelage und Klasse jedes Fellpunkts
    var geo = netz.geometry, n = geo.attributes.position.count;
    var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, nor = geo.attributes.normal;
    ruhe = new Float32Array(n * 3); klasse = new Uint8Array(n); bein = new Uint8Array(n);
    var v = new THREE.Vector3(), nv = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(netz.matrixWorld);
    for (var i = 0; i < n; i++) {
      netz.getVertexPosition(i, v).applyMatrix4(netz.matrixWorld);
      var x = v.z * faktor, y = (v.y - bodenY) * faktor, z = -v.x * faktor;
      ruhe[i * 3] = x; ruhe[i * 3 + 1] = y; ruhe[i * 3 + 2] = z;
      var best = 0, bw = -1;
      for (var k = 0; k < 4; k++) { var w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
      var name = netz.skeleton.bones[best].name, kl = 0;
      if (/^hair_/.test(name)) kl = 1;
      else if (/^spine(00[1-4])?_/.test(name)) kl = 2;
      else if (/^(skull|jaw|nose)/.test(name)) {
        nv.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        var vorn = -nv.x * 0.75 + nv.y * 0.65;            // zeigt nach vorne oben = Nasenruecken und Stirn
        if (z > 1.86 && y < 1.82) kl = 5;                 // Maul
        if (vorn > 0.55 && Math.abs(x) < 0.085) kl = 6;
      }
      if (hier) {
        if (i >= hier.ab) kl = hier.klassen[i - hier.ab];
        else if (kl === 1 && y < hier.kamm(z) - 0.045) kl = 0;                  // die aufgemalte Mähne am Hals ist jetzt Fell
      }
      klasse[i] = kl;
      if (hier && i >= hier.ab) continue;
      var be = /^(shoulder|upper_arm|forearm|hand|f_toe)L/.test(name) ? 1 : /^(shoulder|upper_arm|forearm|hand|f_toe)R/.test(name) ? 2 :
        /^(thigh|shin|foot|r_toe)L/.test(name) ? 3 : /^(thigh|shin|foot|r_toe)R/.test(name) ? 4 : 0;
      bein[i] = be;
      if (be > 0 && y < 0.8 && kl === 0) klasse[i] = y < 0.1 ? 4 : 3;
    }
    gltf = g;
    // Neue Gangarten aus js/gangart.js; mit ?altegaenge hinter der Adresse sieht man zum Vergleich die alten
    gang = GANGART.an ? GANGART.baue(szene, { faktor: faktor, bodenY: bodenY }, misseHufe()) : baueGangarten(g);
    return true;
  }

  // Wo ist bei jedem Bein die Hufspitze? (vorderster Punkt an der Unterkante)
  function misseHufe() {
    return [1, 2, 3, 4].map(function (b) {
      var u = 9, f = -9, i, n = klasse.length;
      for (i = 0; i < n; i++) if (bein[i] === b) u = Math.min(u, ruhe[i * 3 + 1]);
      for (i = 0; i < n; i++) if (bein[i] === b && ruhe[i * 3 + 1] < u + 0.025) f = Math.max(f, ruhe[i * 3 + 2]);
      return { f: f, u: u };
    });
  }

  // ---------- Gangarten ----------
  // Das Modell bringt nur einen Galopp mit. Schritt und Trab entstehen daraus,
  // indem die Bewegung jedes Beins zeitlich verschoben wird (Schritt: Viertakt, Trab: diagonale Beinpaare).
  var BEIN_KNOCHEN = [
    /^(shoulder|upper_arm|forearm|hand|f_toe)L/, /^(shoulder|upper_arm|forearm|hand|f_toe)R/,
    /^(pelvisL|thighL|shinL|footL|r_toeL)/, /^(pelvisR|thighR|shinR|footR|r_toeR)/
  ];
  var ZEHEN = [/^f_toeL/, /^f_toeR/, /^r_toeL/, /^r_toeR/];
  function baueGangarten(g) {
    var clip = g.animations[0];
    if (!clip) return null;
    var galopp = THREE.AnimationUtils.subclip(clip, 'galopp', 7, 25, 24);
    var D = galopp.duration + 0.09;
    galopp.tracks.forEach(function (t) {          // weicher Uebergang vom Ende zurueck zum Anfang
      var n = t.getValueSize();
      var zeiten = new Float32Array(t.times.length + 1), werte = new Float32Array(t.values.length + n);
      zeiten.set(t.times); zeiten[t.times.length] = D;
      werte.set(t.values);
      for (var i = 0; i < n; i++) werte[t.values.length + i] = t.values[i];
      t.times = zeiten; t.values = werte;
    });
    galopp.duration = D;

    // Wann ist welches Bein am weitesten vorne? (einmal mit dem Original ausmessen)
    var N = 36, szene = g.scene, mixer = new THREE.AnimationMixer(szene), akt = mixer.clipAction(galopp);
    akt.play();
    var zehen = [null, null, null, null], knoten = {};
    szene.traverse(function (o) {
      knoten[o.name] = o;
      for (var b = 0; b < 4; b++) if (o.isBone && ZEHEN[b].test(o.name)) zehen[b] = o;
    });
    var re = [0, 0, 0, 0], im = [0, 0, 0, 0], v = new THREE.Vector3(), i, b;
    for (i = 0; i < N; i++) {
      mixer.setTime(i / N * D);
      szene.updateMatrixWorld(true);
      for (b = 0; b < 4; b++) {
        if (!zehen[b]) continue;
        var vorne = -zehen[b].getWorldPosition(v).x;
        re[b] += vorne * Math.cos(i / N * Math.PI * 2); im[b] += vorne * Math.sin(i / N * Math.PI * 2);
      }
    }
    akt.stop(); mixer.uncacheRoot(szene);
    szene.traverse(function (o) { if (o.isBone && ruheLage[o.name]) { o.position.copy(ruheLage[o.name].p); o.quaternion.copy(ruheLage[o.name].q); o.scale.copy(ruheLage[o.name].s); } });
    var beinPhase = re.map(function (r, k) { return (Math.atan2(im[k], r) / (Math.PI * 2) + 1) % 1; });

    function verschoben(name, ziel, takt, koerper) {
      // ziel[b]: wann (0..1) das Bein b vorne sein soll; takt: wie oft der Koerper pro Schritt wippt
      var spuren = [];
      galopp.tracks.forEach(function (t) {
        var knochen = t.name.split('.')[0], b = -1;
        for (var k = 0; k < 4; k++) if (BEIN_KNOCHEN[k].test(knochen)) b = k;
        var groesse = t.getValueSize(), istQ = /quaternion$/.test(t.name);
        var interp = t.createInterpolant();
        var zeiten = new Float32Array(N + 1), werte = new Float32Array((N + 1) * groesse);
        var r = ruheLage[knochen];
        var ruheWert = r ? (istQ ? r.q.toArray() : /position$/.test(t.name) ? r.p.toArray() : r.s.toArray()) : null;
        var q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
        for (var i = 0; i <= N; i++) {
          var u = i / N, quelle;
          if (b >= 0) quelle = u - ziel[b] + beinPhase[b];
          else quelle = u * takt;
          quelle = ((quelle % 1) + 1) % 1;
          var wert = interp.evaluate(quelle * D);
          zeiten[i] = u * D;
          for (var c = 0; c < groesse; c++) werte[i * groesse + c] = wert[c];
          if (b < 0 && ruheWert) {                       // Koerper, Hals, Schweif: nur ein wenig mitbewegen
            if (istQ) {
              q0.fromArray(ruheWert); q1.fromArray(wert); q0.slerp(q1, koerper); q0.toArray(werte, i * groesse);
            } else {
              for (c = 0; c < groesse; c++) werte[i * groesse + c] = ruheWert[c] + (wert[c] - ruheWert[c]) * koerper;
            }
          }
        }
        var Typ = istQ ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
        spuren.push(new Typ(t.name, zeiten, werte));
      });
      return new THREE.AnimationClip(name, D, spuren);
    }
    return {
      dauer: D,
      galopp: galopp,
      // Reihenfolge der Beine: vorne links, vorne rechts, hinten links, hinten rechts
      schritt: verschoben('schritt', [0.25, 0.75, 0.0, 0.5], 2, 0.25),
      trab: verschoben('trab', [0.0, 0.5, 0.5, 0.0], 2, 0.4)
    };
  }
  var ruheLage = {};
  function merkeRuhe(g) {
    g.scene.traverse(function (o) { if (o.isBone) ruheLage[o.name] = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; });
  }

  // ---------- Kopie des Modells mit eigenem Skelett ----------
  function klon() {
    var quelle = gltf.scene, paare = new Map();
    var kopie = quelle.clone(true);
    (function paar(a, b) { paare.set(a, b); for (var i = 0; i < a.children.length; i++) paar(a.children[i], b.children[i]); })(quelle, kopie);
    quelle.traverse(function (q) {
      if (!q.isSkinnedMesh) return;
      var k = paare.get(q);
      k.skeleton = new THREE.Skeleton(q.skeleton.bones.map(function (b) { return paare.get(b); }), q.skeleton.boneInverses);
      k.bindMatrix.copy(q.bindMatrix);
      k.bindMatrixInverse.copy(q.bindMatrixInverse);
      k.material = q.material.clone();
      k.material.name = q.material.name;
    });
    return kopie;
  }

  // ---------- Anstrich: Fellfarbe, Abzeichen und Schmutz als Farbe pro Punkt ----------
  function anstrich(wurzel, saat) {
    var netz = fellNetz(wurzel);
    var n = klasse.length;
    var geo = new THREE.BufferGeometry();
    for (var a in netz.geometry.attributes) geo.setAttribute(a, netz.geometry.attributes[a]);
    geo.setIndex(netz.geometry.index);
    geo.boundingBox = netz.geometry.boundingBox; geo.boundingSphere = netz.geometry.boundingSphere;
    var farben = new Float32Array(n * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    netz.geometry = geo;
    netz.material = netz.material.clone();
    netz.material.name = fellName;
    netz.material.color.set(0xffffff);
    netz.material.vertexColors = true;
    netz.material.roughness = 0.8;
    netz.material.needsUpdate = true;
    var basis = new Float32Array(n * 3), schmutz = new Float32Array(n);
    var c = new THREE.Color(), matsch = new THREE.Color();
    saat = saat || 1;

    function setzeFell(wert) {
      var f = fellAus(wert);
      var K = new THREE.Color(f.koerper), M = new THREE.Color(f.maehne), B = new THREE.Color(f.beine);
      var W = new THREE.Color(0xf4f0e6), H = new THREE.Color(0x2a2018), HH = new THREE.Color(0xd8c9a8);
      var MAUL = new THREE.Color(f.maul || 0x000000);
      if (!f.maul) MAUL.copy(K).multiplyScalar(0.55);
      for (var i = 0; i < n; i++) {
        var x = ruhe[i * 3], y = ruhe[i * 3 + 1], z = ruhe[i * 3 + 2], kl = klasse[i], be = bein[i];
        c.copy(K);
        // etwas Leben im Fell: Bauch heller, Ruecken dunkler
        var schatt = 0.9 + 0.16 * Math.min(1, Math.max(0, (1.75 - y) / 1.0)) + (rausch(x * 6, y * 6, z * 6, saat) - 0.5) * 0.07;
        c.multiplyScalar(schatt);
        if (f.muster === 'apfel') {
          var ap = rausch(x * 9, y * 9, z * 9, saat + 3);
          c.multiplyScalar(0.82 + 0.36 * Math.max(0, Math.min(1, (ap - 0.35) * 3)));
        } else if (f.muster === 'schecke') {
          if (rausch(x * 1.9 + 3, y * 1.9, z * 1.5, saat + 7) > 0.5) c.copy(W).multiplyScalar(schatt);
        }
        if (kl === 7) { c.setRGB(0.02, 0.01, 0.006); } else if (kl === 8) { c.setRGB(0.8, 0.8, 0.8); }          // Auge und Lichtpunkt
        else if (kl === 1 || kl === 2) c.copy(M).multiplyScalar(0.9 + rausch(x * 20, y * 5, z * 20, saat) * 0.2);
        else if (kl === 3 || kl === 4) {
          var weiss = be > 0 && be <= f.socken;
          var hoch = be > 2 ? 0.62 : 0.5;          // wie weit die schwarzen Beine hinaufgehen
          if (y < hoch) {
            var uebergang = Math.min(1, (hoch - y) / 0.12);
            c.lerp(B, uebergang);
          }
          if (weiss && y < 0.34 + zufall3(be, 1, 2, saat) * 0.14) c.copy(W);
          if (kl === 4) c.copy(weiss ? HH : H);
        } else if (kl === 5) c.lerp(MAUL, 0.75);
        if (kl === 6 || kl === 5) {
          if (f.blesse === 'blesse' && Math.abs(x) < 0.05 && y > 1.62 && (kl === 6)) c.copy(W);
          if (f.blesse === 'stern' && Math.abs(x) < 0.05 && y > 2.0 && y < 2.14 && kl === 6) c.copy(W);
        }
        basis[i * 3] = c.r; basis[i * 3 + 1] = c.g; basis[i * 3 + 2] = c.b;
      }
      male();
    }
    function male() {
      for (var i = 0; i < n; i++) {
        var s = schmutz[i];
        if (s > 0.001) {
          var t = zufall3(i, 2, 3, saat);
          matsch.setRGB(0.15 + t * 0.05, 0.095 + t * 0.03, 0.045 + t * 0.02);
          var k = Math.min(1, s) * 0.92;
          farben[i * 3] = basis[i * 3] + (matsch.r - basis[i * 3]) * k;
          farben[i * 3 + 1] = basis[i * 3 + 1] + (matsch.g - basis[i * 3 + 1]) * k;
          farben[i * 3 + 2] = basis[i * 3 + 2] + (matsch.b - basis[i * 3 + 2]) * k;
        } else {
          farben[i * 3] = basis[i * 3]; farben[i * 3 + 1] = basis[i * 3 + 1]; farben[i * 3 + 2] = basis[i * 3 + 2];
        }
      }
      geo.attributes.color.needsUpdate = true;
    }
    // Schmutz als Flecken verteilen: grad 0 (sauber) bis 1 (sehr schmutzig)
    var roh = null, sortiert = null;
    function setzeSchmutz(grad) {
      var i;
      if (!roh) {
        roh = new Float32Array(n);
        for (i = 0; i < n; i++) {
          var x = ruhe[i * 3], y = ruhe[i * 3 + 1], z = ruhe[i * 3 + 2];
          roh[i] = rausch(x * 4.5, y * 4.5, z * 3.5, saat + 11) * 0.7 + rausch(x * 11, y * 11, z * 11, saat + 5) * 0.3 +
            Math.max(0, 1 - y / 1.1) * 0.3;                  // Beine und Bauch sind schneller schmutzig
        }
        sortiert = Float32Array.from(roh).sort();
      }
      var anteil = Math.min(0.97, grad * 0.8);
      var schwelle = sortiert[Math.floor((1 - anteil) * (n - 1))];
      for (i = 0; i < n; i++) schmutz[i] = grad <= 0.01 || klasse[i] === 4 || klasse[i] >= 7 ? 0 : Math.max(0, Math.min(1, (roh[i] - schwelle) * 9 + 0.2));
      male();
    }
    // Wie schmutzig ist das Pferd gerade? (0..1, passend zu setzeSchmutz)
    function schmutzGrad() {
      var summe = 0;
      for (var i = 0; i < n; i += 3) summe += schmutz[i];
      return Math.min(1, summe / (n / 3) / 0.76);
    }
    // Putzen: rund um einen Fellpunkt Schmutz wegnehmen. Gibt zurueck, wie viel weg ging.
    function putze(punktNr, radius, staerke, grenze) {
      grenze = grenze || 0;
      var px = ruhe[punktNr * 3], py = ruhe[punktNr * 3 + 1], pz = ruhe[punktNr * 3 + 2], weg = 0, r2 = radius * radius;
      for (var i = 0; i < n; i++) {
        if (schmutz[i] <= grenze) continue;
        var dx = ruhe[i * 3] - px, dy = ruhe[i * 3 + 1] - py, dz = ruhe[i * 3 + 2] - pz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > r2 || ruhe[i * 3] * px < -0.0009) continue;     // nur die Seite, auf der man gerade putzt
        var ab = Math.min(schmutz[i] - grenze, staerke * (1 - d2 / r2));
        schmutz[i] -= ab; weg += ab;
      }
      if (weg > 0) male();
      return weg;
    }
    // Schmutz nur auf einer Seite: seite > 0 oder < 0 (x im Ruhezustand)
    function schmutzSeite(seite) {
      var summe = 0, zahl = 0;
      for (var i = 0; i < n; i += 3) if (ruhe[i * 3] * seite > 0.03) { summe += schmutz[i]; zahl++; }
      return zahl ? Math.min(1, summe / zahl / 0.76) : 0;
    }
    return { netz: netz, setzeFell: setzeFell, setzeSchmutz: setzeSchmutz, schmutzGrad: schmutzGrad, schmutzSeite: schmutzSeite, putze: putze };
  }

  // ---------- Ausruestung, die an Knochen haengt ----------
  // art: gamaschen (4 Beine), ohren (Fliegenhaube), decke (Abschwitzdecke), schleife (Maehnenschleifen)
  function baueAusruestung(wurzel) {
    var knochen = {};
    wurzel.traverse(function (o) { if (o.isBone) knochen[o.name.replace(/_\d+$/, '')] = o; });
    wurzel.updateWorldMatrix(true, true);
    var teile = {}, hv = new THREE.Vector3();
    function mass(b) { return 1 / b.getWorldScale(hv).x; }
    function mat(farbe) { return new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85 }); }
    function anKnochen(name, netz) { if (knochen[name]) knochen[name].add(netz); return netz; }
    var M = { gamaschen: mat(0xffffff), ohren: mat(0xffffff), decke: mat(0xffffff), schleife: mat(0xffffff), glitzer: new THREE.MeshStandardMaterial({ color: 0xffe9a8, roughness: 0.25, metalness: 0.3 }) };
    M.decke.side = THREE.DoubleSide;
    teile.gamaschen = [];
    ['forearmL', 'forearmR', 'footL', 'footR'].forEach(function (name, i) {
      var b = knochen[name];
      if (!b || !b.children[0]) return;
      var lang = b.children[0].position.length(), s = mass(b);
      var g = new THREE.Mesh(new THREE.CylinderGeometry((i < 2 ? 0.058 : 0.066) * s, (i < 2 ? 0.054 : 0.058) * s, lang * 0.62, 12), M.gamaschen);
      g.position.copy(b.children[0].position).multiplyScalar(0.6);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.children[0].position.clone().normalize());
      g.castShadow = true;
      b.add(g); teile.gamaschen.push(g);
    });
    // Fliegenhaube: zwei Ohrentueten und ein Stirnstueck
    teile.ohren = [];
    ['earL', 'earR'].forEach(function (name) {
      var b = knochen[name];
      if (!b || !b.children[0]) return;
      var lang = b.children[0].position.length() * 2.1, s = mass(b);
      var o = new THREE.Mesh(new THREE.ConeGeometry(0.05 * s, lang, 10), M.ohren);
      o.position.copy(b.children[0].position).multiplyScalar(1.0);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.children[0].position.clone().normalize());
      b.add(o); teile.ohren.push(o);
    });
    // Maehnenschleifen
    teile.schleife = [];
    ['hair_top04', 'hair_top05', 'hair_top01'].forEach(function (name) {
      var b = knochen[name];
      if (!b) return;
      var k = new THREE.Mesh(new THREE.SphereGeometry(0.045 * mass(b), 8, 6), M.schleife);
      k.scale.set(1.5, 0.8, 1);
      b.add(k); teile.schleife.push(k);
    });
    function setze(a) {
      a = a || {};
      ['gamaschen', 'ohren', 'schleife'].forEach(function (art) {
        teile[art].forEach(function (t) { t.visible = !!a[art]; });
        if (a[art]) M[art].color.set(a[art]);
      });
    }
    setze({});
    return { setze: setze };
  }

  // ---------- Bewegung abspielen (fuer alle Pferde, auch das eigene in js/pferd.js) ----------
  // Gibt eine Funktion zurueck: lauf(gangart, phase, staerke, sprung, dt). Zwischen den Gangarten wird weich ueberblendet.
  var stehNr = 0;
  function laeufer(szene) {
    var mixer = new THREE.AnimationMixer(szene), akt = {}, gewicht = {}, neu = !!gang.neu, versatz = (stehNr++ * 3.7) % 12, tief = 0;
    var VOLL = neu ? { galopp: 1, trab: 1, schritt: 1, steh: 1 } : { galopp: 1, trab: 0.8, schritt: 0.5 };
    (neu ? ['galopp', 'trab', 'schritt', 'steh', 'sprung', 'grasen'] : ['galopp', 'trab', 'schritt']).forEach(function (g) {
      akt[g] = mixer.clipAction(gang[g]); akt[g].play(); akt[g].setEffectiveWeight(0); gewicht[g] = 0;
    });
    return function (gangart, phase, staerke, sprung, dt, kopfTief) {
      var k = dt === undefined ? 1 : Math.min(1, dt * 7), g, rest = 1, ziel;
      if (neu) staerke = gangart === 'steh' || !akt[gangart] ? 0 : Math.min(1, staerke * 1.6);
      for (g in gewicht) {
        if (g === 'sprung' || g === 'grasen') continue;
        ziel = g === gangart ? VOLL[g] * staerke : 0;
        if (neu && g === 'steh') ziel = 1 - staerke;
        gewicht[g] += (ziel - gewicht[g]) * k;
      }
      var u = ((phase / (Math.PI * 2)) % 1 + 1) % 1, im = 0;
      if (sprung >= 0) {
        if (neu) im = Math.min(1, sprung / 0.14, (1 - sprung) / 0.1);          // sanft in den Sprung hinein und wieder heraus
        else u = 0.62 + sprung * 0.38;
      }
      im = im * im * (3 - 2 * im);
      for (g in akt) {
        if (g === 'grasen') continue;
        akt[g].time = u * gang.dauer;
        akt[g].setEffectiveWeight(!neu && sprung >= 0 ? (g === 'galopp' ? 1 : 0) : g === 'sprung' ? im : gewicht[g] * (1 - im));
      }
      if (neu) { akt.sprung.time = Math.max(0, Math.min(1, sprung)); akt.steh.time = (performance.now() / 1000 + versatz) % 12;
        // Kopf zum Gras: weich nach unten und wieder hoch. Nur der Hals macht mit, die Beine bleiben, wie sie sind.
        tief += (Math.min(1, kopfTief || 0) * (1 - im) - tief) * (dt === undefined ? 1 : Math.min(1, dt * 2.5));
        akt.grasen.time = (performance.now() / 1000 + versatz) % 8;
        akt.grasen.setEffectiveWeight(tief < 0.004 ? 0 : tief / Math.max(0.0005, 1 - tief));
      }
      mixer.update(0);
    };
  }

  // ---------- ein Pferd ----------
  // opt: { fell, saat, sattel (true/false), zaum (true/false) }
  function bauePferd(opt) {
    opt = opt || {};
    var wurzel = new THREE.Group(), koerper = new THREE.Group();
    wurzel.add(koerper);
    var szene = klon();
    szene.position.set(0, -bodenY, 0);
    var dreher = new THREE.Group();
    dreher.add(szene);
    dreher.rotation.y = Math.PI / 2;
    dreher.scale.setScalar(faktor);
    koerper.add(dreher);
    var sattelTeile = [], zaumTeile = [], zuegelTeile = [], sattelMat = null;
    szene.traverse(function (o) {
      if (!o.isSkinnedMesh) return;
      o.castShadow = true; o.frustumCulled = false;
      o.material.roughness = 0.8;
      var name = o.material.name;
      if (name === SATTEL) { sattelTeile.push(o); sattelMat = o.material; }
      else if (name === TASCHE) o.visible = false;
      else if (name === ZUEGEL) zuegelTeile.push(o);
      else if (ZAUM[name]) zaumTeile.push(o);
    });
    var farbe = anstrich(szene, opt.saat);
    farbe.setzeFell(opt.fell);
    var ausruestung = baueAusruestung(szene);
    var knochen = {};
    szene.traverse(function (o) { if (o.isBone) knochen[o.name.replace(/_\d+$/, '')] = o; });

    var lauf = laeufer(szene);
    var halsRuhe = {}, kopfTief = 0;
    ['spine011', 'spine012', 'spine014', 'spine016'].forEach(function (k) { if (knochen[k]) halsRuhe[k] = knochen[k].quaternion.clone(); });

    // Wer auf dem Pferd sitzt (und der Voltigiergurt), geht mit dem Rücken auf und ab, sonst sinkt er in den Sattel oder schwebt
    var ruecken = knochen.spine009, rRuhe = new THREE.Vector3(), rJetzt = new THREE.Vector3();
    if (ruecken && gang.neu) { lauf('steh', 0, 0, -1); wurzel.updateMatrixWorld(true); koerper.worldToLocal(ruecken.getWorldPosition(rRuhe)); }
    function sitztMit() {
      if (!ruecken || koerper.children.length < 2) return;
      koerper.worldToLocal(ruecken.getWorldPosition(rJetzt));
      for (var i = 0; i < koerper.children.length; i++) {
        var c = koerper.children[i], m = c.userData.sitzt, p = c.position;
        if (c === dreher) continue;
        if (!m) m = c.userData.sitzt = { y: 0, z: 0, nachY: NaN, nachZ: NaN };
        if (p.y !== m.nachY || p.z !== m.nachZ) { m.y = p.y; m.z = p.z; }      // frisch aufgestiegen: hier ist der Platz im Sattel
        p.y = m.nachY = m.y + rJetzt.y - rRuhe.y; p.z = m.nachZ = m.z + rJetzt.z - rRuhe.z;
      }
    }

    // gangart: 'schritt' | 'trab' | 'galopp' | 'steh';  phase: 0..2PI pro Bewegungsablauf;  sprung: 0..1 oder -1
    function bewege(gangart, phase, staerke, sprung, dt) {
      lauf(gangart, phase, staerke === undefined ? 1 : staerke, sprung, dt, kopfTief);
      if (gang.neu) { sitztMit(); return; }
      if (kopfTief > 0.001 || halsGedreht) {
        // Kopf senken (fressen): Halsknochen nach unten drehen.
        // Steht das Pferd still, schreibt die Animation die Knochen nicht neu. Dann von der gemerkten
        // Grundhaltung ausgehen, sonst dreht sich der Hals in jedem Bild weiter.
        for (var name in halsRuhe) {
          var b = knochen[name], m = halsMerk[name] || (halsMerk[name] = { basis: new THREE.Quaternion(), zuletzt: new THREE.Quaternion() });
          if (halsGedreht && b.quaternion.equals(m.zuletzt)) b.quaternion.copy(m.basis); else m.basis.copy(b.quaternion);
          if (kopfTief > 0.001) b.quaternion.multiply(hq.setFromAxisAngle(achse, kopfTief * (name === 'spine016' ? -0.5 : name === 'spine014' ? 0.3 : 0.62)));
          m.zuletzt.copy(b.quaternion);
        }
        halsGedreht = kopfTief > 0.001;
      }
    }
    var hq = new THREE.Quaternion(), achse = new THREE.Vector3(1, 0, 0), halsMerk = {}, halsGedreht = false;

    return {
      wurzel: wurzel, koerper: koerper, szene: szene, knochen: knochen, farbe: farbe,
      setzeFell: farbe.setzeFell, setzeSchmutz: farbe.setzeSchmutz,
      setzeSattel: function (an, f) { sattelTeile.forEach(function (t) { t.visible = !!an; }); if (f && sattelMat) sattelMat.color.set(f); },
      setzeZaum: function (an, zuegel) { zaumTeile.forEach(function (t) { t.visible = !!an; }); zuegelTeile.forEach(function (t) { t.visible = !!an && zuegel !== false; }); },
      setzeAusruestung: ausruestung.setze,
      setzeKopfTief: function (a) { kopfTief = a; },
      bewege: bewege
    };
  }

  return {
    FELLE: FELLE, fellAus: fellAus,
    bereit: function () { return !!gltf; },
    vorbereiten: function (g) { merkeRuhe(g); return vorbereiten(g); },
    gangarten: function () { return gang; }, laeufer: laeufer,
    anstrich: anstrich, baueAusruestung: baueAusruestung,
    bauePferd: bauePferd, rausch: rausch,
    mass: function () { return { faktor: faktor, bodenY: bodenY }; }
  };
})();
