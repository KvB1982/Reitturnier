// ============================================================
//  MALBILD  -  Neles Pferdebilder
//
//  Nele (Ferienkind, js/ferienkinder.js) malt Pferde. Sagt sie, dass man
//  ein Bild bekommt, dann bekommt man es auch: Am letzten Tag ihres
//  Besuchs hat sie es dabei (❗ über ihr). Holt man es nicht ab, legt sie
//  es vor der Abreise ins eigene Zimmer. Dort hängt das neueste Bild
//  groß an der Wand, alle anderen kann man durchblättern.
//
//  Gemerkt wird nur, WAS auf dem Bild ist (Pferd, Fell, Motiv, Saat).
//  Gemalt wird es jedes Mal neu - mit derselben Saat sieht es genau gleich aus.
//  Spielstand: STAND.daten.bilder = [{ pferd, fell, motiv, tag, saat, neu }]
//              STAND.daten.bildVersprochen = { besuch, motiv }
// ============================================================
var MALBILD = (function () {
  'use strict';
  var d = STAND.daten, C = null;
  var MOTIVE = ['wiese', 'regenbogen', 'stall'];       // der Reihe nach; 'nacht' gibt es nach der Gute-Nacht-Geschichte
  var AB_STUNDE = 8;                                   // ab dann hat sie am letzten Tag das fertige Bild dabei
  function bilder() { return d.bilder || (d.bilder = []); }

  // ---------- Versprechen und schenken ----------
  function versprich(motiv) {
    if (d.bildVersprochen) { if (motiv) d.bildVersprochen.motiv = motiv; }
    else d.bildVersprochen = { besuch: FERIEN.besuchNr(), motiv: motiv || '' };
    STAND.speichere();
  }
  // Wer das Gespräch schon vor dieser Neuerung geführt hat, wartet noch auf sein Bild: Nele malt es bei diesem oder beim nächsten Besuch.
  function altesVersprechen() {
    if (d.bilder || d.bildVersprochen) return;
    var s = PERSONEN.stand('nele');
    if (s.gehoert && s.gehoert.nele_malen) d.bildVersprochen = { besuch: null, motiv: '' };
    bilder();
  }
  // Hat Nele das Bild gerade dabei?
  function fertig() { var V = d.bildVersprochen; return !!V && FERIEN.besuchsTag() === 3 && d.stunde >= AB_STUNDE && FERIEN.istDa('nele'); }
  function neuesBild(neu) {
    var V = d.bildVersprochen, alle = bilder(), meins = PFERDE.hol(STAND.meins()), stall = PFERDE.alle(function (p) { return p.imStall; });
    // zuerst das eigene Pferd, danach immer eins, das noch auf keinem Bild ist
    var noch = [meins].concat(stall).filter(function (p) { return p && !alle.some(function (b) { return b.pferd === p.name; }); });
    var p = noch[0] || meins || stall[0] || { name: 'Mücke', fell: 'brauner' };
    alle.push({ pferd: p.name, fell: p.fell, motiv: V.motiv || MOTIVE[alle.length % MOTIVE.length], tag: KALENDER.tag(), saat: 7 + alle.length * 31 + KALENDER.tag(), neu: neu });
    d.bildVersprochen = null;
    haenge(); STAND.speichere();
    return alle.length - 1;
  }
  // Jedes Bild (und beim Betreten vom Hof): Ist Nele abgereist, ohne dass man das Bild geholt hat? Dann hängt es im Zimmer.
  function schritt() {
    var V = d.bildVersprochen;
    if (!V || !C) return;
    if (V.besuch === null) { if (FERIEN.istDa('nele')) V.besuch = FERIEN.besuchNr(); return; }
    if (FERIEN.besuchNr() === V.besuch && (FERIEN.besuchsTag() < 3 || FERIEN.istDa('nele')) && FERIEN.besuchsTag()) return;
    neuesBild(true);
    KERN.meldung('🖼️ Nele hat dir ihr Pferdebild ins Zimmer gehängt!', 'gut');
  }
  function schenke() {
    var i = neuesBild(false), b = bilder()[i];
    PERSONEN.halte('nele', 6); PERSONEN.freund('nele', 1); STAND.speichere();
    KERN.klang('gut');
    C.karte('<h2>🎨 Ein Bild für dich!</h2>' + rahmen(b) + '<div class="text">Nele hält dir ein Blatt aus ihrem Malblock hin: „Versprochen ist versprochen! Das ist ' + KERN.esc(b.pferd) + '. An den Beinen habe ich am längsten gemalt.“<br><br>❤️ Freundschaft mit Nele · Das Bild hängt jetzt in deinem Zimmer.</div>',
      [{ text: 'Danke, Nele!', aktion: C.frei }], true);
  }

  // ---------- Ansehen ----------
  function rahmen(b) { return '<div style="margin:8px auto;width:min(100%,58vh);box-sizing:border-box;background:#fff;padding:3%;border-radius:4px;box-shadow:0 3px 12px rgba(0,0,0,.3)"><img alt="Neles Bild" src="' + male(b).toDataURL('image/jpeg', 0.9) + '" style="width:100%;display:block"></div>'; }
  function zeige(i) {
    var alle = bilder(), b = alle[i], kn = [];
    if (!b) return C.frei();
    alle.forEach(function (q) { q.neu = false; }); STAND.speichere();
    if (i > 0) kn.push({ text: '◀', klasse: 'zweit', aktion: function () { zeige(i - 1); } });
    if (i < alle.length - 1) kn.push({ text: '▶', klasse: 'zweit', aktion: function () { zeige(i + 1); } });
    kn.push({ text: 'Schön!', aktion: C.frei });
    C.karte('<div class="klein">🖼️ Von Nele gemalt · Tag ' + b.tag + ' · ' + (i + 1) + ' von ' + alle.length + '</div>' + rahmen(b) + '<div class="details"><b>' + KERN.esc(b.pferd) + '</b></div>', kn, true);
  }
  function aktionen(vor, S, P) {
    if (!C || P || S.reitet) return;
    if (fertig()) { var o = PERSONEN.wo('nele'); if (o && o.da) vor(o.x, o.z, 2.8, '🎨 Neles Pferdebild ansehen', schenke); }
    if (bilder().length) vor(WAND[0] + 0.9, WAND[1] + 0.95, 1.0, '🖼️ Neles Bild' + (bilder().length > 1 ? 'er' : '') + ' ansehen', function () { zeige(bilder().length - 1); });
  }
  function wartet() { return bilder().some(function (b) { return b.neu; }); }
  function hinweis() {
    if (!C) return '';
    if (fertig()) return '🎨 Nele hat dein Pferdebild fertig (❗)! Sie fährt heute Nachmittag um halb fünf nach Hause.';
    return wartet() ? '🖼️ Neles Pferdebild hängt in deinem Zimmer (❗). Schau es dir an!' : '';
  }
  function marke() {
    if (!C) return null;
    if (fertig()) { var o = PERSONEN.wo('nele'); if (o && o.da) return { x: o.x, z: o.z, art: 'person' }; }
    return wartet() ? { x: WAND[0] + 0.4, z: WAND[1] + 0.5, art: 'ort' } : null;
  }

  // ---------- Im Zimmer an der Wand ----------
  var WAND = [9.13, -18.6], BREIT = 1.0, tafel = null;
  // ersatz = die kleinen Bildchen, die dort hängen, solange es noch kein Bild von Nele gibt
  function baue(ctx, ersatz) {
    C = ctx; tafel = { g: new THREE.Group(), ersatz: ersatz, m: new THREE.MeshStandardMaterial({ roughness: 0.95 }) };
    var g = tafel.g; g.position.set(WAND[0], 1.78, WAND[1]); g.rotation.y = Math.PI / 2; ctx.szene.add(g);
    BAU.kasten(BREIT + 0.1, BREIT * 0.75 + 0.1, 0.03, 0xe9c46a, g, 0, 0, 0).castShadow = false;
    BAU.netz(new THREE.PlaneGeometry(BREIT, BREIT * 0.75), tafel.m, g, 0, 0, 0.02).castShadow = false;
    altesVersprechen(); haenge(); schritt();
  }
  function haenge() {
    if (!tafel) return;
    var b = bilder()[bilder().length - 1];
    tafel.g.visible = !!b; tafel.ersatz.forEach(function (e) { e.visible = !b; });
    if (!b) return;
    if (tafel.m.map) tafel.m.map.dispose();
    tafel.m.map = new THREE.CanvasTexture(male(b)); tafel.m.map.colorSpace = THREE.SRGBColorSpace; tafel.m.needsUpdate = true;
  }

  // ============================================================
  //  Malen wie mit Buntstiften: Flächen werden schraffiert, Linien wackeln ein bisschen
  // ============================================================
  function male(b) {
    var B = 640, H = 480, c = document.createElement('canvas'); c.width = B; c.height = H;
    var g = c.getContext('2d'), s = b.saat || 1, F = HERDE.fellAus(b.fell), nacht = b.motiv === 'nacht';
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }       // Zufall, der bei gleicher Saat immer gleich ist
    function w(n) { return (r() - 0.5) * 2 * n; }
    g.lineCap = g.lineJoin = 'round';
    g.fillStyle = '#fdfaf1'; g.fillRect(0, 0, B, H);
    function weg(p, zu) {                                    // weiche Linie durch Punkte
      var n = p.length, i;
      g.beginPath();
      if (zu) {
        g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
        for (i = 0; i < n; i++) { var q = p[(i + 1) % n]; g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); }
        g.closePath();
      } else {
        g.moveTo(p[0][0], p[0][1]);
        for (i = 1; i < n - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
        g.lineTo(p[n - 1][0], p[n - 1][1]);
      }
    }
    function linie(p, farbe, breite, zu) {                   // zweimal fast gleich gezogen, wie mit der Hand
      g.strokeStyle = farbe;
      for (var k = 0; k < 2; k++) { g.lineWidth = breite * (k ? 0.6 : 1); g.globalAlpha = k ? 0.6 : 0.9; weg(p.map(function (q) { return [q[0] + w(1.3), q[1] + w(1.3)]; }), zu); g.stroke(); }
      g.globalAlpha = 1;
    }
    function schraffur(x0, y0, x1, y1, farbe, dicht, schraeg) {      // Striche nebeneinander
      g.strokeStyle = farbe;
      for (var x = x0 - Math.abs(schraeg); x < x1 + Math.abs(schraeg); x += dicht) {
        g.globalAlpha = 0.45 + r() * 0.4; g.lineWidth = dicht * (0.8 + r() * 0.7);
        g.beginPath(); g.moveTo(x + w(3), y0 - 4 + w(4)); g.quadraticCurveTo(x + schraeg / 2 + w(5), (y0 + y1) / 2, x + schraeg + w(3), y1 + 4 + w(4)); g.stroke();
      }
      g.globalAlpha = 1;
    }
    function form(p, farbe, rand, breite) {                   // ausmalen und umranden
      var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
      var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
      g.save(); weg(p, true); g.clip(); g.globalAlpha = 0.8; g.fillStyle = farbe; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalAlpha = 1;
      schraffur(x0, y0, x1, y1, farbe, 5, 16);
      g.restore();
      if (rand) linie(p, rand, breite || 3, true);
    }
    function kreis(x, y, rad, n) { var p = []; for (var i = 0; i < n; i++) p.push([x + Math.cos(i / n * 6.283) * rad + w(rad * 0.05), y + Math.sin(i / n * 6.283) * rad + w(rad * 0.05)]); return p; }

    // ----- Himmel und Wiese -----
    schraffur(0, 0, B, 330, nacht ? '#27356e' : '#8ecdf2', nacht ? 6 : 9, 40);
    if (nacht) schraffur(0, 0, B, 330, '#3a4a92', 11, -30);
    if (b.motiv === 'regenbogen') ['#e8413c', '#f28c28', '#f7d038', '#4cb05a', '#3f8fd6', '#8e6fd8'].forEach(function (f, i) {
      var p = [], q = 300 - i * 13; for (var a = 0; a <= 12; a++) p.push([330 + Math.cos(Math.PI + a / 12 * Math.PI) * q, 352 + Math.sin(Math.PI + a / 12 * Math.PI) * q * 0.98]); linie(p, f, 12);
    });
    var i, k;
    if (nacht) {
      form(kreis(92, 84, 40, 12), '#fbe58a', '#d9b94a', 3);
      for (i = 0; i < 17; i++) { var sx = 160 + r() * 460, sy = 20 + r() * 150; for (k = 0; k < 3; k++) { var a = k * 1.05 + 0.2; linie([[sx - Math.cos(a) * 7, sy - Math.sin(a) * 7], [sx + Math.cos(a) * 7, sy + Math.sin(a) * 7]], '#fff2a8', 2.4); } }
    } else {
      form(kreis(84, 78, 40, 12), '#ffd93b', '#f0a020', 4);
      for (i = 0; i < 12; i++) { var z = i / 12 * 6.283; linie([[84 + Math.cos(z) * 52, 78 + Math.sin(z) * 52], [84 + Math.cos(z) * (72 + w(7)), 78 + Math.sin(z) * (72 + w(7))]], '#f7b52a', 5); }
      if (b.motiv !== 'regenbogen') [[392, 66], [560, 104]].forEach(function (o) { form([[o[0] - 52, o[1] + 14], [o[0] - 40, o[1] - 16], [o[0] - 10, o[1] - 12], [o[0] + 8, o[1] - 32], [o[0] + 34, o[1] - 12], [o[0] + 60, o[1] - 4], [o[0] + 54, o[1] + 18], [o[0], o[1] + 20]], '#ffffff', '#9fc4da', 3); });
    }
    g.fillStyle = nacht ? '#3f7a4a' : '#9ad46a'; g.globalAlpha = 0.85; weg([[-20, 330], [160, 306], [340, 330], [500, 312], [680, 326], [680, 520], [-20, 520]], true); g.fill(); g.globalAlpha = 1;
    for (i = 0; i < 230; i++) { var gx = r() * B, gy = 335 + r() * 145; linie([[gx, gy], [gx + w(4), gy - 9 - r() * 9]], ['#4f9e3a', '#6dbb48', '#3f8a35'][i % 3], 2.2); }
    // ----- Stall oder Baum im Hintergrund -----
    if (b.motiv === 'stall' || nacht) {
      form([[470, 226], [476, 224], [610, 224], [614, 230], [614, 336], [608, 340], [474, 340], [470, 334]], '#c9543c', '#6d2a1c', 4);
      form([[450, 230], [456, 226], [538, 158], [546, 158], [632, 226], [634, 232]], '#7a4a2a', '#472a16', 4);
      form([[518, 262], [522, 260], [562, 260], [566, 264], [566, 338], [518, 338]], nacht ? '#ffd35c' : '#8a5a33', '#472a16', 3); linie([[520, 262], [564, 336]], '#472a16', 3); linie([[564, 262], [520, 336]], '#472a16', 3);
    } else {
      form([[552, 336], [556, 260], [576, 260], [582, 336]], '#8a5a33', '#4f3218', 3);
      form([[500, 236], [510, 196], [548, 170], [592, 176], [628, 210], [626, 248], [586, 272], [536, 270]], '#58a844', '#2f6b2a', 4);
      for (i = 0; i < 7; i++) form(kreis(520 + r() * 90, 192 + r() * 62, 6, 7), '#e8413c', null);
    }

    // ----- Das Pferd: schaut nach rechts, ein bisschen zu rund und mit einem Lächeln -----
    var ox = 262, oy = 292, dunkel = nacht ? '#141014' : '#2c1c12', koerper = F.koerper, beine = F.beine || koerper, maehne = F.maehne;
    function P(p) { return p.map(function (q) { return [ox + q[0] * 1.18 + w(1.5), oy + q[1] * 1.18 + w(1.5)]; }); }
    function bein(x, schief, hinten, weiss) {
      form(P([[x - 13, 10], [x + 13, 10], [x + 10 + schief, 60], [x + 9 + schief * 1.4, 104], [x - 9 + schief * 1.4, 104], [x - 9 + schief, 60]]), hinten ? misch(koerper, dunkel, 0.25) : koerper, dunkel, 3);
      form(P([[x - 9 + schief, 64], [x + 9 + schief, 64], [x + 8 + schief * 1.4, 102], [x - 8 + schief * 1.4, 102]]), weiss ? '#ffffff' : beine, null);
      form(P([[x - 11 + schief * 1.4, 102], [x + 10 + schief * 1.4, 102], [x + 14 + schief * 1.4, 118], [x - 13 + schief * 1.4, 118]]), '#4a3a30', dunkel, 3);
    }
    function misch(f, h, t) { return '#' + new THREE.Color(f).lerp(new THREE.Color(h), t).getHexString(); }
    // Schweif
    for (i = 0; i < 15; i++) linie(P([[-94, -22], [-122 - i * 1.4, -14 + i], [-126 + i * 1.6, 28 + i * 2], [-132 + i * 3, 70 + w(12)]]), i % 4 ? maehne : misch(maehne, '#ffffff', 0.25), 4.5);
    bein(-58, 5, true, F.socken > 3); bein(62, -5, true, F.socken > 2);
    form(P([[-96, -8], [-88, -40], [-46, -50], [6, -42], [40, -52], [66, -92], [90, -128], [114, -130], [136, -104], [160, -82], [160, -62], [140, -56], [116, -68], [104, -58], [94, -18], [76, 18], [20, 30], [-44, 26], [-86, 22]]), koerper, dunkel, 4);
    if (F.muster === 'schecke') [[[-70, -34], [-34, -42], [-24, -10], [-56, 6]], [[14, -30], [42, -34], [52, 4], [20, 14]]].forEach(function (p) { form(P(p), '#fbf7ee', null); });
    if (F.muster === 'apfel') for (i = 0; i < 18; i++) form(P(kreis(-74 + r() * 130, -30 + r() * 42, 5, 7)), '#e2e2e2', null);
    bein(-80, -3, false, F.socken > 0); bein(80, 4, false, F.socken > 1);
    // Ohren, Blesse, Auge, Nüster, Lächeln
    form(P([[88, -122], [90, -152], [102, -128]]), koerper, dunkel, 3); form(P([[104, -126], [112, -152], [118, -124]]), koerper, dunkel, 3);
    if (F.blesse === 'blesse') form(P([[118, -120], [128, -118], [150, -86], [146, -80], [130, -98]]), '#ffffff', null);
    if (F.blesse === 'stern') form(P(kreis(121, -112, 6, 6)), '#ffffff', null);
    form(P(kreis(112, -101, 8, 10)), '#ffffff', dunkel, 2.4); form(P(kreis(114, -100, 4.4, 8)), '#1c120c', null);
    linie(P([[104, -112], [100, -116]]), dunkel, 2.4); linie(P([[110, -114], [108, -119]]), dunkel, 2.4);
    form(P(kreis(151, -78, 2.6, 6)), dunkel, null);
    linie(P([[153, -63], [143, -61], [134, -67]]), misch(koerper, koerper === '#221e1c' ? '#ffffff' : dunkel, 0.75), 3);
    // Mähne
    for (i = 0; i < 24; i++) { var t = i / 23, mx = 94 - t * 56, my = -128 + t * 76; linie(P([[mx, my], [mx - 12, my + 6], [mx - 17 + w(5), my + 24 + r() * 14]]), i % 5 ? maehne : misch(maehne, '#ffffff', 0.25), 4.5); }
    for (i = 0; i < 5; i++) linie(P([[100, -130], [112, -126 + i], [116 + i * 2, -112 + w(4)]]), maehne, 4);
    // rotes Halfter
    linie(P([[128, -112], [132, -84], [128, -62]]), '#e84393', 5); linie(P([[128, -86], [110, -84], [97, -110]]), '#e84393', 5);

    // ----- Blumen, Herz und Unterschrift -----
    for (i = 0; i < 9; i++) {
      var bx = 24 + i * 70 + w(18), by = 432 + w(24), bf = ['#ff6fae', '#ffd23f', '#ffffff', '#b58cf0'][i % 4];
      linie([[bx, by + 26], [bx + w(3), by]], '#3f8a35', 3); for (k = 0; k < 5; k++) form(kreis(bx + Math.cos(k * 1.257) * 8, by + Math.sin(k * 1.257) * 8, 5.5, 6), bf, null); form(kreis(bx, by, 4, 6), '#f0a020', null);
    }
    var hx = 470, hy = 128; form([[hx, hy + 27], [hx, hy + 27], [hx - 27, hy + 2], [hx - 20, hy - 24], [hx, hy - 6], [hx, hy - 6], [hx + 20, hy - 24], [hx + 27, hy + 2]], '#ff5c8d', '#c92f63', 3);
    g.textAlign = 'center'; g.fillStyle = nacht ? '#fff2a8' : '#3b3f8f'; g.font = 'bold 34px "Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive';
    g.save(); g.translate(270, 48); g.rotate(-0.03); g.fillText(b.pferd, 0, 0); g.restore();
    g.save(); g.translate(585, 466); g.rotate(-0.06); g.font = 'bold 24px "Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive'; g.fillStyle = '#23306b'; g.fillText('Nele', 0, 0); g.restore();
    return c;
  }

  return { baue: baue, schritt: schritt, versprich: versprich, aktionen: aktionen, hinweis: hinweis, marke: marke, male: male, zeige: zeige, bilder: bilder };
})();
