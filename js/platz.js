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
    var e = k === 0 ? -3 : 90 * Math.pow((k - 1) / (R - 1), 2), er = e * Math.PI / 180, a = i / S * Math.PI * 2;
    ort.push(Math.cos(a) * Math.cos(er) * W, Math.sin(er) * W, Math.sin(a) * Math.cos(er) * W);
    uv.push(i / S, k === 0 ? 0.01 : 1 - zeile(e) / H);
    if (k < R && i < S) { var q = k * (S + 1) + i; ind.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); }
  }
  var form = new THREE.BufferGeometry(); form.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); form.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); form.setIndex(ind);
  var kuppel = new THREE.Mesh(form, new THREE.MeshBasicMaterial({ map: bild, side: THREE.DoubleSide, fog: false, depthWrite: false }));
  kuppel.renderOrder = -30; kuppel.frustumCulled = false; szene.add(kuppel);
}

// ---------- Ein Baum: Stamm mit Ästen und ein Laubdach aus vielen Knubbeln ----------
function klebeBaum(K, x, z, gr, art, zf) {
  var i, n, w, laub = art === 'pappel' ? [0x4a7d36, 0x57893c] : [0x3f7d35, 0x4f8f3b, 0x5f9a42, 0x47813f], f = laub[Math.floor(zf() * laub.length)];
  K.an({ x: x, z: z, s: gr, dy: zf() * 6.28 }, function () {
    K.farbe(0x6f543c);
    if (art === 'pappel') {
      K.dreh([[0.24, 0], [0.16, 1.2], [0.12, 2.2]], 7);
      for (i = 0; i < 7; i++) K.farbe(f, 0.88 + zf() * 0.24).knubbel(1.0 - Math.abs(i - 2) * 0.13, (zf() - 0.5) * 0.3, 1.9 + i * 1.02, (zf() - 0.5) * 0.3, 0.32, 1, 1.25, i * 3 + x);
      blaetter(K, 110, 0.24, f, zf, function (a, h) { var t = (h + 0.75) / 1.75, r = 1.12 * Math.sin(Math.PI * (0.14 + t * 0.82)) + 0.05; return [Math.cos(a) * r, 1.2 + t * 7.6, Math.sin(a) * r]; });
      return;
    }
    K.dreh([[0.46, 0], [0.29, 0.35], [0.23, 1.4], [0.2, 2.5]], 8);
    for (i = 0; i < 3; i++) { w = i * 2.1 + zf(); K.stab([0, 1.7 + i * 0.2, 0], [Math.cos(w) * 1.1, 3.0, Math.sin(w) * 1.1], 0.11, 5, 0.06); }
    n = 8;
    for (i = 0; i < n; i++) { w = i * 2.4 + zf() * 0.6; var ab = i < 5 ? 1.25 : 0.5; K.farbe(f, 0.86 + zf() * 0.28).knubbel(1.05 + zf() * 0.45, Math.cos(w) * ab, i < 5 ? 3.1 + zf() * 0.5 : 4.3 + zf() * 0.6, Math.sin(w) * ab, 0.34, 1, 0.86, i * 5 + z); }
    // einzelne Blätter und Zweige, die aus dem Laubdach herausschauen: Erst damit sieht der Rand nach Laub aus und nicht nach Stein
    blaetter(K, 150, 0.3, f, zf, function (a, h) { var c = Math.sqrt(1 - h * h); return [Math.cos(a) * c * 2.35, 3.75 + h * 1.65, Math.sin(a) * c * 2.35]; });
  });
}
function blaetter(K, n, gross, farbe, zf, ort) {
  for (var i = 0; i < n; i++) {
    var a = zf() * 6.283, h = zf() * 1.75 - 0.75, p = ort(a, h), g = gross * (0.6 + zf() * 0.8), d = zf() * 6.283, hell = 0.78 + 0.3 * (h * 0.5 + 0.5) + zf() * 0.22;
    // dreieckiges Büschel, liegt schräg auf dem Laub und schaut nach außen
    K.farbe(farbe, hell).an({ x: p[0], y: p[1], z: p[2], dy: Math.PI / 2 - a, dx: -h * 0.9 }, function () { var q = []; for (var k = 0; k < 3; k++) q.push([Math.cos(d + k * 2.094) * g, Math.sin(d + k * 2.094) * g, (k - 1) * g * 0.35]); K.flaeche(q); });
  }
}

// ---------- Weicher Trampelpfad im Sand: Hier sind heute schon viele Pferde gelaufen ----------
function baueSpur(weg) {
  var ort = [], far = [], ind = [], p = new THREE.Vector3(), d = new THREE.Vector3(), n = 0, quer = [-1.35, -0.6, 0.6, 1.35], F = new THREE.Color(0x8d6b41);
  for (var s = 0; s <= weg.laenge; s += 0.8, n++) {
    weg.posBei(s, p); weg.richtungBei(s, d);
    var ende = Math.min(1, s / 5, (weg.laenge - s) / 5), wackel = Math.sin(s * 0.7) * 0.16 + Math.sin(s * 0.23) * 0.2;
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

function baueReitplatz(szene) {
  var B = PLATZ.breite, T = PLATZ.tiefe, zf = FORMEN.zufall(7), i, x, z;
  baueLicht(szene);
  baueHimmel(szene);

  // Wiese (körnig, mit helleren und dunkleren Flecken, siehe js/natur.js)
  var wiese = new THREE.Mesh(new THREE.CircleGeometry(520, 40), NATUR.koernig(new THREE.MeshLambertMaterial({ color: 0x74a84a })));
  wiese.rotation.x = -Math.PI / 2; wiese.position.y = -0.03; wiese.receiveShadow = true;
  szene.add(wiese);

  // Sand: ein gemaltes Bild mit den feinen Rillen der Egge, die den Platz vor dem Turnier glatt gezogen hat
  var c = document.createElement('canvas'); c.width = c.height = 512;
  var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
  for (i = 0; i < 52; i++) {
    var y0 = (i + 0.5) * 512 / 52;
    g.strokeStyle = i % 2 ? 'rgba(120,88,48,' + (0.03 + zf() * 0.06) + ')' : 'rgba(255,250,235,0.4)'; g.lineWidth = 3 + zf() * 4; g.beginPath();
    for (x = 0; x <= 512; x += 16) g.lineTo(x, y0 + Math.sin(x / 512 * Math.PI * 2 + i * 0.3) * 1.8 + Math.sin(x / 512 * Math.PI * 6 + i) * 0.9);
    g.stroke();
  }
  var rillen = new THREE.CanvasTexture(c); rillen.colorSpace = THREE.SRGBColorSpace; rillen.wrapS = rillen.wrapT = THREE.RepeatWrapping; rillen.repeat.set((B + 1) / 7, (T + 1) / 7); rillen.anisotropy = 8;
  var sandForm = new THREE.PlaneGeometry(B + 1, T + 1, 38, 24), so = sandForm.attributes.position, sf = [], F = new THREE.Color(), dunkel = new THREE.Color(0xb48a54);
  for (i = 0; i < so.count; i++) {      // am Zaun ist der Sand feuchter und dunkler
    var rand = Math.min((B + 1) / 2 - Math.abs(so.getX(i)), (T + 1) / 2 - Math.abs(so.getY(i)));
    F.set(0xe6c68e).lerp(dunkel, Math.max(0, 1 - rand / 3.2) * 0.6 + zf() * 0.06); sf.push(F.r, F.g, F.b);
  }
  sandForm.setAttribute('color', new THREE.Float32BufferAttribute(sf, 3));
  var sand = new THREE.Mesh(sandForm, NATUR.koernig(new THREE.MeshLambertMaterial({ vertexColors: true, map: rillen }), 0.7));
  sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true;
  szene.add(sand);

  // Zaun: weiße Pfosten mit Kappe und drei Latten, alles eine Form
  var K = FORMEN.Kleber();
  function pfosten(px, pz) {
    K.farbe(0xfbfaf5).kasten(0.14, 1.28, 0.14, px, 0.64, pz, 0.02).farbe(0xeeeae0).kasten(0.19, 0.05, 0.19, px, 1.3, pz, 0.02);
    K.farbe(0xfbfaf5).dreh([[0.085, 1.32], [0, 1.4]], 4, px, 0, pz, true);
  }
  function latten(ax, az, bx, bz) {
    var l = Math.hypot(bx - ax, bz - az), quer = Math.abs(bz - az) > 0.1;
    [[0.32, 0.1], [0.72, 0.1], [1.14, 0.13]].forEach(function (h) { K.farbe(0xfbfaf5).kasten(quer ? 0.05 : l, h[1], quer ? l : 0.05, (ax + bx) / 2, h[0], (az + bz) / 2); });
  }
  for (x = -B / 2; x < B / 2 - 0.01; x += 4) [-1, 1].forEach(function (s) { pfosten(x, s * T / 2); latten(x, s * T / 2, x + 4, s * T / 2); });
  for (z = -T / 2; z < T / 2 - 0.01; z += 4) [-1, 1].forEach(function (s) { if (z > -T / 2) pfosten(s * B / 2, z); latten(s * B / 2, z, s * B / 2, z + 4); });
  [-1, 1].forEach(function (s) { pfosten(B / 2, s * T / 2); });
  szene.add(K.netz());

  // Bäume rundherum, in acht Stücken: Was hinter der Kamera liegt, wird nicht gemalt
  var stueck = [], W = NATUR.bewuchs(41);
  for (i = 0; i < 8; i++) stueck.push(FORMEN.Kleber());
  function baum(px, pz, gr, art) {
    var a = Math.floor((Math.atan2(pz, px) / (Math.PI * 2) + 1) * 8) % 8;
    klebeBaum(stueck[a], px, pz, gr, art, zf); W.fleck(px, pz, 2.6 * gr, 0x4a6b33, 0.5);
  }
  for (i = 0; i < 74; i++) {
    var w = (i + zf() * 0.7) / 74 * Math.PI * 2, r = 1 + zf() * zf() * 1.1;
    baum(Math.cos(w) * (B / 2 + 26) * r, Math.sin(w) * (T / 2 + 27) * r, 1.2 + zf() * 0.75, zf() < 0.2 ? 'pappel' : 'laub');
  }
  for (i = 0; i < 90; i++) { w = zf() * Math.PI * 2; r = 1 + zf() * 0.7; W.busch(Math.cos(w) * (B / 2 + 24) * r, Math.sin(w) * (T / 2 + 25) * r, 1 + zf() * 1.2); }
  // hohes Gras und Blumen außen am Zaun
  for (i = 0; i < 520; i++) {
    var lang = zf() < B / (B + T), s2 = zf() < 0.5 ? -1 : 1, ab = 0.35 + zf() * 0.7;
    x = lang ? (zf() - 0.5) * B : s2 * (B / 2 + ab); z = lang ? s2 * (T / 2 + ab) : (zf() - 0.5) * T;
    if (i % 3) W.halme(x, z, 0.75 + zf() * 0.4); else W.blume(x, z, [0xffffff, 0xffd23a, 0xf28ab8, 0x7fb2ef][Math.floor(zf() * 4)], 1.1);
  }
  W.fertig(szene);
  var laubMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1c2a12, emissiveIntensity: 0.7 });
  stueck.forEach(function (S) { szene.add(S.netz(laubMat, false)); });

  // Ohne Stadion (Einstellung im Menü) steht nur der Richterturm am Platz
  var haus = new THREE.Group(), H = FORMEN.Kleber();
  klebeRichterturm(H); haus.add(H.netz()); haus.position.set(0, 0, -T / 2 - 5);
  szene.add(haus);

  var stadion = baueStadion();
  szene.add(stadion.gruppe);
  return { stadion: stadion, haus: haus };
}
