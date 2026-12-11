// ============================================================
//  NATUR  -  Himmel, Wolken, Sonne, Vögel, Berge und wilde Tiere
//  für den Ausritt und den Pferdehof.
// ============================================================
var NATUR = (function () {
  'use strict';
  var weiss = new THREE.Color(0xffffff), hf = new THREE.Vector3();

  // ---------- Himmel: Kuppel mit Farbverlauf, Sonne, ziehende Wolken, Vogelschwärme ----------
  // opt: { wolken: Anzahl, voegel: Anzahl der Schwärme, hoch: Flughöhe der Vögel }
  function himmel(szene, opt) {
    opt = opt || {};
    var H = { wolken: [], voegel: [], ruf: 6 }, i, k;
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
    // Wolken: flache Haufen aus Kugeln
    H.wolkenMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    var kugel = new THREE.SphereGeometry(1, 9, 6), zf = 5;
    function zuf() { zf = (zf * 16807) % 2147483647; return zf / 2147483647; }
    for (i = 0; i < (opt.wolken === undefined ? 16 : opt.wolken); i++) {
      var w = new THREE.Group(), n = 4 + Math.floor(zuf() * 4), gr = 38 + zuf() * 50;
      for (k = 0; k < n; k++) {
        var b = new THREE.Mesh(kugel, H.wolkenMat);
        b.position.set((k - n / 2) * gr * 0.62 + zuf() * 10, zuf() * gr * 0.16, (zuf() - 0.5) * gr * 0.7);
        b.scale.set(gr * (0.6 + zuf() * 0.5), gr * (0.3 + zuf() * 0.16), gr * (0.5 + zuf() * 0.4));
        w.add(b);
      }
      w.userData = { x: (zuf() - 0.5) * 2400, z: (zuf() - 0.5) * 2400, y: 230 + zuf() * 190, v: 2.5 + zuf() * 3 };
      szene.add(w); H.wolken.push(w);
    }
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
      H.wolkenMat.color.copy(szene2.background).lerp(weiss, 0.8).multiplyScalar(0.35 + 0.65 * hell);
      if (L) {
        hf.copy(L.ri).normalize();
        H.sonne.position.set(kp.x + hf.x * 1300, kp.y + hf.y * 1300, kp.z + hf.z * 1300);
        var nacht = hell < 0.5, trueb = typeof WETTER !== 'undefined' && STAND.daten.wetter !== 'sonne';
        H.sonne.material.opacity = trueb ? 0.25 : 1; H.sonne.scale.setScalar(nacht ? 150 : 330);
        H.sonne.material.color.setHex(nacht ? 0xdfe8ff : 0xffffff);
      }
      H.wolken.forEach(function (w) {
        var u = w.userData;
        u.x += u.v * dt; if (u.x > 1200) u.x -= 2400;
        w.position.set(kp.x * 0.6 + u.x, u.y, kp.z * 0.6 + u.z);
      });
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
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, side: THREE.DoubleSide });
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
      var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; g.add(m);
    }
    // wellen: [wie viele rund um die Welt, wie stark, wie spitz]
    kette({ weit: 1.22, fuss: 130, hoch: 330, tief: 240, rippen: 31, steil: 1.5, unten: 0x93a9c4, oben: 0xa9b9cf, schnee: 0.62, wellen: [[3, 1, 1.2], [7, 0.8, 1.6], [13, 0.55, 2.2], [29, 0.22, 1.5], [61, 0.08, 1]] });
    kette({ weit: 1.02, fuss: 80, hoch: 190, tief: 200, rippen: 23, steil: 1.35, unten: 0x6f8fa0, oben: 0x8ba0b4, schnee: 0.9, wellen: [[2, 1, 1], [5, 0.9, 1.4], [11, 0.5, 1.8], [23, 0.2, 1.3], [47, 0.07, 1]] });
    kette({ weit: 0.8, fuss: 26, hoch: 78, tief: 170, rippen: 17, steil: 1.1, unten: 0x5d9a55, oben: 0x6c9f74, wellen: [[3, 1, 1], [5, 0.8, 1], [9, 0.5, 1.2], [19, 0.18, 1], [37, 0.06, 1]] });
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
      return T;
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
    return T;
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

  return { himmel: himmel, berge: berge, tier: tier, koernig: koernig, saum: saum, wasser: wasser, uhr: uhr };
})();
