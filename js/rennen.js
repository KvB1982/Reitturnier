// ============================================================
//  GALOPPRENNEN  -  eine Runde auf der Rennbahn gegen fuenf Gegner
//  hoch / runter = treiben oder zuruecknehmen, links / rechts = Spur wechseln,
//  tippen oder Leertaste = anfeuern.  Die Ausdauer muss bis ins Ziel reichen!
// ============================================================
WELTEN.rennen = (function () {
  'use strict';
  var L = 160, R = 42, W = 8;                 // Gerade, Kurvenradius (Bahnmitte), halbe Bahnbreite
  var RUNDE = 2 * L + 2 * Math.PI * R, START = 30;
  var STUFE = { sehrleicht: 0.9, leicht: 0.94, mittel: 0.975, schwer: 1.0 };
  var NAMEN = ['Lotte auf Pfeil', 'Mia auf Komet', 'Emma auf Sturmwind', 'Paula auf Rakete', 'Greta auf Wolke'];
  var FELLE = ['fuchs', 'rappe', 'schimmel', 'dunkel', 'falbe'];
  var gebaut = false, szene, kamera, sonne, opt = {}, feld = [], ich = null;
  var modus = 'aus', uhr = 0, einlauf = [], stopp = null, fertigZeit = 0, stadion = null, startbox = null, zeit = 0;

  // Punkt auf der Bahn: u = Strecke entlang der Bahnmitte, ab = Abstand von der Mitte nach aussen
  function bahn(u, ab, ziel) {
    u = ((u % RUNDE) + RUNDE) % RUNDE;
    var r = R + ab, a;
    if (u < L) { ziel.x = -L / 2 + u; ziel.z = r; ziel.kurs = Math.PI / 2; ziel.kurve = false; }
    else if (u < L + Math.PI * R) { a = (u - L) / R; ziel.x = L / 2 + Math.sin(a) * r; ziel.z = Math.cos(a) * r; ziel.kurs = Math.atan2(Math.cos(a), -Math.sin(a)); ziel.kurve = true; }
    else if (u < 2 * L + Math.PI * R) { ziel.x = L / 2 - (u - L - Math.PI * R); ziel.z = -r; ziel.kurs = -Math.PI / 2; ziel.kurve = false; }
    else { a = (u - 2 * L - Math.PI * R) / R; ziel.x = -L / 2 - Math.sin(a) * r; ziel.z = -Math.cos(a) * r; ziel.kurs = Math.atan2(-Math.cos(a), Math.sin(a)); ziel.kurve = true; }
    return ziel;
  }
  // Die Bahn ist ein Band aus kurzgemähtem Gras: helle und dunkle Streifen vom Mähen, innen am Geländer von vielen Hufen braun getreten
  function baueBahn() {
    var ort = [], far = [], ind = [], N = Math.round(RUNDE / 3), Q = 10, p = {}, F = new THREE.Color(), braun = new THREE.Color(0x9a8350), zf = FORMEN.zufall(3);
    for (var i = 0; i <= N; i++) for (var k = 0; k <= Q; k++) {
      var u = i / N * RUNDE, ab = -W - 0.3 + k / Q * (2 * W + 0.6); bahn(u === RUNDE ? 0 : u, ab, p); ort.push(p.x, 0.03, p.z);
      F.set(Math.floor(i / 4) % 2 ? 0xa2dc6c : 0x64a43e); F.lerp(braun, (k < 5 ? 0.42 * (1 - k / 5) : 0) + zf() * 0.07); far.push(F.r, F.g, F.b);
      if (i < N && k < Q) { var a = i * (Q + 1) + k; ind.push(a, a + 1, a + Q + 1, a + 1, a + Q + 2, a + Q + 1); }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(far, 3)); g.setIndex(ind);
    var nor = new Float32Array(ort.length); for (i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    var m = new THREE.Mesh(g, NATUR.koernig(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.9)); m.receiveShadow = true; szene.add(m);
  }
  // Rennbahn-Geländer: ein weißes Rohr auf schrägen Stützen, in vier Stücken
  function baueGelaender() {
    var S = [0, 1, 2, 3].map(function () { return FORMEN.Kleber(); }), p = {}, q = {}, f = {}, N = Math.round(RUNDE / 4);
    [-1, 1].forEach(function (s) {
      for (var i = 0; i < N; i++) {
        bahn(i / N * RUNDE, s * (W + 0.35), p); bahn((i + 1) / N * RUNDE, s * (W + 0.35), q); bahn(i / N * RUNDE, s * (W + 0.75), f);
        var K = S[(p.x > 0 ? 1 : 0) + (p.z > 0 ? 2 : 0)];
        K.farbe(0xfbfaf5).stab([p.x, 1.12, p.z], [q.x, 1.12, q.z], 0.075, 7).stab([f.x, 0, f.z], [f.x, 0.72, f.z], 0.045, 6).stab([f.x, 0.72, f.z], [p.x, 1.08, p.z], 0.045, 6);
      }
    });
    S.forEach(function (K) { szene.add(K.netz()); });
  }

  function baue() {
    var zuf = FORMEN.zufall(11), i, w, x, z, PI = Math.PI, zx = -L / 2 + START;      // zx = hier ist das Ziel (und der Start)
    szene = new THREE.Scene();
    sonne = BAU.licht(szene, { schatten: 45, nebelNah: 130, nebelFern: 460, bodenLicht: 0xa8b078 });
    kamera = REITEN.neueKamera();
    baueHimmel(szene); szene.add(baueWiese(520, 0x7fae4e));
    baueBahn(); baueGelaender();
    var K = FORMEN.Kleber(), B = NATUR.bewuchs(17);

    // Ziellinie im Schachbrett, darüber der Zielbogen, innen der runde Zielspiegel und das Zielrichterhaus
    for (i = 0; i < 2; i++) for (var r = 0; r < 20; r++) K.farbe((i + r) % 2 ? 0x22262e : 0xffffff).flaeche([[zx + i * 0.4 - 0.4, 0.05, R - W + r * 0.8 + 0.8], [zx + i * 0.4, 0.05, R - W + r * 0.8 + 0.8], [zx + i * 0.4, 0.05, R - W + r * 0.8], [zx + i * 0.4 - 0.4, 0.05, R - W + r * 0.8]]);
    [R - W - 1.3, R + W + 1.3].forEach(function (pz) {
      K.farbe(0xd9cfb8).kasten(0.9, 0.5, 0.9, zx, 0.25, pz, 0.03).farbe(0xf7f3e8).kasten(0.5, 7.2, 0.5, zx, 3.9, pz, 0.03).farbe(0xb8322a);
      for (i = 0; i < 4; i++) K.kasten(0.53, 0.55, 0.53, zx, 1.3 + i * 1.5, pz, 0.03);
      K.farbe(0xe2b23c).kugel(0.3, zx, 7.75, pz, 1, 1, 1, 12, 8);
    });
    K.farbe(0xf7f3e8).kasten(0.3, 1.5, 2 * W + 2.6, zx, 6.6, R, 0.03).farbe(0xb8322a).kasten(0.36, 0.14, 2 * W + 2.6, zx, 7.4, R).kasten(0.36, 0.14, 2 * W + 2.6, zx, 5.82, R).farbe(0xffffff);
    [-1, 1].forEach(function (s) { K.an({ x: zx + s * 0.16, y: 6.6, z: R, dy: s * PI / 2 }, function () { K.schild('ZIEL', 5.2, 1.3, 0, 0, 0.02).schild('hof', 5.0, 0.62, -5.4, 0, 0.02).schild('hof', 5.0, 0.62, 5.4, 0, 0.02); }); });
    K.an({ x: zx, z: R - W - 7.5 }, function () { klebeRichterturm(K); });
    // Hecke und Blumenbeet innen am Ziel, gegenüber der Tribüne
    for (i = 0; i < 74; i++) {
      x = zx - 14 + i * 0.62; if (Math.abs(x - zx) < 1.2) continue;
      K.farbe(0x3c7a36, 0.85 + zuf() * 0.3).knubbel(0.5, x, 0.4, R - W - 2.6, 0.3, 0, 1.05, i);
      for (var bl = 0; bl < 4; bl++) FORMEN.bluete(K, x + zuf() * 0.6, 0.2 + zuf() * 0.14, R - W - 1.45 - zuf() * 0.6, 0.12, [[0xe5412d, 0xffffff], [0xffd23a, 0xf58a1f], [0xe667b4, 0xffffff]][Math.floor(i / 6) % 3][zuf() < 0.7 ? 0 : 1]);
    }
    // weiße Zelte neben der Tribüne, dazwischen Wimpel
    var tx = zx + 6, tz = R + W + 5, FA = [0xe5412d, 0xffd23a, 0x1f6fd0, 0xffffff, 0x27ae60];
    for (i = 0; i < 4; i++) {
      x = tx + 44 + i * 6.5; klebeZelt(K, x, tz + 3, 0, 4.4, 4.4, 2.6, [0xb8322a, 0x1d6b45, 0x1f3a73, 0xe0a030][i]);
      K.farbe(0x9a6b3f).kasten(3.4, 0.08, 0.8, x, 0.95, tz + 1.4).farbe(0xfbf7ec).kasten(3.3, 0.8, 0.7, x, 0.5, tz + 1.4);
      for (var v = 0; v < 7; v++) K.farbe([0xe5412d, 0xffd23a, 0x7fb452, 0xf58a1f][(v + i) % 4]).kugel(0.13, x - 1.35 + v * 0.45, 1.1, tz + 1.35, 1, 0.9, 1, 8, 5);
      if (i) klebeWimpel(K, [x - 6.5 + 2.2, 2.7, tz + 0.7], [x - 2.2, 2.7, tz + 0.7], 0.35, FA);
    }
    szene.add(K.netz(null, true));
    // Entfernungsschilder: rot-weiße Pfosten mit runder Tafel
    [400, 300, 200, 100].forEach(function (m) {
      var p = bahn(START + RUNDE - m, -W - 1.9, {}), S = FORMEN.Kleber(), g = new THREE.Group();
      for (var s = 0; s < 5; s++) S.farbe(s % 2 ? 0xffffff : 0xc8372d).walze(0.075, 0.075, 0.42, 0, s * 0.42, 0, 9);
      S.farbe(0xc8372d).an({ y: 2.65, dx: PI / 2 }, function () { S.dreh([[0, -0.05], [0.72, -0.05], [0.72, 0.05], [0, 0.05]], 28, 0, 0, 0, true); }).farbe(0xffffff).scheibe('weiss', 0.62, 0, 2.65, 0.06, 26).an({ dy: PI }, function () { S.scheibe('weiss', 0.62, 0, 2.65, 0.06, 26); });
      g.add(S.netz());
      [0, PI].forEach(function (d) { var t = BAU.tafel(m + ' m', 0.42, { grund: null, rand: 4, farbe: '#1f3a93', schrift: 80 }); t.position.set(0, 2.65, d ? -0.075 : 0.075); t.rotation.y = d; g.add(t); });
      g.position.set(p.x, 0, p.z); g.rotation.y = p.kurs + PI; szene.add(g);
    });
    // Startmaschine: sechs Boxen nebeneinander. Wenn alle losgelaufen sind, wird sie weggefahren.
    var M = FORMEN.Kleber();
    for (i = 0; i <= 6; i++) {
      z = -W + 0.5 + i * 2.2;
      M.farbe(0x1d6b45).kasten(3.3, 0.16, 0.14, -0.9, 2.25, z).farbe(0xf2eee2).kasten(3.1, 0.72, 0.16, -0.9, 1.1, z, 0.06).farbe(0x1d6b45);
      [0.7, -2.5].forEach(function (q) { M.kasten(0.16, 2.3, 0.16, q, 1.15, z); });
      M.farbe(0x2a2d33).an({ x: -0.9, y: 0.16, z: z, dx: PI / 2 }, function () { M.walze(0.16, 0.16, 0.12, 0, -0.06, 0, 10); });
      if (i < 6) M.farbe(0xffffff).kasten(0.1, 0.52, 0.52, 0.72, 2.75, z + 1.1).an({ x: 0.78, y: 2.75, z: z + 1.1, dy: PI / 2 }, function () { M.schild('nr' + (i + 1), 0.48, 0.48, 0, 0, 0); }).an({ x: 0.66, y: 2.75, z: z + 1.1, dy: -PI / 2 }, function () { M.schild('nr' + (i + 1), 0.48, 0.48, 0, 0, 0); });
    }
    M.farbe(0x1d6b45).kasten(0.2, 0.22, 13.4, 0.7, 2.4, -W + 7.1).kasten(0.2, 0.22, 13.4, -2.5, 2.4, -W + 7.1);
    startbox = M.netz(); startbox.position.set(zx, 0, R); szene.add(startbox);

    // Tribüne mit Zuschauern (js/stadion.js)
    stadion = baueStadion({ ecken: false, titel: 'RENNBAHN SONNENTAL', masse: { reihen: 4 }, tribuenen: [[54, tx, tz, 0]] });
    szene.add(stadion.gruppe);

    // Innenfeld: Teich mit Schilf und Seerosen
    var ufer = new THREE.Mesh(new THREE.CircleGeometry(15.2, 36), NATUR.koernig(new THREE.MeshLambertMaterial({ color: 0x9c9258 }), 1.2)); ufer.rotation.x = -PI / 2; ufer.position.set(10, 0.0, -2); ufer.scale.set(1.75, 1, 1); ufer.receiveShadow = true; szene.add(ufer);
    var teich = new THREE.Mesh(new THREE.CircleGeometry(14.3, 40), NATUR.wasser('kreis')); teich.rotation.x = -PI / 2; teich.position.set(10, 0.05, -2); teich.scale.set(1.75, 1, 1); szene.add(teich);
    for (i = 0; i < 150; i++) { w = zuf() * 6.28; var br = 13.7 + zuf() * 2; if (Math.sin(w * 2 + 1) > -0.35) B.halme(10 + Math.cos(w) * br * 1.75, -2 + Math.sin(w) * br, 1.2 + zuf() * 0.7, 'schilf'); }
    // Gras und Blumen am Geländer, Blumeninseln im Innenfeld
    var p = {};
    for (i = 0; i < 1300; i++) { bahn(zuf() * RUNDE, (zuf() < 0.5 ? -1 : 1) * (W + 0.95 + zuf() * zuf() * 3), p); if (p.z > 0 && Math.abs(p.x - tx) < 38 && p.z > R) continue; if (i % 4) B.halme(p.x, p.z, 0.55 + zuf() * 0.5); else B.blume(p.x, p.z, [0xffffff, 0xffd23a, 0xf28ab8, 0xe5412d][i % 16 / 4], 1.4); }
    for (i = 0; i < 9; i++) { x = -78 + zuf() * 156; z = -26 + zuf() * 40; if (Math.hypot((x - 10) / 1.75, z + 2) < 19) continue; var fb = [0xffffff, 0xffd23a, 0xe5412d, 0x9b7be0][i % 4]; for (var k2 = 0; k2 < 46; k2++) { w = zuf() * 6.28; var rb = Math.sqrt(zuf()) * 4; if (k2 % 3) B.blume(x + Math.cos(w) * rb, z + Math.sin(w) * rb, fb, 1.6); else B.halme(x + Math.cos(w) * rb, z + Math.sin(w) * rb, 1); } }
    // Bäume innen locker, außen ein Wald mit Lücken, davor Büsche
    var baeume = [];
    function baum(bx, bz, gr, art) { baeume.push([bx, 0, bz, gr, art]); if (art < 4) B.fleck(bx, bz, 2.4 * gr, 0x4a6b33, 0.5); }
    for (i = 0; i < 26; i++) { x = -76 + zuf() * 152; z = -24 + zuf() * 40; if (Math.hypot((x - 10) / 1.75, z + 2) > 18 && Math.hypot(x - zx, z - 26) > 9) baum(x, z, 0.8 + zuf() * 0.6, i % 3 === 0 ? 4 : zuf() < 0.25 ? 1 : 0); }
    for (i = 0; i < 250; i++) {
      w = zuf() * PI * 2; var rr = 1.12 + zuf() * 0.7; x = Math.cos(w) * (L / 2 + R + W) * rr; z = Math.sin(w) * (R + W + 16) * rr * 1.25;
      if (z > R + W && x > tx - 44 && x < tx + 72 && z < R + W + 22) continue;
      baum(x, z, 1 + zuf() * 0.9, i % 3 === 0 ? 4 : i % 11 === 0 ? 3 : zuf() < 0.35 ? 1 : 0);
    }
    B.fertig(szene);
    // nah an der Bahn die schönen Bäume, weiter weg die einfachen
    function nah(b) { return Math.hypot(Math.max(0, Math.abs(b[0]) - L / 2), b[2]) < R + W + 12; }
    szene.add(BAEUME.wald(baeume.filter(nah), { stuecke: 6, fern: false })); szene.add(BAEUME.wald(baeume.filter(function (b) { return !nah(b); }), { stuecke: 6, fern: true, schatten: false }));
    // Gegner
    for (var g = 0; g < 5; g++) {
      var tier = HERDE.bauePferd({ fell: FELLE[g], saat: 20 + g });
      var o = KERN.zufallsOutfit('maedchen');
      REITEN.reiterAuf(tier, o, 'rennsitz');
      tier.setzeSattel(true, o.jacke);
      szene.add(tier.wurzel);
      feld.push({ tier: tier, ki: true, name: NAMEN[g] });
    }
    ich = { tier: KERN.pferd, ki: false, name: '' };
    feld.push(ich);
    gebaut = true;
  }

  function neuesRennen() {
    var faktor = STUFE[KERN.gegnerStufe()] || 0.95;
    var def = opt.pferd && opt.pferd.def ? opt.pferd.def : { tempo: 4, ausdauer: 4 };
    var laune = opt.pferd ? 0.94 + 0.06 * opt.pferd.laune : 1;
    var spuren = [0, 1, 2, 3, 4, 5].sort(function () { return Math.random() - 0.5; });
    feld.forEach(function (h, i) {
      var tempo = h.ki ? 2.5 + Math.random() * 2.5 : def.tempo, ausdauer = h.ki ? 2.5 + Math.random() * 2.5 : def.ausdauer;
      h.top = (15.2 + tempo * 0.45) * (h.ki ? faktor : laune);
      h.frei = h.top * 0.83;
      h.dauer = 8 + ausdauer * 1.7;                      // Sekunden voller Spurt
      h.kraft = 1; h.v = 0; h.u = START; h.ab = -W + 1.6 + spuren[i] * 2.2; h.phase = Math.random() * 6; h.imZiel = false; h.zielZeit = 0;
      h.spurt = h.dauer * h.top * (0.7 + Math.random() * 0.5);     // so viele Meter vor dem Ziel legt der Gegner los
      h.wunsch = h.frei; h.schub = 0; h.zielAb = h.ab; h.fehlstart = 0.1 + Math.random() * 0.35;
    });
    ich.name = KERN.spieler().name + (opt.pferd ? ' auf ' + opt.pferd.name : '');
    KERN.pferd.setzeOutfit(REITEN.outfitMit(opt.pferd));
    KERN.pferd.setzeAuszeichnung(false);
    KERN.pferd.setzeReiterin(true);
    szene.add(KERN.pferd.wurzel);
    uhr = 0; einlauf = []; fertigZeit = 0;
    kamera.userData.sprung = true;
    modus = 'start';
    feld.forEach(function (h) { stelle(h, 0, 0.016); });
    startbox.visible = true;
    if (stopp) stopp();
    stopp = REITEN.countdown(function () { modus = 'rennen'; });
    document.body.className = 'im-welt welt-rennen mit-lenken mit-tempo';
    KERN.setzeAktion('📣 Anfeuern');
  }

  var p = {}, k = { x: 0, y: 0, z: 0, kurs: 0, luft: 0 };
  function stelle(h, dt, tick) {
    bahn(h.u, h.ab, p);
    var w = h.tier.wurzel;
    w.position.set(p.x, 0, p.z);
    w.rotation.y = p.kurs;
    var st = Math.min(1, h.v / 9);
    h.tier.koerper.position.y = GANGART.an ? 0 : Math.abs(Math.sin(h.phase * 0.5)) * 0.07 * st;
    if (h.ki) h.tier.bewege(h.v > 0.3 ? 'galopp' : 'steh', h.phase, st, -1, tick);
    else { h.tier.setzeGang('galopp'); h.tier.koerper.rotation.x = 0; h.tier.koerper.rotation.z = 0; h.tier.bewege(h.phase, st, -1, zeit); }
  }

  function schritt(dt, z) {
    zeit = z;
    if (modus === 'aus') return;
    var laeuft = modus === 'rennen' || modus === 'ziel';
    if (laeuft) uhr += dt;
    var ziel = START + RUNDE;
    feld.forEach(function (h) {
      if (!laeuft) { stelle(h, dt, dt); return; }
      var rest = ziel - h.u;
      // Wunschtempo
      if (h.imZiel) h.wunsch = 4;
      else if (h.ki) {
        if (uhr < h.fehlstart) h.wunsch = 0;
        else h.wunsch = rest < h.spurt ? h.top : h.frei * (0.97 + 0.03 * Math.sin(zeit * 0.5 + h.spurt));
      } else {
        var gas = REITEN.gas();
        h.wunsch = Math.max(8, Math.min(h.top, h.wunsch + gas * 5 * dt));
        h.schub = Math.max(0, h.schub - dt);
      }
      var max = h.kraft > 0 ? h.top + (h.schub > 0 ? 1.0 : 0) : h.frei * 0.92;
      var soll = Math.min(h.wunsch + (h.schub > 0 ? 1.0 : 0), max);
      // Ausdauer
      if (!h.imZiel) {
        if (h.v > h.frei) h.kraft = Math.max(0, h.kraft - Math.pow((h.v - h.frei) / (h.top - h.frei), 1.4) * dt / h.dauer);
        else h.kraft = Math.min(1, h.kraft + 0.012 * dt);
      }
      // Vordermann: nicht durch ein anderes Pferd hindurch
      var blockiert = false;
      feld.forEach(function (a) {
        if (a === h) return;
        var du = a.u - h.u;
        if (du > 0 && du < 3.6 && Math.abs(a.ab - h.ab) < 1.5) { soll = Math.min(soll, a.v * 0.98); blockiert = true; }
      });
      h.v += Math.max(-9 * dt, Math.min(6.5 * dt, soll - h.v));
      // Spur
      var seit = 0;
      if (h.ki) {
        if (blockiert && !h.imZiel) h.zielAb = Math.min(W - 1.4, h.ab + 2.2);
        else if (!blockiert && h.zielAb > -W + 1.6) {
          var innenFrei = true;
          feld.forEach(function (a) { if (a !== h && Math.abs(a.u - h.u) < 6 && a.ab < h.ab - 0.4 && a.ab > h.ab - 3.4) innenFrei = false; });
          if (innenFrei) h.zielAb = Math.max(-W + 1.6, h.zielAb - 0.8 * dt);
        }
        seit = Math.max(-1, Math.min(1, (h.zielAb - h.ab) * 2));
      } else seit = -REITEN.lenkung();
      var neuAb = Math.max(-W + 1.3, Math.min(W - 1.3, h.ab + seit * 3.2 * dt * Math.min(1, h.v / 6)));
      var frei = true;
      feld.forEach(function (a) { if (a !== h && Math.abs(a.u - h.u) < 3.4 && Math.abs(a.ab - neuAb) < 1.5 && Math.abs(a.ab - neuAb) < Math.abs(a.ab - h.ab)) frei = false; });
      if (frei) h.ab = neuAb;
      // vorwaerts: in der Kurve ist der Weg aussen laenger
      bahn(h.u, h.ab, p);
      var weg = h.v * dt;
      h.u += weg * (p.kurve ? R / (R + h.ab) : 1);
      var alt = h.phase;
      h.phase += weg * Math.PI * 2 / 5.2;
      if (!h.ki && h.v > 1) KERN.galoppTon(alt, h.phase, Math.min(1, h.v / 9));
      if (!h.imZiel && h.u >= ziel) {
        h.imZiel = true; h.zielZeit = uhr;
        einlauf.push(h);
        if (!h.ki) { modus = 'ziel'; fertigZeit = 0; KERN.klang('ziel'); KERN.applaus(3, 0.2); KERN.meldung(einlauf.length + '. Platz!', einlauf.length === 1 ? 'perfekt' : einlauf.length <= 3 ? 'gut' : 'knapp'); }
      }
      stelle(h, dt, dt);
    });
    // Kamera hinter dem eigenen Pferd
    bahn(ich.u, ich.ab, p);
    k.x = p.x; k.z = p.z; k.kurs = p.kurs;
    REITEN.folge(kamera, k, dt, { hinten: 9.5, hoch: 4.6, vor: 8 });
    sonne.folge(p.x, 0, p.z);
    // Die Zuschauer freuen sich: beim Vorbeireiten ein bisschen, auf den letzten Metern richtig
    if (Math.abs(p.x + L / 2 - START) < 90 && p.z > 0) stadion.jubel(modus === 'ziel' || ziel - ich.u < 120 ? 1 : 0.3, 0.6);
    stadion.bewege(dt, zeit);
    if (startbox.visible && ich.u > START + 45) startbox.visible = false;
    // Anzeige
    var rang = feld.slice().sort(function (a, b) { return (b.imZiel ? 1e6 - b.zielZeit : b.u) - (a.imZiel ? 1e6 - a.zielZeit : a.u); });
    var platz = rang.indexOf(ich) + 1;
    KERN.setzeHud(REITEN.kachel('Platz', platz + ' / 6', 'gross2') + REITEN.kachel('Noch', Math.max(0, Math.round(ziel - ich.u)) + ' m') +
      REITEN.kachel('Tempo', Math.round(ich.v * 3.6) + ' km/h') + REITEN.kachel('Ausdauer', REITEN.messer(ich.kraft), ich.kraft < 0.2 ? 'warn' : ''));
    if (modus === 'ziel') {
      fertigZeit += dt;
      if (fertigZeit > 3.2) zeigeErgebnis(rang);
    }
  }

  function zeigeErgebnis(rang) {
    modus = 'fertig';
    var platz = rang.indexOf(ich) + 1;
    TERMINE.erlebt('training'); STAND.merke('rennen', platz, true);
    var lohn = STAND.belohne(PREISGELD.rennen[platz - 1] || 4, 'Galopprennen');
    if (platz === 1) KERN.klang('fanfare');
    KERN.setzeAktion(null);
    KERN.zeigeKarte('mitte', '<div class="klein">Galopprennen</div><h2>' + (platz === 1 ? '🏆 Gewonnen!' : platz + '. Platz') + '</h2>' +
      '<div class="details">Zeit: <b>' + ich.zielZeit.toFixed(1) + ' s</b>' + (ich.kraft <= 0.01 ? '<br>Tipp: Teil dir die Ausdauer ein und treibe erst auf der Zielgeraden richtig.' : '') + '</div>' +
      REITEN.tabelle(rang.map(function (h) { return { name: h.name, wert: h.imZiel ? h.zielZeit.toFixed(1) + ' s' : '…', ich: !h.ki }; }), 'Zeit') + lohn,
      [{ text: 'Nochmal', aktion: function () { KERN.schliesseKarte(); neuesRennen(); } },
       { text: REITEN.heimText(opt), klasse: 'zweit', aktion: function () { REITEN.heim(opt, { art: 'rennen', platz: platz }); } }]);
  }

  var API = {
    name: '🏁 Galopprennen',
    hufBoden: 'gras',            // die Rennbahn ist aus Gras: so klingen die Hufe
    text: 'Eine Runde auf der Rennbahn gegen fünf Gegner. <b>↑ ↓</b> treiben oder zurücknehmen, <b>← →</b> die Spur wechseln, <b>Leertaste</b> anfeuern. Innen ist der Weg kürzer. Teil dir die Ausdauer gut ein!<br><b>iPad / iPhone:</b> hoch / runter und links / rechts wischen, tippen feuert an.',
    knopf: '🏁 Rennen starten',
    start: function (o) {
      opt = o || {};
      if (!gebaut) baue();
      API.szene = szene; API.kamera = kamera;
      KERN.betrete(API);
      neuesRennen();
    },
    schritt: schritt,
    aktion: function () {
      if (modus !== 'rennen' || ich.schub > 0 || ich.kraft <= 0.05) return;
      ich.schub = 1.3; ich.kraft = Math.max(0, ich.kraft - 0.05);
      ich.wunsch = Math.min(ich.top, ich.wunsch + 1.5);
      KERN.ton(700, 0.08, 'triangle', 0.15);
    },
    tipp: function () { API.aktion(); },
    zurueck: function () { if (stopp) stopp(); modus = 'aus'; REITEN.heim(opt, null); },
    verlaesst: function () { if (stopp) stopp(); modus = 'aus'; },
    zustand: function () { return { modus: modus, ich: ich, feld: feld, uhr: uhr }; }
  };
  return API;
})();
