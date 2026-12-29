// ============================================================
//  BÄUME  -  alle Laubbäume, Birken, Tannen, Pappeln und Büsche im Spiel, im Code gebaut
//
//  So entsteht ein Baum: ein Stamm mit Ästen, darüber ein paar dunkle Knubbel (das Innere der Krone) und
//  außen herum viele kleine Kärtchen mit gemalten Zweigen. Die Kärtchen sind an den Rändern durchsichtig,
//  deshalb sieht der Umriss nach Laub aus und nicht nach Stein.
//  Das Licht rechnet jedes Kärtchen so, als wäre die Krone eine große weiche Kugel.
//
//    szene.add(BAEUME.wald([[x, y, z, groesse, art], …], { fern: true, stuecke: 6 }));
//    art: 0 = Laubbaum (jeder vierte wird eine Birke), 1 = Tanne, 2 = Birke, 3 = Pappel, 4 = Busch
//    Bei Größe 1 ist ein Laubbaum etwa 5,8 m hoch, eine Tanne 6,8 m, eine Pappel 9 m, ein Busch 1,3 m.
//    fern = einfachere Fassung mit weniger Dreiecken, stuecke = in so viele Tortenstücke teilen (was hinter der Kamera liegt, wird nicht gemalt)
//
//  Jede Sorte ist ein einziger Zeichenaufruf, egal wie viele Bäume davon da stehen.
// ============================================================
var BAEUME = (function () {
  'use strict';
  var PI2 = Math.PI * 2, bild = null, mat = null, formen = {}, APFEL_ORTE = [];

  // ---------- Das Zweige-Bild: vier Felder (Laub, Birkenlaub, Tannenzweig, einfach nur weiß für Stamm und Kroneninneres) ----------
  function zweige() {
    if (bild) return bild;
    var N = 1024, H = 256, c = document.createElement('canvas'), zf = FORMEN.zufall(31), i, k; c.width = c.height = N;
    var g = c.getContext('2d', { willReadFrequently: true }); g.scale(2, 2);          // gerechnet wird in 512er Maßen, gemalt doppelt so fein
    function blatt(x, y, w, l, b, ton) {
      g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = 'rgb(' + ton + ',' + ton + ',' + Math.round(ton * 0.9) + ')';
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -b, l, 0); g.quadraticCurveTo(l * 0.45, b, 0, 0); g.fill();
      g.strokeStyle = 'rgba(60,70,40,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore();
    }
    // Laubbüschel: von hinten (dunkel, außen) nach vorn (hell) übereinander gemalt
    function bueschel(mx, my, anzahl, lang, breit) {
      for (i = 0; i < anzahl; i++) {
        var t = i / anzahl, w = zf() * PI2, r = Math.sqrt(zf()) * (98 - t * 22);
        blatt(mx + Math.cos(w) * r, my + Math.sin(w) * r, w + (zf() - 0.5) * 2.2, lang * (0.75 + zf() * 0.5) * Math.min(1, (122 - r) / 30), breit * (0.8 + zf() * 0.4), Math.round(120 + t * 95 + zf() * 40));
      }
    }
    bueschel(128, 128, 150, 34, 13); bueschel(384, 128, 170, 22, 9);
    // Fichtenzweig: wächst von unten in der Mitte nach oben. Links und rechts sitzen gebogene Seitenzweige, an jedem viele feine
    // Nadeln. Erst dunkle Nadeln für die Tiefe, dann helle obendrauf; die jungen Spitzen sind am hellsten.
    g.lineCap = 'round';
    function trieb(x0, y0, w, lang, nadel, biegung, hell) {
      var n = Math.round(lang / 1.5), x = x0, y = y0;
      for (k = 0; k <= n; k++) {
        var t = k / n, a = w + biegung * t, q = nadel * (1.05 - t * 0.5) * (0.8 + zf() * 0.4), ton = hell * (0.72 + t * 0.5) + zf() * 26;
        for (var s = -1; s <= 1; s += 2) {
          var an = a + s * (0.62 + zf() * 0.4);
          g.strokeStyle = 'rgb(' + Math.round(ton) + ',' + Math.round(ton * 1.02) + ',' + Math.round(ton * 0.92) + ')'; g.lineWidth = hell < 110 ? 2.1 : 1.15;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q); g.stroke();
        }
        x += Math.cos(a) * lang / n; y += Math.sin(a) * lang / n;
      }
    }
    [88, 165].forEach(function (hell) {
      for (i = 0; i < 10; i++) for (var s2 = -1; s2 <= 1; s2 += 2) {
        var t = i / 9, y = H + 234 - i * 19.5 + (s2 > 0 ? 9 : 0), l = 112 * Math.pow(1 - t * 0.86, 0.8) * (0.72 + zf() * 0.34) + 6, w = -Math.PI / 2 + s2 * (0.98 - t * 0.3);
        trieb(128, y, w, l, 8, -s2 * 0.3, hell);
        // kleine Nebentriebe am Seitenzweig
        for (var m = 1; m < 3; m++) { var f = m / 3.4, px = 128 + Math.cos(w - s2 * 0.15 * f) * l * f, py = y + Math.sin(w - s2 * 0.15 * f) * l * f; trieb(px, py, w + s2 * 0.62, l * 0.26 * (1 - f * 0.4), 6.5, -s2 * 0.2, hell); trieb(px, py, w - s2 * 0.62, l * 0.24 * (1 - f * 0.4), 6.5, s2 * 0.2, hell); }
      }
      trieb(128, H + 248, -Math.PI / 2, 222, 10, 0, hell);
    });
    g.strokeStyle = 'rgb(104,84,62)'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, H + 254); g.lineTo(128, H + 120); g.stroke();
    // letztes Feld: links ein weißer Streifen für einfarbige Teile, rechts Rinde mit Furchen für Stämme und Äste
    g.fillStyle = '#ffffff'; g.fillRect(H + 20, H + 20, H, H); g.fillStyle = 'rgb(214,208,200)'; g.fillRect(320, H, 192, H);
    g.save(); g.beginPath(); g.rect(320, H, 192, H); g.clip();
    for (i = 0; i < 520; i++) {
      var rx = 320 + zf() * 192, ry = H + zf() * H - 10, rl = 12 + zf() * 34, dunkel = zf() < 0.6, rv = (zf() - 0.5) * 9;
      g.strokeStyle = dunkel ? 'rgba(92,80,70,' + (0.35 + zf() * 0.4) + ')' : 'rgba(255,250,240,' + (0.3 + zf() * 0.4) + ')'; g.lineWidth = dunkel ? 1.4 + zf() * 2.6 : 1 + zf() * 2;
      [-192, 0, 192].forEach(function (v) { g.beginPath(); g.moveTo(rx + v, ry); g.quadraticCurveTo(rx + v + rv, ry + rl * 0.5, rx + v + rv * 0.3, ry + rl); g.stroke(); });      // dreimal versetzt: so passen linker und rechter Rand aneinander
    }
    g.restore();
    // Durchsichtige Bildpunkte bekommen auch eine Farbe, sonst hätte jedes Blatt einen schwarzen Rand
    var d = g.getImageData(0, 0, N, N), p = d.data;
    for (i = 0; i < p.length; i += 4) if (p[i + 3] < 250) { var al = p[i + 3] / 255; p[i] = p[i] * al + 165 * (1 - al); p[i + 1] = p[i + 1] * al + 165 * (1 - al); p[i + 2] = p[i + 2] * al + 150 * (1 - al); }
    bild = new THREE.DataTexture(new Uint8Array(p.buffer), N, N, THREE.RGBAFormat);
    bild.colorSpace = THREE.SRGBColorSpace; bild.generateMipmaps = true; bild.minFilter = THREE.LinearMipmapLinearFilter; bild.magFilter = THREE.LinearFilter; bild.anisotropy = 4; bild.needsUpdate = true;
    return bild;
  }

  function material() {
    if (mat) return mat;
    mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: zweige(), alphaTest: 0.42, side: THREE.DoubleSide });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.windUhr = NATUR.uhr;
      // ein bisschen Wind: oben und außen wiegt sich der Baum mehr als unten am Stamm
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float windUhr;').replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        'float wPh = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;',
        'float wSt = smoothstep(1.0, 7.0, position.y) * 0.09 + length(position.xz) * 0.012;',
        'transformed.x += sin(windUhr * 1.1 + wPh) * wSt + sin(windUhr * 2.7 + position.z * 2.0 + wPh) * wSt * 0.35;',
        'transformed.z += cos(windUhr * 0.9 + wPh * 1.3) * wSt * 0.7;',
        '#endif'].join('\n'));
      // Vorder- und Rückseite eines Kärtchens werden gleich hell: Es zählt nur, wo es an der Krone sitzt
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    mat.customProgramCacheKey = function () { return 'baeume'; };
    return mat;
  }

  // ---------- Sammler für eine Baumform ----------
  function Bau(saat) {
    var ort = [], nor = [], far = [], uv = [], ind = [], F = new THREE.Color(), zf = FORMEN.zufall(saat), T = { zf: zf };
    function ecke(x, y, z, nx, ny, nz, u, v, hell) { var l = Math.hypot(nx, ny, nz) || 1; ort.push(x, y, z); nor.push(nx / l, ny / l, nz / l); uv.push(u, v); far.push(F.r * hell, F.g * hell, F.b * hell); return ort.length / 3 - 1; }
    // Stück Stamm oder Ast von a nach b
    T.ast = function (a, b, r1, r2, seg, farbe, glattF) {        // glattF = einfarbig, ohne Rinde
      F.set(farbe); var hochV = glattF ? 0 : Math.min(0.46, 0.12 + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.09);
      var d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0.3, 0, 1).cross(d).normalize(), w = new THREE.Vector3().crossVectors(d, u), alt;
      for (var k = 0; k <= seg; k++) {
        var q = k / seg * PI2, X = u.x * Math.cos(q) + w.x * Math.sin(q), Y = u.y * Math.cos(q) + w.y * Math.sin(q), Z = u.z * Math.cos(q) + w.z * Math.sin(q), h = glattF ? 0.9 : 0.94 + (k % 2) * 0.08, U = glattF ? 0.56 : 0.633 + k / seg * 0.36;
        var p = ecke(a[0] + X * r1, a[1] + Y * r1, a[2] + Z * r1, X, Y, Z, U, glattF ? 0.75 : 0.52, h * 0.85), o = ecke(b[0] + X * r2, b[1] + Y * r2, b[2] + Z * r2, X, Y, Z, U, glattF ? 0.75 : 0.52 + hochV, h);
        if (k) ind.push(alt[0], p, o, alt[0], o, alt[1]); alt = [p, o];
      }
    };
    // dunkler Knubbel im Inneren der Krone (20 Dreiecke, mit Laub bemalt), mit = Mitte der Krone fürs Licht
    var IKO = new THREE.IcosahedronGeometry(1, 0).attributes.position.array;
    T.knubbel = function (x, y, z, r, hoch, farbe, mit, birke) {
      F.set(farbe);
      for (var i = 0; i < IKO.length; i += 3) {
        var X = x + IKO[i] * r, Y = y + IKO[i + 1] * r * hoch, Z = z + IKO[i + 2] * r;
        ecke(X, Y, Z, X - mit[0], Y - mit[1], Z - mit[2], (birke ? 0.75 : 0.25) + [0, 0.1, -0.1][i / 3 % 3], 0.25 + [0.11, -0.07, -0.07][i / 3 % 3], 0.66 + 0.18 * IKO[i + 1]); ind.push(ort.length / 3 - 1);
      }
    };
    // Apfel: kleine Kugel aus 20 Dreiecken (die Mitte vom Rindenfeld im Bild ist überall deckend)
    T.apfel = function (x, y, z, r, farbe) {
      F.set(farbe);
      for (var i = 0; i < IKO.length; i += 3) { ecke(x + IKO[i] * r, y + IKO[i + 1] * r, z + IKO[i + 2] * r, IKO[i], IKO[i + 1], IKO[i + 2], 0.56, 0.75, 1 + 0.25 * IKO[i + 1]); ind.push(ort.length / 3 - 1); }
    };
    // Kärtchen mit Zweigen. feld 0 Laub, 1 Birke, 2 Tanne. rx, ox = halbe Seiten als Vektoren (rechts, oben)
    T.karte = function (x, y, z, re, ob, feld, farbe, hell, n) {
      F.set(farbe); var u0 = feld === 1 ? 0.5 : 0, v0 = feld === 2 ? 0.5 : 0, e = [];
      [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]].forEach(function (q) {
        var X = x + re[0] * q[0] + ob[0] * q[1], Y = y + re[1] * q[0] + ob[1] * q[1], Z = z + re[2] * q[0] + ob[2] * q[1];
        e.push(ecke(X, Y, Z, n ? n[0] : 0, n ? n[1] : 1, n ? n[2] : 0, u0 + 0.004 + q[2] * 0.492, v0 + 0.004 + q[3] * 0.492, hell));
      });
      ind.push(e[0], e[1], e[2], e[0], e[2], e[3]);
    };
    // Fichtenzweig: zwei Kärtchen wie ein flaches Dach, die Mittelrippe oben. a = Ansatz am Stamm, e = Spitze, br = halbe Breite, haeng = so weit hängen die Seiten herunter
    T.zweig = function (a, e, br, haeng, farbe, innen, aussen) {
      F.set(farbe); var dx = e[0] - a[0], dz = e[2] - a[2], l = Math.hypot(dx, dz) || 1, qx = -dz / l * br, qz = dx / l * br, nx = dx / l, nz = dz / l, m = [];
      function p(o, s, u, v, hell) { return ecke(o[0] + qx * s, o[1] - Math.abs(s) * haeng, o[2] + qz * s, nx + qx / br * s * 0.7, 0.9, nz + qz / br * s * 0.7, u, v, hell); }
      m = [p(a, -1, 0.02, 0.98, innen), p(a, 0, 0.25, 0.98, innen), p(a, 1, 0.48, 0.98, innen), p(e, -1, 0.02, 0.52, aussen), p(e, 0, 0.25, 0.52, aussen), p(e, 1, 0.48, 0.52, aussen)];
      ind.push(m[0], m[1], m[4], m[0], m[4], m[3], m[1], m[2], m[5], m[1], m[5], m[4]);
    };
    // aufrechtes Dreieck vom Stamm nach außen, unten breit, oben spitz, mit Tannennadeln bemalt (das dunkle Innere einer Fichte)
    T.keil = function (w, br, y0, y1, farbe, hell) {
      F.set(farbe); var c = Math.cos(w), s = Math.sin(w);
      ind.push(ecke(0, y0, 0, c, 0.6, s, 0.25, 0.9, hell), ecke(c * br, y0, s * br, c, 0.6, s, 0.42, 0.9, hell), ecke(0, y1, 0, c, 0.6, s, 0.25, 0.56, hell));
    };
    // Kärtchen rund um eine Kugel der Krone, es schaut schräg nach außen
    T.laub = function (mx, my, mz, r, hoch, n, gross, feld, farben, mit, unten, oben) {
      for (var i = 0; i < n; i++) {
        var h = 1 - (i + 0.5) / n * 1.72, a = i * 2.39996 + zf() * 0.7, c = Math.sqrt(Math.max(0, 1 - h * h)), nx = Math.cos(a) * c, nz = Math.sin(a) * c;
        var x = mx + nx * r, y = my + h * r * hoch, z = mz + nz * r, s = gross * (0.78 + zf() * 0.5), dr = zf() * PI2;
        // zwei Richtungen in der Fläche des Kärtchens, zufällig gedreht und etwas gekippt
        var A = new THREE.Vector3(nx + (zf() - 0.5) * 1.1, h + (zf() - 0.5) * 1.1, nz + (zf() - 0.5) * 1.1).normalize(), R = new THREE.Vector3(0.1, 1, 0.2).cross(A).normalize(), O = new THREE.Vector3().crossVectors(A, R);
        var cr = Math.cos(dr) * s, sr = Math.sin(dr) * s;
        var hell = 0.74 + 0.46 * Math.max(0, Math.min(1, (y - unten) / (oben - unten))) + (zf() - 0.5) * 0.16;
        T.karte(x, y, z, [R.x * cr + O.x * sr, R.y * cr + O.y * sr, R.z * cr + O.z * sr], [O.x * cr - R.x * sr, O.y * cr - R.y * sr, O.z * cr - R.z * sr], feld, farben[Math.floor(zf() * farben.length)], hell,
          [x - mit[0] + nx * r * 0.6, y - mit[1] + 0.35, z - mit[2] + nz * r * 0.6]);
      }
    };
    T.form = function () {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(far, 3));
      g.setIndex(ind); return g;
    };
    return T;
  }

  // Fichte (im Spiel „Tanne“): schlanker Kegel aus Stockwerken von Zweigen. Unten hängen sie, oben stehen sie schräg hinauf.
  // Kein Zweig ist genauso lang wie der nächste, deshalb ist der Umriss ausgefranst wie bei einem echten Baum.
  // unten, spitze = Höhe der ersten Zweige und der Spitze, breit = Länge der untersten Zweige, stock = Stockwerke, je = Zweige im untersten Stockwerk
  var FICHTE = [0x64905a, 0x598251, 0x6f9a5e, 0x52794c];
  function nadelbaum(T, unten, spitze, breit, stock, je, dick) {
    var zf = T.zf, h = spitze - unten, i, k;
    T.ast([0, -0.4, 0], [0, unten + h * 0.45, 0], dick, dick * 0.55, 6, 0x6a5242);
    // dunkles Inneres: ein paar aufrechte dunkle Zweige über Kreuz. So sieht man zwischen den Zweigen Schatten und Nadeln statt Himmel.
    T.ast([0, unten + h * 0.2, 0], [0, spitze - h * 0.04, 0], dick * 0.7, 0.015, 5, 0x3a4a34);
    for (k = 0; k < 6; k++) T.keil(k * 1.047, breit * 0.52, unten + h * 0.02, spitze - h * 0.04, 0x3c5a3c, 0.55);
    for (i = 0; i < stock; i++) {
      var t = i / stock, y = unten + h * (0.05 + t * 0.87), l0 = breit * (Math.pow(1 - t, 0.9) * 0.94 + 0.09), n = Math.max(4, Math.round(je * (1 - t * 0.5))), dreh = i * 2.4;
      for (k = 0; k < n; k++) {
        var w = dreh + (k + zf() * 0.45) / n * PI2, l = l0 * (0.8 + zf() * 0.36), c = Math.cos(w), s = Math.sin(w), ab = l * (0.66 - t * 0.3 + (zf() - 0.5) * 0.24), y1 = y + (zf() - 0.5) * h * 0.04;
        T.zweig([c * l * 0.06, y1 + l * 0.1, s * l * 0.06], [c * l, y1 - ab, s * l], Math.min(l * 0.62, l0 * 3.4 / n + 0.1), l * (0.42 - t * 0.1), FICHTE[Math.floor(zf() * 4)], 0.5 + t * 0.3, 0.98 + t * 0.2 + zf() * 0.14);
      }
    }
    for (k = 0; k < 2; k++) { w = k * 1.57 + 0.4; T.karte(0, spitze - h * 0.045, 0, [Math.cos(w) * breit * 0.07, 0, Math.sin(w) * breit * 0.07], [0, h * 0.075, 0], 2, FICHTE[2], 1.15, [0, 1, 0]); }
  }

  // ---------- Die Sorten ----------
  var SORTE = {
    // Eiche: breite Krone aus sieben Ballen
    laub: function (T, fern, runde) {
      var g = runde ? [0x86b852, 0x93c65a, 0x6f9f48] : [0x6fab49, 0x7db852, 0x5a9340], mit = [0, 3.5, 0], i, w, zf = T.zf;
      T.ast([0, -0.4, 0], [0, 0.5, 0], 0.44, 0.27, 7, 0x6d543d); T.ast([0, 0.5, 0], [0.06, 2.7, 0], 0.27, 0.18, 7, 0x745a42);
      if (!fern) for (i = 0; i < 4; i++) { w = i * 1.6 + zf(); T.ast([0, 1.7 + i * 0.2, 0], [Math.cos(w) * 1.3, 2.9 + i * 0.15, Math.sin(w) * 1.3], 0.1, 0.04, 4, 0x6d543d); }
      var B = [[0, 4.35, 0, 1.3]]; for (i = 0; i < 6; i++) { w = i * PI2 / 6 + zf() * 0.5; B.push([Math.cos(w) * 1.3, 2.95 + (i % 3) * 0.42, Math.sin(w) * 1.3, 1.05 + zf() * 0.25]); }
      B.forEach(function (b) { T.knubbel(b[0], b[1], b[2], b[3] * 0.78, 0.85, g[2], mit); });
      B.forEach(function (b, k) { T.laub(b[0], b[1], b[2], b[3] * 0.98, 0.85, fern ? 9 : 22, fern ? 0.86 : 0.6, 0, g, mit, 1.9, 5.5); });
    },
    // Birke: weißer Stamm mit schwarzen Strichen, schmale helle Krone, unten hängen Zweige
    birke: function (T, fern) {
      var g = [0xa9cf5e, 0xb8db6a, 0x90b954], mit = [0, 4.1, 0], i, w, zf = T.zf;
      T.ast([0, -0.4, 0], [0.05, 1.6, 0], 0.2, 0.15, 7, 0xe9e6dc, true); T.ast([0.05, 1.6, 0], [-0.03, 4.6, 0.04], 0.15, 0.07, 6, 0xf2f0e8, true);
      if (!fern) for (i = 0; i < 9; i++) { w = zf() * PI2; var y = 0.15 + i * 0.29, r = 0.196 - y * 0.024; T.ast([Math.cos(w) * r, y, Math.sin(w) * r], [Math.cos(w + 0.9) * r, y + 0.03, Math.sin(w + 0.9) * r], 0.03, 0.02, 3, 0x2b2a28, true); }
      var B = [[0, 5.45, 0, 0.75], [0.1, 4.5, 0.1, 1.05], [-0.55, 3.6, 0.35, 0.85], [0.6, 3.5, 0.2, 0.85], [0, 3.35, -0.65, 0.85]];
      B.forEach(function (b) { T.knubbel(b[0], b[1], b[2], b[3] * 0.66, 1.05, g[2], mit, true); });
      B.forEach(function (b) { T.laub(b[0], b[1], b[2], b[3], 1.1, fern ? 9 : 22, fern ? 0.68 : 0.48, 1, g, mit, 2.2, 6.2); });
    },
    tanne: function (T, fern) { nadelbaum(T, 0.75, 6.9, 1.95, fern ? 11 : 17, fern ? 7 : 10, 0.2); },
    pappel: function (T, fern) {
      var g = [0x7fb452, 0x8cc05b, 0x699c47], mit = [0, 5, 0], i, zf = T.zf, n = fern ? 5 : 7;
      T.ast([0, -0.4, 0], [0, 2.4, 0], 0.26, 0.15, 7, 0x776049);
      for (i = 0; i < n; i++) {
        var t = i / (n - 1), y = 1.9 + t * 6.2, r = 0.95 * Math.sin(Math.PI * (0.2 + t * 0.7)) + 0.12, x = (zf() - 0.5) * 0.24, z = (zf() - 0.5) * 0.24;
        T.knubbel(x, y, z, r * 0.7, 1.35, g[2], [0, y - 0.6, 0]); T.laub(x, y, z, r, 1.35, fern ? 9 : 17, fern ? 0.66 : 0.5, 0, g, [0, y - 0.6, 0], 1.2, 8.8);
      }
    },
    busch: function (T, fern) {
      var g = [0x6ca948, 0x7bb552, 0x589040], mit = [0, 0.2, 0];
      [[0, 0.62, 0, 0.62], [0.52, 0.42, 0.14, 0.45], [-0.42, 0.45, 0.3, 0.47], [-0.1, 0.4, -0.48, 0.45]].forEach(function (b) { T.knubbel(b[0], b[1], b[2], b[3] * 0.74, 0.9, g[2], mit); T.laub(b[0], b[1], b[2], b[3], 0.95, fern ? 6 : 14, fern ? 0.42 : 0.3, 0, g, mit, -0.1, 1.2); });
    },
    // Die vier Waldbäume für den großen Wald (LAND.baeume): sehr billig (etwa 70 Dreiecke), weil dort über tausend stehen.
    // Wenige große Kärtchen um einen dunklen Kern; aus der Ferne sieht das aus wie eine dichte Krone.
    waldLaub: function (T) {
      var g = [0x5fa044, 0x6fb04c, 0x4d8a3a], mit = [0, 3.2, 0];
      T.ast([0, -0.3, 0], [0.05, 2.6, 0], 0.3, 0.18, 5, 0x6b4f38);
      T.knubbel(0, 3.8, 0, 1.45, 0.95, g[2], mit); T.laub(0, 3.9, 0, 1.6, 0.95, 17, 1.12, 0, g, mit, 2.0, 5.8);
    },
    waldTanne: function (T) { nadelbaum(T, 0.8, 6.8, 1.85, 8, 6, 0.2); },
    waldHochLaub: function (T) {
      var g = [0x55963e, 0x64a546, 0x457f36], mit = [0, 10.8, 0];
      T.ast([0, -0.4, 0], [0.12, 5, 0.05], 0.46, 0.34, 6, 0x6b5039); T.ast([0.12, 5, 0.05], [0, 10.6, 0], 0.34, 0.2, 5, 0x745a42);
      T.knubbel(0.2, 11.9, 0, 2.5, 0.95, g[2], mit); T.laub(0, 12.0, 0, 2.95, 0.98, 21, 1.95, 0, g, mit, 8.8, 15.4);
    },
    waldHochTanne: function (T) { nadelbaum(T, 3.6, 16.6, 2.9, 11, 6, 0.34); },
    // Apfelbaum: niedriger, knorriger Stamm, runde Krone, rote Äpfel außen im Laub
    apfel: function (T, fern, ohne) {
      if (ohne) APFEL_ORTE.length = 0;          // wo Äpfel hängen (für js/garten.js); ohne = Baum ohne Äpfel, die hängt dann das Pflück-Spiel auf
      var g = [0x74b04a, 0x84bd56, 0x5f9a42], mit = [0, 2.5, 0], i, w, zf = T.zf;
      T.ast([0, -0.3, 0], [0.08, 0.7, 0.03], 0.32, 0.2, 7, 0x7a5f45); T.ast([0.08, 0.7, 0.03], [-0.02, 1.7, 0], 0.2, 0.15, 7, 0x826649);
      for (i = 0; i < 4; i++) { w = i * 1.6 + zf(); T.ast([0, 1.2 + i * 0.1, 0], [Math.cos(w) * 1.05, 2.1 + i * 0.1, Math.sin(w) * 1.05], 0.09, 0.04, 4, 0x7a5f45); }
      var B = [[0, 3.05, 0, 1.05]]; for (i = 0; i < 5; i++) { w = i * PI2 / 5 + zf() * 0.4; B.push([Math.cos(w) * 1.05, 2.2 + (i % 2) * 0.35, Math.sin(w) * 1.05, 0.88 + zf() * 0.2]); }
      B.forEach(function (b) { T.knubbel(b[0], b[1], b[2], b[3] * 0.78, 0.85, g[2], mit); });
      B.forEach(function (b, k) {
        T.laub(b[0], b[1], b[2], b[3] * 0.98, 0.85, 22, 0.52, 0, g, mit, 1.3, 4.1);
        for (i = 0; i < 6; i++) { w = Math.atan2(b[2], b[0]) + (k ? (zf() - 0.5) * 2.4 : i * 1.05); var h = zf() * 1.2 - 0.55, c = Math.sqrt(1 - h * h) * b[3] * 1.12; var ap = [b[0] + Math.cos(w) * c, b[1] + h * b[3] * 0.95, b[2] + Math.sin(w) * c]; if (ohne) APFEL_ORTE.push(ap); else T.apfel(ap[0], ap[1], ap[2], 0.12, i % 3 ? 0xd8362a : 0xe8703a); }
      });
    },
    // Strauch: klein und billig (56 Dreiecke), für Hecken und Gebüsch in großer Zahl (NATUR.bewuchs)
    strauch: function (T) {
      var g = [0x6ca948, 0x7bb552, 0x589040], mit = [0, 0.1, 0];
      T.knubbel(0, 0.4, 0, 0.6, 0.72, g[2], mit); T.laub(0, 0.42, 0, 0.66, 0.82, 18, 0.46, 0, g, mit, -0.1, 1.05);
    }
  };
  function form(name, fern) {
    var k = name + (fern ? '_f' : '');
    if (!formen[k]) { var T = Bau({ laub: 5, linde: 17, birke: 29, tanne: 41, pappel: 53, busch: 67, strauch: 71, apfel: 83, apfelOhne: 83, waldLaub: 97, waldTanne: 101, waldHochLaub: 107, waldHochTanne: 109 }[name]); SORTE[name === 'linde' ? 'laub' : name === 'apfelOhne' ? 'apfel' : name](T, fern, name === 'linde' || name === 'apfelOhne'); formen[k] = T.form(); }
    return formen[k];
  }

  var STAMM = { laub: 0.265, linde: 0.265, birke: 0.17, pappel: 0.2, tanne: 0.18, apfel: 0.18, apfelOhne: 0.18 };
  function wald(liste, opt) {
    opt = opt || {};
    var g = new THREE.Group(), fern = opt.fern === undefined ? liste.length > 260 : opt.fern, haufen = {}, d = new THREE.Object3D(), F = new THREE.Color(), n = opt.stuecke || 1;
    liste.forEach(function (b, i) {
      var a = b[4] || 0, sorte = a === 1 ? 'tanne' : a === 2 ? 'birke' : a === 3 ? 'pappel' : a === 4 ? 'busch' : a === 5 ? 'strauch' : a === 6 ? 'apfel' : a === 7 ? 'laub' : a === 8 ? 'apfelOhne' : i % 4 === 3 ? 'birke' : i % 4 === 1 ? 'linde' : 'laub';
      if (opt.stamm && a !== 4 && a !== 5) opt.stamm(b, (STAMM[sorte] + Math.max(0, b[3] - 1.3) * 0.012) * b[3], sorte === 'tanne' ? 2 * b[3] : 0);      // wie dick ist der Stamm in Kopfhöhe, wie weit reichen unten die Zweige (js/anbinden.js)
      var st = n > 1 ? Math.floor((Math.atan2(b[2] - (opt.mz || 0), b[0] - (opt.mx || 0)) / PI2 + 1) * n) % n : 0;
      (haufen[sorte + '/' + st] = haufen[sorte + '/' + st] || []).push([b, i]);
    });
    Object.keys(haufen).forEach(function (k) {
      var h = haufen[k], im = new THREE.InstancedMesh(form(k.split('/')[0], fern), material(), h.length);
      h.forEach(function (e, nr) {
        var b = e[0], i = e[1], s = b[3];
        d.position.set(b[0], b[1], b[2]); d.rotation.set(0, b[5] !== undefined ? b[5] : i * 1.7, 0); d.scale.set(s * (0.94 + (i * 7 % 5) * 0.03), s * (0.93 + (i * 3 % 7) * 0.025), s * (0.94 + (i * 11 % 5) * 0.03)); d.updateMatrix(); im.setMatrixAt(nr, d.matrix);
        im.setColorAt(nr, F.setRGB(0.9 + (i * 13 % 7) * 0.035, 0.92 + (i * 5 % 6) * 0.03, 0.86 + (i * 3 % 5) * 0.04));       // kein Baum ist genauso grün wie der andere
      });
      im.castShadow = opt.schatten !== false && liste.length <= 450; im.receiveShadow = false;
      im.computeBoundingSphere(); im.frustumCulled = true;
      g.add(im);
    });
    return g;
  }

  // ---------- Felsen mit Moos: Haufen aus zwei, drei kantigen Brocken ----------
  // liste wie bei den Bäumen: [x, y, z, groesse, frei, dreh]; alle zusammen sind zwei Zeichenaufrufe
  function felsen(liste) {
    var g = new THREE.Group(), d = new THREE.Object3D(), F = new THREE.Color();
    [0, 1].forEach(function (art) {
      var l = liste.filter(function (b, i) { return i % 2 === art; }); if (!l.length) return;
      var K = FORMEN.Kleber(), grau = art ? 0x9a978e : 0x8b8a86, moos = 0x7a9a4a;
      (art ? [[0.95, 0, 0.45, 0, 0.72, 3], [0.6, 1.05, 0.2, 0.35, 0.8, 8], [0.36, -0.85, 0.12, 0.62, 0.8, 5]] : [[0.8, 0, 0.62, 0, 1.12, 6], [0.7, -0.72, 0.3, 0.3, 0.75, 2], [0.4, 0.75, 0.14, 0.5, 0.8, 9]]).forEach(function (q, i) {
        K.farbe(grau, 0.92 + i * 0.1).knubbel(q[0], q[1], q[2], q[3], 0.34, i ? 0 : 1, q[4], q[5]);
        if (i < 2) K.farbe(moos).knubbel(q[0] * 0.78, q[1] - q[0] * 0.08, q[2] + q[0] * q[4] * 0.42, q[3], 0.3, i ? 0 : 1, 0.62, q[5] + 2);
      });
      var im = new THREE.InstancedMesh(K.form(), FORMEN.material(), l.length);
      l.forEach(function (b, i) { d.position.set(b[0], b[1], b[2]); d.rotation.set(0, b[5] || i, 0); d.scale.setScalar(b[3]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, F.setScalar(0.92 + (i * 7 % 5) * 0.04)); });
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im);
    });
    return g;
  }

  return { apfelOrte: APFEL_ORTE, felsen: felsen, wald: wald, form: form, material: material, zweige: zweige };
})();
