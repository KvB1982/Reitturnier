// ============================================================
//  VOLK  -  viele Menschen auf einmal  (seit 29.12.2026)
//
//  Ein Mensch aus js/mensch.js hat über 30.000 Dreiecke. Zehn davon gehen, sechzig nicht. Damit in den Dörfern, auf den
//  Höfen und bei den Festen trotzdem viel los ist, gibt es hier leichte Menschen: dieselben Körper, aber nur mit
//  2.200 Dreiecken (modelle/menschen/leicht.js, gebaut mit tools/figur/leicht).
//
//  Der Trick: Alle Frauen mit Dutt sind EIN Netz, das die Grafikkarte viele Male malt, jedes Mal an einer anderen Stelle, in
//  anderen Farben und in einer anderen Haltung. Die Bewegungen werden einmal ausgerechnet und in ein Bild geschrieben
//  (backe). Aus diesem Bild liest die Grafikkarte, wo jeder Arm und jedes Bein gerade ist.
//
//  So benutzt man es:
//    var T = VOLK.truppe(szene, { hoehe: function (x, z) { … } });
//    var P = T.neu({ art: 'mann', x: 3, z: 5, w: 0, clip: 'reden' });      art: frau, frau2, mann, maedchen, junge
//    P.spiel('winken', 2);                 zwei Sekunden winken, danach geht es weiter wie vorher
//    P.geh([[x, z], …], danach);           die Punkte nacheinander ablaufen
//    T.schritt(dt, kamera, spielerin);     jedes Bild
//
//  Wer wo etwas tut, steht in js/leben.js.
// ============================================================
var VOLK = (function () {
  'use strict';

  var PFAD = typeof VOLK_PFAD !== 'undefined' ? VOLK_PFAD : '';            // nur für tools/volk.html

  // ---------- Zahlen zum Einstellen ----------
  var SICHT = 120;                 // so weit sieht man die leichten Menschen (Meter)
  var BLENDE = 0.28;               // so lange dauert der Übergang von einer Bewegung zur nächsten (Sekunden)
  var PLATZ_DA = 1.25;             // so nah darf die Spielerin kommen, dann macht man ihr Platz
  var AUSWEICHEN = 0.75;           // und so weit geht man dabei höchstens zur Seite
  var KOERPER = { frau: 'frau_dutt', frau2: 'frau_lang', mann: 'mann', maedchen: 'maedchen', junge: 'junge' };
  var GERUEST = ['frau_dutt', 'mann', 'maedchen', 'junge'], GERUEST_VON = { frau: 0, frau2: 0, mann: 1, maedchen: 2, junge: 3 };
  var KIND = { maedchen: 0.8, junge: 0.8 }, KOPF = 1.12;                    // Kinder sind kleiner und haben einen etwas größeren Kopf
  var GROSS = { frau: 1.12, frau2: 1.12, mann: 1.2 };                        // wie in js/mensch.js
  var GELENKE = ['huefte', 'rumpf', 'kopf', 'armL', 'armR', 'ellL', 'ellR', 'beinL', 'beinR', 'knieL', 'knieR'];
  var ELTERN = [-1, 0, 1, 1, 1, 3, 4, 0, 0, 7, 8];

  // ---------- Bewegungen ----------
  // mocap = aufgenommene Bewegung (js/bewegungen.js), runde = ein Durchlauf sind zwei Schritte.
  // k = Haltungen, die ineinander übergehen (Namen aus FIGUR_POSEN oder eigene), dauer = Sekunden für alle zusammen, n = so viele Bilder
  function H(o, plus) { var r = {}, a; for (a in o) r[a] = o[a]; for (a in plus) r[a] = plus[a]; return r; }
  var SITZ = { beinL: [-1.5, 0, 0.08], beinR: [-1.5, 0, -0.08], knieL: [1.5, 0, 0], knieR: [1.5, 0, 0], armL: [-0.45, 0, 0.06], armR: [-0.45, 0, -0.06], ellL: [-0.45, 0, 0], ellR: [-0.45, 0, 0], hoch: 0.62 };
  var VERSCHRAENKT = { armL: [-0.62, 0, -0.3], armR: [-0.62, 0, 0.3], ellL: [-1.45, 0, -0.55], ellR: [-1.45, 0, 0.55] };
  var CLIPS = {
    gehen: { mocap: 'gehen', runde: true, n: 24 },
    laufen: { mocap: 'laufen', runde: true, n: 20 },
    tragen: { mocap: 'gehen', runde: true, n: 24, dazu: { armR: [-0.75, 0, -0.1], armL: [-0.75, 0, 0.1], ellL: [-1.0, 0, 0], ellR: [-1.0, 0, 0] } },
    korb: { mocap: 'gehen', runde: true, n: 24, dazu: { armR: [-0.12, 0, -0.16], ellR: [-1.25, 0, 0] } },
    schieben: { mocap: 'gehen', runde: true, n: 24, dazu: { armR: [-0.55, 0, -0.1], armL: [-0.55, 0, 0.1], ellL: [-0.45, 0, 0], ellR: [-0.45, 0, 0], rumpf: [0.16, 0, 0] } },
    stehen: { mocap: 'stehen', n: 40 },
    umschauen: { mocap: 'umschauen', n: 48 },
    winken: { dauer: 1.1, k: [{ armR: [0, 0, -2.6], ellR: [0, 0, -0.15] }, { armR: [0, 0, -2.45], ellR: [0, 0, -0.75] }] },
    reden: { dauer: 4.4, k: [{ armR: [-0.35, 0, -0.12], ellR: [-1.2, 0, 0], kopf: [0, 0.08, 0] }, { armR: [-0.6, 0, -0.35], ellR: [-1.35, 0, -0.3], armL: [-0.2, 0, 0.1], ellL: [-0.5, 0, 0], kopf: [-0.06, -0.1, 0.04] },
      { armR: [-0.3, 0, -0.15], ellR: [-0.9, 0, 0], armL: [-0.5, 0, 0.35], ellL: [-1.3, 0, 0.3], kopf: [0.08, 0.05, 0] }, { armR: [-0.55, 0, -0.1], ellR: [-1.5, 0, 0.1], kopf: [0.02, 0.12, -0.05] }] },
    hoeren: { dauer: 5, k: [H(VERSCHRAENKT, { kopf: [0.02, 0.06, 0.05] }), H(VERSCHRAENKT, { kopf: [0.16, 0.02, 0.02] }), H(VERSCHRAENKT, { kopf: [0, -0.06, -0.05] }), H(VERSCHRAENKT, { kopf: [0.14, 0, 0], rumpf: [0.03, 0.05, 0] })] },
    lachen: { dauer: 1.6, k: [{ rumpf: [0.16, 0, 0], armR: [-0.6, 0, 0.2], ellR: [-1.5, 0, 0], kopf: [0.1, 0, 0] }, { rumpf: [-0.06, 0, 0], armR: [-0.55, 0, 0.15], ellR: [-1.35, 0, 0], kopf: [-0.22, 0, 0] }] },
    zeigen: { dauer: 2.6, k: [{ armR: [-1.45, 0, -0.35], ellR: [-0.1, 0, 0], kopf: [-0.05, -0.2, 0] }, { armR: [-1.6, 0, -0.2], ellR: [-0.05, 0, 0], kopf: [-0.05, -0.1, 0] }] },
    sitzen: { dauer: 6, k: [SITZ, H(SITZ, { kopf: [0.05, 0.35, 0], rumpf: [-0.04, 0, 0] }), SITZ, H(SITZ, { kopf: [0, -0.3, 0], rumpf: [0.05, 0, 0] })] },
    sitzRedet: { dauer: 4, k: [H(SITZ, { armR: [-0.6, 0, -0.3], ellR: [-1.3, 0, 0], kopf: [0, 0.3, 0] }), H(SITZ, { armR: [-0.4, 0, -0.1], ellR: [-0.8, 0, 0], kopf: [0.08, 0.35, 0] }), H(SITZ, { armL: [-0.6, 0, 0.3], ellL: [-1.2, 0, 0], kopf: [-0.05, 0.25, 0] })] },
    schaufeln: { dauer: 2.6, k: [{ armR: [-0.95, 0, -0.1], armL: [-1.15, 0, 0.1], ellL: [-0.35, 0, 0], ellR: [-0.35, 0, 0], rumpf: [0.62, -0.2, 0], beinL: [-0.35, 0, 0], knieL: [0.4, 0, 0], hoch: 0.77 },
      { armR: [-1.0, 0, -0.1], armL: [-1.2, 0, 0.1], ellL: [-0.9, 0, 0], ellR: [-0.9, 0, 0], rumpf: [0.2, 0.1, 0], beinL: [-0.3, 0, 0], knieL: [0.3, 0, 0] }, { armR: [-1.2, 0, -0.2], armL: [-1.3, 0, 0.1], ellL: [-0.4, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.22, 0.6, 0], beinL: [-0.3, 0, 0], knieL: [0.3, 0, 0] }] },
    fegen: { dauer: 1.7, k: [{ armR: [-0.95, 0, -0.05], armL: [-0.8, 0, -0.1], ellL: [-0.9, 0, 0], ellR: [-0.5, 0, 0], rumpf: [0.24, -0.3, 0] }, { armR: [-0.9, 0, -0.2], armL: [-0.85, 0, 0.05], ellL: [-0.8, 0, 0], ellR: [-0.45, 0, 0], rumpf: [0.24, 0.3, 0] }] },
    streuen: { dauer: 2.2, k: [{ armL: [-0.5, 0, 0.1], ellL: [-1.3, 0, 0], armR: [-0.5, 0, 0], ellR: [-1.3, 0, 0], kopf: [0.25, 0, 0] }, { armL: [-0.5, 0, 0.1], ellL: [-1.3, 0, 0], armR: [-1.0, 0, -0.5], ellR: [-0.2, 0, 0], kopf: [0.2, -0.2, 0] }] },
    werkeln: { dauer: 1.3, k: [{ armR: [-1.15, 0, -0.05], ellR: [-0.9, 0, 0], armL: [-0.95, 0, 0.05], ellL: [-0.7, 0, 0], rumpf: [0.18, 0, 0], kopf: [0.2, 0, 0] }, { armR: [-1.2, 0, 0], ellR: [-0.4, 0, 0], armL: [-0.95, 0, 0.05], ellL: [-0.7, 0, 0], rumpf: [0.24, 0, 0], kopf: [0.2, 0, 0] }] },
    pfluecken: { dauer: 3, k: [{ armR: [-1.4, 0, -0.1], armL: [-1.2, 0, 0.1], ellR: [-0.2, 0, 0], ellL: [-0.4, 0, 0], rumpf: [0.85, 0, 0], beinL: [-0.5, 0, 0], knieL: [0.6, 0, 0], beinR: [-0.4, 0, 0], knieR: [0.5, 0, 0], hoch: 0.72 }, { armR: [-1.1, 0, 0], armL: [-1.2, 0, 0.1], ellR: [-1.0, 0, 0], ellL: [-0.4, 0, 0], rumpf: [0.7, 0, 0], beinL: [-0.45, 0, 0], knieL: [0.55, 0, 0], beinR: [-0.35, 0, 0], knieR: [0.45, 0, 0], hoch: 0.73 }] },
    essen: { dauer: 3.2, k: [{ armR: [-0.5, 0, 0], ellR: [-1.35, 0, 0] }, { armR: [-0.95, 0, 0.12], ellR: [-1.95, 0, 0], kopf: [0.05, 0, 0] }, { armR: [-0.9, 0, 0.12], ellR: [-1.9, 0, 0], kopf: [0.1, 0, 0] }, { armR: [-0.5, 0, 0], ellR: [-1.35, 0, 0], kopf: [0, 0.2, 0] }] },
    klatschen: { dauer: 0.52, takt: 1, n: 8, k: [{ armL: [-1.0, 0, 0.12], armR: [-1.0, 0, -0.12], ellL: [-0.75, 0, 0], ellR: [-0.75, 0, 0] }, { armL: [-1.0, 0, -0.33], armR: [-1.0, 0, 0.33], ellL: [-0.75, 0, 0], ellR: [-0.75, 0, 0], rumpf: [0.03, 0, 0] }] },
    wippen: { dauer: 1.04, takt: 2, k: [{ rumpf: [0, 0, 0.07], kopf: [0, 0, 0.08], armL: [-0.5, 0, 0.12], armR: [-0.4, 0, -0.12], ellL: [-1.1, 0, 0], ellR: [-1.1, 0, 0], beinL: [-0.12, 0, 0], knieL: [0.22, 0, 0] }, { rumpf: [0, 0, -0.07], kopf: [0, 0, -0.08], armL: [-0.4, 0, 0.12], armR: [-0.5, 0, -0.12], ellL: [-1.1, 0, 0], ellR: [-1.1, 0, 0], beinR: [-0.12, 0, 0], knieR: [0.22, 0, 0] }] },
    jubeln: { dauer: 0.9, huepf: 0.12, k: [{ armR: [0, 0, -2.7], armL: [0, 0, 2.7], ellL: [0, 0, 0.1], ellR: [0, 0, -0.1] }, { armR: [0, 0, -2.3], armL: [0, 0, 2.3], ellL: [0, 0, 0.6], ellR: [0, 0, -0.6], beinL: [-0.15, 0, 0], beinR: [-0.15, 0, 0], knieL: [0.3, 0, 0], knieR: [0.3, 0, 0] }] },
    tanz: { dauer: 1.04, takt: 2, huepf: 0.05, k: [{ armL: [-0.9, 0, 0.35], armR: [-0.35, 0, -0.35], ellL: [-1.2, 0, 0], ellR: [-1.2, 0, 0], beinL: [-0.35, 0, 0.06], knieL: [0.55, 0, 0], rumpf: [0.04, 0.14, 0.06] }, { armL: [-0.35, 0, 0.35], armR: [-0.9, 0, -0.35], ellL: [-1.2, 0, 0], ellR: [-1.2, 0, 0], beinR: [-0.35, 0, -0.06], knieR: [0.55, 0, 0], rumpf: [0.04, -0.14, -0.06] }] },
    tanzHoch: { dauer: 1.04, takt: 2, huepf: 0.07, k: [{ armL: [0, 0, 2.5], armR: [0, 0, -2.3], beinL: [-0.35, 0, 0.1], knieL: [0.6, 0, 0], rumpf: [0, 0, 0.1] }, { armL: [0, 0, 2.3], armR: [0, 0, -2.5], beinR: [-0.35, 0, -0.1], knieR: [0.6, 0, 0], rumpf: [0, 0, -0.1] }] },
    paar: { dauer: 1.04, takt: 2, huepf: 0.04, k: [{ armL: [-1.15, 0, 0.3], armR: [-1.15, 0, -0.3], ellL: [-0.35, 0, 0], ellR: [-0.35, 0, 0], beinL: [-0.25, 0, 0.1], knieL: [0.4, 0, 0], rumpf: [0, 0, 0.06] }, { armL: [-1.15, 0, 0.3], armR: [-1.15, 0, -0.3], ellL: [-0.35, 0, 0], ellR: [-0.35, 0, 0], beinR: [-0.25, 0, -0.1], knieR: [0.4, 0, 0], rumpf: [0, 0, -0.06] }] },
    lehnen: { dauer: 6, k: [{ armL: [-0.85, 0, 0.1], armR: [-0.85, 0, -0.1], ellL: [-1.1, 0, -0.3], ellR: [-1.1, 0, 0.3], rumpf: [0.3, 0, 0], kopf: [-0.2, 0.15, 0] }, { armL: [-0.85, 0, 0.1], armR: [-0.85, 0, -0.1], ellL: [-1.1, 0, -0.3], ellR: [-1.1, 0, 0.3], rumpf: [0.32, 0, 0], kopf: [-0.18, -0.2, 0] }] }
  };

  // ---------- Die Bewegungen einmal ausrechnen und in ein Bild schreiben ----------
  var BREIT = GELENKE.length * 3, bild = null, bildHoch = 1;
  function backe() {
    if (bild) return bild;
    var zeilen = 0, name, C, g;
    GERUEST.forEach(function (x, nr) { for (name in CLIPS) { C = CLIPS[name]; C.n = C.n || 16; (C.ab = C.ab || [])[nr] = zeilen; zeilen += C.n; } });
    bildHoch = zeilen;
    var a = new Float32Array(BREIT * zeilen * 4), q = [], m = [], ruhe, p = new THREE.Vector3(), e = new THREE.Euler(), eins = new THREE.Vector3(1, 1, 1), t = new THREE.Matrix4(), z = MOCAP.neu(), still = MOCAP.neu();
    for (var i = 0; i < 11; i++) { q.push(new THREE.Quaternion()); m.push(new THREE.Matrix4()); }
    MOCAP.lies(MOCAP.hol('stehen'), 0, still);
    for (g = 0; g < GERUEST.length; g++) {
      ruhe = GELENKE.map(function (n) { return new THREE.Vector3().fromArray(VOLK_MODELLE[GERUEST[g]].gel[n]); });
      for (name in CLIPS) {
        C = CLIPS[name];
        for (var f = 0; f < C.n; f++) {
          var u = f / C.n, hoch = 0.8, hx = 0, hz = 0, von = null, bis = null, s = 0;
          if (C.mocap) {
            var c = MOCAP.hol(C.mocap);
            if (C.runde) MOCAP.liesRunde(c, u, z); else { MOCAP.lies(c, u * c.dauer, z); C.dauer = c.dauer; }
            hoch = 0.8 * z.p[1]; hx = z.p[0] * 0.8; hz = z.p[2] * 0.8;
            for (i = 0; i < 11; i++) { q[i].copy(z.q[i]); if (C.dazu && C.dazu[GELENKE[i]]) { var d = C.dazu[GELENKE[i]]; q[i].setFromEuler(e.set(d[0], d[1], d[2])); } }
          } else {
            var K = C.k, w = u * K.length, k0 = Math.floor(w) % K.length; s = w - Math.floor(w); s = s * s * (3 - 2 * s);
            von = K[k0]; bis = K[(k0 + 1) % K.length];
            hoch = (von.hoch || 0.8) * (1 - s) + (bis.hoch || 0.8) * s;
            if (C.huepf) hoch += Math.abs(Math.sin(u * K.length * Math.PI)) * C.huepf;
            for (i = 0; i < 11; i++) {
              var A = von[GELENKE[i]], B = bis[GELENKE[i]];
              if (!A && !B) { q[i].copy(i === 0 || hoch < 0.7 ? new THREE.Quaternion() : still.q[i]); continue; }
              A = A || [0, 0, 0]; B = B || [0, 0, 0];
              q[i].setFromEuler(e.set(A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s));
            }
          }
          for (i = 0; i < 11; i++) {
            if (i === 0) p.set(hx, hoch, hz); else p.copy(ruhe[i]).sub(ruhe[ELTERN[i]]);
            m[i].compose(p, q[i], eins);
            if (i) m[i].premultiply(m[ELTERN[i]]);
          }
          for (i = 0; i < 11; i++) {
            t.copy(m[i]).multiply(new THREE.Matrix4().makeTranslation(-ruhe[i].x, -ruhe[i].y, -ruhe[i].z));
            var o = ((C.ab[g] + f) * BREIT + i * 3) * 4, l = t.elements;
            for (var r = 0; r < 3; r++) { a[o + r * 4] = l[r]; a[o + r * 4 + 1] = l[4 + r]; a[o + r * 4 + 2] = l[8 + r]; a[o + r * 4 + 3] = l[12 + r]; }
          }
        }
      }
    }
    bild = new THREE.DataTexture(a, BREIT, zeilen, THREE.RGBAFormat, THREE.FloatType);
    bild.minFilter = bild.magFilter = THREE.NearestFilter; bild.needsUpdate = true;
    return bild;
  }

  // ---------- Das Malprogramm ----------
  // Es ergänzt die Materialien von three.js: Haltung aus dem Bild lesen, Kleider einfärben.
  var KOPFTEIL = [
    'attribute vec4 iPose; attribute vec4 iFarbe; attribute vec4 iAnker;',
    'attribute vec4 gelenk; attribute vec3 anteil;',
    'uniform highp sampler2D volkBild; varying vec3 vStoff;',
    'mat4 volkM(float zeile, float g) { int y = int(zeile + 0.5), x = int(g + 0.5) * 3;',
    '  vec4 a = texelFetch(volkBild, ivec2(x, y), 0), b = texelFetch(volkBild, ivec2(x + 1, y), 0), c = texelFetch(volkBild, ivec2(x + 2, y), 0);',
    '  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }',
    'mat4 volkZ(float zeile) { mat4 m = volkM(zeile, gelenk.x) * anteil.x; if (anteil.y > 0.0) m += volkM(zeile, gelenk.y) * anteil.y; if (anteil.z > 0.0) m += volkM(zeile, gelenk.z) * anteil.z; return m; }',
    'vec3 volkFarbe(float f) { vec3 c = vec3(floor(f / 65536.0), floor(mod(f, 65536.0) / 256.0), mod(f, 256.0)) / 255.0; return pow(c, vec3(2.2)); }'
  ].join('\n');
  var RECHNE = [
    'mat4 volkX = volkZ(iPose.x); if (iPose.z > 0.001) volkX = volkX * (1.0 - iPose.z) + volkZ(iPose.y) * iPose.z;',
    'vStoff = vec3(1.0);',
    '  if (gelenk.w > 0.5) vStoff = volkFarbe(gelenk.w < 1.5 ? iFarbe.x : gelenk.w < 2.5 ? iFarbe.y : gelenk.w < 3.5 ? iFarbe.z : iFarbe.w) * (gelenk.w > 4.5 ? 0.45 : 1.0);'
  ].join('\n');
  var STELLE = [
    '#ifdef VOLK_DING',
    '  transformed = transformed * iAnker.w + iAnker.xyz;',
    '#else',
    '  if (gelenk.x > 1.5 && gelenk.x < 2.5) transformed = mix(transformed, iAnker.xyz + (transformed - iAnker.xyz) * iPose.w, anteil.x);',
    '#endif',
    'transformed = (volkX * vec4(transformed, 1.0)).xyz;'
  ].join('\n');
  function umbau(sh, tiefe) {
    sh.uniforms.volkBild = { value: backe() };
    sh.vertexShader = KOPFTEIL + '\n' + sh.vertexShader;
    if (tiefe) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', RECHNE + '\n#include <begin_vertex>\n' + STELLE);
    else {
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', RECHNE + '\n#include <beginnormal_vertex>\nobjectNormal = mat3(volkX) * objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + STELLE);
      sh.fragmentShader = 'varying vec3 vStoff;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vStoff;');
    }
  }
  function material(map, ding) {
    var m = new THREE.MeshStandardMaterial({ map: map, roughness: 0.88, metalness: 0, vertexColors: !!ding, alphaTest: map ? 0.35 : 0, side: THREE.DoubleSide });
    if (ding) m.defines.VOLK_DING = '';
    m.onBeforeCompile = function (sh) { umbau(sh); };
    m.customProgramCacheKey = function () { return 'volk' + (ding ? 'd' : ''); };
    var t = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: map, alphaTest: map ? 0.35 : 0 });
    if (ding) t.defines = { VOLK_DING: '' };
    t.onBeforeCompile = function (sh) { umbau(sh, true); };
    t.customProgramCacheKey = function () { return 'volkt' + (ding ? 'd' : ''); };
    return { m: m, t: t };
  }

  // ---------- Die Körper auspacken (einmal) ----------
  var formen = {}, mats = {}, dingMat = null, bereitZahl = 0;
  function packAus(text, Art) { var r = atob(text), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return new Art(a.buffer); }
  function form(art) {
    var n = KOERPER[art]; if (formen[n]) return formen[n];
    var D = VOLK_MODELLE[n], g = new THREE.BufferGeometry(), p = packAus(D.p, Int16Array), P = new Float32Array(p.length), i;
    for (i = 0; i < p.length; i++) P[i] = p[i] / 16000;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(packAus(D.n, Int8Array)), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(packAus(D.u, Uint16Array), 2, true));
    g.setAttribute('gelenk', new THREE.BufferAttribute(packAus(D.j, Uint8Array), 4));
    g.setAttribute('anteil', new THREE.BufferAttribute(packAus(D.w, Uint8Array), 3, true));
    g.setIndex(new THREE.BufferAttribute(packAus(D.i, Uint16Array), 1));
    var t = new THREE.Texture(), b = new Image(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    b.onload = function () { t.image = b; t.needsUpdate = true; bereitZahl++; }; b.src = D.bild;
    mats[n] = material(t);
    return (formen[n] = g);
  }

  // ---------- Dinge: Hüte, Körbe, Werkzeug ----------
  // Jedes Ding hängt an einem Gelenk (an = 'kopf', 'handR', 'handL'). Gebaut aus einfachen Formen, je Ding ein Zeichenaufruf.
  // Am Kopf ist y = 0 das Kinn und 0,2 der Scheitel, z = vorn. An der Hand zeigt −y in Richtung der Finger, z = vorn.
  var DINGE = {
    strohhut: { an: 'kopf', bau: function (K) { K.walze(0.2, 0.21, 0.014, 0xe8cf86, 0, 0.125, 0.0, 18).walze(0.082, 0.106, 0.095, 0xe8cf86, 0, 0.175, 0.0, 14).walze(0.107, 0.109, 0.022, 0xb5482f, 0, 0.142, 0.0, 14); } },
    kappe: { an: 'kopf', bau: function (K) { K.haube(0.107, 0x3f6fa8, 0, 0.11, 0.002, 1, 0.92, 1.08).kasten(0.15, 0.012, 0.09, 0x35608f, 0, 0.118, 0.145); } },
    muetze: { an: 'kopf', bau: function (K) { K.haube(0.109, 0xd0453c, 0, 0.115, 0.004, 1, 1.0, 1.02).walze(0.114, 0.117, 0.042, 0xf4f1e8, 0, 0.122, 0.004, 16).kugel(0.032, 0xf4f1e8, 0, 0.23, 0); } },
    weihnacht: { an: 'kopf', bau: function (K) { K.walze(0.02, 0.108, 0.2, 0xc9282d, 0, 0.21, -0.02, 14, -0.22).walze(0.112, 0.114, 0.042, 0xf8f6f0, 0, 0.122, 0.0, 16).kugel(0.034, 0xf8f6f0, 0, 0.31, -0.045); } },
    hexenhut: { an: 'kopf', bau: function (K) { K.walze(0.2, 0.205, 0.014, 0x3a2b4d, 0, 0.125, 0, 18).walze(0.01, 0.107, 0.29, 0x3a2b4d, 0, 0.27, -0.02, 14, -0.12).walze(0.104, 0.11, 0.03, 0xe8862a, 0, 0.145, 0, 14); } },
    kuerbis: { an: 'kopf', bau: function (K) { for (var i = 0; i < 8; i++) K.kugel(0.1, 0xe9812a, Math.sin(i * 0.785) * 0.075, 0.09, Math.cos(i * 0.785) * 0.08, 0.75, 1.3, 0.75); K.walze(0.015, 0.025, 0.07, 0x4d7a35, 0, 0.25, 0, 7); [-1, 1].forEach(function (s) { K.kugel(0.026, 0xffe27a, s * 0.05, 0.12, 0.145, 1, 1, 0.4); }); K.kasten(0.09, 0.022, 0.02, 0xffe27a, 0, 0.045, 0.15); } },
    kranz: { an: 'kopf', bau: function (K) { var F = [0xf28ab8, 0xffd93b, 0xffffff, 0xe5412d]; for (var i = 0; i < 12; i++) { var w = i * 0.5236; K.kugel(0.024, F[i % 4], Math.sin(w) * 0.092, 0.14, Math.cos(w) * 0.103, 1, 0.8, 1); } } },
    rock: { an: 'huefte', stoff: 2, sitzt: false, bau: function (K) { K.rock(0.155, 0.235, 0.43, 0.08); } },
    rockKurz: { an: 'huefte', stoff: 2, sitzt: false, bau: function (K) { K.rock(0.15, 0.24, 0.3, 0.08); } },
    korb: { an: 'handR', bau: function (K) { K.walze(0.13, 0.1, 0.13, 0xb98a50, 0, -0.17, 0.03, 12).walze(0.135, 0.135, 0.02, 0x9a6f3c, 0, -0.105, 0.03, 12).bogen(0.11, 0.011, 0x9a6f3c, 0, -0.1, 0.03); [[0.04, 0xd8332c], [-0.05, 0xf0a030], [0, 0x6fa53c]].forEach(function (a, i) { K.kugel(0.045, a[1], a[0], -0.1, 0.03 + (i - 1) * 0.04); }); } },
    kiste: { an: 'handR', bau: function (K) { K.kasten(0.44, 0.03, 0.3, 0xb98a50, 0.15, -0.04, 0.14).kasten(0.44, 0.16, 0.02, 0xc99a62, 0.15, 0.03, 0.29).kasten(0.44, 0.16, 0.02, 0xc99a62, 0.15, 0.03, -0.01).kasten(0.02, 0.16, 0.3, 0xb98a50, -0.07, 0.03, 0.14).kasten(0.02, 0.16, 0.3, 0xb98a50, 0.37, 0.03, 0.14); for (var i = 0; i < 6; i++) K.kugel(0.06, i % 2 ? 0xd8332c : 0x8fbf4a, 0.01 + (i % 3) * 0.14, 0.08, 0.07 + (i > 2 ? 0.14 : 0)); } },
    eimer: { an: 'handR', bau: function (K) { K.walze(0.12, 0.09, 0.2, 0x8fa3ad, 0, -0.24, 0, 14).walze(0.105, 0.105, 0.01, 0xd9b96a, 0, -0.15, 0, 12).bogen(0.115, 0.007, 0x6d7c84, 0, -0.14, 0); } },
    gabel: { an: 'handR', bau: function (K) { K.stab([0, 0.55, -0.25], [0, -0.62, 0.3], 0.014, 0xa9774a); [-0.07, -0.023, 0.023, 0.07].forEach(function (x) { K.stab([x, -0.64, 0.31], [x, -0.92, 0.4], 0.007, 0x5b6066); }); K.stab([-0.075, -0.63, 0.305], [0.075, -0.63, 0.305], 0.009, 0x5b6066); } },
    besen: { an: 'handR', bau: function (K) { K.stab([0, 0.55, -0.2], [0, -0.66, 0.22], 0.013, 0xa9774a); K.walze(0.03, 0.12, 0.26, 0xc9a24d, 0, -0.76, 0.26, 9, 0.35); } },
    brezel: { an: 'handR', bau: function (K) { K.ring(0.045, 0.014, 0xb4702c, -0.035, -0.05, 0.05).ring(0.045, 0.014, 0xb4702c, 0.035, -0.05, 0.05); } },
    becher: { an: 'handR', bau: function (K) { K.walze(0.036, 0.03, 0.09, 0xf4f1e8, 0, -0.04, 0.05, 10, 1.4).walze(0.037, 0.037, 0.02, 0xc0453a, 0, -0.04, 0.05, 10, 1.4); } },
    ballon: { an: 'handL', bau: function (K) { K.kugel(0.17, 0xe5412d, 0, 1.0, 0, 1, 1.2, 1).stab([0, -0.02, 0], [0, 0.82, 0], 0.004, 0xffffff); } },
    ballon2: { an: 'handL', bau: function (K) { K.kugel(0.17, 0xffcf33, 0, 1.0, 0, 1, 1.2, 1).stab([0, -0.02, 0], [0, 0.82, 0], 0.004, 0xffffff); } },
    laterne: { an: 'handR', bau: function (K) { K.kasten(0.11, 0.15, 0.11, 0xffd987, 0, -0.17, 0).kasten(0.13, 0.02, 0.13, 0x4a3524, 0, -0.085, 0).kasten(0.13, 0.02, 0.13, 0x4a3524, 0, -0.25, 0).stab([0, -0.08, 0], [0, 0, 0], 0.006, 0x4a3524); } },
    schuerze: { an: 'rumpf', bau: function (K) { K.platte(0xf4f1e8); } }
  };
  // Kleiner Baukasten für die Dinge
  function Bau() { this.l = []; }
  Bau.prototype = {
    dazu: function (g, farbe, x, y, z, rx) {
      if (g.index) g = g.toNonIndexed();
      if (rx) g.rotateX(rx);
      g.translate(x || 0, y || 0, z || 0);
      this.l.push([g, new THREE.Color(farbe)]); return this;
    },
    walze: function (r1, r2, h, farbe, x, y, z, n, rx) { return this.dazu(new THREE.CylinderGeometry(r1, r2, h, n || 10), farbe, x, y, z, rx); },
    kugel: function (r, farbe, x, y, z, a, b, c) { var g = new THREE.SphereGeometry(r, 10, 7); if (a) g.scale(a, b, c); return this.dazu(g, farbe, x, y, z); },
    haube: function (r, farbe, x, y, z, a, b, c) { var g = new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(a, b, c); return this.dazu(g, farbe, x, y, z); },
    // Rock: oben eng, unten weit, mit Falten. Er schwingt mit den Beinen mit (siehe fertig).
    rock: function (r1, r2, lang, hoch) {
      var g = new THREE.CylinderGeometry(r1, r2, lang, 24, 3, true), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) { var u = 0.5 - p.getY(i) / lang, f = 1 + (i % 2 ? 0.05 : -0.05) * u; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f * 0.86); }
      g.computeVertexNormals(); this.schwingt = true; return this.dazu(g, 0xffffff, 0, hoch - lang / 2, 0);
    },
    kasten: function (b, h, t, farbe, x, y, z) { return this.dazu(new THREE.BoxGeometry(b, h, t), farbe, x, y, z); },
    ring: function (r, d, farbe, x, y, z) { return this.dazu(new THREE.TorusGeometry(r, d, 5, 12), farbe, x, y, z); },
    bogen: function (r, d, farbe, x, y, z) { return this.dazu(new THREE.TorusGeometry(r, d, 5, 10, Math.PI), farbe, x, y, z); },
    stab: function (a, b, r, farbe) { return this.dazu(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3().fromArray(a), new THREE.Vector3().fromArray(b)), 1, r, 6), farbe); },
    // Schürze: ein gewölbtes Tuch vor dem Bauch (gemessen vom Gelenk am unteren Rücken)
    platte: function (farbe) { var g = new THREE.CylinderGeometry(0.155, 0.2, 0.5, 10, 1, true, -0.95, 1.9); g.scale(1, 1, 0.86); return this.dazu(g, farbe, 0, -0.06, 0.005); },
    fertig: function (gelenkNr, stoff) {
      var n = 0, o = 0; this.l.forEach(function (e) { n += e[0].attributes.position.count; });
      var p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), j = new Uint8Array(n * 4), w = new Uint8Array(n * 3);
      this.l.forEach(function (e) { var a = e[0].attributes, k = a.position.count; p.set(a.position.array, o * 3); nn.set(a.normal.array, o * 3); for (var i = 0; i < k; i++) e[1].toArray(c, (o + i) * 3); o += k; e[0].dispose(); });
      for (var i = 0; i < n; i++) {
        j[i * 4] = gelenkNr; j[i * 4 + 3] = stoff || 0; w[i * 3] = 255;
        if (this.schwingt) { var tief = Math.min(1, Math.max(0, (0.08 - p[i * 3 + 1]) / 0.35)), re = Math.min(1, Math.max(0, 0.5 - p[i * 3] * 4)), an = tief * 0.62; w[i * 3] = Math.round(255 * (1 - an)); w[i * 3 + 1] = Math.round(255 * an * (1 - re)); w[i * 3 + 2] = Math.round(255 * an * re); j[i * 4 + 1] = 7; j[i * 4 + 2] = 8; }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.setAttribute('gelenk', new THREE.BufferAttribute(j, 4)); g.setAttribute('anteil', new THREE.BufferAttribute(w, 3, true));
      return g;
    }
  };
  var DING_GELENK = { huefte: 0, kopf: 2, handL: 5, handR: 6, rumpf: 1 };
  function dingForm(name) {
    var n = 'ding_' + name; if (formen[n]) return formen[n];
    var D = DINGE[name], K = new Bau(); D.bau(K); if (!dingMat) dingMat = material(null, true);
    return (formen[n] = K.fertig(DING_GELENK[D.an], D.stoff));
  }

  var fleckF = null, fleckMat = null;
  function fleckForm() {
    if (fleckF) return fleckF;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    v.addColorStop(0, 'rgba(20,22,30,0.5)'); v.addColorStop(0.5, 'rgba(20,22,30,0.26)'); v.addColorStop(1, 'rgba(20,22,30,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    fleckMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    fleckF = new THREE.PlaneGeometry(0.95, 0.95); fleckF.rotateX(-Math.PI / 2); return fleckF;
  }

  // ---------- Farben ----------
  function rgb(f) { return typeof f === 'number' ? f : parseInt(String(f).replace('#', ''), 16); }
  var JACKEN = ['#b5483f', '#3f6fa8', '#5d8a4a', '#d9a23c', '#7a5a9a', '#c9727f', '#4a8f92', '#e6ddc8', '#8a5a3a', '#54627a', '#d8785a', '#9ab06a', '#f0efe8', '#6d88b8'];
  var HOSEN = ['#4a5468', '#6b5238', '#3a4252', '#7a6f5c', '#8a7a5e', '#5a3f2c', '#59687e', '#40484a'];
  var HAARE = ['#3a2517', '#6b4526', '#8a5a30', '#c99a55', '#e0bd78', '#2a1f1a', '#7a3d20', '#9b9791'];
  function aus(l, z) { return l[Math.floor((z || Math.random)() * l.length)]; }

  // ---------- Eine Truppe: alle Leute an einem Ort ----------
  var P4 = new THREE.Matrix4(), PQ = new THREE.Quaternion(), PV = new THREE.Vector3(), PS = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0), sichtM = new THREE.Matrix4(), sichtF = new THREE.Frustum(), kugel = new THREE.Sphere(), umk = new THREE.Matrix4();
  function winkel(w) { return Math.atan2(Math.sin(w), Math.cos(w)); }
  // Die Körper kommen erst, wenn sie gebraucht werden
  var bestellt = false;
  function hole() { if (bestellt) return; bestellt = true; var s = document.createElement('script'); s.src = PFAD + 'modelle/menschen/leicht.js'; document.head.appendChild(s); }
  function da() { return typeof VOLK_MODELLE !== 'undefined'; }
  function truppe(eltern, opt) {
    opt = opt || {}; hole();
    var leute = [], netze = {}, gruppe = new THREE.Group(), T;
    gruppe.name = 'volk'; gruppe.userData.immerDa = true; eltern.add(gruppe);
    var fleck = null;
    function netz(schluessel, geo, mat, ding) {
      var N = netze[schluessel]; if (N) return N;
      N = netze[schluessel] = { platz: 0, geo: geo, mat: mat, ding: ding, zahl: 0, m: null };
      return N;
    }
    function groesser(N, n) {
      if (N.platz >= n) return;
      var alt = N.m, k = Math.max(4, Math.ceil(n * 1.4)), g = new THREE.BufferGeometry();
      for (var a in N.geo.attributes) g.setAttribute(a, N.geo.attributes[a]);
      g.setIndex(N.geo.index);
      ['iPose', 'iFarbe', 'iAnker'].forEach(function (x) { var A = new THREE.InstancedBufferAttribute(new Float32Array(k * 4), 4); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute(x, A); });
      N.m = new THREE.InstancedMesh(g, N.mat.m, k); N.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      N.m.customDepthMaterial = N.mat.t; N.m.frustumCulled = false; N.m.castShadow = T.schatten; N.m.receiveShadow = false; N.platz = k;
      if (alt) { gruppe.remove(alt); wegNetz(alt); }
      gruppe.add(N.m);
    }
    // Die Form gehört allen Truppen gemeinsam. Weggeworfen werden nur die Listen dieser Truppe.
    function wegNetz(m) { ['iPose', 'iFarbe', 'iAnker'].forEach(function (x) { m.geometry.deleteAttribute(x); }); m.geometry.dispose(); m.dispose(); }

    function Person(o) {
      this.art = o.art || 'frau'; this.x = o.x || 0; this.z = o.z || 0; this.w = o.w || 0; this.y = null;
      this.sx = this.x; this.sz = this.z; this.ax = 0; this.az = 0;                       // s = wo man eigentlich steht, a = so weit ist man ausgewichen
      this.gr = (GROSS[this.art] || 1) * (KIND[this.art] || 1) * (o.groesse || 0.96 + Math.random() * 0.08);
      this.kopf = KIND[this.art] ? KOPF : 1;
      this.farben = new THREE.Vector4(rgb(o.jacke || aus(JACKEN)), rgb(o.hose || aus(HOSEN)), rgb(o.schuhe || aus(['#5a3a24', '#3a2a20', '#7a5230', '#2c2c30'])), rgb(o.haare || aus(this.art === 'frau' || this.art === 'mann' ? HAARE : HAARE.slice(0, 7))));
      this.dinge = o.dinge || []; this.clip = null; this.alt = 0; this.misch = 0; this.u = Math.random();
      this.grund = o.clip || 'stehen'; this.kurz = 0; this.pfad = null; this.tempo = o.tempo || (KIND[this.art] ? 1.15 : 1.05 + Math.random() * 0.35); this.da = true; this.ziel = null;
      this.setze(this.grund);
    }
    Person.prototype = {
      setze: function (name) {
        if (this.clip === name) return; if (!CLIPS[name]) name = 'stehen';
        if (this.clip) { this.alt = this.zeile || 0; this.misch = 1; }
        this.clip = name; if (!CLIPS[name].takt) this.u = CLIPS[name].runde ? this.u : 0;
      },
      // sek = so lange, dann wieder wie vorher; ohne sek = von jetzt an immer
      spiel: function (name, sek) { if (sek) this.kurz = sek; else { this.grund = name; this.kurz = 0; } if (!this.pfad || sek) this.setze(name); return this; },
      geh: function (pfad, danach, gang) { this.pfad = pfad.slice(); this.danach = danach || null; this.gang = gang || 'gehen'; this.setze(this.gang); return this; },
      halt: function () { this.pfad = null; this.setze(this.grund); },
      schau: function (x, z) { this.ziel = Math.atan2(x - this.x, z - this.z); return this; },
      setzeHin: function (x, z, w) { this.sx = x; this.sz = z; this.ax = this.az = 0; this.x = x; this.z = z; if (w !== undefined) { this.w = w; this.ziel = null; } this.y = null; return this; }
    };

    function bewege(P, dt, ich) {
      var C, mal = 1;
      if (P.misch > 0) P.misch = Math.max(0, P.misch - dt / BLENDE);
      if (P.kurz > 0) { P.kurz -= dt; if (P.kurz <= 0) P.setze(P.pfad ? P.gang : P.grund); }
      // Platz machen: für die Spielerin, und untereinander, wenn zwei sich begegnen
      var px = 0, pz = 0, dx, dz, d, weit = AUSWEICHEN;
      if (ich && !P.fest) {
        dx = P.x - ich.x; dz = P.z - ich.z; d = Math.hypot(dx, dz); var nah = PLATZ_DA * (ich.breit || 1);
        if (d < nah && d > 0.01) { var st = (nah - d) * 3.2; px += dx / d * st; pz += dz / d * st; weit = AUSWEICHEN * (ich.breit || 1); if (P.pfad && d < nah * 0.8) mal = 0.35; }
      }
      if (!P.fest) for (var i = 0; i < leute.length; i++) {
        var O = leute[i]; if (O === P || !O.da || (!P.pfad && O.pfad)) continue;
        dx = P.x - O.x; if (dx > 0.7 || dx < -0.7) continue; dz = P.z - O.z; d = dx * dx + dz * dz;
        if (d < 0.49 && d > 0.0001) { d = Math.sqrt(d); var s2 = (0.7 - d) * (P.pfad ? 2.2 : 0.8); px += dx / d * s2; pz += dz / d * s2; if (P.pfad) { px += Math.cos(P.w) * -s2 * 0.6; pz += Math.sin(P.w) * s2 * 0.6; } }
      }
      P.ax += (px - P.ax * 1.4) * Math.min(1, dt * 2.2); P.az += (pz - P.az * 1.4) * Math.min(1, dt * 2.2);
      d = Math.hypot(P.ax, P.az); if (d > weit) { P.ax *= weit / d; P.az *= weit / d; }
      if (P.pfad && P.kurz <= 0) {
        var Z = P.pfad[0], v = (P.gang === 'laufen' ? P.tempo * 2.6 : P.tempo) * mal; dx = Z[0] - P.sx; dz = Z[1] - P.sz; d = Math.hypot(dx, dz);
        var schritt = v * dt;
        while (d <= schritt && P.pfad) { P.sx = Z[0]; P.sz = Z[1]; schritt -= d; P.pfad.shift(); if (!P.pfad.length) { P.pfad = null; P.setze(P.grund); var f = P.danach; P.danach = null; if (f) f(P); break; } Z = P.pfad[0]; dx = Z[0] - P.sx; dz = Z[1] - P.sz; d = Math.hypot(dx, dz); }
        if (P.pfad && d > 0.001) { P.sx += dx / d * schritt; P.sz += dz / d * schritt; P.w += winkel(Math.atan2(dx, dz) - P.w) * Math.min(1, dt * 7); }
        P.u += v * dt / P.gr / (P.gang === 'laufen' ? 2.15 : 1.28);                          // so passt der Schritt zum Weg
      } else {
        C = CLIPS[P.clip];
        if (C.takt && T.takt) P.u = T.takt() / C.takt + (P.versatz || 0); else P.u += dt / (C.dauer || 1.1);
        if (P.ziel !== null && !P.fest) P.w += winkel(P.ziel - P.w) * Math.min(1, dt * 4);
      }
      P.x = P.sx + P.ax; P.z = P.sz + P.az;
    }

    T = {
      leute: leute, gruppe: gruppe, schatten: opt.schatten !== false, takt: opt.takt || null, sicht: opt.sicht || SICHT, gemalt: 0,
      neu: function (o) { var P = new Person(o); leute.push(P); return P; },
      raus: function (P) { var i = leute.indexOf(P); if (i >= 0) leute.splice(i, 1); },
      leeren: function () { leute.length = 0; },
      // ich = { x, z, breit } die Spielerin (breit > 1 zu Pferd und mit dem Auto), kamera = nur wer im Bild ist, wird gemalt
      schritt: function (dt, kamera, ich) {
        if (!da()) return;
        var i, P, n; for (n in netze) netze[n].liste = null;
        gruppe.updateWorldMatrix(true, false);
        var e = gruppe.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14], k = kamera.position, zahl = 0;
        kamera.updateMatrixWorld(); sichtF.setFromProjectionMatrix(sichtM.multiplyMatrices(kamera.projectionMatrix, umk.copy(kamera.matrixWorld).invert()));
        for (i = 0; i < leute.length; i++) {
          P = leute[i]; if (!P.da) continue;
          var weit = Math.hypot(P.x + ox - k.x, P.z + oz - k.z);
          if (weit > T.sicht + 40) { if (P.tun) P.tun(P, dt, weit); continue; }
          if (P.tun) P.tun(P, dt, weit);
          bewege(P, dt, ich);
          if (weit > T.sicht) continue;
          var y = (P.yFest !== undefined ? P.yFest : opt.hoehe ? opt.hoehe(P.x, P.z) : 0); P.y = P.y === null ? y : P.y + (y - P.y) * Math.min(1, dt * 12);
          kugel.center.set(P.x + ox, P.y + oy + 0.9, P.z + oz); kugel.radius = 1.3 + (T.schatten ? 1.5 : 0);
          var G = GERUEST_VON[P.art], C = CLIPS[P.clip], u = P.u - Math.floor(P.u); P.zeile = C.ab ? C.ab[G] + Math.min(C.n - 1, Math.floor(u * C.n)) : 0;
          if (!sichtF.intersectsSphere(kugel)) continue;
          zahl++;
          eintragen(P, netz(KOERPER[P.art], form(P.art), mats[KOERPER[P.art]]));
          for (n = 0; n < P.dinge.length; n++) if (DINGE[P.dinge[n]].sitzt !== false || P.clip.slice(0, 4) !== 'sitz') eintragen(P, netz('ding_' + P.dinge[n], dingForm(P.dinge[n]), dingMat, DINGE[P.dinge[n]].an));
        }
        T.gemalt = zahl;
        backe();
        for (n in netze) schreibe(netze[n]);
        flecken();
      },
      weg: function () { for (var n in netze) if (netze[n].m) { gruppe.remove(netze[n].m); wegNetz(netze[n].m); } if (fleck) fleck.dispose(); netze = {}; leute.length = 0; eltern.remove(gruppe); }
    };
    // Bei Festen wirft niemand echte Schatten (das wäre die doppelte Arbeit), dafür liegt unter jedem ein weicher dunkler Fleck
    function flecken() {
      if (T.schatten) { if (fleck) fleck.visible = false; return; }
      var L = [], n, i; for (n in netze) if (!netze[n].ding && netze[n].liste) L = L.concat(netze[n].liste);
      if (!fleck || fleck.userData.platz < L.length) {
        if (fleck) { gruppe.remove(fleck); fleck.dispose(); }
        fleck = new THREE.InstancedMesh(fleckForm(), fleckMat, Math.ceil(L.length * 1.4) + 8); fleck.userData.platz = Math.ceil(L.length * 1.4) + 8; fleck.frustumCulled = false; fleck.renderOrder = 1; gruppe.add(fleck);
      }
      for (i = 0; i < L.length; i++) { PV.set(L[i].x, L[i].y + 0.03, L[i].z); PQ.identity(); PS.setScalar(L[i].gr); fleck.setMatrixAt(i, P4.compose(PV, PQ, PS)); }
      fleck.count = L.length; fleck.visible = L.length > 0; fleck.instanceMatrix.needsUpdate = true;
    }
    function eintragen(P, N) { (N.liste = N.liste || []).push(P); }
    function schreibe(N) {
      var L = N.liste; if (!L) { if (N.m) { N.m.count = 0; N.m.visible = false; } return; }
      groesser(N, L.length);
      var A = N.m.geometry.attributes, a = A.iPose.array, f = A.iFarbe.array, k = A.iAnker.array, M = N.m;
      for (var i = 0; i < L.length; i++) {
        var P = L[i], C = CLIPS[P.clip], G = GERUEST_VON[P.art], u = (P.u - Math.floor(P.u)) * C.n, z0 = Math.floor(u) % C.n, o = i * 4, g = VOLK_MODELLE[GERUEST[G]].gel;
        P.zeile = C.ab[G] + z0;
        a[o] = P.zeile;
        if (P.misch > 0) { a[o + 1] = P.alt; a[o + 2] = P.misch; } else { a[o + 1] = C.ab[G] + (z0 + 1) % C.n; a[o + 2] = u - Math.floor(u); }
        a[o + 3] = P.kopf;
        f[o] = P.farben.x; f[o + 1] = P.farben.y; f[o + 2] = P.farben.z; f[o + 3] = P.farben.w;
        var q = g[N.ding || 'kopf']; k[o] = q[0]; k[o + 1] = q[1]; k[o + 2] = q[2]; k[o + 3] = N.ding === 'kopf' ? P.kopf : 1;
        PV.set(P.x, P.y, P.z); PQ.setFromAxisAngle(OBEN, P.w); PS.setScalar(P.gr); M.setMatrixAt(i, P4.compose(PV, PQ, PS));
      }
      M.count = L.length; M.visible = true; M.castShadow = T.schatten;
      A.iPose.needsUpdate = A.iFarbe.needsUpdate = A.iAnker.needsUpdate = M.instanceMatrix.needsUpdate = true;
    }
    return T;
  }

  // Farben einer Person, wie das Malprogramm sie braucht
  function farben(o) { return new THREE.Vector4(rgb(o.jacke || aus(JACKEN)), rgb(o.hose || aus(HOSEN)), rgb(o.schuhe || '#5a3a24'), rgb(o.haare || aus(HAARE))); }
  return { truppe: truppe, farben: farben, CLIPS: CLIPS, DINGE: DINGE, JACKEN: JACKEN, HOSEN: HOSEN, HAARE: HAARE, aus: aus, bereit: function () { return bereitZahl; } };
})();
