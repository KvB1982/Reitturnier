// ============================================================
//  RAD  -  dein Fahrrad (seit 05.12.2026)
//  Mit dem Fahrrad erkundest du den Hof und das ganze Land und kommst schnell voran.
//  Es steht am Schild „Nach Hause“ neben dem Wohnhaus. Wo du absteigst, bleibt es stehen.
//  Das Fahrrad ist aus einfachen Formen gebaut (kein fertiges Modell).
//  Hof (js/hof.js) und Land (js/ausritt.js) haben je ein Fahrrad im Bild; RAD weiß, wo es wirklich steht.
// ============================================================
var RAD = (function () {
  'use strict';
  // Zahlen zum Einstellen
  var TEMPO = { hof: 7.5, weg: 10.5, wiese: 8, wasser: 2.5 };       // m/s: auf dem Hof, auf Wegen und Straßen, querfeldein, durch flaches Wasser
  var LENKT = 3.4;                 // so schnell dreht das Fahrrad in die Richtung, in die der Finger zeigt (je Sekunde)
  var SATTEL = 1.0;                // Höhe der Hüfte auf dem Sattel
  var NAH = 2.3;                   // so nah muss man am Fahrrad stehen, um aufzusteigen
  var STAENDER = { x: 20.5, z: -11.5, kurs: 0.3 };      // hier steht es am Anfang: am Schild „Nach Hause“ neben dem Wohnhaus (Hof-Meter)

  // Wo das Fahrrad steht: in Land-Metern (der Hof liegt um LAND.DZ verschoben). faehrt = man sitzt gerade drauf.
  var ort = { x: STAENDER.x, z: STAENDER.z - LAND.DZ, kurs: STAENDER.kurs }, faehrt = false, klingel = 0;
  function aufHof() { var H = LAND.HOFSPERRE; return ort.x > H.x0 && ort.x < H.x1 && ort.z > H.z0 && ort.z < H.z1; }

  function teil(geo, farbe, x, y, z, rx, ry, rz) {
    var m = new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1));
    return { geo: geo, farbe: farbe, matrix: m };
  }
  // ein Rohr von Punkt a nach Punkt b (in der Ebene x = 0: [y, z])
  function rohr(a, b, dick, farbe, x) {
    var dy = b[0] - a[0], dz = b[1] - a[1], lang = Math.hypot(dy, dz);
    return teil(new THREE.CylinderGeometry(dick, dick, lang, 6), farbe, x || 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dz, dy), 0, 0);
  }
  // schatten = nur der Rahmen wirft einen Schatten (jeder Schatten kostet die Grafikkarte Zeit)
  function form(teile, schatten) {
    var n = new THREE.Mesh(STREU.verschmelze(teile), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }));
    n.castShadow = !!schatten;
    return n;
  }
  function rad() {
    var t = [teil(new THREE.TorusGeometry(0.3, 0.035, 6, 20), 0x2a2a2a, 0, 0, 0, 0, Math.PI / 2, 0), teil(new THREE.TorusGeometry(0.265, 0.012, 4, 20), 0xd8d8d8, 0, 0, 0, 0, Math.PI / 2, 0),
      teil(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), 0x9a9a9a, 0, 0, 0, 0, 0, Math.PI / 2)];
    for (var i = 0; i < 6; i++) t.push(teil(new THREE.BoxGeometry(0.008, 0.53, 0.008), 0xe8e8e8, 0, 0, 0, i * Math.PI / 6, 0, 0));
    return form(t);
  }
  // baut ein Fahrrad. Vorn ist +z, es steht auf dem Boden (y = 0).
  function baue(eltern) {
    var g = new THREE.Group(), F = 0xe5412d, S = 0x333333, C = 0xcfcfcf;
    var hinten = [0.33, -0.5], tret = [0.3, -0.05], sattel = [0.8, -0.2], kopf = [0.78, 0.38], vorn = [0.33, 0.56];
    var rahmen = [rohr(hinten, tret, 0.02, F, 0.05), rohr(hinten, tret, 0.02, F, -0.05), rohr(hinten, sattel, 0.017, F, 0.05), rohr(hinten, sattel, 0.017, F, -0.05),
      rohr(tret, sattel, 0.024, F), rohr(tret, kopf, 0.028, F), rohr([sattel[0] - 0.06, sattel[1] + 0.02], [kopf[0] - 0.03, kopf[1]], 0.022, F),
      rohr(sattel, [0.9, -0.22], 0.014, C), teil(new THREE.BoxGeometry(0.17, 0.05, 0.27), 0x7a4a2a, 0, 0.92, -0.22),
      // Schutzbleche, Gepäckträger, Ständer
      teil(new THREE.TorusGeometry(0.35, 0.012, 4, 10, Math.PI * 0.6), F, 0, hinten[0], hinten[1], 0, Math.PI / 2, 0.5),
      teil(new THREE.BoxGeometry(0.16, 0.02, 0.34), S, 0, 0.7, -0.52), rohr([0.69, -0.66], hinten, 0.01, S, 0.07), rohr([0.69, -0.66], hinten, 0.01, S, -0.07)];
    var fest = form(rahmen, true); g.add(fest);
    var hr = rad(); hr.position.set(0, hinten[0], hinten[1]); g.add(hr);
    // vorn: Gabel, Lenker, Korb und Vorderrad drehen sich zusammen beim Lenken
    var gabel = new THREE.Group(); gabel.position.set(0, kopf[0], kopf[1]); g.add(gabel);
    function lokal(p) { return [p[0] - kopf[0], p[1] - kopf[1]]; }
    var vl = lokal(vorn);
    gabel.add(form([rohr([0, 0], vl, 0.018, C, 0.05), rohr([0, 0], vl, 0.018, C, -0.05), rohr([0, 0], [0.2, -0.04], 0.018, C),
      teil(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), C, 0, 0.2, -0.04, 0, 0, Math.PI / 2),
      teil(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), S, 0.25, 0.2, -0.04, 0, 0, Math.PI / 2), teil(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), S, -0.25, 0.2, -0.04, 0, 0, Math.PI / 2),
      teil(new THREE.SphereGeometry(0.035, 8, 6), 0xffd84a, 0.12, 0.24, -0.04),                                  // Klingel
      teil(new THREE.BoxGeometry(0.3, 0.2, 0.22), 0xc9a36a, 0, 0.1, 0.17), teil(new THREE.BoxGeometry(0.26, 0.02, 0.18), 0x8a6a3a, 0, 0.2, 0.17),      // Korb
      teil(new THREE.TorusGeometry(0.35, 0.012, 4, 8, Math.PI * 0.45), F, 0, vl[0], vl[1], 0, Math.PI / 2, 1.0)]));
    var vr = rad(); vr.position.set(0, vl[0], vl[1]); gabel.add(vr);
    // Tretkurbel mit zwei Pedalen
    var kurbel = form([teil(new THREE.CylinderGeometry(0.08, 0.08, 0.015, 12), C, 0.07, 0, 0, 0, 0, Math.PI / 2),
      teil(new THREE.BoxGeometry(0.015, 0.17, 0.025), S, 0.09, 0.085, 0), teil(new THREE.BoxGeometry(0.015, 0.17, 0.025), S, -0.09, -0.085, 0),
      teil(new THREE.BoxGeometry(0.1, 0.02, 0.07), S, 0.15, 0.17, 0), teil(new THREE.BoxGeometry(0.1, 0.02, 0.07), S, -0.15, -0.17, 0)]);
    kurbel.position.set(0, tret[0], tret[1]); g.add(kurbel);
    if (eltern) eltern.add(g);
    return { g: g, gabel: gabel, vr: vr, hr: hr, kurbel: kurbel, roll: 0, lenk: 0, neig: 0 };
  }
  // stellt ein Fahrrad hin. frei = es steht geparkt (leicht auf den Ständer gekippt).
  function stelle(B, x, y, z, kurs, o) {
    o = o || {};
    var dt = o.dt || 0, tempo = o.tempo || 0;
    B.roll += tempo * dt / 0.33;
    B.lenk += ((o.lenk || 0) - B.lenk) * Math.min(1, dt * 10 || 1);
    B.neig += ((o.geparkt ? 0.16 : -(o.lenk || 0) * Math.min(1, tempo / 8) * 0.28) - B.neig) * Math.min(1, dt * 8 || 1);
    B.g.position.set(x, y, z); B.g.rotation.set(0, kurs, B.neig, 'YXZ');
    B.gabel.rotation.y = B.lenk * 0.55;
    B.vr.rotation.x = B.roll; B.hr.rotation.x = B.roll; B.kurbel.rotation.x = B.roll * 0.45;
  }
  // So sitzt man auf dem Fahrrad: Die Beine treten mit der Kurbel mit.
  function pose(B) {
    var p = B ? B.roll * 0.45 : 0, a = Math.sin(p), b = Math.cos(p);
    return { beinL: [-0.95 - 0.33 * a, 0, 0.1], knieL: [1.2 + 0.4 * b, 0, 0], beinR: [-0.95 + 0.33 * a, 0, -0.1], knieR: [1.2 - 0.4 * b, 0, 0],
      armL: [-1.05, 0, 0.22], armR: [-1.05, 0, -0.22], ellL: [-0.25, 0, 0], ellR: [-0.25, 0, 0], rumpf: [0.3, 0, 0], kopf: [-0.25, 0, 0], hoch: SATTEL };
  }
  // Fahren: o = { x, z, kurs, tempo }, (ex, ez) = wohin der Finger zeigt, st = wie weit (0…1), hoechst = Höchsttempo hier.
  // Das Fahrrad dreht in die gezeigte Richtung und rollt immer geradeaus (es rutscht nicht seitwärts). Gibt zurück, wie stark es gerade lenkt.
  function fahre(o, dt, ex, ez, st, hoechst) {
    var soll = st * hoechst;
    o.tempo += (soll - o.tempo) * Math.min(1, dt * (soll > o.tempo ? 1.6 : 3.2));
    var lenk = 0;
    if (st > 0.05) {
      var diff = Math.atan2(ex, ez) - o.kurs; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      lenk = Math.max(-1, Math.min(1, diff * 1.6));
      o.kurs += lenk * LENKT * dt * Math.min(1, 0.35 + o.tempo / 3);
    }
    o.x += Math.sin(o.kurs) * o.tempo * dt; o.z += Math.cos(o.kurs) * o.tempo * dt;
    return lenk;
  }
  function klingeln() {
    KERN.ton(1900, 0.12, 'triangle', 0.16); KERN.ton(2400, 0.2, 'triangle', 0.14, 0.11);
  }
  return {
    TEMPO: TEMPO, NAH: NAH, STAENDER: STAENDER, baue: baue, stelle: stelle, pose: pose, fahre: fahre, klingeln: klingeln,
    ort: function () { return ort; }, aufHof: aufHof,
    // setze(x, z, kurs) in Land-Metern
    setze: function (x, z, kurs) { ort.x = x; ort.z = z; ort.kurs = kurs; },
    faehrt: function () { return faehrt; }, setzeFaehrt: function (an) { faehrt = !!an; },
    amStaender: function () { return Math.hypot(ort.x - STAENDER.x, ort.z - (STAENDER.z - LAND.DZ)) < 2.5; },
    zumStaender: function () { ort.x = STAENDER.x; ort.z = STAENDER.z - LAND.DZ; ort.kurs = STAENDER.kurs; faehrt = false; }
  };
})();
