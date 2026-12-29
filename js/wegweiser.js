// ============================================================
//  WEGWEISER  -  „Wo muss ich hin?“ (seit 29.12.2026)
//  Kristian: „man weiß nicht so genau, wo man hinmuss, was wann wo passiert, und wie man die Aktion startet“.
//  Im Kalender auf „🧭 Zeig mir den Weg“ tippen: Vor den Füßen schwebt ein goldener Pfeil, er folgt den Wegen auf dem Hof
//  (Netz der Hofkinder) und den Straßen und Waldwegen im Land (Netz vom Navi im Auto, js/autofahren.js).
//  Über dem Ziel hüpft eine goldene Spitze. Ist man da, sagt das Spiel, wie es losgeht, und der Pfeil verschwindet.
//  Gerechnet wird immer in Land-Metern, auch auf dem Hof (Hof-z = Land-z + LAND.DZ).
// ============================================================
var WEGWEISER = (function () {
  var ziel = null, weg = null, netz = null, teile = null, neuIn = 0, zeit = 0, rest = 0, kursJetzt = 0;
  var VORAUS_HOF = 5, VORAUS = 16,        // so weit schaut der Pfeil auf dem Weg voraus (Meter)
    DA = 6,                               // so nah am Ziel ist man „da“
    ABWEG = 24;                           // weiter weg vom Weg: neuen Weg suchen
  // Hier kommt man vom Hof ins Land: Punkt im Netz der Hofkinder und der Punkt draußen (Hof-Meter)
  var TORE = [['suedTor', [0, 63]], ['zufahrt', [23, -33]]];

  function weit(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function laenge(p) { var s = 0; for (var i = 1; i < p.length; i++) s += weit(p[i - 1], p[i]); return s; }
  function land(p) { return [p[0], p[1] - LAND.DZ]; }

  // ---------- Wege suchen ----------
  function naheKnoten(p) {
    var K = HOFKINDER.knoten, b = null, bw = 1e9;
    for (var n in K) { var w = weit(p, K[n]); if (n !== 'draussen' && w < bw) { bw = w; b = n; } }
    return b;
  }
  // Auf dem Hof: von Punkt zu Punkt (Hof-Meter), nahe Ziele geradeaus
  function hofWeg(a, b) {
    if (weit(a, b) < 16) return [a, b];
    var r = HOFKINDER.route(naheKnoten(a), naheKnoten(b)).map(function (n) { return HOFKINDER.knoten[n]; });
    if (r.length > 1 && weit(a, r[1]) < weit(r[0], r[1])) r.shift();                              // nicht erst ein Stück zurück
    if (r.length > 1 && weit(b, r[r.length - 2]) < weit(r[r.length - 1], r[r.length - 2])) r.pop();
    return [a].concat(r, [b]);
  }
  // Im Land (Land-Meter): Straßen, Feldwege, Waldwege
  function landWeg(a, b) {
    if (weit(a, b) < 55) return [a, b];
    if (!netz) netz = AUTO.netz(LAND.strassen().map(function (S) { return { name: S.name, p: S.p }; }).concat(WELTEN.ausritt.wege()));
    var w = netz.weg(a[0], a[1], b[0], b[1]);
    if (!w || !w.pts.length) return [a, b];
    // neben den großen Straßen zeigt der Pfeil auf den Fuß- und Radweg, nicht auf die Fahrbahn
    var p = w.pts.map(function (q) { return (LAND.belagBei(q.x, q.z) === 'stein' && LAND.radwegBei(q.x, q.z, 9)) || [q.x, q.z]; });
    if (weit(a, p[0]) + laenge(p) + weit(p[p.length - 1], b) > weit(a, b) * 3.2 && weit(a, b) < 250) return [a, b];     // so ein Umweg lohnt nicht
    return [a].concat(p, [b]);
  }
  function suche(ich, aufHof) {
    var a = [ich.x, ich.z], h = [ich.x, ich.z + LAND.DZ], zl = ziel.karte, zh = ziel.hof;
    if (aufHof && zh) return hofWeg(h, zh).map(land);
    if (!aufHof && zl) return landWeg(a, zl);
    var best = null, bw = 1e9;                                    // über das Tor, mit dem der ganze Weg am kürzesten ist
    TORE.forEach(function (T) {
      var t = HOFKINDER.knoten[T[0]], p = aufHof ? hofWeg(h, t).map(land).concat(landWeg(land(T[1]), zl)) : landWeg(a, land(T[1])).concat(hofWeg(t, zh).map(land));
      var l = laenge(p); if (l < bw) { bw = l; best = p; }
    });
    return best;
  }

  // ---------- Der Pfeil und die Spitze über dem Ziel ----------
  function baue() {
    var f = new THREE.Shape(), g = new THREE.Group(), s = new THREE.Group(), i;
    [[0, 0.75], [0.62, 0], [0.26, 0], [0.26, -0.7], [-0.26, -0.7], [-0.26, 0], [-0.62, 0]].forEach(function (p, n) { if (n) f.lineTo(p[0], p[1]); else f.moveTo(p[0], p[1]); });
    var form = new THREE.ShapeGeometry(f); form.rotateX(Math.PI / 2);                              // liegt flach, Spitze nach +z
    function stoff(farbe, deckt) { return new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: deckt, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false }); }
    var rand = new THREE.Mesh(form, stoff(0x5a3a10, 0.75)), gold = new THREE.Mesh(form, stoff(0xffd23f, 0.95));
    rand.scale.set(1.24, 1, 1.18); rand.renderOrder = 40; gold.position.y = 0.01; gold.renderOrder = 41; g.add(rand, gold);
    var k = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 4), stoff(0xffd23f, 0.95)); k.rotation.x = Math.PI; k.renderOrder = 41; s.add(k);
    g.traverse(function (o) { o.frustumCulled = false; });
    return { pfeil: g, spitze: s };
  }

  function los(t) {
    var p = t.karte || land(t.hof);
    ziel = Object.assign({}, t, { x: p[0], z: p[1] }); weg = null;        // x, z in Land-Metern (für Landkarte und Radar)
    neuIn = 0; rest = 0;
    KERN.meldung('🧭 Folge dem goldenen Pfeil!', 'perfekt');
  }
  function aus() { ziel = null; weg = null; if (teile) { teile.pfeil.removeFromParent(); teile.spitze.removeFromParent(); } }

  // Jedes Bild, aus js/spiel.js
  function schritt(dt) {
    if (!ziel) return;
    var W = KERN.welt(), ich = W && W.wegIch && W.wegIch();
    if (!teile) teile = baue();
    if (!ich) { teile.pfeil.visible = teile.spitze.visible = false; return; }
    if (ziel.fertig || (ziel.tag && ziel.tag !== KALENDER.tag())) { aus(); return; }
    var aufHof = W === WELTEN.hof, o = [ich.x, ich.z], Z = ziel.hof ? land(ziel.hof) : ziel.karte, i, b = 0, bw = 1e9;
    zeit += dt; neuIn -= dt;
    if (weit(o, Z) < DA && (aufHof || !ziel.hof)) { var s = ziel.start; aus(); KERN.klang('perfekt'); KERN.meldung('📍 Du bist da!' + (s ? ' ' + s : ''), 'perfekt'); return; }
    if (!weg) { weg = suche(ich, aufHof); weg.hof = aufHof; neuIn = 2; }
    // wo auf dem Weg bin ich? (nächstes Stück) und wo bin ich in ein paar Metern?
    for (i = 1; i < weg.length; i++) {
      var A = weg[i - 1], B = weg[i], dx = B[0] - A[0], dz = B[1] - A[1], q = dx * dx + dz * dz, u = q ? Math.max(0, Math.min(1, ((o[0] - A[0]) * dx + (o[1] - A[1]) * dz) / q)) : 0,
        w = Math.hypot(A[0] + dx * u - o[0], A[1] + dz * u - o[1]);
      if (w < bw - 0.3) { bw = w; b = i; var f = [A[0] + dx * u, A[1] + dz * u]; }
    }
    if ((bw > ABWEG || weg.hof !== aufHof) && neuIn <= 0) { weg = null; return; }
    var vor = aufHof ? VORAUS_HOF : VORAUS, p = f || Z, l; rest = bw; i = b;
    for (var r = vor; i < weg.length; i++) { l = weit(p, weg[i]); if (l >= r) { p = [p[0] + (weg[i][0] - p[0]) * r / l, p[1] + (weg[i][1] - p[1]) * r / l]; break; } r -= l; p = weg[i]; }
    rest += weit(f || Z, weg[b] || Z); for (i = b + 1; i < weg.length; i++) rest += weit(weg[i - 1], weg[i]);
    var kurs = Math.atan2(p[0] - o[0], p[1] - o[1]), dk = kurs - kursJetzt; dk -= Math.round(dk / 6.28319) * 6.28319; kursJetzt += dk * Math.min(1, dt * 7);
    var n = ich.ritt ? 3.6 : 2.2, sz = ich.szene, dz0 = aufHof ? LAND.DZ : 0;
    if (teile.pfeil.parent !== sz) { sz.add(teile.pfeil); sz.add(teile.spitze); }
    var px = o[0] + Math.sin(kursJetzt) * n, pz = o[1] + Math.cos(kursJetzt) * n;
    teile.pfeil.visible = ich.zeigen; teile.pfeil.position.set(px, Math.max(ich.y, ich.hoehe(px, pz)) + 0.3 + Math.sin(zeit * 4) * 0.05, pz + dz0); teile.pfeil.rotation.y = kursJetzt;
    var g = (ich.ritt ? 1.25 : 1) + Math.sin(zeit * 4) * 0.05; teile.pfeil.scale.set(g, 1, g);
    teile.spitze.visible = ich.zeigen && weit(o, Z) < 90; teile.spitze.position.set(Z[0], ich.hoehe(Z[0], Z[1]) + 3.4 + Math.sin(zeit * 3) * 0.25, Z[1] + dz0); teile.spitze.rotation.y = zeit * 1.5;
  }
  // Für den Streifen oben links
  function text() { return ziel ? '<small>🧭 Noch ' + (rest < 100 ? Math.max(5, Math.round(rest / 5) * 5) : Math.round(rest / 10) * 10) + ' m</small> ' + ziel.bild + ' ' + ziel.name + ' <b class="weg">✕</b>' : ''; }

  return { los: los, aus: aus, schritt: schritt, text: text, ziel: function () { return ziel; }, weg: function () { return weg; } };
})();
