// ============================================================
//  REITPLATZ  -  Himmel, Licht, Wiese, Sand, Zaun und Bäume rund um das Springstadion
//  Die Tribünen stehen in js/stadion.js, die Hindernisse in js/hindernisse.js.
// ============================================================

// ---------- Licht: warme Nachmittagssonne, blauer Himmel, dazu ein schwaches Gegenlicht ----------
function baueLicht(szene) {
  szene.background = new THREE.Color(0xa9c6b4);
  szene.fog = new THREE.Fog(0xa9c6b4, 100, 420)      /* so blass-grün wie die vordersten Hügel im Himmelsbild: Wiese und Himmel gehen ineinander über */;
  // Von oben kommt das Blau des Himmels, von unten strahlt der helle Sand zurück
  szene.add(new THREE.HemisphereLight(0xe3efff, 0xc7ab7c, 1.55));
  var sonne = new THREE.DirectionalLight(0xffe8c2, 2.75);
  sonne.position.set(42, 52, 30);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  sonne.shadow.camera.left = -56; sonne.shadow.camera.right = 56;
  sonne.shadow.camera.top = 42; sonne.shadow.camera.bottom = -42;
  sonne.shadow.camera.far = 170;
  sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.04;
  szene.add(sonne);
  // Gegenlicht ohne Schatten: So sind die Seiten, die von der Sonne weg zeigen, nicht einfach nur grau
  var gegen = new THREE.DirectionalLight(0xc4d8ff, 0.55);
  gegen.position.set(-40, 22, -34);
  szene.add(gegen);
  return sonne;
}

// ---------- Himmel: eine Kuppel mit gemaltem Bild (Wolken, Berge im Dunst). Kostet nur einen Zeichenaufruf ----------
function baueHimmel(szene) {
  var B = 2048, H = 1024, c = document.createElement('canvas'), g, zf = FORMEN.zufall(23), i, k;
  c.width = B; c.height = H; g = c.getContext('2d');
  // Das Bild ist unten gedehnt: Am Horizont, wo man hinschaut, sind mehr Bildpunkte als ganz oben
  function zeile(grad) { return H - 40 - Math.sqrt(Math.max(0, grad) / 90) * (H - 40); }
  var v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, '#2f7fcb'); v.addColorStop(0.45, '#5ba4df'); v.addColorStop(0.72, '#93c6ea'); v.addColorStop(0.9, '#cfe3ee'); v.addColorStop(1, '#dbe8ea');
  g.fillStyle = v; g.fillRect(0, 0, B, H);
  function fleck(x, y, rx, ry, farbe, deckt) {      // weicher Tupfen; am Bildrand geht er auf der anderen Seite weiter
    [-B, 0, B].forEach(function (d) {
      if (x + d + rx < 0 || x + d - rx > B) return;
      g.save(); g.translate(x + d, y); g.scale(rx, ry);
      var r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      r.addColorStop(0, 'rgba(' + farbe + ',' + deckt + ')'); r.addColorStop(0.55, 'rgba(' + farbe + ',' + deckt * 0.72 + ')'); r.addColorStop(1, 'rgba(' + farbe + ',0)');
      g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
    });
  }
  // Haufenwolken: unten flach und bläulich, oben rund und weiß
  for (i = 0; i < 13; i++) {
    var wx = (i + zf() * 0.8) / 13 * B, grad = 7 + zf() * zf() * 34, breit = 70 + zf() * 130, wy = zeile(grad), hoch = breit * (0.32 + zf() * 0.14);
    for (k = 0; k < 9; k++) fleck(wx + (zf() - 0.5) * breit * 1.5, wy + hoch * 0.12, breit * (0.3 + zf() * 0.25), hoch * 0.34, '176,197,218', 0.5);
    for (k = 0; k < 26; k++) { var t = zf() * 2 - 1, u = zf(); fleck(wx + t * breit * 0.85, wy - u * hoch * (1 - t * t) * 0.95, breit * (0.13 + zf() * 0.15), hoch * (0.22 + zf() * 0.18), '255,255,255', 0.55); }
  }
  for (i = 0; i < 16; i++) fleck(zf() * B, zeile(38 + zf() * 30), 160 + zf() * 200, 7 + zf() * 9, '255,255,255', 0.22);      // Schleierwolken
  // drei Ketten Berge und Hügel, hinten blass, vorn grün
  [['#b4c9da', 5.4, 2.6, 3], ['#94b3bd', 3.4, 1.7, 5], ['#7da283', 1.9, 0.9, 8]].forEach(function (b, n) {
    g.fillStyle = b[0]; g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= B; x += 4) { var w = x / B * Math.PI * 2; g.lineTo(x, zeile(b[1] + b[2] * (Math.sin(w * b[3] + n) * 0.5 + Math.sin(w * (b[3] * 2 + 1) + n * 2) * 0.3 + Math.sin(w * (b[3] * 5 + 2)) * 0.12 + Math.abs(Math.sin(w * 23 + n)) * 0.08))); }
    g.lineTo(B, H); g.fill();
  });
  v = g.createLinearGradient(0, zeile(2.6), 0, zeile(0.25)); v.addColorStop(0, 'rgba(169,198,180,0)'); v.addColorStop(1, 'rgba(169,198,180,1)');      // unten im Dunst
  g.fillStyle = v; g.fillRect(0, zeile(2.6), B, H);
  var bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.wrapS = THREE.RepeatWrapping; bild.repeat.x = 2;
  // die Kuppel dazu: Reihen nach dem Höhenwinkel, passend zum gedehnten Bild
  var ort = [], uv = [], ind = [], S = 48, R = 14, W = 560;
  for (k = 0; k <= R; k++) for (i = 0; i <= S; i++) {
    var e = k === 0 ? -75 : 90 * Math.pow((k - 1) / (R - 1), 2), er = e * Math.PI / 180, a = i / S * Math.PI * 2;
    ort.push(Math.cos(a) * Math.cos(er) * W, Math.sin(er) * W, Math.sin(a) * Math.cos(er) * W);
    uv.push(i / S, k === 0 ? 0.01 : 1 - zeile(e) / H);
    if (k < R && i < S) { var q = k * (S + 1) + i; ind.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); }
  }
  var form = new THREE.BufferGeometry(); form.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); form.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); form.setIndex(ind);
  var kuppel = new THREE.Mesh(form, new THREE.MeshBasicMaterial({ map: bild, side: THREE.DoubleSide, fog: false, depthWrite: false }));
  kuppel.renderOrder = -30; kuppel.frustumCulled = false; szene.add(kuppel);
  // Die Kuppel wandert mit der Kamera mit: So kommt man dem Himmel nie näher, auch nicht am Rand der Rennbahn
  kuppel.onBeforeRender = function (r, s2, kamera) { kuppel.matrixWorld.makeTranslation(kamera.matrixWorld.elements[12], 0, kamera.matrixWorld.elements[14]); };
  // Welten mit Wetter (js/wetter.js ruft das jedes Bild): Das Bild wird so dunkel oder grau wie der Himmel draußen, der Dunst ist blass-grün wie die Hügel
  var TAG = new THREE.Color(0x9fd4f5), ton = new THREE.Color();
  szene.userData.himmelbild = function () {
    var b = szene.background; ton.setRGB(Math.min(1.05, b.r / TAG.r), Math.min(1.05, b.g / TAG.g), Math.min(1.05, b.b / TAG.b));
    kuppel.material.color.copy(ton); szene.fog.color.set(0xa9c6b4).multiply(ton);
  };
  return kuppel;
}

// ---------- Weicher Trampelpfad im Sand: Hier sind heute schon viele Pferde gelaufen ----------
// weg = { laenge, posBei(s, ziel), richtungBei(s, ziel) }, rundum = der Weg ist ein Kreis und blendet am Ende nicht aus
function baueSpur(weg, rundum) {
  var ort = [], far = [], ind = [], p = new THREE.Vector3(), d = new THREE.Vector3(), n = 0, quer = [-1.35, -0.6, 0.6, 1.35], F = new THREE.Color(0x8d6b41);
  var schritt = rundum ? weg.laenge / Math.round(weg.laenge / 0.8) : 0.8;
  for (var s = 0; s <= weg.laenge + 0.001; s += schritt, n++) {
    weg.posBei(s, p); weg.richtungBei(s, d);
    var ende = rundum ? 1 : Math.min(1, s / 5, (weg.laenge - s) / 5), wackel = Math.sin(s * 0.7) * 0.16 + Math.sin(s * 0.23) * 0.2;
    for (var k = 0; k < 4; k++) {
      var q = quer[k] * (1 + Math.sin(s * 1.3 + k) * 0.12) + wackel;
      ort.push(p.x + d.z * q, 0.012, p.z - d.x * q); far.push(F.r, F.g, F.b, k === 0 || k === 3 ? 0 : 0.27 * ende);
      if (n && k < 3) { var a = (n - 1) * 4 + k; ind.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
    }
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(far, 4)); g.setIndex(ind); g.computeVertexNormals();
  var m = new THREE.Mesh(g, NATUR.koernig(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 1.6));
  m.receiveShadow = true; m.renderOrder = -5;
  return m;
}

// ---------- Sandboden: ein gemaltes Bild mit den feinen Rillen der Egge, die den Platz vor dem Turnier glatt gezogen hat ----------
// b, t = Breite und Tiefe in Metern; opt.kreis = runder Platz mit Durchmesser b; opt.rand = so breit ist der dunkle, feuchte Streifen am Zaun
var SAND_BILD = null;
function baueSand(b, t, opt) {
  opt = opt || {};
  var zf = FORMEN.zufall(7), i, x;
  if (!SAND_BILD) {
    var c = document.createElement('canvas'); c.width = c.height = 512;
    var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 52; i++) {
      var y0 = (i + 0.5) * 512 / 52;
      g.strokeStyle = i % 2 ? 'rgba(120,88,48,' + (0.03 + zf() * 0.06) + ')' : 'rgba(255,250,235,0.4)'; g.lineWidth = 3 + zf() * 4; g.beginPath();
      for (x = 0; x <= 512; x += 16) g.lineTo(x, y0 + Math.sin(x / 512 * Math.PI * 2 + i * 0.3) * 1.8 + Math.sin(x / 512 * Math.PI * 6 + i) * 0.9);
      g.stroke();
    }
    SAND_BILD = c;
  }
  var rillen = new THREE.CanvasTexture(SAND_BILD); rillen.colorSpace = THREE.SRGBColorSpace; rillen.wrapS = rillen.wrapT = THREE.RepeatWrapping; rillen.repeat.set(b / 7, t / 7); rillen.anisotropy = 8;
  var form = opt.kreis ? new THREE.RingGeometry(0.01, b / 2, 64, 10) : new THREE.PlaneGeometry(b, t, Math.round(b / 1.6), Math.round(t / 1.3));
  var so = form.attributes.position, sf = [], F = new THREE.Color(), dunkel = new THREE.Color(0xb48a54), breit = opt.rand || 3.2;
  for (i = 0; i < so.count; i++) {      // am Zaun ist der Sand feuchter und dunkler
    var rand = opt.kreis ? b / 2 - Math.hypot(so.getX(i), so.getY(i)) : Math.min(b / 2 - Math.abs(so.getX(i)), t / 2 - Math.abs(so.getY(i)));
    F.set(0xe6c68e).lerp(dunkel, Math.max(0, 1 - rand / breit) * 0.6 + zf() * 0.06); sf.push(F.r, F.g, F.b);
  }
  form.setAttribute('color', new THREE.Float32BufferAttribute(sf, 3));
  var sand = new THREE.Mesh(form, NATUR.koernig(new THREE.MeshLambertMaterial({ vertexColors: true, map: rillen }), 0.7));
  sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true;
  return sand;
}
// Wiese als große runde Scheibe, körnig, mit helleren und dunkleren Flecken (siehe js/natur.js)
function baueWiese(halbmesser, farbe) {
  var wiese = new THREE.Mesh(new THREE.CircleGeometry(halbmesser || 520, 40), NATUR.koernig(new THREE.MeshLambertMaterial({ color: farbe || 0x74a84a })));
  wiese.rotation.x = -Math.PI / 2; wiese.position.y = -0.03; wiese.receiveShadow = true;
  return wiese;
}
// Weißer Bretterzaun entlang einer Punktliste [[x, z], …], alles in einen Kleber K. hoehen = [[Höhe, Brettbreite], …]
function klebeZaun(K, punkte, abstand, hoehen, farbe) {
  farbe = farbe || 0xfbfaf5; hoehen = hoehen || [[0.32, 0.1], [0.72, 0.1], [1.14, 0.13]];
  var h = hoehen[hoehen.length - 1][0] + 0.14;
  for (var i = 0; i < punkte.length; i++) {
    var p = punkte[i], q = punkte[i + 1], l = q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0, n = Math.max(1, Math.round(l / (abstand || 3)));
    var w = q ? Math.atan2(q[0] - p[0], q[1] - p[1]) : w;
    for (var k = 0; k < (q ? n : 1); k++) {
      var x = p[0] + (q ? (q[0] - p[0]) * k / n : 0), z = p[1] + (q ? (q[1] - p[1]) * k / n : 0);
      K.an({ x: x, z: z, dy: w }, function () {
        K.farbe(farbe).kasten(0.14, h, 0.14, 0, h / 2, 0, 0.02).farbe(farbe, 0.94).kasten(0.19, 0.05, 0.19, 0, h + 0.02, 0, 0.02).farbe(farbe).dreh([[0.085, h + 0.04], [0, h + 0.12]], 4, 0, 0, 0, true);
        if (q) hoehen.forEach(function (e) { K.farbe(farbe).kasten(0.05, e[1], l / n, 0, e[0], l / n / 2); });
      });
    }
  }
}

// Weißes Zelt mit spitzem Dach und gestreifter Borte, Grundfläche b × t, Traufe in Höhe h
function klebeZelt(K, x, z, dreh, b, t, h, farbe) {
  K.an({ x: x, z: z, dy: dreh }, function () {
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { K.farbe(0xf7f5ef).stab([e[0] * b / 2, 0, e[1] * t / 2], [e[0] * b / 2, h, e[1] * t / 2], 0.05, 7).farbe(0x8d877b).kasten(0.3, 0.12, 0.3, e[0] * b / 2, 0.06, e[1] * t / 2); });
    // Dach: vier geschwungene Seiten, in Streifen gemalt
    var R = [[1.06, h], [0.62, h + 0.5], [0.3, h + 1.05], [0.05, h + 1.75]], seg = 6;
    for (var s = 0; s < 4; s++) K.an({ dy: s * Math.PI / 2 }, function () {
      var hb = (s % 2 ? t : b) / 2, ht = (s % 2 ? b : t) / 2;
      for (var i = 0; i < 3; i++) for (var k = 0; k < seg; k++) {
        var u0 = k / seg * 2 - 1, u1 = (k + 1) / seg * 2 - 1, r = R[i], q = R[i + 1];
        K.farbe(k % 2 ? farbe : 0xfbf7ec).flaeche([[u0 * hb * r[0], r[1], ht * r[0]], [u1 * hb * r[0], r[1], ht * r[0]], [u1 * hb * q[0], q[1], ht * q[0]], [u0 * hb * q[0], q[1], ht * q[0]]], [0.86, 0.86, 1, 1]);
      }
      for (k = 0; k < seg * 2; k++) { u0 = k / seg - 1; u1 = (k + 1) / seg - 1; K.farbe(k % 2 ? farbe : 0xfbf7ec).flaeche([[(u0 + u1) / 2 * hb * 1.06, h - 0.36, ht * 1.06], [u1 * hb * 1.06, h, ht * 1.06], [u0 * hb * 1.06, h, ht * 1.06]]).flaeche([[u0 * hb * 1.06, h, ht * 1.06 - 0.01], [u1 * hb * 1.06, h, ht * 1.06 - 0.01], [(u0 + u1) / 2 * hb * 1.06, h - 0.36, ht * 1.06 - 0.01]]); }
      // Innenseite des Dachs, damit man von unten nicht hindurchschaut
      K.farbe(0xe9e2d2).flaeche([[hb * 1.05, h - 0.01, ht * 1.05], [-hb * 1.05, h - 0.01, ht * 1.05], [0, h + 1.6, 0]], [0.75, 0.75, 0.6]);
    });
    K.farbe(0xe2b23c).kugel(0.09, 0, h + 1.82, 0, 1, 1, 1, 8, 6);
  });
}
// Schnur mit bunten Wimpeln von a nach b ([x, y, z]), hängt in der Mitte durch
function klebeWimpel(K, a, b, durch, farben) {
  var l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(4, Math.round(l / 0.42)), vor = null;
  for (var i = 0; i <= n; i++) {
    var t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * durch, a[2] + (b[2] - a[2]) * t];
    if (vor) {
      var m = [(p[0] + vor[0]) / 2, (p[1] + vor[1]) / 2 - 0.3, (p[2] + vor[2]) / 2];
      K.farbe(0xe8e2d2).stab(vor, p, 0.008, 3).farbe(farben[i % farben.length]).flaeche([vor, m, p]).flaeche([p, m, vor]);
    }
    vor = p;
  }
}

function baueReitplatz(szene) {
  var B = PLATZ.breite, T = PLATZ.tiefe, zf = FORMEN.zufall(7), i, x, z;
  baueLicht(szene);
  baueHimmel(szene);

  szene.add(baueWiese());
  szene.add(baueSand(B + 1, T + 1));

  // Zaun: weiße Pfosten mit Kappe und drei Latten, alles eine Form
  var K = FORMEN.Kleber();
  klebeZaun(K, [[-B / 2, -T / 2], [B / 2, -T / 2], [B / 2, T / 2], [-B / 2, T / 2], [-B / 2, -T / 2]], 4);
  szene.add(K.netz());

  // Bäume rundherum, in acht Stücken: Was hinter der Kamera liegt, wird nicht gemalt
  var liste = [], W = NATUR.bewuchs(41);
  for (i = 0; i < 74; i++) {
    var w = (i + zf() * 0.7) / 74 * Math.PI * 2, r = 1 + zf() * zf() * 1.1, px = Math.cos(w) * (B / 2 + 26) * r, pz = Math.sin(w) * (T / 2 + 27) * r, gr = 1.2 + zf() * 0.75;
    liste.push([px, 0, pz, gr, zf() < 0.2 ? 3 : 0]); W.fleck(px, pz, 2.6 * gr, 0x4a6b33, 0.5);
  }
  for (i = 0; i < 90; i++) { w = zf() * Math.PI * 2; r = 1 + zf() * 0.7; liste.push([Math.cos(w) * (B / 2 + 24) * r, 0, Math.sin(w) * (T / 2 + 25) * r, 0.9 + zf() * 0.9, 4]); }
  // hohes Gras und Blumen außen am Zaun
  for (i = 0; i < 520; i++) {
    var lang = zf() < B / (B + T), s2 = zf() < 0.5 ? -1 : 1, ab = 0.35 + zf() * 0.7;
    x = lang ? (zf() - 0.5) * B : s2 * (B / 2 + ab); z = lang ? s2 * (T / 2 + ab) : (zf() - 0.5) * T;
    if (i % 3) W.halme(x, z, 0.75 + zf() * 0.4); else W.blume(x, z, [0xffffff, 0xffd23a, 0xf28ab8, 0x7fb2ef][Math.floor(zf() * 4)], 1.1);
  }
  W.fertig(szene);
  szene.add(BAEUME.wald(liste, { stuecke: 8 }));

  // Ohne Stadion (Einstellung im Menü) steht nur der Richterturm am Platz
  var haus = new THREE.Group(), H = FORMEN.Kleber();
  klebeRichterturm(H); haus.add(H.netz()); haus.position.set(0, 0, -T / 2 - 5);
  szene.add(haus);

  var stadion = baueStadion();
  szene.add(stadion.gruppe);
  return { stadion: stadion, haus: haus };
}

// ---------- Dächer und Mauern aus einzelnen Stücken ----------
// Ein schräges Feld aus Schindeln: b breit (x), l lang (z, nach vorn hinunter). Die oberen Reihen liegen auf den unteren.
function klebeSchindeln(K, b, l, farbe, reihen, saat) {
  var zf = FORMEN.zufall(saat || 5), n = Math.max(2, Math.round(b / 0.42)), t = l / reihen;
  K.farbe(0x6a4a2f).kasten(b, 0.05, l, 0, -0.045, 0, 0);
  for (var i = 0; i < reihen; i++) for (var k = 0, x = -b / 2; k < n; k++) {
    var w = b / n, z = -l / 2 + (i + 0.5) * t;
    K.farbe(farbe, 0.84 + zf() * 0.3).an({ x: x + w / 2, y: 0.02, z: z, dx: 0.07 }, function () { K.kasten(w - 0.015, 0.045, t * 1.18 + (zf() - 0.5) * 0.04, 0, 0, 0, 0); });
    x += w;
  }
}
// Satteldach: First längs in x-Richtung, b lang, t tief, h hoch. y = 0 ist die Traufe.
function klebeSatteldach(K, b, t, h, farbe, reihen) {
  var l = Math.hypot(t / 2, h) + 0.12, w = Math.atan2(h, t / 2);
  [0, Math.PI].forEach(function (dy, i) { K.an({ dy: dy }, function () { K.an({ y: h / 2, z: t / 4, dx: w }, function () { klebeSchindeln(K, b, l, farbe, reihen || 5, 7 + i); }); }); });
  K.farbe(farbe, 0.8).stab([-b / 2 - 0.02, h + 0.05, 0], [b / 2 + 0.02, h + 0.05, 0], 0.075, 6);
}
// Mauer aus Ziegeln oder Feldsteinen: Quader b × h × t, Mitte unten bei (x, 0, z)
function klebeZiegel(K, b, h, t, x, y, z, farbe, saat) {
  var zf = FORMEN.zufall(saat || 3), R = Math.max(1, Math.round(h / 0.16)), i, k, s;
  K.farbe(0xb0a596).kasten(b, h, t, x, y + h / 2, z, 0);
  for (i = 0; i < R; i++) [[b, 0, t / 2], [t, 1, b / 2], [b, 2, t / 2], [t, 3, b / 2]].forEach(function (q) {
    var n = Math.max(1, Math.round(q[0] / 0.32)), w = q[0] / n, y0 = y + (i + 0.08) * h / R, y1 = y + (i + 0.92) * h / R;
    K.an({ x: x, z: z, dy: q[1] * Math.PI / 2 }, function () {
      for (k = i % 2 ? -0.5 : 0; k < n; k++) {
        var x0 = Math.max(0, k) * w + 0.012 - q[0] / 2, x1 = Math.min(n, k + 1) * w - 0.012 - q[0] / 2, v = q[2] + 0.012;
        K.farbe(farbe, 0.82 + zf() * 0.34).flaeche([[x0, y0, v], [x1, y0, v], [x1, y1, v], [x0, y1, v]]);
      }
    });
  });
}
