# Macht aus den MakeHuman-Kindern (maedchen, junge) richtige Kinder: zierlicher Koerper, groesserer Kopf, Kindergesicht.
# Laeuft in Blender ohne Fenster:
#   blender -b --factory-startup --python tools/figur/kind.py -- <maedchen.glb> <aus.glb> maedchen
#   blender -b --factory-startup --python tools/figur/kind.py -- <maedchen.glb> <aus.glb> junge <junge.glb>
#       (der Junge bekommt Kopf und Haut aus junge.glb, Koerper und Pulli sind dieselben wie beim Maedchen, der Pulli mit Streifen)
# ein.glb = der Koerper, wie ihn mensch.py gebaut hat. Knochen-Namen und Teile (haut, augen, oberteil ...) bleiben gleich,
# deshalb passen alle Posen, das Reiten, Helm und Frisuren im Spiel weiter.
import bpy, sys, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
ein, aus, wer, *mehr = sys.argv[sys.argv.index('--') + 1:]

# ---------- Zahlen zum Nachstellen ----------
# Wo sitzt was im Gesicht (Meter, x = links, y = hinten, z = oben)? Gemessen am Modell aus MakeHuman.
ORT = {
    'maedchen': dict(auge=(.0262, -.0966, 1.2182), nase=(0, -.1321, 1.1927), nasen_fuss=1.1807, mund=(.0185, -.1165, 1.1690), kinn=1.1320, stirn=(0, -.1150, 1.2650), wange=(.040, -.092, 1.1820)),
    'junge': dict(auge=(.0278, -.1265, 1.3070), nase=(0, -.1601, 1.2740), nasen_fuss=1.2592, mund=(.0190, -.1440, 1.2500), kinn=1.2160, stirn=(0, -.1435, 1.3560), wange=(.043, -.120, 1.2640)),
}[wer]
# Knochen dicker/duenner: (quer, tief, lang)
SCHLANK = {
    'maedchen': dict(Hips=(.86, .84, 1), Spine=(.86, .86, 1), Spine1=(.86, .86, 1), Spine2=(.84, .86, .98), Shoulder=(.92, .92, .84), Neck=(.86, .86, .92), Head=(1.17, 1.17, 1.17),
                     Arm=(.80, .80, .98), ForeArm=(.80, .80, .97), Hand=(.90, .90, .90), UpLeg=(.80, .80, 1), Leg=(.84, .84, 1), Foot=(.88, .88, .86)),
}
SCHLANK['junge'] = dict(SCHLANK['maedchen'], Neck=(.92, .92, .90), Shoulder=(.95, .95, .88))
SCHLANK = SCHLANK[wer]

# Verschiedene Gesichter zum Aussuchen: fuenftes Wort beim Aufruf (gesicht=kulleraugen). Alles, was fehlt, kommt aus 'stupsnase'.
GESICHTER = {
    # auge = um so viel werden die Augen groesser (Augapfel, Lid quer, Lid hoch), nase = (wie weit vor, wie breit), ruecken = Nasenruecken,
    # mund = (halbe Breite, Laecheln, Lippe), kiefer/kinn = wie viel schmaler nach unten, backen = runde Baeckchen, rot = rosige Wangen, punkte = Sommersprossen (Zahl, Kraft)
    'stupsnase': dict(auge=(.32, .27, .70), nase=(.0112, .0082), ruecken=.0024, mund=(.0113, .0021, 1.0), kiefer=.13, kinn=.07, backen=1.0, rot=1.0, punkte=(22, 1.0), kurz=0),
    'kulleraugen': dict(auge=(.47, .42, .98), nase=(.0078, .0070), ruecken=.0008, mund=(.0088, .0018, .9), kiefer=.09, kinn=.09, backen=1.6, rot=1.35, punkte=(0, 0), kurz=.05),
    'natuerlich': dict(auge=(.09, .07, .27), nase=(.0132, .0086), ruecken=.0050, mund=(.0150, .0014, 1.25), kiefer=.13, kinn=.07, backen=.5, rot=.55, punkte=(0, 0), kurz=-.06),
    'frechdachs': dict(auge=(.27, .24, .58), nase=(.0104, .0098), ruecken=.0014, mund=(.0172, .0062, 1.05), kiefer=.03, kinn=.0, backen=1.9, rot=1.0, punkte=(46, 1.9), kurz=0),
    'zart': dict(auge=(.30, .25, .62), nase=(.0100, .0068), ruecken=.0034, mund=(.0098, .0024, 1.5), kiefer=.30, kinn=.19, backen=.4, rot=.8, punkte=(0, 0), kurz=-.02),
}
wahl = [m[8:] for m in mehr if m.startswith('gesicht=')]; mehr = [m for m in mehr if not m.startswith('gesicht=')]
G = GESICHTER[wahl[0] if wahl else 'stupsnase']; AB, AH = .0138 * (1 + G['auge'][1]) / 1.27, .0092 * (1 + G['auge'][2]) / 1.70      # halbe Breite und Hoehe der Augenoeffnung

KOPF_ALT = {'maedchen': np.array([-.0005, -.0121, 1.1473]), 'junge': np.array([-.0001, -.0268, 1.2275])}
bpy.ops.wm.read_factory_settings(use_empty=True)
spende = {}
if wer == 'junge':
    bpy.ops.import_scene.gltf(filepath=mehr[0]); schub = KOPF_ALT['maedchen'] - KOPF_ALT['junge']
    for k in ('auge', 'nase', 'mund', 'stirn', 'wange'): ORT[k] = tuple(np.array(ORT[k]) + schub)
    ORT['nasen_fuss'] += schub[2]; ORT['kinn'] += schub[2]
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.data.materials:
            n = o.data.materials[0].name.split('_')[0]; bild = [k.image for k in o.data.materials[0].node_tree.nodes if k.type == 'TEX_IMAGE'][0]
            spende[n] = (np.array([o.matrix_world @ v.co for v in o.data.vertices]) + schub, bild)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
KOPF_ALT = KOPF_ALT['maedchen']
bpy.ops.import_scene.gltf(filepath=ein)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and not o.data.materials: bpy.data.objects.remove(o)      # die Kugel, die Blender als Knochen-Zeichen mitbringt
rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
T = {o.data.materials[0].name.split('_')[0]: o for o in bpy.data.objects if o.type == 'MESH'}
def lies(o): return np.array([o.matrix_world @ v.co for v in o.data.vertices])
def schreib(o, P):
    inv = np.array(o.matrix_world.inverted()); Q = (np.c_[P, np.ones(len(P))] @ inv.T)[:, :3]
    o.data.vertices.foreach_set('co', Q.astype(np.float32).ravel()); o.data.update()
def gewicht(o, *namen):
    ids = {g.index for g in o.vertex_groups if any(g.name.split(':')[-1] == n for n in namen)}
    return np.array([sum(g.weight for g in v.groups if g.group in ids) for v in o.data.vertices])
def weich(d, innen, aussen):      # 1 bis "innen", dann sanft auf 0 bei "aussen"
    t = np.clip((d - innen) / (aussen - innen), 0, 1); return 1 - t * t * (3 - 2 * t)
def glocke(P, m, r): return np.exp(-np.sum(((P - np.array(m)) / np.array(r)) ** 2, axis=1))

if wer == 'junge':
    for n in ('haut', 'augen', 'brauen', 'wimpern'):
        o = T[n]; P = lies(o); w = np.clip(gewicht(o, 'Head') * 1.0, 0, 1) if n == 'haut' else np.ones(len(P))
        assert len(P) == len(spende[n][0]), n
        schreib(o, P + (spende[n][0] - P) * w[:, None])
    for n in T:
        for k in T[n].data.materials[0].node_tree.nodes:
            if k.type == 'TEX_IMAGE' and n in ('haut', 'augen'): k.image = spende[n][1]
        T[n].data.materials[0].name = n + '_junge'

# ---------- 1. Gesicht (auf Haut, Augen, Brauen und Wimpern dieselbe Verformung, damit alles beisammen bleibt) ----------
A, N, M, W, ST = (np.array(ORT[k]) for k in ('auge', 'nase', 'mund', 'wange', 'stirn'))
KURZ = {'maedchen': .13, 'junge': .24}[wer] + G['kurz']                      # um so viel wird die untere Gesichtshaelfte kuerzer
def gesicht(P, teil):
    P = P.copy(); s = np.where(P[:, 0] >= 0, 1.0, -1.0); ax = np.abs(P[:, 0])
    vorn = 1 - weich(-P[:, 1], -A[1] - .055, -A[1] - .02)      # 0 am Hinterkopf, 1 im Gesicht
    # untere Gesichtshaelfte kuerzer: kurzes Kinn, Mund naeher an der Nase
    unten = np.clip((A[2] - .012 - P[:, 2]), 0, A[2] - .012 - ORT['kinn'])
    P[:, 2] += unten * KURZ * vorn
    # nach unten hin schmaler: rundes Gesicht mit kleinem Kinn statt breitem Kiefer
    tt = np.clip((A[2] - .030 - P[:, 2]) / (A[2] - .030 - ORT['kinn']), 0, 1.15); P[:, 0] *= 1 - G['kiefer'] * tt ** 1.6 * vorn
    # Kinn schmal und ein wenig zurueck
    k = weich(np.abs(P[:, 2] - (ORT['kinn'] + .012)), .008, .034) * vorn
    P[:, 0] *= 1 - G['kinn'] * k; P[:, 1] += .0035 * k * weich(ax, .012, .04)
    # runde Baeckchen
    for sx in (-1, 1):
        w = glocke(P, W * [sx, 1, 1], (.021, .03, .019))
        P[:, 0] += sx * .0042 * w * G['backen']; P[:, 1] -= .0045 * w * G['backen']
    # runde Stirn
    P[:, 1] -= .0035 * glocke(P, ST, (.04, .04, .024)) * vorn
    # grosse Augen: rund um jedes Auge aufziehen
    for sx in (-1, 1):
        m = A * [sx, 1, 1]; d = np.hypot(P[:, 0] - m[0], (P[:, 2] - m[2]) * 1.1)
        w = weich(d, .0155, .034) * vorn if teil != 'augen' else (s == sx).astype(float)
        wz = weich(d, .0100, .0480) * vorn if teil != 'augen' else w      # nach oben und unten sanfter auslaufen lassen, sonst wirft die Haut Falten
        P[:, 0] += ((P[:, 0] - m[0]) * (G['auge'][0] if teil == 'augen' else G['auge'][1]) + sx * .0012) * w
        P[:, 2] += ((P[:, 2] - m[2]) * (G['auge'][0] if teil == 'augen' else G['auge'][2]) + .0006) * wz
        P[:, 1] += (P[:, 1] - m[1]) * .10 * w
    return P
for n in ('haut', 'augen', 'brauen', 'wimpern'):
    o = T[n]; P = lies(o); w = gewicht(o, 'Head') if n == 'haut' else np.ones(len(P))
    # am Hals laeuft die Verformung aus
    Q = gesicht(P, n); schreib(o, P + (Q - P) * np.clip(w * 1.4, 0, 1)[:, None])
# ---------- 1b. Glattes Kindergesicht ----------
# Das Gesicht von vorn ist wie eine Landkarte: Zu jedem Punkt (x, z) gehoert eine Hoehe y. Wir legen eine ganz glatte
# Flaeche durch Stirn, Wangen und Kinn, setzen eine Stupsnase und zarte Lippen darauf und schieben alle Hautpunkte dorthin.
# So verschwinden Nasenruecken, Falten und die Erwachsenen-Lippen. Die Augenlider bleiben.
import bmesh
def baumvon(o, Q=None): return BVHTree.FromPolygons([Vector(q) for q in (lies(o) if Q is None else Q)], [tuple(p.vertices) for p in o.data.polygons])
def vorne(b, x, z): t = b.ray_cast(Vector((x, -.5, z)), Vector((0, 1, 0)), 1); return t[0].y if t[0] is not None else np.nan
AM = A + [.0012, 0, .0006]                                       # Augenmitte nach dem Aufziehen
KZ = ORT['kinn'] + (A[2] - .012 - ORT['kinn']) * KURZ            # Kinn unten
def kurz(q): return q + (A[2] - .012 - q) * KURZ
NZ, MZ = kurz(N[2]) + .0010, kurz(M[2])                              # Hoehe von Nasenspitze und Mund
MB, LACH, LIPPE = G['mund']                                         # halbe Breite vom Mund, wie weit die Mundwinkel hochgehen
def mundlinie(x): return MZ + LACH * (np.abs(x) / MB) ** 2
P0 = lies(T['haut']); hb = baumvon(T['haut'])
KOPFW = np.clip(gewicht(T['haut'], 'Head'), 0, 1)
gx, gz = np.meshgrid(np.linspace(-.054, .054, 73), np.linspace(KZ + .008, A[2] + .048, 73)); gy = np.array([vorne(hb, a, b) for a, b in zip(gx.ravel(), gz.ravel())]).reshape(gx.shape)
def augabstand(x, z): return np.hypot((np.abs(x) - AM[0]) / 1.15, z - AM[2])
def reihen(x, z):
    a, b = (x / .055) ** 2, (z - A[2]) / .055; return np.stack([a ** i * b ** j for i in range(4) for j in range(6 - i)], -1)
ok = ~np.isnan(gy) & (augabstand(gx, gz) > .023) & ~((np.abs(gx) < .024) & (gz < A[2] + .010) & (gz > A[2] - .058))
ok &= gy < np.nanmin(gy) + .05
KO = np.linalg.lstsq(reihen(gx[ok], gz[ok]), gy[ok], rcond=None)[0]
# Bei Erwachsenen liegen die Augen tief unter der Stirn, bei Kindern weiter vorn: Augaepfel und Lider nach vorn holen
ab_ = baumvon(T['augen']); VOR = (reihen(np.array([AM[0]]), np.array([AM[2]])) @ KO)[0] + .0012 - vorne(ab_, AM[0], AM[2]); print('Augen nach vorn', VOR)
for n in ('augen', 'haut'):
    Q = lies(T[n]); Q[:, 1] += VOR * (1 if n == 'augen' else weich(np.hypot((np.abs(Q[:, 0]) - AM[0]) / AB, (Q[:, 2] - AM[2]) / AH), 1.3, 2.6) * (Q[:, 1] < A[1] + .04)); schreib(T[n], Q)
P0 = lies(T['haut']); hb = baumvon(T['haut'])
# der Augapfel als glatte Kuppel: Die Lider liegen wie eine duenne Decke darauf und gehen weich in die Wange ueber
ab_ = baumvon(T['augen']); qx, qz = np.meshgrid(np.linspace(-.010, .010, 11), np.linspace(-.010, .010, 11)); qy = np.array([vorne(ab_, AM[0] + a, AM[2] + b) for a, b in zip(qx.ravel(), qz.ravel())])
kr = lambda a, b: np.stack([np.ones_like(a), a, b, a * a, b * b], -1); KU = np.linalg.lstsq(kr(qx.ravel(), qz.ravel())[~np.isnan(qy)], qy[~np.isnan(qy)], rcond=None)[0]
def aug_e(x, z): return np.hypot((np.abs(x) - AM[0]) / AB, (z - AM[2]) / AH)      # 1 = Rand der Augenoeffnung
def flaeche(x, z):
    y = reihen(x, z) @ KO
    lid = kr(np.abs(x) - AM[0], z - AM[2]) @ KU - .0014; k = weich(aug_e(x, z), 1.0, 2.0); lid = np.minimum(lid, y + .0012); y = y * (1 - k) + lid * k
    y = y - G['nase'][0] * np.exp(-(x / G['nase'][1]) ** 2 - ((z - NZ) / np.where(z > NZ, .0085, .0064)) ** 2)                      # Stupsnase
    y = y - G['ruecken'] * np.exp(-(x / .0070) ** 2) * weich(np.abs(z - (NZ + .012)), .003, .016)                            # ganz flacher Nasenruecken
    for s in (-1, 1): y = y - .0022 * np.exp(-((x - s * .0068) / .0035) ** 2 - ((z - NZ + .0015) / .0038) ** 2)       # Nasenfluegel
    l = z - mundlinie(x); b = weich(np.abs(x), MB * .3, MB * 1.15)
    y = y - .0026 * np.exp(-(x / .0130) ** 2 - ((z - MZ) / .0085) ** 2)                                               # der Mund steht ein wenig vor
    y = y + .0006 * np.exp(-(x / .0150) ** 2 - ((z - MZ + .0110) / .0050) ** 2) + .0010 * weich(z, KZ + .006, MZ - .004) * weich(np.abs(x), .014, .044)      # kleine Mulde, das Kinn weicht zurueck
    y = y - b * (.0014 * np.exp(-((l - .0018) / .0020) ** 2) + .0019 * np.exp(-((l + .0024) / .0024) ** 2))
    return y
x, z = P0[:, 0], P0[:, 2]; Fy = flaeche(x, z)
davor = np.array([vorne(hb, a + 1.3e-5, b + 1.7e-5) if abs(a) < .07 else np.nan for a, _, b in P0])
hin = np.array([(T['haut'].matrix_world.to_3x3() @ v.normal).normalized().y for v in T['haut'].data.vertices])      # unter 0 = die Haut schaut nach vorn
ab_ = baumvon(T['augen']); auge_vor = np.array([vorne(ab_, a, b) if aug_e(a, b) < 2.2 else np.nan for a, _, b in P0]); hinter_auge = P0[:, 1] > auge_vor + .0008
sicht = (~hinter_auge & (np.abs(x) < .07) & ~(P0[:, 1] > davor + .0025) & (hin < .15)).astype(float)
# Augenhoehle, Mundhoehle und Nasenloecher stecken als Taschen hinter dem Gesicht: Sie kommen weg, sonst schauen sie nach dem Glaetten heraus
TASCHE = (sicht == 0) & (P0[:, 1] < A[1] + .06) & (((aug_e(x, z) > 1.25) & (aug_e(x, z) < 3.0) & (P0[:, 1] > davor + .004)))
print('Taschen', TASCHE.sum())
rand_w = weich(np.abs(x), .036, .052) * weich(z, A[2] + .026, A[2] + .044) * (1 - weich(z, KZ + .006, KZ + .018)) * (1 - weich(aug_e(x, z), 1.04, 1.30)) * KOPFW
P1 = P0.copy(); w = rand_w * sicht; P1[:, 1] += (Fy - P1[:, 1]) * w
tief = (sicht == 0) & (rand_w > .02) & (np.abs(x) < .034) & (P0[:, 1] < A[1] + .03)      # Nasenloecher und Mundhoehle hinter die Flaeche
P1[tief, 1] = Fy[tief] + np.where(P0[tief, 1] > davor[tief] + .004, .0030, .0003); schreib(T['haut'], P1)
ab_ = baumvon(T['augen'])                                       # die Lider liegen immer ein kleines Stueck vor dem Augapfel
for i in np.nonzero((aug_e(x, z) < 2.6) & (aug_e(x, z) > 1.0) & (sicht > 0) & (P1[:, 1] < A[1] + .03))[0]:
    h = vorne(ab_, P1[i, 0], P1[i, 2])
    if not np.isnan(h): P1[i, 1] = min(P1[i, 1], h - .0009)
schreib(T['haut'], P1)
GLATT = KOPFW * (P1[:, 1] < -.045) * (1 - w) * (1 - weich(aug_e(x, z), 1.1, 1.4)) * (1 - weich(z, KZ - .01, KZ))
# Nase und Mund: Hier waren Nasenloecher, Lippenspalte und Mundhoehle. Das ganze Stueck wird herausgeschnitten und durch ein
# sauberes, gleichmaessiges Netz ersetzt, das genau auf der glatten Flaeche liegt (FLICKEN).
FX, FU, FO = .0225, MZ - .0125, NZ + .0065
nx_, nz_ = 45, 41; fx, fz = np.meshgrid(np.linspace(-FX, FX, nx_), np.linspace(FU, FO, nz_)); FLICKEN = np.stack([fx.ravel(), flaeche(fx.ravel(), fz.ravel()) - .00030, fz.ravel()], 1)
RAUS = (np.abs(x) < FX) & (z > FU) & (z < FO) & (P0[:, 1] < A[1] + .06)
GESICHT_W = np.where(tief, rand_w, w)
GESICHT_P = P1.copy()                                            # Ort jedes Hautpunkts im Gesicht, zum Anmalen
e = 2e-4; NORMALE = np.stack([-(flaeche(x + e, z) - flaeche(x - e, z)) / (2 * e), np.ones(len(x)), -(flaeche(x, z + e) - flaeche(x, z - e)) / (2 * e)], 1); NORMALE *= -1 / np.linalg.norm(NORMALE, axis=1)[:, None]

# Augenrand suchen: Wo sieht man von vorn den Augapfel statt der Haut?
hb, ab_ = baumvon(T['haut']), baumvon(T['augen']); LID = []
for q in np.linspace(AM[0] - .026, AM[0] + .026, 105):
    zz = np.arange(AM[2] - .018, AM[2] + .018, .0004); frei_ = [c for c in zz if (vorne(ab_, q, c) < vorne(hb, q, c))]
    if len(frei_) > 1: LID.append((q, max(frei_), min(frei_)))
# vom Augapfel bleibt nur die Kappe vorn: Der Rest wuerde durch die Wange schauen
Q = lies(T['augen']); bm = bmesh.new(); bm.from_mesh(T['augen'].data); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero((aug_e(Q[:, 0], Q[:, 2]) > 2.2) | (Q[:, 1] > AM[1] + VOR + .030))[0]], context='VERTS'); bm.to_mesh(T['augen'].data); bm.free()
LID = np.array(LID); print('AUGE breit', np.ptp(LID[:, 0]).round(4), 'hoch', (LID[:, 1] - LID[:, 2]).max().round(4))
def baender(o, linien):
    """ersetzt das Modell o durch flache Baender: linien = [(Punkte auf der Mitte (n,2) in x/z, Dicke oben (n), Dicke unten (n), Abstand zur Haut)]"""
    V, F = [], []
    for M_, do, du, vor in linien:
        t = np.gradient(M_, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; nn = np.stack([-t[:, 1], t[:, 0]], 1); nn *= np.where(nn[:, 1:] < 0, -1, 1); b0 = len(V)
        for i in range(len(M_)):
            for d in (do[i], 0, -du[i]):
                c = M_[i] + nn[i] * d; h = np.nanmin([vorne(hb, *c), vorne(ab_, *c)]); V.append((c[0], h - vor - (.0003 if d == 0 else 0), c[1]))
        for i in range(len(M_) - 1):
            for k in (0, 1):
                a = b0 + i * 3 + k; f = (a, a + 1, a + 4, a + 3); u, v_, w_ = (np.array(V[j]) for j in f[:3])
                F.append(f if np.cross(v_ - u, w_ - u)[1] < 0 else f[::-1])
    m = bpy.data.meshes.new(o.name + '_neu'); inv = o.matrix_world.inverted(); m.from_pydata([inv @ Vector(v) for v in V], [], F); m.materials.append(o.data.materials[0]); m.uv_layers.new(name='UVMap')
    namen = [g.name for g in o.vertex_groups]; o.data = m; o.vertex_groups.clear()
    for n_ in namen: o.vertex_groups.new(name=n_)
    o.vertex_groups[[n_ for n_ in namen if n_.split(':')[-1] == 'Head'][0]].add(list(range(len(V))), 1, 'REPLACE')
def einfarbig(o, farbe):
    b_ = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]; b_.scale(8, 8); q = np.ones((64, 4), np.float32); q[:, :3] = farbe; b_.pixels.foreach_set(q.ravel()); b_.update(); b_.pack()
u = np.linspace(0, 1, 27); lx = LID[0, 0] + (LID[-1, 0] - LID[0, 0]) * u; k = np.polyfit(LID[:, 0] - AM[0], LID[:, 1], 5); oben = np.polyval(k, lx - AM[0])
dick = (.0004 + .0011 * np.sin(np.pi * np.clip(u * .62, 0, 1)) ** 1.5) * (1.0 if wer == 'maedchen' else .75) * np.clip((1.04 - u) / .12, 0, 1)
WIMPER = []; BRAUE = []
for s in (-1, 1):
    m_ = np.stack([lx * s, oben], 1); WIMPER.append((m_, dick, dick * .5, .0010))
    if wer == 'maedchen':      # zwei kleine Wimpern aussen
        for (st, la, wi) in ((.82, .0026, .60), (.94, .0030, .30)):
            i = int(st * 26); a0 = np.array([lx[i], oben[i]]); r_ = np.array([np.cos(wi), np.sin(wi)]); q_ = np.linspace(0, 1, 6)
            c = a0 + r_ * la * q_[:, None] + np.array([0, 1]) * (.0010 * q_ ** 2)[:, None]; c[:, 0] *= s; d_ = .0006 * (1 - q_ * .9); WIMPER.append((c, d_, d_, .0006))
    q_ = np.linspace(0, 1, 20); bx = AM[0] - .0125 + .0270 * q_; bz = AM[2] + .0215 + .0042 * np.sin(np.pi * (q_ * .8 + .12)) - .0008
    d_ = (.0015 if wer == 'maedchen' else .0021) * np.sin(np.pi * np.clip(q_ * .86 + .10, 0, 1)) ** .6; BRAUE.append((np.stack([bx * s, bz], 1), d_, d_, .0004))
baender(T['wimpern'], WIMPER); einfarbig(T['wimpern'], (.20, .12, .09)); baender(T['brauen'], BRAUE); einfarbig(T['brauen'], (.92, .92, .92))

# ---------- 2. Koerper: jeden Knochen schmaler machen und das als neue Ruhehaltung uebernehmen ----------
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='POSE')
for b in rig.pose.bones:
    b.bone.inherit_scale = 'NONE'
    n = b.name.split(':')[-1].replace('Left', '').replace('Right', ''); g = SCHLANK.get(n)
    if g is None and any(k in n for k in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')): g = SCHLANK['Hand']
    if g is None and n == 'ToeBase': g = SCHLANK['Foot']
    if not g: continue
    quer_ist_x = abs(b.bone.x_axis.x) >= abs(b.bone.z_axis.x)
    b.scale = (g[0] if quer_ist_x else g[1], g[2], g[1] if quer_ist_x else g[0])
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode='OBJECT')
dg = bpy.context.evaluated_depsgraph_get(); NEU = {}
for n, o in T.items():
    e = o.evaluated_get(dg); m = e.to_mesh(); NEU[n] = np.array([o.matrix_world @ v.co for v in m.vertices]); e.to_mesh_clear()
bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT'); bpy.ops.pose.armature_apply(selected=False)
for b in rig.data.bones: b.inherit_scale = 'FULL'
bpy.ops.object.mode_set(mode='OBJECT')
for n, o in T.items(): schreib(o, NEU[n])
bpy.context.view_layer.update()

# ---------- 3. Kleidung: Oberteil glatt und kindlich, Hose steckt sauber im Stiefel und unter dem Pulli ----------
def knochen(n): b = rig.data.bones['mixamorig:' + n]; return np.array(rig.matrix_world @ b.head_local), np.array(rig.matrix_world @ b.tail_local)
def glaetten(o, maske, runden, staerke=.5):
    P = lies(o)
    # Punkte, die nur wegen einer Naht im Bild doppelt sind, gemeinsam bewegen
    _, paar = np.unique(P.round(5), axis=0, return_inverse=True); paar = paar.ravel(); k = paar.max() + 1
    zahl = np.bincount(paar, minlength=k); V = np.stack([np.bincount(paar, P[:, i], k) / zahl for i in range(3)], 1); m = np.bincount(paar, maske, k) / zahl
    E = np.array([[paar[a], paar[b]] for a, b in (e.vertices for e in o.data.edges)]); E = np.unique(np.sort(E[E[:, 0] != E[:, 1]], 1), axis=0)
    grad = np.bincount(E.ravel(), minlength=k)
    for r in range(runden):
        for f in (staerke, -staerke * .94):      # erst glatt ziehen, dann fast so viel zurueck: glaettet, ohne zu schrumpfen
            S = np.stack([np.bincount(E[:, 0], V[E[:, 1], i], k) + np.bincount(E[:, 1], V[E[:, 0], i], k) for i in range(3)], 1) / np.maximum(grad, 1)[:, None]
            V = V + (S - V) * (f * m)[:, None]
    schreib(o, V[paar])
glaetten(T['haut'], GLATT, 14)
MERK = T['haut'].data.attributes.new('nummer', 'INT', 'POINT'); MERK.data.foreach_set('value', np.arange(len(T['haut'].data.vertices), dtype=np.int32))      # damit jeder Punkt nach dem Loeschen noch weiss, wer er war
# den Flicken einsetzen
o = T['haut']; N0 = len(o.data.vertices); inv = o.matrix_world.inverted(); kopfgruppe = [g.index for g in o.vertex_groups if g.name.split(':')[-1] == 'Head'][0]
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); lage_ = bm.verts.layers.int['nummer']; dl = bm.verts.layers.deform.verify(); weg = [f for f in bm.faces if all(RAUS[v.index] for v in f.verts)]; neu = []; kj, kg = knochen('Head')[0], SCHLANK['Head'][2]      # der Kopf ist inzwischen groesser geworden, der Flicken waechst mit
for i, q in enumerate(kj + (FLICKEN - KOPF_ALT) * kg): v = bm.verts.new(inv @ Vector(q)); v[lage_] = N0 + i; neu.append(v)
for a in range(nz_ - 1):
    for b in range(nx_ - 1): c = a * nx_ + b; bm.faces.new((neu[c], neu[c + 1], neu[c + nx_ + 1], neu[c + nx_]))
bmesh.ops.delete(bm, geom=weg, context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.update()
nr_ = np.zeros(len(o.data.vertices), np.int32); o.data.attributes['nummer'].data.foreach_get('value', nr_); o.vertex_groups[kopfgruppe].add([int(i) for i in np.nonzero(nr_ >= N0)[0]], 1.0, 'REPLACE')
def flaechennormale(x, z): n_ = np.stack([-(flaeche(x + e, z) - flaeche(x - e, z)) / (2 * e), np.ones(len(x)), -(flaeche(x, z + e) - flaeche(x, z - e)) / (2 * e)], 1); return -n_ / np.linalg.norm(n_, axis=1)[:, None]
e = 2e-4; NORMALE = np.r_[NORMALE, flaechennormale(FLICKEN[:, 0], FLICKEN[:, 2])]; GESICHT_W = np.r_[GESICHT_W, np.ones(len(FLICKEN))]; GESICHT_P = np.r_[GESICHT_P, FLICKEN]; TASCHE = np.r_[TASCHE, np.zeros(len(FLICKEN), bool)]
ob = T['oberteil']
bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=6); bm.to_mesh(ob.data); bm.free()      # kleines Loch auf der Brust
P = lies(ob)
rumpf = gewicht(ob, 'Spine', 'Spine1', 'Spine2', 'Hips', 'LeftShoulder', 'RightShoulder')
hals = knochen('Neck')[0][2]
brust = weich(np.abs(P[:, 2] - (knochen('Spine2')[0][2] - .0)), .05, .11) * (P[:, 1] < knochen('Spine2')[0][1] - .02)
glaetten(ob, np.clip(rumpf, 0, 1) * weich(P[:, 2], hals - .07, hals - .035) * .9 + 0.0, 14)
P = lies(ob); glaetten(ob, 1 - weich(P[:, 2], hals - .040, hals - .015), 12, .55)      # Kragen ohne Zacken
# flache Kinderbrust: was vorn weiter heraussteht als der Bauch, zuruecknehmen
P = lies(ob); b = (np.abs(P[:, 0]) < .03) & (P[:, 1] < 0) & (np.abs(P[:, 2] - knochen('Spine1')[0][2]) < .03)
bauch = P[b][:, 1].mean() if b.any() else P[:, 1].min()
z = np.clip(bauch + .004 - P[:, 1], 0, None); P[:, 1] += z * .85 * np.clip(rumpf, 0, 1) * (P[:, 2] < hals)
schreib(ob, P)
# Aermel und Schultern: weniger Beulen, Buendchen am Handgelenk statt ueber den halben Fingern
arm = np.clip(gewicht(ob, 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftShoulder', 'RightShoulder', 'LeftHand', 'RightHand'), 0, 1)
P = lies(ob); glaetten(ob, arm * weich(P[:, 2], hals - .03, hals - .0) * .8, 10)
P = lies(ob)
for S in ('Left', 'Right'):
    a, e = knochen(S + 'ForeArm')[0], knochen(S + 'Hand')[0]; r = e - a; L = np.linalg.norm(r); r = r / L
    w = gewicht(ob, S + 'ForeArm', S + 'Hand') > .5; t = (P - a) @ r / L
    ende = t[w].max() if w.any() else 0
    if ende > 1.0:
        t2 = np.where(t > .55, .55 + (t - .55) * (.99 - .55) / (ende - .55), t); P[w] += (r * L)[None, :] * (t2 - t)[w][:, None]
schreib(ob, P)

def drunter(innen, aussen, achse, maske, luft):
    """zieht Punkte von "innen" zur Achse hin, bis sie "luft" Meter unter der Flaeche "aussen" liegen"""
    P = lies(innen); Q = lies(aussen); baum = BVHTree.FromPolygons([Vector(q) for q in Q], [tuple(p.vertices) for p in aussen.data.polygons])
    for i in np.nonzero(maske)[0]:
        c = achse(P[i]); d = Vector(P[i] - c); r = d.length
        if r < 1e-5: continue
        d.normalize(); t = baum.ray_cast(Vector(c), d, .4)
        if t[0] is not None and r > t[3] - luft: P[i] = c + np.array(d) * max(t[3] - luft, .004)
    schreib(innen, P)
ho, sch = T['hose'], T['schuhe']
Ps = lies(sch); rand = Ps[:, 2].max(); Ph = lies(ho)
def beinachse(p):
    S = 'Left' if p[0] > 0 else 'Right'; a, e = knochen(S + 'Leg'); t = (p[2] - a[2]) / (e[2] - a[2]); c = a + (e - a) * t
    n = Ps[(np.sign(Ps[:, 0]) == np.sign(p[0])) & (np.abs(Ps[:, 2] - min(p[2], rand - .012)) < .02)]      # Mitte des Stiefelschafts auf dieser Hoehe
    return np.array([(n[:, 0].max() + n[:, 0].min()) / 2, (n[:, 1].max() + n[:, 1].min()) / 2, p[2]]) if len(n) else c
drunter(ho, sch, beinachse, Ph[:, 2] < rand + .001, .006)
saum = lies(ob)[rumpf > .5][:, 2].min(); Ph = lies(ho)
drunter(ho, ob, lambda p: np.array([0, knochen('Spine')[0][1] - .008, p[2]]), Ph[:, 2] > saum + .004, .010)
# die Hose nach unten verlaengern, tief in den Stiefel hinein: sonst sieht man hinten in den leeren Schaft
bm = bmesh.new(); bm.from_mesh(ho.data); mw, inv = ho.matrix_world, ho.matrix_world.inverted()
bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.is_boundary and (mw @ v.co).z < rand + .06], dist=.0005)
kante = [e for e in bm.edges if e.is_boundary and all((mw @ v.co).z < rand + .06 for v in e.verts)]
neu = [v for v in bmesh.ops.extrude_edge_only(bm, edges=kante)['geom'] if isinstance(v, bmesh.types.BMVert)]
for v in neu:
    q = np.array(mw @ v.co); q[2] = rand - .055; c = beinachse(q); q = c + (q - c) * .8; v.co = inv @ Vector(q)
bm.to_mesh(ho.data); bm.free()
# Haut, die unter Pulli, Hose und Stiefeln liegt, braucht niemand
o = T['haut']; P = lies(o); w = gewicht(o, 'Hips', 'Spine', 'Spine1', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase')
w2 = gewicht(o, 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm') * (P[:, 2] < hals - .012)
nr0 = np.zeros(len(P), np.int32); o.data.attributes['nummer'].data.foreach_get('value', nr0)
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[v for v in bm.verts if w[v.index] > .4 or w2[v.index] > .4 or TASCHE[nr0[v.index]]], context='VERTS'); bm.to_mesh(o.data); bm.free()
# Hose oben und am Po etwas glatter
Ph = lies(ho); glaetten(ho, weich(-Ph[:, 2], -(rand + .10), -(rand + .04)), 6)

for o in T.values():
    for p in o.data.polygons: p.use_smooth = True
# Licht auf dem Gesicht nach der glatten Flaeche rechnen (nicht nach den Falten dahinter)
o = T['haut']; nr = np.zeros(len(o.data.vertices), np.int32); o.data.attributes['nummer'].data.foreach_get('value', nr)
nm = np.array([v.normal for v in o.data.vertices]); mw3 = np.array(o.matrix_world.to_3x3()); mw3 = mw3 / np.linalg.norm(mw3[:, 0]); welt = nm @ mw3.T
g = GESICHT_W[nr][:, None]; welt = welt * (1 - g) + NORMALE[nr] * g; welt /= np.linalg.norm(welt, axis=1)[:, None]
o.data.normals_split_custom_set_from_vertices((welt @ mw3).tolist())

# ---------- 4. Haut: rosige Wangen, ein paar Sommersprossen, helle Augenpartie ----------
# Der Flicken bekommt im Hautbild einen eigenen freien Platz, gross genug fuer scharfe Lippen
o = T['haut']; bild = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]; B, H = bild.size; uvd = o.data.uv_layers[0].data; belegt = np.zeros((H, B), int)
ist_flicken = [nr[p.vertices[0]] >= N0 for p in o.data.polygons]
for p, fl in zip(o.data.polygons, ist_flicken):
    if fl: continue
    e_ = np.array([uvd[l].uv for l in p.loop_indices]); a, b = np.floor(e_.min(0) * [B, H]).astype(int) - 5, np.ceil(e_.max(0) * [B, H]).astype(int) + 5; belegt[max(a[1], 0):b[1], max(a[0], 0):b[0]] = 1
bb, hh = 300, int(300 * (FO - FU) / (2 * FX)); SU = np.pad(belegt.cumsum(0).cumsum(1), ((1, 0), (1, 0))); leer_ = SU[hh:, bb:] - SU[:-hh, bb:] - SU[hh:, :-bb] + SU[:-hh, :-bb]
frei_y, frei_x = np.unravel_index(np.argmin(leer_), leer_.shape); print('Platz im Hautbild', frei_x, frei_y, 'belegt', leer_.min()); assert leer_.min() == 0
for p, fl in zip(o.data.polygons, ist_flicken):
    if fl:
        for l, v in zip(p.loop_indices, p.vertices): q = FLICKEN[nr[v] - N0]; uvd[l].uv = ((frei_x + 5 + (q[0] + FX) / (2 * FX) * (bb - 10)) / B, (frei_y + 5 + (q[2] - FU) / (FO - FU) * (hh - 10)) / H)
o = T['haut']; P = lies(o); uv = np.zeros((len(o.data.loops), 2), np.float32); o.data.uv_layers[0].data.foreach_get('uv', uv.ravel())
buv = np.zeros(len(o.data.loops) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', buv); buv = buv.reshape(-1, 2)
lv = np.zeros(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', lv)
UV = np.zeros((len(P), 2)); UV[lv] = buv
bild = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
B, H = bild.size; px = np.array(bild.pixels[:], np.float32).reshape(H, B, 4)
# Erst ausrechnen, welcher Bildpunkt wo im Gesicht liegt, dann malen: glatte Haut, Baeckchen, Lippen, Sommersprossen
ORTB = np.full((H, B, 4), np.nan, np.float32); o.data.calc_loop_triangles(); PG = np.c_[GESICHT_P, np.r_[tief & (P0[:, 1] > davor + .004), np.zeros(len(FLICKEN), bool)]][nr]; kopfw = gewicht(o, 'Head')
for t in o.data.loop_triangles:
    vs = list(t.vertices)
    if kopfw[vs].min() < .3: continue
    e = np.array([buv[l] for l in t.loops]) * [B, H] - .5; q = PG[vs]
    a, b = np.floor(e.min(0)).astype(int) - 2, np.ceil(e.max(0)).astype(int) + 3
    if (b - a).max() > 400: continue
    mx, my = np.meshgrid(np.arange(max(a[0], 0), min(b[0], B)), np.arange(max(a[1], 0), min(b[1], H)))
    n = (e[1][1] - e[2][1]) * (e[0][0] - e[2][0]) + (e[2][0] - e[1][0]) * (e[0][1] - e[2][1])
    if abs(n) < 1e-9: continue
    l1 = ((e[1][1] - e[2][1]) * (mx - e[2][0]) + (e[2][0] - e[1][0]) * (my - e[2][1])) / n; l2 = ((e[2][1] - e[0][1]) * (mx - e[2][0]) + (e[0][0] - e[2][0]) * (my - e[2][1])) / n; l3 = 1 - l1 - l2
    innen = (l1 >= -1e-4) & (l2 >= -1e-4) & (l3 >= -1e-4); leer = np.isnan(ORTB[my, mx, 0]); nahe = (np.minimum(np.minimum(l1, l2), l3) * np.sqrt(abs(n)) > -2) & leer
    k = innen | nahe; ORTB[my[k], mx[k]] = (l1[..., None] * q[0] + l2[..., None] * q[1] + l3[..., None] * q[2])[k]
da = ~np.isnan(ORTB[..., 0]); O = ORTB[da]; F = px[da][:, :3]; ox, oy, oz, hinten = O.T; hinten = np.clip(1 - hinten * 1.5, 0, 1)
print('BILD', B, H, 'Kopfpunkte', da.sum())
TON = np.array({'maedchen': (.918, .758, .646), 'junge': (.958, .745, .618)}[wer]); print('TON', TON)
def mische(F, farbe, w): return F * (1 - w[:, None]) + np.array(farbe) * w[:, None]
kopfw_px = weich(oy, A[1] + .035, A[1] + .075) * (1 - weich(oz, KZ - .030, KZ - .002)); F = mische(F, TON, .96 * kopfw_px)
def mal(F, f, w): return F * (1 + (np.array(f) - 1) * w[:, None])
ax_ = np.abs(ox); vorn_ = weich(oy, A[1] + .02, A[1] + .04)
F = mal(F, (1.07, .80, .78), (.62 if wer == 'maedchen' else .42) * G['rot'] * vorn_ * np.exp(-((ax_ - .037) / .0125) ** 2 - ((oz - NZ + .001) / .0095) ** 2))      # Baeckchen
F = mal(F, (1.04, .86, .84), .5 * vorn_ * np.exp(-(ox / .007) ** 2 - ((oz - NZ) / .006) ** 2))                                        # Nasenspitze
F = mal(F, (.92, .84, .81), .35 * vorn_ * np.exp(-((aug_e(ox, oz) - 1.42) / .14) ** 2) * (oz > AM[2] + .002))                         # zarter Schatten in der Lidfalte
F = mal(F, (1.10, 1.09, 1.08), .8 * vorn_ * weich(np.abs(oz - AM[2] - .013), .004, .014) * weich(ax_, .040, .050))                               # helle Stirn ueber den Augen, sonst schaut das Kind finster
F = mal(F, (.60, .42, .38), .55 * vorn_ * hinten * np.exp(-((ax_ - .0036) / .0014) ** 2 - ((oz - NZ + .0050) / .0009) ** 2))                    # Nasenloecher: zwei zarte Punkte
l = oz - mundlinie(ox); t = np.clip(ax_ / MB, 0, 1); ob_ = .0026 * LIPPE * (1 - t ** 2) ** .8 * (1 - .22 * np.exp(-(ox / .0022) ** 2)); un_ = .0032 * LIPPE * (1 - t ** 2) ** .7
lippe = np.clip((np.where(l > 0, ob_ - l, un_ + l)) / .0007 + .5, 0, 1) * (ax_ < MB) * vorn_ * hinten; F = mische(F, TON * (.99, .70, .71), .72 * lippe)
F = mal(F, (1.12, 1.14, 1.14), .5 * lippe * np.exp(-(ox / .005) ** 2 - ((l + .0024) / .0009) ** 2))
linie = np.clip((.00050 * (1.15 - t ** 3) - np.abs(l)) / .0005 + .5, 0, 1) * np.clip((MB + .0012 - ax_) / .0008, 0, 1) * vorn_ * hinten; F = mische(F, TON * (.62, .36, .34), .85 * linie)
if wer == 'maedchen':
    z_ = np.random.default_rng(7)
    for i in range(G['punkte'][0]):
        a = z_.choice((-1, 1)) * z_.uniform(.008, .034); b = NZ + .006 - abs(a) * .12 + z_.normal(0, .0035); F = mal(F, (.78, .64, .54), z_.uniform(.2, .42) * G['punkte'][1] * vorn_ * np.exp(-((ox - a) ** 2 + (oz - b) ** 2) / z_.uniform(.0005, .0009) ** 2))
px[da, :3] = F
# alles im Bild, was auf keiner uebrigen Hautflaeche liegt, wird einfarbig (spart Platz)
belegt = np.zeros((H, B), bool)
for p in o.data.polygons:
    e = np.array([buv[l] for l in p.loop_indices]); a, b = np.floor(e.min(0) * [B, H]).astype(int) - 6, np.ceil(e.max(0) * [B, H]).astype(int) + 6
    belegt[max(a[1], 0):b[1], max(a[0], 0):b[0]] = True
px[~belegt, :3] = (.80, .62, .50)
np.clip(px, 0, 1, out=px); bild.pixels.foreach_set(px.ravel()); bild.update(); bild.pack()

# ---------- 5. Augen: groessere Iris und ein Lichtpunkt, dann schauen sie lebendig ----------
bild = [n.image for n in T['augen'].data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
B, H = bild.size; px = np.array(bild.pixels[:], np.float32).reshape(H, B, 4); alt = px.copy(); X, Y = np.meshgrid(np.arange(B), np.arange(H))
for u, v in ((.293, .30), (.704, .704)):
    cx, cy = u * B, v * H; d = np.hypot(X - cx, Y - cy) / B; k = np.where(d < .165, d * (.115 / .150), .127 + (d - .165) * ((.25 - .127) / (.25 - .165)))
    m = d < .25; f = np.where(d > 0, k / np.maximum(d, 1e-6), 1); f = np.where(d < .150, .115 / .150, f)
    sx = np.clip((cx + (X - cx) * f).round().astype(int), 0, B - 1); sy = np.clip((cy + (Y - cy) * f).round().astype(int), 0, H - 1); px[m] = alt[sy, sx][m]
    weiss = m & (d > .152); px[weiss, :3] = px[weiss, :3] * .5 + .47
    iris = (d < .15) & (d > .05); px[iris, :3] = np.clip(px[iris, :3] * (1.25 if wer == 'maedchen' else 1.5), 0, 1)
    if wer == 'junge': h = px[iris, :3].max(1); px[iris, :3] = h[:, None] * np.array((.98, .62, .36))      # warmes Braun statt Rot
    for dx, dy, r, h in ((-.045, .055, .022, 1), (.04, -.045, .011, .6)):
        g = np.clip((r - np.hypot(X - cx - dx * B, Y - cy - dy * B) / B) / .006, 0, 1) * h; px[..., :3] = px[..., :3] * (1 - g[..., None]) + g[..., None]
bild.pixels.foreach_set(np.clip(px, 0, 1).ravel()); bild.update(); bild.pack()

# ---------- 6. Der Junge bekommt helle Streifen auf den Pulli ----------
if wer == 'junge':
    o = T['oberteil']; P = lies(o); bild = [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]; B, H = bild.size
    px = np.array(bild.pixels[:], np.float32).reshape(H, B, 4); uvs = o.data.uv_layers[0].data; hoch = np.full((H, B), np.nan)
    nah = gewicht(o, 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand') < .5
    o.data.calc_loop_triangles()
    for t in o.data.loop_triangles:
        e = np.array([uvs[l].uv for l in t.loops]) * [B, H]; zz = [P[v][2] if nah[v] else np.nan for v in t.vertices]
        if np.isnan(zz).any(): continue
        a, b = np.floor(e.min(0)).astype(int) - 1, np.ceil(e.max(0)).astype(int) + 2; gx, gy = np.meshgrid(np.arange(max(a[0], 0), min(b[0], B)), np.arange(max(a[1], 0), min(b[1], H)))
        n = (e[1][1] - e[2][1]) * (e[0][0] - e[2][0]) + (e[2][0] - e[1][0]) * (e[0][1] - e[2][1])
        if abs(n) < 1e-9: continue
        l1 = ((e[1][1] - e[2][1]) * (gx - e[2][0]) + (e[2][0] - e[1][0]) * (gy - e[2][1])) / n; l2 = ((e[2][1] - e[0][1]) * (gx - e[2][0]) + (e[0][0] - e[2][0]) * (gy - e[2][1])) / n; l3 = 1 - l1 - l2
        drin = (l1 > -.12) & (l2 > -.12) & (l3 > -.12); hoch[gy[drin], gx[drin]] = (l1 * zz[0] + l2 * zz[1] + l3 * zz[2])[drin]
    zb = knochen('Spine2')[0][2] - .012; dunkel = np.zeros((H, B), bool)
    for m, b in ((zb, .016), (zb - .042, .007), (zb + .042, .007)): dunkel |= np.abs(hoch - m) < b
    px[..., :3] *= np.where(dunkel, 1, .62)[..., None]; bild.pixels.foreach_set(px.ravel()); bild.update(); bild.pack()

T['haut'].data.attributes.remove(T['haut'].data.attributes['nummer'])
print('MASSE', wer, 'hoch', round(float(max(lies(x)[:, 2].max() for x in T.values())), 3), 'Hose unten', lies(ho)[:, 2].min().round(3), 'Stiefelrand', rand.round(3))
bpy.ops.export_scene.gltf(filepath=aus, export_format='GLB', export_yup=True, export_extras=True, export_animations=False)
