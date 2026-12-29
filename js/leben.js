// ============================================================
//  LEBEN  -  wer in den Dörfern, auf den Höfen und bei den Festen unterwegs ist  (seit 29.12.2026)
//
//  Kristian: „kannst du darauf achten, dass im Dorf bzw. in der Stadt und auch in anderen Dörfern und auf allen Höfen auch
//  Leben ist, das heißt menschen herumlaufen und man nicht alleine durch eine geisterstadt läuft? Gerade bei Festen muss es
//  dann auch trubelig sein.“
//
//  Die Menschen selbst (Körper, Bewegungen) stehen in js/volk.js. Hier steht, wer wo etwas tut:
//    DÖRFER   Spaziergänger gehen von Haustür zu Haustür und zum Markt, an den Ständen kaufen Leute ein, auf dem Platz
//             stehen Grüppchen und reden, Kinder toben herum, jemand fegt vor der Tür. Wie viele: DORF_LEUTE.
//    HÖFE     Bauer, Bäuerin, ein Kind und ein Nachbar auf jedem Bauernhof (HOF_ORTE), Pferdepfleger und Besucher im
//             Gestüt (GESTUET_ORTE), Helfer und Zuschauer auf dem Pferdehof (PFERDEHOF).
//    FESTE    Auf dem Marktplatz von Lindenau stehen Zuschauer vor der Bühne, Paare tanzen, an den Buden ist Betrieb (fest).
//  Abends werden es weniger, nachts ist fast niemand draußen, bei Regen gehen die meisten ins Haus (wieViel).
//
//  Es leben immer nur die Leute an dem Ort, in dessen Nähe man gerade ist. Neue Orte sind ein Eintrag in ORTE.
// ============================================================
var LEBEN = (function () {
  'use strict';

  // ---------- Zahlen zum Einstellen ----------
  var NAH = 210;                                 // ab hier (Meter bis zur Mitte des Orts) leben die Leute dort
  var DORF_LEUTE = {                             // gehen = Spaziergänger, gruppen = Grüppchen auf dem Platz, kinder = tobende Kinder, fegen = vor der Haustür
    'Lindenau': { gehen: 16, gruppen: 7, weit: 21, kinder: 4, fegen: 2 },
    'Mühlbach': { gehen: 8, gruppen: 2, kinder: 3, fegen: 1 },
    'Eichfelde': { gehen: 8, gruppen: 2, kinder: 3, fegen: 1 }
  };
  var FEST_LEUTE = { zuschauer: 20, paare: 4, gruppen: 7, kinder: 7, gehen: 12 };
  var GRUSS = 2.9;                               // so nah muss man sein, damit jemand grüßt

  function wieViel(fest) {                       // 1 = alle sind draußen, 0 = niemand
    var h = STAND.daten.stunde, r = WETTER.regnet() || WETTER.gewitter();
    if (fest) return h < 23 ? (r ? 0.75 : 1) : 0.3;
    var a = h < 5.5 ? 0.04 : h < 7 ? 0.35 : h < 18.5 ? 1 : h < 20 ? 0.7 : h < 21.5 ? 0.4 : h < 23 ? 0.18 : 0.05;
    return r ? a * 0.28 : a;
  }

  // ---------- Höfe: Wege und Arbeit ----------
  // Orte in Hof-Metern (wie in baueBauernhof, js/land.js): Haus links hinten, Scheune rechts, Stall vorn, Einfahrt bei z = −20.
  // w = die Wegpunkte, die miteinander verbunden sind (n), damit niemand durch den Stall läuft
  var HOF_NETZ = { tor: [0, -17], platz: [-2.4, -6], tuer: [-10, -2.6], mitte: [-3.4, 4.4], stallL: [-4, 6.7], stallR: [4, 6.5], mist: [-12.7, 11.6], ecke: [-13, 5], heu: [-18.6, 4.4], scheune: [5.2, -7] };
  var HOF_KANTEN = [['tor', 'platz'], ['platz', 'mitte'], ['platz', 'scheune'], ['tor', 'scheune'], ['mitte', 'tuer'], ['mitte', 'stallL'], ['mitte', 'stallR'], ['mitte', 'ecke'], ['ecke', 'mist'], ['ecke', 'heu'], ['ecke', 'tuer']];
  // wer: Körper, Kleidung, was er dabeihat, und seine Arbeiten: [Ort, Blick (Hof-Meter), Bewegung, Sekunden, Ding in der Hand]
  var HOF_ORTE = [
    { o: { art: 'mann', jacke: '#5d7f4a', hose: '#4a5a78', haare: '#6b4526' }, kopf: 'strohhut', heim: 'mist', tun: [['mist', [-16, 13], 'schaufeln', 16, 'gabel'], ['heu', [-22, 6], 'schaufeln', 12, 'gabel'], ['stallL', [-4, 9], 'schaufeln', 10, 'gabel'], ['stallL', [-4, 0], 'umschauen', 6, 'gabel']] },
    { o: { art: 'frau', jacke: '#c9727f', hose: '#6b5238', haare: '#8a5a30' }, extra: ['rock', 'schuerze'], heim: 'platz', tun: [['platz', [-1, -4], 'streuen', 14, 'eimer'], ['stallR', [4, 9], 'werkeln', 9, 'eimer'], ['mitte', [-1, 2], 'streuen', 10, 'eimer'], ['tuer', [-6, 6], 'fegen', 12, 'besen']] },
    { o: { art: 'junge' }, kind: true },
    { o: { art: 'maedchen' }, kind: true, nur: [0, 2, 4] },
    { o: { art: 'mann', haare: '#b9b5ad' }, kopf: 'kappe', heim: 'tor', rede: 0, nur: [1, 2, 3] },
    { o: { art: 'frau2' }, extra: ['korb'], heim: 'tor', rede: 1, nur: [1, 2, 3] }
  ];
  var GESTUET_NETZ = { hof: [766, 281], stall: [757, 286.6], west: [736.4, 284], koppel3: [736.4, 275], koppel2: [736.4, 260], koppel1: [736.4, 245], mitte: [774, 268], gast: [784.6, 253], tor: [768, 246], karre: [745, 291] };
  var GESTUET_KANTEN = [['hof', 'stall'], ['hof', 'west'], ['west', 'koppel3'], ['koppel3', 'koppel2'], ['koppel2', 'koppel1'], ['hof', 'mitte'], ['mitte', 'gast'], ['mitte', 'tor'], ['west', 'karre'], ['stall', 'west']];
  var GESTUET_ORTE = [
    { o: { art: 'mann', jacke: '#2f5a3a', hose: '#4a5468' }, kopf: 'kappe', heim: 'karre', tun: [['karre', [741, 300], 'schaufeln', 14, 'gabel'], ['hof', [766, 275], 'fegen', 13, 'besen'], ['stall', [757, 290], 'umschauen', 6]] },
    { o: { art: 'frau2', jacke: '#2f5a3a', hose: '#8a7a5e' }, heim: 'koppel2', tun: [['koppel2', [728, 261], 'streuen', 9, 'eimer'], ['koppel1', [728, 246], 'streuen', 9, 'eimer'], ['koppel3', [728, 276], 'streuen', 9, 'eimer'], ['hof', [766, 290], 'werkeln', 8, 'eimer']] },
    { o: { art: 'mann' }, heim: 'koppel1', tun: [['koppel1', [727, 246], 'zeigen', 6], ['koppel1', [727, 246], 'stehen', 9], ['koppel2', [727, 261], 'reden', 9], ['koppel3', [727, 276], 'stehen', 10]] },
    { o: { art: 'maedchen' }, folgt: 1 }, { o: { art: 'frau' }, extra: ['rock'], folgt: 2 },
    { o: { art: 'frau2' }, heim: 'gast', tun: [['gast', [793, 249], 'stehen', 12], ['mitte', [766, 262], 'umschauen', 8], ['tor', [760, 236], 'stehen', 9]] }
  ];
  // Der Pferdehof: Wege sind die der Hofkinder (HOFKINDER.route), Orte in Hof-Metern
  var PFERDEHOF = [
    { o: { art: 'mann', jacke: '#54627a', hose: '#4a5468' }, kopf: 'kappe', tun: [['wegN', [3.4, 14.6], [3, 20], 'fegen', 14, 'besen'], ['hofSO', [13.4, 12.6], [20, 14], 'schaufeln', 12, 'gabel'], ['ostHof', [17.4, 1.2], [20, 6], 'umschauen', 8], ['maschVor', [10.6, 21.6], [12, 27], 'fegen', 12, 'besen']] },
    { o: { art: 'frau2', jacke: '#9ab06a', hose: '#6b5238' }, tun: [['longeVor', [-8.2, 23.4], [-10, 30], 'stehen', 9, 'eimer'], ['hofSO', [9, 12.4], [4, 16], 'streuen', 10, 'eimer'], ['rad', [21.4, -7.6], [16, 0], 'umschauen', 8, 'eimer'], ['wegN', [-0.6, 15.4], [-6, 15], 'werkeln', 9, 'eimer']] },
    { o: { art: 'mann' }, tun: [['turnTor', [18.7, 26.4], [30, 28], 'lehnen', 26], ['turnTor', [18.7, 26.4], [30, 28], 'klatschen', 4]] },
    { o: { art: 'frau' }, extra: ['rock'], tun: [['turnTor', [18.7, 27.6], [30, 28], 'stehen', 14], ['turnTor', [18.7, 27.6], [18.7, 26], 'reden', 10]] },
    { o: { art: 'frau2' }, tun: [['trainTor', [-18.7, 26.6], [-30, 28], 'lehnen', 24], ['trainTor', [-18.7, 26.6], [-30, 28], 'zeigen', 4], ['kreuz', [2.4, 25.2], [0, 40], 'umschauen', 9]] },
    { o: { art: 'junge' }, folgt: 1 }
  ];

  // ---------- Werkzeug ----------
  function zufall(saat) { var z = saat % 2147483647 || 7; return function () { z = z * 16807 % 2147483647; return z / 2147483647; }; }
  function weit(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function saatVon(t) { var s = 17; for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) % 1000003; return s + 1; }
  // Netz aus Namen: kürzester Weg (wenige Punkte, deshalb einfach der Reihe nach suchen)
  function weg(kanten, a, b) {
    var von = {}, offen = [a]; von[a] = a;
    while (offen.length) { var k = offen.shift(); if (k === b) break; kanten.forEach(function (e) { var n = e[0] === k ? e[1] : e[1] === k ? e[0] : null; if (n && !von[n]) { von[n] = k; offen.push(n); } }); }
    if (!von[b]) return [];
    var r = [b]; while (r[0] !== a) r.unshift(von[r[0]]); return r;
  }
  var ARTEN = ['frau', 'frau2', 'mann', 'mann', 'frau', 'mann', 'frau2'];
  // jemand, der zufällig aussieht: Kleidung, Hut und was er in der Hand hat passen zur Jahreszeit oder zum Fest
  function jemand(z, art, mode) {
    var o = { art: art || VOLK.aus(ARTEN, z), jacke: VOLK.aus(VOLK.JACKEN, z), hose: VOLK.aus(VOLK.HOSEN, z), haare: VOLK.aus(VOLK.HAARE.slice(0, 7), z), dinge: [], groesse: 0.94 + z() * 0.1 };
    var kind = o.art === 'maedchen' || o.art === 'junge', frau = o.art === 'frau' || o.art === 'frau2' || o.art === 'maedchen', w = z();
    if (!kind && z() < 0.2 && o.art !== 'frau2') o.haare = '#a9a59e';
    if (frau && z() < 0.5) { o.dinge.push(kind ? 'rockKurz' : 'rock'); o.hose = VOLK.aus(['#7a5a9a', '#4a6a9a', '#9a4a4a', '#4f7a55', '#b07a3a', '#5a4a3c', '#6d88b8'], z); }
    if (mode === 'halloween') { o.dinge.push(w < 0.4 ? 'hexenhut' : w < 0.7 ? 'kuerbis' : 'hexenhut'); o.jacke = VOLK.aus(['#3a2b4d', '#e07a22', '#2a2a30', '#5a2f86', '#4d7a35'], z); o.hose = VOLK.aus(['#2a2233', '#3a2b4d', '#40302a'], z); }
    else if (mode === 'weihnacht' || (!mode && jahr() === 'winter')) { if (w < 0.6) o.dinge.push(mode && w < 0.3 ? 'weihnacht' : 'muetze'); }
    else if (mode === 'fruehling' || mode === 'sommer') { if (frau && w < 0.45) o.dinge.push('kranz'); else if (w < 0.35) o.dinge.push('strohhut'); }
    else if (w < 0.16) o.dinge.push(o.art === 'mann' ? 'kappe' : 'strohhut'); else if (kind && w < 0.35) o.dinge.push('kappe');
    return o;
  }
  function jahr() { try { return String(KALENDER.jahreszeit()).toLowerCase(); } catch (e) { return ''; } }

  // ============================================================
  //  Eine Welt mit Leben: der Ausritt, die Autofahrt oder der Pferdehof
  //  opt: szene, hoehe(x, z), frei(x, z) = steht dort nichts?, auto = Autofahrt (dort gibt es keine Marktstände)
  // ============================================================
  function welt(opt) {
    var T = VOLK.truppe(opt.szene, { hoehe: opt.hoehe, takt: function () { return FESTE.takt(); } }), hier = null, uhr = 0, mal = 1, L;
    T.gruppe.position.set(opt.x || 0, opt.y || 0, opt.z || 0);
    function frei(x, z) { return !opt.frei || opt.frei(x, z); }
    function freieLinie(a, b, c, d) { var l = weit(a, b, c, d), n = Math.ceil(l / 0.6); for (var i = 1; i <= n; i++) if (!frei(a + (c - a) * i / n, b + (d - b) * i / n)) return false; return true; }

    // Jede Person hat einen Rang: Bei wieViel() = 0,3 sind nur die mit Rang unter 0,3 draußen
    function neu(o, z, rang) { var P = T.neu(o); P.rang = rang === undefined ? z() : rang; P.warte = z() * 6; P.gruss = z() * 8; P.tun = tun; P.z0 = z; P.fertig = P.dinge.slice(); return P; }
    // Was jede Person jedes Bild macht: grüßen, warten, und wenn die Zeit um ist, das Nächste anfangen
    var ich = null;
    function tun(P, dt) {
      P.gruss -= dt;
      if (ich && !ich.still && P.gruss <= 0 && !P.beschaeftigt && weit(P.x, P.z, ich.x, ich.z) < GRUSS * (ich.breit || 1) && P.kurz <= 0) {
        P.gruss = 24 + Math.random() * 30;
        if (Math.random() < 0.75) { P.altW = P.pfad ? null : P.w; P.schau(ich.x, ich.z); P.spiel('winken', 1.7); P.zurueck = 2.6; }
      }
      if (P.zurueck > 0) { P.zurueck -= dt; if (P.zurueck <= 0) P.ziel = P.pfad ? null : P.altW; }
      if (P.pfad) return;
      P.warte -= dt;
      if (P.warte <= 0) { if (P.geht) return; if (P.rang > mal && P.heimweg) { P.heimweg(P); return; } P.warte = 1; if (P.weiter) P.weiter(P); }
    }
    function drinnen(P) { P.da = false; P.geht = false; P.warte = 4 + Math.random() * 10; }
    // Wer drinnen ist, kommt wieder heraus, wenn es Zeit ist
    function regel() {
      T.leute.forEach(function (P) {
        if (P.da || P.rang > mal) return;
        P.warte -= 1; if (P.warte > 0) return;
        if (P.kommt) P.kommt(P); P.da = true; P.warte = 0;
      });
    }
    function trage(P, ding) { P.dinge = ding ? P.fertig.concat([ding]) : P.fertig; }

    // ---------- Grüppchen: einer redet, die anderen hören zu ----------
    function gruppe(z, x, zz, n, mode, rang, dinge, heim) {
      var G = { leute: [], wer: 0, t: 0, x: x, z: zz }, w0 = z() * 6.28, r = 0.45 + n * 0.13;
      for (var i = 0; i < n; i++) {
        var w = w0 + i / n * 6.283, o = jemand(z, z() < 0.16 ? (z() < 0.5 ? 'maedchen' : 'junge') : null, mode);
        if (dinge && z() < 0.6) o.dinge.push(VOLK.aus(dinge, z));
        o.x = x + Math.sin(w) * r; o.z = zz + Math.cos(w) * r; o.w = w + Math.PI; o.clip = 'hoeren';
        var P = neu(o, z, rang); P.G = G; P.platz = [o.x, o.z, o.w]; P.weiter = redet; P.haelt = !!(dinge && (o.dinge.indexOf('brezel') >= 0 || o.dinge.indexOf('becher') >= 0));
        if (heim) { P.heimweg = heim; P.kommt = function (Q) { Q.setzeHin(Q.platz[0], Q.platz[1], Q.platz[2]); }; }
        G.leute.push(P);
      }
      return G;
    }
    function redet(P) {
      var G = P.G; P.warte = 2.5 + Math.random() * 3.5;
      if (weit(P.sx, P.sz, P.platz[0], P.platz[1]) > 0.3) { P.geh([[P.platz[0], P.platz[1]]], function (Q) { Q.ziel = Q.platz[2]; }); return; }
      if (P.kurz > 0) return;
      if (P.zurueck <= 0 || !P.zurueck) P.ziel = P.platz[2];
      var i = G.leute.indexOf(P);
      if (G.wer === i && Math.random() < 0.55) G.wer = Math.floor(Math.random() * G.leute.length);
      P.spiel(G.wer === i ? 'reden' : P.haelt && Math.random() < 0.6 ? 'essen' : Math.random() < 0.18 ? 'lachen' : Math.random() < 0.5 ? 'hoeren' : 'stehen');
    }
    // ---------- Kinder toben: laufen zu irgendeinem freien Fleck, bleiben kurz stehen, laufen weiter ----------
    function toben(P) {
      var F = P.feld;
      for (var i = 0; i < 9; i++) {
        var w = Math.random() * 6.28, r = Math.sqrt(Math.random()) * F[2], x = F[0] + Math.sin(w) * r, z = F[1] + Math.cos(w) * r;
        if (weit(x, z, P.sx, P.sz) < 3 || !freieLinie(P.sx, P.sz, x, z)) continue;
        P.geh([[x, z]], function (Q) { var u = Math.random(); Q.warte = u < 0.55 ? 0.1 : 1.2 + Math.random() * 2; if (u > 0.8) Q.spiel('jubeln', 1.6); }, 'laufen'); return;
      }
      P.spiel(Math.random() < 0.5 ? 'jubeln' : 'umschauen', 2); P.warte = 2.2;
    }
    function kind(z, F, mode, rang, ding) {
      var o = jemand(z, z() < 0.5 ? 'maedchen' : 'junge', mode); if (ding) o.dinge.push(ding);
      for (var i = 0; i < 30; i++) { var w = z() * 6.28, r = Math.sqrt(z()) * F[2]; o.x = F[0] + Math.sin(w) * r; o.z = F[1] + Math.cos(w) * r; if (frei(o.x, o.z)) break; }
      var P = neu(o, z, rang); P.feld = F; P.weiter = toben; P.warte = z() * 2; P.tempo = 1.1 + z() * 0.25; return P;
    }

    // ---------- Dörfer ----------
    function dorf(D, fest) {
      var M = DORF.plan(D), z = zufall(saatVon(D.name) + (fest ? 991 : 0)), N = DORF_LEUTE[D.name] || DORF_LEUTE['Mühlbach'], mode = fest ? fest.id : null, i, orte = [];
      T.schatten = !fest;
      function tuer(P) { return M.tueren[Math.floor((P ? Math.random() : z()) * M.tueren.length)]; }
      function heim(P) { var t = tuer(P); if (!t) { drinnen(P); return; } P.geht = true; trage(P, null); P.geh(DORF.wegPunkte(M, [P.sx, P.sz], M.naechster(P.sx, P.sz), t.knoten, [t.x, t.z]).concat([t.haus]), drinnen); }
      function ausTuer(P) { var t = tuer(P); if (t) P.setzeHin(t.haus[0], t.haus[1], t.kurs); }
      // ein freier Fleck auf dem Platz, mit Abstand zu allem, was schon dort steht
      function fleck(r0, r1, abstand) {
        for (var k = 0; k < 60; k++) {
          var w = z() * 6.283, r = r0 + z() * (r1 - r0), x = M.px + Math.sin(w) * r, zz = M.pz + Math.cos(w) * r, gut = true;
          for (var a = 0; a < 8 && gut; a++) gut = frei(x + Math.sin(a * 0.785) * 1.1, zz + Math.cos(a * 0.785) * 1.1);
          if (gut && orte.every(function (o) { return weit(o[0], o[1], x, zz) > abstand; }) && M.staende.every(function (s) { return weit(s.kunde[0], s.kunde[1], x, zz) > 2.4; })) { orte.push([x, zz]); return [x, zz]; }
        }
        return null;
      }
      // Spaziergang: zum Markt, zu einer Haustür oder ans andere Ende vom Dorf
      function spaziere(P) {
        var u = Math.random(), t, ziel, kn, danach;
        trage(P, P.traegt);
        if (u < 0.45) {
          for (var k = 0; k < 10 && !ziel; k++) { var w = Math.random() * 6.28, r = 3 + Math.random() * 8, x = M.px + Math.sin(w) * r, zz = M.pz + Math.cos(w) * r; if (frei(x, zz)) ziel = [x, zz]; }
          if (!ziel) ziel = [M.px, M.pz]; kn = M.platzKnoten;
          danach = function (Q) { Q.warte = 3 + Math.random() * 7; if (Math.random() < 0.6) Q.spiel('umschauen', Q.warte); };
        } else if (u < 0.75 && (t = tuer(P))) { kn = t.knoten; ziel = t.haus; danach = drinnen; }
        else { kn = Math.floor(Math.random() * M.knoten.length); ziel = [M.knoten[kn].x, M.knoten[kn].z]; danach = function (Q) { Q.warte = Math.random() * 1.5; }; }
        var p = DORF.wegPunkte(M, [P.sx, P.sz], M.naechster(P.sx, P.sz), kn, ziel);
        if (t) p.splice(p.length - 1, 0, [t.x, t.z]);
        if (u >= 0.75 && p.length > 1) p.pop();                                        // am Straßenrand bleiben
        if (!p.length) { P.warte = 3; return; }
        P.geh(p, danach, P.traegt === 'kiste' ? 'tragen' : P.traegt === 'korb' ? 'korb' : 'gehen');
        // zu zweit unterwegs: Der Zweite geht denselben Weg, einen halben Meter daneben
        if (P.neben) {
          var Q = P.neben, seite = p.map(function (q, n) { var a = n ? p[n - 1] : [P.sx, P.sz], l = weit(a[0], a[1], q[0], q[1]) || 1; return [q[0] - (q[1] - a[1]) / l * 0.75, q[1] + (q[0] - a[0]) / l * 0.75]; });
          Q.tempo = P.tempo; Q.da = true; Q.geh(seite, danach);
        }
      }
      var gehen = fest ? FEST_LEUTE.gehen : N.gehen;
      for (i = 0; i < gehen; i++) {
        var P = neu(jemand(z, z() < 0.12 ? 'junge' : null, mode), z), kn = M.knoten[Math.floor(z() * M.knoten.length)];
        if (kn) { var ab = kn.breit / 2 + 0.9, naechst = kn.nach.length ? M.knoten[kn.nach[0]] : kn, l = weit(kn.x, kn.z, naechst.x, naechst.z) || 1; P.setzeHin(kn.x - (naechst.z - kn.z) / l * ab, kn.z + (naechst.x - kn.x) / l * ab, z() * 6); }
        P.traegt = P.art === 'junge' ? null : z() < 0.28 ? 'korb' : z() < 0.12 ? 'kiste' : null; P.weiter = spaziere; P.heimweg = heim; P.kommt = ausTuer; P.warte = z() * 2;
        if (P.art !== 'junge' && z() < 0.3) {
          var B = neu(jemand(z, z() < 0.45 ? 'maedchen' : null, mode), z, P.rang); B.setzeHin(P.sx + 0.7, P.sz, P.w); P.neben = B; P.traegt = null;
          B.weiter = function (Q) { Q.warte = 2; }; B.heimweg = heim;
        }
      }
      if (fest) { festplatz(M, fest, z, fleck); return; }
      if (!opt.auto) M.staende.forEach(function (St, n) {                                // Kundschaft an den Ständen
        for (var k = 0; k < (n % 2 ? 1 : 2); k++) {
          var o = jemand(z); if (z() < 0.6) o.dinge.push('korb'); o.clip = 'stehen';
          var K = neu(o, z), s = k ? 1.05 : -0.75, c = Math.cos(St.kurs), si = Math.sin(St.kurs);
          K.setzeHin(St.kunde[0] + c * s + si * 0.25, St.kunde[1] - si * s + c * 0.25, St.kurs + Math.PI);
          K.weiter = function (Q) { Q.warte = 3 + Math.random() * 5; Q.spiel(VOLK.aus(['reden', 'stehen', 'zeigen', 'stehen', 'hoeren'])); }; K.heimweg = heim; K.platz = [K.sx, K.sz, K.w];
          K.kommt = function (Q) { Q.setzeHin(Q.platz[0], Q.platz[1], Q.platz[2]); };
        }
      });
      for (i = 0; i < N.gruppen; i++) { var f = fleck(3, N.weit || 13, N.weit ? 5 : 3.4); if (f) gruppe(z, f[0], f[1], 2 + Math.floor(z() * 2.4), null, 0.15 + z() * 0.8, null, heim); }
      for (i = 0; i < N.kinder; i++) { var Ki = kind(z, [M.px, M.pz, 11], null, 0.35 + z() * 0.6, i === 1 ? 'ballon' : null); Ki.heimweg = heim; Ki.kommt = ausTuer; }
      for (i = 0; i < N.fegen; i++) {
        var t = M.tueren.length ? M.tueren[Math.floor(z() * M.tueren.length)] : null; if (!t) continue;
        var oF = jemand(z, 'frau'); oF.dinge = ['rock', 'schuerze', 'besen']; oF.clip = 'fegen'; var F = neu(oF, z, 0.4 + z() * 0.5);
        F.setzeHin(t.haus[0] + Math.sin(t.kurs) * 0.9, t.haus[1] + Math.cos(t.kurs) * 0.9, t.kurs + 0.5); F.heimweg = heim; F.platz = [F.sx, F.sz, F.w]; F.kommt = function (Q) { Q.setzeHin(Q.platz[0], Q.platz[1], Q.platz[2]); };
        F.weiter = function (Q) { Q.warte = 9; Q.spiel(Q.grund === 'fegen' && Math.random() < 0.3 ? 'umschauen' : 'fegen'); };
      }
    }

    // ---------- Fest auf dem Marktplatz von Lindenau ----------
    // Orte in Stadt-Metern wie in js/feste.js: Bühne bei (−15, −31), Tanzboden bei (−15, −24), Buden bei x = −11
    function festplatz(M, F, z, fleck) {
      function W(x, zz) { return ALTSTADT.welt(x, zz); }
      var buehne = W(-15, -31.2), S = [], i, n = 0;
      for (i = 0; i < 9; i++) { S.push([-20.3 - (i % 2) * 0.9, -29.2 + i * 1.05], [-9.7 + (i % 2) * 0.9, -29.0 + i * 0.85]); }
      for (i = 0; i < 12; i++) { var x = -20.2 + i * 0.86; if (Math.abs(x + 15) > 1.3) S.push([x, -18.4 + (i % 2) * 0.95 + z() * 0.3]); }
      S.push([-14.2, -12.3], [-14.6, -11.7], [-14.4, -17.0], [-13.4, -7.9], [-14.2, -7.6], [-15.0, -7.9]);
      S.sort(function () { return z() - 0.5; });
      S.forEach(function (s) {                                                           // Zuschauer: klatschen, wippen, jubeln, naschen
        var q = W(s[0] + (z() - 0.5) * 0.3, s[1] + (z() - 0.5) * 0.3); if (n >= FEST_LEUTE.zuschauer + 6 || !frei(q[0], q[1])) return; n++;
        var o = jemand(z, z() < 0.24 ? (z() < 0.5 ? 'maedchen' : 'junge') : null, F.id); if (z() < 0.3) o.dinge.push(z() < 0.5 ? 'becher' : 'brezel');
        o.x = q[0]; o.z = q[1]; o.clip = 'wippen';
        var P = neu(o, z), bude = s[1] > -10 ? W(-11.2, -9.6) : s[1] > -17.5 ? W(-11.2, -14.6) : buehne; P.w = Math.atan2(bude[0] - q[0], bude[1] - q[1]); P.versatz = z() * 0.06;
        P.weiter = function (Q) { Q.warte = 4 + Math.random() * 7; Q.spiel(VOLK.aus(['klatschen', 'wippen', 'klatschen', 'wippen', 'jubeln', 'umschauen', 'reden'])); };
      });
      [[-15, -27.4], [-12.5, -21.6], [-17.3, -24.5], [-14.9, -20.6]].slice(0, FEST_LEUTE.paare).forEach(function (p, nr) {      // Paare drehen sich auf dem Tanzboden
        var q = W(p[0], p[1]), kinder = nr === 3, a = neu(jemand(z, kinder ? 'maedchen' : nr % 2 ? 'frau' : 'frau2', F.id), z, 0), b = neu(jemand(z, kinder ? 'junge' : 'mann', F.id), z, 0);
        [a, b].forEach(function (P, k) { P.setzeHin(q[0], q[1], 0); P.fest = true; P.clip = null; P.setze('paar'); P.grund = 'paar'; P.versatz = k * 0.5; P.beschaeftigt = true; P.y0 = 0;
          P.tun = function (Q) { var w = FESTE.takt() * 0.36 * (nr % 2 ? 1 : -1) + nr + k * Math.PI, r = kinder ? 0.3 : 0.37; Q.sx = q[0] + Math.sin(w) * r; Q.sz = q[1] + Math.cos(w) * r; Q.w = w + Math.PI; }; });
      });
      for (i = 0; i < FEST_LEUTE.gruppen; i++) { var f = fleck(2.5, 17, 3.2); if (f) gruppe(z, f[0], f[1], 2 + Math.floor(z() * 2.9), F.id, z() * 0.9, ['becher', 'brezel', 'becher']); }
      for (i = 0; i < FEST_LEUTE.kinder; i++) kind(z, [M.px, M.pz, 14], F.id, z() * 0.8, i % 3 === 0 ? (i % 2 ? 'ballon2' : 'ballon') : null);
    }

    // ---------- Höfe und Gestüt: Arbeit der Reihe nach ----------
    function arbeiter(liste, netz, kanten, um, saat, nr, heim) {
      var z = zufall(saat), alle = [], reden = [];
      T.schatten = true;
      liste.forEach(function (A) {
        if (A.nur && A.nur.indexOf(nr) < 0) return;
        var o = jemand(z, A.o.art), k; for (k in A.o) o[k] = A.o[k];
        if (A.tun || A.rede !== undefined || A.extra) o.dinge = (A.kopf ? [A.kopf] : []).concat(A.extra || []);
        var P;
        if (A.kind) { P = kind(z, um([-0.5, -10]).concat([7]), null, 0.3 + z() * 0.6); P.farben = VOLK.farben(o); }
        else {
          P = neu(o, z, 0.1 + z() * 0.85); var q = um(netz[A.heim || 'platz'] || netz.hof);
          P.setzeHin(q[0], q[1], z() * 6); P.wo = A.heim; P.nr = Math.floor(z() * 4);
        }
        alle.push(P);
        if (A.tun) P.weiter = function (Q) {
          var B = A.tun[Q.nr++ % A.tun.length], p = Q.wo === B[0] ? [] : weg(kanten, Q.wo, B[0]).slice(1).map(function (n) { return um(netz[n]); });
          trage(Q, B[4]);
          function los(R) { var b = um(B[1]); R.schau(b[0], b[1]); R.altW = R.ziel; R.spiel(B[2]); R.warte = B[3] * (0.7 + Math.random() * 0.6); R.beschaeftigt = false; }
          Q.wo = B[0]; Q.warte = 0.5;
          if (p.length) { Q.spiel('stehen'); Q.geh(p, los, B[4] === 'eimer' ? 'gehen' : 'gehen'); if (Q.hinter) Q.hinter.forEach(function (H, i) { H.warte = 0.6 + i * 0.5; H.nach = p; }); } else los(Q);
        };
        if (A.folgt) {                                                                  // geht mit dem Letzten mit, der arbeitet oder schaut
          var V = null; for (k = alle.length - 2; k >= 0 && !V; k--) if (alle[k].weiter && !alle[k].vor) V = alle[k];
          if (V) { P.vor = V; P.rang = V.rang; (V.hinter = V.hinter || []).push(P); P.seite = A.folgt; P.setzeHin(V.sx + 0.2, V.sz + A.folgt * 0.9, V.w);
            P.weiter = function (Q) { if (Q.nach) { var p = Q.nach; Q.nach = null; Q.tempo = Q.vor.tempo * 1.04; Q.geh(p.map(function (a, i) { return i < p.length - 1 ? a : [a[0] + 0.25, a[1] + Q.seite * 0.95]; }), function (R) { R.ziel = Q.vor.ziel; R.warte = 1; }); } else { Q.warte = 3; if (Q.vor.ziel !== null) Q.ziel = Q.vor.ziel; Q.spiel(VOLK.aus(['stehen', 'umschauen', 'hoeren', 'zeigen'])); } }; }
        }
        if (A.rede !== undefined) { reden.push(P); }
        if (heim) { P.heimweg = function (Q) { Q.geht = true; trage(Q, null); var p = Q.wo ? weg(kanten, Q.wo, heim) : [heim]; Q.wo = heim; Q.geh((p.length ? p : [heim]).map(function (n) { return um(netz[n]); }), drinnen); };
          P.kommt = function (Q) { var h = um(netz[heim]); Q.setzeHin(h[0], h[1]); Q.wo = heim; }; }
      });
      if (reden.length) {                                                                // zwei plaudern an der Einfahrt
        var G = { leute: reden, wer: 0 }, m = um([-3.2, -14.5]);
        reden.forEach(function (P, i) { var w = i * Math.PI + 1; P.platz = [m[0] + Math.sin(w) * 0.6, m[1] + Math.cos(w) * 0.6, w + Math.PI]; P.setzeHin(P.platz[0], P.platz[1], P.platz[2]); P.G = G; P.weiter = redet; P.wo = 'tor'; });
      }
    }
    function pferdehof() {
      var netz = {}, z = zufall(4711), vor = null;
      PFERDEHOF.forEach(function (A) {
        var o = jemand(z, A.o.art), k; for (k in A.o) o[k] = A.o[k]; if (A.tun) o.dinge = (A.kopf ? [A.kopf] : []).concat(A.extra || []);
        var P = neu(o, z, 0.15 + z() * 0.75); P.nr = 0;
        if (A.tun) { vor = P; P.wo = A.tun[0][0]; P.setzeHin(A.tun[0][1][0], A.tun[0][1][1], 0); }
        else { P.setzeHin(vor.sx + 0.9, vor.sz + 0.2, 0); P.rang = vor.rang; }
        P.heimweg = function (Q) { gehe(Q, 'suedTor', [1.2, 46], function (R) { drinnen(R); }); Q.geht = true; };
        P.kommt = function (Q) { Q.setzeHin(1.2, 46); Q.wo = 'suedTor'; };
        if (!A.tun) { var V = vor; P.weiter = function (Q) { Q.warte = 2; if (weit(Q.sx, Q.sz, V.sx, V.sz) > 2.2 && V.wo !== Q.wo) gehe(Q, V.wo, [V.pl[0] + 0.9, V.pl[1] + 0.2]); else { Q.ziel = V.ziel; Q.spiel(VOLK.aus(['stehen', 'umschauen', 'zeigen'])); } }; return; }
        P.weiter = function (Q) {
          var B = A.tun[Q.nr++ % A.tun.length]; trage(Q, B[5]); Q.pl = B[1];
          function los(R) { R.schau(B[2][0], B[2][1]); R.altW = R.ziel; R.spiel(B[3]); R.warte = B[4] * (0.7 + Math.random() * 0.6); }
          if (Q.wo === B[0] && weit(Q.sx, Q.sz, B[1][0], B[1][1]) < 0.4) los(Q); else gehe(Q, B[0], B[1], los);
        };
      });
      function gehe(P, ort, ziel, danach) {
        var K = HOFKINDER.knoten, n = HOFKINDER.route(P.wo || 'kreuz', ort) || []; P.wo = ort; P.spiel('stehen');
        P.geh(n.map(function (a) { var q = typeof a === 'string' ? K[a] : a; return [q[0], q[1]]; }).concat([ziel]), danach || null);
      }
    }

    // ---------- Alle Orte im Land ----------
    var ORTE = opt.hof ? [{ name: 'Pferdehof', x: 0, z: 10, baue: pferdehof }] :
      LAND.DOERFER.map(function (D) { return { name: D.name, x: D.x, z: D.z, baue: function (F) { dorf(D, F); }, feste: !!D.altstadt }; }).concat(
        LAND.HOEFE.map(function (H, nr) {
          var c = Math.cos(H.dreh), s = Math.sin(H.dreh); function um(q) { return [H.x + q[0] * c + q[1] * s, H.z - q[0] * s + q[1] * c]; }
          return { name: H.name, x: H.x, z: H.z, baue: function () { arbeiter(HOF_ORTE, HOF_NETZ, HOF_KANTEN, um, saatVon(H.name), nr, 'tuer'); } };
        }), [{ name: 'Gestüt', x: 762, z: 270, baue: function () { arbeiter(GESTUET_ORTE, GESTUET_NETZ, GESTUET_KANTEN, function (q) { return q; }, 88, 0, 'stall'); } }]);

    L = {
      truppe: T, ORTE: ORTE, frei: frei,
      // jedes Bild. i = { x, z, breit, still } wo die Spielerin ist; opt2.aus = gerade niemanden zeigen
      schritt: function (dt, kamera, i) {
        ich = i; var best = null, m = NAH, k;
        for (k = 0; k < ORTE.length; k++) { var e = weit(i.x, i.z, ORTE[k].x, ORTE[k].z) - (ORTE[k] === (hier && hier.O) ? 20 : 0); if (e < m) { m = e; best = ORTE[k]; } }
        var F = best && best.feste && !opt.auto ? FESTE.jetzt() : null, schl = best ? best.name + (F ? F.id : '') : '';
        if (schl !== (hier ? hier.schl : '')) {
          T.leeren(); hier = best ? { O: best, schl: schl, F: F } : null;
          if (best) { mal = wieViel(F); best.baue(F); T.leute.forEach(function (P) { if (P.rang > mal) P.da = false; if (P.weiter && P.da) P.warte = Math.random() * 3; }); }
        }
        if (!hier) { if (T.gemalt) T.schritt(dt, kamera, null); return; }
        uhr -= dt; if (uhr <= 0) { uhr = 1; mal = wieViel(hier.F); regel(); }
        T.schritt(dt, kamera, i.still ? null : i);
      },
      zeige: function (an) { T.gruppe.visible = an; },
      zustand: function () { return { ort: hier && hier.schl, leute: T.leute.length, draussen: T.leute.filter(function (P) { return P.da; }).length, gemalt: T.gemalt, anteil: mal }; }
    };
    return L;
  }

  return { welt: welt, wieViel: wieViel, DORF_LEUTE: DORF_LEUTE, FEST_LEUTE: FEST_LEUTE };
})();
