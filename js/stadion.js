// ============================================================
//  SPRINGSTADION  -  vier Tribünen mit weißem Zeltdach, Zuschauer, Richterturm,
//  Anzeigetafel, Einritt-Tor und Flutlicht. Alles im Code modelliert (js/formen.js).
//
//  Jede Tribüne wird „von vorn“ gebaut: x läuft an ihr entlang, z zeigt vom Platz weg nach hinten.
//  Danach wird sie an ihre Seite gedreht.
// ============================================================
var TRIBUENE = { reihen: 6, stufe: 0.46, tiefe: 0.86, vorn: 1.05, gang: 0.9, sitz: 0.56, feld: 6.2 };   // Meter

// ---------- Richterturm: unten Holz, oben eine verglaste Kanzel mit Balkon ----------
function klebeRichterturm(K) {
  var i, s;
  K.farbe(0x8d877b).kasten(4.7, 0.25, 4.1, 0, 0.12, 0);
  for (i = 0; i < 11; i++) K.farbe(0xf5f0e2, 0.97 + (i % 2) * 0.03).kasten(4.3, 0.235, 3.7, 0, 0.36 + i * 0.24, 0, 0.02);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (e) { K.farbe(0x1d4a38).kasten(0.2, 5.1, 0.2, e[0] * 2.12, 2.8, e[1] * 1.82); });
  K.farbe(0x5b3a1e).kasten(0.95, 2.0, 0.08, -1.2, 1.2, 1.87).farbe(0xe2b23c).kugel(0.05, -0.85, 1.2, 1.94, 1, 1, 1, 7, 5);
  K.farbe(0xffffff).kasten(1.5, 1.05, 0.08, 0.85, 1.65, 1.86).farbe(0x3b5a70).kasten(1.32, 0.87, 0.06, 0.85, 1.65, 1.89, 0).farbe(0xffffff).kasten(0.05, 0.9, 0.05, 0.85, 1.65, 1.93, 0).kasten(1.34, 0.05, 0.05, 0.85, 1.65, 1.93, 0);
  FORMEN.blumenkasten(K, 1.5, 0.85, 0.82, 2.02, 0x1d4a38, [0xe5412d, 0xffffff, 0xff8fc4], FORMEN.zufall(5));
  // Balkon rundherum
  K.farbe(0xd9cfb8).kasten(5.3, 0.16, 5.0, 0, 3.02, 0.25);
  for (i = -8; i <= 8; i++) K.farbe(0xffffff).kasten(0.05, 0.85, 0.05, i * 0.32, 3.5, 2.68, 0);
  for (i = 0; i <= 14; i++) for (s = -1; s <= 1; s += 2) K.kasten(0.05, 0.85, 0.05, s * 2.58, 3.5, 2.68 - i * 0.34, 0);
  K.kasten(5.3, 0.08, 0.1, 0, 3.95, 2.68).kasten(0.1, 0.08, 5.0, -2.58, 3.95, 0.25).kasten(0.1, 0.08, 5.0, 2.58, 3.95, 0.25);
  K.farbe(0xffffff).kasten(2.7, 0.62, 0.05, 0, 3.52, 2.74).schild('RICHTER', 2.5, 0.52, 0, 3.52, 2.77);
  // Kanzel mit Fenstern
  K.farbe(0x36536a).kasten(4.0, 1.9, 3.4, 0, 4.25, 0, 0);
  for (i = 0; i < 5; i++) [-1, 1].forEach(function (d) { K.farbe(0xffffff).kasten(0.09, 1.9, 0.09, -2 + i, 4.25, d * 1.71, 0).kasten(0.09, 1.9, 0.09, d * 2.01, 4.25, -1.7 + i * 0.85, 0); });
  K.farbe(0xf5f0e2).kasten(4.15, 0.55, 3.55, 0, 3.35, 0).kasten(4.15, 0.22, 3.55, 0, 5.2, 0);
  // Walmdach mit Überstand, Uhrgiebel und goldener Spitze
  K.farbe(0xffffff).kasten(5.3, 0.12, 4.7, 0, 5.36, 0);
  var a = [-2.75, 5.42, 2.45], b = [2.75, 5.42, 2.45], c = [2.75, 5.42, -2.45], d = [-2.75, 5.42, -2.45], e = [-0.7, 7.15, 0], f = [0.7, 7.15, 0];
  K.farbe(0xb0452f).flaeche([a, b, f, e], [0.86, 0.86, 1.08, 1.08]).flaeche([c, d, e, f], [0.86, 0.86, 1.08, 1.08]).flaeche([b, c, f], [0.86, 0.86, 1.08]).flaeche([d, a, e], [0.86, 0.86, 1.08]);
  K.farbe(0x8f3524).stab([-0.75, 7.17, 0], [0.75, 7.17, 0], 0.07, 6);
  K.farbe(0xf5f0e2).platte([[-0.75, 5.42], [0.75, 5.42], [0.75, 6.2], [0, 6.85], [-0.75, 6.2]], 0.9, 1.75);
  K.farbe(0xb0452f).stab([-0.92, 6.12, 1.75], [0, 6.93, 1.75], 0.05, 4).stab([0.92, 6.12, 1.75], [0, 6.93, 1.75], 0.05, 4);
  [-1, 1].forEach(function (q) { K.farbe(0xb0452f).flaeche(q > 0 ? [[0, 6.92, 2.28], [0.95, 6.08, 2.28], [0.95, 6.08, 1.0], [0, 6.92, 0.4]] : [[0, 6.92, 2.28], [0, 6.92, 0.4], [-0.95, 6.08, 1.0], [-0.95, 6.08, 2.28]]); });
  K.farbe(0xffffff).scheibe('uhr', 0.46, 0, 6.05, 2.215, 24).farbe(0xe2b23c);
  for (i = 0; i < 24; i++) { var w = i / 24 * Math.PI * 2, w2 = (i + 1) / 24 * Math.PI * 2; K.stab([Math.cos(w) * 0.48, 6.05 + Math.sin(w) * 0.48, 2.22], [Math.cos(w2) * 0.48, 6.05 + Math.sin(w2) * 0.48, 2.22], 0.035, 5); }
  K.stab([0, 7.15, 0], [0, 8.1, 0], 0.03, 6).kugel(0.1, 0, 7.6, 0, 1, 1, 1, 9, 6).kugel(0.07, 0, 8.12, 0, 1, 1, 1, 8, 5);
}

// ---------- Eine Zuschauerin zum Vervielfältigen: sitzt, schaut nach -z ----------
// teil: 0 Oberteil, 1 Haut, 2 Haare (oder Hut), 3 Hose, 4 Schuhe · arm: -1 / 1 = gehört zum linken / rechten Arm · krempe: 1 = unterster Haarrand
function zuschauerForm() {
  var ort = [], nor = [], extra = [], ind = [], n = 0;
  function e(x, y, z, nx, ny, nz, teil, arm, krempe) { var l = Math.hypot(nx, ny, nz) || 1; ort.push(x, y, z); nor.push(nx / l, ny / l, nz / l); extra.push(teil, arm || 0, krempe || 0); return n++; }
  function dreh(P, seg, sx, sz, x, y, z, teil, neig, krempe) {
    var alt = null; neig = neig || 0; var cn = Math.cos(neig), sn = Math.sin(neig);
    P.forEach(function (p, i) {
      var q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], dr = q[0] - o[0], dy = q[1] - o[1], r = [];
      for (var k = 0; k <= seg; k++) { var w = k / seg * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), py = p[1], pz = s * p[0] * sz, ny = -dr, nz = s * dy; r.push(e(x + c * p[0] * sx, y + py * cn - pz * sn, z + py * sn + pz * cn, c * dy, ny * cn - nz * sn, ny * sn + nz * cn, teil, 0, krempe && i === 0 ? 1 : 0)); }
      if (alt) for (k = 0; k < seg; k++) { if (P[i - 1][0] > 0.001) ind.push(alt[k], r[k + 1], alt[k + 1]); if (p[0] > 0.001) ind.push(alt[k], r[k], r[k + 1]); }
      alt = r;
    });
  }
  function rohr(a, b, r1, r2, teil, arm) {
    var d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 0, 1).cross(d); if (u.length() < 0.1) u.set(1, 0, 0); u.normalize();
    var v = new THREE.Vector3().crossVectors(d, u), alt = null, ecken = [];
    for (var k = 0; k <= 4; k++) { var w = k / 4 * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), X = u.x * c + v.x * s, Y = u.y * c + v.y * s, Z = u.z * c + v.z * s;
      var p = e(a[0] + X * r1, a[1] + Y * r1, a[2] + Z * r1, X, Y, Z, teil, arm), q = e(b[0] + X * r2, b[1] + Y * r2, b[2] + Z * r2, X, Y, Z, teil, arm); if (alt) ind.push(alt[0], p, q, alt[0], q, alt[1]); alt = [p, q]; ecken.push(q); }
    ind.push(ecken[0], ecken[1], ecken[2], ecken[0], ecken[2], ecken[3]);      // Ende zu, sonst schaut man hinein
  }
  dreh([[0.17, 0.4], [0.165, 0.55], [0.185, 0.78], [0.13, 0.92], [0.05, 0.96]], 8, 1, 0.66, 0, 0, 0, 0);
  dreh([[0.045, 0.94], [0.045, 1.02]], 5, 1, 1, 0, 0, 0, 1);
  dreh([[0, -0.125], [0.075, -0.09], [0.1, 0], [0.08, 0.08], [0, 0.12]], 8, 0.92, 1, 0, 1.12, -0.01, 1);
  dreh([[0.118, -0.035], [0.124, 0.03], [0.09, 0.105], [0, 0.14]], 9, 1, 1.04, 0, 1.135, 0.012, 2, 0.5, true);
  [-1, 1].forEach(function (s) { var a = [0.026, 0.05], v = a.map(function (x) { return [e(s * x, 1.105, -0.112 + x * 0.12, 0, 0, -1, 5), e(s * x, 1.135, -0.112 + x * 0.12, 0, 0, -1, 5)]; }); if (s > 0) ind.push(v[0][0], v[0][1], v[1][1], v[0][0], v[1][1], v[1][0]); else ind.push(v[0][0], v[1][1], v[0][1], v[0][0], v[1][0], v[1][1]); });      // Augen
  [-1, 1].forEach(function (s) {
    rohr([s * 0.17, 0.87, 0], [s * 0.24, 0.66, -0.05], 0.05, 0.042, 0, s); rohr([s * 0.24, 0.66, -0.05], [s * 0.12, 0.55, -0.27], 0.036, 0.034, 1, s);
    rohr([s * 0.09, 0.47, 0.02], [s * 0.1, 0.48, -0.4], 0.078, 0.066, 3); rohr([s * 0.1, 0.535, -0.385], [s * 0.1, 0.05, -0.36], 0.056, 0.042, 3); rohr([s * 0.1, 0.04, -0.33], [s * 0.1, 0.03, -0.52], 0.045, 0.035, 4);
  });
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('teil', new THREE.Float32BufferAttribute(extra, 3)); g.setIndex(ind);
  return g;
}

// opt (alles freiwillig, für die anderen Turnierplätze):
//   tribuenen: [[Länge, x, z, Drehung], …]   statt der vier Tribünen vom Springplatz
//   masse: { reihen: 3 }                      andere Maße als in TRIBUENE
//   titel: 'RENNBAHN SONNENTAL'               steht auf den ersten Werbetafeln
//   ecken: false                              ohne Richterturm, Einritt-Tor, Hufeisen, Anzeigetafel und Flutlicht
function baueStadion(opt) {
  opt = opt || {};
  var B = PLATZ.breite, T = PLATZ.tiefe, gruppe = new THREE.Group(), TB = Object.assign({}, TRIBUENE, opt.masse), zf = FORMEN.zufall(99);
  var uhr = { value: 0 }, jubelU = { value: 0 }, PI = Math.PI;
  var tiefe = TB.gang + TB.reihen * TB.tiefe, oben = TB.vorn + (TB.reihen - 1) * TB.stufe;
  var stadionMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: FORMEN.schilder() });

  // ---------- Werbebande: acht gemalte Tafeln ----------
  var c = document.createElement('canvas'); c.width = 2048; c.height = 512;
  var g = c.getContext('2d');
  [['#1d4a38', '#f6dc9a', opt.titel || 'SPRINGSTADION SONNENTAL', ''], ['#fbf6e6', '#1d4a38', 'PONYHOF SONNENTAL', '🐴'], ['#d9a02c', '#33220a', 'HAFER & HEU', '🌾'], ['#1f3a73', '#ffffff', 'SATTLEREI STERN', '⭐'],
    ['#b8322a', '#ffffff', 'GESTÜT SONNENWIESE', '🌻'], ['#fbf6e6', '#b8322a', 'APFELHOF LINDNER', '🍎'], ['#3f7fb5', '#ffffff', 'MÜHLE LINDENAU', '🥖'], ['#efe3f5', '#6c3483', 'BLUMEN MÜHLBACH', '🌷']].forEach(function (f, i) {
    var x = (i % 2) * 1024, y = Math.floor(i / 2) * 128;
    g.fillStyle = f[0]; g.fillRect(x, y, 1024, 128);
    g.fillStyle = f[1]; g.globalAlpha = 0.35; g.fillRect(x, y + 6, 1024, 4); g.fillRect(x, y + 118, 1024, 4); g.globalAlpha = 1;
    g.font = 'bold 68px "Trebuchet MS", "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((f[3] ? f[3] + '  ' : '') + f[2] + (f[3] ? '  ' + f[3] : ''), x + 512, y + 68, 980);
  });
  var bandenBild = new THREE.CanvasTexture(c); bandenBild.colorSpace = THREE.SRGBColorSpace; bandenBild.anisotropy = 8;
  var bOrt = [], bNor = [], bUv = [], bInd = [], bNr = 0;

  var wehOrt = [], wehNor = [], wehFar = [], wehWeh = [], wehInd = [];      // alle Fahnen in einer Form
  function fahne(m, x, y, z, breit, hoch, farben) {
    // drei Streifen übereinander, jeder mit eigenen Ecken, damit die Farben scharf getrennt sind
    var N = 8, p = new THREE.Vector3(), nn = new THREE.Vector3(0, 0, 1).transformDirection(m), F = new THREE.Color();
    for (var r = 0; r < 3; r++) for (var i = 0; i <= N; i++) for (var k = 0; k < 2; k++) {
      p.set(x + i / N * breit, y - (r + k) / 3 * hoch * (1 - 0.35 * i / N) - 0.17 * hoch * i / N, z).applyMatrix4(m); wehOrt.push(p.x, p.y, p.z); wehNor.push(nn.x * 0.5, 0.85, nn.z * 0.5);
      F.set(farben[r === 1 ? 1 : 0]); wehFar.push(F.r, F.g, F.b); wehWeh.push(i / N, nn.x, nn.z);
      if (i < N && !k) { var a = wehOrt.length / 3 - 1; wehInd.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }

  // ---------- Zuschauer ----------
  var person = zuschauerForm();
  var KLEIDER = [0xc94f46, 0x3f77ad, 0x4d9160, 0xe0b04a, 0x7c5a9e, 0xd97aa6, 0xf2eee4, 0x33435c, 0xd98a4a, 0x4b9a97, 0xf2eee4, 0x8fb4d6, 0xe8d7b4], HAUT = [0xf0c4a0, 0xe0ac86, 0xc68c5e, 0x8d5a3a, 0xf6d4b8, 0xf0c4a0];
  var HAAR = [0x2b1c12, 0x5a3a20, 0x8a5a2c, 0xd8b160, 0x1a1512, 0xa04a22, 0xbdb6ac], HUT = [0xf0e2bc, 0xffffff, 0x1f3a73, 0xb8322a], HOSE = [0x2e3d57, 0x4a4a4f, 0xc9b58e, 0x5d7ea8, 0x25262b];
  var leuteMat = new THREE.MeshLambertMaterial();
  leuteMat.onBeforeCompile = function (sh) {
    sh.uniforms.uhr = uhr; sh.uniforms.jubel = jubelU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 teil;\nattribute vec3 iHemd;\nattribute vec3 iHaut;\nattribute vec3 iHaar;\nattribute vec3 iHose;\nattribute vec2 iArt;\nuniform float uhr;\nuniform float jubel;\nvarying vec3 vKleid;')
      .replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'vKleid = teil.x < 0.5 ? iHemd : teil.x < 1.5 ? iHaut : teil.x < 2.5 ? iHaar : teil.x < 3.5 ? iHose : vec3(0.03);',
        'vKleid *= mix(0.42, 1.0, smoothstep(0.1, 0.85, position.y));',                                // unten zwischen den Sitzen ist es dunkler
        'if (teil.z > 0.5 && iArt.y > 0.5) { transformed.xz *= 1.75; }',                                // Krempe: Aus den Haaren wird ein Sonnenhut
        // Jubeln: aufspringen und die Arme hochreißen, jeder in seinem eigenen Takt. Nicht alle sind gleich begeistert.
        'float jw = clamp(jubel * 1.5 - fract(iArt.x * 3.7) * 0.5, 0.0, 1.0);',
        'if (abs(teil.y) > 0.5) { float aw = -jw * (2.5 + 0.35 * sin(uhr * 9.0 + iArt.x)); float ac = cos(aw), as = sin(aw); vec2 ap = transformed.yz - vec2(0.87, 0.0); transformed.yz = vec2(ap.x * ac - ap.y * as, ap.x * as + ap.y * ac) + vec2(0.87, 0.0); }',
        'transformed.x += sin(uhr * 0.8 + iArt.x * 5.0) * 0.012 * smoothstep(0.4, 1.1, position.y);',    // im Sitzen wackelt jeder ein kleines bisschen
        'transformed.y += jw * (0.1 + abs(sin(uhr * 8.0 + iArt.x)) * 0.2);'
      ].join('\n'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKleid;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vKleid;');
  };
  function setzeLeute(plaetze, eltern) {
    var n = plaetze.length, form = new THREE.BufferGeometry(), F = new THREE.Color(), m = new THREE.Object3D(); if (!n) return;
    ['position', 'normal', 'teil'].forEach(function (a) { form.setAttribute(a, person.attributes[a]); }); form.setIndex(person.index);
    var netz = new THREE.InstancedMesh(form, leuteMat, n), art = new Float32Array(n * 2), daten = { iHemd: KLEIDER, iHaut: HAUT, iHaar: HAAR, iHose: HOSE }, felder = {};
    for (var k in daten) felder[k] = new Float32Array(n * 3);
    plaetze.forEach(function (p, i) {
      var hut = zf() < 0.17; art[i * 2] = zf() * 6.28; art[i * 2 + 1] = hut ? 1 : 0;
      for (var a in daten) { var L = a === 'iHaar' && hut ? HUT : daten[a]; F.set(L[Math.floor(zf() * L.length)]).multiplyScalar(0.88 + zf() * 0.2); felder[a].set([F.r, F.g, F.b], i * 3); }
      m.position.set(p[0], p[1], p[2]); m.rotation.set(0, (zf() - 0.5) * 0.6, 0); m.scale.setScalar(zf() < 0.2 ? 0.78 : 0.94 + zf() * 0.14); m.updateMatrix(); netz.setMatrixAt(i, m.matrix);
    });
    for (k in felder) form.setAttribute(k, new THREE.InstancedBufferAttribute(felder[k], 3));
    form.setAttribute('iArt', new THREE.InstancedBufferAttribute(art, 2));
    netz.computeBoundingSphere(); netz.boundingSphere.radius += 0.6; netz.receiveShadow = true; netz.castShadow = false; eltern.add(netz);
  }

  // ---------- Eine Tribüne ----------
  var dachMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0xfff2dc, emissiveIntensity: 0.42 });      // Zeltstoff lässt Licht durch
  function tribuene(L, x, z, drehung) {
    var t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = drehung; gruppe.add(t); t.updateMatrixWorld(true);
    var K = FORMEN.Kleber(), S = FORMEN.Kleber(), D = FORMEN.Kleber(), r, i, k, s;      // K = Bauwerk (wirft Schatten), S = Sitze und Kleinkram, D = Dach
    var teile = Math.round(L / 11), breit = L / teile, gangB = 1.1, bau = Math.round(L / TB.feld), feld = L / bau;
    // unter dem Dach wird es nach hinten dunkler
    K.ton = function (px, py, pz) { return pz > 0.5 && pz < tiefe + 0.05 ? 1 - 0.3 * Math.min(1, pz / tiefe) : 1; };
    // Sockel, Gang und Stufen
    K.farbe(0xd8d2c4).kasten(L, TB.vorn, 0.2, 0, TB.vorn / 2, 0.1).farbe(0xf4f0e6).kasten(L + 0.1, 0.08, 0.32, 0, TB.vorn + 0.02, 0.1);
    K.farbe(0xb5ada0).flaeche([[-L / 2, TB.vorn, TB.gang], [L / 2, TB.vorn, TB.gang], [L / 2, TB.vorn, 0.2], [-L / 2, TB.vorn, 0.2]], [0.75, 0.75, 1, 1]);
    for (r = 0; r < TB.reihen; r++) {
      var y0 = TB.vorn + (r - 1) * TB.stufe, y1 = y0 + TB.stufe, z0 = TB.gang + r * TB.tiefe, z1 = z0 + TB.tiefe;
      if (r) K.farbe(0xc4bcad).flaeche([[L / 2, y0, z0], [-L / 2, y0, z0], [-L / 2, y1, z0], [L / 2, y1, z0]], [0.6, 0.6, 0.95, 0.95]);
      K.farbe(0xc4bcad).flaeche([[-L / 2, y1, z1], [L / 2, y1, z1], [L / 2, y1, z0], [-L / 2, y1, z0]], [0.62, 0.62, 1, 1]);
      [-1, 1].forEach(function (e) { K.farbe(0xd8d2c4).kasten(0.18, y1 + 0.35, TB.tiefe, e * (L / 2 + 0.08), (y1 + 0.35) / 2, (z0 + z1) / 2, 0); });
    }
    // Sitzschalen und Leute, dazwischen Treppen mit gelben Kanten
    for (k = 0; k < teile; k++) {
      var xa = -L / 2 + k * breit + (k ? gangB / 2 : 0.25), xb = -L / 2 + (k + 1) * breit - (k < teile - 1 ? gangB / 2 : 0.25), n = Math.floor((xb - xa) / TB.sitz), leute = [];
      for (r = 0; r < TB.reihen; r++) {
        var y = TB.vorn + r * TB.stufe, zs = TB.gang + r * TB.tiefe;
        for (i = 0; i < n; i++) {
          var sx = xa + (i + 0.5) * (xb - xa) / n, b2 = 0.225, sf = (i + r * 2 + k * 3) % 9 < 2 ? 0xf4f0e6 : (r + k) % 2 ? 0x24684c : 0x2c7a58;
          S.farbe(sf).flaeche([[sx - b2, y + 0.4, zs + 0.72], [sx + b2, y + 0.4, zs + 0.72], [sx + b2, y + 0.43, zs + 0.32], [sx - b2, y + 0.43, zs + 0.32]], [0.6, 0.6, 1, 1]);
          S.flaeche([[sx + b2, y + 0.34, zs + 0.31], [sx - b2, y + 0.34, zs + 0.31], [sx - b2, y + 0.43, zs + 0.32], [sx + b2, y + 0.43, zs + 0.32]]);
          S.flaeche([[sx + b2, y + 0.4, zs + 0.7], [sx - b2, y + 0.4, zs + 0.7], [sx - b2 * 0.85, y + 0.8, zs + 0.78], [sx + b2 * 0.85, y + 0.8, zs + 0.78]], [0.65, 0.65, 1, 1]);
          if (zf() > 0.1) leute.push([sx + (zf() - 0.5) * 0.06, y, zs + 0.5]);
        }
      }
      setzeLeute(leute, t);
      if (!k) continue;
      var xg = -L / 2 + k * breit;
      for (r = 1; r < TB.reihen; r++) {
        var yg = TB.vorn + (r - 1) * TB.stufe, zg = TB.gang + r * TB.tiefe;
        K.farbe(0xd8d2c4).kasten(gangB - 0.1, TB.stufe / 2, 0.36, xg, yg + TB.stufe / 4, zg - 0.18, 0);
        S.farbe(0xf0c23a).kasten(gangB - 0.1, 0.02, 0.06, xg, yg + TB.stufe / 2 + 0.005, zg - 0.33, 0).kasten(gangB - 0.1, 0.02, 0.06, xg, yg + TB.stufe + 0.005, zg + 0.03, 0);
      }
      // Handlauf in der Mitte der Treppe
      S.farbe(0xe8ecef).stab([xg, oben + 1.0, tiefe - 0.6], [xg, TB.vorn + 1.0, TB.gang], 0.028, 6);
      for (r = 0; r < TB.reihen; r += 2) S.stab([xg, TB.vorn + r * TB.stufe, TB.gang + r * TB.tiefe + 0.1], [xg, TB.vorn + r * TB.stufe * 1.0 + 1.03, TB.gang + r * TB.tiefe + 0.1], 0.022, 5);
    }
    // Geländer vorn
    for (i = 0; i <= Math.round(L / 1.55); i++) S.farbe(0xe8ecef).stab([-L / 2 + i * L / Math.round(L / 1.55), TB.vorn, 0.1], [-L / 2 + i * L / Math.round(L / 1.55), TB.vorn + 0.62, 0.1], 0.02, 5);
    S.stab([-L / 2, TB.vorn + 0.63, 0.1], [L / 2, TB.vorn + 0.63, 0.1], 0.032, 6).stab([-L / 2, TB.vorn + 0.34, 0.1], [L / 2, TB.vorn + 0.34, 0.1], 0.014, 5);

    // Rückwand aus hellem Holz, darüber ein offener Streifen, durch den man den Himmel sieht
    var wandH = oben + 1.35;
    K.farbe(0xc9a574).kasten(L, wandH, 0.16, 0, wandH / 2, tiefe + 0.1, 0).farbe(0xf4f0e6).kasten(L + 0.2, 0.14, 0.34, 0, wandH + 0.05, tiefe + 0.1);
    for (i = 0; i < Math.round(L / 0.62); i++) { var xl = -L / 2 + (i + 0.5) * 0.62; K.farbe(0xb98f5c, 0.92 + (i % 3) * 0.06).kasten(0.08, 1.2, 0.04, xl, oben + 0.7, tiefe - 0.0, 0).kasten(0.09, wandH - 0.3, 0.05, xl, wandH / 2, tiefe + 0.2, 0); }
    K.farbe(0x1d4a38).kasten(L, 0.5, 0.1, 0, 0.25, tiefe + 0.24, 0);
    // Masten, Dachträger mit Strebe und Seil
    var dachH = oben + 3.65, hinten = tiefe + 0.45, vorn = -1.15;
    for (i = 0; i <= bau; i++) {
      var xm = -L / 2 + i * feld;
      K.farbe(0xf7f5ef).stab([xm, 0, hinten], [xm, dachH + 2.3, hinten], 0.15, 10, 0.09).farbe(0x8d877b).kasten(0.5, 0.3, 0.5, xm, 0.15, hinten);
      K.farbe(0xf7f5ef).stab([xm, dachH - 0.25, hinten], [xm, dachH + 0.15, vorn], 0.12, 8, 0.06).stab([xm, dachH - 2.3, hinten], [xm, dachH - 0.12, tiefe * 0.6], 0.07, 7);
      S.farbe(0xdfe4e8).stab([xm, dachH + 2.15, hinten], [xm, dachH + 0.2, vorn + 0.2], 0.018, 4).stab([xm, dachH + 2.15, hinten], [xm, dachH + 0.05, tiefe * 0.53], 0.018, 4).stab([xm, dachH + 2.15, hinten], [xm, 0.1, hinten + 2.2], 0.018, 4);
      S.farbe(0xe2b23c).kugel(0.12, xm, dachH + 2.38, hinten, 1, 1, 1, 8, 6);
      if (i % 2 === 0) fahne(t.matrixWorld, xm + 0.08, dachH + 2.2, hinten, 1.7, 0.85, [[0x1d6b45, 0xffffff], [0xb8322a, 0xf6dc9a], [0x1f3a73, 0xffffff], [0xe2b23c, 0x1d4a38]][(i / 2) % 4]);
    }
    // Zeltdach: über jedem Feld wölbt sich eine weiße Bahn, vorn ist sie geschwungen ausgeschnitten
    var U = 10, V = 7;
    for (i = 0; i < bau; i++) {
      var P = [];
      for (k = 0; k <= V; k++) for (s = 0; s <= U; s++) {
        var u = s / U, v = k <= V - 1 ? k / (V - 1) * 0.95 : 1, bg = Math.pow(Math.sin(PI * u), 0.85), zv = vorn + 0.85 * bg;
        P.push([-L / 2 + (i + u) * feld, dachH - 0.12 + v * 0.42 + bg * (0.75 + 0.35 * v), hinten + 0.35 + (zv - hinten - 0.35) * v]);
      }
      for (k = 0; k < V; k++) for (s = 0; s < U; s++) {
        var q = k * (U + 1) + s, h0 = 0.84 + 0.16 * Math.sin(PI * s / U), h1 = 0.84 + 0.16 * Math.sin(PI * (s + 1) / U);
        D.farbe(k === V - 1 ? 0x1d6b45 : 0xf6f1e4).flaeche([P[q], P[q + 1], P[q + U + 2], P[q + U + 1]], [h0, h1, h1, h0]);
      }
    }
    t.add(K.netz(stadionMat, true)); t.add(S.netz(stadionMat, false)); t.add(D.netz(dachMat, true));

    // Werbebande vor dem Sockel
    var tafeln = Math.round(L / 7.4), tb = L / tafeln, p = new THREE.Vector3(), nn = new THREE.Vector3(0, 0, -1).transformDirection(t.matrixWorld);
    for (i = 0; i < tafeln; i++, bNr++) {
      var f = bNr % 8, u0 = (f % 2) / 2 + 0.001, v1 = 1 - Math.floor(f / 2) / 4 - 0.002, st = bOrt.length / 3, xr = L / 2 - i * tb - 0.03, xl2 = L / 2 - (i + 1) * tb + 0.03;
      [[xr, 0.08, u0, v1 - 0.246], [xl2, 0.08, u0 + 0.498, v1 - 0.246], [xl2, 0.96, u0 + 0.498, v1], [xr, 0.96, u0, v1]].forEach(function (e) { p.set(e[0], e[1], -0.06).applyMatrix4(t.matrixWorld); bOrt.push(p.x, p.y, p.z); bNor.push(nn.x, nn.y, nn.z); bUv.push(e[2], e[3]); });
      bInd.push(st, st + 1, st + 2, st, st + 2, st + 3);
    }
  }
  var ab = 3.2;   // Abstand der Tribuene vom Zaun
  var reihe = opt.tribuenen || [[B - 2, 0, T / 2 + ab, 0], [B - 2, 0, -T / 2 - ab, PI], [T - 4, B / 2 + ab, 0, PI / 2], [T - 4, -B / 2 - ab, 0, -PI / 2]];
  reihe.forEach(function (t) { tribuene(t[0], t[1], t[2], t[3]); });

  var bande = new THREE.BufferGeometry();
  bande.setAttribute('position', new THREE.Float32BufferAttribute(bOrt, 3)); bande.setAttribute('normal', new THREE.Float32BufferAttribute(bNor, 3)); bande.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2)); bande.setIndex(bInd);
  var bandeNetz = new THREE.Mesh(bande, new THREE.MeshLambertMaterial({ map: bandenBild, emissive: 0xffffff, emissiveMap: bandenBild, emissiveIntensity: 0.18 })); bandeNetz.receiveShadow = true; gruppe.add(bandeNetz);

  // ---------- Hecke und Blumenbeet vor den Banden ----------
  var G = FORMEN.Kleber(), BL = [[0xe5412d, 0xffffff], [0xffd23a, 0xf58a1f], [0xe667b4, 0xffffff], [0x7b6fd0, 0xffffff]];
  function beet(L, x, z, dreh) {
    G.an({ x: x, z: z, dy: dreh }, function () {
      var n = Math.round(L / 0.42), i;
      for (i = 0; i < n; i++) G.farbe(0x3c7a36, 0.85 + zf() * 0.3).knubbel(0.3 + zf() * 0.05, -L / 2 + (i + 0.5) * L / n, 0.24, -0.62 + (zf() - 0.5) * 0.08, 0.3, 0, 0.95, i);
      for (i = 0; i < n * 2.2; i++) { var bx = -L / 2 + zf() * L, q = BL[Math.floor((bx + L / 2) / 5.5) % 4]; FORMEN.bluete(G, bx, 0.17 + zf() * 0.12, -1.02 - zf() * 0.35, 0.085 + zf() * 0.03, q[zf() < 0.75 ? 0 : 1]); }
      for (i = 0; i < n; i++) G.farbe(0x4f9c3b, 0.9 + zf() * 0.2).knubbel(0.17, -L / 2 + zf() * L, 0.07, -1.18 + (zf() - 0.5) * 0.3, 0.3, 0, 0.7, i);
    });
  }
  reihe.forEach(function (t) { beet(t[0], t[1], t[2], t[3]); });
  gruppe.add(G.netz(new THREE.MeshLambertMaterial({ vertexColors: true }), false));

  // ---------- Die vier Ecken ----------
  var maleTafel = function () { };
  if (opt.ecken !== false) {
  var E = FORMEN.Kleber(), ex = B / 2 + 6.2, ez = T / 2 + 5.6;
  // hinten links der Richterturm, er schaut zur Mitte
  E.an({ x: -ex, z: -ez, dy: 0.95, s: 1.12 }, function () { klebeRichterturm(E); });

  // vorn links das Einritt-Tor mit Bogen
  E.an({ x: -ex + 0.8, z: ez - 0.8, dy: PI - 0.95 }, function () {
    [-1, 1].forEach(function (s) {
      E.farbe(0xd9cfb8).kasten(0.95, 0.5, 0.95, s * 2.7, 0.25, 0, 0.03).farbe(0xf7f3e8).kasten(0.7, 3.3, 0.7, s * 2.7, 2.1, 0, 0.03).farbe(0xd9cfb8).kasten(0.9, 0.18, 0.9, s * 2.7, 3.8, 0, 0.03);
      E.farbe(0x1d4a38).kasten(0.46, 2.3, 0.04, s * 2.7, 2.1, 0.36).farbe(0xe2b23c).kugel(0.27, s * 2.7, 4.15, 0, 1, 1, 1, 12, 8);
      for (var i = 0; i < 6; i++) E.farbe(0x3c7a36, 0.9 + zf() * 0.2).knubbel(0.42, s * (3.6 + i * 0.5), 0.55 + (i % 2) * 0.1, 0, 0.3, 1, 1.15, i);
      FORMEN.blumenkasten(E, 1.0, s * 2.7, 0, 0.75, 0xf7f3e8, [0xe5412d, 0xffffff, 0xffd23a], zf, 0.36);
    });
    var N = 16, i, w, w2;
    for (i = 0; i < N; i++) { w = PI - i / N * PI; w2 = PI - (i + 1) / N * PI; [[2.72, 3.85, 0.13, 0xf7f3e8], [2.45, 3.75, 0.05, 0xe2b23c]].forEach(function (r) { E.farbe(r[3]).stab([Math.cos(w) * r[0], r[1] + Math.sin(w) * 1.25, 0], [Math.cos(w2) * r[0], r[1] + Math.sin(w2) * 1.25, 0], r[2], 8); }); }
    E.farbe(0xffffff).kasten(4.7, 0.72, 0.12, 0, 3.95, 0).schild('EINRITT', 2.6, 0.62, 0, 3.95, 0.07);
    E.an({ dy: PI }, function () { E.schild('hof', 4.6, 0.58, 0, 3.95, 0.07); });
  });
  // vorn rechts ein Blumenhügel mit großem goldenem Hufeisen
  E.an({ x: ex - 0.4, z: ez - 0.4, dy: -PI + 0.95 }, function () {
    E.farbe(0x4f8f3b).dreh([[3.6, 0], [3.0, 0.45], [1.8, 0.85], [0, 1.0]], 24);
    for (var i = 0; i < 260; i++) { var r = 0.9 + Math.sqrt(zf()) * 2.5, w = zf() * 6.28, ring = Math.floor(r * 2); FORMEN.bluete(E, Math.cos(w) * r, 1.08 - r * r * 0.085 + 0.06, Math.sin(w) * r, 0.11, [0xffffff, 0xe5412d, 0xffd23a, 0xe667b4, 0xffffff, 0x7b6fd0][ring % 6]); }
    var a = [], b = [], n = 26; for (i = 0; i <= n; i++) { w = PI * 1.32 - i / n * PI * 1.64; a.push([Math.cos(w) * 1.5, 2.75 + Math.sin(w) * 1.65]); w = -PI * 0.29 + i / n * PI * 1.58; b.push([Math.cos(w) * 0.92, 2.8 + Math.sin(w) * 1.1]); }
    E.farbe(0xe2b23c).platte(a.concat(b), 0.42).farbe(0xf3cf6a).platte(a.map(function (p) { return [p[0] * 0.95, 2.76 + (p[1] - 2.75) * 0.95]; }).concat(b.map(function (p) { return [p[0] * 1.07, 2.79 + (p[1] - 2.8) * 1.06]; })), 0.5);
    for (i = 0; i < 9; i++) { w = PI * (1.16 - i * 0.165); [-1, 1].forEach(function (s) { E.farbe(0x5b4312).kasten(0.09, 0.14, 0.04, Math.cos(w) * 1.2, 2.77 + Math.sin(w) * 1.37, s * 0.26, 0); }); }
    E.farbe(0x8d877b).kasten(3.0, 0.3, 0.9, 0, 1.05, 0);
  });
  // hinten rechts die Anzeigetafel
  var tafelDreh = -0.95;
  E.an({ x: ex, z: -ez, dy: tafelDreh }, function () {
    [-1, 1].forEach(function (s) { E.farbe(0xf7f5ef).stab([s * 2.5, 0, -0.2], [s * 2.5, 7.3, -0.2], 0.16, 10).farbe(0x8d877b).kasten(0.8, 0.4, 0.8, s * 2.5, 0.2, -0.2); });
    E.farbe(0x1d2a26).kasten(6.9, 4.0, 0.35, 0, 4.9, 0, 0.05).farbe(0xf7f5ef).kasten(7.2, 0.16, 0.5, 0, 6.96, 0).kasten(7.2, 0.16, 0.5, 0, 2.84, 0).kasten(0.16, 4.2, 0.5, -3.55, 4.9, 0).kasten(0.16, 4.2, 0.5, 3.55, 4.9, 0);
    E.farbe(0xffffff).kasten(5.2, 0.7, 0.12, 0, 7.45, 0).schild('stadion', 5.1, 0.62, 0, 7.45, 0.07);
  });
  // Flutlicht: vier Gittermasten hinter den Ecken
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (m) {
    E.an({ x: m[0] * (ex + 7), z: m[1] * (ez + 6), dy: Math.atan2(-m[0] * 44, -m[1] * 30) }, function () {
      E.farbe(0xdfe4e8);
      for (var i = 0; i < 4; i++) { var a = [i % 3 ? 1 : -1, i < 2 ? -1 : 1]; E.stab([a[0] * 0.55, 0, a[1] * 0.55], [a[0] * 0.24, 16, a[1] * 0.24], 0.06, 5); }
      for (i = 0; i < 10; i++) { var y = i * 1.6, h = 0.55 - 0.31 * y / 16, h2 = 0.55 - 0.31 * (y + 1.6) / 16; [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(function (e) { E.stab([e[0] * h, y, e[1] * h], [e[2] * h2, y + 1.6, e[3] * h2], 0.03, 4); }); }
      E.an({ y: 16.6, z: 0.3, dx: 0.42 }, function () {
        E.farbe(0x4a5157).kasten(3.6, 2.1, 0.14, 0, 0, 0);
        for (var r = 0; r < 3; r++) for (var k = 0; k < 5; k++) E.farbe(0x9aa2a8).an({ x: -1.36 + k * 0.68, y: -0.66 + r * 0.66, z: 0.07, dx: PI / 2 }, function () { E.dreh([[0.18, 0], [0.28, 0.16]], 12); }).farbe(0xfffbe8).scheibe('weiss', 0.26, -1.36 + k * 0.68, -0.66 + r * 0.66, 0.2, 12);
      });
    });
  });
  gruppe.add(E.netz(stadionMat, true));

  // ---------- Anzeigetafel: zeigt, wer reitet ----------
  var tc = document.createElement('canvas'); tc.width = 512; tc.height = 288;
  var tg = tc.getContext('2d'), tafelBild = new THREE.CanvasTexture(tc), tafelAlt = null; tafelBild.colorSpace = THREE.SRGBColorSpace;
  var schirm = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.7), new THREE.MeshBasicMaterial({ map: tafelBild }));
  schirm.position.set(ex, 4.9, -ez); schirm.rotation.y = tafelDreh; schirm.translateZ(0.19); gruppe.add(schirm);
  maleTafel = function (t) {      // t = { name, punkte, hindernis }, malt nur, wenn sich etwas geändert hat
    var neu = t ? t.name + '|' + t.punkte + '|' + t.hindernis : ''; if (neu === tafelAlt) return; tafelAlt = neu;
    var S = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
    tg.fillStyle = '#0d1f1a'; tg.fillRect(0, 0, 512, 288); tg.fillStyle = '#1d6b45'; tg.fillRect(0, 0, 512, 74);
    tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.fillStyle = '#ffffff';
    if (!t) { tg.font = 'bold 44px ' + S; tg.fillText('Willkommen!', 256, 39); tg.fillStyle = '#ffd86b'; tg.font = 'bold 50px ' + S; tg.fillText('SPRINGEN', 256, 140); tg.font = '64px ' + S; tg.fillText('🐴 🏆', 256, 220); }
    else {
      tg.font = 'bold 42px ' + S; tg.fillText(t.name, 256, 39, 480);
      tg.fillStyle = '#9fc7b4'; tg.font = '26px ' + S; tg.fillText('PUNKTE', 140, 110); tg.fillText('HINDERNIS', 372, 110);
      tg.fillStyle = '#ffd86b'; tg.font = 'bold 120px ' + S; tg.fillText(String(t.punkte), 140, 200); tg.fillStyle = '#ffffff'; tg.font = 'bold 72px ' + S; tg.fillText(t.hindernis, 372, 200, 220);
    }
    tafelBild.needsUpdate = true;
  };
  maleTafel(null);
  }

  // ---------- Fahnen im Wind ----------
  var wf = new THREE.BufferGeometry();
  wf.setAttribute('position', new THREE.Float32BufferAttribute(wehOrt, 3)); wf.setAttribute('normal', new THREE.Float32BufferAttribute(wehNor, 3)); wf.setAttribute('color', new THREE.Float32BufferAttribute(wehFar, 3)); wf.setAttribute('weh', new THREE.Float32BufferAttribute(wehWeh, 3)); wf.setIndex(wehInd);
  var fm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  fm.onBeforeCompile = function (sh) {
    sh.uniforms.uhr = uhr;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 weh;\nuniform float uhr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ww = sin(uhr * 5.0 - weh.x * 6.0 + position.x * 0.7 + position.z) * 0.2 * weh.x;\ntransformed += vec3(weh.y, 0.0, weh.z) * ww; transformed.y += sin(uhr * 3.1 + position.x) * 0.06 * weh.x;');
  };
  var fahnen = new THREE.Mesh(wf, fm); fahnen.frustumCulled = false; gruppe.add(fahnen);

  var jubelZeit = 0, jubelStaerke = 0;
  return {
    gruppe: gruppe, tafel: maleTafel,
    jubel: function (staerke, dauer) { jubelStaerke = staerke; jubelZeit = dauer || 1.6; },
    bewege: function (dt, zeit) {
      if (!gruppe.visible) return;
      uhr.value = zeit % 3600;
      jubelZeit = Math.max(0, jubelZeit - dt);
      var ziel = jubelZeit > 0 ? jubelStaerke * Math.min(1, jubelZeit * 2) : 0;
      jubelU.value += (ziel - jubelU.value) * Math.min(1, dt * 7);      // weich aufspringen und wieder hinsetzen
    }
  };
}
