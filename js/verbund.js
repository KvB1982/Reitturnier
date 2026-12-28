// ============================================================
//  VERBUND  -  Hof und Land sind EIN Bild
//  Der Pferdehof (js/hof.js) und das Land draußen (js/ausritt.js) sind zwei Welten mit eigener Szene.
//  Damit man am Hofrand keinen Bruch sieht, hängt die Welt, in der man gerade ist (der Wirt), die Szene
//  der anderen (der Gast) an der richtigen Stelle in ihre eigene Szene ein. So sieht man vom Hof aus
//  das echte Land mit allen Bäumen, Wegen und Orten, und von draußen den echten Hof mit Stall, Plätzen,
//  Pferden und Kindern. Beim Schritt über den Hofrand tauschen die beiden nur die Rollen:
//  Das Bild bleibt dasselbe, auch Licht, Dunst, Regen und Kamera werden übergeben.
//  (Kristian, 05.12.2026: „nahtlos eingebunden, wie die Polizeiwache bei Police Quest“)
// ============================================================
var VERBUND = (function () {
  'use strict';
  var wirt = null;
  var HOCH = 0.5;          // der Boden des Hofs liegt im Land auf dieser Höhe (Hof-y = Land-y - 0,5)
  var SPALT = 0.02;        // der Hof liegt 2 cm höher als das Land: so flimmert nichts, wo sich die Böden am Rand überlappen

  function hof() { return typeof WELTEN !== 'undefined' ? WELTEN.hof : null; }
  function land() { return typeof WELTEN !== 'undefined' ? WELTEN.ausritt : null; }

  // W ist jetzt die Welt, in der man ist. Gibt true zurück, wenn die andere Welt als Gast eingehängt ist.
  function pruefe(W) {
    var H = hof(), A = land();
    if (!H || !A) return false;
    var G = W === H ? A : H, ws = W.gebauteSzene(), gs = G.gebauteSzene();
    if (!ws || !gs) return false;
    if (wirt === W && gs.parent === ws) return true;
    if (ws.parent) ws.parent.remove(ws);
    ws.position.set(0, 0, 0); ws.updateMatrix();
    if (gs.parent) gs.parent.remove(gs);
    if (W === H) gs.position.set(0, -HOCH - SPALT, LAND.DZ); else gs.position.set(0, HOCH + SPALT, -LAND.DZ);
    gs.updateMatrix();
    ws.add(gs);
    W.alsGast(false); G.alsGast(true);
    if (wirt === G) uebergib(gs, ws);
    wirt = W;
    return true;
  }
  // Licht, Dunst, Himmel und Regen so weitergeben, wie sie gerade sind: dann springt beim Rollentausch nichts
  function uebergib(von, nach) {
    var a = von.userData.licht, b = nach.userData.licht;
    if (!a || !b || !a.wetterBereit) return;
    nach.background.copy(von.background);
    nach.fog.color.copy(von.fog.color); nach.fog.near = von.fog.near; nach.fog.far = von.fog.far;
    b.sonne.color.copy(a.sonne.color); b.sonne.intensity = a.sonne.intensity;
    b.hemi.color.copy(a.hemi.color); b.hemi.intensity = a.hemi.intensity;
    b.ri.copy(a.ri);
    if (a.regen && b.regen) b.regen.staerke = a.regen.staerke;
    b.wetterBereit = true;
    nach.userData.tief = 0;
  }
  // Ort und Blick der Kamera des Gasts in den Maßen des Wirts (für die Übergabe der Kamera)
  // nach: 'hof' oder 'land'. p ist ein THREE.Vector3 und wird verändert.
  function ort(p, nach) {
    if (nach === 'hof') { p.y -= HOCH + SPALT; p.z += LAND.DZ; } else { p.y += HOCH + SPALT; p.z -= LAND.DZ; }
    return p;
  }
  // Wie nah am Hof ist man? 1 = auf dem Hof oder am Rand, 0 = weit draußen (ab 90 m). x, z in Land-Metern.
  // Danach richten sich draußen Kamera und Dunst: Am Hofrand sind sie genau wie auf dem Hof.
  function hofNah(x, z) {
    var d = LAND.rechteckAbstand(LAND.HOFSPERRE, x, z);
    var t = Math.max(0, Math.min(1, (d - 12) / 78));
    return 1 - t * t * (3 - 2 * t);
  }
  // Die Autofahrt (js/fahrt.js) ist eine dritte Welt mit eigenem Land. Auch sie zeigt den echten Hof:
  // Sie leiht sich seine Szene aus, solange man fährt, und gibt sie danach zurück. x, y, z = wo der Hof dort steht.
  var geliehen = false;
  function leihe(nach, x, y, z) {
    var H = hof(), A = land(), hs, as;
    if (!H) return false;
    H.vorbauen();
    hs = H.gebauteSzene(); as = A && A.gebauteSzene();
    if (!hs) return false;
    if (as && as.parent === hs) { hs.remove(as); as.position.set(0, 0, 0); as.updateMatrix(); A.alsGast(false); }
    if (hs.parent) hs.parent.remove(hs);
    hs.position.set(x, y, z); hs.updateMatrix(); nach.add(hs);
    H.alsGast(true);
    wirt = null; geliehen = true;                // danach sucht pruefe() neu aus, wer der Wirt ist
    return true;
  }
  function gibZurueck() {
    if (!geliehen) return;
    var hs = hof().gebauteSzene();
    if (hs.parent) hs.parent.remove(hs);
    hs.position.set(0, 0, 0); hs.updateMatrix();
    hof().alsGast(false);
    geliehen = false;
  }
  return { pruefe: pruefe, leihe: leihe, gibZurueck: gibZurueck, ort: ort, hofNah: hofNah, wirt: function () { return wirt; }, HOCH: HOCH, SPALT: SPALT };
})();
