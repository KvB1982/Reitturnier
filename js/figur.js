// ============================================================
//  MOCAP  -  aufgenommene Bewegungen (Motion Capture) abspielen
//  Die Daten stehen in js/bewegungen.js: je Bild 11 Gelenkdrehungen
//  (Quaternionen) und der Ort der Huefte, als 16-Bit-Zahlen.
// ============================================================
var MOCAP = (function () {
  'use strict';
  var GELENKE = ['huefte', 'rumpf', 'kopf', 'armL', 'armR', 'ellL', 'ellR', 'beinL', 'beinR', 'knieL', 'knieR'];
  var BREITE = GELENKE.length * 4 + 3, fertig = {};
  function hol(name) {
    if (fertig[name] !== undefined) return fertig[name];
    var roh = typeof BEWEGUNGEN !== 'undefined' ? BEWEGUNGEN[name] : null;
    if (!roh) return (fertig[name] = null);
    var bin = atob(roh.d), n = bin.length >> 1, a = new Float32Array(n), i;
    for (i = 0; i < n; i++) a[i] = ((bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8)) << 16 >> 16) / 10000;
    return (fertig[name] = { a: a, n: n / BREITE, fps: roh.fps, dauer: (n / BREITE - (roh.schleife ? 0 : 1)) / roh.fps, schleife: !!roh.schleife, runden: roh.runden || 1, start: roh.start || 0 });
  }
  function neu() { var q = [], i; for (i = 0; i < GELENKE.length; i++) q.push(new THREE.Quaternion()); return { q: q, p: [0, 1, 0] }; }
  // Bewegung zur Zeit t (Sekunden) in "aus" schreiben
  function lies(c, t, aus) {
    var f = t * c.fps, n = c.n, i0, i1, k, a = c.a, j, o0, o1;
    if (c.schleife) { f = ((f % n) + n) % n; i0 = Math.floor(f); i1 = (i0 + 1) % n; }
    else { f = Math.max(0, Math.min(n - 1, f)); i0 = Math.floor(f); i1 = Math.min(n - 1, i0 + 1); }
    k = f - i0; o0 = i0 * BREITE; o1 = i1 * BREITE;
    for (j = 0; j < GELENKE.length; j++) {
      var x0 = a[o0], y0 = a[o0 + 1], z0 = a[o0 + 2], w0 = a[o0 + 3], x1 = a[o1], y1 = a[o1 + 1], z1 = a[o1 + 2], w1 = a[o1 + 3];
      var v = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0 ? -k : k, u = 1 - k;
      aus.q[j].set(x0 * u + x1 * v, y0 * u + y1 * v, z0 * u + z1 * v, w0 * u + w1 * v).normalize();
      o0 += 4; o1 += 4;
    }
    aus.p[0] = a[o0] + (a[o1] - a[o0]) * k; aus.p[1] = a[o0 + 1] + (a[o1 + 1] - a[o0 + 1]) * k; aus.p[2] = a[o0 + 2] + (a[o1 + 2] - a[o0 + 2]) * k;
    return aus;
  }
  // Schrittfolge: runde 0 = linker Fuss ganz vorn, eine Runde = zwei Schritte
  function liesRunde(c, runde, aus) { return lies(c, c.start + runde * c.dauer / c.runden, aus); }
  function mische(a, b, w) {
    for (var j = 0; j < GELENKE.length; j++) a.q[j].slerp(b.q[j], w);
    a.p[0] += (b.p[0] - a.p[0]) * w; a.p[1] += (b.p[1] - a.p[1]) * w; a.p[2] += (b.p[2] - a.p[2]) * w;
  }
  return { GELENKE: GELENKE, hol: hol, neu: neu, lies: lies, liesRunde: liesRunde, mische: mische, gibt: function (n) { return !!hol(n); } };
})();

// ============================================================
//  FIGUR  -  ein Maedchen mit beweglichen Gelenken
//  (zu Fuss im Stall, als Reiterin der anderen Pferde, beim Voltigieren)
// ============================================================
// Gelenke und Drehrichtung:  x < 0 = nach vorne, x > 0 = nach hinten
//   rumpf, kopf, armL, armR, ellL, ellR, beinL, beinR, knieL, knieR, ganz
// Wo eine Figur auf einem Pferd aus der Herde sitzt (im Koerper des Pferdes gemessen).
// Bis 07.12.2026 stand hier 1,66: Da steckte die Huefte 25 cm tief im Sattel, die Beine im Pferdebauch
// (Kristian: „die Reiter sitzen eher in den Pferden drin als oben drauf“). Gemessen: Sattel oben bei 1,94,
// die Huefte soll knapp darunter sein. ohneSattel = auf der Koppel ohne Sattel, etwas tiefer.
var REIT_SITZ = { y: 1.875, z: -0.02, ohneSattel: 1.82, kind: 0.085 };      // kind = kleine Kinder haben kurze Beine: Sie sitzen etwas höher, sonst versinken sie im Sattel
var FIGUR_POSEN = {
  steh: {},
  reiten: { beinL: [-1.05, 0, 0.6], beinR: [-1.05, 0, -0.6], knieL: [1.35, 0, 0], knieR: [1.35, 0, 0], armL: [-0.45, 0, 0.12], armR: [-0.45, 0, -0.12], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0], rumpf: [0.06, 0, 0] },
  reitenKind: { beinL: [-1.12, 0, 0.86], beinR: [-1.12, 0, -0.86], knieL: [1.3, 0, 0.1], knieR: [1.3, 0, -0.1], armL: [-0.5, 0, 0.12], armR: [-0.5, 0, -0.12], ellL: [-0.85, 0, 0], ellR: [-0.85, 0, 0], rumpf: [0.06, 0, 0] },      // kürzere Beine, weiter gespreizt um den breiten Sattel
  rennsitz: { beinL: [-1.35, 0, 0.45], beinR: [-1.35, 0, -0.45], knieL: [1.9, 0, 0], knieR: [1.9, 0, 0], armL: [-1.0, 0, 0.1], armR: [-1.0, 0, -0.1], ellL: [-0.5, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.75, 0, 0], kopf: [-0.6, 0, 0] },
  fuehren: { armR: [-0.9, 0, -0.5], ellR: [-0.5, 0, 0] },
  putzen: { armR: [-1.5, 0, -0.1], ellR: [-0.4, 0, 0], armL: [-0.5, 0, 0.1], rumpf: [0.12, 0, 0] },
  schaufeln: { armR: [-0.9, 0, -0.1], armL: [-1.1, 0, 0.2], ellL: [-0.6, 0, 0], ellR: [-0.3, 0, 0], rumpf: [0.45, 0, 0], beinL: [-0.3, 0, 0], knieL: [0.3, 0, 0] },
  tragen: { armR: [-0.75, 0, -0.1], armL: [-0.75, 0, 0.1], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0] },
  winken: { armR: [0, 0, -2.6], ellR: [0, 0, -0.5] },
  jubel: { armR: [0, 0, -2.7], armL: [0, 0, 2.7] },
  sitzen: { beinL: [-1.45, 0, 0.14], beinR: [-1.45, 0, -0.14], knieL: [0.3, 0, 0], knieR: [0.3, 0, 0], armL: [0.4, 0, 0.3], armR: [0.4, 0, -0.3], rumpf: [-0.1, 0, 0], hoch: 0.22 },
  bank: { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.3, 0, 0.1], armR: [-0.3, 0, -0.1], hoch: 0.66 },
  // am Steuer vom Geländewagen (js/fahrt.js): beide Hände am Lenkrad
  lenken: { beinL: [-1.35, 0, 0.1], beinR: [-1.35, 0, -0.1], knieL: [1.0, 0, 0], knieR: [1.0, 0, 0], armL: [-0.95, 0, 0.02], armR: [-0.95, 0, -0.02], ellL: [-0.55, 0, 0], ellR: [-0.55, 0, 0], rumpf: [-0.08, 0, 0], hoch: 0.9 },
  // auf einem Baumstamm sitzen (Zeltplatz): höher als am Boden, die Füße stehen vorn auf der Erde
  // am Tisch (js/tisch.js): Unterarme auf der Tischkante, zum Mund führen, nach vorn greifen, beim Erzählen die Hand heben
  tischSitz: { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.55, 0, 0.16], armR: [-0.55, 0, -0.16], ellL: [-1.05, 0, 0], ellR: [-1.05, 0, 0], rumpf: [0.06, 0, 0], hoch: 0.62 },
  tischIss: { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.55, 0, 0.16], ellL: [-1.05, 0, 0], armR: [-1.0, 0, 0.12], ellR: [-1.75, 0, 0], rumpf: [0.1, 0, 0], kopf: [0.12, 0, 0], hoch: 0.62 },
  tischNimm: { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.55, 0, 0.16], ellL: [-1.05, 0, 0], armR: [-1.15, 0, -0.05], ellR: [-0.35, 0, 0], rumpf: [0.22, 0, 0], hoch: 0.62 },
  tischRedet: { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.55, 0, 0.16], ellL: [-1.05, 0, 0], armR: [-0.55, 0, -0.4], ellR: [-1.7, 0, -0.3], rumpf: [0.02, 0, 0], kopf: [-0.05, 0, 0], hoch: 0.62 },
  stamm: { beinL: [-1.35, 0, 0.12], beinR: [-1.35, 0, -0.12], knieL: [1.25, 0, 0], knieR: [1.25, 0, 0], armL: [-0.35, 0, 0.12], armR: [-0.35, 0, -0.12], ellL: [-0.5, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.08, 0, 0], hoch: 0.72 },
  // im Kanu sitzen und paddeln (Lindensee): Beine nach vorn, beide Hände vorn am Paddel; kanuL und kanuR = das Paddel taucht links oder rechts ein
  kanu: { beinL: [-1.4, 0, 0.1], beinR: [-1.4, 0, -0.1], knieL: [0.55, 0, 0], knieR: [0.55, 0, 0], armL: [-0.75, 0, 0.3], armR: [-0.75, 0, -0.3], ellL: [-0.75, 0, 0], ellR: [-0.75, 0, 0], rumpf: [0.1, 0, 0], hoch: 0.3 },
  kanuL: { beinL: [-1.4, 0, 0.1], beinR: [-1.4, 0, -0.1], knieL: [0.55, 0, 0], knieR: [0.55, 0, 0], armL: [-0.45, 0, 0.4], armR: [-1.15, 0, -0.2], ellL: [-0.5, 0, 0], ellR: [-0.9, 0, 0], rumpf: [0.2, 0.3, 0], hoch: 0.3 },
  kanuR: { beinL: [-1.4, 0, 0.1], beinR: [-1.4, 0, -0.1], knieL: [0.55, 0, 0], knieR: [0.55, 0, 0], armL: [-1.15, 0, 0.2], armR: [-0.45, 0, -0.4], ellL: [-0.9, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.2, -0.3, 0], hoch: 0.3 },
  stammBrot: { beinL: [-1.35, 0, 0.12], beinR: [-1.35, 0, -0.12], knieL: [1.25, 0, 0], knieR: [1.25, 0, 0], armL: [-0.35, 0, 0.12], ellL: [-0.5, 0, 0], armR: [-0.95, 0, -0.05], ellR: [-0.35, 0, 0], rumpf: [0.22, 0, 0], hoch: 0.72 },
  stammEssen: { beinL: [-1.35, 0, 0.12], beinR: [-1.35, 0, -0.12], knieL: [1.25, 0, 0], knieR: [1.25, 0, 0], armL: [-0.35, 0, 0.12], ellL: [-0.5, 0, 0], armR: [-0.9, 0, -0.1], ellR: [-1.75, 0, 0], rumpf: [0.05, 0, 0], hoch: 0.72 },
  essen: { beinL: [-1.45, 0, 0.14], beinR: [-1.45, 0, -0.14], knieL: [0.3, 0, 0], knieR: [0.3, 0, 0], armL: [0.4, 0, 0.3], armR: [-1.0, 0, -0.1], ellR: [-1.9, 0, 0], rumpf: [-0.1, 0, 0], hoch: 0.22 },
  werfen: { armR: [-2.4, 0, -0.3], ellR: [-0.4, 0, 0], rumpf: [0.15, 0.3, 0] },
  angeln: { armR: [-1.2, 0, -0.1], armL: [-1.0, 0, 0.2], ellL: [-0.5, 0, 0], ellR: [-0.3, 0, 0] },
  pfluecken: { armR: [-1.3, 0, -0.1], ellR: [-0.3, 0, 0], rumpf: [0.8, 0, 0], beinL: [-0.5, 0, 0], knieL: [0.6, 0, 0], beinR: [-0.4, 0, 0], knieR: [0.5, 0, 0], hoch: 0.72 },
  gabel: { armR: [-0.75, 0, -0.12], ellR: [-0.55, 0, 0], armL: [-0.2, 0, 0.1] },
  schieben: { armR: [-0.55, 0, -0.12], armL: [-0.55, 0, 0.12], ellL: [-0.5, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.18, 0, 0] },
  flasche: { armR: [-1.25, 0, -0.25], ellR: [-0.5, 0, 0], armL: [-0.6, 0, 0.3], ellL: [-0.7, 0, 0], rumpf: [0.2, 0, 0] },
  streicheln: { armR: [-1.15, 0, -0.2], ellR: [-0.35, 0, 0], rumpf: [0.22, 0, 0], kopf: [0.1, 0, 0] },
  lesen: { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.8, 0, -0.25], armR: [-0.8, 0, 0.25], ellL: [-1.5, 0, 0], ellR: [-1.5, 0, 0], kopf: [0.35, 0, 0], hoch: 0.62 },
  liegen: { ganz: [-1.5, 0, 0], armL: [0, 0, 0.3], armR: [0, 0, -0.3], hoch: 0.75 },
  longe: { armR: [-1.2, 0, -0.9], ellR: [-0.2, 0, 0], armL: [-0.5, 0, 0.9], ellL: [-0.3, 0, 0] }
};

// ---------- Der Reithelm ----------
// Früher war er eine halbe Kugel, viel breiter als der Kopf: Er saß wie eine umgedrehte Schüssel oben drauf.
// Jetzt ist er nach dem Kopf der echten Menschen (js/mensch.js) gemessen: länglich wie ein Kopf, vorn über den Augenbrauen,
// an den Ohren kurz und hinten bis zum Nacken heruntergezogen. Alle Zahlen in Metern, gemessen vom Kopf-Gelenk aus
// (y = 0 am Kinn, 0,2 am Scheitel; z = vorn). Alle Figuren teilen sich dieselben zwei Formen.
var REITHELM = (function () {
  'use strict';
  var F = { breit: 0.102, vorn: 0.126, z: 0.03, mitte: 0.125, oben: 0.236,      // halbe Breite, halbe Länge, Mitte vorn/hinten, breiteste Stelle, Scheitel
    randVorn: 0.146, randSeite: 0.113, randHinten: 0.062 };                       // wie tief der Rand vorn, an den Ohren und im Nacken sitzt
  // Höhe des Rands ringsherum; w = 0 vorn, Pi hinten
  function rand(w) {
    var c = Math.cos(w);
    return c > 0 ? F.randSeite + (F.randVorn - F.randSeite) * Math.pow(c, 1.5) : F.randSeite + (F.randHinten - F.randSeite) * Math.pow(-c, 1.3);
  }
  // ein Punkt auf der Schale: w = Richtung, s = 0 (Scheitel) bis 1 (Rand), dick = so weit außerhalb
  function punkt(w, s, dick) {
    var r = rand(w), h = F.oben - F.mitte, bogen = r >= F.mitte ? Math.acos((r - F.mitte) / h) : Math.PI / 2, anteil = r >= F.mitte ? 1 : 0.76, y, k;
    if (s <= anteil) { var a = bogen * s / anteil; y = F.mitte + h * Math.cos(a); k = Math.pow(Math.sin(a), 0.93); }
    else { var u = (s - anteil) / (1 - anteil); y = F.mitte + (r - F.mitte) * u; k = 1 - 0.1 * Math.pow((F.mitte - y) / 0.06, 2); }      // unten zieht er sich zum Kopf hin zusammen
    return [Math.sin(w) * k * (F.breit + dick), y + dick * (1 - k), F.z + Math.cos(w) * k * (F.vorn + dick)];
  }
  function Netz() { this.p = []; this.i = []; }
  // ein Gitter aus Punkten: f(a, b) mit a und b von 0 bis 1
  Netz.prototype.gitter = function (na, nb, f) {
    var start = this.p.length / 3, a, b;
    for (a = 0; a <= na; a++) for (b = 0; b <= nb; b++) { var q = f(a / na, b / nb); this.p.push(q[0], q[1], q[2]); }
    for (a = 0; a < na; a++) for (b = 0; b < nb; b++) { var e = start + a * (nb + 1) + b; this.i.push(e, e + 1, e + nb + 1, e + 1, e + nb + 2, e + nb + 1); }
  };
  // eine runde Schnur durch Punkte
  Netz.prototype.schnur = function (punkte, zu, r, teile) {
    var g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); }), zu), teile, r, 5, zu), start = this.p.length / 3, i;
    for (i = 0; i < g.attributes.position.array.length; i++) this.p.push(g.attributes.position.array[i]);
    for (i = 0; i < g.index.array.length; i++) this.i.push(g.index.array[i] + start);
  };
  Netz.prototype.form = function () {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g;
  };
  var fertig = null;
  function formen() {
    if (fertig) return fertig;
    var schale = new Netz(), dunkel = new Netz(), i, ring = [];
    schale.gitter(28, 11, function (a, b) { return punkt(a * Math.PI * 2, b, 0); });
    // der Schirm: ein kurzer, gebogener Streifen vorn, oben und unten eine Fläche
    function schirm(a, b, unten) {
      var w = (a - 0.5) * 2.1, q = punkt(w, 1, -0.002), weit = b * 0.046 * Math.pow(Math.cos((a - 0.5) * Math.PI), 0.55);
      return [q[0] + Math.sin(w) * weit * 0.45, q[1] + 0.007 - weit * 0.3 - (unten ? 0.006 * (1 - b * 0.7) : 0), q[2] + weit];
    }
    schale.gitter(14, 3, function (a, b) { return schirm(a, 1 - b, false); });
    schale.gitter(14, 3, function (a, b) { return schirm(a, b, true); });
    // Keder rund um den Rand
    for (i = 0; i < 24; i++) ring.push(punkt(i / 24 * Math.PI * 2, 1, 0));
    dunkel.schnur(ring, true, 0.0042, 48);
    // der Mittelstreifen mit den Luftlöchern, von der Stirn über den Scheitel bis in den Nacken
    dunkel.gitter(20, 4, function (a, b) {
      var s = a * 2 - 1, w = s < 0 ? 0 : Math.PI, q = punkt(w, Math.abs(s) * 0.97, 0.0035), quer = (b - 0.5) * 2;
      return [-quer * 0.017 * (1 - 0.35 * Math.abs(s)), q[1] - Math.pow(Math.abs(quer), 4) * 0.005 * (1 - Math.abs(s) * 0.6), q[2] - Math.pow(Math.abs(quer), 4) * 0.005 * s * (s < 0 ? -1 : 1) * (s < 0 ? 1 : -1)];
    });
    // Kinnriemen: von beiden Seiten vor den Ohren unter das Kinn. Kinder haben ein schmaleres Kinn (gemessen am Kopf aus tools/figur/kind.py).
    // Hier steht nur die rechte Seite, die linke ist das Spiegelbild.
    function mitRiemen(seite, kinn) {
      var n = new Netz(), links = seite.map(function (q) { return [-q[0], q[1], q[2]]; }).reverse();
      n.p = dunkel.p.slice(); n.i = dunkel.i.slice();
      n.schnur(seite.concat([kinn], links), false, 0.0035, 26);
      return n.form();
    }
    fertig = { schale: schale.form(),
      dunkel: mitRiemen([[0.093, 0.122, 0.055], [0.092, 0.075, 0.058], [0.08, 0.025, 0.068], [0.047, -0.008, 0.09]], [0, -0.017, 0.1]),
      dunkelKind: mitRiemen([[0.093, 0.122, 0.055], [0.083, 0.088, 0.056], [0.077, 0.053, 0.06], [0.064, 0.02, 0.069], [0.036, -0.003, 0.075]], [0, -0.012, 0.078]) };
    // Vorn treffen sich Anfang und Ende der Schale: gleiche Richtung für das Licht, sonst sieht man dort einen Strich. Am Scheitel zeigt alles nach oben.
    var N = fertig.schale.attributes.normal, n = new THREE.Vector3(), m = new THREE.Vector3(), e = 28 * 12;
    for (i = 0; i < 12; i++) {
      n.fromBufferAttribute(N, i).add(m.fromBufferAttribute(N, e + i)).normalize();
      N.setXYZ(i, n.x, n.y, n.z); N.setXYZ(e + i, n.x, n.y, n.z);
    }
    for (i = 0; i <= 28; i++) N.setXYZ(i * 12, 0, 1, 0);
    return fertig;
  }
  // Haare unter dem Helm: Was höher liegt als der Rand, wird bis unter die Schale an den Kopf gedrückt. Was tiefer hängt
  // (Pferdeschwanz, Zöpfe, lange Haare), bleibt, wie es ist. lage = wie die Haare in ihrer Datei liegen, mal = so viel größer ist der Helm als die Maße der Haare.
  function haareDrunter(form, lage, mal, kopf) {
    var g = form.clone(), P = g.attributes.position, i, v = new THREE.Vector3(), zurueck = lage.clone().invert();
    for (i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(lage);
      var x = (v.x - kopf.x) / mal, y = (v.y - kopf.y) / mal, z = (v.z - kopf.z) / mal - F.z, w = Math.atan2(x / F.breit, z / F.vorn), r = rand(w);
      if (y < r - 0.004) continue;
      var hoch = Math.min(1, Math.max(0, (y - F.mitte) / (F.oben - F.mitte))), k = Math.pow(1 - hoch * hoch, 0.47) * (y < F.mitte ? 1 - 0.1 * Math.pow((F.mitte - y) / 0.06, 2) : 1);
      var ist = Math.hypot(x / F.breit, z / F.vorn), soll = Math.min(ist, Math.max(0, k - 0.05));
      if (y > F.oben - 0.008) { y = F.oben - 0.008; soll = Math.min(ist, 0.2); }
      if (ist > 1e-4) { x *= soll / ist; z *= soll / ist; }
      v.set(x * mal + kopf.x, y * mal + kopf.y, (z + F.z) * mal + kopf.z).applyMatrix4(zurueck);
      P.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeBoundingSphere();
    return g;
  }
  return { formen: formen, haareDrunter: haareDrunter, MITTE: [0.124, 0.106, F.z] };      // MITTE: Höhe, Halbmesser und Tiefe für den Schmuck auf dem Helm (MODE.kappe)
})();

// Wie klein sind kleine Kinder (baueFigur(outfit, { kind: true }))? Die Hofkinder und du sind schon größer.
var KIND = { groesse: 0.8, kopf: 1.15 };
function baueFigur(outfit, opt) {
  'use strict';
  opt = opt || {};
  function mat(farbe, rau) { return new THREE.MeshStandardMaterial({ color: farbe === undefined ? 0xffffff : farbe, roughness: rau === undefined ? 0.85 : rau }); }
  var M = { jacke: mat(), hose: mat(), stiefel: mat(undefined, 0.4), haare: mat(undefined, 0.95), helm: mat(undefined, 0.4), haut: mat(0xf0c4a2, 0.75), auge: mat(0x1a1410, 0.3), mund: mat(0xc86a66) };
  function netz(geo, m, eltern, x, y, z) {
    var n = new THREE.Mesh(geo, m);
    n.position.set(x || 0, y || 0, z || 0);
    n.castShadow = true;
    eltern.add(n);
    return n;
  }
  function kapsel(r, lang) { return new THREE.CapsuleGeometry(r, Math.max(0.001, lang - 2 * r), 4, 10); }
  function gelenk(eltern, x, y, z) { var g = new THREE.Group(); g.position.set(x, y, z); eltern.add(g); return g; }

  var wurzel = new THREE.Group(); wurzel.userData.lebt = true;      // für die Sicht von draußen (js/hof.js): eine Figur bewegt sich, auch wenn ihr Mensch-Modell noch lädt
  var ganz = gelenk(wurzel, 0, 0, 0);          // kippt die ganze Figur (Voltigieren)
  var huefte = gelenk(ganz, 0, 0.8, 0);
  var G = { ganz: ganz };

  // Rumpf
  G.rumpf = gelenk(huefte, 0, 0, 0);
  netz(kapsel(0.115, 0.46), M.jacke, G.rumpf, 0, 0.24, 0).scale.set(1.25, 1, 0.85);
  netz(new THREE.SphereGeometry(0.135, 12, 8), M.hose, huefte, 0, 0.0, 0).scale.set(1.1, 0.75, 0.85);
  netz(new THREE.CylinderGeometry(0.04, 0.045, 0.09, 10), M.haut, G.rumpf, 0, 0.5, 0);
  // Kopf
  G.kopf = gelenk(G.rumpf, 0, 0.55, 0);
  netz(new THREE.SphereGeometry(0.105, 16, 12), M.haut, G.kopf, 0, 0.09, 0.005).scale.set(0.92, 1.08, 1);
  for (var s = -1; s <= 1; s += 2) {
    netz(new THREE.SphereGeometry(0.014, 8, 6), M.auge, G.kopf, s * 0.037, 0.1, 0.097).castShadow = false;
  }
  netz(new THREE.SphereGeometry(0.013, 8, 6), M.haut, G.kopf, 0, 0.07, 0.106);
  var mund = netz(new THREE.TorusGeometry(0.022, 0.005, 6, 10, Math.PI), M.mund, G.kopf, 0, 0.045, 0.094);
  mund.rotation.z = Math.PI; mund.castShadow = false;
  var frisur = new THREE.Group();
  G.kopf.add(frisur);
  var helm = new THREE.Group();
  G.kopf.add(helm);
  M.helm.side = THREE.DoubleSide;                         // von unten sieht man in den Helm hinein
  M.polster = mat(0x33363d, 0.9);                          // Keder, Mittelstreifen und Kinnriemen
  netz(REITHELM.formen().schale, M.helm, helm); netz(REITHELM.formen().dunkel, M.polster, helm).castShadow = false;
  helm.scale.setScalar(1.12); helm.position.set(0, -0.012, -0.02);      // so passt er auf den runden Klötzchen-Kopf (echter Mensch: siehe passe)
  helm.visible = opt.helm !== false;
  var kappeDeko = new THREE.Group(), kopfDeko = new THREE.Group(), rumpfDeko = new THREE.Group();
  kappeDeko.position.z = REITHELM.MITTE[2]; helm.add(kappeDeko); G.kopf.add(kopfDeko); G.rumpf.add(rumpfDeko);

  function baueFrisur(art) {
    while (frisur.children.length) frisur.remove(frisur.children[0]);
    var haube = netz(new THREE.SphereGeometry(0.111, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M.haare, frisur, 0, 0.1, -0.012);
    haube.scale.set(0.97, 1.08, 1.04);
    haube.rotation.x = -0.35;
    if (art === 'zopf') {
      var z = gelenk(frisur, 0, 0.14, -0.1); z.name = 'wackel';
      netz(kapsel(0.04, 0.3), M.haare, z, 0, -0.13, -0.03).rotation.x = 0.25;
    } else if (art === 'zoepfe') {
      for (var k = -1; k <= 1; k += 2) {
        var zz = gelenk(frisur, k * 0.085, 0.06, -0.05); zz.name = 'wackel';
        netz(kapsel(0.03, 0.26), M.haare, zz, 0, -0.12, 0);
      }
    } else if (!MODE.frisur(art, frisur, M.haare, 0.09)) {
      netz(new THREE.SphereGeometry(0.1, 12, 8), M.haare, frisur, 0, 0.06, -0.035).scale.set(1.02, 0.9, 0.9);
    }
  }

  // Arme
  ['L', 'R'].forEach(function (seite) {
    var v = seite === 'L' ? 1 : -1;
    var arm = G['arm' + seite] = gelenk(G.rumpf, v * 0.175, 0.43, 0);
    netz(new THREE.SphereGeometry(0.055, 10, 8), M.jacke, arm);
    netz(kapsel(0.045, 0.27), M.jacke, arm, 0, -0.125, 0);
    var ell = G['ell' + seite] = gelenk(arm, 0, -0.25, 0);
    netz(kapsel(0.038, 0.25), M.jacke, ell, 0, -0.11, 0);
    netz(new THREE.SphereGeometry(0.04, 8, 8), M.haut, ell, 0, -0.25, 0);
    G['hand' + seite] = gelenk(ell, 0, -0.26, 0);
    // Beine
    var bein = G['bein' + seite] = gelenk(huefte, v * 0.085, -0.02, 0);
    netz(kapsel(0.075, 0.42), M.hose, bein, 0, -0.19, 0);
    var knie = G['knie' + seite] = gelenk(bein, 0, -0.39, 0);
    netz(kapsel(0.058, 0.4), M.stiefel, knie, 0, -0.18, 0);
    netz(kapsel(0.048, 0.2), M.stiefel, knie, 0, -0.375, 0.05).rotation.x = Math.PI / 2;
  });

  function helmAuf(an) { helm.visible = !!an; if (mensch && mensch.helm) mensch.helm(helm.visible); }      // die Haare müssen wissen, ob ein Helm darauf sitzt
  function setzeOutfit(o) {
    M.jacke.color.set(o.jacke); M.hose.color.set(o.hose); M.stiefel.color.set(o.stiefel);
    M.haare.color.set(o.haare); M.helm.color.set(o.helm || '#111111');
    if (frisur.userData.art !== o.frisur) { baueFrisur(o.frisur); frisur.userData.art = o.frisur; }
    MODE.kappe(kappeDeko, o, REITHELM.MITTE[0], REITHELM.MITTE[1]);
    MODE.kopf(kopfDeko, o, 0.09);
    MODE.koerper(rumpfDeko, o, { y: 0.27, b: 0.144, t: 0.098, hals: 0.5 });
    if (opt.helm === false) helmAuf(!!o.kappeAuf);
    aktOutfit = o;
    // Maedchen oder Junge gewechselt: den anderen Koerper holen
    if (mensch && o.art && o.art !== menschArt) { menschArt = o.art; mensch.weg(); mensch = menschHolen(o); }
    if (mensch) mensch.farben(o);
  }
  // Der echte Mensch (js/mensch.js) ersetzt die Kloetze, sobald er geladen ist. Die Gelenke bleiben und bewegen ihn.
  var teile = [], aktOutfit = outfit || null;
  (function sammle(o) {
    if (o === frisur || o === helm || o === kopfDeko || o === rumpfDeko) return;
    if (o.isMesh) teile.push(o);
    o.children.forEach(sammle);
  })(ganz);
  var menschArt = (outfit && outfit.art) || opt.art || 'maedchen';
  function menschHolen(o) { return MENSCH.haenge({ helm: helm,
    wurzel: wurzel, huefte: huefte, G: G, teile: teile, opt: opt, frisur: frisur,
    outfit: function () { return aktOutfit; },
    helmAn: function () { return helm.visible; },
    // Helm, Frisur und Schmuck sitzen am Kopf-Gelenk: auf die Groesse des echten Kopfes bringen
    passe: function (V) {
      var k = V.kopfHoehe / 0.215;
      kopfDeko.scale.setScalar(k * MENSCH.KOPF.mal); kopfDeko.position.set(0, MENSCH.KOPF.hoch * k, MENSCH.KOPF.vor * k);
      if (mensch && mensch.helm) mensch.helm(helm.visible);
      helm.scale.setScalar(k); helm.position.set(0, 0, 0);            // der Reithelm ist schon nach diesem Kopf gemessen
      rumpfDeko.position.y = G.armL.position.y - 0.43;
    }
  }, o); }
  var mensch = menschHolen(outfit);
  if (outfit) setzeOutfit(outfit);
  // Kleine Kinder (Ferienkinder): die ganze Figur ist kleiner, der Kopf etwas größer – so sehen Kinder aus
  if (opt.kind) { wurzel.scale.setScalar(KIND.groesse); G.kopf.scale.setScalar(KIND.kopf); }

  // ---------- Bewegung ----------
  var NAMEN = ['rumpf', 'kopf', 'armL', 'armR', 'ellL', 'ellR', 'beinL', 'beinR', 'knieL', 'knieR', 'ganz'];
  var ziel = {}, ist = {}, hoeheZiel = 0.8, hoeheIst = 0.8;
  NAMEN.forEach(function (n) { ziel[n] = [0, 0, 0]; ist[n] = [0, 0, 0]; });
  function setzePose(pose, sofort) {
    if (pose === 'reiten' && opt.kind) pose = 'reitenKind';
    if (typeof pose === 'string') pose = FIGUR_POSEN[pose] || {};
    NAMEN.forEach(function (n) {
      var p = pose[n] || [0, 0, 0];
      ziel[n][0] = p[0]; ziel[n][1] = p[1]; ziel[n][2] = p[2];
      if (sofort) { ist[n][0] = p[0]; ist[n][1] = p[1]; ist[n][2] = p[2]; G[n].rotation.set(p[0], p[1], p[2]); }
    });
    hoeheZiel = pose.hoch === undefined ? hoeheZiel : pose.hoch;
    if (sofort) { hoeheIst = hoeheZiel; huefte.position.y = hoeheZiel; }
  }
  // Gehen: phase laeuft mit der Strecke, staerke 0..1 (1 = laufen)
  var gehStaerke = 0, gehPhase = 0, flatter = 0;
  function gehe(phase, staerke) { gehPhase = phase; gehStaerke = staerke; }
  // ---------- echte Bewegungen (Motion Capture, js/bewegungen.js) ----------
  var MC = MOCAP.GELENKE, mcQ = [], mcP = [0, 1, 0], mcA = MOCAP.neu(), mcB = MOCAP.neu(), mcW = 0, mcWeich = 0;
  var mcClip = null, mcZeit = 0, mcTempo = 1, mcDanach = null, mcArt = '', mcFrei = false;
  var ruheZeit = Math.random() * 20, schauIn = 6 + Math.random() * 20, schauZeit = -1, schauClip = null;
  for (var mi = 0; mi < MC.length; mi++) mcQ.push(new THREE.Quaternion());
  var EINS = new THREE.Quaternion();
  // spielt eine aufgenommene Bewegung mit dem ganzen Koerper; spiele(null) beendet sie
  function spiele(name, o) {
    o = o || {};
    var c = name ? MOCAP.hol(name) : null;
    if (c === mcClip && c) { mcTempo = o.tempo || 1; return !!c; }
    mcClip = c; mcZeit = o.ab === undefined ? 0 : o.ab * (c ? c.dauer : 0); mcTempo = o.tempo || 1; mcDanach = o.danach || null; mcWeich = 0.3;
    return !!c;
  }
  function posenFrei() {
    for (var i = 0; i < NAMEN.length; i++) { var z = ziel[NAMEN[i]]; if (Math.abs(z[0]) + Math.abs(z[1]) + Math.abs(z[2]) > 0.02) return false; }
    return Math.abs(hoeheZiel - 0.8) < 0.02;
  }
  function gesperrt(n) {
    if (mcFrei) return false;
    if (n === 'huefte') return false;
    var z = ziel[n.charAt(0) === 'e' ? 'arm' + n.charAt(3) : n.charAt(0) === 'k' && n !== 'kopf' ? 'bein' + n.charAt(4) : n];
    var eigen = ziel[n];
    return Math.abs(z[0]) + Math.abs(z[1]) + Math.abs(z[2]) + Math.abs(eigen[0]) + Math.abs(eigen[1]) + Math.abs(eigen[2]) > 0.25;
  }
  function mocap(dt) {
    var soll = 0, art = '', i, gehen = MOCAP.hol('gehen'), aus = null;
    mcFrei = false;
    if (mcClip) {
      mcZeit += dt * mcTempo;
      if (!mcClip.schleife && mcZeit >= mcClip.dauer) {
        var d = mcDanach; mcDanach = null;
        if (typeof d === 'string') { spiele(d); } else { mcClip = null; mcWeich = 0.3; if (d) d(); }
      }
    }
    if (mcClip) { MOCAP.lies(mcClip, mcZeit, mcA); aus = mcA; soll = 1; art = 'clip'; mcFrei = true; }
    else if (gehStaerke > 0.03 && gehen && Math.abs(hoeheZiel - 0.8) < 0.02 && opt.mocap !== false) {
      var runde = gehPhase / (Math.PI * 2) - 0.25, rennen = MOCAP.hol('laufen');
      MOCAP.liesRunde(gehen, runde, mcA); aus = mcA;
      var wr = rennen ? Math.max(0, Math.min(1, (gehStaerke - 0.86) / 0.1)) : 0;
      if (wr > 0) { MOCAP.liesRunde(rennen, runde, mcB); MOCAP.mische(mcA, mcB, wr); }
      soll = Math.min(1, gehStaerke / 0.3); art = 'geh';
    } else if (opt.mocap !== false && posenFrei() && MOCAP.hol('stehen')) {
      ruheZeit += dt; schauIn -= dt;
      if (schauIn < 0 && schauZeit < 0) { schauClip = MOCAP.hol(Math.random() < 0.5 ? 'umschauen' : 'umschauen2'); schauZeit = 0; mcWeich = 0.5; }
      if (schauZeit >= 0 && schauClip) {
        schauZeit += dt; MOCAP.lies(schauClip, schauZeit, mcA);
        if (schauZeit >= schauClip.dauer) { schauZeit = -1; schauIn = 14 + Math.random() * 25; mcWeich = 0.5; }
      } else { schauZeit = -1; MOCAP.lies(MOCAP.hol('stehen'), ruheZeit, mcA); }
      aus = mcA; soll = 1; art = 'ruhe';
    }
    if (art !== mcArt) { mcArt = art; mcWeich = Math.max(mcWeich, 0.3); if (art !== 'ruhe') schauZeit = -1; }
    mcW += (soll - mcW) * Math.min(1, dt * 7);
    if (aus) {
      var k = mcWeich > 0 ? Math.min(1, dt * 12) : 1;
      mcWeich = Math.max(0, mcWeich - dt);
      for (i = 0; i < MC.length; i++) mcQ[i].slerp(aus.q[i], k);
      mcP[0] += (aus.p[0] - mcP[0]) * k; mcP[1] += (aus.p[1] - mcP[1]) * k; mcP[2] += (aus.p[2] - mcP[2]) * k;
    }
    if (mcW < 0.004) { mcW = 0; huefte.quaternion.copy(EINS); huefte.position.x = 0; huefte.position.z = 0; return false; }
    huefte.quaternion.copy(EINS).slerp(mcQ[0], mcW);
    for (i = 1; i < MC.length; i++) if (!gesperrt(MC[i])) G[MC[i]].quaternion.slerp(mcQ[i], mcW);
    huefte.position.set(mcP[0] * 0.8 * mcW, hoeheIst * (1 + (mcP[1] - 1) * mcW), mcP[2] * 0.8 * mcW);
    return art === 'geh' || art === 'clip';
  }
  // SOHLE: Die Stiefel sind unten etwas dünner als gerechnet, ohne diese Zahl würde die Figur 2 cm schweben (ausgemessen).
  // Die Füße stehen AUF dem Boden, nie darin. Zuerst fragen wir den Hof, ob hier Dielen, Pflaster oder ein Teppich liegen (baueFigur.boden).
  // Dann rechnen wir für beide Schuhe aus, wo Ferse und Zehenspitze gerade sind. Steckt eine im Boden, heben wir die ganze Figur ein Stück an.
  var SOHLE = -0.014, FERSE = -0.085, ZEHE = 0.175, belag = 0, fv = new THREE.Vector3();
  function tiefsterSchuh() {
    var tief = 9;
    ['L', 'R'].forEach(function (s) {
      var bein = G['bein' + s], knie = G['knie' + s], lang = 0.8 + bein.position.y + knie.position.y;      // vom Knie bis zur Sohle
      [FERSE, ZEHE].forEach(function (vor) {
        fv.set(0, -lang, vor).applyQuaternion(knie.quaternion).add(knie.position).applyQuaternion(bein.quaternion).add(bein.position).applyQuaternion(huefte.quaternion);
        tief = Math.min(tief, fv.y + huefte.position.y);
      });
    });
    return tief;
  }
  function stelleAufBoden(dt) {
    var soll = baueFigur.boden ? baueFigur.boden(wurzel) / (wurzel.scale.y || 1) : 0;
    belag += (soll - belag) * Math.min(1, dt * 14);
    huefte.position.y += Math.max(-0.03, SOHLE - tiefsterSchuh()) + belag;      // höchstens 3 cm hinunter: Beim Laufen darf man kurz in der Luft sein
  }
  function bewege(dt) {
    var k = Math.min(1, dt * 9), i, n;
    for (i = 0; i < NAMEN.length; i++) {
      n = NAMEN[i];
      var r = ist[n], z = ziel[n];
      r[0] += (z[0] - r[0]) * k; r[1] += (z[1] - r[1]) * k; r[2] += (z[2] - r[2]) * k;
      G[n].rotation.set(r[0], r[1], r[2]);
    }
    hoeheIst += (hoeheZiel - hoeheIst) * k;
    huefte.position.y = hoeheIst;
    var echt = mocap(dt);
    if (gehStaerke > 0.01 && !echt) {
      var s = Math.sin(gehPhase), c = Math.cos(gehPhase), a = 0.55 * gehStaerke;
      G.beinL.rotation.x += -s * a; G.beinR.rotation.x += s * a;
      G.knieL.rotation.x += Math.max(0, c) * a * 1.5; G.knieR.rotation.x += Math.max(0, -c) * a * 1.5;
      if (Math.abs(ziel.armL[0]) < 0.3) G.armL.rotation.x += s * a * 0.8;
      if (Math.abs(ziel.armR[0]) < 0.3) G.armR.rotation.x += -s * a * 0.8;
      huefte.position.y += Math.abs(c) * 0.025 * gehStaerke;
    }
    if (hoeheZiel > 0.78 && hoeheZiel < 0.82) stelleAufBoden(dt);
    for (i = 0; i < frisur.children.length; i++) {
      var h = frisur.children[i];
      if (h.name === 'wackel') h.rotation.x = Math.sin(gehPhase * 2) * 0.15 * gehStaerke + (typeof STURM !== 'undefined' ? STURM.wehen() * 0.9 : 0);
    }
    flatter += dt;
    for (i = 0; i < rumpfDeko.children.length; i++) {
      var fl = rumpfDeko.children[i];
      if (fl.name === 'fluegel') fl.rotation.y = fl.userData.seite * (0.5 + Math.sin(flatter * 7) * 0.3);
      else if (fl.name === 'umhang') fl.rotation.x = 0.16 + gehStaerke * 0.35 + Math.sin(flatter * 5) * 0.05 * gehStaerke;
    }
  }
  return {
    wurzel: wurzel, huefte: huefte, gelenke: G, material: M,
    setzeOutfit: setzeOutfit, setzePose: setzePose, gehe: gehe, bewege: bewege, spiele: spiele, mensch: function () { return mensch; },
    spielt: function () { return !!mcClip; }, tiefsterSchuh: tiefsterSchuh,
    setzeHelm: helmAuf,
    setzeHoehe: function (y, sofort) { hoeheZiel = y; if (sofort) { hoeheIst = y; huefte.position.y = y; } }
  };
}
