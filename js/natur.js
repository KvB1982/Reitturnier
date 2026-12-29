// ============================================================
//  NATUR  -  Himmel, Wolken, Sonne, Vögel, Berge und wilde Tiere
//  für den Ausritt und den Pferdehof.
// ============================================================
var NATUR = (function () {
  'use strict';
  var weiss = new THREE.Color(0xffffff), hf = new THREE.Vector3();

  // Das Bild der Wolken: unten = Horizont, oben = steil über uns. Haufenwolken mit bläulichem Bauch, dazu ein paar dünne Schleier.
  var wolken = null;
  function wolkenZeile(grad, H) { return H - Math.sqrt(Math.max(0, grad - 2) / 78) * H; }
  // Haufenwolken malen: Jede Wolke ist ein Berg aus vielen Ballen, die zu EINER Form verschmelzen, unten flach, oben rund wie Blumenkohl.
  // Für jeden Bildpunkt wird ausgerechnet, wie dick die Wolke dort ist und in welche Richtung sie schaut: Zur Sonne (oben links) weiß, unten bläulich.
  // zeile() sagt, auf welcher Bildzeile der flache Boden der nächsten Wolke liegt. Auch js/platz.js malt damit.
  function haufenwolken(g, B, H, zf, zahl, zeile, klein, dazu) {
    var R = [], i, k; for (i = 0; i < 4096; i++) R.push(zf());
    function rausch(x, y) {      // weiches Rauschen zwischen 0 und 1
      var xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      function r(a, b) { return R[((b & 63) << 6) | (a & 63)]; }
      return (r(xi, yi) * (1 - u) + r(xi + 1, yi) * u) * (1 - v) + (r(xi, yi + 1) * (1 - u) + r(xi + 1, yi + 1) * u) * v;
    }
    for (i = 0; i < zahl; i++) {
      var breit = klein + zf() * dazu, hoch = breit * (0.42 + zf() * 0.2), wx = (i + zf() * 0.6) / zahl * B, wy = zeile(), ballen = [];
      var gipfel = zf() * 0.7 - 0.35, zweit = gipfel + (gipfel > 0 ? -0.55 : 0.55), n = 15;
      for (k = 0; k < n; k++) {      // von links nach rechts, in jeder Spalte Ballen bis zur Höhe der Wolke übereinander
        var t = k / (n - 1) * 2 - 1, da = (t - gipfel) / 0.42, db = (t - zweit) / 0.36;
        var h = hoch * (0.2 * (1 - t * t) + 0.68 * Math.exp(-da * da) + 0.4 * Math.exp(-db * db)) * (0.85 + zf() * 0.25), r = breit * (0.1 + 0.09 * (1 - t * t)) * (0.85 + zf() * 0.35);
        for (var y = 0; y <= Math.max(0, h - r * 0.6) + 0.01; y += r * 0.62) ballen.push([t * breit * 0.86 + (zf() - 0.5) * r * 0.5, y, r * (1 - 0.25 * y / hoch)]);
      }
      var x0 = Math.ceil(breit * 1.25), oben = Math.ceil(hoch * 1.35 + 14), unten = 14, w = x0 * 2, hh = oben + unten, dick = new Float32Array(w * hh), klar = document.createElement('canvas'), kg, bild, x, q;
      for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
        var px = x - x0, py = oben - y, s1 = rausch(px / 17 + i * 9, py / 17 + 5), s2 = rausch(px / 7 + 31, py / 7 + i * 5), s3 = rausch(px / 3 + 7, py / 3 + 2);
        var qx = px + (s1 - 0.5) * 15 + (s2 - 0.5) * 6, qy = py + (s2 - 0.5) * 9 + (s1 - 0.5) * 8, d = 0;
        for (k = 0; k < ballen.length; k++) { var b = ballen[k], ex = (qx - b[0]) / b[2], ey = (qy - b[1]) / b[2], e2 = ex * ex + ey * ey; if (e2 < 1.7) { var f = 1 - e2 / 1.7; d += f * f; } }
        dick[y * w + x] = d + (s3 - 0.5) * 0.07 + (s2 - 0.5) * 0.16;
      }
      klar.width = w; klar.height = hh; kg = klar.getContext('2d'); bild = kg.createImageData(w, hh);
      for (y = 4; y < hh - 4; y++) for (x = 4; x < w - 4; x++) {
        q = y * w + x; d = dick[q]; if (d < 0.1) continue;
        var nx = (dick[q + 4] - dick[q - 4]) * 1.9, ny = (dick[q + 4 * w] - dick[q - 4 * w]) * 1.9, hoeheRel = (oben - y) / hoch;
        var licht = (nx * 0.5 + ny * 0.86) / Math.sqrt(1 + nx * nx + ny * ny);      // -1 abgewandt … 1 zur Sonne
        var hell = Math.max(0, Math.min(1, 0.62 + licht * 0.42 + Math.min(1, hoeheRel) * 0.36 - 0.2 * Math.exp(-hoeheRel * 7)));
        var a = Math.max(0, Math.min(1, (d - 0.16) / 0.42)); a = a * a * (3 - 2 * a);
        var boden = Math.max(0, Math.min(1, (oben - y + 9 + (rausch(x / 20, i) - 0.5) * 8) / 13));      // unten läuft sie flach aus
        q *= 4; bild.data[q] = 186 + 69 * hell; bild.data[q + 1] = 202 + 53 * hell; bild.data[q + 2] = 222 + 33 * hell; bild.data[q + 3] = 250 * a * boden;
      }
      kg.putImageData(bild, 0, 0);
      [-B, 0, B].forEach(function (d2) { if (wx + d2 + x0 > 0 && wx + d2 - x0 < B) g.drawImage(klar, Math.round(wx + d2 - x0), Math.round(wy - oben)); });
    }
  }
  function wolkenBild() {
    if (wolken) return wolken;
    var B = 2048, H = 768, c = document.createElement('canvas'), g, zf = FORMEN.zufall(23), i, k;
    c.width = B; c.height = H; g = c.getContext('2d');
    function fleck(x, y, rx, ry, farbe, deckt) {      // weicher Tupfen; am Bildrand geht er auf der anderen Seite weiter
      [-B, 0, B].forEach(function (d) {
        if (x + d + rx < 0 || x + d - rx > B) return;
        g.save(); g.translate(x + d, y); g.scale(rx, ry);
        var r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        r.addColorStop(0, 'rgba(' + farbe + ',' + deckt + ')'); r.addColorStop(0.55, 'rgba(' + farbe + ',' + deckt * 0.72 + ')'); r.addColorStop(1, 'rgba(' + farbe + ',0)');
        g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
      });
    }
    for (i = 0; i < 9; i++) fleck(zf() * B, wolkenZeile(34 + zf() * 26, H), 130 + zf() * 160, 6 + zf() * 8, '255,255,255', 0.25);
    haufenwolken(g, B, H, zf, 13, function () { return wolkenZeile(11 + zf() * zf() * 32, H); }, 72, 105);
    wolken = new THREE.CanvasTexture(c); wolken.colorSpace = THREE.SRGBColorSpace; wolken.wrapS = THREE.RepeatWrapping; wolken.repeat.x = 2;
    return wolken;
  }
  function wolkenForm(W) {
    var ort = [], uv = [], ind = [], S = 40, R = 9, i, k;
    for (k = 0; k <= R; k++) for (i = 0; i <= S; i++) {
      var e = 2 + 78 * Math.pow(k / R, 2), er = e * Math.PI / 180, a = i / S * Math.PI * 2;
      ort.push(Math.cos(a) * Math.cos(er) * W, Math.sin(er) * W, Math.sin(a) * Math.cos(er) * W); uv.push(i / S, k / R * 0.998);
      if (k < R && i < S) { var q = k * (S + 1) + i; ind.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); }
    }
    var f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); f.setIndex(ind);
    return f;
  }

  // ---------- Dunst: Was weit weg ist, wird blass-grün wie die fernen Hügel, nicht himmelblau ----------
  // Bei Nebel und Regen (grauer Himmel) bleibt der Dunst grau.
  var TAG = new THREE.Color(0x9fd4f5), DUNST = new THREE.Color(0xa9c6b4), dunstTon = new THREE.Color();
  function tagTon(himmelFarbe, ziel) { return ziel.setRGB(Math.min(1.05, himmelFarbe.r / TAG.r), Math.min(1.05, himmelFarbe.g / TAG.g), Math.min(1.05, himmelFarbe.b / TAG.b)); }
  function dunst(szene) {
    var b = szene.background, bunt = Math.max(b.r, b.g, b.b), blau = Math.max(0, Math.min(1, (bunt - Math.min(b.r, b.g, b.b)) / Math.max(0.001, bunt) / 0.5));
    tagTon(b, dunstTon).multiply(DUNST); szene.fog.color.copy(b).lerp(dunstTon, blau);
  }

  // ---------- Himmel: Kuppel mit Farbverlauf, Sonne, ziehende Wolken, Vogelschwärme ----------
  // opt: { voegel: Anzahl der Schwärme, hoch: Flughöhe der Vögel }
  function himmel(szene, opt) {
    opt = opt || {};
    var H = { wolken: null, voegel: [], ruf: 6 }, i, k;
    // Kuppel: am Horizont hell, oben kräftig blau. Die Grundfarbe kommt vom Wetter (szene.background).
    var geo = new THREE.SphereGeometry(1500, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), pos = geo.attributes.position, farben = new Float32Array(pos.count * 3);
    for (i = 0; i < pos.count; i++) {
      var t = Math.max(0, Math.min(1, pos.getY(i) / 1500)), u = Math.pow(t, 0.55);
      farben[i * 3] = 1.22 - 0.72 * u; farben[i * 3 + 1] = 1.12 - 0.42 * u; farben[i * 3 + 2] = 1.04 - 0.02 * u;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    H.kuppel = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    H.kuppel.renderOrder = -10; H.kuppel.frustumCulled = false; szene.add(H.kuppel);
    // Sonne (und nachts der Mond) als leuchtende Scheibe
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.22, 'rgba(255,250,215,1)'); v.addColorStop(0.3, 'rgba(255,240,170,0.5)'); v.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    H.sonne = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, depthWrite: false, transparent: true }));
    H.sonne.scale.setScalar(330); H.sonne.renderOrder = -9; szene.add(H.sonne);
    // Wolken: ein durchsichtiges gemaltes Band rund um die Welt, das sich ganz langsam dreht (ein Zeichenaufruf statt etwa neunzig).
    // CustomBlending ohne transparent: So werden sie gleich nach dem Himmel gemalt, und die Berge verdecken sie.
    H.wolkenMat = new THREE.MeshBasicMaterial({ map: wolkenBild(), fog: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    H.wolken = new THREE.Mesh(wolkenForm(1480), H.wolkenMat); H.wolken.renderOrder = -8; H.wolken.frustumCulled = false; szene.add(H.wolken);
    var zf = 5;
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    // Vögel: kleine Schwärme, die über der Landschaft kreisen
    var fluegel = new THREE.BufferGeometry();
    fluegel.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.16, 0, 0, -0.16, 0.75, 0, -0.1]), 3));
    fluegel.computeVertexNormals();
    var vm = new THREE.MeshBasicMaterial({ color: 0x2b2b33, side: THREE.DoubleSide });
    for (i = 0; i < (opt.voegel === undefined ? 3 : opt.voegel); i++) {
      var sch = { w: zuf() * 6.28, r: 26 + zuf() * 30, y: (opt.hoch || 24) + zuf() * 16, dx: (zuf() - 0.5) * 120, dz: (zuf() - 0.5) * 120, v: 0.22 + zuf() * 0.12, tiere: [] };
      for (k = 0; k < 5 + Math.floor(zuf() * 4); k++) {
        var vg = new THREE.Group(), l = new THREE.Mesh(fluegel, vm), r = new THREE.Mesh(fluegel, vm);
        r.scale.x = -1; vg.add(l); vg.add(r);
        var rumpf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), vm); rumpf.scale.set(0.8, 0.8, 2.4); vg.add(rumpf);
        vg.userData = { l: l, r: r, vx: -Math.abs(k - 3) * 1.1 - zuf(), vz: (k - 3) * 1.3, takt: 7 + zuf() * 3, p: zuf() * 6 };
        vg.scale.setScalar(1.25);
        szene.add(vg); sch.tiere.push(vg);
      }
      H.voegel.push(sch);
    }
    // jedes Bild: (dt, Zeit, Kamera, Mittelpunkt für die Vögel)
    // wirt: die Szene, deren Licht und Himmelsfarbe gilt (wenn diese Szene als Gast in einer anderen hängt, js/verbund.js)
    H.schritt = function (dt, zeit, kamera, mx, mz, wirt) {
      var szene2 = wirt || szene, L = szene2.userData.licht, hell = L ? Math.max(0.16, Math.min(1, L.hemi.intensity / 1.5)) : 1, kp = kamera.position;
      H.kuppel.position.set(kp.x, -30, kp.z);
      H.kuppel.material.color.copy(szene2.background);
      {
        // Wolken nehmen die Farbe vom Himmel an: mittags weiß, abends rosa, bei Regen grau, nachts nur ein dunkler Hauch
        var hb = szene2.background, licht = Math.min(1, Math.max(hb.r, hb.g, hb.b) * 1.15);
        H.wolkenMat.color.copy(hb).multiplyScalar(1 / Math.max(0.02, hb.r, hb.g, hb.b)).lerp(weiss, 0.72).multiplyScalar(licht * (0.4 + 0.6 * hell));
      }
      if (L) {
        hf.copy(L.ri).normalize();
        H.sonne.position.set(kp.x + hf.x * 1300, kp.y + hf.y * 1300, kp.z + hf.z * 1300);
        var nacht = hell < 0.5, trueb = typeof WETTER !== 'undefined' && STAND.daten.wetter !== 'sonne';
        H.sonne.material.opacity = trueb ? 0.25 : 1; H.sonne.scale.setScalar(nacht ? 150 : 330);
        H.sonne.material.color.setHex(nacht ? 0xdfe8ff : 0xffffff);
      }
      H.wolken.position.set(kp.x, 0, kp.z); H.wolken.rotation.y += dt * 0.0022;       // einmal herum dauert etwa 48 Minuten
      H.voegel.forEach(function (s) {
        s.w += s.v * dt;
        var cx = (mx === undefined ? kp.x : mx) + s.dx + Math.sin(s.w) * s.r, cz = (mz === undefined ? kp.z : mz) + s.dz + Math.cos(s.w) * s.r, kurs = s.w + Math.PI / 2;
        s.tiere.forEach(function (t) {
          var d = t.userData, sk = Math.sin(kurs), ck = Math.cos(kurs), f = Math.sin(zeit * d.takt + d.p);
          t.position.set(cx + sk * d.vx + ck * d.vz, s.y + Math.sin(zeit * 0.7 + d.p) * 1.2 + f * 0.1, cz + ck * d.vx - sk * d.vz);
          t.rotation.y = kurs - Math.PI / 2; t.rotation.z = 0.25;
          d.l.rotation.z = f * 0.7; d.r.rotation.z = -f * 0.7;
          t.visible = hell > 0.5;
        });
      });
      // Vogelgezwitscher
      H.ruf -= dt;
      if (H.ruf <= 0 && hell > 0.6) {
        H.ruf = 5 + Math.random() * 9;
        var f0 = 2300 + Math.random() * 1200, m = 2 + Math.floor(Math.random() * 3);
        for (var q = 0; q < m; q++) KERN.ton(f0 + (q % 2) * 420, 0.07, 'sine', 0.035, q * 0.11);
      }
    };
    return H;
  }

  // ---------- Berge am Horizont ----------
  // Drei Ketten hintereinander, jede ein weiches Band rund um die Welt: vorn bewaldete Hügel, dahinter blaugraue Berge,
  // ganz hinten blasse Gipfel mit Schnee. Die Kammlinie ist aus vielen Wellen zusammengesetzt (große Rücken, kleine Zacken),
  // die Farben werden nach hinten blasser – so wie Berge im Dunst aussehen. Vorher waren es spitze Kegel und Halbkugeln.
  function berge(szene, mx, mz, radius, saat) {
    var zf = saat || 9, g = new THREE.Group();
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    // Licht und Schatten sind schon in die Farben gerechnet. Wie hell und bunt die Berge sind, sagt der Himmel (Abend, Regen, Nacht).
    var mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), sonne = new THREE.Vector3(0.55, 0.6, 0.58);
    var trueb = { value: 0 }, truebTon = { value: new THREE.Color() };      // bei Nebel und Regen versinken die Berge im Grau
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.trueb = trueb; sh.uniforms.truebTon = truebTon;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float trueb; uniform vec3 truebTon;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, truebTon, trueb);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = function () { return 'berge'; };
    function kette(o) {
      var N = 160, R = 6, pos = [], col = [], idx = [], c = new THREE.Color(), c2 = new THREE.Color(), wellen = [], i, k;
      for (i = 0; i < o.wellen.length; i++) wellen.push([o.wellen[i][0], o.wellen[i][1], zuf() * 6.283, o.wellen[i][2] || 1]);
      function kamm(a) {
        var h = 0, sum = 0;
        for (var q = 0; q < wellen.length; q++) { var W = wellen[q]; h += W[1] * Math.pow(1 - Math.abs(Math.sin(W[0] * a * 0.5 + W[2])), W[3]); sum += W[1]; }
        return o.fuss + o.hoch * h / sum;
      }
      for (i = 0; i <= N; i++) {
        var a = i / N * 6.283185, top = kamm(a), sn = Math.sin(a), cs = Math.cos(a);
        for (k = 0; k <= R; k++) {
          var t = k / R, form = Math.pow(t, o.steil || 1.25);                                     // unten flach auslaufend, oben steiler
          var rippe = Math.sin(a * o.rippen + k * 0.9) * (1 - t) * o.tief * 0.5 + Math.sin(a * o.rippen * 2.7 + k * 1.7) * (1 - t) * o.tief * 0.25;      // Rippen und Täler im Hang
          var r = radius * o.weit + o.tief * (t - 1) + rippe, y = -14 + (top + 14) * form;
          pos.push(mx + sn * r, y, mz + cs * r);
          var hf = y / (o.fuss + o.hoch);
          c.setHex(o.unten).lerp(c2.setHex(o.oben), Math.max(0, Math.min(1, hf * 1.25)));
          if (o.schnee) { var sg = o.schnee + Math.sin(a * 23 + k) * 0.05 + Math.sin(a * 7.3) * 0.06; if (hf > sg) c.lerp(c2.setHex(0xf4f7fb), Math.min(1, (hf - sg) * 9)); }
          c.multiplyScalar(0.94 + 0.1 * Math.sin(a * o.rippen * 1.3 + k * 2.1));                  // Licht und Schatten in den Rippen
          col.push(c.r, c.g, c.b);
          if (i < N && k < R) { var v = i * (R + 1) + k; idx.push(v, v + R + 1, v + 1, v + 1, v + R + 1, v + R + 2); }
        }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      var no = geo.attributes.normal, fa = geo.attributes.color, dunstig = new THREE.Color(0xa9c6b4);
      for (i = 0; i < no.count; i++) {
        var s = Math.abs(no.getY(i)) * sonne.y + (no.getX(i) * sonne.x + no.getZ(i) * sonne.z) * (no.getY(i) < 0 ? -1 : 1), yy = pos[i * 3 + 1];
        c.setRGB(fa.getX(i), fa.getY(i), fa.getZ(i)).multiplyScalar(0.8 + 0.4 * s);
        c.lerp(dunstig, Math.max(o.dunst, Math.min(1, 1 - (yy - 6) / 60)));                     // unten verschwinden die Hänge im Dunst
        fa.setXYZ(i, c.r, c.g, c.b);
      }
      var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.onBeforeRender = function (r, haupt) { if (haupt.background && haupt.background.isColor) { tagTon(haupt.background, mat.color); if (haupt.fog) { trueb.value = Math.max(0, Math.min(1, 1 - (haupt.fog.far - 120) / 300)); truebTon.value.copy(haupt.fog.color); } } }; m.castShadow = false; m.receiveShadow = false; g.add(m);
    }
    // wellen: [wie viele rund um die Welt, wie stark, wie spitz]
    kette({ weit: 1.22, fuss: 130, hoch: 330, tief: 240, rippen: 31, steil: 1.5, dunst: 0.12, unten: 0x9db9d2, oben: 0xaec5dc, schnee: 0.62, wellen: [[3, 1, 1.2], [7, 0.8, 1.6], [13, 0.55, 2.2], [29, 0.22, 1.5], [61, 0.08, 1]] });
    kette({ weit: 1.02, fuss: 80, hoch: 190, tief: 200, rippen: 23, steil: 1.35, dunst: 0.1, unten: 0x86aeb4, oben: 0x9dbccb, schnee: 0.9, wellen: [[2, 1, 1], [5, 0.9, 1.4], [11, 0.5, 1.8], [23, 0.2, 1.3], [47, 0.07, 1]] });
    kette({ weit: 0.8, fuss: 26, hoch: 78, tief: 170, rippen: 17, steil: 1.1, dunst: 0.12, unten: 0x6fa56a, oben: 0x7db07a, wellen: [[3, 1, 1], [5, 0.8, 1], [9, 0.5, 1.2], [19, 0.18, 1], [37, 0.06, 1]] });
    szene.add(g);
    return g;
  }

  // ---------- Tiere aus einfachen Formen ----------
  // art: reh | hirsch | hase | fuchs | schaf | kuh | storch
  var ARTEN = {
    reh: { lang: 0.95, hoch: 0.78, dick: 0.2, farbe: 0xb9824c, bauch: 0xe9d9b8, hals: 0.42, kopf: 0.14, ohr: 0.11, schwanz: 0.07, spiegel: true },
    hirsch: { lang: 1.5, hoch: 1.25, dick: 0.32, farbe: 0x8f6238, bauch: 0xcdb48c, hals: 0.62, kopf: 0.2, ohr: 0.13, schwanz: 0.1, geweih: true, spiegel: true },
    hase: { lang: 0.36, hoch: 0.17, dick: 0.11, farbe: 0xa98b66, bauch: 0xe6dccb, hals: 0.06, kopf: 0.085, ohr: 0.17, schwanz: 0.05, puschel: true, kurz: true },
    fuchs: { lang: 0.7, hoch: 0.36, dick: 0.13, farbe: 0xd8692a, bauch: 0xf6efe4, hals: 0.14, kopf: 0.12, ohr: 0.09, schwanz: 0.5, schnauze: true },
    schaf: { lang: 0.8, hoch: 0.5, dick: 0.3, farbe: 0xf2efe6, bauch: 0xf2efe6, hals: 0.12, kopf: 0.13, ohr: 0.07, schwanz: 0.05, beine: 0x2c2622, gesicht: 0x2c2622, wolle: true },
    kuh: { lang: 1.7, hoch: 1.0, dick: 0.42, farbe: 0xf4f1ea, bauch: 0xf4f1ea, hals: 0.3, kopf: 0.24, ohr: 0.12, schwanz: 0.6, flecken: 0x2e2a28, schnauze: true, tief: true },
    storch: { vogel: true }
  };
  function tier(art) {
    var A = ARTEN[art], g = new THREE.Group(), T = { g: g, art: art, beine: [], phase: Math.random() * 6 }, i;
    if (A.vogel) {            // Storch: steht auf langen roten Beinen
      BAU.netz(new THREE.SphereGeometry(0.2, 8, 6), 0xffffff, g, 0, 0.85, 0).scale.set(0.8, 0.8, 1.7);
      BAU.netz(new THREE.SphereGeometry(0.14, 6, 5), 0x1c1c1c, g, 0, 0.84, -0.26).scale.set(0.7, 0.6, 1.2);
      T.kopf = new THREE.Group(); T.kopf.position.set(0, 0.95, 0.26); g.add(T.kopf);
      BAU.walze(0.035, 0.05, 0.45, 0xffffff, T.kopf, 0, 0.2, 0.04, 6).rotation.x = 0.2;
      BAU.netz(new THREE.SphereGeometry(0.07, 7, 5), 0xffffff, T.kopf, 0, 0.44, 0.09);
      BAU.netz(new THREE.ConeGeometry(0.025, 0.3, 5), 0xe5412d, T.kopf, 0, 0.42, 0.28).rotation.x = Math.PI / 2 + 0.2;
      for (i = -1; i <= 1; i += 2) T.beine.push(BAU.walze(0.014, 0.014, 0.72, 0xe5412d, g, i * 0.07, 0.36, 0, 5));
      T.schritt = function (dt, zeit) { T.kopf.rotation.x = Math.max(0, Math.sin(zeit * 0.6 + T.phase)) * 0.9; };
      return TIERE.verschoenere(T);
    }
    var rumpf = new THREE.Group(); rumpf.position.y = A.hoch; g.add(rumpf); T.rumpf = rumpf;
    var koerper = BAU.netz(new THREE.SphereGeometry(1, 10, 8), A.farbe, rumpf); koerper.scale.set(A.dick, A.dick * (A.wolle ? 1.05 : 0.95), A.lang / 2);
    if (A.bauch !== A.farbe) BAU.netz(new THREE.SphereGeometry(1, 8, 6), A.bauch, rumpf, 0, -A.dick * 0.25, 0).scale.set(A.dick * 0.85, A.dick * 0.75, A.lang * 0.42);
    if (A.flecken) [[0.6, 0.3, 0.2], [-0.5, 0.4, -0.3], [0.2, 0.55, -0.55]].forEach(function (f) { BAU.netz(new THREE.SphereGeometry(A.dick * 0.5, 6, 5), A.flecken, rumpf, f[0] * A.dick, f[1] * A.dick, f[2] * A.lang / 2).scale.set(0.9, 0.7, 1.3); });
    if (A.spiegel) BAU.netz(new THREE.SphereGeometry(A.dick * 0.55, 6, 5), 0xffffff, rumpf, 0, A.dick * 0.1, -A.lang / 2 + A.dick * 0.25);
    // Hals und Kopf
    T.hals = new THREE.Group(); T.hals.position.set(0, A.dick * 0.4, A.lang / 2 - A.dick * 0.5); rumpf.add(T.hals);
    var neig = A.tief ? 1.25 : A.kurz ? 0.9 : 0.55;
    T.hals.rotation.x = neig;
    BAU.walze(A.dick * 0.42, A.dick * 0.6, A.hals, A.farbe, T.hals, 0, A.hals / 2, 0, 7);
    var kopf = new THREE.Group(); kopf.position.set(0, A.hals + A.kopf * 0.5, 0); kopf.rotation.x = -neig + 0.25; T.hals.add(kopf); T.kopf = kopf;
    BAU.netz(new THREE.SphereGeometry(A.kopf, 8, 6), A.gesicht || A.farbe, kopf).scale.set(0.85, 0.85, 1.25);
    if (A.schnauze) BAU.netz(new THREE.ConeGeometry(A.kopf * 0.55, A.kopf * 1.3, 6), art === 'kuh' ? 0xf0b9a8 : A.bauch, kopf, 0, -A.kopf * 0.2, A.kopf * 1.2).rotation.x = Math.PI / 2;
    BAU.netz(new THREE.SphereGeometry(A.kopf * 0.22, 5, 4), 0x1a1410, kopf, 0, -A.kopf * 0.1, A.kopf * (A.schnauze ? 1.85 : 1.2));
    for (i = -1; i <= 1; i += 2) {
      var ohr = BAU.netz(new THREE.ConeGeometry(A.ohr * 0.35, A.ohr * (art === 'hase' ? 2 : 1.2), 5), A.gesicht || A.farbe, kopf, i * A.kopf * 0.6, A.kopf * 0.85 + (art === 'hase' ? A.ohr * 0.6 : 0), -A.kopf * 0.3);
      ohr.rotation.z = -i * (art === 'hase' ? 0.15 : 0.6);
      BAU.netz(new THREE.SphereGeometry(A.kopf * 0.14, 5, 4), 0x1a1410, kopf, i * A.kopf * 0.62, A.kopf * 0.25, A.kopf * 0.75);
      if (A.geweih) {
        var st = BAU.walze(0.02, 0.03, 0.55, 0xe8dcc0, kopf, i * 0.1, A.kopf + 0.22, -0.05, 5); st.rotation.z = -i * 0.45;
        for (var z = 0; z < 3; z++) BAU.walze(0.012, 0.018, 0.22, 0xe8dcc0, kopf, i * (0.16 + z * 0.07), A.kopf + 0.22 + z * 0.14, 0.03, 4).rotation.x = 0.7;
      }
    }
    // Schwanz
    T.schwanz = new THREE.Group(); T.schwanz.position.set(0, A.dick * 0.3, -A.lang / 2 + 0.02); rumpf.add(T.schwanz);
    if (A.puschel) BAU.netz(new THREE.SphereGeometry(A.schwanz, 6, 5), 0xffffff, T.schwanz, 0, 0, -0.02);
    else if (art === 'fuchs') { var sw = BAU.netz(new THREE.ConeGeometry(0.09, A.schwanz, 6), A.farbe, T.schwanz, 0, -0.05, -A.schwanz / 2); sw.rotation.x = -Math.PI / 2 - 0.25; BAU.netz(new THREE.SphereGeometry(0.05, 5, 4), 0xffffff, T.schwanz, 0, -0.17, -A.schwanz + 0.02); }
    else BAU.walze(0.018, 0.024, A.schwanz, art === 'kuh' ? 0x2e2a28 : A.farbe, T.schwanz, 0, -A.schwanz / 2, -0.02, 5);
    // Beine
    var bh = A.hoch - A.dick * 0.5;
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (p) {
      var b = new THREE.Group(); b.position.set(p[0] * A.dick * 0.55, -A.dick * 0.4, p[1] * (A.lang / 2 - A.dick * 0.6)); rumpf.add(b);
      BAU.walze(A.dick * 0.2, A.dick * 0.13, bh, A.beine || A.farbe, b, 0, -bh / 2, 0, 6);
      T.beine.push(b);
    });
    // tempo in m/s: 0 steht (frisst ab und zu), sonst laufen oder hüpfen
    T.schritt = function (dt, zeit, tempo, frisst) {
      var huepf = art === 'hase' || art === 'reh' || art === 'hirsch';
      T.phase += dt * (tempo > 0.1 ? 4 + tempo * 2.2 : 0);
      var s = tempo > 0.1 ? Math.sin(T.phase) : 0, a = Math.min(0.9, 0.25 + tempo * 0.12);
      if (huepf && tempo > 2.5) {         // Sprunglauf: Vorder- und Hinterbeine zusammen
        T.beine[0].rotation.x = T.beine[1].rotation.x = s * a * 1.3; T.beine[2].rotation.x = T.beine[3].rotation.x = -s * a * 1.3;
        rumpf.position.y = A.hoch + Math.max(0, s) * A.hoch * 0.45; rumpf.rotation.x = -Math.cos(T.phase) * 0.22;
      } else {
        T.beine[0].rotation.x = T.beine[3].rotation.x = s * a; T.beine[1].rotation.x = T.beine[2].rotation.x = -s * a;
        rumpf.position.y = A.hoch + Math.abs(s) * 0.02; rumpf.rotation.x = 0;
      }
      var tief = frisst ? 1 : 0;
      T.tief = (T.tief || 0) + (tief - (T.tief || 0)) * Math.min(1, dt * 3);
      T.hals.rotation.x = neig + T.tief * (A.tief ? 0.5 : 1.35) + (frisst ? Math.sin(zeit * 6 + T.phase) * 0.05 : 0);
      T.schwanz.rotation.x = Math.sin(zeit * 3 + T.phase) * 0.25;
    };
    T.schritt(0, 0, 0, false);
    return TIERE.verschoenere(T);      // das schöne Modell mit Gelenken, sobald es geladen ist (js/tiere.js)
  }


  // ---------- Körniger Boden: Wiese, Wege, Sand und Straßen sehen nicht mehr aus wie glatt angemalt ----------
  // Ein kleines Rausch-Bild (einmal gemalt) wird in drei Größen über den Boden gelegt – immer an derselben Stelle der Welt,
  // egal zu welcher Form der Boden gehört. Fein = Halme und Körner, mittel = Flecken, grob = große Wolken in der Wiese.
  var kornBild = null, uhr = { value: 0 };
  function korn() {
    if (kornBild) return kornBild;
    var N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    var g = c.getContext('2d'), d = g.createImageData(N, N), zf = 77, x, y, k;
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    // weiches Rauschen, das an den Rändern nahtlos weitergeht: Gitter mit „gitter“ Feldern, dazwischen weich gemischt
    function feld(gitter) {
      var w = [], i; for (i = 0; i < gitter * gitter; i++) w.push(zuf());
      return function (px, py) {
        var u = px / N * gitter, v = py / N * gitter, i0 = Math.floor(u), k0 = Math.floor(v), fu = u - i0, fv = v - k0;
        fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv);
        function e(a, b) { return w[((b % gitter) + gitter) % gitter * gitter + ((a % gitter) + gitter) % gitter]; }
        return (e(i0, k0) * (1 - fu) + e(i0 + 1, k0) * fu) * (1 - fv) + (e(i0, k0 + 1) * (1 - fu) + e(i0 + 1, k0 + 1) * fu) * fv;
      };
    }
    var a1 = feld(64), a2 = feld(128), b1 = feld(8), b2 = feld(19), c1 = feld(5), c2 = feld(11);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      d.data[k] = 255 * Math.min(1, Math.max(0, 0.5 + (a1(x, y) - 0.5) * 0.9 + (a2(x, y) - 0.5) * 0.7 + (zuf() - 0.5) * 0.35));
      d.data[k + 1] = 255 * (b1(x, y) * 0.65 + b2(x, y) * 0.35);
      d.data[k + 2] = 255 * (c1(x, y) * 0.7 + c2(x, y) * 0.3);
      d.data[k + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    kornBild = new THREE.CanvasTexture(c);
    kornBild.wrapS = kornBild.wrapT = THREE.RepeatWrapping; kornBild.anisotropy = 4;
    return kornBild;
  }
  // macht ein Material körnig. staerke: 1 = normal, weniger für glatte Flächen (Asphalt)
  // saum (nur von NATUR.saum benutzt): { halb: [halbe Breite, halbe Tiefe], weit: Meter, kreis: true/false }
  //   = die Fläche läuft am Rand ausgefranst in die Wiese aus statt mit einer geraden Kante
  function koernig(mat, staerke, saum) {
    if (!mat || mat.userData.koernig) return mat;
    mat.userData.koernig = true;
    var st = (staerke === undefined ? 1 : staerke).toFixed(2);
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.kornBild = { value: korn() };
      if (saum) sh.uniforms.saumMass = { value: new THREE.Vector3(saum.halb[0], saum.halb[1], saum.weit) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKornOrt;' + (saum ? '\nvarying vec2 vSaumOrt;' : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKornOrt = (modelMatrix * vec4(transformed, 1.0)).xyz;' + (saum ? '\nvSaumOrt = position.xy;' : ''));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D kornBild;\nvarying vec3 vKornOrt;' + (saum ? '\nuniform vec3 saumMass;\nvarying vec2 vSaumOrt;' : ''))
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'vec2 kO = vKornOrt.xz;',
          'float kFein = texture2D(kornBild, kO * 0.61).r;',
          'float kHalm = texture2D(kornBild, kO * 0.173 + 0.31).r;',
          'float kFleck = texture2D(kornBild, kO * 0.047 + 0.63).g;',
          'float kWolke = texture2D(kornBild, kO * 0.0071 + 0.17).b;',
          'float kWolke2 = texture2D(kornBild, kO.yx * 0.0113 + 0.71).g;',
          // wie grün ist die Stelle? Nur die Wiese bekommt gelbe und dunkle Flecken, Wege und Sand nicht
          'float kGruen = smoothstep(0.03, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));',
          'float kHell = 1.0 + ' + st + ' * ((kFein - 0.5) * 0.42 + (kHalm - 0.5) * 0.30 + (kFleck - 0.5) * 0.26);',
          'diffuseColor.rgb *= kHell;',
          'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.20, 1.07, 0.66), kGruen * smoothstep(0.48, 0.74, kWolke) * 0.75);',     // trockene, gelbliche Stellen
          'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.70, 0.86, 0.72), kGruen * smoothstep(0.52, 0.26, kWolke2) * 0.80);',    // sattes, dunkles Gras
          'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.86, 1.04, 0.80), kGruen * smoothstep(0.58, 0.78, kFleck) * 0.6);'      // Klee-Flecken
        ].concat(saum ? [
          // Saum: wie weit ist es bis zum Rand der Fläche? Mit Rauschen verwackelt, damit der Rand in Buchten und Büscheln ausfranst
          saum.kreis ? 'float sD = (1.0 - length(vSaumOrt / saumMass.xy)) * min(saumMass.x, saumMass.y);'
            : 'float sD = min(saumMass.x - abs(vSaumOrt.x), saumMass.y - abs(vSaumOrt.y));',
          'float sBucht = texture2D(kornBild, kO * 0.083 + 0.27).g;',
          'float sT = sD / saumMass.z + (sBucht - 0.5) * 1.15 + (kFleck - 0.5) * 0.6 + (kHalm - 0.5) * 0.55 + (kFein - 0.5) * 0.3;',
          'diffuseColor.a *= smoothstep(0.22, 0.78, sT);',
          'diffuseColor.rgb *= mix(vec3(0.80, 0.84, 0.74), vec3(1.0), smoothstep(0.5, 1.9, sT));'        // am Rand etwas dunkler: feuchte Erde, auf die Gras wächst
        ] : []).join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'korn' + st + (saum ? (saum.kreis ? 'k' : 's') : ''); };
    mat.needsUpdate = true;
    return mat;
  }

  // Eine flache Bodenfläche (Weg, Sandplatz, kahle Stelle) mit weichem Rand: Sie wird ringsum „weit“ Meter größer gebaut
  // und läuft dort ausgefranst in die Wiese aus. x0…z1 wie auf dem Hof (die Fläche liegt flach, wird hier gedreht).
  // opt: { weit: Meter (sonst 1,1), staerke: Körnung, kreis: true = runde Fläche mit x0, z0 als Mitte und x1 = Halbmesser, z1 = Stauchung }
  function saum(eltern, x0, z0, x1, z1, farbe, y, opt) {
    opt = opt || {};
    var weit = opt.weit || 1.1, bx, bz, mx, mz, geo;
    if (opt.kreis) { bx = x1 + weit; bz = x1 * (z1 || 1) + weit; mx = x0; mz = z0; }
    else { bx = (x1 - x0) / 2 + weit; bz = (z1 - z0) / 2 + weit; mx = (x0 + x1) / 2; mz = (z0 + z1) / 2; }
    geo = new THREE.PlaneGeometry(bx * 2, bz * 2);
    var m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.9, transparent: true, depthWrite: false });
    koernig(m, opt.staerke, { halb: [bx, bz], weit: weit * 2, kreis: !!opt.kreis });
    var f = new THREE.Mesh(geo, m);
    f.position.set(mx, y, mz); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; f.castShadow = false;
    f.renderOrder = -20 + y * 100;        // vor allem anderen Durchsichtigen malen, tiefere Flächen zuerst
    eltern.add(f);
    return f;
  }

  // ---------- Bewuchs: Büsche, Grasbüschel, Blumen und dunkle Flecken im Gras ----------
  // Damit sieht ein Platz „eingewachsen“ aus. Alles wird zu ganz wenigen Formen zusammengeklebt (ein Zeichenaufruf je Form):
  //   var B = NATUR.bewuchs(saat);  B.busch(x, z, groesse);  B.halme(x, z, groesse, art);  B.blume(x, z, farbe);  B.fleck(x, z, r, farbe, deckt);
  //   B.fertig(eltern)  hängt alles ein. Nichts davon ist ein Hindernis, nichts wirft einen Schatten (das spart Dreiecke).
  var HALM_GRUEN = [[0.36, 0.62, 0.22], [0.42, 0.68, 0.26], [0.50, 0.70, 0.28], [0.33, 0.56, 0.22]];
  function bewuchs(saat) {
    var zf = saat || 11, ort = [], farbe = [], fOrt = [], fFarbe = [], buesche = [];
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    function lin(v) { return Math.pow(Math.max(0, Math.min(1, v)), 2.2); }       // Farben wie auf dem Bildschirm gemeint → so, wie die Grafikkarte rechnet
    function ecke(x, y, z, r, g, b) { ort.push(x, y, z); farbe.push(lin(r), lin(g), lin(b)); }
    // ein Busch mit richtigem Laub (die Sorte „strauch“ aus js/baeume.js); alle Büsche eines Sammlers sind ein Zeichenaufruf
    function busch(x, z, gr, y0) { buesche.push([x, (y0 || 0) - 0.04, z, (gr || 1) * (0.85 + zuf() * 0.3), 5, zuf() * 6.283]); }
    // ein Büschel Gras: ein paar spitze Halme. art: 'schilf' = hoch, schmal und dunkler (am Wasser), 'gelb' = trockenes Gras
    function halme(x, z, gr, art, y0) {
      gr = gr || 1; y0 = y0 || 0;
      var n = 3 + Math.floor(zuf() * 3), schilf = art === 'schilf', F = HALM_GRUEN[Math.floor(zuf() * HALM_GRUEN.length)], i;
      if (schilf) F = [0.30, 0.50, 0.20]; else if (art === 'gelb') F = [0.62, 0.66, 0.30];
      for (i = 0; i < n; i++) {
        var w = zuf() * 6.283, ab = zuf() * 0.2 * gr, bx = x + Math.cos(w) * ab, bz = z + Math.sin(w) * ab;
        var h = gr * (schilf ? 0.9 + zuf() * 0.7 : 0.3 + zuf() * 0.38), br = (schilf ? 0.035 : 0.05) * (0.8 + gr * 0.3), q = w + 1.57, neig = h * (schilf ? 0.12 : 0.32) * (0.4 + zuf());
        var d = 0.55 + zuf() * 0.15, t = 1.05 + zuf() * 0.25;
        ecke(bx - Math.cos(q) * br, y0, bz - Math.sin(q) * br, F[0] * d, F[1] * d, F[2] * d);
        ecke(bx + Math.cos(q) * br, y0, bz + Math.sin(q) * br, F[0] * d, F[1] * d, F[2] * d);
        ecke(bx + Math.cos(w) * neig, y0 + h, bz + Math.sin(w) * neig, Math.min(1, F[0] * t + (schilf ? 0.12 : 0)), Math.min(1, F[1] * t), F[2] * t);
      }
    }
    // eine Blume: ein dünner Stiel und eine kleine bunte Blüte (farbe als Zahl wie 0xff6fae)
    function blume(x, z, f, gr, y0) {
      gr = gr || 1; y0 = y0 || 0;
      var h = y0 + gr * (0.22 + zuf() * 0.24), r = gr * (0.07 + zuf() * 0.04), R = ((f >> 16) & 255) / 255, G = ((f >> 8) & 255) / 255, Bl = (f & 255) / 255, i;
      ecke(x - 0.012, y0, z, 0.25, 0.5, 0.2); ecke(x + 0.012, y0, z, 0.25, 0.5, 0.2); ecke(x, h, z, 0.3, 0.6, 0.24);
      // fünf Blütenblätter, die sich nach außen öffnen (vorne breiter, dazwischen Lücken), und eine gelbe Mitte
      var dreh = x * 7.3 + z * 3.1, gelb = R > 0.85 && G > 0.75 && Bl < 0.5, d0 = r * 0.32;
      for (i = 0; i < 5; i++) {
        var w0 = dreh + i * 1.2566, w1 = w0 + 0.95, hell = i % 2 ? 1 : 0.9;
        ecke(x, h - r * 0.12, z, R * 0.72, G * 0.72, Bl * 0.72); ecke(x + Math.cos(w1) * r, h + r * 0.2, z + Math.sin(w1) * r, R * hell, G * hell, Bl * hell); ecke(x + Math.cos(w0) * r, h + r * 0.2, z + Math.sin(w0) * r, R * hell, G * hell, Bl * hell);
      }
      for (i = 0; i < 3; i++) {
        var m0 = dreh + i * 2.0944, m1 = m0 + 2.0944, M = gelb ? [0.85, 0.55, 0.12] : [0.98, 0.8, 0.2];
        ecke(x, h + r * 0.3, z, M[0], M[1], M[2]); ecke(x + Math.cos(m1) * d0, h + r * 0.06, z + Math.sin(m1) * d0, M[0] * 0.85, M[1] * 0.8, M[2]); ecke(x + Math.cos(m0) * d0, h + r * 0.06, z + Math.sin(m0) * d0, M[0] * 0.85, M[1] * 0.8, M[2]);
      }
    }
    // ein Fleck im Gras (wildes dunkles Gras, Erde unter einem Baum): in der Mitte deckt er, zum Rand hin wird er durchsichtig
    function fleck(x, z, r, f, deckt, y) {
      var R = lin(((f >> 16) & 255) / 255), G = lin(((f >> 8) & 255) / 255), Bl = lin((f & 255) / 255), n = 9, i, vor = null, erst = null, dr = zuf() * 6.283;
      y = y === undefined ? 0.011 : y; deckt = deckt === undefined ? 0.5 : deckt;
      for (i = 0; i <= n; i++) {
        var p;
        if (i === n) p = erst;
        else { var w = dr + i / n * 6.283, rr = r * (0.7 + zuf() * 0.55); p = [x + Math.cos(w) * rr, z + Math.sin(w) * rr]; if (!erst) erst = p; }
        if (vor) {                                         // von oben gesehen gegen den Uhrzeigersinn, damit die Fläche nach oben schaut
          fOrt.push(x, y, z, p[0], y, p[1], vor[0], y, vor[1]);
          fFarbe.push(R, G, Bl, deckt, R, G, Bl, 0, R, G, Bl, 0);
        }
        vor = p;
      }
    }
    function fertig(eltern) {
      var teile = [];
      if (ort.length) {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
        g.computeVertexNormals(); g.computeBoundingSphere();
        var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide }));
        m.castShadow = false; m.receiveShadow = true; eltern.add(m); teile.push(m);
      }
      if (fOrt.length) {
        var g2 = new THREE.BufferGeometry();
        g2.setAttribute('position', new THREE.Float32BufferAttribute(fOrt, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(fFarbe, 4));
        g2.computeVertexNormals(); g2.computeBoundingSphere();
        var m2 = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
        m2.castShadow = false; m2.receiveShadow = true; m2.renderOrder = -19.5;        // vor den Wegen und Plätzen malen (NATUR.saum), damit kein Fleck über einem Weg liegt
        eltern.add(m2); teile.push(m2);
      }
      if (buesche.length) BAEUME.wald(buesche, { fern: true, schatten: false }).children.slice().forEach(function (b) { eltern.add(b); teile.push(b); });
      ort = []; farbe = []; fOrt = []; fFarbe = []; buesche = [];
      return teile;
    }
    return { busch: busch, halme: halme, blume: blume, fleck: fleck, fertig: fertig, zuf: zuf, dreiecke: function () { return (ort.length + fOrt.length) / 9 + buesche.length * 56; } };
  }

  // ---------- Wasser: kleine Wellen, Glitzern, zum Ufer hin flach und durchsichtig ----------
  // rand: 'band' = Bach oder Fluss (wird zu beiden Seiten flach), 'kreis' = See (wird zum Rand flach), sonst überall gleich
  function wasser(rand, opt) {
    opt = opt || {};
    var mat = new THREE.MeshStandardMaterial({ color: opt.farbe || 0x2f86c4, transparent: true, opacity: 0.9, roughness: 0.08, metalness: 0.0 });
    mat.defines = { USE_UV: '' };
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.kornBild = { value: korn() }; sh.uniforms.wasserUhr = uhr;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKornOrt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKornOrt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D kornBild;\nuniform float wasserUhr;\nvarying vec3 vKornOrt;')
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'vec2 wO = vKornOrt.xz; float wT = wasserUhr;',
          'float w1 = texture2D(kornBild, wO * 0.045 + vec2(wT * 0.012, wT * 0.007)).g;',
          'float w2 = texture2D(kornBild, wO * 0.11 - vec2(wT * 0.017, -wT * 0.011)).g;',
          'float w3 = texture2D(kornBild, wO * 0.33 + vec2(wT * 0.03, wT * 0.021)).r;',
          'float wWelle = (w1 + w2) * 0.5;',
          (rand === 'band' ? 'float wUfer = 1.0 - abs(vUv.x - 0.5) * 2.0;' : rand === 'kreis' ? 'float wUfer = 1.0 - length(vUv - 0.5) * 2.0;' : 'float wUfer = 1.0;'),
          'float wTief = smoothstep(0.0, ' + (rand === 'kreis' ? '0.16' : '0.55') + ', wUfer);',
          // schräg angeschaut spiegelt Wasser den Himmel, von oben sieht man in die dunkle Tiefe
          'vec3 wBlick = normalize(cameraPosition - vKornOrt); float wFlach = pow(1.0 - clamp(wBlick.y, 0.0, 1.0), 3.0);',
          'vec3 wFarbe = mix(vec3(0.07, 0.30, 0.36), diffuseColor.rgb, 0.55 + wWelle * 0.5);',
          'wFarbe = mix(wFarbe, vec3(0.62, 0.80, 0.93), wFlach * 0.62);',
          'wFarbe = mix(vec3(0.42, 0.62, 0.55), wFarbe, 0.35 + 0.65 * wTief);',                  // am Ufer grünlich und hell: flaches Wasser
          'wFarbe += vec3(0.9) * smoothstep(0.80, 0.92, w3 * 0.6 + wWelle * 0.5) * (0.25 + 0.5 * wFlach);',   // Glitzern
          'wFarbe += vec3(0.75) * smoothstep(0.5, 0.0, wTief) * smoothstep(0.55, 0.75, w3 + 0.15 * sin(wT * 1.3 + wO.x)) * 0.5;',   // kleine Schaumkante am Ufer
          'diffuseColor.rgb = wFarbe;',
          'diffuseColor.a *= mix(0.25, 1.0, smoothstep(0.0, ' + (rand === 'kreis' ? '0.07' : '0.3') + ', wUfer)) * (0.80 + 0.2 * wFlach);'
        ].join('\n'))
        // die Wellen kippen auch das Licht ein wenig: Die Sonne glänzt in bewegten Flecken
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4((w1 - 0.5) * 0.5, 0.0, (w2 - 0.5) * 0.5, 0.0)).xyz);');
    };
    mat.customProgramCacheKey = function () { return 'wasser' + (rand || ''); };
    return mat;
  }

  // ---------- Das Meer (js/insel.js) ----------
  // tief = Bild mit der Bodenhöhe rund um die Insel (quadratisch, breit Meter, Mitte 0/0): Danach richten sich Farbe,
  // Durchsicht und die Schaumlinien, die auf den Strand zulaufen. hoch.value = wie hoch das Wasser gerade steht.
  function meer(tief, breit, hoch) {
    var mat = new THREE.MeshStandardMaterial({ color: 0x1f78ad, transparent: true, roughness: 0.12, metalness: 0 });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.kornBild = { value: korn() }; sh.uniforms.wasserUhr = uhr; sh.uniforms.tiefBild = { value: tief }; sh.uniforms.meerHoch = hoch;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKornOrt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKornOrt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D kornBild;\nuniform sampler2D tiefBild;\nuniform float wasserUhr;\nuniform float meerHoch;\nvarying vec3 vKornOrt;')
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'vec2 wO = vKornOrt.xz; float wT = wasserUhr;',
          'float w1 = texture2D(kornBild, wO * 0.021 + vec2(wT * 0.010, wT * 0.006)).g;',
          'float w2 = texture2D(kornBild, wO * 0.083 - vec2(wT * 0.015, -wT * 0.010)).g;',
          'float w3 = texture2D(kornBild, wO * 0.31 + vec2(wT * 0.028, wT * 0.019)).r;',
          'float wWelle = (w1 + w2) * 0.5;',
          'vec4 wKarte = texture2D(tiefBild, wO / ' + breit.toFixed(1) + ' + 0.5); float wTief = max(0.0, meerHoch - wKarte.r);',
          'vec3 wBlick = normalize(cameraPosition - vKornOrt); float wFlach = pow(1.0 - clamp(wBlick.y, 0.0, 1.0), 3.0);',
          'float wT1 = smoothstep(0.0, 0.9, wTief), wT2 = smoothstep(0.7, 2.8, wTief);',
          'vec3 wFarbe = mix(vec3(0.36, 0.74, 0.66), vec3(0.09, 0.50, 0.56), wT1);',              // flach: türkis
          'wFarbe = mix(wFarbe, diffuseColor.rgb, wT2) * (0.82 + wWelle * 0.36);',               // draußen: tiefblau
          'wFarbe = mix(wFarbe, vec3(0.55, 0.76, 0.92), wFlach * 0.5);',
          'wFarbe += vec3(0.8) * smoothstep(0.80, 0.93, w3 * 0.6 + wWelle * 0.5) * (0.15 + 0.4 * wFlach);',
          // Schaum: eine Kante am Strand und zwei Wellenkämme, die herankommen und auslaufen
          'float wKamm = fract(wTief * 0.85 + wT * 0.10 + (w1 - 0.5) * 0.9);',
          'float wSchaum = smoothstep(0.86, 0.97, wKamm) * smoothstep(1.0, 0.985, wKamm) * smoothstep(1.7, 0.5, wTief) * smoothstep(0.32, 0.6, w3 + w2 * 0.3) * (1.0 - wKarte.g);',
          'wSchaum = max(wSchaum, smoothstep(0.16, 0.02, wTief + (w3 - 0.5) * 0.12) * (0.85 - 0.5 * wKarte.g));',
          'wFarbe = mix(wFarbe, vec3(0.95, 0.98, 0.98), clamp(wSchaum, 0.0, 1.0));',
          'diffuseColor.rgb = wFarbe;',
          'diffuseColor.a = max(mix(0.30, 1.0, smoothstep(0.0, 1.5, wTief)), wSchaum * 0.9) * smoothstep(0.0, 0.03, wTief);'
        ].join('\n'))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4((w1 - 0.5) * 0.5, 0.0, (w2 - 0.5) * 0.5, 0.0)).xyz);');
    };
    mat.customProgramCacheKey = function () { return 'meer' + breit; };
    return mat;
  }

  return { haufenwolken: haufenwolken, meer: meer, himmel: himmel, dunst: dunst, berge: berge, tier: tier, koernig: koernig, saum: saum, bewuchs: bewuchs, wasser: wasser, uhr: uhr };
})();
