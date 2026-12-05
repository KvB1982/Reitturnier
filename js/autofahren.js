// ============================================================
//  AUTOFAHREN  -  Werkzeuge fürs Fahren mit dem Geländewagen (js/fahrt.js)
//  Abgeschaut vom Rennspiel (KvB1982/rennspiel):
//   - Lenken durch Neigen: das iPad / iPhone quer halten und wie ein Lenkrad drehen
//     (Rechnung aus js/neigung.js im Rennspiel)
//   - Pedale auf dem Bildschirm: rechts Gas, links Bremse
//   - Knöpfe für Kamera (hinter dem Auto / im Auto) und Karte
//   - Navi: Straßen werden zu einem Netz, das den kürzesten Weg sucht
//     und sagt, wo man abbiegen muss. Auf der Karte ist der Weg blau.
//  Alle Orte hier sind Land-Koordinaten (wie js/land.js).
// ============================================================
var AUTO = (function () {
  'use strict';
  var DEG = 180 / Math.PI;
  function winkel(w) { while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; return w; }

  // ---------- Lenken durch Neigen ----------
  var VOLL = 70;            // so viele Grad dreht man das Gerät für vollen Einschlag
  var TOT = 0.025;          // ganz kleine Drehungen zählen nicht
  var N = { an: false, signal: false, mitte: 0, winkel: 0, th: null, quer: null, mitteSetzen: false };
  function aufSchirm(u, th) { return [u[0] * Math.cos(th) - u[1] * Math.sin(th), u[0] * Math.sin(th) + u[1] * Math.cos(th), u[2]]; }
  // wie herum ist der Bildschirm gedreht? Das sagt die Schwerkraft
  function drehungFinden(u) {
    var quer = window.innerWidth >= window.innerHeight, kand = quer ? [90, 270] : [0, 180];
    var sy = aufSchirm(u, kand[0] / DEG)[1];
    if (Math.abs(sy) > 0.25) return kand[sy > 0 ? 0 : 1] / DEG;
    var so = window.screen && screen.orientation;
    var rep = (((so && typeof so.angle === 'number' ? so.angle : (window.orientation || 0)) % 360) + 360) % 360;
    return (kand.indexOf(rep) >= 0 ? rep : kand[0]) / DEG;
  }
  function sensor(e) {
    if (e.beta === null || e.gamma === null || e.beta === undefined) return;
    N.signal = true;
    var b = e.beta / DEG, g = e.gamma / DEG;
    var u = [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)];
    var quer = window.innerWidth >= window.innerHeight;
    if (N.th === null || N.quer !== quer || N.mitteSetzen) { N.th = drehungFinden(u); N.quer = quer; }
    var s = aufSchirm(u, N.th), w = Math.atan2(s[0], s[1]) * DEG;
    if (N.mitteSetzen) { N.mitte = w; N.mitteSetzen = false; }
    var d = w - N.mitte; while (d > 180) d -= 360; while (d < -180) d += 360;
    N.winkel = d;
  }
  function neigenMoeglich() { return !!window.DeviceOrientationEvent && ('ontouchstart' in window || navigator.maxTouchPoints > 0); }
  // muss direkt aus einem Fingertipp kommen (das iPhone fragt dann einmal um Erlaubnis)
  function neigenAn(fertig) {
    var D = window.DeviceOrientationEvent;
    function los() { N.an = true; N.mitteSetzen = true; window.addEventListener('deviceorientation', sensor); merke(true); fertig && fertig(true); }
    if (!D) { fertig && fertig(false); return; }
    if (typeof D.requestPermission === 'function') {
      D.requestPermission().then(function (a) { if (a === 'granted') los(); else fertig && fertig(false); }, function () { fertig && fertig(false); });
    } else los();
  }
  function neigenAus() { N.an = false; window.removeEventListener('deviceorientation', sensor); merke(false); }
  function merke(an) { try { localStorage.setItem('reitturnier_neigen', an ? '1' : '0'); } catch (e) {} }
  function gemerkt() { try { return localStorage.getItem('reitturnier_neigen') === '1'; } catch (e) { return false; } }
  function neigLenk() {
    if (!N.an || !N.signal) return null;
    var v = N.winkel / VOLL, a = Math.abs(v);
    return a < TOT ? 0 : Math.sign(v) * Math.min(1, (a - TOT) / (1 - TOT));
  }

  // ---------- Pedale und Knöpfe ----------
  var P = { gas: false, bremse: false }, dom = null, hand = {};
  function stil() {
    var css = '#autoBed{position:fixed;inset:0;pointer-events:none;z-index:30;display:none}' +
      '#autoBed.an{display:block}' +
      '#autoKnoepfe{position:absolute;right:12px;top:calc(env(safe-area-inset-top) + 160px);display:flex;flex-direction:column;gap:8px;pointer-events:auto}' +
      '#autoKnoepfe button{font-size:22px;min-width:52px;height:48px;border-radius:14px;border:2px solid rgba(255,255,255,.85);background:rgba(40,40,40,.45);color:#fff;padding:0 8px;touch-action:none}' +
      '#autoKnoepfe button.aktiv{background:rgba(42,111,214,.75)}' +
      '.autoPedal{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 18px);width:96px;height:132px;border-radius:18px;border:3px solid rgba(255,255,255,.9);color:#fff;font:bold 17px sans-serif;display:none;align-items:flex-end;justify-content:center;padding-bottom:12px;box-sizing:border-box;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}' +
      '#autoGas{right:18px;background:rgba(46,160,67,.45)}#autoBremse{left:18px;background:rgba(214,48,42,.45)}' +
      '.autoPedal.tritt{filter:brightness(1.6);transform:scale(.96)}' +
      '@media (pointer: coarse){.autoPedal{display:flex}}' +
      // Wer mit dem Finger lenkt, hat die Bremse neben dem Gas: so bleibt die linke Hand frei zum Lenken
      '#autoBed.finger #autoBremse{left:auto;right:128px}' +
      '#autoNavi{position:absolute;left:12px;top:calc(env(safe-area-inset-top) + 76px);width:156px;height:156px;border-radius:50%;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);background:#cfe3b4;display:none}' +
      '#autoNaviText{position:absolute;left:12px;top:calc(env(safe-area-inset-top) + 238px);width:156px;text-align:center;font:bold 15px sans-serif;color:#fff;background:rgba(42,111,214,.92);border-radius:12px;padding:5px 4px;box-sizing:border-box;display:none}' +
      '@media (max-height: 500px){#autoNavi{width:108px;height:108px;top:calc(env(safe-area-inset-top) + 58px)}#autoNaviText{width:108px;top:calc(env(safe-area-inset-top) + 170px);font-size:12px}}' +
      '#autoBed.pedale .autoPedal{display:flex}';
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  }
  function knopf(text, titel, tun) {
    var b = document.createElement('button'); b.textContent = text; b.title = titel;
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); });
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); tun(b); });
    return b;
  }
  function pedal(id, text, feld) {
    var p = document.createElement('div'); p.id = id; p.className = 'autoPedal'; p.innerHTML = text;
    function an(e) { e.preventDefault(); e.stopPropagation(); P[feld] = true; p.classList.add('tritt'); try { p.setPointerCapture(e.pointerId); } catch (f) {} }
    function aus(e) { e.preventDefault(); P[feld] = false; p.classList.remove('tritt'); }
    p.addEventListener('pointerdown', an);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { p.addEventListener(ev, aus); });
    return p;
  }
  function baueDom() {
    if (dom) return;
    stil();
    dom = document.createElement('div'); dom.id = 'autoBed';
    var k = document.createElement('div'); k.id = 'autoKnoepfe';
    hand.kamera = knopf('🎥', 'Kamera wechseln (Taste C)', function () { hand.opt.kamera && hand.opt.kamera(); });
    hand.karte = knopf('🗺️', 'Karte (Taste K)', function () { hand.opt.karte && hand.opt.karte(); });
    hand.neigen = knopf('📱', 'Lenken durch Neigen an / aus', function (b) {
      if (N.an) { neigenAus(); dom.classList.add('finger'); b.classList.remove('aktiv'); hand.mitte.style.display = 'none'; KERN.meldung('Lenken mit dem Finger oder den Pfeiltasten.', 'gut'); }
      else neigenAn(function (ok) {
        if (ok) { dom.classList.remove('finger'); b.classList.add('aktiv'); hand.mitte.style.display = ''; KERN.meldung('📱 Halte das Gerät quer wie ein Lenkrad und dreh es zum Lenken.', 'gut'); }
        else KERN.meldung('Lenken durch Neigen geht auf diesem Gerät nicht.', 'knapp');
      });
    });
    hand.mitte = knopf('⊙', 'Lenkrad gerade stellen', function () { N.mitteSetzen = true; KERN.meldung('Lenkrad steht wieder gerade.', 'gut'); });
    hand.mitte.style.display = 'none';
    k.appendChild(hand.kamera); k.appendChild(hand.karte);
    if (neigenMoeglich()) { k.appendChild(hand.neigen); k.appendChild(hand.mitte); }
    dom.appendChild(k);
    hand.navi = document.createElement('canvas'); hand.navi.id = 'autoNavi'; hand.navi.width = hand.navi.height = 312; dom.appendChild(hand.navi);
    hand.naviText = document.createElement('div'); hand.naviText.id = 'autoNaviText'; dom.appendChild(hand.naviText);
    dom.appendChild(pedal('autoBremse', '🛑<br>Bremse', 'bremse'));
    dom.appendChild(pedal('autoGas', '⛽<br>Gas', 'gas'));
    document.body.appendChild(dom);
  }
  // an = Knöpfe und Pedale zeigen; opt = { kamera, karte } (was die Knöpfe tun)
  function bedienung(an, opt) {
    baueDom();
    hand.opt = opt || hand.opt || {};
    dom.classList.toggle('an', !!an);
    dom.classList.toggle('finger', !N.an);
    if (!an) { P.gas = P.bremse = false; return; }
    // war Neigen beim letzten Mal an? Dann gleich wieder (ohne Nachfrage geht es nur, wenn keine Erlaubnis nötig ist)
    if (gemerkt() && !N.an && neigenMoeglich() && typeof (window.DeviceOrientationEvent || {}).requestPermission !== 'function') {
      neigenAn(function (ok) { if (ok) { dom.classList.remove('finger'); hand.neigen.classList.add('aktiv'); hand.mitte.style.display = ''; } });
    }
    if (N.an) N.mitteSetzen = true;
  }
  function grob() { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
  // Lenken: plus = links (wie REITEN.lenkung)
  function lenk() { var n = neigLenk(); return n === null ? REITEN.lenkung() : Math.max(-1, Math.min(1, n + KERN.taste.links * 1 - KERN.taste.rechts * 1)); }
  // Kommt die Lenkung gerade nur von den Pfeiltasten? (Tasten kennen nur „voll“ oder „gar nicht“: Das Auto lenkt dann weicher ein.)
  function nurTasten() { return neigLenk() === null && Math.abs(KERN.wisch.lenk) < 0.001; }
  // Gas: plus = Gas, minus = Bremse
  function gas() {
    if (P.gas || P.bremse) return (P.gas ? 1 : 0) - (P.bremse ? 1 : 0);
    // Auf Geräten mit Finger-Bedienung gibt es Gas nur über die Pedale: Der Finger, der lenkt, soll nicht aus Versehen Gas geben.
    if (N.an || grob()) { var t = KERN.taste; return (t.schneller ? 1 : 0) - (t.langsamer ? 1 : 0); }
    return REITEN.gas();
  }

  // ---------- Navi: Straßennetz und kürzester Weg ----------
  // strassen = [{ name, p: [[x, z], …] }]; die Punkte liegen etwa 5 m auseinander
  function netz(strassen) {
    var K = [], nb = [], gitter = {}, ZG = 20;
    function schluessel(x, z) { return Math.floor(x / ZG) + ',' + Math.floor(z / ZG); }
    function kante(a, b) { var d = Math.hypot(K[a].x - K[b].x, K[a].z - K[b].z); nb[a].push([b, d]); nb[b].push([a, d]); }
    strassen.forEach(function (S, si) {
      var erst = K.length;
      var idx = [];
      for (var i = 0; i < S.p.length; i += 2) idx.push(i);
      if (idx[idx.length - 1] !== S.p.length - 1) idx.push(S.p.length - 1);
      idx.forEach(function (n, j) { K.push({ x: S.p[n][0], z: S.p[n][1], s: si, name: S.name, ende: j === 0 || j === idx.length - 1 }); nb.push([]); });
      for (var j = erst + 1; j < K.length; j++) kante(j - 1, j);
    });
    K.forEach(function (k, i) { var s = schluessel(k.x, k.z); (gitter[s] = gitter[s] || []).push(i); });
    function nahe(x, z, r) {
      var out = [], gx = Math.floor(x / ZG), gz = Math.floor(z / ZG), w = Math.ceil(r / ZG);
      for (var a = -w; a <= w; a++) for (var b = -w; b <= w; b++) { var L = gitter[(gx + a) + ',' + (gz + b)]; if (L) for (var c = 0; c < L.length; c++) out.push(L[c]); }
      return out;
    }
    // Kreuzungen: Punkte verschiedener Straßen, die nah beieinander liegen (Straßenenden dürfen weiter weg sein)
    K.forEach(function (k, i) {
      var r = k.ende ? 20 : 8, best = {};
      nahe(k.x, k.z, r).forEach(function (j) {
        if (K[j].s === k.s) return;
        var d = Math.hypot(K[j].x - k.x, K[j].z - k.z);
        if (d < r && (!best[K[j].s] || d < best[K[j].s][1])) best[K[j].s] = [j, d];
      });
      for (var s in best) kante(i, best[s][0]);
    });
    var N2 = {
      knoten: K,
      naechster: function (x, z) {
        var L = nahe(x, z, 60), bi = -1, bd = 1e9;
        if (!L.length) L = K.map(function (_, i) { return i; });
        L.forEach(function (j) { var d = Math.hypot(K[j].x - x, K[j].z - z); if (d < bd) { bd = d; bi = j; } });
        return bi;
      },
      // kürzester Weg (Dijkstra): Liste von Punkten { x, z, name }, dazu die Länge
      weg: function (vx, vz, nx, nz) {
        var a = N2.naechster(vx, vz), b = N2.naechster(nx, nz), dist = new Float64Array(K.length).fill(Infinity), vor = new Int32Array(K.length).fill(-1), fertig = new Uint8Array(K.length);
        var heap = [[0, a]]; dist[a] = 0;
        function hoch(i) { while (i > 0) { var p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; var t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } }
        function runter(i) { for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; var t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } }
        while (heap.length) {
          var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; runter(0); }
          var u = top[1]; if (fertig[u]) continue; fertig[u] = 1; if (u === b) break;
          nb[u].forEach(function (e) { var nd = dist[u] + e[1]; if (nd < dist[e[0]]) { dist[e[0]] = nd; vor[e[0]] = u; heap.push([nd, e[0]]); hoch(heap.length - 1); } });
        }
        var pts = [], c = b;
        while (c >= 0) { pts.push({ x: K[c].x, z: K[c].z, name: K[c].name }); c = vor[c]; }
        pts.reverse();
        return { pts: pts, laenge: dist[b], ziel: [nx, nz] };
      }
    };
    return N2;
  }
  // Wo bin ich auf dem Weg, und was kommt als Nächstes? (Abbiegen an Kreuzungen)
  function ansage(R, x, z) {
    var pts = R.pts, bi = 0, bd = 1e9, i;
    if (!pts.length) return null;
    for (i = 0; i < pts.length; i++) { var d = Math.hypot(pts[i].x - x, pts[i].z - z); if (d < bd) { bd = d; bi = i; } }
    var rest = 0; for (i = bi; i < pts.length - 1; i++) rest += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
    rest += Math.hypot(R.ziel[0] - pts[pts.length - 1].x, R.ziel[1] - pts[pts.length - 1].z);
    var abstand = 0, txt = null;
    for (i = bi + 1; i < pts.length - 1; i++) {
      abstand += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      if (pts[i + 1].name === pts[i].name && pts[i].name === pts[i - 1].name) continue;
      // hier wechselt die Straße: wie stark biegt man ab?
      var a = pts[Math.max(0, i - 2)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 2)];
      var dk = winkel(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z));
      if (Math.abs(dk) < 0.35) continue;                                    // fast geradeaus: nichts sagen
      var neu = pts[Math.min(pts.length - 1, i + 1)].name;
      txt = { meter: abstand, links: dk > 0, strasse: neu, ort: [b.x, b.z], kurs: Math.atan2(c.x - b.x, c.z - b.z) };     // ort und kurs: für den großen Pfeil im Bild
      break;
    }
    return { weg: bd, rest: rest, abbiegen: txt, idx: bi };
  }

  // ---------- Karte ----------
  // info = { bild, x0, z0, spann } (die gemalte Landkarte), ich = { x, z, kurs }, route, ziele = [{ x, z, icon, name }]
  function karte(info, ich, route, ziele, zoom, weiter) {
    var ganz = zoom === 'ganz';
    KERN.zeigeKarte('mitte', '<h2>🗺️ Karte</h2><canvas id="autokarte" width="720" height="720" style="width:100%;max-width:min(560px,62vh);border-radius:14px;display:block;margin:0 auto"></canvas>' +
      '<div class="klein" style="margin-top:6px">🔵 dein Auto · <b style="color:#2a6fd6">blau</b> = der kürzeste Weg · oben ist Norden</div>',
      [{ text: 'Weiterfahren', aktion: function () { KERN.schliesseKarte(); weiter(); } },
       { text: ganz ? '🔍 Näher ran' : '🌍 Ganzes Land', klasse: 'zweit', aktion: function () { KERN.schliesseKarte(); karte(info, ich, route, ziele, ganz ? 'nah' : 'ganz', weiter); } }]);
    var c = document.getElementById('autokarte'); if (!c) return;
    var g = c.getContext('2d'), spann = ganz ? info.spann : 800;
    var x0 = ganz ? info.x0 : Math.max(info.x0, Math.min(info.x0 + info.spann - spann, ich.x - spann / 2));
    var z0 = ganz ? info.z0 : Math.max(info.z0, Math.min(info.z0 + info.spann - spann, ich.z - spann / 2));
    var ma = 720 / spann, bm = info.bild.width / info.spann;
    function P(x, z) { return [(x - x0) * ma, (z - z0) * ma]; }
    g.drawImage(info.bild, (x0 - info.x0) * bm, (z0 - info.z0) * bm, spann * bm, spann * bm, 0, 0, 720, 720);
    if (route && route.pts.length) {
      g.lineJoin = g.lineCap = 'round';
      [['#ffffff', ganz ? 7 : 11], ['#2a6fd6', ganz ? 4 : 7]].forEach(function (f) {
        g.strokeStyle = f[0]; g.lineWidth = f[1]; g.beginPath();
        route.pts.forEach(function (q, j) { var p = P(q.x, q.z); if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
        g.stroke();
      });
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function schrift(text, x, y, gr) { g.font = 'bold ' + gr + 'px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,250,240,0.92)'; g.strokeText(text, x, y); g.fillStyle = '#5a2c0c'; g.fillText(text, x, y); }
    (ziele || []).forEach(function (Z) {
      var q = P(Z.x, Z.z);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(q[0], q[1], 18, 0, 6.2832); g.fill(); g.strokeStyle = '#e8413c'; g.lineWidth = 3; g.stroke();
      g.font = '24px sans-serif'; g.fillText(Z.icon, q[0], q[1] + 1); schrift(Z.name, q[0], q[1] + 30, ganz ? 13 : 16);
    });
    var qp = P(ich.x, ich.z);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(qp[0], qp[1], 14, 0, 6.2832); g.fill();
    g.save(); g.translate(qp[0], qp[1]); g.rotate(-ich.kurs + Math.PI);
    g.fillStyle = '#2a6fd6'; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 4); g.lineTo(-8, 8); g.closePath(); g.fill(); g.restore();
    schrift('N ▲', 690, 22, 18);
  }

  // ---------- Navi: kleine runde Karte oben links, dreht sich mit dem Wagen (vorn ist oben) ----------
  // info = die gemalte Landkarte, ich = { x, z, kurs }, route, abbiegen = { meter, links, strasse } oder null, ziel = [x, z]. navi(null) blendet aus.
  function navi(info, ich, route, abbiegen, ziel) {
    if (!hand.navi) return;
    if (!info) { hand.navi.style.display = 'none'; hand.naviText.style.display = 'none'; return; }
    hand.navi.style.display = 'block';
    var c = hand.navi, g = c.getContext('2d'), G = c.width, M = G / 2, WEIT = 150, ma = G / (WEIT * 2);     // 150 m in jede Richtung
    g.save();
    g.clearRect(0, 0, G, G);
    g.beginPath(); g.arc(M, M, M, 0, 6.2832); g.clip();
    g.fillStyle = '#cfe3b4'; g.fillRect(0, 0, G, G);
    g.translate(M, M * 1.3); g.rotate(ich.kurs + Math.PI); g.scale(ma, ma); g.translate(-ich.x, -ich.z);
    // Ausschnitt der Landkarte rund um den Wagen
    var r = WEIT * 1.9, x0 = Math.max(info.x0, ich.x - r), z0 = Math.max(info.z0, ich.z - r), x1 = Math.min(info.x0 + info.spann, ich.x + r), z1 = Math.min(info.z0 + info.spann, ich.z + r), bm = info.bild.width / info.spann;
    if (x1 > x0 && z1 > z0) g.drawImage(info.bild, (x0 - info.x0) * bm, (z0 - info.z0) * bm, (x1 - x0) * bm, (z1 - z0) * bm, x0, z0, x1 - x0, z1 - z0);
    if (route && route.pts.length) {
      g.lineJoin = g.lineCap = 'round';
      [['#ffffff', 15], ['#2a6fd6', 9]].forEach(function (f) {
        g.strokeStyle = f[0]; g.lineWidth = f[1]; g.beginPath();
        var los = false;
        route.pts.forEach(function (q) { if (Math.abs(q.x - ich.x) > r || Math.abs(q.z - ich.z) > r) { los = false; return; } if (los) g.lineTo(q.x, q.z); else { g.moveTo(q.x, q.z); los = true; } });
        g.stroke();
      });
    }
    if (ziel) { g.fillStyle = '#e8413c'; g.beginPath(); g.arc(ziel[0], ziel[1], 9, 0, 6.2832); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    g.restore();
    // der Wagen: ein Pfeil, der immer nach oben zeigt
    g.save(); g.translate(M, M * 1.3);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 21, 0, 6.2832); g.fill();
    g.fillStyle = '#2a6fd6'; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 12); g.lineTo(0, 6); g.lineTo(-12, 12); g.closePath(); g.fill();
    g.restore();
    if (abbiegen) {
      var m = Math.round(abbiegen.meter / 10) * 10;
      hand.naviText.textContent = (abbiegen.links ? '⬅️ ' : '➡️ ') + (m < 25 ? 'jetzt' : m + ' m');
      hand.naviText.style.display = 'block';
    } else hand.naviText.style.display = 'none';
  }

  return { navi: navi, nurTasten: nurTasten, bedienung: bedienung, lenk: lenk, gas: gas, netz: netz, ansage: ansage, karte: karte, neigung: N, pedale: P };
})();
