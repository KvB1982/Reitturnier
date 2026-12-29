// ============================================================
//  GEBURTSTAG  -  Euren eigenen Geburtstag mit Lotte feiern
//
//  Ihr sucht euch aus, wann gefeiert wird (Kalender oder Lotte fragen). Wer mag,
//  trägt den echten Geburtstag ein: Dann überrascht euch Lotte an genau diesem Tag.
//  Gefeiert wird bei Sonne am Hoftisch, bei Regen in der Küche vom Bauernhaus.
//
//  So läuft das Fest ab (A.teil):
//    lied → wunsch → kerzen → torte → geschenke → topf → schluss
//
//  Die Kamera steht fest, wie beim Mitessen (js/tisch.js).
//  Ein neues Geschenk ist ein Eintrag in geschenkeSuchen.
// ============================================================
var GEBURTSTAG = (function () {
  'use strict';
  var d = STAND.daten, C = null, A = null, kasten = null, nachher = false, geschaut = -1;       // A = das Fest, das gerade läuft

  // ---------- Zum Einstellen ----------
  var AB = 13, BIS = 18.3;                       // so lange kann ein Fest anfangen
  var KERZEN = [3, 14];                          // so viele Kerzen passen auf die Torte
  var GESCHENK_PAUSE = 28;                       // nach so vielen Spieltagen gibt es wieder richtige Geschenke, dazwischen nur Kleinigkeiten
  var FUND = 0.45;                               // Topfschlagen: so nah muss der Löffel am Topf sein
  var KRABBELN = 1.0;                            // Meter in einer Sekunde
  var BUNT = [0xe84393, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xe67e22, 0x8e44ad];
  var HOCH = TISCH.teile.HOCH;
  // Das Lied: Tonhöhe (Halbtöne über dem c) und wie viele Schläge der Ton dauert
  var LIED = [[7, .75], [7, .25], [9, 1], [7, 1], [12, 1], [11, 2], [7, .75], [7, .25], [9, 1], [7, 1], [14, 1], [12, 2],
    [7, .75], [7, .25], [19, 1], [16, 1], [12, 1], [11, 1], [9, 1.5], [17, .75], [17, .25], [16, 1], [12, 1], [14, 1], [12, 2.5]];
  var SCHLAG = 0.46;                             // so viele Sekunden dauert ein Schlag

  function merk() { return d.geburtstag || (d.geburtstag = {}); }
  function ich() { return KERN.esc(KERN.spieler().name || 'du'); }
  function heute() { return KALENDER.tag(); }
  function gefeiert(tag) { return merk().fest === tag; }
  // Ist heute wirklich der eingetragene Tag? (Uhr vom Gerät)
  function echterTag() { var G = merk(), n = new Date(); return !!G.monat && G.tag === n.getDate() && G.monat === n.getMonth() + 1 && G.jahr !== n.getFullYear(); }
  function geplant() { return TERMINE.fuer(heute()).some(function (t) { return t.id === 'geburtstag'; }); }
  function dran() { return !A && !gefeiert(heute()) && d.stunde >= AB && d.stunde < BIS && geplant(); }
  function tischOrt() { return HAEUSER.essOrt() === 'kueche' ? HAEUSER.KUECHENTISCH : HAEUSER.HOFTISCH; }

  // ================= Die Karte: Wann, und wie viele Kerzen? =================
  function planKarte() {
    var G = merk(), n = G.kerzen || 10, spaet = d.stunde >= BIS - 0.1 || gefeiert(heute());
    var monate = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], tage = '<option value="0">Tag</option>', i;
    for (i = 1; i <= 31; i++) tage += '<option value="' + i + '"' + (G.tag === i ? ' selected' : '') + '>' + i + '.</option>';
    var mon = '<option value="0">Monat</option>' + monate.map(function (m, k) { return '<option value="' + (k + 1) + '"' + (G.monat === k + 1 ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    function sichere() {
      var t = +document.getElementById('gebTag').value, m = +document.getElementById('gebMonat').value;
      if (t && m) { if (G.tag !== t || G.monat !== m) G.jahr = 0; G.tag = Math.min(t, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]); G.monat = m; } else { delete G.tag; delete G.monat; }
      G.kerzen = n; geschaut = -1; STAND.speichere();
    }
    function plane(tag) { return function () { sichere(); C.frei(); TERMINE.waehle('geburtstag', tag, 15); KERN.meldung('🎂 Dein Fest steht im Kalender: ' + (tag === heute() ? 'heute' : 'morgen') + ' ab 15 Uhr!', 'perfekt'); KERN.klang('gut'); }; }
    var k = [];
    if (!spaet) k.push({ text: '🎂 Heute feiern', aktion: plane(heute()) });
    k.push({ text: '📅 Morgen feiern', klasse: spaet ? '' : 'zweit', aktion: plane(heute() + 1) });
    k.push({ text: 'Nur merken', klasse: 'zweit', aktion: function () { sichere(); C.frei(); } });
    C.karte('<h2>🎂 Dein Geburtstag</h2><div class="details">Lotte und ihre Familie feiern mit dir, mit Torte, Geschenken und Topfschlagen!<br><br>Wie viele Kerzen kommen auf die Torte?' +
      '<div class="uhrwahl"><button data-kerze="-1" aria-label="weniger">−</button><b id="gebKerzen">' + n + '</b><button data-kerze="1" aria-label="mehr">＋</button></div>' +
      'Wann hast du in echt Geburtstag? <small>(wenn du magst)</small><div class="gebwahl"><select id="gebTag" aria-label="Tag">' + tage + '</select><select id="gebMonat" aria-label="Monat">' + mon + '</select></div>' +
      '<small>Dann weiß Lotte an dem Tag von selbst Bescheid. Das merkt sich nur dieses Gerät.</small></div>', k, true);
    Array.prototype.forEach.call(document.querySelectorAll('#karte [data-kerze]'), function (b) {
      b.onclick = function (e) { e.stopPropagation(); KERN.klang('klick'); n = Math.max(KERZEN[0], Math.min(KERZEN[1], n + (+b.dataset.kerze))); document.getElementById('gebKerzen').textContent = n; };
    });
  }

  // ================= Werkzeug fürs Fest =================
  var v3 = new THREE.Vector3(), strahl = new THREE.Raycaster(), punkt = new THREE.Vector2(), boden = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function gruppe(bau) { var S = new STUBEN.Sammler(), g = new THREE.Group(); S.ort(0, 0, 0); bau(S); S.fertig(g, A.mat); return g; }
  function dazu(g, x, y, z) { g.position.set(x, y, z); A.g.add(g); return g; }
  function fliege(o, x, y, z, dauer, fertig, bogen) { A.flug.push({ o: o, von: o.position.clone(), nach: new THREE.Vector3(x, y, z), t: 0, dauer: dauer, fertig: fertig, bogen: bogen === undefined ? 0.25 : bogen }); }
  function spaeter(sek, tu) { A.dann.push([sek, tu]); }
  function text(kopf, satz, wahl) {
    if (!kasten) { kasten = document.createElement('div'); kasten.id = 'festText'; document.body.appendChild(kasten); }
    kasten.innerHTML = (kopf ? '<b>' + kopf + '</b>' : '') + '<p>' + satz + '</p><div class="antwort"></div>'; kasten.className = 'da';
    var W = kasten.querySelector('.antwort');
    (wahl || []).forEach(function (w) { var b = document.createElement('button'); b.type = 'button'; b.textContent = w[0]; b.addEventListener('click', function () { if (!A) return; KERN.ton(560, 0.06, 'triangle', 0.1); w[1](); }); W.appendChild(b); });
  }
  function textWeg() { if (kasten) kasten.className = ''; }
  function aufBild(x, y, z) { v3.set(x, y, z).project(C.kamera()); return [(v3.x + 1) / 2 * window.innerWidth, (1 - v3.y) / 2 * window.innerHeight]; }
  function naechstes(e, liste) {
    var beste = null, bd = Math.max(70, window.innerHeight * 0.12);
    liste.forEach(function (l) { var p = aufBild(l[0], l[1], l[2]), w = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (w < bd) { bd = w; beste = l[3]; } });
    return beste;
  }
  // k = [Kamera x, y, z, Blick x, y, z], alles vom Tisch aus gemessen. Hochkant geht die Kamera weiter weg.
  function kamera(k) {
    A.kam = k; A.bw = window.innerWidth; A.bh = window.innerHeight; var s = A.bw / A.bh, w = s < 1 ? Math.min(1.8, 1.3 / s) : 1, T = A.T;
    function l(i) { return k[i + 3] + (k[i] - k[i + 3]) * w; }
    C.setzeKamera({ pos: new THREE.Vector3(T[0] + l(0), l(1), T[1] + l(2)), blick: new THREE.Vector3(T[0] + k[3], k[4], T[1] + k[5]) }, true);
  }
  var KAM = { alle: [-0.5, 3.0, 5.1, -0.1, 1.2, -0.35], torte: [-0.75, 1.95, 1.75, -1.1, 0.95, -0.12], gaben: [-0.5, 2.1, 2.35, -0.5, 0.95, 0] };

  // ================= Aufbauen =================
  function hut(kopf, farbe, tupfer) {
    var g = gruppe(function (S) {
      S.nimm(new THREE.ConeGeometry(0.09, 0.2, 14), farbe, 0, 0, 0).nimm(new THREE.TorusGeometry(0.088, 0.012, 6, 16), tupfer, 0, -0.095, 0, { rx: Math.PI / 2 }).Ku(0.028, tupfer, 0, 0.105, 0);
      for (var i = 0; i < 6; i++) S.Ku(0.012, tupfer, Math.cos(i * 2.4) * (0.07 - i * 0.008), -0.05 + i * 0.022, Math.sin(i * 2.4) * (0.07 - i * 0.008));
    });
    g.position.set(0, 0.3, 0.01); g.rotation.set(-0.1, 0, 0.12); kopf.add(g); A.huete.push(g);
  }
  function krone(kopf) {
    var g = gruppe(function (S) {
      S.nimm(new THREE.CylinderGeometry(0.112, 0.105, 0.05, 20, 1, true), 0xf1c40f, 0, 0, 0).nimm(new THREE.CylinderGeometry(0.1, 0.095, 0.05, 20, 1, true), 0xf1c40f, 0, 0, 0, { sx: -1 });
      for (var i = 0; i < 8; i++) { var w = i * Math.PI / 4; S.nimm(new THREE.ConeGeometry(0.032, 0.07, 4), 0xf1c40f, Math.sin(w) * 0.108, 0.055, Math.cos(w) * 0.108, { ry: w }).Ku(0.012, BUNT[i % 6], Math.sin(w) * 0.11, 0.095, Math.cos(w) * 0.11).Ku(0.011, BUNT[(i + 2) % 6], Math.sin(w + 0.39) * 0.112, 0.004, Math.cos(w + 0.39) * 0.112); }
    });
    g.position.set(0, 0.215, 0); g.rotation.x = -0.1; kopf.add(g); A.huete.push(g);
  }
  // Zwei Pfosten mit Wimpelkette, Luftballons und dem Schild
  function schmuck() {
    var T = A.T, z = -1.95, b = A.kueche ? 1.9 : 2.5, h = 2.95;
    dazu(gruppe(function (S) {
      [-1, 1].forEach(function (v) { S.W(0.035, 0.035, h, 0xf3e3c3, v * b, h / 2, z, null, 8).W(0.17, 0.2, 0.06, 0xb98a55, v * b, 0.03, z, null, 12).Ku(0.055, 0xf1c40f, v * b, h, z); });
      var n = 15, vorX = -b, vorY = h - 0.04;
      for (var i = 1; i <= n; i++) {
        var u = i / n * 2 - 1, x = u * b, y = h - 0.04 - (1 - u * u) * 0.2, lx = x - vorX, ly = y - vorY;
        S.K(Math.hypot(lx, ly), 0.012, 0.012, 0xffffff, (x + vorX) / 2, (y + vorY) / 2, z, { rz: Math.atan2(ly, lx) });
        S.nimm(new THREE.ConeGeometry(0.1, 0.2, 3), BUNT[i % 6], (x + vorX) / 2, (y + vorY) / 2 - 0.11, z, { rx: Math.PI, sz: 0.12 }); vorX = x; vorY = y;
      }
    }), T[0], 0, T[1]);
    A.ballons = [-1, 1].map(function (v) {
      return dazu(gruppe(function (S) {
        [[0, 0.62, 0], [-0.24, 0.46, 0.08], [0.23, 0.42, 0.06], [0.03, 0.3, 0.2]].forEach(function (p, i) {
          var f = BUNT[(i * 2 + (v > 0 ? 1 : 0)) % 6]; S.Ku(0.15, f, p[0], p[1], p[2], { sy: 1.2 }).nimm(new THREE.ConeGeometry(0.03, 0.05, 6), f, p[0], p[1] - 0.195, p[2]);
          var l = Math.hypot(p[0], p[1] - 0.2, p[2]); S.nimm(new THREE.CylinderGeometry(0.004, 0.004, l, 4), 0xffffff, p[0] / 2, (p[1] - 0.2) / 2, p[2] / 2, { rz: -Math.atan2(p[0], p[1] - 0.2), rx: Math.atan2(p[2], p[1] - 0.2) });
        });
      }), T[0] + v * b, h, T[1] + z);
    });
    var t = BAU.tafel('🎂 Alles Gute, ' + (KERN.spieler().name || 'du') + '! 🎂', 0.3, { grund: '#fff3d6', farbe: '#c2185b' }); t.position.set(T[0], 2.32, T[1] + z - 0.02); A.g.add(t); A.schild = t;
    if (t.userData.breite > b * 1.7) t.scale.setScalar(b * 1.7 / t.userData.breite);
  }
  // Die Torte besteht aus zehn Stücken, jedes ist eine eigene Gruppe. So kann man sie wirklich aufschneiden.
  var STUECKE = 10, TR = 0.25, TH = 0.15;
  function torte() {
    A.stuecke = [];
    dazu(gruppe(function (S) { S.W(0.33, 0.3, 0.02, 0xffffff, 0, 0.012, 0, null, 28); }), A.tx, HOCH, A.tz);
    for (var i = 0; i < STUECKE; i++) (function (i) {
      var a = i / STUECKE * Math.PI * 2, l = Math.PI * 2 / STUECKE, m = a + l / 2;
      var o = dazu(gruppe(function (S) {
        function stueck(r, h, f, y) { S.nimm(new THREE.CylinderGeometry(r, r, h, 5, 1, false, Math.PI / 2 - a - l, l), f, 0, y, 0); }
        stueck(TR, TH - 0.02, 0xffd9e6, (TH - 0.02) / 2); stueck(TR + 0.006, 0.022, 0xfff7ef, TH - 0.01);
        // die Schnittflächen: Teig, Erdbeercreme, Teig
        [a + 0.012, a + l - 0.012].forEach(function (w) { [[0xe9bf7a, 0.025, 0.05], [0xe8536b, 0.058, 0.016], [0xe9bf7a, 0.091, 0.05]].forEach(function (q) { S.K(TR - 0.012, q[2], 0.006, q[0], Math.cos(w) * TR / 2, q[1], Math.sin(w) * TR / 2, { ry: -w }); }); });
        S.Ku(0.026, 0xfff7ef, Math.cos(m) * (TR - 0.03), TH + 0.008, Math.sin(m) * (TR - 0.03), { sy: 0.7 }).Ku(0.017, i % 2 ? 0xd11f3a : 0xf1c40f, Math.cos(m) * (TR - 0.03), TH + 0.032, Math.sin(m) * (TR - 0.03));
        for (var k = 0; k < 3; k++) S.Ku(0.012, BUNT[(i + k) % 6], Math.cos(a + l * (k + 0.5) / 3) * (TR + 0.004), 0.03 + (k % 2) * 0.05, Math.sin(a + l * (k + 0.5) / 3) * (TR + 0.004));
      }), A.tx, HOCH + 0.022, A.tz);
      A.stuecke.push({ o: o, m: m, da: true });
    })(i);
    A.kerzen = []; var n = Math.max(KERZEN[0], Math.min(KERZEN[1], merk().kerzen || 10)), r = n > 5 ? 0.165 : 0.11;
    for (var j = 0; j < n; j++) {
      var w = j / n * Math.PI * 2 + 0.2, y = HOCH + 0.022 + TH;
      var o = dazu(gruppe(function (S) { S.W(0.009, 0.009, 0.1, BUNT[j % 6], 0, 0.05, 0, null, 8).W(0.002, 0.002, 0.015, 0x333333, 0, 0.107, 0, null, 4); }), A.tx + Math.cos(w) * r, y, A.tz + Math.sin(w) * r);
      var f = new THREE.Mesh(A.flammeForm, A.flammeMat); f.position.y = 0.128; f.scale.set(1, 1.7, 1); o.add(f); A.kerzen.push({ o: o, f: f, an: true });
    }
  }
  function decke() {
    var T = A.T, lang = A.lang;
    dazu(gruppe(function (S) {
      S.K(lang - 0.06, 0.008, 0.9, 0xfffaf0, 0, HOCH - 0.004, 0); [-0.41, 0.41].forEach(function (v) { S.K(lang - 0.06, 0.004, 0.06, 0xe84393, 0, HOCH + 0.003, v); });
      A.teller.forEach(function (p, i) { TISCH.teile.teller(S, p[0] - T[0], p[1] - T[1], 0.1); TISCH.teile.becher(S, p[2] - T[0], p[3] - T[1], BUNT[i % 6], true); });
      for (var i = 0; i < 26; i++) S.K(0.018, 0.003, 0.018, BUNT[i % 6], -lang / 2 + 0.15 + (i * 0.618 % 1) * (lang - 0.3), HOCH + 0.007, -0.38 + (i * 0.37 % 1) * 0.76, { ry: i });     // Konfetti auf der Decke
    }), T[0], 0, T[1]);
  }

  // ---------- Geschenke ----------
  // Ein Eintrag: von wem, was er sagt, wie es aussieht (bau), was es bewirkt (gib)
  function geschenkeSuchen() {
    var G = merk(), gross = !G.geschenkt || heute() - G.geschenkt >= GESCHENK_PAUSE || echterTag(), n = gross ? 5 : 3, liste = [];
    var P = PFERDE.hol(d.meins) || HOF_PFERDE.filter(function (q) { return q.id === d.meins; })[0] || HOF_PFERDE[0];
    var motive = ['wiese', 'regenbogen', 'stall'], bild = { pferd: P.name, fell: P.fell, motiv: motive[(G.mal || 0) % 3], tag: heute(), saat: 1 + Math.floor(Math.random() * 1e6) };
    liste.push({ wer: 'lotte', satz: 'Das habe ich selbst gemalt. Das ist ' + KERN.esc(P.name) + '!', was: 'Ein Bild von Lotte. Es hängt ab jetzt in deinem Zimmer.', gib: function () { MALBILD.bilder().push(bild); }, bau: function () {
      var t = new THREE.CanvasTexture(MALBILD.male(bild)); t.colorSpace = THREE.SRGBColorSpace; A.muell.push(t);
      var m = new THREE.MeshBasicMaterial({ map: t }), g = gruppe(function (S) { S.K(0.5, 0.39, 0.02, 0xb98a55, 0, 0, 0); }), p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.345), m); A.muell.push(m); p.position.z = 0.012; g.add(p); g.rotation.x = -0.45; return g; } });
    if (gross) {
      var neu = LADEN.filter(function (l) { return /gamaschen|ohren|schleife|decke/.test(l.art) && !d.besitz[l.id]; }), L = neu[Math.floor(Math.random() * neu.length)];
      if (L) liste.push({ wer: 'mama', satz: 'Von Papa und mir. Hoffentlich gefällt dir die Farbe!', was: KERN.esc(L.name) + ' für dein Pferd! Anziehen kannst du es im Reitladen im Stall.', gib: function () { d.besitz[L.id] = true; }, bau: function () {
        var f = new THREE.Color(L.farbe).getHex();
        return gruppe(function (S) {
          if (L.art === 'gamaschen') [-0.12, -0.04, 0.04, 0.12].forEach(function (x) { S.W(0.034, 0.03, 0.16, f, x, 0.02, 0, null, 12).W(0.036, 0.036, 0.016, 0xffffff, x, 0.05, 0, null, 12).W(0.034, 0.034, 0.016, 0xffffff, x, -0.02, 0, null, 12); });
          else if (L.art === 'ohren') { [-0.08, 0.08].forEach(function (x) { S.nimm(new THREE.ConeGeometry(0.045, 0.17, 10), f, x, 0.08, 0); }); S.Ku(0.11, f, 0, -0.03, 0, { sz: 0.5 }).W(0.06, 0.06, 0.012, 0xffffff, 0, -0.08, 0.02, null, 12); }
          else if (L.art === 'schleife') [-0.13, 0, 0.13].forEach(function (x) { S.nimm(new THREE.ConeGeometry(0.045, 0.07, 8), f, x - 0.03, 0, 0, { rz: -Math.PI / 2 }).nimm(new THREE.ConeGeometry(0.045, 0.07, 8), f, x + 0.03, 0, 0, { rz: Math.PI / 2 }).Ku(0.018, 0xffffff, x, 0, 0); });
          else S.K(0.36, 0.06, 0.26, f, 0, 0, 0).K(0.37, 0.02, 0.27, 0xffffff, 0, -0.035, 0).Ku(0.1, 0x6b4426, 0, 0.05, 0, { sy: 0.5, sz: 1.2 });
        }); } });
      liste.push({ wer: 'oma', satz: 'Kauf dir etwas Schönes davon, mein Schatz.', was: 'Eine Karte von Oma Rosa mit 10 🪙!', gib: function () { STAND.belohne(10); }, bau: function () {
        return gruppe(function (S) { S.K(0.24, 0.17, 0.012, 0xfff7ef, 0, 0, 0).Ku(0.03, 0xd11f3a, -0.022, 0.02, 0.008, { sz: 0.3 }).Ku(0.03, 0xd11f3a, 0.022, 0.02, 0.008, { sz: 0.3 }).nimm(new THREE.ConeGeometry(0.045, 0.06, 4), 0xd11f3a, 0, -0.025, 0.006, { rx: Math.PI, sz: 0.25 }); [-0.15, 0, 0.15].forEach(function (x, i) { S.W(0.03, 0.03, 0.01, 0xf1c40f, x, 0.13 + (i % 2) * 0.05, 0.02, { rx: Math.PI / 2 }, 14); }); }); } });
    }
    liste.push({ wer: 'mats', satz: 'Die hab ich ganz allein aus der Erde gezogen!', was: n + ' Möhren von Mats. Sie liegen in deinem Korb.', gib: function () { var k = VORRAT.rein('moehre', n); if (k < n) STAND.belohne(n - k); }, bau: function () {
      return gruppe(function (S) { [-0.1, -0.05, 0, 0.05, 0.1].slice(0, n).forEach(function (x, i) { S.nimm(new THREE.ConeGeometry(0.026, 0.2, 8), 0xf08a24, x, 0, (i % 2) * 0.03, { rx: Math.PI, rz: x * 2 }); S.nimm(new THREE.ConeGeometry(0.02, 0.09, 5), 0x4f9a3f, x * 1.2, 0.14, (i % 2) * 0.03, { rx: Math.PI }); }); }); } });
    return { gross: gross, liste: liste };
  }
  function geschenke() {
    var g = geschenkeSuchen(), n = g.liste.length; A.gross = g.gross;
    A.gaben = g.liste.map(function (Q, i) {
      var b = 0.27 + (i % 2) * 0.03, h = [0.17, 0.2, 0.13, 0.22][i % 4], f = BUNT[(i * 2) % 6], s = BUNT[(i * 2 + 3) % 6], x = A.T[0] - 0.33 + i * 0.4, z = A.T[1] + 0.27;
      var u = dazu(gruppe(function (S) { S.K(b, h, 0.24, f, 0, h / 2, 0).K(0.035, h + 0.002, 0.244, s, 0, h / 2, 0).K(b + 0.004, h + 0.002, 0.035, s, 0, h / 2, 0); }), x, HOCH + 0.004, z);
      var o = dazu(gruppe(function (S) { S.K(b + 0.016, 0.035, 0.256, f, 0, 0, 0).K(0.036, 0.038, 0.26, s, 0, 0, 0).K(b + 0.02, 0.038, 0.036, s, 0, 0, 0); [-1, 1].forEach(function (v) { S.nimm(new THREE.TorusGeometry(0.035, 0.01, 6, 12), s, v * 0.035, 0.045, 0, { rz: v * 0.5, sy: 0.7 }); }); S.Ku(0.016, s, 0, 0.03, 0); }), x, HOCH + h + 0.01, z);
      return { def: Q, u: u, o: o, x: x, z: z, h: h, zu: true };
    });
    A.offen = n;
  }

  // ================= Anfangen =================
  function starte() {
    if (A) return;
    var S = C.S, kueche = HAEUSER.essOrt() === 'kueche', T = kueche ? HAEUSER.KUECHENTISCH : HAEUSER.HOFTISCH, lang = kueche ? 2.8 : 3.2, x = T[0], z = T[1];
    A = { teil: 'lied', T: T, kueche: kueche, lang: lang, g: new THREE.Group(), flug: [], dann: [], huete: [], muell: [], t: 0, stunde: d.stunde, rest: d.wetterRest, woher: [S.x, S.z, S.kurs], mat: TISCH.teile.mat(), klatscht: 0,
      flammeForm: new THREE.SphereGeometry(0.0125, 8, 6), flammeMat: new THREE.MeshBasicMaterial({ color: 0xffc94d }), tx: x - lang / 2 + 0.72, tz: z - 0.02 };
    A.muell.push(A.flammeForm, A.flammeMat, A.mat);
    C.szene.add(A.g); S.x = x - lang / 2 - 0.4; S.z = z; S.kurs = Math.PI / 2; S.tempo = 0; S.figur.gehe(0, 0); S.figur.setzePose('tischSitz', true);
    REDEN.ende(); C.setzeModus('tisch', API); document.body.classList.add('am-tisch'); C.haltFinger(true);
    // Wer sitzt wo? Die Südseite bleibt frei, damit man Torte und Geschenke sieht.
    var Pl = HAEUSER.plaetze(T), kinder = FERIEN.anFest([Pl[5], Pl[2], Pl[4]], kueche), fest = { ohneDazu: true }; A.kinder = kinder;
    function sitz(id, p, y) { fest[id] = { x: p[0], z: p[1], y: y, kurs: Math.atan2(p[2] - p[0], p[3] - p[1]), pose: 'tischSitz', amTisch: true }; }
    sitz('lotte', Pl[0], -0.07);
    if (kinder.length) { fest.mama = { x: x - 0.42, z: z - 1.62, y: 0, kurs: 0, pose: 'steh' }; fest.papa = { x: x + 0.45, z: z - 1.66, y: 0, kurs: -0.1, pose: 'steh' }; }
    else { sitz('mama', Pl[5], -0.14); sitz('papa', Pl[2], -0.14); }
    ['oma', 'mats'].forEach(function (id) { var p = FAMILIE.platz(id, kueche); fest[id] = { x: p.x, z: p.z, y: p.y, kurs: p.kurs, pose: 'tischSitz', amTisch: true }; });
    A.fest = fest; FAMILIE.halteFest(fest);
    // Teller: [x, z, Becher x, Becher z]; zuerst eurer, dann Lotte
    A.teller = [[x - lang / 2 + 0.2, z + 0.02, x - lang / 2 + 0.2, z - 0.24], [Pl[0][0] + 0.05, z - 0.36, Pl[0][0] + 0.24, z - 0.33]];
    (kinder.length ? [Pl[5], Pl[2], Pl[4]].slice(0, kinder.length) : [Pl[5], Pl[2]]).forEach(function (p) { var v = p[1] < z ? -1 : 1; A.teller.push([p[0], z + v * 0.32, p[0] + 0.2, z + v * 0.3]); });
    A.teller.push([x + lang / 2 - 0.2, z + 0.05, x + lang / 2 - 0.36, z + 0.2], [x + lang / 2 - 0.16, z - 0.3, x + lang / 2 - 0.33, z - 0.24]);
    decke(); schmuck(); torte(); geschenke();
    krone(S.figur.gelenke.kopf);
    ['lotte', 'mama', 'papa', 'oma', 'mats'].forEach(function (id, i) { hut(FAMILIE.figur(id).gelenke.kopf, BUNT[i], BUNT[(i + 2) % 6]); });
    kinder.forEach(function (G, i) { hut(G.figur.gelenke.kopf, BUNT[(i + 3) % 6], BUNT[(i + 5) % 6]); });
    kamera(KAM.alle); lied();
  }

  // ---------- Das Lied ----------
  function lied() {
    var t = 0.6; A.klatscht = 1;
    LIED.forEach(function (n) { var f = 261.63 * Math.pow(2, n[0] / 12), l = n[1] * SCHLAG; spaeter(t, function () { KERN.ton(f, l * 0.95, 'triangle', 0.16); KERN.ton(f / 2, l * 0.95, 'sine', 0.1); }); t += l; });
    A.liedEnde = t;
    text('Alle singen', '🎵 Zum Geburtstag viel Glück, zum Geburtstag viel Glück, zum Geburtstag, liebe' + (KERN.spieler().outfit.art === 'junge' ? 'r ' : ' ') + ich() + ', zum Geburtstag viel Glück! 🎵', [['Die Torte!', wunsch]]);
    spaeter(t + 0.6, function () { if (A.teil === 'lied') wunsch(); });
  }
  function wunsch() {
    if (A.teil !== 'lied') return;
    A.teil = 'wunsch'; A.dann = []; A.klatscht = 0; kamera(KAM.torte);
    text('Lotte', 'Wünsch dir etwas! Aber nicht verraten, sonst geht es nicht in Erfüllung.', ['🐴', '🌈', '🤫'].map(function (w) { return [w + ' Ich wünsche mir …', function () { A.wunsch = w; merk().wunsch = w; kerzen(); }]; }));
  }
  // ---------- Kerzen auspusten ----------
  function kerzen() { A.teil = 'kerzen'; zeigeKerzen(); }
  function brennt() { return A.kerzen.filter(function (k) { return k.an; }); }
  function zeigeKerzen() { var n = brennt().length; text('Lotte', n === A.kerzen.length ? 'Und jetzt: tief Luft holen und pusten!' : 'Weiter, ' + (n === 1 ? 'nur noch eine Kerze!' : 'noch ' + n + ' Kerzen!'), [['💨 Pusten', puste]]); }
  function puste() {
    if (A.teil !== 'kerzen') return;
    var l = brennt(), n = Math.min(l.length, 2 + Math.floor(Math.random() * 3)); A.pust = 0.5; KERN.ton(180, 0.3, 'sawtooth', 0.03);
    for (var i = 0; i < n; i++) loesche(l[i]);
    nachPusten();
  }
  function loesche(k) { k.an = false; k.f.visible = false; KERN.ton(900 + Math.random() * 300, 0.05, 'sine', 0.06); }
  function nachPusten() {
    if (brennt().length) { zeigeKerzen(); return; }
    A.teil = 'jubel'; A.klatscht = 1; konfetti(); KERN.klang('perfekt'); kamera(KAM.alle);
    text('Alle', 'Hurra! Hoch soll ' + ich() + ' leben!', [['🔪 Torte anschneiden', anschneiden]]);
  }
  // ---------- Torte ----------
  function anschneiden() {
    if (A.teil !== 'jubel') return;
    A.teil = 'torte'; A.klatscht = 0; A.kerzen.forEach(function (k) { k.o.visible = false; }); kamera(KAM.torte); A.verteilt = 0;
    text('Mama', 'Das erste Stück ist für das Geburtstagskind!', [['🍰 Mein Stück', schneide]]);
  }
  function gibStueck(nr) {
    var s = A.stuecke[nr], p = A.teller[nr], k = 0.62; s.da = false; KERN.ton(420 + nr * 40, 0.07, 'triangle', 0.1); s.o.scale.setScalar(k);
    fliege(s.o, p[0] - Math.cos(s.m) * 0.15 * k, HOCH + 0.02, p[1] - Math.sin(s.m) * 0.15 * k, 0.5, null, 0.22);
  }
  function schneide() {
    if (A.teil !== 'torte') return;
    if (!A.verteilt) { gibStueck(0); A.verteilt = 1; text('Mama', 'Und jetzt bekommt jeder eins.', [['🍰 Für alle', schneide]]); return; }
    A.teil = 'essen'; A.teller.forEach(function (p, i) { if (i) spaeter((i - 1) * 0.22, function () { gibStueck(i); }); });
    A.bissen = 0; zeigeEssen();
  }
  function zeigeEssen() { text('Lotte', ['Erdbeercreme! Die Torte haben Oma und ich gebacken.', 'Mmh! Mats hat schon Creme an der Nase.', 'Ich könnte die ganze Torte allein essen!', 'Den letzten Bissen darfst du mit den Fingern essen.'][A.bissen], [['😋 Abbeißen', beisse]]); }
  function beisse() {
    if (A.teil !== 'essen' || A.flug.length) return;
    A.bissen++; A.iss = 0.8; KERN.ton(240, 0.05, 'square', 0.04);
    A.teller.forEach(function (p, i) { var s = A.stuecke[i], k = [0, 0.48, 0.35, 0.22][A.bissen] || 0; if (s.da) return; if (!k) { s.o.visible = false; return; } s.o.scale.setScalar(k); s.o.position.set(p[0] - Math.cos(s.m) * 0.15 * k, HOCH + 0.02, p[1] - Math.sin(s.m) * 0.15 * k); });
    if (A.bissen < 4) zeigeEssen(); else auspacken();
  }
  // ---------- Auspacken ----------
  function auspacken() { A.teil = 'gaben'; kamera(KAM.gaben); text('Lotte', 'Jetzt die Geschenke! Such dir eins aus und tippe es an.', [['🎁 Das nächste', function () { oeffne(A.gaben.filter(function (g) { return g.zu; })[0]); }]]); }
  function oeffne(g) {
    if (!g || !g.zu || A.teil !== 'gaben' || A.zeigt) return;
    g.zu = false; A.offen--; g.def.gib(); STAND.speichere(); KERN.klang('ziel'); A.klatscht = 0.01;
    fliege(g.o, g.x + 0.1, HOCH + 0.02, g.z - 0.3, 0.7, function () { g.o.visible = false; }, 0.7);
    var o = dazu(g.def.bau(), g.x, HOCH + g.h * 0.5, g.z); o.scale.setScalar(0.4); A.zeigt = { o: o, g: g }; fliege(o, A.T[0] - 0.5, HOCH + 0.5, A.T[1] + 0.42, 0.8, null, 0.1);
    text(FAMILIE.LEUTE[g.def.wer] ? FAMILIE.LEUTE[g.def.wer].name : 'Lotte', '„' + g.def.satz + '“<br><b>' + g.def.was + '</b>', [[A.offen ? 'Danke! Das nächste' : 'Danke, danke, danke!', function () {
      if (!A.zeigt) return; A.zeigt.o.visible = false; g.u.visible = false; A.zeigt = null;
      if (A.offen) auspacken(); else topfFrage();
    }]]);
  }
  // ---------- Topfschlagen ----------
  function topfFrage() {
    A.teil = 'frage'; var G = merk(); if (A.gross) G.geschenkt = heute(); if (echterTag()) G.jahr = new Date().getFullYear(); STAND.speichere(); kamera(KAM.alle);
    text('Mats', 'Topfschlagen! Topfschlagen! Du bekommst die Augen verbunden, und wir rufen „warm“ oder „kalt“.', [['🥄 Au ja!', topfStart], ['Lieber nicht', schluss]]);
  }
  function topfStart() {
    if (A.teil !== 'frage') return;
    var T = A.T, F = A.feld = A.kueche ? { x: 42.9, z: -20.2, b: 1.7, t: 0.75 } : { x: T[0] - 0.1, z: T[1] + 2.75, b: 2.3, t: 1.25 }, S = C.S;
    A.teil = 'topf'; A.klopf = 0;      // in der Küche wird auf dem freien Boden neben dem Tisch gespielt (südlich liegt die Kellerluke)
    S.x = F.x - F.b; S.z = F.z; S.kurs = Math.PI / 2; A.lauf = null;
    do { A.topf = { x: F.x + (Math.random() * 2 - 1) * (F.b - 0.25), z: F.z + (Math.random() * 2 - 1) * (F.t - 0.15) }; } while (Math.hypot(A.topf.x - S.x, A.topf.z - S.z) < F.b * 0.8);
    A.topf.o = dazu(gruppe(function (Q) { Q.W(0.17, 0.15, 0.18, 0xc0392b, 0, 0.1, 0, null, 18).W(0.18, 0.18, 0.02, 0x8e2a20, 0, 0.19, 0, null, 18).Ku(0.035, 0x333333, 0, 0.22, 0); [-1, 1].forEach(function (v) { Q.K(0.06, 0.02, 0.06, 0x333333, v * 0.19, 0.15, 0); }); }), A.topf.x, bodenHoch(), A.topf.z); A.topf.o.visible = false;
    var k = S.figur.gelenke;
    A.binde = gruppe(function (Q) { Q.nimm(new THREE.CylinderGeometry(0.108, 0.108, 0.055, 20, 1, true), 0x2e86c1, 0, 0, 0, { sz: 1.1 }); }); A.binde.position.set(0, 0.1, 0.015); k.kopf.add(A.binde); A.huete.push(A.binde);
    A.loeffel = gruppe(function (Q) { Q.W(0.012, 0.012, 0.26, 0xb98a55, 0, -0.1, 0, null, 8).Ku(0.034, 0xb98a55, 0, -0.25, 0, { sz: 0.5 }); }); (k.handR || k.ellR).add(A.loeffel); if (!k.handR) A.loeffel.position.y = -0.24; A.huete.push(A.loeffel);
    kamera([F.x - T[0], 3.7, F.z - T[1] + 3.4, F.x - T[0], 0.25, F.z - T[1] - 0.3]); topfText('Los geht’s! Tippe auf den Boden, dann krabbelst du dorthin und klopfst.');
  }
  function bodenHoch() { return A.kueche ? 0.06 : 0.01; }
  function topfText(t) { text('Topfschlagen', t, [['🥄 Hier klopfen', klopfe], ['Aufhören', schluss]]); }
  function klopfe() {
    if (A.teil !== 'topf') return;
    var S = C.S, vx = S.x + Math.sin(S.kurs) * 0.35, vz = S.z + Math.cos(S.kurs) * 0.35, w = Math.min(Math.hypot(A.topf.x - vx, A.topf.z - vz), Math.hypot(A.topf.x - S.x, A.topf.z - S.z)); A.klopf++; A.schlag = 0.5;
    if (w < FUND) {
      A.teil = 'gefunden'; A.topf.o.visible = true; A.binde.visible = false; A.lauf = null; S.x = A.topf.x; S.z = A.topf.z - 0.42; S.kurs = 0;      // ihr kniet hinter dem Topf
      [0, 0.12, 0.24].forEach(function (z) { KERN.ton(1250, 0.12, 'square', 0.07, z); }); KERN.klang('perfekt'); konfetti(); A.klatscht = 1;
      STAND.belohne(3); text('Alle', 'Gefunden, mit nur ' + A.klopf + '-mal klopfen! Unter dem Topf liegen Bonbons und 3 🪙.', [['🎉 Juhu!', schluss]]); return;
    }
    KERN.ton(150, 0.08, 'square', 0.1);
    var i = w < 0.8 ? 0 : w < 1.3 ? 1 : w < 2.1 ? 2 : 3; topfText(['🔥 Heiß! Ganz heiß!', '🌞 Warm, es wird wärmer!', '🍃 Lauwarm …', '❄️ Kalt! Ganz kalt!'][i] + (A.klopf > 5 ? ' Schau, der Topf blitzt kurz auf!' : ''));
    if (A.klopf > 5) { A.topf.o.visible = true; spaeter(0.7, function () { if (A.teil === 'topf') A.topf.o.visible = false; }); }
  }
  // ---------- Schluss ----------
  function schluss() {
    if (A.teil === 'schluss') return;
    var S = C.S; A.teil = 'schluss'; A.lauf = null; if (A.binde) { A.binde.visible = false; A.loeffel.visible = false; } if (A.topf) A.topf.o.visible = false;
    S.x = A.T[0] - A.lang / 2 - 0.4; S.z = A.T[1]; S.kurs = Math.PI / 2; A.klatscht = 1; kamera(KAM.alle); konfetti();
    text('Papa', 'Alle mal herschauen und lachen!', [['📸 Klick!', foto]]);
  }
  function foto() {
    KERN.ton(1800, 0.04, 'square', 0.08); KERN.ton(900, 0.06, 'square', 0.08, 0.06);
    var G = merk(), namen = A.kinder.map(function (k) { return k.wer.id; }); G.fest = heute(); G.mal = (G.mal || 0) + 1;
    STAND.tagebuch('geburtstag'); PERSONEN.freund('lotte', 1); namen.forEach(function (n) { PERSONEN.freund(n, 1); }); TERMINE.erlebt('geburtstag'); STAND.speichere(); aufraeumen();
    C.karte('<h2>🎂 Das war dein Fest!</h2><div class="malbuch"><canvas id="gebBild" width="960" height="640"></canvas></div><div class="text">Lotte hat gleich ein Bild davon in ihr Malbuch gemalt.<br><b>❤️ Freundschaft mit Lotte' + (namen.length ? ' und den Ferienkindern' : '') + '</b></div>', [{ text: 'Danke, Lotte!', aktion: function () { C.frei(); } }], true);
    BILDERBUCH.male(document.getElementById('gebBild'), 'geburtstag');
  }

  // Bunte Schnipsel, die herunterfallen (alle zusammen ein Zeichenaufruf)
  function konfetti() {
    if (!A.konf) { var m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), f = new THREE.PlaneGeometry(0.05, 0.035); A.konf = new THREE.InstancedMesh(f, m, 90); A.konf.frustumCulled = false; A.muell.push(m, A.konf); A.g.add(A.konf); A.schnipsel = []; for (var i = 0; i < 90; i++) { A.schnipsel.push({}); A.konf.setColorAt(i, new THREE.Color(BUNT[i % 6])); } }
    var M = A.feld && A.teil === 'gefunden' ? A.feld : { x: A.T[0] - 0.3, z: A.T[1] - 0.2 };
    A.schnipsel.forEach(function (s) { s.x = M.x + (Math.random() - 0.5) * 3.6; s.z = M.z + (Math.random() - 0.5) * 2; s.y = 2 + Math.random() * 1.6; s.v = 0.5 + Math.random() * 0.5; s.w = Math.random() * 6; }); A.konf.visible = true;
  }
  var puppe = new THREE.Object3D();

  function aufraeumen() {
    var S = C.S; textWeg(); C.szene.remove(A.g); A.huete.forEach(function (h) { if (h.parent) h.parent.remove(h); h.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); });
    A.g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); if (A.schild) { A.schild.material.map.dispose(); A.schild.material.dispose(); } A.muell.forEach(function (m) { m.dispose(); });
    S.x = A.woher[0]; S.z = A.woher[1]; S.kurs = A.woher[2]; S.figur.setzePose('steh', true); S.figur.setzeHoehe(0.8, true); S.figur.wurzel.position.set(S.x, 0, S.z); S.figur.wurzel.rotation.y = S.kurs; C.maedchen[0].figur.wurzel.visible = true;
    document.body.classList.remove('am-tisch'); C.setzeKamera(null, true); C.haltFinger(false); FAMILIE.halteFest(null); FERIEN.nachFest(A.kinder); A = null;
  }
  function abbruch() { if (!A) return; aufraeumen(); C.setzeModus('frei'); }

  // ================= Jedes Bild =================
  // Klatschen: im Sitzen und im Stehen. v = Versatz, damit nicht alle gleichzeitig klatschen
  function klatsch(v, steht) {
    var k = Math.abs(Math.sin(A.t * 6 + v)) * 0.3, p = { armL: [-0.95, 0, 0.08 + k], armR: [-0.95, 0, -0.08 - k], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0], rumpf: [0.02, 0, Math.sin(A.t * 3 + v) * 0.03] };
    if (!steht) { p.beinL = [-1.5, 0, 0.08]; p.beinR = [-1.5, 0, -0.08]; p.knieL = [1.5, 0, 0]; p.knieR = [1.5, 0, 0]; p.hoch = 0.62; } else p.hoch = 0.8;
    return p;
  }
  function jubelt(v) { var p = klatsch(v), w = 2.3 + Math.sin(A.t * 7 + v) * 0.2; p.armL = [0, 0, w]; p.armR = [0, 0, -w]; p.ellL = p.ellR = [-0.2, 0, 0]; return p; }
  function gastPose(nr) { return A.klatscht ? klatsch(nr * 1.7) : A.teil === 'essen' ? TISCH.sitzPose(nr, A.t) : 'tischSitz'; }
  function schritt(dt) {
    if (!A) { taeglich(); return; }
    A.t += dt; d.stunde = Math.min(d.stunde, A.stunde + 0.02); if (A.rest !== undefined) d.wetterRest = Math.max(d.wetterRest, A.rest);      // beim Fest stehen Uhr und Wetter fast still
    if (window.innerWidth !== A.bw || window.innerHeight !== A.bh) kamera(A.kam);
    var i, S = C.S, f = S.figur; C.maedchen[0].figur.wurzel.visible = false;
    for (i = A.flug.length - 1; i >= 0; i--) { var F = A.flug[i]; F.t += dt; var k = Math.min(1, F.t / F.dauer), w = k * k * (3 - 2 * k); F.o.position.lerpVectors(F.von, F.nach, w); F.o.position.y += Math.sin(k * Math.PI) * F.bogen; if (k >= 1) { A.flug.splice(i, 1); if (F.fertig) F.fertig(); } }
    var faellig = []; A.dann = A.dann.filter(function (q) { q[0] -= dt; if (q[0] <= 0) { faellig.push(q[1]); return false; } return true; }); for (i = 0; i < faellig.length; i++) { faellig[i](); if (!A) return; }
    if (A.zeigt) { var z = A.zeigt.o; z.scale.setScalar(Math.min(1, z.scale.x + dt * 1.2)); z.rotation.y = Math.sin(A.t * 1.4) * 0.25; }
    A.kerzen.forEach(function (q, j) { if (q.an) q.f.scale.set(1, 1.6 + Math.sin(A.t * 13 + j * 2) * 0.25, 1); });
    A.ballons.forEach(function (b, j) { b.rotation.z = Math.sin(A.t * 0.9 + j * 2) * 0.07; b.rotation.x = Math.sin(A.t * 0.7 + j) * 0.05; });
    if (A.konf && A.konf.visible) { var oben = false; A.schnipsel.forEach(function (s, j) { s.y -= s.v * dt * 1.3; s.w += dt * 4; if (s.y > 0.02) oben = true; puppe.position.set(s.x + Math.sin(s.w) * 0.08, Math.max(-1, s.y), s.z); puppe.rotation.set(s.w, s.w * 0.7, 0); puppe.updateMatrix(); A.konf.setMatrixAt(j, puppe.matrix); }); A.konf.instanceMatrix.needsUpdate = true; if (!oben) A.konf.visible = false; }
    // Alle anderen am Tisch
    ['lotte', 'mama', 'papa', 'oma', 'mats'].forEach(function (id, nr) { var L = A.fest[id]; L.pose = L.amTisch ? gastPose(nr) : A.klatscht ? klatsch(nr, true) : 'steh'; });
    // Ihr selbst
    A.iss = (A.iss || 0) - dt; A.pust = (A.pust || 0) - dt; A.schlag = (A.schlag || 0) - dt;
    if (A.teil === 'topf') krabble(dt, S, f);
    else if (A.teil === 'gefunden') f.setzePose(knien(true));
    else if (A.pust > 0) f.setzePose({ beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.55, 0, 0.16], armR: [-0.55, 0, -0.16], ellL: [-1.05, 0, 0], ellR: [-1.05, 0, 0], rumpf: [0.3, 0, 0], hoch: 0.62 });
    else f.setzePose(A.iss > 0 ? 'tischIss' : /jubel|schluss/.test(A.teil) ? jubelt(0) : A.klatscht === 1 ? klatsch(0.8) : 'tischSitz');
  }
  function knien(hurra) {
    var s = A.schlag > 0 ? Math.sin((0.5 - A.schlag) / 0.5 * Math.PI) : 0, g = A.lauf ? Math.sin(A.t * 9) * 0.25 : 0;
    return { beinL: [-0.25 + g, 0, 0.1], beinR: [-0.25 - g, 0, -0.1], knieL: [1.75, 0, 0], knieR: [1.75, 0, 0], rumpf: [hurra ? 0 : 0.55, 0, 0], kopf: [hurra ? 0 : -0.25, 0, 0], armL: hurra ? [0, 0, 2.4] : [-0.9 - g, 0, 0.1], armR: hurra ? [0, 0, -2.4] : [-1.0 - s * 0.9 + g, 0, -0.1], ellR: [-0.2, 0, 0], hoch: 0.46 };
  }
  function krabble(dt, S, f) {
    var L = A.lauf;
    if (L) {
      var dx = L[0] - S.x, dz = L[1] - S.z, w = Math.hypot(dx, dz), v = Math.min(w, KRABBELN * dt), dreh = Math.atan2(dx, dz) - S.kurs; dreh = Math.atan2(Math.sin(dreh), Math.cos(dreh));
      if (w > 0.02) { S.kurs += dreh * Math.min(1, dt * 7); S.x += dx / w * v; S.z += dz / w * v; } else { A.lauf = null; klopfe(); }
    }
    f.setzePose(knien(false));
  }
  // Einmal am Tag nachschauen: Ist heute der echte Geburtstag? Dann kommt das Fest von selbst in den Kalender.
  function taeglich() {
    if (!C) return;
    if (nachher && !document.body.classList.contains('mit-rede')) { nachher = false; planKarte(); return; }
    if (geschaut === heute()) return; geschaut = heute();
    if (echterTag() && !gefeiert(heute()) && d.stunde < BIS - 0.3 && !geplant()) TERMINE.waehle('geburtstag', heute(), Math.max(15, Math.ceil(d.stunde * 2) / 2));
  }

  // ================= Antippen, Hinweise, Knöpfe =================
  function tipp(e) {
    if (!A) return;
    if (A.teil === 'kerzen') { var l = brennt(), k = naechstes(e, l.map(function (q) { var p = q.o.position; return [p.x, p.y + 0.12, p.z, q]; })); if (k) { A.pust = 0.5; loesche(k); nachPusten(); } else puste(); }
    else if (A.teil === 'torte') schneide();
    else if (A.teil === 'essen') beisse();
    else if (A.teil === 'gaben') { if (!A.zeigt) oeffne(naechstes(e, A.gaben.filter(function (g) { return g.zu; }).map(function (g) { return [g.x, HOCH + g.h / 2, g.z, g]; }))); }
    else if (A.teil === 'topf') {
      punkt.set(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2); strahl.setFromCamera(punkt, C.kamera()); if (!strahl.ray.intersectPlane(boden, v3)) return;
      var F = A.feld; A.lauf = [Math.max(F.x - F.b, Math.min(F.x + F.b, v3.x)), Math.max(F.z - F.t, Math.min(F.z + F.t, v3.z))];
    }
  }
  function hinweisFest() { return { kerzen: 'Drücke auf „Pusten“ oder tippe die Kerzen an.', gaben: 'Tippe ein Geschenk an.', topf: 'Tippe auf den Boden: Dort klopfst du.' }[A && A.teil] || ''; }
  function hinweis() { return A ? hinweisFest() : dran() && d.stunde >= 14.5 ? '🎂 Dein Geburtstagstisch ist gedeckt! Komm zum ' + (HAEUSER.essOrt() === 'kueche' ? 'Küchentisch im Bauernhaus.' : 'Hoftisch vor dem Bauernhaus.') : ''; }
  function marke() { if (!dran() || d.stunde < 14.5) return null; var T = tischOrt(); return { x: T[0], z: T[1], art: 'stelle' }; }
  function aktionen(vor, S, P) {
    if (A || S.reitet || P || HAEUSER.stock()) return;
    var T = tischOrt();
    if (dran()) vor(T[0], T[1], 3.2, '🎂 Geburtstag feiern', starte, 'Alle sind da: Lotte, ihre Familie und die Torte!', true);
    else if (d.stunde >= 9 && d.stunde < BIS && !gefeiert(heute()) && !geplant()) vor(T[0], T[1], 2.6, '🎂 Meinen Geburtstag planen', planKarte);
  }
  function redeFuer(wer) {
    if (PERSONEN.kennung(wer) !== 'lotte' || A) return null;
    if (dran() && merk().gruss !== heute()) {
      merk().gruss = heute();
      return { id: 'lotte_glueckwunsch', text: 'Alles Gute zum Geburtstag, {ich}! Die Torte ist fertig, und Mats hat schon dreimal gefragt, wann es losgeht!', antworten: [{ text: 'Ich komme sofort!', herz: 1, dann: 'Juhu! Wir warten am Tisch auf dich.' }, { text: 'Gleich, ich muss noch etwas machen.', dann: 'Kein Problem. Bis 18 Uhr passt es.' }] };
    }
    return null;
  }

  var API = { baue: function (ctx) { C = ctx; A = null; geschaut = -1; }, schritt: schritt, aktionen: aktionen, tipp: tipp, hinweis: hinweis, marke: marke, redeFuer: redeFuer, abbruch: abbruch, planKarte: planKarte,
    offen: function () { return !!A; }, dran: dran, fragen: function () { nachher = true; },
    kindPose: function (G) { return A ? gastPose(G.platz + 5) : null; },
    test: { A: function () { return A; }, starte: starte, oeffne: oeffne, klopfe: klopfe, echt: echterTag } };

  TERMINE.neu({ id: 'geburtstag', bild: '🎂', name: 'Meinen Geburtstag feiern', text: 'Mit Lotte Geburtstag feiern', ort: 'Hoftisch vor dem Bauernhaus', hof: [44, -8.6], frei: true, um: 15,
    weg: 'Der lange Tisch steht vor dem Bauernhaus. Bei Regen wird drinnen in der Küche gefeiert.', start: 'Geh zum gedeckten Tisch und drücke „🎂 Geburtstag feiern“.',
    geht: function (tag) { return { uhr: AB, bis: BIS, fertig: gefeiert(tag) }; } });
  return API;
})();
