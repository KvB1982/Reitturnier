// ============================================================
//  GANGART  -  so laeuft ein echtes Pferd: Schritt, Trab, Galopp,
//  Sprung und ruhiges Stehen
//
//  Die Idee: Wir sagen nicht, wie sich jeder Knochen dreht. Wir sagen nur,
//  wo die HUFE sein sollen. Steht ein Huf auf dem Boden, bleibt er dort
//  kleben, waehrend das Pferd darueber hinweglaeuft. Danach schwingt er im
//  Bogen nach vorne. Wie sich Schulter, Knie und Sprunggelenk dazu beugen
//  muessen, rechnet der Computer aus (das heisst "inverse Kinematik").
//
//  Masse in Metern, von der Seite gesehen: f = nach vorne, u = nach oben.
//  Winkel im Bogenmass: plus = oben kippt nach vorne (das untere Ende geht nach hinten).
// ============================================================
var GANGART = (function () {
  'use strict';
  // Zum Vergleich: ?altegaenge hinter der Adresse zeigt die alten Bewegungen, ?altepferde die Pferde ohne die neuen Haare
  var PI2 = Math.PI * 2, BILDER = 48;

  // beine: wann setzt welcher Huf auf (0 bis 1)? Reihenfolge: vorne links, vorne rechts, hinten links, hinten rechts
  // boden: so lange bleibt der Huf am Boden (0,5 = die halbe Zeit) · weg: Meter pro Bewegungsablauf (wie im Spiel)
  // hub: so hoch schwingt der Huf (vorne, hinten) · tief: so viel tiefer geht der Koerper
  var ARTEN = {
    schritt: { beine: [0.25, 0.75, 0, 0.5], boden: 0.56, weg: 1.9, hub: [0.10, 0.07], falten: [0.95, 0.75], tief: 0.06, laden: 0.25 },
    trab: { beine: [0, 0.5, 0.5, 0], boden: 0.35, weg: 2.9, hub: [0.20, 0.14], falten: [1.45, 1.05], tief: 0.065, laden: 0.5 },
    galopp: { beine: [0.27, 0.5, 0, 0.25], boden: 0.255, weg: 4.19, hub: [0.24, 0.2], falten: [1.6, 1.15], tief: 0.07, laden: 0.6 }
  };

  function weich(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  // weiche Kurve durch Punkte [[t, wert], ...]
  function kurve(K, t) {
    if (t <= K[0][0]) return K[0][1];
    for (var i = 1; i < K.length; i++) if (t <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * weich(K[i - 1][0], K[i][0], t);
    return K[K.length - 1][1];
  }
  // einen Pfeil (f, u) drehen
  function dreh(v, w) { var c = Math.cos(w), s = Math.sin(w); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]; }
  function winkel(v) { return Math.atan2(v[0], v[1]); }          // Richtung eines Pfeils, passend zu dreh()

  // szene: das Modell in Ruhelage · mass: { faktor, bodenY } · hufe: Unterkante der Hufe [{ f, u }, ...]
  function baue(szene, mass, hufe) {
    var K = {}, F = mass.faktor, schlimm = {};
    szene.updateMatrixWorld(true);
    szene.traverse(function (o) { if (o.isBone) K[o.name.replace(/_\d+$/, '')] = o; });
    var R = {}, v = new THREE.Vector3(), namen = Object.keys(K);
    namen.forEach(function (n) {
      var b = K[n]; b.getWorldPosition(v);
      R[n] = { f: -v.x * F, u: (v.y - mass.bodenY) * F, q: b.quaternion.clone(), p: b.position.clone(), w: b.getWorldQuaternion(new THREE.Quaternion()) };
    });
    function pfeil(a, b) { return [R[b].f - R[a].f, R[b].u - R[a].u]; }
    var SEITE = ['L', 'R', 'L', 'R'], qe = new THREE.Quaternion(), qz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), inv = new THREE.Matrix4();

    // Knochen im Raum drehen: w = kippen nach vorne, extra = zusaetzliche Drehung (fuer Schweif und Ohren)
    function setze(n, w, extra) {
      var b = K[n]; if (!b) return;
      b.parent.getWorldQuaternion(qe).invert();
      qz.setFromAxisAngle(Z, w); if (extra) qz.multiply(extra);
      b.quaternion.copy(qe).multiply(qz).multiply(R[n].w);
      b.updateWorldMatrix(false, true);
    }
    // Knochen an eine Stelle schieben (f, u; seitlich bleibt er, wo er ist)
    function schiebe(n, df, du) {
      var b = K[n]; b.position.copy(R[n].p); b.updateWorldMatrix(true, false); b.getWorldPosition(v);
      v.x -= df / F; v.y += du / F;
      b.position.copy(v).applyMatrix4(inv.copy(b.parent.matrixWorld).invert());
      b.updateWorldMatrix(false, true);
    }
    function ort(n) { K[n].getWorldPosition(v); return [-v.x * F, (v.y - mass.bodenY) * F]; }

    // ---------- ein Vorderbein: Hufspitze soll nach (f, u) ----------
    function vorderbein(nr, f, u, huf, fessel, schulter, gleit) {
      var s = SEITE[nr], O = 'upper_arm' + s, U = 'forearm' + s, H = 'hand' + s, T = 'f_toe' + s;
      schiebe('shoulder' + s, gleit, 0);
      setze('shoulder' + s, schulter);
      var spitze = [hufe[nr].f - R[T].f, hufe[nr].u - R[T].u];
      var a = dreh(spitze, huf), b = dreh(pfeil(H, T), fessel);
      var ziel = [f - a[0] - b[0], u - a[1] - b[1]], e = ort(O), d = [ziel[0] - e[0], ziel[1] - e[1]];
      var l1 = pfeil(O, U), l2 = pfeil(U, H), L1 = Math.hypot(l1[0], l1[1]), L2 = Math.hypot(l2[0], l2[1]);
      var D = Math.hypot(d[0], d[1]), Dm = Math.min(D, (L1 + L2) * 0.9995), fehlt = D - Dm;
      D = Math.max(Dm, Math.abs(L1 - L2) + 0.05);
      var beta = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
      // Das Knie zeigt nach vorne
      var w1 = winkel(d) - beta, oben = [Math.sin(w1) * L1, Math.cos(w1) * L1];
      var unten = [d[0] / Math.hypot(d[0], d[1]) * D - oben[0], d[1] / Math.hypot(d[0], d[1]) * D - oben[1]];
      setze(O, w1 - winkel(l1)); setze(U, winkel(unten) - winkel(l2)); setze(H, fessel); setze(T, huf);
      return fehlt;
    }
    // ---------- ein Hinterbein ----------
    // Knie und Sprunggelenk beugen sich beim Pferd immer zusammen (sie sind durch Sehnen verbunden)
    function hinterbein(nr, f, u, huf) {
      var s = SEITE[nr], O = 'thigh' + s, U = 'shin' + s, H = 'foot' + s, T = 'r_toe' + s;
      var a = dreh([hufe[nr].f - R[T].f, hufe[nr].u - R[T].u], huf), h = ort(O);
      var d = [f - a[0] - h[0], u - a[1] - h[1]], D = Math.hypot(d[0], d[1]);
      var l1 = pfeil(O, U), l2 = pfeil(U, H), l3 = pfeil(H, T);
      function summe(t) { var x = dreh(l2, t), y = dreh(l3, t - 1.12 * t - 0); return [l1[0] + x[0] + y[0], l1[1] + x[1] + y[1]]; }
      function lang(t) { var x = summe(t); return Math.hypot(x[0], x[1]); }
      var lo = -0.62, hi = 1.5, fehlt = 0;
      if (D > lang(lo)) { fehlt = D - lang(lo); hi = lo; }
      for (var i = 0; i < 30; i++) { var m = (lo + hi) / 2; if (lang(m) > D) lo = m; else hi = m; }
      var t = (lo + hi) / 2, w = winkel(d) - winkel(summe(t));
      while (w > Math.PI) w -= PI2; while (w < -Math.PI) w += PI2;
      setze('pelvis' + s, w * 0.12); setze(O, w); setze(U, w + t); setze(H, w - 0.12 * t); setze(T, huf);
      return fehlt;
    }

    var LINKS = new THREE.Vector3(0, 0, 1), HOCH = new THREE.Vector3(0, 1, 0), LAENGS = new THREE.Vector3(1, 0, 0);
    // ---------- Rumpf, Hals, Schweif ----------
    // B: { du, nick, becken, hals, kopf, schweif, wedel, ohr }
    function rumpf(B) {
      var m = [(R.spine009.f + R.spine007.f) / 2, R.spine009.u], w = R.spine005, p = dreh([w.f - m[0], w.u - m[1]], B.nick);
      schiebe('spine005', m[0] + p[0] - w.f + (B.df || 0), m[1] + p[1] - w.u + B.du);
      setze('spine005', B.nick + B.becken * 0.5); setze('spine006', B.nick + B.becken);
      setze('spine007', B.nick + B.becken * 0.7); setze('spine008', B.nick + B.becken * 0.3);
      setze('spine009', B.nick); setze('spine010', B.nick);
      setze('spine011', B.nick + B.hals * 0.4); setze('spine012', B.nick + B.hals * 0.7);
      setze('spine014', B.nick + B.hals * 0.9); setze('spine015', B.nick + B.hals); setze('spine016', B.nick + B.hals * 0.7 + B.kopf * 0.4);
      setze('skull', B.nick + B.kopf);
      var W = B.wedel || 0;
      ['spine004', 'spine003', 'spine002', 'spine001', 'spine'].forEach(function (n, i) {
        var q = new THREE.Quaternion().setFromAxisAngle(LAENGS, W * (0.35 + i * 0.22));
        setze(n, B.schweif * [0.55, 0.9, 1, 0.92, 0.75][i] + (B.welle || 0) * Math.sin((B.t || 0) * PI2 * (B.takt || 1) - i * 0.75) * (0.3 + i * 0.25), q);
      });
      ['earL', 'earR'].forEach(function (n, i) {
        if (!K[n]) return;
        var q = new THREE.Quaternion().setFromAxisAngle(HOCH, (B.ohr ? B.ohr[i] : 0));
        setze(n, B.nick + B.kopf + (B.ohrZurueck || 0), q);
      });
    }

    // ---------- Lauf: wo ist Huf nr zur Zeit t? ----------
    function lauf(A, nr, t) {
      var hinten = nr > 1, p = ((t - A.beine[nr]) % 1 + 1) % 1, d = A.boden, E = d * A.weg;
      var mitte = hinten ? (hufe[2].f + hufe[3].f) / 2 - 0.02 : hufe[nr].f - 0.115, f, u = 0, huf, last = 0, ab = 0.62, falt = A.falten[hinten ? 1 : 0];
      if (p < d) {
        var s = p / d;
        f = mitte + E * (0.5 - s);
        huf = ab * weich(0.66, 1.02, s); last = Math.sin(Math.PI * Math.min(1, s * 1.08)); if (last < 0) last = 0;
      } else {
        var q = (p - d) / (1 - d), m = -A.weg * (1 - d) * (hinten ? 0.42 : 0.5), q2 = q * q, q3 = q2 * q;
        f = mitte - E / 2 + E * (3 * q2 - 2 * q3) + m * (q3 - 2 * q2 + q) + m * (q3 - q2);
        u = A.hub[hinten ? 1 : 0] * Math.pow(Math.sin(Math.PI * Math.pow(q, 0.8)), 1.25);
        huf = kurve([[0, ab], [0.3, falt], [0.86, -0.12], [1, 0]], q);
      }
      return { f: f, u: u, huf: huf, last: last, rel: (f - mitte), schwung: p < d ? 0 : Math.sin(Math.PI * (p - d) / (1 - d)) };
    }

    var geaendert = namen.filter(function (n) { return /^(spine|skull|ear[LR]$|shoulder|upper_arm|forearm|hand|f_toe|pelvis[LR]|thigh|shin|foot|r_toe)/.test(n); });
    function aufnehmen(name, dauer, bilder, male) {
      var zeiten = [], q = {}, p = { spine005: [], shoulderL: [], shoulderR: [] };
      geaendert.forEach(function (n) { q[n] = []; });
      for (var i = 0; i <= bilder; i++) {
        namen.forEach(function (n) { K[n].quaternion.copy(R[n].q); K[n].position.copy(R[n].p); });
        szene.updateMatrixWorld(true);
        male(i / bilder);
        zeiten.push(i / bilder * dauer);
        geaendert.forEach(function (n) {
          var a = q[n], Q = K[n].quaternion, l = a.length;           // immer den kurzen Weg drehen
          if (l && a[l - 4] * Q.x + a[l - 3] * Q.y + a[l - 2] * Q.z + a[l - 1] * Q.w < 0) a.push(-Q.x, -Q.y, -Q.z, -Q.w); else a.push(Q.x, Q.y, Q.z, Q.w);
        });
        for (var k in p) { var P = K[k].position; p[k].push(P.x, P.y, P.z); }
      }
      var spuren = geaendert.map(function (n) { return new THREE.QuaternionKeyframeTrack(K[n].name + '.quaternion', zeiten, q[n]); });
      for (var k2 in p) spuren.push(new THREE.VectorKeyframeTrack(K[k2].name + '.position', zeiten, p[k2]));
      namen.forEach(function (n) { K[n].quaternion.copy(R[n].q); K[n].position.copy(R[n].p); });
      szene.updateMatrixWorld(true);
      return new THREE.AnimationClip(name, dauer, spuren);
    }

    function gangart(name, koerper) {
      var A = ARTEN[name], arg = [];
      var clip = aufnehmen(name, 1, BILDER, function (t) {
        var B = koerper(t); B.t = t; B.du -= A.tief; rumpf(B);
        for (var nr = 0; nr < 4; nr++) {
          var H = lauf(A, nr, t), x;
          if (nr < 2) x = vorderbein(nr, H.f, H.u, H.huf, H.huf * 0.75 - H.last * A.laden, Math.max(-0.5, Math.min(0.42, -H.rel * 0.62 - H.schwung * 0.1)), H.rel * 0.12);
          else x = hinterbein(nr, H.f, H.u, H.huf - H.last * 0.0);
          if (H.u === 0 && x > 0.004) arg.push([nr, +(((t - A.beine[nr]) % 1 + 1) % 1 / A.boden).toFixed(2), +x.toFixed(3)].join(' '));
        }
      });
      schlimm[name] = arg.join(' | ');
      return clip;
    }
    function c(t, spitze, oft) { return Math.cos(PI2 * (t - spitze) * (oft || 1)); }      // Welle, die bei "spitze" am hoechsten ist

    var schritt = gangart('schritt', function (t) {
      return { du: 0.012 * c(t, 0.05, 2), nick: 0.012 * c(t, 0.4, 2), becken: 0.015 * c(t, 0.1, 2), hals: 0.1 + 0.065 * c(t, 0.36, 2), kopf: 0.05 + 0.05 * c(t, 0.42, 2), schweif: 0.06, wedel: 0.16 * c(t, 0.1), welle: 0.04, takt: 2 };
    });
    var trab = gangart('trab', function (t) {
      return { du: 0.034 * c(t, 0.43, 2), nick: 0.008 * c(t, 0.2, 2), becken: 0.02 * c(t, 0.1, 2), hals: -0.02 + 0.02 * c(t, 0.25, 2), kopf: 0.02 + 0.02 * c(t, 0.3, 2), schweif: 0.3, wedel: 0.08 * c(t, 0.2), welle: 0.09, takt: 2 };
    });
    var galopp = gangart('galopp', function (t) {
      return { du: 0.055 * c(t, 0.9), nick: 0.075 * c(t, 0.6), becken: -0.13 * c(t, 0.95), hals: 0.16 + 0.1 * c(t, 0.62), kopf: 0.02 + 0.07 * c(t, 0.7), schweif: 0.62, wedel: 0.05 * c(t, 0.2), welle: 0.2, takt: 1, ohrZurueck: 0.12 };
    });
    // Sprung: 0 = Absprung, 0.5 = hoechster Punkt, 1 = Landung. Hoehe und Neigung macht das Spiel.
    var sprung = aufnehmen('sprung', 1, 32, function (t) {
      rumpf({ du: 0, nick: 0, becken: kurve([[0, 0.12], [0.5, 0.05], [0.85, -0.2], [1, -0.16]], t), hals: kurve([[0, -0.05], [0.45, 0.42], [0.8, 0.12], [1, -0.05]], t), kopf: kurve([[0, 0], [0.45, 0.1], [1, 0.02]], t),
        schweif: kurve([[0, 0.35], [0.5, 0.75], [1, 0.95]], t), welle: 0.05, t: t, ohrZurueck: 0.05 });
      for (var nr = 0; nr < 4; nr++) {
        var s = nr % 2 ? t : Math.max(0, t - 0.035), g = hufe[nr].f;         // die Beine sind nie ganz gleich
        if (nr < 2) {
          var hf = kurve([[0, 1.5], [0.45, 1.75], [0.72, 0.7], [0.92, -0.1], [1, -0.12]], s);
          vorderbein(nr, g + kurve([[0, 0.1], [0.45, 0.02], [0.75, 0.42], [1, 0.4]], s), kurve([[0, 0.5], [0.4, 0.72], [0.75, 0.3], [1, 0.04]], s), hf, hf * 0.7, kurve([[0, -0.4], [0.45, -0.62], [0.8, -0.42], [1, -0.28]], s), 0.05);
        } else hinterbein(nr, g + kurve([[0, -0.62], [0.3, -0.62], [0.62, -0.42], [1, 0.35]], s), kurve([[0, 0.02], [0.3, 0.3], [0.65, 0.62], [1, 0.3]], s), kurve([[0, 0.7], [0.4, 1.5], [0.7, 1.35], [1, 0.25]], s));
      }
    });
    // Stehen: atmen, mit den Ohren spielen, mit dem Schweif wedeln, den Kopf ein wenig bewegen
    var steh = aufnehmen('steh', 12, 72, function (t) {
      var kopf = kurve([[0, 0], [0.12, 0], [0.22, 0.13], [0.4, 0.13], [0.5, 0], [0.7, 0.02], [0.8, -0.05], [0.9, 0]], t);
      rumpf({ du: -0.012 + 0.004 * c(t, 0, 3), nick: 0.003 * c(t, 0.1, 3), becken: 0, hals: 0.06 + kopf + 0.008 * c(t, 0.2, 3), kopf: 0.03 + kopf * 0.8, schweif: 0,
        wedel: 0.42 * Math.sin(PI2 * t * 6) * (weich(0.28, 0.34, t) - weich(0.44, 0.5, t)) + 0.3 * Math.sin(PI2 * t * 6) * (weich(0.74, 0.78, t) - weich(0.84, 0.9, t)),
        ohr: [kurve([[0, 0], [0.1, 0], [0.13, 0.7], [0.3, 0.7], [0.34, 0], [1, 0]], t), kurve([[0, 0], [0.55, 0], [0.58, -0.8], [0.72, -0.8], [0.76, 0], [1, 0]], t)] });
      for (var nr = 0; nr < 4; nr++) {
        if (nr < 2) vorderbein(nr, hufe[nr].f - 0.03 + (nr ? 0.03 : 0), 0, 0, -0.12, 0, 0); else hinterbein(nr, hufe[nr].f + (nr === 3 ? 0.05 : 0.02), 0, 0);
      }
    });
    // Grasen: nur Hals und Kopf (das Maul kommt bis ins Gras), dabei wird gezupft und gekaut
    var HALS = /^(spine01|skull|jaw|ear[LR]$)/;
    var tief = aufnehmen('grasen', 8, 64, function (t) {
      var hoch = kurve([[0, 0], [0.62, 0], [0.7, 0.22], [0.8, 0.22], [0.88, 0], [1, 0]], t), zupf = 0.035 * Math.sin(PI2 * t * 10) * (hoch ? 0.3 : 1), seit = 0.12 * Math.sin(PI2 * t);
      var W = { spine010: 0.72, spine011: 1.6, spine012: 2.05, spine014: 2.12, spine015: 2.05, spine016: 1.75, skull: 1.05 };
      for (var n in W) setze(n, W[n] * (1 - hoch) + zupf * (n === 'skull' ? 2 : 0.5), new THREE.Quaternion().setFromAxisAngle(HOCH, seit * (n === 'spine010' ? 0.2 : n === 'spine011' ? 0.5 : 1)));
    });
    tief.tracks = tief.tracks.filter(function (x) { return HALS.test(x.name) && /quaternion$/.test(x.name); });
    return { dauer: 1, neu: true, grasen: tief, schritt: schritt, trab: trab, galopp: galopp, sprung: sprung, steh: steh, fehlt: schlimm };
  }
  // Beim Absprung richtet sich das Pferd nicht mit einem Ruck auf, sondern sanft (sp = 0 bis 1 im Sprung)
  var an = !/altegaenge/.test(location.search);
  function sanft(sp) { return an ? weich(0, 0.2, sp) * weich(0, 0.16, 1 - sp) : 1; }
  return { baue: baue, ARTEN: ARTEN, an: an, sanft: sanft };
})();
