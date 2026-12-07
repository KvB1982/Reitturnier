// ============================================================
//  HAEUSER  -  Bauernhaus und Gästehaus „Sonnenschein“
//
//  Östlich vom Hofplatz stehen zwei Häuser:
//  - das Bauernhaus, in dem Lottes Familie wohnt (Diele mit Treppe,
//    große Wohnküche mit Herd und langem Tisch),
//  - das Gästehaus „Sonnenschein“, in dem die Ferienkinder schlafen
//    (drei Stockbetten, Waschecke, Spieltisch).
//  Dazwischen liegt ein Hof mit einem langen Tisch für Abendbrot und
//  Frühstück, einer Wäscheleine und einem kleinen Gemüsegarten.
//
//  Von außen sieht man fertige 3D-Modelle (Meshy). Geht man hinein,
//  verschwindet das Modell, und man sieht die Einrichtung von oben –
//  wie beim Wohnhaus mit deinem Zimmer. Die Einrichtung ist aus einfachen
//  Formen gebaut und zu wenigen Formen zusammengeklebt (STUBEN.Sammler),
//  damit das Spiel schnell bleibt. Sie wird nur gemalt, wenn man drin ist.
//
//  Was die Ferienkinder hier tun, steht in js/ferienkinder.js.
//  Wird von hof.js eingebunden (baue, sicht, imHaus, schritt, aktionen).
// ============================================================
var HAEUSER = (function () {
  'use strict';
  var d = STAND.daten, C = null;

  // ---------- Zum Einstellen ----------
  // Die beiden Häuser (Hof-Meter). tuer = wo die Tür in der Wand ist (x), seite = an welcher Wand (z0 oder z1).
  // Die Maße innen (Wände, Tür) sind am Modell nachgemessen. Beide Modelle sind TIEF Meter in den Boden gesenkt: So liegen der Boden vom Haus
  // und die Veranda auf Höhe der Wiese, und niemand versinkt in einer Treppe (Figuren laufen auf dem Hof immer auf Höhe 0).
  var TIEF = 0.6;
  var BAUER = { id: 'bauer', name: 'Bauernhaus', x0: 37, x1: 51, z0: -26, z1: -17.85, tuer: 43.2, seite: 'z1', hoehe: 9.7, modell: [44, -21.45, 14.6, 9.6] };
  var GAST = { id: 'gast', name: 'Gästehaus „Sonnenschein“', x0: 38.4, x1: 49.6, z0: -1.7, z1: 3.7, tuer: 43.9, seite: 'z0', hoehe: 6.2, veranda: -3.2, treppe: 43.05 };
  var ABENDBROT = 18.5, ABEND_ENDE = 19.4;          // Abendbrot (Uhrzeit)
  var FRUEHSTUECK = 8.0, FRUEH_ENDE = 8.6;          // Frühstück der Ferienkinder
  var GESCHICHTE_AB = 19.75, GESCHICHTE_BIS = 21.0; // Gute-Nacht-Geschichte im Gästehaus
  var WAND_HOCH = 1.15;                             // so hoch sind die Wände, wenn man drin ist (die Kamera schaut von oben)

  // Tische: [Mitte x, Mitte z], die Plätze: [x, z, Blick x, Blick z]
  var HOFTISCH = [44, -11];
  var KUECHENTISCH = [47.2, -21.1];
  function plaetze(T) {
    return [[T[0] - 0.9, T[1] - 0.95, T[0] - 0.9, T[1]], [T[0], T[1] + 0.95, T[0], T[1]], [T[0] + 0.9, T[1] - 0.95, T[0] + 0.9, T[1]],
      [T[0] - 0.9, T[1] + 0.95, T[0] - 0.9, T[1]], [T[0] + 0.9, T[1] + 0.95, T[0] + 0.9, T[1]], [T[0], T[1] - 0.95, T[0], T[1]]];
  }
  // Gästehaus: die drei Stockbetten (Mitte x, z), daneben steht das Gepäck
  var BETTEN = [[39.4, 2.65], [41.6, 2.65], [47.1, 2.65]];
  var GEPAECK = [[39.4, 1.25], [41.6, 1.25], [47.1, 1.25]];
  var SPIELTISCH = [46.3, -0.15];
  var SPIELPLAETZE = [[45.35, -0.15, 46.3, -0.15], [47.25, -0.15, 46.3, -0.15], [46.3, 0.75, 46.3, -0.15]];
  // Wege hinein und hinaus (erst zur Tür, dann ins Haus)
  var GAST_TUER_AUSSEN = [GAST.treppe, GAST.veranda - 0.9], GAST_VERANDA = [GAST.tuer - 0.3, GAST.z0 - 0.7], GAST_TUER_INNEN = [GAST.tuer, GAST.z0 + 0.8];
  var BAUER_TUER_AUSSEN = [BAUER.tuer, BAUER.z1 + 1.0], BAUER_TUER_INNEN = [BAUER.tuer, BAUER.z1 - 0.9];

  // ---------- Kleine Helfer ----------
  function drin(H, x, z, rand) { rand = rand || 0; return x > H.x0 - rand && x < H.x1 + rand && z > H.z0 - rand && z < H.z1 + rand; }
  function imHaus(x, z) { return drin(BAUER, x, z, 0.1) ? 'bauer' : drin(GAST, x, z, 0.1) ? 'gast' : null; }
  // Wer in einem Haus ist und hinaus will, geht erst zur Tür (sonst liefe er durch die Wand)
  function rausWeg(x, z) {
    if (drin(BAUER, x, z, 0.2)) return [['punkt', BAUER_TUER_INNEN[0], BAUER_TUER_INNEN[1]], ['punkt', BAUER_TUER_AUSSEN[0], BAUER_TUER_AUSSEN[1]]];
    if (drin(GAST, x, z, 0.2)) return [['punkt', GAST_TUER_INNEN[0], GAST_TUER_INNEN[1]], ['punkt', GAST_VERANDA[0], GAST_VERANDA[1]], ['punkt', GAST_TUER_AUSSEN[0], GAST_TUER_AUSSEN[1]]];
    return [];
  }
  // … und wer hinein will, geht erst zur Tür und dann hinein
  function reinWeg(haus) {
    return haus === 'bauer' ? [['punkt', BAUER_TUER_AUSSEN[0], BAUER_TUER_AUSSEN[1]], ['punkt', BAUER_TUER_INNEN[0], BAUER_TUER_INNEN[1]]]
      : [['punkt', GAST_TUER_AUSSEN[0], GAST_TUER_AUSSEN[1]], ['punkt', GAST_VERANDA[0], GAST_VERANDA[1]], ['punkt', GAST_TUER_INNEN[0], GAST_TUER_INNEN[1]]];
  }
  // Wo gegessen wird: bei Sonne draußen am Hoftisch, bei Regen in der Wohnküche
  function essOrt() { return WETTER.regnet() ? 'kueche' : 'hof'; }
  function essPlaetze() { return plaetze(essOrt() === 'kueche' ? KUECHENTISCH : HOFTISCH); }
  function essenszeit() { var h = d.stunde; return (h >= ABENDBROT && h < ABEND_ENDE) ? 'abend' : (h >= FRUEHSTUECK && h < FRUEH_ENDE) ? 'frueh' : null; }

  // ---------- Bauen ----------
  var teile = {};       // je Haus: { huelle, innen, licht }
  var gedeckt = null, gedecktInnen = null, namen = [], hell = 0;
  function kasten(S, x0, z0, x1, z1, h, farbe, y) { S.K(Math.abs(x1 - x0), h, Math.abs(z1 - z0), farbe, (x0 + x1) / 2, (y || 0) + h / 2, (z0 + z1) / 2); }
  function hindernis(x0, z0, x1, z1) { C.waende.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); }
  // Vier Wände mit einer Türlücke: für die Hindernisse (immer) und für das Bild von innen
  function waende(H, S, farbe, balken) {
    var t = H.tuer, zt = H[H.seite], zg = H.seite === 'z1' ? H.z0 : H.z1, D = 0.2;
    hindernis(H.x0 - D, zg - D, H.x1 + D, zg + D);                        // Rückwand
    hindernis(H.x0 - D, H.z0, H.x0 + D, H.z1); hindernis(H.x1 - D, H.z0, H.x1 + D, H.z1);
    hindernis(H.x0 - D, zt - D, t - 0.8, zt + D); hindernis(t + 0.8, zt - D, H.x1 + D, zt + D);
    kasten(S, H.x0 - D, zg - D, H.x1 + D, zg + D, WAND_HOCH, farbe);
    kasten(S, H.x0 - D, H.z0, H.x0 + D, H.z1, WAND_HOCH, farbe); kasten(S, H.x1 - D, H.z0, H.x1 + D, H.z1, WAND_HOCH, farbe);
    kasten(S, H.x0 - D, zt - D, t - 0.8, zt + D, WAND_HOCH, farbe); kasten(S, t + 0.8, zt - D, H.x1 + D, zt + D, WAND_HOCH, farbe);
    // dunkle Balken oben auf der Wand (Fachwerk) und Türrahmen
    if (balken) {
      [[H.x0 - D, zg - D, H.x1 + D, zg + D], [H.x0 - D, H.z0, H.x0 + D, H.z1], [H.x1 - D, H.z0, H.x1 + D, H.z1], [H.x0 - D, zt - D, t - 0.8, zt + D], [t + 0.8, zt - D, H.x1 + D, zt + D]]
        .forEach(function (w) { kasten(S, w[0] - 0.02, w[1] - 0.02, w[2] + 0.02, w[3] + 0.02, 0.12, balken, WAND_HOCH); });
    }
    [-1, 1].forEach(function (v) { kasten(S, t + v * 0.8 - 0.1, zt - 0.24, t + v * 0.8 + 0.1, zt + 0.24, WAND_HOCH + 0.15, balken || 0x8a5a33); });
  }
  function boden(H, eltern, hell, dunkel) {
    var tex = STUBEN.dielen(hell, dunkel); tex.repeat.set((H.x1 - H.x0) / 3, (H.z1 - H.z0) / 3);
    var n = new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0, H.z1 - H.z0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    n.rotation.x = -Math.PI / 2; n.position.set((H.x0 + H.x1) / 2, 0.04, (H.z0 + H.z1) / 2); n.receiveShadow = true; eltern.add(n);
  }
  function holzMat() { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); }
  var HOLZ = 0x9a6b3f, HOLZ_D = 0x6b4426, HOLZ_H = 0xd2aa72, WEISS = 0xf3ece0, EISEN = 0x3a3a3a;
  // Ein Tisch mit zwei Bänken (Mitte x, z; lang = Länge in x)
  function tischMitBaenken(S, x, z, lang, farbe) {
    S.K(lang, 0.07, 1.0, farbe, x, 0.76, z);
    [-1, 1].forEach(function (v) {
      S.K(0.1, 0.73, 0.1, HOLZ_D, x + v * (lang / 2 - 0.25), 0.37, z - 0.38).K(0.1, 0.73, 0.1, HOLZ_D, x + v * (lang / 2 - 0.25), 0.37, z + 0.38);
      S.K(lang, 0.06, 0.32, farbe, x, 0.45, z + v * 0.75);
      S.K(0.08, 0.42, 0.26, HOLZ_D, x - lang / 2 + 0.3, 0.21, z + v * 0.75).K(0.08, 0.42, 0.26, HOLZ_D, x + lang / 2 - 0.3, 0.21, z + v * 0.75);
    });
  }
  // gedeckter Tisch: Teller, Becher, Brot, Krug, Schüssel
  function decken(S, x, z, lang, abend) {
    for (var i = 0; i < 6; i++) {
      var px = x - lang / 2 + 0.45 + (i % 3) * ((lang - 0.9) / 2), pz = z + (i < 3 ? -0.3 : 0.3);
      S.W(0.13, 0.11, 0.02, 0xffffff, px, 0.805, pz, null, 14);
      S.W(0.04, 0.035, 0.09, [0xe84393, 0x1f6fd0, 0xf1c40f, 0x27ae60, 0xe67e22, 0x8e44ad][i], px + 0.17, 0.84, pz + (i < 3 ? 0.08 : -0.08), null, 8);
    }
    S.K(0.42, 0.13, 0.2, 0xc8914f, x - 0.25, 0.86, z, { ry: 0.2 });                         // Brot
    S.W(0.07, 0.06, 0.22, 0xe8e2d0, x + 0.35, 0.9, z, null, 10);                            // Milchkrug
    S.W(0.17, 0.1, 0.1, abend ? 0xd85a2a : 0xf1c40f, x + 0.05, 0.84, z + 0.05, null, 12);   // Schüssel: abends Suppe, morgens Rührei
    S.Ku(0.05, 0xd03a2a, x - 0.65, 0.83, z + 0.02).Ku(0.05, 0x7cc35a, x - 0.58, 0.83, z - 0.05);   // Äpfel
  }

  function baueBauernhaus(szene) {
    var H = BAUER, T = { huelle: new THREE.Group(), innen: new THREE.Group() };
    szene.add(T.huelle); szene.add(T.innen); T.innen.visible = false;
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    waende(H, S, WEISS, HOLZ_D);
    boden(H, T.innen, '#b98a55', '#6b4426');
    // --- Diele (Westteil): Treppe, Garderobe, Kachelofen ---
    for (var i = 0; i < 8; i++) S.K(1.1, 0.2 * (i + 1), 0.32, HOLZ, H.x0 + 0.75, 0.1 * (i + 1), H.z0 + 3.6 - i * 0.32);       // Treppe nach oben
    S.K(0.06, 1.0, 2.6, HOLZ_D, H.x0 + 1.33, 1.2, H.z0 + 2.3);                                                                // Geländer
    hindernis(H.x0, H.z0, H.x0 + 1.4, H.z0 + 3.8);
    S.K(0.06, 0.06, 1.6, HOLZ_D, H.x0 + 0.25, 1.7, H.z1 - 2.0);                                                               // Garderobe
    [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60].forEach(function (f, k) { S.K(0.12, 0.75, 0.34, f, H.x0 + 0.3, 1.3, H.z1 - 2.6 + k * 0.4); });
    [0x2b2b2b, 0x5a3418, 0x7b1e1e, 0x2e5d2e].forEach(function (f, k) { S.K(0.26, 0.28, 0.12, f, H.x0 + 0.35, 0.14, H.z1 - 2.6 + k * 0.4); });
    hindernis(H.x0, H.z1 - 2.9, H.x0 + 0.55, H.z1 - 1.1);
    S.K(1.0, 1.6, 0.9, 0x3f7a5a, H.x0 + 4.6, 0.8, H.z0 + 0.65).K(1.1, 0.12, 1.0, 0xcfd6c9, H.x0 + 4.6, 1.66, H.z0 + 0.65);   // Kachelofen
    S.K(1.4, 0.4, 0.4, 0x3f7a5a, H.x0 + 4.6, 0.2, H.z0 + 1.25);                                                               // Ofenbank
    hindernis(H.x0 + 3.9, H.z0, H.x0 + 5.3, H.z0 + 1.5);
    // Zwischenwand mit Durchgang zur Küche
    kasten(S, H.x0 + 6.0, H.z0, H.x0 + 6.2, H.z0 + 4.4, WAND_HOCH, WEISS); hindernis(H.x0 + 6.0, H.z0, H.x0 + 6.2, H.z0 + 4.4);
    // Sessel und Teppich in der Stube
    S.K(0.9, 0.45, 0.85, 0x8e4a3a, H.x0 + 3.3, 0.23, H.z1 - 2.2).K(0.9, 0.6, 0.18, 0x8e4a3a, H.x0 + 3.3, 0.7, H.z1 - 2.55);
    S.K(1.8, 0.02, 1.2, 0xc0623a, H.x0 + 3.8, 0.055, H.z0 + 4.8).K(1.5, 0.025, 0.9, 0xe9c46a, H.x0 + 3.8, 0.06, H.z0 + 4.8);
    C.kreise.push([H.x0 + 3.3, H.z1 - 2.3, 0.55, 0, 0]);
    // --- Wohnküche (Ostteil): Küchenzeile, Herd, langer Tisch, Regal ---
    kasten(S, H.x0 + 6.2, H.z0 + 0.1, H.x0 + 8.6, H.z0 + 0.75, 0.9, 0xa7c4a0);                                // Unterschränke links
    kasten(S, H.x0 + 11.6, H.z0 + 0.1, H.x1 - 0.2, H.z0 + 0.75, 0.9, 0xa7c4a0);                               // … und rechts vom Herd
    kasten(S, H.x0 + 6.2, H.z0 + 0.08, H.x0 + 8.6, H.z0 + 0.78, 0.05, 0xd8cfc0, 0.9);                         // Arbeitsplatte
    kasten(S, H.x0 + 11.6, H.z0 + 0.08, H.x1 - 0.2, H.z0 + 0.78, 0.05, 0xd8cfc0, 0.9);
    S.K(0.6, 0.06, 0.4, 0xbfc5cc, H.x0 + 7.4, 0.94, H.z0 + 0.45);                                             // Spüle
    S.W(0.02, 0.02, 0.3, 0xbfc5cc, H.x0 + 7.4, 1.08, H.z0 + 0.2, null, 6);
    for (i = 0; i < 4; i++) S.W(0.13 + i * 0.02, 0.12, 0.14, [0xc0392b, 0xbfc5cc, 0xe67e22, 0xbfc5cc][i], H.x0 + 12.0 + i * 0.5, 1.0, H.z0 + 0.45, null, 12);   // Töpfe
    hindernis(H.x0 + 6.2, H.z0, H.x0 + 8.6, H.z0 + 0.85); hindernis(H.x0 + 11.6, H.z0, H.x1, H.z0 + 0.85);
    // Herd (3D-Modell, bis dahin ein Klotz)
    var herdG = new THREE.Group(); T.innen.add(herdG);
    var herdKlotz = BAU.kasten(1.2, 0.9, 0.75, 0xeee6cf, herdG, H.x0 + 10.1, 0.45, H.z0 + 0.5);
    MODELLE3D.setze('herd', herdG, { x: H.x0 + 10.1, z: H.z0 + 0.5, dreh: Math.PI / 2, masse: [0.75, 1.15, 1.25], statt: [herdKlotz] });
    S.W(0.09, 0.09, 1.3, EISEN, H.x0 + 10.5, 1.8, H.z0 + 0.25, null, 8);                                     // Ofenrohr
    hindernis(H.x0 + 9.4, H.z0, H.x0 + 10.8, H.z0 + 0.95);
    // Wandregal mit Geschirr an der Ostwand
    kasten(S, H.x1 - 0.5, H.z0 + 3.2, H.x1 - 0.15, H.z0 + 5.6, 1.1, HOLZ);
    for (i = 0; i < 6; i++) S.W(0.1, 0.1, 0.02, i % 2 ? 0x5d8fc9 : 0xffffff, H.x1 - 0.42, 1.13, H.z0 + 3.45 + i * 0.4, { rz: Math.PI / 2 - 0.15 }, 12);
    hindernis(H.x1 - 0.55, H.z0 + 3.1, H.x1, H.z0 + 5.7);
    // der lange Küchentisch
    tischMitBaenken(S, KUECHENTISCH[0], KUECHENTISCH[1], 2.8, HOLZ_H);
    hindernis(KUECHENTISCH[0] - 1.45, KUECHENTISCH[1] - 0.95, KUECHENTISCH[0] + 1.45, KUECHENTISCH[1] + 0.95);
    S.K(1.0, 0.02, 2.0, 0xe8e0c8, KUECHENTISCH[0], 0.81, KUECHENTISCH[1], { ry: Math.PI / 2 });              // Tischläufer
    S.W(0.06, 0.05, 0.15, 0xe84393, KUECHENTISCH[0], 0.88, KUECHENTISCH[1], null, 8).Ku(0.08, 0xf1c40f, KUECHENTISCH[0], 1.0, KUECHENTISCH[1]);   // Blumen
    // Fußmatte an der Tür
    S.K(1.2, 0.025, 0.6, 0x7a3b2a, H.tuer, 0.06, H.z1 - 0.5);
    T.innen.add(S.fertig(new THREE.Group(), holzMat()));
    // gedeckter Küchentisch (nur zu den Mahlzeiten)
    var G = new STUBEN.Sammler(); G.ort(0, 0, 0); decken(G, KUECHENTISCH[0], KUECHENTISCH[1], 2.8, true);
    gedecktInnen = G.fertig(T.innen, holzMat()); gedecktInnen.castShadow = false; gedecktInnen.visible = false;
    // das Haus von außen
    MODELLE3D.setze('bauernhaus', T.huelle, { x: H.modell[0], z: H.modell[1], y: -TIEF, masse: [H.modell[2], H.hoehe, H.modell[3]] });
    teile.bauer = T;
  }

  function baueGaestehaus(szene) {
    var H = GAST, T = { huelle: new THREE.Group(), innen: new THREE.Group() };
    szene.add(T.huelle); szene.add(T.innen); T.innen.visible = false;
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    waende(H, S, 0xe7c48f, null);
    boden(H, T.innen, '#d9b27a', '#8a5a33');
    // drei Stockbetten (3D-Modell), bis dahin Klötze
    var bettG = new THREE.Group(); T.innen.add(bettG);
    BETTEN.forEach(function (b) {
      var k = [BAU.kasten(1.0, 0.3, 2.0, HOLZ_H, bettG, b[0], 0.3, b[1]), BAU.kasten(1.0, 0.3, 2.0, HOLZ_H, bettG, b[0], 1.3, b[1])];
      MODELLE3D.setze('stockbett', bettG, { x: b[0], z: b[1], masse: [1.0, 1.75, 2.05], statt: k });
      hindernis(b[0] - 0.55, b[1] - 1.05, b[0] + 0.55, H.z1);
    });
    // Waschecke an der Ostwand: Waschtisch, Spiegel, Handtücher
    S.K(0.55, 0.85, 1.2, 0xf3ece0, H.x1 - 0.35, 0.43, 2.5).W(0.22, 0.18, 0.12, 0xffffff, H.x1 - 0.35, 0.92, 2.5, null, 14);
    S.K(0.05, 0.6, 0.5, 0xbfe3f7, H.x1 - 0.12, 1.45, 2.5).K(0.06, 0.66, 0.56, HOLZ_D, H.x1 - 0.1, 1.45, 2.5);
    [0xe84393, 0x2e86c1, 0xf1c40f].forEach(function (f, k) { S.K(0.05, 0.5, 0.3, f, H.x1 - 0.15, 0.9, 1.2 + k * 0.36); });
    hindernis(H.x1 - 0.65, 1.8, H.x1, 3.2);
    // Spieltisch mit Hockern und Kartenspiel
    S.W(0.6, 0.6, 0.05, HOLZ_H, SPIELTISCH[0], 0.7, SPIELTISCH[1], null, 18).W(0.07, 0.09, 0.68, HOLZ_D, SPIELTISCH[0], 0.34, SPIELTISCH[1], null, 8);
    SPIELPLAETZE.forEach(function (p) { S.W(0.18, 0.18, 0.42, [0xe84393, 0x2e86c1, 0x27ae60][SPIELPLAETZE.indexOf(p)], p[0] + (p[2] - p[0]) * 0.1, 0.21, p[1] + (p[3] - p[1]) * 0.1, null, 10); });
    for (var i = 0; i < 7; i++) S.K(0.09, 0.005, 0.13, i % 2 ? 0xffffff : 0xfff1b8, SPIELTISCH[0] - 0.3 + i * 0.09, 0.73 + i * 0.002, SPIELTISCH[1] + Math.sin(i) * 0.12, { ry: i * 0.4 });
    C.kreise.push([SPIELTISCH[0], SPIELTISCH[1], 0.62, 0, 0]);
    // Regal mit Spielen und Büchern an der Westwand
    kasten(S, H.x0 + 0.1, -1.0, H.x0 + 0.5, 1.0, 1.5, HOLZ);
    for (i = 0; i < 12; i++) S.K(0.3, 0.22 + (i % 3) * 0.04, 0.12, [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22][i % 6], H.x0 + 0.35, 0.55 + Math.floor(i / 6) * 0.5, -0.8 + (i % 6) * 0.3);
    hindernis(H.x0, -1.1, H.x0 + 0.6, 1.1);
    // Teppich, Sonne über der Tür, Fußmatte
    S.K(3.0, 0.02, 1.6, 0xf6d36b, 43.0, 0.055, 0.6).K(2.6, 0.025, 1.2, 0xffe8a3, 43.0, 0.06, 0.6);
    S.K(1.2, 0.025, 0.6, 0x3f7a5a, H.tuer, 0.06, H.z0 + 0.45);
    T.innen.add(S.fertig(new THREE.Group(), holzMat()));
    // Namensschilder über den Betten (setzt js/ferienkinder.js mit HAEUSER.namen)
    T.schilder = new THREE.Group(); T.innen.add(T.schilder);
    MODELLE3D.setze('gaestehaus', T.huelle, { x: 44, z: 0, y: -TIEF, dreh: Math.PI, masse: [12.0, H.hoehe, 8.1] });
    // Schild „Sonnenschein“ auf dem runden Brett, das am Verandadach hängt (beidseitig)
    var schild = BAU.tafel('Sonnenschein', 0.24, { grund: null, farbe: '#fff1b8', schrift: 48 });
    schild.position.set(43.02, 2.93 - TIEF, -3.2); schild.rotation.y = Math.PI; T.huelle.add(schild);
    teile.gast = T;
  }
  // Schilder mit den Namen der Ferienkinder über ihren Betten
  function zeigeNamen(liste) {
    var T = teile.gast; if (!T || liste.join() === namen.join()) return;
    namen = liste.slice();
    T.schilder.children.slice().forEach(function (s) { T.schilder.remove(s); s.material.map.dispose(); s.material.dispose(); s.geometry.dispose(); });
    liste.forEach(function (n, i) {
      if (!n || !BETTEN[i]) return;
      var t = BAU.tafel(n, 0.3, { grund: '#fff3c4', farbe: '#7a3b12', schrift: 44 });
      t.rotation.set(-Math.PI / 2.6, Math.PI, 0, 'YXZ'); t.position.set(BETTEN[i][0], 1.95, BETTEN[i][1] - 1.05); T.schilder.add(t);
    });
  }

  // Der Hof zwischen den Häusern: Kies, langer Tisch, Wäscheleine, Gemüsegarten
  function baueHof(szene) {
    var S = new STUBEN.Sammler(); S.ort(0, 0, 0);
    S.K(15, 0.02, 10.6, 0xd9c9a3, 44, 0.015, -11.4);                                   // Kies
    S.K(1.6, 0.02, 1.9, 0xd9c9a3, GAST.treppe, 0.016, GAST.veranda - 1.0);              // Weg zur Treppe vom Gästehaus
    S.K(9.5, 0.02, 1.4, 0xd9c9a3, 31.2, 0.014, -12.0);                                 // Weg vom Wohnhaus herüber
    tischMitBaenken(S, HOFTISCH[0], HOFTISCH[1], 3.2, HOLZ);
    hindernis(HOFTISCH[0] - 1.65, HOFTISCH[1] - 0.95, HOFTISCH[0] + 1.65, HOFTISCH[1] + 0.95);
    // Sonnenschirm-Baum? Nein: ein großer Kübel mit Blumen an jeder Tischseite
    [[41.6, -11], [46.4, -11]].forEach(function (p) { S.W(0.3, 0.24, 0.45, 0xc0623a, p[0], 0.23, p[1], null, 12).Ku(0.32, 0x4f9a3f, p[0], 0.65, p[1]).Ku(0.08, 0xe84393, p[0] - 0.15, 0.85, p[1] + 0.1).Ku(0.08, 0xffffff, p[0] + 0.12, 0.9, p[1] - 0.1).Ku(0.08, 0xf1c40f, p[0], 0.95, p[1] + 0.15); C.kreise.push([p[0], p[1], 0.35, 0, 0]); });
    // Wäscheleine mit Wäsche
    [[53, -9.5], [57, -9.5]].forEach(function (p) { S.W(0.05, 0.06, 2.0, HOLZ_D, p[0], 1.0, p[1], null, 8); C.kreise.push([p[0], p[1], 0.12, 0, 0]); });
    S.W(0.008, 0.008, 4.0, 0xffffff, 55, 1.9, -9.5, { rz: Math.PI / 2 }, 4);
    [[53.6, 0xffffff, 0.5], [54.3, 0xe84393, 0.4], [55.0, 0x2e86c1, 0.6], [55.8, 0xf1c40f, 0.45], [56.4, 0xffffff, 0.35]].forEach(function (w) { S.K(w[2], 0.5, 0.02, w[1], w[0], 1.62, -9.5); });
    // Gemüsegarten mit Zaun
    var gx0 = 53, gx1 = 58, gz0 = -24, gz1 = -17.5;
    [[gx0, gz0, gx1, gz0], [gx0, gz1, gx0 + 1.6, gz1], [gx0 + 2.6, gz1, gx1, gz1], [gx0, gz0, gx0, gz1], [gx1, gz0, gx1, gz1]].forEach(function (w) {
      var lang = Math.hypot(w[2] - w[0], w[3] - w[1]), quer = w[0] === w[2];
      S.K(quer ? 0.05 : lang, 0.06, quer ? lang : 0.05, 0xf3ece0, (w[0] + w[2]) / 2, 0.75, (w[1] + w[3]) / 2).K(quer ? 0.05 : lang, 0.06, quer ? lang : 0.05, 0xf3ece0, (w[0] + w[2]) / 2, 0.4, (w[1] + w[3]) / 2);
      for (var s = 0; s <= lang; s += 0.5) S.K(0.07, 0.95, 0.07, 0xf3ece0, w[0] + (quer ? 0 : s), 0.47, w[1] + (quer ? s : 0));
      hindernis(w[0] - 0.08, w[1] - 0.08, w[2] + 0.08, w[3] + 0.08);
    });
    for (var r = 0; r < 4; r++) {
      S.K(4.2, 0.12, 0.7, 0x5a3e26, (gx0 + gx1) / 2, 0.06, gz0 + 1.0 + r * 1.45);
      for (var p = 0; p < 7; p++) {
        var px = gx0 + 0.75 + p * 0.58, pz = gz0 + 1.0 + r * 1.45;
        if (r === 0) S.Ku(0.16, 0x3f9a46, px, 0.22, pz).Ku(0.06, 0xe67e22, px, 0.14, pz + 0.12);                   // Möhren
        else if (r === 1) S.Ku(0.2, 0x8fd16a, px, 0.25, pz);                                                          // Salat
        else if (r === 2) S.W(0.015, 0.015, 0.8, 0x6b8e3a, px, 0.5, pz, null, 4).Ku(0.06, 0xd03a2a, px + 0.05, 0.55, pz).Ku(0.06, 0xd03a2a, px - 0.05, 0.7, pz);   // Tomaten
        else S.Ku(0.13, 0xf3a33a, px, 0.18, pz).Ku(0.12, 0x2f6e2a, px + 0.15, 0.12, pz + 0.1);                       // Kürbis
      }
    }
    // Bank vor dem Bauernhaus
    S.K(1.6, 0.07, 0.4, HOLZ, BAUER.tuer + 3.5, 0.45, BAUER.z1 + 0.55).K(0.08, 0.42, 0.34, HOLZ_D, BAUER.tuer + 2.85, 0.21, BAUER.z1 + 0.55).K(0.08, 0.42, 0.34, HOLZ_D, BAUER.tuer + 4.15, 0.21, BAUER.z1 + 0.55);
    hindernis(BAUER.tuer + 2.6, BAUER.z1 + 0.25, BAUER.tuer + 4.4, BAUER.z1 + 0.85);
    // Wegweiser am Weg vom Hofplatz
    var hof = S.fertig(szene, holzMat()); hof.receiveShadow = true;
    var G = new STUBEN.Sammler(); G.ort(0, 0, 0); decken(G, HOFTISCH[0], HOFTISCH[1], 3.2, true);
    gedeckt = G.fertig(szene, holzMat()); gedeckt.castShadow = false; gedeckt.visible = false;
    var w = BAU.wegweiser('🏡 Bauernhaus · ☀️ Gästehaus', { hoehe: 0.42 }); w.position.set(34.2, 0, -12.9); w.rotation.y = -Math.PI / 2; szene.add(w);
    C.kreise.push([34.2, -12.9, 0.3, 0, 0]);
    // Veranda vom Gästehaus: Pfosten und Geländer stehen im Weg, die Treppe in der Mitte ist frei
    hindernis(GAST.x0, GAST.veranda - 0.15, GAST.treppe - 0.75, GAST.veranda + 0.15); hindernis(GAST.treppe + 0.75, GAST.veranda - 0.15, GAST.x1, GAST.veranda + 0.15);
    hindernis(GAST.x0 - 0.15, GAST.veranda, GAST.x0 + 0.15, GAST.z0); hindernis(GAST.x1 - 0.15, GAST.veranda, GAST.x1 + 0.15, GAST.z0);
  }

  // Fenster, die abends leuchten (ein paar helle Rechtecke vor den Fenstern der Modelle)
  var licht = null, lichtMat = null;
  function baueLicht(szene) {
    var L = new STUBEN.Sammler(); L.ort(0, 0, 0);
    // Bauernhaus, Südseite (zum Hof): Fenster unten und oben (Stellen am Modell nachgemessen)
    var zb = BAUER.z1 + 0.06, zg = GAST.z0 - 0.06;
    [40.3, 46.4, 49.05].forEach(function (x) { L.K(0.62, 0.72, 0.02, 0xffd98a, x, 1.9 - TIEF, zb); });
    [41.0, 44.3, 48.3].forEach(function (x) { L.K(0.62, 0.72, 0.02, 0xffd98a, x, 3.65 - TIEF, zb); });
    // Gästehaus, Nordseite (zur Veranda)
    [40.47, 45.85, 48.4].forEach(function (x) { L.K(0.66, 0.78, 0.02, 0xffd98a, x, 2.4 - TIEF, zg); });
    L.Ku(0.1, 0xffe9a8, 44.78, 2.6 - TIEF, GAST.z0 - 0.25).Ku(0.13, 0xffe9a8, BAUER.tuer + 0.9, 2.3 - TIEF, BAUER.z1 + 0.45);   // Lampen an den Türen
    lichtMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 });
    licht = L.fertig(szene, lichtMat); licht.castShadow = false; licht.receiveShadow = false; licht.visible = false;
  }

  function baue(ctx) {
    C = ctx; teile = {}; namen = []; gedeckt = null; gedecktInnen = null;
    var s = ctx.szene;
    baueBauernhaus(s);
    baueGaestehaus(s);
    baueHof(s);
    baueLicht(s);
  }

  // ---------- Was man sieht ----------
  // x, z = wo die Spielerin ist; vonAussen = man schaut von weit weg (dann sind alle Häuser zu)
  var innenDa = null;
  function sicht(x, z, vonAussen) {
    var wo = vonAussen ? null : imHaus(x, z);
    if (wo === innenDa) return;
    innenDa = wo;
    ['bauer', 'gast'].forEach(function (id) { var T = teile[id]; if (!T) return; T.huelle.visible = wo !== id; T.innen.visible = wo === id; });
  }
  // jedes Bild: Lichter und gedeckter Tisch
  function schritt(dt) {
    if (!licht) return;
    var h = d.stunde, dunkel = h >= 19.3 || h < 6.5;
    licht.visible = dunkel && h < 23 && !innenDa;          // drinnen sieht man die Fenster von außen nicht
    var zeit = essenszeit(), draussen = essOrt() === 'hof';
    gedeckt.visible = !!zeit && draussen; gedecktInnen.visible = !!zeit && !draussen;
  }

  // ---------- Knöpfe ----------
  var gegessen = 0;
  function satz(name) { return (REDEN.SAETZE.lotte || {})[name] || ''; }
  function aktionen(vor, S, P) {
    if (essenszeit() === 'abend' && gegessen !== KALENDER.tag() && !S.reitet) {
      var T = essOrt() === 'kueche' ? KUECHENTISCH : HOFTISCH;
      vor(T[0], T[1], 2.6, '🍲 Mit zu Abend essen', abendbrot);
    }
  }
  function abendbrot() {
    gegessen = KALENDER.tag();
    var gaeste = typeof FERIEN !== 'undefined' ? FERIEN.kinder().filter(function (G) { return G && G.da; }) : [];
    PERSONEN.freund('lotte', 1);
    gaeste.forEach(function (G) { PERSONEN.freund(G.wer.id, 1); });
    var name = essOrt() === 'kueche' ? 'abendbrot_regen' : 'abendbrot';
    REDEN.liesVor(satz(name), name, 'lotte');
    C.karte('<h2>🍲 Abendbrot</h2><div class="text">' + satz(name) +
      (gaeste.length ? '<br><br>Die Ferienkinder erzählen, was sie heute erlebt haben. ' + gaeste.map(function (G) { return G.wer.name; }).join(', ') + ' freuen sich, dass du dabei bist.' : '') +
      '<br><br>❤️ Freundschaft mit Lotte' + (gaeste.length ? ' und den Ferienkindern' : '') + '</div>',
      [{ text: 'Lecker, danke!', aktion: function () { REDEN.liesVor('', '', 'lotte'); C.frei(); } }], true);
  }

  return {
    BAUER: BAUER, GAST: GAST, HOFTISCH: HOFTISCH, KUECHENTISCH: KUECHENTISCH, BETTEN: BETTEN, GEPAECK: GEPAECK, SPIELPLAETZE: SPIELPLAETZE,
    ABENDBROT: ABENDBROT, ABEND_ENDE: ABEND_ENDE, FRUEHSTUECK: FRUEHSTUECK, FRUEH_ENDE: FRUEH_ENDE, GESCHICHTE_AB: GESCHICHTE_AB, GESCHICHTE_BIS: GESCHICHTE_BIS,
    GAST_TUER_AUSSEN: GAST_TUER_AUSSEN, GAST_VERANDA: GAST_VERANDA, GAST_TUER_INNEN: GAST_TUER_INNEN,
    baue: baue, sicht: sicht, schritt: schritt, aktionen: aktionen, imHaus: imHaus, rausWeg: rausWeg, reinWeg: reinWeg,
    essOrt: essOrt, essPlaetze: essPlaetze, essenszeit: essenszeit, zeigeNamen: zeigeNamen, satz: satz
  };
})();
